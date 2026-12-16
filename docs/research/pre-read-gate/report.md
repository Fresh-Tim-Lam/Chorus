# Pre-Read Gate 与必读内容设计：prior art 调研报告

> **用途**：为"必读内容设计/触发时机"研讨提供可核对的业界机制；把用户提到的 skill、索引导读、agent 记忆库、协议/规范、节律唤醒、记忆压缩、Agent 间通信逐项映射到已有实践，并给出 Chorus 的 A/B/C 路线与实验臂建议。
> **目标读者**：用户（拍板）、Lead（实验设计/排期）、design-lead、slow-leader、指标官、todo-curator、dev-implementer。
> **关联文档**：[`README.md`](README.md)（五段语料）、[`source-notes.md`](source-notes.md)（URL 与证据分级）、[`../../design/0020-layered-memory-and-slow-leader-guidance.md`](../../design/0020-layered-memory-and-slow-leader-guidance.md)（Chorus 四层记忆）、[`../../../AGENTS.md`](../../../AGENTS.md)（§0 机器可检查、§7.8 M5 策略更新）。
> **状态**：调研完成 2026-11-21（task-166）；只读产出；结论为**建议**，不是决定。证据标记：`[官方]` 一手文档原文、`[实现]` 本会话可见工具契约或仓库代码、`[推断]` 基于 prior art 的方案推导。

---

## 0. 一页结论（10 条）

1. **规范文本本身不保证必读**。`[官方]` Claude Code 明说 "Claude treats CLAUDE.md files and auto memory as context. They aren't enforced configuration. To block an action regardless of what Claude decides, use a PreToolUse hook instead."（[Memory 文档](https://code.claude.com/docs/en/memory.md)）
2. **ChatGPT 的摘要层也明确是有损的**。`[官方]` "The memory summary is a high-level view and does not necessarily include every detail or source that Memory can reference."；"Sources may not show every factor that shaped a response."（[OpenAI Memory FAQ](https://help.openai.com/en/articles/8590148-memory-in-chatgpt)）
3. **真正"压缩后不丢"靠从权威源重注入，不靠摘要**。`[官方]` Claude Code 的 compaction 表：project-root CLAUDE.md 与 auto memory "Re-injected from disk"；SessionStart hook 匹配 `compact` 源时会被执行并注入输出；path-scoped rules 与 nested CLAUDE.md 只是 on-demand 重载，会被摘要掉。（[Context window](https://code.claude.com/docs/en/context-window.md)）
4. **协议层不负责强制读取**。`[官方]` MCP resources 是 "application-driven"、prompts 是 "user-controlled"，且两份规范都写 "the protocol itself does not mandate any specific user interaction model"。（[Resources](https://modelcontextprotocol.io/specification/2025-06-18/server/resources) / [Prompts](https://modelcontextprotocol.io/specification/2025-06-18/server/prompts)）→ gate 必须在宿主/harness 层。
5. **渐进披露有标准三层**。`[官方]` ① `name/description` 元数据启动时常驻；② 命中才读 `SKILL.md` 正文；③ 再按需读捆绑文件；代码可直接执行而不进上下文。（[Anthropic Agent Skills 研究](https://www.anthropic.com/research/equipping-agents-for-the-real-world-with-agent-skills)）
6. **记忆索引有硬上限且只存索引**。`[官方]` `MEMORY.md` 启动只加载前 200 行或 25KB，其余 topic 文件按需读；超限写入成功但下次加载尾部被丢弃。（[Claude Code Memory](https://code.claude.com/docs/en/memory.md)）
7. **可信度 = 来源类型 + 时间戳/TTL + 可机器核验 + 冲突优先级**。`[官方]` auto memory 用 frontmatter `type`（user/feedback/project/reference）与 `modified` 时间戳，且跳过可从代码推导或 CLAUDE.md 已有的内容；`[实现]` Chorus 0020 的指针条目含 `source_type/status_label/last_verified_at/ttl_days/verified_by`，且 L2/L3 不能替代 L4。
8. **触发事件是 typed + precondition + gate + audit，不是"每次全量重读"**。`[官方]` 路径匹配规则在 Read/Write/Edit 命中时加载；PreToolUse/PostToolUse/InstructionsLoaded hooks；cron 任务 7 天过期、抖动、只在 turn 之间触发、无补火；定时触发 skill 还要求该 skill 是 model-invocable。（[Memory](https://code.claude.com/docs/en/memory.md) / [Scheduled tasks](https://code.claude.com/docs/en/scheduled-tasks.md)）
9. **Agent 间通信靠"外部产物 + 轻量引用"而非全文转述**。`[官方]` Anthropic 多 agent 系统把计划写入 Memory 以防 200K 截断，子 agent 结果落文件系统、只回传引用，以避免"传话游戏"损耗。（[Multi-agent research system](https://www.anthropic.com/research/multi-agent-research-system)）
10. **推荐实验臂**：先做**触发时机**与**注入层级**两个单变量臂（shadow/measure，不主动阻断），用约 20 条真实任务做基线对照 + LLM judge + 人工抽检；"协议级跨 agent 门禁"列 P2 不做。[推断]

---

## 1. 术语与 prior art 地图

| 用户提到的词 | 业界对应名 | 一手来源 | 关键性质 |
|---|---|---|---|
| skill | Agent Skill / SKILL.md、progressive disclosure | [Anthropic 研究](https://www.anthropic.com/research/equipping-agents-for-the-real-world-with-agent-skills)、[Claude Code Skills](https://code.claude.com/docs/en/skills.md) | 元数据常驻、正文按需、附件再按需；"技能体不是常驻上下文" |
| 索引导读 | MEMORY.md index、AGENTS.md/README、folder README、AOCI overview | [Claude Code Memory](https://code.claude.com/docs/en/memory.md)、[agents.md](https://agents.md/) | 索引有上限；`@import` 会展开，**不省 context** |
| agent 记忆库 | Auto memory（user/feedback/project/reference）、ChatGPT saved memories | [Claude Code Memory](https://code.claude.com/docs/en/memory.md)、[OpenAI Memory](https://help.openai.com/en/articles/8590148-memory-in-chatgpt) | 模型自写、机器本地；与"用户直接指令"分层 |
| 协议/规范 | AGENTS.md / CLAUDE.md / MANAGED policy；MCP prompts/resources 规范 | [agents.md](https://agents.md/)、[MCP spec](https://modelcontextprotocol.io/specification/2025-06-18) | 约定优先顺序；**协议只定义发现/检索，不强制读取** |
| 节律唤醒 | session-scoped cron / `/loop` / cloud & desktop scheduled tasks | [Claude Code Scheduled tasks](https://code.claude.com/docs/en/scheduled-tasks.md) | 7 天过期、抖动、turn 间触发、无补火；事件推送用 Channels 而非轮询 |
| 记忆压缩 | `/compact`、auto-compact、long-horizon 外部记忆 | [Context window](https://code.claude.com/docs/en/context-window.md)、[Multi-agent](https://www.anthropic.com/research/multi-agent-research-system) | 规范从磁盘重注入；会话摘要有损；插件化 hook 可补注入 |
| Agent 间通信 | orchestrator-worker、subagent 结论回传、artifact + 轻量引用 | [Multi-agent](https://www.anthropic.com/research/multi-agent-research-system) | 结果摘要 + metadata；全文落外部产物 |

---

## 2. 五个核心问题逐条回答

### Q1. 规范/协议类内容如何保证"必读且不被摘要/截断"？

**结论：靠宿主机制，不靠文档措辞。** 分三层：

| 层 | 机制 | 证据 | 保证强度 |
|---|---|---|---|
| 文本层 | 写进 AGENTS.md / CLAUDE.md / 规范 | `[官方]` "README for agents"、约定优先级；"closest AGENTS.md wins; explicit user chat prompts override everything"（[agents.md](https://agents.md/)） | **弱**：只是上下文，不是强制 |
| 注入层 | 启动时加载 + **压缩后从磁盘重注入** | `[官方]` 表 3：root CLAUDE.md / auto memory / plan 从磁盘重注入；skill descriptions 重建；SessionStart(compact) hooks 执行并注入（[Context window](https://code.claude.com/docs/en/context-window.md)） | **中**：保证内容再次进入上下文，不保证模型遵循 |
| 强制层 | hook / 工具拒绝 / attestation | `[官方]` "To block an action regardless of what Claude decides, use a PreToolUse hook instead"（[Memory](https://code.claude.com/docs/en/memory.md)）；`[实现]` Chorus AGENTS §0 "每一条规则都必须对应一个机器检查项、工具拒绝或明确的人工核验动作"；`[实现]` AOCI `aoci_overview` 用 host_delivery_confirmation + model_cognition_attestation 绑定 index_sha256/entry_sequence_sha256/entry_count，首次失败会阻断 Root/Meta 决策 | **强**：行为层可拒绝/阻断 |

**补充边界**：
- `[官方]` 截断策略是"保留文件开头"，所以 Anthropic 建议把最重要指令放在 `SKILL.md` 顶部；skill body 重注入上限 5000 tokens/skill、25000 总计，最旧的先丢。（[Context window](https://code.claude.com/docs/en/context-window.md)）
- `[官方]` path-scoped rules 与 nested CLAUDE.md 压缩后会被摘要掉；"If a rule must persist across compaction, drop the `paths:` frontmatter or move it to the project-root CLAUDE.md."（同上）→ **规范层与按需层的边界必须在设计时就定死**。
- `[官方]` 可观测性：`InstructionsLoaded` hook 记录"哪些文件、何时、为何加载"；`/context all` 列出 Memory files。（[Memory](https://code.claude.com/docs/en/memory.md)）
- `[官方]` MCP 不提供强制：resources "application-driven"、prompts "user-controlled"，协议不规定交互模型。→ 若用 MCP 承载规范，gate 仍需宿主实现。

### Q2. 索引导读与全文如何分层？

`[推断]` 业界收敛出同一套**三层/四层**模式：

```
L0 元数据（常驻）      skill name/description；工具名；契约标题
   ↓ 命中才加载
L1 索引（常驻或限额）  MEMORY.md 前 200 行/25KB；folder README 五段语料；AOCI overview
   ↓ 按指针加载
L2 正文（按需）        SKILL.md body；topic memory 文件；全文文档
   ↓ 必要时执行
L3 外部产物/代码       bundled scripts、artifact、L4 权威档案
```

- `[官方]` Skills 三层：元数据 → SKILL.md 正文 → 捆绑文件；"the amount of context that can be bundled into a skill is effectively unbounded"。（[Anthropic 研究](https://www.anthropic.com/research/equipping-agents-for-the-real-world-with-agent-skills)）
- `[官方]` Memory 两层：`MEMORY.md` 索引 + 每记忆一个 topic 文件，topic 文件启动时不加载。（[Memory](https://code.claude.com/docs/en/memory.md)）
- `[官方]` **反模式**：`@path` import 会把文件展开进上下文，"don't reduce its context cost"；拆文件不等于分层，必须按需加载。（同上）
- `[官方]` Agent 间：子 agent 把工作写入外部产物，只把轻量引用回传给协调者，避免"传话游戏"。（[Multi-agent](https://www.anthropic.com/research/multi-agent-research-system)）
- `[实现]` Chorus 0020：L2 指针记忆（warm cache）只存"主题→权威源指针 + 状态标签 + 核验时间 + TTL"，明令"内容级冗余不允许；索引级冗余必要"。（[0020](../../design/0020-layered-memory-and-slow-leader-guidance.md)）

### Q3. 记忆卡/知识库与规范层如何区分可信度？

| 维度 | 规范层 | 摘要/索引层 | 记忆层 | 证据 |
|---|---|---|---|---|
| 来源 | 人写、组织下发、版本控制 | 模型/系统从权威源生成 | 模型从交互中推导 | `[官方]` ChatGPT 区分 "custom instructions"（用户直接指令）与 "Memory"（跨会话推导） |
| 是否保证完整 | 文本完整但遵循不保证 | `[官方]` 明确 "may omit" | `[官方]` "does not retain every detail" | [OpenAI Memory](https://help.openai.com/en/articles/8590148-memory-in-chatgpt) |
| 可撤销/可审计 | 版本控制 + 审计日志 | `[官方]` Sources 可能不显示所有因素 | `[官方]` saved memory 与 chat 分开存储/删除；删除有 30 天传播期 | 同上 |
| 类型/时效标记 | 规则编号 + 生效状态 | `[实现]` `last_verified_at`/`ttl_days` | `[官方]` frontmatter `type` + `modified` | [Claude Code Memory](https://code.claude.com/docs/en/memory.md)、[0020](../../design/0020-layered-memory-and-slow-leader-guidance.md) |
| 冲突优先级 | `[官方]` 最近 AGENTS.md 胜；用户显式提示覆盖一切 | 摘要冲突以 L4 为准 `[实现]` | 冲突时"keep consistent"，否则模型可能任选 | [agents.md](https://agents.md/)、[0020](../../design/0020-layered-memory-and-slow-leader-guidance.md) |

`[推断]` 对 Chorus 的可操作规则：**规范层可强制但不可信为事实源，L4 权威档案是事实源，记忆层只能导航**；每条注入内容必须带 `source_type + verified_at + ttl + authority`，且"先验证再采信"要写进载体本身（Chorus 记忆卡已有此免责声明）。

### Q4. 触发事件在业界怎么建模？

`[官方]` 可归纳为七类事件，每类都有明确的 precondition 与 gate 动作：

| 事件 | 触发条件 | gate/动作 | 来源 |
|---|---|---|---|
| 会话启动 | launch | 注入 CLAUDE.md / auto memory / skill descriptions / MCP tool names | [Context window](https://code.claude.com/docs/en/context-window.md) |
| 文件匹配 | Read/Write/Edit 命中 `paths:` glob | 按需注入 path-scoped rule / nested CLAUDE.md / nested skill | [Memory](https://code.claude.com/docs/en/memory.md)、[Skills](https://code.claude.com/docs/en/skills.md) |
| 工具生命周期 | 工具调用前/后 | PreToolUse 可阻断；PostToolUse 记录；InstructionsLoaded 可审计 | [Memory](https://code.claude.com/docs/en/memory.md) |
| 压缩 | `/compact` / auto-compact / SessionStart(compact) | 从磁盘重注入规范；重读最多 5 个最近修改文件；skill body 按上限重注入 | [Context window](https://code.claude.com/docs/en/context-window.md) |
| 源变更 | MCP `list_changed`/`updated` + 订阅；skill 文件 live change detection | 刷新列表/重读；外部导入需一次性批准 | [MCP Resources](https://modelcontextprotocol.io/specification/2025-06-18/server/resources)、[Skills](https://code.claude.com/docs/en/skills.md) |
| 节律 | cron 5 字段、`/loop`、cloud/desktop scheduled task | 7 天过期、抖动、低优先级入队、**turn 之间**触发、无补火、每会话 ≤50 | [Scheduled tasks](https://code.claude.com/docs/en/scheduled-tasks.md) |
| Agent 间 / 用户 | subagent 返回；用户显式指令 | 结果摘要 + metadata；skill 必须 model-invocable 才会被定时触发；MCP prompts 只作明文；用户显式提示优先级最高 | [Multi-agent](https://www.anthropic.com/research/multi-agent-research-system)、[Scheduled tasks](https://code.claude.com/docs/en/scheduled-tasks.md)、[agents.md](https://agents.md/) |

`[官方]` 还有两种"非轮询"替代：Channels 把 CI 失败直接推入会话；`/goal` 让会话按条件而非按间隔持续推进。（[Scheduled tasks](https://code.claude.com/docs/en/scheduled-tasks.md)）

`[推断]` 建模建议：`event(kind, source, trigger, preconditions, gate_action, audit_record)`；gate_action 只取 `inject | require_ack | block | record` 四值；默认 `record`，避免误阻断。

### Q5. 哪些适合做实验臂？

`[官方]` Anthropic 的评估方法论可直接借用：先做约 20 条真实任务的基线对照；LLM judge 用 rubric（事实准确性、引用准确性、完整性、来源质量、工具效率）；保留人工评测发现边缘案例；多 agent 系统按 end-state 而非逐步流程评估。（[Multi-agent](https://www.anthropic.com/research/multi-agent-research-system)）

`[官方]` Skills 文档给出"开/关对照"的标准做法：同一批 prompt 在 skill 可用与关闭下各跑一次，且必须用**新会话**避免作者上下文污染。（[Skills](https://code.claude.com/docs/en/skills.md)）

`[实现]` Chorus M5 已有实验纪律：一次一个变量、预注册、固定窗口、样本不足保持现状、每窗口最多 1 次变更；kill switch 是 `mechanisms.policy_update.state: off` 或 `apply_mode: suggest`。（[AGENTS.md](../../../AGENTS.md) §7.8）

**推荐候选臂（全部先 shadow/measure）**：

| 臂 | 单变量 | 对照 | 适合度 | 理由 |
|---|---|---|---|---|
| **E1 注入层级**（推荐先做） | 仅索引 vs 索引+正文 | 同一批任务，新会话 | 高 | 直接对应 progressive disclosure；成本可测、无行为风险 |
| **E2 触发时机**（推荐先做） | 仅启动 vs 启动+压缩重注入 | 含一次强制压缩的任务 | 高 | 直击"压缩后必读不丢"，可观测性强 |
| E3 gate 强度 | record vs require_ack vs block | 违规注入样本 | 中 | block 风险高，必须 shadow 足够久再考虑 |
| E4 可信度标注 | 无标注 vs type+timestamp+TTL | 含过期/冲突记忆的任务 | 中 | 需要先把 0020 字段落到载体 |
| E5 节律 | 无 vs 固定 cron vs 事件/条件触发 | 长任务 | 中低 | 与 M2/M3 状态耦合，窗口长 |
| E6 跨 agent 门禁 | 无 vs attestation | 多成员协作任务 | **低 / P2 不做** | 协议层无强制能力，成本高、易误伤 |

**建议度量**（需在 `docs/experiments/experiment-log.md` 预注册）：必读命中率（触发且内容进入上下文比例）、违规率（未读即行动）、压缩后规范保持率、token 成本、任务成功率、用户干预次数；每个窗口只改一个变量。

---

## 3. 机制对比表（谁解决什么问题）

| 机制 | 解决 | 保证方式 | 代价/失效模式 | 证据级别 |
|---|---|---|---|---|
| Agent Skills 三层 | 上下文成本与按需获取 | 元数据常驻 + 正文/附件按需 | 触发判断错则漏读；第三方 skill 有安全风险 | 官方 |
| CLAUDE.md / AGENTS.md | 稳定的指令位置与优先级 | 约定路径 + 最近者优先 + 用户覆盖 | 不是强制配置；冲突时模型可任选 | 官方 |
| Auto memory index | 跨会话记忆且不膨胀 | 200 行/25KB 上限 + topic 按需 | 超限尾部丢弃；机器本地不共享 | 官方 |
| PreToolUse / InstructionsLoaded hooks | 强制与审计 | 工具层阻断、加载事件可观测 | 需宿主支持；规则要写得可判定 | 官方 |
| Compaction re-injection | 压缩后规范不丢 | 从磁盘重注入 + hook 补注入 | skill body 有上限；path-scoped 会被摘要掉 | 官方 |
| MCP resources/prompts | 外部上下文/模板的发现与读取 | URI + 列表/订阅 + 用户显式选择 | 不规定交互模型、不保证被读 | 官方 |
| cron / loop / Channels / goal | 节律与事件唤醒 | cron + 抖动 + 7 天过期 + turn 间触发 | 无补火；会话关则停；轮询浪费 token | 官方 |
| Subagent artifact + 引用 | 多 agent 上下文隔离与保真 | 全文落外部、回传轻量引用 | 引用失效则找不到；需产物治理 | 官方 |
| ChatGPT Memory / Sources | 记忆可撤销/可解释 | 用户直接指令 vs 推导记忆分层 | 摘要有损；Sources 不保证完整 | 官方 |
| AOCI overview + attestation | 机器可证的"已读且未绕过" | 分块链 + 回执 + 挑战答案绑定 index hash | 首次失败会阻断决策；需配套治理 | 实现 |
| Chorus 0020 四层记忆 | 索引冗余而非内容冗余 | source_type/status/TTL/verified_by；L2/L3 不替代 L4 | P0 人工流程生效，未机器化 | 实现 |

---

## 4. 对 Chorus 的可选方案

> 共同前提：**不写 src、不改 AGENTS.md 与设计文档**（本次调研约束）；以下均为后续研讨/派单输入。

### 方案 A（推荐 P0）：磁盘权威 + 关键事件重注入 + 审计（shadow/measure）

- 契约层：复用 AGENTS §0 的"每条规则对应机器检查项"；规范文件保持唯一事实源，索引只放指针（复用 `docs/fast-leader/pointer-index.md` 与 folder README 五段语料）。
- Gate 层：`[推断]` 在工具调用前做 `record/require_ack`（借鉴 AOCI 的 `host_delivery_confirmation` 与 attestation 思路），**默认不 block**；压缩后从磁盘重注入规范层（借鉴 Claude Code compaction 重注入）。
- 可观测：记录"加载了哪些规范、何时、为何、是否命中"，对应 `InstructionsLoaded` 思路；不额外引入新指标口径，先写事件日志。
- 最小状态：`pre_read_events: [{kind, source, gate_action, verdict, ts}]`，追加不改写；状态默认 `measure`，kill switch 复用配置。
- 风险：① 误判"已读"导致假安全感；② token 成本上升；③ 与现有 AOCI overview 职责重叠。缓解：先 shadow，跑 E1/E2 基线。

### 方案 B（P1）：分层渐进披露 + typed 触发事件表

- 把规范/技能拆成 metadata → index → body 三层；定义 `event(kind, precondition, gate_action, audit)` 表，覆盖启动、文件匹配、压缩、源变更、节律、agent 间六类。
- 命中才加载正文；path-scoped 规则明确"压缩后会丢、需重新触发"。
- 风险：层次多了会出现"到底哪层算权威"的纠纷，必须先定 L4 唯一事实源；实现需 design-lead 评审状态机。

### 方案 C（P2，不做）：协议级跨 agent 门禁

- 设想：MCP-style resource 订阅 + agent 间消息前置条件 + 跨进程 attestation。
- 风险：`[官方]` MCP 不规定交互模型也不保证读取；跨 agent 状态一致性难；成本与误伤高。**明确不做 P0**。

---

## 5. 待研讨/拍板点

| # | 问题 | 默认建议 |
|---|---|---|
| Q1 | gate 强度起点：record / require_ack / block？ | record 或 require_ack；block 需 shadow 达标后再议 |
| Q2 | 先做哪个实验臂？ | E1（注入层级）+ E2（压缩重注入），单变量、各约 20 任务基线 |
| Q3 | 规范层是否允许 path-scoped（可能压缩后丢）？ | 核心规范必须常驻/压缩重注入；path-scoped 只放非关键细则 |
| Q4 | 记忆层是否必须带 type/verified_at/TTL？ | 是；未标注的记忆卡不得作为事实依据 |
| Q5 | 是否引入节律唤醒？ | P0 不引入；先做事件/条件触发，cron 列 P1 |

---

## 6. 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-21 | v0.1 | 初稿：10 条结论 + 五问五答 + 对比表 + A/B/C + 6 个实验臂 | open-source-researcher |
