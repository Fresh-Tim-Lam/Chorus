/** UI-65 控制面装配：main 只调用一次；registry/聚合/IPC 细节留在 control-plane。 */
import { ipcMain } from 'electron';
import { detectDaemon } from '../../daemon/lifecycle/daemon-control.js';
import { DecisionsAggregator } from './decisions-aggregate.js';
import { registerDecisionsIpc } from './decisions-ipc.js';
import { installEvidenceReboundForwarder } from '../app/evidence-rebound-forwarder.js';
import { loadWorkspaceRegistry, type WorkspaceRegistration } from './workspace-registry.js';

export interface InstallDecisionsControlPlaneOptions {
  appDataDir?: string;
  current: WorkspaceRegistration;
  env?: NodeJS.ProcessEnv;
  log?: (message: string) => void;
}

export function installDecisionsControlPlane(options: InstallDecisionsControlPlaneOptions): DecisionsAggregator {
  const registry = loadWorkspaceRegistry({ appDataDir: options.appDataDir, current: options.current, env: options.env });
  for (const warning of registry.warnings) options.log?.(`[chorus-desktop] workspace registry: ${warning}`);
  const aggregator = new DecisionsAggregator(registry, {
    detectDaemon: async (root) => {
      const detected = await detectDaemon(root);
      return detected === null ? null : { healthy: detected.healthy, url: detected.info.url };
    },
  });
  registerDecisionsIpc({ ipcMain, aggregator });
  installEvidenceReboundForwarder();
  return aggregator;
}
