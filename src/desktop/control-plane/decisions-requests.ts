/** decisions IPC 请求解析：把 renderer payload 变成强类型 resolve/update 请求（纯函数）。 */
import { validateDecisionUpdate } from '../../contracts/decision/validation.js';
import type { ResolveRequest, UpdateRequest } from './decisions-aggregate.js';

export function parseUpdateRequest(value: unknown): { ok: true; value: UpdateRequest } | { ok: false; detail: string } {
  if (typeof value !== 'object' || value === null) return { ok: false, detail: 'payload must be an object' };
  const input = value as Record<string, unknown>;
  if (typeof input.workspaceId !== 'string' || input.workspaceId.trim() === '') return { ok: false, detail: 'workspaceId required' };
  if (typeof input.decisionId !== 'string' || input.decisionId.trim() === '') return { ok: false, detail: 'decisionId required' };
  // validateDecisionUpdate 只接受编辑字段；路由键先剔除，避免被白名单判为非法。
  const { workspaceId: _workspaceId, decisionId: _decisionId, ...patchInput } = input;
  const patch = validateDecisionUpdate(patchInput);
  if (!patch.ok) return { ok: false, detail: patch.detail };
  return { ok: true, value: { workspaceId: input.workspaceId.trim(), decisionId: input.decisionId.trim(), ...patch.value } };
}

export function parseResolveRequest(value: unknown): { ok: true; value: ResolveRequest } | { ok: false; detail: string } {
  if (typeof value !== 'object' || value === null) return { ok: false, detail: 'payload must be an object' };
  const input = value as Record<string, unknown>;
  if (typeof input.workspaceId !== 'string' || input.workspaceId.trim() === '') return { ok: false, detail: 'workspaceId required' };
  if (typeof input.decisionId !== 'string' || input.decisionId.trim() === '') return { ok: false, detail: 'decisionId required' };
  if (!['approve', 'reject', 'choose', 'request_changes'].includes(String(input.action))) return { ok: false, detail: 'invalid action' };
  if (input.optionId !== undefined && typeof input.optionId !== 'string') return { ok: false, detail: 'optionId must be string' };
  if (input.note !== undefined && typeof input.note !== 'string') return { ok: false, detail: 'note must be string' };
  return { ok: true, value: { workspaceId: input.workspaceId.trim(), decisionId: input.decisionId.trim(), action: input.action as ResolveRequest['action'], ...(typeof input.optionId === 'string' ? { optionId: input.optionId } : {}), ...(typeof input.note === 'string' ? { note: input.note } : {}) } };
}
