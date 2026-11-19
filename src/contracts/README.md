# src/contracts/

> **状态**：B1 脚手架（task-96）；当前只含 README，未迁入源码。B2 开始迁入跨模块契约。

## 职责

跨模块 DTO、协议形状、错误码与纯校验函数；只表达契约，不承载业务编排。

## 边界

不读文件/环境/网络，不持久化，不依赖 daemon/runtime/desktop；不放 store、路由、调度或 CLI 逻辑。

## 依赖

上游：仅 Node 内建类型；下游：daemon、runtime、desktop 等模块可单向依赖 contracts。

## 设计取舍

用纯数据/纯函数集中共享契约，换取 runtime↔daemon 循环解除；代价是 contracts 必须保持无状态、可序列化。

## 约束

直接源码 ≤6 个（L12 G3）；单文件 ≤300 行；B2 只迁 DTO/协议/校验，不塞业务；不存 secret。

## 子文件夹

- [`decision/README.md`](decision/README.md)
