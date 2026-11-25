/**
 * Chorus Electron dev shell 主进程（S1-1 + S3-3b-1）。
 *
 * 职责：品牌窗口（Chorus / ai.chorus.desktop / 深色 1280×800 / 品牌图标）+
 * **作为独立 `chorusd` 的客户端**（探测/拉起 daemon、加载其 URL；关闭窗口不杀 daemon）+
 * 启动自检（窗口标题、app 身份、preload、图标、6 个导航占位、无 DSH 字样）+
 * 截图证据（`artifacts/s1-shell/chorus-window.png`）。
 * 运行：
 *   pnpm desktop:dev              # build + ensure daemon + 打开 dev 窗口
 *   pnpm desktop:dev --devtools   # 打开窗口并弹出 DevTools
 *   pnpm desktop:dev --smoke      # 启动 → 截图 → 打印自检 JSON → 退出（不自动停 daemon，用 pnpm daemon:stop）
 *
 * 只做壳，不做业务；daemon 生命周期见 `src/daemon/README.md`。
 */
import { app, BrowserWindow, dialog } from 'electron';
import { copyFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { EnsuredDaemon } from '../daemon/lifecycle/daemon-control.js';
import { createDaemonWatchdog, createDesktopAppOptions, logShellCloseDaemonState, startDesktopDaemon, type DaemonWatchdog, type DesktopAppOptions } from './daemon/daemon-session.js';
import { bootstrapDesktopAppLifecycle } from './app/app-bootstrap.js';
import { captureAndVerifyStartup } from './app/startup-check.js';
import { daemonUrl, loadInitialWindow, writeDiagnostic } from './app/startup-navigation.js';
import { installDecisionsControlPlane } from './control-plane/install.js';

const APP_NAME = 'Chorus';
const APP_ID = 'ai.chorus.desktop';
const WINDOW_TITLE = 'Chorus';
const WINDOW_BACKGROUND = '#10201D';
const WINDOW_WIDTH = 1280;
const WINDOW_HEIGHT = 800;
const WORKSPACE_ID = 'chorus';
const STARTUP_TIMEOUT_MS = 30_000;

/** dist/desktop/main.js 与 app root（构建产物上溯两级） */
const moduleDir = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(moduleDir, '..', '..');
const INITIAL_WORKSPACE_ROOT = APP_ROOT;
const argFlags = new Set(process.argv.filter((argument) => argument.startsWith('--')));
const smokeMode = argFlags.has('--smoke');
const showDevTools = argFlags.has('--devtools');

// 应用级 userData 与单实例锁必须先于 ready/迁移；第二实例不写应用数据。
const lifecycle = bootstrapDesktopAppLifecycle(app, {
  appRoot: APP_ROOT,
  appName: APP_NAME,
  env: process.env,
  onSecondInstance: focusMainWindow,
});
const hasSingleInstance = lifecycle.hasSingleInstance;
app.disableHardwareAcceleration();
process.env.CHORUS_APP_VERSION = app.getVersion();

/** Electron 只接受 `.mjs` 作为 ESM preload，构建产物为 `.js`（本包 type=module），启动时复制一份。 */
function preparePreload(): string {
  const built = path.join(moduleDir, 'preload.js');
  if (!existsSync(built)) fail(`preload not built: ${built}（先跑 pnpm build）`);
  const esm = path.join(moduleDir, 'preload.mjs');
  copyFileSync(built, esm);
  return esm;
}

let daemon: EnsuredDaemon | undefined;
let watchdog: DaemonWatchdog | undefined;
let mainWindow: BrowserWindow | null = null;

/** 第二实例：聚焦已有窗口后自己退出（不另起 daemon/写注册表）。 */
function focusMainWindow(): void {
  console.log('[chorus-desktop] second instance: focusing existing window');
  const window = mainWindow;
  if (!window || window.isDestroyed()) return;
  if (window.isMinimized()) window.restore();
  window.show();
  window.focus();
}
function fail(message: string): never {
  console.error(`[chorus-desktop] FAILED: ${message}`);
  app.exit(1);
  throw new Error(message);
}
function createWindow(url: string, iconPath: string, preloadPath: string): BrowserWindow {
  const window = new BrowserWindow({
    width: WINDOW_WIDTH,
    height: WINDOW_HEIGHT,
    minWidth: 960,
    minHeight: 640,
    title: WINDOW_TITLE,
    backgroundColor: WINDOW_BACKGROUND,
    icon: iconPath,
    show: true,
    autoHideMenuBar: true,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: true,
    },
  });
  window.setMenuBarVisibility(false);
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('preload-error', (_event, preloadPathValue, error) => {
    console.error(`[chorus-desktop] preload error (${preloadPathValue}):`, error);
  });
  window.webContents.on('console-message', (_event, _level, message, line, source) => console.error(`[renderer] ${message} (${source}:${line})`));
  void import('./shell/devtools.js').then(({ attachDevTools }) => attachDevTools(window, showDevTools));
  console.log(`[chorus-desktop] loading ${url}`);
  return window;
}

async function run(): Promise<void> {
  await app.whenReady();
  if (process.platform === 'win32') app.setAppUserModelId(APP_ID);

  const appRoot = APP_ROOT, workspaceRoot = INITIAL_WORKSPACE_ROOT;
  const assetsDir = path.join(appRoot, 'src', 'desktop', 'assets');
  const rendererDir = path.join(appRoot, 'src', 'desktop', 'renderer');
  const iconPath = path.join(assetsDir, 'chorus-app.ico');
  const preloadPath = preparePreload();
  if (!existsSync(iconPath)) fail(`brand icon missing: ${iconPath}`);
  // UI-65：跨工作区拍板控制面；renderer 只经 IPC 消费，不直接读 JSONL。
  installDecisionsControlPlane({ appDataDir: lifecycle.appDataDir, current: { id: WORKSPACE_ID, name: APP_NAME, root: workspaceRoot }, env: process.env, log: (message) => console.log(message) });
  const startupTimer = setTimeout(() => {
    console.error(`[chorus-desktop] FAILED: startup timeout after ${STARTUP_TIMEOUT_MS}ms`);
    app.exit(1);
  }, STARTUP_TIMEOUT_MS);
  try {
    // 壳只做客户端：复用/拉起独立 chorusd；启动失败会重试 3 次并抛明确错误（不开假窗口）。
    const desktopOptions: DesktopAppOptions = createDesktopAppOptions({
      appRoot,
      workspaceRoot,
      rendererDir,
      assetsDir,
      version: app.getVersion(),
      log: (message) => console.log(`[chorus-desktop] ${message}`),
    });
    const startup = await startDesktopDaemon(desktopOptions);
    daemon = startup;
    console.log(
      `[chorus-desktop] chorusd pid=${daemon.info.pid} url=${daemon.info.url} reused=${daemon.reused} spawned=${daemon.spawned} attempts=${startup.attempts.length}`,
    );
    const window = createWindow(daemonUrl(daemon.info), iconPath, preloadPath);
    mainWindow = window;
    window.on('closed', () => { mainWindow = null; });
    app.on('window-all-closed', () => {
      // 关壳不主动停 daemon；只探测并如实记录 alive/dead。
      watchdog?.stop();
      void logShellCloseDaemonState({ workspaceRoot, log: desktopOptions.log }).finally(() => app.quit());
    });
    const loaded = await loadInitialWindow({ window, url: daemonUrl(daemon.info), ensure: async () => { const ensured = await startDesktopDaemon(desktopOptions); daemon = ensured; return ensured; }, log: (message) => writeDiagnostic((line) => console.log(line), message) });
    await captureAndVerifyStartup({
      window,
      daemonInfo: daemon.info,
      reused: daemon.reused,
      appRoot,
      workspaceRoot,
      workspaceId: WORKSPACE_ID,
      appName: APP_NAME,
      appId: APP_ID,
      windowTitle: WINDOW_TITLE,
      smoke: smokeMode,
      devtools: showDevTools,
      fail,
    });
    watchdog = createDaemonWatchdog({ ...desktopOptions, window, initialUrl: loaded.url });
  } finally {
    clearTimeout(startupTimer);
  }
  if (smokeMode) app.exit(0);
}
if (hasSingleInstance) {
  run().catch((error: unknown) => {
    const message = error instanceof Error ? error.stack ?? error.message : String(error);
    console.error(`[chorus-desktop] FAILED: ${message}`);
    if (!smokeMode) dialog.showErrorBox('Chorus 无法启动', message);
    app.exit(1);
  });
}
