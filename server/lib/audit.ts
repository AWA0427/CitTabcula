import { createHash } from 'node:crypto';

/**
 * 轻量审计哈希链：不引入数据库/区块链，只在进程内存里维护一条可校验的记录链
 *
 * 每条记录的 hash 覆盖 { ts, action, actor, refId, prevHash }，任何一条被改动都会让
 * verifyAuditChain 在该位置报 brokenAt。记录超过上限时淘汰最旧记录，链从现存记录继续。
 */
export interface AuditRecord {
  ts: string;
  action: string;
  actor: string;
  refId: string;
  prevHash: string;
  hash: string;
}

const AUDIT_LOG_LIMIT = 200;
const records: AuditRecord[] = [];
// 发生过淘汰后，现存第一条记录的 prevHash 是已被淘汰记录的 hash，不再要求等于 'genesis'
let trimmed = false;

type AuditDigestInput = Pick<AuditRecord, 'ts' | 'action' | 'actor' | 'refId' | 'prevHash'>;

function digest(input: AuditDigestInput): string {
  return createHash('sha256').update(JSON.stringify(input)).digest('hex');
}

export function appendAudit(entry: { action: string; actor: string; refId: string }): AuditRecord {
  const last = records.length > 0 ? records[records.length - 1] : undefined;
  const prevHash = last ? last.hash : 'genesis';
  const ts = new Date().toISOString();
  const base: AuditDigestInput = { ts, action: entry.action, actor: entry.actor, refId: entry.refId, prevHash };
  const record: AuditRecord = { ...base, hash: digest(base) };
  records.push(record);
  while (records.length > AUDIT_LOG_LIMIT) {
    records.shift();
    trimmed = true;
  }
  return record;
}

export function getAuditLog(): AuditRecord[] {
  return records.slice();
}

export function verifyAuditChain(): { ok: boolean; length: number; brokenAt?: number } {
  const length = records.length;
  for (let i = 0; i < length; i += 1) {
    const record = records[i];
    if (!record) return { ok: false, length, brokenAt: i };
    const expectedPrev = i === 0 ? (trimmed ? record.prevHash : 'genesis') : records[i - 1].hash;
    if (record.prevHash !== expectedPrev) return { ok: false, length, brokenAt: i };
    const expectedHash = digest({
      ts: record.ts,
      action: record.action,
      actor: record.actor,
      refId: record.refId,
      prevHash: record.prevHash,
    });
    if (record.hash !== expectedHash) return { ok: false, length, brokenAt: i };
  }
  return { ok: true, length };
}