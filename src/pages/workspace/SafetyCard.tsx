import { CheckCircle2, TriangleAlert } from 'lucide-react';
import type { AnalysisResult } from '@shared/types';
import { cn, percent } from '../../lib/format';

/**
 * 发布闸门卡片：数值一致性环形图 + 三条关键指标 + 自检结论
 *
 * 看板与质疑室共用，因此独立成组件，避免两处各自演化
 */
export function SafetyCard({ analysis }: { analysis: AnalysisResult }) {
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
