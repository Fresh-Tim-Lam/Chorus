# ADR-0004：集群原生 orchestrator + DSH SDK 作为个体 agent runtime

> **状态**：采纳（accepted，2026-11-16）；N0 验证通过（见 [`0005-sdk-worker-spike.md`](0005-sdk-worker-spike.md) §5）。
> **日期**：2026-11-16
> **关联**：[`0003-capability-spike.md`](0003-capability-spike.md)（插件能力对照）、[`0005-sdk-worker-spike.md`](0005-sdk-worker-spike.md)（N0 验证方案）、[`../reference/architecture.md`](../reference/architecture.md)、[`../refs/dsh-capability-notes.md`](../refs/dsh-capability-notes.md)。

## 背景

用户指出的真实问题不是 UI，而是 **DSH 的团队模型**：

- 没有团队划分、层次少、灵活性差；
- agent 有上限（`maxActiveSubagents` 默认 8、`maxDepth` 默认 1）；
- 调度不灵活、自发性差（任务变化不会唤醒 idle agent，必须显式 `send_message`）；
- 现有 Agent Teams 只是「subagent 树 + 任务板」，不做隔离工作目录、不自动释放 owner、无 mailbox 时间线。

这些是 DSH **单根会话 + subagent 树 + 回合驱动**模型的固有约束，插件层只能打补丁。用户同时提出：DSH 把单 agent harness 做得很好，是否应该「重构个体 agent harness + 团队能力适配，只挖 DSH 零件」。

## 决策（提议）

1. **不把 Chorus 做成 DSH 插件**（A 否）；**也不从零重写单 agent harness**（N1 暂否）。
2. **Chorus = 集群原生 orchestrator（团队层）**；每个 agent = **DSH 独立 session**，由 `@deepseek-ai/dsh-sdk-client` 驱动（必要时一个进程池 / 多 runtime 实例）。
3. DSH 只作为**个体 agent runtime 与零件来源**：agent loop、工具、沙箱、权限、模型适配、session 持久化复用它；DSH 的 UI、插件树、subagent 团队模型不进入 Chorus 核心。
4. Chorus 自己负责：团队编制 / 角色 / 层级、调度器、任务板（认领 / 租约 / 心跳）、消息总线、指标 / 痕迹、M1–M6 机制、策略表、实验日志。
5. **先 headless（CLI + 事件/指标）**；UI 后置（自建或复用 DSH Web 作为观察面板，不作为核心依赖）。
6. **回退规则**：若 N0 证明 SDK 无法满足多会话并发 / 会话级工作目录 / 事件完整性，则退回 N1（最小自研 loop）或 A（插件）——用证据决定，不预先承诺。

## 为什么不是 A（插件）

- A 能复用 DSH UI/工具，但团队层仍活在「单根会话 + subagent 树」里；
- cap、层级、调度、自发性都由宿主模型决定，插件只能绕；
- UI 插件明确不能替换 app root，IDE 级工作台不可行；
- 适合作为**分发/集成形态**（后期），不适合作为核心架构。

## 为什么不是 N1（从零重写单 agent harness）

- DSH 的 SDK 已明确支持「另一进程驱动完整 runtime、开多个 session、观察事件、处理审批/提问」；
- 单 agent harness 的沙箱、工具、模型适配、上下文管理是 DSH 的强项，重写成本高且不产生差异化；
- Chorus 的差异化在团队层与度量，不在 agent loop。

## 后果

**已由 N0 证实**（2026-11-16）：

- 单 runtime 承载 3 个独立 session 并发可用（1438 ms vs 串行 3589 ms）；
- 6 个 session 并发可用、0 error（2208 ms），agent 上限不在 8；
- session 有独立 cwd，工具执行落在各自目录；
- orchestrator 可主动唤醒空闲 session、回答 `ask_user_question`；
- 持久化 session 可恢复（cwd 保留、可继续）。

**仍未验证**：审批路径、子进程内存/token、单 runtime 的真实并发上限、多进程池。

**正面**

- 团队层可自由定义层级、并发、调度、自发性；agent 上限变成 orchestrator 的资源参数；
- 每个 agent 复用 DSH 的成熟单 agent 能力，开发成本远低于 N1；
- 不 fork DSH，跟随上游升级；DSH 是 MIT，合法复用。

**负面 / 代价**

- 需要自己实现 orchestrator、任务板、调度器、消息总线、指标（这正是目标）；
- SDK/DSH 仍是 pre-stable（0.2.2-rc.3），需要适配与版本锁定；
- 多 session 并发/隔离/资源开销需 spike 验证；
- 没有现成 UI，早期只能 CLI/日志观察。

## 替代方案

1. **A 插件**：最快但受宿主模型限制；作为对照与后期集成形态保留；
2. **N1 自研 loop**：SDK 不够用时再评估；
3. **B fork**：成本最高，仅在 C' 与 N1 都无法满足时考虑（单向门）。

## 开放问题

- SDK 是否支持同一 runtime 内多个独立 root session 并发执行；
- 每个 session 的工作目录/权限/沙箱隔离程度；
- 事件流是否足以计算 G 指标、做审计；
- 进程池 vs 单 runtime 多 session 的取舍；
- 模型路由/密钥/配额如何由 orchestrator 统一管理。
