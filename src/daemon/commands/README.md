# src/daemon/commands/

> **状态**：B1 脚手架（task-96）；当前只有 README。B4 迁入 runtime-messages；command-store 按 B3 归 runtime。

## 职责

runtime 入队入口/命令请求适配（目标语义），连接 HTTP message 与 runtime queue。

## 边界

不实现命令持久化 store（B3 归 runtime/dispatch）、不做 HTTP 路由、不 UI。

## 依赖

contracts（命令 DTO）、runtime/dispatch/queue、daemon/http。

## 设计取舍

入口与持久化分离，避免 daemon 持有 runtime 内部 store；B4 纯移动。

## 约束

不伪造排队/完成；输入校验长度与 loopback 语义保持；B4 纯移动。
