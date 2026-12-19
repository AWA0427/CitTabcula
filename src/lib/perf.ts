/** 【F15】轻量本地性能埋点：只写 localStorage（最多 60 条），不上报任何服务器 */
const KEY = 'cittabcula-perf-events';

export interface PerfEvent {
  at: number;
  name: string;
  ms?: number;
  meta?: string;
}

export function logPerf(name: string, ms?: number, meta?: string): void {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as PerfEvent[]) : [];
    list.push({ at: Date.now(), name, ms: ms === undefined ? undefined : Math.round(ms), meta });
    localStorage.setItem(KEY, JSON.stringify(list.slice(-60)));
  } catch {
    // 隐私模式 / localStorage 被禁用时忽略
  }
}

export function readPerf(): PerfEvent[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as PerfEvent[]) : [];
  } catch {
    return [];
  }
}
