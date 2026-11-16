# ADR-0001：Chorus 定位与初始模块划分

> **状态**：提议（proposed，2026-11-16）
> **日期**：2026-11-16
> **决策者**：Lead（待用户 / 架构评审确认）
> **关联**：[`../reference/architecture.md`](../reference/architecture.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-001/D-003、[`../../AGENTS.md`](../../AGENTS.md)

## 背景

用户要求以 `chorus-meta-spec` 初始化一个新项目，用于重构多 Agent 协作 harness：现有 DSH Agent Teams 插件不完善，「在这个基础上改造又很 slop」，需要直接重构，并引入群体智能机制，使大型研发项目更可管理。工作区为空，无既有代码与远端。

## 决策

1. **定位**：Chorus = 面向 DSH 的多 Agent 协作 harness，L0 可靠性 + L1 涌现层 + L2 项目参数；
2. **技术栈**：TypeScript / Node ≥20 / pnpm；
3. **布局**：单包 `src/` + 九个语义模块（`runtime`、`team`、`tasks`、`mechanisms`、`metrics`、`traces`、`review`、`policy`、`cli`）；每个模块一个文件夹、一份五段 README；
4. **机制默认**：M2=`measure`，其余 `off`（M6 off 时行为=hub）；基线留空，P1 回填；
5. **事实源**：指标与开关 `.chorus/metrics.yaml`；实验 `docs/experiments/experiment-log.md`；计划/决策 `todo/`；版本 `src/version.ts`；
6. **运行形态暂不定稿**（D-006）：`src/runtime/` 只定义职责，不写死宿主假设。

## 后果

**正面**

- 先有可靠性与测量底座，避免「多开 agent 就会涌现」的空话；
- 模块边界按语义划分，符合「文件夹即语义单元」的粒度原则；
- 机制默认关闭，失败可回滚（改状态值即可）。

**负面 / 代价**

- P0 工具链（Covenant/AOCI/XERJ）与真团队尚未接入，当前没有可运行的团队能力；
- 单包布局在分发边界出现后可能需要拆分（D-003 可重评）；
- 中文文档为主，英文摘要需人工同步（当前只有 README 双语）。

## 替代方案

1. **改造现有 DSH Agent Teams 插件**：被用户明确否决（slop 累积）；
2. **直接上多包 workspace**：模块边界未稳定，过早拆包增加维护成本；
3. **先写实现后补契约**：与 index-first 范式冲突，索引/图/团队契约会退化。

## 开放问题

- D-006 运行形态（DSH 插件 / 独立进程 / 混合）；
- 任务板与事件存储选型；
- 是否以及何时拆分为多包发布；
- 团队常驻成员编制与首批生态位。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-16 | 初稿（提议） |
