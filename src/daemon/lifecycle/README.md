# src/daemon/lifecycle/

> **状态**：B4 已迁入（task-99）。

## 职责

daemon 进程生命周期、配置/路径、启动恢复与 graceful drain。

## 边界

不做 HTTP 业务、不解析决策/任务数据；`src/daemon/main.ts` 入口保持根目录。

## 依赖

Node 进程/文件系统、daemon 事件日志；runtime 结果读取；不依赖 desktop。

## 设计取舍

生命周期与数据面分离，main 只做组合；dist 入口路径不变。

## 约束

不写 workspace 外状态；drain 不丢 running 任务；B4 纯移动。

## 文件

- `daemon-control.ts` / `daemon-spawn.ts` / `daemon-startup.ts` / `daemon-recovery.ts`
- `drain.ts` / `drain-state.ts`
- [`build/`](build/README.md)：daemon 代码指纹，识别健康但陈旧的进程（D-167）
- `app-paths.ts` / `daemon-config.ts`
