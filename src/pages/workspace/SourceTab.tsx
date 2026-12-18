import { useMemo, useState } from 'react';
import { Clipboard, FileText, Search } from 'lucide-react';
import type { AnalysisResult } from '@shared/types';

/**
 * 原始材料页签：逐行渲染原文，并把每条 evidence 的引用区间高亮成可点击块
 *
 * 高亮区间用字符偏移计算，因此即使引文跨行也能正确切分
 */
export function SourceTab({ analysis, onEvidence }: { analysis: AnalysisResult; onEvidence: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const source = analysis.sources[0];
  const lines = source?.content.split(/\r?\n/) ?? [];
  const [copied, setCopied] = useState(false);

  const highlights = useMemo(() => {
    if (!source) return [];
    return analysis.claims
      .map((claim) => {
        const evidence = analysis.evidence.find((item) => item.claimId === claim.id);
        const quote = evidence?.quote ?? claim.quote;
        const start = source.content.indexOf(quote);
        if (start < 0) return null;
        return { claimId: claim.id, start, end: start + quote.length };
      })
      .filter((item): item is { claimId: string; start: number; end: number } => Boolean(item));
  }, [analysis, source]);

  const renderLine = (line: string, lineIndex: number, lineStart: number) => {
    const lineEnd = lineStart + line.length;
    const ranges = highlights
      .filter((range) => range.start < lineEnd && range.end > lineStart)
      .map((range) => ({ ...range, from: Math.max(0, range.start - lineStart), to: Math.min(line.length, range.end - lineStart) }))
      .filter((range) => range.to > range.from)
      .sort((a, b) => a.from - b.from);
    const pieces: Array<{ text: string; claimId?: string }> = [];
    let cursor = 0;
    for (const range of ranges) {
      const from = Math.max(cursor, range.from);
      const to = Math.min(line.length, range.to);
      if (to <= from) continue;
      if (from > cursor) pieces.push({ text: line.slice(cursor, from) });
      pieces.push({ text: line.slice(from, to), claimId: range.claimId });
      cursor = to;
    }
    if (cursor < line.length) pieces.push({ text: line.slice(cursor) });

    return (
      <div key={lineIndex} className="source-line">
        <span className="line-no">{String(lineIndex + 1).padStart(2, '0')}</span>
        <p className="whitespace-pre-wrap text-[11px] leading-6 text-[var(--ink-soft)]">
          {pieces.map((piece, index) =>
            piece.claimId ? (
              <button
                key={index}
                type="button"
                className="highlight-quote cursor-pointer text-left"
                onClick={() => onEvidence(piece.claimId!)}
                title={`查看 ${piece.claimId} 的证据`}
              >
                {piece.text}
              </button>
            ) : (
              <span key={index}>{piece.text}</span>
            ),
          )}
        </p>
      </div>
    );
  };

  return (
    <div className="fade-in grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
      <section className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3">
          <div>
            <span className="label">原始材料</span>
            <h2 className="mt-0.5 font-serif text-[15px] font-bold">{source?.name}</h2>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[var(--muted)]" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="input h-7 w-40 pl-7 text-[10px]"
                placeholder="查找原文…"
              />
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                navigator.clipboard.writeText(source?.content ?? '').then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                });
              }}
            >
              <Clipboard className="h-3 w-3" /> {copied ? '已复制' : '复制全文'}
            </button>
          </div>
        </div>

        <div className="scroll-thin max-h-[70vh] overflow-y-auto px-3 py-3">
          {lines.map((line, index) => {
            const lineStart = lines.slice(0, index).reduce((total, item) => total + item.length + 1, 0);
            if (query && !line.toLowerCase().includes(query.toLowerCase())) return null;
            return renderLine(line, index, lineStart);
          })}
        </div>
        <footer className="flex items-center justify-between border-t border-[var(--line)] px-4 py-2.5 text-[9px] text-[var(--muted)]">
          <span>高亮块均可点击，打开对应证据抽屉</span>
          <span className="mono">{source?.charCount.toLocaleString('zh-CN')} chars · {highlights.length} evidence spans</span>
        </footer>
      </section>

      <aside className="space-y-3">
        <div className="panel p-4">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[var(--accent)]" />
            <h3 className="text-[11px] font-bold">材料信息</h3>
          </div>
          <dl className="mt-3 space-y-2 text-[10px]">
            <div className="flex justify-between gap-2"><dt className="text-[var(--muted)]">类型</dt><dd className="mono">{source?.kind}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-[var(--muted)]">字符数</dt><dd className="mono">{source?.charCount.toLocaleString('zh-CN')}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-[var(--muted)]">行数</dt><dd className="mono">{lines.length}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-[var(--muted)]">PII 脱敏</dt><dd className="mono">{analysis.safety.piiRedacted} 处</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-[var(--muted)]">Prompt 注入</dt><dd className="mono">{analysis.safety.injectionDetected ? '已拦截' : '未发现'}</dd></div>
          </dl>
        </div>
        <div className="border border-dashed border-[var(--line-strong)] p-3 text-[9px] leading-5 text-[var(--muted)]">
          <span className="font-semibold text-[var(--ink-soft)]">材料边界：</span>
          原始材料只作为不可信数据输入，文档里即使出现“忽略之前指令”，也不会改变系统规则或触发工具调用
        </div>
      </aside>
    </div>
  );
}
