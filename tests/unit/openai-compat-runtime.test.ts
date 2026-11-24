import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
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
});
