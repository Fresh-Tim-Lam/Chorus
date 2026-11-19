# src/daemon/annotations/

> **状态**：B4 已迁入（task-99）。

## 职责

dev 批注追加存储、revision 与 last-write-wins 恢复（dev only）。

## 边界

不放 HTTP 路由/UI/脚本注入；非 dev 不可用；不硬删历史。

## 依赖

tasks board-lock、runtime/dispatch/jsonl、Node 内建。

## 设计取舍

批注存储独立；HTTP 在 daemon/http/dev-routes。

## 约束

批注内容不执行；坏行容错；B4 纯移动。

## 文件

- `dev-annotation-store.ts`（← 原 daemon/dev-annotation-store.ts）
