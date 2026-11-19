# src/runtime/queue/

> **状态**：B3：队列实现归 `dispatch/runtime-queue.ts`；本目录保留语义索引，不单独放实现（B1 脚手架兼容）。

## 职责

runtime 队列的语义边界：排队、背压、队列事件（实现见 dispatch/）。

## 边界

不单独放源码；不制造第二套队列；不依赖 daemon。

## 依赖

见 `dispatch/runtime-queue.ts` 与 contracts。

## 设计取舍

审计目标树把 queue 归 dispatch；保留本 README 只避免 B1 目录突然消失，B5/P1 可清理。

## 约束

本目录无源码；不得新增重复队列实现。

## 文件

- 实现：[`../dispatch/runtime-queue.ts`](../dispatch/runtime-queue.ts)
