import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildRoleContextPacket, buildTeamContextPacket, inferMemoryCard } from '../../src/runtime/session/context-packet.js';

const repoRoot = path.join(process.cwd());
/**
 * T-0077 / D-273: buildRoleContextPacket reads the card BODY, so it must not point at the live
 * `team/memory/` cards — any ordinary memory write would then turn R1 red on unrelated commits.
 * The stable fixture (task-89 + T-MEM-1) is the only input for that assertion.
 */
const fixtureRoot = path.join(repoRoot, 'tests', 'fixtures', 'context-packet');

describe('D-179 role context packet', () => {
  it('resolves the real manifest memoryCard path without reading the card body', () => {
    // Contract under test: manifest → memoryCard mapping. This does not read card contents,
    // so it stays green no matter how the live memory card is rewritten.
    expect(inferMemoryCard(repoRoot, 'dev-reviewer')).toBe('team/memory/dev-reviewer.md');
    expect(inferMemoryCard(repoRoot, 'no-such-role')).toBe('team/memory/no-such-role.md');
  });

  it('injects the DSH memory card with verify-first disclaimer', () => {
    const memoryCardPath = inferMemoryCard(fixtureRoot, 'dev-reviewer');
    expect(memoryCardPath).toBe('team/memory/dev-reviewer.md');
    const packet = buildRoleContextPacket({ repoRoot: fixtureRoot, memoryCardPath, taskId: 'T-MEM-1' });
    expect(packet.text).toContain('记忆卡：dev-reviewer');
    expect(packet.text).toContain('先验证再采信');
    expect(packet.text).toContain('task-89');
    expect(packet.text).toContain('T-MEM-1');
    // the plan/decisions tail snippets come from the fixture too (no live todo/ read).
    expect(packet.text).toContain('FIXTURE-PLAN-01');
    expect(packet.text).toContain('FIXTURE-DEC-01');
    expect(packet.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(packet.sources).toContain(memoryCardPath);
  });

  it('is byte-stable across repeated builds (no live memory/todo dependency)', () => {
    const build = () => buildRoleContextPacket({
      repoRoot: fixtureRoot,
      memoryCardPath: 'team/memory/dev-reviewer.md',
      taskId: 'T-MEM-1',
    });
    expect(build().sha256).toBe(build().sha256);
  });

  it('builds a team-wide memory packet covering all 12 roles', () => {
    const packet = buildTeamContextPacket({ repoRoot, activeRoleId: 'dev-implementer', taskId: 'T-TEAM' });
    for (const role of ['lead', 'dev-implementer', 'dev-reviewer', 'docs-curator', 'todo-curator', 'slow-leader', 'design-lead', 'visual-designer', 'markdown-porter', 'team-architect', 'product-architect', 'open-source-researcher']) {
      expect(packet.text).toContain(`### ${role}`);
    }
    expect(packet.text).toContain('当前执行角色');
    expect(packet.text).toContain('[VERBATIM]');
    expect(packet.sources).toHaveLength(12);
    expect(packet.sha256).toMatch(/^[0-9a-f]{64}$/);
  });
});
