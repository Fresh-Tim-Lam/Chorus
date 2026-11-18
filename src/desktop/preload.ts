/**
 * Chorus desktop preload（S1-1）：向渲染层暴露只读的壳信息。
 *
 * 加载方式：构建产物 `dist/desktop/preload.js` 在本包 `"type": "module"` 下是 ESM，
 * 而 Electron 要求 ESM preload 使用 `.mjs` 扩展名，因此主进程启动时把它复制为
 * `dist/desktop/preload.mjs` 再挂到 BrowserWindow（见 `main.ts` 的 preparePreload）。
 * 只暴露只读、无凭据的版本/平台信息，不暴露 Node API、文件系统或 IPC。
 */
import { contextBridge } from 'electron';

const desktop = Object.freeze({
  appName: 'Chorus',
  version: process.env.CHORUS_APP_VERSION ?? '0.0.0',
  platform: process.platform,
  runtime: Object.freeze({
    electron: process.versions.electron ?? '',
    chrome: process.versions.chrome ?? '',
    node: process.versions.node,
  }),
});

contextBridge.exposeInMainWorld('chorus', Object.freeze({ desktop }));
