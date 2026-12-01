# 专业术语与“什么能编辑”5 分钟简报（D-290）

> **用途**：回答“TurnState 不可编辑、Workflow 可编辑？”——不是；两者都是运行态，只观察。可编辑的是定义（WorkflowDefinition 等）。附“躯壳/框架”对应的专业术语中英对照。**不定义 control 通信语义**（D-282 仍 BLOCKED）。
> **目标读者**：用户（主要）、Lead（转达）。
> **关联文档**：[`../../docs/research/agent-framework/professional-terminology.md`](../../docs/research/agent-framework/professional-terminology.md)（完整术语/矩阵）、[`../../docs/research/agent-framework/living-shell-layer-model.md`](../../docs/research/agent-framework/living-shell-layer-model.md)（层级）、[`terminology-editability-d290.md`](terminology-editability-d290.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-289 / D-290。
> **状态**：简报 v1（2026-12-01，agent-framework-mentor，T-0091）；只分析、不实现；control 仍 BLOCKED。

## 一、先回答你的问题

**不是“TurnState 不可编辑、Workflow 可编辑”。**

准确说：

1. `TurnState` 和 `WorkflowRunState` **都是运行态状态**，只观察、不可直接编辑。
2. 可编辑的是**定义层**：`WorkflowDefinition`、`PersonalFrameworkDefinition`、`RoleSpec`、`ProtocolDefinition`、`Channel` 设定等。
3. Turn 看起来“没东西可编辑”，是因为 **Harness Contract / Turn 调度规则在 MVP 里多为程序固定**；Workflow 背后有可编辑的 `WorkflowDefinition`，所以看起来“Workflow 可编辑”。
4. 真正区别不是“state 能不能编辑”，而是：**这个运行态背后有没有开放的定义对象**。

> 一句话：**State 是仪表盘读数，Definition 是仪表盘背后的规则；你改规则，不直接改读数。**

## 二、可编辑性矩阵（核心）

### 1）运行态观察（不可直接编辑）

| 对象 | 为什么不可编辑 | 如何变化 |
|---|---|---|
| `TurnState` | 当前 turn 走到哪；直接改跳过调度/守卫 | 由 harness 执行；或 probe/cancel 命令 |
| `WorkflowRunState` | 当前 run 走到哪；直接改跳过 transition/验收 | 由 workflow engine 按定义推进；或 cancel/reopen 命令 |
| `Session` | 运行时上下文 | 由 generation 创建/退役 |
| `QueueItem` 当前状态 | 调度结果；直接改跳过优先级/幂等/审计 | enqueue/dequeue/claim/cancel/complete 命令 |
| `Edge` 当前状态 | 通信投影；直接改=伪造通信 | 真实 open/close 事件（关闭即消失） |

### 2）定义层（可编辑，按 MVP 范围）

| 对象 | MVP 是否开放 | 怎么改 | 生效 |
|---|---|---|---|
| `Harness Contract` / Turn 调度规则 | **默认不开放**（程序固定） | 代码/ADR | 新运行时版本 |
| `WorkflowDefinition` | **开放**（高风险） | `editagent` propose/apply + approvalRef | 新 generation；旧 run 钉旧版本 |
| `PersonalFrameworkDefinition` | **开放**（五类单元） | `editagent` | 新 generation；记忆卡下一次 generation |
| `RoleSpec` | 范围待定 | 团队/角色定义流程 | 显式同步/新 generation |
| `ProtocolDefinition`（message only） | **只 message；control BLOCKED** | 协议注册/团队定义 | 新 Channel/通信规则 |
| `Channel` 设定 | 可注册/配置，需审计 | 注册/配置命令 | 新 Channel 或配置更新 |
| `TeamDefinition` | 范围待定 | 团队定义/apply | 成员/角色/任务规则 |
| UI 视图配置 | 可存用户偏好 | UI 配置 | 只影响显示 |

### 3）行为/投影（不可直接编辑）

| 对象 | 为什么不可编辑 | 怎么观察 |
|---|---|---|
| 智能表现（选择/规划/解释） | 是模型在躯壳+框架约束下的行为，不是 schema | 行为、trace、evidence、UI |
| Trace | append-only 历史；改它=伪造 | 只读/导出；纠错用新事件 |
| UI 投影/架构图 | 派生显示；改显示不等于改事实 | 只读视图 |

## 三、为什么 State 不能直接编辑

直接改 State 会：

1. 跳过 guard/transition（例如验收需要证据，直接写 `acceptance` 就绕过了）；
2. 绕过审计（没有 actor/evidence/approvalRef）；
3. 破坏回放（trace 由 transition 组成，改 state 后无法重建）；
4. 制造非法状态（未声明状态、与 Session/QueueItem 矛盾）。

正确方式只有两种：

```text
A. 改定义 → apply → 新 generation / 新 WorkflowRun / 新 Channel
B. 显式命令触发合法 transition（cancel/pause/resume/reopen/retry/probe/close channel）
   → 权限 + 审计 + 幂等
```

**不要直接改 JSON/数据库 state 字段**；状态卡住用恢复命令，不是手改。

> State 不可编辑 ≠ 无法改变：它随执行/命令变化，只是不能“写死”。

## 四、术语对照（你用的词 → 专业词）

| 你的词 | 专业术语 | 中文 | 简名 |
|---|---|---|---|
| 生命躯壳 | **Harness Runtime** | 运行壳/执行底座 | harness |
| 躯壳心跳 | **Turn Loop** | 单轮循环 | turn |
| 心跳状态 | **TurnState** | 单轮状态 | turn state |
| 信号队列 | **Event Queue** | 事件队列 | queue |
| 节律器 | **Scheduler** | 调度器 | scheduler |
| 状态探针 | **State Probe** | 状态探针 | probe |
| watcher bark | **Watcher** | 超时看门狗 | watcher |
| 外围适配 | **Adapter** | 适配器 | adapter |
| 轨迹 | **Trace** | 追踪 | trace |
| 框架封装 | **PersonalFrameworkDefinition** | 个人框架定义 | personal framework |
| 角色规范 | **RoleSpec** | 角色模板 | role spec |
| 工作循环/验收 | **WorkflowDefinition** | 工作流定义 | workflow def |
| 工作循环运行 | **WorkflowRun** | 工作流运行实例 | workflow run |
| 工作循环状态 | **WorkflowRunState** | 工作流运行状态 | run state |
| agent 实例 | **Agent + Generation** | agent + 代 | agent |
| 记忆卡 | **MemoryCard** | 记忆卡 | memory card |
| 通信协议 | **ProtocolDefinition** | 协议定义 | protocol |
| 通信管道 | **Channel** | 通信通道 | channel |
| 通信事件 | **CommunicationEvent** | 通信事件 | comm event |
| 团队 | **TeamDefinition** | 团队定义 | team def |
| UI 投影 | **Projection / View** | 投影/视图 | view |
| 智能表现 | **Model behavior / emergent behavior** | 模型行为/涌现行为 | 不是对象 |

> “生命躯壳/框架封装”适合你讲解，但正式 schema 用右边专业名；“智能表现”不是一张表/一个字段。

## 五、control 通信

仍 **BLOCKED**。状态探针/watcher 是 harness 内部 turn 抢占/超时，**不是** agent 间 control 通信；不要混。control 将来仍在 Protocol/Channel/Event 层，但本文不定义动作/字段/生命周期。

## 六、最多 3 个待确认问题

| # | 问题 | 建议默认 |
|---|---|---|
| Q1 | 是否接受“State 永远不可直接编辑；可编辑的是 Definition；Turn 没东西可编辑是因为 Harness Contract 在 MVP 程序固定，而 Workflow 背后有可编辑的 WorkflowDefinition”？ | 接受；用“读数 vs 规则”解释 |
| Q2 | 是否接受 MVP **不开放** Harness Contract / Turn scheduling rules 编辑（程序固定），只开放 WorkflowDefinition/PersonalFrameworkDefinition（RoleSpec/Protocol/Channel 按团队范围逐步）？ | 接受；改 harness 规则走代码/ADR |
| Q3 | 是否接受 RoleSpec / ProtocolDefinition / TeamDefinition 的编辑范围留到后续 ADR 明确（MVP 先不做全量团队定义编辑）？ | 接受；MVP 先聚焦 Workflow/PersonalFramework |

> 若 Q1–Q3 接受默认，可进入 v0.5 术语/边界定稿与可编辑性矩阵写入规格；仍不实现。

## 七、建议阅读顺序

1. 本简报；
2. [`professional-terminology.md`](../../docs/research/agent-framework/professional-terminology.md) §1（可编辑性矩阵）；
3. 同文 §2（State 为什么不能直接编辑）与 §3（完整术语表）。

## 变更记录

| 日期 | 变更 | 作者 |
|---|---|---|
| 2026-12-01 | 首版：State/Definition/Projection 可编辑性矩阵、State 不可编辑原因与正确路径、术语中英对照/简名、control/probe 边界、Q1–Q3 | agent-framework-mentor（T-0091） |
