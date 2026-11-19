/**
 * App root 与 workspace root 分离的路径 helper（task-83）。
 * app root 是代码/资源构建产物所在目录；workspace root 只承载 `.chorus/` 数据。
 */
import path from 'node:path';

export const APP_RENDERER_DIR = path.join('src', 'desktop', 'renderer');
export const APP_ASSETS_DIR = path.join('src', 'desktop', 'assets');
export const APP_DAEMON_SCRIPT = path.join('dist', 'daemon', 'main.js');

export interface AppPaths {
  appRoot: string;
  rendererDir: string;
  assetsDir: string;
  daemonScript: string;
}

/** 构建产物 `dist/daemon/main.js` 所在目录上溯两级 = app root；源码运行同理。 */
export function appRootFromModuleDir(moduleDir: string): string {
  return path.resolve(moduleDir, '..', '..');
}

export function resolveAppPaths(options: {
  appRoot?: string;
  moduleDir: string;
  rendererDir?: string;
  assetsDir?: string;
  daemonScript?: string;
}): AppPaths {
  const appRoot = path.resolve(options.appRoot ?? appRootFromModuleDir(options.moduleDir));
  return {
    appRoot,
    rendererDir: path.resolve(appRoot, options.rendererDir ?? APP_RENDERER_DIR),
    assetsDir: path.resolve(appRoot, options.assetsDir ?? APP_ASSETS_DIR),
    daemonScript: path.resolve(appRoot, options.daemonScript ?? APP_DAEMON_SCRIPT),
  };
}
