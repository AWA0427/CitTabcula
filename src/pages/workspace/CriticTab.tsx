import { useState } from 'react';
import { CheckCircle2, Clipboard, Filter, Fingerprint, ShieldCheck, XCircle } from 'lucide-react';
import type { AnalysisResult } from '@shared/types';
import { StatusBadge } from '../../components/StatusBadge';
import { SafetyCard } from './SafetyCard';

/**
 * 质疑室页签：把"被拦下来的主张"和"为什么拦"摆在一起
 *
 * 这一页是产品差异化的落点——AI 说得出，也要说得出自己哪里不确定
 */
export function CriticTab({ analysis, onEvidence }: { analysis: AnalysisResult; onEvidence: (id: string) => void }) {
  const blocked = analysis.claims.filter((claim) => claim.status !== 'verified');
  const [copied, setCopied] = useState(false);

  const copyIssues = () => {
    const text = blocked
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
                质疑官不负责把报告写漂亮，只负责找：缺基期、分母不清、把目标当结果、因果过度下面是它拦下来的主张
              </p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={copyIssues}>
              <Clipboard className="h-3 w-3" /> {copied ? '已复制' : '复制质疑清单'}
            </button>
          </div>

          <div className="mt-5 space-y-2">
            {blocked.length === 0 ? (
              <div className="flex items-center gap-3 border border-[var(--verified)] bg-[var(--verified-soft)] p-4">
                <CheckCircle2 className="h-5 w-5 text-[var(--verified)]" />
                <div>
                  <p className="text-[11px] font-bold text-[var(--verified)]">这次没有主张被拦截</p>
                  <p className="mt-0.5 text-[10px] text-[var(--muted)]">所有数值都通过了引文与公式校验；仍建议人工复核业务口径</p>
                </div>
              </div>
            ) : (
              blocked.map((claim) => (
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
              ))
            )}
          </div>
        </section>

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
