import { useMemo, useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import type { AnalysisResult, ClaimStatus } from '@shared/types';
import { StatusBadge } from '../../components/StatusBadge';
import { cn } from '../../lib/format';
import { findPreviousAnalysis, trendDelta } from '../../lib/trend';
import { useAnalysisStore } from '../../store/analysis';

/**
 * 证据链页签：按状态筛选 + 关键词搜索 + 可点击的原文引用表
 *
 * 评审在这里验证"每个数字都能回到原文"，所以位置列与引用列必须同时可见
 */
export function EvidenceTab({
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
                  'rounded-full border px-3 py-1 text-[12px] font-semibold transition-colors',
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
