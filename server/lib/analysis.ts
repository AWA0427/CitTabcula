import type {
  ActionItem,
  AgentStep,
  AiCallLog,
  AiRuntimeInfo,
  AnalysisResult,
  AnalyzeRequest,
  ChartSpec,
  Claim,
  ClaimInput,
  ClaimStatus,
  CriticIssue,
  Evidence,
  Insight,
  KPI,
  RepairAttempt,
  RetrievedBenchmark,
  SourceDoc,
  TokenUsage,
  ToolCall,
} from '../../shared/types';
import { computeBenchmarkGaps } from './benchmarkGap';
import { computeCredibility } from './credibility';
import { buildDemoRun, getDemoCase } from './demo';
import { callChatJSON, type LLMConfig } from './llm';
import {
  CRITIC_SYSTEM,
  EXTRACTION_SYSTEM,
  PROMPT_VERSION,
  SYNTHESIS_SYSTEM,
  criticUserPrompt,
  extractionUserPrompt,
  synthesisUserPrompt,
} from './prompts';
import { searchBenchmarks } from './rag';
import { runRepairLoop } from './repair';
import { buildSafetyReport, detectPromptInjection, redactPII, summaryLeaksBlockedClaims, wrapUntrustedData } from './safety';
import {
  average,
  formatNumber,
  looksLikeCsv,
  locateQuote,
  numberAppearsInText,
  parseCsv,
  parseNumber,
  sleep,
  truncate,
} from './text';

/**
 * 分析流水线
 *
 * Demo 与 Live 共用同一套「证据 -> 校验 -> 检索 -> 综合 -> 质疑 -> 闸门」结构，
 * 区别只在于 Claim 的来源：内置案例 or 大模型抽取
 */

export interface AnalysisHooks {
  onStep?: (step: AgentStep) => void;
  onToken?: (text: string) => void;
  onCritic?: (critics: CriticIssue[]) => void;
  onRepair?: (repair: RepairAttempt) => void;
}

const CRITIC_SEVERITIES: ReadonlyArray<CriticIssue['severity']> = ['high', 'medium', 'low'];
const MAX_CRITICS = 6;

const MAX_DEMO_REPAIRS = 3;

/**
 * 演示 / 本地模式的修复记录：不调用模型，诚实记为「未能自动修复」（outcome = 'failed'），不伪造 fixed
 * 对未通过校验的主张（最多 3 条）各生成一条失败尝试，供前端质疑室展示「证据修复记录」区块
 */
function failedRepairsFromBlockedClaims(claims: Claim[]): RepairAttempt[] {
  const startedAt = now();
  const blocked = claims.filter((claim) => claim.status !== 'verified').slice(0, MAX_DEMO_REPAIRS);
  return blocked.map((claim, index) => ({
    id: `repair-${index + 1}`,
    claimId: claim.id,
    round: 1,
    before: claim.displayValue || truncate(claim.quote, 24),
    after: '',
    action: 'reextract',
    outcome: 'failed',
    durationMs: Math.max(0, Math.round(now() - startedAt)),
  }));
}

/** 【B23】多文档联合分析：把 text 与 extraTexts 用分隔线合并为一份材料 */
export function combineRequestText(request: Pick<AnalyzeRequest, 'text' | 'extraTexts'>): string {
  const extras = Array.isArray(request.extraTexts)
    ? request.extraTexts.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : [];
  if (extras.length === 0) return request.text;
  return [request.text, ...extras].join('\n\n---\n\n');
}

/** 【B10】长文本 Map-Reduce 参数：直通上限 24,000 字；超出后按 12,000 字窗口、500 字重叠切块，最多取前 3 块 */
const MAX_DIRECT_MATERIAL_CHARS = 24_000;
const CHUNK_SIZE = 12_000;
const CHUNK_OVERLAP = 500;
const MAX_EXTRACTION_CHUNKS = 3;

export function splitIntoChunks(text: string): string[] {
  const chunks: string[] = [];
  const stride = CHUNK_SIZE - CHUNK_OVERLAP;
  for (let index = 0; index < MAX_EXTRACTION_CHUNKS; index += 1) {
    const start = index * stride;
    if (start >= text.length) break;
    const end = Math.min(text.length, start + CHUNK_SIZE);
    chunks.push(text.slice(start, end));
    if (end >= text.length) break;
  }
  return chunks;
}

export function chunkCoveredChars(chunkCount: number): number {
  if (chunkCount <= 0) return 0;
  return (chunkCount - 1) * (CHUNK_SIZE - CHUNK_OVERLAP) + CHUNK_SIZE;
}

function claimDedupeKey(raw: ExtractedClaim): string {
  const metric = String(raw.metric ?? '').trim().toLowerCase();
  const value = raw.value === null || raw.value === undefined ? '' : String(raw.value).trim();
  return `${metric}|${value}`;
}

/** 规则兜底：由未通过数值校验的主张（blocked claims）的 criticNote 构造质疑 */
function criticsFromBlockedClaims(claims: Claim[]): CriticIssue[] {
  const blocked = claims.filter((claim) => claim.status !== 'verified').slice(0, MAX_CRITICS);
  return blocked.map((claim, index) => {
    const unsupported = claim.status === 'unsupported' || claim.status === 'conflict';
    return {
      id: `critic-${index + 1}`,
      claimId: claim.id,
      severity: unsupported ? 'high' : 'medium',
      type: claim.status === 'conflict' ? 'overclaim' : 'unsupported',
      // 确定性校验的结论较硬：引用不存在给高把握，数值/公式待复核给中等把握
      confidence: unsupported ? 0.9 : 0.6,
      note:
        claim.criticNote ||
        (unsupported
          ? '原文中未找到可逐字核对的引用，已拦截'
          : '引文存在，但数值或公式无法在原文中完整复核，需补充凭证'),
    };
  });
}

/**
 * 解析并清洗质疑官（真 LLM）返回的 issues：
 * 最多 6 条；claimId 不在 claims 里置 null；severity 仅接受 high/medium/low；
 * confidence 夹到 [0,1]（缺省 0.6）；note 为空或非法的条目丢弃；id 重新编号为 critic-1..
 * 返回 null 表示响应结构不合法（没有 issues 数组），调用方应走规则兜底
 */
function normalizeCriticIssues(payload: unknown, validClaimIds: Set<string>): CriticIssue[] | null {
  if (!payload || typeof payload !== 'object') return null;
  const rawList = Array.isArray(payload)
    ? payload
    : Array.isArray((payload as { issues?: unknown }).issues)
      ? ((payload as { issues: unknown[] }).issues)
      : null;
  if (!rawList) return null;

  const critics: CriticIssue[] = [];
  for (const item of rawList) {
    if (critics.length >= MAX_CRITICS) break;
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;

    const note = typeof record.note === 'string' ? record.note.trim() : '';
    if (!note) continue;

    const rawClaimId = typeof record.claimId === 'string' ? record.claimId.trim() : '';
    const claimId = rawClaimId && validClaimIds.has(rawClaimId) ? rawClaimId : null;

    const severity =
      typeof record.severity === 'string' && (CRITIC_SEVERITIES as readonly string[]).includes(record.severity)
        ? (record.severity as CriticIssue['severity'])
        : 'medium';

    const rawConfidence =
      typeof record.confidence === 'number'
        ? record.confidence
        : typeof record.confidence === 'string' && record.confidence.trim() !== ''
          ? Number(record.confidence)
          : Number.NaN;
    const confidence = Number.isFinite(rawConfidence) ? Math.min(1, Math.max(0, rawConfidence)) : 0.6;

    const type = typeof record.type === 'string' && record.type.trim() ? record.type.trim().slice(0, 40) : 'unsupported';

    critics.push({
      id: `critic-${critics.length + 1}`,
      claimId,
      severity,
      type,
      confidence,
      note: note.slice(0, 300),
    });
  }
  return critics;
}

function now(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

function makeSource(input: {
  id: string;
  name: string;
  kind: SourceDoc['kind'];
  content: string;
  rows?: SourceDoc['rows'];
}): SourceDoc {
  return {
    id: input.id,
    name: input.name,
    kind: input.kind,
    content: input.content,
    rows: input.rows,
    rowCount: input.rows?.length,
    charCount: input.content.length,
    createdAt: new Date().toISOString(),
  };
}

function tool(params: {
  name: string;
  label: string;
  args: Record<string, unknown>;
  result: string;
  durationMs: number;
  status?: ToolCall['status'];
}): ToolCall {
  return {
    id: `tool-${params.name}-${Math.random().toString(36).slice(2, 8)}`,
    name: params.name,
    label: params.label,
    args: params.args,
    result: params.result,
    durationMs: Math.max(1, Math.round(params.durationMs)),
    status: params.status ?? 'success',
  };
}

function step(params: {
  order: number;
  stage: AgentStep['stage'];
  title: string;
  detail: string;
  durationMs: number;
  tools?: ToolCall[];
  status?: AgentStep['status'];
}): AgentStep {
  return {
    id: `step-${params.order}-${params.stage}`,
    order: params.order,
    stage: params.stage,
    title: params.title,
    detail: params.detail,
    status: params.status ?? 'completed',
    durationMs: Math.max(1, Math.round(params.durationMs)),
    tools: params.tools ?? [],
  };
}

/** 安全算术求值器：只允许数字、括号和四则运算，绝不使用 eval */
export function evaluateArithmetic(expression: string): number | null {
  const normalized = expression
    .replace(/[，,]/g, '')
    .replace(/÷/g, '/')
    .replace(/×/g, '*')
    .replace(/−/g, '-')
    .replace(/[=＝]/g, '=')
    .replace(/%/g, '');
  // 只允许数字、空白、括号和四则运算符；出现字母/函数名/其他符号直接拒绝
  if (!/^[\d\s()+\-*/]+$/.test(normalized)) return null;
  const tokens = normalized.match(/\d+(?:\.\d+)?|[()+\-*/]/g);
  if (!tokens) return null;

  const values: number[] = [];
  const operators: string[] = [];
  const precedence: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2 };

  const apply = (): boolean => {
    const operator = operators.pop();
    const right = values.pop();
    const left = values.pop();
    if (operator === undefined || right === undefined || left === undefined) return false;
    switch (operator) {
      case '+':
        values.push(left + right);
        break;
      case '-':
        values.push(left - right);
        break;
      case '*':
        values.push(left * right);
        break;
      case '/':
        if (right === 0) return false;
        values.push(left / right);
        break;
      default:
        return false;
    }
    return true;
  };

  for (const token of tokens) {
    if (/^\d/.test(token)) {
      values.push(Number(token));
    } else if (token === '(') {
      operators.push(token);
    } else if (token === ')') {
      while (operators.length > 0 && operators[operators.length - 1] !== '(') {
        if (!apply()) return null;
      }
      if (operators.pop() !== '(') return null;
    } else {
      while (
        operators.length > 0 &&
        operators[operators.length - 1] !== '(' &&
        precedence[operators[operators.length - 1]] >= precedence[token]
      ) {
        if (!apply()) return null;
      }
      operators.push(token);
    }
  }
  while (operators.length > 0) {
    if (!apply()) return null;
  }
  return values.length === 1 && Number.isFinite(values[0]) ? values[0] : null;
}

/** 校验「公式 -> 值」是否成立，并容忍四舍五入与百分比表示差异 */
export function verifyFormula(formula: string, claimedValue: number | null): { ok: boolean; computed: number | null } {
  if (claimedValue === null) return { ok: false, computed: null };
  const left = formula.split('=')[0]?.trim() ?? formula;
  const computed = evaluateArithmetic(left);
  if (computed === null) return { ok: false, computed: null };
  const candidates = [computed, computed * 100, computed / 100];
  const ok = candidates.some(
    (candidate) => Math.abs(candidate - claimedValue) <= Math.max(0.05, Math.abs(claimedValue) * 0.001),
  );
  return { ok, computed };
}

function buildEvidenceForClaim(params: {
  claim: ClaimInput & { id: string };
  source: SourceDoc;
  index: number;
}): { claim: Claim; evidence: Evidence } {
  const { claim, source } = params;
  const location = locateQuote(source.content, claim.quote);
  const hasFormula = Boolean(claim.formula);
  const formulaCheck = hasFormula && claim.formula ? verifyFormula(claim.formula, claim.value) : null;
  const formulaNumbers = (claim.formula?.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  const formulaTraceable =
    formulaNumbers.length === 0 || formulaNumbers.every((number) => numberAppearsInText(number, location?.quote ?? ''));

  let status: ClaimStatus;
  if (!location) {
    status = 'unsupported';
  } else if (hasFormula) {
    status = formulaCheck?.ok && formulaTraceable ? 'verified' : 'partial';
  } else if (claim.value === null) {
    status = 'verified';
  } else {
    status = numberAppearsInText(claim.value, location.quote) ? 'verified' : 'partial';
  }

  const evidence: Evidence = {
    id: `ev-${claim.id}`,
    claimId: claim.id,
    sourceId: source.id,
    sourceName: source.name,
    start: location?.start,
    end: location?.end,
    quote: location?.quote ?? claim.quote,
    locator: location ? `第 ${paragraphOf(source.content, location.start)} 段` : '未在原文中定位',
    method: hasFormula ? 'computed' : 'direct_quote',
    formula: claim.formula,
    inputs: hasFormula
      ? [
          { label: '公式', value: claim.formula ?? '' },
          { label: '计算结果', value: formulaCheck?.computed != null ? formatNumber(formulaCheck.computed, 2) : '无法计算' },
        ]
      : undefined,
    confidence: status === 'verified' ? 0.98 : status === 'partial' ? 0.6 : 0.18,
    verified: status === 'verified',
    note:
      status === 'unsupported'
        ? '原文中未找到可逐字核对的引用，已拦截'
        : status === 'partial'
          ? hasFormula
            ? '公式或公式中的输入无法在原文中完整复核，需人工确认'
            : '引文存在，但数值未能在引文中直接核对'
          : undefined,
  };

  return {
    claim: {
      ...claim,
      text: `${claim.metric}：${claim.displayValue}`,
      status,
      confidence: evidence.confidence,
      evidenceIds: [evidence.id],
      criticNote: evidence.note,
    },
    evidence,
  };
}

function paragraphOf(content: string, index: number): number {
  return content.slice(0, index).split(/\n+/).filter((part) => part.trim().length > 0).length;
}

function retrievalQuery(title: string, claims: Claim[]): string {
  const metrics = claims
    .filter((claim) => claim.status === 'verified')
    .slice(0, 10)
    .map((claim) => `${claim.metric} ${claim.displayValue}`)
    .join(' ');
  return `${title} ${metrics}`.slice(0, 600);
}

function buildStepsForRun(params: {
  source: SourceDoc;
  claims: Claim[];
  benchmarks: RetrievedBenchmark[];
  kpis: KPI[];
  charts: ChartSpec[];
  mode: 'live' | 'demo';
  extractionMs: number;
  synthesisMs: number;
  injectionDetected: boolean;
  piiRedacted: number;
}): AgentStep[] {
  const { source, claims, benchmarks, kpis, charts, extractionMs, synthesisMs } = params;
  const verified = claims.filter((claim) => claim.status === 'verified');
  const blocked = claims.filter((claim) => claim.status === 'unsupported' || claim.status === 'partial');

  return [
    step({
      order: 1,
      stage: 'plan',
      title: '规划分析路径',
      detail:
        source.kind === 'csv'
          ? '识别为结构化数据：选择「列统计 + 异常检测 + 基准对标」路径'
          : '识别为叙事材料：选择「主张抽取 + 数值校验 + 基准检索」路径',
      durationMs: 24,
      tools: [
        tool({
          name: 'plan_analysis',
          label: '规划器',
          args: { kind: source.kind, chars: source.charCount, rows: source.rowCount ?? 0 },
          result: source.kind === 'csv' ? '结构化分析路径' : '叙事材料分析路径',
          durationMs: 24,
        }),
      ],
    }),
    step({
      order: 2,
      stage: 'parse',
      title: '解析与脱敏',
      detail: `读取 ${source.charCount.toLocaleString('zh-CN')} 字符${source.rowCount ? `、${source.rowCount} 行数据` : ''}；PII 脱敏 ${params.piiRedacted} 处`,
      durationMs: 38,
      tools: [
        tool({
          name: 'parse_document',
          label: '文档解析',
          args: { name: source.name, kind: source.kind },
          result: `${source.charCount} 字符 / ${source.rowCount ?? 0} 行`,
          durationMs: 38,
        }),
      ],
    }),
    step({
      order: 3,
      stage: 'extract',
      title: '抽取主张',
      detail: `得到 ${claims.length} 条候选主张；其中 ${verified.length} 条可直接核对，${blocked.length} 条需降级`,
      durationMs: extractionMs,
      tools: [
        tool({
          name: 'extract_claims',
          label: '证据抽取',
          args: { mode: params.mode, temperature: 0.1 },
          result: `${claims.length} 条候选，${verified.length} 条已核对`,
          durationMs: extractionMs,
        }),
      ],
    }),
    step({
      order: 4,
      stage: 'verify',
      title: '确定性数值校验',
      detail: '逐条检查引文是否存在、数字是否可回填、公式是否可复算；不通过的主张不会进入高管摘要',
      durationMs: 31,
      tools: [
        tool({
          name: 'verify_numeric_claim',
          label: '数值校验器',
          args: { claims: claims.length, method: 'quote + formula' },
          result: `${verified.length} 条通过，${blocked.length} 条标记待核实`,
          durationMs: 31,
        }),
      ],
    }),
    step({
      order: 5,
      stage: 'retrieve',
      title: '检索行业基准',
      detail: `BM25 召回 ${benchmarks.length} 条基准片段；引用只用于解释，不替代企业自身数据`,
      durationMs: 18,
      tools: [
        tool({
          name: 'search_benchmark',
          label: 'RAG 检索',
          args: { query: retrievalQuery(source.name, claims), topK: 3 },
          result: benchmarks.map((item) => item.title).join('；') || '无匹配',
          durationMs: 18,
        }),
      ],
    }),
    step({
      order: 6,
      stage: 'analyze',
      title: '综合经营看板',
      detail: `生成 ${kpis.length} 个 KPI、${charts.length} 个图表；所有图表都可以回到 claim`,
      durationMs: synthesisMs,
      tools: [
        tool({
          name: 'compose_dashboard',
          label: '看板综合',
          args: { kpis: kpis.length, charts: charts.length, mode: params.mode },
          result: '结构化看板已生成',
          durationMs: synthesisMs,
        }),
      ],
    }),
    step({
      order: 7,
      stage: 'critic',
      title: '质疑官复核',
      detail: `发现 ${blocked.length} 条需要降级或补充证据的主张；质疑记录会显示在证据链中`,
      durationMs: 27,
      tools: [
        tool({
          name: 'challenge_claims',
          label: '质疑官',
          args: { rules: ['unsupported', 'overclaim', 'target_as_actual'] },
          result: blocked.length > 0 ? blocked.map((claim) => claim.metric).join('、') : '未发现高风险问题',
          durationMs: 27,
        }),
      ],
    }),
    step({
      order: 8,
      stage: 'guard',
      title: '发布闸门',
      detail: params.injectionDetected
        ? '检测到疑似指令注入；已将来源材料隔离为不可信数据，工具调用仍受白名单约束'
        : '检查数值一致性、引用覆盖、待核实主张与 PII；通过后才允许导出报告',
      durationMs: 22,
      tools: [
        tool({
          name: 'publish_gate',
          label: '安全闸门',
          args: { requireCitation: true, blockUnsupported: true },
          result: `${verified.length} 条可发布，${blocked.length} 条被拦截`,
          durationMs: 22,
        }),
      ],
    }),
  ];
}

function finalizeResult(params: {
  title: string;
  subtitle: string;
  source: SourceDoc;
  summary: string;
  healthScore: number;
  claims: Claim[];
  evidence: Evidence[];
  kpis: KPI[];
  charts: ChartSpec[];
  insights: Insight[];
  actions: ActionItem[];
  benchmarks: RetrievedBenchmark[];
  steps: AgentStep[];
  critics?: CriticIssue[];
  repairs?: RepairAttempt[];
  mode: 'live' | 'demo' | 'local';
  model: string;
  aiCalls?: AiCallLog[];
  tokenUsage?: TokenUsage;
  temperature?: number;
  startedAt: number;
  piiRedacted: number;
  injectionDetected: boolean;
  truncatedChars?: number;
}): AnalysisResult {
  const safety = buildSafetyReport({
    claims: params.claims,
    evidence: params.evidence,
    piiRedacted: params.piiRedacted,
    injectionDetected: params.injectionDetected,
    truncatedChars: params.truncatedChars,
  });

  // 发布闸门：如果摘要泄露了被拦截的数字，替换为不含该数字的安全摘要
  const leaked = summaryLeaksBlockedClaims(params.summary, params.claims);
  let summary = params.summary;
  if (leaked.length > 0) {
    const verified = params.claims.filter((claim) => claim.status === 'verified').slice(0, 4);
    summary = `高管摘要已触发安全闸门：原摘要引用了 ${leaked.length} 条待核实数据当前可发布的确定结论为：${verified
      .map((claim) => `${claim.metric} ${claim.displayValue}`)
      .join('；')}其余结论需补充原始凭证后再发布`;
  }

  const ai: AiRuntimeInfo = {
    mode: params.mode,
    provider:
      params.mode === 'demo'
        ? '内置示例引擎'
        : params.mode === 'local'
          ? '本地启发式'
          : 'DeepSeek / OpenAI 兼容',
    model: params.model,
    called: params.mode === 'live' && (params.aiCalls?.length ?? 0) > 0,
    calls: params.aiCalls ?? [],
    note:
      params.mode === 'demo'
        ? '示例模式不调用大模型：用内置证据 + 本地校验，保证没 Key 也能演示'
        : params.mode === 'local'
          ? '未配置 API Key：只做规则抽取和本地校验，没有调用大模型'
          : '已调用模型完成抽取/综合；数字仍由本地校验器复核',
  };

  return {
    id: `analysis-${Date.now().toString(36)}`,
    title: params.title,
    subtitle: params.subtitle,
    summary,
    healthScore: params.healthScore,
    kpis: params.kpis,
    charts: params.charts,
    insights: params.insights,
    actions: params.actions,
    claims: params.claims,
    evidence: params.evidence,
    critics: params.critics ?? [],
    repairs: params.repairs ?? [],
    benchmarks: params.benchmarks,
    agentSteps: params.steps,
    safety,
    sources: [params.source],
    createdAt: new Date().toISOString(),
    mode: params.mode,
    model: params.model,
    ai,
    promptVersion: PROMPT_VERSION,
    temperature: params.temperature,
    credibility: computeCredibility({ critics: params.critics, repairs: params.repairs }),
    benchmarkGaps: computeBenchmarkGaps(params.claims, params.benchmarks),
    ...(params.tokenUsage ? { tokenUsage: params.tokenUsage } : {}),
    elapsedMs: Math.round(now() - params.startedAt),
  };
}

/** 演示模式：完整跑通证据链、检索、质疑与安全闸门，不依赖网络 */
export async function runDemoAnalysis(caseId: string, hooks: AnalysisHooks = {}): Promise<AnalysisResult> {
  const startedAt = now();
  const run = buildDemoRun(caseId);

  await sleep(90);
  const planStep = step({
    order: 1,
    stage: 'plan',
    title: '规划分析路径',
    detail: '识别为叙事材料：选择「主张抽取 + 数值校验 + 基准检索」路径',
    durationMs: 24,
    tools: [
      tool({
        name: 'plan_analysis',
        label: '规划器',
        args: { kind: 'transcript', caseId },
        result: '叙事材料分析路径',
        durationMs: 24,
      }),
    ],
  });
  hooks.onStep?.(planStep);

  await sleep(90);
  const parseStep = step({
    order: 2,
    stage: 'parse',
    title: '解析与脱敏',
    detail: `读取 ${run.source.charCount.toLocaleString('zh-CN')} 字符；示例材料已完成 PII 检查`,
    durationMs: 38,
    tools: [
      tool({
        name: 'parse_document',
        label: '文档解析',
        args: { name: run.source.name, kind: run.source.kind },
        result: `${run.source.charCount} 字符`,
        durationMs: 38,
      }),
    ],
  });
  hooks.onStep?.(parseStep);

  await sleep(140);
  const verified = run.claims.filter((claim) => claim.status === 'verified');
  const extractStep = step({
    order: 3,
    stage: 'extract',
    title: '抽取主张',
    detail: `从案例材料中抽取 ${run.claims.length} 条主张，全部带原文引用`,
    durationMs: 186,
    tools: [
      tool({
        name: 'extract_claims',
        label: '证据抽取',
        args: { mode: 'demo', claims: run.claims.length },
        result: `${run.claims.length} 条候选`,
        durationMs: 186,
      }),
    ],
  });
  hooks.onStep?.(extractStep);

  await sleep(120);
  const verifyStep = step({
    order: 4,
    stage: 'verify',
    title: '确定性数值校验',
    detail: `逐条比对引文与公式：${verified.length} 条通过，${run.claims.length - verified.length} 条标记待核实`,
    durationMs: 31,
    tools: [
      tool({
        name: 'verify_numeric_claim',
        label: '数值校验器',
        args: { claims: run.claims.length, method: 'quote + formula' },
        result: `${verified.length} 条通过`,
        durationMs: 31,
      }),
    ],
  });
  hooks.onStep?.(verifyStep);

  await sleep(150);
  const benchmarks = searchBenchmarks(retrievalQuery(run.title, run.claims), 3);
  const retrieveStep = step({
    order: 5,
    stage: 'retrieve',
    title: '检索行业基准',
    detail: `BM25 召回 ${benchmarks.length} 条基准片段，用于解释而非替代企业数据`,
    durationMs: 18,
    tools: [
      tool({
        name: 'search_benchmark',
        label: 'RAG 检索',
        args: { query: retrievalQuery(run.title, run.claims), topK: 3 },
        result: benchmarks.map((item) => item.title).join('；') || '无匹配',
        durationMs: 18,
      }),
    ],
  });
  hooks.onStep?.(retrieveStep);

  await sleep(160);
  const analyzeStep = step({
    order: 6,
    stage: 'analyze',
    title: '综合经营看板',
    detail: `生成 ${run.kpis.length} 个 KPI、${run.charts.length} 个图表`,
    durationMs: 210,
    tools: [
      tool({
        name: 'compose_dashboard',
        label: '看板综合',
        args: { kpis: run.kpis.length, charts: run.charts.length },
        result: '结构化看板已生成',
        durationMs: 210,
      }),
    ],
  });
  hooks.onStep?.(analyzeStep);

  await sleep(120);
  const blocked = run.claims.filter((claim) => claim.status !== 'verified');
  // 示例模式不调用真 LLM：用未通过校验主张的 criticNote 构造质疑，保证无 Key 也有内容
  const critics = criticsFromBlockedClaims(run.claims);
  // 无 Key 不调模型：修复记录诚实记为「未能自动修复」，不伪造 fixed 结果
  const repairs = failedRepairsFromBlockedClaims(run.claims);
  const criticStep = step({
    order: 7,
    stage: 'critic',
    title: '质疑官复核',
    detail: `质疑官拦截 ${blocked.length} 条高风险主张；其中同比口径缺少基期，已从高管摘要移除`,
    durationMs: 27,
    tools: [
      tool({
        name: 'challenge_claims',
        label: '质疑官',
        args: { rules: ['unsupported', 'overclaim', 'target_as_actual'] },
        result: blocked.map((claim) => claim.metric).join('、') || '未发现高风险问题',
        durationMs: 27,
      }),
    ],
  });
  hooks.onCritic?.(critics);
  hooks.onStep?.(criticStep);

  await sleep(100);
  const guardStep = step({
    order: 8,
    stage: 'guard',
    title: '发布闸门',
    detail: '检查数值一致性、引用覆盖、待核实主张与 PII；通过后才允许导出报告',
    durationMs: 22,
    tools: [
      tool({
        name: 'publish_gate',
        label: '安全闸门',
        args: { requireCitation: true, blockUnsupported: true },
        result: `${verified.length} 条可发布，${blocked.length} 条被拦截`,
        durationMs: 22,
      }),
    ],
  });
  hooks.onStep?.(guardStep);

  return finalizeResult({
    title: run.title,
    subtitle: run.subtitle,
    source: run.source,
    summary: run.summary,
    healthScore: run.healthScore,
    claims: run.claims,
    evidence: run.evidence,
    kpis: run.kpis,
    charts: run.charts,
    insights: run.insights,
    actions: run.actions,
    benchmarks,
    steps: [planStep, parseStep, extractStep, verifyStep, retrieveStep, analyzeStep, criticStep, guardStep],
    critics,
    repairs,
    mode: 'demo',
    model: 'EvidenceFlow Demo Engine',
    startedAt,
    piiRedacted: 0,
    injectionDetected: false,
  });
}

interface ExtractedClaim {
  metric?: string;
  value?: number | string | null;
  displayValue?: string;
  unit?: string;
  quote?: string;
  category?: string;
  formula?: string | null;
}

interface ExtractionResponse {
  title?: string;
  subtitle?: string;
  claims?: ExtractedClaim[];
}

/** 从一句话中挑选经营指标数值：优先带单位/百分号的数字，跳过 4 位年份与日期 */
function pickMetricNumber(sentence: string): { value: number; display: string } | null {
  const pattern = /([-+]?\d[\d,，]*(?:\.\d+)?)\s*(%|万|亿|元|ms|s|分钟|个|条|点|倍)?/g;
  const candidates: Array<{ value: number; raw: string; unit: string; display: string; after: string }> = [];
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(sentence))) {
    const raw = match[1];
    const value = Number(raw.replace(/[,，]/g, ''));
    if (!Number.isFinite(value)) continue;
    const unit = match[2] ?? '';
    candidates.push({
      value,
      raw,
      unit,
      display: `${raw}${unit ? ` ${unit}` : ''}`,
      after: sentence.charAt(pattern.lastIndex),
    });
  }
  const withUnit = candidates.find((candidate) => candidate.unit);
  if (withUnit) return { value: withUnit.value, display: withUnit.display };
  const bare = candidates.find((candidate) => {
    const digits = candidate.raw.replace(/[,，]/g, '');
    const looksLikeYear = /^\d{4}$/.test(digits) && candidate.value >= 1900 && candidate.value <= 2100;
    const looksLikeDate = /[年日月/-]/.test(candidate.after);
    return !looksLikeYear && !looksLikeDate;
  });
  return bare ? { value: bare.value, display: bare.display } : null;
}

/** 无 Key / 模型失败时的启发式抽取：只抓「一句话里同时有指标词和数字」的片段 */
export function heuristicExtract(text: string): ExtractedClaim[] {
  const sentences = text
    .split(/(?<=[！？；\n])/)
    .map((sentence) => sentence.trim())
    // 阈值 5：让「净利率为9%」「退货率为9%」这类短句也能被抽取（原阈值 8 会整句丢弃）
    .filter((sentence) => sentence.length >= 5);

  const claims: ExtractedClaim[] = [];
  for (const sentence of sentences) {
    const picked = pickMetricNumber(sentence);
    if (!picked) continue;
    const metricMatch = sentence.match(
      /([\u4e00-\u9fa5A-Za-z0-9（）()·/]{2,24}?)(?:为|是|达到|完成|录得|降至|提升至|增长|下降|环比|同比|：|:)\s*[-+]?[\d,，.]+\s*(?:%|万|亿|元|ms|s|分钟|个|条|点|倍)?/,
    );
    const metric = (metricMatch?.[1] ?? sentence.slice(0, 16)).replace(/[，；：]/g, '').trim();
    claims.push({
      metric,
      value: picked.value,
      displayValue: picked.display,
      quote: sentence,
      category: '自动抽取',
      formula: null,
    });
    if (claims.length >= 18) break;
  }
  return claims;
}

function defaultKpis(claims: Claim[]): KPI[] {
  return claims
    .filter((claim) => claim.status === 'verified' && claim.value !== null)
    .slice(0, 4)
    .map((claim, index) => ({
      id: `kpi-${index}`,
      label: claim.metric,
      value: String(claim.value),
      unit: claim.unit,
      change: claim.formula ? '公式可复算' : '原文可核对',
      trend: 'neutral' as const,
      description: truncate(claim.quote, 64),
      claimId: claim.id,
    }));
}

function defaultChart(claims: Claim[]): ChartSpec[] {
  const numeric = claims.filter((claim) => claim.status === 'verified' && claim.value !== null).slice(0, 8);
  if (numeric.length < 2) return [];
  return [
    {
      id: 'chart-auto',
      title: '已核验指标一览',
      type: 'bar',
      description: '仅展示通过原文或公式校验的数值，未通过的主张不进入图表',
      categories: numeric.map((claim) => claim.metric.slice(0, 12)),
      series: [{ name: '数值', data: numeric.map((claim) => Number(claim.value)), color: 'var(--accent)' }],
      claimIds: numeric.map((claim) => claim.id),
    },
  ];
}

function defaultAnalysisFromClaims(params: {
  title: string;
  subtitle: string;
  claims: Claim[];
}): { summary: string; healthScore: number; kpis: KPI[]; charts: ChartSpec[]; insights: Insight[]; actions: ActionItem[] } {
  const verified = params.claims.filter((claim) => claim.status === 'verified');
  const blocked = params.claims.filter((claim) => claim.status !== 'verified');
  const summary =
    verified.length > 0
      ? `本次材料共抽取 ${params.claims.length} 条主张，其中 ${verified.length} 条通过原文或公式校验可确认的关键指标包括：${verified
          .slice(0, 4)
          .map((claim) => `${claim.metric} ${claim.displayValue}`)
          .join('；')}${blocked.length > 0 ? `另有 ${blocked.length} 条主张因缺少引用或基期数据被标记为待核实，未进入高管结论` : ''}`
      : '材料中没有找到可逐字核对的量化主张建议补充带明确数字与口径的经营数据后重新分析';

  const insights: Insight[] =
    verified.length > 0
      ? [
          {
            id: 'ins-auto-1',
            title: '先看可核对的事实，再谈判断',
            body: `当前证据最强的是「${verified[0].metric}」：${verified[0].displayValue}其余结论需要补充分母、时间窗口或对照期后再下判断`,
            impact: 'high',
            category: '分析结论',
            claimIds: [verified[0].id],
          },
        ]
      : [];

  return {
    summary,
    healthScore: verified.length === 0 ? 35 : Math.min(88, 55 + verified.length * 3),
    kpis: defaultKpis(params.claims),
    charts: defaultChart(params.claims),
    insights,
    actions: [],
  };
}

/** 实时模式：DeepSeek 抽取 -> 确定性校验 -> BM25 检索 -> LLM 综合 -> 闸门 */
export async function runLiveAnalysis(
  request: AnalyzeRequest,
  config: LLMConfig,
  hooks: AnalysisHooks = {},
): Promise<AnalysisResult> {
  const startedAt = now();
  // 【F13-B4】请求温度：夹到 [0,1]；未传则用默认
  const requestTemperature =
    typeof request.temperature === 'number' && Number.isFinite(request.temperature)
      ? Math.min(1, Math.max(0, request.temperature))
      : undefined;
  // 汇总本次所有 LLM 调用（extract / synthesis / critic / repair）的 token 用量
  let promptTokens = 0;
  let completionTokens = 0;
  const trackedConfig: LLMConfig = {
    ...config,
    onUsage: (usage) => {
      promptTokens += usage.prompt;
      completionTokens += usage.completion;
    },
  };
  const sourceName = request.sourceName?.trim() || '未命名材料.txt';
  // 【B23】多文档联合分析：text + extraTexts 合并后再脱敏与切块
  const combinedText = combineRequestText(request);
  const kind: SourceDoc['kind'] = request.kind ?? (looksLikeCsv(combinedText) ? 'csv' : 'transcript');
  const redaction = redactPII(combinedText);
  const injection = detectPromptInjection(redaction.text);
  const safeText = redaction.text;
  const hasExtraDocs = Array.isArray(request.extraTexts) && request.extraTexts.some((item) => typeof item === 'string' && item.trim().length > 0);
  const parsedCsv = kind === 'csv' && !hasExtraDocs ? parseCsv(safeText) : null;
  const source = makeSource({
    id: `src-${Date.now().toString(36)}`,
    name: sourceName,
    kind,
    content: safeText,
    rows: request.rows ?? parsedCsv?.rows,
  });

  const planStep = step({
    order: 1,
    stage: 'plan',
    title: '规划分析路径',
    detail: kind === 'csv' ? '识别为结构化数据：列统计 + 指标校验 + 基准对标' : '识别为叙事材料：主张抽取 + 数值校验 + 基准检索',
    durationMs: 21,
    tools: [
      tool({
        name: 'plan_analysis',
        label: '规划器',
        args: { kind, chars: source.charCount, rows: source.rowCount ?? 0, injection: injection.detected },
        result: kind === 'csv' ? '结构化分析路径' : '叙事材料分析路径',
        durationMs: 21,
      }),
    ],
  });
  hooks.onStep?.(planStep);

  const parseStep = step({
    order: 2,
    stage: 'parse',
    title: '解析与脱敏',
    detail: `读取 ${source.charCount.toLocaleString('zh-CN')} 字符${source.rowCount ? `、${source.rowCount} 行` : ''}；脱敏 ${redaction.count} 处`,
    durationMs: 35,
    tools: [
      tool({
        name: 'parse_document',
        label: '文档解析',
        args: { name: sourceName, kind },
        result: `${source.charCount} 字符${parsedCsv ? ` / ${parsedCsv.rows.length} 行` : ''}`,
        durationMs: 35,
      }),
    ],
  });
  hooks.onStep?.(parseStep);

  hooks.onStep?.(
    step({ order: 3, stage: 'extract', title: '抽取主张', detail: '正在调用模型抽取主张…', durationMs: 0, status: 'running' }),
  );
  const extractionStart = now();
  const aiCalls: AiCallLog[] = [];
  let extractionFailed = false;
  let extraction: ExtractionResponse;
  const rowHint = parsedCsv
    ? [
        `列：${parsedCsv.headers.join(' / ')}`,
        summarizeSeries(parsedCsv.rows),
        splitRowsForPrompt(source) ? `${splitRowsForPrompt(source)}` : '',
      ]
        .filter(Boolean)
        .join('\n')
    : undefined;

  // 现有截断逻辑：<=24,000 字直通；分块全部失败时也回退到这里
  const extractOnce = async (): Promise<ExtractionResponse> => {
    try {
      return await callChatJSON<ExtractionResponse>(trackedConfig, {
        system: EXTRACTION_SYSTEM,
        user: extractionUserPrompt(wrapUntrustedData(safeText), kind, rowHint),
        temperature: requestTemperature ?? 0.05,
        maxTokens: 2600,
      });
    } catch {
      extractionFailed = true;
      return { title: request.title, claims: heuristicExtract(safeText) };
    }
  };

  // 【B10】长文本 Map-Reduce：>24,000 字时按 12,000 字窗口（500 字重叠）切块，最多前 3 块分别抽取后合并去重
  const chunks = safeText.length > MAX_DIRECT_MATERIAL_CHARS ? splitIntoChunks(safeText) : [];
  let chunkedUsed = false;
  if (chunks.length > 0) {
    const mergedClaims: ExtractedClaim[] = [];
    const seenKeys = new Set<string>();
    let succeededChunks = 0;
    let chunkTitle: string | undefined;
    let chunkSubtitle: string | undefined;
    for (const chunk of chunks) {
      try {
        const partial = await callChatJSON<ExtractionResponse>(trackedConfig, {
          system: EXTRACTION_SYSTEM,
          user: extractionUserPrompt(wrapUntrustedData(chunk), kind, undefined),
          temperature: requestTemperature ?? 0.05,
          maxTokens: 2600,
        });
        succeededChunks += 1;
        if (!chunkTitle && partial.title) chunkTitle = partial.title;
        if (!chunkSubtitle && partial.subtitle) chunkSubtitle = partial.subtitle;
        for (const raw of partial.claims ?? []) {
          if (!raw || typeof raw !== 'object') continue;
          const key = claimDedupeKey(raw);
          if (seenKeys.has(key)) continue;
          seenKeys.add(key);
          mergedClaims.push(raw);
        }
      } catch {
        // 单块失败不影响其他块；全部块都失败时回退现有截断逻辑
      }
    }
    if (succeededChunks > 0) {
      chunkedUsed = true;
      extraction = { title: chunkTitle ?? request.title, subtitle: chunkSubtitle, claims: mergedClaims };
    } else {
      extraction = await extractOnce();
    }
  } else {
    extraction = await extractOnce();
  }
  aiCalls.push({
    stage: 'extract',
    model: config.model,
    durationMs: Math.round(now() - extractionStart),
    status: extractionFailed ? 'failed' : 'success',
  });

  const rawClaims = (extraction.claims ?? []).slice(0, 28);
  const claims: Claim[] = [];
  const evidence: Evidence[] = [];
  rawClaims.forEach((raw, index) => {
    if (!raw.quote || !raw.metric) return;
    const value = parseNumber(raw.value);
    const claimInput: ClaimInput & { id: string } = {
      id: `c-${index + 1}`,
      metric: String(raw.metric).slice(0, 40),
      value,
      displayValue: String(raw.displayValue || (value !== null ? formatNumber(value, 2) : '—')),
      unit: raw.unit,
      quote: String(raw.quote).slice(0, 600),
      category: raw.category || '未分类',
      formula: raw.formula || undefined,
    };
    const built = buildEvidenceForClaim({ claim: claimInput, source, index });
    claims.push(built.claim);
    evidence.push(built.evidence);
  });

  if (claims.length === 0) {
    throw new Error('模型未能从材料中抽取出可核对的主张请补充带明确数字和口径的文本，或在设置中切换演示模式');
  }

  const extractStep = step({
    order: 3,
    stage: 'extract',
    title: '抽取主张',
    detail: chunkedUsed
      ? `已分块处理（${chunks.length} 块 Map-Reduce）：模型抽取 ${claims.length} 条候选主张；每条都必须提供原文引用`
      : `模型抽取 ${claims.length} 条候选主张；每条都必须提供原文引用`,
    durationMs: now() - extractionStart,
    tools: [
      tool({
        name: 'extract_claims',
        label: '证据抽取',
        args: {
          model: config.model,
          temperature: 0.05,
          ...(chunkedUsed ? { chunked: true, chunks: chunks.length, window: CHUNK_SIZE, overlap: CHUNK_OVERLAP } : {}),
        },
        result: chunkedUsed ? `${claims.length} 条候选（${chunks.length} 块合并去重）` : `${claims.length} 条候选`,
        durationMs: now() - extractionStart,
      }),
    ],
  });
  hooks.onStep?.(extractStep);

  const verifyStart = now();
  const verifiedCount = claims.filter((claim) => claim.status === 'verified').length;
  const verifyStep = step({
    order: 4,
    stage: 'verify',
    title: '确定性数值校验',
    detail: `逐条检查引文、数字与公式：${verifiedCount} 条通过，${claims.length - verifiedCount} 条降级`,
    durationMs: now() - verifyStart,
    tools: [
      tool({
        name: 'verify_numeric_claim',
        label: '数值校验器',
        args: { claims: claims.length, method: 'quote + formula' },
        result: `${verifiedCount} 条通过`,
        durationMs: now() - verifyStart,
      }),
    ],
  });
  hooks.onStep?.(verifyStep);

  hooks.onStep?.(
    step({ order: 5, stage: 'retrieve', title: '检索行业基准', detail: '正在检索行业基准…', durationMs: 0, status: 'running' }),
  );
  const retrieveStart = now();
  const benchmarks = searchBenchmarks(retrievalQuery(request.title || extraction.title || sourceName, claims), 3);
  const retrieveStep = step({
    order: 5,
    stage: 'retrieve',
    title: '检索行业基准',
    detail: `BM25 召回 ${benchmarks.length} 条基准片段`,
    durationMs: now() - retrieveStart,
    tools: [
      tool({
        name: 'search_benchmark',
        label: 'RAG 检索',
        args: { query: retrievalQuery(request.title || sourceName, claims), topK: 3 },
        result: benchmarks.map((item) => item.title).join('；') || '无匹配',
        durationMs: now() - retrieveStart,
      }),
    ],
  });
  hooks.onStep?.(retrieveStep);

  hooks.onStep?.(
    step({ order: 6, stage: 'analyze', title: '综合经营看板', detail: '正在综合经营看板…', durationMs: 0, status: 'running' }),
  );
  const synthesisStart = now();
  let synthesisFailed = false;
  let synthesis: {
    summary?: string;
    healthScore?: number;
    kpis?: KPI[];
    charts?: ChartSpec[];
    insights?: Insight[];
    actions?: ActionItem[];
  } = {};
  try {
    synthesis = await callChatJSON(trackedConfig, {
      system: SYNTHESIS_SYSTEM,
      user: synthesisUserPrompt({
        title: request.title || extraction.title || sourceName,
        claims,
        benchmarks,
      }),
      temperature: requestTemperature ?? 0.2,
      maxTokens: 3200,
    });
  } catch {
    synthesisFailed = true;
    synthesis = {};
  }
  aiCalls.push({
    stage: 'compose',
    model: config.model,
    durationMs: Math.round(now() - synthesisStart),
    status: synthesisFailed ? 'failed' : 'success',
  });

  const fallback = defaultAnalysisFromClaims({
    title: request.title || extraction.title || sourceName,
    subtitle: extraction.subtitle || (kind === 'csv' ? '结构化数据' : '经营材料'),
    claims,
  });

  const validClaimIds = new Set(claims.map((claim) => claim.id));
  const KPI_TRENDS: ReadonlyArray<KPI['trend']> = ['up', 'down', 'neutral'];
  const INSIGHT_IMPACTS: ReadonlyArray<Insight['impact']> = ['high', 'medium', 'low'];
  const ACTION_PRIORITIES: ReadonlyArray<ActionItem['priority']> = ['urgent', 'high', 'normal'];
  const ACTION_STATUSES: ReadonlyArray<ActionItem['status']> = ['pending', 'in_progress', 'completed'];

  // SYNTHESIS_SYSTEM 的输出结构里没有 id / status 等字段：保留原有 filter 后统一补齐并归一化，避免运行时 undefined
  const kpis: KPI[] = (synthesis.kpis ?? [])
    .filter((kpi) => !kpi.claimId || validClaimIds.has(kpi.claimId))
    .slice(0, 4)
    .map((kpi, index) => ({
      ...kpi,
      id: `kpi-live-${index}`,
      trend: KPI_TRENDS.includes(kpi.trend) ? kpi.trend : 'neutral',
      description: kpi.description ?? '',
    }));
  const charts: ChartSpec[] = (synthesis.charts ?? [])
    .map((chart) => {
      const categories = (chart.categories ?? []).slice(0, 10);
      return {
        ...chart,
        categories,
        series: (chart.series ?? [])
          .map((series) => ({
            ...series,
            data: (series.data ?? []).map((value) => Number(value)).filter((value) => Number.isFinite(value)),
          }))
          // 长度不一致的 series 直接丢弃：宁可少画一条，也不画错位图
          .filter((series) => series.data.length > 0 && series.data.length === categories.length),
        claimIds: (chart.claimIds ?? []).filter((id) => validClaimIds.has(id)),
      };
    })
    .filter((chart) => ['bar', 'line', 'pie', 'funnel'].includes(chart.type) && chart.categories.length > 0 && chart.series.length > 0)
    .slice(0, 3)
    .map((chart, index) => ({
      ...chart,
      id: `chart-live-${index}`,
      description: chart.description ?? '',
    }));
  const insights: Insight[] = (synthesis.insights ?? [])
    .filter((insight) => insight.title && insight.body)
    .map((insight) => ({ ...insight, claimIds: (insight.claimIds ?? []).filter((id) => validClaimIds.has(id)) }))
    .slice(0, 5)
    .map((insight, index) => ({
      ...insight,
      id: `insight-live-${index}`,
      impact: INSIGHT_IMPACTS.includes(insight.impact) ? insight.impact : 'medium',
      category: insight.category || '综合',
    }));
  const actions: ActionItem[] = (synthesis.actions ?? [])
    .filter((action) => action.task)
    .slice(0, 6)
    .map((action, index) => ({
      ...action,
      id: `action-live-${index}`,
      owner: action.owner ?? '',
      deadline: action.deadline ?? '',
      priority: ACTION_PRIORITIES.includes(action.priority) ? action.priority : 'normal',
      status: ACTION_STATUSES.includes(action.status) ? action.status : 'pending',
    }));

  const analyzeStep = step({
    order: 6,
    stage: 'analyze',
    title: '综合经营看板',
    detail: `生成 ${kpis.length || fallback.kpis.length} 个 KPI、${charts.length || fallback.charts.length} 个图表`,
    durationMs: now() - synthesisStart,
    tools: [
      tool({
        name: 'compose_dashboard',
        label: '看板综合',
        args: { model: config.model, claims: claims.length },
        result: '结构化看板已生成',
        durationMs: now() - synthesisStart,
      }),
    ],
  });
  hooks.onStep?.(analyzeStep);

  const summary = synthesis.summary || fallback.summary;
  const effectiveInsights = insights.length > 0 ? insights : fallback.insights;

  hooks.onStep?.(
    step({ order: 7, stage: 'critic', title: '质疑官复核', detail: '质疑官正在复核…', durationMs: 0, status: 'running' }),
  );
  const criticStart = now();
  const blocked = claims.filter((claim) => claim.status !== 'verified');
  for (const claim of blocked) {
    if (!claim.criticNote) {
      claim.criticNote =
        claim.status === 'unsupported'
          ? '原文中未找到可逐字核对的引用，已拦截'
          : '引文存在，但数值或公式无法在原文中完整复核，需补充凭证';
    }
  }

  // 真 LLM 质疑官（Red Team）：独立于生成角色，针对高管摘要与洞察发起对抗质疑
  let critics: CriticIssue[] = [];
  let criticFromLLM = false;
  try {
    const criticPayload = await callChatJSON<unknown>(trackedConfig, {
      system: CRITIC_SYSTEM,
      user: criticUserPrompt(summary, effectiveInsights),
    });
    const parsed = normalizeCriticIssues(criticPayload, validClaimIds);
    if (parsed === null) {
      throw new Error('质疑官返回格式无法解析');
    }
    critics = parsed;
    criticFromLLM = true;
  } catch {
    // 质疑官调用失败：降级为规则质疑，用未通过校验主张的 criticNote 兜底
    critics = criticsFromBlockedClaims(claims);
    criticFromLLM = false;
  }
  const criticMs = now() - criticStart;

  const criticStep = step({
    order: 7,
    stage: 'critic',
    title: '质疑官复核',
    detail: criticFromLLM
      ? `真 LLM 质疑官（红队）复核完成：提出 ${critics.length} 条质疑${
          blocked.length > 0 ? `；另有 ${blocked.length} 条主张未通过数值校验` : ''
        }`
      : `真 LLM 质疑官调用失败，已降级为规则质疑：由 ${blocked.length} 条未通过数值校验的主张生成 ${critics.length} 条质疑`,
    durationMs: criticMs,
    tools: [
      tool({
        name: 'challenge_claims',
        label: '质疑官',
        args: {
          model: config.model,
          source: criticFromLLM ? 'llm' : 'rule_fallback',
          rules: ['unsupported', 'overclaim', 'causal', 'denominator', 'target_as_actual', 'outdated'],
        },
        result: criticFromLLM
          ? `真 LLM 质疑 ${critics.length} 条${critics.length > 0 ? `：${critics.map((item) => item.type).join('、')}` : '（未提出新质疑）'}`
          : `规则降级 ${critics.length} 条：${blocked.map((claim) => claim.metric).join('、') || '未发现高风险问题'}`,
        durationMs: criticMs,
        status: criticFromLLM ? 'success' : 'failed',
      }),
    ],
  });
  hooks.onCritic?.(critics);
  // 【F13-B2】把质疑类型回填到对应 claim（只接受六类枚举）
  for (const issue of critics) {
    if (!issue.claimId) continue;
    const target = claims.find((claim) => claim.id === issue.claimId);
    if (!target) continue;
    const type = issue.type as Claim['criticType'];
    if (
      type === 'unsupported' ||
      type === 'overclaim' ||
      type === 'causal' ||
      type === 'denominator' ||
      type === 'target_as_actual' ||
      type === 'outdated'
    ) {
      target.criticType = type;
    }
  }
  hooks.onStep?.(criticStep);

  // 证据修复回路：质疑之后、发布闸门之前，对未通过校验的主张回原文重抽取并做确定性校验
  hooks.onStep?.(
    step({ order: 8, stage: 'critic', title: '证据修复回路', detail: '正在回原文重抽取并校验…', durationMs: 0, status: 'running' }),
  );
  const repairStart = now();
  let repairs: RepairAttempt[] = [];
  let fixedClaimIds: string[] = [];
  try {
    const repairOutcome = await runRepairLoop({
      claims,
      critics,
      source,
      config: trackedConfig,
      onAttempt: (attempt) => {
        hooks.onRepair?.(attempt);
      },
    });
    repairs = repairOutcome.repairs;
    fixedClaimIds = repairOutcome.fixedClaimIds;

    // 修复成功的主张：用修正后的 value / quote 重建证据与状态（重新走引文 + 数值 + 公式校验）
    for (const claimId of fixedClaimIds) {
      const claimIndex = claims.findIndex((claim) => claim.id === claimId);
      if (claimIndex < 0) continue;
      const rebuilt = buildEvidenceForClaim({ claim: claims[claimIndex], source, index: claimIndex });
      claims[claimIndex] = rebuilt.claim;
      const evidenceIndex = evidence.findIndex((item) => item.claimId === claimId);
      if (evidenceIndex >= 0) evidence[evidenceIndex] = rebuilt.evidence;
      else evidence.push(rebuilt.evidence);
    }
  } catch {
    // 修复回路任何异常都不影响主流程：保留已收集到的记录，继续走发布闸门
    repairs = repairs.slice();
  }
  const repairMs = now() - repairStart;

  const fixedCount = repairs.filter((item) => item.outcome === 'fixed').length;
  const verifiedAfterRepair = claims.filter((claim) => claim.status === 'verified').length;
  const blockedAfterRepair = claims.length - verifiedAfterRepair;

  const repairStep = step({
    order: 8,
    stage: 'critic',
    title: '证据修复回路',
    detail:
      repairs.length === 0
        ? blocked.length === 0
          ? '所有主张均已通过确定性校验，无需修复'
          : '未挑选到可修复的主张'
        : `真 LLM 回原文重抽取 ${repairs.length} 条主张：修正 ${fixedCount} 条，仍失败 ${repairs.length - fixedCount} 条${
            blockedAfterRepair > 0 ? `；修复后仍有 ${blockedAfterRepair} 条主张待核实` : ''
          }`,
    durationMs: repairMs,
    tools: [
      tool({
        name: 'repair_claims',
        label: '证据修复',
        args: { model: config.model, action: 'reextract', targets: repairs.length, maxRounds: 1 },
        result:
          repairs.length > 0
            ? repairs
                .map((item) =>
                  item.outcome === 'fixed' ? `${item.claimId} ${item.before}→${item.after}` : `${item.claimId} 修复失败（保留 ${item.before}）`,
                )
                .join('；')
            : '无需修复',
        durationMs: repairMs,
        status: repairs.length > 0 && repairs.every((item) => item.outcome === 'failed') ? 'failed' : 'success',
      }),
    ],
  });
  hooks.onStep?.(repairStep);

  const guardStep = step({
    order: 9,
    stage: 'guard',
    title: '发布闸门',
    detail: '检查数值一致性、引用覆盖、待核实主张与 PII；通过后才允许导出报告',
    durationMs: 19,
    tools: [
      tool({
        name: 'publish_gate',
        label: '安全闸门',
        args: { requireCitation: true, blockUnsupported: true },
        result: `${verifiedAfterRepair} 条可发布，${blockedAfterRepair} 条被拦截`,
        durationMs: 19,
      }),
    ],
  });
  hooks.onStep?.(guardStep);

  // 汇总 token 成本：输入 $0.27/百万 tokens、输出 $1.10/百万 tokens；无 usage 则不写
  const totalTokens = promptTokens + completionTokens;
  const tokenUsage: TokenUsage | undefined =
    totalTokens > 0
      ? {
          prompt: promptTokens,
          completion: completionTokens,
          total: totalTokens,
          estimatedCostUSD: (promptTokens / 1_000_000) * 0.27 + (completionTokens / 1_000_000) * 1.1,
        }
      : undefined;

  // 如果模型摘要引用了未通过校验的数字，finalizeResult 会触发安全闸门并替换摘要
  return finalizeResult({
    title: request.title || extraction.title || sourceName,
    subtitle: extraction.subtitle || (kind === 'csv' ? '结构化数据' : '经营材料'),
    source,
    summary,
    healthScore: synthesis.healthScore ?? fallback.healthScore,
    claims,
    evidence,
    kpis: kpis.length > 0 ? kpis : fallback.kpis,
    charts: charts.length > 0 ? charts : fallback.charts,
    insights: effectiveInsights,
    actions,
    benchmarks,
    steps: [planStep, parseStep, extractStep, verifyStep, retrieveStep, analyzeStep, criticStep, repairStep, guardStep],
    critics,
    repairs,
    mode: 'live',
    model: config.model,
    aiCalls,
    tokenUsage,
    temperature: requestTemperature,
    startedAt,
    piiRedacted: redaction.count,
    injectionDetected: injection.detected,
    truncatedChars: Math.max(
      0,
      safeText.length - (chunkedUsed ? chunkCoveredChars(chunks.length) : MAX_DIRECT_MATERIAL_CHARS),
    ),
  });
}

/**
 * 本地启发式模式：没有 API Key 时也能分析用户自己的材料
 *
 * 抽取值依赖正则与数字解析，能力有限，但完全可解释、可离线；
 * 界面会明确标注「本地启发式」，不会伪装成大模型输出
 */
export async function runLocalAnalysis(request: AnalyzeRequest, hooks: AnalysisHooks = {}): Promise<AnalysisResult> {
  const startedAt = now();
  const sourceName = request.sourceName?.trim() || '未命名材料.txt';
  const combinedText = combineRequestText(request);
  const kind: SourceDoc['kind'] = request.kind ?? (looksLikeCsv(combinedText) ? 'csv' : 'transcript');
  const redaction = redactPII(combinedText);
  const injection = detectPromptInjection(redaction.text);
  const parsedCsv = kind === 'csv' ? parseCsv(redaction.text) : null;
  const source = makeSource({
    id: `src-${Date.now().toString(36)}`,
    name: sourceName,
    kind,
    content: redaction.text,
    rows: request.rows ?? parsedCsv?.rows,
  });

  const planStep = step({
    order: 1,
    stage: 'plan',
    title: '规划分析路径',
    detail: '未配置模型 Key，切换到本地启发式路径：只抽取带明确数字的句子，不做生成式推断',
    durationMs: 18,
    tools: [
      tool({
        name: 'plan_analysis',
        label: '规划器',
        args: { kind, mode: 'local', chars: source.charCount },
        result: '本地启发式路径',
        durationMs: 18,
      }),
    ],
  });
  hooks.onStep?.(planStep);

  const parseStep = step({
    order: 2,
    stage: 'parse',
    title: '解析与脱敏',
    detail: `读取 ${source.charCount.toLocaleString('zh-CN')} 字符；脱敏 ${redaction.count} 处`,
    durationMs: 26,
    tools: [
      tool({
        name: 'parse_document',
        label: '文档解析',
        args: { name: sourceName, kind },
        result: `${source.charCount} 字符`,
        durationMs: 26,
      }),
    ],
  });
  hooks.onStep?.(parseStep);

  const rawClaims = heuristicExtract(redaction.text);
  const claims: Claim[] = [];
  const evidence: Evidence[] = [];
  rawClaims.forEach((raw, index) => {
    if (!raw.quote || !raw.metric) return;
    const value = parseNumber(raw.value);
    const built = buildEvidenceForClaim({
      claim: {
        id: `c-${index + 1}`,
        metric: String(raw.metric).slice(0, 40),
        value,
        displayValue: String(raw.displayValue || (value !== null ? formatNumber(value, 2) : '—')),
        unit: raw.unit,
        quote: String(raw.quote).slice(0, 600),
        category: raw.category || '自动抽取',
        formula: raw.formula || undefined,
      },
      source,
      index,
    });
    claims.push(built.claim);
    evidence.push(built.evidence);
  });

  if (claims.length === 0) {
    throw new Error('本地模式没有从材料中识别出带数字的句子请补充明确指标，或在设置中配置 API Key');
  }

  const verified = claims.filter((claim) => claim.status === 'verified');
  const extractStep = step({
    order: 3,
    stage: 'extract',
    title: '抽取主张',
    detail: `本地规则抽取 ${claims.length} 条带数字的候选句；不做语义扩写`,
    durationMs: 42,
    tools: [
      tool({
        name: 'extract_claims',
        label: '证据抽取',
        args: { mode: 'local_heuristic' },
        result: `${claims.length} 条候选`,
        durationMs: 42,
      }),
    ],
  });
  hooks.onStep?.(extractStep);

  const verifyStep = step({
    order: 4,
    stage: 'verify',
    title: '确定性数值校验',
    detail: `逐条回查引文：${verified.length} 条通过，${claims.length - verified.length} 条降级`,
    durationMs: 24,
    tools: [
      tool({
        name: 'verify_numeric_claim',
        label: '数值校验器',
        args: { claims: claims.length },
        result: `${verified.length} 条通过`,
        durationMs: 24,
      }),
    ],
  });
  hooks.onStep?.(verifyStep);

  const benchmarks = searchBenchmarks(retrievalQuery(request.title || sourceName, claims), 3);
  const retrieveStep = step({
    order: 5,
    stage: 'retrieve',
    title: '检索行业基准',
    detail: `BM25 召回 ${benchmarks.length} 条基准片段`,
    durationMs: 14,
    tools: [
      tool({
        name: 'search_benchmark',
        label: 'RAG 检索',
        args: { query: retrievalQuery(request.title || sourceName, claims), topK: 3 },
        result: benchmarks.map((item) => item.title).join('；') || '无匹配',
        durationMs: 14,
      }),
    ],
  });
  hooks.onStep?.(retrieveStep);

  const fallback = defaultAnalysisFromClaims({
    title: request.title || sourceName,
    subtitle: kind === 'csv' ? '结构化数据' : '经营材料',
    claims,
  });
  const analyzeStep = step({
    order: 6,
    stage: 'analyze',
    title: '综合经营看板',
    detail: `生成 ${fallback.kpis.length} 个 KPI、${fallback.charts.length} 个图表；未配置模型，不生成新的因果判断`,
    durationMs: 20,
    tools: [
      tool({
        name: 'compose_dashboard',
        label: '看板综合',
        args: { mode: 'local' },
        result: '结构化看板已生成',
        durationMs: 20,
      }),
    ],
  });
  hooks.onStep?.(analyzeStep);

  const blocked = claims.filter((claim) => claim.status !== 'verified');
  // 本地模式不调用真 LLM：用未通过校验主张的 criticNote 构造质疑，保证无 Key 也有内容
  const critics = criticsFromBlockedClaims(claims);
  // 本地模式不调模型：修复记录诚实记为「未能自动修复」，不伪造 fixed 结果
  const repairs = failedRepairsFromBlockedClaims(claims);
  const criticStep = step({
    order: 7,
    stage: 'critic',
    title: '质疑官复核',
    detail: `标记 ${blocked.length} 条需要补充凭证的主张`,
    durationMs: 18,
    tools: [
      tool({
        name: 'challenge_claims',
        label: '质疑官',
        args: { rules: ['unsupported', 'overclaim'] },
        result: blocked.map((claim) => claim.metric).join('、') || '未发现高风险问题',
        durationMs: 18,
      }),
    ],
  });
  hooks.onCritic?.(critics);
  hooks.onStep?.(criticStep);

  const guardStep = step({
    order: 8,
    stage: 'guard',
    title: '发布闸门',
    detail: '检查数值一致性、引用覆盖与 PII；本地模式只发布已核对的主张',
    durationMs: 12,
    tools: [
      tool({
        name: 'publish_gate',
        label: '安全闸门',
        args: { requireCitation: true, blockUnsupported: true },
        result: `${verified.length} 条可发布，${blocked.length} 条被拦截`,
        durationMs: 12,
      }),
    ],
  });
  hooks.onStep?.(guardStep);

  return finalizeResult({
    title: request.title || sourceName,
    subtitle: kind === 'csv' ? '结构化数据' : '经营材料',
    source,
    summary: fallback.summary,
    healthScore: fallback.healthScore,
    claims,
    evidence,
    kpis: fallback.kpis,
    charts: fallback.charts,
    insights: fallback.insights,
    actions: [],
    benchmarks,
    steps: [planStep, parseStep, extractStep, verifyStep, retrieveStep, analyzeStep, criticStep, guardStep],
    critics,
    repairs,
    mode: 'local',
    model: 'Local Heuristic Engine（未配置 API）',
    startedAt,
    piiRedacted: redaction.count,
    injectionDetected: injection.detected,
  });
}

export function splitRowsForPrompt(source: SourceDoc): string {
  if (!source.rows) return '';
  return source.rows
    .slice(0, 8)
    .map((row) => Object.entries(row).map(([key, value]) => `${key}=${value ?? ''}`).join(' | '))
    .join('\n');
}

export function summarizeSeries(rows: Array<Record<string, string | number | null>>): string {
  // 按列收集 number 类型的值（跳过无数值的列）
  const columns = new Map<string, number[]>();
  for (const row of rows) {
    for (const [name, value] of Object.entries(row)) {
      if (typeof value !== 'number') continue;
      let values = columns.get(name);
      if (!values) {
        values = [];
        columns.set(name, values);
      }
      values.push(value);
    }
  }

  const fmt = (value: number): string => value.toFixed(1);
  const segments: string[] = [];
  for (const [name, values] of columns) {
    if (values.length === 0) continue;
    const count = values.length;
    const mean = values.reduce<number>((acc, value) => acc + value, 0) / count;
    const sorted = [...values].sort((a, b) => a - b);
    const median = count % 2 === 1
      ? sorted[(count - 1) / 2]
      : (sorted[count / 2 - 1] + sorted[count / 2]) / 2;
    const min = sorted[0];
    const max = sorted[count - 1];
    // 总体标准差（除以 n）
    const variance = values.reduce<number>((acc, value) => acc + (value - mean) ** 2, 0) / count;
    const std = Math.sqrt(variance);
    const outlierCount = std === 0
      ? 0
      : values.filter((value) => value < mean - 3 * std || value > mean + 3 * std).length;
    segments.push(
      `${name} n=${count} 均值=${fmt(mean)} 中位数=${fmt(median)} 最小=${fmt(min)} 最大=${fmt(max)} 标准差=${fmt(std)} 异常=${outlierCount}`,
    );
  }

  return segments.length > 0 ? `列统计：${segments.join('；')}` : '无数值列';
}
