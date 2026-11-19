# src/runtime/session/

> **状态**：B1 脚手架（task-96）；当前只有 README。B3 迁入 DSH 会话适配。

## 职责

DSH runtime/lead session 连接、环境与错误适配；会话生命周期与消息边界。

## 边界

不做命令队列/持久化/HTTP 路由；不直接 import daemon；不替 daemon 做决策存储。

## 依赖

contracts；runtime/dispatch 的结果类型；宿主 DSH（通过 runtime 适配层）。

## 设计取舍

会话调用与派发/队列分离，便于替换 runtime 宿主；代价是跨层类型需走 contracts。

## 约束

单文件 ≤300 行；不泄漏宿主凭据；会话错误必须可观察；B3 仅纯移动。
