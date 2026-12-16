# docs/research/pre-read-gate/ — Pre-Read Gate 与必读内容设计 prior art（task-166）

> **用途**：为"pre-read gate 的必读内容设计与触发时机"研讨提供开源/工业 prior art；回答规范如何保证必读且不被摘要、索引与全文本如何分层、记忆与规范的可信度边界、触发事件怎么建模、哪些适合做实验臂。
> **目标读者**：用户（拍板）、Lead（排期/实验设计）、design-lead 与 todo-curator（研讨输入）、slow-leader（架构/记忆层）、dev-implementer（后续实现）。
> **关联文档**：[`report.md`](report.md)（主报告，含机制对比表与方案 A/B/C）、[`source-notes.md`](source-notes.md)（逐条 URL 与官方/实现/推断分级）、[`../../design/0020-layered-memory-and-slow-leader-guidance.md`](../../design/0020-layered-memory-and-slow-leader-guidance.md)（Chorus 四层记忆现状）、[`../../../AGENTS.md`](../../../AGENTS.md)（§0 机器可检查原则、§7 M5 策略更新机制）。
> **状态**：调研完成（2026-11-21，task-166）；只读调研，不改 `src/`、不改设计文档、不 commit；结论为**建议**，研讨与用户拍板前不等于决定。

## 职责

本目录只承载一件事：把"Agent 在行动前必须读到某些内容、且压缩后不能丢"这个需求，拆成**业界有名字的机制与可验证的实现模式**，并给出 Chorus 可选择的 A/B/C 路线与实验臂。具体交付：① 术语与 prior art 地图（Agent Skills 渐进披露、CLAUDE.md/AGENTS.md、ChatGPT Memory、MCP resources/prompts、上下文压缩重注入、scheduled/cron、多 agent 结果回传）；② 五个核心问题的逐条回答；③ 机制对比表与证据分级；④ 对 Chorus 的方案与风险、实验臂设计。

## 边界

**不做实现**：不改 `src/`、不改 `docs/design/`、`docs/working/`、`AGENTS.md`，不 commit；所有方案只是研讨输入。
**不做裁决**：不替用户决定 gate 强度，不替 design-lead 改状态机，不替指标官定义指标口径；候选臂必须走实验预注册。
**不夸大保证**：明确区分"文档写明的行为"（官方）、"本仓库实际工具/代码已有的行为"（实现）、"基于 prior art 的推断"（推断）；**"写进 AGENTS.md"本身不构成强制**，这是本次调研最重要的边界。
**不覆盖相邻主题**：RAG 检索算法细节、模型训练、权限系统、MCP 安全审计细节只在结论层引用，不展开。

## 依赖

**上游**：用户原话（task-166 描述）、Anthropic Agent Skills 官方研究与 Claude Code 文档、agents.md 官方站、OpenAI Help Center、MCP 2025-06-18 规范，以及本工作区内的 AOCI 工具契约与 Chorus 记忆/契约文档。
**下游**：pre-read gate 研讨结论、Lead 的实验预注册与任务拆解、design-lead 的触发事件状态机、指标官的度量口径、todo-curator 的原话与决策留痕。
**横洋**：本目录未改 `docs/README.md` 等父级索引（如需登记由 Lead 统一处理）；`node scripts/check-layout.mjs` 在任务收尾时通过。

## 设计取舍

- **按"保证强度"而不是按"技术名词"组织报告**：先回答"什么能真的保证必读"（工具/宿主重注入 + 硬门禁 + 审计），再讲"什么只是提示"（规范文本、摘要、记忆）。这样避免把 AGENTS.md 当成 gate。
- **证据三分级**：`[官方]` 一手文档原文、`[实现]` 本会话可见工具契约/仓库代码、`[推断]` 由 prior art 推导的方案；每个结论标注级别，避免把推断写成现状。
- **优先 Claude Code 文档作为主证据**：它同时覆盖渐进披露、压缩重注入、hooks 强制、路径触发、cron 节律、eval 方法，是与 Chorus 场景最接近的一手资料；其它来源用于交叉验证与补齐边界。
- **方案按侵入性排序**：A 只做磁盘权威 + 重注入 + 审计（shadow/measure），B 加分层与触发事件表，C 做跨 agent/协议级门禁；P0 推荐 A，明确不做 C。

## 约束

- 写域仅 `docs/research/pre-read-gate/`；引用写"文件夹/文件"，不写长期行号指针（AGENTS §0.5 L12）。
- 所有外部 URL 必须可解析，2026-11-21 用 `web_fetch` 实测；`agentskills.io/specification` 当日多次瞬时失败，故渐进披露的一手证据改用 Anthropic 官方研究博客（已实测 200），并在 source-notes 中如实标注。
- 不把实验臂写成"已具备"：Chorus M5 默认 off、`apply_mode: suggest`，任何 active 化须先预注册 + 基线。
- 不伪造共识：单一调研角色产出，未经独立评审；结论级别为"建议"。

## 本目录内容

| 文件 | 说明 |
|---|---|
| [`README.md`](README.md) | 本页：五段语料 + 目录索引 + 一句话结论 |
| [`report.md`](report.md) | 主报告：术语、五问五答、机制对比表、方案 A/B/C、实验臂与风险 |
| [`source-notes.md`](source-notes.md) | 证据清单：URL、官方/实现/推断分级、未核验项 |

## 一句话结论

业界一致结论是**"必读"不能靠写在规范里保证**：规范只是上下文（CLAUDE.md 明确"not enforced configuration"，ChatGPT 摘要明确"may omit"）；真正能保证的是**宿主在关键事件（会话启动、压缩后、文件匹配、工具调用前）从权威源重新注入，并用 hook/attestation 做硬门禁与审计**；索引/全文分层靠"元数据常驻、正文按需、附件再按需"，可信度靠"来源类型 + 时间戳/TTL + 可否机器核验 + 冲突优先级"。

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-21 | v0.1 | 初稿：10 篇一手来源 + 五问五答 + 对比表 + A/B/C + 实验臂 | open-source-researcher |
