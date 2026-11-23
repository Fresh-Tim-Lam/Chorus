# src/daemon/http/decisions/ — 决策写路由拆分

## 职责

承载 decision 写路由的细分实现：pending PATCH 内容修正、resolved 未落地 amend 更正与 metrics 投递。

## 边界

不定义新的协议字段、不读写 renderer；只做请求解析/代理到 DecisionStore 与事件投递，主分派仍在 `decision-routes.ts`。

## 依赖

`api-http.ts`（body 读取）、contracts/decision（校验）、`decisions/decision-store.ts`（写入）、`metrics/event-log.ts`（事件）。

## 设计取舍

从 `src/daemon/http/` 拆出子文件夹，避免直接源码数增长触发 G3 棘轮；amend 与 PATCH 保持独立端点与语义。

## 约束

单文件 ≤300 行；写操作 draining 503、actor=user、错误码原样透传；amend 成功才登记 `decision.amended`。

## 文件

- `decision-update-route.ts`：PATCH /api/decisions/:id（task-247）。
- `decision-amend-dispatch.ts`：amend 主路由分派 + EventLog 注入。
