# src/daemon/workspace/

> **状态**：B4 已迁入（task-99）。

## 职责

工作区数据聚合、只读 brief、身份与容错读取。

## 边界

不做 HTTP/路由、生命周期或 runtime 调度；不写用户数据。

## 依赖

workspace root 的 `.chorus/` 文件；runtime/dispatch/jsonl（容错读取）；contracts DTO。

## 设计取舍

数据聚合与 HTTP 分离，CLI/runtime 可复用。

## 约束

只读聚合、损坏容错、不泄露 secret；B4 纯移动。

## 文件

- `workspace-store.ts` / `workspace-brief.ts` / `workspace-identity.ts`
