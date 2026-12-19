import type { AnalysisResult } from '@shared/types';
import { saveExportToDisk } from './saveExport';

const CLAIM_STATUS: Record<string, string> = {
  verified: '已核验',
  partial: '待核实',
  unsupported: '无依据',
  conflict: '冲突',
};

const CRITIC_SEVERITY: Record<string, string> = { high: '高', medium: '中', low: '低' };

function sanitizeFileName(name: string): string {
  return (name || '分析结果').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 80);
}

/** 把一次分析导出为 Excel（xlsx）工作簿：摘要 / 证据链主张 / 证据明细 / KPI / 质疑官 */
export async function exportAnalysisExcel(analysis: AnalysisResult): Promise<string> {
  // 动态加载：xlsx 体积较大，只在真正导出时下载，避免拖慢首屏
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();
  const claimMetrics = new Map(analysis.claims.map((claim) => [claim.id, claim.metric]));

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet([
      { 项目: '标题', 值: analysis.title },
      { 项目: '副标题', 值: analysis.subtitle ?? '' },
      { 项目: '生成时间', 值: analysis.createdAt },
      { 项目: '来源', 值: analysis.sources.map((s) => s.name).join('、') },
      { 项目: '主张数', 值: String(analysis.claims.length) },
      { 项目: '引用覆盖率', 值: `${analysis.safety.citationCoverage.toFixed(1)}%` },
      { 项目: '被拦截', 值: String(analysis.safety.blockedClaims) },
      { 项目: '可信度', 值: analysis.credibility ? `${analysis.credibility.score}/100` : '' },
    ]),
    '摘要',
  );

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      analysis.claims.map((claim, index) => ({
        序号: index + 1,
        指标: claim.metric,
        主张: claim.text,
        数值: claim.value ?? '',
        展示值: claim.displayValue,
        单位: claim.unit ?? '',
        状态: CLAIM_STATUS[claim.status] ?? claim.status,
        分类: claim.category ?? '',
        原文引用: claim.quote,
        公式: claim.formula ?? '',
        质疑备注: claim.criticNote ?? '',
      })),
    ),
    '证据链主张',
  );

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      analysis.evidence.map((item, index) => ({
        序号: index + 1,
        对应指标: claimMetrics.get(item.claimId) ?? item.claimId,
        来源: item.sourceName,
        原文引用: item.quote,
        位置: item.locator,
        方式: item.method,
        公式: item.formula ?? '',
        置信度: item.confidence,
        已核验: item.verified ? '是' : '否',
        备注: item.note ?? '',
      })),
    ),
    '证据明细',
  );

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(
      analysis.kpis.map((kpi) => ({
        指标: kpi.label,
        数值: kpi.value,
        单位: kpi.unit ?? '',
        趋势: kpi.trend,
        变化: kpi.change ?? '',
        说明: kpi.description,
      })),
    ),
    'KPI',
  );

  const critics = analysis.critics ?? [];
  if (critics.length > 0) {
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(
        critics.map((critic) => ({
          严重度: CRITIC_SEVERITY[critic.severity] ?? critic.severity,
          类型: critic.type,
          关联指标: critic.claimId ? (claimMetrics.get(critic.claimId) ?? critic.claimId) : '',
          置信度: critic.confidence,
          质疑: critic.note,
        })),
      ),
      '质疑官',
    );
  }

  const data = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  const blob = new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  return saveExportToDisk(`${sanitizeFileName(analysis.title)}.xlsx`, blob);
}
