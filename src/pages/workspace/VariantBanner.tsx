import type { AiVariantMeta } from '../../lib/aiVariant';

/**
 * A/B 变体说明条：URL 带 ?ai=XXX 时展示本次呈现策略
 *
 * 保留这个入口是为了答辩时能现场切换视觉方案
 */
export function VariantBanner({ meta }: { meta: AiVariantMeta }) {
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
