import type { Claim, CriticIssue, RepairAttempt, SourceDoc } from '../../shared/types';
import { callChatJSON, type LLMConfig } from './llm';
import { REPAIR_SYSTEM, repairUserPrompt } from './prompts';
import { formatNumber, locateQuote, numberAppearsInText, parseNumber } from './text';

/**
 * 证据修复回路（Repair Loop）
 *
 * 目标：让「抽取错误 → 系统发现 → 回原文重新找 → 自动修正」成为真实机制。
 * - 只修 status !== 'verified' 的主张，优先处理质疑官点名（critics.claimId）的条目；
 * - 每条主张最多修 1 轮，单次 run 最多 3 条；
 * - 修复不是让模型「再说一遍」，新值必须过本地确定性校验：
 *     1) locateQuote(source, quote) 能找到原文；
 *     2) numberAppearsInText(value, quote) 数值确实出现在引文中；
 *     3) 且与原值不同，才算 fixed；
 * - 整段 try/catch：修复失败绝不影响分析主流程。
 */

const MAX_REPAIR_TARGETS = 3;
const MAX_SOURCE_EXCERPT = 6000;
const SEVERITY_RANK: Record<CriticIssue['severity'], number> = { high: 0, medium: 1, low: 2 };

function now(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

export interface RepairLoopOptions {
  claims: Claim[];
  critics: CriticIssue[];
  source: SourceDoc;
  config: LLMConfig;
  /** 每次尝试（无论成功失败）都会回调，供 SSE 实时推送 */
  onAttempt?: (attempt: RepairAttempt) => void;
}

export interface RepairLoopResult {
  repairs: RepairAttempt[];
  /** 已按原文修正的主张 id，调用方据此重建证据并更新 status */
  fixedClaimIds: string[];
}

interface ReextractedClaim {
  value: number;
  displayValue: string;
  quote: string;
  metric: string;
}

/** 挑选修复目标：未通过校验的主张，优先被质疑官点名、严重度高的，最多 3 条 */
export function pickRepairTargets(claims: Claim[], critics: CriticIssue[]): Array<{ claim: Claim; critique: string }> {
  const blocked = claims.filter((claim) => claim.status !== 'verified');
  if (blocked.length === 0) return [];

  const linked = new Map<string, CriticIssue>();
  for (const issue of critics) {
    if (!issue.claimId) continue;
    const existing = linked.get(issue.claimId);
    if (!existing || SEVERITY_RANK[issue.severity] < SEVERITY_RANK[existing.severity]) {
      linked.set(issue.claimId, issue);
    }
  }

  const linkedFirst = blocked
    .filter((claim) => linked.has(claim.id))
    .sort((a, b) => SEVERITY_RANK[linked.get(a.id)!.severity] - SEVERITY_RANK[linked.get(b.id)!.severity]);
  const rest = blocked.filter((claim) => !linked.has(claim.id));

  return [...linkedFirst, ...rest].slice(0, MAX_REPAIR_TARGETS).map((claim) => ({
    claim,
    critique: linked.get(claim.id)?.note || claim.criticNote || '未通过确定性数值校验',
  }));
}

/** 原文过长时截取包含当前引用（或指标名）的一段窗口，避免整篇塞进 prompt */
function buildSourceExcerpt(content: string, claim: Claim): string {
  if (content.length <= MAX_SOURCE_EXCERPT) return content;
  let anchor = -1;
  if (claim.quote) {
    const located = locateQuote(content, claim.quote);
    if (located) anchor = located.start;
    else anchor = content.indexOf(claim.quote);
  }
  if (anchor < 0 && claim.metric) anchor = content.indexOf(claim.metric);
  if (anchor < 0) anchor = 0;
  const start = Math.max(0, Math.min(anchor - Math.floor(MAX_SOURCE_EXCERPT / 4), content.length - MAX_SOURCE_EXCERPT));
  return content.slice(start, start + MAX_SOURCE_EXCERPT);
}

/** 清洗模型返回的重抽取结果；结构不合法返回 null */
function parseReextracted(payload: unknown): ReextractedClaim | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  const record = payload as Record<string, unknown>;

  let value: number | null = null;
  if (typeof record.value === 'number' && Number.isFinite(record.value)) {
    value = record.value;
  } else if (typeof record.value === 'string') {
    value = parseNumber(record.value);
  }
  if (value === null) return null;

  const quote = typeof record.quote === 'string' ? record.quote.trim().slice(0, 600) : '';
  if (!quote) return null;

  return {
    value,
    displayValue: typeof record.displayValue === 'string' ? record.displayValue.trim().slice(0, 60) : '',
    quote,
    metric: typeof record.metric === 'string' ? record.metric.trim().slice(0, 40) : '',
  };
}

/**
 * 对单条主张做一次「回原文重抽取 + 确定性校验 + 修正」
 * 注意：这里只改 claim 的值；status 与 evidence 由调用方用 buildEvidenceForClaim 统一重建
 */
async function repairOne(params: {
  claim: Claim;
  critique: string;
  source: SourceDoc;
  config: LLMConfig;
  id: string;
}): Promise<{ attempt: RepairAttempt; fixed: boolean }> {
  const { claim, critique, source, config, id } = params;
  const startedAt = now();
  const before = claim.displayValue;
  let after = '';
  let foundAt: RepairAttempt['foundAt'];
  let fixed = false;

  try {
    const payload = await callChatJSON<unknown>(config, {
      system: REPAIR_SYSTEM,
      user: repairUserPrompt({
        sourceName: source.name,
        sourceExcerpt: buildSourceExcerpt(source.content, claim),
        claim: { metric: claim.metric, displayValue: claim.displayValue, quote: claim.quote },
        critique,
      }),
    });
    const parsed = parseReextracted(payload);
    if (parsed) {
      const location = locateQuote(source.content, parsed.quote);
      if (location) {
        foundAt = { docId: source.id, start: location.start, end: location.end };
        const valueInQuote = numberAppearsInText(parsed.value, location.quote);
        const valueChanged = claim.value === null || parsed.value !== claim.value;
        if (valueInQuote && valueChanged) {
          const displayValue =
            parsed.displayValue || `${formatNumber(parsed.value, 2)}${claim.unit ? ` ${claim.unit}` : ''}`;
          claim.value = parsed.value;
          claim.displayValue = displayValue;
          claim.quote = location.quote;
          if (parsed.metric) claim.metric = parsed.metric;
          claim.text = `${claim.metric}：${claim.displayValue}`;
          after = displayValue;
          fixed = true;
        } else {
          // 校验不过：模型给的引用或数值对不上，保留原值，after 记录模型声称的新值供人工参考
          after = parsed.displayValue || formatNumber(parsed.value, 2);
        }
      }
    }
  } catch {
    // 单条修复失败（模型超时 / 非 JSON 等）：记为 failed，不影响其它主张与主流程
    fixed = false;
  }

  return {
    attempt: {
      id,
      claimId: claim.id,
      round: 1,
      before,
      after,
      action: 'reextract',
      outcome: fixed ? 'fixed' : 'failed',
      ...(foundAt ? { foundAt } : {}),
      durationMs: Math.max(1, Math.round(now() - startedAt)),
    },
    fixed,
  };
}

export async function runRepairLoop(options: RepairLoopOptions): Promise<RepairLoopResult> {
  const repairs: RepairAttempt[] = [];
  const fixedClaimIds: string[] = [];

  try {
    const targets = pickRepairTargets(options.claims, options.critics);
    for (let index = 0; index < targets.length; index += 1) {
      const { claim, critique } = targets[index];
      const { attempt, fixed } = await repairOne({
        claim,
        critique,
        source: options.source,
        config: options.config,
        id: `repair-${index + 1}`,
      });
      repairs.push(attempt);
      if (fixed) fixedClaimIds.push(claim.id);
      try {
        options.onAttempt?.(attempt);
      } catch {
        // 回调（SSE 写入）异常不影响修复流程
      }
    }
  } catch {
    // 整段兜底：修复回路任何意外都不允许影响分析主流程
  }

  return { repairs, fixedClaimIds };
}