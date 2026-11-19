/**
 * Electron 启动自检（task-83 从 main.ts 抽出）：窗口标题/身份/preload/图标/6 nav/品牌/screenshot。
 * app root 只决定资源与截图目录；summary 的 workspaceRoot 使用实际 workspace 数据根。
 */
import { app, type BrowserWindow } from 'electron';
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { EnsuredDaemon } from '../../daemon/lifecycle/daemon-control.js';

const RENDER_SETTLE_MS = 700;
const SCREENSHOT_RELATIVE_PATH = path.join('artifacts', 's1-shell', 'chorus-window.png');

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

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 读取生效的 AppUserModelID。Electron 公开 API 只有 `setAppUserModelId`（历史上存在过
 * `getAppUserModelId`，当前 45.x 类型定义没有），因此运行期先探测 getter，不存在时
 * 回退到本进程设置的值，并用 `appUserModelIdSource` 如实标注来源。
 */
function readAppUserModelId(fallback: string): { value: string; source: 'getter' | 'set-value' } {
  const maybeGetter = (app as unknown as { getAppUserModelId?: () => string }).getAppUserModelId;
  if (typeof maybeGetter === 'function') {
    try {
      return { value: maybeGetter.call(app), source: 'getter' };
    } catch {
      // 回退到 set 值
    }
  }
  return { value: fallback, source: 'set-value' };
}

export interface StartupCheckOptions {
  window: BrowserWindow;
  daemonInfo: EnsuredDaemon['info'];
  reused: boolean;
  appRoot: string;
  workspaceRoot: string;
  workspaceId: string;
  appName: string;
  appId: string;
  windowTitle: string;
  smoke: boolean;
  devtools: boolean;
  fail: (message: string) => never;
}

export async function captureAndVerifyStartup(options: StartupCheckOptions): Promise<void> {
  const { window, daemonInfo, appRoot, workspaceRoot, appName, appId, windowTitle, fail } = options;
  await delay(RENDER_SETTLE_MS);
  const probe = (await window.webContents.executeJavaScript(PROBE_SCRIPT, true)) as LandingProbe;

  const screenshotPath = path.join(appRoot, SCREENSHOT_RELATIVE_PATH);
  mkdirSync(path.dirname(screenshotPath), { recursive: true });
  const image = await window.webContents.capturePage();
  writeFileSync(screenshotPath, image.toPNG());
  const screenshotBytes = existsSync(screenshotPath) ? statSync(screenshotPath).size : 0;

  const windowTitleValue = window.getTitle();
  const appNameValue = app.getName();
  const appUserModelId = readAppUserModelId(appId);
  const expectedNav = ['Workspace', 'Decisions', 'Team', 'Tasks', 'Sessions', 'Timeline'];
  const checks: Record<string, boolean> = {
    windowTitle: windowTitleValue === windowTitle,
    appName: appNameValue === appName,
    appUserModelId: process.platform !== 'win32' || appUserModelId.value === appId,
    pageTitle: probe.title === windowTitle,
    rendererReady: probe.ready,
    iconLoaded: probe.iconLoaded,
    navCount: Array.isArray(probe.navLabels) && probe.navLabels.length === 6,
    navLabels: expectedNav.every((label) => probe.navLabels.includes(label)),
    workspaceLabel: probe.bodyText.includes('MVP 常驻工作区 chorus'),
    footerPort: probe.footer.includes(`localhost:${daemonInfo.port}`),
    preloadBridge: probe.bridge?.appName === appName,
    noDshBranding: !/dsh|deepseek/i.test(probe.bodyText),
    screenshotWritten: screenshotBytes > 0,
  };

  const summary = {
    windowTitle: windowTitleValue,
    appName: appNameValue,
    appUserModelId: appUserModelId.value,
    appUserModelIdSource: appUserModelId.source,
    serverUrl: daemonInfo.url,
    port: daemonInfo.port,
    daemonPid: daemonInfo.pid,
    daemonReused: options.reused,
    workspaceId: options.workspaceId,
    workspaceRoot,
    pageTitle: probe.title,
    navLabels: probe.navLabels,
    preloadBridge: probe.bridge,
    screenshot: screenshotPath,
    screenshotBytes,
    smoke: options.smoke,
    devtools: options.devtools,
  };
  console.log(JSON.stringify({ summary, checks }, null, 2));

  const failedChecks = Object.entries(checks)
    .filter(([, passed]) => !passed)
    .map(([name]) => name);
  if (failedChecks.length > 0) fail(`self-checks failed: ${failedChecks.join(', ')}`);
}
