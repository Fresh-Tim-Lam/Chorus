import { describe, expect, it } from 'vitest';
import { findAgent, groupAgents, loadRuntimeAgentCatalog } from '../../src/desktop/renderer/shell/agent-catalog.js';

const ids = ['lead', 'docs-curator', 'dev-implementer', 'dev-reviewer', 'design-lead', 'visual-designer', 'todo-curator', 'slow-leader', 'markdown-porter', 'team-architect', 'product-architect', 'open-source-researcher'];
const api = { getTeam: async () => ({ taskTeams: [{ id: 'chorus-dev', name: 'chorus-dev', status: 'active', members: ids }] }) };

describe('D-185 runtime agent catalog', () => {
  it('uses the active task team roster instead of the declared catalog', async () => {
    const agents = await loadRuntimeAgentCatalog(api as never, { id: 'chorus', name: 'Chorus' });
    expect(agents).toHaveLength(14);
    const groups = groupAgents(agents, 'Chorus', { currentWorkspaceId: 'chorus' });
    const sharedGroup = groups.find((group) => group.id === 'shared');
    const workspaceGroup = groups.find((group) => group.id === 'workspace');
    expect(sharedGroup?.items.map((agent) => agent.id)).toEqual(['lead', 'slow-leader']);
    expect(workspaceGroup?.title).toBe('当前工作区 · Chorus');
    expect(workspaceGroup?.items).toHaveLength(12);
    expect(findAgent('open-source-researcher')?.source).toBe('runtime');
  });
});
