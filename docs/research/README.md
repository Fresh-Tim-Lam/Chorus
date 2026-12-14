# docs/research/ — 开源调研

> **用途**：外部开源项目的机制、术语与实现方案调研；结论必须区分官方能力、扩展 API、内部实现与 Chorus 映射建议。
> **目标读者**：用户、Lead、design-lead、dev-implementer、team-architect、product-architect。
> **关联文档**：[`../README.md`](../README.md)（文档总索引）、[`../conventions/docs-management.md`](../conventions/docs-management.md)（文档管理）、[`vscode-layout-dnd/report.md`](vscode-layout-dnd/report.md)（首个调研报告）。
> **状态**：生效中（2026-11-21）。

## 子目录

| 目录 | 职责 | 入口 |
|---|---|---|
| `vscode-layout-dnd/` | VS Code 布局拖拽/停靠术语、源码机制与 Chorus 实现方案映射 | [`vscode-layout-dnd/README.md`](vscode-layout-dnd/README.md) |
| `agent-framework/` | DSH harness 与 Chorus 的 team/personal agent framework 概念对照、可编辑 MVP 建模选项 | [`agent-framework/README.md`](agent-framework/README.md) |
| `relic/` | Relic 论文资料卡：组织级持久协议与多智能体协作能力 | [`relic/README.md`](relic/README.md) |

## 边界

- 只调研与记录，不改 `src/`、设计权威文档或 AGENTS；
- 结论必须带可解析的官方/源码链接，区分事实与推断；
- 推荐方案必须写清与 Chorus 现行契约的冲突和待用户拍板点。

## 变更记录

| 日期 | 变更 | 作者 |
|---|---|---|
| 2026-11-21 | 建立 research 子目录并登记 VS Code 布局拖拽调研 | open-source-researcher / Lead |
| 2026-12-14 | 登记 Relic 论文资料卡与原图证据；二次抓取补充 GitHub API / README / agent-readable 资料入口与许可冲突 | Lead |
