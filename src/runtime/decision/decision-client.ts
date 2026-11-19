/**
 * Agent 侧 Decision client（S3-3d）：轻量、无依赖的 HTTP 封装。
 *
 * 只提供 create/list/get/wait/cancel；**故意不提供 resolve**——agent 不能拍板。
 * agent 提交后等待 wait（有界长轮询）或继续其他工作，不再反复提醒用户；等待超时返回
 * 明确的“等待用户决策（未批准）”状态，调用方不得伪造已批准。
 */
import type { DecisionInput, DecisionRecord, DecisionStatus } from '../../contracts/decision/validation.js';

export interface DecisionClientOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export interface DecisionCreateResponse {
  decision: DecisionRecord;
  idempotent: boolean;
}

export interface DecisionListResponse {
  decisions: DecisionRecord[];
  pending: number;
}

export interface DecisionWaitResponse {
  decision: DecisionRecord;
  timedOut: boolean;
  waitedMs: number;
}

export class DecisionClientError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, detail?: string) {
    super(detail === undefined ? code : `${code}: ${detail}`);
    this.name = 'DecisionClientError';
    this.status = status;
    this.code = code;
  }
}

export class DecisionClient {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: DecisionClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '');
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async create(input: DecisionInput): Promise<DecisionCreateResponse> {
    return this.request<DecisionCreateResponse>('/api/decisions', { method: 'POST', body: JSON.stringify(input) });
  }

  async list(status?: DecisionStatus): Promise<DecisionListResponse> {
    const query = status === undefined ? '' : `?status=${encodeURIComponent(status)}`;
    return this.request<DecisionListResponse>(`/api/decisions${query}`);
  }

  async get(id: string): Promise<DecisionRecord> {
    return this.request<DecisionRecord>(`/api/decisions/${encodeURIComponent(id)}`);
  }

  /** 有界等待：服务端长轮询；超时返回 pending + timedOut=true，不表示批准。 */
  async wait(id: string, timeoutMs = 10_000): Promise<DecisionWaitResponse> {
    return this.request<DecisionWaitResponse>(`/api/decisions/${encodeURIComponent(id)}/wait?timeoutMs=${Math.max(0, Math.floor(timeoutMs))}`);
  }

  /** agent 取消自己的 pending；不提供 resolve（用户专属）。 */
  async cancel(id: string, reason: string): Promise<{ decision: DecisionRecord }> {
    return this.request<{ decision: DecisionRecord }>(`/api/decisions/${encodeURIComponent(id)}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ actor: 'agent', reason }),
    });
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await this.fetchImpl(`${this.baseUrl}${path}`, {
      ...init,
      headers: { 'content-type': 'application/json', ...(init.headers ?? {}) },
    });
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }
    if (!response.ok) {
      const record = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
      const code = typeof record.error === 'string' ? record.error : `http-${response.status}`;
      const detail = typeof record.detail === 'string' ? record.detail : undefined;
      throw new DecisionClientError(response.status, code, detail);
    }
    if (typeof body === 'object' && body !== null && 'decision' in body) return body as T;
    return body as T;
  }
}

export interface DecisionWaitSummary {
  decision: DecisionRecord;
  resolved: boolean;
  timedOut: boolean;
  message: string;
}

/** 把 wait 结果转成 agent 可读状态；超时/过期绝不写成“已批准”。 */
export function describeDecisionWait(result: DecisionWaitResponse): DecisionWaitSummary {
  const status = result.decision.status;
  if (status === 'resolved') {
    const action = result.decision.resolution?.action ?? 'resolved';
    const option = result.decision.resolution?.optionId;
    return {
      decision: result.decision,
      resolved: true,
      timedOut: false,
      message: `用户已决议：${action}${option === undefined ? '' : `（option=${option}）`}${result.decision.resolution?.note ? `；备注：${result.decision.resolution.note}` : ''}`,
    };
  }
  if (status === 'pending') {
    return {
      decision: result.decision,
      resolved: false,
      timedOut: result.timedOut,
      message: result.timedOut ? '等待用户决策超时：仍未批准，不得视为已批准或继续自动执行' : '等待用户决策中',
    };
  }
  return {
    decision: result.decision,
    resolved: false,
    timedOut: false,
    message: status === 'expired' ? '决策已过期：未获批准，不得自动执行' : '决策已取消：未获批准',
  };
}

/** 创建后等待用户决议的有界 helper；调用方仍需自行处理未完成/超时分支。 */
export async function createAndWaitDecision(client: DecisionClient, input: DecisionInput, timeoutMs?: number): Promise<{ created: DecisionCreateResponse; wait: DecisionWaitSummary }> {
  const created = await client.create(input);
  const waited = await client.wait(created.decision.id, timeoutMs);
  return { created, wait: describeDecisionWait(waited) };
}
