/**
 * T-0098 / D-302 包 2：meta channel（§2.8）+ D-305 工具粒度。
 *
 * 非空转设计：每条「必须拒绝」的用例都配正向对照；关键安全边界做失败注入证明可红。
 * 与 t0098-protocol-channel.test.ts 分工：本文件只测 meta channel 与工具粒度。
 */
import { describe, expect, it } from 'vitest';
import {
  createProtocolRegistry, type ProtocolDefinition,
} from '../../src/desktop/daemon/protocol/protocol-definition.js';
import {
  createMetaChannelRegistry, injectContentInput, formatProtocolPrefix, createProtocolDesignEvent,
  reportFrameworkGap, PROTOCOL_DESIGN_KIND,
} from '../../src/desktop/daemon/protocol/meta-channel.js';
import {
  ARCHITECTURE_GROUP, ARCHITECTURE_TOOLS, ARCHITECTURE_TOOL_IDS,
  findArchitectureTool, architectureExpandsTo, architectureGroupRequiresApproval,
} from '../../src/desktop/daemon/protocol/tool-granularity.js';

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

const activeDefinition = (): ProtocolDefinition => {
  const registry = createProtocolRegistry();
  const result = registry.register(baseDefinition());
  if (!result.ok) throw new Error(`fixture register failed: ${result.reason}`);
  return result.definition;
};

describe('T-0098 §2.8.1/§2.8.2 — meta channel 直接注入 CI', () => {
  it('injects text into a recipient without any channel-establish request', () => {
    const definition = activeDefinition();
    const outcome = injectContentInput('请复核 T-0098 提案', {
      definition, recipient: null, sender: 'lead', recipientId: 'dev-implementer',
      channelId: 'chan-meta-1', correlationId: 'msg-meta-1',
    });
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.contentInput.kind).toBe('content-input');
    expect(outcome.contentInput.text).toBe('请复核 T-0098 提案');
    expect(outcome.contentInput.protocolRef).toEqual({ protocolId: 'msg.basic', version: 1 });
    // no establish-request event is produced anywhere: the CI is the only artifact
    expect(outcome.contentInput.prefixApplied).toBe(false);
  });

  it('refuses non-text payloads (channel only transmits text)', () => {
    const definition = activeDefinition();
    const base = { definition, recipient: null, sender: 'lead', recipientId: 'dev-implementer', channelId: 'c', correlationId: 'x' };
    for (const payload of [42, { a: 1 }, ['a'], null, undefined, Buffer.from('bin')]) {
      const outcome = injectContentInput(payload, base);
      expect(outcome.ok, String(payload)).toBe(false);
      if (!outcome.ok) expect(outcome.reason).toBe('non-text-payload');
    }
    // positive control
    expect(injectContentInput('text', base).ok).toBe(true);
  });

  it('a recipient that disabled the protocol receives nothing (agent self-disable)', () => {
    const definition = activeDefinition();
    const meta = createMetaChannelRegistry();
    meta.disable('dev-implementer', 'msg.basic');
    expect(meta.isDisabled('dev-implementer', 'msg.basic')).toBe(true);
    const outcome = injectContentInput('hi', {
      definition, recipient: meta.getPreference('dev-implementer'), sender: 'lead',
      recipientId: 'dev-implementer', channelId: 'c', correlationId: 'x',
    });
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.reason).toBe('recipient-disabled');
    // positive control: re-allowing makes the same injection succeed
    meta.allow('dev-implementer', 'msg.basic');
    expect(injectContentInput('hi', {
      definition, recipient: meta.getPreference('dev-implementer'), sender: 'lead',
      recipientId: 'dev-implementer', channelId: 'c', correlationId: 'x',
    }).ok).toBe(true);
  });

  it('honours an explicit allow-list if the recipient has one', () => {
    const definition = activeDefinition();
    const outcome = injectContentInput('hi', {
      definition, recipient: { agentId: 'dev', disabledProtocols: [], allowedProtocolIds: ['msg.other'] },
      sender: 'lead', recipientId: 'dev', channelId: 'c', correlationId: 'x',
    });
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.reason).toBe('protocol-not-eligible');
  });

  it('refuses self-injection, unknown agent targets and empty text', () => {
    const definition = activeDefinition();
    const base = { definition, recipient: null, sender: 'lead', channelId: 'c', correlationId: 'x' };
    expect(injectContentInput('hi', { ...base, recipientId: 'lead' }).reason).toBe('sender-recipient-same');
    expect(injectContentInput('hi', { ...base, recipientId: 'ghost', recipientIsAgent: false }).reason).toBe('recipient-not-agent');
    expect(injectContentInput('   ', { ...base, recipientId: 'dev-implementer' }).reason).toBe('empty-text');
  });

  it('applies the optional text prefix only on request and never as authority', () => {
    const definition = activeDefinition();
    const payload = '正文内容';
    const withPrefix = injectContentInput(payload, {
      definition, recipient: null, sender: 'lead', recipientId: 'dev-implementer',
      channelId: 'c', correlationId: 'x', applyTextPrefix: true,
    });
    expect(withPrefix.ok).toBe(true);
    if (!withPrefix.ok) return;
    expect(withPrefix.contentInput.prefixApplied).toBe(true);
    expect(withPrefix.contentInput.text).toBe('msg.basic Basic message protocol 协议规范：无。\n正文内容');
    // structured fields remain authoritative and identical regardless of the prefix
    const withoutPrefix = injectContentInput(payload, {
      definition, recipient: null, sender: 'lead', recipientId: 'dev-implementer',
      channelId: 'c', correlationId: 'x',
    });
    if (!withoutPrefix.ok) throw new Error('inject failed');
    expect(withoutPrefix.contentInput.protocolRef).toEqual(withPrefix.contentInput.protocolRef);
    expect(formatProtocolPrefix(definition)).toBe('msg.basic Basic message protocol 协议规范：无。\n');
  });

  it('meta channel refuses a control-capable definition', () => {
    const controlish = { ...activeDefinition(), supportedTypes: ['control'] } as unknown as ProtocolDefinition;
    const outcome = injectContentInput('hi', {
      definition: controlish, recipient: null, sender: 'lead', recipientId: 'dev-implementer',
      channelId: 'c', correlationId: 'x',
    });
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.reason).toBe('control-blocked');
  });
});

describe('T-0098 §2.8.3/§2.8.4 — 协议设计事件（MVP 点到点）与规范缺口', () => {
  it('protocol design events are point-to-point message events, never control', () => {
    const event = createProtocolDesignEvent(PROTOCOL_DESIGN_KIND.PROPOSAL, 'lead', 'dev-implementer', '提议新增 ack 语义');
    expect(event.pointToPoint).toBe(true);
    expect(event.kind).toBe('protocol-design.proposal');
    // no group construct exists in the MVP event shape
    expect(Object.keys(event).sort()).toEqual(['from', 'kind', 'pointToPoint', 'text', 'to']);
    expect(typeof event.text).toBe('string');
  });

  it('rejects unknown protocol design kinds', () => {
    expect(() => createProtocolDesignEvent('protocol-design.group' as never, 'a', 'b', 'x')).toThrow();
    expect(() => createProtocolDesignEvent(PROTOCOL_DESIGN_KIND.ACCEPT, 'a', 'b', 'ok')).not.toThrow();
  });

  it('framework gaps are reported as natural-language specs, never claimed as enforced', () => {
    const gap = reportFrameworkGap('msg.basic', '收到后必须回复确认');
    expect(gap.specNature).toBe('natural-language');
    expect(gap.frameworkSupports).toBe(false);
    expect(gap.event).toBe('protocol-layer-completion-requested');
    expect(Object.isFrozen(gap)).toBe(true);
  });
});

describe('T-0098 / D-305 — 工具粒度方案 B（architecture.inspect + editagent）', () => {
  it('declares inspect as low/read-only and editagent as high/writing', () => {
    const inspect = findArchitectureTool(ARCHITECTURE_TOOL_IDS.INSPECT);
    const editagent = findArchitectureTool(ARCHITECTURE_TOOL_IDS.EDITAGENT);
    expect(inspect).not.toBeNull();
    expect(editagent).not.toBeNull();
    expect(inspect!.riskLevel).toBe('low');
    expect(inspect!.mutatesRuntime).toBe(false);
    expect(inspect!.approvalRef).toBe('not-required');
    expect(editagent!.riskLevel).toBe('high');
    expect(editagent!.mutatesRuntime).toBe(true);
    expect(editagent!.approvalRef).toBe('required');
  });

  it('group expands to both tools in fixed order and derives approval from children', () => {
    expect(architectureExpandsTo()).toEqual(['architecture.inspect', 'architecture.editagent']);
    expect(architectureGroupRequiresApproval()).toBe(true);
    expect(ARCHITECTURE_GROUP.expandsTo).toEqual(['architecture.inspect', 'architecture.editagent']);
  });

  it('is NOT effective now: team/tools.json is still v2 with the group not enabled', () => {
    expect(ARCHITECTURE_GROUP.effectiveNow).toBe(false);
    expect(ARCHITECTURE_TOOLS.every((tool) => tool.parent === 'architecture')).toBe(true);
    expect(ARCHITECTURE_TOOLS).toHaveLength(2);
  });

  it('does not resurrect the retired chorus.framework candidate name (L13)', () => {
    const json = JSON.stringify({ ARCHITECTURE_GROUP, ARCHITECTURE_TOOLS });
    expect(json).not.toContain('chorus.framework');
  });
});
