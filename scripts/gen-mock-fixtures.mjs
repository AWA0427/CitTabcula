/**
 * 一次性脚本：从真实后端导出三个示例案例的分析结果，生成前端 Mock fixture
 *
 * 用法：node scripts/gen-mock-fixtures.mjs <port>
 * 只在改造期使用，不参与构建
 */
import { writeFileSync, mkdirSync } from 'node:fs';

const port = process.argv[2] || '3113';
const base = `http://127.0.0.1:${port}`;
const DEMOS = [
  ['consumer-q3', 'CONSUMER_Q3'],
  ['saas-sprint', 'SAAS_SPRINT'],
  ['marketing-roi', 'MARKETING_ROI'],
];

async function waitForServer() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch(`${base}/api/health`);
      if (res.ok) return;
    } catch {
      /* 还没起来 */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('服务未就绪');
}

async function runDemo(demoCaseId) {
  const res = await fetch(`${base}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ demoCaseId, text: '' }),
  });
  if (!res.ok) throw new Error(`${demoCaseId} 返回 ${res.status}`);
  const raw = await res.text();
  const results = raw
    .split('\n\n')
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk.startsWith('data:'))
    .map((chunk) => {
      try {
        return JSON.parse(chunk.slice(5).trim());
      } catch {
        return null;
      }
    })
    .filter((event) => event && event.type === 'result');
  if (results.length === 0) throw new Error(`${demoCaseId} 没有 result 事件`);
  return results[results.length - 0 - 1].data;
}

await waitForServer();

const blocks = [];
for (const [id, constName] of DEMOS) {
  const data = await runDemo(id);
  // 去掉时间戳与随机 id，运行时由 mock 层重新生成，避免 fixture 显得"过期"
  const cleaned = { ...data, id: `mock-${id}`, createdAt: new Date().toISOString() };
  blocks.push(`export const ${constName} = ${JSON.stringify(cleaned, null, 2)} satisfies AnalysisResult;`);
  console.log(`${id}: claims=${data.claims.length} evidence=${data.evidence.length} charts=${data.charts.length} bytes=${JSON.stringify(cleaned).length}`);
}

const header = `import type { AnalysisResult } from '@shared/types';

/**
 * 由真实后端产物导出的分析结果（scripts/gen-mock-fixtures.mjs 生成，请勿手改）
 *
 * 用途：VITE_USE_MOCK=1 时前端在没有后端、没有 API Key 的情况下也能跑完整链路
 * 重新生成：pnpm dev 起服务后执行 node scripts/gen-mock-fixtures.mjs 3000
 */

`;

mkdirSync('src/mocks', { recursive: true });
writeFileSync('src/mocks/analysisSamples.ts', `${header}${blocks.join('\n\n')}\n`, 'utf8');
console.log('已写入 src/mocks/analysisSamples.ts');
