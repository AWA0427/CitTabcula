import { describe, expect, it } from 'vitest';
import type { Claim, ClaimStatus } from '../shared/types';
import { computeBenchmarkGaps } from '../server/lib/benchmarkGap';

function claim(id: string, metric: string, value: number, status: ClaimStatus = 'verified'): Claim {
  return {
    id,
    metric,
    value,
    displayValue: String(value),
    quote: `${metric} ${value}`,
    text: `${metric}：${value}`,
    status,
    confidence: 0.9,
    evidenceIds: [],
  };
}

describe('computeBenchmarkGaps 基准判定', () => {
  it('低于区间 → below', () => {
    const gaps = computeBenchmarkGaps([claim('c1', 'Rule of 40', 25)], []);
    expect(gaps[0].verdict).toBe('below');
    expect(gaps[0].range).toEqual([40, 100]);
    expect(gaps[0].explanation).toContain('低于');
  });

  it('高于区间 → above；区间内 → in-range', () => {
    const high = computeBenchmarkGaps([claim('c1', 'Rule of 40', 120)], []);
    expect(high[0].verdict).toBe('above');
    const inRange = computeBenchmarkGaps([claim('c1', 'Rule of 40', 55)], []);
    expect(inRange[0].verdict).toBe('in-range');
  });

  it('无区间指标 → no-benchmark', () => {
    const gaps = computeBenchmarkGaps([claim('c1', '全渠道 GMV', 1840)], []);
    expect(gaps[0].verdict).toBe('no-benchmark');
  });

  it('非 verified 的 claim 不参与判定', () => {
    const gaps = computeBenchmarkGaps([claim('c1', 'Rule of 40', 25, 'partial')], []);
    expect(gaps).toEqual([]);
  });
});
