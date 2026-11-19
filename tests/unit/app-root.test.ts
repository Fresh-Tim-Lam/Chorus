import { afterEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchDaemonDetached } from '../../src/daemon/lifecycle/daemon-spawn';
import { resolveConfig } from '../../src/daemon/lifecycle/daemon-config';
import { startDevServer, type DevServerHandle } from '../../src/daemon/http/server';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const rendererDir = path.join(repoRoot, 'src', 'desktop', 'renderer');
const assetsDir = path.join(repoRoot, 'src', 'desktop', 'assets');
const roots: string[] = [];
const handles: DevServerHandle[] = [];

function newRoot(prefix: string): string {
  const root = mkdtempSync(path.join(tmpdir(), prefix));
  roots.push(root);
  return root;
}

function createWorkspace(): string {
  const root = newRoot('chorus-external-ws-');
  mkdirSync(path.join(root, '.chorus'), { recursive: true });
  writeFileSync(path.join(root, '.chorus', 'workspace.json'), JSON.stringify({ schema: 'chorus/workspace/v1', id: 'ws-external', name: 'External Workspace', root: '.' }));
  return root;
}

afterEach(async () => {
  for (const handle of handles.splice(0)) await handle.close();
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('explicit app root / workspace root', () => {
  it('serves app renderer/assets while workspace data and /api/state come from explicit workspace root', async () => {
    const workspaceRoot = createWorkspace();
    const state = { appName: 'Chorus', appId: 'ai.chorus.desktop', version: '0.0.0', workspaceId: 'ws-external', workspaceName: 'External Workspace', workspaceKind: 'chorus' as const, workspaceRoot, platform: 'win32' };
    const server = await startDevServer({ workspaceRoot, rendererDir, assetsDir, state, port: 0 });
    handles.push(server);
    const html = await (await fetch(`${server.url}/`)).text();
    expect(html).toContain('data-testid="screen-root"');
    expect(html).toContain('Agent Architecture');
    const apiState = (await (await fetch(`${server.url}/api/state`)).json()) as Record<string, unknown>;
    expect(apiState).toMatchObject({ workspaceId: 'ws-external', workspaceName: 'External Workspace', workspaceKind: 'chorus', workspaceRoot });
    expect(apiState.workspaceRoot).toBe(workspaceRoot);
    const workspace = (await (await fetch(`${server.url}/api/workspace`)).json()) as { workspace?: { id?: string; name?: string } };
    expect(workspace.workspace).toMatchObject({ id: 'ws-external', name: 'External Workspace' });
    expect((await fetch(`${server.url}/ui/tokens.css`)).status).toBe(200);
  });

  it('resolves daemon CLI paths from app root and identity from workspace root', () => {
    const appRoot = newRoot('chorus-app-code-');
    const workspaceRoot = createWorkspace();
    mkdirSync(path.join(appRoot, 'src', 'desktop', 'renderer'), { recursive: true });
    mkdirSync(path.join(appRoot, 'src', 'desktop', 'assets'), { recursive: true });
    writeFileSync(path.join(appRoot, 'src', 'desktop', 'renderer', 'index.html'), '<html></html>');
    writeFileSync(path.join(appRoot, 'package.json'), JSON.stringify({ version: '1.2.3' }));
    const config = resolveConfig(new Map([['app-root', appRoot], ['workspace-root', workspaceRoot]]), { moduleDir: path.join(appRoot, 'dist', 'daemon'), cwd: workspaceRoot });
    expect(config).toMatchObject({ appRoot, workspaceRoot, workspaceId: 'ws-external', workspaceName: 'External Workspace', workspaceKind: 'chorus', rendererDir: path.join(appRoot, 'src', 'desktop', 'renderer'), assetsDir: path.join(appRoot, 'src', 'desktop', 'assets'), version: '1.2.3' });
    expect(config.rendererDir.startsWith(workspaceRoot)).toBe(false);
  });

  it('launches daemon with app-root launcher/cwd, not workspace dist', () => {
    const appRoot = newRoot('chorus-app-launch-');
    const workspaceRoot = createWorkspace();
    const args: string[][] = [];
    const cwds: string[] = [];
    const fakeSpawn = ((_command: string, argv: string[], options: { cwd?: string }) => {
      args.push(argv);
      if (options.cwd) cwds.push(options.cwd);
      return { pid: 4321, on: () => undefined, unref: () => undefined };
    }) as unknown as typeof import('node:child_process').spawn;
    const pid = launchDaemonDetached({
      workspaceRoot,
      rendererDir: path.join(appRoot, 'src', 'desktop', 'renderer'),
      assetsDir: path.join(appRoot, 'src', 'desktop', 'assets'),
      version: '1.0.0',
      launcherScript: path.join(appRoot, 'dist', 'daemon', 'main.js'),
      spawnImpl: fakeSpawn,
    });
    expect(pid).toBe(4321);
    const argv = args[0] ?? [];
    expect(argv).toContain('--app-root');
    expect(argv[argv.indexOf('--app-root') + 1]).toBe(appRoot);
    expect(argv).toContain('--workspace-root');
    expect(argv[argv.indexOf('--workspace-root') + 1]).toBe(workspaceRoot);
    expect(argv[0]).toBe(path.join(appRoot, 'dist', 'daemon', 'main.js'));
    expect(argv.some((value) => value.includes(path.join(workspaceRoot, 'dist')))).toBe(false);
    expect(cwds[0]).toBe(appRoot);
  });
});
