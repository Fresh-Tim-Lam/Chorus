/** Electron 单实例锁 helper（task-83）：第二实例聚焦已有窗口后退出。 */
export interface SingleInstanceAppLike {
  requestSingleInstanceLock(): boolean;
  quit(): void;
  on(event: 'second-instance', listener: () => void): void;
}

export interface SingleInstanceOptions {
  env?: NodeJS.ProcessEnv;
  onSecondInstance?: () => void;
}

/** 测试/脚本可用 CHORUS_DISABLE_SINGLE_INSTANCE=1 旁路；生产默认启用。 */
export function acquireSingleInstanceLock(app: SingleInstanceAppLike, options: SingleInstanceOptions = {}): boolean {
  if (options.env?.CHORUS_DISABLE_SINGLE_INSTANCE === '1') return true;
  if (!app.requestSingleInstanceLock()) {
    app.quit();
    return false;
  }
  app.on('second-instance', options.onSecondInstance ?? (() => undefined));
  return true;
}
