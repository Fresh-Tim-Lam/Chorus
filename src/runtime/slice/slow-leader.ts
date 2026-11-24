/**
 * 慢 leader 按需审查（S3-3c 窄支路）：快 leader 判定高影响/歧义/冲突/不可逆/安全/架构/多角色时，
 * 在 worker 前调用一次独立慢 leader，只产出非审批意见（反题/风险/替代/需补证据/建议）。
 *
 * 边界：
 * - 不是审批门：不批准/拒绝任务，不中转，不派 worker；失败默认继续 worker 但结果必须标注失败；
 * - 独立 session：`.chorus/runtime/slow-leader-session.json`，不覆盖 lead/worker session；
 * - 只读单轮；不记录完整 prompt；错误脱敏；输出≤1600 字符（prompt 要求≤400 字）。
 */
import path from 'node:path';
import { type LeadRuntime, type LeadTurnResult } from '../session/dsh-runtime.js'; import { createRuntime } from '../session/create-runtime.js';
import { sanitizeSliceError, type SliceEventError } from './slice-events.js';

export type SlowLeaderStatus = 'skipped' | 'completed' | 'failed';
export const SLOW_LEADER_REVIEW_MAX_CHARS = 1600;
export const SLOW_LEADER_SESSION_RELATIVE = ['.chorus', 'runtime', 'slow-leader-session.json'] as const;

export interface SlowLeaderOutcome {
  status: Exclude<SlowLeaderStatus, 'skipped'>;
  text: string;
  dissent: boolean;
  durationMs: number;
  sessionId?: string;
  error?: SliceEventError;
}

export interface SlowLeaderPromptInput {
  userText: string;
  task: string;
  briefText?: string;
  fastReply?: string;
  /** 快 leader 希望慢 leader 重点审查的问题（可为空）。 */
  slowQuestion?: string;
}

export interface SlowLeaderRunOptions {
  runtime: LeadRuntime;
  prompt: string;
  timeoutMs?: number;
  now?: () => number;
}

export function slowLeaderSessionFile(repoRoot: string): string {
  return path.join(path.resolve(repoRoot), ...SLOW_LEADER_SESSION_RELATIVE);
}

/** 生产默认：独立 DshRuntime + 独立 session 文件（不覆盖 lead/worker session）。 */
export function defaultSlowLeaderFactory(repoRoot: string): LeadRuntime {
  return createRuntime(repoRoot, { sessionFile: slowLeaderSessionFile(repoRoot) });
}

/** 慢 leader prompt：一轮、非审批、只给反题/风险/替代/证据/建议，最后一行给异议标记。 */
export function buildSlowLeaderPrompt(input: SlowLeaderPromptInput): string {
  const brief = (input.briefText ?? '').trim();
  const userText = input.userText.trim();
  const task = input.task.trim();
  const fastReply = (input.fastReply ?? '').trim();
  const question = (input.slowQuestion ?? '').trim();
  return `你是 Chorus 慢 leader（独立单轮审查者，不是审批门，也不执行/不派 worker）。

[用户消息]
${userText === '' ? '（空）' : userText}

[快 leader 整合后的任务]
${task === '' ? '（空）' : task}

[快 leader 的转述/关注问题]
${question === '' ? '（未特别指定；请审查该任务的高风险与替代方案。）' : question}
${fastReply === '' ? '' : `\n快 leader 给用户的说明：${fastReply}`}

[只读工作区简报 | 派发时快照，可能不是最新]
${brief === '' ? '（简报缺失：不要编造工作区事实。）' : brief}

[输出要求]
- 只做一轮、只读；≤400 字中文，结构清晰。
- 只给：关键假设 / 风险与反例 / 替代方案 / 需要补的证据 / 建议。
- 不批准、不拒绝、不要求审批、不中转、不派 worker、不输出路由 JSON。
- 发现实质风险或分歧时直接指出；没有则如实说“暂未发现实质异议”，不要为了显得有用而编造风险。
- 最后一行固定输出：SLOW_REVIEW_DISSENT: yes 或 SLOW_REVIEW_DISSENT: no`;
}

export function clampSlowReview(text: string): string {
  const normalized = String(text ?? '')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return normalized.length <= SLOW_LEADER_REVIEW_MAX_CHARS ? normalized : `${normalized.slice(0, SLOW_LEADER_REVIEW_MAX_CHARS)}…`;
}

/** 解析慢 leader 是否给出实质异议；缺省/无法判断按 false（不伪造异议）。 */
export function parseSlowLeaderDissent(text: string): boolean {
  const source = String(text ?? '');
  const marker = /SLOW_REVIEW_DISSENT\s*[:：=]\s*(yes|no|是|否|有|无)/i.exec(source);
  if (marker) {
    const value = (marker[1] ?? '').toLowerCase();
    return value === 'yes' || value === '是' || value === '有';
  }
  if (/(?:^|\n)\s*(?:结论标记|异议)\s*[:：]?\s*无异议/.test(source)) return false;
  if (/(?:^|\n)\s*(?:结论标记|异议)\s*[:：]?\s*有异议/.test(source)) return true;
  return /有异议/.test(source) && !/无异议/.test(source);
}

/** 慢 leader 失败时结果里明确标注“未完成/失败”，默认继续 worker，不阻断。 */
export function formatSlowLeaderResultNote(outcome: SlowLeaderOutcome): string {
  if (outcome.status === 'failed') {
    const error = outcome.error;
    return `\n\n慢 leader 审查未完成/失败：${error?.category ?? 'error'} · ${error?.message ?? 'unknown error'}（已继续 worker，未阻断；不伪造审查成功）`;
  }
  if (outcome.dissent) {
    return `\n\n慢 leader 异议/风险（非审批，未解决，请用户注意）：\n${outcome.text}`;
  }
  return '';
}

/** 执行一次慢 leader 单轮；任何错误都转成 failed outcome（调用方默认继续 worker）。 */
export async function executeSlowLeaderReview(options: SlowLeaderRunOptions): Promise<SlowLeaderOutcome> {
  const startedAt = options.now ? options.now() : Date.now();
  try {
    const turn: LeadTurnResult = await options.runtime.runLeadTurn(options.prompt, { timeoutMs: options.timeoutMs });
    if (turn.finishReason === 'error') throw new Error(`slow leader finishReason=error: ${turn.finalResponse.slice(0, 300)}`);
    const text = String(turn.finalResponse ?? '').trim();
    if (text === '') throw new Error('slow leader returned empty review');
    return {
      status: 'completed',
      text: clampSlowReview(text),
      dissent: parseSlowLeaderDissent(text),
      durationMs: Math.max(0, (options.now ? options.now() : Date.now()) - startedAt),
      ...(turn.sessionId ? { sessionId: turn.sessionId } : {}),
    };
  } catch (error) {
    return {
      status: 'failed',
      text: '',
      dissent: false,
      durationMs: Math.max(0, (options.now ? options.now() : Date.now()) - startedAt),
      error: sanitizeSliceError(error),
    };
  }
}
