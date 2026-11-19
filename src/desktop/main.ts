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
import { copyFileSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { EnsuredDaemon } from '../daemon/daemon-control.js';
import { createDaemonWatchdog, createDesktopAppOptions, logShellCloseDaemonState, startDesktopDaemon, type DaemonWatchdog, type DesktopAppOptions } from './daemon-session.js';

const APP_NAME = 'Chorus';
const APP_ID = 'ai.chorus.desktop';
const WINDOW_TITLE = 'Chorus';
const WINDOW_BACKGROUND = '#10201D';
const WINDOW_WIDTH = 1280;
const WINDOW_HEIGHT = 800;
const WORKSPACE_ID = 'chorus';
const RENDER_SETTLE_MS = 700;
const STARTUP_TIMEOUT_MS = 30_000;
const SCREENSHOT_RELATIVE_PATH = path.join('artifacts', 's1-shell', 'chorus-window.png');

/** dist/desktop/main.js 所在目录（构建产物） */
const moduleDir = path.dirname(fileURLToPath(import.meta.url));
/** 仓库根 = dist/desktop/../..（dev shell 由仓库内源码与 renderer 驱动，不打包） */
const APP_ROOT = path.resolve(moduleDir, '..', '..');
/** 壳自己的持久 profile 放工作区 .chorus/ 下（ADR-0010 §5：工作区状态归 .chorus/） */
const USER_DATA_DIR = path.join(APP_ROOT, '.chorus', 'desktop', 'profile');
const argFlags = new Set(process.argv.filter((argument) => argument.startsWith('--')));
const smokeMode = argFlags.has('--smoke');
const showDevTools = argFlags.has('--devtools');

// 必须在 ready / 创建窗口前设置 name 与 userData：
// - name 决定窗口默认名与 userData 默认路径；
// - 显式 userData 让 dev 壳的工作区状态自包含（并在受限环境下避开默认 profile 初始化问题）。
//   注意：额外用 Chromium switch 传递，受限环境里仅 setPath 不足以保证 profile 初始化走该目录。
app.setName(APP_NAME);
app.setPath('userData', USER_DATA_DIR);
app.commandLine.appendSwitch('user-data-dir', USER_DATA_DIR);
mkdirSync(USER_DATA_DIR, { recursive: true });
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

interface LandingProbe {
  title: string;
  ready: boolean;
  iconLoaded: boolean;
  navLabels: string[];
  footer: string;
  bridge: { appName?: string; version?: string; platform?: string; electron?: string } | null;
  bodyText: string;
}

const PROBE_SCRIPT = `(() => {
  const icon = document.querySelector('[data-testid="brand-icon"]');
  const footer = document.querySelector('[data-testid="shell-footer"]');
  const bridge = window.chorus && window.chorus.desktop ? window.chorus.desktop : null;
  return {
    title: document.title,
    ready: window.__CHORUS_RENDERER_READY__ === true,
    iconLoaded: Boolean(icon && icon.complete && icon.naturalWidth > 0),
    navLabels: Array.from(document.querySelectorAll('[data-nav]')).map((element) => element.textContent.trim()),
    footer: footer ? footer.textContent.trim() : '',
    bridge: bridge
      ? {
          appName: bridge.appName,
          version: bridge.version,
          platform: bridge.platform,
          electron: bridge.runtime ? bridge.runtime.electron : '',
        }
      : null,
    bodyText: document.body.innerText.replace(/\\s+/g, ' ').slice(0, 600),
  };
})()`;

let daemon: EnsuredDaemon | undefined;
let watchdog: DaemonWatchdog | undefined;

function fail(message: string): never {
  console.error(`[chorus-desktop] FAILED: ${message}`);
  app.exit(1);
  throw new Error(message);
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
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
  void import('./devtools.js').then(({ attachDevTools }) => attachDevTools(window, showDevTools));
  console.log(`[chorus-desktop] loading ${url}`);
  return window;
}

/**
 * 读取生效的 AppUserModelID。Electron 公开 API 只有 `setAppUserModelId`（历史上存在过
 * `getAppUserModelId`，当前 45.x 类型定义没有），因此运行期先探测 getter，不存在时
 * 回退到本进程设置的值，并用 `appUserModelIdSource` 如实标注来源。
 */
function readAppUserModelId(): { value: string; source: 'getter' | 'set-value' } {
  const maybeGetter = (app as unknown as { getAppUserModelId?: () => string }).getAppUserModelId;
  if (typeof maybeGetter === 'function') {
    try {
      return { value: maybeGetter.call(app), source: 'getter' };
    } catch {
      // 回退到 set 值
    }
  }
  return { value: APP_ID, source: 'set-value' };
}

async function captureAndVerify(window: BrowserWindow, daemonInfo: EnsuredDaemon['info'], reused: boolean, appRoot: string): Promise<void> {
  await delay(RENDER_SETTLE_MS);
  const probe = (await window.webContents.executeJavaScript(PROBE_SCRIPT, true)) as LandingProbe;

  const screenshotPath = path.join(appRoot, SCREENSHOT_RELATIVE_PATH);
  mkdirSync(path.dirname(screenshotPath), { recursive: true });
  const image = await window.webContents.capturePage();
  writeFileSync(screenshotPath, image.toPNG());
  const screenshotBytes = existsSync(screenshotPath) ? statSync(screenshotPath).size : 0;

  const windowTitle = window.getTitle();
  const appName = app.getName();
  const appUserModelId = readAppUserModelId();
  const expectedNav = ['Workspace', 'Decisions', 'Team', 'Tasks', 'Sessions', 'Timeline'];
  const checks: Record<string, boolean> = {
    windowTitle: windowTitle === WINDOW_TITLE,
    appName: appName === APP_NAME,
    appUserModelId: process.platform !== 'win32' || appUserModelId.value === APP_ID,
    pageTitle: probe.title === WINDOW_TITLE,
    rendererReady: probe.ready,
    iconLoaded: probe.iconLoaded,
    navCount: Array.isArray(probe.navLabels) && probe.navLabels.length === 6,
    navLabels: expectedNav.every((label) => probe.navLabels.includes(label)),
    workspaceLabel: probe.bodyText.includes('MVP 常驻工作区 chorus'),
    footerPort: probe.footer.includes(`localhost:${daemonInfo.port}`),
    preloadBridge: probe.bridge?.appName === APP_NAME,
    noDshBranding: !/dsh|deepseek/i.test(probe.bodyText),
    screenshotWritten: screenshotBytes > 0,
  };

  const summary = {
    windowTitle,
    appName,
    appUserModelId: appUserModelId.value,
    appUserModelIdSource: appUserModelId.source,
    serverUrl: daemonInfo.url,
    port: daemonInfo.port,
    daemonPid: daemonInfo.pid,
    daemonReused: reused,
    workspaceId: WORKSPACE_ID,
    workspaceRoot: appRoot,
    userDataDir: USER_DATA_DIR,
    pageTitle: probe.title,
    navLabels: probe.navLabels,
    preloadBridge: probe.bridge,
    screenshot: screenshotPath,
    screenshotBytes,
    smoke: smokeMode,
    devtools: showDevTools,
  };
  console.log(JSON.stringify({ summary, checks }, null, 2));

  const failedChecks = Object.entries(checks)
    .filter(([, passed]) => !passed)
    .map(([name]) => name);
  if (failedChecks.length > 0) fail(`self-checks failed: ${failedChecks.join(', ')}`);
}

async function run(): Promise<void> {
  await app.whenReady();
  if (process.platform === 'win32') app.setAppUserModelId(APP_ID);

  const appRoot = APP_ROOT;
  const assetsDir = path.join(appRoot, 'src', 'desktop', 'assets');
  const rendererDir = path.join(appRoot, 'src', 'desktop', 'renderer');
  const iconPath = path.join(assetsDir, 'chorus-app.ico');
  const preloadPath = preparePreload();
  if (!existsSync(iconPath)) fail(`brand icon missing: ${iconPath}`);
  const startupTimer = setTimeout(() => {
    console.error(`[chorus-desktop] FAILED: startup timeout after ${STARTUP_TIMEOUT_MS}ms`);
    app.exit(1);
  }, STARTUP_TIMEOUT_MS);
  try {
    // 壳只做客户端：复用/拉起独立 chorusd；启动失败会重试 3 次并抛明确错误（不开假窗口）。
    const desktopOptions: DesktopAppOptions = createDesktopAppOptions({
      appRoot,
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
    const window = createWindow(daemon.info.url, iconPath, preloadPath);
    watchdog = createDaemonWatchdog({ ...desktopOptions, window, initialUrl: daemon.info.url });
    app.on('window-all-closed', () => {
      // 关壳不主动停 daemon；只探测并如实记录 alive/dead。
      watchdog?.stop();
      void logShellCloseDaemonState({ appRoot, log: desktopOptions.log }).finally(() => app.quit());
    });
    await window.loadURL(daemon.info.url);
    await captureAndVerify(window, daemon.info, daemon.reused, appRoot);
  } finally {
    clearTimeout(startupTimer);
  }
  if (smokeMode) app.exit(0);
}

run().catch((error: unknown) => {
  const message = error instanceof Error ? error.stack ?? error.message : String(error);
  console.error(`[chorus-desktop] FAILED: ${message}`);
  if (!smokeMode) dialog.showErrorBox('Chorus 无法启动', message);
  app.exit(1);
});
