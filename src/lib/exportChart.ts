import type { ChartSpec } from '@shared/types';
import { sanitizeExportName, saveExportToDisk } from './saveExport';

const PALETTE_VARS = ['var(--accent)', 'var(--verified)', 'var(--info)', 'var(--warning)', 'var(--muted-2)'];
const PALETTE_FALLBACK = ['#2e6b34', '#00696d', '#3b5ba9', '#8a5100', '#6f7a70'];

let colorProbe: HTMLSpanElement | null = null;

/** 把 CSS 变量（如 var(--accent)）解析成 canvas 可用的实际颜色；无法解析时用兜底色 */
function resolveColor(input: string | undefined, fallback: string): string {
  if (!input) return fallback;
  if (!input.includes('var(')) return input;
  try {
    if (!colorProbe || !colorProbe.isConnected) {
      colorProbe = document.createElement('span');
      colorProbe.style.display = 'none';
      document.body.appendChild(colorProbe);
    }
    colorProbe.style.color = input;
    const value = getComputedStyle(colorProbe).color;
    if (value && value !== 'rgba(0, 0, 0, 0)') return value;
  } catch {
    // 解析失败时用兜底色
  }
  return fallback;
}

function paletteColor(index: number): string {
  return resolveColor(PALETTE_VARS[index % PALETTE_VARS.length], PALETTE_FALLBACK[index % PALETTE_FALLBACK.length]);
}
const C = { paper: '#faf8f3', card: '#ffffff', ink: '#1d2a1f', muted: '#6a7268', line: '#dedacd' };
const SANS = '"Segoe UI", "Microsoft YaHei", "PingFang SC", sans-serif';
const SERIF = 'Georgia, "Noto Serif SC", "Songti SC", serif';

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function niceMax(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 1;
  const exp = Math.floor(Math.log10(value));
  const base = 10 ** exp;
  const n = value / base;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * base;
}

function niceNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  if (Math.abs(value) >= 10000) return `${(value / 10000).toFixed(1)}万`;
  return String(Math.round(value * 100) / 100);
}

function drawFrame(ctx: CanvasRenderingContext2D, W: number, H: number, chart: ChartSpec): void {
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.ink;
  ctx.font = `700 30px ${SERIF}`;
  ctx.fillText(clip(chart.title, 40), 64, 64);
  ctx.fillStyle = C.muted;
  ctx.font = `400 15px ${SANS}`;
  ctx.fillText(clip(chart.description ?? '', 70), 64, 100);
  ctx.textAlign = 'right';
  ctx.fillStyle = C.muted;
  ctx.font = `600 13px ${SANS}`;
  ctx.fillText(`CitTabcula 证链表 · ${chart.type.toUpperCase()}`, W - 64, 64);
  ctx.textAlign = 'left';
}

function drawLegend(ctx: CanvasRenderingContext2D, chart: ChartSpec, y: number, W: number): void {
  let x = 64;
  ctx.font = `400 13px ${SANS}`;
  chart.series.forEach((series, index) => {
    ctx.fillStyle = resolveColor(series.color, paletteColor(index));
    ctx.fillRect(x, y - 6, 18, 12);
    ctx.fillStyle = C.muted;
    ctx.fillText(clip(series.name, 16), x + 26, y);
    x += 140;
  });
  ctx.textAlign = 'right';
  ctx.fillStyle = C.muted;
  ctx.fillText(new Date().toLocaleDateString('zh-CN'), W - 64, y);
  ctx.textAlign = 'left';
}

function drawAxes(ctx: CanvasRenderingContext2D, chart: ChartSpec, max: number, W: number, top: number, bottom: number): void {
  const left = 96;
  const right = W - 64;
  const ticks = 4;
  ctx.font = `400 12px ${SANS}`;
  for (let i = 0; i <= ticks; i += 1) {
    const y = top + ((bottom - top) / ticks) * i;
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();
    ctx.fillStyle = C.muted;
    ctx.textAlign = 'right';
    ctx.fillText(niceNumber(max - (max / ticks) * i), left - 10, y);
  }
  ctx.textAlign = 'center';
  const count = Math.max(1, chart.categories.length);
  const step = (right - left) / count;
  chart.categories.forEach((category, index) => {
    ctx.fillStyle = C.muted;
    ctx.fillText(clip(category, 12), left + step * (index + 0.5), bottom + 26);
  });
  ctx.textAlign = 'left';
}

function drawBars(ctx: CanvasRenderingContext2D, chart: ChartSpec, W: number): void {
  const top = 170;
  const bottom = 540;
  const left = 96;
  const right = W - 64;
  const max = niceMax(Math.max(1, ...chart.series.flatMap((s) => s.data).filter((v) => Number.isFinite(v))));
  drawAxes(ctx, chart, max, W, top, bottom);
  const count = Math.max(1, chart.categories.length);
  const step = (right - left) / count;
  const groupWidth = step * 0.62;
  const barWidth = groupWidth / Math.max(1, chart.series.length);
  const plotH = bottom - top;
  chart.categories.forEach((_category, ci) => {
    chart.series.forEach((series, si) => {
      const value = Number(series.data[ci]);
      if (!Number.isFinite(value)) return;
      const h = Math.max(0, (value / max) * plotH);
      const x = left + step * ci + (step - groupWidth) / 2 + si * barWidth;
      ctx.fillStyle = resolveColor(series.color, paletteColor(si));
      ctx.fillRect(x, bottom - h, Math.max(4, barWidth - 3), h);
    });
  });
}

function drawLines(ctx: CanvasRenderingContext2D, chart: ChartSpec, W: number): void {
  const top = 170;
  const bottom = 540;
  const left = 96;
  const right = W - 64;
  const max = niceMax(Math.max(1, ...chart.series.flatMap((s) => s.data).filter((v) => Number.isFinite(v))));
  drawAxes(ctx, chart, max, W, top, bottom);
  const count = Math.max(1, chart.categories.length);
  const step = (right - left) / count;
  const plotH = bottom - top;
  chart.series.forEach((series, si) => {
    ctx.strokeStyle = resolveColor(series.color, paletteColor(si));
    ctx.fillStyle = resolveColor(series.color, paletteColor(si));
    ctx.lineWidth = 3;
    ctx.beginPath();
    let started = false;
    series.data.forEach((value, ci) => {
      if (!Number.isFinite(value)) return;
      const x = left + step * (ci + 0.5);
      const y = bottom - (value / max) * plotH;
      if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
    });
    ctx.stroke();
    series.data.forEach((value, ci) => {
      if (!Number.isFinite(value)) return;
      const x = left + step * (ci + 0.5);
      const y = bottom - (value / max) * plotH;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  });
}

function drawPie(ctx: CanvasRenderingContext2D, chart: ChartSpec, W: number, H: number): void {
  const data = (chart.series[0]?.data ?? []).map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
  const total = data.reduce((sum, v) => sum + v, 0) || 1;
  const cx = 380;
  const cy = 400;
  const radius = 170;
  const inner = 96;
  let angle = -Math.PI / 2;
  data.forEach((value, index) => {
    if (value <= 0) return;
    const slice = (value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, angle, angle + slice);
    ctx.closePath();
    ctx.fillStyle = paletteColor(index);
    ctx.fill();
    angle += slice;
  });
  // 环形镂空
  ctx.beginPath();
  ctx.arc(cx, cy, inner, 0, Math.PI * 2);
  ctx.fillStyle = C.card;
  ctx.fill();
  ctx.fillStyle = C.muted;
  ctx.font = `400 13px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.fillText('占比', cx, cy - 16);
  ctx.fillStyle = C.ink;
  ctx.font = `700 26px ${SANS}`;
  ctx.fillText('100%', cx, cy + 18);
  ctx.textAlign = 'left';
  // 图例
  let y = 280;
  data.forEach((value, index) => {
    ctx.fillStyle = paletteColor(index);
    ctx.fillRect(600, y - 7, 16, 14);
    ctx.fillStyle = C.ink;
    ctx.font = `400 17px ${SANS}`;
    ctx.fillText(clip(chart.categories[index] ?? `#${index + 1}`, 16), 630, y);
    ctx.fillStyle = C.muted;
    ctx.font = `400 15px ${SANS}`;
    ctx.fillText(`${((value / total) * 100).toFixed(1)}%`, 880, y);
    y += 40;
  });
  void H;
}

function drawFunnel(ctx: CanvasRenderingContext2D, chart: ChartSpec, W: number): void {
  const data = (chart.series[0]?.data ?? []).map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
  const max = Math.max(1, ...data);
  const top = 180;
  const rowH = Math.min(70, 420 / Math.max(1, data.length));
  const left = 300;
  const maxWidth = W - left - 160;
  data.forEach((value, index) => {
    const y = top + index * rowH;
    const width = Math.max(8, (value / max) * maxWidth);
    ctx.fillStyle = paletteColor(index);
    ctx.fillRect(left, y, width, rowH - 14);
    ctx.fillStyle = C.ink;
    ctx.font = `600 15px ${SANS}`;
    ctx.fillText(clip(chart.categories[index] ?? `#${index + 1}`, 14), 80, y + (rowH - 14) / 2);
    ctx.fillStyle = C.card;
    ctx.font = `600 14px ${SANS}`;
    ctx.fillText(niceNumber(value), left + 12, y + (rowH - 14) / 2);
  });
}

/** 导出单张图表为 PNG（Canvas 自绘，按图表类型绘制） */
export async function exportChartPng(chart: ChartSpec): Promise<string> {
  const W = 1200;
  const H = 720;
  const SCALE = 2;
  const canvas = document.createElement('canvas');
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('无法创建画布');
  ctx.scale(SCALE, SCALE);
  drawFrame(ctx, W, H, chart);
  if (chart.type === 'pie') {
    drawPie(ctx, chart, W, H);
  } else {
    if (chart.type === 'funnel') drawFunnel(ctx, chart, W);
    else if (chart.type === 'line') drawLines(ctx, chart, W);
    else drawBars(ctx, chart, W);
    drawLegend(ctx, chart, 630, W);
  }
  ctx.fillStyle = C.muted;
  ctx.font = `400 12px ${SANS}`;
  ctx.fillText('数据来自可核验主张，可回到原文逐条核对 · 导出 ' + new Date().toLocaleString('zh-CN', { hour12: false }), 64, H - 28);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('生成 PNG 失败');
  return saveExportToDisk(`${sanitizeExportName(chart.title)}-图表.png`, blob);
}

/** 导出单张图表的数据为 CSV（Excel 可直接打开，带 BOM） */
export async function exportChartCsv(chart: ChartSpec): Promise<string> {
  const rows: Array<Array<string | number>> = [
    ['类别', ...chart.series.map((series) => series.name)],
    ...chart.categories.map((category, index) => [category, ...chart.series.map((series) => series.data[index] ?? '')]),
  ];
  const csv = '\uFEFF' + rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  return saveExportToDisk(`${sanitizeExportName(chart.title)}.csv`, blob);
}
