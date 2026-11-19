# src/daemon/lifecycle/

> **状态**：B1 脚手架（task-96）；当前只有 README。B4 迁入 control/spawn/startup/recovery/drain/config/paths。

## 职责

daemon 进程生命周期、配置/路径、启动恢复与 graceful drain。

## 边界

不做 HTTP 业务、不解析决策/任务数据；`src/daemon/main.ts` 入口保持根目录。

## 依赖

Node 进程/文件系统、daemon 事件日志；不依赖 desktop。

## 设计取舍

生命周期与数据面分离，入口 main 继续只做组合；B4 保持 dist 入口路径不变。

## 约束

不得在 workspace 外写状态；drain 不丢 running 任务；supervisor 脚本路径不变；B4 纯移动。
