import { describe, expect, it } from 'vitest';
import type { CriticIssue, RepairAttempt } from '../shared/types';
import { computeCredibility } from '../server/lib/credibility';

function makeCritic(id: string, severity: CriticIssue['severity']): CriticIssue {
  return { id, claimId: 'c1', severity, type: 'overclaim', confidence: 0.8, note: `质疑 ${id}` };
}

function makeRepair(id: string, outcome: RepairAttempt['outcome']): RepairAttempt {
  return {
    id,
    claimId: 'c1',
    round: 1,
    before: '5 亿元',
    after: '',
    action: 'reextract',
    outcome,
    durationMs: 100,
  };
}

describe('computeCredibility 可信度闸门', () => {
  it('无 critics / 无 repairs → 100 分，blockers 与 warnings 为空', () => {
    expect(computeCredibility({})).toEqual({ score: 100, blockers: [], warnings: [] });
    expect(computeCredibility({ critics: [], repairs: [] })).toEqual({ score: 100, blockers: [], warnings: [] });
  });

  it('一条 high 质疑 → 扣 20，blockers 有 1 条文案', () => {
    const report = computeCredibility({ critics: [makeCritic('q1', 'high')] });
    expect(report.score).toBe(80);
    expect(report.blockers).toHaveLength(1);
    expect(report.blockers[0]).toContain('1 条高严重性质疑未解决');
    expect(report.warnings).toEqual([]);
  });

  it('多条 high → 每条扣 20，blockers 合并为 1 条（含数量）', () => {
    const report = computeCredibility({ critics: [makeCritic('q1', 'high'), makeCritic('q2', 'high'), makeCritic('q3', 'high')] });
    expect(report.score).toBe(40);
    expect(report.blockers).toHaveLength(1);
    expect(report.blockers[0]).toContain('3 条');
  });

  it('failed 修复每条扣 5，warnings 合并为 1 条', () => {
    const report = computeCredibility({
      repairs: [makeRepair('r1', 'failed'), makeRepair('r2', 'failed'), makeRepair('r3', 'failed')],
    });
    expect(report.score).toBe(85);
    expect(report.warnings).toHaveLength(1);
    expect(report.warnings[0]).toContain('3 条结论未能自动修复');
    expect(report.blockers).toEqual([]);
  });

  it('分数下限为 0（6 条 high → 0）', () => {
    const critics = Array.from({ length: 6 }, (_, index) => makeCritic(`q${index + 1}`, 'high'));
    const report = computeCredibility({ critics });
    expect(report.score).toBe(0);
  });

  it('severity 非 high 的质疑不扣分，outcome 非 failed 的修复不扣分', () => {
    const report = computeCredibility({
      critics: [makeCritic('q1', 'medium'), makeCritic('q2', 'low')],
      repairs: [makeRepair('r1', 'fixed'), makeRepair('r2', 'partial')],
    });
    expect(report).toEqual({ score: 100, blockers: [], warnings: [] });
  });

  it('high 质疑与 failed 修复的扣分叠加', () => {
    const report = computeCredibility({
      critics: [makeCritic('q1', 'high'), makeCritic('q2', 'medium')],
      repairs: [makeRepair('r1', 'failed'), makeRepair('r2', 'fixed')],
    });
    expect(report.score).toBe(75);
    expect(report.blockers).toHaveLength(1);
    expect(report.warnings).toHaveLength(1);
  });
});
