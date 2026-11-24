# src/report/dev/ — 开发过程视图

> **用途**：读取可选 `dev-events.jsonl`，把研发事件渲染成静态报告中的“开发过程”时间线；它是过程核对视图，不是验收结论。
> **目标读者**：Lead、dev-implementer、dev-reviewer、审计者。
> **关联文档**：[`../README.md`](../README.md)、[`../../../contracts/dev-events/README.md`](../../../contracts/dev-events/README.md)。

## 职责

- `dev-view.ts`：读取、校验、过滤、转义和渲染开发过程事件；
- 提供 `renderDevSection()` 供 `html.ts` 以单行拼接到报告中，守住父文件行数棘轮；
- 未知 / 非法事件只报计数，不进入合法时间线。

## 边界

- 不写 run 数据、不写事件日志、不改正式 evidence；
- 不记录密钥、token、正文全文；
- 无网络请求、无外部资源、无动态脚本加载。

## 依赖

- 上游：`src/contracts/dev-events` 的 schema / 校验 / 脱敏；
- 下游：`src/report/html.ts` 单文件报告。

## 设计取舍

- 事件 timeline 用表格 + 浏览器端过滤器，先保证可核对；
- 大文件与坏行 fail closed，报告可见跳过数量；
- 样式用 inline style，避免在 `html.ts` 增加行数。

## 约束

- 文件 ≤300 行；
- 所有外部文本 HTML 转义并二次脱敏；
- 无 dev-events 文件时显示空态。
