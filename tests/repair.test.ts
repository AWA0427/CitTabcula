import { describe, expect, it } from 'vitest';
import type { Claim, ClaimStatus, CriticIssue } from '../shared/types';
import { pickRepairTargets } from '../server/lib/repair';

function makeClaim(id: string, status: ClaimStatus, extra: Partial<Claim> = {}): Claim {
  return {
    id,
    metric: `指标 ${id}`,
    value: 100,
    displayValue: '100',
    quote: `原材料中 ${id} 的原文`,
    text: `指标 ${id}：100`,
    status,
    confidence: 0.9,
    evidenceIds: [],
    ...extra,
  };
}

function makeCritic(id: string, claimId: string | null, severity: CriticIssue['severity'], note: string): CriticIssue {
  return { id, claimId, severity, type: 'overclaim', confidence: 0.8, note };
}

describe('pickRepairTargets 修复目标挑选', () => {
  it('没有 blocked claims（全部 verified）时返回空数组', () => {
    const claims = [makeClaim('c1', 'verified'), makeClaim('c2', 'verified')];
    expect(pickRepairTargets(claims, [])).toEqual([]);
  });

  it('只挑 status !== verified 的 claim', () => {
    const claims = [
      makeClaim('c1', 'verified'),
      makeClaim('c2', 'partial'),
      makeClaim('c3', 'unsupported'),
      makeClaim('c4', 'conflict'),
    ];
    const targets = pickRepairTargets(claims, []);
    expect(targets.map((item) => item.claim.id)).toEqual(['c2', 'c3', 'c4']);
  });

  it('被质疑官点名的 blocked claim 排在前面，且按 severity（high > medium > low）优先', () => {
    const claims = [
      makeClaim('c1', 'partial'),
      makeClaim('c2', 'partial'),
      makeClaim('c3', 'partial'),
    ];
    // 故意乱序传入：c3(high) 在 c2(low) 之后；c1 未被点名
    const critics = [
      makeCritic('q1', 'c2', 'low', 'c2 被质疑'),
      makeCritic('q2', 'c3', 'high', 'c3 被质疑'),
    ];
    const targets = pickRepairTargets(claims, critics);
    // 点名的 c3/c2 先出现（high 在 low 前），未点名的 c1 排在后面
    expect(targets.map((item) => item.claim.id)).toEqual(['c3', 'c2', 'c1']);
  });

  it('同一 claim 被多条 critic 点名时取 severity 最高的那条 note', () => {
    const claims = [makeClaim('c1', 'partial'), makeClaim('c2', 'partial')];
    const critics = [
      makeCritic('q1', 'c1', 'low', '低优先级质疑'),
      makeCritic('q2', 'c1', 'high', '高优先级质疑'),
      makeCritic('q3', 'c2', 'medium', 'c2 质疑'),
    ];
    const targets = pickRepairTargets(claims, critics);
    expect(targets.map((item) => item.claim.id)).toEqual(['c1', 'c2']);
    expect(targets[0].critique).toBe('高优先级质疑');
  });

  it('最多返回 3 条', () => {
    const claims = Array.from({ length: 6 }, (_, index) => makeClaim(`c${index + 1}`, 'unsupported'));
    const targets = pickRepairTargets(claims, []);
    expect(targets).toHaveLength(3);
    expect(targets.map((item) => item.claim.id)).toEqual(['c1', 'c2', 'c3']);
  });

  it('critique 取对应 critic 的 note；未点名则回退 claim.criticNote，再回退默认文案', () => {
    const claims = [
      makeClaim('c1', 'partial'),
      makeClaim('c2', 'partial', { criticNote: '主张自带的质疑备注' }),
      makeClaim('c3', 'partial'),
    ];
    const critics = [
      makeCritic('q1', 'c1', 'high', '质疑官指出口径错误'),
      makeCritic('q2', null, 'high', '无法关联到具体 claim 的质疑'),
    ];
    const targets = pickRepairTargets(claims, critics);
    expect(targets[0].critique).toContain('质疑官指出口径错误');
    expect(targets[1].critique).toBe('主张自带的质疑备注');
    expect(targets[2].critique).toContain('未通过确定性数值校验');
  });
});
