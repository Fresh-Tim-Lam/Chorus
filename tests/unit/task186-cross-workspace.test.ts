import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { DecisionStore } from '../../src/daemon/decisions/decision-store.js';
import { DecisionsAggregator, type WorkspaceDaemonProbe } from '../../src/desktop/control-plane/decisions-aggregate.js';
import { loadWorkspaceRegistry, type WorkspaceRegistrySnapshot } from '../../src/desktop/control-plane/workspace-registry.js';

const roots: string[] = [];
function tempRoot(prefix = 'chorus-ws-'): string {
  const root = mkdtempSync(path.join(tmpdir(), prefix));
  roots.push(root);
  return root;
}
function makeWorkspace(id: string, name: string, decisionCount = 1, blocking = true): string {
  const root = tempRoot();
  mkdirSync(path.join(root, '.chorus'), { recursive: true });
  writeFileSync(path.join(root, '.chorus', 'workspace.json'), JSON.stringify({ schema: 'chorus/workspace/v1', id, name, root: '.' }));
  const store = new DecisionStore({ rootDir: root, now: () => 1_000 });
  for (let index = 0; index < decisionCount; index += 1) {
    store.create({ idempotencyKey: `${id}-${index}`, title: `${name} decision ${index}`, summary: 'fixture', kind: 'choose', blocking: index === 0 ? blocking : false, options: [{ id: 'A', label: 'A' }] });
  }
  return root;
}
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

function snapshot(workspaces: Array<{ id: string; name: string; root: string }>, activeId = workspaces[0]?.id ?? ''): WorkspaceRegistrySnapshot {
  return { schema: 'chorus/workspaces/v1', activeId, workspaces, warnings: [] };
}
const offline = async (): Promise<WorkspaceDaemonProbe | null> => null;
function online(root: string, url = 'http://127.0.0.1:9999'): () => Promise<WorkspaceDaemonProbe | null> {
  return async () => ({ healthy: true, url });
}

describe('task-186 UI-65 registry + 跨工作区 aggregation', () => {
  it('registry 自动登记当前工作区、去重 root，env 夹具参与枚举但不落盘', () => {
    const appDataDir = tempRoot('chorus-appdata-');
    const first = { id: 'chorus', name: 'Chorus', root: makeWorkspace('chorus', 'Chorus') };
    const second = { id: 'research', name: 'Research', root: makeWorkspace('research', 'Research') };
    const loaded = loadWorkspaceRegistry({ appDataDir, current: first, env: { CHORUS_WORKSPACES: JSON.stringify([second, { ...second, id: 'dup' }]) } });
    expect(loaded.activeId).toBe('chorus');
    expect(loaded.workspaces.map((entry) => entry.id)).toEqual(['chorus', 'research']);
    expect(loaded.warnings.join(' ')).toContain('重复 root');
    const persisted = loadWorkspaceRegistry({ appDataDir, current: first, env: {} });
    expect(persisted.workspaces.map((entry) => entry.id)).toEqual(['chorus']);
  });

  it('按 (workspaceId,id) 合并；真实计数；offline 可看；unreadable 计数 null；坏行 skip', async () => {
    const first = makeWorkspace('chorus', 'Chorus', 3, true);
    const second = makeWorkspace('research', 'Research', 2, false);
    const missing = path.join(tempRoot('chorus-missing-'), 'gone');
    const third = makeWorkspace('unreadable', 'Unreadable');
    rmSync(path.join(third, '.chorus', 'decisions.jsonl'), { force: true });
    mkdirSync(path.join(third, '.chorus', 'decisions.jsonl'), { recursive: true });
    const aggregator = new DecisionsAggregator(snapshot([
      { id: 'chorus', name: 'Chorus', root: first },
      { id: 'research', name: 'Research', root: second },
      { id: 'missing', name: 'Missing', root: missing },
      { id: 'unreadable', name: 'Unreadable', root: third },
    ]), { detectDaemon: async (root) => (root === first ? { healthy: true, url: 'http://127.0.0.1:5178' } : null) });
    const result = await aggregator.listAll();
    expect(result.activeWorkspaceId).toBe('chorus');
    expect(result.items).toHaveLength(5);
    expect(result.workspaces.find((entry) => entry.workspaceId === 'chorus')).toMatchObject({ pending: 3, blocking: 1, online: true, daemonStatus: 'online' });
    expect(result.workspaces.find((entry) => entry.workspaceId === 'research')).toMatchObject({ pending: 2, blocking: 0, online: false, daemonStatus: 'offline' });
    expect(result.workspaces.find((entry) => entry.rootLabel === 'gone')).toMatchObject({ daemonStatus: 'unreadable', pending: null, readable: false });
    expect(result.workspaces.find((entry) => entry.workspaceId === 'unreadable')).toMatchObject({ daemonStatus: 'unreadable', pending: null });
    expect(result.unreadable).toBe(2);
    expect(result.items.some((item) => item.workspaceId === 'research' && item.workspaceOnline === false)).toBe(true);
    expect(result.items.every((item) => item.decision.id.startsWith('D-'))).toBe(true);
    expect(result.skippedLines).toBe(0);
  });

  it('重复 workspaceId 标 conflict，不合并、不产生 items', async () => {
    const first = makeWorkspace('dup', 'Dup One');
    const second = makeWorkspace('dup', 'Dup Two');
    const aggregator = new DecisionsAggregator(snapshot([{ id: 'dup', name: 'Dup One', root: first }, { id: 'dup', name: 'Dup Two', root: second }]), { detectDaemon: offline });
    const result = await aggregator.listAll();
    expect(result.items).toHaveLength(0);
    expect(result.workspaces.every((entry) => entry.conflict && entry.daemonStatus === 'conflict' && entry.pending === null)).toBe(true);
    expect(result.conflicts).toBe(2);
  });

  it('坏行计入 skippedLines/degraded，不白屏', async () => {
    const root = makeWorkspace('chorus', 'Chorus', 1);
    writeFileSync(path.join(root, '.chorus', 'decisions.jsonl'), `${JSON.stringify({ bad: true })}\n{}\nnot-json\n`, { flag: 'a' });
    const result = await new DecisionsAggregator(snapshot([{ id: 'chorus', name: 'Chorus', root }]), { detectDaemon: offline }).listAll();
    expect(result.skippedLines).toBe(3);
    expect(result.workspaces[0]).toMatchObject({ pending: 1, degraded: true });
  });

  it('resolve 只路由所属 online daemon，离线不 fetch；错误码/409 透传', async () => {
    const root = makeWorkspace('chorus', 'Chorus', 1);
    const calls: Array<{ url: string; body: unknown }> = [];
    const response = { ok: true, status: 200, json: async () => ({ decision: { ...new DecisionStore({ rootDir: root }).get('D-0001'), status: 'resolved', revision: 2 } }) };
    const fetchImpl = (async (url: string, init: RequestInit) => { calls.push({ url: String(url), body: JSON.parse(String(init.body)) }); return response; }) as unknown as typeof fetch;
    const aggregator = new DecisionsAggregator(snapshot([{ id: 'chorus', name: 'Chorus', root }]), { detectDaemon: online(root), fetchImpl });
    const resolved = await aggregator.resolve({ workspaceId: 'chorus', decisionId: 'D-0001', action: 'approve' });
    expect(resolved.ok).toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe('http://127.0.0.1:9999/api/decisions/D-0001/resolve');
    expect(calls[0]?.body).toMatchObject({ action: 'approve', actor: 'user' });

    const offlineCalls: unknown[] = [];
    const offlineAggregator = new DecisionsAggregator(snapshot([{ id: 'chorus', name: 'Chorus', root }]), { detectDaemon: offline, fetchImpl: (async () => { offlineCalls.push(1); return response; }) as unknown as typeof fetch });
    const blocked = await offlineAggregator.resolve({ workspaceId: 'chorus', decisionId: 'D-0001', action: 'approve' });
    expect(blocked).toMatchObject({ ok: false, code: 'workspace-offline', status: 503 });
    expect(offlineCalls).toHaveLength(0);

    const conflictAggregator = new DecisionsAggregator(snapshot([{ id: 'dup', name: 'Dup One', root: makeWorkspace('dup', 'One') }, { id: 'dup', name: 'Dup Two', root: makeWorkspace('dup', 'Two') }]), { detectDaemon: online(root) });
    expect(await conflictAggregator.resolve({ workspaceId: 'dup', decisionId: 'D-0001', action: 'approve' })).toMatchObject({ ok: false, code: 'workspace-conflict' });
    expect(await aggregator.resolve({ workspaceId: 'chorus', decisionId: 'D-0001', action: 'nope' })).toMatchObject({ ok: false, code: 'invalid-request', status: 400 });
  });

  it('resolve 透传 daemon 409/410 与 fetch 掉线', async () => {
    const root = makeWorkspace('chorus', 'Chorus', 1);
    const upstream = async (status: number, error: string) => new DecisionsAggregator(snapshot([{ id: 'chorus', name: 'Chorus', root }]), { detectDaemon: online(root), fetchImpl: (async () => ({ ok: false, status, json: async () => ({ error, detail: 'daemon says no' }) })) as unknown as typeof fetch }).resolve({ workspaceId: 'chorus', decisionId: 'D-0001', action: 'approve' });
    expect(await upstream(409, 'not-pending')).toMatchObject({ ok: false, code: 'not-pending', status: 409 });
    expect(await upstream(410, 'expired')).toMatchObject({ ok: false, code: 'expired', status: 410 });
    const dropped = new DecisionsAggregator(snapshot([{ id: 'chorus', name: 'Chorus', root }]), { detectDaemon: online(root), fetchImpl: (async () => { throw new Error('ECONNREFUSED'); }) as unknown as typeof fetch }).resolve({ workspaceId: 'chorus', decisionId: 'D-0001', action: 'approve' });
    expect(await dropped).toMatchObject({ ok: false, code: 'workspace-offline' });
  });
});
