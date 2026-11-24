import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, afterEach } from 'vitest';
import { validateDecisionInput, validateDecisionUpdate } from '../../src/contracts/decision/validation.js';
import { DecisionStore } from '../../src/daemon/decisions/decision-store.js';
import { handleDecisionRoutes } from '../../src/daemon/http/decision-routes.js';
import { buildUpdatePatch, EDIT_FIELDS, hasPatchFields, validateEditDraft, draftFromDecision } from '../../src/desktop/renderer/shell/decisions/edit/decision-edit-model.js';
import { editErrorCopy } from '../../src/desktop/renderer/shell/decisions/decision-page.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel) => readFileSync(path.join(root, rel), 'utf8');
const dirs = [];
const makeRoot = () => { const dir = mkdtempSync(path.join(os.tmpdir(), 'chorus-decision-edit-')); dirs.push(dir); return dir; };
afterEach(() => { while (dirs.length) rmSync(dirs.pop(), { force: true, recursive: true }); });

const baseInput = {
  idempotencyKey: 'k-1',
  title: '原标题',
  summary: '原摘要',
  kind: 'choose',
  blocking: true,
  options: [{ id: 'A', label: '甲', description: '甲说明' }, { id: 'B', label: '乙' }],
  recommendation: { optionId: 'A', why: '甲更好' },
  risk: { level: 'medium', impact: '影响一', reversible: true },
  evidence: [{ label: '设计', path: 'docs/design/brand/x.md', excerpt: '摘录' }],
};

function seed() {
  const repoRoot = makeRoot();
  const store = new DecisionStore({ rootDir: repoRoot, now: () => 1_700_000_000_000 });
  const { decision } = store.create(validateDecisionInput(baseInput, 0).ok ? validateDecisionInput(baseInput, 0).value : baseInput);
  return { repoRoot, store, decision };
}

describe('task-247 validateDecisionUpdate 白名单', () => {
  it('接受可编辑字段并拒绝只读/未知字段', () => {
    expect(validateDecisionUpdate({ actor: 'user', expectedRevision: 1, title: '新标题' })).toMatchObject({ ok: true, value: { expectedRevision: 1, title: '新标题' } });
    for (const field of ['status', 'kind', 'blocking', 'evidence', 'expiresAt', 'defaultAction', 'id', 'revision']) {
      const result = validateDecisionUpdate({ actor: 'user', expectedRevision: 1, title: 'x', [field]: 'y' });
      expect(result.ok, field).toBe(false);
      expect(result.ok === false && result.detail).toContain('field not editable');
    }
  });

  it('校验 revision/长度/空更新/actor/敏感信息', () => {
    expect(validateDecisionUpdate({ expectedRevision: 1 }).ok).toBe(false);
    expect(validateDecisionUpdate({ expectedRevision: 0, title: 'x' }).ok).toBe(false);
    expect(validateDecisionUpdate({ expectedRevision: 1.5, title: 'x' }).ok).toBe(false);
    expect(validateDecisionUpdate({ expectedRevision: 1, title: '   ' }).ok).toBe(false);
    expect(validateDecisionUpdate({ expectedRevision: 1, summary: 'x'.repeat(4001) }).ok).toBe(false);
    expect(validateDecisionUpdate({ expectedRevision: 1, actor: 'agent', title: 'x' }).ok).toBe(false);
    expect(validateDecisionUpdate({ expectedRevision: 1, title: 'sk-abcdefghijklmnop' }).ok).toBe(false);
    expect(validateDecisionUpdate({ expectedRevision: 1, recommendation: null, risk: null })).toMatchObject({ ok: true });
  });
});

describe('task-247 store.update append-only + 乐观锁', () => {
  it('生成新 revision、lastEdit、保留旧行且 status 仍 pending', () => {
    const { store, decision, repoRoot } = seed();
    const result = store.update(decision.id, { expectedRevision: decision.revision, title: '新标题', options: [{ id: 'A', label: '甲改' }, { id: 'B', label: '乙' }] });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.decision.revision).toBe(decision.revision + 1);
    expect(result.decision.status).toBe('pending');
    expect(result.decision.lastEdit).toMatchObject({ actor: 'user', revision: decision.revision + 1 });
    expect(result.decision.lastEdit?.fields).toEqual(expect.arrayContaining(['title', 'options[0].label']));
    expect(result.decision.lastEdit?.fields).toHaveLength(3);
    expect(result.decision.kind).toBe('choose');
    expect(result.decision.blocking).toBe(true);
    expect(result.decision.evidence).toEqual(decision.evidence);
    const lines = readFileSync(path.join(repoRoot, '.chorus', 'decisions.jsonl'), 'utf8').trim().split('\n');
    expect(lines.length).toBe(2);
    expect(JSON.parse(lines[0]!).revision).toBe(1);
    expect(store.get(decision.id)?.title).toBe('新标题');
  });

  it('revision 冲突 / 非 pending / 选项 id 变动 / 推荐不存在都失败且不写盘', () => {
    const { store, decision, repoRoot } = seed();
    expect(store.update(decision.id, { expectedRevision: 99, title: 'x' })).toMatchObject({ ok: false, code: 'revision-conflict' });
    expect(store.update(decision.id, { expectedRevision: decision.revision, options: [{ id: 'A2', label: 'x' }, { id: 'B', label: 'y' }] })).toMatchObject({ ok: false, code: 'invalid-options' });
    expect(store.update(decision.id, { expectedRevision: decision.revision, recommendation: { optionId: 'Z', why: 'x' } })).toMatchObject({ ok: false, code: 'option-not-found' });
    expect(readFileSync(path.join(repoRoot, '.chorus', 'decisions.jsonl'), 'utf8').trim().split('\n').length).toBe(1);
    store.resolve(decision.id, { action: 'choose', optionId: 'A' });
    expect(store.update(decision.id, { expectedRevision: 2, title: 'z' })).toMatchObject({ ok: false, code: 'not-pending' });
  });
});

describe('task-247 PATCH /api/decisions/:id', () => {
  const call = async (repoRoot, method, pathname, body, draining = false) => {
    const request = { on: (event, handler) => { if (event === 'data') handler(Buffer.from(JSON.stringify(body))); if (event === 'end') handler(); return request; } };
    return handleDecisionRoutes({ pathname, method, url: new URL(`http://localhost${pathname}`), request, repoRoot, draining, now: () => Date.now() });
  };

  it('200 成功 / 409 revision / 403 agent / 410 expired / 400 白名单', async () => {
    const { repoRoot, decision } = seed();
    const ok = await call(repoRoot, 'PATCH', `/api/decisions/${decision.id}`, { actor: 'user', expectedRevision: 1, summary: '新摘要' });
    expect(ok?.status).toBe(200);
    expect((ok?.body as { decision: { revision: number; summary: string } }).decision).toMatchObject({ revision: 2, summary: '新摘要' });
    const conflict = await call(repoRoot, 'PATCH', `/api/decisions/${decision.id}`, { actor: 'user', expectedRevision: 1, summary: 'again' });
    expect(conflict?.status).toBe(409);
    expect((conflict?.body as { error: string }).error).toBe('revision-conflict');
    const agent = await call(repoRoot, 'PATCH', `/api/decisions/${decision.id}`, { actor: 'agent', expectedRevision: 2, summary: 'x' });
    expect(agent?.status).toBe(403);
    const readonly = await call(repoRoot, 'PATCH', `/api/decisions/${decision.id}`, { actor: 'user', expectedRevision: 2, status: 'resolved' });
    expect(readonly?.status).toBe(400);
    const draining = await call(repoRoot, 'PATCH', `/api/decisions/${decision.id}`, { actor: 'user', expectedRevision: 2, summary: 'x' }, true);
    expect(draining?.status).toBe(503);
    const missing = await call(repoRoot, 'PATCH', '/api/decisions/D-9999', { actor: 'user', expectedRevision: 1, summary: 'x' });
    expect(missing?.status).toBe(404);
  });

  it('expired 决策 PATCH 返回 410', async () => {
    const repoRoot = makeRoot();
    const store = new DecisionStore({ rootDir: repoRoot, now: () => 1_700_000_000_000 });
    const input = { ...baseInput, expiresAt: 1_700_000_000_100 };
    const created = store.create(validateDecisionInput(input, 0).ok ? validateDecisionInput(input, 0).value : input);
    const late = new DecisionStore({ rootDir: repoRoot, now: () => 1_700_000_000_500 });
    expect(late.get(created.decision.id)?.status).toBe('expired');
    const response = await handleDecisionRoutes({ pathname: `/api/decisions/${created.decision.id}`, method: 'PATCH', url: new URL('http://localhost/api/decisions/x'), request: { on: (event, handler) => { if (event === 'data') handler(Buffer.from(JSON.stringify({ actor: 'user', expectedRevision: 1, summary: 'x' }))); if (event === 'end') handler(); return this; } }, repoRoot, draining: false, now: () => 1_700_000_000_500 });
    expect(response?.status).toBe(410);
  });
});

describe('task-247 renderer 纯逻辑 + 契约接线', () => {
  it('draft → patch 只发 dirty 字段并保留 option id', () => {
    const decision = { revision: 3, title: 'T', summary: 'S', options: [{ id: 'A', label: '甲' }, { id: 'B', label: '乙' }], recommendation: { optionId: 'A', why: 'w' }, risk: { level: 'low', reversible: true } };
    const draft = draftFromDecision(decision);
    expect(hasPatchFields(buildUpdatePatch(decision, draft))).toBe(false);
    draft.summary = 'S2';
    draft.options[1].label = '乙改';
    const patch = buildUpdatePatch(decision, draft);
    expect(patch).toMatchObject({ expectedRevision: 3, summary: 'S2' });
    expect(patch.options?.map((option) => option.id)).toEqual(['A', 'B']);
    draft.riskLevel = '';
    expect(buildUpdatePatch(decision, draft).risk).toBeNull();
    draft.title = '   ';
    expect(validateEditDraft(decision, draft)).toHaveProperty('title');
  });

  it('契约/IPC/渲染层全部接线', () => {
    const protocol = read('src/contracts/decision/protocol.ts');
    expect(protocol).toContain('DecisionUpdateInput');
    expect(protocol).toContain('lastEdit?');
    expect(protocol).toContain('DecisionEvidenceLocator');
    expect(read('src/contracts/decision/update-validation.ts')).toContain('export function validateDecisionUpdate');
    expect(read('src/contracts/decision/validation.ts')).toContain("export { validateDecisionUpdate }");
    expect(read('src/daemon/decisions/decision-store.ts')).toContain('update(id: string, input: DecisionUpdateInput)');
    expect(read('src/daemon/http/decision-routes.ts')).toContain("options.method === 'PATCH'");
    expect(read('src/desktop/control-plane/decisions-aggregate.ts')).toContain('async update(request: unknown)');
    expect(read('src/desktop/control-plane/decisions-ipc.ts')).toContain('DECISIONS_UPDATE_CHANNEL');
    expect(read('src/desktop/control-plane/preload-bridge.ts')).toContain('update: (request: unknown)');
    expect(read('src/desktop/renderer/shell/decisions/decisions-client.js')).toContain('update: (request)');
    const page = read('src/desktop/renderer/shell/decisions/decision-page.js');
    expect(page).toContain('createEditController');
    expect(page).not.toContain('data-decision-edit-open');
    expect(read('src/desktop/renderer/shell/decisions/events/decision-events.js')).toContain('chorus:decision-edited');
    expect(page).toContain('editErrorCopy');
    const form = read('src/desktop/renderer/shell/decisions/edit/decision-edit-form.js');
    expect(form).toContain('data-decision-edit-form');
    expect(form).toContain('选项 id 只读');
    expect(form).not.toContain('data-decision-edit-field="kind"');
    expect(form).not.toContain('data-decision-edit-field="evidence"');
    expect(form).not.toContain('data-decision-edit-field="blocking"');
    expect(EDIT_FIELDS).toEqual(['title', 'summary', 'options', 'recommendation', 'risk']);
  });

  it('编辑错误文案区分冲突/离线/已决策/校验', () => {
    expect(editErrorCopy({ code: 'revision-conflict' })).toContain('其他窗口');
    expect(editErrorCopy({ code: 'workspace-offline', status: 503 })).toContain('离线');
    expect(editErrorCopy({ code: 'not-pending', status: 409 })).toContain('只读');
    expect(editErrorCopy({ status: 410 })).toContain('过期');
    expect(editErrorCopy({ status: 400, detail: 'title must be 1..200 chars' })).toContain('校验失败');
  });
});
