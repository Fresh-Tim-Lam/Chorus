import { afterEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startDevServer, type DesktopState, type DevServerHandle } from '../../src/desktop/dev-server';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, '..', '..');
const rendererDir = path.join(repoRoot, 'src', 'desktop', 'renderer');
const assetsDir = path.join(repoRoot, 'src', 'desktop', 'assets');

const handles: DevServerHandle[] = [];
const roots: string[] = [];

const state: Omit<DesktopState, 'port'> = {
  appName: 'Chorus',
  appId: 'ai.chorus.desktop',
  version: '0.0.0',
  workspaceId: 'chorus',
  workspaceRoot: repoRoot,
  platform: 'win32',
};

function fixture(): { documentDir: string; workspaceRoot: string; parent: string } {
  const parent = mkdtempSync(path.join(tmpdir(), 'chorus-document-route-'));
  roots.push(parent);
  const documentDir = path.join(parent, 'document');
  mkdirSync(path.join(documentDir, 'compiler'), { recursive: true });
  writeFileSync(path.join(documentDir, 'index.js'), 'export const marker = "document";\n');
  writeFileSync(path.join(documentDir, 'compiler', 'index.js'), 'export const nested = true;\n');
  writeFileSync(path.join(parent, 'outside.js'), 'export const leaked = true;\n');
  const workspaceRoot = path.join(parent, 'workspace');
  mkdirSync(path.join(workspaceRoot, '.chorus'), { recursive: true });
  return { documentDir, workspaceRoot, parent };
}

async function start(documentDir: string, workspaceRoot: string): Promise<DevServerHandle> {
  const handle = await startDevServer({ rendererDir, assetsDir, documentDir, state, port: 0, workspaceRoot });
  handles.push(handle);
  return handle;
}

afterEach(async () => {
  for (const handle of handles.splice(0)) await handle.close();
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('S3-3e document static route', () => {
  it('serves built document JS (GET/HEAD) with javascript content type', async () => {
    const { documentDir, workspaceRoot } = fixture();
    const handle = await start(documentDir, workspaceRoot);
    const response = await fetch(`${handle.url}/document/index.js`);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/javascript');
    expect(await response.text()).toContain('marker');
    const nested = await fetch(`${handle.url}/document/compiler/index.js`);
    expect(nested.status).toBe(200);
    expect(await nested.text()).toContain('nested');
    const head = await fetch(`${handle.url}/document/index.js`, { method: 'HEAD' });
    expect(head.status).toBe(200);
    expect(await head.text()).toBe('');
  });

  it('rejects traversal, non-js, unknown paths and non-GET methods without leaking outside files', async () => {
    const { documentDir, workspaceRoot } = fixture();
    const handle = await start(documentDir, workspaceRoot);
    for (const target of [
      '/document/',
      '/document/../outside.js',
      '/document/%2e%2e/outside.js',
      '/document/compiler/%2e%2e/%2e%2e/outside.js',
      '/document/compiler/../../outside.js',
      '/document/index.ts',
      '/document/compiler/',
      '/document/not-found.js',
      '/document/%00.js',
    ]) {
      const response = await fetch(`${handle.url}${target}`);
      expect(response.status, target).toBe(404);
      expect(await response.text(), target).not.toContain('leaked');
    }
    const post = await fetch(`${handle.url}/document/index.js`, { method: 'POST' });
    expect(post.status).toBe(405);
  });
});
