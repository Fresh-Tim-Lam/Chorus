/**
 * Lead runtime 子进程环境策略（S3-3a-fix / fix2）：只读强制 + Electron 宿主兼容。
 *
 * 背景（fix2 根因）：`@deepseek-ai/dsh-sdk-client` 用 `process.execPath` spawn dsh runtime；
 * 在 Electron 主进程里 `process.execPath` 是 electron.exe，若子进程不带 `ELECTRON_RUN_AS_NODE=1`，
 * electron.exe 会按 GUI app 启动而不是 Node 脚本 → JSON-RPC 立刻断开（exit 2147483651）。
 *
 * 本模块只做纯函数式 env 构造：
 * - 无论宿主带什么 `DSH_PERMISSION_MODE`，子进程一律显式 `read-only`（dsh-base sandbox-policy 输入）；
 * - 仅 Electron 宿主追加 `ELECTRON_RUN_AS_NODE=1`；普通 Node 宿主不设置；
 * - 保留宿主其余 env（PATH 等）保证 runtime 能启动；不处理 key（由 dsh-runtime 单独注入/redact）。
 */
export const DSH_PERMISSION_MODE_ENV = 'DSH_PERMISSION_MODE';
export const DSH_READ_ONLY_MODE = 'read-only';
export const DSH_ELECTRON_RUN_AS_NODE_ENV = 'ELECTRON_RUN_AS_NODE';

export interface SanitizeLeadEnvOptions {
  /** 宿主是否为 Electron 主进程；省略时用 process.versions.electron 判断。 */
  electronHost?: boolean;
}

export interface SanitizedLeadEnv {
  env: NodeJS.ProcessEnv;
  permissionMode: typeof DSH_READ_ONLY_MODE;
  hostPermissionMode: string | null;
  overridden: boolean;
  electronHost: boolean;
  electronRunAsNode: boolean;
}

/** 当前进程是否 Electron 宿主（主进程/渲染进程均带 process.versions.electron）。 */
export function detectElectronHost(): boolean {
  return typeof process.versions.electron === 'string' && process.versions.electron !== '';
}

/**
 * 构造 Lead runtime 子进程环境：
 * 强制 read-only；Electron 宿主额外加 ELECTRON_RUN_AS_NODE=1（让 electron.exe 以 Node 运行 dsh bin）。
 */
export function sanitizeLeadRuntimeEnv(hostEnv: NodeJS.ProcessEnv, options: SanitizeLeadEnvOptions = {}): SanitizedLeadEnv {
  const electronHost = options.electronHost ?? detectElectronHost();
  const raw = hostEnv[DSH_PERMISSION_MODE_ENV];
  const hostPermissionMode = typeof raw === 'string' && raw.trim() !== '' ? raw.trim() : null;
  const env: NodeJS.ProcessEnv = { ...hostEnv, [DSH_PERMISSION_MODE_ENV]: DSH_READ_ONLY_MODE };
  if (electronHost) env[DSH_ELECTRON_RUN_AS_NODE_ENV] = '1';
  return {
    env,
    permissionMode: DSH_READ_ONLY_MODE,
    hostPermissionMode,
    overridden: hostPermissionMode !== null && hostPermissionMode !== DSH_READ_ONLY_MODE,
    electronHost,
    electronRunAsNode: electronHost,
  };
}
