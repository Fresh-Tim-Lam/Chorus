# docs/requirements/ — 需求路由规则、场景分类与评测

> **状态**：v0 草案（2026-11-19，slow-leader 起草，**待 Lead 批准**）；P0 手动路由阶段使用，不是运行时能力。
> **用途**：把 0018 的“快/慢 leader + 消息通道 + 需求分类”落成可执行规则：**场景表**（12 类，带真实消息证据）、**分流规则**（C0–C4 if/then）、**评测方法**（误分类/返工/往返/达成/延迟，当前无基线）、**决策链接**（只链 `todo/decisions.md`）。以及 2026-11-19 的 3 条真实消息路由演练。
> **目标读者**：Lead（规则批准与执行）、todo-curator（原话证据/抄录）、所有执行者（知道消息该走哪条通道）、slow-leader（规则起草与月度复盘）。
> **关联**：[`../design/0018-fast-slow-leadership-and-requirement-triage.md`](../design/0018-fast-slow-leadership-and-requirement-triage.md)（设计来源）、[`../../todo/plan.md`](../../todo/plan.md) D45–D47（工作项）、[`../chronicle/README.md`](../chronicle/README.md)（原话唯一档案）、[`../../todo/decisions.md`](../../todo/decisions.md)（裁决唯一索引）、[`../slow-leader/README.md`](../slow-leader/README.md)（本目录维护者）、[`../../AGENTS.md`](../../AGENTS.md)。

## 职责

1. **场景分类**：把用户消息归入 12 类场景（[`scenarios.md`](scenarios.md)），每类给判据、真实例子、通道、owner、产出；
2. **分流规则**：可执行的 if/then（[`triage-rules.md`](triage-rules.md)），定义 C0–C4 通道、R2 强制确认、模糊先确认、长文转 C3、口令直通、未知回退；
3. **评测方法**：定义误分类率/返工率/确认往返/需求达成率/延迟（[`evaluation.md`](evaluation.md)），规定手工抽样与“无基线不得宣称改善”；
4. **决策链接**：只维护指向 `todo/decisions.md` 的裁决索引（[`decisions.md`](decisions.md)），不复制长文；
5. **演练证据**：用真实用户消息做路由演练，记录分类/通道/实际结果/误判/缺口（[`drill-2026-11-19.md`](drill-2026-11-19.md)）；
6. **人面输出检查单**：面向用户的人话沟通检查单 H1–H10（[`human-communication.md`](human-communication.md)，依据 0019），供快 leader 在输出前自检；
7. **辩证反馈检查单**：触发辩证后对用户的 D1–D6 反馈格式（[`dialectical-feedback.md`](dialectical-feedback.md)，依据 0021），含复述、反方、建议、拍板项。

## 边界

- **不替代** `todo/plan.md`（计划）、`todo/requests.md`（需求处理视角）、`docs/chronicle/`（用户原话）、`todo/decisions.md`（裁决）、`docs/design/`（设计论证）；本目录只回答“这条消息怎么分类、走哪条通道、谁接、怎么评测”；
- **不是** Chorus 运行时实现：P0 规则由 Lead 人工执行；任何“已自动分类/自动路由”的说法必须先有代码与证据；
- **不写**用户原话全文（只存 `chronicle:<ID>` 指针 + ≤1 句必要摘录）、不写密钥/个人信息、不做个人绩效评价；
- **不改** `AGENTS.md`、`todo/`、`src/`、`tests/`、品牌/工具；规则变更由 slow-leader 起草、Lead 批准后生效；
- 不把未验证的规则写成 `active`：每条规则必须有 ≥1 条真实消息证据（`scenarios.md` 的证据等级）。

## 依赖

| 输入 | 用途 | 权限 |
|---|---|---|
| `docs/chronicle/user-words.md` | 真实原话 + 时间戳 + 条目 ID（证据等级 E1） | 只读 |
| `todo/requests.md` | 需求处理视角与历史原话摘录（证据等级 E2，无精确时间） | 只读 |
| `todo/plan.md`、`todo/decisions.md` | 工作项与裁决（规则落地与决策链接） | 只读 |
| 共享任务板 / `team/dispatch-log.jsonl` | 消息 → 任务 → 实际结果的证据 | 只读 |
| `docs/design/0018-*.md` | 设计依据（场景表/决策表来源） | 只读 |
| Lead | 规则批准、P0 人工执行、SLA 决策 | 审批 |

**输出消费者**：Lead（执行）、todo-curator（证据/抄录 SLA）、各 owner（知道自己何时被直通）、slow-leader（月度复盘与更新）。

## 设计取舍

1. **先规则后模型**：当前消息量小、样本少，用 if/then + 人工判断比训练分类器可靠；规则可审计、可回退，LLM 只做“疑难兜底”候选（未启用）。
2. **规则必须带证据**：没有真实消息支撑的规则只能 `candidate`；防止拍脑袋规则变成检查项（AGENTS L10）。
3. **评测先定义、后采集**：当前无 baseline，先把指标定义和抽样方法写清，避免以后“补一个漂亮数字”。
4. **通道按“是否经过 LLM/是否可直通”分，而不是按角色分**：C0 机械、C1 结构化、C2 轻量判断、C3 深分析、C4 用户确认；同一 owner 可出现在多个通道。
5. **12 类场景覆盖“常见 + 兜底”**：开放世界下不追求一次覆盖；`unknown` 走 C4（安全默认）比猜错便宜。
6. **与 chronicle 严格分工**：原话只在 chronicle；本目录引用 ID，不复制原文，防止多处漂移。

## 约束（必须执行）

1. **规则状态**：每条规则/场景标 `candidate`（有设计无真实样本）/`active`（≥1 条真实消息证据 + Lead 已知）/`deprecated`（被取代或误判率高）；P0 默认 `candidate`，Lead 实际使用后可升 `active`；
2. **证据等级**：E1 = chronicle 逐字条目（含时间戳/turn）；E2 = requests/文档/任务板记录（可能无精确时间）；E0 = 无真实样本——E0 规则不得用于生产判断，只作兜底；
3. **无基线**：评测数字以“样本观察”呈现，不得写成“改善/有效”；样本 < 20 不做统计结论；
4. **不排名个人**：指标分析单元是消息/任务/通道，不是成员；
5. **原话不复制**：只写 `chronicle:<ID>` 或 `(turn, timestamp)` + 摘要；
6. **批准与同步**：规则 `active` 需 Lead 批准；目录变更同步 `docs/README.md`（Lead/文档 owner 执行，本目录不越权）；不 commit。

## 索引

| 文件 | 内容 | 状态 |
|---|---|---|
| [`scenarios.md`](scenarios.md) | 12 类场景 + 判据 + 真实例子 + 通道/owner/产出 + 证据等级 | v0 草案 |
| [`triage-rules.md`](triage-rules.md) | C0–C4 定义 + T01–T10 可执行 if/then + 优先级/兜底 | v0 草案 |
| [`evaluation.md`](evaluation.md) | 六个指标定义（含保真缺口率）+ 无基线声明 + 手工抽样方法 + 自动化门槛 | v0 草案 |
| [`decisions.md`](decisions.md) | 需求相关裁决 → `todo/decisions.md` 链接 | v0 草案 |
| [`drill-2026-11-19.md`](drill-2026-11-19.md) | 3 条真实用户消息路由演练（分类/通道/结果/误判/缺口） | 已完成（样本） |
| [`human-communication.md`](human-communication.md) | 面向用户的 H1–H10 人话输出检查单 + 30 秒自检 + 3 组短示例 + 例外 | v0 草案 |
| [`context-recovery.md`](context-recovery.md) | 上下文遗忘时：先承认、查 chronicle/overview/决策/任务证据、四段式回答、找不到就问；§3.1 含本地兜底/慢 leader 指引（0020） | v0（2026-11-19） |
| [`dialectical-feedback.md`](dialectical-feedback.md) | 触发辩证后的用户面 D1–D7 检查单（含“不同意见/谁反对/是否已解决”字段）+ 30 秒自检 + 2 组短示例（key 安全含下游异议 / 快慢 leader 过度设计） | v0 草案 |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-19 | 初始化目录与五段语料；场景表/分流规则/评测方法/决策链接 + 3 条真实消息演练（slow-leader，task-48，待 Lead 批准）。 |
| 2026-11-19 | 新增 `human-communication.md`（人话输出检查单，依据 0019）；索引补登（slow-leader，task-49，待 Lead 批准）。 |
| 2026-11-19 | `context-recovery.md` 增加 §3.1 本地兜底/慢 leader 指引（链接 0020）；索引说明补 0020（slow-leader，task-51）。 |
| 2026-11-19 | 新增 `dialectical-feedback.md`（触发辩证后的用户面检查单，依据 0021）（slow-leader，task-53，待 Lead 批准）。 |
| 2026-11-19 | `dialectical-feedback.md` 增补 D7 异议字段与下游异议示例/例外（依据 0021 三层挑战）（slow-leader，task-54）。 |
