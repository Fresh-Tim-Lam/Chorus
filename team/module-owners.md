# 模块 owner 与维护责任

> **用途**：把“单文件只承载最小粒度职责、文件夹承载模块语义”落到具体 owner；每个片区由 owner 维护自己的 README/文件粒度，Lead 在合并/验收时审计，避免把索引压力集中成单个大索引文件。
> **目标读者**：Lead、所有模块 owner、评审员、后续团队成员。
> **关联**：[`AGENTS.md`](../AGENTS.md) L12、[`docs/design/0015-module-ownership-and-index.md`](../docs/design/0015-module-ownership-and-index.md)、[`scripts/check-granularity.mjs`](../scripts/check-granularity.mjs)、[`arch/README.md`](../arch/README.md)。

## 1. 维护规则

1. **文件**：新增/修改后单文件 ≤300 行（测试 ≤400）；超过时拆成子文件夹或换职责，不允许“再塞一点”。
2. **文件夹**：每个 `src/*` 模块必须有 README；README 说明职责/边界/依赖/设计取舍/约束，是模块的语义锚点。
3. **不做单文件索引**：模块入口由文件夹 README + 代码结构承载；不维护“所有文件/行号”的大索引。需要跨模块查询时用目录 README、Covenant/未来的 AOCI，不把路径清单塞进一个文件。
4. **变更责任**：owner 改自己片区时同步更新该片区 README；跨片区改动先与 owner 对齐；Lead 在任务 gate 中检查 `pnpm check`（含 granularity）。
5. **审计**：`pnpm check:granularity` 机器检查行数与模块 README；语义是否真最小由 owner 自查 + reviewer 抽查，机器不假装能判断职责。

## 2. 片区 owner

| 片区 | 当前 owner | 维护物 | 备注 |
|---|---|---|---|
| `src/daemon/`、`src/runtime/`、`src/desktop/`、`src/tasks/`、`src/team/`、`src/metrics/`、`src/reports/`、`src/review/`、`src/policy/`、`src/mechanisms/`、`src/benchmarks/`、`src/cli/` | **dev-implementer** | 各模块 README、文件粒度、模块边界 | 当前唯一实现 owner；跨模块重构需 Lead 建任务 |
| `src/desktop/renderer/` | dev-implementer（结构）+ design-lead（视觉规范） | 渲染结构/交互由实现 owner；品牌/颜色/组件规范由设计 owner | 视觉改动需 design-lead 检查 |
| `arch/`、`todo/`、`team/`、`docs/design/`（非 brand） | **Lead** | 契约、计划、决策、团队记忆 | 需求条目由 todo-curator 起草，Lead 定稿 |
| `docs/working/`、`docs/guides/`、`docs/reference/` | **docs-curator** | 工作笔记、指南、参考文档 | 不写 `todo/` 决策 |
| `docs/chronicle/` | **todo-curator** | 用户原话时间戳档案（append-only、原文/摘要分离） | 不写需求分析/决策；不复制原文到别处 |
| `docs/architecture/`、`docs/slow-leader/` | **slow-leader** | 运行态 overview、慢 leader 记忆工作区 | 只写事实/提案，不派单、不改 `todo/` |
| `docs/requirements/` | **slow-leader**（Lead 批准规则） | 场景表、路由决策、评测、演练 | 只提案/待批准；最终规则 Lead 批；不写 `todo/` |
| `docs/design/brand/` | **design-lead** | 品牌叙事、视觉规范 | 与 visual-designer 协作 |
| `artifacts/brand/` | **visual-designer** | 图标/视觉资产 | 产物，不是产品代码 |
| `research/`、`research/archive/` | **research-lead（计划中；暂由 Lead 兼）** | 论文来源、笔记、课程档案 | 研究团队尚未 spawn；档案只读 |
| `benchmarks/`、`docs/experiments/`、`.chorus/metrics.yaml` | **benchmark/experiment owner（计划中；暂由 Lead 兼）** | 基准任务、实验预注册、指标口径 | 案例团队只提案，owner 定稿 |

> **新增成员时**：spawn 前必须在本表登记片区与写域；未登记的片区由 Lead 兜底。成员退役/转域时，片区必须转交，不能留幽灵 owner（对齐 AGENTS L3）。

## 3. 现在的缺口（2026-11-19）

- 目前**没有 AOCI 维护 Chorus**：AOCI MCP 绑定的是 `D:\AAA_Jupyter\Memoria`，不是本仓库；不能把那里的索引冒充 Chorus 索引（详见 0015）。
- `pnpm check` 现包含 `check-granularity`，但“职责是否真最小”仍要 owner 自查 + 评审抽查；机器只能证明行数上界。
- 部分片区（research/benchmarks）尚无专职 owner，暂由 Lead 兼；迁移到任务团队后必须转交。
- 模块 README 已存在，但内容深度不一；owner 在下次改该片区时应补齐五段语料，而不是只加文件。

## 4. AOCI / Covenant 的角色

- **Covenant**：当前已用于 `arch/` 的容器图/流程图校验与看板，属于“架构语义契约”；
- **AOCI**：未来可用于模块级 FRAS 索引/源码认知，但必须先为 Chorus 配置正确的仓库根与 scope；当前 **未接入**；
- **文件夹 README**：当前模块语义的第一锚点；AOCI 接入后也只作为补充，不替代 owner 维护。

## 5. 审计命令

```bash
pnpm check                 # version + layout + granularity
pnpm check:granularity     # 单文件行数 + src/* README
```

> 发现 owner 片区超行数：先拆分/迁移，再更新 README；不要用“冻结行数”当长期借口，也不要把索引塞回单文件。
