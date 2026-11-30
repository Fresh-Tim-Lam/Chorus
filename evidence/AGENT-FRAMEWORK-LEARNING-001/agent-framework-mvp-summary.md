# 单 agent 框架 MVP 设计简报 v0.2（5 分钟版）

> **用途**：让用户理解「一个 agent 的个人框架」由什么组成、编辑后为什么是“同一个身份的新 generation”、工作循环/验收如何由系统真执行（D-284），以及它和团队架构图/agent 页个人视图/editagent 的关系；理解后才有条件裁决 control 通信语义（仍 BLOCKED）。
> **目标读者**：用户（主要）、Lead（转达）。
> **关联文档**：[`../../docs/research/agent-framework/agent-framework-mvp-design.md`](../../docs/research/agent-framework/agent-framework-mvp-design.md)（完整设计 v0.2）、[`../../docs/research/agent-framework/editable-mvp-spec.md`](../../docs/research/agent-framework/editable-mvp-spec.md)（v0.4 总规格，Workflow FSM 见 §5.11）、[`d3-plain-language.md`](d3-plain-language.md)、[`d284-executable-workloop.md`](d284-executable-workloop.md)、[`mvp-defaults-rulings-d282.md`](mvp-defaults-rulings-d282.md)、[`../../todo/plan.md`](../../todo/plan.md) §通信边/control。
> **状态**：简报 v0.2（2026-11-30，agent-framework-mentor，T-0086 + T-0087 同步）；只设计、不实现；D-284 已把工作循环/验收改为可执行 Workflow FSM；control 通信仍 **BLOCKED**。

## 一、一句话理解

**一个 agent = 一个稳定身份 + 一个当前 generation；generation = 一套个人框架定义 + 一个运行 session + 一段历史。**

- 编辑“个人组成” → 同一个 agent 进入**新 generation**（身份不变，session 换新，旧代保留）。
- 编辑记忆卡 → 当前 agent **不会立刻变**，下一次 generation 才生效。
- 团队分配（domain/group）不是个人框架字段，走团队层原地改。

## 二、五类单元：分别是什么、在哪一层

| 单元 | 它是什么 | 属于哪层 | 编辑后 |
|---|---|---|---|
| **身份画像** | 名字/角色/画像/描述；agentId 稳定 | 定义；运行态显示当前 generation；历史记谱系 | 名字/角色/画像 → 新 generation；description 可原地 |
| **tools** | 这个 agent 绑定哪些工具、审批、最高风险 | 定义；运行态是实际工具集快照；历史是调用/审批审计 | 新 generation（工具集在会话创建时固定） |
| **上下文必读** | 必读清单、共同必读、记忆卡引用、注入策略 | 定义；运行态是实际装配上下文；历史是读取证据 | 新 generation；“必读”≠“已读”，视图分开显示 |
| **工作循环/验收** | **可执行 Workflow FSM**：状态/转换/守卫/异常/权限 + 验收标准/证据/评审人（D-284） | 定义是 WorkflowDefinition；运行态是 WorkflowRun（真实 state/revision/status）；历史是 transition/验收审计 | 新 generation；旧 run 钉旧版本；系统真执行，不是说明书 |
| **记忆卡** | 确认事实/失败路径/坑/被推翻假设 | **历史**（内容）；引用/注入策略才是定义；运行态是注入快照 | 改内容 → 下一次 generation；改策略 → 新 generation |

> 重点：五类单元不全是“定义”。记忆卡内容是历史，session/WorkflowRun/快照是运行态；把它们都塞进“可编辑定义”会造出假语义。

## 三、工作循环/验收：系统真执行（D-284）

```text
待命 → 读上下文 → 执行（调工具）→ 等结果 → 验收 → 完成
异常：blocked / failed / cancelled；验收失败 → 返工（有次数上限）
```

- 状态、转换、守卫、异常、权限、审计、回滚都进入 MVP 语义（最小 schema 见 spec §5.11）。
- agent 不能跳步、不能越权调用工具、不能自批验收；验收由系统 criteria + reviewer 判定。
- 旧 run 钉旧 WorkflowDefinition 版本；定义变更走新 generation；active run 未结束时 apply 排队。

## 四、编辑后为什么是“新 generation”

```text
inspect → propose（校验+diff）→ 高风险字段审批 → apply
  → 目标 idle（含无 active WorkflowRun）：立即；忙：进任务队列，由 worker 在 idle 时执行
  → B 类（身份组成/tools/必读/WorkflowDefinition）：同一 agentId，新建 g+1
       新 session；seed = 记忆卡快照 + 有界最终状态摘要 + 必读清单
       旧 generation 退役但保留 session/记忆卡/审计
  → C 类（记忆卡内容）：写卡，当前 generation 不变，下一次 generation 生效
  → A 类（description 等纯元数据）：原地改，不换 generation
```

- **“同一个 agent”**：id/名字/角色身份不变，变的是 generation（定义 + session）。
- **不是同一个 session 热改**：DSH 的 preset/model 在会话创建时固定。
- **不是新 agent**：不换身份、不丢历史。
- **回滚**：前向回滚；旧的 WorkflowRun 历史保留，不复活旧 session 当 active。

## 五、你会看到什么（只读个人视图）

从团队架构图的 **agent 节点下钻到 agent 页**（D-283 D5）进入，页面分：

```text
身份画像 | tools | 上下文必读 | 工作循环/验收（FSM 定义 + 当前 run） | 记忆卡 | 运行态 | 历史
```

- 每个字段标来源（定义/运行态/历史）与状态（present / explicit-none / unknown / failed）；
- 工作循环页显示 WorkflowDefinition 与 WorkflowRun 真实状态/转换历史，不是“写给 agent 的说明书”；
- “必读”与“实际读过”分开显示；没有编辑按钮；编辑由 agent 调 `editagent`（architecture 组）；
- 与团队架构图共享 `agentId / definitionRevision / generation`。

## 六、和团队架构图、editagent 的关系

```text
团队架构图（成员节点 + 通信边，实时）
      │ 点节点
      ▼
agent 页（含个人框架视图：五类单元 + 运行态 + 历史，只读）
      ▲
      │ 同一 agentId / revision / generation
editagent（architecture 组，唯一写个人定义与通信设定的工具）
```

- 团队图回答“团队长什么样、谁和谁通信”；
- agent 页个人视图回答“这个 agent 由什么组成、怎么工作、现在跑到哪一步”；
- editagent 是写入口，不画图；临时通信边是观察事实，不能手改。

## 七、已确认 & 剩余 3 个待你确认

**已确认**：D1 同一身份+新 generation；D2 五类单元分层；D4 变更/new generation 规则；D5 架构节点下钻 agent 页；D3 工作循环/验收由系统真执行（D-284）。

**剩余 3 个**（默认值，可接受默认后进入设计/实现拆分）：

| # | 待确认 | 默认 |
|---|---|---|
| R1 | **D-215 的 UI 只读条款是否继续保留？**（页签「工作流」、只读查看/筛选/缩放+悬浮详情、不写回/不派发） | 全部保留；FSM 在后端执行，工作流页不动；若改 UI 需另开决策并逐条 supersede |
| R2 | **Workflow FSM 的最小状态集与验收权限是否接受？** | 接受 §5.11 默认：待命→读上下文→执行→等结果→验收→完成 + 异常态；验收由系统 criteria + reviewer 判定，agent 不能自批 |
| R3 | **运行中 run 与定义变更规则是否接受？** | 旧 run 钉旧版本；新 run 用新 generation；active run 未结束时 apply 排队 |

> **D-215 的说明**：D-284 只 supersede“工作循环/验收”的语义边界（只读投影/不定义状态集合/不定义转换/不冒充 FSM）；**UI 只读条款没有被 supersede**，默认保留，需你确认（R1）。这一区分很重要：FSM 真执行 ≠ 工作流页可编辑。

## 八、control 通信：仍 BLOCKED，本文不回答

- D-282 已把 control 通信语义标为 **BLOCKED**；D-283/D-284 不解除。
- 本文**不定义** control 的动作、边字段/生命周期/优先级，也不把 control 写进个人框架。
- 理解本文（含 Workflow FSM）后，Lead 会单独就 control 通信提问；在那之前保持 BLOCKED。

## 九、建议阅读顺序

1. 本简报；
2. [`agent-framework-mvp-design.md`](../../docs/research/agent-framework/agent-framework-mvp-design.md) §2（身份/generation/四层）与 §3.4（工作循环 FSM）；
3. [`editable-mvp-spec.md`](../../docs/research/agent-framework/editable-mvp-spec.md) §5.11（FSM 最小 schema）与 §6（D-215 supersede/保留清单）；
4. 本简报 §七（R1–R3）。

## 变更记录

| 日期 | 变更 | 作者 |
|---|---|---|
| 2026-11-30 | 首版：单 agent 五类单元 + 四层 + 新 generation + 个人视图 + 5 决策点；control 保持 BLOCKED | agent-framework-mentor（T-0086） |
| 2026-11-30 | v0.2：D-284 后同步——工作循环/验收改为可执行 Workflow FSM；D1/D2/D4/D5 确认；剩余 R1–R3；D-215 有限 supersede 说明；control 仍 BLOCKED | agent-framework-mentor（T-0087） |