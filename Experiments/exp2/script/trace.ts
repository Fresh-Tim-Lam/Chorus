import { appendFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import type { State } from './types.ts';

/**
 * 观测 / trace：订阅状态跳转与异常事件，落盘用于回放。
 * watcher bark 走快通道、不进队列，因此必须单独写 bark 条目，否则回放会断层。
 */
export class Trace {
  scenario: string;
  file: string;
  seq = 0;

  constructor(file: string, scenario: string) {
    this.file = file;
    this.scenario = scenario;
    mkdirSync(path.dirname(file), { recursive: true });
  }

  /** 追加一条 trace；quiet=true 时不打印（由 transition / bark 自己打印更友好的一行）。 */
  write(kind: string, data: Record<string, unknown> = {}, quiet = false): void {
    this.seq += 1;
    const entry = { seq: this.seq, ts: new Date().toISOString(), kind, ...data };
    appendFileSync(this.file, `${JSON.stringify(entry)}\n`);
    if (!quiet) console.log(`  · ${kind} ${compact(data)}`);
  }

  /** 内核内部状态转移：实线语义，打印为 A → B。 */
  transition(from: State, to: State, via: string, detail?: Record<string, unknown>): void {
    const extra = detail ? ` ${compact(detail)}` : '';
    console.log(`  ${pad(from)} → ${pad(to)}   (${via})${extra}`);
    this.write('transition', { from, to, via, ...(detail ?? {}) }, true);
  }

  /** watcher bark 快通道：必须单独埋点。 */
  bark(data: Record<string, unknown>): void {
    console.log(`  ⚠ BARK 快通道（不产 TCRR）：${compact(data)}`);
    this.write('bark', data, true);
  }
}

function pad(state: State): string {
  return state.padEnd(7);
}

/** 折叠为单行，超长截断，避免日志刷屏。 */
function compact(data: Record<string, unknown>): string {
  const text = JSON.stringify(data);
  return text.length > 220 ? `${text.slice(0, 220)}…` : text;
}
