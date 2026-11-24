import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { OpenAiCompatRuntime } from '../../src/runtime/session/openai-compat-runtime.js';

describe('D-178 OpenAI-compatible runtime', () => {
  it('calls the configured endpoint, resumes local session and never stores the key', async () => {
    const root = mkdtempSync(path.join(tmpdir(), 'oa-runtime-'));
    try {
      const calls: Array<{ url: string; auth: string; body: Record<string, unknown> }> = [];
      const fakeFetch = (async (url: string, init: RequestInit) => {
        calls.push({ url, auth: String((init.headers as Record<string, string>).authorization), body: JSON.parse(String(init.body)) });
        return { ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: 'RUN-OK' }, finish_reason: 'stop' }] }) } as Response;
      }) as unknown as typeof fetch;
      const runtime = new OpenAiCompatRuntime({
        repoRoot: root, model: 'hy4-flash', env: { TENCENT_TOKENHUB_API_KEY: 'test-key-123456' },
        fetchImpl: fakeFetch, now: () => 1,
      });
      const first = await runtime.runLeadTurn('第一步');
      const second = await runtime.runLeadTurn('第二步');
      expect(first.finalResponse).toBe('RUN-OK');
      expect(second.resumed).toBe(true);
      expect(calls[0]?.url).toBe('https://tokenhub.tencentmaas.com/v1/chat/completions');
      expect(calls[0]?.auth).toBe('Bearer test-key-123456');
      expect(calls[1]?.body.messages).toHaveLength(4);
      const session = readFileSync(path.join(root, '.chorus', 'runtime', 'openai-compat-session.json'), 'utf8');
      expect(session).toContain('RUN-OK');
      expect(session).not.toContain('test-key-123456');
      await runtime.close();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('archives a legacy DSH session instead of corrupting or overwriting it', async () => {
    const root = mkdtempSync(path.join(tmpdir(), 'oa-legacy-'));
    try {
      mkdirSync(path.join(root, '.chorus', 'runtime'), { recursive: true });
      const sessionFile = path.join(root, '.chorus', 'runtime', 'lead-session.json');
      writeFileSync(sessionFile, JSON.stringify({ schema: 'chorus/lead-session/v1', sessionId: 'legacy' }));
      const runtime = new OpenAiCompatRuntime({
        repoRoot: root, model: 'hy4-flash', env: { TENCENT_TOKENHUB_API_KEY: 'test-key-123456' },
        sessionFile: '.chorus/runtime/lead-session.json',
        fetchImpl: (async () => ({ ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: 'OK' }, finish_reason: 'stop' }] }) })) as unknown as typeof fetch,
        now: () => 1,
      });
      const turn = await runtime.runLeadTurn('测试旧 session 迁移');
      expect(turn.finalResponse).toBe('OK');
      expect(readdirSync(path.dirname(sessionFile)).some((file) => file.startsWith('lead-session.json.legacy-'))).toBe(true);
      expect(existsSync(sessionFile)).toBe(true);
      await runtime.close();
    } finally { rmSync(root, { recursive: true, force: true }); }
  });

  it('returns a visible reasoning-only fallback instead of an empty failure', async () => {
    const root = mkdtempSync(path.join(tmpdir(), 'oa-reasoning-'));
    try {
      const runtime = new OpenAiCompatRuntime({
        repoRoot: root, model: 'hy4-flash', env: { TENCENT_TOKENHUB_API_KEY: 'test-key-123456' },
        fetchImpl: (async () => ({ ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: '', reasoning_content: '思考内容' }, finish_reason: 'length' }] }) })) as unknown as typeof fetch,
        now: () => 1,
      });
      const turn = await runtime.runLeadTurn('测试推理降级');
      expect(turn.finalResponse).toContain('[reasoning-only]');
      expect(turn.finalResponse).toContain('思考内容');
      await runtime.close();
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
});
