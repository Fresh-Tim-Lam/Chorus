# src/contracts/decision/

> **状态**：B1 脚手架（task-96）；当前只有 README。B2 迁入 decision protocol/validation。

## 职责

DecisionRequest/DecisionResolution 等协议形状与纯校验；供 daemon 决策存储和 runtime decision client 共享。

## 边界

不放 decision store、HTTP route、长轮询或自动执行；不做 UI 文案与副作用。

## 依赖

依赖 contracts 根（共享类型）与 Node 内建；consumers 为 daemon/decisions 与 runtime/decision。

## 设计取舍

把协议与校验从 daemon 移到 contracts，允许 runtime 校验但不再 import daemon。

## 约束

单文件 ≤300 行；校验必须纯函数、可单测；敏感信息校验不输出原文；B2 迁移时保持导出名兼容。
