import { Download, Printer, ShieldCheck, Timer } from 'lucide-react';
import type { AnalysisResult } from '@shared/types';
import { analysisToMarkdown, downloadMarkdown } from '../../lib/api';
import { cn, formatDate, formatDuration } from '../../lib/format';

export type WorkspaceTab = 'dashboard' | 'evidence' | 'critic' | 'source';

/**
 * 报告头：标题 + 运行模式 + 导出入口 + 四个页签
 *
 * 页签计数直接用 analysis 里的数据算，避免和页签内容出现不一致
 */
export function AnalysisHeader({
  analysis,
  tab,
  onTab,
}: {
  analysis: AnalysisResult;
  tab: WorkspaceTab;
  onTab: (tab: WorkspaceTab) => void;
}) {
  const tabs = [
    { id: 'dashboard' as const, label: '看板', count: null },
    { id: 'evidence' as const, label: '证据链', count: analysis.claims.length },
    { id: 'critic' as const, label: '质疑室', count: Math.max(analysis.critics?.length ?? 0, analysis.safety.blockedClaims) },
    { id: 'source' as const, label: '原始材料', count: null },
  ];

  return (
    <>
      <div className="mb-5 flex flex-col justify-between gap-4 xl:flex-row xl:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="kicker">审计报告</span>
            <span className="mono text-[9px] text-[var(--muted-2)]">{formatDate(analysis.createdAt)}</span>
            <span className="chip chip-verified">
              <ShieldCheck className="h-2.5 w-2.5" />
              证据优先
            </span>
            <span className="chip">
              {analysis.mode === 'demo' ? '本地证据链' : analysis.mode === 'local' ? '本地校验' : '模型抽取'}
            </span>
          </div>
          <h1 className="display-md mt-2 truncate">{analysis.title}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[var(--muted)]">
            <span>{analysis.subtitle}</span>
            <span>·</span>
            <span>{analysis.sources[0]?.name}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1"><Timer className="h-3 w-3" /> {formatDuration(analysis.elapsedMs)}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              const credibility = analysis.credibility;
              if (credibility && credibility.score < 70) {
                const detail = [...credibility.blockers, ...credibility.warnings].slice(0, 2).join('；');
                const ok = window.confirm(
                  `可信度 ${credibility.score}/100，低于 70，建议先复核${detail ? `：${detail}` : ''}。仍要导出吗？`,
                );
                if (!ok) return;
              }
              downloadMarkdown(`${analysis.title}.md`, analysisToMarkdown(analysis));
            }}
          >
            <Download className="h-3 w-3" /> 导出 Markdown
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.print()}>
            <Printer className="h-3 w-3" /> 打印 / PDF
          </button>
        </div>
      </div>

      <div className="mb-5 flex items-center gap-1 overflow-x-auto border-b border-[var(--line)] scroll-thin">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onTab(item.id)}
            className={cn(
              'relative flex shrink-0 items-center gap-1.5 px-3 py-2.5 text-[11px] font-semibold transition-colors',
              tab === item.id ? 'text-[var(--ink)]' : 'text-[var(--muted)] hover:text-[var(--ink)]',
            )}
          >
            {item.label}
            {item.count !== null && <span className="mono rounded bg-[var(--surface-2)] px-1 py-0.5 text-[8px] text-[var(--muted)]">{item.count}</span>}
            {tab === item.id && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-[var(--accent)]" />}
          </button>
        ))}
        <div className="ml-auto hidden items-center gap-1.5 pr-1 text-[9px] text-[var(--muted)] sm:flex">
          <ShieldCheck className="h-3 w-3 text-[var(--verified)]" />
          {analysis.safety.passed ? '发布闸门通过' : '存在待核实项'}
        </div>
      </div>
    </>
  );
}
