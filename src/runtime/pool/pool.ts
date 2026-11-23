/**
 * D28 RolePool：按 roster 角色创建 / 复用 / 列出 / 关闭 session 适配器。
 *
 * 只做底座：不接 UI、不接命令派发、不主动启动 harness、不调用真实 DSH API。
 * 同一角色复用实例；未知角色与未创建角色明确失败；close 真实关闭全部 runtime。
 */
import { createRoleSession, type RoleSession } from './role-session.js';
import { loadRoles, type RoleDefinition } from './roles.js';
import type { HarnessFactory } from '../session/dsh-runtime.js';

export interface RolePoolOptions {
  repoRoot: string;
  provider: string;
  model: string;
  harnessFactory?: HarnessFactory;
  env?: NodeJS.ProcessEnv;
  now?: () => number;
  electronHost?: boolean;
  maxTokens?: number;
  timeoutMs?: number;
  dshHome?: string;
}

export interface RolePoolEntry {
  readonly id: string;
  readonly role: RoleDefinition;
  readonly sessionFile: string;
  readonly info: ReturnType<RoleSession['getInfo']>;
}

function notFound(roleId: string, kind: 'unknown' | 'not-created'): Error {
  return new Error(`role ${roleId} is ${kind} in this pool`);
}

export class RolePool {
  private readonly roles = new Map<string, RoleDefinition>();
  private readonly sessions = new Map<string, RoleSession>();
  private readonly options: RolePoolOptions;

  constructor(options: RolePoolOptions) {
    this.options = options;
    for (const role of loadRoles(options.repoRoot)) this.roles.set(role.id, role);
  }

  /** 冻结 roster 中的全部角色（不与已创建 session 混淆）。 */
  listRoles(): RoleDefinition[] {
    return [...this.roles.values()];
  }

  /** 已创建的 session 条目。 */
  list(): RolePoolEntry[] {
    return [...this.sessions.values()].map((session) => ({
      id: session.role.id,
      role: session.role,
      sessionFile: session.sessionFile,
      info: session.getInfo(),
    }));
  }

  /** 取已创建 session；未创建不隐式创建。 */
  get(roleId: string): RoleSession {
    const session = this.sessions.get(roleId);
    if (!session) throw notFound(roleId, 'not-created');
    return session;
  }

  /** 创建或复用角色 session；未知角色明确失败。 */
  create(roleId: string): RoleSession {
    const existing = this.sessions.get(roleId);
    if (existing) return existing;
    const role = this.roles.get(roleId);
    if (!role) throw notFound(roleId, 'unknown');
    const session = createRoleSession({
      repoRoot: this.options.repoRoot,
      role,
      provider: this.options.provider,
      model: this.options.model,
      harnessFactory: this.options.harnessFactory,
      env: this.options.env,
      now: this.options.now,
      electronHost: this.options.electronHost,
      maxTokens: this.options.maxTokens,
      timeoutMs: this.options.timeoutMs,
      dshHome: this.options.dshHome,
    });
    this.sessions.set(roleId, session);
    return session;
  }

  /** 关闭全部已创建 runtime；幂等（DshRuntime.close 本身幂等）。 */
  async close(): Promise<void> {
    const sessions = [...this.sessions.values()];
    this.sessions.clear();
    await Promise.all(sessions.map((session) => session.close()));
  }
}
