/** UI-65 preload 白名单桥：只构造 desktop 只读信息 + decisions IPC 方法。 */
import { ipcRenderer } from 'electron';
import { DECISIONS_AMEND_CHANNEL, DECISIONS_LIST_ALL_CHANNEL, DECISIONS_RESOLVE_CHANNEL, DECISIONS_REVIEW_ACK_CHANNEL, DECISIONS_UPDATE_CHANNEL, EVIDENCE_REBOUND_CHANNEL, EVIDENCE_REVIEW_REQUIRED_CHANNEL } from './decisions-channels.js';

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
    update: (request: unknown) => Promise<unknown>;
    amend: (request: unknown) => Promise<unknown>;
    ackEvidenceReview: (request: unknown) => Promise<unknown>;
  }>;
  onEvidenceRebound: (listener: (payload: unknown) => void) => () => void;
  onEvidenceReviewRequired: (listener: (payload: unknown) => void) => () => void;
}

export function createChorusBridge(): ChorusBridge {
  return Object.freeze({
    desktop: Object.freeze({
      appName: 'Chorus',
      version: process.env.CHORUS_APP_VERSION ?? '0.0.0',
      platform: process.platform,
      readingEngine: process.env.CHORUS_READING_ENGINE === 's1a' ? 's1a' : 'memoria-vendor',
      runtime: Object.freeze({
        electron: process.versions.electron ?? '',
        chrome: process.versions.chrome ?? '',
        node: process.versions.node,
      }),
    }),
    decisions: Object.freeze({
      listAll: () => ipcRenderer.invoke(DECISIONS_LIST_ALL_CHANNEL),
      resolve: (request: unknown) => ipcRenderer.invoke(DECISIONS_RESOLVE_CHANNEL, request),
      update: (request: unknown) => ipcRenderer.invoke(DECISIONS_UPDATE_CHANNEL, request),
      amend: (request: unknown) => ipcRenderer.invoke(DECISIONS_AMEND_CHANNEL, request),
      ackEvidenceReview: (request: unknown) => ipcRenderer.invoke(DECISIONS_REVIEW_ACK_CHANNEL, request),
    }),
    onEvidenceRebound: (listener: (payload: unknown) => void) => {
      const wrapped = (_event: unknown, payload: unknown) => listener(payload);
      ipcRenderer.on(EVIDENCE_REBOUND_CHANNEL, wrapped);
      return () => ipcRenderer.removeListener(EVIDENCE_REBOUND_CHANNEL, wrapped);
    },
    onEvidenceReviewRequired: (listener: (payload: unknown) => void) => {
      const wrapped = (_event: unknown, payload: unknown) => listener(payload);
      ipcRenderer.on(EVIDENCE_REVIEW_REQUIRED_CHANNEL, wrapped);
      return () => ipcRenderer.removeListener(EVIDENCE_REVIEW_REQUIRED_CHANNEL, wrapped);
    },
  });
}
