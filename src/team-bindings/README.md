# src/team-bindings/ — per-agent 绑定写入器（T-0035 / D-238）

> **用途**：`team/agent-bindings.json` 的唯一程序化写入入口（校验 / 写入 / 审计 / 回滚），落实用户 D-238「封装好的接口，而不是直接操作文档对象」。
> **目标读者**：Lead、dev-implementer、dev-reviewer、后续维护者。
> **关联文档**：[`../../AGENTS.md`](../../AGENTS.md) 不变量 L10/L12/L13、[`../../todo/decisions.md`](../../todo/decisions.md) D-228/D-230/D-233/D-238、[`../../team/tools.json`](../../team/tools.json)、[`../../team/agent-bindings.json`](../../team/agent-bindings.json)、[`../../docs/design/0029-tool-registry.md`](../../docs/design/0029-tool-registry.md) R11/R17/R21。

## 职责

- `writer.ts`：唯一写入器——registry 精确 id 校验、细项限定、高风险审批校验、按 `agent.id` 原子写入、追加式审计、经同一入口回滚；
- `d238.ts`：D-238 用户批准的 12-agent 矩阵与高风险批准记录（数据，不是权限来源）；
- 所有对权威 store 的变更都必须经本模块的导出函数；不提供、也不鼓励直接编辑 JSON 文档对象的路径。

## 边界

- 只写 `team/agent-bindings.json` 的 `agents` / `audit` / `revisions` 及 D-238 元数据；不改 `team/tools.json`（13 条 `declared` 工具本体保持字节稳定）、不改角色契约、任务状态、`todo/`、其它证据或索引；
- 不实现审批流 UI、双栏计数、悬浮窗、调用时拦截或运行时工具桥；批准是调用方传入的既有事实，写入器不判定「谁点的批准」；
- 不把 `verification=declared` 提升为 `runtime-verified`；不把粗组绑定当作细项授权的替代（本接口拒绝粗组）。

## 依赖

- `node:fs` / `node:crypto` / `node:path`：原子替换（同目录临时文件 + rename）与内容摘要；
- `team/tools.json`：tool id 精确解析与 `granularity` / `riskLevel` / `autoAuthorize` 判定；
- `team/agent-bindings.json`：`chorus/agent-bindings/v1` 权威 store，按 `agent.id` 精确键控；
- `src/desktop/renderer/shell/content/agent-bindings.js`：只读 resolver 消费本模块写出的条目（本模块不反向依赖 UI）。

## 设计取舍

- 用「一次写入 = 一次原子替换 + 一条审计 + 一份回滚快照」换取可复核性；代价是每次写入都重写整份 JSON（文件小、可审计优先）；
- 审批按解析后的细项落 `approvals`，`decisionRef` 非空的 `approved` 才生效，避免粗组派生时的伪批准；
- `audit` 为逻辑追加（记录只增不改），回滚不删除历史，纠错走新条目 + supersede，符合不变量 L10；
- 元数据状态由写入器按当前 `agents` 数实时派生，避免「零绑定」陈旧口径与新事实并存（不变量 L13）。

## 约束

- 新源码单文件 ≤300 行、模块根直接源码 ≤2（G3），本目录 README 必须保留五段；
- 高精度拒绝：`TOOL_ID_UNRESOLVED` / `COARSE_TOOL_ID` / `HIGH_RISK_NOT_APPROVED` / `ROLE_TEMPLATE_NOT_AUTHORITATIVE` 任一命中即整次写入失败，不做部分落盘；
- `decisionRef` 仅接受 D-238；高风险批准必须显式带 `state=approved`、`actor=user`、`ts`、`decisionRef=D-238`，写入器绝不自行生成；
- 回滚经 `rollbackAgentBinding` 走同一原子/审计路径；无快照即失败，不猜测上一版本；
- 写入后仍需评审、L0–L4 门禁真实复跑与验收 L5/L6；本模块落地不代表工具 runtime-verified，也不把 T-0035 标记 complete。
