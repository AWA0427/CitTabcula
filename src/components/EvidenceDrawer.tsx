import { useEffect, useMemo, useRef } from 'react';
import { ArrowUpRight, Clipboard, FileText, FunctionSquare, ShieldCheck, X } from 'lucide-react';
import type { AnalysisResult } from '@shared/types';
import { StatusBadge } from './StatusBadge';
import { cn, formatNumber } from '../lib/format';

interface EvidenceDrawerProps {
  analysis: AnalysisResult;
  claimId: string | null;
  onClose: () => void;
  onOpenSource?: () => void;
  /** 由页面传入的当前悬停主张，用于抽屉内锚点滚动与反向高亮 */
  hoveredClaimId?: string | null;
  /** 悬停原文卡片时回调，让左侧指标行反向高亮 */
  onHoverClaim?: (claimId: string | null) => void;
  /** 在抽屉内切换到上一条 / 下一条主张；未传时不显示切换控件 */
  onNavigate?: (claimId: string) => void;
}

export function EvidenceDrawer({
  analysis,
  claimId,
  onClose,
  onOpenSource,
  hoveredClaimId,
  onHoverClaim,
  onNavigate,
}: EvidenceDrawerProps) {
  const claim = useMemo(() => analysis.claims.find((item) => item.id === claimId) ?? null, [analysis, claimId]);
  const evidence = useMemo(
    () => analysis.evidence.find((item) => item.claimId === claimId) ?? null,
    [analysis, claimId],
  );
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const markRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const prevClaimIdRef = useRef<string | null>(null);

  // 原文锚点：start/end 必须落在 source.content 内且与 quote 完全一致，否则回退整段引文
  const anchor = useMemo(() => {
    if (!evidence) return null;
    const { start, end, quote } = evidence;
    if (typeof start !== 'number' || typeof end !== 'number' || end <= start) return null;
    const source = analysis.sources.find((item) => item.id === evidence.sourceId);
    if (!source) return null;
    if (end - start !== quote.length || start < 0 || end > source.content.length) return null;
    if (source.content.slice(start, end) !== quote) return null;
    return { before: source.content.slice(0, start), quote, after: source.content.slice(end) };
  }, [evidence, analysis.sources]);
  const relatedInsights = useMemo(
    () => analysis.insights.filter((item) => item.claimIds.includes(claimId ?? '')),
    [analysis, claimId],
  );
  const relatedActions = useMemo(
    () => analysis.actions.filter((item) => item.claimId === claimId),
    [analysis, claimId],
  );
  /** 证据所属材料；用于「材料时间」而不是整次分析时间 */
  const sourceDoc = useMemo(
    () => analysis.sources.find((item) => item.id === evidence?.sourceId) ?? analysis.sources[0] ?? null,
    [analysis.sources, evidence?.sourceId],
  );
  /** 抽屉内连续核查：上一条 / 下一条 */
  const claimIndex = useMemo(() => analysis.claims.findIndex((item) => item.id === claimId), [analysis.claims, claimId]);
  const prevClaimId = claimIndex > 0 ? analysis.claims[claimIndex - 1].id : null;
  const nextClaimId = claimIndex >= 0 && claimIndex < analysis.claims.length - 1 ? analysis.claims[claimIndex + 1].id : null;

  useEffect(() => {
    if (!claimId) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (!onNavigate) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      if (event.key === 'ArrowDown' && nextClaimId) {
        event.preventDefault();
        onNavigate(nextClaimId);
      }
      if (event.key === 'ArrowUp' && prevClaimId) {
        event.preventDefault();
        onNavigate(prevClaimId);
      }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [claimId, onClose, onNavigate, nextClaimId, prevClaimId]);

  // F14：打开时把焦点交给关闭按钮；关闭时还给触发元素
  useEffect(() => {
    if (claimId && !prevClaimIdRef.current) {
      triggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    if (claimId) closeButtonRef.current?.focus();
    else if (triggerRef.current) {
      triggerRef.current.focus();
      triggerRef.current = null;
    }
    prevClaimIdRef.current = claimId;
  }, [claimId]);

  // F1：抽屉打开、或悬停主张变化时，把高亮片段滚到视口中央
  useEffect(() => {
    if (!claimId) return;
    markRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [claimId, hoveredClaimId]);

  if (!claimId || !claim) return null;

  const displayedQuote = evidence?.quote ?? claim.quote;
  const confidence = Math.round(claim.confidence * 100);
  const strength = confidence >= 90 ? '高' : confidence >= 70 ? '中' : '低';
  const methodLabel = evidence?.method === 'computed' ? '公式复算' : evidence?.method === 'retrieved' ? '基准检索' : '原文引用';
  const fix = claim.status === 'verified'
    ? '无需补证'
    : claim.metric.includes('同比')
      ? '补充去年同期绝对值与统计口径'
      : claim.status === 'conflict'
        ? '确认冲突来源，选择唯一口径'
        : '补充基期、分母或可核验的原文段落';

  /** 可信度构成：把「置信度」拆成引用 / 公式 / 口径三项可核对的信号，不编造百分比 */
  const trustFactors = [
    {
      label: '引用',
      state: anchor ? '通过' : evidence ? '待补' : '缺失',
      chip: anchor ? 'chip-verified' : 'chip-warning',
      note: anchor ? '引文可在原文中逐字定位' : evidence ? '引文未能逐字定位，暂按整段引用' : '没有关联证据',
    },
    {
      label: '公式',
      state: claim.formula ? '通过' : '不适用',
      chip: claim.formula ? 'chip-verified' : '',
      note: claim.formula ? '由确定性计算器复算，不经模型自由生成' : '原文直接引用，无需复算',
    },
    {
      label: '口径',
      state: claim.status === 'verified' ? '通过' : claim.status === 'partial' ? '待补' : '未通过',
      chip: claim.status === 'verified' ? 'chip-verified' : claim.status === 'partial' ? 'chip-warning' : 'chip-danger',
      note: claim.status === 'verified' ? '未发现基期、分母或因果问题' : claim.criticNote ?? '需要补充基期、分母或原文凭证',
    },
  ];

  return (
    <>
      <div className="overlay" onClick={onClose} aria-hidden="true" />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={`证据：${claim.metric}`}>
        <header className="flex items-start justify-between gap-4 border-b border-[var(--line)] px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="label">证据</span>
              <StatusBadge status={claim.status} />
            </div>
            <h2 className="mt-2 truncate font-serif text-xl font-bold tracking-tight">{claim.metric}</h2>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="metric-sm text-[var(--ink)]">{claim.displayValue}</span>
              {claim.formula && <span className="mono text-[10px] text-[var(--muted)]">公式可复算</span>}
            </div>
          </div>
          <button ref={closeButtonRef} type="button" className="btn btn-icon btn-quiet shrink-0" onClick={onClose} aria-label="关闭证据抽屉">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="scroll-thin flex-1 space-y-5 overflow-y-auto px-5 py-5">
          <section>
            <div className="mb-2 flex items-center justify-between">
              <span className="label">原文引用</span>
              <span className="mono text-[9px] text-[var(--muted-2)]">{evidence?.locator ?? '未定位'}</span>
            </div>
            <div
              className="panel-2 relative p-4 pl-5"
              onMouseEnter={() => onHoverClaim?.(claim.id)}
              onMouseLeave={() => onHoverClaim?.(null)}
            >
              <span className="quote-mark absolute left-2 top-2" aria-hidden="true">
                “
              </span>
              <p className="whitespace-pre-wrap text-[15px] leading-7 text-[var(--ink-soft)]">
                {anchor ? (
                  <>
                    {anchor.before}
                    <mark ref={markRef} className="anchor-pulse">{anchor.quote}</mark>
                    {anchor.after}
                  </>
                ) : (
                  displayedQuote
                )}
              </p>
              <div className="mt-3 flex items-center gap-2 border-t border-[var(--line)] pt-3">
                <FileText className="h-3.5 w-3.5 text-[var(--muted)]" aria-hidden="true" />
                <span className="text-[10px] text-[var(--muted)]">{evidence?.sourceName ?? analysis.sources[0]?.name}</span>
                <button
                  type="button"
                  aria-label="复制证据引文"
                  className="ml-auto inline-flex items-center gap-1 text-[10px] text-[var(--accent)]"
                  onClick={() => {
                    navigator.clipboard.writeText(displayedQuote).catch(() => undefined);
                  }}
                >
                  <Clipboard className="h-3 w-3" aria-hidden="true" /> 复制
                </button>
              </div>
            </div>
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <span className="label">来源卡</span>
              <span className={cn('chip', claim.status === 'verified' ? 'chip-verified' : 'chip-warning')}>{strength}强度</span>
            </div>
            <div className="grid grid-cols-2 gap-2 border border-[var(--line)] bg-[var(--surface-2)] p-3 text-[11px]">
              <div><span className="text-[var(--muted)]">来源文件</span><p className="mt-0.5 font-semibold">{evidence?.sourceName ?? analysis.sources[0]?.name ?? '未定位'}</p></div>
              <div><span className="text-[var(--muted)]">段落定位</span><p className="mono mt-0.5">{evidence?.locator ?? '未定位'}</p></div>
              <div><span className="text-[var(--muted)]">检索方式</span><p className="mt-0.5">{methodLabel}</p></div>
              <div><span className="text-[var(--muted)]">{sourceDoc?.createdAt ? '材料时间' : '分析时间'}</span><p className="mt-0.5">{new Date(sourceDoc?.createdAt ?? analysis.createdAt).toLocaleString('zh-CN')}</p></div>
              <div><span className="text-[var(--muted)]">置信度</span><p className="mono mt-0.5">{confidence}%</p></div>
              <div><span className="text-[var(--muted)]">证据强度</span><p className="mt-0.5">{strength}</p></div>
            </div>
          </section>

          <section>
            <div className="mb-2 flex items-center gap-1.5">
              <FunctionSquare className="h-3.5 w-3.5 text-[var(--muted)]" />
              <span className="label">计算过程</span>
            </div>
            {claim.formula ? (
              <div className="panel-2 p-4">
                <pre className="mono whitespace-pre-wrap text-[12px] leading-6 text-[var(--ink-soft)]">{claim.formula}</pre>
                <div className="mt-3 flex items-center gap-2 border-t border-[var(--line)] pt-3 text-[10px] text-[var(--muted)]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--verified)]" />
                  由确定性计算器复算，不经过大模型自由生成
                </div>
              </div>
            ) : (
              <div className="border border-dashed border-[var(--line-strong)] p-4 text-[13px] leading-relaxed text-[var(--muted)]">
                该主张为原文直接引用，没有经过二次计算；系统已比对引文与数值是否一致
              </div>
            )}
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <span className="label">可信度</span>
              <span className="mono text-[10px] text-[var(--muted)]">{confidence}%</span>
            </div>
            <div className="h-1.5 w-full bg-[var(--surface-3)]">
              <div
                className="h-full transition-all duration-500"
                style={{
                  width: `${confidence}%`,
                  backgroundColor:
                    claim.status === 'verified' ? 'var(--verified)' : claim.status === 'partial' ? 'var(--warning)' : 'var(--danger)',
                }}
              />
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-[var(--muted)]">
              {claim.status === 'verified'
                ? '引文与数值通过确定性校验；公式类主张同时通过复算'
                : claim.criticNote ?? '该主张需要补充原始凭证后再发布'}
            </p>
            <div className="mt-3 space-y-1.5">
              {trustFactors.map((factor) => (
                <div key={factor.label} className="flex items-start gap-2 border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-2">
                  <span className="w-10 shrink-0 text-[12px] font-bold text-[var(--ink-soft)]">{factor.label}</span>
                  <span className={cn('chip shrink-0', factor.chip)}>{factor.state}</span>
                  <span className="text-[12px] leading-5 text-[var(--muted)]">{factor.note}</span>
                </div>
              ))}
            </div>
            {claim.status !== 'verified' && (
              <div className="mt-2 border border-[var(--warning-border)] bg-[var(--warning-bg)] px-3 py-2 text-[13px] leading-6 text-[var(--warning-ink)]">
                <b>补证建议：</b>{fix}
              </div>
            )}
          </section>

          {relatedInsights.length > 0 && (
            <section>
              <span className="label">关联洞察</span>
              <div className="mt-2 space-y-2">
                {relatedInsights.map((insight) => (
                  <div key={insight.id} className="border-l-2 border-[var(--accent)] bg-[var(--surface-2)] px-3 py-2">
                    <p className="text-[11px] font-bold">{insight.title}</p>
                    <p className="mt-1 line-clamp-3 text-[10px] leading-relaxed text-[var(--muted)]">{insight.body}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {relatedActions.length > 0 && (
            <section>
              <span className="label">关联待办</span>
              <div className="mt-2 space-y-2">
                {relatedActions.map((action) => (
                  <div key={action.id} className="flex items-start justify-between gap-3 border border-[var(--line)] p-3">
                    <div>
                      <p className="text-[11px] font-semibold">{action.task}</p>
                      <p className="mt-1 text-[10px] text-[var(--muted)]">
                        {action.owner} · {action.deadline}
                      </p>
                    </div>
                    <span className={`chip ${action.priority === 'urgent' ? 'chip-danger' : action.priority === 'high' ? 'chip-warning' : ''}`}>
                      {action.priority === 'urgent' ? '紧急' : action.priority === 'high' ? '高' : '普通'}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="panel-2 p-4">
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--verified)]" />
              <div>
                <p className="text-[11px] font-bold">发布闸门</p>
                <p className="mt-1 text-[10px] leading-relaxed text-[var(--muted)]">
                  {claim.status === 'verified'
                    ? '该数字可以进入高管摘要、图表和导出报告'
                    : '该数字已被排除出高管摘要；导出报告时会保留「待核实」标记，避免误用'}
                </p>
              </div>
            </div>
          </section>
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-[var(--line)] px-5 py-3">
          {onNavigate ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={!prevClaimId}
                onClick={() => prevClaimId && onNavigate(prevClaimId)}
                aria-label="上一条证据"
                title="上一条（↑）"
              >
                ↑ 上一条
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={!nextClaimId}
                onClick={() => nextClaimId && onNavigate(nextClaimId)}
                aria-label="下一条证据"
                title="下一条（↓）"
              >
                下一条 ↓
              </button>
              <span className="mono ml-1 text-[12px] text-[var(--muted-2)]">
                {claimIndex + 1} / {analysis.claims.length}
              </span>
            </div>
          ) : (
            <span className="text-[12px] text-[var(--muted-2)]">证据可追溯到原文</span>
          )}
          {onOpenSource && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenSource}>
              <ArrowUpRight className="h-3 w-3" /> 在原文中定位
            </button>
          )}
        </footer>
      </aside>
    </>
  );
}
