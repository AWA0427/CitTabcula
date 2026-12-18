import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookMarked,
  Check,
  CheckCircle2,
  ChevronRight,
  Clipboard,
  Clock3,
  Download,
  FilePlus2,
  FileText,
  Filter,
  Fingerprint,
  Gauge,
  Layers,
  ListChecks,
  Loader2,
  MessageSquareText,
  Printer,
  RotateCcw,
  ScanSearch,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Target,
  Timer,
  TriangleAlert,
  Wrench,
  XCircle,
} from 'lucide-react';
import type { ActionItem, AnalysisResult, ChartSpec, Claim, ClaimStatus, DemoCase } from '@shared/types';
import { useAnalysisStore } from '../store/analysis';
import { UploadPanel } from '../components/UploadPanel';
import { AgentTrace } from '../components/AgentTrace';
import { ChartZoomModal } from '../components/ChartZoomModal';
import { ChartRenderer } from '../components/ChartRenderer';
import { EvidenceDrawer } from '../components/EvidenceDrawer';
import { KpiCard } from '../components/KpiCard';
import { StatusBadge } from '../components/StatusBadge';
import { ChatDock } from '../components/ChatDock';
import { analysisToMarkdown, downloadMarkdown } from '../lib/api';
import { cn, formatDate, formatDuration, formatNumber, percent, relativeTime } from '../lib/format';
import { AI_VARIANTS, getAiVariant, type AiVariantMeta } from '../lib/aiVariant';
import { findPreviousAnalysis, trendDelta } from '../lib/trend';

/** 【B13】人工审批留痕：按 analysisId 记在本地，刷新后仍能看到“已审批 · 姓名 · 时间” */
const APPROVAL_KEY_PREFIX = 'cit-export-approval:';

function readExportApproval(analysisId: string): { name: string; at: string } | null {
  try {
    const raw = localStorage.getItem(`${APPROVAL_KEY_PREFIX}${analysisId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { name?: unknown; at?: unknown };
    if (typeof parsed.name === 'string' && parsed.name.trim() && typeof parsed.at === 'string') {
      return { name: parsed.name, at: parsed.at };
    }
  } catch {
    // 隐私模式或损坏记录：视为未审批
  }
  return null;
}

const DEMO_META = [
  {
    id: 'consumer-q3',
    index: '01',
    title: '澄野生活 Q3 经营复盘',
    meta: '消费零售 · 全渠道',
    line: 'GMV 超额，但库存与同比口径埋着两颗雷',
    tags: ['品类达成', '库存风险', '同比缺基期'],
  },
  {
    id: 'saas-sprint',
    index: '02',
    title: '云栈科技 Sprint 42',
    meta: 'SaaS · 研发效能',
    line: '交付率 91.1% 不是瓶颈，14 分钟 CI 才是',
    tags: ['DORA 视角', 'CI 瓶颈', 'Safari 缺陷'],
  },
  {
    id: 'marketing-roi',
    index: '03',
    title: '远望智能 9 月获客',
    meta: 'B2B SaaS · 市场增长',
    line: 'CPL 最低的渠道，正在偷偷吃掉销售时间',
    tags: ['渠道质量', '归因污染', '预算再分配'],
  },
];

export function Workspace() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const analysis = useAnalysisStore((state) => state.analysis);
  const phase = useAnalysisStore((state) => state.phase);
  const error = useAnalysisStore((state) => state.error);
  const steps = useAnalysisStore((state) => state.steps);
  const notice = useAnalysisStore((state) => state.notice);
  const runDemo = useAnalysisStore((state) => state.runDemo);
  const runText = useAnalysisStore((state) => state.runText);
  const loadShared = useAnalysisStore((state) => state.loadShared);
  const reset = useAnalysisStore((state) => state.reset);
  const [tab, setTab] = useState<'dashboard' | 'evidence' | 'critic' | 'source'>('dashboard');
  const [claimId, setClaimId] = useState<string | null>(null);
  const [hoveredClaimId, setHoveredClaimId] = useState<string | null>(null);
  const [zoomChart, setZoomChart] = useState<ChartSpec | null>(null);
  const variant = getAiVariant();
  const variantMeta = variant ? AI_VARIANTS[variant] : null;
  useEffect(() => {
    // 只允许用户主动点示例；不再根据 URL 自动拉默认项目
    if (searchParams.get('new')) reset();
    if (searchParams.get('demo') || searchParams.get('new')) {
      setSearchParams({}, { replace: true });
    }
  }, [reset, searchParams, setSearchParams]);

  useEffect(() => {
    if (analysis) setTab('dashboard');
  }, [analysis?.id]);

  // 【B23】分享链接：URL 带 ?analysisId=xxx 时从服务端缓存加载该结果
  useEffect(() => {
    const sharedId = searchParams.get('analysisId');
    if (sharedId) void loadShared(sharedId);
  }, [searchParams, loadShared]);

  const openClaim = (id: string) => setClaimId(id);

  if (phase === 'loading') {
    return <LoadingView steps={steps} notice={notice} />;
  }

  if (!analysis) {
    return (
      <div className="container-wide py-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="kicker">开始分析</div>
            <h1 className="display-md mt-3">把材料放进来，开始查证据</h1>
            <p className="mt-2 max-w-xl text-[12px] leading-6 text-[var(--muted)]">
              支持粘贴文本、上传 .txt / .md / .csv没有 API Key 也能先看示例
            </p>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-[var(--muted)]">
            <span className="status-dot text-[var(--verified)]" />
            无 Key 自动降级 · 示例可离线
          </div>
        </div>

        {variantMeta && <VariantBanner meta={variantMeta} />}

        {error && (
          <div className="mb-4 flex items-start gap-2 border border-[var(--danger)] bg-[var(--danger-soft)] px-4 py-3 text-[11px] leading-5 text-[var(--danger)]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-bold">上一次分析没有完成</p>
              <p className="mt-0.5">{error}</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm shrink-0" onClick={() => { reset(); navigate('/app?new=1'); }}>
              重新开始
            </button>
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-[1.35fr_0.65fr]">
          <UploadPanel
            onSubmit={(input) => {
              void runText(input);
            }}
          />

          <div className="space-y-3">
            <div className="panel p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="label">示例</p>
                  <h2 className="mt-1 text-[18px] font-bold">先看澄野生活，60 秒</h2>
                </div>
                <span className="chip">示例</span>
              </div>
              <p className="mt-2 text-[11px] leading-5 text-[var(--muted)]">数字、公式和拦截记录都能查</p>
              <button
                type="button"
                onClick={() => void runDemo('consumer-q3')}
                className="mt-3 flex w-full items-center justify-between gap-3 border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-3 text-left transition-colors hover:bg-[var(--surface-2)]"
              >
                <span>
                  <span className="mono block text-[9px] text-[var(--accent)]">01 / 示例</span>
                  <span className="mt-0.5 block text-[12px] font-bold">澄野生活 Q3 经营复盘</span>
                  <span className="mt-0.5 block text-[10px] text-[var(--muted)]">消费零售 · 全渠道 · 1 条拦截</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              </button>
              <details className="mt-3">
                <summary className="cursor-pointer text-[10px] text-[var(--muted)]">其他示例</summary>
                <div className="mt-2 space-y-1.5">
                  {DEMO_META.slice(1).map((demo) => (
                    <button key={demo.id} type="button" onClick={() => void runDemo(demo.id)} className="flex w-full items-center justify-between gap-2 border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-2 text-left text-[10px] hover:border-[var(--accent-border)]">
                      <span><b>{demo.title}</b><span className="ml-1 text-[var(--muted)]">{demo.meta}</span></span>
                      <ArrowUpRight className="h-3 w-3 text-[var(--muted)]" />
                    </button>
                  ))}
                </div>
              </details>
            </div>
            <div className="panel p-4">
              <p className="text-[11px] font-bold">没有数据残留</p>
              <p className="mt-1 text-[10px] leading-5 text-[var(--muted)]">示例只有点击后才载入；清空后不会自动恢复</p>
              <button type="button" className="btn btn-ghost btn-sm mt-3" onClick={() => { try { localStorage.removeItem('evidenceflow-analysis'); } catch { /* ignore */ } reset(); }}>
                清空本地记录
              </button>
            </div>
          </div>
        </div>

      </div>
    );
  }

  return (
    <div className="container-wide py-6 print-page">
      <AnalysisHeader
        analysis={analysis}
        tab={tab}
        onTab={setTab}
        onNew={() => {
          reset();
          navigate('/app?new=1');
        }}
      />

      {tab === 'dashboard' && (
        <DashboardTab
          key={analysis.id}
          analysis={analysis}
          onEvidence={openClaim}
          onExpand={setZoomChart}
          onGoEvidence={() => setTab('evidence')}
          onGoCritic={() => setTab('critic')}
          hoveredClaimId={hoveredClaimId}
          onHoverClaim={setHoveredClaimId}
        />
      )}
      {tab === 'evidence' && (
        <EvidenceTab
          analysis={analysis}
          onEvidence={openClaim}
          hoveredClaimId={hoveredClaimId}
          onHoverClaim={setHoveredClaimId}
        />
      )}
      {tab === 'critic' && <CriticTab analysis={analysis} onEvidence={openClaim} />}
      {tab === 'source' && <SourceTab analysis={analysis} onEvidence={openClaim} />}

      <EvidenceDrawer
        analysis={analysis}
        claimId={claimId}
        hoveredClaimId={hoveredClaimId}
        onHoverClaim={setHoveredClaimId}
        onClose={() => setClaimId(null)}
        onNavigate={(id) => setClaimId(id)}
        onOpenSource={() => {
          setClaimId(null);
          setTab('source');
        }}
      />
      <ChartZoomModal
        chart={zoomChart}
        onClose={() => setZoomChart(null)}
        onEvidence={(id) => {
          setZoomChart(null);
          openClaim(id);
        }}
      />
      <ChatDock analysis={analysis} onCitation={openClaim} />
    </div>
  );
}

function AnalysisHeader({
  analysis,
  tab,
  onTab,
  onNew,
}: {
  analysis: AnalysisResult;
  tab: string;
  onTab: (tab: 'dashboard' | 'evidence' | 'critic' | 'source') => void;
  onNew: () => void;
}) {
  const tabs = [
    { id: 'dashboard' as const, label: '看板', count: null },
    { id: 'evidence' as const, label: '证据链', count: analysis.claims.length },
    { id: 'critic' as const, label: '质疑室', count: Math.max(analysis.critics?.length ?? 0, analysis.safety.blockedClaims) },
    { id: 'source' as const, label: '原始材料', count: null },
  ];
  const [approval, setApproval] = useState<{ name: string; at: string } | null>(() => readExportApproval(analysis.id));
  const [linkCopied, setLinkCopied] = useState(false);

  useEffect(() => {
    setApproval(readExportApproval(analysis.id));
    setLinkCopied(false);
  }, [analysis.id]);

  return (
    <>
      <div className="mb-5 flex flex-col justify-between gap-4 xl:flex-row xl:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="kicker">审计报告</span>
            <span className="mono text-[9px] text-[var(--muted-2)]">{formatDate(analysis.createdAt)}</span>
            <span className="chip chip-verified">
              <ShieldCheck className="h-2.5 w-2.5" />
              证据优先
            </span>
            <span className="chip">
              {analysis.mode === 'demo' ? '本地证据链' : analysis.mode === 'local' ? '本地校验' : '模型抽取'}
            </span>
            {approval && (
              <span className="chip chip-verified" title={`审批时间：${approval.at}`}>
                已审批 · {approval.name} · {formatDate(approval.at)}
              </span>
            )}
          </div>
          <h1 className="display-md mt-2 truncate">{analysis.title}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[var(--muted)]">
            <span>{analysis.subtitle}</span>
            <span>·</span>
            <span>{analysis.sources[0]?.name}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1"><Timer className="h-3 w-3" /> {formatDuration(analysis.elapsedMs)}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              const link = `${window.location.origin}/app?analysisId=${encodeURIComponent(analysis.id)}`;
              navigator.clipboard
                .writeText(link)
                .then(() => {
                  setLinkCopied(true);
                  setTimeout(() => setLinkCopied(false), 1800);
                })
                .catch(() => {
                  window.prompt('复制分享链接', link);
                });
            }}
          >
            {linkCopied ? <Check className="h-3 w-3" /> : <Share2 className="h-3 w-3" />} {linkCopied ? '已复制链接' : '复制分享链接'}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              // 【B13】导出前的人工审批门禁：必须填写审批人姓名留痕，取消则中止导出
              const approver = window.prompt('审批人姓名（用于留痕）');
              if (!approver || !approver.trim()) return;
              const record = { name: approver.trim(), at: new Date().toISOString() };
              try {
                localStorage.setItem(`${APPROVAL_KEY_PREFIX}${analysis.id}`, JSON.stringify(record));
              } catch {
                // 隐私模式下无法持久化，仅在本次会话内显示
              }
              setApproval(record);
              const credibility = analysis.credibility;
              if (credibility && credibility.score < 70) {
                const detail = [...credibility.blockers, ...credibility.warnings].slice(0, 2).join('；');
                const ok = window.confirm(
                  `可信度 ${credibility.score}/100，低于 70，建议先复核${detail ? `：${detail}` : ''}。仍要导出吗？`,
                );
                if (!ok) return;
              }
              downloadMarkdown(`${analysis.title}.md`, analysisToMarkdown(analysis));
            }}
          >
            <Download className="h-3 w-3" /> 导出 Markdown
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.print()}>
            <Printer className="h-3 w-3" /> 打印 / PDF
          </button>

        </div>
      </div>

      <div className="mb-5 flex items-center gap-1 overflow-x-auto border-b border-[var(--line)] scroll-thin">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onTab(item.id)}
            className={cn(
              'relative flex shrink-0 items-center gap-1.5 px-3 py-2.5 text-[11px] font-semibold transition-colors',
              tab === item.id ? 'text-[var(--ink)]' : 'text-[var(--muted)] hover:text-[var(--ink)]',
            )}
          >
            {item.label}
            {item.count !== null && <span className="mono rounded bg-[var(--surface-2)] px-1 py-0.5 text-[8px] text-[var(--muted)]">{item.count}</span>}
            {tab === item.id && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-[var(--accent)]" />}
          </button>
        ))}
        <div className="ml-auto hidden items-center gap-1.5 pr-1 text-[9px] text-[var(--muted)] sm:flex">
          <ShieldCheck className="h-3 w-3 text-[var(--verified)]" />
          {analysis.safety.passed ? '发布闸门通过' : '存在待核实项'}
        </div>
      </div>
    </>
  );
}

function AuditHero({ analysis, onEvidence }: { analysis: AnalysisResult; onEvidence: (id: string) => void }) {
  const blocked = analysis.claims.find((claim) => claim.status === 'unsupported' || claim.status === 'conflict')
    ?? analysis.claims.find((claim) => claim.status === 'partial');
  const verified = analysis.claims.filter((claim) => claim.status === 'verified').length;
  const stats = [
    { label: '总主张', value: analysis.claims.length, tone: '' },
    { label: '引用覆盖', value: percent(analysis.safety.citationCoverage), tone: 'verified' },
    { label: '已通过', value: verified, tone: 'verified' },
    { label: '被拦截', value: analysis.safety.blockedClaims, tone: 'warning' },
  ];
  return (
    <section className="panel overflow-hidden">
      <div className="grid gap-4 p-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[10px] font-semibold tracking-[0.08em] text-[var(--accent)]">审计结论</p>
            <span className="text-[9px] text-[var(--muted-2)]">AI 生成 · 请核对原始证据</span>
          </div>
          <p className="mt-2 max-w-3xl text-[13px] leading-7 text-[var(--ink-soft)]">{analysis.summary}</p>
          {analysis.tokenUsage && analysis.tokenUsage.total > 0 && (
            <p className="mono mt-2 text-[9px] text-[var(--muted-2)]">
              本次分析消耗 {analysis.tokenUsage.total.toLocaleString('zh-CN')} tokens，约 {analysis.tokenUsage.estimatedCostUSD.toFixed(6)} USD（估算）
            </p>
          )}
          {analysis.credibility && (
            <div
              className="mt-2 flex flex-wrap items-center gap-2"
              title={[...analysis.credibility.blockers, ...analysis.credibility.warnings].slice(0, 2).join('；') || undefined}
            >
              <span className={cn('chip', analysis.credibility.score < 70 ? 'chip-warning' : 'chip-verified')}>
                可信度 {analysis.credibility.score}/100{analysis.credibility.score < 70 && ' · 低于 70，建议复核'}
              </span>
              {[...analysis.credibility.blockers, ...analysis.credibility.warnings].slice(0, 2).map((text, index) => (
                <span key={index} className="text-[9px] text-[var(--muted-2)]">{text}</span>
              ))}
            </div>
          )}
          {analysis.benchmarkGaps && analysis.benchmarkGaps.filter((gap) => gap.verdict !== 'no-benchmark').length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-2" title="依据内置基准库的数值区间判定；定性指标不参与">
              {analysis.benchmarkGaps
                .filter((gap) => gap.verdict !== 'no-benchmark')
                .slice(0, 3)
                .map((gap) => (
                  <span
                    key={gap.claimId}
                    className={cn('chip', gap.verdict === 'in-range' ? 'chip-verified' : 'chip-warning')}
                    title={gap.explanation}
                  >
                    基准：{gap.metric} {gap.verdict === 'in-range' ? '在区间内' : gap.verdict === 'above' ? '高于区间' : '低于区间'}
                  </span>
                ))}
            </div>
          )}
          {blocked && (
            <button type="button" className="mt-3 flex max-w-2xl items-start gap-2 rounded-lg border border-[var(--warning-border)] bg-[var(--warning-bg)] px-3 py-2 text-left" onClick={() => onEvidence(blocked.id)}>
              <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warning-ink-strong)]" />
              <span className="text-[10px] leading-5 text-[var(--warning-ink)]"><b>被拦截：</b>{blocked.text}<span className="ml-1 underline">打开证据</span></span>
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {stats.map((stat) => (
            <button key={stat.label} type="button" className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2 text-left" onClick={() => analysis.claims[0] && onEvidence(analysis.claims[0].id)}>
              <span className="block text-[9px] text-[var(--muted)]">{stat.label}</span>
              <span className={cn('mono mt-1 block text-[22px] font-bold', stat.tone === 'warning' ? 'text-[var(--warning-ink-strong)]' : stat.tone === 'verified' ? 'text-[var(--verified)]' : 'text-[var(--ink)]')}>{stat.value}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function ClaimTable({
  analysis,
  onEvidence,
  hoveredClaimId,
  onHoverClaim,
}: {
  analysis: AnalysisResult;
  onEvidence: (id: string) => void;
  hoveredClaimId?: string | null;
  onHoverClaim?: (claimId: string | null) => void;
}) {
  // 【B23】趋势追踪：从本地历史里找上一条同指标记录
  const history = useAnalysisStore((state) => state.history);
  const prevAnalysis = findPreviousAnalysis(history, analysis);
  return (
    <section className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.08em] text-[var(--accent)]">证据链主张</p>
          <h3 className="mt-0.5 font-serif text-[15px] font-bold">每条结论都能点开</h3>
        </div>
        <span className="mono text-[9px] text-[var(--muted)]">{analysis.claims.length} 条</span>
      </div>
      <div>
        {analysis.claims.slice(0, 7).map((claim) => {
          const trend = trendDelta(prevAnalysis, claim.metric, claim.value);
          return (
          <button
            key={claim.id}
            type="button"
            onClick={() => onEvidence(claim.id)}
            onMouseEnter={() => onHoverClaim?.(claim.id)}
            onMouseLeave={() => onHoverClaim?.(null)}
            className={cn(
              'flex w-full items-start justify-between gap-3 border-b border-[var(--line)] px-4 py-2.5 text-left transition-colors last:border-0 hover:bg-[var(--surface-2)]',
              hoveredClaimId === claim.id && 'bg-[var(--accent-soft)] ring-2 ring-inset ring-[var(--accent-border)]',
            )}
          >
            <span className="min-w-0 text-[11px] font-semibold">{claim.text}</span>
            <span className="flex shrink-0 items-center gap-2">
              <span className="text-right">
                <span className="mono block text-[10px] text-[var(--muted)]">{claim.displayValue}{claim.unit || ''}</span>
                {trend && <span className="mono block text-[8px] text-[var(--muted-2)]">较上次 {trend.label}</span>}
              </span>
              <span className="mono text-[10px] text-[var(--accent)]" title="点击打开证据">
                〔{Math.max(1, analysis.evidence.findIndex((item) => item.claimId === claim.id) + 1)}〕
              </span>
              <StatusBadge status={claim.status} />
            </span>
          </button>
          );
        })}
      </div>
    </section>
  );
}

function DashboardTab({
  analysis,
  onEvidence,
  onExpand,
  onGoEvidence,
  onGoCritic,
  hoveredClaimId,
  onHoverClaim,
}: {
  analysis: AnalysisResult;
  onEvidence: (claimId: string) => void;
  onExpand: (chart: ChartSpec) => void;
  onGoEvidence: () => void;
  onGoCritic?: () => void;
  hoveredClaimId?: string | null;
  onHoverClaim?: (claimId: string | null) => void;
}) {
  const [actions, setActions] = useState(analysis.actions);
  const [showAllInsights, setShowAllInsights] = useState(false);
  const [processOpen, setProcessOpen] = useState(false);

  const toggleAction = (id: string) => {
    setActions((prev) =>
      prev.map((action) =>
        action.id === id
          ? { ...action, status: action.status === 'completed' ? 'pending' : action.status === 'pending' ? 'in_progress' : 'completed' }
          : action,
      ),
    );
  };

  return (
    <div className="fade-in space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {analysis.kpis.map((kpi, index) => (
          <KpiCard key={kpi.id} kpi={kpi} index={index} onEvidence={onEvidence} onMissingBaseline={onGoCritic} />
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_336px]">
        <div className="space-y-4">
          <section className="panel overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="label">高管摘要</span>
                <span className="chip chip-verified"><CheckCircle2 className="h-2.5 w-2.5" /> 仅含已核验主张</span>
                <span className="text-[9px] text-[var(--muted-2)]">AI 生成 · 请核对原始证据</span>
              </div>
              <span className="mono text-[9px] text-[var(--muted-2)]">健康度 {analysis.healthScore}/100</span>
            </div>
            <div className="grid gap-4 p-4 sm:grid-cols-[1fr_150px]">
              <div>
                <p className="text-[12px] leading-7 text-[var(--ink-soft)]">{analysis.summary}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {analysis.insights.slice(0, 3).map((insight) => (
                    <button
                      key={insight.id}
                      type="button"
                      onClick={() => insight.claimIds[0] && onEvidence(insight.claimIds[0])}
                      className="chip transition-colors hover:border-[var(--accent-border)] hover:text-[var(--accent)]"
                    >
                      {insight.category} · {insight.title.slice(0, 12)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col justify-between border-l border-[var(--line)] pl-4">
                <div>
                  <p className="metric-sm text-[var(--verified)]">{percent(analysis.safety.citationCoverage)}</p>
                  <p className="mt-1 text-[9px] text-[var(--muted)]">引用覆盖率</p>
                </div>
                <div className="mt-3">
                  <p className="metric-sm text-[var(--warning)]">{analysis.safety.blockedClaims}</p>
                  <p className="mt-1 text-[9px] text-[var(--muted)]">条结论被拦截</p>
                </div>
                <button type="button" onClick={onGoEvidence} className="mt-3 inline-flex items-center gap-1 text-[9px] font-semibold text-[var(--accent)]">
                  检查证据链 <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            {analysis.charts.map((chart) => (
              <ChartRenderer key={chart.id} chart={chart} onEvidence={onEvidence} onExpand={onExpand} />
            ))}
          </div>

          <section className="panel">
            <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
              <div>
                <span className="label">洞察</span>
                <h3 className="mt-0.5 font-serif text-[15px] font-bold">这些数字意味着什么</h3>
                <p className="mt-0.5 text-[9px] text-[var(--muted-2)]">AI 生成 · 请核对原始证据</p>
              </div>
              <button type="button" className="btn btn-quiet btn-sm" onClick={() => setShowAllInsights((value) => !value)}>
                {showAllInsights ? '收起' : `全部 ${analysis.insights.length} 条`}
              </button>
            </div>
            <div className="divide-y divide-[var(--line)]">
              {(showAllInsights ? analysis.insights : analysis.insights.slice(0, 3)).map((insight, index) => (
                <article key={insight.id} className="group flex gap-4 px-4 py-4 transition-colors hover:bg-[var(--surface-2)]">
                  <span className="mono mt-0.5 text-[10px] text-[var(--muted-2)]">{String(index + 1).padStart(2, '0')}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-[12px] font-bold">{insight.title}</h4>
                      <span className={cn('chip', insight.impact === 'high' ? 'chip-danger' : insight.impact === 'medium' ? 'chip-warning' : '')}>
                        {insight.impact === 'high' ? '高影响' : insight.impact === 'medium' ? '中影响' : '低影响'}
                      </span>
                      <span className="text-[9px] text-[var(--muted)]">{insight.category}</span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-6 text-[var(--muted)]">{insight.body}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {insight.claimIds.map((id) => (
                        <button key={id} type="button" onClick={() => onEvidence(id)} className="evidence-ref mono text-[9px] text-[var(--muted)]">
                          {id}
                        </button>
                      ))}
                    </div>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--muted-2)] opacity-0 transition-opacity group-hover:opacity-100" />
                </article>
              ))}
            </div>
          </section>

          <section className="panel">
            <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
              <div>
                <span className="label">行动</span>
                <h3 className="mt-0.5 font-serif text-[15px] font-bold">把结论落到下一步</h3>
                <p className="mt-0.5 text-[9px] text-[var(--muted-2)]">AI 生成 · 请核对原始证据</p>
              </div>
              <span className="mono text-[9px] text-[var(--muted-2)]">{actions.filter((item) => item.status === 'completed').length}/{actions.length}</span>
            </div>
            <div className="divide-y divide-[var(--line)]">
              {actions.map((action) => (
                <ActionRow key={action.id} action={action} onToggle={() => toggleAction(action.id)} onEvidence={onEvidence} />
              ))}
            </div>
          </section>
        </div>

        <aside className="workspace-aside space-y-4">
          <SafetyCard analysis={analysis} />
          <ToolTrace analysis={analysis} />
          <button type="button" className="btn btn-ghost btn-sm w-full justify-between" onClick={() => setProcessOpen((value) => !value)}>
            <span>{processOpen ? '收起 8 步回放' : `8 步已完成 · 点开回放（${analysis.agentSteps.length} 步）`}</span>
            <ChevronRight className={cn('h-3.5 w-3.5 transition-transform', processOpen && 'rotate-90')} />
          </button>
          {processOpen && (
            <>
              <section className="panel p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="label">分析轨迹</span>
                    <h3 className="mt-0.5 font-serif text-[15px] font-bold">这次分析怎么跑的</h3>
                  </div>
                  <span className="mono text-[9px] text-[var(--muted-2)]">{analysis.agentSteps.length} STEPS</span>
                </div>
                <div className="mt-3">
                  <AgentTrace steps={analysis.agentSteps} compact />
                </div>
              </section>
              <section className="panel p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="label">行业基准</span>
                    <h3 className="mt-0.5 font-serif text-[15px] font-bold">行业基准</h3>
                  </div>
                  <BookMarked className="h-4 w-4 text-[var(--muted)]" />
                </div>
                <div className="mt-3 space-y-2">
                  {analysis.benchmarks.length === 0 ? (
                    <p className="text-[10px] text-[var(--muted)]">本次没有召回匹配的基准</p>
                  ) : (
                    analysis.benchmarks.map((item, index) => (
                      <div key={item.id} className="border-l-2 border-[var(--verified)] bg-[var(--surface-2)] px-2.5 py-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold">基准 {String(index + 1).padStart(2, '0')}</span>
                          <span className="mono text-[8px] text-[var(--muted-2)]">score {item.score}</span>
                        </div>
                        <p className="mt-1 text-[9px] font-semibold text-[var(--ink-soft)]">{item.title}</p>
                        <p className="mt-1 line-clamp-3 text-[9px] leading-4 text-[var(--muted)]">{item.excerpt}</p>
                        <p className="mt-1 text-[8px] text-[var(--muted-2)]">{item.source} · {item.year}</p>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </>
          )}
          <div className="border border-dashed border-[var(--line-strong)] p-3 text-[9px] leading-5 text-[var(--muted)]">
            <span className="font-semibold text-[var(--ink-soft)]">提示：</span>
            点击任意数字或证据角标，右侧会打开证据抽屉；按 Esc 关闭
          </div>
        </aside>
      </div>
      <div className="space-y-4 border-t border-[var(--line)] pt-5">
        {analysis.safety.blockedClaims > 0 && <BlockedNotice analysis={analysis} onEvidence={onEvidence} />}
        <div className="grid gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <AuditHero analysis={analysis} onEvidence={onEvidence} />
          <ClaimTable
            analysis={analysis}
            onEvidence={onEvidence}
            hoveredClaimId={hoveredClaimId}
            onHoverClaim={onHoverClaim}
          />
        </div>
      </div>
    </div>
  );
}

function ActionRow({ action, onToggle, onEvidence }: { action: ActionItem; onToggle: () => void; onEvidence: (id: string) => void }) {
  const done = action.status === 'completed';
  const active = action.status === 'in_progress';
  return (
    <div className="flex items-start gap-3 px-4 py-3">
      <button
        type="button"
        onClick={onToggle}
        className={cn(
          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors',
          done ? 'border-[var(--verified)] bg-[var(--verified)] text-[var(--surface)]' : active ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-[var(--line-strong)] text-transparent hover:border-[var(--accent)]',
        )}
        aria-label={done ? '标记为未开始' : active ? '标记为完成' : '标记为进行中'}
      >
        {done ? <Check className="h-3 w-3" /> : active ? <span className="h-1.5 w-1.5 rounded-full bg-current" /> : <Check className="h-3 w-3 opacity-0" />}
      </button>
      <div className="min-w-0 flex-1">
        <p className={cn('text-[11px] font-semibold', done && 'text-[var(--muted)] line-through')}>{action.task}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[9px] text-[var(--muted)]">
          <span>{action.owner}</span>
          <span>·</span>
          <span className="inline-flex items-center gap-1"><Clock3 className="h-2.5 w-2.5" /> {action.deadline}</span>
          <span>·</span>
          <span>{active ? '进行中' : done ? '已完成' : '待开始'}</span>
        </p>
      </div>
      {action.claimId && (
        <button type="button" onClick={() => onEvidence(action.claimId!)} className="mono shrink-0 text-[9px] text-[var(--muted)] hover:text-[var(--accent)]">
          {action.claimId}
        </button>
      )}
    </div>
  );
}

function BlockedNotice({ analysis, onEvidence }: { analysis: AnalysisResult; onEvidence: (id: string) => void }) {
  const blocked = analysis.claims.find((claim) => claim.status === 'unsupported' || claim.status === 'conflict')
    ?? analysis.claims.find((claim) => claim.status === 'partial');
  if (!blocked) return null;
  return (
    <section className="redline mb-4 flex flex-col gap-3 rounded-xl border border-[var(--seal-border)] bg-[var(--seal-soft)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--seal)]" />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[15px] font-bold text-[var(--seal-ink)]">先看被拦截的主张：{blocked.text}</p>
            <span className="stamp">红线拦截</span>
          </div>
          <p className="mt-1 text-[13px] leading-6 text-[var(--seal-ink)] opacity-85">{blocked.criticNote || '缺少可核验的基期、分母或公式，暂不进入摘要'}</p>
        </div>
      </div>
      <button type="button" className="btn btn-ghost btn-sm shrink-0 border-[var(--seal-border)] text-[var(--seal-ink)]" onClick={() => onEvidence(blocked.id)}>
        打开证据账单 <ArrowRight className="h-3 w-3" />
      </button>
    </section>
  );
}

function ToolTrace({ analysis }: { analysis: AnalysisResult }) {
  const formula = analysis.claims.find((claim) => claim.formula)?.formula || '等待公式';
  const tools = [
    { name: 'calculator', label: '公式复算', result: formula },
    { name: 'bm25_search', label: '基准检索', result: `命中 ${analysis.benchmarks.length} 篇基准` },
    { name: 'publish_gate', label: '发布闸门', result: analysis.safety.passed ? '通过' : `拦截 ${analysis.safety.blockedClaims} 条` },
  ];
  return (
    <section className="panel p-4">
      <div className="flex items-center justify-between">
        <div>
          <span className="label">工具调用</span>
          <h3 className="mt-0.5 font-serif text-[15px] font-bold">工具调用</h3>
        </div>
        <Wrench className="h-4 w-4 text-[var(--muted)]" />
      </div>
      <div className="mt-3 space-y-2">
        {tools.map((tool) => (
          <div key={tool.name} className="rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-2">
            <div className="flex items-center justify-between gap-2">
              <span className="mono text-[9px] font-bold text-[var(--accent)]">{tool.name}</span>
              <span className="text-[8px] text-[var(--muted)]">{tool.label}</span>
            </div>
            <p className="mono mt-1 text-[9px] leading-4 text-[var(--ink-soft)]">{tool.result}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function SafetyCard({ analysis }: { analysis: AnalysisResult }) {
  const ring = analysis.safety.numericConsistency;
  return (
    <section className="panel p-4">
      <div className="flex items-center justify-between">
        <div>
          <span className="label">发布闸门</span>
          <h3 className="mt-0.5 font-serif text-[15px] font-bold">发布闸门</h3>
        </div>
        <span className={cn('chip', analysis.safety.passed ? 'chip-verified' : 'chip-warning')}>
          {analysis.safety.passed ? '通过' : '有保留'}
        </span>
      </div>
      <div className="mt-4 flex items-center gap-4">
        <div
          className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full"
          style={{
            background: `conic-gradient(${analysis.safety.passed ? 'var(--verified)' : 'var(--warning)'} ${ring * 3.6}deg, var(--surface-3) 0deg)`,
          }}
        >
          <div className="flex h-[62px] w-[62px] flex-col items-center justify-center rounded-full bg-[var(--surface)]">
            <span className="mono text-lg font-semibold">{ring.toFixed(0)}</span>
            <span className="text-[8px] text-[var(--muted)]">数值一致性</span>
          </div>
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <MetricRow label="引用覆盖" value={percent(analysis.safety.citationCoverage)} />
          <MetricRow label="待核实" value={`${analysis.safety.unsupportedCount} 条`} tone="warning" />
          <MetricRow label="已拦截" value={`${analysis.safety.blockedClaims} 条`} tone="danger" />
        </div>
      </div>
      <div className="mt-3 space-y-1.5 border-t border-[var(--line)] pt-3">
        {analysis.safety.checks.slice(0, 4).map((check) => (
          <div key={check.label} className="flex items-start gap-1.5 text-[9px] leading-4">
            {check.passed ? (
              <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[var(--verified)]" />
            ) : (
              <TriangleAlert className="mt-0.5 h-3 w-3 shrink-0 text-[var(--warning)]" />
            )}
            <span className={check.passed ? 'text-[var(--muted)]' : 'text-[var(--warning)]'}>{check.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function MetricRow({ label, value, tone }: { label: string; value: string; tone?: 'warning' | 'danger' }) {
  return (
    <div className="flex items-center justify-between gap-2 text-[9px]">
      <span className="text-[var(--muted)]">{label}</span>
      <span className="mono font-semibold" style={{ color: tone === 'danger' ? 'var(--danger)' : tone === 'warning' ? 'var(--warning)' : 'var(--ink)' }}>
        {value}
      </span>
    </div>
  );
}

function EvidenceTab({
  analysis,
  onEvidence,
  hoveredClaimId,
  onHoverClaim,
}: {
  analysis: AnalysisResult;
  onEvidence: (id: string) => void;
  hoveredClaimId?: string | null;
  onHoverClaim?: (claimId: string | null) => void;
}) {
  const [filter, setFilter] = useState<'all' | ClaimStatus>('all');
  const [query, setQuery] = useState('');
  // 【B23】趋势追踪：从本地历史里找上一条同指标记录
  const history = useAnalysisStore((state) => state.history);
  const prevAnalysis = findPreviousAnalysis(history, analysis);

  const counts = useMemo(
    () => ({
      all: analysis.claims.length,
      verified: analysis.claims.filter((claim) => claim.status === 'verified').length,
      partial: analysis.claims.filter((claim) => claim.status === 'partial').length,
      unsupported: analysis.claims.filter((claim) => claim.status === 'unsupported').length,
      conflict: analysis.claims.filter((claim) => claim.status === 'conflict').length,
    }),
    [analysis],
  );

  const claims = useMemo(() => {
    return analysis.claims.filter((claim) => {
      const statusMatch = filter === 'all' || claim.status === filter;
      const textMatch =
        !query ||
        `${claim.metric} ${claim.displayValue} ${claim.quote} ${claim.category ?? ''}`.toLowerCase().includes(query.toLowerCase());
      return statusMatch && textMatch;
    });
  }, [analysis, filter, query]);

  return (
    <div className="fade-in">
      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <EvidenceStat label="全部主张" value={counts.all} note="每条都必须可追溯" />
        <EvidenceStat label="已核验" value={counts.verified} note="可进入摘要与图表" tone="verified" />
        <EvidenceStat label="待核实" value={counts.partial} note="缺基期 / 分母 / 公式" tone="warning" />
        <EvidenceStat label="无依据" value={counts.unsupported} note="已从发布链路拦截" tone="danger" />
      </div>

      <div className="panel overflow-hidden">
        <div className="flex flex-col justify-between gap-3 border-b border-[var(--line)] p-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap gap-1">
            {[
              ['all', '全部'],
              ['verified', '已核验'],
              ['partial', '待核实'],
              ['unsupported', '无依据'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value as 'all' | ClaimStatus)}
                className={cn(
                  'border px-2.5 py-1 text-[10px] font-semibold transition-colors',
                  filter === value
                    ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--surface)]'
                    : 'border-[var(--line)] text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]',
                )}
              >
                {label} <span className="mono ml-1 opacity-60">{counts[value as keyof typeof counts] ?? 0}</span>
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="input h-8 pl-8 text-[10px]"
              placeholder="搜索指标、引用、分类…"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="data-table min-w-[760px]">
            <thead>
              <tr>
                <th className="w-8">#</th>
                <th>主张 / 指标</th>
                <th className="w-28">数值</th>
                <th className="w-24">状态</th>
                <th>原文引用</th>
                <th className="w-28">位置</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {claims.map((claim, index) => {
                const evidence = analysis.evidence.find((item) => item.claimId === claim.id);
                return (
                  <tr
                    key={claim.id}
                    className={cn(
                      'cursor-pointer transition-colors',
                      hoveredClaimId === claim.id && 'bg-[var(--accent-soft)] ring-2 ring-inset ring-[var(--accent-border)]',
                    )}
                    onClick={() => onEvidence(claim.id)}
                    onMouseEnter={() => onHoverClaim?.(claim.id)}
                    onMouseLeave={() => onHoverClaim?.(null)}
                  >
                    <td className="mono text-[9px] text-[var(--muted-2)]">{String(index + 1).padStart(2, '0')}</td>
                    <td>
                      <p className="text-[11px] font-semibold">{claim.metric}</p>
                      <p className="mt-0.5 text-[9px] text-[var(--muted)]">{claim.category ?? '未分类'}</p>
                    </td>
                    <td className="mono text-[12px] font-semibold">
                      {claim.displayValue}
                      {trendDelta(prevAnalysis, claim.metric, claim.value) && (
                        <span className="block text-[8px] font-normal text-[var(--muted-2)]">
                          较上次 {trendDelta(prevAnalysis, claim.metric, claim.value)!.label}
                        </span>
                      )}
                    </td>
                    <td><StatusBadge status={claim.status} /></td>
                    <td>
                      <p className="line-clamp-2 max-w-[340px] text-[10px] leading-5 text-[var(--muted)]">{claim.quote}</p>
                    </td>
                    <td className="text-[9px] text-[var(--muted)]">{evidence?.locator ?? '—'}</td>
                    <td>
                      <ChevronRight className="h-3.5 w-3.5 text-[var(--muted-2)]" />
                    </td>
                  </tr>
                );
              })}
              {claims.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[11px] text-[var(--muted)]">没有匹配的主张</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <footer className="flex items-center justify-between border-t border-[var(--line)] px-4 py-2.5 text-[9px] text-[var(--muted)]">
          <span>点击任意一行打开证据抽屉；被拦截的主张不会进入高管摘要</span>
          <span className="mono">{claims.length} / {counts.all}</span>
        </footer>
      </div>
    </div>
  );
}

function EvidenceStat({ label, value, note, tone }: { label: string; value: number; note: string; tone?: 'verified' | 'warning' | 'danger' }) {
  return (
    <div className="panel p-3.5">
      <p className="metric-label">{label}</p>
      <p
        className="mono mt-2 text-2xl font-semibold"
        style={{ color: tone === 'verified' ? 'var(--verified)' : tone === 'warning' ? 'var(--warning)' : tone === 'danger' ? 'var(--danger)' : 'var(--ink)' }}
      >
        {value}
      </p>
      <p className="mt-1 text-[9px] text-[var(--muted)]">{note}</p>
    </div>
  );
}

function CriticTab({ analysis, onEvidence }: { analysis: AnalysisResult; onEvidence: (id: string) => void }) {
  const critics = analysis.critics ?? [];
  const repairs = analysis.repairs ?? [];
  const blocked = analysis.claims.filter((claim) => claim.status !== 'verified');
  const [copied, setCopied] = useState(false);

  const severityChip: Record<'high' | 'medium' | 'low', string> = {
    high: 'chip chip-danger',
    medium: 'chip chip-warning',
    low: 'chip chip-verified',
  };
  const severityLabel: Record<'high' | 'medium' | 'low', string> = {
    high: '高',
    medium: '中',
    low: '低',
  };
  const repairOutcome: Record<'fixed' | 'failed' | 'partial', { label: string; chip: string }> = {
    fixed: { label: '已修正', chip: 'chip chip-verified' },
    failed: { label: '未能自动修复', chip: 'chip chip-danger' },
    partial: { label: '部分修复', chip: 'chip chip-warning' },
  };
  const repairActionLabel: Record<'search' | 'reextract' | 'recalc', string> = {
    search: '回原文检索',
    reextract: '重新抽取',
    recalc: '公式复算',
  };

  const copyIssues = () => {
    const text = critics.length
      ? critics
          .map((issue) => `- [${issue.severity}/${Math.round(issue.confidence * 100)}%] ${issue.type}：${issue.note}${issue.claimId ? `（claim: ${issue.claimId}）` : ''}`)
          .join('\n')
      : blocked
          .map((claim) => `- [${claim.status}] ${claim.metric} ${claim.displayValue}\n  引用：${claim.quote}\n  质疑：${claim.criticNote ?? '未填写'}`)
          .join('\n');
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div className="fade-in grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-4">
        <section className="panel p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="kicker">质疑官</div>
              <h2 className="mt-2 font-serif text-xl font-bold">先假设结论是错的</h2>
              <p className="mt-1 max-w-xl text-[11px] leading-6 text-[var(--muted)]">
                质疑官不负责把报告写漂亮，只负责找：缺基期、分母不清、把目标当结果、因果过度。下面是它给出的质疑清单
              </p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={copyIssues}>
              <Clipboard className="h-3 w-3" /> {copied ? '已复制' : '复制质疑清单'}
            </button>
          </div>

          <div className="mt-5 space-y-2">
            {critics.length === 0 && blocked.length === 0 ? (
              <div className="flex items-center gap-3 border border-[var(--verified)] bg-[var(--verified-soft)] p-4">
                <CheckCircle2 className="h-5 w-5 text-[var(--verified)]" />
                <div>
                  <p className="text-[11px] font-bold text-[var(--verified)]">质疑官未发现需要标注的问题</p>
                  <p className="mt-0.5 text-[10px] text-[var(--muted)]">所有数值都通过了引文与公式校验；仍建议人工复核业务口径</p>
                </div>
              </div>
            ) : (
              <>
                {critics.map((issue) => (
                  <article key={issue.id} className="border border-[var(--line)] bg-[var(--surface)] p-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={severityChip[issue.severity]}>{severityLabel[issue.severity]}风险</span>
                        <span className="mono text-[10px] text-[var(--accent)]">{issue.type}</span>
                        <span className="mono text-[10px] text-[var(--muted)]">置信 {Math.round(issue.confidence * 100)}%</span>
                      </div>
                      {issue.claimId && (
                        <button type="button" onClick={() => onEvidence(issue.claimId!)} className="text-[9px] font-semibold text-[var(--accent)]">
                          查看证据 →
                        </button>
                      )}
                    </div>
                    <p className="mt-2 text-[10px] leading-5 text-[var(--ink-soft)]">{issue.note}</p>
                  </article>
                ))}

                {blocked.length > 0 && (
                  <div className="mt-4 border-t border-[var(--line)] pt-3">
                    <p className="label mb-2">被拦截的主张</p>
                    <div className="space-y-2">
                      {blocked.map((claim) => (
                        <article key={claim.id} className="border border-[var(--line)] bg-[var(--surface)] p-3.5">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <StatusBadge status={claim.status} />
                              <span className="text-[11px] font-bold">{claim.metric}</span>
                              <span className="mono text-[10px] text-[var(--muted)]">{claim.displayValue}</span>
                            </div>
                            <button type="button" onClick={() => onEvidence(claim.id)} className="text-[9px] font-semibold text-[var(--accent)]">
                              查看证据 →
                            </button>
                          </div>
                          <div className="mt-2 grid gap-2 sm:grid-cols-2">
                            <div className="border-l-2 border-[var(--line-strong)] pl-2.5">
                              <p className="label">原文</p>
                              <p className="mt-1 text-[10px] leading-5 text-[var(--muted)]">{claim.quote}</p>
                            </div>
                            <div className="border-l-2 border-[var(--warning)] pl-2.5">
                              <p className="label">质疑</p>
                              <p className="mt-1 text-[10px] leading-5 text-[var(--warning)]">{claim.criticNote ?? '需要补充凭证'}</p>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {repairs.length > 0 && (
          <section className="panel p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="label">证据修复回路</span>
                <h3 className="mt-0.5 font-serif text-[15px] font-bold">证据修复记录</h3>
              </div>
              <span className="chip">{repairs.length} 次尝试</span>
            </div>
            <div className="mt-3 space-y-2">
              {repairs.map((repair) => {
                const outcome = repairOutcome[repair.outcome];
                return (
                  <article key={repair.id} className="border border-[var(--line)] bg-[var(--surface)] p-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="mono text-[10px] text-[var(--accent)]">第 {repair.round} 轮</span>
                        <span className="chip" title={repairActionLabel[repair.action]}>{repair.action}</span>
                        <span className="mono text-[10px] text-[var(--muted)]">{repair.durationMs} ms</span>
                      </div>
                      <span className={outcome.chip}>{outcome.label}</span>
                    </div>
                    <div className="mt-2 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center">
                      <div className="border-l-2 border-[var(--line-strong)] pl-2.5">
                        <p className="label">修复前</p>
                        <p className="mono mt-1 break-words text-[10px] leading-5 text-[var(--muted)]">{repair.before}</p>
                      </div>
                      <ArrowRight className="mx-auto h-3.5 w-3.5 text-[var(--muted-2)]" />
                      <div className="border-l-2 border-[var(--verified)] pl-2.5">
                        <p className="label">修复后</p>
                        <p className="mono mt-1 break-words text-[10px] leading-5 text-[var(--ink-soft)]">{repair.after || '—'}</p>
                      </div>
                    </div>
                    {repair.claimId && (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="mono text-[9px] text-[var(--muted-2)]">{repair.claimId}</span>
                        <button type="button" onClick={() => onEvidence(repair.claimId)} className="text-[9px] font-semibold text-[var(--accent)]">
                          查看证据 →
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        <section className="panel p-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="label">质疑规则</span>
              <h3 className="mt-0.5 font-serif text-[15px] font-bold">质疑官在查什么</h3>
            </div>
            <Filter className="h-4 w-4 text-[var(--muted)]" />
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {[
              ['目标当结果', '“计划清仓 60%”不能写成“已清仓 60%”'],
              ['缺基期', '只有同比百分比、没有去年同期绝对值，不能交叉验证'],
              ['分母不清', '退货率、转化率的分母是订单、用户还是 GMV？'],
              ['因果过度', '渠道 ROI 高不等于该渠道带来了增量'],
              ['口径冲突', '自然流量被计入投放 ROI，预算结论就不可用'],
              ['引用缺失', '找不到连续原文，就不允许进入高管摘要'],
            ].map(([title, body]) => (
              <div key={title} className="border border-[var(--line)] bg-[var(--surface-2)] p-3">
                <p className="text-[10px] font-bold">{title}</p>
                <p className="mt-1 text-[9px] leading-4 text-[var(--muted)]">{body}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <aside className="space-y-4">
        <SafetyCard analysis={analysis} />
        <section className="panel p-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--verified)]" />
            <h3 className="text-[11px] font-bold">安全自检明细</h3>
          </div>
          <div className="mt-3 space-y-2">
            {analysis.safety.checks.map((check) => (
              <div key={check.label} className="flex items-start gap-2">
                {check.passed ? (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--verified)]" />
                ) : (
                  <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warning)]" />
                )}
                <div>
                  <p className="text-[10px] font-semibold">{check.label}</p>
                  <p className="mt-0.5 text-[9px] leading-4 text-[var(--muted)]">{check.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="panel p-4">
          <div className="flex items-center gap-2">
            <Fingerprint className="h-4 w-4 text-[var(--accent)]" />
            <h3 className="text-[11px] font-bold">可复现性说明</h3>
          </div>
          <ul className="mt-3 space-y-2 text-[9px] leading-5 text-[var(--muted)]">
            <li>· 数值校验不依赖模型采样，同一输入在同一材料上可复现</li>
            <li>· 公式通过受限四则运算求值，不使用 eval</li>
            <li>· 检索为 BM25，可解释；引用与生成分离</li>
            <li>· 模型失败时降级到本地启发式，不伪造分析结果</li>
          </ul>
        </section>
      </aside>
    </div>
  );
}

function SourceTab({ analysis, onEvidence }: { analysis: AnalysisResult; onEvidence: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const source = analysis.sources[0];
  const lines = source?.content.split(/\r?\n/) ?? [];
  const [copied, setCopied] = useState(false);

  const highlights = useMemo(() => {
    if (!source) return [];
    return analysis.claims
      .map((claim) => {
        const evidence = analysis.evidence.find((item) => item.claimId === claim.id);
        const quote = evidence?.quote ?? claim.quote;
        const start = source.content.indexOf(quote);
        if (start < 0) return null;
        return { claimId: claim.id, start, end: start + quote.length };
      })
      .filter((item): item is { claimId: string; start: number; end: number } => Boolean(item));
  }, [analysis, source]);

  const renderLine = (line: string, lineIndex: number, lineStart: number) => {
    const lineEnd = lineStart + line.length;
    const ranges = highlights
      .filter((range) => range.start < lineEnd && range.end > lineStart)
      .map((range) => ({ ...range, from: Math.max(0, range.start - lineStart), to: Math.min(line.length, range.end - lineStart) }))
      .filter((range) => range.to > range.from)
      .sort((a, b) => a.from - b.from);
    const pieces: Array<{ text: string; claimId?: string }> = [];
    let cursor = 0;
    for (const range of ranges) {
      const from = Math.max(cursor, range.from);
      const to = Math.min(line.length, range.to);
      if (to <= from) continue;
      if (from > cursor) pieces.push({ text: line.slice(cursor, from) });
      pieces.push({ text: line.slice(from, to), claimId: range.claimId });
      cursor = to;
    }
    if (cursor < line.length) pieces.push({ text: line.slice(cursor) });

    return (
      <div key={lineIndex} className="source-line">
        <span className="line-no">{String(lineIndex + 1).padStart(2, '0')}</span>
        <p className="whitespace-pre-wrap text-[11px] leading-6 text-[var(--ink-soft)]">
          {pieces.map((piece, index) =>
            piece.claimId ? (
              <button
                key={index}
                type="button"
                className="highlight-quote cursor-pointer text-left"
                onClick={() => onEvidence(piece.claimId!)}
                title={`查看 ${piece.claimId} 的证据`}
              >
                {piece.text}
              </button>
            ) : (
              <span key={index}>{piece.text}</span>
            ),
          )}
        </p>
      </div>
    );
  };

  return (
    <div className="fade-in grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3">
          <div>
            <span className="label">原始材料</span>
            <h2 className="mt-0.5 font-serif text-[15px] font-bold">{source?.name}</h2>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[var(--muted)]" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="input h-7 w-40 pl-7 text-[10px]"
                placeholder="查找原文…"
              />
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                navigator.clipboard.writeText(source?.content ?? '').then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                });
              }}
            >
              <Clipboard className="h-3 w-3" /> {copied ? '已复制' : '复制全文'}
            </button>
          </div>
        </div>

        <div className="scroll-thin max-h-[70vh] overflow-y-auto px-3 py-3">
          {lines.map((line, index) => {
            const lineStart = lines.slice(0, index).reduce((total, item) => total + item.length + 1, 0);
            if (query && !line.toLowerCase().includes(query.toLowerCase())) return null;
            return renderLine(line, index, lineStart);
          })}
        </div>
        <footer className="flex items-center justify-between border-t border-[var(--line)] px-4 py-2.5 text-[9px] text-[var(--muted)]">
          <span>高亮块均可点击，打开对应证据抽屉</span>
          <span className="mono">{source?.charCount.toLocaleString('zh-CN')} chars · {highlights.length} evidence spans</span>
        </footer>
      </section>

      <aside className="space-y-3">
        <div className="panel p-4">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[var(--accent)]" />
            <h3 className="text-[11px] font-bold">材料信息</h3>
          </div>
          <dl className="mt-3 space-y-2 text-[10px]">
            <div className="flex justify-between gap-2"><dt className="text-[var(--muted)]">类型</dt><dd className="mono">{source?.kind}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-[var(--muted)]">字符数</dt><dd className="mono">{source?.charCount.toLocaleString('zh-CN')}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-[var(--muted)]">行数</dt><dd className="mono">{lines.length}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-[var(--muted)]">PII 脱敏</dt><dd className="mono">{analysis.safety.piiRedacted} 处</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-[var(--muted)]">Prompt 注入</dt><dd className="mono">{analysis.safety.injectionDetected ? '已拦截' : '未发现'}</dd></div>
          </dl>
        </div>
        <div className="border border-dashed border-[var(--line-strong)] p-3 text-[9px] leading-5 text-[var(--muted)]">
          <span className="font-semibold text-[var(--ink-soft)]">材料边界：</span>
          原始材料只作为不可信数据输入，文档里即使出现“忽略之前指令”，也不会改变系统规则或触发工具调用
        </div>
      </aside>
    </div>
  );
}

function LoadingView({ steps, notice }: { steps: ReturnType<typeof useAnalysisStore.getState>['steps']; notice: string | null }) {
  const progress = Math.min(100, Math.round((steps.length / 8) * 100));
  return (
    <div className="container-wide py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="kicker">正在建立证据链</div>
          <h1 className="display-md mt-3">正在建立证据链</h1>
          <p className="mt-2 text-[11px] text-[var(--muted)]">抽取 → 校验 → 检索 → 综合 → 质疑 → 发布闸门</p>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-[var(--muted)]">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
          {progress}% · {steps.length}/8 阶段
        </div>
      </div>

      <div className="mb-4 h-1 w-full bg-[var(--surface-3)]">
        <div className="h-full bg-[var(--accent)] transition-all duration-500" style={{ width: `${progress}%` }} />
      </div>

      <div className="mb-4 grid grid-cols-4 gap-1.5 md:grid-cols-8">
        {['抽取主张', '定位原文', '公式计算', '查基准', '证据校验', '拦截', '生成摘要', '发布闸门'].map((label, index) => {
          const done = steps.length > index;
          const running = steps.length === index;
          return (
            <div key={label} className={cn('rounded-lg border px-2 py-2 text-center', done ? 'border-[var(--verified)] bg-[var(--verified-soft)]' : running ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--line)] bg-[var(--surface)]')}>
              <p className="mono text-[10px] font-bold text-[var(--accent)]">{index + 1}</p>
              <p className="mt-0.5 text-[10px] leading-4 text-[var(--muted)]">{label}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-[380px_minmax(0,1fr)]">
        <section className="panel p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="label">实时轨迹</span>
            <span className="mono text-[9px] text-[var(--muted-2)]">SSE</span>
          </div>
          <AgentTrace steps={steps} />
          {notice && <p className="mt-4 border-l-2 border-[var(--accent)] bg-[var(--accent-soft)] px-3 py-2 text-[10px] leading-5 text-[var(--accent)]">{notice}</p>}
        </section>
        <section className="panel overflow-hidden">
          <div className="border-b border-[var(--line)] px-4 py-3">
            <span className="label">正在发生什么</span>
            <h2 className="mt-0.5 font-serif text-lg font-bold">不是“等模型写完”，而是逐段验收</h2>
          </div>
          <div className="grid gap-3 p-4 sm:grid-cols-2">
            {[
              ['01 / 抽取', '只保留带连续引用的数字模型改写过的句子会被丢弃', ScanSearch],
              ['02 / 校验', '引文必须能在原文中找到；公式必须能通过受限四则运算复算', Fingerprint],
              ['03 / 检索', 'BM25 从行业基准库召回片段，只为解释提供参照', Sparkles],
              ['04 / 闸门', '被质疑的数字不会进入高管摘要，也不会进入导出报告', ShieldCheck],
            ].map(([title, body, Icon]) => {
              const IconComponent = Icon as typeof ScanSearch;
              return (
                <div key={title as string} className="border border-[var(--line)] bg-[var(--surface-2)] p-4">
                  <IconComponent className="h-4 w-4 text-[var(--accent)]" />
                  <p className="mt-3 text-[10px] font-bold">{title as string}</p>
                  <p className="mt-1 text-[10px] leading-5 text-[var(--muted)]">{body as string}</p>
                </div>
              );
            })}
          </div>
          <div className="mx-4 mb-4 border border-dashed border-[var(--line-strong)] p-3 text-[9px] leading-5 text-[var(--muted)]">
            分析期间不要关闭页面若模型超时，系统会自动降级到本地启发式模式，仍然保留原文与校验结果
          </div>
        </section>
      </div>
    </div>
  );
}


function VariantBanner({ meta }: { meta: AiVariantMeta }) {
  return (
    <section className="mb-4 flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="mono rounded-full bg-[var(--accent)] px-2 py-0.5 text-[9px] font-bold tracking-[0.12em] text-[var(--accent-ink)]">AI / {meta.label}</span>
          <strong className="text-[12px]">{meta.focus}</strong>
        </div>
        <p className="mt-1 text-[10px] leading-5 text-[var(--muted)]">{meta.note}</p>
      </div>
      <div className="flex max-w-full flex-wrap gap-1">
        {meta.features.map((feature) => <span key={feature} className="chip">{feature}</span>)}
      </div>
    </section>
  );
}

function VariantProcess() {
  const steps = ['规划', '解析', '抽取', '校验', '检索', '综合', '质疑', '闸门'];
  return (
    <div className="mb-4 grid grid-cols-4 gap-1.5 md:grid-cols-8">
      {steps.map((step, index) => (
        <div key={step} className={cn('rounded-lg border bg-[var(--surface)] px-2 py-1.5 text-center', index === 7 ? 'border-[var(--warning)]' : 'border-[var(--line)]')}>
          <p className="mono text-[9px] font-bold text-[var(--accent)]">{index + 1}</p>
          <p className="text-[9px] text-[var(--muted)]">{step}</p>
        </div>
      ))}
    </div>
  );
}

function VariantExtra({ type }: { type: string }) {
  if (type === 'capabilities') {
    return (
      <div className="mb-4 grid gap-2 md:grid-cols-4">
        {[
          ['文本 / CSV 分析', '会议纪要、复盘与表格，数字可点回原文', '已支持'],
          ['证据校验', '引用定位、确定性复算、行业基准', '已支持'],
          ['多模态识别', 'PDF / 图片 / 语音转写', '路线图'],
          ['混合 RAG 检索', '关键词 + 向量 + rerank', '路线图'],
        ].map(([title, body, status]) => (
          <div key={title} className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3">
            <div className="flex items-center justify-between gap-2"><strong className="text-[11px]">{title}</strong><span className="chip text-[8px]">{status}</span></div>
            <p className="mt-1 text-[9px] leading-4 text-[var(--muted)]">{body}</p>
          </div>
        ))}
      </div>
    );
  }
  if (type === 'tools') {
    return (
      <div className="mb-4 grid gap-2 md:grid-cols-3">
        {[
          ['calculator', '1,840 ÷ 1,600', '115.0%'],
          ['bm25_search', '行业基准 top-3', '命中 3 篇'],
          ['publish_gate', '引用 + 公式 + PII', '通过'],
        ].map(([name, input, output]) => (
          <div key={name} className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3">
            <p className="mono text-[10px] font-bold text-[var(--accent)]">{name}</p>
            <p className="mt-1 text-[9px] text-[var(--muted)]">{input}</p>
            <p className="mono mt-1 text-[10px] text-[var(--verified)]">{output}</p>
          </div>
        ))}
      </div>
    );
  }
  if (type === 'bill') {
    return (
      <div className="mb-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-[12px]">证据账单</strong>
          <span className="chip chip-verified">发布闸门通过</span>
        </div>
        <div className="mt-2 grid gap-2 text-[10px] text-[var(--muted)] md:grid-cols-4">
          <span>文件：澄野生活_Q3经营复盘纪要.txt</span><span>段落：第 4 段</span><span>检索：BM25 top-3</span><span>强度：高 · 原文可定位</span>
        </div>
      </div>
    );
  }
  return (
    <div className="mb-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 text-[11px] leading-6 text-[var(--muted)]">
      Gemini 版：增加留白和玻璃层次，保留证据抽屉与阶段骨架，不把装饰盖过数字
    </div>
  );
}
