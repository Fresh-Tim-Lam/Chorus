# src/daemon/supervisor/

> **状态**：B4 已迁入（task-99）；脚本仍在 scripts/，只更新 dist import。

## 职责

supervisor 控制逻辑：状态/锁/退避/计划停止/委托停止。

## 边界

不实现 daemon 数据面；不依赖 desktop/renderer；CLI 行为不变。

## 依赖

`.chorus/daemon/` 状态与 Node 内建；daemon/lifecycle 控制 API。

## 设计取舍

控制逻辑模块化，脚本薄；dist 路径 `dist/daemon/supervisor/supervisor-control.js`。

## 约束

单实例锁/计划停止不回归；日志不写 key；B4 纯移动。

## 文件

- `supervisor-control.ts`（← 原 daemon/supervisor-control.ts）
