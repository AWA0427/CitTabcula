import type * as XLSXNS from 'xlsx-js-style';

type XlsxModule = typeof import('xlsx-js-style');
import type { AnalysisResult } from '@shared/types';
import { saveExportToDisk } from './saveExport';

const CLAIM_STATUS: Record<string, string> = {
  verified: '已核验',
  partial: '待核实',
  unsupported: '无依据',
  conflict: '冲突',
};
const CRITIC_SEVERITY: Record<string, string> = { high: '高', medium: '中', low: '低' };

const FONT = 'Microsoft YaHei';
const INK = '1D2A1F';
const ACCENT = '2E6B34';
const ACCENT_SOFT = 'E8F2E6';
const LINE = 'D6D1C2';
const ALT = 'F6F8F3';
const MUTED = '5F6A60';

const thin = { style: 'thin', color: { rgb: LINE } } as const;
const BORDER = { top: thin, bottom: thin, left: thin, right: thin };
const BASE_FONT = { name: FONT, sz: 10, color: { rgb: INK } };

const HEADER_STYLE = {
  font: { name: FONT, sz: 10.5, bold: true, color: { rgb: 'FFFFFF' } },
  fill: { patternType: 'solid', fgColor: { rgb: ACCENT } },
  alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
  border: BORDER,
};

const TITLE_STYLE = {
  font: { name: FONT, sz: 15, bold: true, color: { rgb: ACCENT } },
  alignment: { horizontal: 'left', vertical: 'center' },
};

const SUBTITLE_STYLE = {
  font: { name: FONT, sz: 9.5, color: { rgb: MUTED } },
  alignment: { horizontal: 'left', vertical: 'center' },
};

function sanitizeFileName(name: string): string {
  return (name || '分析结果').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 80);
}

function cellStyle(overrides: Record<string, unknown> = {}) {
  return {
    font: BASE_FONT,
    alignment: { vertical: 'center', wrapText: true },
    border: BORDER,
    ...overrides,
  };
}

/** 给一个表的数据区上样式：斑马纹 + 基础边框 + 字体 */
function styleBody(XLSX: XlsxModule, ws: XLSXNS.WorkSheet, firstRow: number, lastRow: number, colCount: number) {
  for (let r = firstRow; r <= lastRow; r += 1) {
    for (let c = 0; c < colCount; c += 1) {
      const addr = XLSX.utils.encode_cell({ r, c });
      const cell = ws[addr];
      if (!cell) continue;
      cell.s = cellStyle(r % 2 === 0 ? { fill: { patternType: 'solid', fgColor: { rgb: ALT } } } : {});
    }
  }
}

function styleHeader(XLSX: XlsxModule, ws: XLSXNS.WorkSheet, row: number, colCount: number) {
  for (let c = 0; c < colCount; c += 1) {
    const addr = XLSX.utils.encode_cell({ r: row, c });
    if (ws[addr]) ws[addr].s = HEADER_STYLE;
  }
}

/** 建一张带标题头的表：第 1 行标题、第 2 行副标题、第 3 行表头、其后数据 */
function buildSheet(
  XLSX: XlsxModule,
  title: string,
  subtitle: string,
  headers: string[],
  rows: Array<Array<string | number>>,
  widths: number[],
): XLSXNS.WorkSheet {
  const ws = XLSX.utils.aoa_to_sheet([[title], [subtitle], headers, ...rows]);
  ws['!cols'] = widths.map((wch) => ({ wch }));
  ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } }, { s: { r: 1, c: 0 }, e: { r: 1, c: headers.length - 1 } }];
  const a1 = XLSX.utils.encode_cell({ r: 0, c: 0 });
  const a2 = XLSX.utils.encode_cell({ r: 1, c: 0 });
  if (ws[a1]) ws[a1].s = TITLE_STYLE;
  if (ws[a2]) ws[a2].s = SUBTITLE_STYLE;
  ws['!rows'] = [{ hpt: 26 }, { hpt: 16 }, { hpt: 24 }];
  styleHeader(XLSX, ws, 2, headers.length);
  styleBody(XLSX, ws, 3, 2 + rows.length, headers.length);
  ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 2, c: 0 }, e: { r: 2 + rows.length, c: headers.length - 1 } }) };
  // 冻结前 3 行（标题 + 表头）；多数 Excel / WPS 版本可识别
  (ws as unknown as Record<string, unknown>)['!freeze'] = { xSplit: 0, ySplit: 3 };
  return ws;
}

/** 把一次分析导出为 Excel（xlsx）工作簿：摘要 / 证据链主张 / 证据明细 / KPI / 质疑官 */
export async function buildAnalysisExcelBuffer(analysis: AnalysisResult): Promise<ArrayBuffer> {
  const XLSXMod = await import('xlsx-js-style');
  const XLSX = (XLSXMod as unknown as { default?: typeof XLSXMod }).default ?? XLSXMod;
  const wb = XLSX.utils.book_new();
  const claimMetrics = new Map(analysis.claims.map((claim) => [claim.id, claim.metric]));
  const stamp = new Date().toLocaleString('zh-CN', { hour12: false });

  // 1) 摘要
  const summaryRows: Array<Array<string | number>> = [
    ['标题', analysis.title],
    ['副标题', analysis.subtitle ?? ''],
    ['生成时间', analysis.createdAt],
    ['数据来源', analysis.sources.map((s) => s.name).join('、')],
    ['分析模式', analysis.mode],
    ['主张数', analysis.claims.length],
    ['引用覆盖率', `${analysis.safety.citationCoverage.toFixed(1)}%`],
    ['已核验', analysis.claims.filter((c) => c.status === 'verified').length],
    ['被拦截', analysis.safety.blockedClaims],
    ['可信度', analysis.credibility ? `${analysis.credibility.score}/100` : ''],
    ['导出时间', stamp],
  ];
  const summary = buildSheet(XLSX, `${analysis.title} · 审计摘要`, 'CitTabcula 证链表 · 每条结论都能回到原文', ['项目', '值'], summaryRows, [18, 80]);
  for (let r = 3; r < 3 + summaryRows.length; r += 1) {
    const cell = summary[XLSX.utils.encode_cell({ r, c: 0 })];
    if (cell) cell.s = cellStyle({ font: { ...BASE_FONT, bold: true, color: { rgb: MUTED } }, fill: { patternType: 'solid', fgColor: { rgb: ALT } } });
  }
  XLSX.utils.book_append_sheet(wb, summary, '摘要');

  // 2) 证据链主张
  const claimHeaders = ['序号', '指标', '主张', '数值', '展示值', '单位', '状态', '分类', '原文引用', '公式', '质疑备注'];
  const claimRows = analysis.claims.map((claim, index) => [
    index + 1,
    claim.metric,
    claim.text,
    claim.value ?? '',
    claim.displayValue,
    claim.unit ?? '',
    CLAIM_STATUS[claim.status] ?? claim.status,
    claim.category ?? '',
    claim.quote,
    claim.formula ?? '',
    claim.criticNote ?? '',
  ]);
  const claims = buildSheet(XLSX, 
    '证据链主张',
    `共 ${analysis.claims.length} 条 · 已核验 ${analysis.claims.filter((c) => c.status === 'verified').length} 条 · 被拦截 ${analysis.safety.blockedClaims} 条`,
    claimHeaders,
    claimRows,
    [6, 20, 32, 10, 14, 8, 10, 12, 44, 24, 30],
  );
  // 状态列按语义着色；数值列给数字格式
  const STATUS_COLOR: Record<string, string> = { verified: ACCENT, partial: '8A5100', unsupported: '9C3B24', conflict: '9C3B24' };
  analysis.claims.forEach((claim, index) => {
    const r = 3 + index;
    const statusCell = claims[XLSX.utils.encode_cell({ r, c: 6 })];
    if (statusCell) statusCell.s = cellStyle({ font: { ...BASE_FONT, bold: true, color: { rgb: STATUS_COLOR[claim.status] ?? INK } }, alignment: { horizontal: 'center', vertical: 'center' } });
    const numCell = claims[XLSX.utils.encode_cell({ r, c: 3 })];
    if (numCell && numCell.t === 'n') numCell.z = '#,##0.##';
    const seqCell = claims[XLSX.utils.encode_cell({ r, c: 0 })];
    if (seqCell) seqCell.s = cellStyle({ alignment: { horizontal: 'center', vertical: 'center' } });
  });
  XLSX.utils.book_append_sheet(wb, claims, '证据链主张');

  // 3) 证据明细
  const evHeaders = ['序号', '对应指标', '来源', '原文引用', '位置', '方式', '公式', '置信度', '已核验', '备注'];
  const evRows = analysis.evidence.map((item, index) => [
    index + 1,
    claimMetrics.get(item.claimId) ?? item.claimId,
    item.sourceName,
    item.quote,
    item.locator,
    item.method,
    item.formula ?? '',
    item.confidence,
    item.verified ? '是' : '否',
    item.note ?? '',
  ]);
  const evidence = buildSheet(XLSX, 
    '证据明细',
    `共 ${analysis.evidence.length} 条原文证据 · 可逐条追溯`,
    evHeaders,
    evRows,
    [6, 22, 28, 46, 14, 14, 22, 8, 8, 26],
  );
  analysis.evidence.forEach((item, index) => {
    const r = 3 + index;
    const verifyCell = evidence[XLSX.utils.encode_cell({ r, c: 8 })];
    if (verifyCell) verifyCell.s = cellStyle({ font: { ...BASE_FONT, bold: true, color: { rgb: item.verified ? ACCENT : '9C3B24' } }, alignment: { horizontal: 'center', vertical: 'center' } });
  });
  XLSX.utils.book_append_sheet(wb, evidence, '证据明细');

  // 4) KPI
  const kpiHeaders = ['指标', '数值', '单位', '趋势', '变化', '说明'];
  const kpiRows = analysis.kpis.map((kpi) => [kpi.label, kpi.value, kpi.unit ?? '', kpi.trend, kpi.change ?? '', kpi.description]);
  XLSX.utils.book_append_sheet(wb, buildSheet(XLSX, 'KPI 指标', '核心指标与口径说明', kpiHeaders, kpiRows, [22, 14, 8, 10, 16, 52]), 'KPI');

  // 5) 质疑官
  const critics = analysis.critics ?? [];
  if (critics.length > 0) {
    const criticHeaders = ['严重度', '类型', '关联指标', '置信度', '质疑'];
    const criticRows = critics.map((critic) => [
      CRITIC_SEVERITY[critic.severity] ?? critic.severity,
      critic.type,
      critic.claimId ? (claimMetrics.get(critic.claimId) ?? critic.claimId) : '',
      critic.confidence,
      critic.note,
    ]);
    const criticSheet = buildSheet(XLSX, '质疑官', `共 ${critics.length} 条质疑 · 红线拦截依据`, criticHeaders, criticRows, [8, 22, 22, 8, 70]);
    const SEV_COLOR: Record<string, string> = { high: '9C3B24', medium: '8A5100', low: MUTED };
    critics.forEach((critic, index) => {
      const cell = criticSheet[XLSX.utils.encode_cell({ r: 3 + index, c: 0 })];
      if (cell) cell.s = cellStyle({ font: { ...BASE_FONT, bold: true, color: { rgb: SEV_COLOR[critic.severity] ?? INK } }, alignment: { horizontal: 'center', vertical: 'center' } });
    });
    XLSX.utils.book_append_sheet(wb, criticSheet, '质疑官');
  }

  const raw = XLSX.write(wb, { type: 'array', bookType: 'xlsx', cellStyles: true }) as ArrayBuffer;
  // xlsx-js-style 不支持冻结窗格：用 jszip 后处理，给每个 sheet 注入 pane（冻结前 3 行）
  try {
    const JSZipMod = await import('jszip');
    const JSZip = (JSZipMod as unknown as { default?: typeof JSZipMod }).default ?? JSZipMod;
    const zip = await JSZip.loadAsync(raw);
    for (const name of Object.keys(zip.files)) {
      if (!/^xl\/worksheets\/sheet\d+\.xml$/.test(name)) continue;
      const file = zip.file(name);
      if (!file) continue;
      const xml = await file.async('string');
      if (xml.includes('<pane')) continue;
      const next = xml.replace(
        /<sheetView([^>]*?)\/>/,
        '<sheetView$1><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A4" sqref="A4"/></sheetView>',
      );
      if (next !== xml) zip.file(name, next);
    }
    return await zip.generateAsync({ type: 'arraybuffer' });
  } catch {
    return raw;
  }
}

/** 导出为 xlsx 文件，保存到 E:\\bei\\exports 并返回路径 */
export async function exportAnalysisExcel(analysis: AnalysisResult): Promise<string> {
  const data = await buildAnalysisExcelBuffer(analysis);
  const blob = new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  return saveExportToDisk(`${sanitizeFileName(analysis.title)}.xlsx`, blob);
}
