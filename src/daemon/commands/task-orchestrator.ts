/**
 * D-149 显式角色任务执行器：claim → 角色 runtime 只读单轮 → 结果证据 → complete。
 * 不做自动选人；失败保持 in_progress 并返回可见原因，不伪造 completed。
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { LeadRuntime, LeadTurnResult } from '../../runtime/session/dsh-runtime.js';
import { TaskStore, type StoredTask } from '../../tasks/task-store.js';
import { taskGateHook } from '../pre-read/gate-runtime.js';

export interface TaskRunResult {
  ok: boolean;
  code?: string;
  detail?: string;
  task?: StoredTask;
  evidencePath?: string;
  turn?: LeadTurnResult;
}

export interface TaskRunOptions {
  rootDir: string;
  taskId: string;
  roleId: string;
  runtimeFactory: (roleId: string) => LeadRuntime;
  now?: () => number;
  timeoutMs?: number;
  evidenceDir?: string;
}

function taskPrompt(task: StoredTask, roleId: string): string {
  return `你是 Chorus runtime 角色 ${roleId}，只读单轮执行下面一个任务。
[任务]
${task.title}
[验收]
${task.acceptance ?? '（未给出，请如实说明验收依据不足）'}
[写域]
${(task.writeScopes ?? []).join(', ') || '（无）'}
[输出约束]
最多 6 行、每条不超过 40 字，直接给可核对结果；禁止分析过程、前置说明、Markdown 标题和免责声明。
[硬约束]
不得调用工具或修改文件；信息不足就一行说明不足，不要展开推理。`;
}

export async function runTaskWithRole(options: TaskRunOptions): Promise<TaskRunResult> {
  const rootDir = path.resolve(options.rootDir);
  const now = options.now ?? Date.now;
  const store = new TaskStore({ rootDir, now, gateHook: taskGateHook(rootDir, 'worker') });
  const current = store.get(options.taskId);
  if (!current) return { ok: false, code: 'not-found', detail: `unknown task ${options.taskId}` };
  const claimed = store.claim(options.taskId, options.roleId);
  if (!claimed.ok || !claimed.task) return { ok: false, code: 'claim-rejected', detail: claimed.reason ?? 'claim rejected' };

  const runtime = options.runtimeFactory(options.roleId);
  let turn: LeadTurnResult;
  try {
    turn = await runtime.runLeadTurn(taskPrompt(claimed.task, options.roleId), { timeoutMs: options.timeoutMs });
  } catch (error) {
    return { ok: false, code: 'runtime-failed', detail: error instanceof Error ? error.message.slice(0, 500) : String(error) };
  }
  if (turn.finishReason === 'error' || turn.finishReason === 'max-tokens' || turn.finalResponse.trim() === '') {
    return { ok: false, code: 'incomplete-runtime-result', detail: `finishReason=${turn.finishReason ?? 'unknown'}`, turn };
  }

  const evidencePath = path.posix.join(options.evidenceDir ?? 'artifacts/runtime-tasks', `${options.taskId}.json`);
  const file = path.resolve(rootDir, evidencePath);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify({
    schema: 'chorus/task-run-result/v1', taskId: options.taskId, roleId: options.roleId,
    finalResponse: turn.finalResponse, finishReason: turn.finishReason,
    sessionId: turn.sessionId, at: now(),
  }, null, 2)}\n`, 'utf8');

  const completed = store.complete(options.taskId, options.roleId, [evidencePath]);
  if (!completed.ok || !completed.task) return { ok: false, code: 'complete-rejected', detail: completed.reason ?? 'complete rejected', evidencePath, turn };
  return { ok: true, task: completed.task, evidencePath, turn };
}
