/**
 * D-141：daemon 文件监听 → 证据重绑传播。
 * 只监听 workspace/docs 与 workspace/evidence 下的文本文件；overlay/产物目录全部忽略，避免自触发。
 */
import { existsSync, readdirSync, readFileSync, watch } from 'node:fs';
import path from 'node:path';
import { workspaceIdForRoot } from '../decisions/evidence-binding-overlay.js';
import {
  rebindEvidenceRefsForFile,
  type RebindOptions,
  type RebindSummary,
} from '../decisions/evidence-rebind.js';

export const EVIDENCE_WATCH_KILL_SWITCH = 'CHORUS_EVIDENCE_REBIND_WATCH';
export const DEFAULT_EVIDENCE_WATCH_DEBOUNCE_MS = 450;
const WATCHED_ROOTS = ['docs', 'evidence'] as const;
const IGNORED_SEGMENTS = new Set(['.chorus', 'artifacts', 'dist', 'node_modules', '.git']);
const TEXT_EXTENSIONS = new Set(['.md', '.markdown', '.txt', '.json', '.yaml', '.yml']);

export type WatchListener = (eventType: string, filename: string | Buffer | null) => void;
export type WatchLike = (dir: string, listener: WatchListener) => { close(): void };

export interface EvidenceWatcherError {
  path?: string;
  error: unknown;
}

export interface EvidenceWatcherOptions {
  rootDir: string;
  workspaceId?: string;
  debounceMs?: number;
  watchImpl?: WatchLike;
  readFileImpl?: (filePath: string) => string;
  rebindImpl?: (options: RebindOptions) => RebindSummary;
  onRebind?: (summary: RebindSummary) => void;
  onError?: (error: EvidenceWatcherError) => void;
}

export interface EvidenceWatcherHandle {
  enabled: boolean;
  readonly watchedDirs: string[];
  close: () => void;
  flush: (relativePath: string) => Promise<void>;
}

const realWatch: WatchLike = (dir, listener) => watch(dir, { persistent: true }, listener);

export function evidenceWatchEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return String(env[EVIDENCE_WATCH_KILL_SWITCH] ?? '').trim().toLowerCase() !== 'off';
}

/** 规范化为 workspace-relative POSIX path；不相关路径与自触发路径返回 null。 */
export function normalizeEvidenceWatchPath(rootDir: string, candidate: string): string | null {
  const root = path.resolve(rootDir);
  const absolute = path.isAbsolute(candidate) ? path.resolve(candidate) : path.resolve(root, candidate);
  const relative = path.relative(root, absolute).replace(/\\/g, '/');
  if (!relative || relative === '..' || relative.startsWith('../') || path.isAbsolute(relative)) return null;
  const segments = relative.split('/');
  if (segments.some((segment) => !segment || segment.startsWith('.') || IGNORED_SEGMENTS.has(segment))) return null;
  if (!WATCHED_ROOTS.includes(segments[0] as (typeof WATCHED_ROOTS)[number])) return null;
  const name = segments.at(-1) ?? '';
  if (name === 'evidence-bindings.jsonl' || name.endsWith('~') || name.endsWith('.tmp')) return null;
  return relative;
}

function isDirectory(dir: string): boolean {
  try {
    return existsSync(dir) && readdirSync(dir, { withFileTypes: true }) !== null;
  } catch {
    return false;
  }
}

/** 枚举 docs/evidence 下所有已存在目录；Windows 不使用不稳定递归 watch。 */
function collectWatchDirs(rootDir: string): string[] {
  const result: string[] = [];
  const roots = WATCHED_ROOTS.map((name) => path.join(rootDir, name));
  for (const root of roots) {
    if (!isDirectory(root)) continue;
    result.push(root);
    const stack = [root];
    while (stack.length > 0) {
      const dir = stack.pop();
      if (!dir) continue;
      let entries;
      try {
        entries = readdirSync(dir, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        const child = path.join(dir, entry.name);
        const rel = path.relative(rootDir, child).replace(/\\/g, '/');
        if (normalizeEvidenceWatchPath(rootDir, `${rel}/probe`) === null) continue;
        result.push(child);
        stack.push(child);
      }
    }
  }
  return [...new Set(result)];
}

function collectRebindableFiles(dir: string, rootDir: string): string[] {
  const result: string[] = [];
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return result;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      result.push(...collectRebindableFiles(full, rootDir));
      continue;
    }
    if (!entry.isFile()) continue;
    const normalized = normalizeEvidenceWatchPath(rootDir, full);
    if (normalized && TEXT_EXTENSIONS.has(path.extname(normalized).toLowerCase())) result.push(normalized);
  }
  return result;
}

function rebindableContent(relativePath: string, readFileImpl: (filePath: string) => string, rootDir: string): string | null {
  const extension = path.extname(relativePath).toLowerCase();
  if (!TEXT_EXTENSIONS.has(extension)) return null;
  try {
    const content = readFileImpl(path.resolve(rootDir, relativePath));
    return content.includes('\0') ? null : content;
  } catch {
    return null;
  }
}

/** 启动证据文件 watcher；返回可关闭 handle 与可注入 flush，便于 daemon 生命周期与测试。 */
export function startEvidenceRebindWatcher(options: EvidenceWatcherOptions): EvidenceWatcherHandle {
  const rootDir = path.resolve(options.rootDir);
  const enabled = evidenceWatchEnabled();
  const debounceMs = Math.max(1, options.debounceMs ?? DEFAULT_EVIDENCE_WATCH_DEBOUNCE_MS);
  const watchImpl = options.watchImpl ?? realWatch;
  const readFile = options.readFileImpl ?? ((filePath: string) => readFileSync(filePath, 'utf8'));
  const rebind = options.rebindImpl ?? rebindEvidenceRefsForFile;
  const workspaceId = options.workspaceId ?? workspaceIdForRoot(rootDir);
  const watchers = new Map<string, { close(): void }>();
  const timers = new Map<string, NodeJS.Timeout>();
  let closed = false;

  const flush = async (relativePath: string): Promise<void> => {
    const normalized = normalizeEvidenceWatchPath(rootDir, relativePath);
    if (!normalized) return;
    const timer = timers.get(normalized);
    if (timer) {
      clearTimeout(timer);
      timers.delete(normalized);
    }
    if (closed) return;
    const content = rebindableContent(normalized, readFile, rootDir);
    if (content === null) return;
    try {
      const summary = rebind({ rootDir, path: normalized, newContent: content, workspaceId, source: 'watcher' });
      options.onRebind?.(summary);
    } catch (error) {
      options.onError?.({ path: normalized, error });
    }
  };

  const refreshDirs = (): void => {
    if (closed || !enabled) return;
    for (const dir of collectWatchDirs(rootDir)) {
      if (watchers.has(dir)) continue;
      try {
        watchers.set(dir, watchImpl(dir, (eventType, filename) => {
          if (closed || !filename) return;
          const name = typeof filename === 'string' ? filename : filename.toString('utf8');
          const absolute = path.resolve(dir, name);
          const normalized = normalizeEvidenceWatchPath(rootDir, absolute);
          if (!normalized) return;
          const renamedDir = eventType === 'rename' && isDirectory(absolute);
          if (renamedDir) {
            for (const file of collectRebindableFiles(absolute, rootDir)) {
              const pending = timers.get(file);
              if (pending) clearTimeout(pending);
              const fileTimer = setTimeout(() => void flush(file), debounceMs);
              fileTimer.unref?.();
              timers.set(file, fileTimer);
            }
          } else {
            const previous = timers.get(normalized);
            if (previous) clearTimeout(previous);
            const timer = setTimeout(() => void flush(normalized), debounceMs);
            timer.unref?.();
            timers.set(normalized, timer);
          }
          // 新目录出现时补监听；同事件里的文件仍按自身路径 debounce。
          refreshDirs();
        }));
      } catch (error) {
        options.onError?.({ path: dir, error });
      }
    }
  };

  if (enabled) refreshDirs();
  return {
    enabled,
    get watchedDirs() { return [...watchers.keys()]; },
    close() {
      if (closed) return;
      closed = true;
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
      for (const watcher of watchers.values()) {
        try { watcher.close(); } catch (error) { options.onError?.({ error }); }
      }
      watchers.clear();
    },
    flush,
  };
}

/** daemon 入口的薄封装：保持 main.ts 不增行，并把日志口径集中在这里。 */
export function startDaemonEvidenceWatcher(config: { workspaceRoot: string; workspaceId?: string }, log: (message: string) => void): EvidenceWatcherHandle {
  const handle = startEvidenceRebindWatcher({
    rootDir: config.workspaceRoot,
    workspaceId: config.workspaceId,
    onRebind: (summary) => log(`evidence rebind watcher ${summary.path}: rebound=${summary.rebound.length} stale=${summary.stale.length} unbound=${summary.unbound.length}`),
    onError: (error) => log(`evidence rebind watcher error${error.path ? ` ${error.path}` : ''}: ${error.error instanceof Error ? error.error.message : String(error.error)}`),
  });
  log(`evidence rebind watcher ${handle.enabled ? `enabled dirs=${handle.watchedDirs.length}` : 'disabled (kill switch)'}`);
  return handle;
}
