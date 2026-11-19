# src/runtime/slice/

> **状态**：B3 已迁入（task-98）。

## 职责

单 worker 切片编排、切片事件、fast/slow leader 与 worker 提示词。

## 边界

不做会话传输/命令持久化/HTTP/UI；不 import daemon。

## 依赖

session（DshRuntime）、contracts（CommandRecord）、dispatch（执行结果）；提示词不得含 secret。

## 设计取舍

按“切片编排”聚合，避免 runtime 根平铺；B3 纯移动，导出名不变。

## 约束

单文件 ≤300 行；切片状态可见；不伪造阶段完成。

## 文件

- `runtime-slice.ts` / `slice-events.ts` / `fast-leader.ts` / `slow-leader.ts` / `worker-prompt.ts`（← 原 runtime/ 根）
