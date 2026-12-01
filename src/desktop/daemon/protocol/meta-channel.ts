/**
 * D-302 包 2 / 规格 v0.8 §2.8 + D-292 用户原文：meta channel（MVP message-only 简化）。
 *
 * 用户原文要点（evidence/AGENT-FRAMEWORK-LEARNING-001/protocol-meta-channel-user-original-d292.md）：
 * 1. 「所有 agent 可以自由注册这个（meta channel）」
 * 2. 「发起者可以向任何允许（MVP 中 agent 可以自行禁用协议）这个 meta channel 协议的 agent 直接通信」
 * 3. 「不需要发起建立该 channel 的请求事件给目的 agent，直接就可以通过该 channel 向目的 agent 注入 CI」
 * 4. 「这个 channel 只传输文本」
 * 5. 可选前缀「协议id 协议名称 协议规范：无。」
 * 6. R2：「发起者自己决定是否接收确认，是否接收失败……失败可能得重传」
 *
 * 本模块的职责边界：
 * - **不**是群组协议 / 协议 agent（MVP 不做，见规格 §2.8.1）。
 * - 只传文本：拒绝任何非字符串 payload（不传工具调用、二进制、结构化控制指令）。
 * - 直接注入 CI：**不**先产生 channel 建立请求事件；目标只需「允许该协议且未禁用」。
 * - 不伪造 delivered：注入成功 ≠ 目标已处理；状态停在 `sent`，除非有真实确认。
 * - control 不注册、不启用：任何 control 请求在此同样被拒绝。
 */
import type { ProtocolDefinition } from './protocol-definition.js';

/** 一次注入的目标侧 ContentInput（CI）——文本原文 + 可识别的结构化元数据。 */
export interface InjectedContentInput {
  readonly kind: 'content-input';
  readonly text: string;
  readonly protocolRef: { readonly protocolId: string; readonly version: number };
  readonly channelId: string;
  readonly correlationId: string;
  readonly from: string;
  readonly prefixApplied: boolean;
}

export type MetaChannelRejection =
  | 'control-blocked'
  | 'protocol-not-registered'
  | 'protocol-not-eligible'
  | 'recipient-disabled'
  | 'recipient-not-agent'
  | 'sender-recipient-same'
  | 'non-text-payload'
  | 'empty-text';

export type MetaChannelOutcome =
  | { readonly ok: true; readonly contentInput: InjectedContentInput }
  | { readonly ok: false; readonly reason: MetaChannelRejection; readonly detail: string };

/** 目标 agent 的协议偏好：可自行禁用某协议（禁用后不接收注入）。 */
export interface AgentProtocolPreference {
  readonly agentId: string;
  readonly disabledProtocols: readonly string[];
  /** MVP：未出现在禁用表即「允许」。显式 allow-list 留后续。 */
  readonly allowedProtocolIds?: readonly string[];
}

export interface MetaChannelRegistry {
  /** 所有 agent 可自由注册偏好（register/update 共用；后者覆盖）。 */
  setPreference(preference: AgentProtocolPreference): void;
  getPreference(agentId: string): AgentProtocolPreference | null;
  /** agent 自行禁用协议（幂等）。 */
  disable(agentId: string, protocolId: string): void;
  /** agent 重新允许（幂等）。 */
  allow(agentId: string, protocolId: string): void;
  isDisabled(agentId: string, protocolId: string): boolean;
}

export function createMetaChannelRegistry(): MetaChannelRegistry {
  const preferences = new Map<string, { disabled: Set<string>; allowed: Set<string> | null }>();

  function ensure(agentId: string) {
    let entry = preferences.get(agentId);
    if (!entry) { entry = { disabled: new Set<string>(), allowed: null }; preferences.set(agentId, entry); }
    return entry;
  }

  return {
    setPreference(preference) {
      preferences.set(preference.agentId, {
        disabled: new Set(preference.disabledProtocols),
        allowed: preference.allowedProtocolIds ? new Set(preference.allowedProtocolIds) : null,
      });
    },
    getPreference(agentId) {
      const entry = preferences.get(agentId);
      if (!entry) return null;
      return {
        agentId,
        disabledProtocols: [...entry.disabled],
        ...(entry.allowed ? { allowedProtocolIds: [...entry.allowed] } : {}),
      };
    },
    disable(agentId, protocolId) { ensure(agentId).disabled.add(protocolId); },
    allow(agentId, protocolId) { ensure(agentId).disabled.delete(protocolId); },
    isDisabled(agentId, protocolId) { return preferences.get(agentId)?.disabled.has(protocolId) ?? false; },
  };
}

/**
 * 可选文本前缀（用户原始设想，规格 §2.8.2）：
 * `协议id 协议名称 协议规范：无。\n<正文>`
 *
 * 前缀**仅**用于让目标 agent 识别协议 / 可读展示；结构化字段（protocolRef/channelId）
 * 才是权威。因此 `prefixApplied` 如实记录，**不参与**任何校验判断（不改 CI 事实语义）。
 */
export function formatProtocolPrefix(definition: ProtocolDefinition): string {
  return `${definition.protocolId} ${definition.name} 协议规范：无。\n`;
}

export interface InjectOptions {
  readonly definition: ProtocolDefinition;
  readonly recipient: AgentProtocolPreference | null;
  readonly sender: string;
  readonly recipientId: string;
  readonly channelId: string;
  readonly correlationId: string;
  /** 是否拼接可读前缀；默认 false（结构化字段已足够）。 */
  readonly applyTextPrefix?: boolean;
  /** 目标是否被识别为 agent；MVP 由调用方判定（未知目标不得被当成已接收）。 */
  readonly recipientIsAgent?: boolean;
}

/**
 * 直接向目标 agent 注入 CI —— **不**先产生 channel 建立请求事件（D-292 原文第 3 点）。
 * 目标只需「允许该协议且未禁用」（原文第 2 点；禁用即不接收）。
 */
export function injectContentInput(payload: unknown, options: InjectOptions): MetaChannelOutcome {
  // 1. control 边界：先于一切判定，且理由可复核。
  if (options.definition.supportedTypes.includes('control' as never)) {
    return { ok: false, reason: 'control-blocked', detail: 'meta channel is message-only; control is a reserved type and is not enabled' };
  }
  // 2. 只传文本（原文第 4 点）。
  if (typeof payload !== 'string') return { ok: false, reason: 'non-text-payload', detail: `meta channel transmits text only, received ${typeof payload}` };
  if (payload.trim() === '') return { ok: false, reason: 'empty-text', detail: 'payload must not be empty' };
  // 3. 发起者与目标必须是两个不同 agent。
  if (options.sender === options.recipientId) return { ok: false, reason: 'sender-recipient-same', detail: 'sender and recipient must differ' };
  if (options.recipientIsAgent === false) return { ok: false, reason: 'recipient-not-agent', detail: `${options.recipientId} is not a known agent` };
  // 4. 目标偏好：禁用则不接收（原文第 2 点括号内）。
  if (options.recipient && options.recipient.disabledProtocols.includes(options.definition.protocolId)) {
    return { ok: false, reason: 'recipient-disabled', detail: `${options.recipientId} disabled ${options.definition.protocolId}` };
  }
  // 5. 目标允许该协议：显式 allow-list 存在时必须在其中。
  const allowed = options.recipient?.allowedProtocolIds;
  if (allowed && !allowed.includes(options.definition.protocolId)) {
    return { ok: false, reason: 'protocol-not-eligible', detail: `${options.recipientId} does not allow ${options.definition.protocolId}` };
  }
  // 6. 只有 message 类型定义可注入。
  const messageOnly = options.definition.supportedTypes.length === 1 && options.definition.supportedTypes[0] === 'message';
  if (!messageOnly) return { ok: false, reason: 'protocol-not-eligible', detail: 'meta channel requires a message-only protocol definition' };

  const prefixApplied = options.applyTextPrefix === true;
  const text = prefixApplied ? formatProtocolPrefix(options.definition) + payload : payload;
  return {
    ok: true,
    contentInput: Object.freeze({
      kind: 'content-input' as const,
      text,
      protocolRef: Object.freeze({ protocolId: options.definition.protocolId, version: options.definition.version }),
      channelId: options.channelId,
      correlationId: options.correlationId,
      from: options.sender,
      prefixApplied,
    }),
  };
}

/**
 * 协议设计事件（规格 §2.8.3）：MVP **点到点**，不引入群组协议 / meta group 看板 / 协议 agent。
 * 事件是 message 类（文本），不是 control。
 */
export const PROTOCOL_DESIGN_KIND = Object.freeze({
  PROPOSAL: 'protocol-design.proposal',
  COMMENT: 'protocol-design.comment',
  ACCEPT: 'protocol-design.accept',
  REJECT: 'protocol-design.reject',
} as const);
export type ProtocolDesignKind = (typeof PROTOCOL_DESIGN_KIND)[keyof typeof PROTOCOL_DESIGN_KIND];

export interface ProtocolDesignEvent {
  readonly kind: ProtocolDesignKind;
  readonly from: string;
  readonly to: string;
  readonly text: string;
  readonly pointToPoint: true;
}

/**
 * 生成一条协议设计事件（MVP 点到点）。群组协议设计 / 协议 agent **不在 MVP**：
 * 本函数只有两个端点，没有任何 group 概念。
 */
export function createProtocolDesignEvent(kind: ProtocolDesignKind, from: string, to: string, text: string): ProtocolDesignEvent {
  if (!Object.values(PROTOCOL_DESIGN_KIND).includes(kind)) throw new Error(`unknown protocol design kind: ${String(kind)}`);
  return Object.freeze({ kind, from, to, text, pointToPoint: true as const });
}

/**
 * 自然语言规范 vs 底层/框架规范（规格 §2.8.4）。
 * 发现底层不支持某操作时，必须提**协议层完善事件**给 owner，不得把自然语言规范冒充已实现。
 */
export const SPEC_NATURE = Object.freeze({ NATURAL_LANGUAGE: 'natural-language', FRAMEWORK: 'framework' } as const);
export type SpecNature = (typeof SPEC_NATURE)[keyof typeof SPEC_NATURE];

export interface ProtocolEnforcementGap {
  readonly protocolId: string;
  readonly requestedBehavior: string;
  readonly specNature: typeof SPEC_NATURE.NATURAL_LANGUAGE;
  readonly frameworkSupports: false;
  readonly event: 'protocol-layer-completion-requested';
}

/** 只能在协议文档里记录为自然语言规范；框架不支持时如实产出完善事件。 */
export function reportFrameworkGap(protocolId: string, requestedBehavior: string): ProtocolEnforcementGap {
  return Object.freeze({
    protocolId,
    requestedBehavior,
    specNature: SPEC_NATURE.NATURAL_LANGUAGE,
    frameworkSupports: false as const,
    event: 'protocol-layer-completion-requested' as const,
  });
}
