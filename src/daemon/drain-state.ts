/**
 * chorusd draining 状态（S3-3b-2，进程内单例）。
 *
 * daemon 收到 SIGTERM/SIGINT 后置 draining=true；`src/daemon/api.ts` 在写路由
 * （POST /api/commands、POST /api/commands/:id/dispatch）检查该状态并返回 503，
 * 保证 drain 期间不再接受新任务。只影响当前 daemon 进程；测试用 `endDraining()` 复位。
 */
export interface DrainState {
  draining: boolean;
  reason: string | null;
  startedAt: string | null;
}

type DrainListener = (reason: string) => void;
const listeners = new Set<DrainListener>();
let state: DrainState = { draining: false, reason: null, startedAt: null };

/** 进入 draining（幂等）；用于 SIGTERM/SIGINT 与 HTTP stop 请求。 */
export function beginDraining(reason: string): void {
  if (state.draining) return;
  state = { draining: true, reason, startedAt: new Date().toISOString() };
}

/**
 * 跨进程 stop 请求：Windows 上 `process.kill(pid,'SIGTERM')` 不会触发 JS 信号处理器，
 * 因此 daemon:stop 通过 `POST /api/daemon/drain` 调用这里，再由 daemon 主进程执行 drain。
 */
export function requestDrain(reason: string): void {
  if (state.draining) return; // 幂等：重复 stop 请求不重复触发 shutdown
  beginDraining(reason);
  for (const listener of listeners) listener(reason);
}

export function onDrainRequested(listener: DrainListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function endDraining(): void {
  state = { draining: false, reason: null, startedAt: null };
}

export function isDraining(): boolean {
  return state.draining;
}

export function getDrainState(): DrainState {
  return { ...state };
}
