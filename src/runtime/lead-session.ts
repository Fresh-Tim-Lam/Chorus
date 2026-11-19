/**
 * Lead session 持久化与 resume（S3-3b-2）。
 *
 * 目标：daemon/壳重启后上下文不丢。每次成功单轮后把 SDK sessionId 写入
 * `.chorus/runtime/lead-session.json`（sessionId/updatedAt/dshHome）；下一轮先尝试
 * `harness.resumeSession(savedId)` + `session.run(prompt)`：
 * - 成功：`resumed=true, resumeReason=null`（真实恢复，不伪造上下文）；
 * - resume 失败：fallback 新 session（`harness.run`），记录 `resumed=false` + 脱敏后的 reason；
 * - 无已保存 session / harness 不支持 resume：直接新 session，reason 如实标注。
 *
 * 超时仍由调用方的单轮 timeout 控制；timeout 不 fallback（避免一次派发跑两倍预算）。
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DshRuntimeError } from './runtime-errors.js';

export const LEAD_SESSION_SCHEMA = 'chorus/lead-session/v1';

export interface LeadSessionRecord {
  schema: typeof LEAD_SESSION_SCHEMA;
  sessionId: string;
  updatedAt: string;
  dshHome: string;
}

export interface HarnessTurnResult {
  finalResponse?: unknown;
  finishReason?: unknown;
  sessionId?: unknown;
  events?: unknown[];
  notifications?: unknown[];
}

export interface HarnessSessionLike {
  run(prompt: string): Promise<HarnessTurnResult>;
}

/** SDK harness 的最小结构（DeepSeekHarness 满足）；resumeSession 可选，fake 可只实现 run。 */
export interface ResumableHarness {
  run(prompt: string): Promise<HarnessTurnResult>;
  resumeSession?(sessionId: string): Promise<HarnessSessionLike>;
  close(): Promise<void>;
}

export interface LeadTurnRunResult {
  finalResponse: string;
  finishReason: string | null;
  sessionId: string;
  events: number;
  notifications: number;
  resumed: boolean;
  resumeReason: string | null;
}

export function leadSessionFile(repoRoot: string): string {
  return path.join(path.resolve(repoRoot), '.chorus', 'runtime', 'lead-session.json');
}

/** S3-3c：按显式文件路径读写 session（worker 用独立 worker-session.json，不覆盖 lead-session.json）。 */
export function readLeadSessionAt(file: string): LeadSessionRecord | null {
  try {
    const value: unknown = JSON.parse(readFileSync(path.resolve(file), 'utf8'));
    if (typeof value !== 'object' || value === null) return null;
    const record = value as Partial<LeadSessionRecord>;
    if (record.schema !== LEAD_SESSION_SCHEMA || typeof record.sessionId !== 'string' || record.sessionId.trim() === '') return null;
    return {
      schema: LEAD_SESSION_SCHEMA,
      sessionId: record.sessionId,
      updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : '',
      dshHome: typeof record.dshHome === 'string' ? record.dshHome : '',
    };
  } catch {
    return null;
  }
}

/** 容错读取已保存 session；坏文件/空 id 视为无 session（不抛错）。 */
export function readLeadSession(repoRoot: string): LeadSessionRecord | null {
  return readLeadSessionAt(leadSessionFile(repoRoot));
}

/** 原子写入指定 session 文件（tmp + rename）；失败不阻塞命令完成。 */
export function writeLeadSessionAt(file: string, record: { sessionId: string; dshHome: string; now?: () => number }): void {
  const target = path.resolve(file);
  try {
    mkdirSync(path.dirname(target), { recursive: true });
    const payload: LeadSessionRecord = {
      schema: LEAD_SESSION_SCHEMA,
      sessionId: record.sessionId,
      updatedAt: new Date(record.now ? record.now() : Date.now()).toISOString(),
      dshHome: record.dshHome,
    };
    const temporary = `${target}.${process.pid}.tmp`;
    writeFileSync(temporary, `${JSON.stringify(payload, null, 2)}\n`);
    renameSync(temporary, target);
  } catch {
    /* session 持久化失败不伪造成功；下一轮会按无 session fallback，需在证据里如实呈现 */
  }
}

/** 原子写入 lead-session.json（tmp + rename）；失败不阻塞命令完成。 */
export function writeLeadSession(repoRoot: string, record: { sessionId: string; dshHome: string; now?: () => number }): void {
  writeLeadSessionAt(leadSessionFile(repoRoot), record);
}

export function hasLeadSession(repoRoot: string): boolean {
  return existsSync(leadSessionFile(repoRoot)) && readLeadSession(repoRoot) !== null;
}

function runWithTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new DshRuntimeError('timeout', `${label} timeout after ${timeoutMs}ms`)), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  }) as Promise<T>;
}

/**
 * 在已启动的 harness 上执行一轮：有 savedSessionId 时先 resume 再 run，失败 fallback 新 session。
 * 返回结构化结果（含 resumed/resumeReason），不写 session 文件（由调用方统一落盘）。
 */
export async function runLeadTurnOnHarness(options: {
  harness: ResumableHarness;
  prompt: string;
  savedSessionId: string | null;
  timeoutMs: number;
  redact: (text: string) => string;
}): Promise<LeadTurnRunResult> {
  const { harness, prompt, savedSessionId, timeoutMs, redact } = options;
  let raw: HarnessTurnResult;
  let resumed = false;
  let resumeReason: string | null = savedSessionId ? 'resume-not-attempted' : 'no-saved-session';
  if (savedSessionId && typeof harness.resumeSession === 'function') {
    try {
      const session = await runWithTimeout(harness.resumeSession(savedSessionId), timeoutMs, 'resume session');
      raw = await runWithTimeout(session.run(prompt), timeoutMs, 'lead turn');
      resumed = true;
      resumeReason = null;
    } catch (error) {
      if (error instanceof DshRuntimeError) throw error; // timeout/内部错误不 fallback，避免重复执行
      resumeReason = redact(`resume-failed: ${String((error as { message?: unknown })?.message ?? error)}`).slice(0, 1000);
      raw = await runWithTimeout(harness.run(prompt), timeoutMs, 'lead turn (fallback)');
    }
  } else {
    if (savedSessionId) resumeReason = 'harness-no-resume-support';
    raw = await runWithTimeout(harness.run(prompt), timeoutMs, 'lead turn');
  }
  return {
    finalResponse: typeof raw.finalResponse === 'string' ? raw.finalResponse : String(raw.finalResponse ?? ''),
    finishReason: typeof raw.finishReason === 'string' ? raw.finishReason : null,
    sessionId: typeof raw.sessionId === 'string' ? raw.sessionId : savedSessionId ?? '',
    events: Array.isArray(raw.events) ? raw.events.length : 0,
    notifications: Array.isArray(raw.notifications) ? raw.notifications.length : 0,
    resumed,
    resumeReason,
  };
}
