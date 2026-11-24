/**
 * 事件日志：append-only 的 Chorus 运行时事件。
 * 一行一个 JSON，至少含 `ts`/`kind`；时间由调用方注入，构造时回放已有文件。
 */
import { appendFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { readEventFile } from './event-recovery.js';

export interface ChorusEvent {
  ts: number;
  kind: string;
  [key: string]: unknown;
}

export class EventLog {
  readonly events: ChorusEvent[] = [];

  constructor(private readonly file?: string) {
    if (file) mkdirSync(path.dirname(file), { recursive: true });
    this.events.push(...readEventFile(file));
  }

  append(kind: string, data: Record<string, unknown> = {}, ts = Date.now()): ChorusEvent {
    const event: ChorusEvent = { ts, kind, ...data };
    this.events.push(event);
    if (this.file) appendFileSync(this.file, `${JSON.stringify(event)}\n`);
    return event;
  }

  list(kind?: string): ChorusEvent[] {
    return kind ? this.events.filter((event) => event.kind === kind) : this.events;
  }

  forTask(taskId: string): ChorusEvent[] {
    return this.events.filter((event) => event.task === taskId);
  }
}
