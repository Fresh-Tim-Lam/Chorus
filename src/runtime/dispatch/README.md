# src/runtime/dispatch/

> **状态**：B1 脚手架（task-96）；当前只有 README。B3 迁入 dispatcher/results/command-store。

## 职责

命令派发、结果记录与命令持久化；连接 runtime 队列与 command 生命周期。

## 边界

不做 HTTP 入队入口（daemon/commands/http）、不做 decision 协议校验、不渲染 UI。

## 依赖

contracts（命令/结果 DTO）、runtime/queue；持久化路径由 workspace 提供。

## 设计取舍

dispatch 与 queue 分文件夹：派发/结果语义与排队/背压语义可独立演进；B3 保持文件名与导出。

## 约束

单文件 ≤300 行；派发失败可见、不伪造 completed；B3 只移动，不改行为。
