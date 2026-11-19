# src/runtime/dispatch/

> **状态**：B3 已迁入（task-98）；command-store 与 jsonl 从 daemon 移入。

## 职责

命令派发、结果记录、runtime 队列与命令持久化；连接 command 生命周期与 slice。

## 边界

不做 HTTP 入队入口（daemon/commands/http）、不做 decision 协议校验、不渲染 UI；不 import daemon。

## 依赖

contracts（命令/结果 DTO）、tasks（board-lock）、本目录 command-store/jsonl。

## 设计取舍

dispatch/queue 同目录：派发、结果、排队、持久化共享 command 语义；B3 纯移动，导出名不变。

## 约束

单文件 ≤300 行；失败可见、不伪造 completed；运行时不依赖 daemon。

## 文件

- `command-dispatcher.ts` / `command-results.ts` / `runtime-queue.ts`（← 原 runtime/ 根）
- `command-store.ts` + `jsonl.ts`（← 原 daemon/，B3 依赖方向上移，清 runtime→daemon 边）
