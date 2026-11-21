/**
 * Chorus desktop preload（S1-1 / UI-65）：只暴露只读壳信息 + 白名单 decisions IPC。
 * ESM preload 由 main 复制为 `preload.mjs`；bridge 构造在 control-plane/preload-bridge.ts。
 */
import { contextBridge } from 'electron';
import { createChorusBridge } from './control-plane/preload-bridge.js';

contextBridge.exposeInMainWorld('chorus', createChorusBridge());
