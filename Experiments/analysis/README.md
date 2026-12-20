# Experiments/analysis/ — 底层尝试分析产物

> 用途：存放对 `Experiments/` 下底层尝试的分析文档、可查看架构图与对照表；本轮只做分析，不改产品主线代码。
> 状态：2026-12-20 首版（针对 `Experiments/exp2` 生命壳与单 agent 框架 / DSH 单 agent 框架对照）。

## 职责

- 固化对 `Experiments/exp2` 现有实现的静态分析、证据分级与缺口清单。
- 提供两张可直接打开的 SVG 架构图和一份逐项对比表。

## 边界

- 只分析，不修改 `Experiments/exp2/script/` 及产品 `src/`、`tests/`、`dist/`。
- 不读写密钥文件，不改 `scripts/check-layout.mjs` 白名单，不迁移 `Experiments/`。
- DSH 本体事实只引用仓库内文档转述的外部证据，不冒充本工作区已复核源码或运行结果。

## 依赖

- `Experiments/exp2/script/`、`Experiments/exp2/README.md`、`Experiments/exp2/report.md`、`Experiments/exp2/runs.jsonl`、`Experiments/exp2/traces/`。
- `src/runtime/`（`session/`、`pool/`、`slice/`）与 `src/daemon/commands/`。
- `docs/research/agent-framework/`、`docs/refs/dsh-capability-notes.md`、`docs/conventions/lexicon.md`。

## 设计取舍

- 把「代码可确认」「仓库数据可确认」「仓库文档转述的 DSH 外部证据」「推测」分开标注，避免把转述当实测。
- 架构图使用独立 SVG 文件，浏览器可直接打开；分析文档只做索引与解释。

## 约束

- 引用写「文件夹/文件」，不写行号。
- 不把未验证的运行结论写成现状；`Experiments` 仍是 `check-layout` 越权项，本轮不处理。

## 文件

- [`exp2-vs-dsh-analysis.md`](exp2-vs-dsh-analysis.md)：主分析文档（第一步生命壳分析、第二步单 agent 框架与 DSH 对比）。
- [`exp2-life-shell-and-agent.svg`](exp2-life-shell-and-agent.svg)：架构图 1（exp2 生命壳与单 agent 框架现状）。
- [`dsh-single-agent.svg`](dsh-single-agent.svg)：架构图 2（DSH 单 agent 框架概念与 Chorus 接入边界）。
- [`comparison-table.md`](comparison-table.md)：对比表（exp2 与 DSH 单 agent 框架逐项对照）。
