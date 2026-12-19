import { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookMarked,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  TriangleAlert,
  Wrench,
} from 'lucide-react';
import type { ActionItem, AnalysisResult, ChartSpec } from '@shared/types';
import { AgentTrace } from '../../components/AgentTrace';
import { ChartRenderer } from '../../components/ChartRenderer';
import { EvidenceChainMap } from '../../components/EvidenceChainMap';
import { KpiCard } from '../../components/KpiCard';
import { StatusBadge } from '../../components/StatusBadge';
import { cn, percent } from '../../lib/format';
import { findPreviousAnalysis, trendDelta } from '../../lib/trend';
import { useAnalysisStore } from '../../store/analysis';
import { SafetyCard } from './SafetyCard';

/**
 * 看板页签：KPI → 高管摘要 → 图表 → 洞察 → 行动，右侧是闸门/工具/轨迹/基准
 *
 * 这一屏是产品的"结论面"，所有数字都必须能点回证据
 */
export function DashboardTab({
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
  /** KPI 缺基期时跳到质疑室 */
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
    <div id="dashboard-export-root" className="fade-in space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {analysis.kpis.map((kpi, index) => (
          <KpiCard key={kpi.id} kpi={kpi} index={index} onEvidence={onEvidence} onMissingBaseline={onGoCritic} />
        ))}
      </div>

      <EvidenceChainMap analysis={analysis} onSelectClaim={onEvidence} />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_336px]">
        <div className="space-y-4">
          <section className="panel-ledger overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="folio">№ 01</span>
                <span className="label">高管摘要</span>
                <span className="chip chip-verified"><CheckCircle2 className="h-2.5 w-2.5" /> 仅含已核验主张</span>
                <span className="text-[12px] text-[var(--muted-2)]">AI 生成 · 请核对原始证据</span>
              </div>
              <span className={cn('stamp', analysis.safety.passed ? 'stamp-ok' : '')}>
                {analysis.safety.passed ? '已核对' : '有保留'}
              </span>
            </div>
            <div className="grid gap-4 p-4 sm:grid-cols-[1fr_168px]">
              <div>
                <p className="text-[15px] leading-7 text-[var(--ink-soft)]">{analysis.summary}</p>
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
                  <p className="metric-sm text-[var(--ink)]">{analysis.healthScore}<span className="text-[13px] font-semibold text-[var(--muted)]">/100</span></p>
                  <p className="mt-1 text-[12px] text-[var(--muted)]">报告健康度</p>
                  <p className="mt-2 text-[12px] leading-5 text-[var(--muted-2)]">引用覆盖与拦截明细见右侧发布闸门</p>
                </div>
                <button type="button" onClick={onGoEvidence} className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--accent)]">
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
                <h3 className="mt-0.5 font-serif text-[18px] font-bold">这些数字意味着什么</h3>
                <p className="mt-0.5 text-[12px] text-[var(--muted-2)]">AI 生成 · 请核对原始证据</p>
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
                      <h4 className="text-[15px] font-bold">{insight.title}</h4>
                      <span className={cn('chip', insight.impact === 'high' ? 'chip-danger' : insight.impact === 'medium' ? 'chip-warning' : '')}>
                        {insight.impact === 'high' ? '高影响' : insight.impact === 'medium' ? '中影响' : '低影响'}
                      </span>
                      <span className="text-[12px] text-[var(--muted)]">{insight.category}</span>
                    </div>
                    <p className="mt-1.5 text-[15px] leading-7 text-[var(--muted)]">{insight.body}</p>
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
                <h3 className="mt-0.5 font-serif text-[18px] font-bold">把结论落到下一步</h3>
                <p className="mt-0.5 text-[12px] text-[var(--muted-2)]">AI 生成 · 请核对原始证据</p>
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
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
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

function AuditHero({ analysis, onEvidence }: { analysis: AnalysisResult; onEvidence: (id: string) => void }) {
  const blocked = analysis.claims.find((claim) => claim.status === 'unsupported' || claim.status === 'conflict')
    ?? analysis.claims.find((claim) => claim.status === 'partial');
  const verified = analysis.claims.filter((claim) => claim.status === 'verified').length;
  const credibilityIssues = analysis.credibility
    ? [...analysis.credibility.blockers, ...analysis.credibility.warnings].slice(0, 4)
    : [];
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
            <p className="label text-[var(--accent)]">可信度与基准</p>
            <span className="text-[12px] text-[var(--muted-2)]">由质疑与修复结果计算，不重复摘要</span>
          </div>
          {analysis.credibility ? (
            <div className="mt-3">
              <span className={cn('chip', analysis.credibility.score < 70 ? 'chip-warning' : 'chip-verified')}>
                可信度 {analysis.credibility.score}/100{analysis.credibility.score < 70 && ' · 低于 70，建议复核'}
              </span>
              {credibilityIssues.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {credibilityIssues.map((text) => (
                    <li key={text} className="flex items-start gap-2 text-[13px] leading-6 text-[var(--muted)]">
                      <span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-[var(--muted-2)]" aria-hidden="true" />
                      {text}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <p className="mt-3 text-[13px] leading-6 text-[var(--muted)]">本次分析没有生成可信度评分。</p>
          )}
          {analysis.tokenUsage && analysis.tokenUsage.total > 0 && (
            <p className="mono mt-3 text-[12px] text-[var(--muted-2)]">
              本次分析消耗 {analysis.tokenUsage.total.toLocaleString('zh-CN')} tokens，约 {analysis.tokenUsage.estimatedCostUSD.toFixed(6)} USD（估算）
            </p>
          )}
          {analysis.benchmarkGaps && analysis.benchmarkGaps.filter((gap) => gap.verdict !== 'no-benchmark').length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2" title="依据内置基准库的数值区间判定；定性指标不参与">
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
              <span className="text-[13px] leading-6 text-[var(--warning-ink)]"><b>被拦截：</b>{blocked.text}<span className="ml-1 underline">打开证据</span></span>
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {stats.map((stat) => (
            <button
              key={stat.label}
              type="button"
              className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2 text-left transition-colors hover:border-[var(--accent-border)] hover:bg-[var(--accent-soft)]"
              onClick={() => analysis.claims[0] && onEvidence(analysis.claims[0].id)}
            >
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
  const STORAGE_KEY = 'cittabcula-claim-expanded';
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') as Record<string, boolean>;
    } catch {
      return {};
    }
  });
  const persist = (next: Record<string, boolean>) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // localStorage 被禁用时只保留本次会话状态
    }
  };
  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      persist(next);
      return next;
    });
  };
  const [showAll, setShowAll] = useState(false);
  const [limit, setLimit] = useState(50);
  const visibleClaims = showAll ? analysis.claims.slice(0, limit) : analysis.claims.slice(0, 6);
  const allExpanded = analysis.claims.length > 0 && analysis.claims.every((claim) => expanded[claim.id]);
  const setAll = (value: boolean) => {
    setExpanded((prev) => {
      const next: Record<string, boolean> = { ...prev };
      analysis.claims.forEach((claim) => {
        next[claim.id] = value;
      });
      persist(next);
      return next;
    });
  };
  return (
    <section className="panel overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-3">
        <div>
          <p className="label text-[var(--accent)]">证据链主张</p>
          <h3 className="mt-0.5 font-serif text-[18px] font-bold">每条结论都能点开</h3>
        </div>
        <span className="flex shrink-0 items-center gap-2">
          <span className="mono text-[9px] text-[var(--muted)]">{analysis.claims.length} 条</span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setAll(!allExpanded)}
          >
            {allExpanded ? '全部收起' : '全部展开'}
          </button>
        </span>
      </div>
      <div>
        {visibleClaims.map((claim) => {
          const trend = trendDelta(prevAnalysis, claim.metric, claim.value);
          const open = Boolean(expanded[claim.id]);
          const evidence = analysis.evidence.find((item) => item.claimId === claim.id);
          return (
            <div
              key={claim.id}
              onMouseEnter={() => onHoverClaim?.(claim.id)}
              onMouseLeave={() => onHoverClaim?.(null)}
              className={cn(
                'border-b border-[var(--line)] last:border-0',
                hoveredClaimId === claim.id && 'bg-[var(--accent-soft)] ring-2 ring-inset ring-[var(--accent-border)]',
              )}
            >
              <div className="flex items-start justify-between gap-3 px-4 py-2.5">
                <button
                  type="button"
                  onClick={() => toggle(claim.id)}
                  aria-expanded={open}
                  className="flex min-w-0 flex-1 items-start gap-2 text-left"
                >
                  <ChevronRight
                    className={cn('mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--muted-2)] transition-transform', open && 'rotate-90')}
                  />
                  <span className="min-w-0 text-[11px] font-semibold">{claim.text}</span>
                </button>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="text-right">
                    <span className="mono block text-[10px] text-[var(--muted)]">{claim.displayValue}</span>
                    {trend && <span className="mono block text-[8px] text-[var(--muted-2)]">较上次 {trend.label}</span>}
                  </span>
                  <StatusBadge status={claim.status} />
                </span>
              </div>
              {open ? (
                <div className="px-4 pb-3 pl-10 text-[12px] leading-6 text-[var(--muted)]">
                  {evidence?.quote ? <p>“{evidence.quote}”</p> : <p>暂无原文引用</p>}
                  <button
                    type="button"
                    onClick={() => onEvidence(claim.id)}
                    className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline"
                  >
                    查看完整证据 <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              ) : null}
            </div>
          );
        })}
        {analysis.claims.length > 6 ? (
          showAll && analysis.claims.length > limit ? (
            <button type="button" onClick={() => setLimit((value) => value + 50)} className="btn btn-ghost btn-sm m-3">
              再显示 50 条（剩余 {analysis.claims.length - limit}）
            </button>
          ) : showAll ? (
            <button type="button" onClick={() => setShowAll(false)} className="btn btn-ghost btn-sm m-3">
              收起，只看前 6 条
            </button>
          ) : (
            <button type="button" onClick={() => setShowAll(true)} className="btn btn-ghost btn-sm m-3">
              展开全部 {analysis.claims.length} 条
            </button>
          )
        ) : null}
      </div>
    </section>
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
        <p className={cn('text-[15px] font-semibold', done && 'text-[var(--muted)] line-through')}>{action.task}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-[var(--muted)]">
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
          <h3 className="mt-0.5 font-serif text-[18px] font-bold">工具调用</h3>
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
