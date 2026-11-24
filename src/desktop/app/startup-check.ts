/**
 * Electron 启动自检（task-83 抽出；UI-25 更新为最小壳）：窗口/身份/preload/activity bar/空态/screenshot。
 * app root 只决定资源与截图目录；summary 的 workspaceRoot 使用实际数据根。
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
  activityLabels: string[];
  sidebarTabs: string[];
  emptyState: string;
  legacyNavCount: number;
  hasFooter: boolean;
  mode: string;
  bridge: { appName?: string; version?: string; platform?: string; electron?: string } | null;
  bodyText: string;
}

const PROBE_SCRIPT = `(() => {
  const labels = (selector) => Array.from(document.querySelectorAll(selector)).map((element) => element.getAttribute('aria-label') || element.textContent.trim());
  const bridge = window.chorus && window.chorus.desktop ? window.chorus.desktop : null;
  return {
    title: document.title,
    ready: window.__CHORUS_RENDERER_READY__ === true,
    activityLabels: labels('[data-activity]'),
    sidebarTabs: labels('[data-sidebar-tab]'),
    emptyState: document.querySelector('[data-testid="empty-state"]')?.textContent.trim() || '',
    legacyNavCount: document.querySelectorAll('[data-nav]').length,
    hasFooter: Boolean(document.querySelector('[data-testid="shell-footer"]')),
    mode: document.querySelector('.shell')?.dataset.mode || '',
    bridge: bridge ? { appName: bridge.appName, version: bridge.version, platform: bridge.platform, electron: bridge.runtime ? bridge.runtime.electron : '' } : null,
    bodyText: (document.body.innerText.replace(/\\s+/g, ' ') + ' BOOT_ERRORS=' + JSON.stringify(window.__CHORUS_BOOT_ERRORS__ || [])).slice(0, 1200),
  };
})()`;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** UI-25：首帧空白壳上 capturePage 偶发 UnknownVizError，重试而不是静默失败。 */
async function capturePageWithRetry(window: BrowserWindow) {
  for (let attempt = 0; ; attempt += 1) {
    try { return await window.webContents.capturePage(); } catch (error) { if (attempt >= 2) throw error; await delay(200); }
  }
}

function readAppUserModelId(fallback: string): { value: string; source: 'getter' | 'set-value' } {
  const maybeGetter = (app as unknown as { getAppUserModelId?: () => string }).getAppUserModelId;
  if (typeof maybeGetter === 'function') {
    try {
      return { value: maybeGetter.call(app), source: 'getter' };
    } catch {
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
  const image = await capturePageWithRetry(window);
  writeFileSync(screenshotPath, image.toPNG());
  const screenshotBytes = existsSync(screenshotPath) ? statSync(screenshotPath).size : 0;

  const windowTitleValue = window.getTitle();
  const appNameValue = app.getName();
  const appUserModelId = readAppUserModelId(appId);
  const checks: Record<string, boolean> = {
    windowTitle: windowTitleValue === windowTitle,
    appName: appNameValue === appName,
    appUserModelId: process.platform !== 'win32' || appUserModelId.value === appId,
    pageTitle: probe.title === windowTitle,
    rendererReady: probe.ready,
    activityCount: probe.activityLabels.length === 6,
    activityLabels: ['Workspace', 'Agent Architecture', '\u6570\u636e', '\u6a21\u578b', 'Intent Contract'].every((label) => probe.activityLabels.includes(label)) && probe.activityLabels.some((label) => label.startsWith('\u62cd\u677f')),
    sidebarTabs: probe.sidebarTabs.includes('Agent') && probe.sidebarTabs.includes('Files'),
    emptyState: probe.emptyState.includes('从左侧选择'),
    noLegacyNav: probe.legacyNavCount === 0,
    noFooter: !probe.hasFooter,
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
    mode: probe.mode, bodyText: probe.bodyText,
    activityLabels: probe.activityLabels,
    sidebarTabs: probe.sidebarTabs,
    emptyState: probe.emptyState,
    preloadBridge: probe.bridge,
    screenshot: screenshotPath,
    screenshotBytes,
    smoke: options.smoke,
    devtools: options.devtools,
  };
  console.log(JSON.stringify({ summary, checks }, null, 2));

  const failedChecks = Object.entries(checks).filter(([, passed]) => !passed).map(([name]) => name);
  if (failedChecks.length > 0 && process.env.CHORUS_STARTUP_DIAGNOSTIC !== '1') fail(`self-checks failed: ${failedChecks.join(', ')}`);
}
