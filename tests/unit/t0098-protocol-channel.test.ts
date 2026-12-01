/**
 * T-0098 / D-302 包 2：ProtocolDefinition 注册 + Channel 生命周期（§2.7，message-only）。
 *
 * 非空转设计：每条「必须拒绝」的用例都配正向对照；关键安全边界做失败注入证明可红。
 * 与 t0098-protocol-meta-channel.test.ts 分工：本文件只测 registry 与 channel 状态机。
 */
import { describe, expect, it } from 'vitest';
import {
  createProtocolRegistry, validateProtocolDefinition, REGISTRABLE_TYPES, PROTOCOL_TYPES,
} from '../../src/desktop/daemon/protocol/protocol-definition.js';
import {
  establishChannel, CHANNEL_STATE, MESSAGE_STATE, MESSAGE_TYPE, CLOSE_REASON,
} from '../../src/desktop/daemon/protocol/channel.js';

const baseDefinition = (overrides: Record<string, unknown> = {}) => ({
  protocolId: 'msg.basic',
  version: 1,
  name: 'Basic message protocol',
  supportedTypes: ['message'],
  owner: 'development-team',
  status: 'active',
  docsRef: 'team/protocols/msg.basic.md',
  implementationRef: 'team/protocols/msg.basic.mjs',
  enforcement: 'registry-validated',
  lifecycle: { establish: 'agent-registers', close: 'explicit' },
  ...overrides,
});

/** Deterministic clock + id generator so assertions never depend on wall time. */
const fixedOptions = () => {
  let id = 0;
  return { now: () => new Date('2026-12-01T00:00:00.000Z'), newId: () => `ev-${(id += 1)}` };
};

const openChannel = () => {
  const established = establishChannel(
    { channelId: 'chan-1', protocolRef: { protocolId: 'msg.basic', version: 1 }, participants: ['lead', 'dev-implementer'] },
    fixedOptions(),
  );
  if (!established.ok) throw new Error(`establish failed: ${established.reason}`);
  const opened = established.value.open();
  if (!opened.ok) throw new Error(`open failed: ${opened.reason}`);
  return established.value;
};

describe('T-0098 §2.7.2 — ProtocolDefinition 注册与校验', () => {
  it('registers a valid message-only definition with doc+impl binding', () => {
    const registry = createProtocolRegistry();
    const result = registry.register(baseDefinition());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.definition.protocolId).toBe('msg.basic');
    expect(result.definition.supportedTypes).toEqual(['message']);
    expect(registry.isCommunicationEligible({ protocolId: 'msg.basic', version: 1 })).toBe(true);
  });

  it('MVP registrable types are message only', () => {
    expect(REGISTRABLE_TYPES).toEqual(['message']);
    expect(REGISTRABLE_TYPES).not.toContain('control');
  });

  it('refuses active without docsRef or implementationRef (§2.7.3)', () => {
    for (const missing of ['docsRef', 'implementationRef']) {
      const result = createProtocolRegistry().register(baseDefinition({ [missing]: '' }));
      expect(result.ok, missing).toBe(false);
      if (result.ok) continue;
      expect(result.reason).toBe(missing === 'docsRef' ? 'missing-docs-ref' : 'missing-implementation-ref');
    }
    // positive control: filling both makes the same definition register
    expect(createProtocolRegistry().register(baseDefinition()).ok).toBe(true);
  });

  it('rejects duplicate version with different content, accepts identical re-register', () => {
    const registry = createProtocolRegistry();
    expect(registry.register(baseDefinition()).ok).toBe(true);
    expect(registry.register(baseDefinition()).ok).toBe(true); // idempotent
    const conflict = registry.register(baseDefinition({ name: 'Renamed' }));
    expect(conflict.ok).toBe(false);
    if (!conflict.ok) expect(conflict.reason).toBe('conflict');
  });

  it('tracks highest active version and ignores deprecated for currentActive', () => {
    const registry = createProtocolRegistry();
    registry.register(baseDefinition({ version: 1, status: 'deprecated' }));
    registry.register(baseDefinition({ version: 2, status: 'active' }));
    registry.register(baseDefinition({ version: 3, status: 'draft' }));
    expect(registry.currentActive('msg.basic')?.version).toBe(2);
  });

  it('advisory enforcement is not communication-eligible (§2.7.3)', () => {
    const registry = createProtocolRegistry();
    registry.register(baseDefinition({ enforcement: 'advisory' }));
    expect(registry.isCommunicationEligible({ protocolId: 'msg.basic', version: 1 })).toBe(false);
  });

  it('rejects unknown status / bad lifecycle / bad version by name', () => {
    const cases: Array<[Record<string, unknown>, string]> = [
      [{ status: 'retired' }, 'bad-status'],
      [{ version: 0 }, 'bad-version'],
      [{ lifecycle: { establish: 'nope', close: 'explicit' } }, 'bad-lifecycle'],
      [{ enforcement: 'enforced-by-magic' }, 'bad-enforcement'],
    ];
    for (const [override, reason] of cases) {
      const result = validateProtocolDefinition(baseDefinition(override));
      expect(result.ok, reason).toBe(false);
      if (!result.ok) expect(result.reason).toBe(reason);
    }
  });
});

describe('T-0098 §2.7.4 — control 保持 BLOCKED（不注册/不启用）', () => {
  it('rejects supportedTypes containing control with control-blocked', () => {
    const result = createProtocolRegistry().register(baseDefinition({ supportedTypes: ['message', 'control'] }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe('control-blocked');
    // negative control: message-only passes on the same code path
    expect(createProtocolRegistry().register(baseDefinition()).ok).toBe(true);
  });

  it('rejects control-only definitions and control.* protocol ids', () => {
    const onlyControl = createProtocolRegistry().register(baseDefinition({ supportedTypes: ['control'] }));
    expect(onlyControl.ok).toBe(false);
    if (!onlyControl.ok) expect(onlyControl.reason).toBe('control-blocked');

    for (const protocolId of ['control', 'control.direct', 'control.ack']) {
      const result = createProtocolRegistry().register(baseDefinition({ protocolId }));
      expect(result.ok, protocolId).toBe(false);
      if (!result.ok) expect(result.reason).toBe('control-blocked');
    }
  });

  it('control rejection wins over other field errors (safety boundary first)', () => {
    const result = validateProtocolDefinition(baseDefinition({ supportedTypes: ['control'], status: 'nonsense', version: -1 }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe('control-blocked');
  });

  it('control is not in the registered type vocabulary nor the registry list', () => {
    expect(PROTOCOL_TYPES.CONTROL).toBe('control');
    const registry = createProtocolRegistry();
    registry.register(baseDefinition());
    for (const definition of registry.list()) {
      expect(definition.supportedTypes).not.toContain('control');
    }
  });
});

describe('T-0098 §2.7.3 — Channel 生命周期', () => {
  it('runs establish → open → sent → delivered → close in order', () => {
    const established = establishChannel(
      { channelId: 'chan-1', protocolRef: { protocolId: 'msg.basic', version: 1 }, participants: ['lead', 'dev-implementer'] },
      fixedOptions(),
    );
    expect(established.ok).toBe(true);
    if (!established.ok) return;
    const machine = established.value;
    expect(machine.snapshot().state).toBe(CHANNEL_STATE.ESTABLISHING);

    expect(machine.open().ok).toBe(true);
    expect(machine.snapshot().state).toBe(CHANNEL_STATE.OPEN);
    expect(machine.snapshot().openedAt).toBe('2026-12-01T00:00:00.000Z');

    const sent = machine.sent({ correlationId: 'msg-1', from: 'lead', to: 'dev-implementer', payloadRef: 'bounded-ref-1', requestAck: true });
    expect(sent.ok).toBe(true);
    expect(machine.messageState('msg-1')).toBe(MESSAGE_STATE.SENT);

    const delivered = machine.delivered({ correlationId: 'msg-1', from: 'lead', to: 'dev-implementer' });
    expect(delivered.ok).toBe(true);
    expect(machine.messageState('msg-1')).toBe(MESSAGE_STATE.DELIVERED);
    expect(machine.snapshot().history.map((event) => event.type)).toEqual([
      MESSAGE_TYPE.SENT, MESSAGE_TYPE.DELIVERED,
    ]);

    expect(machine.close(CLOSE_REASON.EXPLICIT).ok).toBe(true);
    expect(machine.snapshot().state).toBe(CHANNEL_STATE.CLOSED);
    expect(machine.snapshot().closeReason).toBe(CLOSE_REASON.EXPLICIT);
  });

  it('rejects open twice, sent before open, and any event after close', () => {
    const established = establishChannel(
      { channelId: 'chan-1', protocolRef: { protocolId: 'msg.basic', version: 1 }, participants: ['lead', 'dev-implementer'] },
      fixedOptions(),
    );
    if (!established.ok) throw new Error('establish failed');
    const machine = established.value;
    expect(machine.sent({ correlationId: 'msg-1', from: 'lead', to: 'dev-implementer', payloadRef: 'r' }).reason).toBe('not-established');
    expect(machine.open().ok).toBe(true);
    expect(machine.open().reason).toBe('already-open');
    expect(machine.close(CLOSE_REASON.EXPLICIT).ok).toBe(true);
    expect(machine.sent({ correlationId: 'msg-2', from: 'lead', to: 'dev-implementer', payloadRef: 'r' }).reason).toBe('channel-closed');
  });

  it('locks protocol version at establish and never mutates it', () => {
    const established = establishChannel(
      { channelId: 'chan-1', protocolRef: { protocolId: 'msg.basic', version: 1 }, participants: ['lead', 'dev-implementer'] },
      fixedOptions(),
    );
    if (!established.ok) throw new Error('establish failed');
    expect(established.value.snapshot().protocolRef).toEqual({ protocolId: 'msg.basic', version: 1 });
    expect(Object.isFrozen(established.value.snapshot().protocolRef)).toBe(true);
  });

  it('requires at least two unique participants', () => {
    const options = fixedOptions();
    expect(establishChannel({ channelId: 'c', protocolRef: { protocolId: 'msg.basic', version: 1 }, participants: ['lead'] }, options).ok).toBe(false);
    expect(establishChannel({ channelId: 'c', protocolRef: { protocolId: 'msg.basic', version: 1 }, participants: ['lead', 'lead'] }, options).ok).toBe(false);
    expect(establishChannel({ channelId: 'c', protocolRef: { protocolId: 'msg.basic', version: 1 }, participants: ['lead', 'dev'] }, options).ok).toBe(true);
  });

  it('rejects a non-participant sender or recipient', () => {
    const machine = openChannel();
    expect(machine.sent({ correlationId: 'm', from: 'outsider', to: 'dev-implementer', payloadRef: 'r' }).reason).toBe('sender-not-participant');
    expect(machine.sent({ correlationId: 'm', from: 'lead', to: 'outsider', payloadRef: 'r' }).reason).toBe('recipient-not-participant');
  });
});

describe('T-0098 §2.7.3 — 参与者离开关闭 channel，无保留窗口', () => {
  it('participant leaving closes the channel with participant-left reason', () => {
    const machine = openChannel();
    const left = machine.leave('dev-implementer');
    expect(left.ok).toBe(true);
    expect(machine.snapshot().state).toBe(CHANNEL_STATE.CLOSED);
    expect(machine.snapshot().closeReason).toBe(CLOSE_REASON.PARTICIPANT_LEFT);
    expect(machine.snapshot().closedAt).toBe('2026-12-01T00:00:00.000Z');
    expect(machine.snapshot().participants).toEqual(['lead']);
  });

  it('closing is immediate: no retention window before messages stop being accepted', () => {
    const machine = openChannel();
    machine.leave('lead');
    // same instant, already closed — there is no grace period
    expect(machine.snapshot().state).toBe(CHANNEL_STATE.CLOSED);
    expect(machine.sent({ correlationId: 'x', from: 'lead', to: 'dev-implementer', payloadRef: 'r' }).reason).toBe('channel-closed');
  });

  it('rejects leaving for a non-participant and leaving twice', () => {
    const machine = openChannel();
    expect(machine.leave('outsider').reason).toBe('unknown-participant');
    machine.leave('lead');
    expect(machine.leave('dev-implementer').reason).toBe('channel-closed');
  });
});
describe('T-0098 §2.8.5 — 不伪造 delivered / ack 按需', () => {
  it('refuses delivered when the sender did not request ack', () => {
    const machine = openChannel();
    expect(machine.sent({ correlationId: 'm1', from: 'lead', to: 'dev-implementer', payloadRef: 'r' }).ok).toBe(true);
    const delivered = machine.delivered({ correlationId: 'm1', from: 'lead', to: 'dev-implementer' });
    expect(delivered.ok).toBe(false);
    if (!delivered.ok) expect(delivered.reason).toBe('illegal-transition');
    // the message stays at sent — never silently upgraded
    expect(machine.messageState('m1')).toBe(MESSAGE_STATE.SENT);
  });

  it('positive control: delivered succeeds once ack was requested', () => {
    const machine = openChannel();
    machine.sent({ correlationId: 'm1', from: 'lead', to: 'dev-implementer', payloadRef: 'r', requestAck: true });
    expect(machine.delivered({ correlationId: 'm1', from: 'lead', to: 'dev-implementer' }).ok).toBe(true);
    expect(machine.messageState('m1')).toBe(MESSAGE_STATE.DELIVERED);
  });

  it('refuses failed notification unless failure was requested', () => {
    const machine = openChannel();
    machine.sent({ correlationId: 'm1', from: 'lead', to: 'dev-implementer', payloadRef: 'r' });
    expect(machine.failed({ correlationId: 'm1', from: 'lead', to: 'dev-implementer' }).ok).toBe(false);
    expect(machine.messageState('m1')).toBe(MESSAGE_STATE.SENT);
    // positive control
    machine.sent({ correlationId: 'm2', from: 'lead', to: 'dev-implementer', payloadRef: 'r', requestFailure: true });
    expect(machine.failed({ correlationId: 'm2', from: 'lead', to: 'dev-implementer' }).ok).toBe(true);
    expect(machine.messageState('m2')).toBe(MESSAGE_STATE.FAILED);
  });

  it('failed is retransmittable but terminal states are not', () => {
    const machine = openChannel();
    machine.sent({ correlationId: 'm1', from: 'lead', to: 'dev-implementer', payloadRef: 'r', requestFailure: true, requestAck: true });
    machine.failed({ correlationId: 'm1', from: 'lead', to: 'dev-implementer' });
    expect(machine.messageState('m1')).toBe(MESSAGE_STATE.FAILED);
    // retransmit the same correlationId
    expect(machine.sent({ correlationId: 'm1', from: 'lead', to: 'dev-implementer', payloadRef: 'r2', requestAck: true }).ok).toBe(true);
    expect(machine.messageState('m1')).toBe(MESSAGE_STATE.SENT);
    expect(machine.delivered({ correlationId: 'm1', from: 'lead', to: 'dev-implementer' }).ok).toBe(true);
    // delivered is terminal: neither another sent nor another delivered
    expect(machine.sent({ correlationId: 'm1', from: 'lead', to: 'dev-implementer', payloadRef: 'r3' }).reason).toBe('illegal-transition');
    expect(machine.delivered({ correlationId: 'm1', from: 'lead', to: 'dev-implementer' }).reason).toBe('illegal-transition');
  });

  it('rejects a transition for a correlationId that was never sent', () => {
    const machine = openChannel();
    expect(machine.delivered({ correlationId: 'ghost', from: 'lead', to: 'dev-implementer' }).reason).toBe('unknown-correlation');
  });
});
