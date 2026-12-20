# 模块 owner 与维护责任

> **用途**：把“单文件只承载最小粒度职责、文件夹承载模块语义”落到具体 owner；每个片区由 owner 维护自己的 README/文件粒度，执行 owner（team-architect）在合并/验收时审计，避免把索引压力集中成单个大索引文件。
> **目标读者**：Lead、所有模块 owner、评审员、后续团队成员。
> **关联**：[`AGENTS.md`](../AGENTS.md) §2.1（角色/写域唯一名册）、[`team/roles/manifest.json`](roles/manifest.json)（机器投影）、[`docs/design/0015-module-ownership-and-index.md`](../docs/design/0015-module-ownership-and-index.md)、[`scripts/check-granularity.mjs`](../scripts/check-granularity.mjs)、[`arch/README.md`](../arch/README.md)。
> **状态**：生效中（核验于 2026-12-20；与 AGENTS §2.1、manifest、`.chorus/workspace.json` 同轮同步）。

## 1. 维护规则

1. **文件**：新增/修改后单文件 ≤300 行（测试 ≤400）；超过时拆成子文件夹或换职责，不允许“再塞一点”。
2. **文件夹**：每个 `src/*` 模块必须有 README；README 说明职责/边界/依赖/设计取舍/约束，是模块的语义锚点。
3. **不做单文件索引**：模块入口由文件夹 README + 代码结构承载；不维护“所有文件/行号”的大索引。需要跨模块查询时用目录 README、Covenant/未来的 AOCI，不把路径清单塞进一个文件。
4. **变更责任**：owner 改自己片区时同步更新该片区 README；跨片区改动先与 owner 对齐；执行 owner（team-architect）在任务 gate 中检查 `pnpm check`（含 granularity）。
5. **审计**：`pnpm check:granularity` 机器检查行数与模块 README；语义是否真最小由 owner 自查 + reviewer 抽查，机器不假装能判断职责。
6. **写域唯一口径**：角色写域以 `AGENTS.md` §2.1 为准；本表是“片区视图”。`carveOuts`（如 `docs/design/` 下的 `brand/`、`src/` 下的 `contracts/` 与 `document/`）归专用 owner，父目录 owner 不得写。

## 2. 片区 owner

| 片区 | 当前 owner | 维护物 | 备注 |
|---|---|---|---|
| `src/`（不含下方 carve-out：`daemon/`、`runtime/`、`desktop/`、`tasks/`、`team/`、`team-bindings/`、`metrics/`、`traces/`、`review/`、`policy/`、`mechanisms/`、`report/`、`benchmarks/`、`cli/`、`config/`、`context/`、`audit/`）、`tests/`（不含 `tests/unit/document/`） | **dev-implementer** | 各模块 README、文件粒度、模块边界 | 当前唯一实现 owner；跨模块重构需执行 owner 建任务；`src/contracts/`、`src/document/`、`tests/unit/document/` 为 carve-out |
| `src/contracts/` | **product-architect** | 契约类型与产品语义契约 | 业务语义 owner；不写实现细节 |
| `src/document/`、`tests/unit/document/`、`docs/architecture/memoria-markdown/` | **markdown-porter** | Markdown 内核、测试、阅读迁移方案 | Memoria 移植专项，写域隔离 |
| `src/desktop/renderer/` | dev-implementer（结构）+ design-lead（视觉规范） | 渲染结构由实现 owner；品牌/颜色/组件规范由设计 owner | 视觉改动需 design-lead 评审，仍由 dev-implementer 落代码 |
| `team/`、`docs/conventions/`、`docs/migration/`、`docs/experiments/`、`arch/`、`.chorus/workspace.json`、`.chorus/metrics.yaml`、`benchmarks/` | **team-architect** | 契约、派发日志、记忆卡、角色目录、架构图示、roster 投影、实验/指标口径 | 组织/契约/执行 owner；`docs/experiments/` 与 `.chorus/metrics.yaml` 当前由执行 owner 代管，待指标/实验角色（如启用）转交 |
| `docs/architecture/team/`、`docs/architecture/concepts/`、`docs/architecture/README.md` | **team-architect** | 团队组织模型、概念体系、architecture 总索引 | `docs/architecture/README.md` 由 team-architect 同步；子目录 owner 提供变更内容 |
| `docs/architecture/overview.md`、`docs/architecture/multi-workspace.md`、`docs/architecture/src-module-layout-audit.md`、`docs/slow-leader/`、`docs/requirements/` | **slow-leader** | 运行态 overview、慢 leader 工作区、需求场景/路由/评测 | 只写事实/提案，不派单、不改 `todo/`；`docs/requirements/` 生效规则仍需用户批准 |
| `docs/architecture/intent/`、`docs/architecture/agent/`、`docs/architecture/skills/`、`docs/design/`（非 brand） | **product-architect** | Intent Contract 业务语义、Agent 运行时语义、Skill 机制、非品牌 ADR | 与 design-lead 的 `docs/design/brand/` 以 carve-out 隔离 |
| `docs/design/brand/` | **design-lead** | 品牌叙事、前端设计体系、视觉规范 | 与 visual-designer 协作；不改 `src/` |
| `artifacts/brand/` | **visual-designer** | 图标/视觉资产 | 产物，不是产品代码；其他 `artifacts/*` 为临时区按任务卡借用 |
| `todo/`、`docs/chronicle/` | **todo-curator** | 计划、决策索引、用户原话时间戳档案（append-only） | 不替用户裁决；不写 `docs/working/` 与 `docs/guides/` |
| `docs/working/`、`docs/guides/`、`docs/README.md`、`docs/prompts/`、`docs/sessions/` | **docs-curator** | 工作笔记、操作指南、docs 总索引、提示词模板、会话摘要 | 只同步索引与文档规范，不创造业务事实；不改其他 owner 正文 |
| `research/`、`docs/research/`、`docs/refs/`、`docs/reference/` | **open-source-researcher** | 论文/外部项目来源地图、开源调研、外部摘录、参考说明 | 调研结论区分事实/推断；不改 `src/` 与设计权威文档 |
| `docs/fast-leader/` | **未启用（提案骨架）** | 快 leader 指针记忆 | 无 active 写者；启用前不得作为事实源，由 team-architect 指派 owner |
| `.chorus/reviews/` | **dev-reviewer** | 独立评审 verdict 与检查单 | 写域隔离；不修改实现文件 |

> **退役/一次性角色**：`frontend-tester`（merged-into dev-reviewer）、`header-art-designer`（merged-into design-lead）、`agent-framework-mentor`（merged-into product-architect）已不在 12 人名册，机器登记见 `team/roles/manifest.json#retiredRoles`；不为它们保留片区 owner。
>
> **新增成员时**：spawn 前必须在本表登记片区与写域，并同步 `AGENTS.md` §2.1 + `team/roles/manifest.json` + `.chorus/workspace.json`；未登记的片区由执行 owner（team-architect）兜底。成员退役/转域时，片区必须转交，不能留幽灵 owner（对齐 AGENTS L3）。

## 3. 现在的缺口（2026-12-20）

- 目前**没有 AOCI 维护 Chorus**：AOCI MCP 绑定的是其他工作区，不是本仓库；不能把外部索引冒充 Chorus 索引（详见 0015）。
- `pnpm check` 现包含 `check-granularity`，但“职责是否真最小”仍要 owner 自查 + 评审抽查；机器只能证明行数上界。
- `docs/fast-leader/` 仍是未启用提案骨架，无 active owner；启用需走决策并指派。
- 模块 README 已存在，但内容深度不一；owner 在下次改该片区时应补齐五段语料，而不是只加文件。
- `pnpm check:src-layout` 仍输出 G3/G6/G7 债务 WARN（见 `scripts/check-src-layout.mjs` 实跑输出），不代表结构已清零。

## 4. AOCI / Covenant 的角色

- **Covenant**：当前已用于 `arch/` 的容器图/流程图校验与看板，属于“架构语义契约”；
- **AOCI**：未来可用于模块级 FRAS 索引/源码认知，但必须先为 Chorus 配置正确的仓库根与 scope；当前 **未接入**；
- **文件夹 README**：当前模块语义的第一锚点；AOCI 接入后也只作为补充，不替代 owner 维护。

## 5. 审计命令

```bash
pnpm check                 # version + layout + granularity + src-layout + shared-navigation + role-contracts
pnpm check:granularity     # 单文件行数 + src/* README
```

> 发现 owner 片区超行数：先拆分/迁移，再更新 README；不要用“冻结行数”当长期借口，也不要把索引塞回单文件。
