import { afterEach, describe, expect, it } from 'vitest';
import { createServer } from 'node:http';
import { readdirSync, readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_DEV_PORT,
  HEALTH_BODY,
  MAX_PORT_ATTEMPTS,
  resolveInsideRoot,
  startDevServer,
  type DesktopState,
  type DevServerHandle,
} from '../../src/desktop/dev-server';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, '..', '..');
const rendererDir = path.join(repoRoot, 'src', 'desktop', 'renderer');
const assetsDir = path.join(repoRoot, 'src', 'desktop', 'assets');

const baseState: Omit<DesktopState, 'port'> = {
  appName: 'Chorus',
  appId: 'ai.chorus.desktop',
  version: '0.0.0',
  workspaceId: 'chorus',
  workspaceRoot: repoRoot,
  platform: 'win32',
};

const handles: DevServerHandle[] = [];

async function start(port = 0): Promise<DevServerHandle> {
  const handle = await startDevServer({ rendererDir, assetsDir, state: baseState, port });
  handles.push(handle);
  return handle;
}

afterEach(async () => {
  while (handles.length > 0) await handles.pop()?.close();
});

describe('desktop dev server', () => {
  it('exposes the documented defaults', () => {
    expect(DEFAULT_DEV_PORT).toBe(5178);
    expect(HEALTH_BODY).toBe('chorus-desktop-ok');
    expect(MAX_PORT_ATTEMPTS).toBeGreaterThan(0);
  });

  it('serves /health, /api/state and the branded landing page', async () => {
    const server = await start();
    const health = await fetch(`${server.url}/health`);
    expect(health.status).toBe(200);
    expect(await health.text()).toBe(HEALTH_BODY);

    const state = (await (await fetch(`${server.url}/api/state`)).json()) as Record<string, unknown>;
    expect(state).toMatchObject({ appName: 'Chorus', appId: 'ai.chorus.desktop', workspaceId: 'chorus', port: server.port });

    const html = await (await fetch(`${server.url}/`)).text();
    for (const token of ['Chorus', 'MVP 常驻工作区 chorus', 'Workspace', 'Team', 'Tasks', 'Command', 'Timeline', `localhost:${server.port}`]) {
      expect(html).toContain(token);
    }
    expect(html).not.toMatch(/dsh|deepseek/i);
  });

  it('serves the renderer stylesheet with the brand palette and the brand assets', async () => {
    const server = await start();
    const css = await fetch(`${server.url}/styles.css`);
    expect(css.headers.get('content-type')).toContain('text/css');
    const cssText = await css.text();
    for (const color of ['#10201d', '#f6ede1', '#e4572e', '#f2a93b']) {
      expect(cssText.toLowerCase()).toContain(color);
    }

    const mark = await fetch(`${server.url}/assets/chorus-mark-dark-256.png`);
    expect(mark.status).toBe(200);
    expect(mark.headers.get('content-type')).toBe('image/png');
    expect((await mark.arrayBuffer()).byteLength).toBeGreaterThan(1000);

    const icon = await fetch(`${server.url}/assets/chorus-app.ico`);
    expect(icon.status).toBe(200);
    expect(icon.headers.get('content-type')).toBe('image/x-icon');
    expect((await icon.arrayBuffer()).byteLength).toBeGreaterThan(1000);
  });

  it('keeps the renderer branding free of DSH references', () => {
    const files = readdirSync(rendererDir).filter((file) => /\.(html|css|js)$/.test(file));
    expect(files.length).toBeGreaterThanOrEqual(3);
    for (const file of files) {
      const content = readFileSync(path.join(rendererDir, file), 'utf8');
      expect(content, file).not.toMatch(/dsh|deepseek/i);
    }
  });

  it('rejects path traversal and unknown paths', async () => {
    const server = await start();
    for (const target of ['/assets/%2e%2e/package.json', '/assets/../package.json', '/nope.txt', '/../etc/passwd']) {
      const response = await fetch(`${server.url}${target}`);
      expect(response.status, target).toBe(404);
    }
    const hidden = await fetch(`${server.url}/assets/.hidden`);
    expect(hidden.status).toBe(404);
  });

  it('resolves only paths inside the given root', () => {
    expect(resolveInsideRoot(assetsDir, 'chorus-app.ico')).toBe(path.join(assetsDir, 'chorus-app.ico'));
    expect(resolveInsideRoot(assetsDir, '')).toBeUndefined();
    expect(resolveInsideRoot(assetsDir, '../package.json')).toBeUndefined();
    expect(resolveInsideRoot(assetsDir, '..%2Fpackage.json')).toBeUndefined();
    // 前导 `/` 按 URL 相对路径处理，仍安全地落在 root 内（不构成逃逸）。
    expect(resolveInsideRoot(assetsDir, '/absolute')).toBe(path.join(assetsDir, 'absolute'));
    expect(resolveInsideRoot(assetsDir, '.hidden')).toBeUndefined();
  });

  it('increments the port when the requested port is occupied', async () => {
    const blocker = createServer((_request, response) => response.end('occupied'));
    const blockedPort = await new Promise<number>((resolve) => {
      blocker.listen(0, '127.0.0.1', () => resolve((blocker.address() as AddressInfo).port));
    });
    try {
      const server = await start(blockedPort);
      expect(server.port).toBeGreaterThan(blockedPort);
      expect(server.port).toBeLessThanOrEqual(blockedPort + MAX_PORT_ATTEMPTS);
      expect(server.url).toBe(`http://localhost:${server.port}`);
    } finally {
      await new Promise<void>((resolve) => blocker.close(() => resolve()));
    }
  });
});
