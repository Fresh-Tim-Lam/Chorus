/** D-178：腾讯云 TokenHub OpenAI-compatible runtime；key 只从 env/.env 读取，不落日志。 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { LeadRuntime, LeadTurnOptions, LeadTurnResult } from './dsh-runtime.js';
import { DshRuntimeError, redactSecrets } from './runtime-errors.js';

const SESSION_SCHEMA = 'chorus/openai-session/v1';
const DEFAULT_BASE_URL = 'https://tokenhub.tencentmaas.com/v1/chat/completions';
const DEFAULT_KEY_ENV = 'TENCENT_TOKENHUB_API_KEY';

interface SessionMessage { role: 'system' | 'user' | 'assistant'; content: string }
interface SessionFile { schema: string; id: string; messages: SessionMessage[]; updatedAt: number; legacySessionArchived?: string }

export interface OpenAiCompatRuntimeOptions {
  repoRoot: string;
  baseURL?: string;
  model?: string;
  apiKeyEnv?: string;
  sessionFile?: string;
  timeoutMs?: number;
  maxTokens?: number;
  env?: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
  now?: () => number;
}

function readKeyFromDotEnv(repoRoot: string, name: string): string | undefined {
  const file = path.join(repoRoot, '.env');
  if (!existsSync(file)) return undefined;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
    const index = trimmed.indexOf('=');
    if (trimmed.slice(0, index).trim() === name) return trimmed.slice(index + 1).trim().replace(/^['"]|['"]$/g, '');
  }
  return undefined;
}

function resolveKey(options: OpenAiCompatRuntimeOptions): string | undefined {
  const env = options.env ?? process.env;
  const name = options.apiKeyEnv ?? DEFAULT_KEY_ENV;
  return env[name]?.trim() || readKeyFromDotEnv(options.repoRoot, name);
}

export class OpenAiCompatRuntime implements LeadRuntime {
  readonly sessionFile: string;
  private readonly secrets: string[] = [];
  private closed = false;
  constructor(private readonly options: OpenAiCompatRuntimeOptions) {
    this.sessionFile = path.resolve(options.repoRoot, options.sessionFile ?? '.chorus/runtime/openai-compat-session.json');
  }

  getInfo() {
    return {
      dshHome: '', sessionFile: this.sessionFile, profile: 'openai-compatible',
      provider: 'tencent-tokenhub', model: this.options.model ?? 'hy4-flash',
      maxTokens: this.options.maxTokens ?? 1024, closed: this.closed, startedAt: null,
      permissionMode: 'read-only', hostPermissionMode: null, permissionOverridden: false,
      electronHost: false, electronRunAsNode: false,
    };
  }

  private load(): SessionFile {
    if (!existsSync(this.sessionFile)) return { schema: SESSION_SCHEMA, id: `oa-${Date.now()}`, messages: [], updatedAt: 0 };
    try {
      const value = JSON.parse(readFileSync(this.sessionFile, 'utf8')) as SessionFile;
      if (value?.schema === SESSION_SCHEMA && Array.isArray(value.messages)) return value;
    } catch { /* 旧 schema/损坏文件统一归档，不覆盖 */ }
    const backup = `${this.sessionFile}.legacy-${Date.now()}`;
    renameSync(this.sessionFile, backup);
    return { schema: SESSION_SCHEMA, id: `oa-${Date.now()}`, messages: [], updatedAt: 0, legacySessionArchived: backup };
  }

  private save(session: SessionFile): void {
    mkdirSync(path.dirname(this.sessionFile), { recursive: true });
    const temp = `${this.sessionFile}.${process.pid}.tmp`;
    writeFileSync(temp, `${JSON.stringify(session, null, 2)}\n`);
    renameSync(temp, this.sessionFile);
  }

  async runLeadTurn(prompt: string, options: LeadTurnOptions = {}): Promise<LeadTurnResult> {
    if (this.closed) throw new DshRuntimeError('runtime-closed', 'runtime already closed');
    if (typeof prompt !== 'string' || prompt.trim() === '') throw new DshRuntimeError('protocol', 'prompt must be non-empty');
    const key = resolveKey(this.options);
    if (!key) throw new DshRuntimeError('auth', `${this.options.apiKeyEnv ?? DEFAULT_KEY_ENV} not configured (env or repo .env)`);
    this.secrets.length = 0; this.secrets.push(key);
    const started = (this.options.now?.() ?? Date.now());
    const resumed = existsSync(this.sessionFile);
    const session = this.load();
    if (session.messages.length === 0) session.messages.push({ role: 'system', content: 'You are a Chorus role executing an assigned task. Follow the task prompt exactly.' });
    session.messages.push({ role: 'user', content: prompt });
    session.messages = session.messages.slice(-24);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? this.options.timeoutMs ?? 120_000);
    try {
      const fetchImpl = this.options.fetchImpl ?? fetch;
      const response = await fetchImpl(this.options.baseURL ?? DEFAULT_BASE_URL, {
        method: 'POST',
        headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
        body: JSON.stringify({ model: this.options.model ?? 'hy4-flash', messages: session.messages, stream: false, max_tokens: this.options.maxTokens ?? 1024 }),
        signal: controller.signal,
      });
      const text = await response.text();
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${text}`);
      const body = JSON.parse(text) as { choices?: Array<{ message?: { content?: unknown }; finish_reason?: unknown }> };
      const choice = body?.choices?.[0];
      const reasoning = (choice?.message as { reasoning_content?: unknown } | undefined)?.reasoning_content;
      let content = typeof choice?.message?.content === 'string' ? choice.message.content.trim() : '';
      if (!content && typeof reasoning === 'string' && reasoning.trim()) content = `[reasoning-only] ${reasoning.trim().slice(0, 2000)}`;
      if (!content) throw new Error(`no assistant content in response; finish_reason=${String(choice?.finish_reason ?? 'unknown')}; reasoning_present=false`);
      session.messages.push({ role: 'assistant', content });
      session.updatedAt = (this.options.now?.() ?? Date.now());
      this.save(session);
      return { finalResponse: content, finishReason: typeof body.choices?.[0]?.finish_reason === 'string' ? body.choices[0].finish_reason : null, sessionId: session.id, durationMs: (this.options.now?.() ?? Date.now()) - started, events: 0, notifications: 0, resumed, resumeReason: resumed ? null : 'no-saved-session' };
    } catch (error) {
      const message = redactSecrets(String((error as { message?: unknown })?.message ?? error), this.secrets);
      if ((error as { name?: unknown })?.name === 'AbortError') throw new DshRuntimeError('timeout', `openai-compatible request timeout: ${message}`);
      throw new DshRuntimeError('protocol', `openai-compatible request failed: ${message}`.slice(0, 2000));
    } finally {
      clearTimeout(timer);
    }
  }

  async close(): Promise<void> { this.closed = true; }
}
