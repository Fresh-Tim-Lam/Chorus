/** D-144: turn a completed task's explicit decisionRefs into execution signals. */
import type { StoredTask } from '../../tasks/task-store.js';
import { workspaceIdForRoot } from './evidence-binding-overlay.js';
import { applyDecisionExecutionSignal, type ExecutionSignalMutation } from './execution-signal-service.js';

export interface TaskCompletionSignalReport {
  taskId: string;
  workspaceId: string;
  decisionRefs: string[];
  signals: Array<ExecutionSignalMutation & { decisionId: string }>;
}

export function applyTaskCompletionSignals(rootDir: string, task: StoredTask, now = Date.now()): TaskCompletionSignalReport {
  const decisionRefs = task.decisionRefs ?? [];
  const workspaceId = workspaceIdForRoot(rootDir);
  const signals = decisionRefs.map((decisionId) => {
    const result = applyDecisionExecutionSignal(rootDir, decisionId, {
      signalId: `task.completed:${task.id}:${task.revision}:${decisionId}`,
      kind: 'task.completed',
      ref: task.id,
      decisionRefs: [decisionId],
      workspaceId,
      at: now,
      taskRefs: [task.id],
    }, now);
    return { ...result, decisionId };
  });
  return { taskId: task.id, workspaceId, decisionRefs, signals };
}
