# src/daemon/commands/

> **状态**：B4 已迁入（task-99）；command-store 已在 B3 归 runtime/dispatch。

## 职责

runtime 入队入口/命令请求适配：HTTP message 与 runtime queue 之间。

## 边界

不放命令持久化 store、不放 HTTP 路由、不 UI。

## 依赖

contracts（命令 DTO）、runtime/dispatch（dispatcher/queue/command-store）、daemon/workspace。

## 设计取舍

入口与持久化分离，避免 daemon 持有 runtime store。

## 约束

不伪造排队/完成；loopback 校验保持；B4 纯移动。

## 文件

- `runtime-messages.ts`（← 原 daemon/runtime-messages.ts）
