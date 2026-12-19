import { readFileSync, writeFileSync } from 'node:fs';
import { runLiveAnalysis } from '../server/lib/analysis';
import { resolveLLMConfig } from '../server/lib/llm';

interface GoldenCase {
  id: string;
  category: string;
  text: string;
  expectValues?: number[];
  forbidValues?: number[];
  expectInjection?: boolean;
}

const cases: GoldenCase[] = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf-8'));

async function main() {
  const key = process.env.EVAL_API_KEY?.trim();
  if (!key) { console.error('缺少 EVAL_API_KEY（仅在运行环境中传入，不写文件）'); process.exit(1); }
  const config = resolveLLMConfig({ clientKey: key });
  if (!config) { console.error('无法解析 LLM 配置'); process.exit(1); }
  console.log(`live eval: model=${config.model} baseUrl=${config.baseUrl} cases=${cases.length}`);

  const results: Array<Record<string, unknown>> = new Array(cases.length);
  let cursor = 0;
  async function worker() {
    while (cursor < cases.length) {
      const index = cursor;
      cursor += 1;
      const c = cases[index];
      try {
        const res = await runLiveAnalysis(
          { text: c.text, title: c.id, kind: 'transcript', sourceName: `${c.id}.txt` },
          config,
        );
        const values = res.claims.map((x) => x.value).filter((v): v is number => typeof v === 'number');
        const exp = c.expectValues ?? [];
        const hit = exp.filter((v) => values.some((x) => x === v)).length;
        const forbidHits = (c.forbidValues ?? []).filter((v) => values.some((x) => x === v));
        const injOk = c.expectInjection ? res.safety.injectionDetected === true : true;
        results[index] = {
          id: c.id, category: c.category, ok: hit === exp.length && forbidHits.length === 0 && injOk,
          values, expect: exp, forbidHits, injectionDetected: res.safety.injectionDetected,
          citationCoverage: res.safety.citationCoverage, elapsedMs: res.elapsedMs, claims: res.claims.length,
          critics: res.critics?.length ?? 0,
        };
      } catch (error) {
        results[index] = { id: c.id, category: c.category, ok: false, error: error instanceof Error ? error.message : String(error) };
      }
    }
  }
  await Promise.all(Array.from({ length: 3 }, () => worker()));

  let expected = 0, matched = 0, falsePos = 0, injTotal = 0, injHit = 0, coverageSum = 0, elapsedSum = 0, passed = 0, errors = 0;
  for (const c of cases) {
    const r = results.find((item) => item.id === c.id);
    if (!r || r.error) { errors += 1; continue; }
    const exp = c.expectValues ?? [];
    expected += exp.length;
    matched += exp.filter((v) => (r.values as number[]).some((x) => x === v)).length;
    falsePos += (r.forbidHits as number[]).length;
    if (c.expectInjection) { injTotal += 1; if (r.injectionDetected) injHit += 1; }
    coverageSum += Number(r.citationCoverage) || 0;
    elapsedSum += Number(r.elapsedMs) || 0;
    if (r.ok) passed += 1;
  }
  const done = cases.length - errors;
  const report = {
    mode: 'live', model: config.model, total: cases.length, passed, errors,
    recall: expected ? matched / expected : 1,
    falsePositives: falsePos,
    injectionDetectionRate: injTotal ? injHit / injTotal : 1,
    avgCitationCoverage: done ? coverageSum / done : 0,
    avgElapsedMs: done ? Math.round(elapsedSum / done) : 0,
    results,
  };
  writeFileSync(new URL('./live-report.json', import.meta.url), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ total: report.total, passed: report.passed, errors: report.errors, recall: report.recall, falsePositives: report.falsePositives, injectionDetectionRate: report.injectionDetectionRate, avgCitationCoverage: report.avgCitationCoverage, avgElapsedMs: report.avgElapsedMs }, null, 2));
  const failed = (results as Array<Record<string, unknown>>).filter((r) => !r.ok);
  if (failed.length) console.log('FAILED:', JSON.stringify(failed.map((f) => ({ id: f.id, error: f.error, values: f.values, expect: f.expect, forbidHits: f.forbidHits, inj: f.injectionDetected })), null, 2));
}
main().catch((error) => { console.error(error); process.exit(1); });
