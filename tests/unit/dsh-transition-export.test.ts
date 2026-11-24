import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, '..', '..');
const BUNDLE = path.join(repoRoot, 'docs', 'migration', 'dsh-transition-2026-11-18');

const modulePromise = import('../../scripts/export-dsh-transition.mjs');

const roots: string[] = [];
function newFixtureRepo(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-migration-'));
  roots.push(root);
  mkdirSync(path.join(root, '.chorus', 'tasks'), { recursive: true });
  mkdirSync(path.join(root, '.chorus', 'metrics'), { recursive: true });
  mkdirSync(path.join(root, 'team', 'memory'), { recursive: true });
  writeFileSync(
    path.join(root, '.chorus', 'workspace.json'),
    JSON.stringify(
      {
        schema: 'chorus/workspace/v1',
        id: 'chorus',
        name: 'Chorus',
        root: '.',
        status: 'active',
        developmentTeam: [
          { id: 'lead', name: 'Lead', role: 'Lead', domain: 'coordination', status: 'active' },
          { id: 'dev-implementer', name: 'dev-implementer', role: 'Implementer', domain: 'core', status: 'active' },
        ],
        taskTeams: [],
        notes: ['fixture'],
      },
      null,
      2,
    ),
  );
  writeFileSync(
    path.join(root, '.chorus', 'tasks', 'board.jsonl'),
    `${JSON.stringify({ type: 'created', task: { id: 'T-0001', title: 'one', status: 'ready', revision: 0 } })}\n${JSON.stringify({ type: 'completed', task: { id: 'T-0001', title: 'one', status: 'completed', revision: 2 } })}\n${JSON.stringify({ type: 'created', task: { id: 'T-0002', title: 'two', status: 'ready', revision: 0 } })}\n`,
  );
  writeFileSync(path.join(root, '.chorus', 'metrics', 'events.jsonl'), `${JSON.stringify({ ts: 1, kind: 'task.created' })}\n`);
  writeFileSync(path.join(root, 'team', 'memory', 'lead.md'), '# lead 记忆卡\n\n- 事实 A\n');
  writeFileSync(path.join(root, 'team', 'memory', 'dev-implementer.md'), '# dev-implementer 记忆卡\n\n- 事实 B\n- 事实 C\n');
  writeFileSync(
    path.join(root, 'team', 'dispatch-log.jsonl'),
    `${JSON.stringify({ ts: '2026-11-17T00:00:00Z', actor: 'lead', phase: 'spawn', target: 'dev-implementer' })}\n${JSON.stringify({ ts: '2026-11-17T00:01:00Z', actor: 'dev-implementer', phase: 'done', target: 'lead' })}\n${JSON.stringify({ ts: '2026-11-17T00:02:00Z', actor: 'lead', phase: 'message', target: 'dev-implementer' })}\n{bad-json\n`,
  );
  return root;
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('export-dsh-transition (fixture)', () => {
  it('builds a hash-bound bundle from a fixture repo', async () => {
    const script = await modulePromise;
    const fixture = newFixtureRepo();
    const outDir = path.join(fixture, 'bundle');
    const result = script.writeTransitionBundle({ repoRoot: fixture, outDir, force: false });
    expect(result.files.sort()).toEqual(['dispatch-summary.json', 'manifest.json', 'memory-summary.json', 'roster.json', 'task-board.json']);

    const manifest = result.manifest;
    expect(manifest.schema).toBe('chorus/migration-manifest/v1');
    expect(manifest.migrationDate).toBe('2026-11-18');
    expect(manifest.source.headCommit).toBeNull(); // fixture 不是 git 仓库
    expect(manifest.sourceTeam).toMatchObject({ count: 2, ids: ['lead', 'dev-implementer'] });
    expect(manifest.memoryCards).toHaveLength(2);
    expect(manifest.memoryCards.every((card: { sha256: string }) => /^[0-9a-f]{64}$/.test(card.sha256))).toBe(true);
    expect(manifest.taskBoard).toMatchObject({ lines: 3 });
    expect(manifest.taskBoard.tasks).toEqual([
      { id: 'T-0001', title: 'one', status: 'completed', revision: 2 },
      { id: 'T-0002', title: 'two', status: 'ready', revision: 0 },
    ]);
    expect(manifest.dispatchLog).toMatchObject({ lines: 4, malformedLines: 1 });
    expect(manifest.knownGaps.length).toBeGreaterThanOrEqual(5);
    expect(manifest.knownGaps.join('\n')).toContain('task board 全量历史');

    const rosterFile = readFileSync(path.join(outDir, 'roster.json'), 'utf8');
    expect(manifest.roster.sha256).toBe(script.sha256(rosterFile));
    const roster = JSON.parse(rosterFile);
    expect(roster.members).toHaveLength(2);
    expect(roster.members[0]).toMatchObject({ id: 'lead', status: 'migrating', writeScopes: expect.any(Array), source: expect.any(String) });
    expect(roster.members[0].memoryCard.path).toBe('team/memory/lead.md');

    for (const output of manifest.outputs) {
      const file = path.join(outDir, output.path);
      expect(existsSync(file), output.path).toBe(true);
      expect(script.sha256(readFileSync(file, 'utf8'))).toBe(output.sha256);
    }
  });

  it('is idempotent with --force and refuses to overwrite without it', async () => {
    const script = await modulePromise;
    const fixture = newFixtureRepo();
    const outDir = path.join(fixture, 'bundle');
    const first = script.writeTransitionBundle({ repoRoot: fixture, outDir, force: false });
    expect(() => script.writeTransitionBundle({ repoRoot: fixture, outDir, force: false })).toThrow(/already exists/);
    const second = script.writeTransitionBundle({ repoRoot: fixture, outDir, force: true });
    expect(JSON.stringify(second.manifest)).toBe(JSON.stringify(first.manifest));
  });

  it('detects drift against changed memory cards and source team', async () => {
    const script = await modulePromise;
    const fixture = newFixtureRepo();
    const outDir = path.join(fixture, 'bundle');
    script.writeTransitionBundle({ repoRoot: fixture, outDir, force: false });
    expect(script.checkTransitionBundle({ repoRoot: fixture, outDir }).ok).toBe(true);

    writeFileSync(path.join(fixture, 'team', 'memory', 'lead.md'), '# lead 记忆卡\n\n- 新增事实\n');
    const drifted = script.checkTransitionBundle({ repoRoot: fixture, outDir });
    expect(drifted.ok).toBe(false);
    expect(drifted.drift.map((check: { label: string }) => check.label)).toContain('memoryCards');
  });
});

describe('committed migration bundle (real repo)', () => {
  it('has the expected structure, hashes and workspace taskTeam registration', () => {
    const manifest = JSON.parse(readFileSync(path.join(BUNDLE, 'manifest.json'), 'utf8'));
    expect(manifest.schema).toBe('chorus/migration-manifest/v1');
    expect(manifest.migrationDate).toBe('2026-11-18');
    expect(manifest.source.headCommit).toMatch(/^[0-9a-f]{40}$/);
    expect(manifest.sourceTeam.count).toBe(6);
    expect(manifest.roster.sha256).toMatch(/^[0-9a-f]{64}$/);

    const roster = JSON.parse(readFileSync(path.join(BUNDLE, 'roster.json'), 'utf8'));
    expect(roster.members).toHaveLength(6);
    expect(roster.members.map((member: { id: string }) => member.id)).toEqual(manifest.sourceTeam.ids);
    for (const member of roster.members) {
      expect(member.status).toBe('migrating');
      expect(Array.isArray(member.writeScopes)).toBe(true);
      expect(member.domain.length).toBeGreaterThan(0);
      expect(member.memoryCard === null || /^[0-9a-f]{64}$/.test(member.memoryCard.sha256)).toBe(true);
    }

    expect(manifest.memoryCards.length).toBeGreaterThanOrEqual(6);
    for (const card of manifest.memoryCards) {
      expect(card.path).toMatch(/^team\/memory\/.+\.md$/);
      expect(card.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(card.lines).toBeGreaterThan(0);
    }
    expect(manifest.taskBoard.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(manifest.taskBoard.lines).toBeGreaterThan(0);
    expect(manifest.dispatchLog.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(manifest.dispatchLog.lines).toBeGreaterThan(0);
    expect(manifest.outputs).toHaveLength(4);
    expect(manifest.documents).toHaveLength(3);
    for (const output of [...manifest.outputs, ...manifest.documents]) {
      expect(existsSync(path.join(BUNDLE, output.path)), output.path).toBe(true);
      expect(output.sha256).toMatch(/^[0-9a-f]{64}$/);
    }

    const before = JSON.parse(readFileSync(path.join(repoRoot, 'evidence/CHORUS-DEV-ACTIVE-001/workspace.before.json'), 'utf8'));
    expect(before.taskTeams.find((team: { id: string }) => team.id === 'chorus-dev')).toMatchObject({ status: 'migrating', members: manifest.sourceTeam.ids, source: 'dsh-transition-2026-11-18' });
    const workspace = JSON.parse(readFileSync(path.join(repoRoot, '.chorus', 'workspace.json'), 'utf8'));
    const taskTeam = workspace.taskTeams.find((team: { id: string }) => team.id === 'chorus-dev');
    expect(taskTeam).toMatchObject({ status: 'active', source: 'chorus-dev-2026-11-24' });
    expect(taskTeam?.members).toHaveLength(12);
    // 迁移后开发团队新增了 todo-curator / slow-leader；迁移包仍只描述原 6 人。
    const currentTeam = new Map(
      (workspace.developmentTeam as Array<{ id: string; source?: string }>).map((member) => [member.id, member]),
    );
    for (const id of manifest.sourceTeam.ids) {
      expect(currentTeam.get(id)?.source).toBe('dsh-transition-2026-11-18');
    }
    expect(workspace.developmentTeam.length).toBeGreaterThanOrEqual(manifest.sourceTeam.ids.length);
    for (const member of workspace.developmentTeam) {
      expect(['dsh-transition-2026-11-18', 'team-expansion-2026-11-19']).toContain(member.source);
    }
  });
});
