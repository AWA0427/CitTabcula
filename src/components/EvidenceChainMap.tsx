import { useId, useState } from 'react';
import { Download } from 'lucide-react';
import type { AnalysisResult } from '@shared/types';
import { cn, percent } from '../lib/format';
import { exportEvidenceChainPng } from '../lib/exportPng';

interface EvidenceChainMapProps {
  analysis: AnalysisResult;
  onSelectClaim: (claimId: string) => void;
}

const COLUMNS = 9;
const DOT_GAP_X = 34;
const DOT_GAP_Y = 30;
const MAX_DOTS = 36;

/**
 * 证据链总览：材料 → 主张 → 通过 / 拦截 → 摘要
 *
 * 未核验的主张用斜纹填充（工程制图里"待确认"的画法），不靠颜色区分，
 * 黑白打印也能读。任意圆点可点开对应证据抽屉。
 */
export function EvidenceChainMap({ analysis, onSelectClaim }: EvidenceChainMapProps) {
  const patternId = useId().replace(/:/g, '');
  const [exportNote, setExportNote] = useState('');
  const claims = analysis.claims;
  const shown = claims.slice(0, MAX_DOTS);
  const overflow = claims.length - shown.length;

  const verified = claims.filter((claim) => claim.status === 'verified').length;
  const partial = claims.filter((claim) => claim.status === 'partial').length;
  /** 没过发布闸门、因此没进摘要的主张数；与看板"拦截 N"用同一个口径 */
  const blocked = Math.max(analysis.safety.blockedClaims, claims.length - verified);

  const rows = Math.max(1, Math.ceil(shown.length / COLUMNS));
  const clusterHeight = rows * DOT_GAP_Y;
  const centerY = 100;
  const clusterTop = centerY - clusterHeight / 2 + DOT_GAP_Y / 2;
  const clusterLeft = 196;
  const clusterRight = clusterLeft + (COLUMNS - 1) * DOT_GAP_X;

  const source = analysis.sources[0];

  return (
    <section className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="label">证据链总览</span>
          <span className="folio">№ {String(claims.length).padStart(2, '0')} 条主张</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[12px] text-[var(--muted-2)]">
            {verified} 条进入摘要，{blocked} 条被拦截{partial > 0 ? `，${partial} 条待核实` : ''} · 点任意圆点看原文
          </p>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              void exportEvidenceChainPng(analysis)
                .then((path) => setExportNote(`已保存：${path}`))
                .catch((error: unknown) => setExportNote(error instanceof Error ? error.message : '导出失败'));
            }}
          >
            <Download className="h-3 w-3" /> 导出 PNG
          </button>
        </div>
      </div>
      {exportNote ? (
        <p className="border-b border-[var(--line)] bg-[var(--surface-2)] px-4 py-1.5 text-[11px] text-[var(--muted)]">
          {exportNote}
        </p>
      ) : null}

      <div className="overflow-x-auto px-2 py-3 scroll-thin">
        <svg
          viewBox="0 0 900 200"
          className="h-auto w-full min-w-[720px]"
          role="img"
          aria-label={`证据链：${claims.length} 条主张，${verified} 条已核对，${blocked} 条被拦截`}
        >
          <defs>
            <pattern id={patternId} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="4" height="4" fill="var(--surface)" />
              <line x1="0" y1="0" x2="0" y2="4" stroke="var(--seal)" strokeWidth="1.6" />
            </pattern>
          </defs>

          {/* 材料 → 主张 */}
          <path className="chain-link is-live chain-flow" d={`M140 ${centerY} C 165 ${centerY}, 165 ${centerY}, ${clusterLeft - 16} ${centerY}`} />
          {/* 主张 → 通过 / 拦截 */}
          <path className="chain-link is-live chain-flow" d={`M${clusterRight + 16} ${centerY} C ${clusterRight + 40} ${centerY}, 545 66, 580 66`} />
          <path className="chain-link is-blocked" d={`M${clusterRight + 16} ${centerY} C ${clusterRight + 40} ${centerY}, 545 138, 580 138`} />
          {/* 通过 → 摘要 */}
          <path className="chain-link is-live chain-flow" d="M712 66 C 736 66, 736 100, 760 100" />
          {/* 拦截 → 摘要：红线到此为止 */}
          <path className="chain-link is-blocked" d="M712 138 C 730 138, 736 138, 744 138" />
          <g transform="translate(748 138)">
            <line x1="-5" y1="-5" x2="5" y2="5" stroke="var(--seal)" strokeWidth="2" strokeLinecap="round" />
            <line x1="5" y1="-5" x2="-5" y2="5" stroke="var(--seal)" strokeWidth="2" strokeLinecap="round" />
          </g>

          {/* 材料节点 */}
          <g>
            <rect x="8" y="70" width="132" height="60" rx="12" fill="var(--surface-2)" stroke="var(--line-strong)" />
            <text x="22" y="93" fontSize="11" fill="var(--muted-2)" letterSpacing="1.6">材料</text>
            <text x="22" y="114" fontSize="13" fontWeight="700" fill="var(--ink)">
              {(source?.name ?? '未命名材料').slice(0, 9)}
            </text>
          </g>

          {/* 主张圆点 */}
          {shown.map((claim, index) => {
            const column = index % COLUMNS;
            const row = Math.floor(index / COLUMNS);
            const cx = clusterLeft + column * DOT_GAP_X;
            const cy = clusterTop + row * DOT_GAP_Y;
            const isBlocked = claim.status === 'unsupported' || claim.status === 'conflict';
            const isPartial = claim.status === 'partial';
            return (
              <g key={claim.id} className="chain-node" onClick={() => onSelectClaim(claim.id)} role="button" tabIndex={0} aria-label={`${claim.metric}：${claim.displayValue}`} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelectClaim(claim.id); } }}>
                <title>{`${claim.metric}：${claim.displayValue}${claim.unit ?? ''}（${isBlocked ? '被拦截' : isPartial ? '待核实' : '已核对'}）`}</title>
                <circle
                  cx={cx}
                  cy={cy}
                  r={isBlocked ? 8 : 7}
                  fill={isBlocked ? `url(#${patternId})` : isPartial ? 'var(--warning-soft)' : 'var(--verified)'}
                  stroke={isBlocked ? 'var(--seal)' : isPartial ? 'var(--warning)' : 'var(--verified)'}
                  strokeWidth={isBlocked || isPartial ? 1.6 : 0}
                />
              </g>
            );
          })}
          {overflow > 0 && (
            <text x={clusterRight + 14} y={clusterTop + (rows - 1) * DOT_GAP_Y + 4} fontSize="11" fill="var(--muted-2)">
              +{overflow}
            </text>
          )}

          {/* 已核对 */}
          <g>
            <rect x="580" y="40" width="132" height="52" rx="12" fill="var(--verified-soft)" stroke="var(--verified)" strokeOpacity="0.35" />
            <text x="594" y="62" fontSize="11" fill="var(--muted-2)" letterSpacing="1.6">已核对</text>
            <text x="594" y="81" fontSize="15" fontWeight="700" fill="var(--verified)">{verified} 条</text>
          </g>

          {/* 被拦截 */}
          <g>
            <rect x="580" y="112" width="132" height="52" rx="12" fill="var(--seal-soft)" stroke="var(--seal)" strokeOpacity="0.4" />
            <text x="594" y="134" fontSize="11" fill="var(--muted-2)" letterSpacing="1.6">被拦截</text>
            <text x="594" y="153" fontSize="15" fontWeight="700" fill="var(--seal)">{blocked} 条</text>
          </g>

          {/* 高管摘要 */}
          <g>
            <rect x="760" y="70" width="132" height="60" rx="12" fill="var(--accent-soft)" stroke="var(--accent-border)" />
            <text x="774" y="93" fontSize="11" fill="var(--muted-2)" letterSpacing="1.6">高管摘要</text>
            <text x="774" y="114" fontSize="15" fontWeight="700" fill="var(--accent)">
              覆盖 {percent(analysis.safety.citationCoverage)}
            </text>
          </g>
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-[var(--line)] px-4 py-2.5 text-[12px] text-[var(--muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--verified)]" /> 已核对
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border border-[var(--warning)] bg-[var(--warning-soft)]" /> 待核实
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-full border border-[var(--seal)]"
            style={{ backgroundImage: 'repeating-linear-gradient(45deg, var(--seal) 0 1.5px, transparent 1.5px 4px)' }}
          />
          被拦截（斜纹）
        </span>
        <span className={cn('ml-auto', blocked > 0 ? 'text-[var(--seal-ink)]' : 'text-[var(--muted-2)]')}>
          {blocked > 0 ? '红线 = 不进入摘要、不进入导出' : '本次没有主张被拦截'}
        </span>
      </div>
    </section>
  );
}
