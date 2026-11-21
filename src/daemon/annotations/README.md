# src/daemon/annotations/

> **状态**：B4 dev 批注（task-99）+ UI-48 复现轨迹（task-148）；dev only。

## 职责

- dev 批注追加存储、revision 与 last-write-wins 恢复；
- dev 复现轨迹追加存储：`.chorus/dev-traces.jsonl`（schema `chorus/dev-trace/v1`），每行一条完整 trace，含序号/时间戳/点击目标/主区状态快照；
- 可选 `traceId`/`stepId` 关联批注；旧 `chorus/dev-annotation/v1` 记录保持兼容（字段可缺省）。

## 边界

- 不放 HTTP 路由/UI/脚本注入；非 dev 不可用；不硬删历史；
- 轨迹只存 selector/testid/短文本/页面 identity 和 activeSide；不存输入值、文件内容、渲染 DOM 或敏感输入；
- 不做轨迹编辑/删除；trace 是 append-only，重试同一 id 由客户端 outbox 去重。

## 依赖

tasks board-lock、runtime/dispatch/jsonl、Node 内建。

## 设计取舍

- 批注与轨迹分文件、分 lock：批注 last-write-wins，轨迹只追加，二者互不阻塞；
- 轨迹在用户停止时作为一个完整记录写入，不存每步单独行，便于按 trace 列表/步骤时间线读取；
- 坏行只计数跳过；单 trace ≤500 步、目标文本 ≤80 字符；API 只暴露 white-list 字段。

## 约束

- 批注/轨迹内容不执行；只读 GET、POST 创建；不写产品状态；
- 行数/长度/步数有上限；lock 串行化跨进程写；不记录密码或输入 value。

## 文件

- `dev-annotation-store.ts`：批注 append-only 存储；
- `dev-trace-store.ts`：轨迹 append-only 存储；
- 路由在 [`../http/dev-routes.ts`](../http/dev-routes.ts)。
