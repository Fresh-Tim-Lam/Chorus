import { afterEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { CommandDispatcher } from '../../src/runtime/dispatch/command-dispatcher';
import { CommandStore } from '../../src/runtime/dispatch/command-store';
import type { CommandRecord } from '../../src/contracts/daemon-api';
import type { LeadRuntime, LeadTurnResult } from '../../src/runtime/session/dsh-runtime';
import { runSlice } from '../../src/runtime/slice/runtime-slice';
import { readSliceEvents } from '../../src/runtime/slice/slice-events';

const roots: string[] = [];

function newRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-slow-slice-'));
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

function command(text = '用户消息'): CommandRecord {
  return { id: 'C-0001', text, actor: 'user', status: 'pending', ts: 1 };
}

function fastDelegate(task: string, options: { slowReview?: boolean; slowQuestion?: string; reply?: string } = {}): ScriptedRuntime {
  const body: Record<string, unknown> = { route: 'delegate', task, reply: options.reply ?? '收到，我让 worker 处理。' };
  if (options.slowReview !== undefined) body.slowReview = options.slowReview;
  if (options.slowQuestion !== undefined) body.slowQuestion = options.slowQuestion;
  return new ScriptedRuntime([turn(JSON.stringify(body))]);
}

const REVIEW_TEXT = '关键假设：任务范围可能过大。\n风险与反例：可能破坏归档兼容性。\n替代方案：先 dry-run。\nSLOW_REVIEW_DISSENT: yes';

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('runSlice slow leader branch', () => {
  it('triggers exactly one slow review before worker, injects non-approval opinion, and marks dissent', async () => {
    const root = newRoot();
    const fast = fastDelegate('重构 schema', { slowReview: true, slowQuestion: '是否有不可逆风险？' });
    const slow = new ScriptedRuntime([turn(REVIEW_TEXT)]);
    const worker = new ScriptedRuntime([turn('已完成 dry-run')]);
    const order: string[] = [];
    const result = await runSlice(command('高风险 schema 重构'), {
      repoRoot: root,
      briefText: '工作区简报',
      fastRuntimeFactory: () => {
        order.push('fast');
        return fast;
      },
      slowRuntimeFactory: () => {
        order.push('slow');
        return slow;
      },
      workerRuntimeFactory: () => {
        order.push('worker');
        return worker;
      },
    });
    expect(order).toEqual(['fast', 'slow', 'worker']);
    expect(slow.calls).toHaveLength(1);
    expect(slow.calls[0]).toContain('高风险 schema 重构');
    expect(slow.calls[0]).toContain('重构 schema');
    expect(slow.calls[0]).toContain('是否有不可逆风险？');
    expect(slow.calls[0]).toContain('工作区简报');
    expect(worker.calls[0]).toContain('慢 leader 非审批意见');
    expect(worker.calls[0]).toContain('关键假设：任务范围可能过大');
    expect(worker.calls[0]).toContain('可能破坏归档兼容性');
    expect(worker.calls[0]).toContain('替代方案：先 dry-run');
    expect(result).toMatchObject({ route: 'delegate', slowReview: true, slowLeaderStatus: 'completed', slowLeaderDissent: true });
    expect(result.finalResponse).toContain('慢 leader 异议/风险');
    expect(result.finalResponse).toContain('可能破坏归档兼容性');
    const events = readSliceEvents(root);
    expect(events.map((event) => event.event)).toEqual([
      'slice.started',
      'fast-leader.completed',
      'slow-leader.started',
      'slow-leader.completed',
      'worker.started',
      'worker.completed',
      'slice.completed',
    ]);
    expect(events.find((event) => event.event === 'slow-leader.completed')).toMatchObject({
      phase: 'slow-leader',
      route: 'delegate',
      dissent: true,
      sessionId: 'session-fake',
    });
    expect(fast.closed).toBe(1);
    expect(slow.closed).toBe(1);
    expect(worker.closed).toBe(1);
  });

  it('does not trigger slow leader for normal delegate; emits skipped and no slow runtime', async () => {
    const root = newRoot();
    const fast = fastDelegate('计算 6*7');
    const worker = new ScriptedRuntime([turn('42')]);
    let slowCreated = false;
    const result = await runSlice(command('6*7 等于多少'), {
      repoRoot: root,
      fastRuntimeFactory: () => fast,
      slowRuntimeFactory: () => {
        slowCreated = true;
        return new ScriptedRuntime([]);
      },
      workerRuntimeFactory: () => worker,
    });
    expect(slowCreated).toBe(false);
    expect(result).toMatchObject({ route: 'delegate', slowReview: false, slowLeaderStatus: 'skipped', slowLeaderDissent: false });
    expect(result.finalResponse).not.toContain('慢 leader');
    expect(worker.calls[0]).not.toContain('慢 leader');
    const events = readSliceEvents(root).map((event) => event.event);
    expect(events).toContain('slow-leader.skipped');
    expect(events).not.toContain('slow-leader.started');
  });

  it('does not trigger slow leader for answer route', async () => {
    const root = newRoot();
    const fast = new ScriptedRuntime([turn(JSON.stringify({ route: 'answer', task: '', reply: '直接回答' }))]);
    let slowCreated = false;
    const result = await runSlice(command('你好'), {
      repoRoot: root,
      fastRuntimeFactory: () => fast,
      slowRuntimeFactory: () => {
        slowCreated = true;
        return new ScriptedRuntime([]);
      },
    });
    expect(slowCreated).toBe(false);
    expect(result).toMatchObject({ route: 'answer', slowReview: false, slowLeaderStatus: 'skipped' });
    expect(readSliceEvents(root).some((event) => event.event.startsWith('slow-leader.'))).toBe(false);
  });

  it('continues worker on slow leader failure, records sanitized failure, and marks result', async () => {
    const root = newRoot();
    const fast = fastDelegate('高风险操作', { slowReview: true, slowQuestion: '安全边界？' });
    const slow = new ScriptedRuntime([
      () => {
        throw Object.assign(new Error('slow timeout sk-secretvalue123'), { name: 'SlowTimeout', category: 'timeout' });
      },
    ]);
    const worker = new ScriptedRuntime([turn('worker 结果')]);
    const result = await runSlice(command('执行高风险操作'), {
      repoRoot: root,
      fastRuntimeFactory: () => fast,
      slowRuntimeFactory: () => slow,
      workerRuntimeFactory: () => worker,
    });
    expect(result).toMatchObject({ route: 'delegate', slowReview: true, slowLeaderStatus: 'failed', slowLeaderDissent: false });
    expect(result.finalResponse).toContain('慢 leader 审查未完成/失败');
    expect(result.finalResponse).toContain('已继续 worker');
    expect(result.finalResponse).not.toContain('sk-secretvalue123');
    expect(worker.calls[0]).toContain('慢 leader 审查未完成/失败');
    expect(worker.calls[0]).toContain('timeout');
    expect(worker.calls[0]).not.toContain('sk-secretvalue123');
    const events = readSliceEvents(root);
    const failed = events.find((event) => event.event === 'slow-leader.failed');
    expect(failed).toMatchObject({ phase: 'slow-leader', error: { name: 'SlowTimeout', category: 'timeout' } });
    expect(failed?.error?.message).not.toContain('sk-secretvalue123');
    expect(events.some((event) => event.event === 'slow-leader.completed')).toBe(false);
    expect(events.some((event) => event.event === 'worker.completed')).toBe(true);
    expect(slow.closed).toBe(1);
    expect(worker.closed).toBe(1);
  });

  it('persists slow review metadata through CommandDispatcher result store', async () => {
    const root = newRoot();
    const store = new CommandStore({ rootDir: root });
    const pending = store.appendCommand('高风险变更', 'user', { channel: 'runtime' });
    const fast = fastDelegate('高风险变更执行', { slowReview: true, slowQuestion: '安全？' });
    const slow = new ScriptedRuntime([turn(REVIEW_TEXT)]);
    const worker = new ScriptedRuntime([turn('执行完成')]);
    const dispatcher = new CommandDispatcher({
      repoRoot: root,
      createRuntime: () => new ScriptedRuntime([]),
    });
    const outcome = dispatcher.dispatch(pending.id, {
      executeTurn: () =>
        runSlice(pending, {
          repoRoot: root,
          fastRuntimeFactory: () => fast,
          slowRuntimeFactory: () => slow,
          workerRuntimeFactory: () => worker,
        }),
    });
    expect(outcome.kind).toBe('accepted');
    const deadline = Date.now() + 3000;
    let record = dispatcher.getResult(pending.id);
    while (Date.now() < deadline && (record === undefined || record.status === 'running')) {
      await new Promise((resolve) => setTimeout(resolve, 20));
      record = dispatcher.getResult(pending.id);
    }
    expect(record).toMatchObject({
      status: 'completed',
      route: 'delegate',
      slowReview: true,
      slowLeaderStatus: 'completed',
      slowLeaderDissent: true,
    });
  });
});
