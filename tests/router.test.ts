import { describe, expect, it } from 'vitest';
import { routeAnalysis } from '../server/lib/router';

describe('分层路由', () => {
  it('无 Key → 本地', () => {
    expect(routeAnalysis({ textLength: 1000, hasModelKey: false }).mode).toBe('local');
  });
  it('有 Key 常规长度 → 实时', () => {
    expect(routeAnalysis({ textLength: 1000, hasModelKey: true }).mode).toBe('live');
  });
  it('有 Key 超过 24000 字 → Map-Reduce', () => {
    expect(routeAnalysis({ textLength: 30000, hasModelKey: true }).mode).toBe('live-mapreduce');
  });
  it('阈值 24000 仍走实时', () => {
    expect(routeAnalysis({ textLength: 24000, hasModelKey: true }).mode).toBe('live');
  });
});
