/**
 * D-302 包 2 / 规格 v0.8 §2.7.3：Channel 实例与其 message 生命周期（MVP）。
 *
 * 生命周期（严格按规格，不增减状态）：register → establish → open → sent
 * → delivered|processed|failed → close（显式/参与者离开/错误）。
 *
 * 关键不变量（每条都有对应测试）：
 * - 不伪造 delivered：未请求 ack 时消息停在 sent，绝不自动升级。
 * - 无 5 分钟人工保留窗口：Channel 关闭即按真实状态投影（D-282）。
 * - 版本固定：不静默改已建 Channel 的 protocolRef.version。
 * - 参与者离开即关闭（closeReason=participant-left）。
 * - 失败可重传：failed 不是终态，同一 correlationId 允许再次 sent。
 *
 * 纯函数 + 不可变快照：无 IO；`now()` / `newId()` 注入以保证测试确定。
 */
import type { ProtocolRef } from './protocol-definition.js';

export const CHANNEL_STATE = Object.freeze({
  ESTABLISHING: 'establishing',
  OPEN: 'open',
  CLOSING: 'closing',
  CLOSED: 'closed',
} as const);
export type ChannelState = (typeof CHANNEL_STATE)[keyof typeof CHANNEL_STATE];

export const MESSAGE_TYPE = Object.freeze({
  SENT: 'communication.message.sent',
  DELIVERED: 'communication.message.delivered',
  PROCESSED: 'communication.message.processed',
  FAILED: 'communication.message.failed',
} as const);
export type MessageType = (typeof MESSAGE_TYPE)[keyof typeof MESSAGE_TYPE];

/** 消息投影状态：未知真实结果时是 `unknown`，不是 `sent` 冒充终态。 */
export const MESSAGE_STATE = Object.freeze({
  SENT: 'sent',
  DELIVERED: 'delivered',
  PROCESSED: 'processed',
  FAILED: 'failed',
  UNKNOWN: 'unknown',
} as const);
export type MessageState = (typeof MESSAGE_STATE)[keyof typeof MESSAGE_STATE];

export const CLOSE_REASON = Object.freeze({
  EXPLICIT: 'explicit',
  PARTICIPANT_LEFT: 'participant-left',
  ERROR: 'error',
  REVOKED: 'revoked',
} as const);
export type CloseReason = (typeof CLOSE_REASON)[keyof typeof CLOSE_REASON];

export interface CommunicationEvent {
  readonly eventId: string;
  readonly category: 'communication';
  readonly type: MessageType;
  readonly channelId: string;
  readonly correlationId: string;
  readonly from: string;
  readonly to: string;
  readonly ts: string;
}

export interface Channel {
  readonly channelId: string;
  readonly protocolRef: ProtocolRef;
  readonly participants: readonly string[];
  readonly state: ChannelState;
  readonly openedAt: string | null;
  readonly closedAt: string | null;
  readonly closeReason: CloseReason | null;
  readonly history: readonly CommunicationEvent[];
}

export type ChannelOutcome<T> =
  | { readonly ok: true; readonly channel: Channel; readonly value: T }
  | { readonly ok: false; readonly reason: ChannelRejection; readonly detail: string };

export type ChannelRejection =
  | 'not-established'
  | 'already-open'
  | 'channel-closed'
  | 'unknown-participant'
  | 'sender-not-participant'
  | 'recipient-not-participant'
  | 'channel-mismatch'
  | 'unknown-correlation'
  | 'illegal-transition'
  | 'empty-payload';

export interface EstablishInput {
  readonly channelId: string;
  readonly protocolRef: ProtocolRef;
  readonly participants: readonly string[];
}

export interface MessageInput {
  readonly correlationId: string;
  readonly from: string;
  readonly to: string;
  readonly payloadRef: string;
  /** 发起者是否请求 ack（影响是否允许 delivered/processed 推进）。默认 false。 */
  readonly requestAck?: boolean;
  /** 发起者是否接收失败通知（影响是否允许 failed 推进）。默认 false。 */
  readonly requestFailure?: boolean;
}

/** 内部可变记录，对外只暴露不可变快照。 */
interface Draft {
  channelId: string;
  protocolRef: ProtocolRef;
  participants: string[];
  state: ChannelState;
  openedAt: string | null;
  closedAt: string | null;
  closeReason: CloseReason | null;
  history: CommunicationEvent[];
  /** correlationId → 该消息的投影状态与发起者偏好。 */
  messages: Map<string, { state: MessageState; requestAck: boolean; requestFailure: boolean; eventIds: string[] }>;
  seq: number;
}

const clone = (draft: Draft): Channel => Object.freeze({
  channelId: draft.channelId,
  protocolRef: Object.freeze({ ...draft.protocolRef }),
  participants: Object.freeze([...draft.participants]),
  state: draft.state,
  openedAt: draft.openedAt,
  closedAt: draft.closedAt,
  closeReason: draft.closeReason,
  history: Object.freeze(draft.history.map((event) => Object.freeze({ ...event }))),
});

/** 允许的状态推进：sent → delivered|processed|failed；已终态不得再改（failed 可重传除外）。 */
const TERMINAL: readonly MessageState[] = [MESSAGE_STATE.DELIVERED, MESSAGE_STATE.PROCESSED];

export interface ChannelMachine {
  readonly channelId: string;
  /** establishing → open；未 establish 直接 open 是非法推进。 */
  open(): ChannelOutcome<ChannelMachine>;
  sent(input: MessageInput): ChannelOutcome<ChannelMachine>;
  /** 真实投递确认；未请求 ack 时拒绝（不伪造）。 */
  delivered(input: Omit<MessageInput, 'requestAck' | 'requestFailure' | 'payloadRef'>): ChannelOutcome<ChannelMachine>;
  /** 真实处理完成；未请求 ack 时拒绝。 */
  processed(input: Omit<MessageInput, 'requestAck' | 'requestFailure' | 'payloadRef'>): ChannelOutcome<ChannelMachine>;
  /** 失败通知；未请求失败通知时拒绝。failed 不是终态，允许同 correlationId 重传。 */
  failed(input: Omit<MessageInput, 'requestAck' | 'requestFailure' | 'payloadRef'>): ChannelOutcome<ChannelMachine>;
  /** 参与者离开：关闭 channel，closeReason=participant-left。 */
  leave(participant: string): ChannelOutcome<ChannelMachine>;
  close(reason: CloseReason): ChannelOutcome<ChannelMachine>;
  snapshot(): Channel;
  messageState(correlationId: string): MessageState | null;
}

export interface EstablishOptions {
  readonly now: () => Date;
  readonly newId: () => string;
}

export function establishChannel(input: EstablishInput, options: EstablishOptions): ChannelOutcome<ChannelMachine> {
  if (typeof input.channelId !== 'string' || input.channelId.trim() === '') return { ok: false, reason: 'not-established', detail: 'channelId is required' };
  if (!Number.isInteger(input.protocolRef?.version) || typeof input.protocolRef?.protocolId !== 'string') {
    return { ok: false, reason: 'not-established', detail: 'protocolRef requires protocolId + integer version' };
  }
  if (!Array.isArray(input.participants) || input.participants.length < 2) {
    return { ok: false, reason: 'not-established', detail: 'at least two participants are required' };
  }
  if (new Set(input.participants).size !== input.participants.length) {
    return { ok: false, reason: 'not-established', detail: 'participants must be unique' };
  }
  const draft: Draft = {
    channelId: input.channelId,
    protocolRef: { protocolId: input.protocolRef.protocolId, version: input.protocolRef.version },
    participants: [...input.participants],
    state: CHANNEL_STATE.ESTABLISHING,
    openedAt: null,
    closedAt: null,
    closeReason: null,
    history: [],
    messages: new Map(),
    seq: 0,
  };

  const ts = (): string => options.now().toISOString();
  const push = (type: MessageType, correlationId: string, from: string, to: string): CommunicationEvent => {
    draft.seq += 1;
    const event: CommunicationEvent = Object.freeze({
      eventId: `${options.newId()}-${draft.seq}`,
      category: 'communication',
      type,
      channelId: draft.channelId,
      correlationId,
      from,
      to,
      ts: ts(),
    });
    draft.history.push(event);
    return event;
  };
  const checkOpen = (): ChannelRejection | null => {
    if (draft.state === CHANNEL_STATE.CLOSED || draft.state === CHANNEL_STATE.CLOSING) return 'channel-closed';
    if (draft.state !== CHANNEL_STATE.OPEN) return 'not-established';
    return null;
  };
  const checkParticipants = (input2: { from: string; to: string }): ChannelRejection | null => {
    if (!draft.participants.includes(input2.from)) return 'sender-not-participant';
    if (!draft.participants.includes(input2.to)) return 'recipient-not-participant';
    return null;
  };

  const machine: ChannelMachine = {
    channelId: draft.channelId,

    open() {
      if (draft.state === CHANNEL_STATE.OPEN) return { ok: false, reason: 'already-open', detail: `channel ${draft.channelId} is already open` };
      if (draft.state !== CHANNEL_STATE.ESTABLISHING) return { ok: false, reason: 'channel-closed', detail: `channel ${draft.channelId} is ${draft.state}` };
      draft.state = CHANNEL_STATE.OPEN;
      draft.openedAt = ts();
      return { ok: true, channel: clone(draft), value: machine };
    },

    sent(input2) {
      const bad = checkOpen() ?? checkParticipants(input2);
      if (bad) return { ok: false, reason: bad, detail: `sent rejected: ${bad}` };
      if (typeof input2.payloadRef !== 'string' || input2.payloadRef.trim() === '') return { ok: false, reason: 'empty-payload', detail: 'payloadRef is required' };
      if (typeof input2.correlationId !== 'string' || input2.correlationId.trim() === '') return { ok: false, reason: 'unknown-correlation', detail: 'correlationId is required' };
      const prior = draft.messages.get(input2.correlationId);
      // 重传只允许在 failed 之后；已 delivered/processed 不得再 sent（不重复投递）。
      if (prior && (TERMINAL.includes(prior.state) || prior.state === MESSAGE_STATE.SENT)) {
        return { ok: false, reason: 'illegal-transition', detail: `correlationId ${input2.correlationId} is already ${prior.state}` };
      }
      const event = push(MESSAGE_TYPE.SENT, input2.correlationId, input2.from, input2.to);
      const eventIds = prior?.eventIds ?? [];
      draft.messages.set(input2.correlationId, {
        state: MESSAGE_STATE.SENT,
        requestAck: input2.requestAck === true,
        requestFailure: input2.requestFailure === true,
        eventIds: [...eventIds, event.eventId],
      });
      return { ok: true, channel: clone(draft), value: machine };
    },

    delivered(input2) {
      return advance(input2, MESSAGE_TYPE.DELIVERED, MESSAGE_STATE.DELIVERED, 'requestAck');
    },
    processed(input2) {
      return advance(input2, MESSAGE_TYPE.PROCESSED, MESSAGE_STATE.PROCESSED, 'requestAck');
    },
    failed(input2) {
      return advance(input2, MESSAGE_TYPE.FAILED, MESSAGE_STATE.FAILED, 'requestFailure');
    },

    leave(participant) {
      if (!draft.participants.includes(participant)) return { ok: false, reason: 'unknown-participant', detail: `${participant} is not a participant of ${draft.channelId}` };
      if (draft.state === CHANNEL_STATE.CLOSED) return { ok: false, reason: 'channel-closed', detail: `channel ${draft.channelId} is already closed` };
      draft.participants = draft.participants.filter((entry) => entry !== participant);
      // 参与者离开 ⇒ 关闭 channel（无论剩几人），按真实状态投影。
      draft.state = CHANNEL_STATE.CLOSED;
      draft.closedAt = ts();
      draft.closeReason = CLOSE_REASON.PARTICIPANT_LEFT;
      return { ok: true, channel: clone(draft), value: machine };
    },

    close(reason) {
      if (draft.state === CHANNEL_STATE.CLOSED) return { ok: false, reason: 'channel-closed', detail: `channel ${draft.channelId} is already closed` };
      if (!Object.values(CLOSE_REASON).includes(reason)) return { ok: false, reason: 'illegal-transition', detail: `unknown close reason ${String(reason)}` };
      draft.state = CHANNEL_STATE.CLOSED;
      draft.closedAt = ts();
      draft.closeReason = reason;
      return { ok: true, channel: clone(draft), value: machine };
    },

    snapshot: () => clone(draft),
    messageState: (correlationId) => draft.messages.get(correlationId)?.state ?? null,
  };

  /** 真实结果推进：未请求对应通知时拒绝，绝不伪造；已终态不得再改。 */
  function advance(
    input2: { correlationId: string; from: string; to: string },
    type: MessageType,
    next: MessageState,
    preference: 'requestAck' | 'requestFailure',
  ): ChannelOutcome<ChannelMachine> {
    const bad = checkOpen() ?? checkParticipants(input2);
    if (bad) return { ok: false, reason: bad, detail: `${type} rejected: ${bad}` };
    const record = draft.messages.get(input2.correlationId);
    if (!record) return { ok: false, reason: 'unknown-correlation', detail: `correlationId ${input2.correlationId} was never sent on ${draft.channelId}` };
    if (!record[preference]) return { ok: false, reason: 'illegal-transition', detail: `sender did not request ${preference === 'requestAck' ? 'ack' : 'failure'} for ${input2.correlationId}` };
    if (TERMINAL.includes(record.state)) return { ok: false, reason: 'illegal-transition', detail: `${input2.correlationId} is already terminal (${record.state})` };
    if (record.state === MESSAGE_STATE.FAILED && next !== MESSAGE_STATE.FAILED) {
      return { ok: false, reason: 'illegal-transition', detail: `${input2.correlationId} failed; retransmit with sent before ${next}` };
    }
    const event = push(type, input2.correlationId, input2.from, input2.to);
    draft.messages.set(input2.correlationId, { ...record, state: next, eventIds: [...record.eventIds, event.eventId] });
    return { ok: true, channel: clone(draft), value: machine };
  }

  return { ok: true, channel: clone(draft), value: machine };
}
