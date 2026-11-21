import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { actions, createShellStore } from '../../src/desktop/renderer/shell/state/index.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');

describe('UI-32 explicit activity and dual-mode sidebar', () => {
  it('has accessible activity/sidebar/workspace-list controls and focus handling', () => {
    const index = read('index.html');
    const shell = read('shell/shell.js');
    const tabsView = read('shell/tabs-view.js');
    expect(index).toContain('aria-controls="workspace-sidebar-tabs"');
    expect(index).toContain('aria-controls="workspace-list-host"');
    expect(index).toContain('data-workspace-list-host');
    expect(index).toContain('aria-labelledby="sidebar-tab-agent"');
    expect(shell).toContain('focusActiveSidebar');
    expect(shell).toContain('workspace-row${current}${active}');
    expect(shell).toContain("setActivity('architecture')");
    expect(shell).not.toContain('tabs.restoreWorkspace()');
    expect(tabsView).toContain('EMPTY_ARCHITECTURE_TEXT');
  });

  it('keeps activity explicit and preserves tabs/sidebar when switching modes', () => {
    const shell = createShellStore({ workspaceId: 'chorus', workspaceName: 'Chorus' });
    shell.dispatch(actions.openView({ kind: 'architecture', workspaceId: 'chorus', title: 'Agent Architecture' }));
    expect(shell.getState().activity).toBe('workspace');
    expect(shell.getState().regions.A.tabs).toHaveLength(1);
    shell.dispatch(actions.sidebarToggle());
    expect(shell.getState().sidebar.collapsed).toBe(true);
    shell.dispatch(actions.activitySelect('architecture'));
    expect(shell.getState().activity).toBe('architecture');
    expect(shell.getState().sidebar.collapsed).toBe(true);
    expect(shell.getState().regions.A.tabs).toHaveLength(1);
    shell.dispatch(actions.sidebarToggle());
    expect(shell.getState().sidebar.collapsed).toBe(false);
  });

  it('keeps architecture sidebar visible while expanded and collapses only manually', () => {
    const css = read('shell/shell.css');
    const toggle = read('shell/sidebar-toggle.js');
    expect(css).toContain('grid-template-columns: 48px 260px minmax(0, 1fr);');
    expect(css).toContain('grid-template-columns: 48px 0 minmax(0, 1fr);');
    expect(toggle).toContain("shell.dataset.sidebar = value.collapsed ? 'collapsed' : 'expanded'");
    const store = createShellStore({ workspaceId: 'chorus', workspaceName: 'Chorus' });
    store.dispatch(actions.activitySelect('architecture'));
    store.dispatch(actions.openView({ kind: 'architecture', workspaceId: 'chorus', title: 'Agent Architecture' }));
    expect(store.getState().activity).toBe('architecture');
    expect(store.getState().sidebar.collapsed).toBe(false);
    expect(store.getState().workspaceList).toHaveLength(1);
    store.dispatch(actions.sidebarToggle());
    expect(store.getState().sidebar.collapsed).toBe(true);
    store.dispatch(actions.activitySelect('workspace'));
    expect(store.getState().sidebar.collapsed).toBe(true);
  });
});
