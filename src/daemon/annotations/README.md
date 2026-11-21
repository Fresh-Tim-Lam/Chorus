# src/daemon/annotations/

> **状态**：B4 dev 批注（task-99）+ UI-48 复现轨迹（task-148）+ **task-157 append-only 轨迹 tombstone / 级联软删批注**；dev only。

## 职责

- dev 批注追加存储、revision 与 last-write-wins 恢复；
- dev 复现轨迹追加存储：`.chorus/dev-traces.jsonl`（schema `chorus/dev-trace/v1`），每行一条完整 trace，含序号/时间戳/点击目标/主区状态快照；
- 轨迹删除：追加 `chorus/dev-trace-tombstone/v1` 记录并按 traceId 级联给关联批注追加 `status=deleted` 修订；读取时过滤 tombstone/已删批注；
- 可选 `traceId`/`stepId` 关联批注；旧 `chorus/dev-annotation/v1` 记录保持兼容（字段可缺省）。

## 边界

- 不放 UI/脚本注入；非 dev 不可用；不硬删历史；
- 不做轨迹编辑；轨迹删除只用 append-only tombstone，不物理改写历史；
- 轨迹只存 selector/testid/短文本/页面 identity 和 activeSide；不存输入值、文件内容、渲染 DOM 或敏感输入；
- trace 是 append-only，重试同一 id 由客户端 outbox 去重；tombstoned id 拒绝再次创建。

## 依赖

tasks board-lock、runtime/dispatch/jsonl、Node 内建。

## 设计取舍

- 批注与轨迹分文件、分 lock：批注 last-write-wins，轨迹只追加，二者互不阻塞；
- 轨迹在用户停止时作为一个完整记录写入，不存每步单独行，便于按 trace 列表/步骤时间线读取；
- 删除先写批注软删修订再写轨迹 tombstone；读取过滤二者，刷新不会复活；保留原始 trace 字节以便审计；
- 坏行只计数跳过；单 trace ≤500 步、目标文本 ≤80 字符；API 只暴露 white-list 字段。

## 约束

- 批注/轨迹内容不执行；GET 只读、POST 创建、DELETE 轨迹（tombstone）；不写产品状态；
- 行数/长度/步数有上限；lock 串行化跨进程写；不记录密码或输入 value。

## 文件

- `dev-annotation-store.ts`：批注 append-only 存储；
- `dev-trace-store.ts`：轨迹 append-only 存储；
- 路由在 [`../http/dev-routes.ts`](../http/dev-routes.ts)。
