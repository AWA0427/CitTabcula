import type { AnalysisResult } from '@shared/types';

/** 导出用固定审计色板：不依赖运行时主题，保证 PNG 在任何主题下都一致 */
const C = {
  paper: '#faf8f3',
  card: '#ffffff',
  ink: '#1d2a1f',
  muted: '#6a7268',
  line: '#dedacd',
  accent: '#2f5d3a',
  seal: '#b5452f',
  warn: '#b98900',
};

const SANS = '"Segoe UI", "Microsoft YaHei", "PingFang SC", sans-serif';
const SERIF = 'Georgia, "Noto Serif SC", "Songti SC", serif';

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/** 把证据链总览导出成 PNG（Canvas 自绘，不依赖 html2canvas 与页面样式） */
export function exportEvidenceChainPng(analysis: AnalysisResult): void {
  const W = 1400;
  const H = 760;
  const SCALE = 2;
  const canvas = document.createElement('canvas');
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(SCALE, SCALE);
  ctx.textBaseline = 'middle';

  const claims = analysis.claims;
  const verified = claims.filter((c) => c.status === 'verified').length;
  const partial = claims.filter((c) => c.status === 'partial').length;
  const blocked = Math.max(analysis.safety.blockedClaims, claims.length - verified);
  const coverage = `${analysis.safety.citationCoverage.toFixed(1)}%`;

  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, W, H);

  // 标题
  ctx.fillStyle = C.ink;
  ctx.font = `700 38px ${SERIF}`;
  ctx.fillText('证据链总览', 64, 76);
  ctx.fillStyle = C.muted;
  ctx.font = `400 17px ${SANS}`;
  ctx.fillText('材料 → 主张 → 通过 / 拦截 → 摘要 · 每条结论都能回到原文', 64, 116);

  // 右上角：品牌 + 报告名
  ctx.textAlign = 'right';
  ctx.fillStyle = C.muted;
  ctx.font = `600 15px ${SANS}`;
  ctx.fillText('CitTabcula 证链表', W - 64, 62);
  ctx.font = `400 13px ${SANS}`;
  ctx.fillText(clip(analysis.title, 34), W - 64, 88);
  ctx.textAlign = 'left';

  // 主卡片
  roundRect(ctx, 64, 150, W - 128, 396, 20);
  ctx.fillStyle = C.card;
  ctx.fill();
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 左：材料
  ctx.fillStyle = C.muted;
  ctx.font = `600 13px ${SANS}`;
  ctx.fillText('材料', 104, 196);
  ctx.fillStyle = C.ink;
  ctx.font = `700 20px ${SANS}`;
  ctx.fillText(clip(analysis.sources[0]?.name ?? '材料', 13), 104, 240);
  ctx.fillStyle = C.muted;
  ctx.font = `400 13px ${SANS}`;
  ctx.fillText('原文 · 公式 · 状态', 104, 274);

  // 中：主张圆点阵（最多 40 个）
  const cols = 10;
  const gap = 42;
  const startX = 400;
  const startY = 214;
  ctx.font = `600 13px ${SANS}`;
  ctx.fillStyle = C.muted;
  ctx.fillText(`主张 ${claims.length} 条`, startX, 172);
  claims.slice(0, 40).forEach((claim, index) => {
    const cx = startX + (index % cols) * gap;
    const cy = startY + Math.floor(index / cols) * gap;
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fillStyle = claim.status === 'verified' ? C.accent : claim.status === 'partial' ? C.warn : C.seal;
    ctx.fill();
  });
  if (claims.length > 40) {
    ctx.fillStyle = C.muted;
    ctx.font = `400 12px ${SANS}`;
    ctx.fillText(`… 另有 ${claims.length - 40} 条`, startX, startY + 5 * gap + 6);
  }

  // 图例
  const legendY = 492;
  const legend: Array<[string, string]> = [
    ['已核验', C.accent],
    ['待核实', C.warn],
    ['被拦截', C.seal],
  ];
  legend.forEach(([label, color], index) => {
    const x = startX + index * 140;
    ctx.beginPath();
    ctx.arc(x, legendY, 7, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = C.muted;
    ctx.font = `400 13px ${SANS}`;
    ctx.fillText(label, x + 16, legendY + 1);
  });

  // 右侧汇总
  const rx = 1090;
  ctx.fillStyle = C.muted;
  ctx.font = `600 13px ${SANS}`;
  ctx.fillText('汇总', rx, 196);
  const rows: Array<[string, string, string]> = [
    ['主张', String(claims.length), C.ink],
    ['通过', String(verified), C.accent],
    ['被拦截', String(blocked), C.seal],
  ];
  rows.forEach(([label, value, color], index) => {
    const y = 244 + index * 62;
    ctx.fillStyle = C.muted;
    ctx.font = `400 14px ${SANS}`;
    ctx.fillText(label, rx, y);
    ctx.fillStyle = color;
    ctx.font = `700 30px ${SANS}`;
    ctx.fillText(value, rx + 86, y);
  });
  if (partial > 0) {
    ctx.fillStyle = C.warn;
    ctx.font = `400 13px ${SANS}`;
    ctx.fillText(`其中待核实 ${partial} 条`, rx, 434);
  }

  // 底部四个指标块
  const tiles: Array<[string, string]> = [
    ['总主张', String(claims.length)],
    ['引用覆盖', coverage],
    ['已通过', String(verified)],
    ['被拦截', String(blocked)],
  ];
  tiles.forEach(([label, value], index) => {
    const x = 64 + index * 256;
    roundRect(ctx, x, 576, 236, 86, 14);
    ctx.fillStyle = C.card;
    ctx.fill();
    ctx.strokeStyle = C.line;
    ctx.stroke();
    ctx.fillStyle = C.ink;
    ctx.font = `700 30px ${SANS}`;
    ctx.fillText(value, x + 20, 606);
    ctx.fillStyle = C.muted;
    ctx.font = `400 13px ${SANS}`;
    ctx.fillText(label, x + 20, 640);
  });

  // 页脚
  ctx.fillStyle = C.muted;
  ctx.font = `400 12px ${SANS}`;
  const stamp = new Date().toLocaleString('zh-CN', { hour12: false });
  ctx.fillText(`每条结论都能回到原文 · 导出 ${stamp} · CitTabcula 证链表`, 64, 712);

  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(analysis.title || '分析结果').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 60)}-证据链.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }, 'image/png');
}
