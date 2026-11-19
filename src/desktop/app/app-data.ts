/**
 * Electron 应用级数据目录 + 旧仓库 profile 一次性迁移（task-83）。
 * 迁移失败不删除旧 profile；成功后旧目录保留，可用 CHORUS_APP_DATA 指回旧目录回退。
 */
import { cpSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import path from 'node:path';

export type MigrationStatus = 'migrated' | 'skipped' | 'failed';
export interface ProfileMigrationResult {
  status: MigrationStatus;
  reason: 'copied' | 'legacy-missing' | 'target-exists' | 'copy-failed';
}

const TRANSIENT_PROFILE_ENTRIES = new Set(['SingletonLock', 'SingletonCookie', 'SingletonSocket', 'lockfile', 'DevToolsActivePort']);
function isTransientProfileEntry(filePath: string): boolean {
  return TRANSIENT_PROFILE_ENTRIES.has(path.basename(filePath));
}

/** CHORUS_APP_DATA 覆盖优先；否则使用 Electron 默认 userData（应用级）。 */
export function resolveAppDataDir(options: { override?: string; userData: string }): string {
  const override = typeof options.override === 'string' ? options.override.trim() : '';
  return path.resolve(override !== '' ? override : options.userData);
}

export function ensureAppDataDir(dir: string): string {
  mkdirSync(dir, { recursive: true });
  return dir;
}

/** 目标不存在时把旧 profile 复制到临时目录再原子 rename；任何失败只清理临时目录。 */
export function migrateLegacyProfile(options: {
  legacyDir: string;
  targetDir: string;
  copyImpl?: (source: string, destination: string) => void;
}): ProfileMigrationResult {
  const legacyDir = path.resolve(options.legacyDir);
  const targetDir = path.resolve(options.targetDir);
  if (!existsSync(legacyDir)) return { status: 'skipped', reason: 'legacy-missing' };
  if (existsSync(targetDir)) {
    try {
      if (readdirSync(targetDir).length > 0) return { status: 'skipped', reason: 'target-exists' };
      rmSync(targetDir, { recursive: true, force: true });
    } catch {
      return { status: 'skipped', reason: 'target-exists' };
    }
  }
  const temporary = `${targetDir}.chorus-migrating-${process.pid}`;
  try {
    rmSync(temporary, { recursive: true, force: true });
    const copy = options.copyImpl ?? ((source, destination) => cpSync(source, destination, { recursive: true, force: true, filter: (filePath) => !isTransientProfileEntry(filePath) }));
    copy(legacyDir, temporary);
    mkdirSync(path.dirname(targetDir), { recursive: true });
    renameSync(temporary, targetDir);
    return { status: 'migrated', reason: 'copied' };
  } catch {
    rmSync(temporary, { recursive: true, force: true });
    return { status: 'failed', reason: 'copy-failed' };
  }
}
