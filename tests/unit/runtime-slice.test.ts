import { afterEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { CommandRecord } from '../../src/contracts/daemon-api';
import type { LeadRuntime, LeadTurnResult } from '../../src/runtime/session/dsh-runtime';
import { runSlice, workerSessionFile } from '../../src/runtime/slice/runtime-slice';
import { readSliceEvents } from '../../src/runtime/slice/slice-events';
import { buildFastLeaderPrompt, parseFastLeaderDecision } from '../../src/runtime/slice/fast-leader';
import { buildWorkerPrompt } from '../../src/runtime/slice/worker-prompt';

const roots: string[] = [];

function newRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-slice-'));
  roots.push(root);
  mkdirSync(path.join(root, '.chorus', 'runtime'), { recursive: true });
  return root;
}

function turn(finalResponse: string, extra: Partial<LeadTurnResult> = {}): LeadTurnResult {
  return {
    finalResponse,
    finishReason: 'completed',
    sessionId: 'session-fake',
    durationMs: 1,
    events: 0,
    notifications: 0,
    resumed: false,
    resumeReason: null,
    ...extra,
  };
}

type ScriptItem = LeadTurnResult | ((prompt: string) => LeadTurnResult | Promise<LeadTurnResult>);

class ScriptedRuntime implements LeadRuntime {
  calls: string[] = [];
  closed = 0;

  constructor(private readonly script: ScriptItem[]) {}

  async runLeadTurn(prompt: string): Promise<LeadTurnResult> {
    this.calls.push(prompt);
    const item = this.script.shift();
    if (item === undefined) throw new Error('unscripted runtime call');
    if (typeof item === 'function') return item(prompt);
    return item;
  }

  async close(): Promise<void> {
    this.closed += 1;
  }
}

function command(text = '你好'): CommandRecord {
  return { id: 'C-0001', text, actor: 'user', status: 'pending', ts: 1 };
}

function fastAnswer(reply: string): ScriptedRuntime {
  return new ScriptedRuntime([turn(JSON.stringify({ route: 'answer', task: '', reply }))]);
}

function fastDelegate(task: string, reply = '收到，我转给 worker 处理。'): ScriptedRuntime {
  return new ScriptedRuntime([turn(JSON.stringify({ route: 'delegate', task, reply }))]);
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('fast leader parsing', () => {
  it('parses strict JSON and tolerates code fences/noise', () => {
    expect(parseFastLeaderDecision('```json\n{"route":"answer","task":"","reply":"直接答"}\n```')).toMatchObject({ route: 'answer', reply: '直接答', fallback: false });
    expect(parseFastLeaderDecision(`前言 noise {"route":"delegate","task":"做 X","reply":"转交"} 后记`)).toMatchObject({ route: 'delegate', task: '做 X', reply: '转交', fallback: false });
  });

  it('falls back to delegate with the original command when parsing fails', () => {
    const decision = parseFastLeaderDecision('抱歉，我不会输出 JSON', { commandText: '帮我总结' });
    expect(decision).toMatchObject({ route: 'delegate', task: '帮我总结', fallback: true });
    expect(decision.reply).not.toBe('');
  });

  it('treats empty answer reply as fallback, not answer success', () => {
    const decision = parseFastLeaderDecision('{"route":"answer","task":"","reply":""}', { commandText: '原文' });
    expect(decision.route).toBe('delegate');
    expect(decision.fallback).toBe(true);
  });

  it('builds prompts with role/contract/worker constraints', () => {
    expect(buildFastLeaderPrompt('用户消息', '简报内容')).toContain('严格 JSON');
    expect(buildFastLeaderPrompt('用户消息', '简报内容')).toContain('简报内容');
    expect(buildWorkerPrompt('任务 X')).toContain('不直接对用户说话');
    expect(buildWorkerPrompt('任务 X')).toContain('任务 X');
  });
});

describe('runSlice', () => {
  it('answer route returns fast reply directly and only closes the fast runtime', async () => {
    const root = newRoot();
    const fast = fastAnswer('你好，我是 Chorus。');
    let workerCreated = false;
    const result = await runSlice(command(), {
      repoRoot: root,
      fastRuntimeFactory: () => fast,
      workerRuntimeFactory: () => {
        workerCreated = true;
        return new ScriptedRuntime([]);
      },
    });
    expect(result).toMatchObject({ route: 'answer', finalResponse: '你好，我是 Chorus。', finishReason: 'completed' });
    expect(fast.calls).toHaveLength(1);
    expect(fast.closed).toBe(1);
    expect(workerCreated).toBe(false);
    const events = readSliceEvents(root).map((event) => event.event);
    expect(events).toEqual(['slice.started', 'fast-leader.completed', 'slice.completed']);
    expect(readSliceEvents(root)[1]).toMatchObject({ route: 'answer', commandId: 'C-0001' });
  });

  it('delegate route runs one worker, composes a human-readable result, closes both runtimes', async () => {
    const root = newRoot();
    const fast = fastDelegate('计算 6*7 并给出结果', '收到，我让 worker 算一下。');
    const worker = new ScriptedRuntime([turn('42')]);
    const result = await runSlice(command('6*7 等于多少？'), {
      repoRoot: root,
      briefText: '工作区：Chorus',
      fastRuntimeFactory: () => fast,
      workerRuntimeFactory: () => worker,
    });
    expect(result.route).toBe('delegate');
    expect(result.finalResponse).toContain('收到，我让 worker 算一下。');
    expect(result.finalResponse).toContain('执行结果：');
    expect(result.finalResponse).toContain('42');
    expect(fast.calls[0]).toContain('严格 JSON');
    expect(fast.calls[0]).toContain('工作区：Chorus');
    expect(worker.calls[0]).toContain('计算 6*7');
    expect(worker.calls[0]).toContain('不直接对用户说话');
    expect(result.slowReview).toBe(false);
    expect(result.slowLeaderStatus).toBe('skipped');
    expect(fast.closed).toBe(1);
    expect(worker.closed).toBe(1);
    const events = readSliceEvents(root).map((event) => event.event);
    expect(events).toEqual(['slice.started', 'fast-leader.completed', 'slow-leader.skipped', 'worker.started', 'worker.completed', 'slice.completed']);
    expect(workerSessionFile(root)).toBe(path.join(root, '.chorus', 'runtime', 'worker-session.json'));
  });

  it('marks max-tokens worker output as truncated instead of presenting a complete answer', async () => {
    const root = newRoot();
    const fast = fastDelegate('写一份很长的迁移方案');
    const worker = new ScriptedRuntime([turn('方案写到一半', { finishReason: 'max-tokens' })]);
    const result = await runSlice(command('写迁移方案'), {
      repoRoot: root,
      fastRuntimeFactory: () => fast,
      workerRuntimeFactory: () => worker,
    });
    expect(result.truncated).toBe(true);
    expect(result.finishReason).toBe('max-tokens');
    expect(result.finalResponse).toContain('结果末尾可能被截断');
  });

  it('invalid JSON falls back to delegate using the original command text', async () => {
    const root = newRoot();
    const fast = new ScriptedRuntime([turn('这不是 JSON，也没有路由')]);
    const worker = new ScriptedRuntime([turn('已完成')]);
    const result = await runSlice(command('帮我做总结'), { repoRoot: root, fastRuntimeFactory: () => fast, workerRuntimeFactory: () => worker });
    expect(result.route).toBe('delegate');
    expect(worker.calls[0]).toContain('帮我做总结');
    const fastEvent = readSliceEvents(root).find((event) => event.event === 'fast-leader.completed');
    expect(fastEvent).toMatchObject({ route: 'delegate', fallback: true });
  });

  it('worker failure fails the slice, records slice.failed, and closes both runtimes', async () => {
    const root = newRoot();
    const fast = fastDelegate('做一件会失败的事');
    const worker = new ScriptedRuntime([
      () => {
        throw Object.assign(new Error('worker boom sk-secretvalue123'), { name: 'WorkerError', category: 'runtime-exit' });
      },
    ]);
    await expect(runSlice(command(), { repoRoot: root, fastRuntimeFactory: () => fast, workerRuntimeFactory: () => worker })).rejects.toThrow(/worker boom/);
    expect(fast.closed).toBe(1);
    expect(worker.closed).toBe(1);
    const events = readSliceEvents(root);
    const failed = events.find((event) => event.event === 'slice.failed');
    expect(failed).toMatchObject({ phase: 'slice', error: { name: 'WorkerError', category: 'runtime-exit' } });
    expect(failed?.error?.message).not.toContain('sk-secretvalue123');
    expect(events.some((event) => event.event === 'slice.completed')).toBe(false);
  });

  it('empty worker result fails instead of faking a completed result', async () => {
    const root = newRoot();
    const fast = fastDelegate('空结果任务');
    const worker = new ScriptedRuntime([turn('   ')]);
    await expect(runSlice(command(), { repoRoot: root, fastRuntimeFactory: () => fast, workerRuntimeFactory: () => worker })).rejects.toThrow(/empty result/);
    expect(readSliceEvents(root).some((event) => event.event === 'slice.failed')).toBe(true);
    expect(worker.closed).toBe(1);
  });

  it('fails before running when the event log cannot be written', async () => {
    const root = mkdtempSync(path.join(tmpdir(), 'chorus-slice-eventfail-'));
    roots.push(root);
    mkdirSync(path.join(root, '.chorus'), { recursive: true });
    writeFileSync(path.join(root, '.chorus', 'runtime'), 'not a directory');
    let fastCreated = false;
    await expect(
      runSlice(command(), {
        repoRoot: root,
        fastRuntimeFactory: () => {
          fastCreated = true;
          return fastAnswer('不会被调用');
        },
      }),
    ).rejects.toThrow();
    expect(fastCreated).toBe(false);
  });

  it('fast leader finishReason=error fails without starting worker', async () => {
    const root = newRoot();
    const fast = new ScriptedRuntime([turn('模型拒绝', { finishReason: 'error' })]);
    let workerCreated = false;
    await expect(
      runSlice(command(), {
        repoRoot: root,
        fastRuntimeFactory: () => fast,
        workerRuntimeFactory: () => {
          workerCreated = true;
          return new ScriptedRuntime([]);
        },
      }),
    ).rejects.toThrow(/finishReason=error/);
    expect(workerCreated).toBe(false);
    expect(fast.closed).toBe(1);
    expect(readSliceEvents(root).some((event) => event.event === 'slice.failed')).toBe(true);
  });
});
