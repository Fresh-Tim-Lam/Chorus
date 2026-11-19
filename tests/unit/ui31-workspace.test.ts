import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (file: string): string => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');

describe('UI-31 three views and workspace binding', () => {
  it('opens Agent detail from the Agent list and has no conversation view entry', () => {
    const agentList = read('shell/agent-list.js');
    const contentView = read('shell/content/content-view.js');
    const tabsView = read('shell/tabs-view.js');
    expect(agentList).toContain("kind: 'agent'");
    expect(agentList).not.toContain("kind: 'conversation'");
    expect(contentView).not.toContain('conversation');
    expect(tabsView).not.toContain('onOpenConversation');
  });

  it('adds Architecture workspace list and binds file tabs to the tree workspace', () => {
    const index = read('index.html');
    const shell = read('shell/shell.js');
    expect(index).toContain('data-workspace-list-host');
    expect(index).toContain('data-sidebar-architecture');
    expect(shell).toContain('workspaceListHost');
    expect(shell).toContain("data-workspace-id");
    expect(shell).toContain('refreshFileTreeContext');
    expect(shell).toContain('workspaceId: getState().fileTree.workspaceId');
    expect(shell).toContain("setActivity('architecture')");
    expect(shell).not.toContain('tabs.restoreWorkspace()');
  });
});
