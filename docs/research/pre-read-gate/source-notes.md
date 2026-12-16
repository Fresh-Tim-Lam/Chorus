# source-notes — Pre-Read Gate 调研证据清单

> **用途**：逐条列出本次调研实际读取并核验的来源，并标注"官方 / 实现 / 推断"三级，供研讨时核对、避免把推断当现状。
> **目标读者**：Lead（验收链接）、研讨参与者（查原文）、后续调研者。
> **关联文档**：[`README.md`](README.md)、[`report.md`](report.md)。
> **状态**：核验于 2026-11-21；除特别标注外均 `web_fetch` HTTP 200。

## 1. 一手官方文档（官方）

| # | 来源 | URL | 本次要点 |
|---|---|---|---|
| D1 | Anthropic：Equipping agents with Agent Skills | https://www.anthropic.com/research/equipping-agents-for-the-real-world-with-agent-skills | 三层渐进披露（name/description 常驻 → SKILL.md 正文 → 捆绑文件）；代码可执行而不进上下文；"start with evaluation"；第三方 skill 需审计 |
| D2 | Claude Code：Extend Claude with skills | https://code.claude.com/docs/en/skills.md | 正文只在被用时加载；description 每轮进上下文；`disable-model-invocation` / `skillOverrides`；定时触发的 skill 前置条件；MCP prompts 只作明文；eval 用开/关 + 新会话对照；压缩后正文重注入上限 5000/skill、25000 总计，保留文件开头 |
| D3 | Claude Code：How Claude remembers your project | https://code.claude.com/docs/en/memory.md | "not enforced configuration" → PreToolUse hook；CLAUDE.md vs auto memory 表；加载顺序；`@import` 展开不省 context；MEMORY.md 200 行/25KB 上限与超限丢弃；frontmatter `type`/`modified`；path-scoped rules；`InstructionsLoaded` hook；`/context all`；root CLAUDE.md 压缩后从磁盘重注入 |
| D4 | Claude Code：Explore the context window | https://code.claude.com/docs/en/context-window.md | "What survives compaction" 表；skill descriptions 重建；重读最多 5 个最近修改文件；hook 注入的内容会被摘要；SessionStart(compact) hooks 补注入；path-scoped/nested 规则会被摘要掉 |
| D5 | agents.md 官方站 | https://agents.md/ | "README for agents"；嵌套 AGENTS.md 最近者优先；用户显式提示覆盖一切；无必填字段；60k+ 项目；Linux Foundation AAIF 管理 |
| D6 | MCP 2025-06-18 Resources | https://modelcontextprotocol.io/specification/2025-06-18/server/resources | 资源由 URI 唯一标识；"application-driven"；协议不规定交互模型；列出 `list_changed` / `subscriptions` 等能力 |
| D7 | MCP 2025-06-18 Prompts | https://modelcontextprotocol.io/specification/2025-06-18/server/prompts | "user-controlled"，用户显式选择；协议不规定交互模型；`prompts/get` 与参数 |
| D8 | OpenAI：Memory in ChatGPT | https://help.openai.com/en/articles/8590148-memory-in-chatgpt | custom instructions vs memory；summary "may omit"；Sources "may not show every factor"；saved memory 与 chat 分开存储/删除；project-only memory；删除传播 30 天 |
| D9 | Anthropic：How we built our multi-agent research system | https://www.anthropic.com/research/multi-agent-research-system | 计划写入 Memory 防 200K 截断；子 agent 输出落文件系统 + 轻量引用；长程摘要进外部记忆；约 20 条真实 query 起评；LLM judge rubric；按 end-state 评估；effort scaling 规则 |
| D10 | Claude Code：Run prompts on a schedule | https://code.claude.com/docs/en/scheduled-tasks.md | cron 5 字段；会话级；7 天过期；抖动；turn 间触发、无补火；≤50 任务；定时触发 skill 的 model-invocable 前置条件；MCP prompts 只作明文；Channels 事件推送；`/goal` 条件驱动 |

> D6/D7 页面正文因 `web_fetch` 截断只取到 User Interaction Model 与能力声明；报告只使用**已取到的原文**，未对未读到的订阅细节下结论。

## 2. 本仓库/会话内可见实现（实现）

| # | 证据 | 位置 | 要点 |
|---|---|---|---|
| I1 | Chorus L0 可靠性原则 | [`AGENTS.md`](../../../AGENTS.md) §0 | "每一条规则都必须对应一个机器检查项、工具拒绝或明确的人工核验动作；靠『记住』的规则遵守率是随机的" |
| I2 | Chorus 四层记忆 | [`docs/design/0020-layered-memory-and-slow-leader-guidance.md`](../../design/0020-layered-memory-and-slow-leader-guidance.md) | L1 热上下文 / L2 指针记忆 / L3 慢 leader 摘要 / L4 权威档案；索引冗余而非内容冗余；条目含 `source_type/status_label/last_verified_at/ttl_days/verified_by`；L2/L3 不能替代 L4 |
| I3 | Chorus 记忆卡免责 | [`AGENTS.md`](../../../AGENTS.md) §6 | 注入记忆带"先验证再采信"；权威段带证据、失败路径、推翻的假设 |
| I4 | Chorus M5 实验纪律 | [`AGENTS.md`](../../../AGENTS.md) §7.8 | 一次一个变量、预注册、固定窗口、样本不足保持现状；kill switch `mechanisms.policy_update.state: off` / `apply_mode: suggest` |
| I5 | AOCI overview 工具契约 | 本会话 `mcp__aoci__aoci_overview` 接口 | 分块链 `continuation_required` + `next_cursor`；`host_delivery_confirmation`（body_sha256/bytes/end_marker）；`model_cognition_attestation/v1` 绑定 index_sha256/entry_sequence_sha256/entry_count + challenge_answers；`cognition-state/v2` 区分 delivery_verified / model_cognition_usable / strict_attestation_verified / governance_aligned / current_system_cognition_reliable；明文禁止挑战期读 Memory/源码/Spec 旁路补答；首次失败阻断 Root/Meta 决策 |
| I6 | Chorus 文件夹 README 五段语料 | [`docs/conventions/directory-organization.md`](../../conventions/directory-organization.md) | 职责/边界/依赖/设计取舍/约束；索引锚点在文件夹而非行号 |
| I7 | DSH 调度能力 | 本会话 `schedule_create` / `schedule_list` 工具 | 支持 after_seconds/every_seconds/daily/weekly/cron/at；重复提醒按最新一次缺失投递——节律唤醒的现有宿主支持 |

## 3. 推断（推断，需研讨验证）

| # | 推断 | 依据 | 风险 |
|---|---|---|---|
| P1 | "写进 AGENTS.md"不等于 pre-read gate | D3 + D5 + I1：官方明说非强制，Chorus 自己也要求机器检查 | 若被当成保证，会产生假安全感 |
| P2 | gate 应是 typed event + precondition + 四值动作（`inject/require_ack/block/record`） | D3/D4/D10 的事件模型 | 动作取值太粗可能覆盖不了"需人工确认"场景 |
| P3 | 规范层必须常驻或压缩重注入，path-scoped 只放非关键细则 | D4 明确 path-scoped 压缩后丢失 | 细则漏读可能导致局部违规 |
| P4 | 记忆条目必须带 type/verified_at/TTL/authority 才可作为依据 | D3 + D8 + I2 | 增加写入成本；旧记忆卡需补字段 |
| P5 | E1/E2 适合作为首批实验臂，E6 列 P2 | D2/D9 的 eval 方法 + I4 的单变量纪律 | 样本量不足时结论不稳，需预注册 |

## 4. 未核验 / 刻意不下结论

- `agentskills.io/specification`：2026-11-21 多次 `web_fetch` 瞬时失败（`fetch failed`）；三层渐进披露改用 D1 官方研究博客作一手证据，**未引用该规范站的具体条款**。
- Agent Skills 官方文档 `docs.anthropic.com` 会重定向到 `platform.claude.com`，后者又重定向到 `www.anthropic.com`；本报告只引用最终成功读取的 URL。
- MCP 2025-06-18 的 `resources/subscribe` 消息细节、AOCI 的治理实现代码：均未在本次读取范围内，报告未据此下结论。
- 其它 agent memory 产品（mem0、Letta/MemGPT 等）：未逐一核验，报告仅以 ChatGPT/Claude Code 两家一手资料作交叉样本；不声称覆盖全行业。

## 5. 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-21 | v0.1 | 初稿：10 条一手文档 + 7 条实现证据 + 5 条推断 + 未核验清单 | open-source-researcher |
