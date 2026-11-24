# src/contracts/dev-events/ — 研发事件契约

> **用途**：定义 Chorus 开发过程事件的最小 schema 与校验口径，供静态报告的“开发过程”视图读取 `dev-events.jsonl`。事件只描述“谁在何时做了什么”，不是验收结论。
> **目标读者**：Lead、dev-implementer、dev-reviewer、报告实现者、审计者。
> **关联文档**：[`../../../AGENTS.md`](../../../AGENTS.md) §3/§6、[`../../report/README.md`](../../report/README.md)、[`../../metrics/event-log.ts`](../../metrics/event-log.ts)。

## 职责

- `protocol.ts`：事件 kind 白名单、字段名、schema 版本与长度边界；
- `validation.ts`：纯校验、未知 kind 标记、密钥脱敏，不做文件 IO；
- 报告层负责读取可选文件并展示 unknown/invalid 计数，不把未知 kind 当合法事件。

## 边界

- 不写事件、不改任务板、不改正式 evidence；
- 不记录正文、密钥、token、完整命令输出；
- 不发网络请求，不加载外部资源；
- schema 不是验收结论，只是过程可核对性。

## 依赖

- 上游：开发动作由 CLI / agent / 人工流程产生，但本契约不绑定写入方；
- 下游：`src/report/dev-view.ts` 渲染时间线。

## 设计取舍

- 未知 kind 标 `unknown` 而非静默合法：报告可见跳过数量；
- 非法字段 fail closed：坏行不进入合法时间线；
- reason/evidence 只存短文本且渲染前脱敏：兼顾可核对与安全。

## 约束

- 每个文件 ≤300 行；
- 所有外部文本在 HTML 渲染处转义；
- 无 dev-events 文件时报告显示空态，不报错。
