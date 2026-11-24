/** D-162：任务执行路径共用的 TaskStore 工厂，统一装配 Pre-Read Gate hook。 */
import { TaskStore } from '../../tasks/task-store.js';
import { taskGateHook } from '../pre-read/gate-runtime.js';

export function createExecutionTaskStore(rootDir: string, now?: () => number): TaskStore {
  return new TaskStore({ rootDir, now, gateHook: taskGateHook(rootDir, 'worker'), evidenceRootDir: rootDir });
}
