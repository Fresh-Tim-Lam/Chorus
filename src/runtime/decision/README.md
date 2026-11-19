# src/runtime/decision/

> **状态**：B3 已迁入（task-98）。

## 职责

agent 侧 decision client：create/list/get/wait/cancel；故意不提供 resolve。

## 边界

不实现 decision store/HTTP route/长轮询服务端；不自动审批；不 import daemon。

## 依赖

contracts/decision（协议/校验）；注入的 HTTP client。

## 设计取舍

client 与协议分离：协议/校验在 contracts，runtime 不再 import daemon validation。

## 约束

单文件 ≤300 行；超时/取消不伪造批准；B3 只移动。

## 文件

- `decision-client.ts`：Decision client（← 原 runtime/decision-client.ts）
