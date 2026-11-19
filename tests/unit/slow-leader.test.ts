import { afterEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { LeadRuntime, LeadTurnResult } from '../../src/runtime/session/dsh-runtime';
import { buildFastLeaderPrompt, parseFastLeaderDecision } from '../../src/runtime/slice/fast-leader';
import { leadSessionFile } from '../../src/runtime/session/lead-session';
import { workerSessionFile } from '../../src/runtime/slice/runtime-slice';
import {
  buildSlowLeaderPrompt,
  defaultSlowLeaderFactory,
  executeSlowLeaderReview,
  formatSlowLeaderResultNote,
  parseSlowLeaderDissent,
  slowLeaderSessionFile,
  type SlowLeaderOutcome,
} from '../../src/runtime/slice/slow-leader';

const roots: string[] = [];

function newRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), 'chorus-slow-'));
  roots.push(root);
  mkdirSync(path.join(root, '.chorus', 'runtime'), { recursive: true });
  return root;
}

function turn(finalResponse: string, extra: Partial<LeadTurnResult> = {}): LeadTurnResult {
  return {
    finalResponse,
    finishReason: 'completed',
    sessionId: 'session-slow',
    durationMs: 1,
    events: 0,
    notifications: 0,
    resumed: false,
    resumeReason: null,
    ...extra,
  };
}

class ScriptedRuntime implements LeadRuntime {
  calls: string[] = [];
  closed = 0;

  constructor(private readonly script: Array<LeadTurnResult | (() => never)>) {}

  async runLeadTurn(prompt: string): Promise<LeadTurnResult> {
    this.calls.push(prompt);
    const item = this.script.shift();
    if (item === undefined) throw new Error('unscripted runtime call');
    if (typeof item === 'function') return item();
    return item;
  }

  async close(): Promise<void> {
    this.closed += 1;
  }
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('fast leader slow-review decision', () => {
  it('parses optional slowReview/slowQuestion and defaults false', () => {
    const request = parseFastLeaderDecision(
      JSON.stringify({ route: 'delegate', task: '改 schema', reply: '收到', slowReview: true, slowQuestion: '是否有不可逆风险？' }),
    );
    expect(request).toMatchObject({ route: 'delegate', slowReview: true, slowQuestion: '是否有不可逆风险？' });
    const plain = parseFastLeaderDecision(JSON.stringify({ route: 'delegate', task: '算 1+1', reply: '收到' }));
    expect(plain.slowReview).toBe(false);
    expect(plain.slowQuestion).toBe('');
    const invalid = parseFastLeaderDecision(
      JSON.stringify({ route: 'delegate', task: 'x', reply: 'y', slowReview: 'true', slowQuestion: 42 }),
    );
    expect(invalid.slowReview).toBe(false);
    expect(invalid.slowQuestion).toBe('');
  });

  it('never requests slow review for answer or fallback', () => {
    const answer = parseFastLeaderDecision(
      JSON.stringify({ route: 'answer', task: '', reply: '直接回答', slowReview: true, slowQuestion: '不应生效' }),
    );
    expect(answer).toMatchObject({ route: 'answer', slowReview: false, slowQuestion: '' });
    const fallback = parseFastLeaderDecision('不是 JSON');
    expect(fallback.slowReview).toBe(false);
  });

  it('prompt explains trigger conditions and non-approval semantics', () => {
    const prompt = buildFastLeaderPrompt('用户消息', '简报');
    expect(prompt).toContain('slowReview');
    expect(prompt).toContain('高影响');
    expect(prompt).toContain('不可逆');
    expect(prompt).toContain('安全');
    expect(prompt).toContain('不是审批门');
    expect(prompt).toContain('普通回答、简单执行、低风险小任务必须 slowReview=false');
  });
});

describe('slow leader prompt / dissent / session', () => {
  it('builds a one-turn non-approval review prompt with all required inputs', () => {
    const prompt = buildSlowLeaderPrompt({
      userText: '用户原始消息',
      task: '快 leader 整合任务',
      briefText: '工作区简报',
      fastReply: '快 leader 说明',
      slowQuestion: '重点看安全风险',
    });
    for (const part of ['用户原始消息', '快 leader 整合任务', '工作区简报', '快 leader 说明', '重点看安全风险']) {
      expect(prompt).toContain(part);
    }
    expect(prompt).toContain('不是审批门');
    expect(prompt).toContain('不派 worker');
    expect(prompt).toContain('SLOW_REVIEW_DISSENT');
    expect(prompt).toContain('≤400 字');
  });

  it('parses explicit dissent marker and keeps default false', () => {
    expect(parseSlowLeaderDissent('风险...\nSLOW_REVIEW_DISSENT: yes')).toBe(true);
    expect(parseSlowLeaderDissent('风险...\nSLOW_REVIEW_DISSENT: no')).toBe(false);
    expect(parseSlowLeaderDissent('有异议：会破坏兼容性')).toBe(true);
    expect(parseSlowLeaderDissent('无异议，方案可行')).toBe(false);
    expect(parseSlowLeaderDissent('没有标记')).toBe(false);
  });

  it('uses an independent slow-leader session file', () => {
    const root = newRoot();
    const slowFile = slowLeaderSessionFile(root);
    expect(slowFile).toBe(path.join(root, '.chorus', 'runtime', 'slow-leader-session.json'));
    expect(slowFile).not.toBe(workerSessionFile(root));
    expect(slowFile).not.toBe(leadSessionFile(root));
    const runtime = defaultSlowLeaderFactory(root) as unknown as { getInfo(): { sessionFile: string } };
    expect(runtime.getInfo().sessionFile).toBe(slowFile);
  });

  it('runs one review and classifies success / dissent / failure with redaction', async () => {
    const runtime = new ScriptedRuntime([turn('假设...\n风险...\nSLOW_REVIEW_DISSENT: yes')]);
    const ok = await executeSlowLeaderReview({ runtime, prompt: 'review' });
    expect(ok).toMatchObject({ status: 'completed', dissent: true, sessionId: 'session-slow' });
    expect(ok.text).toContain('风险');
    expect(runtime.calls).toEqual(['review']);

    const failing = new ScriptedRuntime([
      () => {
        throw Object.assign(new Error('timeout sk-secretvalue123'), { name: 'SlowTimeout', category: 'timeout' });
      },
    ]);
    const failed = await executeSlowLeaderReview({ runtime: failing, prompt: 'review' });
    expect(failed).toMatchObject({ status: 'failed', dissent: false, text: '' });
    expect(failed.error).toMatchObject({ name: 'SlowTimeout', category: 'timeout' });
    expect(failed.error?.message).not.toContain('sk-secretvalue123');

    const empty = await executeSlowLeaderReview({ runtime: new ScriptedRuntime([turn('   ')]), prompt: 'review' });
    expect(empty.status).toBe('failed');
  });

  it('formats result notes: dissent surfaces, failure is explicit, non-dissent is silent', () => {
    const base: SlowLeaderOutcome = { status: 'completed', text: '风险文本', dissent: true, durationMs: 1 };
    expect(formatSlowLeaderResultNote(base)).toContain('慢 leader 异议/风险');
    expect(formatSlowLeaderResultNote(base)).toContain('风险文本');
    const failed: SlowLeaderOutcome = {
      status: 'failed',
      text: '',
      dissent: false,
      durationMs: 1,
      error: { name: 'E', category: 'timeout', message: '超时' },
    };
    expect(formatSlowLeaderResultNote(failed)).toContain('慢 leader 审查未完成/失败');
    expect(formatSlowLeaderResultNote(failed)).toContain('已继续 worker');
    expect(formatSlowLeaderResultNote({ ...base, dissent: false })).toBe('');
  });
});
