# docs/research/memoria-cdp/ — Memoria CDP/剧本经验只读调研（task-212）

> **用途**：学习 Memoria 工作区里成熟的 CDP 使用经验、真机 harness、渲染保真签名与交互剧本设计，找出"相关 agent 上下文"（谁做过、证据在哪、结论如何被推翻/采纳），并明确哪些可复用于 Chorus EXP-002 B4；本目录**只读调研**，不改 src/设计/AGENTS、不 commit。
> **目标读者**：Lead（EXP-002 排期/验收）、dev-implementer（B1/B4 实现）、dev-reviewer（独立测量）、slow-leader、用户。
> **关联**：[`report.md`](report.md)（主报告）、[`../../../docs/experiments/exp-002-memoria-preview-protocol.md`](../../../docs/experiments/exp-002-memoria-preview-protocol.md)（EXP-002 实验协议）、[`../../../docs/experiments/experiment-log.md`](../../../docs/experiments/experiment-log.md)（EXP-002 预注册）、[`../../../AGENTS.md`](../../../AGENTS.md)（§0.5 L11 工作区边界：`.refs/memoria` 只读）。
> **状态**：调研完成（2026-11-22，task-212）；结论为**建议**，未改任何 Memoria 文件；所有证据为**只读观察**，未经独立复跑。

## 职责

本目录承载一件事：把 Memoria 已落地的 CDP/保真/剧本/反 gaming 经验转成 Chorus EXP-002 可直接采用的清单。具体交付：① harness 架构与命令入口；② 真机与无头的系统性差异及判据；③ 截图/DOM/console/CDP passthrough 的具体用法；④ 保真签名、fixture、剧本与反 gaming 机制；⑤ agent 记忆/验证产物中"谁做过、证据路径、被推翻或采纳"的脉络；⑥ 对 EXP-002 B4 的复用清单与不可照搬项。

## 边界

**只读 `.refs/memoria`**：该目录是**有独立团队的工作区**，按 AGENTS §0.5 L11 只读；不写、不 commit、不改其 AGENTS/设计文档。
**不改 Chorus 代码**：本目录不写 `src/`，不改 `docs/design/`、`docs/working/`、`AGENTS.md`，不 commit。
**不替代真机验收**：Memoria 的读数来自其特定机器（Win/WebView2/GPU）；Chorus EXP-002 必须按自己的 env.json 与 C0 基线重测，不得直接引用 Memoria 的数字当 Chorus 结论。
**不下"已具备"结论**：复用项是建议；EXP-002 仍需按协议走 C0 基线冻结、E2 门槛、Lead 亲跑 L5。

## 依赖

**上游**：`.refs/memoria` 下的 `scripts/benchmark/surface/`、`docs/design/render-fidelity-contract.md`、`docs/design/realapp-measurement-protocol.md`、`docs/design/preview-render-pipeline.md`、`docs/reference/agent-guide/04-preview-and-rendering.md`、`docs/todo/13-agent-panel.md`、`team/memory/**`、`artifacts/agent/verify/**`。
**下游**：EXP-002 B1 的测量脚本与 fixture 设计、B4 的 CDP/引用对照、dev-reviewer 的独立复核清单、Lead 的实验结论。
**横洋**：本目录未改父级索引；`node scripts/check-layout.mjs` 在收尾时通过。

## 设计取舍

- **以"可复用的机制"而非"可复制的代码"组织**：Memoria 是 Python/JS + pywebview/WebView2，Chorus 是 TS/ESM + Electron；直接搬脚本会失败，搬的是 CDP 客户端模式、就绪三态、签名分层与反 gaming 纪律。
- **证据三分**：报告标 `[文档]`（Memoria 设计/说明文档）、`[脚本]`（实际读到的实现）、`[痕迹]`（memory card/verify 产物/台账）；不把文档宣称当实测。
- **专门写"被推翻"的脉络**：AG93→AG94→AG97、AG98→AG100、AG103→AG105 是本项目最有价值的经验，比"成功结论"更能防 Chorus 重犯。
- **EXP-002 B4 的"B4"存在多义**：`preview-and-citation.md` 中 B4 既指"结构化 citation + S1a A/B 对照"又在另一表指"窗口化渲染 + 性能对照"，另有 src 模块审计的 B4（daemon 拆分，无关）。本报告按"EXP-002 的 B 臂测量/对照阶段"理解，并在正文显式标注歧义。

## 约束

- 引用写"文件夹/文件"，不写长期行号指针（AGENTS §0.5 L12）；Memoria 侧路径以 `.refs/memoria/` 前缀给出，仅为只读定位。
- 所有被引用路径均在只读调研中实际读取或 grep 命中；未读取的（如 `agentskills` 类外部资料）不在本目录结论中。
- 不把 Memoria 的 `✅·K2`（代码完成、真机验收未闭环）写成"已完成"；不把 harness 读数写成真机读数。
- 单一调研角色产出，未经独立评审；结论级别为"建议"。

## 本目录内容

| 文件 | 说明 |
|---|---|
| [`README.md`](README.md) | 本页：五段语料 + 索引 + 一句话结论 |
| [`report.md`](report.md) | 主报告：harness、真机/无头、CDP 用法、保真/剧本、反 gaming、agent 上下文、EXP-002 B4 复用清单 |

## 一句话结论

Memoria 最有价值的不是某个 CDP 脚本，而是**三道纪律**：真机与无头绝不混跑且 `gpu.webgl` 为凭证、就绪用三态+DOM 事实而禁用固定 sleep/getBBox、任何"字段缺失⇒值恒空⇒判通过"都必须变成 `schema_error` 失败；这些可直接落进 EXP-002 B4，而其窗口化 K4a 的整段回退（AG97）与"代码存在≠真机证据"（K2 分级）则是最重要的反面教材。

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-22 | v0.1 | 初稿：只读取证 + 复用清单 + 被推翻脉络 | open-source-researcher |
