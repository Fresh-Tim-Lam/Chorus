import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  DSH_PERMISSION_MODE_ENV,
  type DshHarnessLaunchOptions,
  type HarnessLike,
} from '../../src/runtime/session/dsh-runtime';
import { FROZEN_MIGRATION_DIR, loadRoles } from '../../src/runtime/pool/roles';
import { RolePool } from '../../src/runtime/pool/pool';

const repoRoot = process.cwd();
const frozenDir = path.join(repoRoot, FROZEN_MIGRATION_DIR);
const tempRoots: string[] = [];

function hashFile(file: string): string {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

function newWorkspace(mutate?: (root: string) => void): string {
  const root = mkdtempSync(path.join(tmpdir(), 'd28-pool-'));
  tempRoots.push(root);
  const target = path.join(root, FROZEN_MIGRATION_DIR);
  mkdirSync(target, { recursive: true });
  for (const name of ['roster.json', 'manifest.json']) {
    copyFileSync(path.join(frozenDir, name), path.join(target, name));
  }
  mutate?.(root);
  return root;
}

const fakeHarness = (closed: () => void): HarnessLike => ({
  async run() {
    return { finalResponse: 'D28_OK', finishReason: 'completed', sessionId: 'd28-fake-session', events: [], notifications: [] };
  },
  async close() { closed(); },
});

afterEach(() => {
  for (const root of tempRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('D28 role pool', () => {
  it('loads the six migrated roles from frozen roster and never rewrites the frozen package', () => {
    const beforeRoster = hashFile(path.join(frozenDir, 'roster.json'));
    const beforeManifest = hashFile(path.join(frozenDir, 'manifest.json'));
    const roles = loadRoles(repoRoot);
    expect(roles).toHaveLength(6);
    expect(roles.map((role) => role.id)).toEqual([
      'lead', 'dev-implementer', 'dev-reviewer', 'docs-curator', 'design-lead', 'visual-designer',
    ]);
    expect(roles.every((role) => role.status === 'migrating' && role.writeScopes.length > 0)).toBe(true);
    expect(hashFile(path.join(frozenDir, 'roster.json'))).toBe(beforeRoster);
    expect(hashFile(path.join(frozenDir, 'manifest.json'))).toBe(beforeManifest);
  });

  it('rejects a roster whose member has no writeScopes', () => {
    const root = newWorkspace((workspace) => {
      const rosterPath = path.join(workspace, FROZEN_MIGRATION_DIR, 'roster.json');
      const manifestPath = path.join(workspace, FROZEN_MIGRATION_DIR, 'manifest.json');
      const roster = JSON.parse(readFileSync(rosterPath, 'utf8')) as { members: Array<{ writeScopes: string[] }> };
      roster.members[0].writeScopes = [];
      const bytes = `${JSON.stringify(roster, null, 2)}\n`;
      writeFileSync(rosterPath, bytes);
      const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as { roster: { sha256: string } };
      manifest.roster.sha256 = createHash('sha256').update(bytes).digest('hex');
      writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    });
    expect(() => loadRoles(root)).toThrow(/writeScopes/);
  });

  it('creates independent role sessions, reuses one role, passes provider/model, and closes all', async () => {
    const root = newWorkspace();
    const launches: DshHarnessLaunchOptions[] = [];
    let closed = 0;
    const harnessFactory = async (launch: DshHarnessLaunchOptions): Promise<HarnessLike> => {
      launches.push(launch);
      return fakeHarness(() => { closed += 1; });
    };
    const pool = new RolePool({
      repoRoot: root,
      provider: 'hy4-flash',
      model: 'hy4-flash',
      harnessFactory,
      env: { DEEPSEEK_API_KEY: 'sk-d28-placeholder-123456', [DSH_PERMISSION_MODE_ENV]: 'danger-full-access' },
      electronHost: false,
    });
    const roles = pool.listRoles();
    expect(roles).toHaveLength(6);
    expect(() => pool.get('lead')).toThrow(/not-created/);
    expect(() => pool.create('unknown-role')).toThrow(/unknown/);

    const sessions = roles.map((role) => pool.create(role.id));
    expect(new Set(sessions.map((session) => session.sessionFile)).size).toBe(6);
    expect(sessions.map((session) => path.basename(session.sessionFile))).toEqual(
      roles.map((role) => `${role.id}-session.json`),
    );
    expect(pool.create('lead')).toBe(sessions[0]);
    expect(pool.list()).toHaveLength(6);

    for (const session of sessions) {
      await session.runtime.runLeadTurn('只回复 D28_OK');
    }
    expect(launches).toHaveLength(6);
    expect(launches.every((launch) => launch.provider === 'hy4-flash' && launch.model === 'hy4-flash')).toBe(true);
    expect(launches.every((launch) => launch.env[DSH_PERMISSION_MODE_ENV] === 'read-only')).toBe(true);
    expect(sessions.every((session) => session.getInfo().provider === 'hy4-flash')).toBe(true);

    await pool.close();
    expect(closed).toBe(6);
    expect(pool.list()).toHaveLength(0);
    expect(() => pool.get('lead')).toThrow(/not-created/);
  });
});
