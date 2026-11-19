# src/runtime/slice/

> **状态**：B1 脚手架（task-96）；当前只有 README。B3 迁入 runtime-slice/slice-events/fast/slow/worker-prompt。

## 职责

单 worker 切片编排、切片事件与 fast/slow leader/worker 提示词。

## 边界

不做会话传输、命令持久化、HTTP/UI；不直接 import daemon。

## 依赖

runtime/session、runtime/dispatch、contracts；提示词不得含 secret。

## 设计取舍

按“切片编排”聚合，避免 runtime 根平铺；B3 迁移后由 README 索引子角色语义。

## 约束

单文件 ≤300 行；切片状态可见；不伪造阶段完成；B3 只移动。
