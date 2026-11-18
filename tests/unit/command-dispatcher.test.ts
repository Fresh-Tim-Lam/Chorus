import { afterEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { CommandDispatcher } from '../../src/runtime/command-dispatcher';
import { DshRuntimeError, type LeadRuntime, type LeadTurnOptions, type LeadTurnResult } from '../../src/runtime/dsh-runtime';

const roots: string[] = [];

function newRepo(commands: Array<{ id: string; text: string }>): string {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-dispatch-'));
  roots.push(root);
  mkdirSync(path.join(root, '.chorus'), { recursive: true });
  const lines = commands.map((command, index) =>
    JSON.stringify({ id: command.id, text: command.text, actor: 'user', status: 'pending', ts: 1000 + index }),
  );
  writeFileSync(path.join(root, '.chorus', 'commands.jsonl'), `${lines.join('\n')}\n`);
  return root;
}

type Behavior = 'success' | 'failure' | 'error-finish';

class FakeRuntime implements LeadRuntime {
  calls: string[] = [];
  closed = 0;

  constructor(private readonly behavior: Behavior = 'success', private readonly delayMs = 0) {}

  async runLeadTurn(prompt: string, _options?: LeadTurnOptions): Promise<LeadTurnResult> {
    this.calls.push(prompt);
    if (this.delayMs > 0) await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    if (this.behavior === 'failure') throw new DshRuntimeError('auth', 'fake auth failure: invalid api key');
    if (this.behavior === 'error-finish') {
      return { finalResponse: 'model refused', finishReason: 'error', sessionId: 'session-fake', durationMs: 1, events: 0, notifications: 0 };
    }
    return { finalResponse: 'CHORUS_LEAD_OK', finishReason: 'completed', sessionId: 'session-fake', durationMs: 12, events: 2, notifications: 3 };
  }

  async close(): Promise<void> {
    this.closed += 1;
  }
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('CommandDispatcher', () => {
  it('returns not-found for unknown command ids', () => {
    const root = newRepo([{ id: 'C-0001', text: 'hello' }]);
    const runtime = new FakeRuntime();
    const dispatcher = new CommandDispatcher({ repoRoot: root, createRuntime: () => runtime, defaultTimeoutMs: 1000 });
    expect(dispatcher.dispatch('C-9999')).toMatchObject({ kind: 'not-found', commandId: 'C-9999' });
  });

  it('runs a command to completion and appends running + completed results without touching commands.jsonl', async () => {
    const root = newRepo([{ id: 'C-0001', text: '只回复 CHORUS_LEAD_OK，不要修改任何文件' }]);
    const commandsBefore = readFileSync(path.join(root, '.chorus', 'commands.jsonl'), 'utf8');
    const runtime = new FakeRuntime('success');
    const dispatcher = new CommandDispatcher({ repoRoot: root, createRuntime: () => runtime, defaultTimeoutMs: 1000 });

    const outcome = dispatcher.dispatch('C-0001');
    expect(outcome).toMatchObject({ kind: 'accepted', commandId: 'C-0001', status: 'running' });
    expect(dispatcher.getResult('C-0001')?.status).toBe('running');

    const settled = await dispatcher.waitForSettled('C-0001', { timeoutMs: 2000, pollMs: 10 });
    expect(settled).toMatchObject({
      commandId: 'C-0001',
      status: 'completed',
      result: 'CHORUS_LEAD_OK',
      finishReason: 'completed',
      sessionId: 'session-fake',
    });
    expect(runtime.calls).toEqual(['只回复 CHORUS_LEAD_OK，不要修改任何文件']);
    expect(runtime.closed).toBe(1);

    const resultLines = readFileSync(path.join(root, '.chorus', 'command-results.jsonl'), 'utf8').trim().split('\n');
    expect(resultLines).toHaveLength(2);
    expect(JSON.parse(resultLines[0] ?? '{}')).toMatchObject({ commandId: 'C-0001', status: 'running' });
    expect(JSON.parse(resultLines[1] ?? '{}')).toMatchObject({ commandId: 'C-0001', status: 'completed', result: 'CHORUS_LEAD_OK' });
    expect(readFileSync(path.join(root, '.chorus', 'commands.jsonl'), 'utf8')).toBe(commandsBefore);
  });

  it('records failed results without faking success', async () => {
    const root = newRepo([{ id: 'C-0001', text: 'fail please' }]);
    const runtime = new FakeRuntime('failure');
    const dispatcher = new CommandDispatcher({ repoRoot: root, createRuntime: () => runtime, defaultTimeoutMs: 1000 });
    dispatcher.dispatch('C-0001');
    const settled = await dispatcher.waitForSettled('C-0001', { timeoutMs: 2000, pollMs: 10 });
    expect(settled?.status).toBe('failed');
    expect(settled?.result).toBeUndefined();
    expect(settled?.error).toMatchObject({ category: 'auth' });
    expect(runtime.closed).toBe(1);
  });

  it('treats finishReason=error as failed instead of completed', async () => {
    const root = newRepo([{ id: 'C-0001', text: 'refuse' }]);
    const runtime = new FakeRuntime('error-finish');
    const dispatcher = new CommandDispatcher({ repoRoot: root, createRuntime: () => runtime, defaultTimeoutMs: 1000 });
    dispatcher.dispatch('C-0001');
    const settled = await dispatcher.waitForSettled('C-0001', { timeoutMs: 2000, pollMs: 10 });
    expect(settled?.status).toBe('failed');
    expect(settled?.error?.category).toBe('protocol');
  });

  it('is idempotent: a settled command cannot be dispatched again', async () => {
    const root = newRepo([{ id: 'C-0001', text: 'hello' }]);
    const runtime = new FakeRuntime('success');
    const dispatcher = new CommandDispatcher({ repoRoot: root, createRuntime: () => runtime, defaultTimeoutMs: 1000 });
    dispatcher.dispatch('C-0001');
    await dispatcher.waitForSettled('C-0001', { timeoutMs: 2000, pollMs: 10 });
    const second = dispatcher.dispatch('C-0001');
    expect(second).toMatchObject({ kind: 'conflict', reason: 'already-dispatched', status: 'completed' });
    expect(runtime.calls).toHaveLength(1);
  });

  it('rejects concurrent dispatches: one Lead session at a time, one execution per id', async () => {
    const root = newRepo([
      { id: 'C-0001', text: 'first' },
      { id: 'C-0002', text: 'second' },
    ]);
    const runtime = new FakeRuntime('success', 80);
    const dispatcher = new CommandDispatcher({ repoRoot: root, createRuntime: () => runtime, defaultTimeoutMs: 1000 });

    const first = dispatcher.dispatch('C-0001');
    const second = dispatcher.dispatch('C-0002');
    const duplicate = dispatcher.dispatch('C-0001');
    expect(first.kind).toBe('accepted');
    expect(second).toMatchObject({ kind: 'conflict', reason: 'runtime-busy' });
    expect(duplicate).toMatchObject({ kind: 'conflict' });

    await dispatcher.waitForSettled('C-0001', { timeoutMs: 3000, pollMs: 10 });
    expect(runtime.calls).toHaveLength(1);
    const after = dispatcher.dispatch('C-0002');
    expect(after.kind).toBe('accepted');
    await dispatcher.waitForSettled('C-0002', { timeoutMs: 3000, pollMs: 10 });
    expect(runtime.calls).toHaveLength(2);
    expect(runtime.closed).toBe(2);
  });
});
