# src/runtime/decision/

> **状态**：B1 脚手架（task-96）；当前只有 README。B3 迁入 decision-client。

## 职责

agent 侧 decision client：请求/等待/解析决策引用，不执行审批动作。

## 边界

不实现 decision store/路由/长轮询服务端；不内联 UI 审批。

## 依赖

contracts/decision（协议/校验）；daemon 的只读决策 HTTP（通过注入 client，不在 runtime 直接依赖 daemon 实现）。

## 设计取舍

client 与 contracts 分离：协议纯校验上移后，runtime 不再 import daemon validation。

## 约束

单文件 ≤300 行；超时/取消不伪造批准；B3 只移动。
