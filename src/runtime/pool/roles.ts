/**
 * D28 角色注册表：从冻结 roster.json 读取 6 角色，不在代码里复制角色常量。
 *
 * 校验 roster 与 manifest 的 sha 绑定、6 个成员、唯一 id、status=migrating、
 * 非空 writeScopes，以及 sourceTeam.ids 与 roster 顺序一致。只读，不改写冻结包。
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';

export const FROZEN_MIGRATION_DIR = path.join(
  'docs',
  'migration',
  'dsh-transition-2026-11-18',
);

export interface RoleDefinition {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly domain: string;
  readonly status: 'migrating';
  readonly writeScopes: readonly string[];
  readonly source: string;
  readonly memoryCardPath: string | null;
}

interface RosterMember {
  id?: unknown;
  name?: unknown;
  role?: unknown;
  domain?: unknown;
  status?: unknown;
  writeScopes?: unknown;
  source?: unknown;
  memoryCard?: { path?: unknown } | null;
}

function sha256(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function requiredString(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`roster ${label} must be a non-empty string`);
  }
  return value.trim();
}

function parseMember(value: unknown, index: number): RoleDefinition {
  const member = (value ?? {}) as RosterMember;
  const label = `members[${index}]`;
  const id = requiredString(member.id, `${label}.id`);
  const name = requiredString(member.name, `${label}.name`);
  const role = requiredString(member.role, `${label}.role`);
  const domain = requiredString(member.domain, `${label}.domain`);
  if (member.status !== 'migrating') throw new Error(`roster ${label}.status must be migrating`);
  if (!Array.isArray(member.writeScopes) || member.writeScopes.length === 0 ||
      !member.writeScopes.every((scope) => typeof scope === 'string' && scope.trim() !== '')) {
    throw new Error(`roster ${label}.writeScopes must be a non-empty string array`);
  }
  const memoryCard = member.memoryCard;
  const memoryCardPath = memoryCard == null
    ? null
    : requiredString(memoryCard.path, `${label}.memoryCard.path`);
  return {
    id,
    name,
    role,
    domain,
    status: 'migrating',
    writeScopes: Object.freeze(member.writeScopes.map((scope) => String(scope).trim())),
    source: requiredString(member.source, `${label}.source`),
    memoryCardPath,
  };
}

/** 读取并校验冻结 roster；返回不可变副本。 */
export function loadRoles(repoRoot: string): RoleDefinition[] {
  const root = path.resolve(repoRoot);
  const manifestPath = path.join(root, FROZEN_MIGRATION_DIR, 'manifest.json');
  const rosterPath = path.join(root, FROZEN_MIGRATION_DIR, 'roster.json');
  const manifestBytes = readFileSync(manifestPath);
  const rosterBytes = readFileSync(rosterPath);

  const manifest = JSON.parse(manifestBytes.toString('utf8')) as {
    roster?: { sha256?: unknown };
    sourceTeam?: { ids?: unknown };
  };
  const expectedSha = typeof manifest.roster?.sha256 === 'string' ? manifest.roster.sha256 : '';
  const actualSha = sha256(rosterBytes);
  if (expectedSha !== actualSha) {
    throw new Error(`roster sha256 mismatch: manifest=${expectedSha || '<missing>'} actual=${actualSha}`);
  }

  const roster = JSON.parse(rosterBytes.toString('utf8')) as {
    schema?: unknown;
    status?: unknown;
    members?: unknown;
  };
  if (roster.schema !== 'chorus/migration-roster/v1') throw new Error('unexpected roster schema');
  if (roster.status !== 'migrating') throw new Error('roster status must be migrating');
  if (!Array.isArray(roster.members) || roster.members.length !== 6) {
    throw new Error('roster must contain exactly 6 members');
  }
  const roles = roster.members.map(parseMember);
  const ids = roles.map((role) => role.id);
  if (new Set(ids).size !== ids.length) throw new Error('roster ids must be unique');
  const sourceIds = Array.isArray(manifest.sourceTeam?.ids)
    ? manifest.sourceTeam.ids
    : [];
  if (sourceIds.length !== ids.length || sourceIds.some((id, index) => id !== ids[index])) {
    throw new Error('roster ids must match manifest.sourceTeam.ids');
  }
  return roles;
}

/** D-162：冻结角色 id 校验的唯一入口，避免 CLI/HTTP 各写一份 roster 映射。 */
export function isFrozenRoleId(repoRoot: string, roleId: unknown): roleId is string {
  return typeof roleId === 'string' && loadRoles(repoRoot).some((role) => role.id === roleId);
}

/** D-162：对外公开的只读角色视图，避免调用方自行 map 完整 RoleDefinition。 */
export function publicRoleViews(repoRoot: string): Array<Pick<RoleDefinition, 'id' | 'name' | 'role' | 'domain'>> {
  return loadRoles(repoRoot).map(({ id, name, role, domain }) => ({ id, name, role, domain }));
}
