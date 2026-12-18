import type { AnalysisResult } from '@shared/types';

/**
 * 【B23】趋势追踪（轻量）：从本地历史分析里找当前分析的上一条同指标记录
 *
 * 只比较同名 metric 且两边都有数值的情况；没有历史时不显示，不臆造趋势
 */
export function findPreviousAnalysis(history: AnalysisResult[], current: AnalysisResult | null | undefined): AnalysisResult | null {
  if (!current || !Array.isArray(history)) return null;
  const currentTime = Date.parse(current.createdAt);
  const candidates = history.filter((item) => item && item.id !== current.id);
  // 优先取时间上早于当前分析、且最近的一条；时间无法解析时退回历史顺序里的第一条
  const earlier = candidates
    .filter((item) => {
      const time = Date.parse(item.createdAt);
      return Number.isFinite(time) && Number.isFinite(currentTime) && time < currentTime;
    })
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  return earlier[0] ?? candidates[0] ?? null;
}

/** 返回“较上次 +x / -x”的数值文本；无历史或无同名数值指标时返回 null */
export function trendDelta(
  prev: AnalysisResult | null,
  metric: string,
  value: number | null | undefined,
): { diff: number; label: string } | null {
  if (!prev || typeof value !== 'number' || !Number.isFinite(value)) return null;
  const previous = prev.claims.find((claim) => claim.metric === metric && typeof claim.value === 'number' && Number.isFinite(claim.value));
  if (!previous || typeof previous.value !== 'number') return null;
  const diff = value - previous.value;
  if (!Number.isFinite(diff) || Math.abs(diff) < 1e-9) return null;
  const rounded = Number(diff.toFixed(2));
  const sign = rounded > 0 ? '+' : '';
  return { diff: rounded, label: `${sign}${rounded}` };
}