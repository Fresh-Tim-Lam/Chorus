/** UI-65 preload 白名单桥：只构造 desktop 只读信息 + 两个 decisions IPC 方法。 */
import { ipcRenderer } from 'electron';
import { DECISIONS_LIST_ALL_CHANNEL, DECISIONS_RESOLVE_CHANNEL } from './decisions-channels.js';

export interface ChorusBridge {
  desktop: Readonly<{
    appName: string;
    version: string;
    platform: NodeJS.Platform;
    readingEngine: 's1a' | 'memoria-vendor';
    runtime: Readonly<{ electron: string; chrome: string; node: string }>;
  }>;
  decisions: Readonly<{
    listAll: () => Promise<unknown>;
    resolve: (request: unknown) => Promise<unknown>;
  }>;
}

export function createChorusBridge(): ChorusBridge {
  return Object.freeze({
    desktop: Object.freeze({
      appName: 'Chorus',
      version: process.env.CHORUS_APP_VERSION ?? '0.0.0',
      platform: process.platform,
      readingEngine: process.env.CHORUS_READING_ENGINE === 'memoria-vendor' ? 'memoria-vendor' : 's1a',
      runtime: Object.freeze({
        electron: process.versions.electron ?? '',
        chrome: process.versions.chrome ?? '',
        node: process.versions.node,
      }),
    }),
    decisions: Object.freeze({
      listAll: () => ipcRenderer.invoke(DECISIONS_LIST_ALL_CHANNEL),
      resolve: (request: unknown) => ipcRenderer.invoke(DECISIONS_RESOLVE_CHANNEL, request),
    }),
  });
}
