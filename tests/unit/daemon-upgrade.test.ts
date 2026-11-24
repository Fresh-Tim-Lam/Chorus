import { afterEach, describe, expect, it } from 'vitest';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DAEMON_SCHEMA, ensureDaemon, writeDaemonInfo, type DaemonInfo } from '../../src/daemon/lifecycle/daemon-control.js';
import { currentBuildFingerprint } from '../../src/daemon/lifecycle/build/fingerprint.js';

const roots: string[] = [];
const servers: Server[] = [];
afterEach(async () => {
  while (servers.length) await new Promise<void>((resolve) => servers.pop()!.close(() => resolve()));
  while (roots.length) rmSync(roots.pop()!, { recursive: true, force: true });
});
const newRoot = (): string => { const root = mkdtempSync(path.join(tmpdir(), 'chorus-upgrade-')); roots.push(root); return root; };
async function fakeHealth(): Promise<number> {
  const server = createServer((request, response) => {
    response.writeHead(request.url === '/health' ? 200 : 404, { 'content-type': 'text/plain' });
    response.end(request.url === '/health' ? 'chorus-desktop-ok' : 'not-found');
  });
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return (server.address() as AddressInfo).port;
}
function info(root: string, port: number, pid: number, fingerprint?: string): DaemonInfo {
  return {
    schema: DAEMON_SCHEMA, pid, port, host: '127.0.0.1', url: `http://127.0.0.1:${port}`,
    workspaceRoot: root, rendererDir: path.join(root, 'renderer'), assetsDir: path.join(root, 'assets'),
    version: '0.0.0', appName: 'Chorus', appId: 'ai.chorus.desktop', workspaceId: 'chorus',
    platform: 'win32', startedAt: '2026-11-24T00:00:00.000Z', buildFingerprint: fingerprint,
  };
}

describe('D-167 stale daemon upgrade', () => {
  it('drains and respawns a healthy daemon whose build fingerprint is stale', async () => {
    const root = newRoot();
    for (const relative of ['dist/daemon/main.js', 'dist/daemon/http/api.js', 'dist/desktop/main.js', 'dist/desktop/app/startup-check.js']) {
      const file = path.join(root, relative);
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, `// ${relative}\n`);
    }
    const expected = currentBuildFingerprint(root)!;
    const port = await fakeHealth();
    writeDaemonInfo(root, info(root, port, 2_000_000, 'stale'));
    const killed: number[] = [];
    let spawnCalls = 0;
    const ensured = await ensureDaemon({
      workspaceRoot: root, rendererDir: path.join(root, 'renderer'), assetsDir: path.join(root, 'assets'), version: '0.0.0',
      killImpl: (pid) => killed.push(pid),
      isAliveImpl: (pid) => !killed.includes(pid),
      spawnImpl: (() => {
        spawnCalls += 1;
        writeDaemonInfo(root, info(root, port, process.pid, expected));
        return { pid: process.pid, unref: () => undefined, on: () => undefined };
      }) as never,
    });
    expect(killed).toContain(2_000_000);
    expect(spawnCalls).toBe(1);
    expect(ensured).toMatchObject({ reused: false, spawned: true, info: { buildFingerprint: expected } });
  });
});
