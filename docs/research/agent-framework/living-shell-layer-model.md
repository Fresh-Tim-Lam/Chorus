# 生命躯壳 / 框架封装 / 智能表现：层级重述与 FSM 命名（D-289）

> **用途**：用用户的“生命躯壳 / 上一层框架封装 / 智能表现”语言重述 D-288 harness 与 L0–L4 层级；判断 `HarnessState` / `WorkflowState` 是内部名还是用户侧名，给出 2–3 组命名候选与取舍；保留两个 FSM 隔离的事实，但重新解释“为什么隔离”。**不定义 control 通信语义**（D-282 仍 BLOCKED）。
> **目标读者**：用户（确认层级/术语）、Lead（派发/正式化）、product-architect / team-architect（命名与 schema）、design-lead（UI 文案）。
> **关联文档**：[`harness-state-machine-mapping.md`](harness-state-machine-mapping.md)（T-0089）、[`editable-mvp-spec.md`](editable-mvp-spec.md)（v0.4）、[`agent-framework-mvp-design.md`](agent-framework-mvp-design.md)（v0.2）、[`domain-model-draft-analysis.md`](domain-model-draft-analysis.md)（T-0088）、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/living-shell-layer-model-d289.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/living-shell-layer-model-d289.md)、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/harness-state-machine-mvp-user-draft.html`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/harness-state-machine-mvp-user-draft.html)、[`../../../todo/decisions.md`](../../../todo/decisions.md) D-284 / D-287 / D-288 / D-289。
> **状态**：层级/命名分析 v1（2026-12-01，agent-framework-mentor，T-0090）；只分析、不实现、不强行命名；未改产品代码/测试/todo/decisions/任务状态/索引。control 仍 **BLOCKED**。

## 0. 一句话结论

- 你的“生命躯壳”是很好的**底层运行时隐喻**：它对应 L0 harness（turn 循环/队列/调度/probe/watcher/adapter），让智能“有地方发生”。
- “上一层框架封装”对应 L1 单 agent 框架（角色/画像/工具绑定/上下文/Workflow FSM/记忆/generation），让选择“有边界和规矩”。
- “智能表现”不是第三层对象，而是**模型在躯壳 + 框架约束下表现出的选择/规划/适应**；它通过行为/证据/UI 被观察，不能被单独“编辑”或“存储”为一个层。
- `HarnessState` / `WorkflowState` 目前更像**技术内部名**；`HarnessState` 尚可但偏“整个 harness 的状态”，`WorkflowState` 容易被误解为“Workflow 定义/工作流页的状态”。建议内部改为 **`TurnState` / `WorkflowRunState`**；用户侧显示为“运行循环状态 / 工作流程状态”。但命名可改，**两个 FSM 必须隔离的权限边界不能改**。

## 1. 先用“躯壳 / 封装 / 智能表现”重述层级（不否定你的说法）

### 1.1 生命躯壳：让智能“有地方发生”

你说的“躯壳”，在设计上对应 **L0 harness runtime + L0.5 事件/队列分类**：

```text
生命躯壳（L0 + L0.5）
  心跳/节律器：驱动 turn 循环
  反射：PENDING/REQUEST/WAIT/CALL/PROCESS
  神经/信号：CI / TCRR / ERR 队列，高优/保序
  感官与手脚：模型服务、ToolsRouter、上下文、前端、观测
  自我保护：状态探针、watcher 超时、重试/错误
  信号分类：Event 信封 + Task/Apply/Communication 队列项（L0.5）
```

它能做的是：**持续运行、接收输入、调用工具、等待、处理、恢复/中断**。
它不负责：目标、角色、验收、记忆、team 组织、UI 意义。

> 你的判断“有了躯壳才表现出选择等智能”在**顺序**上是对的：没有循环和输入输出，模型没有可发生行为的载体。但“选择”本身来自模型 + 框架约束，不是躯壳的第五个状态。

### 1.2 上一层框架封装：让选择“有边界和规矩”

你说的“上一层框架封装”，对应 **L1 单 agent 框架**：

```text
框架封装（L1）
  RoleSpec：角色模板（职责/默认能力/默认验收模板）
  PersonalFramework：身份画像、persona、tools 绑定、上下文必读、记忆卡引用
  WorkflowDefinition：工作循环/验收规则（D-284 的 Workflow FSM）
  Agent + Generation：身份 + 这一代运行实例
```

它能做的是：**定义“这个 agent 是谁、能做什么、按什么规矩做事、什么算完成”**。
它不负责：单次 turn 的 request/wait/tool 循环（那是躯壳），也不负责跨 agent 通信/组织（L2/L3）。

### 1.3 智能表现：不是一层对象，是行为表现

你说的“做选择等智能”，更准确的位置是：

```text
智能表现 = 模型在“躯壳 + 框架封装”约束下产生的行为
           （选择、规划、解释、适应、取舍）
```

- 它不是可编辑的实体，也不是一个可存储的“智能层”；
- 它通过**行为、证据、trace、UI**被观察；
- 同样的躯壳 + 不同框架/模型，会表现不同；
- 不能把“智能”直接写成第五个状态或一个 schema 对象；否则会把“表现”误当“结构”。

### 1.4 再往上：通信/组织/观察

- **L2 Protocol/Channel**：agent 之间的“社会接口/通信器官”；message 可正式化，control 仍 BLOCKED。
- **L3 Team**：多个“躯壳+框架”的组织（成员/角色/通道/任务/协议）；架构图是投影。
- **L4 UI/投影**：观察窗/仪表盘；显示真实状态，不制造智能，也不写回。

## 2. `HarnessState` / `WorkflowState` 合理吗？

### 2.1 判断

| 名称 | 现在是什么 | 问题 | 建议 |
|---|---|---|---|
| `HarnessState` | 五状态枚举的内部类型名（PENDING/REQUEST/WAIT/CALL/PROCESS） | “Harness 的状态”听起来像整个 runtime（含队列/调度）的状态，实际只是**一次 turn 的状态**；`PENDING` 又是 turn 终态，容易与 Workflow `idle` 混淆 | 内部改 **`TurnState`**；`harness` 保留为组件/层名，不用于状态枚举 |
| `WorkflowState` | D-284 WorkflowRun 的状态枚举（idle/executing/acceptance/completed…） | “Workflow”在 Chorus 已指工作流页/WorkflowDefinition；`WorkflowState` 会被误解为“定义状态”或“页面状态”，实际是**一次 run 的状态** | 内部改 **`WorkflowRunState`**；`WorkflowDefinition` 与 `WorkflowRun` 分开命名 |
| 用户侧文案 | 目前直接暴露英文/技术名 | 用户看到 “HarnessState/WorkflowState” 不知道在说什么 | 用户侧用“运行循环状态 / 工作流程状态”；“躯壳心跳 / 做事进度”可作辅助文案，不作正式 schema 名 |

> 结论：**这两个名字是“技术内部名”，不是用户侧名**。`HarnessState` 可以作为过渡兼容名保留，但更准确的是 `TurnState`；`WorkflowState` 建议改 `WorkflowRunState`，避免与“Workflow 定义/页面”冲突。命名可改，隔离不能改。

### 2.2 2–3 组命名候选与取舍

| 方案 | 内部名 | 用户侧显示 | 优点 | 缺点 | 适用 |
|---|---|---|---|---|---|
| **A 保守（少改动）** | `HarnessState` / `WorkflowState` | 运行状态 / 工作流状态 | 现有文档/代码改动最小 | `HarnessState` 太宽；`WorkflowState` 与页面/定义混淆；用户仍不懂 | 仅过渡期 |
| **B 精确（推荐）** | **`TurnState` / `WorkflowRunState`** | **运行循环状态 / 工作流程状态** | 时间尺度明确（turn vs run）；避免“Workflow=页面/定义”；与 `WorkflowRun` 对象对齐 | 需改文档/schema；`Turn` 需先定义 | 正式 schema/UI |
| **C 用户隐喻（仅文案）** | `ShellState` / `WorkState`（或 `BodyState`/`TaskState`） | 躯壳状态 / 做事状态 | 贴近用户语言、好记 | “躯壳”是隐喻，不适合作为长期 schema；`WorkState` 仍宽 | 用户侧/教学文案，不作内部名 |
| **D 最长最明确** | `HarnessTurnState` / `WorkflowRunState` | 本轮运行状态 / 工作流程状态 | 无歧义 | 名字长；代码/文档啰嗦 | 需要极致精确时 |

**建议**：

- 内部：**B（`TurnState` / `WorkflowRunState`）**；若担心 `Turn` 与 DSH turn 概念冲突，用 **D 的 `HarnessTurnState`**。
- 用户侧：**“运行循环状态 / 工作流程状态”**；“躯壳心跳 / 做事进度”只作解释，不作正式字段。
- 保留 `Harness` 作为**层/组件名**（Harness runtime），不要让 `HarnessState` 继续承担五状态类型名。

## 3. “躯壳 → 框架封装 → 智能表现”映射到 L0–L4

| 用户语言 | 系统层 | 内容 | 类比 | 不负责 |
|---|---|---|---|---|
| **生命躯壳** | **L0 harness runtime** | turn 五状态、CI/TCRR/ERR 队列、节律器、状态探针、watcher、模型/工具/上下文/前端/观测 adapter | 心跳、反射、感官、手脚 | 目标、角色、验收、team、UI 意义 |
| 躯壳的“神经/信号分类” | **L0.5 Event/Queue taxonomy** | Event 信封；Task/Apply/Communication 队列项；harness/work/change/communication/workflow 分流 | 神经信号分类 | 不是独立“器官”；是跨层分类 |
| **上一层框架封装** | **L1 单 agent 框架** | RoleSpec、PersonalFramework（身份/画像/tools/上下文/记忆）、WorkflowDefinition、Agent+Generation | 性格、习惯、角色、做事规矩、验收标准 | 不负责 turn 调度；不负责通信/组织 |
| 社会接口 | **L2 Protocol/Channel** | Protocol 规则、Channel 实例、communication events；message 先行 | 语言/社交器官 | 不定义 control 语义（BLOCKED） |
| 组织 | **L3 Team** | 成员/角色/通道/任务/协议；架构图投影 | 群体/组织 | 不替代单 agent 选择 |
| 观察窗 | **L4 UI/投影** | 架构图、agent 页、工作流页、trace/queue 展示 | 仪表盘/窗口 | 不制造状态、不写回、不冒充智能 |
| **智能表现** | **非层（emergent）** | 模型在躯壳+框架约束下的选择/规划/解释/适应 | 行为表现 | 不可单独编辑/存储为一个 schema 对象 |

> 一句话：**躯壳让行为发生，框架让行为有边界，智能表现是行为本身；team/UI 只是组织和观察它。**

## 4. 两个 FSM 为什么必须隔离（重新解释，不重复 T-0089）

### 4.1 不是“名字不同”，是“权限边界不同”

| 维度 | Harness FSM（躯壳） | Workflow FSM（框架） |
|---|---|---|
| **所有权** | 运行时/单写者事件循环拥有“现在执行到哪” | Workflow engine 拥有“这项工作算不算完成” |
| **时间尺度** | 一次 turn（快时钟/心跳） | 一项工作（慢时钟/任务节奏） |
| **失败语义** | 模型/工具/传输失败（ERR） | 工作失败/返工/验收失败 |
| **持久化** | 会话级 turn 状态/队列 | WorkflowRun（runId/revision/history） |
| **可打断性** | probe/watcher 可中断 turn | 通过 workflow 规则暂停/取消/返工，不直接改 turn 内部 |
| **审计** | 每 turn 的 transition/trace | 每 run 的 transition/验收/证据 |
| **错误合并后果** | 把“turn 报错”当“任务失败” → 任务无法重试/验收错乱 | 把“任务完成”当“turn 完成” → 模型还没回完就验收 |

**隔离的本质**：躯壳管“怎么跑”，框架管“为什么跑/什么算跑完”。两者通过事件/命令协作，但**不能互相写对方的状态**。

### 4.2 两个时钟，而不是两个名字

- **快时钟（躯壳）**：PENDING→REQUEST→WAIT→CALL→PROCESS，以毫秒/秒计；中断、超时、重试都在这里。
- **慢时钟（框架）**：idle→context_loading→executing→awaiting_result→acceptance→completed，以任务/分钟计；跨多个快时钟周期。

> 隔离是为了让“快时钟的抖动”不污染“慢时钟的验收”；命名只是标签。即使把 `HarnessState` 改名成 `TurnState`、`WorkflowState` 改名成 `WorkflowRunState`，隔离仍然成立。

### 4.3 协作而非合并

```text
Workflow engine（慢） --turn.request--> Harness（快）
Harness --turn.started/response/tool.result/completed/failed--> Workflow engine
```

- 只通过事件/命令交互；带 `runId/turnId/toolCallId` 关联；
- Workflow engine 不直接改五状态；harness 不直接改 WorkflowRun 状态；
- 这样 trace 能同时看到“这一轮发生了什么”和“这项工作走到哪”，但不会把两层状态混成一个。

## 5. control 通信：仍 BLOCKED

- 本文不定义 control 的动作、字段、生命周期、边语义、优先级。
- 状态探针/watcher 是 **harness 内部 turn 抢占/超时**，不是 agent 间 control 通信；不要把 probe 当 control。
- control 将来仍在 **Protocol（规则）/ Channel（实例）/ Event（观测）** 层；具体语义等用户理解 harness/框架后另行裁决。

## 6. 最多 3 个待用户问题

| # | 问题 | 建议默认 |
|---|---|---|
| Q1 | 是否接受内部命名从 `HarnessState`/`WorkflowState` 改为 **`TurnState`/`WorkflowRunState`**（或 `HarnessTurnState`/`WorkflowRunState`），用户侧显示“运行循环状态/工作流程状态”？ | 接受；`Harness` 保留为层名，不再作五状态类型名 |
| Q2 | 是否接受“智能表现”**不是一层对象**，而是模型在躯壳+框架约束下的行为表现，只能通过行为/证据/UI 观察，不能单独编辑/存储？ | 接受；不把“智能”写进 schema |
| Q3 | “生命躯壳/框架封装”是否只作**用户侧解释隐喻**，正式 schema 仍用 harness/runtime + personal framework；还是要把“躯壳/框架”正式采用为领域术语？ | 只作解释/文案；正式 schema 用技术名，避免隐喻漂移 |

> 若 Q1–Q3 接受默认，可进入 v0.5 规格修订（harness 层 + 命名/文案 + 双 FSM 嵌套契约）；仍不实现。

## 7. 不声称与边界

- 本文不是正式命名决策或 schema；命名候选供用户/Lead 选择。
- 不声称“躯壳设计已合理/不合理”；只说明它作为运行时底座的映射与缺口，最终合理性要靠 Harness Contract + 实现/验证。
- 不定义 control 通信语义；不声称 control 已解阻。
- 不改产品代码/测试/todo/decisions/任务状态/索引。

## 变更记录

| 日期 | 变更 | 作者 |
|---|---|---|
| 2026-12-01 | 首版：用“躯壳/框架封装/智能表现”重述层级；`HarnessState`/`WorkflowState` 命名判断与 4 组候选；L0–L4 映射；双 FSM 隔离的权限/时钟解释；Q1–Q3 | agent-framework-mentor（T-0090） |
