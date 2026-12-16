import type { ChorusEvent, CIEvent, TCRREvent, ToolOutcome } from './types.ts';
import { nid } from './util.ts';

/**
 * 调度层：持有事件队列，向内核提供两条腿。
 *  - nextEvent()：发送下一个事件（先清高优分区，再按序取 CI 队首）
 *  - waitHigh()/probe()：状态探针，整机能力，任何运行态都可回探队列，探到事件即可打断
 */
export class Scheduler {
  /** 高优分区：TCRR / ERR，push 队首（unshift），取队首（shift）。 */
  high: ChorusEvent[] = [];
  /** CI 队列：FIFO 保序，push 队尾；同时暴露给前端展示输入顺序。 */
  ci: CIEvent[] = [];
  highWaiters: Array<(ev: ChorusEvent) => void> = [];

  push(ev: ChorusEvent): void {
    if (ev.kind === 'CI') {
      this.ci.push(ev);
    } else {
      this.high.unshift(ev);
      this.notifyHigh();
    }
  }

  notifyHigh(): void {
    if (this.high.length === 0) return;
    const waiters = this.highWaiters;
    this.highWaiters = [];
    for (const waiter of waiters) waiter(this.high[0]);
  }

  /** 发送下一个事件：先清高优分区，再按序取 CI 队首（输入顺序不被内部事件打乱）。 */
  nextEvent(): ChorusEvent | undefined {
    if (this.high.length > 0) return this.high.shift();
    if (this.ci.length > 0) return this.ci.shift();
    return undefined;
  }

  /** 状态探针（不消费）：高优分区有事件则返回队首。 */
  probe(): ChorusEvent | undefined {
    return this.high.length > 0 ? this.high[0] : undefined;
  }

  /** 等待高优事件到达（用于 WAIT 内竞速，被打断）。 */
  waitHigh(): Promise<ChorusEvent> {
    if (this.high.length > 0) return Promise.resolve(this.high[0]);
    return new Promise((resolve) => this.highWaiters.push(resolve));
  }

  consumeHigh(): ChorusEvent | undefined {
    return this.high.shift();
  }

  /** 清空高优分区（正常 CALL→REQUEST 时消费本次触发的 TCRR，避免误打断下一次 WAIT）。 */
  drainHigh(): ChorusEvent[] {
    const drained = this.high;
    this.high = [];
    return drained;
  }

  ciSnapshot(): CIEvent[] {
    return [...this.ci];
  }

  idle(): boolean {
    return this.high.length === 0 && this.ci.length === 0;
  }

  pushCI(text: string, source = 'user'): CIEvent {
    const ev: CIEvent = { kind: 'CI', id: nid('ci'), ts: Date.now(), text, source };
    this.push(ev);
    return ev;
  }

  /** 工具结果回流：TCRR 入队首。 */
  pushTcrr(out: ToolOutcome, turnId?: string): TCRREvent {
    const ev: TCRREvent = {
      kind: 'TCRR',
      id: nid('tcrr'),
      ts: Date.now(),
      tool_call_id: out.tool_call_id,
      ok: out.ok,
      content: out.content,
      turn_id: turnId,
    };
    this.push(ev);
    return ev;
  }
}
