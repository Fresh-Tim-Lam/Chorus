# src/daemon/workspace/

> **状态**：B1 脚手架（task-96）；当前只有 README。B4 迁入 workspace-store/brief/identity/jsonl。

## 职责

工作区数据聚合（workspace/tasks/team/timeline/commands 读取）、只读 brief、身份与 JSONL 容错。

## 边界

不做 HTTP/路由、进程生命周期或 runtime 调度；不改用户命令历史。

## 依赖

workspace root 的 `.chorus/` 文件；Node 内建；不依赖 desktop。

## 设计取舍

把数据聚合与 HTTP 分离，允许 CLI/runtime 复用；B4 纯移动。

## 约束

只读聚合、损坏容错、不泄露 secret；路径不出 workspace root；B4 纯移动。
