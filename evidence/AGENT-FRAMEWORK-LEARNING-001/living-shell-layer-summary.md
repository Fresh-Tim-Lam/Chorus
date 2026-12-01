# 生命躯壳 / 框架封装 / 智能表现：5 分钟层级与命名简报（D-289）

> **用途**：用你的语言回答：`HarnessState` / `WorkflowState` 是否合理、为什么两个 FSM 要隔离、“生命躯壳/框架封装/智能表现”如何对应系统层级。**不定义 control 通信语义**（D-282 仍 BLOCKED）。
> **目标读者**：用户（主要）、Lead（转达）。
> **关联文档**：[`../../docs/research/agent-framework/living-shell-layer-model.md`](../../docs/research/agent-framework/living-shell-layer-model.md)（完整分析）、[`../../docs/research/agent-framework/harness-state-machine-mapping.md`](../../docs/research/agent-framework/harness-state-machine-mapping.md)（T-0089 映射）、[`../../docs/research/agent-framework/editable-mvp-spec.md`](../../docs/research/agent-framework/editable-mvp-spec.md)（v0.4）、[`living-shell-layer-model-d289.md`](living-shell-layer-model-d289.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-284 / D-288 / D-289。
> **状态**：简报 v1（2026-12-01，agent-framework-mentor，T-0090）；只分析、不实现、不强行命名；control 仍 BLOCKED。

## 一、一句话

你的“生命躯壳”是很好的**底层运行时隐喻**：躯壳让行为“有地方发生”；上一层框架封装让选择“有边界和规矩”；“智能表现”是模型在这两层约束下表现出的行为，不是第三个可编辑的层。

## 二、这三层到底是什么

```text
生命躯壳
  = L0 harness runtime + L0.5 事件/队列分类
  = turn 五状态 + CI/TCRR/ERR 队列 + 节律器 + 状态探针 + watcher + 模型/工具/上下文/前端/观测 adapter
  → 负责“能跑、能收、能调工具、能等、能恢复”；不负责目标/角色/验收/team/UI 意义

上一层框架封装
  = L1 单 agent 框架
  = RoleSpec + PersonalFramework（身份/画像/tools/上下文/记忆）+ WorkflowDefinition（D-284）+ Agent/Generation
  → 负责“这个 agent 是谁、能做什么、按什么规矩做事、什么算完成”；不负责 turn 调度/通信/组织

智能表现
  = 模型在“躯壳 + 框架”约束下的选择/规划/解释/适应
  → 不是可编辑/可存储的一层对象；通过行为、证据、trace、UI 被观察
  → 同样的躯壳，换框架/模型会表现不同；不能写成第五个状态/schema

再往上
  = L2 Protocol/Channel（通信器官；control 仍 BLOCKED）
  = L3 Team（多个“躯壳+框架”的组织）
  = L4 UI/投影（观察窗；不制造状态、不写回、不冒充智能）
```

> 一句话：**躯壳让行为发生，框架让行为有边界，智能表现是行为本身；team/UI 只是组织和观察。**

## 三、`HarnessState` / `WorkflowState` 合理吗？

**它们是技术内部名，不是用户侧名。** 直译给用户会增加困惑。

| 现名 | 问题 | 建议 |
|---|---|---|
| `HarnessState` | 听起来像“整个 harness 的状态”，实际只是**一次 turn 的状态**；`PENDING` 又是 turn 终态，易与 Workflow `idle` 混淆 | 内部改 **`TurnState`**（或 `HarnessTurnState`）；`Harness` 保留为层/组件名，不再作五状态类型名 |
| `WorkflowState` | Chorus 已有“工作流页/WorkflowDefinition”；`WorkflowState` 会被误解为定义/页面状态，实际是**一次 run 的状态** | 内部改 **`WorkflowRunState`**，与 `WorkflowRun` 对象对齐 |
| 用户侧文案 | 直接显示英文/技术名，用户不知道在说什么 | 显示“运行循环状态 / 工作流程状态”；“躯壳心跳 / 做事进度”可作解释，不作正式字段 |

### 命名候选

| 方案 | 内部名 | 用户侧 | 取舍 |
|---|---|---|---|
| A 保守 | `HarnessState` / `WorkflowState` | 运行状态 / 工作流状态 | 改动小，但歧义保留；只适合过渡 |
| **B 精确（推荐）** | **`TurnState` / `WorkflowRunState`** | **运行循环状态 / 工作流程状态** | 时间尺度/实例清楚；需改文档，`Turn` 要先定义 |
| C 用户隐喻 | `ShellState` / `WorkState` | 躯壳状态 / 做事状态 | 好记但隐喻不适合长期 schema；只作文案 |
| D 最明确 | `HarnessTurnState` / `WorkflowRunState` | 本轮运行状态 / 工作流程状态 | 无歧义但名字长；需要极致精确时用 |

**建议**：正式 schema 用 **B**（或 D 的 `HarnessTurnState`）；用户侧用“运行循环状态 / 工作流程状态”；“躯壳/框架”只作解释词，不直接当字段名。

## 四、为什么两个 FSM 必须隔离（不是重复，是权限边界）

| | Harness FSM（躯壳） | Workflow FSM（框架） |
|---|---|---|
| 所有权 | 运行时/单写者事件循环拥有“现在执行到哪” | Workflow engine 拥有“这项工作算不算完成” |
| 时间 | 快时钟：一次 turn（毫秒/秒） | 慢时钟：一项工作（跨多个 turn） |
| 失败 | 模型/工具/传输失败（ERR） | 工作失败/返工/验收失败 |
| 持久化 | 会话级 turn 状态/队列 | WorkflowRun（runId/revision/history） |

**合并的后果**：

- 把“turn 报错”当“任务失败” → 任务无法重试/验收错乱；
- 把“任务完成”当“turn 完成” → 模型还没回完就验收；
- 快时钟的抖动会污染慢时钟的验收。

**隔离的本质**：躯壳管“怎么跑”，框架管“为什么跑/什么算跑完”。两者只通过事件/命令协作（带 runId/turnId/toolCallId），不能互相写对方状态。

> 命名只是标签；即使改名，隔离仍然成立。**命名可改，权限边界不能改。**

## 五、control 通信

仍 **BLOCKED**。状态探针/watcher 是 **harness 内部 turn 抢占/超时**，不是 agent 间 control 通信；不能把 probe 当 control。control 将来仍在 Protocol/Channel/Event 层，但本文不定义其动作/字段/生命周期。

## 六、最多 3 个待确认问题

| # | 问题 | 建议默认 |
|---|---|---|
| Q1 | 是否接受内部命名从 `HarnessState`/`WorkflowState` 改为 **`TurnState`/`WorkflowRunState`**（或 `HarnessTurnState`/`WorkflowRunState`），用户侧显示“运行循环状态/工作流程状态”？ | 接受；Harness 保留为层名 |
| Q2 | 是否接受“智能表现”**不是一层对象**，而是模型在躯壳+框架约束下的行为表现，只能通过行为/证据/UI 观察，不能单独编辑/存储？ | 接受；不把“智能”写进 schema |
| Q3 | “生命躯壳/框架封装”是否只作**用户侧解释隐喻**，正式 schema 仍用 harness/runtime + personal framework；还是要把“躯壳/框架”正式采用为领域术语？ | 只作解释/文案；正式 schema 用技术名 |

> 若 Q1–Q3 接受默认，可进入 v0.5 规格修订（harness 层 + 命名/文案 + 双 FSM 嵌套契约）；仍不实现。

## 七、建议阅读顺序

1. 本简报；
2. [`living-shell-layer-model.md`](../../docs/research/agent-framework/living-shell-layer-model.md) §1（躯壳/框架/智能表现重述）；
3. 同文 §2（命名候选）与 §4（双 FSM 隔离）；
4. [`harness-state-machine-mapping.md`](../../docs/research/agent-framework/harness-state-machine-mapping.md)（T-0089 技术映射）。

## 变更记录

| 日期 | 变更 | 作者 |
|---|---|---|
| 2026-12-01 | 首版：躯壳/框架/智能表现重述、命名候选 A–D、L0–L4 映射、双 FSM 权限/时钟隔离、Q1–Q3 | agent-framework-mentor（T-0090） |
