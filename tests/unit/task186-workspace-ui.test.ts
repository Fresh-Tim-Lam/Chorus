import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { activePage, activeTabOf, emptyMainState, normalizePageTab, pageTabId, trigger } from '../../src/desktop/renderer/shell/main-state/index.js';
import { countItems, totalCount, workspaceStripMarkup } from '../../src/desktop/renderer/shell/decisions/workspace-strip.js';
import { registerDecisionsIpc } from '../../src/desktop/control-plane/decisions-ipc.js';
import { DECISIONS_LIST_ALL_CHANNEL, DECISIONS_RESOLVE_CHANNEL } from '../../src/desktop/control-plane/decisions-channels.js';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, '..', '..');
const read = (file) => readFileSync(path.join(repoRoot, file), 'utf8');
const sidebar = read('src/desktop/renderer/shell/decisions/decisions-sidebar.js');
const page = read('src/desktop/renderer/shell/decisions/decision-page.js') + read('src/desktop/renderer/shell/decisions/edit/decision-composer.js') + read('src/desktop/renderer/shell/decisions/edit/decision-edit.js');
const client = read('src/desktop/renderer/shell/decisions/decisions-client.js');
const strip = read('src/desktop/renderer/shell/decisions/workspace-strip.js');
const css = read('src/desktop/renderer/ui/../shell/shell.css');
const preload = read('src/desktop/preload.ts');
const preloadBridge = read('src/desktop/control-plane/preload-bridge.ts');
const main = read('src/desktop/main.ts');

const workspaces = [
  { workspaceKey: 'chorus', workspaceId: 'chorus', workspaceName: 'Chorus', daemonStatus: 'online', readable: true },
  { workspaceKey: 'research-lab', workspaceId: 'research-lab', workspaceName: 'research-lab', daemonStatus: 'offline', readable: true },
  { workspaceKey: 'gone', workspaceId: 'gone', workspaceName: 'Gone Workspace', daemonStatus: 'unreadable', readable: false },
  { workspaceKey: 'dup#one', workspaceId: 'dup', workspaceName: 'Dup One', daemonStatus: 'conflict', readable: true },
];
const items = [
  { workspaceKey: 'chorus', workspaceId: 'chorus', workspaceName: 'Chorus', workspaceOnline: true, decision: { id: 'D-0001', blocking: true, status: 'pending' } },
  { workspaceKey: 'chorus', workspaceId: 'chorus', workspaceName: 'Chorus', workspaceOnline: true, decision: { id: 'D-0002', blocking: false, status: 'pending' } },
  { workspaceKey: 'research-lab', workspaceId: 'research-lab', workspaceName: 'research-lab', workspaceOnline: false, decision: { id: 'D-0001', blocking: true, status: 'pending' } },
  { workspaceKey: 'research-lab', workspaceId: 'research-lab', workspaceName: 'research-lab', workspaceOnline: false, decision: { id: 'D-0003', blocking: false, status: 'resolved' } },
];

describe('task-186 UI-65 工作区条 / 跨区 tab / IPC', () => {
  it('工作区条列出全部名字、真实两轴计数、active 与 selected 分离、unreadable 计数 —', () => {
    expect(countItems(items, 'chorus', 'blocking')).toBe(1);
    expect(countItems(items, 'research-lab', 'all')).toBe(1);
    expect(totalCount(items, 'all')).toBe(3);
    expect(totalCount(items, 'resolved')).toBe(1);
    const markup = workspaceStripMarkup({ workspaces, items, filter: 'all', selectedKey: 'research-lab', activeWorkspaceId: 'chorus' });
    expect(markup).toContain('role="toolbar"');
    expect(markup).toContain('aria-orientation="horizontal"');
    expect(markup).toContain('aria-label="工作区筛选"');
    expect(markup).toContain('Chorus');
    expect(markup).toContain('research-lab');
    expect(markup).toContain('Gone Workspace');
    expect(markup).toContain('Dup One');
    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain('decision-workspace-active');
    expect(markup).toContain('aria-disabled="true"');
    expect(markup).toContain('>—<');
    expect(markup).toContain('data-status="offline"');
    expect(markup).toContain('data-status="unreadable"');
    expect(markup).toContain('data-status="conflict"');
    expect(markup).toContain('全部工作区，3 条');
    expect((markup.match(/tabindex="0"/g) ?? []).length).toBe(1);
    expect(markup).toContain('title="research-lab"');
    expect(markup).not.toContain('当前工作区单项');
  });

  it('工作区条与状态筛选正交；CSS 横向不换行 + 全局 10px 品牌滚动条 + 长名 ellipsis', () => {
    const blockingMarkup = workspaceStripMarkup({ workspaces, items, filter: 'blocking', selectedKey: 'all', activeWorkspaceId: 'chorus' });
    expect(blockingMarkup).toContain('全部工作区，2 条');
    expect(blockingMarkup).toContain('aria-label="research-lab，离线，1 条"');
    expect(css).toContain('.sidebar-decision-workspaces');
    expect(css).toContain('flex-wrap: nowrap');
    expect(css).toContain('flex: 0 0 auto');
    expect(css).toContain('min-height: 43px');
    expect(css).toContain('overflow-x: auto');
    expect(css).not.toContain('height: 8px');
    expect(css).toContain('text-overflow: ellipsis');
    expect(css).toContain('max-width: 190px');
    expect(strip).toContain('data-decision-workspaces');
    expect(strip).toContain('data-wheel-x');
  });

  it('同一 D id 不同 workspace 生成不同 tab id 且同一 DecisionPage 多 tabs 不碰撞', () => {
    const first = normalizePageTab({ type: 'decision', workspaceId: 'chorus', decisionId: 'D-0001' }, 'chorus');
    const second = normalizePageTab({ type: 'decision', workspaceId: 'research-lab', decisionId: 'D-0001' }, 'chorus');
    expect(first?.id).toBe(pageTabId.decision('chorus', 'D-0001'));
    expect(second?.id).toBe(pageTabId.decision('research-lab', 'D-0001'));
    expect(first?.id).not.toBe(second?.id);
    const opened = trigger(emptyMainState(), { targetView: { type: 'decision', workspaceId: 'chorus', decisionId: 'D-0001' } }, { singletonPages: true });
    const secondTab = trigger(opened.state, { targetView: { type: 'decision', workspaceId: 'research-lab', decisionId: 'D-0001' } }, { singletonPages: true });
    expect(activePage(secondTab.state).tabs.map((tab) => tab.id)).toEqual([first?.id, second?.id]);
    expect(activeTabOf(activePage(secondTab.state)).workspaceId).toBe('research-lab');
  });

  it('Dual 中 DecisionPage 同时容纳不同 workspace 的同 D id tab', () => {
    const first = trigger(emptyMainState(), { targetView: { type: 'decision', workspaceId: 'chorus', decisionId: 'D-0001' } }, { singletonPages: true });
    expect(activePage(first.state).tabs[0]?.id).toBe(pageTabId.decision('chorus', 'D-0001'));
    const dual = trigger(first.state, { targetView: { type: 'agent', agentId: 'lead' } }, { singletonPages: true, canFitDual: true });
    expect(dual.state.kind).toBe('dual');
    const second = trigger(dual.state, { targetView: { type: 'decision', workspaceId: 'research-lab', decisionId: 'D-0001' }, sourceSide: 'left' }, { singletonPages: true });
    const decisionPage = second.state.kind === 'dual' ? second.state.left : activePage(second.state);
    expect(decisionPage.tabs.map((tab) => tab.id)).toEqual([pageTabId.decision('chorus', 'D-0001'), pageTabId.decision('research-lab', 'D-0001')]);
    expect(activeTabOf(decisionPage).workspaceId).toBe('research-lab');
  });

  it('renderer 只经 preload 决策桥；DecisionPage 带 workspace/offline；不直接读写 JSONL/API decisions', () => {
    expect(sidebar).toContain('decisionsClient.listAll');
    expect(sidebar).toContain('workspaceStripMarkup');
    expect(sidebar).toContain('data-decision-workspace');
    expect(sidebar).toContain('statsUnavailable');
    expect(sidebar).not.toContain('api.getDecisions');
    expect(page).toContain('decisionsClient.listAll');
    expect(page).toContain('decisionsClient.resolve');
    expect(page).toContain('workspaceId: tab.workspaceId');
    expect(page).toContain('decision-compose-offline');
    expect(page).not.toContain('api.resolveDecision');
    expect(client).not.toContain('fetch(');
    expect(client).not.toContain('readFile');
    expect(preload).toContain('createChorusBridge');
    expect(preloadBridge).toContain('ipcRenderer.invoke');
    expect(preloadBridge).toContain('DECISIONS_LIST_ALL_CHANNEL');
    expect(main).toContain('installDecisionsControlPlane');
  });

  it('IPC 只注册 listAll/resolve 两频道并转发', async () => {
    const handlers = new Map();
    let resolvedPayload = null;
    registerDecisionsIpc({
      ipcMain: { handle: (channel, listener) => handlers.set(channel, listener) },
      aggregator: {
        listAll: async () => ({ items: [], workspaces: [], activeWorkspaceId: 'chorus' }),
        resolve: async (payload) => { resolvedPayload = payload; return { ok: false, code: 'workspace-offline', status: 503, detail: 'offline' }; },
      },
    });
    expect(handlers.get(DECISIONS_LIST_ALL_CHANNEL)).toBeTypeOf('function');
    expect(handlers.get(DECISIONS_RESOLVE_CHANNEL)).toBeTypeOf('function');
    expect(await handlers.get(DECISIONS_LIST_ALL_CHANNEL)({})).toMatchObject({ activeWorkspaceId: 'chorus' });
    expect(await handlers.get(DECISIONS_RESOLVE_CHANNEL)({}, { workspaceId: 'chorus', decisionId: 'D-0001', action: 'approve' })).toMatchObject({ ok: false, code: 'workspace-offline' });
    expect(resolvedPayload).toMatchObject({ workspaceId: 'chorus', decisionId: 'D-0001' });
  });
});
