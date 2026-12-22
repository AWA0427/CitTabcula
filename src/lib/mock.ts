import type { AnalysisResult, ApiConfigResponse, ChatCitation, ChatRequest, StreamEvent } from '@shared/types';

/**
 * 本地 Mock 层
 *
 * 为什么需要它：
 * - 前端改造（视觉 / 交互 / 审查模式）不必等后端接口就绪；
 * - 没有后端、没有 API Key 时也能完整演示"上传 → 分析 → 看板 → 追问"；
 * - fixture 是真实后端产物（见 scripts/gen-mock-fixtures.mjs），字段不会漂移。
 *
 * 与真实契约保持一致：
 * - 事件类型、字段名、顺序都照抄服务端行为（stage → result → done），
 *   服务端只发已完成阶段，这里也不额外发 running，避免前端被 mock 惯坏。
 *
 * 开启方式：.env.local 里设置 VITE_USE_MOCK=1
 */

/** 开发期也支持用 ?mock=1 临时开启，免得在 Windows 上折腾环境变量 */
const viaQuery =
  import.meta.env.DEV &&
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('mock') === '1';

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === '1' || viaQuery;

/** 每个阶段之间的间隔；节奏太快看不出骨架屏，太慢演示拖沓 */
const STAGE_PACE_MS = 320;
/** 追问时每个片段之间的间隔 */
const TOKEN_PACE_MS = 26;

type DemoKey = 'consumer-q3' | 'saas-sprint' | 'marketing-roi';

/** 同一毫秒内连续跑两次也不会撞 id（历史列表按 id 去重） */
let runSequence = 0;

function abortError(): DOMException {
  return new DOMException('已取消', 'AbortError');
}

function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export { isAbort };

export interface MockSampleInput {
  demoCaseId?: string;
  title?: string;
  sourceName?: string;
}

/**
 * 取一份样例结果
 *
 * 96KB 的 fixture 用动态 import 加载，只在 mock 模式下才会下载，不进主包。
 */
export async function loadSample(input: MockSampleInput = {}): Promise<AnalysisResult> {
  const { CONSUMER_Q3, SAAS_SPRINT, MARKETING_ROI } = await import('../mocks/analysisSamples');
  const table: Record<DemoKey, AnalysisResult> = {
    'consumer-q3': CONSUMER_Q3,
    'saas-sprint': SAAS_SPRINT,
    'marketing-roi': MARKETING_ROI,
  };
  const key = (input.demoCaseId ?? 'consumer-q3') as DemoKey;
  const base = table[key] ?? CONSUMER_Q3;

  const title = input.title?.trim();
  const sourceName = input.sourceName?.trim();

  return {
    ...base,
    // 每次跑都换 id 与时间，历史列表才有多条记录，也更接近真实行为
    id: `mock-${key}-${Date.now().toString(36)}-${(runSequence += 1)}`,
    createdAt: new Date().toISOString(),
    title: title || base.title,
    sources: sourceName
      ? base.sources.map((source, index) => (index === 0 ? { ...source, name: sourceName } : source))
      : base.sources,
  };
}

/** 把一份静态结果回放成 SSE 事件序列，节奏与真实分析一致 */
export async function* replayAsEvents(
  result: AnalysisResult,
  options: { signal?: AbortSignal; pace?: number } = {},
): AsyncGenerator<StreamEvent> {
  const pace = options.pace ?? STAGE_PACE_MS;
  const steps = result.agentSteps;

  if (steps.length > 0) {
    yield { type: 'stage', step: steps[0] };
  }
  for (const step of steps.slice(1)) {
    await sleep(pace, options.signal);
    yield { type: 'stage', step };
  }

  await sleep(pace, options.signal);
  yield { type: 'result', data: result };
  yield { type: 'done' };
}

function chunkText(text: string, pieces: number): string[] {
  const size = Math.max(1, Math.ceil(text.length / pieces));
  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += size) {
    chunks.push(text.slice(i, i + size));
  }
  return chunks;
}

function citationFromClaim(analysis: AnalysisResult, claimId: string): ChatCitation | null {
  const claim = analysis.claims.find((item) => item.id === claimId);
  if (!claim) return null;
  const evidence = analysis.evidence.find((item) => item.claimId === claimId);
  return {
    id: claim.id,
    label: claim.metric,
    sourceName: evidence?.sourceName ?? analysis.sources[0]?.name ?? '原始材料',
    quote: evidence?.quote ?? claim.quote,
  };
}

/** 追问 Mock：基于看板已有主张组一段带引用的回答，再切成片段流出去 */
export async function* replayChat(
  request: ChatRequest,
  options: { signal?: AbortSignal; pace?: number } = {},
): AsyncGenerator<StreamEvent> {
  const pace = options.pace ?? TOKEN_PACE_MS;
  const analysis = request.analysis;
  const verified = analysis.claims.filter((claim) => claim.status === 'verified');
  const picked = verified.slice(0, 3);

  const citations = picked
    .map((claim) => citationFromClaim(analysis, claim.id))
    .filter((item): item is ChatCitation => Boolean(item));

  const lines = picked.map((claim) => `${claim.metric} ${claim.displayValue} [${claim.id}]`);
  const blocked = analysis.safety.blockedClaims;

  const answer = [
    '先说结论：当前材料里能直接引用的数字是这几个——',
    lines.length > 0 ? lines.join('、') + '。' : '当前材料没有提供可核对的数值。',
    blocked > 0
      ? `另有 ${blocked} 条主张因缺少基期、分母或公式被拦截，暂不进入摘要；建议先补齐去年同期数据，再判断同比口径。`
      : '所有主张都通过了引文与公式校验，仍建议人工复核业务口径。',
    '下一步：把上面被点名的指标按渠道拆一遍，看是哪一条渠道拉高了整体。',
    '',
    '（当前为本地 Mock 模式：回答由样例看板生成，不调用大模型。）',
  ].join('\n');

  for (const citation of citations) {
    yield { type: 'citation', citation };
  }

  for (const piece of chunkText(answer, 14)) {
    await sleep(pace, options.signal);
    yield { type: 'token', text: piece };
  }

  yield { type: 'done' };
}

/** mock 模式下后端不可达时的兜底配置，让设置页也能打开 */
export const MOCK_CONFIG: ApiConfigResponse = {
  demoMode: true,
  allowClientKey: true,
  hasServerKey: false,
  model: '本地 Mock 样例',
  baseUrl: 'mock://local',
  visionEnabled: false,
  authRequired: false,
  demoAccount: null,
  capabilities: { streaming: true, functionCalling: true, rag: true, vision: false },
};
