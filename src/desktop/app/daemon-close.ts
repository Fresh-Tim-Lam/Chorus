/** 关壳时 daemon 健康探测（task-83 从 daemon-session 抽出）：只探测、不清 daemon、不写假状态。 */
import { appendDaemonEvent } from '../../daemon/lifecycle/daemon-recovery.js';
import { detectDaemon, type DetectedDaemon } from '../../daemon/lifecycle/daemon-control.js';
import { describeDaemonHealth } from '../../daemon/lifecycle/daemon-startup.js';

export async function logShellCloseDaemonState(options: {
  workspaceRoot?: string;
  appRoot?: string;
  log: (message: string) => void;
  detectImpl?: (workspaceRoot: string) => Promise<DetectedDaemon | null>;
}): Promise<{ health: 'healthy' | 'unhealthy' | 'dead'; pid?: number }> {
  const detect = options.detectImpl ?? ((root: string) => detectDaemon(root));
  const workspaceRoot = options.workspaceRoot ?? options.appRoot ?? process.cwd();
  let detected: DetectedDaemon | null = null;
  try {
    detected = await detect(workspaceRoot);
  } catch {
    detected = null;
  }
  const health = describeDaemonHealth(detected);
  const pid = detected?.info.pid;
  options.log(`[chorus-desktop] shell closed; chorusd ${health === 'healthy' ? 'alive' : 'dead'}${pid === undefined ? '' : ` pid=${pid}`}${health === 'unhealthy' ? ' (unhealthy)' : ''}`);
  appendDaemonEvent(workspaceRoot, { event: 'desktop-shell-closed', daemon: health === 'healthy' ? 'alive' : 'dead', health, ...(pid === undefined ? {} : { pid }) });
  return { health, pid };
}
