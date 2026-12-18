import { describe, expect, it } from 'vitest';
import { summarizeSeries } from '../server/lib/analysis';
import { buildSafetyReport } from '../server/lib/safety';

describe('CSV 列统计 summarizeSeries', () => {
  it('按列输出 n/均值/中位数/最小/最大/标准差/异常', () => {
    const rows = [
      { 销售额: 10, 成本: 5 },
      { 销售额: 20, 成本: 6 },
      { 销售额: 30, 成本: 7 },
      { 销售额: 100, 成本: 8 },
    ];
    const text = summarizeSeries(rows);
    expect(text).toContain('列统计：');
    expect(text).toContain('销售额 n=4');
    expect(text).toContain('均值=40.0');
    expect(text).toContain('中位数=25.0');
    expect(text).toContain('最小=10.0');
    expect(text).toContain('最大=100.0');
    expect(text).toContain('成本 n=4');
    expect(text).toContain('均值=6.5');
  });

  it('3σ 之外的数值计入异常数', () => {
    const rows = Array.from({ length: 20 }, (_, index) => ({ 金额: index === 19 ? 100 : 10 }));
    const text = summarizeSeries(rows);
    expect(text).toContain('金额 n=20');
    expect(text).toContain('异常=1');
  });

  it('没有数值列时返回固定文案', () => {
    expect(summarizeSeries([{ 名称: 'a' }, { 名称: 'b' }])).toBe('无数值列');
    expect(summarizeSeries([])).toBe('无数值列');
  });
});

describe('长材料截断检查', () => {
  const base = { claims: [], evidence: [], piiRedacted: 0, injectionDetected: false };

  it('未截断时不会出现该检查项', () => {
    const report = buildSafetyReport({ ...base });
    expect(report.checks.some((check) => check.label === '长材料截断')).toBe(false);
    expect(report.passed).toBe(true);
  });

  it('截断时增加长材料截断检查并使报告带保留', () => {
    const report = buildSafetyReport({ ...base, truncatedChars: 1234 });
    const item = report.checks.find((check) => check.label === '长材料截断');
    expect(item).toBeTruthy();
    expect(item?.passed).toBe(false);
    expect(item?.detail).toContain('1234');
    expect(report.passed).toBe(false);
  });
});
