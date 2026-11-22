# docs/chronicle/ — 用户原话时间戳档案

> **用途**：按真实时间戳、逐字留痕用户原话的**唯一档案**；为人与 Agent 提供“用户到底在什么时候说了什么”的可复核原始记录。入口：[`user-words.md`](user-words.md)（正文档案）。
> **目标读者**：用户、Lead、todo-curator（维护者）、后续接手的成员、需要回溯需求来源的评审/研究者。
> **关联**：[`../working/README.md`](../working/README.md)（想法索引）、[`../conventions/lexicon.md`](../conventions/lexicon.md)（术语）、[`../../todo/requests.md`](../../todo/requests.md)（需求处理视角）、[`../../todo/decisions.md`](../../todo/decisions.md)（裁决）。

## 职责

- 记录**用户原话**：正文、时间、来源（turn id / 渠道）、必要的上下文字段；
- 提供**可检索的时间轴**：按 ISO 8601 时间戳排序，可按日期/标签/来源定位；
- 作为 `todo/requests.md` 的**原始回放层**：requests 记“收到什么、怎么处理”，chronicle 只记“原话与时间”；
- 维护者：todo-curator（接收 Lead 投递后抄录）；Lead/慢 leader 只读；其他成员只读。

## 边界

- **不替代** `todo/requests.md`（需求处理与解读）、`todo/decisions.md`（裁决）、`docs/working/`（未定想法）；
- **只记录用户原话**：不写自己的解读、不合并多条原话、不总结成替代段落；摘要只放 `summary:` 字段，且不得替换原文；
- **不改写、不删除**：错字/标点/连续空格一律原样保留（含 `进todo:`、`单agent`、多余空格等）；
- **不写密钥/个人隐私**：涉及 key/token/凭据的内容只允许做**标记式脱敏**（见约束），并标注 `redaction: true`；
- 不写代码、不改 AGENTS/决策/工具；不记录非用户发言（Lead/Agent 的话不进本档案，摘要字段除外）。

## 依赖

- **输入**：Lead 在每次用户消息后投递（原话 + turn id + Asia/Shanghai 时间戳）；补充来源可核实时，从 `todo/requests.md` 回填；
- **输出**：本目录 `user-words.md`；`docs/working/ideas.md` 与本 README 变更记录同步索引；
- **无自动管道**：当前靠 Lead 转交 + 人工抄录（缺口见 §“自动投递缺口”），不得声称已自动采集。

## 设计取舍

1. **为什么固定时间戳（Asia/Shanghai + ISO 8601）**：用户与团队在同一时区工作；带 `+08:00` 偏移的 ISO 8601 无歧义、可排序、可机器解析（`2026-11-19T09:11:03+08:00`）。不用“今天/刚才”等相对时间，不转 UTC（避免与用户对话时间错位）。
2. **为什么原文与摘要分离**：摘要是人读导航，原话是证据。混写会让摘要逐渐冒充原话（“摘要漂移”）。因此原话放 `verbatim` 代码块（保留空格/标点），摘要单独字段。
3. **为什么 append-only**：原话是事实记录，不可编辑；发现记录错误时用新条目 + `supersedes`，保留旧条目可追溯。
4. **如何防重复**：以 `(turn, timestamp)` 作为幂等键；同一键不重复追加入口；只允许追加“更正条目”。
5. **为什么不直接塞进 requests.md**：requests 混有处理动作与解读，且按会话组织；chronicle 要的是可排序时间轴与纯原文，两者职责不同。

## 约束（必须执行）

1. **append-only**：新条目追加在 `user-words.md` 末尾（按时间排序）；不修改已入库原文；
2. **逐字保真**：原话放 ` ```text ` 代码块；不修错字、不补标点、不删空格；换行也保留；
3. **时间戳**：格式 `YYYY-MM-DDTHH:MM:SS+08:00`；无法核实精确时刻时写 `timestamp: unknown`，可写 `date_known` 与 `timestamp_source`，**禁止伪造**；
4. **来源必填**：`source:`（渠道/角色）与 `turn:`（轮次 id，未知写 unknown）；回填条目注明“回填来源”（如 `todo/requests.md` 节）；
5. **脱敏例外**：唯一允许的改动是把密钥/token 替换为 `[REDACTED:<type>]`，并在字段写 `redaction: true` 与原因；不打印、不复制 key；
6. **同 turn 幂等**：同一 `(turn, timestamp)` 只记一次；重复投递只核对不改写；
7. **会话记录核对注意**：DSH 会话转写可能把连续空格显示为 `·`(U+00B7)；核对 `verbatim_sha256` 前须先把 `·` 还原为半角空格，再哈希（不要直接把显示编码当原话）；
8. **索引同步**：新增条目后更新本 README “索引”与 `docs/working/ideas.md`（或工作笔记）；不得让索引落后；
9. **占位例外**：未拿到逐字文本时可写 `status: awaiting-verbatim` 占位块；文本到达后**替换占位块为正式条目**并在变更记录注明（占位块不是原话，替换不违反 append-only）。

## 条目格式

````markdown
## 2026-11-19T09:11:03+08:00 · <短标签>
- timestamp: 2026-11-19T09:11:03+08:00
- timezone: Asia/Shanghai
- source: user
- turn: 40
- status: verbatim
- verbatim_sha256: <sha256 of 原文 text 块，可选但建议对重要条目填写>
> 原文（逐字，含空格/标点）：
```text
<用户原话，逐字>
```
- summary: <一句话摘要，仅导航，不替代原文>
- tags: [<tag>, ...]
- evidence: [<指向 requests/task/dispatch 的引用>]
````

`timestamp: unknown` 时：标题写 `## timestamp: unknown · <date_known> · <短标签>`，字段加 `date_known` 与 `timestamp_source`。

## 索引

| 条目 | 时间 | 标签 | 状态 |
|---|---|---|---|
| U-20261118-01 单 agent skill 沉淀 + 日志 | unknown（date_known 2026-11-18） | skills, worklog | 回填 |
| U-20261119-01 软件工程知识团队 | unknown（date_known 2026-11-19） | requirements, team | 回填 |
| U-20261119-02 团队架构可视化 + AOCI | unknown（date_known 2026-11-19） | visualization, aoci | 回填 |
| [`U-20261119-03`](user-words.md) turn 40 | `2026-11-19T09:11:03+08:00` | leadership, requirements | **逐字**（`verbatim_sha256` 已记） |
| [`U-20261119-04`](user-words.md) turn 42 | unknown（date_known 2026-11-19；observed `09:47:26.831`） | human-communication, skill | **逐字**（`verbatim_sha256` 已记） |
| [`U-20261119-05`](user-words.md) turn 44 | unknown（date_known 2026-11-19；observed `10:00:08.897`） | memory, fast/slow-leader, architecture | **逐字**（`verbatim_sha256` 已记） |
| [`U-20261121-01`](user-words.md) 当前用户回合 | unknown（date_known 2026-11-21） | agent-protocol, pre-read, requirements | **逐字**（`verbatim_sha256` 已记） |
| [`U-20261122-01`](user-words.md) turn 219 | unknown（date_known 2026-11-22；observed `09:17:02.553`） | memoria, aoci, agent-reading, experiment | **逐字**（`verbatim_sha256` 已记） |
| [`U-20261122-02`](user-words.md) 当前用户回合 | unknown（date_known 2026-11-22） | agpl, license, memoria, risk-acceptance | **逐字**（`verbatim_sha256` 已记；决策 D-107） |

## 与 requests.md 的分工

| 问题 | 看 chronicle | 看 requests.md |
|---|---|---|
| 用户原话是什么？ | ✅ 逐字 | ✅（也逐字，但按需求主题组织） |
| 用户什么时候说的？ | ✅ 时间戳 | ❌ 通常只有日期 |
| 收到后怎么处理、谁负责？ | ❌（只记 `context` 摘要） | ✅ 处理动作 |
| 最终裁决是什么？ | ❌ | 部分（更完整在 decisions） |

## 自动投递缺口（当前事实）

- 目前**没有自动采集**：Lead 需在每个用户消息后把 `原话 + turn id + 时间戳` 投递给 todo-curator；
- 缺口：投递延迟/遗漏无人告警；turn id 与时间戳依赖 Lead 提供；历史条目（2026-11-18 及更早）多数只能回填到日期，精确时刻不可考；
- 改进方向（另立任务，不在本次范围）：任务完成后自动追加（类似 0013 P1 的 worklog 骨架）、dispatch-log 中的 message 行关联 turn id、缺失投递的日检对账。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-19 | 初始化目录与档案规则；建立 `user-words.md`（3 条回填 + turn 40 占位）（todo-curator，task-47）。 |
| 2026-11-19 | 补录 U-20261119-03（turn 40 用户原话，source=`turn 40 / user via lead`，时间 `2026-11-19T09:11:03+08:00`），替换占位块；记录 `verbatim_sha256`（todo-curator，task-47）。 |
| 2026-11-19 | 追加 U-20261119-04（人-agent 沟通规范/快 leader 人话输出；`timestamp: unknown`、`date_known=2026-11-19`，会话记录事件时间仅作证据；turn 42 由父会话核实；记录 `verbatim_sha256`）（todo-curator，task-50）。 |
| 2026-11-19 | 追加 U-20261119-05（多层记忆兜底/慢 leader 指引设计输入；`timestamp: unknown`、`date_known=2026-11-19`，会话事件时间仅作证据；turn 44 由父会话核实；记录 `verbatim_sha256`）（todo-curator，task-52）。 |
| 2026-11-21 | 追加 U-20261121-01（协议/规范类型与必读触发原话存档；`timestamp: unknown`、`date_known=2026-11-21`；tags agent-protocol/pre-read/requirements；记录 `verbatim_sha256`）（todo-curator，task-169）。 |
| 2026-11-22 | 追加 U-20261122-01（Memoria 知识点索引 × AOCI，纳入 todo 待实验；`timestamp: unknown`、`date_known=2026-11-22`，会话事件时间仅作证据；turn 219 由父会话核实；记录 `verbatim_sha256`；归档以用户原始消息为准，注明 Lead 投递 8 处空格差异）（todo-curator，task-199）。 |
| 2026-11-22 | 追加 U-20261122-02（Memoria 阅读栈 AGPL/许可风险由用户承担；`timestamp: unknown`、`date_known=2026-11-22`；tags agpl/license/memoria/risk-acceptance；记录 `verbatim_sha256`；对应决策 D-107、`preview-and-citation.md` §1、BKL-01）（todo-curator，task-206）。 |
