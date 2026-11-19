# src/daemon/http/

> **状态**：B1 脚手架（task-96）；当前只有 README。B4 迁入 HTTP 路由/server。

## 职责

daemon HTTP 传输层：路由、请求校验、响应/错误码与 dev server（B4 从 desktop/dev-server 迁入）。

## 边界

不实现持久化 store/调度/生命周期；不依赖 Electron；不内联业务规则。

## 依赖

daemon/workspace、decisions、annotations、commands 的 store/服务；contracts 的 DTO；Node http。

## 设计取舍

把传输层独立，打破 daemon↔desktop 循环；server.ts 显式接收 workspaceRoot。

## 约束

路由只做协议适配；loopback 安全边界不放松；B4 纯移动 + import 更新。
