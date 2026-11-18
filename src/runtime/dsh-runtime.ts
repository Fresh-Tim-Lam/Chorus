/**
 * DSH Lead runtime 适配器（S3-3a + S3-3a-fix）：单个 Lead session 的只读单轮执行。
 *
 * 用 `@deepseek-ai/dsh-sdk-client` 的 `DeepSeekHarness` 起 profile=sdk 的 dsh runtime 子进程，
 * provider=deepseek-official / model=deepseek-v4-flash / maxTokens=1024，dshHome 固定在工作区的
 * `.chorus/runtime/dsh-home`。只做「单轮 → 结果 → close」；不建 6 角色 session（S3-3b）。
 * 安全（P0 修复）：强制 `DSH_PERMISSION_MODE=read-only`（dsh-base sandbox-policy 读取该变量，
 * read-only 阻断 shell/文件写入工具），**覆盖**宿主继承的 danger-full-access/workspace-write，绝不透传；
 * key 只从进程环境或仓库根 `.env` 读取，仅用于子进程环境，绝不打印/写日志，错误信息统一 redact；
 * SDK 动态 import（测试可注入 fake harness，不触碰真实模型）。
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

export const DSH_LEAD_DEFAULTS = {
  profile: 'sdk',
  provider: 'deepseek-official',
  model: 'deepseek-v4-flash',
  maxTokens: 1024,
  dshHomeRelative: ['.chorus', 'runtime', 'dsh-home'] as const,
  timeoutMs: 120_000,
  initializeTimeoutMs: 30_000,
  closeTimeoutMs: 20_000,
};
/** dsh-base sandbox-policy 读取的权限模式变量；read-only 会阻断 shell/文件写入工具。 */
export const DSH_PERMISSION_MODE_ENV = 'DSH_PERMISSION_MODE';
export const DSH_READ_ONLY_MODE = 'read-only';
export type SanitizedLeadEnv = { env: NodeJS.ProcessEnv; permissionMode: typeof DSH_READ_ONLY_MODE; hostPermissionMode: string | null; overridden: boolean };

/** 子进程环境：无论宿主带什么 DSH_PERMISSION_MODE，一律显式 read-only；保留其余 env（PATH 等）。 */
export function sanitizeLeadRuntimeEnv(hostEnv: NodeJS.ProcessEnv): SanitizedLeadEnv {
  const raw = hostEnv[DSH_PERMISSION_MODE_ENV];
  const hostPermissionMode = typeof raw === 'string' && raw.trim() !== '' ? raw.trim() : null;
  return {
    env: { ...hostEnv, [DSH_PERMISSION_MODE_ENV]: DSH_READ_ONLY_MODE },
    permissionMode: DSH_READ_ONLY_MODE,
    hostPermissionMode,
    overridden: hostPermissionMode !== null && hostPermissionMode !== DSH_READ_ONLY_MODE,
  };
}

export type RuntimeErrorCategory = 'timeout' | 'auth' | 'protocol' | 'runtime-exit' | 'dependency' | 'runtime-closed' | 'unknown';

export class DshRuntimeError extends Error {
  readonly category: RuntimeErrorCategory;
  readonly detail: string;

  constructor(category: RuntimeErrorCategory, message: string, detail?: string) {
    super(message);
    this.name = 'DshRuntimeError';
    this.category = category;
    this.detail = detail ?? '';
  }
}

export interface LeadTurnOptions {
  timeoutMs?: number;
}

export interface LeadTurnResult {
  finalResponse: string;
  finishReason: string | null;
  sessionId: string;
  durationMs: number;
  events: number;
  notifications: number;
}

/** runtime 抽象：dispatcher 只依赖这个接口，测试用 fake 实现。 */
export interface LeadRuntime {
  runLeadTurn(prompt: string, options?: LeadTurnOptions): Promise<LeadTurnResult>;
  close(): Promise<void>;
}

/** SDK harness 的最小结构（DeepSeekHarness 满足）；测试可注入 fake。 */
export interface HarnessLike {
  run(prompt: string): Promise<{
    finalResponse?: unknown;
    finishReason?: unknown;
    sessionId?: unknown;
    events?: unknown[];
    notifications?: unknown[];
  }>;
  close(): Promise<void>;
}

export interface DshHarnessLaunchOptions {
  profile: string;
  dshHome: string;
  provider: string;
  model: string;
  maxTokens: number;
  initializeTimeoutMs: number;
  requestTimeoutMs: number;
  env: NodeJS.ProcessEnv;
}

export type HarnessFactory = (launch: DshHarnessLaunchOptions) => Promise<HarnessLike>;

export interface DshRuntimeOptions {
  /** 仓库根（dshHome 相对根、.env 位置）。 */
  repoRoot: string;
  dshHome?: string;
  /** 进程环境（默认 process.env；测试可注入）。 */
  env?: NodeJS.ProcessEnv;
  now?: () => number;
  timeoutMs?: number;
  /** 测试/嵌入用：替换真实 SDK harness（默认动态 import @deepseek-ai/dsh-sdk-client）。 */
  harnessFactory?: HarnessFactory;
}

export interface ApiKeyResolution {
  key?: string;
  source: 'env' | '.env' | 'missing';
}

const SECRET_PLACEHOLDER = '[REDACTED]';

export function redactSecrets(text: string, secrets: string[]): string {
  let output = text;
  for (const secret of secrets) {
    if (secret.length >= 8) output = output.split(secret).join(SECRET_PLACEHOLDER);
  }
  return output;
}

/** 从进程环境或仓库根 `.env` 解析 key；只返回布尔/来源，值不落日志。 */
export function resolveDshApiKey(options: { repoRoot: string; env?: NodeJS.ProcessEnv }): ApiKeyResolution {
  const env = options.env ?? process.env;
  const fromEnv = env.DEEPSEEK_API_KEY?.trim();
  if (fromEnv) return { key: fromEnv, source: 'env' };
  const envFile = path.join(options.repoRoot, '.env');
  if (!existsSync(envFile)) return { source: 'missing' };
  try {
    for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
      const trimmed = line.trim();
      if (trimmed === '' || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
      const index = trimmed.indexOf('=');
      if (trimmed.slice(0, index).trim() !== 'DEEPSEEK_API_KEY') continue;
      let value = trimmed.slice(index + 1).trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      if (value !== '') return { key: value, source: '.env' };
    }
  } catch {
    return { source: 'missing' };
  }
  return { source: 'missing' };
}

export function classifyRuntimeError(error: unknown): RuntimeErrorCategory {
  const name = typeof (error as { name?: unknown })?.name === 'string' ? String((error as { name?: unknown }).name) : 'Error';
  const message = typeof (error as { message?: unknown })?.message === 'string' ? String((error as { message?: unknown }).message) : '';
  if (name === 'TransportClosedError') return 'runtime-exit';
  if (name === 'RequestTimeoutError') return 'timeout';
  if (name === 'JsonRpcResponseError' || name === 'SdkProtocolError') return 'protocol';
  if (/timeout/i.test(message)) return 'timeout';
  if (/ENOENT|ERR_MODULE_NOT_FOUND|Cannot find package|Cannot find module/i.test(message)) return 'dependency';
  if (/401|403|unauthorized|forbidden|api key|authentication/i.test(message)) return 'auth';
  return 'unknown';
}

async function defaultHarnessFactory(launch: DshHarnessLaunchOptions): Promise<HarnessLike> {
  const { DeepSeekHarness } = await import('@deepseek-ai/dsh-sdk-client');
  return new DeepSeekHarness(launch) as unknown as HarnessLike;
}

export class DshRuntime implements LeadRuntime {
  readonly repoRoot: string;
  readonly dshHome: string;

  private readonly env: NodeJS.ProcessEnv;
  private readonly now: () => number;
  private readonly timeoutMs: number;
  private readonly harnessFactory: HarnessFactory;
  private harness: HarnessLike | null = null;
  private secrets: string[] = [];
  private permissionInfo = { permissionMode: DSH_READ_ONLY_MODE as string, hostPermissionMode: null as string | null, overridden: false };
  private closed = false;
  private startedAt: number | null = null;

  constructor(options: DshRuntimeOptions) {
    this.repoRoot = path.resolve(options.repoRoot);
    this.dshHome = options.dshHome
      ? path.resolve(this.repoRoot, options.dshHome)
      : path.join(this.repoRoot, ...DSH_LEAD_DEFAULTS.dshHomeRelative);
    this.env = options.env ?? process.env;
    this.now = options.now ?? Date.now;
    this.timeoutMs = options.timeoutMs ?? DSH_LEAD_DEFAULTS.timeoutMs;
    this.harnessFactory = options.harnessFactory ?? defaultHarnessFactory;
  }
  /** 启动信息（不含 key），用于报告/审计；permissionMode 恒为 read-only。 */
  getInfo(): { dshHome: string; profile: string; provider: string; model: string; maxTokens: number; closed: boolean; startedAt: number | null; permissionMode: string; hostPermissionMode: string | null; permissionOverridden: boolean } {
    return {
      dshHome: this.dshHome,
      profile: DSH_LEAD_DEFAULTS.profile,
      provider: DSH_LEAD_DEFAULTS.provider,
      model: DSH_LEAD_DEFAULTS.model,
      maxTokens: DSH_LEAD_DEFAULTS.maxTokens,
      closed: this.closed,
      startedAt: this.startedAt,
      permissionMode: this.permissionInfo.permissionMode,
      hostPermissionMode: this.permissionInfo.hostPermissionMode,
      permissionOverridden: this.permissionInfo.overridden,
    };
  }

  async runLeadTurn(prompt: string, options: LeadTurnOptions = {}): Promise<LeadTurnResult> {
    if (this.closed) throw new DshRuntimeError('runtime-closed', 'runtime already closed');
    if (typeof prompt !== 'string' || prompt.trim() === '') throw new DshRuntimeError('protocol', 'prompt must be non-empty');
    const timeoutMs = options.timeoutMs ?? this.timeoutMs;
    const harness = await this.ensureHarness(timeoutMs);
    const started = Date.now();
    let timer: ReturnType<typeof setTimeout> | null = null;
    try {
      const runPromise = harness.run(prompt);
      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new DshRuntimeError('timeout', `lead turn timeout after ${timeoutMs}ms`)), timeoutMs);
      });
      const result = await Promise.race([runPromise, timeoutPromise]);
      return {
        finalResponse: typeof result.finalResponse === 'string' ? result.finalResponse : String(result.finalResponse ?? ''),
        finishReason: typeof result.finishReason === 'string' ? result.finishReason : null,
        sessionId: typeof result.sessionId === 'string' ? result.sessionId : '',
        durationMs: Date.now() - started,
        events: Array.isArray(result.events) ? result.events.length : 0,
        notifications: Array.isArray(result.notifications) ? result.notifications.length : 0,
      };
    } catch (error) {
      if (error instanceof DshRuntimeError) {
        if (error.category === 'timeout') await this.close().catch(() => undefined);
        throw error;
      }
      const category = classifyRuntimeError(error);
      const message = redactSecrets(String((error as { message?: unknown })?.message ?? error), this.secrets);
      const detail = redactSecrets(
        String((error as { data?: unknown })?.data ?? (error as { stderrTail?: unknown })?.stderrTail ?? ''),
        this.secrets,
      );
      if (category === 'timeout') await this.close().catch(() => undefined); // 超时后回收子进程，避免僵尸
      throw new DshRuntimeError(category, message.slice(0, 2000), detail.slice(0, 2000));
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  /** 关闭 runtime 子进程；幂等。 */
  async close(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    const harness = this.harness;
    this.harness = null;
    if (!harness) return;
    try {
      await Promise.race([
        harness.close(),
        new Promise((resolve) => setTimeout(resolve, DSH_LEAD_DEFAULTS.closeTimeoutMs)),
      ]);
    } catch {
      /* close 已在 SDK 内做阶梯清理；这里只保证调用方不被 close 异常阻塞 */
    }
  }

  private async ensureHarness(timeoutMs: number): Promise<HarnessLike> {
    if (this.harness) return this.harness;
    const resolved = resolveDshApiKey({ repoRoot: this.repoRoot, env: this.env });
    if (!resolved.key) {
      throw new DshRuntimeError('auth', 'DEEPSEEK_API_KEY not configured (env or repo .env)');
    }
    this.secrets = [resolved.key];
    mkdirSync(this.dshHome, { recursive: true });
    const sanitized = sanitizeLeadRuntimeEnv(this.env);
    this.permissionInfo = {
      permissionMode: sanitized.permissionMode,
      hostPermissionMode: sanitized.hostPermissionMode,
      overridden: sanitized.overridden,
    };
    const launch: DshHarnessLaunchOptions = {
      profile: DSH_LEAD_DEFAULTS.profile,
      dshHome: this.dshHome,
      provider: DSH_LEAD_DEFAULTS.provider,
      model: DSH_LEAD_DEFAULTS.model,
      maxTokens: DSH_LEAD_DEFAULTS.maxTokens,
      initializeTimeoutMs: DSH_LEAD_DEFAULTS.initializeTimeoutMs,
      requestTimeoutMs: Math.max(timeoutMs, DSH_LEAD_DEFAULTS.timeoutMs),
      env: { ...sanitized.env, DEEPSEEK_API_KEY: resolved.key },
    };
    try {
      this.harness = await this.harnessFactory(launch);
      this.startedAt = this.now();
      return this.harness;
    } catch (error) {
      const category = classifyRuntimeError(error);
      const message = redactSecrets(String((error as { message?: unknown })?.message ?? error), this.secrets);
      throw new DshRuntimeError(category, `failed to start dsh runtime: ${message}`.slice(0, 2000));
    }
  }
}
