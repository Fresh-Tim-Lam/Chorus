/**
 * D-302 包 2 / 规格 v0.8 §2.7：ProtocolDefinition 注册表（MVP message-only）。
 *
 * 权威边界（不得越界实现）：
 * - `supportedTypes` 只允许 `message`。`control` 是**保留字**：不注册、不启用、不定义动作/字段/生命周期/边语义。
 *   本模块对 control 的唯一行为是**拒绝**（`reason: 'control-blocked'`），且拒绝理由可复核。
 * - `enforcement: 'registry-validated'` 才允许正式通信；`advisory` 仅研究/过渡（MVP 默认拒绝）。
 * - `docsRef` + `implementationRef` 必填：缺失则拒绝 active（规格 §2.7.3）。
 * - 版本固定：升级用新 version，不静默改已打开 Channel。
 *
 * 本模块是纯函数 + 不可变快照：无 IO、无时钟、无全局状态，便于单测与非空转失败注入。
 */

/** MVP 只支持 message；control 是保留字但不得注册。 */
export const PROTOCOL_TYPES = Object.freeze({ MESSAGE: 'message', CONTROL: 'control' } as const);
export type ProtocolType = (typeof PROTOCOL_TYPES)[keyof typeof PROTOCOL_TYPES];
/** MVP 真正可注册的类型集合：仅 message。control 故意不在其中。 */
export const REGISTRABLE_TYPES: readonly ProtocolType[] = Object.freeze([PROTOCOL_TYPES.MESSAGE]);

export const PROTOCOL_STATUS = Object.freeze({ DRAFT: 'draft', ACTIVE: 'active', DEPRECATED: 'deprecated' } as const);
export type ProtocolStatus = (typeof PROTOCOL_STATUS)[keyof typeof PROTOCOL_STATUS];

export const ENFORCEMENT = Object.freeze({ REGISTRY_VALIDATED: 'registry-validated', ADVISORY: 'advisory' } as const);
export type Enforcement = (typeof ENFORCEMENT)[keyof typeof ENFORCEMENT];

/** 协议生命周期声明（与 Channel 状态机不同：这里只是定义层允许的建立/关闭方式）。 */
export const ESTABLISH_MODES: readonly string[] = Object.freeze(['agent-registers', 'team-provisions']);
export const CLOSE_MODES: readonly string[] = Object.freeze(['explicit', 'participant-left', 'error']);

export interface ProtocolDefinition {
  readonly protocolId: string;
  readonly version: number;
  readonly name: string;
  readonly supportedTypes: readonly ProtocolType[];
  readonly owner: string;
  readonly status: ProtocolStatus;
  readonly docsRef: string;
  readonly implementationRef: string;
  readonly enforcement: Enforcement;
  readonly lifecycle: Readonly<{ establish: string; close: string }>;
}

export type RegisterOutcome =
  | { readonly ok: true; readonly definition: ProtocolDefinition }
  | { readonly ok: false; readonly reason: RegisterRejection; readonly detail: string };

export type RegisterRejection =
  | 'control-blocked'
  | 'empty-id'
  | 'bad-version'
  | 'empty-name'
  | 'unsupported-types'
  | 'empty-owner'
  | 'bad-status'
  | 'missing-docs-ref'
  | 'missing-implementation-ref'
  | 'bad-enforcement'
  | 'bad-lifecycle'
  | 'duplicate-version'
  | 'conflict';

const PROTOCOL_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

const isNonEmptyString = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';

/** 只接受 message；任何含 control 的声明都按 control-blocked 拒绝，不做部分接受。 */
function checkTypes(value: unknown): { ok: true; types: ProtocolType[] } | { ok: false; reason: RegisterRejection; detail: string } {
  if (!Array.isArray(value) || value.length === 0) return { ok: false, reason: 'unsupported-types', detail: 'supportedTypes must be a non-empty array' };
  const seen: ProtocolType[] = [];
  for (const entry of value) {
    if (entry === PROTOCOL_TYPES.CONTROL) return { ok: false, reason: 'control-blocked', detail: 'control is a reserved type: not registrable in MVP' };
    if (entry !== PROTOCOL_TYPES.MESSAGE) return { ok: false, reason: 'unsupported-types', detail: `unsupported type: ${String(entry)}` };
    if (!seen.includes(entry)) seen.push(entry);
  }
  return { ok: true, types: seen };
}

/** 结构校验：把任意输入变成可复算的 register 结果（不正样本必须可命名拒绝）。 */
export function validateProtocolDefinition(input: unknown): RegisterOutcome {
  if (typeof input !== 'object' || input === null) return { ok: false, reason: 'empty-id', detail: 'definition must be an object' };
  const raw = input as Record<string, unknown>;

  // control 优先判定：即使其它字段也坏，也如实报 control-blocked（这是安全边界，不是字段校验）。
  const types = checkTypes(raw.supportedTypes);
  if (!types.ok && types.reason === 'control-blocked') return { ok: false, reason: 'control-blocked', detail: types.detail };
  if (!types.ok) return { ok: false, reason: types.reason, detail: types.detail };

  const protocolId = raw.protocolId;
  if (!isNonEmptyString(protocolId) || !PROTOCOL_ID_PATTERN.test(protocolId)) return { ok: false, reason: 'empty-id', detail: 'protocolId must match [A-Za-z0-9][A-Za-z0-9._-]*' };
  if (protocolId === PROTOCOL_TYPES.CONTROL || protocolId.startsWith('control.')) return { ok: false, reason: 'control-blocked', detail: 'control.* protocol ids are reserved and must not be registered' };

  const version = raw.version;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) return { ok: false, reason: 'bad-version', detail: 'version must be an integer >= 1' };
  if (!isNonEmptyString(raw.name)) return { ok: false, reason: 'empty-name', detail: 'name is required' };
  if (!isNonEmptyString(raw.owner)) return { ok: false, reason: 'empty-owner', detail: 'owner is required' };
  if (raw.status !== PROTOCOL_STATUS.DRAFT && raw.status !== PROTOCOL_STATUS.ACTIVE && raw.status !== PROTOCOL_STATUS.DEPRECATED) {
    return { ok: false, reason: 'bad-status', detail: 'status must be draft|active|deprecated' };
  }
  if (!isNonEmptyString(raw.docsRef)) return { ok: false, reason: 'missing-docs-ref', detail: 'docsRef is required' };
  if (!isNonEmptyString(raw.implementationRef)) return { ok: false, reason: 'missing-implementation-ref', detail: 'implementationRef is required' };
  if (raw.enforcement !== ENFORCEMENT.REGISTRY_VALIDATED && raw.enforcement !== ENFORCEMENT.ADVISORY) {
    return { ok: false, reason: 'bad-enforcement', detail: 'enforcement must be registry-validated|advisory' };
  }

  const lifecycleRaw = raw.lifecycle;
  if (typeof lifecycleRaw !== 'object' || lifecycleRaw === null) return { ok: false, reason: 'bad-lifecycle', detail: 'lifecycle is required' };
  const lifecycle = lifecycleRaw as Record<string, unknown>;
  if (typeof lifecycle.establish !== 'string' || !ESTABLISH_MODES.includes(lifecycle.establish)) return { ok: false, reason: 'bad-lifecycle', detail: `lifecycle.establish must be one of ${ESTABLISH_MODES.join('|')}` };
  if (typeof lifecycle.close !== 'string' || !CLOSE_MODES.includes(lifecycle.close)) return { ok: false, reason: 'bad-lifecycle', detail: `lifecycle.close must be one of ${CLOSE_MODES.join('|')}` };

  const definition: ProtocolDefinition = Object.freeze({
    protocolId,
    version,
    name: raw.name,
    supportedTypes: Object.freeze(types.types),
    owner: raw.owner,
    status: raw.status,
    docsRef: raw.docsRef,
    implementationRef: raw.implementationRef,
    enforcement: raw.enforcement,
    lifecycle: Object.freeze({ establish: lifecycle.establish, close: lifecycle.close }),
  });
  return { ok: true, definition };
}

/** 协议引用：Channel 固定 version，升级用新 version 另开 Channel。 */
export interface ProtocolRef {
  readonly protocolId: string;
  readonly version: number;
}

export const protocolKey = (ref: ProtocolRef): string => `${ref.protocolId}@${ref.version}`;

export interface ProtocolRegistry {
  /** 注册（不覆盖同 id 同 version；不同内容 ⇒ conflict）。 */
  register(input: unknown): RegisterOutcome;
  /** 取某精确版本定义。 */
  get(ref: ProtocolRef): ProtocolDefinition | null;
  /** 取该 id 的最高 active 版本（用于 establish 时选择「当前版本」）。 */
  currentActive(protocolId: string): ProtocolDefinition | null;
  list(): ProtocolDefinition[];
  /** MVP 通信资格：只有 active + registry-validated 才允许正式通信。 */
  isCommunicationEligible(ref: ProtocolRef): boolean;
}

export function createProtocolRegistry(): ProtocolRegistry {
  const byKey = new Map<string, ProtocolDefinition>();

  function register(input: unknown): RegisterOutcome {
    const validated = validateProtocolDefinition(input);
    if (!validated.ok) return validated;
    const definition = validated.definition;
    const key = protocolKey(definition);
    const existing = byKey.get(key);
    if (existing) {
      // 同 id/version 内容完全一致 ⇒ 幂等成功；内容不同 ⇒ 拒绝（不静默改已注册定义）。
      const same = JSON.stringify(existing) === JSON.stringify(definition);
      if (same) return { ok: true, definition: existing };
      return { ok: false, reason: 'conflict', detail: `${key} already registered with different content` };
    }
    byKey.set(key, definition);
    return { ok: true, definition };
  }

  function get(ref: ProtocolRef): ProtocolDefinition | null {
    if (typeof ref?.protocolId !== 'string' || !Number.isInteger(ref?.version)) return null;
    return byKey.get(protocolKey(ref)) ?? null;
  }

  function currentActive(protocolId: string): ProtocolDefinition | null {
    let best: ProtocolDefinition | null = null;
    for (const definition of byKey.values()) {
      if (definition.protocolId !== protocolId) continue;
      if (definition.status !== PROTOCOL_STATUS.ACTIVE) continue;
      if (!best || definition.version > best.version) best = definition;
    }
    return best;
  }

  function list(): ProtocolDefinition[] {
    return [...byKey.values()].sort((a, b) => (protocolKey(a) < protocolKey(b) ? -1 : protocolKey(a) > protocolKey(b) ? 1 : 0));
  }

  function isCommunicationEligible(ref: ProtocolRef): boolean {
    const definition = get(ref);
    return !!definition
      && definition.status === PROTOCOL_STATUS.ACTIVE
      && definition.enforcement === ENFORCEMENT.REGISTRY_VALIDATED
      && definition.supportedTypes.length === 1
      && definition.supportedTypes[0] === PROTOCOL_TYPES.MESSAGE;
  }

  return { register, get, currentActive, list, isCommunicationEligible };
}

