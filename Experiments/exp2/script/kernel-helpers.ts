import type { ErrEvent, ResultDelivery } from './types.ts';
import { nid } from './util.ts';

/** 将任意错误（含带 reason 的传输/模型错误）规整为 ERR 事件。 */
export function errEventFrom(error: unknown): ErrEvent {
  const reason = (error as { reason?: ErrEvent['reason'] })?.reason ?? 'network';
  const detail = String((error as { message?: unknown })?.message ?? error);
  return { kind: 'ERR', id: nid('err'), ts: Date.now(), reason, detail };
}

export type LateAction = { kind: 'fresh'; notice: string } | { kind: 'refresh' } | { kind: 'drop' };

/** 迟到结果按工具投递策略分叉：fresh→注入新通告并打断；refresh→就地改写不打断；其它→丢弃。 */
export function decideLate(delivery: ResultDelivery | undefined, toolCallId: string, content: string): LateAction {
  if (delivery === 'fresh') {
    return {
      kind: 'fresh',
      notice: `[harness] 工具调用 ${toolCallId} 超时后返回了真实结果：${content}。此前为超时占位，请以本条为准更新判断。`,
    };
  }
  if (delivery === 'refresh') return { kind: 'refresh' };
  return { kind: 'drop' };
}
