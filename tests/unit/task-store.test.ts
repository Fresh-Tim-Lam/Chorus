import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { RECORD_SCHEMA, TaskStore } from '../../src/tasks/task-store';

interface RecordedEvent {
  ts: number;
  kind: string;
  task?: string;
  reason?: string;
  agent?: string;
  [key: string]: unknown;
}

const createdRoots: string[] = [];

function newRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-task-store-'));
  createdRoots.push(root);
  return root;
}

function openStore(root: string, now?: () => number): TaskStore {
  return now ? new TaskStore({ rootDir: root, now }) : new TaskStore({ rootDir: root });
}

function readEvents(root: string): RecordedEvent[] {
  const file = path.join(root, '.chorus', 'metrics', 'events.jsonl');
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as RecordedEvent);
}

function readBoard(root: string): Array<Record<string, unknown>> {
  const file = path.join(root, '.chorus', 'tasks', 'board.jsonl');
  return readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as Record<string, unknown>);
}

afterEach(() => {
  for (const root of createdRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('TaskStore persistence', () => {
  it('creates a ready task that survives a process restart', () => {
    const root = newRoot();
    const created = openStore(root, () => 1000).create({
      title: 'boards persist',
      acceptance: 'restart keeps task',
      writeScopes: ['src/tasks', 'tests/unit'],
    });
    expect(created.id).toBe('T-0001');
    expect(created.status).toBe('ready');
    expect(created.writeScopes).toEqual(['src/tasks', 'tests/unit']);
    expect(existsSync(path.join(root, '.chorus', 'tasks', 'board.jsonl'))).toBe(true);

    const reopened = openStore(root);
    expect(reopened.list()).toHaveLength(1);
    expect(reopened.get('T-0001')).toMatchObject({
      title: 'boards persist',
      acceptance: 'restart keeps task',
      status: 'ready',
      revision: 0,
    });
    const journal = readBoard(root);
    expect(journal).toHaveLength(1);
    expect(journal[0]).toMatchObject({ schema: RECORD_SCHEMA, type: 'created' });
    expect(readEvents(root).map((event) => event.kind)).toContain('task.created');
  });

  it('claims once, rejects duplicate claims and persists ownership', () => {
    const root = newRoot();
    const store = openStore(root);
    store.create({ title: 'claimable' });

    const first = store.claim('T-0001', 'agent-a');
    expect(first.ok).toBe(true);
    expect(first.task?.status).toBe('in_progress');
    expect(first.task?.ownerId).toBe('agent-a');
    expect(first.task?.revision).toBe(1);

    const duplicate = store.claim('T-0001', 'agent-b');
    expect(duplicate.ok).toBe(false);
    expect(duplicate.reason).toBe('already-owned');

    const reopened = openStore(root);
    expect(reopened.get('T-0001')).toMatchObject({ status: 'in_progress', ownerId: 'agent-a' });
    expect(readEvents(root).filter((event) => event.kind === 'task.claimed')).toHaveLength(1);
  });

  it('rejects completion without evidence and records the rejection event', () => {
    const root = newRoot();
    const store = openStore(root);
    store.create({ title: 'needs evidence' });
    store.claim('T-0001', 'agent-a');

    const rejected = store.complete('T-0001', 'agent-a', []);
    expect(rejected.ok).toBe(false);
    expect(rejected.reason).toBe('missing-evidence');
    expect(store.get('T-0001')?.status).toBe('in_progress');

    const events = readEvents(root);
    expect(events.some((event) => event.kind === 'task.completion_rejected' && event.task === 'T-0001')).toBe(true);
    expect(events.some((event) => event.kind === 'task.completed')).toBe(false);
    // 拒绝记录不得在回放时改变任务状态。
    expect(openStore(root).get('T-0001')?.status).toBe('in_progress');
  });

  it('rejects absolute and escaping evidence paths, accepts workspace-relative ones', () => {
    const root = newRoot();
    const store = openStore(root);
    store.create({ title: 'path validation' });
    store.claim('T-0001', 'agent-a');

    const invalid = ['/etc/passwd', 'C:\\Windows\\System32\\x.dll', '../outside.txt', 'docs/../../escape.md', '   ', ''];
    for (const candidate of invalid) {
      const result = store.complete('T-0001', 'agent-a', [candidate]);
      expect(result.ok).toBe(false);
      expect(result.reason).toContain('invalid-evidence-path');
    }
    expect(store.get('T-0001')?.status).toBe('in_progress');

    const accepted = store.complete('T-0001', 'agent-a', ['src/tasks/task-store.ts', 'src\\tasks\\workspace-path.ts']);
    expect(accepted.ok).toBe(true);
    expect(accepted.task?.evidence).toEqual(['src/tasks/task-store.ts', 'src/tasks/workspace-path.ts']);
  });

  it('persists write scopes and completion evidence across restart', () => {
    const root = newRoot();
    const store = openStore(root, () => 5000);
    store.create({ title: 'round trip', acceptance: 'state survives', writeScopes: ['src/tasks/', 'tests/unit'] });
    expect(store.get('T-0001')?.writeScopes).toEqual(['src/tasks', 'tests/unit']);

    store.claim('T-0001', 'agent-a');
    const completed = store.complete('T-0001', 'agent-a', ['tests/unit/task-store.test.ts']);
    expect(completed.ok).toBe(true);
    expect(completed.task?.revision).toBe(2);

    const reopened = openStore(root);
    expect(reopened.get('T-0001')).toMatchObject({
      title: 'round trip',
      acceptance: 'state survives',
      status: 'completed',
      ownerId: 'agent-a',
      evidence: ['tests/unit/task-store.test.ts'],
      writeScopes: ['src/tasks', 'tests/unit'],
      completedAt: 5000,
    });
    expect(readEvents(root).map((event) => event.kind)).toEqual(['task.created', 'task.claimed', 'task.completed']);
  });

  it('rejects completion from a non-owner but allows the owner afterwards', () => {
    const root = newRoot();
    const store = openStore(root);
    store.create({ title: 'ownership' });
    store.claim('T-0001', 'agent-a');

    const wrongAgent = store.complete('T-0001', 'agent-b', ['src/tasks/task-store.ts']);
    expect(wrongAgent.ok).toBe(false);
    expect(wrongAgent.reason).toBe('not-owner');
    expect(store.get('T-0001')?.status).toBe('in_progress');

    const owner = store.complete('T-0001', 'agent-a', ['src/tasks/task-store.ts']);
    expect(owner.ok).toBe(true);
    expect(owner.task?.status).toBe('completed');
  });

  it('allocates sequential ids across restarts and rejects duplicate ids', () => {
    const root = newRoot();
    const first = openStore(root);
    expect(first.create({ title: 'one' }).id).toBe('T-0001');
    expect(first.create({ title: 'two' }).id).toBe('T-0002');

    const reopened = openStore(root);
    expect(reopened.create({ title: 'three' }).id).toBe('T-0003');
    expect(() => reopened.create({ title: 'duplicate', id: 'T-0001' })).toThrow(/duplicate id/);
  });
});

describe('TaskStore cross-process safety (F1) and error semantics (F2)', () => {
  it('prevents a stale second instance from double-claiming under the writer lock', () => {
    const root = newRoot();
    const first = openStore(root);
    first.create({ title: 'race target' });
    const stale = openStore(root); // 同一 board 的旧快照，模拟另一个进程
    expect(stale.get('T-0001')?.status).toBe('ready');

    const claimA = first.claim('T-0001', 'agent-a');
    const claimB = stale.claim('T-0001', 'agent-b'); // 锁内重读后必须看到 agent-a
    expect(claimA.ok).toBe(true);
    expect(claimB.ok).toBe(false);
    expect(claimB.reason).toBe('already-owned');

    const reopened = openStore(root);
    expect(reopened.get('T-0001')).toMatchObject({ status: 'in_progress', ownerId: 'agent-a' });
    expect(readEvents(root).filter((event) => event.kind === 'task.claimed')).toHaveLength(1);
    const seqs = readBoard(root).map((record) => record.seq as number);
    expect(new Set(seqs).size).toBe(seqs.length);
  });

  it('never loses tasks or reuses ids when two instances create from the same snapshot', () => {
    const root = newRoot();
    const left = openStore(root);
    const right = openStore(root); // 两实例都从空 board 加载

    const fromLeft = left.create({ title: 'from-left' });
    const fromRight = right.create({ title: 'from-right' });
    expect(fromLeft.id).toBe('T-0001');
    expect(fromRight.id).toBe('T-0002');
    expect(() => right.create({ title: 'explicit duplicate', id: 'T-0001' })).toThrow(/duplicate id/);
    // 异常路径也必须释放锁（withBoardLock 的 finally）。
    expect(existsSync(path.join(root, '.chorus', 'tasks', 'board.lock'))).toBe(false);

    const reopened = openStore(root);
    expect(reopened.list().map((task) => task.id)).toEqual(['T-0001', 'T-0002']);
    expect(reopened.list().map((task) => task.title)).toEqual(['from-left', 'from-right']);
    expect(readEvents(root).filter((event) => event.kind === 'task.created')).toHaveLength(2);
    expect(readBoard(root).map((record) => record.seq)).toEqual([1, 2]);
  });

  it('fails with a clear error when a fresh foreign lock is held', () => {
    const root = newRoot();
    const store = new TaskStore({ rootDir: root, lockTimeoutMs: 100 });
    mkdirSync(path.dirname(store.lockFile), { recursive: true });
    writeFileSync(store.lockFile, '{"pid":123}');

    expect(() => store.create({ title: 'blocked' })).toThrow(/task board locked/);
    expect(existsSync(store.lockFile)).toBe(true); // 不是我们的锁，不能被误删

    rmSync(store.lockFile, { force: true });
    expect(store.create({ title: 'after release' }).id).toBe('T-0001');
  });

  it('recovers from a stale lock left by a crashed process', () => {
    const root = newRoot();
    const store = new TaskStore({ rootDir: root, lockTimeoutMs: 200, lockStaleMs: 500 });
    mkdirSync(path.dirname(store.lockFile), { recursive: true });
    writeFileSync(store.lockFile, '{"pid":1}');
    const old = new Date(Date.now() - 60_000);
    utimesSync(store.lockFile, old, old);

    expect(store.create({ title: 'recovered' }).id).toBe('T-0001');
    expect(existsSync(store.lockFile)).toBe(false);
  });

  it('reports already-completed instead of not-owner on duplicate completion', () => {
    const root = newRoot();
    const store = openStore(root);
    store.create({ title: 'f2' });
    store.claim('T-0001', 'agent-a');
    expect(store.complete('T-0001', 'agent-a', ['src/tasks/task-store.ts']).ok).toBe(true);

    const again = store.complete('T-0001', 'agent-a', ['src/tasks/task-store.ts']);
    expect(again.ok).toBe(false);
    expect(again.reason).toBe('already-completed');

    const byOther = store.complete('T-0001', 'agent-b', ['src/tasks/task-store.ts']);
    expect(byOther.reason).toBe('not-in-progress:completed');
  });

  it('reports not-in-progress when completing a task that was never claimed', () => {
    const root = newRoot();
    const store = openStore(root);
    store.create({ title: 'unclaimed' });
    const result = store.complete('T-0001', 'agent-a', ['src/tasks/task-store.ts']);
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('not-in-progress:ready');
  });
});
