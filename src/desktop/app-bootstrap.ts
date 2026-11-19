/**
 * Electron 启动前生命周期编排（task-83）：应用级 userData + 旧 profile 迁移 + 单实例锁。
 * 只依赖可注入的 app-like 接口，便于单测；不记录绝对路径或 secret。
 */
import path from 'node:path';
import { ensureAppDataDir, migrateLegacyProfile, resolveAppDataDir, type ProfileMigrationResult } from './app-data.js';
import { acquireSingleInstanceLock } from './single-instance.js';

export interface DesktopLifecycleAppLike {
  setName(name: string): void;
  getPath(name: 'userData'): string;
  setPath(name: 'userData', value: string): void;
  commandLine: { appendSwitch(name: string, value?: string): void };
  requestSingleInstanceLock(): boolean;
  quit(): void;
  on(event: 'second-instance', listener: () => void): void;
}

export interface DesktopLifecycleOptions {
  appRoot: string;
  appName: string;
  env?: NodeJS.ProcessEnv;
  onSecondInstance?: () => void;
}

export interface DesktopLifecycleResult {
  hasSingleInstance: boolean;
  appDataDir?: string;
  migration?: ProfileMigrationResult;
}

export function bootstrapDesktopAppLifecycle(app: DesktopLifecycleAppLike, options: DesktopLifecycleOptions): DesktopLifecycleResult {
  app.setName(options.appName);
  const hasSingleInstance = acquireSingleInstanceLock(app, { env: options.env, onSecondInstance: options.onSecondInstance });
  if (!hasSingleInstance) return { hasSingleInstance: false };
  const appDataDir = resolveAppDataDir({ override: options.env?.CHORUS_APP_DATA, userData: app.getPath('userData') });
  const legacyDir = path.join(path.resolve(options.appRoot), '.chorus', 'desktop', 'profile');
  const migration = migrateLegacyProfile({ legacyDir, targetDir: appDataDir });
  if (migration.status === 'failed') console.warn('[chorus-desktop] legacy profile migration failed; old profile kept');
  else if (migration.status === 'migrated') console.log('[chorus-desktop] legacy profile migrated to app data');
  ensureAppDataDir(appDataDir);
  app.setPath('userData', appDataDir);
  app.commandLine.appendSwitch('user-data-dir', appDataDir);
  return { hasSingleInstance: true, appDataDir, migration };
}
