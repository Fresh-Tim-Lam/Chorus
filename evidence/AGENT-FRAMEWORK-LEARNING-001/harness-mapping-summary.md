# Harness 状态机映射简报（5 分钟版）：为什么“从单 agent 往上堆”是对的

> **用途**：用大白话回答用户《最小 Harness MVP v2》与 v0.4 的关系：harness 是否应成为正式化顺序的底层、五个状态和 D-284 Workflow FSM 怎么嵌套、CI/TCRR/ERR 与 agent 队列项怎么分、scheduler/probe/watchdog 还缺什么、下一步修订哪里。**不定义 control 通信语义**（D-282 仍 BLOCKED）。
> **目标读者**：用户（主要）、Lead（转达）。
> **关联文档**：[`../../docs/research/agent-framework/harness-state-machine-mapping.md`](../../docs/research/agent-framework/harness-state-machine-mapping.md)（完整映射）、[`../../docs/research/agent-framework/editable-mvp-spec.md`](../../docs/research/agent-framework/editable-mvp-spec.md)（v0.4）、[`../../docs/research/agent-framework/domain-model-draft-analysis.md`](../../docs/research/agent-framework/domain-model-draft-analysis.md)、[`harness-state-machine-mvp-user-draft.html`](harness-state-machine-mvp-user-draft.html)、[`harness-mvp-user-direction-d288.md`](harness-mvp-user-direction-d288.md)、[`queue-item-explanation-d287.md`](queue-item-explanation-d287.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-284 / D-287 / D-288。
> **状态**：简报 v1（2026-12-01，agent-framework-mentor，T-0089）；只分析、不实现；control 仍 BLOCKED。

## 一、一句话结论

**应该从单 agent harness 往上堆，而且它应成为正式化顺序的 P0 运行时底座。** 但不能只堆 harness：还要同时定 Event/Queue 分类，否则又会把 turn 事件、任务、apply、通信混成一锅。

正确顺序：

```text
harness（turn-level 执行底座）
→ Event/Queue 分类（跨层）
→ 单 agent 框架（RoleSpec/PersonalFramework/Agent + Workflow FSM）
→ Protocol/Channel（message 先行；control BLOCKED）
→ Team（成员/角色/通道/任务；架构图投影）
→ UI 视图（只读）
```

v0.4 是“从上往下”写的（先架构图/个人视图/editagent）；v0.5 应补上底层并重排，但不是推翻 v0.4。

## 二、两个 FSM：不要合并

| | Harness FSM（你的稿） | Workflow FSM（D-284） |
|---|---|---|
| 管什么 | 一次 turn 的模型/工具循环 | 一项工作从开始到验收完成 |
| 状态 | PENDING / REQUEST / WAIT / CALL / PROCESS | idle / context_loading / executing / awaiting_result / acceptance / completed + 异常 |
| 时间尺度 | 一次模型请求-响应-工具循环 | 可跨多个 turn |
| 谁驱动 | harness 调度器/事件循环 | workflow engine（按 WorkflowDefinition） |
| 关系 | **WorkflowRun 可包含多个 harness turn**；harness turn 不能包含多个 WorkflowRun | |

**嵌套示例**：

```text
一项工作（WorkflowRun）
  executing/awaiting_result
    → harness turn 1：PENDING→REQUEST→WAIT→CALL→PROCESS→PENDING
    → harness turn 2：PENDING→REQUEST→WAIT→...→PENDING
  acceptance → completed
```

注意：

- 你的 `PENDING` 是“这个 turn 结束/待命”，不是 Workflow 的 `idle`（没有工作）。建议命名隔离：`HarnessState.PENDING` vs `WorkflowState.idle`。
- Workflow 的 `awaiting_result` ≠ harness 的 `WAIT`：WAIT 是等模型响应；awaiting_result 是等工作/工具结果，可能跨多个 harness 状态。
- harness 的 PROCESS 只处理模型返回，**不判断业务验收**；验收仍由 Workflow engine/reviewer 判。

## 三、CI / TCRR / ERR 与 agent 队列项

**CI/TCRR/ERR 是 harness 内部事件/队列，不是 agent 的 Task/Apply/Communication 队列项。**

| 你的概念 | 属于 | 不是 |
|---|---|---|
| CI 正文输入 | harness 输入事件 + 队列（FIFO） | 不是 TaskItem；不是通信事件 |
| TCRR 工具结果 | harness 高优事件 + 队列 | 不是 TaskItem；不是 apply |
| ERR 模型/传输异常 | harness 高优事件 + 队列 | 不是 TaskItem；不是通信 |
| TaskItem | agent 工作队列 | 不是 CI；由 adapter 转成 CI 给 harness |
| ApplyRequestItem | agent apply 队列 | 不进 harness turn；由 apply worker 处理 |
| CommunicationItem | agent 收件箱 | 消息可由 adapter 转成 CI；control 未定义 |

一句话：**harness 队列处理“这一轮怎么跑”；agent 队列处理“接下来做什么工作/改什么/收什么通信”。**

分流规则：

1. TCRR/ERR 只进 harness 队列，绝不进 agent 工作队列。
2. Task/Communication 要经 adapter 变成 CI；Apply 连 CI 都不进。
3. 事件用 `category` + `stream` 分开：`harness` / `work` / `change` / `communication` / `workflow`；不能只靠 `source/type`。
4. 同一个 `toolcall_id` 的 TCRR 幂等；迟到结果要隔离，不能重复处理。

## 四、节律器 / 状态探针 / watcher：Chorus 还缺什么

| 你的组件 | 作用 | Chorus 现状/缺口 | 风险 |
|---|---|---|---|
| 节律器 | 驱动下一个事件、空闲轮询、挂起/重启 | 有运行时事件，但没有显式 turn 调度契约 | 空转、顺序不稳、无背压/饥饿保护 |
| 状态探针 | 从内核回探队列，任意状态可打断 | 缺统一 probe API；cancel/interrupt 分散 | 重入/竞态、丢事件、回放断层 |
| watcher bark | 工具超时快通道回 REQUEST，不产 TCRR | 超时分散，缺统一 watcher registry | 迟到 TCRR 重复、重试风暴、trace 缺口 |
| 观测/trace | 状态跳转与异常落盘回放 | 有事件日志，但不保证 turn 状态/快路径全记 | 回放不完整，无法证明真实执行 |

**结论**：v0.5 应先写 **Harness Contract（不是实现）**：五状态、队列分区、调度顺序、probe 命令、watcher 注册、trace 必记、错误/重试预算。否则直接堆 Workflow/Team/UI，会出现“状态只是展示，不是执行”的风险。

## 五、下一步：v0.5 要改哪里

| v0.4 位置 | v0.5 建议 |
|---|---|
| 标题/状态 | 升 v0.5；明确 harness → agent → protocol/channel → team → UI |
| §0 | 加 D-288 harness 方向、D-287 queue taxonomy 部分结果 |
| 新增 Harness 层 | 五状态、CI/TCRR/ERR、节律器、探针、watcher、外部 adapter、Harness Contract |
| 新增 Event/Queue 分类 | Event 信封 + Task/Apply/Communication 队列项 + harness stream |
| §2 架构图 | 节点加 harnessState/turnId 可选运行态；明确架构图是 team/channel 投影 |
| §3 个人视图 | 加 harness runtime（turn 状态/队列/watcher），与 WorkflowRun 分开展示 |
| §5.11 Workflow FSM | 加“与 Harness FSM 嵌套契约”，明确不合并 |
| §6/§7/§8 | D-215 边界不变；剩余问题改为 harness/FSM/queue；冲突表加 D-287/D-288 |

## 六、最多 3 个待确认问题

| # | 问题 | 建议默认 |
|---|---|---|
| Q1 | 是否同意把单 agent harness 作为正式化 **P0 运行时底座**，v0.4 升 v0.5 重排为 harness→单 agent→protocol/channel→team→UI？ | 同意；先写 Harness Contract + Event/Queue taxonomy |
| Q2 | 是否接受两个 FSM **嵌套但不合并**（harness turn-level 五状态 vs workflow task-level）并用 `HarnessState.PENDING` / `WorkflowState.idle` 隔离命名？ | 接受；WorkflowRun 可跨多个 harness turn |
| Q3 | 是否接受 CI/TCRR/ERR 为 harness-only 事件，Task/Apply/Communication 为 agent 队列项，由 adapter 将 Task/Communication 转成 CI（apply 不进 harness）？ | 接受；TCRR/ERR 不进 agent 工作队列；control 仍 BLOCKED |

> 若 Q1–Q3 接受默认，可进入 v0.5 规格修订与 Harness Contract 正式化；仍不实现。

## 七、control 通信

仍 **BLOCKED**。你的“状态探针可打断”是 **harness 内部 turn 抢占**，不是 agent 间 control 通信；不能把 probe/watchdog 当 control。control 将来落在 Protocol/Channel/Event 层，但本文不定义其动作/字段/生命周期。

## 八、建议阅读顺序

1. 本简报；
2. [`harness-state-machine-mapping.md`](../../docs/research/agent-framework/harness-state-machine-mapping.md) §2（双 FSM 嵌套）；
3. 同文 §3（CI/TCRR/ERR 映射）与 §4（scheduler/probe/watcher 缺口）；
4. 同文 §5（v0.5 修订清单）。

## 变更记录

| 日期 | 变更 | 作者 |
|---|---|---|
| 2026-12-01 | 首版：harness 作为 P0 底座、双 FSM 嵌套、CI/TCRR/ERR 分流、调度/探针/watcher 缺口、v0.5 修订清单、Q1–Q3 | agent-framework-mentor（T-0089） |
