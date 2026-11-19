# src/daemon/annotations/

> **状态**：B1 脚手架（task-96）；当前只有 README。B4 迁入 dev-annotation-store；路由去 http。

## 职责

dev 点选批注的追加存储、revision 与 last-write-wins 恢复（dev only）。

## 边界

不放 HTTP 路由/UI/脚本注入；非 dev 模式不可用；不删历史。

## 依赖

daemon/workspace 的 JSONL/lock 基础设施与 Node 内建。

## 设计取舍

批注存储独立，避免污染 decisions/commands；路由留在 http 层。

## 约束

批注内容不执行；坏行容错；B4 纯移动。
