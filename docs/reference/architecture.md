# 架构草案（architecture）

> **用途**：描述 Chorus 的定位、分层、初始模块边界、数据流、与 DSH 的接入面以及尚未定稿的开放决策。
> **目标读者**：架构负责人、模块 owner、需要判断改动影响面的 Agent。
> **状态**：草案 v0（2026-11-16），待架构评审与 Covenant 看板校验；当前不是一致性基准的最终形态。

## 1. 定位与范围

Chorus 是面向 DSH 的多 Agent 协作 harness：用可测量、可回滚的机制重构现有 Agent Teams 插件。范围：

- **在范围内**：团队编制与派发、任务板与认领、事件与指标、痕迹、评审/quorum、策略表、CLI、与 DSH 的接入层；
- **不在范围内**：LLM 推理与模型训练、DSH 宿主本身、短期 UI 产品化、任何「多开 agent 自动涌现」的承诺。

## 2. 分层

| 层 | 内容 | 载体 |
|---|---|---|
| L0 可靠性 | 目录/索引/图示/团队四契约、验收阶梯、写域、证据、审计 | `AGENTS.md`、`docs/conventions/`、`arch/`、`team/` |
| L1 涌现 | M1–M6 机制 + 指标字典 + 状态机 + 灰度/回滚 | `.chorus/metrics.yaml`、`docs/experiments/`、`src/mechanisms/` |
| L2 项目参数 | 生态位、任务类、阈值、权重、基线 | `AGENTS.md` §7、`.chorus/metrics.yaml` |

**硬约束**：L0 不通过，不启用任何 L1 机制；M2 只采集不奖罚。

## 3. 模块划分（初始）

```text
src/
├─ cli/          命令行入口（chorus bench ...），参数校验与命令分发
├─ benchmarks/   N1 基准 harness：任务加载、确定性模拟、指标重算
├─ config/       运行时配置：资源预算 / 实验档位
├─ runtime/      宿主接入层：DSH 会话 / 进程 / 工具桥；屏蔽宿主差异
├─ team/         团队编制、生态位、成员状态、派发不变量、路由
├─ tasks/        任务板：创建/就绪/认领 CAS/写域/证据/完成
├─ mechanisms/   M1–M6 状态机、开关、失效条件、健康检查
├─ metrics/     事件日志、G 指标计算、基线、窗口切片
├─ traces/      痕迹存取、schema 校验、TTL/衰减、注入预算
├─ review/      quorum、盲评 payload、verdict 汇总、审计抽样
└─ policy/      策略表加载/校验/变更记录（M5）
```

每个模块目录的 README 给出**职责 / 边界 / 依赖 / 设计取舍 / 约束**五段语料；当前模块均为骨架（只有 README，无实现）。

## 4. 数据流

```text
任务板状态变化
   → 追加事件（.chorus/metrics/events.jsonl）
   → 指标计算（G01–G27，按 task class 分层）
   → 机制状态机（M2 只测；其余 off）
   → 派发/验收决策（当前仍由 Lead + 人类）
   → 决策与实验留痕（todo/decisions.md、docs/experiments/）
```

横切：

- 痕迹（M3）：`traces/` 读写与注入预算；M3 `off` 时不注入；
- 评审（M4）：评审任务 + `.chorus/reviews/` verdict；M4 `off` 时只用 Lead 初验；
- 策略（M5）：策略表在 `.chorus/metrics.yaml` 的 `policy` 段，变更需实验 id；
- 拓扑（M6）：`hub` 时所有协调经 Lead。

## 5. 与 DSH 的接入面（先 spike 验证，见 D-011）

候选形态：

1. **DSH 插件 / bundle 形态**：复用宿主会话、工具、持久化与 Web 界面；DSH 官方文档称其为 all-plugin Cordis harness，agent loop、session log、tool registry 均可由插件替换；
2. **独立进程形态**：Chorus 作为外部调度器，通过 DSH CLI / IPC 驱动会话；隔离更清楚，但需要自建会话与工具桥；
3. **混合**：核心库（本仓库 `src/`）+ 薄适配器（`src/runtime/`）分别发布。

**2026-11-16 方向定稿**：采纳 [`0004-cluster-native-orchestrator.md`](../design/0004-cluster-native-orchestrator.md) 的 C'——**集群原生 orchestrator 负责团队层，每个 agent 用 DSH 独立 session（经 SDK 驱动）**；N0 已通过（[`0005-sdk-worker-spike.md`](../design/0005-sdk-worker-spike.md) §5、`benchmarks/n0-sdk/2026-11-16/`）。当前的 `src/` 模块划分按此方向解释：`runtime/` = DSH SDK worker 适配器，`team/`/`tasks/`/`mechanisms/`/`metrics/`/`traces/`/`review/`/`policy/` = orchestrator 团队层。

已核实的 DSH 扩展点（源码 `.refs/dsh` @ `39163dd`，`docs/architecture.md`）：

- 新行为挂 documented extension point：工具 `ctx.tools`、命令 `ctx.commands`、后台任务 `ctx.jobs`、请求/工具/轮次拦截 `agent/*` 或 `tools/*` 事件；
- 模型可见上下文：`agent.inject()`，进入下一次被接纳的请求；
- 持久会话状态：扩展 `SessionEventMap`，从 log 渲染/重放；
- UI：Client Chat 节点 / slot（ConversationNodeDefinition 等），但 **不得替换 app root 或追加第二个应用**；
- 团队：Agent Teams 已是插件（`packages/team/agent-team`），基于 subagent 会话 + 共享任务板；历史 roster/mailbox 只保留解码。

**关键未知**：自定义工作台 UI 的上限、替换 team service/agent loop 的实际成本、无调度器场景下的周期动作是否必须依赖 `ctx.jobs`。这些由 spike 验证，不先假设可行。

## 6. 已核实约束（来自方法包与 DSH 现状）

- **无调度器**：周期性动作（饿死扫描、注入刷新）必须挂在 Lead 每轮流程或手动节拍；
- **无自动指标采集**：事件必须自记，否则 M2 无法算基线；
- **无 token / 时长成本计量**：成本类指标只能 `experimental`；
- **无重放 / 强制随机化**：策略对比只能 `experimental`，不得做放权依据；
- **写域隔离仅告警**：不是锁；分派时必须人工保证不重叠；
- **无盲评机制**：去署名与独立书写是流程约定，平台不保证。

## 7. 开放决策

| 编号 | 问题 | 状态 |
|---|---|---|
| D-011/D-013 | 产出形态：C'（集群原生 orchestrator + DSH SDK workers） | **已采纳（2026-11-16）**；N0 通过 |
| — | 任务板存储：JSONL / SQLite / 宿主任务系统 | 未定 |
| — | 事件总线：文件追加 / 内存事件 / 宿主事件 | 未定 |
| — | 痕迹注入：手工 top-K / 检索工具 / 宿主注入 | 未定 |
| — | CLI 命令面与配置格式 | 未定 |
| — | 多包拆分时机（当前单包） | 可重评（D-003） |

## 8. 当前状态

本文件是 P0 骨架阶段的架构草案：模块已划出，代码未实现，接入面未定。任何「已支持 / 已集成」的说法都必须先有可运行证据。
