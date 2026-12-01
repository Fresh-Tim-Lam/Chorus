/**
 * D-305：工具粒度拍板（方案 B）的**代码侧权威声明**。
 *
 * 用户选择拆工具：
 * - `architecture.inspect`  —— 低风险、只读（`mutatesRuntime: false`）
 * - `architecture.editagent` —— 高风险、写入（`mutatesRuntime: true`）
 * 组：`architecture`，`expandsTo = ["architecture.inspect", "architecture.editagent"]`。
 *
 * 边界（必须如实，不得写成现状）：
 * - 本模块**不修改** `team/tools.json`：该文件仍是 `chorus/tool-registry/v2` + 13 条工具，
 *   且 `architectureGroupProposal.effectiveNow === false`。本包**不启用**该组。
 * - 因此 `effectiveNow: false` 是**本模块的现行事实**，不是「已生效」的措辞。
 * - control 通信仍 BLOCKED，与本文件无关（工具 ≠ 通信协议）。
 */

export const ARCHITECTURE_GROUP = Object.freeze({
  groupToolId: 'architecture',
  basis: 'D-279 / D-302 + 规格 §4 + D-305（方案 B）',
  /** MVP 不启用：team/tools.json 未迁移到 v3，architectureGroupProposal.effectiveNow=false。 */
  effectiveNow: false,
  expandsTo: Object.freeze(['architecture.inspect', 'architecture.editagent'] as const),
} as const);

export const ARCHITECTURE_TOOL_IDS = Object.freeze({
  INSPECT: 'architecture.inspect',
  EDITAGENT: 'architecture.editagent',
} as const);

export type ArchitectureToolId = 'architecture.inspect' | 'architecture.editagent';
export type ArchitectureToolRisk = 'low' | 'high';
export type ApprovalRefRequirement = 'not-required' | 'required';

export interface ArchitectureToolDeclaration {
  readonly toolId: ArchitectureToolId;
  readonly parent: typeof ARCHITECTURE_GROUP.groupToolId;
  readonly kind: 'operation';
  readonly riskLevel: ArchitectureToolRisk;
  /** 只读工具不得声称改变运行态。 */
  readonly mutatesRuntime: boolean;
  readonly approvalRef: ApprovalRefRequirement;
}

/** 方案 B 的两条细项：只读低风险 + 写入高风险，二者审批需求不同。 */
export const ARCHITECTURE_TOOLS: readonly ArchitectureToolDeclaration[] = Object.freeze([
  Object.freeze({
    toolId: ARCHITECTURE_TOOL_IDS.INSPECT,
    parent: ARCHITECTURE_GROUP.groupToolId,
    kind: 'operation',
    riskLevel: 'low',
    mutatesRuntime: false,
    approvalRef: 'not-required',
  } as const),
  Object.freeze({
    toolId: ARCHITECTURE_TOOL_IDS.EDITAGENT,
    parent: ARCHITECTURE_GROUP.groupToolId,
    kind: 'operation',
    riskLevel: 'high',
    mutatesRuntime: true,
    approvalRef: 'required',
  } as const),
]);

export function findArchitectureTool(toolId: string): ArchitectureToolDeclaration | null {
  return ARCHITECTURE_TOOLS.find((tool) => tool.toolId === toolId) ?? null;
}

/** 组展开到细项：顺序固定（inspect 在前），供 R21.3 绑定粗组时派生审批。 */
export function architectureExpandsTo(): readonly string[] {
  return ARCHITECTURE_TOOLS.map((tool) => tool.toolId);
}

/**
 * 绑定粗组时的审批派生（0029 R21.3）：粗组自身无风险等级，由 `expandsTo` 子项派生。
 * 只读子项不要求审批；写入子项要求审批 ⇒ 组级需求 = 任一子项要求。
 */
export function architectureGroupRequiresApproval(): boolean {
  return ARCHITECTURE_TOOLS.some((tool) => tool.approvalRef === 'required');
}
