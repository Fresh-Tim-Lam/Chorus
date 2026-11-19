import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { handleReadRoutes, type ReadRouteResult } from '../../src/daemon/http/read-routes';
import { WorkspaceStore } from '../../src/daemon/workspace/workspace-store';

interface TreeBody {
  path: string;
  entries: Array<{ name: string; path: string; type: 'dir' | 'file'; size?: number }>;
  truncated: boolean;
}

let tempDir: string;
let rootDir: string;
let outsideDir: string;
let store: WorkspaceStore;
let supportsSymlinks = false;

function createFile(relative: string, content: string | Buffer = ''): void {
  const target = path.join(rootDir, ...relative.split('/'));
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, content);
}

function request(pathname: string, query = '', method = 'GET'): ReadRouteResult {
  const result = handleReadRoutes({
    pathname,
    method,
    url: new URL(`http://localhost${pathname}${query}`),
    store,
  });
  if (!result) throw new Error(`route not handled: ${pathname}`);
  return result;
}

function tree(query = '', method = 'GET'): ReadRouteResult {
  return request('/api/workspace/tree', query, method);
}

function file(query = '', method = 'GET'): ReadRouteResult {
  return request('/api/workspace/file', query, method);
}

beforeAll(() => {
  tempDir = mkdtempSync(path.join(os.tmpdir(), 'chorus-files-'));
  rootDir = path.join(tempDir, 'workspace');
  outsideDir = path.join(tempDir, 'outside');
  mkdirSync(rootDir, { recursive: true });
  mkdirSync(outsideDir, { recursive: true });
  writeFileSync(path.join(outsideDir, 'secret.txt'), 'outside-secret\n');

  createFile('a.txt', 'hello\n');
  createFile('b.md', '# heading\n');
  createFile('empty.txt', '');
  createFile('bin.dat', Buffer.from([0xff, 0xfe, 0x00, 0x01]));
  createFile('dirA/child.txt', 'child\n');
  createFile('dirA/nested/deep.txt', 'deep\n');
  mkdirSync(path.join(rootDir, 'dirB'), { recursive: true });
  createFile('.env', 'SECRET=1\n');
  createFile('secrets/keys.txt', 'secret\n');
  createFile('config/local.json', '{}\n');
  createFile('.git/config', 'git\n');
  createFile('node_modules/pkg/index.js', 'module\n');
  createFile('dist/out.js', 'dist\n');
  createFile('build/out.js', 'build\n');
  createFile('logs/app.log', 'log\n');
  createFile('artifacts/report.txt', 'artifact\n');
  createFile('.chorus/workspace.json', '{}\n');
  createFile('large.txt', 'x'.repeat(512 * 1024 + 1));
  for (let index = 0; index < 505; index += 1) {
    createFile(`bulk/many/f${String(index).padStart(3, '0')}.txt`, `${index}\n`);
  }
  try {
    symlinkSync(path.join(outsideDir, 'secret.txt'), path.join(rootDir, 'escape.txt'), 'file');
    symlinkSync(path.join(rootDir, '.env'), path.join(rootDir, 'link.env'), 'file');
    symlinkSync(outsideDir, path.join(rootDir, 'escape-dir'), 'dir');
    supportsSymlinks = true;
  } catch {
    supportsSymlinks = false;
  }
  store = new WorkspaceStore({ rootDir });
});

afterAll(() => {
  rmSync(tempDir, { recursive: true, force: true });
});

describe('GET /api/workspace/tree', () => {
  it('lists the root directory-first with stable paths and hides ignored/sensitive entries', () => {
    const result = tree();
    expect(result.status).toBe(200);
    const body = result.body as TreeBody;
    expect(body.path).toBe('');
    expect(body.truncated).toBe(false);
    const names = body.entries.map((entry) => entry.name);
    const paths = body.entries.map((entry) => entry.path);
    expect(paths).toContain('a.txt');
    expect(paths).toContain('dirA');
    expect(paths).toContain('dirA/child.txt');
    expect(names).not.toContain('.env');
    for (const ignored of ['.git', '.refs', 'node_modules', 'dist', 'build', '.pnpm-store', 'logs', 'artifacts', '.chorus', 'secrets']) {
      expect(names).not.toContain(ignored);
    }
    const firstFileIndex = body.entries.findIndex((entry) => entry.type === 'file');
    expect(body.entries.slice(0, firstFileIndex).every((entry) => entry.type === 'dir')).toBe(true);
    const a = body.entries.find((entry) => entry.name === 'a.txt');
    expect(a).toMatchObject({ path: 'a.txt', type: 'file', size: 6 });
    expect(paths.some((entryPath) => entryPath.includes('\\'))).toBe(false);
  });

  it('honors path and depth, including empty directories', () => {
    const shallow = tree('?path=dirA&depth=1').body as TreeBody;
    expect(shallow.entries.map((entry) => entry.path)).toEqual(['dirA/nested', 'dirA/child.txt']);
    const deep = tree('?path=dirA&depth=2').body as TreeBody;
    expect(deep.entries.map((entry) => entry.path)).toContain('dirA/nested/deep.txt');
    expect((tree('?path=dirB').body as TreeBody).entries).toEqual([]);
  });

  it('truncates at 500 entries and reports truncated', () => {
    const result = tree('?path=bulk/many&depth=1');
    expect(result.status).toBe(200);
    const body = result.body as TreeBody;
    expect(body.entries).toHaveLength(500);
    expect(body.truncated).toBe(true);
    expect(body.entries[0].path).toBe('bulk/many/f000.txt');
  });

  it('rejects invalid paths, non-directories and invalid depth', () => {
    expect(tree('?path=..').status).toBe(400);
    expect(tree('?path=%2Fabsolute').status).toBe(400);
    expect(tree('?path=a%00b').status).toBe(400);
    expect(tree('?path=dirA%5Cchild.txt').status).toBe(400);
    expect(tree('?path=a.txt').status).toBe(400);
    expect(tree('?path=missing').status).toBe(404);
    for (const depth of ['0', '9', 'abc', '-1']) expect(tree(`?depth=${depth}`).status).toBe(400);
  });

  it('rejects symlink escapes and symlinks to sensitive files', () => {
    if (!supportsSymlinks) return;
    expect(tree('?path=escape-dir').status).toBe(403);
    const names = (tree().body as TreeBody).entries.map((entry) => entry.name);
    expect(names).not.toContain('escape.txt');
    expect(names).not.toContain('escape-dir');
    expect(names).not.toContain('link.env');
  });
});

describe('GET /api/workspace/file', () => {
  it('returns UTF-8 text and language metadata without executing content', () => {
    const text = file('?path=a.txt');
    expect(text.status).toBe(200);
    expect(text.body).toMatchObject({ path: 'a.txt', size: 6, encoding: 'utf8', language: 'text', content: 'hello\n' });
    expect(file('?path=b.md').body).toMatchObject({ language: 'markdown', content: '# heading\n' });
    expect(file('?path=empty.txt').body).toMatchObject({ size: 0, content: '' });
  });

  it('marks non-UTF8 content as binary without returning bytes', () => {
    const result = file('?path=bin.dat');
    expect(result.status).toBe(200);
    expect(result.body).toEqual({ path: 'bin.dat', size: 4, encoding: 'binary' });
  });

  it('rejects sensitive paths and traversal', () => {
    for (const sensitive of ['.env', 'secrets/keys.txt', 'config/local.json', '.git/config', 'node_modules/pkg/index.js']) {
      expect(file(`?path=${encodeURIComponent(sensitive)}`).status).toBe(403);
    }
    for (const unsafe of ['../outside/secret.txt', '/etc/passwd', 'a/../../outside/secret.txt', 'a%00b', 'dirA%5Cchild.txt']) {
      expect(file(`?path=${unsafe}`).status).toBe(400);
    }
    expect(file('?path=missing.txt').status).toBe(404);
    expect(file('?path=dirA').status).toBe(400);
    expect(file().status).toBe(400);
  });

  it('rejects oversize files with 413', () => {
    const result = file('?path=large.txt');
    expect(result.status).toBe(413);
    expect(result.body).toMatchObject({ error: 'file-too-large' });
  });

  it('blocks symlink escapes and symlinks to sensitive files', () => {
    if (!supportsSymlinks) return;
    expect(file('?path=escape.txt').status).toBe(403);
    expect(file('?path=link.env').status).toBe(403);
  });

  it('allows HEAD and rejects non-read methods', () => {
    expect(request('/api/workspace/tree', '', 'HEAD').status).toBe(200);
    expect(request('/api/workspace/file', '?path=a.txt', 'HEAD').status).toBe(200);
    expect(file('', 'POST').status).toBe(405);
    expect(tree('', 'PUT').status).toBe(405);
  });
});
