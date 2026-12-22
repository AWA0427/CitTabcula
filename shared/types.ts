/**
 * CitTabcula（证链表） — 共享类型定义
 *
 * 设计原则：
 * 1. 大模型只输出「主张」和「解释」，不直接拥有数字的最终解释权；
 * 2. 每个数字必须能关联到证据（原文引用 / 计算公式 / 数据行）；
 * 3. 前端、后端、测试共用同一套类型，避免接口漂移。
 */

export type SourceKind = 'transcript' | 'csv' | 'text' | 'markdown' | 'image';

export type ClaimStatus = 'verified' | 'partial' | 'unsupported' | 'conflict';

export type Impact = 'high' | 'medium' | 'low';

export type Trend = 'up' | 'down' | 'neutral';

export type Priority = 'urgent' | 'high' | 'normal';

export type ActionStatus = 'pending' | 'in_progress' | 'completed';

export interface SourceDoc {
  id: string;
  name: string;
  kind: SourceKind;
  /** 纯文本内容；CSV 同时保留原始文本 */
  content: string;
  /** CSV 解析后的结构化行 */
  rows?: Array<Record<string, string | number | null>>;
  rowCount?: number;
  charCount: number;
  createdAt: string;
}

export interface ClaimInput {
  metric: string;
  value: number | null;
  displayValue: string;
  unit?: string;
  quote: string;
  category?: string;
  /** 由计算器生成的公式说明，例如「780 / 650 = 120.0%」 */
  formula?: string;
}

export interface Claim extends ClaimInput {
  id: string;
  /** 面向界面展示的主张文本，例如「Q3 全渠道 GMV：1,840 万元」 */
  text: string;
  status: ClaimStatus;
  confidence: number;
  evidenceIds: string[];
  criticNote?: string;
  /** 【F13-B2】质疑官问题类型（六类枚举），用于质疑室按类型分组 */
  criticType?: 'unsupported' | 'overclaim' | 'causal' | 'denominator' | 'target_as_actual' | 'outdated';
}

export interface EvidenceInput {
  claimId: string;
  sourceId: string;
  quote: string;
  locator: string;
  method: 'direct_quote' | 'computed' | 'retrieved';
  formula?: string;
  inputs?: Array<{ label: string; value: string | number }>;
  confidence: number;
  verified: boolean;
  note?: string;
}

export interface Evidence extends EvidenceInput {
  id: string;
  sourceName: string;
  /** 【F13-B1】原文中的字符起止偏移（由 locateQuote 计算），前端高亮优先使用 */
  start?: number;
  end?: number;
}

export interface KPI {
  id: string;
  label: string;
  value: string;
  unit?: string;
  change?: string;
  trend: Trend;
  description: string;
  claimId?: string;
}

export interface ChartSeries {
  name: string;
  data: number[];
  color?: string;
}

export interface ChartSpec {
  id: string;
  title: string;
  type: 'bar' | 'line' | 'pie' | 'funnel';
  description: string;
  categories: string[];
  series: ChartSeries[];
  claimIds: string[];
}

export interface Insight {
  id: string;
  title: string;
  body: string;
  impact: Impact;
  category: string;
  claimIds: string[];
}

export interface ActionItem {
  id: string;
  task: string;
  owner: string;
  deadline: string;
  priority: Priority;
  status: ActionStatus;
  claimId?: string;
}

/** 质疑官（Red Team）针对分析结论给出的单条质疑 */
export interface CriticIssue {
  id: string;
  /** 关联的 claim id；无法关联到具体 claim 时为 null */
  claimId: string | null;
  severity: 'high' | 'medium' | 'low';
  type: string;
  /** 质疑官对这条质疑的把握，0-1 小数 */
  confidence: number;
  note: string;
}

/** 证据修复回路的一次尝试记录（回原文重新定位 / 重抽取 / 复算） */
export interface RepairAttempt {
  id: string;
  claimId: string;
  /** 第几轮修复，当前每条主张只修 1 轮 */
  round: number;
  /** 修复前的展示值，例如「5 亿元」 */
  before: string;
  /** 修复后的展示值；修复失败时为空字符串 */
  after: string;
  action: 'search' | 'reextract' | 'recalc';
  outcome: 'fixed' | 'failed' | 'partial';
  /** 新引用在原文中的位置 */
  foundAt?: { docId: string; start: number; end: number };
  durationMs: number;
}

/** 可信度闸门结果：基于未解决的高严重性质疑与失败的修复尝试 */
export interface CredibilityReport {
  score: number;
  blockers: string[];
  warnings: string[];
}

/** 单次分析的大模型 token 用量与估算成本（仅 live 模式、拿到 usage 时写入） */
export interface TokenUsage {
  prompt: number;
  completion: number;
  total: number;
  estimatedCostUSD: number;
}

/** 已验证主张与基准库数值区间的对照结果 */
export interface BenchmarkGap {
  claimId: string;
  metric: string;
  actual: number;
  benchmarkId?: string;
  benchmarkTitle?: string;
  range?: [number, number];
  verdict: 'in-range' | 'above' | 'below' | 'no-benchmark';
  explanation: string;
  sourceQuote?: string;
}

export interface BenchmarkDoc {
  id: string;
  title: string;
  source: string;
  year: string;
  tags: string[];
  content: string;
}

export interface RetrievedBenchmark {
  id: string;
  title: string;
  source: string;
  year: string;
  excerpt: string;
  score: number;
}

export interface ToolCall {
  id: string;
  name: string;
  label: string;
  args: Record<string, unknown>;
  result: string;
  durationMs: number;
  status: 'success' | 'failed';
}

export interface AgentStep {
  id: string;
  order: number;
  stage:
    | 'plan'
    | 'parse'
    | 'extract'
    | 'verify'
    | 'retrieve'
    | 'analyze'
    | 'critic'
    | 'guard';
  title: string;
  detail: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  durationMs: number;
  tools: ToolCall[];
}

export interface SafetyCheck {
  label: string;
  passed: boolean;
  detail: string;
}

export interface SafetyReport {
  passed: boolean;
  numericConsistency: number;
  citationCoverage: number;
  unsupportedCount: number;
  blockedClaims: number;
  piiRedacted: number;
  injectionDetected: boolean;
  checks: SafetyCheck[];
}

export interface AiCallLog {
  stage: 'extract' | 'compose';
  model: string;
  durationMs: number;
  status: 'success' | 'failed';
}

export interface AiRuntimeInfo {
  mode: 'live' | 'demo' | 'local';
  provider: string;
  model: string;
  called: boolean;
  calls: AiCallLog[];
  note: string;
}

export interface AnalysisResult {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  healthScore: number;
  kpis: KPI[];
  charts: ChartSpec[];
  insights: Insight[];
  actions: ActionItem[];
  claims: Claim[];
  evidence: Evidence[];
  /** 质疑官给出的质疑列表；无 Key / 降级时由被拦截主张构造 */
  critics?: CriticIssue[];
  /** 证据修复回路的尝试记录；demo / local 模式为空数组 */
  repairs?: RepairAttempt[];
  /** 生成本次分析所用的 prompt 版本号 */
  promptVersion?: string;
  /** 【F13-B4】服务端接收并回显的采样温度（未传则缺省） */
  temperature?: number;
  /** 可信度闸门结果：按质疑与修复失败情况扣分 */
  credibility?: CredibilityReport;
  /** 本次分析的大模型 token 用量与估算成本；无 usage 时不存在 */
  tokenUsage?: TokenUsage;
  /** 已验证主张与基准区间的判定结果（最多 6 条已验证主张） */
  benchmarkGaps?: BenchmarkGap[];
  benchmarks: RetrievedBenchmark[];
  agentSteps: AgentStep[];
  safety: SafetyReport;
  sources: SourceDoc[];
  createdAt: string;
  mode: 'live' | 'demo' | 'local';
  model: string;
  /** 这次分析里 AI 实际做了什么 */
  ai?: AiRuntimeInfo;
  /** 总耗时，毫秒 */
  elapsedMs: number;
}

export interface ChatCitation {
  id: string;
  label: string;
  sourceName: string;
  quote: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: ChatCitation[];
  toolCalls?: ToolCall[];
  createdAt: string;
  streaming?: boolean;
}

export interface DemoCase {
  id: string;
  title: string;
  subtitle: string;
  industry: string;
  period: string;
  description: string;
  highlights: string[];
  source: SourceDoc;
}

export interface AnalyzeRequest {
  title?: string;
  text: string;
  /** 【B23】多文档联合分析：附加材料，与 text 用分隔线合并后一起处理 */
  extraTexts?: string[];
  sourceName?: string;
  kind?: SourceKind;
  rows?: Array<Record<string, string | number | null>>;
  /** 客户端临时 Key，仅在 ALLOW_CLIENT_KEY=true 时被接受 */
  clientKey?: string;
  model?: string;
  baseUrl?: string;
  /** 【F13-B4】采样温度，服务端夹到 [0,1] */
  temperature?: number;
}

export interface ChatRequest {
  question: string;
  analysisId: string;
  analysis: AnalysisResult;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  clientKey?: string;
  model?: string;
  baseUrl?: string;
}

export interface ApiConfigResponse {
  demoMode: boolean;
  allowClientKey: boolean;
  hasServerKey: boolean;
  model: string;
  baseUrl: string;
  /** 视觉多模态为预留能力（当前未接入，恒为 false） */
  visionEnabled: boolean;
  authRequired: boolean;
  demoAccount: { username: string; password: string } | null;
  capabilities: {
    streaming: boolean;
    functionCalling: boolean;
    rag: boolean;
    /** 视觉多模态为预留能力（当前未接入，恒为 false） */
    vision: boolean;
    /** 服务端或客户端 Key 可用（/api/config 返回；旧响应可能缺省） */
    llm?: boolean;
    /** 真 LLM 质疑官可用 */
    critic?: boolean;
    /** 证据修复回路可用 */
    repair?: boolean;
  };
}

export type StreamEvent =
  | { type: 'stage'; step: AgentStep }
  | { type: 'tool'; stepId: string; tool: ToolCall }
  | { type: 'token'; text: string }
  | { type: 'critic'; data: { critics: CriticIssue[] } }
  | { type: 'repair'; data: RepairAttempt }
  | { type: 'result'; data: AnalysisResult }
  | { type: 'citation'; citation: ChatCitation }
  | { type: 'heartbeat' }
  | { type: 'done' }
  | { type: 'error'; message: string };
