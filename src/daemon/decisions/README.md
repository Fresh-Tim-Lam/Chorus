# src/daemon/decisions/

> **状态**：B4 已迁入（task-99）；协议/校验已在 B2 归 contracts/decision。

## 职责

决策持久化（pending/resolved/cancelled）与恢复；不执行 defaultAction。

## 边界

不放协议校验、HTTP 路由或 UI；不自动批准。

## 依赖

contracts/decision、tasks board-lock、workspace 数据文件。

## 设计取舍

store 与协议/传输分离；HTTP 在 daemon/http。

## 约束

append-only/last-write-wins；敏感信息不落日志；B4 纯移动。

## 文件

- `decision-store.ts`（← 原 daemon/decision-store.ts）

## task-256 追加（已决未落地更正）

- `decision-amend.ts`：`buildAmendRecord` + 指标事件构造；只改 resolution 白名单与 summary，保留 `previousResolution`/revision+1/固定理由，append-only。
- `decision-execution.ts`：legacy 读取派生 `not_landed`（不回填）与任务/人工信号推进；优先级 human-override > execution-evidence > task-signal；landed 不自动降级；`landedEvidence` 裸 path 拒绝。
- `decision-store.ts` 仅新增薄包装 `amend()` 与 derive 调用，协议/路由仍在外层；journal 路径/记录判定拆到 `decision-store-io.ts`。
