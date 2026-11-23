import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_EVIDENCE_WATCH_DEBOUNCE_MS,
  evidenceWatchEnabled,
  normalizeEvidenceWatchPath,
  startEvidenceRebindWatcher,
  type WatchListener,
} from '../../src/daemon/evidence/evidence-watch.js';
import type { RebindSummary } from '../../src/daemon/decisions/evidence-rebind.js';

const roots: string[] = [];
const makeRoot = (): string => {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-evidence-watch-'));
  roots.push(root);
  mkdirSync(path.join(root, 'docs'), { recursive: true });
  mkdirSync(path.join(root, 'evidence'), { recursive: true });
  return root;
};
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

const summary = (relativePath: string): RebindSummary => ({
  workspaceId: 'chorus', path: relativePath, rebound: ['D-1'], stale: [], unbound: [],
  decisionIds: ['D-1'], skipped: 0, source: 'watcher', reviewRequired: true,
  consumerIds: ['D-1'], at: 1, records: 1,
});

describe('D-141 evidence watcher', () => {
  it('normalizes only docs/evidence text paths and rejects self-trigger noise', () => {
    const root = makeRoot();
    expect(normalizeEvidenceWatchPath(root, path.join(root, 'docs/a.md'))).toBe('docs/a.md');
    expect(normalizeEvidenceWatchPath(root, 'evidence/x.json')).toBe('evidence/x.json');
    expect(normalizeEvidenceWatchPath(root, '.chorus/evidence-bindings.jsonl')).toBeNull();
    expect(normalizeEvidenceWatchPath(root, 'artifacts/tmp/a.md')).toBeNull();
    expect(normalizeEvidenceWatchPath(root, 'docs/../node_modules/a.md')).toBeNull();
    expect(normalizeEvidenceWatchPath(root, path.join(tmpdir(), 'outside.md'))).toBeNull();
    expect(normalizeEvidenceWatchPath(root, 'docs/evidence-bindings.jsonl')).toBeNull();
  });

  it('respects kill switch', () => {
    expect(evidenceWatchEnabled({})).toBe(true);
    expect(evidenceWatchEnabled({ CHORUS_EVIDENCE_REBIND_WATCH: ' OFF ' })).toBe(false);
    expect(DEFAULT_EVIDENCE_WATCH_DEBOUNCE_MS).toBeGreaterThanOrEqual(300);
  });

  it('debounces same-file events and calls rebind with normalized path', async () => {
    const root = makeRoot();
    const listeners: Array<{ dir: string; listener: WatchListener }> = [];
    const calls: string[] = [];
    const handle = startEvidenceRebindWatcher({
      rootDir: root,
      workspaceId: 'chorus',
      debounceMs: 20,
      watchImpl: (dir, listener) => {
        listeners.push({ dir, listener });
        return { close() {} };
      },
      readFileImpl: () => 'inserted line\n### 3.6 metrics kind',
      rebindImpl: (options) => { calls.push(options.path); return summary(options.path); },
    });
    expect(handle.enabled).toBe(true);
    expect(handle.watchedDirs.length).toBe(2);
    const docs = listeners.find((entry) => entry.dir === path.join(root, 'docs'));
    expect(docs).toBeDefined();
    docs?.listener('change', 'a.md');
    docs?.listener('change', 'a.md');
    docs?.listener('change', 'a.md');
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(calls).toEqual(['docs/a.md']);
    handle.close();
  });

  it('ignores non-watched files and supplements new directories', async () => {
    const root = makeRoot();
    const listeners: Array<{ dir: string; listener: WatchListener }> = [];
    const calls: string[] = [];
    const handle = startEvidenceRebindWatcher({
      rootDir: root,
      workspaceId: 'chorus',
      debounceMs: 20,
      watchImpl: (dir, listener) => {
        listeners.push({ dir, listener });
        return { close() {} };
      },
      readFileImpl: () => 'content',
      rebindImpl: (options) => { calls.push(options.path); return summary(options.path); },
    });
    const docs = listeners.find((entry) => entry.dir === path.join(root, 'docs'));
    docs?.listener('change', 'skip.png');
    mkdirSync(path.join(root, 'docs', 'nested'), { recursive: true });
    writeFileSync(path.join(root, 'docs', 'nested', 'b.md'), 'content', 'utf8');
    docs?.listener('rename', 'nested');
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(calls).toEqual(['docs/nested/b.md']);
    expect(listeners.some((entry) => entry.dir === path.join(root, 'docs', 'nested'))).toBe(true);
    handle.close();
  });

  it('close stops future flushes', async () => {
    const root = makeRoot();
    let calls = 0;
    const handle = startEvidenceRebindWatcher({
      rootDir: root,
      workspaceId: 'chorus',
      debounceMs: 20,
      watchImpl: () => ({ close() {} }),
      readFileImpl: () => 'content',
      rebindImpl: (options) => { calls += 1; return summary(options.path); },
    });
    handle.close();
    await handle.flush('docs/a.md');
    expect(calls).toBe(0);
  });
});
