# shell/decisions/events/ — 拍板生命周期事件出口

> **用途**：集中构造并发出 `chorus:decision-resolved/edited/amended` 事件，保证 payload 形状只有一个事实源。
> **目标读者**：DecisionPage、review ack、sidebar 与事件消费者维护者。
> **关联文档**：[`../README.md`](../README.md)、[`../../../../../../todo/decisions.md`](../../../../../../todo/decisions.md) D-156、`scripts/check-shared-navigation.mjs` NAV4。
> **状态**：已实现；禁止业务代码直接手拼 decision CustomEvent。

## 职责

- 提供 `emitDecisionResolved` / `emitDecisionEdited` / `emitDecisionAmended`；
- 统一 detail 字段、reason、revision 与 `requiresReexecution`。

## 边界

只负责事件构造与发出；不负责业务状态推进、不落盘、不调用后端。

## 依赖

浏览器 `window.dispatchEvent` / `CustomEvent`；调用方提供 workspace、decision、before/next。

## 设计取舍

放在 `events/` 子目录既守 `decisions/` 直接源码上限，也让“事件 payload 形状”成为可审查模块。旧的散落 `window.dispatchEvent` 由 NAV4 机器拒绝。

## 约束

新增 decision 生命周期事件必须在本目录新增 emit 函数并同步测试，不得在页面点击处理器里直接构造。
