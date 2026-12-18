import { describe, expect, it } from 'vitest';
import type { StreamEvent } from '../shared/types';
import { loadSample, replayAsEvents, replayChat } from '../src/lib/mock';

/**
 * Mock 层契约测试
 *
 * 目的：保证 mock 回放出来的事件序列与真实后端一致，
 * 否则前端会针对 mock 的"宽容"行为写代码，联调时才暴露问题
 */

async function collect(iterator: AsyncGenerator<StreamEvent>): Promise<StreamEvent[]> {
  const events: StreamEvent[] = [];
  for await (const event of iterator) events.push(event);
  return events;
}

describe('replayAsEvents', () => {
  it('事件顺序为 stage* → result → done，且阶段数与 agentSteps 一致', async () => {
    const sample = await loadSample({ demoCaseId: 'consumer-q3' });
    const events = await collect(replayAsEvents(sample, { pace: 0 }));

    const stages = events.filter((event) => event.type === 'stage');
    expect(stages).toHaveLength(sample.agentSteps.length);
    expect(events.filter((event) => event.type === 'result')).toHaveLength(1);
    expect(events.at(-2)?.type).toBe('result');
    expect(events.at(-1)?.type).toBe('done');

    // stage 必须在 result 之前，否则前端会先拿到结果再补轨迹
    const lastStageIndex = events.reduce((last, event, index) => (event.type === 'stage' ? index : last), -1);
    const resultIndex = events.findIndex((event) => event.type === 'result');
    expect(lastStageIndex).toBeLessThan(resultIndex);
  });

  it('每个 stage 携带的 step 都能唯一标识（前端按 id 去重合并）', async () => {
    const sample = await loadSample({ demoCaseId: 'consumer-q3' });
    const events = await collect(replayAsEvents(sample, { pace: 0 }));
    const ids = events.filter((event) => event.type === 'stage').map((event) => (event.type === 'stage' ? event.step.id : ''));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('signal 已中止时不再继续回放', async () => {
    const sample = await loadSample({ demoCaseId: 'consumer-q3' });
    const controller = new AbortController();
    controller.abort();
    await expect(collect(replayAsEvents(sample, { pace: 5, signal: controller.signal }))).rejects.toThrow();
  });
});

describe('loadSample', () => {
  it('未知案例回退到默认样例，不抛错', async () => {
    const sample = await loadSample({ demoCaseId: 'not-exist' });
    expect(sample.claims.length).toBeGreaterThan(0);
    expect(sample.agentSteps).toHaveLength(8);
  });

  it('覆盖标题与材料名，并生成新的 id', async () => {
    const base = await loadSample({ demoCaseId: 'saas-sprint' });
    const custom = await loadSample({ demoCaseId: 'saas-sprint', title: '我的季度复盘', sourceName: '我的材料.txt' });
    expect(custom.title).toBe('我的季度复盘');
    expect(custom.sources[0].name).toBe('我的材料.txt');
    // 同一毫秒内连续调用也不能撞 id，否则历史列表会把两条记录合并
    expect(custom.id).not.toBe(base.id);
    expect(custom.claims.length).toBe(base.claims.length);
  });

  it('三个内置案例都能加载，且结构完整', async () => {
    for (const id of ['consumer-q3', 'saas-sprint', 'marketing-roi']) {
      const sample = await loadSample({ demoCaseId: id });
      expect(sample.kpis.length).toBeGreaterThan(0);
      expect(sample.charts.length).toBeGreaterThan(0);
      expect(sample.evidence.length).toBe(sample.claims.length);
      expect(sample.safety.checks.length).toBeGreaterThan(0);
    }
  });
});

describe('replayChat', () => {
  it('先给引用再给 token，最后 done', async () => {
    const analysis = await loadSample({ demoCaseId: 'consumer-q3' });
    const events = await collect(
      replayChat({ question: '哪个指标最值得关注？', analysisId: analysis.id, analysis }, { pace: 0 }),
    );

    const firstCitation = events.findIndex((event) => event.type === 'citation');
    const firstToken = events.findIndex((event) => event.type === 'token');
    expect(firstCitation).toBeGreaterThanOrEqual(0);
    expect(firstToken).toBeGreaterThan(firstCitation);
    expect(events.at(-1)?.type).toBe('done');
  });

  it('拼接后的回答包含可被前端识别的 claim 引用', async () => {
    const analysis = await loadSample({ demoCaseId: 'consumer-q3' });
    const events = await collect(
      replayChat({ question: 'GMV 怎么样？', analysisId: analysis.id, analysis }, { pace: 0 }),
    );
    const text = events.map((event) => (event.type === 'token' ? event.text : '')).join('');
    expect(text).toMatch(/\[c-[\w-]+\]/);
    expect(text).toContain('Mock');
  });
});
