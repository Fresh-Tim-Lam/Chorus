import { describe, expect, it } from 'vitest';
import {
  DecisionClient,
  DecisionClientError,
  createAndWaitDecision,
  describeDecisionWait,
  type DecisionWaitResponse,
} from '../../src/runtime/decision/decision-client';
import type { DecisionRecord } from '../../src/contracts/decision/validation';

function record(overrides: Partial<DecisionRecord> = {}): DecisionRecord {
  return {
    schema: 'chorus/decision/v1',
    id: 'D-0001',
    idempotencyKey: 'k1',
    title: '标题',
    summary: '摘要',
    kind: 'approve',
    blocking: true,
    revision: 1,
    status: 'pending',
    createdAt: 1,
    updatedAt: 1,
    ...overrides,
  };
}

function response(status: number, body: unknown): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

describe('DecisionClient', () => {
  it('does not expose a resolve method and calls create/list/get/wait/cancel paths', async () => {
    const calls: Array<{ url: string; method: string; body?: string }> = [];
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      calls.push({ url, method: init?.method ?? 'GET', body: typeof init?.body === 'string' ? init.body : undefined });
      if (url.endsWith('/api/decisions') && init?.method === 'POST') return response(201, { decision: record(), idempotent: false });
      if (url.endsWith('/api/decisions?status=pending')) return response(200, { decisions: [record()], pending: 1 });
      if (url.endsWith('/api/decisions/D-0001/wait?timeoutMs=500')) return response(200, { decision: record(), timedOut: true, waitedMs: 500 });
      if (url.endsWith('/api/decisions/D-0001/cancel')) return response(200, { decision: record({ status: 'cancelled', revision: 2 }) });
      return response(200, record());
    }) as unknown as typeof fetch;
    const client = new DecisionClient({ baseUrl: 'http://127.0.0.1:5178/', fetchImpl });
    expect('resolve' in client).toBe(false);
    const created = await client.create({ idempotencyKey: 'k1', title: '标题', summary: '摘要', kind: 'approve', blocking: true });
    expect(created.decision.id).toBe('D-0001');
    expect((await client.list('pending')).pending).toBe(1);
    expect((await client.get('D-0001')).status).toBe('pending');
    expect((await client.wait('D-0001', 500)).timedOut).toBe(true);
    expect((await client.cancel('D-0001', '撤回')).decision.status).toBe('cancelled');
    expect(calls.map((call) => call.url)).toEqual([
      'http://127.0.0.1:5178/api/decisions',
      'http://127.0.0.1:5178/api/decisions?status=pending',
      'http://127.0.0.1:5178/api/decisions/D-0001',
      'http://127.0.0.1:5178/api/decisions/D-0001/wait?timeoutMs=500',
      'http://127.0.0.1:5178/api/decisions/D-0001/cancel',
    ]);
    expect(JSON.parse(calls[4]?.body ?? '{}')).toMatchObject({ actor: 'agent', reason: '撤回' });
  });

  it('maps API errors to DecisionClientError', async () => {
    const fetchImpl = (async () => response(403, { error: 'user-only', detail: 'agents must wait' })) as unknown as typeof fetch;
    const client = new DecisionClient({ baseUrl: 'http://127.0.0.1:5178', fetchImpl });
    await expect(client.get('D-0001')).rejects.toBeInstanceOf(DecisionClientError);
    try {
      await client.get('D-0001');
    } catch (error) {
      expect(error).toMatchObject({ status: 403, code: 'user-only' });
    }
  });

  it('describes wait without pretending pending/timeout is approved', () => {
    const pending: DecisionWaitResponse = { decision: record(), timedOut: true, waitedMs: 100 };
    const pendingSummary = describeDecisionWait(pending);
    expect(pendingSummary.resolved).toBe(false);
    expect(pendingSummary.message).toContain('未批准');
    const resolved = describeDecisionWait({
      decision: record({ status: 'resolved', revision: 2, resolution: { action: 'approve', actor: 'user', at: 2, revision: 2 } }),
      timedOut: false,
      waitedMs: 10,
    });
    expect(resolved).toMatchObject({ resolved: true, timedOut: false });
    expect(resolved.message).toContain('用户已决议');
    expect(describeDecisionWait({ decision: record({ status: 'expired' }), timedOut: false, waitedMs: 1 }).message).toContain('过期');
  });

  it('createAndWaitDecision returns created + wait summary', async () => {
    let calls = 0;
    const fetchImpl = (async () => {
      calls += 1;
      return calls === 1
        ? response(201, { decision: record(), idempotent: false })
        : response(200, { decision: record({ status: 'resolved', revision: 2, resolution: { action: 'approve', actor: 'user', at: 2, revision: 2 } }), timedOut: false, waitedMs: 1 });
    }) as unknown as typeof fetch;
    const client = new DecisionClient({ baseUrl: 'http://127.0.0.1:5178', fetchImpl });
    const result = await createAndWaitDecision(client, { idempotencyKey: 'k1', title: '标题', summary: '摘要', kind: 'approve', blocking: true }, 100);
    expect(result.created.decision.status).toBe('pending');
    expect(result.wait.resolved).toBe(true);
  });
});
