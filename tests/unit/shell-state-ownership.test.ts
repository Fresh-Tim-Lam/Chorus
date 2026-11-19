import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');

describe('UI-30 ShellState ownership', () => {
  it('makes shell/tabs use the single store and keeps tabs out of the view', () => {
    const shell = read('shell/shell.js');
    const tabsView = read('shell/tabs-view.js');
    const agentList = read('shell/agent-list.js');
    expect(shell).toContain('createShellStore');
    expect(shell).toContain('mountTabManager({');
    expect(tabsView).toContain('store.getState');
    expect(tabsView).toContain('store.dispatch');
    expect(tabsView).not.toContain('createTabsState');
    expect(tabsView).not.toContain('mountArchitecturePage(host, { workspace, onOpenAgent');
    expect(agentList).not.toContain('selectedId: \'\'');
    expect(agentList).toContain('selectedId = () =>');
  });
});
