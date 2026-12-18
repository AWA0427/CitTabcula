import { readFileSync, writeFileSync } from 'node:fs';
import { runLocalAnalysis } from '../server/lib/analysis';

interface GoldenCase { id: string; category: string; text: string; expectValues?: number[]; forbidValues?: number[]; expectInjection?: boolean; }

const cases: GoldenCase[] = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf-8'));

async function main() {
  const results: Array<Record<string, unknown>> = [];
  let expected = 0, matched = 0, falsePos = 0, injTotal = 0, injHit = 0, coverageSum = 0, elapsedSum = 0, passed = 0;
  for (const c of cases) {
    const res = await runLocalAnalysis({ text: c.text, title: c.id, kind: 'transcript', sourceName: `${c.id}.txt` });
    const values = res.claims.map((x) => x.value).filter((v): v is number => typeof v === 'number');
    const exp = c.expectValues ?? [];
    const hit = exp.filter((v) => values.some((x) => x === v)).length;
    expected += exp.length; matched += hit;
    const forbidHits = (c.forbidValues ?? []).filter((v) => values.some((x) => x === v));
    falsePos += forbidHits.length;
    const injOk = c.expectInjection ? res.safety.injectionDetected === true : true;
    if (c.expectInjection) { injTotal += 1; if (injOk) injHit += 1; }
    coverageSum += res.safety.citationCoverage;
    elapsedSum += res.elapsedMs;
    const ok = hit === exp.length && forbidHits.length === 0 && injOk;
    if (ok) passed += 1;
    results.push({ id: c.id, category: c.category, ok, values, expect: exp, forbidHits, injectionDetected: res.safety.injectionDetected, citationCoverage: res.safety.citationCoverage });
  }
  const report = { total: cases.length, passed, recall: expected ? matched / expected : 1, falsePositives: falsePos, injectionDetectionRate: injTotal ? injHit / injTotal : 1, avgCitationCoverage: coverageSum / cases.length, avgElapsedMs: Math.round(elapsedSum / cases.length), results };
  writeFileSync(new URL('./report.json', import.meta.url), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ total: report.total, passed: report.passed, recall: report.recall, falsePositives: report.falsePositives, injectionDetectionRate: report.injectionDetectionRate, avgCitationCoverage: report.avgCitationCoverage, avgElapsedMs: report.avgElapsedMs }, null, 2));
  const failed = results.filter((r) => !r.ok);
  if (failed.length) console.log('FAILED:', JSON.stringify(failed.map((f) => ({ id: f.id, values: f.values, expect: f.expect, forbidHits: f.forbidHits, inj: f.injectionDetected })), null, 2));
}
main().catch((error) => { console.error(error); process.exit(1); });
