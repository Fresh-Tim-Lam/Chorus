import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { validateDecisionInput } from '../../src/contracts/decision/validation.js';
import { DecisionStore } from '../../src/daemon/decisions/decision-store.js';
import { DecisionsAggregator, type WorkspaceDaemonProbe } from '../../src/desktop/control-plane/decisions-aggregate.js';
import type { WorkspaceRegistrySnapshot } from '../../src/desktop/control-plane/workspace-registry.js';
import {
  amendAvailability,
  amendErrorCopy,
  buildAmendRequest,
  confirmMessage,
  draftFromDecision,
  effectiveExecution,
  validateAmendDraft,
} from '../../src/desktop/renderer/shell/decisions/amend/decision-amend-model.js';
import { amendFormMarkup } from '../../src/desktop/renderer/shell/decisions/amend/decision-amend-form.js';
import { renderDecisionDetail } from '../../src/desktop/renderer/decisions-view.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel: string) => readFileSync(path.join(repoRoot, rel), 'utf8');
const roots: string[] = [];
const tempRoot = () => { const root = mkdtempSync(path.join(tmpdir(), 'task256-ui-')); roots.push(root); return root; };
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

const resolved = {
  schema: 'chorus/decision/v1', id: 'D-0001', idempotencyKey: 'k', title: 't', summary: '原摘要',
  kind: 'choose', blocking: false, revision: 2, status: 'resolved', createdAt: 1, updatedAt: 2,
  options: [{ id: 'A', label: '甲' }, { id: 'B', label: '乙' }],
  resolution: { action: 'choose', optionId: 'A', note: '原备注', actor: 'user', at: 2, revision: 2 },
  executionState: 'not_landed', execution: { state: 'not_landed', source: 'resolve-default', changedAt: 2 },
};

function makeWorkspace(id: string, url?: string): string {
  const root = tempRoot();
  mkdirSync(path.join(root, '.chorus'), { recursive: true });
  writeFileSync(path.join(root, '.chorus', 'workspace.json'), JSON.stringify({ schema: 'chorus/workspace/v1', id, name: id, root: '.' }));
  const store = new DecisionStore({ rootDir: root, now: () => 1_000 });
  const input = validateDecisionInput({ idempotencyKey: `${id}-k`, title: 't', summary: 's', kind: 'choose', blocking: false, options: [{ id: 'A', label: '甲' }, { id: 'B', label: '乙' }] }, 0);
  if (!input.ok) throw new Error(input.detail);
  const created = store.create(input.value).decision;
  store.resolve(created.id, { action: 'choose', optionId: 'A' });
  return root;
}

const registry = (workspaces: Array<{ id: string; root: string }>, activeId: string): WorkspaceRegistrySnapshot => ({
  schema: 'chorus/workspaces/v1', activeId, workspaces: workspaces.map((entry) => ({ ...entry, name: entry.id })), warnings: [],
});
const probe = (root: string, url: string) => async (candidate: string): Promise<WorkspaceDaemonProbe | null> => candidate === root ? { healthy: true, url } : null;

describe('T1/T2/T3/T4/T5/T6 更正按钮可见性矩阵', () => {
  const ctx = { workspaceId: 'chorus', activeWorkspaceId: 'chorus', online: true };
  it('pending 不显示；not_landed 显示可写；in_progress 可写且强确认；landed 隐藏并提示 supersede', () => {
    expect(amendAvailability({ ...resolved, status: 'pending' }, ctx)).toMatchObject({ visible: false, supersede: false });
    const notLanded = amendAvailability(resolved, ctx);
    expect(notLanded).toMatchObject({ visible: true, disabled: false, strongConfirm: false, state: 'not_landed' });
    const started = amendAvailability({ ...resolved, executionState: 'in_progress', execution: { state: 'in_progress', source: 'task-signal', changedAt: 3 } }, ctx);
    expect(started).toMatchObject({ visible: true, disabled: false, strongConfirm: true });
    const landed = amendAvailability({ ...resolved, executionState: 'landed', execution: { state: 'landed', source: 'execution-evidence', changedAt: 4, landedAt: 4 } }, ctx);
    expect(landed).toMatchObject({ visible: false, supersede: true });
    expect(landed.reason).toContain('supersede');
  });

  it('离线与跨工作区禁用只读，legacy-default 默认 not_landed 且可更正', () => {
    const offline = amendAvailability(resolved, { ...ctx, online: false });
    expect(offline).toMatchObject({ visible: true, disabled: true });
    expect(offline.reason).toContain('离线');
    const cross = amendAvailability(resolved, { ...ctx, workspaceId: 'research' });
    expect(cross).toMatchObject({ visible: true, disabled: true });
    expect(cross.reason).toContain('跨工作区只读');
    const legacy = { ...resolved, executionState: undefined, execution: undefined };
    expect(effectiveExecution(legacy)).toMatchObject({ state: 'not_landed', source: 'legacy-default', legacy: true });
    expect(amendAvailability(legacy, ctx)).toMatchObject({ visible: true, disabled: false, legacy: true });
  });

  it('表单预填当前拍板；选项/自由填写变更进入白名单请求，摘要只读不写入，confirm 只在显式确认后发送', () => {
    const draft = draftFromDecision(resolved);
    expect(draft).toEqual({ option: 'A', note: '原备注', summary: '原摘要' });
    expect(validateAmendDraft(resolved, draft)).toEqual({});
    const before = buildAmendRequest(resolved, draft, { workspaceId: 'chorus', confirmed: false });
    expect(before).toMatchObject({ expectedRevision: 2, action: 'choose', optionId: 'A' });
    expect(before).not.toHaveProperty('confirm');
    expect(before).not.toHaveProperty('note');
    expect(before).not.toHaveProperty('summary');
    const changed = { ...draft, option: 'B', note: '新备注', summary: '新摘要' };
    expect(buildAmendRequest(resolved, changed, { confirmed: true })).toMatchObject({ action: 'choose', optionId: 'B', confirm: 'affects-execution' });
    expect(buildAmendRequest(resolved, changed, { confirmed: true })).not.toHaveProperty('summary');
    expect(buildAmendRequest(resolved, changed, { confirmed: false })).not.toHaveProperty('confirm');
  });

  it('二次确认文案含返工风险；in_progress 额外强提示；错误文案区分离线/跨区/落地', () => {
    const draft = { ...draftFromDecision(resolved), option: 'B' };
    const normal = confirmMessage(resolved, draft, amendAvailability(resolved, ctx));
    expect(normal).toContain('revision 2 → 3');
    expect(normal).toContain('通知团队按新结果重新执行');
    const started = { ...resolved, executionState: 'in_progress', execution: { state: 'in_progress', source: 'task-signal', changedAt: 3 } };
    expect(confirmMessage(started, draft, amendAvailability(started, ctx))).toContain('团队可能已开始执行，旧工作可能返工');
    expect(amendErrorCopy({ code: 'workspace-offline', status: 503 })).toContain('离线');
    expect(amendErrorCopy({ code: 'cross-workspace-readonly' })).toContain('跨工作区');
    expect(amendErrorCopy({ code: 'already-landed' })).toContain('落地');
  });

  it('T8/T16 表单 markup：legacy/强确认提示、取消按钮、aria 与键盘 token', () => {
    const html = amendFormMarkup(resolved, { ...amendAvailability(resolved, ctx), legacy: true, strongConfirm: true, reason: '' });
    expect(html).toContain('data-amend-form');
    expect(html).toContain('data-amend-option');
    expect(html).toContain('data-amend-note');
    expect(html).toContain('data-amend-summary-readonly');
    expect(html).toContain('data-amend-confirm');
    expect(html).toContain('确认更正并通知团队');
    expect(html).toContain('data-amend-cancel');
    expect(html).toContain('data-amend-legacy');
    expect(html).toContain('团队可能已开始执行，旧工作可能返工');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('Ctrl/Cmd+Enter 提交；Esc 取消');
    const disabled = amendFormMarkup(resolved, amendAvailability(resolved, { ...ctx, online: false }));
    expect(disabled).toContain('disabled aria-disabled="true"');
    expect(disabled).toContain('工作区离线，可查看不可更正');
  });

  it('ann-mwt42n3z：更正模式保留详情，局部表单与动作区复用 composer 位置', () => {
    const page = read('src/desktop/renderer/shell/decisions/decision-page.js');
    expect(page).not.toContain('data-decision-edit-open');
    expect(page).toContain('const detailSlot = amendMode ?');
    expect(page).toContain('amendMode ? `${detailMarkup}${amendFormMarkup(decision, amendState)}`');
    const form = read('src/desktop/renderer/shell/decisions/amend/decision-amend-form.js');
    expect(form).toContain('class="decision-composer decision-amend-form"');
    expect(form).toContain('class="decision-compose-actions decision-amend-actions"');
    expect(form).toContain("form.dataset.confirming = 'true'");
    const css = read('src/desktop/renderer/shell/shell.css');
    expect(css).toContain('[data-confirming="true"] .decision-amend-actions');
    const html = amendFormMarkup(resolved, amendAvailability(resolved, ctx));
    expect(html).toContain('data-amend-form');
    expect(html).toContain('data-amend-submit');
    expect(html).toContain('data-amend-cancel');
    expect(html).toContain('data-amend-confirm');
  });
});

describe('T5/T6/T9 控制面：在线代理、离线只读、跨区只读', () => {
  it('T6 跨工作区 amend 403 且完全不发 IPC 写请求', async () => {
    const first = makeWorkspace('chorus');
    const second = makeWorkspace('research');
    let fetched = 0;
    const aggregator = new DecisionsAggregator(registry([{ id: 'chorus', root: first }, { id: 'research', root: second }], 'chorus'), {
      detectDaemon: probe(second, 'http://127.0.0.1:9998'), fetchImpl: (async () => { fetched += 1; throw new Error('should not fetch'); }) as never,
    });
    const result = await aggregator.amend({ workspaceId: 'research', decisionId: 'D-0001', expectedRevision: 2, action: 'approve', confirm: 'affects-execution' });
    expect(result).toMatchObject({ ok: false, code: 'cross-workspace-readonly', status: 403 });
    expect(fetched).toBe(0);
  });

  it('T5 离线 503 不写文件、不伪造成功', async () => {
    const root = makeWorkspace('chorus');
    const before = readFileSync(path.join(root, '.chorus', 'decisions.jsonl'), 'utf8');
    const aggregator = new DecisionsAggregator(registry([{ id: 'chorus', root }], 'chorus'), { detectDaemon: async () => null });
    const result = await aggregator.amend({ workspaceId: 'chorus', decisionId: 'D-0001', expectedRevision: 2, action: 'approve', confirm: 'affects-execution' });
    expect(result).toMatchObject({ ok: false, code: 'workspace-offline', status: 503 });
    expect(readFileSync(path.join(root, '.chorus', 'decisions.jsonl'), 'utf8')).toBe(before);
  });

  it('T9 在线代理 POST /:id/amend，剥离 routing 键并注入 actor=user', async () => {
    const root = makeWorkspace('chorus');
    let captured: { url?: string; init?: RequestInit } = {};
    const fetchImpl = (async (url: string, init: RequestInit) => {
      captured = { url, init };
      return { ok: true, status: 200, json: async () => ({ decision: { ...resolved, revision: 3, status: 'resolved' } }) } as Response;
    }) as never;
    const aggregator = new DecisionsAggregator(registry([{ id: 'chorus', root }], 'chorus'), { detectDaemon: probe(root, 'http://127.0.0.1:9997'), fetchImpl });
    const result = await aggregator.amend({ workspaceId: 'chorus', decisionId: 'D-0001', expectedRevision: 2, action: 'choose', optionId: 'B', confirm: 'affects-execution' });
    expect(result.ok).toBe(true);
    expect(captured.url).toBe('http://127.0.0.1:9997/api/decisions/D-0001/amend');
    const body = JSON.parse(String(captured.init?.body));
    expect(body).toMatchObject({ action: 'choose', optionId: 'B', confirm: 'affects-execution', actor: 'user', expectedRevision: 2 });
    expect(body).not.toHaveProperty('workspaceId');
    expect(body).not.toHaveProperty('decisionId');
  });
});

describe('T8/T16 渲染层/IPC 接线与取消零写入', () => {
  it('全链路接线：channel/IPC/preload/client/page 均含 amend 与 decision.amended', () => {
    expect(read('src/desktop/control-plane/decisions-channels.ts')).toContain("'chorus:decisions:amend'");
    expect(read('src/desktop/control-plane/decisions-ipc.ts')).toContain('DECISIONS_AMEND_CHANNEL');
    expect(read('src/desktop/control-plane/preload-bridge.ts')).toContain('amend: (request: unknown)');
    expect(read('src/desktop/renderer/shell/decisions/decisions-client.js')).toContain('amend: (request)');
    const page = read('src/desktop/renderer/shell/decisions/decision-page.js');
    expect(read('src/desktop/renderer/shell/decisions/events/decision-events.js')).toContain('chorus:decision-amended');
    expect(read('src/desktop/renderer/shell/decisions/events/decision-events.js')).toContain('requiresReexecution: true');
    expect(page).toContain('data-decision-amend-open');
    expect(page).toContain('data-amend-confirm-accept');
    expect(page).toContain('data-amend-confirm-cancel');
    expect(page).toContain('data-amend-cancel');
    expect(read('src/desktop/renderer/shell/decisions/amend/decision-amend-form.js')).toContain('Ctrl/Cmd+Enter 提交；Esc 取消');
    expect(page).toContain('event.key === \'Escape\'');
    expect(page).toContain('aria-busy');
    expect(read('src/desktop/renderer/shell/decisions/amend/decision-amend-model.js')).toContain('amendErrorCopy');
    expect(read('.chorus/metrics/README.md')).toContain('decision.amended');
  });

  it('T8 取消路径只做本地状态回归，不调用 amend、不发事件', () => {
    const controller = read('src/desktop/renderer/shell/decisions/amend/decision-amend.js');
    expect(controller).toContain('已取消更正，未写入任何内容，也未通知团队');
    expect(controller).toContain('cancelConfirm');
    expect(controller).toContain("confirming = false");
    const handler = controller.slice(controller.indexOf('const cancel = ()'), controller.indexOf('const requestConfirm'));
    expect(handler).not.toContain('amend(');
    expect(handler).not.toContain('dispatchEvent');
    const page = read('src/desktop/renderer/shell/decisions/decision-page.js');
    expect(page).toContain('amend.cancel()');
    expect(page).toContain('amend.cancelConfirm()');
  });

  it('更正入口放在用户拍板结果之后，不再放详情头部', () => {
    const html = renderDecisionDetail(resolved, {
      actions: false,
      showOptions: false,
      workspaceId: 'chorus',
      editSlot: '<div data-testid="amend-slot">更正拍板</div>',
    });
    const resolution = html.indexOf('class="decision-resolution"');
    const slot = html.indexOf('data-testid="amend-slot"');
    const header = html.indexOf('class="decision-detail__head"');
    expect(resolution).toBeGreaterThan(-1);
    expect(slot).toBeGreaterThan(resolution);
    expect(header).toBeLessThan(resolution);
  });
});
