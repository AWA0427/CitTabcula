import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, FileSearch, Quote, ScanSearch, ShieldCheck } from 'lucide-react';

/**
 * 关于页：一份"底稿说明"——为什么做、怎么工作、边界在哪。
 * 排版按阅读型页面处理：15px 正文、13px 辅助、章节带编号，不堆大标题。
 */
export function About() {
  const navigate = useNavigate();

  return (
    <div className="container-read py-8">
      <header className="mb-8">
        <div className="kicker">关于</div>
        <h1 className="display-md mt-3 font-serif">关于 CitTabcula</h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-7 text-[var(--muted)]">
          CitTabcula 是一个查经营数据的工具。你把会议纪要、复盘或 CSV 放进来，它先找出数字和原文，再算公式、查行业基准，最后告诉你哪些结论能用、哪些缺证据。
        </p>
      </header>

      <section className="panel-ledger p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Quote className="h-4 w-4 text-[var(--seal)]" />
          <h2 className="text-[18px] font-bold">为什么做</h2>
          <span className="folio ml-auto">№ 01</span>
        </div>
        <div className="mt-4 grid gap-px overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--line)] sm:grid-cols-3">
          {[
            ['AI 会编数字', '材料里没有的数，它也可能写出来'],
            ['口径容易错', '同比、退货率、ROI，分母不同，结论就不同'],
            ['错了找不到', '报告发出去以后，没人知道数字从哪来'],
          ].map(([title, body]) => (
            <div key={title} className="bg-[var(--surface)] p-4">
              <p className="text-[15px] font-bold text-[var(--ink)]">{title}</p>
              <p className="mt-1.5 text-[13px] leading-6 text-[var(--muted)]">{body}</p>
            </div>
          ))}
        </div>
        <p className="redline-note mt-4 text-[13px] leading-6">
          所以 CitTabcula 不直接让 AI 写报告，而是让它先交证据：原文、公式、状态。没有证据的结论，不进摘要。
        </p>
      </section>

      <section className="panel mt-4 p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <ScanSearch className="h-4 w-4 text-[var(--accent)]" />
          <h2 className="text-[18px] font-bold">怎么工作</h2>
          <span className="folio ml-auto">№ 02</span>
        </div>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            ['找数字', '从材料里找出指标、数值和原文句子，不改写'],
            ['算一遍', '回到原文核对，再用计算器复算公式'],
            ['查基准', '用 BM25 找行业参照，只解释，不替代你的数据'],
            ['拦错误', '缺基期、分母不清、把目标当结果，都会被标出来'],
          ].map(([title, body], index) => (
            <li key={title} className="flex gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] p-4">
              <span className="mono text-[15px] font-bold text-[var(--accent)]">{String(index + 1).padStart(2, '0')}</span>
              <div>
                <p className="text-[15px] font-bold text-[var(--ink)]">{title}</p>
                <p className="mt-1 text-[13px] leading-6 text-[var(--muted)]">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="panel p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <FileSearch className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="text-[18px] font-bold">示例在哪</h2>
            <span className="folio ml-auto">№ 03</span>
          </div>
          <p className="mt-3 text-[13px] leading-6 text-[var(--muted)]">
            三个示例已经放进工作台，点一个案例直接跑；不登录也能看。
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" onClick={() => navigate('/app?demo=consumer-q3')}>
              打开工作台看示例 <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>

        <section className="panel p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--verified)]" />
            <h2 className="text-[18px] font-bold">边界</h2>
            <span className="folio ml-auto">№ 04</span>
          </div>
          <ul className="mt-3 space-y-2 text-[13px] leading-6 text-[var(--muted)]">
            {[
              '示例企业、人物、数据都是虚构的，只用于演示',
              '输出不构成审计、法律或投资建议，正式使用要人工复核',
              '公式目前只支持四则运算，复杂指标还需要补函数',
            ].map((item) => (
              <li key={item} className="flex gap-2">
                <CheckCircle2 className="mt-1 h-3.5 w-3.5 shrink-0 text-[var(--verified)]" />
                {item}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="panel mt-4 p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="seal">证</span>
          <div>
            <h2 className="font-serif text-[18px] font-bold">关于本项目</h2>
            <p className="mono text-[12px] text-[var(--muted)]">证据优先的经营决策</p>
          </div>
          <span className="folio ml-auto">№ 05</span>
        </div>
        <p className="mt-4 max-w-2xl text-[15px] leading-7 text-[var(--ink-soft)]">
          AI 说的每个数字，都能点回原文。CitTabcula 是一套面向经营复盘与决策会的可审计工作台：抽取、校验、检索、质疑、发布闸门各司其职。
        </p>
        <dl className="mt-5 grid gap-x-8 gap-y-2 sm:grid-cols-2">
          {[
            ['版本', 'v0.9.0'],
            ['前端', 'React 19 + TypeScript + Vite 8 + Tailwind CSS 4'],
            ['后端', 'Node.js + Express + SSE'],
            ['证据', '原文引用 + 受限四则运算 + BM25'],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 border-b border-[var(--line)] pb-2 text-[13px]">
              <dt className="shrink-0 text-[var(--muted)]">{label}</dt>
              <dd className="text-right font-semibold text-[var(--ink)]">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-[12px] leading-5 text-[var(--muted-2)]">
          AI 输出不构成审计、法律或投资建议；正式使用前请由业务负责人复核口径。
        </p>
      </section>
    </div>
  );
}
