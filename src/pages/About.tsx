import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Quote, ScanSearch, ShieldCheck } from 'lucide-react';

/**
 * 关于页：一页读懂 CitTabcula 的动机、做法与边界
 */
export function About() {
  const navigate = useNavigate();

  return (
    <div className="container-read py-8">
      <header className="mb-8">
        <div className="kicker">关于</div>
        <h1 className="display-md mt-3 font-serif">关于 CitTabcula</h1>
        <p className="mt-4 max-w-2xl font-serif text-[17px] leading-8 text-[var(--ink-soft)]">
          把一段文字拆开，每条结论挂上原文出处。
        </p>
      </header>

      <section className="panel-ledger p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Quote className="h-4 w-4 text-[var(--seal)]" />
          <h2 className="text-[18px] font-bold">为什么做</h2>
          <span className="folio ml-auto">№ 01</span>
        </div>
        <div className="mt-4 grid gap-px overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--line)] sm:grid-cols-3">
          {['AI 会编数字', '口径容易错', '错了找不到'].map((title) => (
            <div key={title} className="bg-[var(--surface)] p-4 text-center">
              <p className="text-[15px] font-bold text-[var(--ink)]">{title}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="panel mt-4 p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <ScanSearch className="h-4 w-4 text-[var(--accent)]" />
          <h2 className="text-[18px] font-bold">怎么工作</h2>
          <span className="folio ml-auto">№ 02</span>
        </div>
        <ol className="mt-4 grid gap-3 sm:grid-cols-4">
          {['找数字', '算一遍', '查基准', '拦错误'].map((title, index) => (
            <li key={title} className="flex items-baseline gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] p-4">
              <span className="mono text-[15px] font-bold text-[var(--accent)]">{String(index + 1).padStart(2, '0')}</span>
              <p className="text-[15px] font-bold text-[var(--ink)]">{title}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="panel p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--verified)]" />
            <h2 className="text-[18px] font-bold">边界</h2>
            <span className="folio ml-auto">№ 03</span>
          </div>
          <ul className="mt-3 space-y-2 text-[13px] leading-6 text-[var(--muted)]">
            {[
              '示例企业、人物、数据均为虚构，仅用于演示',
              '输出不构成审计、法律或投资建议，请人工复核',
              '公式目前只支持四则运算',
            ].map((item) => (
              <li key={item} className="flex gap-2">
                <CheckCircle2 className="mt-1 h-3.5 w-3.5 shrink-0 text-[var(--verified)]" />
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section className="panel p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="seal">证</span>
            <h2 className="font-serif text-[18px] font-bold">关于本项目</h2>
            <span className="folio ml-auto">№ 04</span>
          </div>
          <dl className="mt-4 grid gap-x-8 gap-y-2">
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
          <button type="button" className="btn btn-primary mt-5" onClick={() => navigate('/app?demo=consumer-q3')}>
            打开工作台看示例 <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>
      </div>
    </div>
  );
}
