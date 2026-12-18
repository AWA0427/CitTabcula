import { useState } from 'react';
import { ArrowRight, CheckCircle2, Clipboard, Filter, Fingerprint, ShieldCheck, XCircle } from 'lucide-react';
import type { AnalysisResult } from '@shared/types';
import { StatusBadge } from '../../components/StatusBadge';
import { cn } from '../../lib/format';
import { SafetyCard } from './SafetyCard';

/**
 * 质疑室页签：质疑官 critics + 被拦下来的主张 + 证据修复记录
 *
 * 这一页是产品差异化的落点——AI 说得出，也要说得出自己哪里不确定、修过什么
 */
export function CriticTab({ analysis, onEvidence }: { analysis: AnalysisResult; onEvidence: (id: string) => void }) {
  const critics = analysis.critics ?? [];
  const repairs = analysis.repairs ?? [];
  const blocked = analysis.claims.filter((claim) => claim.status !== 'verified');
  const [copied, setCopied] = useState(false);
  const [severityFilter, setSeverityFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');

  /** 质疑类型的中文标签；后端枚举保持英文，界面只展示中文 */
  const CRITIC_TYPE_LABEL: Record<string, string> = {
    unsupported: '引用缺失',
    overclaim: '结论夸大',
    causal: '因果过度',
    denominator: '分母不清',
    target_as_actual: '目标当结果',
    outdated: '数据过期',
  };
  const SEVERITY_ORDER: Record<'high' | 'medium' | 'low', number> = { high: 0, medium: 1, low: 2 };
  const sortedCritics = [...critics].sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || b.confidence - a.confidence,
  );
  const visibleCritics = severityFilter === 'all' ? sortedCritics : sortedCritics.filter((issue) => issue.severity === severityFilter);
  const severityCount = {
    high: critics.filter((issue) => issue.severity === 'high').length,
    medium: critics.filter((issue) => issue.severity === 'medium').length,
    low: critics.filter((issue) => issue.severity === 'low').length,
  };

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
              <p className="mt-1 text-[15px] leading-7 text-[var(--muted)]">
                质疑官不负责把报告写漂亮，只负责找：缺基期、分母不清、把目标当结果、因果过度。下面是它给出的质疑清单。
              </p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={copyIssues}>
              <Clipboard className="h-3 w-3" /> {copied ? '已复制' : '复制质疑清单'}
            </button>
          </div>

          {critics.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-1.5" role="group" aria-label="按风险等级筛选">
              {(
                [
                  ['all', `全部 ${critics.length}`],
                  ['high', `高风险 ${severityCount.high}`],
                  ['medium', `中风险 ${severityCount.medium}`],
                  ['low', `低风险 ${severityCount.low}`],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={severityFilter === value}
                  onClick={() => setSeverityFilter(value)}
                  className={cn(
                    'chip transition-colors',
                    severityFilter === value ? 'chip-accent' : 'hover:border-[var(--accent-border)] hover:text-[var(--accent)]',
                  )}
                >
                  {label}
                </button>
              ))}
              <span className="ml-auto text-[12px] text-[var(--muted-2)]">按风险等级排序，同级按置信度</span>
            </div>
          )}

          <div className="mt-5 space-y-2">
            {critics.length === 0 && blocked.length === 0 ? (
              <div className="flex items-center gap-3 border border-[var(--verified)] bg-[var(--verified-soft)] p-4">
                <CheckCircle2 className="h-5 w-5 text-[var(--verified)]" />
                <div>
                  <p className="text-[13px] font-bold text-[var(--verified)]">质疑官未发现需要标注的问题</p>
                  <p className="mt-0.5 text-[12px] text-[var(--muted)]">所有数值都通过了引文与公式校验；仍建议人工复核业务口径</p>
                </div>
              </div>
            ) : (
              <>
                {visibleCritics.length === 0 && critics.length > 0 && (
                  <p className="border border-dashed border-[var(--line-strong)] p-4 text-[13px] text-[var(--muted)]">
                    该风险等级下没有质疑项。
                  </p>
                )}
                {visibleCritics.map((issue) => (
                  <article key={issue.id} className="border border-[var(--line)] bg-[var(--surface)] p-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={severityChip[issue.severity]}>{severityLabel[issue.severity]}风险</span>
                        <span className="chip chip-accent" title={`质疑类型：${issue.type}`}>
                          {CRITIC_TYPE_LABEL[issue.type] ?? issue.type}
                        </span>
                        <span className="mono text-[12px] text-[var(--muted)]">置信 {Math.round(issue.confidence * 100)}%</span>
                      </div>
                      {issue.claimId && (
                        <button type="button" onClick={() => onEvidence(issue.claimId!)} className="text-[12px] font-semibold text-[var(--accent)]">
                          查看证据 →
                        </button>
                      )}
                    </div>
                    <p className="mt-2 text-[15px] leading-7 text-[var(--ink-soft)]">{issue.note}</p>
                  </article>
                ))}

                {blocked.length > 0 && (
                  <div className={critics.length > 0 ? 'mt-4 border-t border-[var(--line)] pt-3' : ''}>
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
                              <p className="mt-1 text-[13px] leading-6 text-[var(--muted)]">{claim.quote}</p>
                            </div>
                            <div className="border-l-2 border-[var(--warning)] pl-2.5">
                              <p className="label">质疑</p>
                              <p className="mt-1 text-[13px] leading-6 text-[var(--warning)]">{claim.criticNote ?? '需要补充凭证'}</p>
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
                <h3 className="mt-0.5 font-serif text-[18px] font-bold">证据修复记录</h3>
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
                        <span className="mono text-[12px] text-[var(--accent)]">第 {repair.round} 轮</span>
                        <span className="chip" title={`修复动作：${repair.action}`}>{repairActionLabel[repair.action]}</span>
                        <span className="mono text-[12px] text-[var(--muted)]">{repair.durationMs} ms</span>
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
              <h3 className="mt-0.5 font-serif text-[18px] font-bold">质疑官在查什么</h3>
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