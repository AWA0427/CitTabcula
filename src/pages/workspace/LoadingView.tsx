import { Fingerprint, Loader2, ScanSearch, ShieldCheck, Sparkles } from 'lucide-react';
import type { AgentStep } from '@shared/types';
import { AgentTrace } from '../../components/AgentTrace';
import { cn } from '../../lib/format';

/**
 * 分析进行中的整页视图
 *
 * 设计意图：不是"转圈等结果"，而是把 8 个阶段逐格点亮，
 * 让评审看到每一步在做什么、做完了几步
 */
export function LoadingView({ steps, notice }: { steps: AgentStep[]; notice: string | null }) {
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
              ['01 / 抽取', '只保留带连续引用的数字；模型改写过的句子会被丢弃', ScanSearch],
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
          <div className="mx-4 mb-4 border border-dashed border-[var(--line-strong)] p-3 text-[12px] leading-6 text-[var(--muted)]">
            分析期间不要关闭页面；若模型超时，系统会自动降级到本地启发式模式，仍然保留原文与校验结果
          </div>
        </section>
      </div>
    </div>
  );
}
