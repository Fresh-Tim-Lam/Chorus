/**
 * UI-65 最小 workspace registry（应用级，P0）。
 *
 * 只记录 `{id,name,root}`；不扫描全盘、不存 daemon 端口/secret。文件位于应用级
 * `appDataDir/workspaces.json`，当前工作区始终自动登记。`CHORUS_WORKSPACES` 是测试/夹具
 * 用的显式附加列表（不写入持久注册表）。
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const WORKSPACE_REGISTRY_SCHEMA = 'chorus/workspaces/v1';
export const WORKSPACE_REGISTRY_FILE = 'workspaces.json';

export interface WorkspaceRegistration {
  id: string;
  name: string;
  root: string;
}

export interface WorkspaceRegistrySnapshot {
  schema: typeof WORKSPACE_REGISTRY_SCHEMA;
  activeId: string;
  workspaces: WorkspaceRegistration[];
  warnings: string[];
}

export interface LoadWorkspaceRegistryOptions {
  appDataDir?: string;
  current: WorkspaceRegistration;
  env?: NodeJS.ProcessEnv;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeEntry(value: unknown): WorkspaceRegistration | null {
  if (!isRecord(value)) return null;
  const id = typeof value.id === 'string' ? value.id.trim() : '';
  const name = typeof value.name === 'string' ? value.name.trim() : '';
  const root = typeof value.root === 'string' ? value.root.trim() : '';
  if (id === '' || name === '' || root === '') return null;
  return { id, name, root: path.resolve(root) };
}

function rootKey(root: string): string {
  const resolved = path.resolve(root);
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
}

function dedupeByRoot(entries: WorkspaceRegistration[], warnings: string[]): WorkspaceRegistration[] {
  const seen = new Set<string>();
  const result: WorkspaceRegistration[] = [];
  for (const entry of entries) {
    const key = rootKey(entry.root);
    if (seen.has(key)) {
      warnings.push(`重复 root 已跳过：${entry.name}`);
      continue;
    }
    seen.add(key);
    result.push(entry);
  }
  return result;
}

function parseEnvEntries(env: NodeJS.ProcessEnv | undefined, warnings: string[]): WorkspaceRegistration[] {
  const raw = env?.CHORUS_WORKSPACES;
  if (typeof raw !== 'string' || raw.trim() === '') return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      warnings.push('CHORUS_WORKSPACES 不是数组，已忽略');
      return [];
    }
    return parsed.map(normalizeEntry).filter((entry): entry is WorkspaceRegistration => entry !== null);
  } catch {
    warnings.push('CHORUS_WORKSPACES 不是合法 JSON，已忽略');
    return [];
  }
}

function readPersisted(file: string, warnings: string[]): WorkspaceRegistration[] {
  if (!existsSync(file)) return [];
  try {
    const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'));
    if (!isRecord(parsed) || parsed.schema !== WORKSPACE_REGISTRY_SCHEMA || !Array.isArray(parsed.workspaces)) {
      warnings.push('workspaces.json schema 不合法，使用当前工作区最小注册表');
      return [];
    }
    return parsed.workspaces.map(normalizeEntry).filter((entry): entry is WorkspaceRegistration => entry !== null);
  } catch {
    warnings.push('workspaces.json 不可解析，使用当前工作区最小注册表');
    return [];
  }
}

function writePersisted(file: string, entries: WorkspaceRegistration[], activeId: string, warnings: string[]): void {
  try {
    mkdirSync(path.dirname(file), { recursive: true });
    const temporary = `${file}.tmp-${process.pid}`;
    const payload = {
      schema: WORKSPACE_REGISTRY_SCHEMA,
      version: 1,
      activeId,
      updatedAt: new Date().toISOString(),
      workspaces: entries.map((entry) => ({ id: entry.id, name: entry.name, root: entry.root })),
    };
    writeFileSync(temporary, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
    renameSync(temporary, file);
  } catch {
    warnings.push('workspaces.json 写入失败；本次仅使用内存注册表');
  }
}

/** 读取/补全应用级 registry；持久项 + 测试 env 项都参与枚举，env 项不落盘。 */
export function loadWorkspaceRegistry(options: LoadWorkspaceRegistryOptions): WorkspaceRegistrySnapshot {
  const warnings: string[] = [];
  const current = normalizeEntry(options.current);
  if (!current) throw new Error('current workspace registration is invalid');
  const file = options.appDataDir ? path.join(path.resolve(options.appDataDir), WORKSPACE_REGISTRY_FILE) : '';
  const persisted = file === '' ? [] : readPersisted(file, warnings);
  const base = dedupeByRoot([current, ...persisted.filter((entry) => rootKey(entry.root) !== rootKey(current.root))], warnings);
  const envEntries = parseEnvEntries(options.env, warnings);
  const workspaces = dedupeByRoot([...base, ...envEntries.filter((entry) => rootKey(entry.root) !== rootKey(current.root))], warnings);
  const persistedHasCurrent = persisted.some((entry) => entry.id === current.id && rootKey(entry.root) === rootKey(current.root));
  if (file !== '' && (!existsSync(file) || !persistedHasCurrent)) writePersisted(file, base, current.id, warnings);
  return { schema: WORKSPACE_REGISTRY_SCHEMA, activeId: current.id, workspaces, warnings };
}
