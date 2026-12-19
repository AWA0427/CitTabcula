/**
 * 分层路由（确定性规则，无额外模型调用）
 *  1) 无可用模型 Key → 本地启发式管线（零成本、离线可跑）
 *  2) 材料 > 24,000 字 → 实时 LLM + Map-Reduce 分块抽取
 *  3) 其余 → 实时 LLM 单轮管线
 */
export type AnalysisRouteMode = 'local' | 'live' | 'live-mapreduce';

export interface AnalysisRoute {
  mode: AnalysisRouteMode;
  reason: string;
}

export const MAP_REDUCE_THRESHOLD = 24_000;

export function routeAnalysis(input: { textLength: number; hasModelKey: boolean }): AnalysisRoute {
  if (!input.hasModelKey) {
    return { mode: 'local', reason: '未配置模型 Key，使用本地确定性规则' };
  }
  if (input.textLength > MAP_REDUCE_THRESHOLD) {
    return { mode: 'live-mapreduce', reason: `材料 ${input.textLength} 字超过 ${MAP_REDUCE_THRESHOLD}，走实时 Map-Reduce 分块抽取` };
  }
  return { mode: 'live', reason: `材料 ${input.textLength} 字，走实时单轮管线` };
}
