# src/contracts/

> **状态**：B2 已迁入跨模块 DTO/协议/纯校验（task-97）；B3+ 继续消费，不再放业务实现。

## 职责

跨模块 DTO、协议形状、错误码与纯校验函数；只表达契约，不承载业务编排。

## 边界

不读文件/环境/网络，不持久化，不依赖 daemon/runtime/tasks 等实现；不放 store、路由、调度或 CLI 逻辑。

## 依赖

上游：不依赖任何 Chorus 模块（只允许标准库纯类型/函数）；下游：daemon、runtime、desktop 等模块可单向依赖 contracts。

## 设计取舍

用纯数据/纯函数集中共享契约，换取 runtime↔daemon 循环解除；代价是 contracts 必须保持无状态、可序列化。

## 约束

直接源码 ≤6 个（L12 G3）；单文件 ≤300 行；只放 DTO/协议/校验，不塞业务；不存 secret；旧路径不默认 shim。

## 文件

- [`daemon-api.ts`](daemon-api.ts)：daemon 只读视图/API 传输 DTO 与 schema 常量（← `daemon/types.ts`）。
- [`decision/README.md`](decision/README.md)：decision 协议与纯校验。

## 子文件夹

- [`decision/README.md`](decision/README.md)

- [pre-read/README.md](pre-read/README.md): ProtocolSummaryRef schema/validation + stale decision (A1).
- [`dev-events/README.md`](dev-events/README.md)：研发事件 schema/校验（dev.task / dev.commit / dev.review / dev.context）。
