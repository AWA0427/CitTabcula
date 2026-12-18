import type { BenchmarkGap, Claim, RetrievedBenchmark } from '../../shared/types';
import { BENCHMARK_RANGES } from '../knowledge/benchmarks';

/** 最多对前 6 条已验证主张做基准判定，避免结果过长 */
const MAX_GAP_CLAIMS = 6;

/**
 * 把已验证主张与基准库中的数值区间做对照。
 * 基准库多数是定性摘要，只有登记在 BENCHMARK_RANGES 的指标才做数值判定；
 * 其余指标返回 no-benchmark，不做臆测。
 */
export function computeBenchmarkGaps(claims: Claim[], benchmarks: RetrievedBenchmark[]): BenchmarkGap[] {
  const candidates = claims
    .filter((claim): claim is Claim & { value: number } => claim.status === 'verified' && claim.value !== null)
    .slice(0, MAX_GAP_CLAIMS);

  return candidates.map((claim) => {
    const actual = claim.value;
    const metric = claim.metric.toLowerCase();
    const rule = BENCHMARK_RANGES.find((candidate) =>
      candidate.keywords.some((keyword) => metric.includes(keyword.toLowerCase())),
    );

    if (!rule) {
      return {
        claimId: claim.id,
        metric: claim.metric,
        actual,
        verdict: 'no-benchmark' as const,
        explanation: '当前基准库为定性摘要，暂无该指标的数值区间',
      };
    }

    const [low, high] = rule.range;
    const verdict = actual < low ? 'below' : actual > high ? 'above' : 'in-range';
    const relation = verdict === 'below' ? '低于' : verdict === 'above' ? '高于' : '位于';
    return {
      claimId: claim.id,
      // 命中规则时统一用规范指标名，便于前端展示与 explanation 对齐
      metric: rule.metricKey,
      actual,
      benchmarkId: rule.benchmarkId,
      benchmarkTitle: benchmarks.find((benchmark) => benchmark.id === rule.benchmarkId)?.title,
      range: rule.range,
      verdict,
      explanation: `${rule.metricKey} 值 ${actual.toFixed(1)} ${relation}基准区间 [${low}, ${high}]`,
      sourceQuote: rule.sourceQuote,
    };
  });
}
