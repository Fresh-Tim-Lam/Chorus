import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { declaredAgentCatalog, groupAgents } from '../../src/desktop/renderer/shell/agent-catalog.js';
import { buildVisibleRows } from '../../src/desktop/renderer/ui/files-model.js';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, '..', '..');
const read = (file) => readFileSync(path.join(repoRoot, 'src', 'desktop', 'renderer', file), 'utf8');
const shellJs = read('shell/shell.js');
const agentListJs = read('shell/agent-list.js');
const agentCatalogJs = read('shell/agent-catalog.js');
const filesTreeJs = read('ui/files-tree.js');
const shellCss = read('shell/shell.css');

describe('task-156 文件树根行 / Agent workspace 分组 / folder 图标', () => {
  it('文件树 hideRoot 只隐藏根展示行，子级深度从 0 开始', () => {
    const root = { name: 'Chorus', path: '', type: 'dir' };
    const children = new Map([['', [
      { name: 'src', path: 'src', type: 'dir' },
      { name: 'README.md', path: 'README.md', type: 'file' },
    ]]]);
    const normal = buildVisibleRows(children, new Set(['']), root);
    expect(normal[0].path).toBe('');
    expect(normal[1]).toMatchObject({ path: 'src', depth: 1 });
    const hidden = buildVisibleRows(children, new Set(['']), root, { hideRoot: true });
    expect(hidden.some((row) => row.path === '')).toBe(false);
    expect(hidden[0]).toMatchObject({ path: 'src', depth: 0 });
    expect(hidden.map((row) => row.path)).toEqual(['src', 'README.md']);
    expect(shellJs).toContain('hideRoot: true');
    expect(filesTreeJs).toContain('{ hideRoot }');
    expect(filesTreeJs).toContain("'file-tree-root'");
    expect(filesTreeJs).toContain('aria-level');
  });

  it('groupAgents 按 workspaceId 分组，atlas-agent 只在 Atlas 组', () => {
    const agents = declaredAgentCatalog({ id: 'chorus', name: 'Chorus' });
    const groups = groupAgents(agents, 'Chorus', {
      currentWorkspaceId: 'chorus',
      workspaceList: [{ id: 'chorus', name: 'Chorus' }, { id: 'atlas', name: 'Atlas' }],
    });
    expect(groups.map((group) => group.id)).toEqual(['shared', 'workspace', 'atlas']);
    const shared = groups.find((group) => group.id === 'shared');
    expect(shared.items.map((agent) => agent.id)).toEqual(['lead', 'slow-leader']);
    const current = groups.find((group) => group.id === 'workspace');
    expect(current.title).toContain('Chorus');
    expect(current.items.map((agent) => agent.id)).toEqual(['workspace-agent', 'worker-1']);
    expect(current.items.some((agent) => agent.id === 'atlas-agent')).toBe(false);
    const atlas = groups.find((group) => group.id === 'atlas');
    expect(atlas.workspaceId).toBe('atlas');
    expect(atlas.title).toContain('Atlas');
    expect(atlas.items.map((agent) => agent.id)).toEqual(['atlas-agent']);
    expect(agentCatalogJs).toContain('agent.workspaceId');
  });

  it('无显式 workspace 名称时仍按 workspaceId 分到 Atlas 组', () => {
    const agents = declaredAgentCatalog({ id: 'chorus', name: 'Chorus' });
    const groups = groupAgents(agents, 'Chorus');
    expect(groups.find((group) => group.id === 'atlas')?.items.map((agent) => agent.id)).toEqual(['atlas-agent']);
    expect(groups.find((group) => group.id === 'workspace')?.items.some((agent) => agent.id === 'atlas-agent')).toBe(false);
  });

  it('agent-group-toggle 使用 folder/folder-open 图标，保留 aria-expanded 与折叠逻辑', () => {
    expect(agentListJs).toContain("icon(collapsed ? 'folder' : 'folder-open', 16)");
    expect(agentListJs).not.toContain('›');
    expect(agentListJs).not.toContain('⌄');
    expect(agentListJs).toContain('aria-expanded="${!collapsed}"');
    expect(agentListJs).toContain("state.collapsed.has(group.id)");
    expect(agentListJs).toContain("data-agent-group-toggle=\"${CSS.escape(id)}\"]`)?.focus");
    expect(shellCss).toContain('.agent-group-folder');
    expect(shellCss).not.toContain('.agent-group-chevron');
  });
});
