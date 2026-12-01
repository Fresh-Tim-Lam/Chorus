# src/desktop/daemon/

> **状态**：B5 已迁入（task-100）。

## 职责

Shell 侧 daemon 客户端会话：启动/看护/重连/关壳探测（目标语义）。

## 边界

不实现 daemon 服务端/HTTP（归 daemon/http）；不放 app 生命周期。

## 依赖

daemon/lifecycle 控制 API；Electron 窗口接口注入；不反向被 daemon import。

## 设计取舍

客户端与服务端分离，保持 desktop→daemon 单向；B5 纯移动。

## 约束

关壳不杀 daemon；失败可见不静默；B5 纯移动。

## 文件

- `daemon-session.ts`：DesktopAppOptions/startDesktopDaemon/createDaemonWatchdog
- `protocol/README.md`：D-302 包 2 通信层（ProtocolDefinition / Channel / meta channel / D-305 工具粒度；message-only，control BLOCKED）
