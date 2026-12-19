import { useEffect, useState } from 'react';
import { Check, Download, Printer, Share2, ShieldCheck, Timer } from 'lucide-react';
import type { AnalysisResult } from '@shared/types';
import { analysisToMarkdown, downloadMarkdown } from '../../lib/api';
import { exportAnalysisExcel } from '../../lib/exportExcel';
import { exportDashboardPng } from '../../lib/exportDashboard';
import { showToast } from '../../lib/toast';
import { cn, formatDate, formatDuration } from '../../lib/format';

export type WorkspaceTab = 'dashboard' | 'evidence' | 'critic' | 'source';

/** 【B13】人工审批留痕：按 analysisId 记在本地，刷新后仍能看到“已审批 · 姓名 · 时间” */
const APPROVAL_KEY_PREFIX = 'cit-export-approval:';

export function readExportApproval(analysisId: string): { name: string; at: string } | null {
  try {
    const raw = localStorage.getItem(`${APPROVAL_KEY_PREFIX}${analysisId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { name?: unknown; at?: unknown };
    if (typeof parsed.name === 'string' && parsed.name.trim() && typeof parsed.at === 'string') {
      return { name: parsed.name, at: parsed.at };
    }
  } catch {
    // 隐私模式或损坏记录：视为未审批
  }
  return null;
}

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
  const [approval, setApproval] = useState<{ name: string; at: string } | null>(() => readExportApproval(analysis.id));
  const [linkCopied, setLinkCopied] = useState(false);

  useEffect(() => {
    setApproval(readExportApproval(analysis.id));
    setLinkCopied(false);
  }, [analysis.id]);

  /** 导出前的人工审批门禁（Markdown 与 Excel 共用） */
  const approveAndExport = (action: () => void) => {
    const approver = window.prompt('审批人姓名（用于留痕）');
    if (!approver || !approver.trim()) return;
    const record = { name: approver.trim(), at: new Date().toISOString() };
    try {
      localStorage.setItem(`${APPROVAL_KEY_PREFIX}${analysis.id}`, JSON.stringify(record));
    } catch {
      // 隐私模式下无法持久化，仅在本次会话内显示
    }
    setApproval(record);
    const credibility = analysis.credibility;
    if (credibility && credibility.score < 70) {
      const detail = [...credibility.blockers, ...credibility.warnings].slice(0, 2).join('；');
      const ok = window.confirm(
        `可信度 ${credibility.score}/100，低于 70，建议先复核${detail ? `：${detail}` : ''}。仍要导出吗？`,
      );
      if (!ok) return;
    }
    action();
  };
  return (
    <>
      <div className="mb-5 flex flex-col justify-between gap-4 xl:flex-row xl:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="kicker">审计报告</span>
            <span className="mono text-[12px] text-[var(--muted-2)]">{formatDate(analysis.createdAt)}</span>
            <span className="stamp stamp-ok">证据优先</span>
            <span className="chip">
              {analysis.mode === 'demo' ? '本地证据链' : analysis.mode === 'local' ? '本地校验' : '模型抽取'}
            </span>
            {approval && (
              <span className="chip chip-verified" title={`审批时间：${approval.at}`}>
                已审批 · {approval.name} · {formatDate(approval.at)}
              </span>
            )}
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
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-1 shadow-[var(--shadow)]">
          <button
            type="button"
            className="btn btn-quiet btn-sm"
            onClick={() => {
              const link = `${window.location.origin}/app?analysisId=${encodeURIComponent(analysis.id)}`;
              navigator.clipboard
                .writeText(link)
                .then(() => {
                  setLinkCopied(true);
                  setTimeout(() => setLinkCopied(false), 1800);
                })
                .catch(() => {
                  window.prompt('复制分享链接', link);
                });
            }}
          >
            {linkCopied ? <Check className="h-3 w-3" /> : <Share2 className="h-3 w-3" />} {linkCopied ? '已复制链接' : '复制分享链接'}
          </button>
          <span className="h-4 w-px bg-[var(--line)]" aria-hidden="true" />
          <button
            type="button"
            className="btn btn-quiet btn-sm"
            onClick={() =>
              approveAndExport(() => {
                void downloadMarkdown(`${analysis.title}.md`, analysisToMarkdown(analysis))
                  .then((path) => showToast(`已导出 Markdown：${path}`))
                  .catch((error: unknown) => showToast(error instanceof Error ? error.message : '导出失败', 'error'));
              })
            }
          >
            <Download className="h-3 w-3" /> 导出 Markdown
          </button>
          <button
            type="button"
            className="btn btn-quiet btn-sm"
            onClick={() =>
              approveAndExport(() => {
                void exportAnalysisExcel(analysis)
                  .then((path) => showToast(`已导出 Excel：${path}`))
                  .catch((error: unknown) => showToast(error instanceof Error ? error.message : '导出失败', 'error'));
              })
            }
          >
            <Download className="h-3 w-3" /> 导出 Excel
          </button>
          <button
            type="button"
            className="btn btn-quiet btn-sm"
            onClick={() => {
              void exportDashboardPng(analysis.title)
                .then((path) => showToast(`已导出看板 PNG：${path}`))
                .catch((error: unknown) => showToast(error instanceof Error ? error.message : '导出失败', 'error'));
            }}
          >
            <Download className="h-3 w-3" /> 导出看板 PNG
          </button>
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => window.print()}>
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
