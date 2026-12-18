import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runLocalAnalysis } from '../server/lib/analysis';

const dir = fileURLToPath(new URL('../demo-dataset/', import.meta.url));
const files = readdirSync(dir).filter((f) => (f.endsWith('.md') || f.endsWith('.csv')) && f !== 'README.md');

async function main() {
  for (const file of files) {
    const text = readFileSync(join(dir, file), 'utf-8');
    const kind = file.endsWith('.csv') ? 'csv' : 'transcript';
    const res = await runLocalAnalysis({ text, title: file, kind, sourceName: file });
    const snapshot = {
      file,
      mode: res.mode,
      claims: res.claims.map((c) => ({ id: c.id, metric: c.metric, value: c.value, displayValue: c.displayValue, status: c.status })),
      critics: res.critics ?? [],
      repairs: res.repairs ?? [],
      credibility: res.credibility ?? null,
      benchmarkGaps: res.benchmarkGaps ?? [],
      promptVersion: res.promptVersion ?? null,
      safety: { passed: res.safety.passed, citationCoverage: res.safety.citationCoverage, blockedClaims: res.safety.blockedClaims, injectionDetected: res.safety.injectionDetected, checks: res.safety.checks.map((c) => ({ label: c.label, passed: c.passed })) },
    };
    writeFileSync(join(dir, 'expected', file + '.json'), JSON.stringify(snapshot, null, 2));
    console.log(file, 'claims=' + res.claims.length, 'critics=' + (res.critics?.length ?? 0), 'repairs=' + (res.repairs?.length ?? 0));
  }
}
main().catch((e) => { console.error(e); process.exit(1); });