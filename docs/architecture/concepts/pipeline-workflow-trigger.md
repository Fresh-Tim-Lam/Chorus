# Pipeline / Workflow / Trigger（执行机制三概念）

> **状态**：定义 v0（2026-11-20，team-architect，task-140）。三个概念**在 Chorus 产品中均无正式对象**：Trigger 只在 UI 与治理文档中分别实现/约定；Pipeline/Workflow 只有外部/规划引用。本文给“将来必须长什么样”的可执行定义 + 当前状态。
> **用途**：回答“管道、工作流、触发器到底谁包含谁、谁有决策/人工、谁可重放”，避免把 DSH 宿主工具、UI 状态机、治理触发表混为一谈。
> **目标读者**：Lead、运行时/daemon/UI 实现者、自动化设计者、评审者。
> **关联**：[`README.md`](README.md)、[`concept-audit.md`](concept-audit.md) §2.3、[`../../reference/architecture.md`](../../reference/architecture.md) §6（无调度器）、[`../../design/0018-fast-slow-leadership-and-requirement-triage.md`](../../design/0018-fast-slow-leadership-and-requirement-triage.md)、[`../../design/0021-dialectical-review-and-feedback.md`](../../design/0021-dialectical-review-and-feedback.md)、[`../../design/brand/frontend-main-state.md`](../../design/brand/frontend-main-state.md)。

## 0. 一句话区分

- **Pipeline（管道）**：**确定性优先**的有序阶段链，输入→阶段→输出，可重放/可核对；尽量不含人工判断。
- **Workflow（工作流）**：**含决策/角色/人工审批/分支**的编排；可以调用 Pipeline；比管道多“谁决定、何时停”。
- **Trigger（触发器）**：**启动条件**——什么事件/时间/交互让 Pipeline/Workflow/动作开始；必须声明来源、幂等键、owner。

> 包含关系：`Trigger → Workflow →（可调用）Pipeline → Run`。Pipeline 不调用 Workflow（否则它就不确定）。

## 1. Pipeline（管道）

### 1.1 定义

> Pipeline = 一组**按固定顺序**执行的阶段，每阶段有明确输入/输出/校验；同一输入应产生同结果（或明确标注非确定性），失败可见、可重试、可复现。

**是什么**（当前只有外部/规划实例）：
- AOCI 索引管道（`scan → init → verify`，`docs/design/0017` §“governed pipeline”）——**规划/外部工具**，未接 Chorus；
- Memoria 渲染管道（`preview-render-pipeline`）——**外部参考**（`.refs/memoria`，D-067/D-068）；
- 构建/校验批次（如 B0→B6 串行重构）——**开发治理里的“批次链”**，未命名为 Pipeline，不应硬套；
- 未来的 Chorus 基线/实验管道（N1 benchmark runner 尚未实现，`benchmarks/README.md`）——**规划**。

**不是什么**：不是 Workflow（无人工/角色决策）；不是“任意一串命令”（必须有阶段契约与可重放）；不是 Log/Event（Pipeline 运行会产生 Event，但自身不是事实流）；不是 UI 动画/动效。

### 1.2 必要属性（将来落地时逐条验收）

| 属性 | 要求 |
|---|---|
| 阶段 | 有序、命名、每阶段输入/输出 schema |
| 幂等 | 同输入可重跑；有 run id 与幂等键 |
| 失败 | 每阶段失败可见、可重试、有错误分类；不吞错 |
| 可观测 | 每阶段产生 Event（started/succeeded/failed）+ 证据路径 |
| 可重放 | 输入/配置/版本可记录，结果可重算 |
| owner | 管道 owner + 每阶段 owner |

### 1.3 现状

| 实例 | 状态 | 证据 |
|---|---|---|
| Chorus 产品 Pipeline 对象 | **不存在/规划** | 无 `src/**` pipeline 实现；`src/runtime/README.md` 只有单轮/单 worker 切片 |
| N1 benchmark runner | **规划**（runner 未实现） | `benchmarks/README.md`“runner 尚未实现” |
| AOCI 索引管道 | **规划/外部** | `docs/design/0017`（未接入） |
| Memoria 渲染管道 | **外部参考** | `docs/design/0012`/`src/document/UPSTREAM.md`（不属 Chorus 产品） |

## 2. Workflow（工作流）

### 2.1 定义

> Workflow = 由**角色/决策/人工审批/条件分支**驱动的编排；它决定“谁在什么条件下做哪一步、何时等待人、失败后走哪条分支”。Workflow 可包含 Pipeline，也可包含人工节点。

**是什么**：
- **DSH workflow 工具**（宿主能力）：允许 agent 用 JS 脚本编排多个子 agent（本会话 `workflow` 工具即宿主提供）——**外部/宿主能力，不是 Chorus 产品对象**；
- **研发协作流程**（SE 知识团队的分析对象，0014 提议）：Lead 派单→执行→评审→验收→收口——**人工流程，无运行时对象**；
- 用户 2026-11-19 说的“工作 pipeline/workflow”（`docs/working/2026-11-19-user-note-skill-research-team.md`）——**需求意图，未设计**；
- 未来的 Chorus 任务团队编排（快/慢 leader + worker + 人工 node，0018/0021）——**规划**。

**不是什么**：不是 Pipeline（Workflow 含决策/人工，因此不可完全重放）；不是“人和 agent 的聊天流程”（那是通信协议/通道）；不是任务板本身（任务板是工作项存储，Workflow 是执行编排）。

### 2.2 与 Pipeline 的边界（判定规则）

| 问题 | 是 → Pipeline | 是 → Workflow |
|---|---|---|
| 中间需要人类拍板/审批？ | 否 | 是 |
| 需要按角色/能力路由？ | 否（固定阶段） | 是 |
| 失败后需要“换人/升级/重规划”？ | 否（重试/停止） | 是 |
| 同一输入必须同结果？ | 是（或标注非确定性） | 不要求 |
| 是否需要等待外部事件/超时？ | 可（固定等待） | 常需要 |

> 一个 Workflow 可以调用多个 Pipeline；一个 Pipeline 不得内含人工决策节点（否则拆成 Workflow）。

### 2.3 现状

| 实例 | 状态 | 证据 |
|---|---|---|
| DSH workflow 工具 | **能力在宿主**（可用，但非 Chorus 资产） | 依赖 `@deepseek-ai/dsh-workflow`（`pnpm-lock.yaml`）；本会话 `workflow` 工具 |
| Chorus 产品 Workflow 对象 | **不存在/规划** | 无 `src/**` workflow 实现；`src/runtime/` 只有单 worker 切片 |
| 研发协作流程（人工） | **仅文档约定** | `docs/guides/collaboration.md`、`AGENTS.md` |
| 任务团队编排（快/慢/worker/人工） | **规划** | `docs/design/0018`、S3-3b-3b/D28 未开始 |

## 3. Trigger（触发器）

### 3.1 定义

> Trigger = 一个**具名条件**：当某事件发生、某时间到达、某交互发生时，启动某个动作/Pipeline/Workflow；必须带 owner、幂等键、来源、失败处理。**匿名触发不算 Trigger**。

**是什么**（按层限定）：

| 限定名 | 定义 | 现状/证据 |
|---|---|---|
| `Trigger（UI 交互）` | 用户/系统交互引起的界面状态转移（点击 sidebar 条目→Page/Tab） | **已实现**：`docs/design/brand/frontend-main-state.md` §5 `type Trigger`；commit `b84bc72 feat(ui): add the directed page trigger engine` |
| `Trigger（治理）` | 白名单条件启动治理动作（快/慢 leader 咨询、下游挑战、辩证反题） | **仅文档约定**（P0 人工）：0018 §2.3/§3.2、0021 §4.2/§5.1 |
| `Trigger（自动调度）` | 定时/事件驱动自动执行（心跳、饿死扫描、指标刷新、通知） | **规划**：`docs/reference/architecture.md` §6“无调度器”；DSH `ctx.jobs` 未接入 |
| `Trigger Condition（skill）` | Skill 卡上的适用条件字段 | **规划**：`docs/design/0013` skill 卡字段 |
| 用户触发 | 用户主动发起（不是系统 Trigger） | 现状（对话/命令） |

**不是什么**：不是 Event（Trigger 是条件/规则，Event 是事实；两者可关联但不可互替）；不是 Pipeline/Workflow（Trigger 只负责“启动”）；不是 UI 事件总线（UI Trigger 是状态机输入，不是通用事件系统）。

### 3.2 生命周期（建议）

```text
定义（id/owner/条件/动作/幂等键） → 注册（治理/配置） → 命中（记 Event） → 启动动作 → 结束/超时/失败（记 Event）
重入：同幂等键只处理一次；需要并发时必须显式声明
```

### 3.3 现状与缺口

- UI Trigger 已实现但**只活在 renderer 状态机**里，不是可复用触发器系统；
- 治理 Trigger **全是人工判断**，无机器注册/命中记录；
- 自动调度**不存在**（无 scheduler；周期动作靠 Lead 每轮或手动节拍）；
- 没有统一“触发器注册表”，也没有触发命中事件（无法审计“为什么启动了”）。

## 4. 三者关系与对比

| 维度 | Pipeline | Workflow | Trigger |
|---|---|---|---|
| 职责 | 阶段执行链 | 决策/角色编排 | 启动条件 |
| 确定性 | 高（可重放） | 低（含分支/人工） | 不适用（条件→动作） |
| 是否含人工 | 否（硬约束） | 是（允许） | 可指向人工动作 |
| 是否含分支 | 有限（失败/重试） | 是 | 可（条件多路） |
| 生命周期 | draft→active→deprecated | draft→active→deprecated | 定义→注册→命中→结束 |
| 必须记录 | run id/阶段事件/证据 | 决策节点/人工审批/分支 | 命中 Event + 幂等键 |
| 事实源 | 运行记录（运行记录 ≠ 研究成果） | 决策/任务板/事件 | 触发器配置 + 命中事件 |
| Chorus 现状 | 无产品对象 | 无产品对象 | UI 已实现；治理人工；调度规划 |

> 组合示例（规划）：`Trigger（自动调度：daemon 启动）→ Workflow（恢复 running 命令并通知用户）→ Pipeline（读 command-results → 标 interrupted → 发 Event）`。当前只有恢复逻辑是手写代码，没有这套通用对象。

## 5. 争议/待裁决

| # | 问题 | 建议 |
|---|---|---|
| Q1 | Chorus 是否需要通用 Pipeline/Workflow 对象，还是先只用代码/脚本？ | **P0 不建通用对象**：先把 N1 runner/恢复/校验做成脚本 + Event；等出现 ≥3 个重复编排再抽象（避免过度设计） |
| Q2 | DSH workflow 工具是否作为 Chorus 产品依赖？ | 不；它是宿主能力，且 Chorus 要可替换宿主（C' 架构） |
| Q3 | 治理 Trigger 是否要机器化？ | 先记录“命中 Event”（人工命中后补记录）即可，不强行规则引擎 |
| Q4 | 自动调度何时做？ | 依赖 Chorus daemon 自有调度（目前无 scheduler）；P1/P2 排期 |
| Q5 | UI Trigger 是否要抽成通用触发器？ | 不需要；UI 状态机内部实现即可，避免把 UI 概念污染到运行时 |

## 现状与证据（汇总）

| 概念 | 状态 | 证据 |
|---|---|---|
| Pipeline（Chorus 产品） | **规划中/无对象** | 无 `src/**`；`benchmarks/README.md` runner 未实现；0017 未接入 |
| Workflow（Chorus 产品） | **规划中/无对象** | 无 `src/**`；DSH workflow 属宿主 |
| Trigger（UI 交互） | **已实现** | `docs/design/brand/frontend-main-state.md` §5；commit `b84bc72` |
| Trigger（治理） | **仅文档约定（人工）** | 0018 §2.3/§3.2；0021 §4.2/§5.1 |
| Trigger（自动调度） | **规划中** | `docs/reference/architecture.md` §6“无调度器” |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-20 | 首版（task-140）：Pipeline/Workflow/Trigger 定义、边界判定、现状（均无产品对象；UI Trigger 已实现）、争议。 |
