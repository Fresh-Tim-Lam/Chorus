import { afterEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { CommandStore, isRuntimeCommand } from '../../src/runtime/dispatch/command-store';
import { CommandDispatcher, type ExecuteTurnResult } from '../../src/runtime/dispatch/command-dispatcher';
import { CommandResultStore } from '../../src/runtime/dispatch/command-results';
import { RuntimeQueue } from '../../src/runtime/dispatch/runtime-queue';
import type { LeadRuntime, LeadTurnResult } from '../../src/runtime/session/dsh-runtime';

const roots: string[] = [];

function newRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-queue-'));
  roots.push(root);
  mkdirSync(path.join(root, '.chorus'), { recursive: true });
  return root;
}

function turn(finalResponse: string): ExecuteTurnResult {
  return {
    finalResponse,
    finishReason: 'completed',
    sessionId: 'session-queue',
    durationMs: 1,
    events: 0,
    notifications: 0,
    resumed: false,
    resumeReason: null,
    route: 'answer',
  };
}

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void; reject: (error: unknown) => void } {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function waitFor(check: () => boolean, timeoutMs = 3000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() <= deadline) {
    if (check()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error('waitFor timeout');
}

class NoopRuntime implements LeadRuntime {
  async runLeadTurn(): Promise<LeadTurnResult> {
    throw new Error('should not be called: executeTurn provided');
  }

  async close(): Promise<void> {
    /* noop */
  }
}

interface Harness {
  root: string;
  store: CommandStore;
  results: CommandResultStore;
  queue: RuntimeQueue;
}

function createHarness(root: string, handler: (commandId: string) => Promise<ExecuteTurnResult>): Harness {
  const store = new CommandStore({ rootDir: root });
  const results = new CommandResultStore({ rootDir: root });
  let queue: RuntimeQueue | null = null;
  const dispatcher = new CommandDispatcher({
    repoRoot: root,
    createRuntime: () => new NoopRuntime(),
    onSettled: (commandId) => queue?.handleSettled(commandId),
  });
  queue = new RuntimeQueue({
    repoRoot: root,
    dispatcher,
    executeTurnFactory: (command) => handler(command.id),
  });
  return { root, store, results, queue };
}

function appendRuntime(store: CommandStore, text: string) {
  return store.appendCommand(text, 'user', { channel: 'runtime' });
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('RuntimeQueue', () => {
  it('serializes runtime commands and pumps the next one after completion', async () => {
    const root = newRoot();
    const gates = new Map<string, ReturnType<typeof deferred<ExecuteTurnResult>>>();
    const calls: string[] = [];
    const harness = createHarness(root, (commandId) => {
      calls.push(commandId);
      const gate = deferred<ExecuteTurnResult>();
      gates.set(commandId, gate);
      return gate.promise;
    });
    const first = appendRuntime(harness.store, '第一条');
    const second = appendRuntime(harness.store, '第二条');
    const third = appendRuntime(harness.store, '第三条');

    expect(harness.queue.enqueue(first)).toMatchObject({ status: 'running', queued: false });
    expect(harness.queue.enqueue(second)).toMatchObject({ status: 'queued', queued: true });
    expect(harness.queue.enqueue(third)).toMatchObject({ status: 'queued', queued: true });
    expect(harness.queue.getState()).toMatchObject({ depth: 2, running: first.id, queued: [second.id, third.id] });
    expect(calls).toEqual([first.id]);

    gates.get(first.id)?.resolve(turn('第一条结果'));
    await waitFor(() => calls.length === 2);
    expect(harness.queue.getState()).toMatchObject({ depth: 1, running: second.id, queued: [third.id] });
    gates.get(second.id)?.resolve(turn('第二条结果'));
    await waitFor(() => calls.length === 3);
    expect(harness.queue.getState()).toMatchObject({ depth: 0, running: third.id, queued: [] });
    gates.get(third.id)?.resolve(turn('第三条结果'));
    await waitFor(() => harness.queue.getState().running === null);
    expect(harness.queue.getState()).toMatchObject({ depth: 0, running: null, queued: [] });
    expect(harness.results.get(first.id)?.status).toBe('completed');
    expect(harness.results.get(second.id)?.status).toBe('completed');
    expect(harness.results.get(third.id)?.status).toBe('completed');
  });

  it('pumps pending commands in C-id order while busy', async () => {
    const root = newRoot();
    const gates = new Map<string, ReturnType<typeof deferred<ExecuteTurnResult>>>();
    const calls: string[] = [];
    const harness = createHarness(root, (commandId) => {
      calls.push(commandId);
      const gate = deferred<ExecuteTurnResult>();
      gates.set(commandId, gate);
      return gate.promise;
    });
    const first = appendRuntime(harness.store, 'first');
    const laterA = appendRuntime(harness.store, 'third');
    const laterB = appendRuntime(harness.store, 'fourth');
    harness.queue.enqueue(first);
    // 先入队较大 id（C-0003），再入队较小 id（C-0002）：队列应按 C-id 排序而非调用顺序。
    harness.queue.enqueue(laterB);
    harness.queue.enqueue(laterA);
    // 创建一个更小 id 的 runtime 命令需要重新追加；这里用命令日志中已有顺序验证恢复排序即可。
    gates.get(first.id)?.resolve(turn('done-1'));
    await waitFor(() => calls.length === 2);
    // 队列按入队时 C-id 排序：laterA(id 更小) 先于 laterB。
    expect(calls).toEqual([first.id, laterA.id]);
    gates.get(laterA.id)?.resolve(turn('done-2'));
    await waitFor(() => calls.length === 3);
    expect(calls).toEqual([first.id, laterA.id, laterB.id]);
    gates.get(laterB.id)?.resolve(turn('done-3'));
    await waitFor(() => harness.queue.getState().running === null);
  });

  it('does not auto-retry a failed command; continues with the next queued command', async () => {
    const root = newRoot();
    const calls: string[] = [];
    const harness = createHarness(root, async (commandId) => {
      calls.push(commandId);
      if (commandId === 'C-0001') throw new Error('worker boom');
      return turn('第二条成功');
    });
    const failing = appendRuntime(harness.store, '会失败');
    const next = appendRuntime(harness.store, '下一条');
    harness.queue.enqueue(failing);
    harness.queue.enqueue(next);
    await waitFor(() => calls.length === 2);
    await waitFor(() => harness.queue.getState().running === null);
    expect(harness.results.get(failing.id)).toMatchObject({ status: 'failed' });
    expect(harness.results.get(next.id)).toMatchObject({ status: 'completed' });
    expect(calls.filter((id) => id === failing.id)).toHaveLength(1);
    expect(harness.queue.getState().queued).toEqual([]);
    expect(harness.queue.enqueue(failing)).toMatchObject({ status: 'rejected', reason: 'already-settled' });
  });

  it('recovery queues only runtime commands without results; legacy/interrupted/completed are ignored', async () => {
    const root = newRoot();
    const calls: string[] = [];
    const harness = createHarness(root, async (commandId) => {
      calls.push(commandId);
      return turn(`恢复结果 ${commandId}`);
    });
    const pendingRuntime = appendRuntime(harness.store, '恢复 pending');
    const legacy = harness.store.appendCommand('legacy 不自动跑', 'user');
    const interrupted = appendRuntime(harness.store, '已被中断的不重跑');
    const done = appendRuntime(harness.store, '已完成的不重跑');
    const interruptedStart = harness.results.start(interrupted.id);
    expect(interruptedStart.started).toBe(true);
    harness.results.fail(interrupted.id, { error: { category: 'interrupted', name: 'DaemonRestartError', message: 'daemon restarted' }, durationMs: 1 });
    const doneStart = harness.results.start(done.id);
    expect(doneStart.started).toBe(true);
    harness.results.complete(done.id, { result: 'done', finishReason: 'completed', sessionId: 's', durationMs: 1 });

    const recovered = harness.queue.recover();
    expect(recovered).toEqual([pendingRuntime.id]);
    await waitFor(() => calls.length === 1);
    await waitFor(() => harness.queue.getState().running === null);
    expect(calls).toEqual([pendingRuntime.id]);
    expect(harness.results.get(pendingRuntime.id)?.status).toBe('completed');
    expect(harness.results.get(legacy.id)).toBeUndefined();
    expect(isRuntimeCommand(legacy)).toBe(false);
    expect(harness.results.get(interrupted.id)?.status).toBe('failed');
    expect(calls).not.toContain(interrupted.id);
    expect(calls).not.toContain(done.id);
  });

  it('rejects legacy commands from the runtime queue', () => {
    const root = newRoot();
    const harness = createHarness(root, async () => turn('x'));
    const legacy = harness.store.appendCommand('legacy', 'user');
    expect(harness.queue.enqueue(legacy)).toMatchObject({ status: 'rejected', reason: 'not-runtime', queued: false });
    expect(harness.queue.getState()).toMatchObject({ depth: 0, running: null, queued: [] });
  });
});
