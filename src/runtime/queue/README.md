# src/runtime/queue/

> **状态**：B1 脚手架（task-96）；当前只有 README。B3 迁入 runtime 队列状态/背压。

## 职责

runtime 队列的排队、并发上限、背压与队列事件（目标语义）。

## 边界

不直接写命令结果、不派发 Lead session、不做 HTTP。

## 依赖

contracts、runtime/dispatch 的结果回调；不依赖 daemon。

## 设计取舍

队列与 dispatcher 分离，避免把排队策略塞进命令持久化；B3 纯移动。

## 约束

单文件 ≤300 行；队列状态必须可观测、不得静默丢任务；B1 不新增源码。
