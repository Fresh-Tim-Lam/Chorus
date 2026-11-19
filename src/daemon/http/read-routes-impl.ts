/**
 * daemon 只读 HTTP 路由（S3-3d 从 api.ts 抽出；task-69 增加工作区文件树/文件）。
 * workspace/tasks/task detail/team/timeline 保持原有 200/400/404/405 语义。
 * 文件 API 只读、无写操作：realpath + 前缀防穿越/符号链接逃逸，敏感路径拒绝。
 */
import { isUtf8 } from 'node:buffer';
import { readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import { DEFAULT_EVENT_LIMIT, MAX_EVENT_LIMIT, type WorkspaceStore } from '../workspace/workspace-store.js';

export interface ReadRouteResult {
  status: number;
  body: unknown;
}

export interface ReadRouteOptions {
  pathname: string;
  method: string;
  url: URL;
  store: WorkspaceStore;
}

const MAX_TREE_DEPTH = 8;
const MAX_TREE_ENTRIES = 500;
const DEFAULT_TREE_DEPTH = 2;
const MAX_FILE_BYTES = 512 * 1024;
const IGNORED_DIRS = new Set(['.git', '.refs', 'node_modules', 'dist', 'build', '.pnpm-store', '.chorus', 'logs', 'artifacts']);
const LANGUAGES: Record<string, string> = {
  md: 'markdown', markdown: 'markdown', ts: 'typescript', tsx: 'typescript', js: 'javascript', jsx: 'javascript',
  json: 'json', css: 'css', html: 'html', htm: 'html', yaml: 'yaml', yml: 'yaml', toml: 'toml', py: 'python',
  rs: 'rust', go: 'go', sh: 'shell', txt: 'text',
};

interface TreeEntry {
  name: string;
  path: string;
  type: 'dir' | 'file';
  size?: number;
}

class RouteFailure extends Error {
  constructor(readonly status: number, readonly code: string, readonly detail?: string) {
    super(code);
  }
}

function error(status: number, code: string, detail?: string): ReadRouteResult {
  return { status, body: detail === undefined ? { error: code } : { error: code, detail } };
}

function fail(status: number, code: string, detail?: string): never {
  throw new RouteFailure(status, code, detail);
}

function isReadMethod(method: string): boolean {
  return method === 'GET' || method === 'HEAD';
}

function normalizeRelativePath(raw: string): string {
  if (raw.includes('\0')) fail(400, 'invalid-path', 'path must not contain NUL');
  if (raw.includes('\\')) fail(400, 'invalid-path', 'path must use POSIX separators');
  const slash = raw;
  if (slash.startsWith('/') || /^[a-z]:/i.test(slash)) fail(400, 'invalid-path', 'path must be workspace-relative');
  const segments = slash.split('/');
  if (segments.includes('..')) fail(400, 'invalid-path', 'path must not contain ..');
  const normalized = path.posix.normalize(slash).replace(/^\.\//, '');
  return normalized === '.' ? '' : normalized;
}

function sensitiveReason(relative: string): string | null {
  const segments = relative.toLowerCase().split('/');
  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index] ?? '';
    if (segment === '.env' || segment.startsWith('.env')) return '.env';
    if (segment === 'secrets') return 'secrets';
    if (segment === '.git') return '.git';
    if (segment === 'node_modules') return 'node_modules';
    if (segment === 'config' && segments[index + 1]?.startsWith('local.')) return 'config-local';
  }
  return null;
}

function mapFsError(err: unknown): never {
  const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code) : '';
  if (code === 'ENOENT' || code === 'ENOTDIR') fail(404, 'not-found');
  if (code === 'EACCES' || code === 'EPERM') fail(403, 'forbidden');
  fail(500, 'internal-error');
}

function resolveInsideRoot(rootReal: string, relative: string): string {
  const candidate = relative === '' ? rootReal : path.resolve(rootReal, ...relative.split('/'));
  let real: string;
  try {
    real = realpathSync(candidate);
  } catch (err) {
    mapFsError(err);
  }
  const prefix = rootReal.endsWith(path.sep) ? rootReal : `${rootReal}${path.sep}`;
  if (real !== rootReal && !real.startsWith(prefix)) fail(403, 'forbidden', 'path escapes workspace');
  return real;
}

function relativeReal(rootReal: string, real: string): string {
  return path.relative(rootReal, real).split(path.sep).join('/');
}

function parseTreeDepth(url: URL): number {
  const raw = url.searchParams.get('depth');
  if (raw === null) return DEFAULT_TREE_DEPTH;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > MAX_TREE_DEPTH) {
    fail(400, 'invalid-depth', `depth must be an integer in 1..${MAX_TREE_DEPTH}`);
  }
  return value;
}

function languageFor(relative: string): string | undefined {
  return LANGUAGES[path.posix.extname(relative).slice(1).toLowerCase()];
}

function handleWorkspaceTree(options: ReadRouteOptions): ReadRouteResult {
  const { url, store } = options;
  let rootReal: string;
  try {
    rootReal = realpathSync(store.rootDir);
  } catch (err) {
    mapFsError(err);
  }
  const relative = normalizeRelativePath(url.searchParams.get('path') ?? '');
  if (sensitiveReason(relative) !== null) fail(403, 'forbidden', 'sensitive path');
  const target = resolveInsideRoot(rootReal, relative);
  let targetStat: ReturnType<typeof statSync>;
  try {
    targetStat = statSync(target);
  } catch (err) {
    mapFsError(err);
  }
  if (!targetStat.isDirectory()) fail(400, 'not-a-directory', 'path must point to a directory');
  const depth = parseTreeDepth(url);
  const entries: TreeEntry[] = [];
  let truncated = false;
  const seenDirs = new Set([target]);

  const walk = (dirRelative: string, dirReal: string, level: number): void => {
    let dirents: Array<{ name: string }>;
    try {
      dirents = readdirSync(dirReal, { withFileTypes: true, encoding: 'utf8' });
    } catch (err) {
      mapFsError(err);
    }
    const candidates: Array<{ name: string; relative: string; real: string; type: 'dir' | 'file'; size?: number }> = [];
    for (const dirent of dirents) {
      const childRelative = dirRelative === '' ? dirent.name : `${dirRelative}/${dirent.name}`;
      if (IGNORED_DIRS.has(dirent.name) || sensitiveReason(childRelative) !== null) continue;
      let childReal: string;
      try {
        childReal = resolveInsideRoot(rootReal, childRelative);
      } catch {
        continue;
      }
      if (sensitiveReason(relativeReal(rootReal, childReal)) !== null) continue;
      let childStat: ReturnType<typeof statSync>;
      try {
        childStat = statSync(childReal);
      } catch {
        continue;
      }
      if (!childStat.isDirectory() && !childStat.isFile()) continue;
      candidates.push({ name: dirent.name, relative: childRelative, real: childReal, type: childStat.isDirectory() ? 'dir' : 'file', ...(childStat.isFile() ? { size: childStat.size } : {}) });
    }
    candidates.sort((left, right) => (left.type === right.type ? left.name.localeCompare(right.name, 'en') : left.type === 'dir' ? -1 : 1));
    for (const candidate of candidates) {
      if (entries.length >= MAX_TREE_ENTRIES) {
        truncated = true;
        return;
      }
      entries.push(candidate.type === 'dir' ? { name: candidate.name, path: candidate.relative, type: 'dir' } : { name: candidate.name, path: candidate.relative, type: 'file', size: candidate.size });
      if (candidate.type === 'dir' && level + 1 < depth) {
        if (seenDirs.has(candidate.real)) continue;
        seenDirs.add(candidate.real);
        walk(candidate.relative, candidate.real, level + 1);
        if (truncated) return;
      }
    }
  };

  walk(relative, target, 0);
  return { status: 200, body: { path: relative, entries, truncated } };
}

function handleWorkspaceFile(options: ReadRouteOptions): ReadRouteResult {
  const { url, store } = options;
  let rootReal: string;
  try {
    rootReal = realpathSync(store.rootDir);
  } catch (err) {
    mapFsError(err);
  }
  const rawPath = url.searchParams.get('path');
  if (rawPath === null || rawPath === '') fail(400, 'invalid-path', 'path query is required');
  const relative = normalizeRelativePath(rawPath);
  if (sensitiveReason(relative) !== null) fail(403, 'forbidden', 'sensitive path');
  const real = resolveInsideRoot(rootReal, relative);
  if (sensitiveReason(relativeReal(rootReal, real)) !== null) fail(403, 'forbidden', 'sensitive path');
  let fileStat: ReturnType<typeof statSync>;
  try {
    fileStat = statSync(real);
  } catch (err) {
    mapFsError(err);
  }
  if (!fileStat.isFile()) fail(400, 'not-a-file', 'path must point to a file');
  if (fileStat.size > MAX_FILE_BYTES) fail(413, 'file-too-large', `file exceeds ${MAX_FILE_BYTES} bytes`);
  let buffer: Buffer;
  try {
    buffer = readFileSync(real);
  } catch (err) {
    mapFsError(err);
  }
  if (!isUtf8(buffer) || buffer.includes(0)) return { status: 200, body: { path: relative, size: buffer.length, encoding: 'binary' } };
  return {
    status: 200,
    body: { path: relative, size: buffer.length, encoding: 'utf8', ...(languageFor(relative) ? { language: languageFor(relative) } : {}), content: buffer.toString('utf8') },
  };
}

function handleWorkspaceFiles(options: ReadRouteOptions): ReadRouteResult {
  try {
    return options.pathname === '/api/workspace/tree' ? handleWorkspaceTree(options) : handleWorkspaceFile(options);
  } catch (err) {
    if (err instanceof RouteFailure) return error(err.status, err.code, err.detail);
    return error(500, 'internal-error');
  }
}

export function handleReadRoutes(options: ReadRouteOptions): ReadRouteResult | null {
  const { pathname, method, url, store } = options;
  const isWorkspaceTree = pathname === '/api/workspace/tree';
  const isWorkspaceFile = pathname === '/api/workspace/file';
  const isWorkspace = pathname === '/api/workspace';
  const isTasks = pathname === '/api/tasks';
  const isTaskDetail = pathname.startsWith('/api/tasks/');
  const isTeam = pathname === '/api/team';
  const isTimeline = pathname === '/api/timeline';
  if (!isWorkspace && !isWorkspaceTree && !isWorkspaceFile && !isTasks && !isTaskDetail && !isTeam && !isTimeline) return null;
  if (!isReadMethod(method)) return error(405, 'method-not-allowed');
  if (isWorkspaceTree || isWorkspaceFile) return handleWorkspaceFiles(options);
  if (isWorkspace) return { status: 200, body: store.getSnapshot() };
  if (isTasks) return { status: 200, body: store.listTasks() };
  if (isTaskDetail) {
    let taskId: string;
    try {
      taskId = decodeURIComponent(pathname.slice('/api/tasks/'.length));
    } catch {
      return error(400, 'bad-request');
    }
    const task = store.getTask(taskId);
    return task ? { status: 200, body: task } : error(404, 'task-not-found');
  }
  if (isTeam) return { status: 200, body: store.getTeam() };
  const rawLimit = url.searchParams.get('limit');
  let limit = DEFAULT_EVENT_LIMIT;
  if (rawLimit !== null) {
    const parsed = Number(rawLimit);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > MAX_EVENT_LIMIT) {
      return error(400, 'invalid-limit', `limit must be an integer in 1..${MAX_EVENT_LIMIT}`);
    }
    limit = parsed;
  }
  return { status: 200, body: store.listEvents(limit) };
}
