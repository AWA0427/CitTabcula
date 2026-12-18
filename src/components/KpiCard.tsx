import { ArrowDownRight, ArrowRight, ArrowUpRight, Minus } from 'lucide-react';
import type { KPI } from '@shared/types';

export function KpiCard({
  kpi,
  index,
  onEvidence,
  onMissingBaseline,
}: {
  kpi: KPI;
  index: number;
  onEvidence?: (claimId: string) => void;
  /** 点击「无同比 · 缺基期」时跳转质疑室；未传时降级为纯文本 */
  onMissingBaseline?: () => void;
}) {
  const TrendIcon = kpi.trend === 'up' ? ArrowUpRight : kpi.trend === 'down' ? ArrowDownRight : ArrowRight;
  const trendColor = kpi.trend === 'up' ? 'var(--verified)' : kpi.trend === 'down' ? 'var(--danger)' : 'var(--muted)';
  const hasChange = Boolean(kpi.change?.trim());

  return (
    <article
      className="panel hover-lift fade-up group relative overflow-hidden p-4"
      style={{ animationDelay: `${index * 55}ms` }}
    >
      <div className="absolute right-3 top-3 mono text-[12px] text-[var(--muted-2)]">{String(index + 1).padStart(2, '0')}</div>
      <p className="metric-label pr-8">{kpi.label}</p>
      <div className="mt-3 flex items-end gap-1.5">
        <span className="metric">{kpi.value}</span>
        {kpi.unit && <span className="mb-1 text-[13px] font-semibold text-[var(--muted)]">{kpi.unit}</span>}
      </div>
      {hasChange ? (
        <div className="mt-3 flex items-center gap-1.5 text-[13px]" style={{ color: trendColor }}>
          <TrendIcon className="h-3.5 w-3.5" />
          <span className="font-semibold">{kpi.change}</span>
        </div>
      ) : onMissingBaseline ? (
        <button
          type="button"
          onClick={onMissingBaseline}
          className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--warning)] underline decoration-dotted underline-offset-4 transition-colors hover:text-[var(--warning-ink)]"
          title="该指标没有可比基期，去质疑室看原因"
        >
          <Minus className="h-3.5 w-3.5" /> 无同比 · 缺基期
        </button>
      ) : (
        <p className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--warning)]">
          <Minus className="h-3.5 w-3.5" /> 无同比 · 缺基期
        </p>
      )}
      <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-[var(--muted)]">{kpi.description}</p>
      {kpi.claimId && (
        <button
          type="button"
          onClick={() => onEvidence?.(kpi.claimId!)}
          className="mt-3 inline-flex items-center gap-1 border-t border-[var(--line)] pt-2 text-[13px] font-semibold text-[var(--accent)] transition-colors hover:text-[var(--ink)]"
        >
          查看证据 <span aria-hidden="true">↗</span>
        </button>
      )}
    </article>
  );
}
