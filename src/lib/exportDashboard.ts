import { sanitizeExportName, saveExportToDisk } from './saveExport';

const COLOR_PROPS: Array<[string, string]> = [
  ['color', 'color'],
  ['backgroundColor', 'background-color'],
  ['borderTopColor', 'border-top-color'],
  ['borderRightColor', 'border-right-color'],
  ['borderBottomColor', 'border-bottom-color'],
  ['borderLeftColor', 'border-left-color'],
  ['outlineColor', 'outline-color'],
  ['textDecorationColor', 'text-decoration-color'],
  ['fill', 'fill'],
  ['stroke', 'stroke'],
];

/** 把 color(srgb ...) / color-mix() 的解析结果转成 rgb()/#hex（html2canvas 不认识 color() 函数） */
function toSupportedColor(value: string, probe: CanvasRenderingContext2D | null): string {
  if (!value.includes('color(')) return value;
  return value.replace(/color\([^)]*\)/g, (token) => {
    try {
      if (probe) {
        probe.fillStyle = '#000000';
        probe.fillStyle = token;
        const out = String(probe.fillStyle);
        if (out && !out.includes('color(')) return out;
      }
    } catch {
      // 无法解析的 token 走兜底色
    }
    return '#808080';
  });
}

/** 把看板页签整页导出成 PNG（html2canvas，仅导出时按需加载） */
export async function exportDashboardPng(title: string): Promise<string> {
  const node = document.getElementById('dashboard-export-root');
  if (!node) throw new Error('未找到看板内容，请先切到看板页签');
  const html2canvas = (await import('html2canvas')).default;
  const probe = document.createElement('canvas').getContext('2d');
  const canvas = await html2canvas(node, {
    scale: 2,
    backgroundColor: '#faf8f3',
    logging: false,
    useCORS: true,
    windowWidth: window.innerWidth,
    windowHeight: window.innerHeight,
    onclone: (doc) => {
      const view = doc.defaultView;
      if (!view) return;
      doc.querySelectorAll('*').forEach((el) => {
        const cs = view.getComputedStyle(el);
        const style = (el as HTMLElement).style;
        if (!style) return;
        for (const [prop, cssName] of COLOR_PROPS) {
          const value = String((cs as unknown as Record<string, string>)[prop] ?? '');
          if (value.includes('color(')) style.setProperty(cssName, toSupportedColor(value, probe), 'important');
        }
        for (const prop of ['backgroundImage', 'boxShadow', 'borderImageSource'] as const) {
          const value = String((cs as unknown as Record<string, string>)[prop] ?? '');
          if (value.includes('color(')) style.setProperty(prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`), toSupportedColor(value, probe), 'important');
        }
      });
    },
  });
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('生成 PNG 失败');
  return saveExportToDisk(`${sanitizeExportName(title)}-看板.png`, blob);
}
