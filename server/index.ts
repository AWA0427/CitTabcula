import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import { createHash } from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { AnalysisResult, AnalyzeRequest, ChatRequest, StreamEvent } from '../shared/types';
import { runDemoAnalysis, runLiveAnalysis, runLocalAnalysis } from './lib/analysis';
import { chunkAnswer, localAnswer } from './lib/chat';
import {
  buildChatQuestion,
  callChatText,
  modelLabel,
  resolveLLMConfig,
  selectToolCall,
  streamChatText,
  summarizeAnalysisForPrompt,
} from './lib/llm';
import { CHAT_SYSTEM, TOOL_SELECT_SYSTEM, chatUserPrompt } from './lib/prompts';
import { TOOL_DEFINITIONS, executeTool } from './lib/tools';
import { DEMO_CASES, getDemoCase } from './lib/demo';
import {
  AuthError,
  authRequired,
  clearSessionCookie,
  createSession,
  currentUser,
  destroySession,
  registerUser,
  verifyUser,
} from './lib/auth';
import { sleep } from './lib/text';
import { appendAudit } from './lib/audit';
import { rateLimit } from './lib/rateLimit';
import { routeAnalysis } from './lib/router';
import { handleMcpMessage } from './lib/mcp';
import { registerSystemRoutes } from './routes/system';

// 先读 .env.local，再读 .env；已存在的系统环境变量优先级最高
dotenv.config({ path: '.env.local' });
dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '24mb' }));
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(self)');
  next();
});

// ---------- 导出文件落盘：默认写到仓库同级的 exports 目录（E:\bei\exports），避免污染系统下载目录 ----------
const EXPORT_DIR = process.env.EXPORT_DIR?.trim() || path.resolve(ROOT, '..', 'exports');

app.post('/api/export/file', rateLimit('export', 30), (req: Request, res: Response) => {
  try {
    const body = req.body as { filename?: string; dataBase64?: string };
    const base64 = typeof body.dataBase64 === 'string' ? body.dataBase64 : '';
    if (!base64) {
      res.status(400).json({ ok: false, error: '缺少文件内容' });
      return;
    }
    const buffer = Buffer.from(base64, 'base64');
    if (buffer.length > 20 * 1024 * 1024) {
      res.status(413).json({ ok: false, error: '文件超过 20MB' });
      return;
    }
    const rawName = typeof body.filename === 'string' ? body.filename : 'export.bin';
    const safeName = rawName.replace(/[\\/:*?"<>|]+/g, '_').replace(/^\.+/, '').slice(0, 90) || 'export.bin';
    if (!/^[\w\u4e00-\u9fa5.\- ()]+$/.test(safeName)) {
      res.status(400).json({ ok: false, error: '文件名含非法字符' });
      return;
    }
    fs.mkdirSync(EXPORT_DIR, { recursive: true });
    const target = path.resolve(EXPORT_DIR, safeName);
    if (path.dirname(target) !== path.resolve(EXPORT_DIR)) {
      res.status(400).json({ ok: false, error: '非法路径' });
      return;
    }
    fs.writeFileSync(target, buffer);
    res.json({ ok: true, path: target, filename: safeName, bytes: buffer.length });
  } catch (error) {
    res.status(500).json({ ok: false, error: error instanceof Error ? error.message : '写入失败' });
  }
});

// 限流实现已抽到 ./lib/rateLimit（与 routes/ 共用同一份分桶表）

// 分析结果幂等缓存：同一 Idempotency-Key 重放已成功的 result，不重跑分析（上限 30 条，按插入顺序淘汰）
const IDEMPOTENCY_STORE_LIMIT = 30;
const idempotencyStore = new Map<string, AnalysisResult>();
function rememberIdempotent(key: string, result: AnalysisResult): void {
  if (idempotencyStore.has(key)) idempotencyStore.delete(key);
  idempotencyStore.set(key, result);
  while (idempotencyStore.size > IDEMPOTENCY_STORE_LIMIT) {
    const oldest = idempotencyStore.keys().next().value;
    if (oldest === undefined) break;
    idempotencyStore.delete(oldest);
  }
}

// 内容哈希缓存：相同请求（demoCaseId 或 kind+title+text+extraTexts）10 分钟内直接回放结果，上限 20 条；只缓存成功结果
const ANALYSIS_CACHE_LIMIT = 20;
const ANALYSIS_CACHE_TTL_MS = 10 * 60_000;
const analysisCache = new Map<string, { result: AnalysisResult; expiresAt: number }>();
function analysisCacheKey(body: Partial<AnalyzeRequest> & { demoCaseId?: string }): string {
  const payload = body.demoCaseId
    ? { demoCaseId: body.demoCaseId }
    : {
        kind: body.kind ?? '',
        title: body.title ?? '',
        text: body.text ?? '',
        extraTexts: Array.isArray(body.extraTexts) ? body.extraTexts : [],
      };
  return createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}
function getCachedAnalysis(key: string): AnalysisResult | undefined {
  const entry = analysisCache.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    analysisCache.delete(key);
    return undefined;
  }
  return entry.result;
}
function rememberCachedAnalysis(key: string, result: AnalysisResult): void {
  const now = Date.now();
  for (const [cacheKey, entry] of analysisCache) {
    if (entry.expiresAt <= now) analysisCache.delete(cacheKey);
  }
  if (analysisCache.has(key)) analysisCache.delete(key);
  analysisCache.set(key, { result, expiresAt: now + ANALYSIS_CACHE_TTL_MS });
  while (analysisCache.size > ANALYSIS_CACHE_LIMIT) {
    const oldest = analysisCache.keys().next().value;
    if (oldest === undefined) break;
    analysisCache.delete(oldest);
  }
}

// 服务端权威分析结果缓存：/api/chat 优先据此取回，避免信任客户端回传的整份 analysis
const ANALYSIS_STORE_LIMIT = 30;
const analysisStore = new Map<string, AnalysisResult>();
function rememberAnalysis(result: AnalysisResult): void {
  // Map 按插入顺序迭代；覆盖已存在的 key 时先删再插，保证最新结果排在最后
  if (analysisStore.has(result.id)) analysisStore.delete(result.id);
  analysisStore.set(result.id, result);
  while (analysisStore.size > ANALYSIS_STORE_LIMIT) {
    const oldest = analysisStore.keys().next().value;
    if (oldest === undefined) break;
    analysisStore.delete(oldest);
  }
}

function sendEvent(res: Response, event: StreamEvent): void {
  if (res.writableEnded) return;
  res.write(`data: ${JSON.stringify(event)}\n\n`);
}

function initSSE(res: Response): void {
  res.status(200);
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();
  const timer = setInterval(() => {
    if (!res.writableEnded) sendEvent(res, { type: 'heartbeat' });
  }, 15_000);
  timer.unref?.();
  heartbeatTimers.set(res, timer);
}

const heartbeatTimers = new WeakMap<Response, ReturnType<typeof setInterval>>();

function endSSE(res: Response): void {
  const timer = heartbeatTimers.get(res);
  if (timer) {
    clearInterval(timer);
    heartbeatTimers.delete(res);
  }
  if (!res.writableEnded) res.end();
}

// 只读系统路由（/api/health、/api/config、/api/audit-log）已抽到 ./routes/system
registerSystemRoutes(app);

// 分享链接：按 analysisId 取回服务端缓存的分析结果（服务重启/缓存淘汰后返回 404）
app.get('/api/analysis/:id', rateLimit('analysis-get', 60), (req: Request, res: Response) => {
  const id = String(req.params.id ?? '');
  const stored = analysisStore.get(id);
  if (!stored) {
    res.status(404).json({ error: '分析结果不存在或已过期，请重新分析' });
    return;
  }
  res.json(stored);
});

// 轻量 MCP Server：JSON-RPC 2.0 over HTTP（initialize / tools/list / tools/call）
app.post('/api/mcp', rateLimit('mcp', 30), (req: Request, res: Response) => {
  const signedIn = Boolean(currentUser(req));
  const response = handleMcpMessage(req.body, {
    getAnalysis: (id) => {
      const found = analysisStore.get(id);
      if (!found) return undefined;
      // 隐私：示例/演示结果可公开读取；自定义材料的分析结果需登录后通过 MCP 读取（分享链接仍按 id 访问）
      return found.mode === 'demo' || signedIn ? found : undefined;
    },
  });
  if (!response) {
    res.status(202).end();
    return;
  }
  res.json(response);
});

app.post('/api/auth/login', rateLimit('auth-login', 10), (req: Request, res: Response) => {
  const { username, password } = req.body as { username?: string; password?: string };
  if (!username || !password) {
    res.status(400).json({ ok: false, error: '请输入账号和密码' });
    return;
  }
  const user = verifyUser(username, password);
  if (!user) {
    res.status(401).json({ ok: false, error: '账号或密码不对评审账号见登录页提示' });
    return;
  }
  const session = createSession(user);
  res.setHeader('Set-Cookie', session.cookie);
  res.json({ ok: true, user });
});

app.post('/api/auth/register', rateLimit('auth-register', 10), (req: Request, res: Response) => {
  const { username, password, displayName } = req.body as { username?: string; password?: string; displayName?: string };
  if (!username || !password) {
    res.status(400).json({ ok: false, error: '请输入账号和密码' });
    return;
  }
  try {
    const user = registerUser({ username, password, displayName });
    const session = createSession(user);
    res.setHeader('Set-Cookie', session.cookie);
    res.status(201).json({ ok: true, user });
  } catch (error) {
    const message = error instanceof Error ? error.message : '注册失败';
    const status = error instanceof AuthError ? error.status : 400;
    res.status(status).json({ ok: false, error: message });
  }
});

app.get('/api/auth/me', (req: Request, res: Response) => {
  res.json({ ok: true, user: currentUser(req) });
});

app.post('/api/auth/logout', (req: Request, res: Response) => {
  destroySession(req);
  res.setHeader('Set-Cookie', clearSessionCookie());
  res.json({ ok: true });
});

app.post('/api/test-key', rateLimit('test-key', 10), async (req: Request, res: Response) => {
  const body = req.body as { clientKey?: string; baseUrl?: string; model?: string };
  const config = resolveLLMConfig({
    clientKey: typeof body.clientKey === 'string' ? body.clientKey : undefined,
    baseUrl: typeof body.baseUrl === 'string' ? body.baseUrl : undefined,
    model: typeof body.model === 'string' ? body.model : undefined,
  });
  if (!config) {
    res.status(400).json({ ok: false, error: '没有可用的 API Key' });
    return;
  }
  try {
    const startedAt = Date.now();
    const reply = await callChatText(config, {
      system: '你是连通性测试助手只回复两个字：可用',
      user: 'ping',
      temperature: 0,
      maxTokens: 16,
    });
    res.json({
      ok: true,
      model: config.model,
      source: config.source,
      latency: Date.now() - startedAt,
      reply: reply.slice(0, 40),
    });
  } catch (error) {
    res.status(502).json({ ok: false, error: error instanceof Error ? error.message : '连接失败' });
  }
});

app.get('/api/demo-cases', (_req, res) => {
  res.json({
    cases: DEMO_CASES.map((item) => ({
      id: item.id,
      title: item.title,
      subtitle: item.subtitle,
      industry: item.industry,
      period: item.period,
      description: item.description,
      highlights: item.highlights,
      sourceName: item.source.name,
      charCount: item.source.charCount,
    })),
  });
});

app.post('/api/analyze', rateLimit('analyze', 8), async (req: Request, res: Response) => {
  const body = req.body as Partial<AnalyzeRequest> & { demoCaseId?: string };
  const demoCaseId = typeof body.demoCaseId === 'string' ? body.demoCaseId : undefined;
  const hasText = typeof body.text === 'string' && body.text.trim().length >= 8;

  if (!demoCaseId && !hasText) {
    res.status(400).json({ error: '请提供至少 8 个字符的材料，或选择一个示例案例' });
    return;
  }
  if (demoCaseId && !getDemoCase(demoCaseId)) {
    res.status(404).json({ error: '示例案例不存在' });
    return;
  }
  if (!demoCaseId && authRequired() && !currentUser(req)) {
    res.status(401).json({ error: '请先登录，再分析自己的材料示例案例不需要登录' });
    return;
  }

  // 幂等键：命中已成功缓存的结果时按 SSE 格式回放 result + done，不重跑分析、不重复写权威缓存
  const rawIdempotencyKey = req.headers['idempotency-key'];
  const idempotencyKey = typeof rawIdempotencyKey === 'string' && rawIdempotencyKey.trim() ? rawIdempotencyKey.trim() : null;
  if (idempotencyKey) {
    const cached = idempotencyStore.get(idempotencyKey);
    if (cached) {
      initSSE(res);
      sendEvent(res, { type: 'result', data: cached });
      sendEvent(res, { type: 'done' });
      endSSE(res);
      return;
    }
  }

  // 内容哈希缓存：相同请求 10 分钟内直接回放（不重跑分析、不写权威缓存与审计；失败结果不会进缓存）
  const cacheKey = analysisCacheKey(body);
  const contentCached = getCachedAnalysis(cacheKey);
  if (contentCached) {
    res.setHeader('X-Analysis-Cache', 'hit');
    initSSE(res);
    sendEvent(res, { type: 'result', data: contentCached });
    sendEvent(res, { type: 'done' });
    endSSE(res);
    return;
  }
  res.setHeader('X-Analysis-Cache', 'miss');

  initSSE(res);
  const controller = new AbortController();
  let closed = false;
  res.on('close', () => {
    if (!res.writableEnded) {
      closed = true;
      controller.abort();
    }
  });

  try {
    const startedAt = Date.now();
    let result;
    if (demoCaseId) {
      result = await runDemoAnalysis(demoCaseId, {
        onStep: (step) => {
          if (!closed) sendEvent(res, { type: 'stage', step });
        },
      });
    } else {
      const config = resolveLLMConfig({
        clientKey: typeof body.clientKey === 'string' ? body.clientKey : undefined,
        baseUrl: typeof body.baseUrl === 'string' ? body.baseUrl : undefined,
        model: typeof body.model === 'string' ? body.model : undefined,
      });

      const route = routeAnalysis({
        textLength: typeof body.text === 'string' ? body.text.length : 0,
        hasModelKey: Boolean(config),
      });
      sendEvent(res, { type: 'token', text: `分层路由：${route.reason}` });

      if (!config) {
        sendEvent(res, {
          type: 'token',
          text: '未检测到 API Key，切换到本地启发式模式：只抽取带数字的句子，不生成新的因果判断',
        });
        result = await runLocalAnalysis(body as AnalyzeRequest, {
          onStep: (step) => {
            if (!closed) sendEvent(res, { type: 'stage', step });
          },
        });
      } else {
        try {
          result = await runLiveAnalysis(body as AnalyzeRequest, config, {
            onStep: (step) => {
              if (!closed) sendEvent(res, { type: 'stage', step });
            },
            onCritic: (critics) => {
              if (!closed) sendEvent(res, { type: 'critic', data: { critics } });
            },
            onRepair: (repair) => {
              if (!closed) sendEvent(res, { type: 'repair', data: repair });
            },
          });
        } catch (error) {
          const message = error instanceof Error ? error.message : '模型分析失败';
          sendEvent(res, { type: 'error', message: `模型调用失败，已降级到本地模式：${message}` });
          result = await runLocalAnalysis(body as AnalyzeRequest, {
            onStep: (step) => {
              if (!closed) sendEvent(res, { type: 'stage', step });
            },
          });
          result.model = `Local Fallback（${message.slice(0, 48)}）`;
        }
      }
    }

    if (closed) return;
    // 缓存服务端权威结果（demo / live / local 及降级本地分支统一在此落库）
    rememberAnalysis(result);
    if (idempotencyKey) rememberIdempotent(idempotencyKey, result);
    rememberCachedAnalysis(cacheKey, result);
    appendAudit({ action: 'analyze', actor: currentUser(req)?.username ?? 'guest', refId: result.id });
    sendEvent(res, { type: 'result', data: result });
    sendEvent(res, { type: 'done' });
    // 只在服务端日志记录耗时和模式，不打印用户材料与 Key
    console.info(
      `[analyze] mode=${result.mode} model=${result.model} claims=${result.claims.length} elapsed=${Date.now() - startedAt}ms`,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : '分析失败，请稍后重试';
    console.error('[analyze] failed:', message);
    if (!closed) {
      sendEvent(res, { type: 'error', message });
      sendEvent(res, { type: 'done' });
    }
  } finally {
    endSSE(res);
  }
});

app.post('/api/chat', rateLimit('chat', 30), async (req: Request, res: Response) => {
  const body = req.body as Partial<ChatRequest>;
  if (!body.question || typeof body.question !== 'string') {
    res.status(400).json({ error: '缺少问题' });
    return;
  }

  // 优先使用服务端权威结果；analysisId 不在缓存时回退到客户端回传的 analysis（刷新/重启后的历史会话）
  const stored = typeof body.analysisId === 'string' ? analysisStore.get(body.analysisId) : undefined;
  const analysis = stored ?? body.analysis;
  if (!analysis || !Array.isArray(analysis.claims)) {
    res.status(400).json({ error: '缺少看板上下文' });
    return;
  }

  initSSE(res);
  const controller = new AbortController();
  let closed = false;
  res.on('close', () => {
    if (!res.writableEnded) {
      closed = true;
      controller.abort();
    }
  });

  const question = buildChatQuestion(body as ChatRequest);
  const config = resolveLLMConfig({
    clientKey: typeof body.clientKey === 'string' ? body.clientKey : undefined,
    baseUrl: typeof body.baseUrl === 'string' ? body.baseUrl : undefined,
    model: typeof body.model === 'string' ? body.model : undefined,
  });

  const streamLocal = async (notice?: string) => {
    if (notice) sendEvent(res, { type: 'token', text: notice });
    const local = localAnswer(question, analysis);
    for (const citation of local.citations) {
      if (closed) return;
      sendEvent(res, { type: 'citation', citation });
    }
    for (const chunk of chunkAnswer(local.answer, 5)) {
      if (closed) return;
      sendEvent(res, { type: 'token', text: chunk });
      await sleep(14);
    }
  };

  try {
    if (!config) {
      await streamLocal('当前未配置大模型，以下回答由看板内的证据与规则生成：\n\n');
      sendEvent(res, { type: 'done' });
      return;
    }

    let toolResults = '';
    const citations = [];
    try {
      const tool = await selectToolCall(config, {
        system: TOOL_SELECT_SYSTEM,
        user: `看板摘要：${summarizeAnalysisForPrompt(analysis).slice(0, 5000)}\n\n用户问题：${question}`,
        tools: TOOL_DEFINITIONS,
      });
      if (tool) {
        const execution = executeTool(tool.name, tool.args, analysis);
        sendEvent(res, { type: 'tool', stepId: 'chat', tool: execution.call });
        toolResults = execution.content;
        citations.push(...execution.citations);
      }
    } catch {
      // 工具选择失败不阻断回答
    }

    for (const citation of citations) {
      sendEvent(res, { type: 'citation', citation });
    }

    const userPrompt = chatUserPrompt({
      question,
      analysisJson: summarizeAnalysisForPrompt(analysis),
      toolResults,
      history: body.history ?? [],
    });

    let fullText = '';
    for await (const delta of streamChatText(config, {
      system: CHAT_SYSTEM,
      user: userPrompt,
      temperature: 0.2,
      signal: controller.signal,
    })) {
      if (closed) return;
      fullText += delta;
      sendEvent(res, { type: 'token', text: delta });
    }

    // 从回答中的 [c-xxx] / [基准1] 提取引用，方便前端展示
    const citedIds = new Set(fullText.match(/c-[\w-]+/g) ?? []);
    for (const id of citedIds) {
      const claim = analysis.claims.find((item) => item.id === id);
      if (!claim) continue;
      const evidence = analysis.evidence.find((item) => item.claimId === id);
      sendEvent(res, {
        type: 'citation',
        citation: {
          id,
          label: claim.metric,
          sourceName: evidence?.sourceName ?? analysis.sources[0]?.name ?? '原始材料',
          quote: evidence?.quote ?? claim.quote,
        },
      });
    }

    sendEvent(res, { type: 'done' });
  } catch (error) {
    const message = error instanceof Error ? error.message : '回答失败';
    console.error('[chat] failed:', message);
    if (!closed) {
      sendEvent(res, { type: 'error', message: `模型回答失败，已切换本地回答：${message}` });
      try {
        await streamLocal();
      } catch {
        // ignore
      }
      sendEvent(res, { type: 'done' });
    }
  } finally {
    endSSE(res);
  }
});

async function start(): Promise<void> {
  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      root: ROOT,
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const dist = path.join(ROOT, 'dist');
    app.use(express.static(dist, { index: false, maxAge: '1h' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(dist, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    const hasKey = Boolean(process.env.DEEPSEEK_API_KEY?.trim());
    console.info(`CitTabcula server: http://127.0.0.1:${PORT}`);
    console.info(`  model: ${modelLabel(resolveLLMConfig({}))} | server key: ${hasKey ? 'yes' : 'no'} | demo fallback: yes`);
  });
}

start().catch((error) => {
  console.error('Server failed to start:', error);
  process.exit(1);
});
