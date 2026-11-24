/** D-195/196：从 queue + slice events 推导 Agent 状态与命令过程；无证据返回 unknown。 */
import { readSliceEvents, type SliceEvent, type SlicePhase } from '../../runtime/slice/slice-events.js';

export type AgentRuntimeStatus = 'running' | 'queued' | 'completed' | 'failed' | 'unknown';
export interface AgentRuntimeStatusView {
  roleId: string;
  status: AgentRuntimeStatus;
  commandId: string | null;
  source: string;
  ts: string | null;
}
export interface CommandProcessView {
  commandId: string;
  events: Array<{ ts: string; event: string; phase: string; route?: string; reason?: string; error?: string; durationMs?: number }>;
}

const ROLE_PHASE: Record<string, SlicePhase> = { lead: 'fast-leader', 'dev-implementer': 'worker', 'dev-reviewer': 'slow-leader' };
const STATUS_BY_EVENT: Record<string, AgentRuntimeStatus> = {
  'fast-leader.completed': 'completed', 'worker.started': 'running', 'worker.completed': 'completed',
  'slow-leader.started': 'running', 'slow-leader.completed': 'completed', 'slow-leader.failed': 'failed', 'slice.failed': 'failed',
};

export function deriveRuntimeStatuses(repoRoot: string, queue: { running: string | null; queued: string[] }): AgentRuntimeStatusView[] {
  const events = readSliceEvents(repoRoot);
  return Object.entries(ROLE_PHASE).map(([roleId, phase]) => {
    const matches = events.filter((event) => event.phase === phase);
    const last = matches.at(-1);
    if (last) {
      return {
        roleId, status: STATUS_BY_EVENT[last.event] ?? 'unknown', commandId: last.commandId,
        source: `slice-events:${last.event}`, ts: last.ts,
      };
    }
    if (queue.running && roleId === 'lead') return { roleId, status: 'running', commandId: queue.running, source: 'runtime-queue:running', ts: null };
    return { roleId, status: 'unknown', commandId: null, source: 'no-evidence', ts: null };
  });
}

export function readCommandProcess(repoRoot: string, commandId: string): CommandProcessView {
  const events: SliceEvent[] = readSliceEvents(repoRoot).filter((event) => event.commandId === commandId);
  return {
    commandId,
    events: events.map((event) => ({
      ts: event.ts, event: event.event, phase: event.phase,
      ...(event.route ? { route: event.route } : {}), ...(event.reason ? { reason: event.reason } : {}),
      ...(event.error ? { error: event.error.category } : {}), ...(event.durationMs === undefined ? {} : { durationMs: event.durationMs }),
    })),
  };
}
