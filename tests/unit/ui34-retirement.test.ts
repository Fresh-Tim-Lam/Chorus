import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { actions, createShellStore, visibleTabs } from '../../src/desktop/renderer/shell/state/index.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');

describe('UI-34 old rules retirement', () => {
  it('does not mount conversation, activity-follow, or workspace-free file tabs', () => {
    const tabsView = read('shell/tabs-view.js');
    const agentList = read('shell/agent-list.js');
    const contentView = read('shell/content/content-view.js');
    const architecture = read('shell/architecture/architecture-page.js');
    expect(tabsView).not.toContain('onModeChange');
    expect(tabsView).not.toContain('restoreWorkspace');
    expect(agentList).not.toContain('conversation');
    expect(contentView).not.toContain('conversation');
    expect(architecture).not.toContain('arch-node-conversation');
    expect(read('shell/shell.js')).toContain('fileTree.workspaceId');
  });

  it('keeps canonical architecture/file identities and old hash redirects', () => {
    const shell = read('shell/shell.js');
    expect(shell).toContain("first === 'architecture'");
    expect(shell).toContain("first === 'files'");
    expect(shell).toContain('LEGACY_RETIRED');
    const store = createShellStore({ workspaceId: 'chorus', workspaceName: 'Chorus' });
    store.dispatch(actions.openView({ kind: 'architecture', workspaceId: 'chorus', title: 'Agent Architecture' }));
    store.dispatch(actions.openView({ kind: 'file', workspaceId: 'chorus', path: 'README.md', title: 'README.md' }));
    const tabs = visibleTabs(store.getState()).map(({ tab }) => tab.id);
    expect(tabs).toEqual(['architecture:chorus', 'file:chorus:README.md']);
  });

  it('keeps the full ShellState invariant surface after retirement', () => {
    const store = createShellStore({ workspaceId: 'chorus', workspaceName: 'Chorus' });
    for (const name of ['README.md', 'AGENTS.md']) store.dispatch(actions.openView({ kind: 'file', workspaceId: 'chorus', path: name, title: name }));
    store.dispatch(actions.splitMove('left', 'file:chorus:AGENTS.md'));
    expect(store.getState().split).toBe(true);
    expect(store.getState().activePane).toBe('right');
    expect(store.dispatch(actions.splitClose()).status).toBe('closed');
    expect(store.getState().split).toBe(false);
    expect(store.getState().activePane).toBe('left');
  });
});
