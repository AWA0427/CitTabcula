import type { CriticIssue, RepairAttempt } from '../../shared/types';

/**
 * 可信度闸门（精简版）
 *
 * 从 100 分起扣：每条高严重性质疑扣 20，每条失败的修复扣 5。
 * 质疑与失败的修复各自合并成一条 blockers / warnings 文案，便于前端直接展示。
 */
export function computeCredibility(input: {
  critics?: CriticIssue[];
  repairs?: RepairAttempt[];
}): { score: number; blockers: string[]; warnings: string[] } {
  const highCritics = (input.critics ?? []).filter((issue) => issue.severity === 'high').length;
  const failedRepairs = (input.repairs ?? []).filter((repair) => repair.outcome === 'failed').length;

  const score = Math.max(0, 100 - highCritics * 20 - failedRepairs * 5);

  const blockers: string[] = [];
  if (highCritics > 0) blockers.push(`${highCritics} 条高严重性质疑未解决`);

  const warnings: string[] = [];
  if (failedRepairs > 0) warnings.push(`${failedRepairs} 条结论未能自动修复`);

  return { score, blockers, warnings };
}
