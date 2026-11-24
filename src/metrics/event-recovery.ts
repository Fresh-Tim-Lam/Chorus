/** D-169：事件日志回放与幂等补偿判定；不修改既有事件行。 */
import { existsSync, readFileSync } from 'node:fs';

export type EventLike = { ts: number; kind: string; task?: unknown; revision?: unknown; [key: string]: unknown };

export function readEventFile(file?: string): EventLike[] {
  if (!file || !existsSync(file)) return [];
  const events: EventLike[] = [];
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]?.trim() ?? '';
    if (line === '') continue;
    try {
      const value: unknown = JSON.parse(line);
      if (value && typeof value === 'object' && !Array.isArray(value)
        && typeof (value as EventLike).ts === 'number' && typeof (value as EventLike).kind === 'string') events.push(value as EventLike);
      else throw new Error('not a valid event object');
    } catch (error) {
      throw new Error(`event log corrupt: ${file} line ${index + 1}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return events;
}

export function hasTaskEvent(events: readonly EventLike[], kind: string, taskId: string, revision: number): boolean {
  return events.some((event) => event.kind === kind && event.task === taskId && event.revision === revision);
}
