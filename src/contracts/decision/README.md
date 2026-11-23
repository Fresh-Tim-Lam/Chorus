# src/contracts/decision/

> **状态**：B2 已迁入 decision protocol/validation（task-97），无 store/路由/长轮询。

## 职责

DecisionRequest/DecisionResolution 等协议形状与纯校验；供 daemon 决策存储和 runtime decision client 共享。

## 边界

不放 decision store、HTTP route、长轮询或自动执行；不做 UI 文案与副作用。

## 依赖

仅依赖 contracts 根与标准库；consumers 为 daemon/decisions 与 runtime/decision。

## 设计取舍

把协议与校验从 daemon 移到 contracts，允许 runtime 校验但不再 import daemon；store/route 留在 daemon。

## 约束

单文件 ≤300 行；校验必须纯函数、可单测；敏感信息校验不输出原文；保持旧导出名。

## 文件

- [`evidence-locate/`](evidence-locate/README.md)：证据锚点 / 原语 / 单一 resolver（view + binding 两策略）。
- [`protocol.ts`](protocol.ts)：DecisionRequest/Record/Resolution 类型与常量（← `daemon/decision-protocol.ts`）。
- [`validation.ts`](validation.ts)：输入纯校验与 re-export（← `daemon/decision-validation.ts`）。

## task-256 追加（拍板更正协议）

- `amendment.ts`：additive `DecisionExecutionStateValue`/`DecisionExecution`/`ExecutionEvidenceRef`/`DecisionResolutionAmendment`/`DecisionAmendInput` 与 `DecisionRecordAmendable`（扩展 `DecisionRecord`，不改 `DecisionStatus`、不增加 protocol.ts 行数）。
- `amend-validation.ts`：resolved 更正输入白名单 + `confirm:'affects-execution'` 强制 + 敏感信息检查；只读字段出现即失败，不静默忽略。
