# src/daemon/decisions/

> **状态**：B1 脚手架（task-96）；当前只有 README。B4 迁入 decision-store；协议/校验去 contracts。

## 职责

决策持久化（pending/resolved/cancelled）与恢复；不执行 defaultAction。

## 边界

不放协议校验（contracts/decision）、HTTP 路由（http）或 UI；不自动批准。

## 依赖

contracts/decision、daemon/workspace 的 JSONL/store 基础设施。

## 设计取舍

store 与协议/传输分离，保证 decision 语义可测试且不绑定 HTTP。

## 约束

只追加/不篡改历史；敏感信息不落日志；B4 纯移动。
