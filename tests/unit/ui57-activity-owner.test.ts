import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { actions, createShellStore } from '../../src/desktop/renderer/shell/state/index.js';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, '..', '..');
const rendererDir = path.join(repoRoot, 'src', 'desktop', 'renderer');
const read = (file) => readFileSync(path.join(rendererDir, file), 'utf8');
const indexHtml = read('index.html');
const shellJs = read('shell/shell.js');
const shellCss = read('shell/shell.css');

const agent = () => ({ kind: 'agent', id: 'agent:lead', agentId: 'lead', workspaceId: 'chorus', title: 'Lead' });
const file = () => ({ kind: 'file', id: 'file:chorus:README.md', workspaceId: 'chorus', path: 'README.md', title: 'README.md' });

function store(options = {}) {
  const shell = createShellStore({ workspaceId: 'chorus', workspaceName: 'Chorus', uiV07: true, uiV09: true, singletonPages: true, ...options });
  shell.dispatch(actions.pageEnable());
  return shell;
}

function withAgent(shell) {
  shell.dispatch(actions.pageTrigger({ intent: 'sidebar-to-page', targetView: agent() }));
  return shell;
}

describe('UI-57 v0.9 Activity/Sidebar ownership', () => {
  it('每个 Activity 有自己的 sidebar owner，切换不改变 MainState', () => {
    const shell = withAgent(store());
    const main = shell.getState().mainState;
    for (const activity of ['data', 'model', 'architecture', 'workspace']) {
      shell.dispatch(actions.activitySelect(activity));
      const state = shell.getState();
      expect(state.activity).toBe(activity);
      expect(state.sidebar.owner).toBe(activity);
      expect(state.mainState).toEqual(main);
    }
  });

  it('同一 Activity 保留自己的 view，切走再回恢复；不把 view 串到其他 Activity', () => {
    const shell = withAgent(store());
    shell.dispatch(actions.sidebarTabSelect('files'));
    shell.dispatch(actions.activitySelect('data'));
    expect(shell.getState().sidebar.view).toEqual({});
    shell.dispatch(actions.activitySelect('workspace'));
    const state = shell.getState();
    expect(state.sidebar.tab).toBe('files');
    expect(state.sidebar.view.tab).toBe('files');
    expect(state.sidebar.owner).toBe('workspace');
  });

  it('Tasks 是合法 sidebar tab，切走再回仍保留', () => {
    const shell = withAgent(store());
    shell.dispatch(actions.sidebarTabSelect('tasks'));
    expect(shell.getState().sidebar.tab).toBe('tasks');
    shell.dispatch(actions.activitySelect('data'));
    shell.dispatch(actions.activitySelect('workspace'));
    expect(shell.getState().sidebar.tab).toBe('tasks');
    expect(shell.getState().sidebar.view.tab).toBe('tasks');
  });

  it('IC/Contract：surface=contract ⇔ activity=intent；previous/returnTo 保存；关闭恢复', () => {
    const shell = withAgent(store());
    shell.dispatch(actions.sidebarTabSelect('files'));
    const before = shell.getState().mainState;
    expect(shell.dispatch(actions.openContract()).status).toBe('opened');
    const contract = shell.getState();
    expect(contract.surface.kind).toBe('contract');
    expect(contract.activity).toBe('intent');
    expect(contract.sidebar.owner).toBe('intent');
    expect(contract.previousActivity).toBe('workspace');
    expect(contract.previousSidebar.view.tab).toBe('files');
    expect(contract.returnTo).toEqual(before);
    expect(shell.dispatch(actions.activitySelect('intent')).status).toBe('contract-open');
    expect(shell.dispatch(actions.closeContract()).status).toBe('closed');
    const restored = shell.getState();
    expect(restored.surface.kind).toBe('pages');
    expect(restored.activity).toBe('workspace');
    expect(restored.sidebar.owner).toBe('workspace');
    expect(restored.sidebar.tab).toBe('files');
    expect(restored.mainState).toEqual(before);
  });

  it('A6：Contract 打开时点其他 Activity 先回 pages，再切目标 Activity，且保留 MainState', () => {
    const shell = withAgent(store());
    const before = shell.getState().mainState;
    shell.dispatch(actions.openContract());
    const result = shell.dispatch(actions.activitySelect('data'));
    expect(result.status).toBe('applied');
    const state = shell.getState();
    expect(state.surface.kind).toBe('pages');
    expect(state.activity).toBe('data');
    expect(state.sidebar.owner).toBe('data');
    expect(state.previousActivity).toBeUndefined();
    expect(state.mainState).toEqual(before);
    expect(state.mainState.page.tabs.map((tab) => tab.id)).toEqual(['agent:lead']);
  });

  it('Contract 从非 workspace Activity 打开，关闭后恢复原 Activity', () => {
    const shell = withAgent(store());
    shell.dispatch(actions.activitySelect('data'));
    shell.dispatch(actions.openContract());
    expect(shell.getState().previousActivity).toBe('data');
    shell.dispatch(actions.closeContract());
    expect(shell.getState().activity).toBe('data');
    expect(shell.getState().sidebar.owner).toBe('data');
  });

  it('Contract 打开时点回非 IC Activity 不是 no-op；点 IC 为 contract-open', () => {
    const shell = withAgent(store());
    shell.dispatch(actions.openContract());
    expect(shell.dispatch(actions.activitySelect('model')).status).toBe('applied');
    expect(shell.getState().surface.kind).toBe('pages');
    expect(shell.getState().activity).toBe('model');
    shell.dispatch(actions.openContract());
    expect(shell.dispatch(actions.activitySelect('intent')).status).toBe('contract-open');
    expect(shell.getState().surface.kind).toBe('contract');
  });
});

describe('UI-57 IC sidebar / toggle removal', () => {
  it('IC 左栏只有契约列表/空态，不出现 Agent/Files 侧栏，不提供新建入口', () => {
    expect(indexHtml).toContain('data-sidebar-intent');
    expect(indexHtml).toContain('data-intent-list');
    expect(indexHtml).toContain('data-testid="sidebar-intent"');
    expect(shellJs).toContain('renderIntentList');
    expect(shellJs).toContain('暂无契约');
    expect(shellCss).toContain('.sidebar-intent-list');
    expect(indexHtml).not.toMatch(/新建契约|新建\s*Intent/i);
  });

  it('真实 app pane tabbar 不再有 main-sidebar-toggle；Activity 顶部展缩入口存在', () => {
    expect(indexHtml).not.toContain('main-sidebar-toggle');
    expect(indexHtml).not.toContain('data-sidebar-toggle');
    expect(shellJs).toContain('mountSidebarToggle');
    expect(shellJs).not.toContain('main-sidebar-toggle');
    expect(shellCss).not.toContain('.main-sidebar-toggle');
    expect(read('shell/sidebar-toggle.js')).toContain("shell.dataset.sidebar = value.collapsed ? 'collapsed' : 'expanded'");
  });

  it('IC surface 按钮仍保留并作为 intent 入口', () => {
    expect(indexHtml).toContain('data-activity="intent"');
    expect(indexHtml).toContain('data-surface-contract');
    expect(indexHtml).toContain('data-testid="activity-contract"');
    expect(shellJs).toContain("intent: '契约侧栏'");
  });
});
