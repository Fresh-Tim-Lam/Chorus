# src/daemon/supervisor/

> **状态**：B1 脚手架（task-96）；当前只有 README。B4 迁入 supervisor-control。

## 职责

supervisor 控制逻辑：状态/锁/退避/计划停止/委托停止；脚本仍在 scripts/。

## 边界

不实现 daemon 数据面；不依赖 desktop/renderer；脚本入口路径保持不变。

## 依赖

workspace 的 `.chorus/daemon/` 状态与 Node 内建；daemon/lifecycle 的控制 API。

## 设计取舍

控制逻辑模块化，脚本保持极薄；B4 纯移动。

## 约束

单实例锁/计划停止不回归；日志不写 key；B4 纯移动。
