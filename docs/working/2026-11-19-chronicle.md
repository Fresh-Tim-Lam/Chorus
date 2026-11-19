# 2026-11-19 工作笔记：用户原话时间戳档案（chronicle）

> **状态**：`decision-candidate`（机制已按 Lead 裁决建立，`docs/chronicle/` 已落盘；turn 40 原话已补录并记录 `verbatim_sha256`）
> **来源**：Lead 裁决 2026-11-19（task-47）：高频“用户原话抄录/留痕”由 todo-curator 承担；turn 40 时间戳 `2026-11-19T09:11:03+08:00`，source=`turn 40 / user via lead`（原话由 Lead 于 2026-11-19 投递）。
> **关联**：[`chronicle/README.md`](../chronicle/README.md)、[`chronicle/user-words.md`](../chronicle/user-words.md)、[`todo/requests.md`](../../todo/requests.md)、[`plan.md`](../../todo/plan.md)。

## 1. 背景

用户对话中的原话散落在 `todo/requests.md`（按需求主题组织、通常只有日期）与会话上下文中，缺少“什么时候、逐字说了什么”的时间轴档案。Lead 裁决由 todo-curator 承担高频抄录/留痕，并建立 append-only 档案。

## 2. 已落盘机制

- 目录：[`docs/chronicle/`](../chronicle/README.md)（五段式 README：职责/边界/依赖/设计取舍/约束 + 条目格式 + 索引 + 自动投递缺口）。
- 档案：`user-words.md`，append-only；条目 = 逐字原文（`text` 代码块）+ `timestamp`/`timezone`/`source`/`turn`/`status` + `summary`（仅导航）+ `tags`/`evidence`。
- 时间策略：Asia/Shanghai + ISO 8601（带 `+08:00`）；无法核实精确时刻写 `timestamp: unknown` + `date_known` + `timestamp_source`，**禁止伪造**。
- 幂等：`(turn, timestamp)` 为键；同 turn 不重复追加；更正用新条目 + `supersedes`。
- 脱敏：仅允许把 key/token 替换为 `[REDACTED:<type>]` 并标 `redaction: true`；其余逐字。
- 已回填 3 条（timestamp=unknown）：skill/日志（2026-11-18）、SE 知识团队（2026-11-19）、可视化 + AOCI（2026-11-19），来源均为 `todo/requests.md` 对应节。
- 已补录 1 条逐字（turn 40，`2026-11-19T09:11:03+08:00`，source=`turn 40 / user via lead`）：快慢 leader 分工/抄录通道/需求分析判决；原文块与 summary 分离。
- 逐字校验：`verbatim_sha256=82936192b809fef3759d2b1be9ba09d630f056c0781877ecdd28cf149d3ee6b4`；已与 DSH 会话记录交叉核对（记录中连续空格以 `·`(U+00B7) 显示，还原半角空格后与 Lead 投递逐字一致）。

## 3. 缺口（待办）

1. **自动投递未实现**：Lead 需手动投递 `原话+turn id+时间戳`；无遗漏告警/对账（turn 40 已完成人工投递）。
2. **历史精确时刻不可考**：2026-11-18 及更早只能回填日期。
3. **索引同步**：`docs/README.md` 尚未登记 `docs/chronicle/`（不在我的写域，需 Lead/docs-curator 补）。
4. **与 requests.md 的边界**：requests 仍按主题记录、可能先于 chronicle；需 Lead 投递时同时给两处，避免长期偏差。

## 4. 后续可做（另立任务）

- 在任务完成/用户消息事件上自动追加 chronicle 条目（与 0013 P1 的 worklog 骨架同源思路）；
- 用 `team/dispatch-log.jsonl` 的 message 行关联 turn id，做“用户消息 → Lead 投递 → chronicle”核对；
- 每日对账：缺失投递告警；时间戳来源固定为 Asia/Shanghai。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-19 | 初始化工作笔记：chronicle 机制、回填 3 条、turn 40 待补与自动投递缺口（todo-curator，task-47）。 |
| 2026-11-19 | 补录 turn 40 用户原话（`2026-11-19T09:11:03+08:00`，source=`turn 40 / user via lead`）并记 `verbatim_sha256`；同步 README 索引与变更记录（todo-curator，task-47）。 |
