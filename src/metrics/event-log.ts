/**
 * 事件日志：append-only 的 Chorus 运行时事件。
 *
 * 单一格式：一行一个 JSON 对象，至少含 `ts` 与 `kind`；时间由调用方注入
 * （orchestration 基准用虚拟时钟，保证可复现）。文件可选，内存列表始终保留。
 */
import { appendFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

export interface ChorusEvent {
  ts: number;
  kind: string;
  [key: string]: unknown;
}

export class EventLog {
  readonly events: ChorusEvent[] = [];

  constructor(private readonly file?: string) {
    if (file) mkdirSync(path.dirname(file), { recursive: true });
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
