# 单 agent 框架 MVP 设计简报（5 分钟版）

> **用途**：让用户先理解「一个 agent 的个人框架」由什么组成、编辑后为什么是“同一个身份的新 generation”、它和团队架构图/个人视图/editagent 的关系；理解后才有条件裁决 control 通信语义（当前 BLOCKED）。
> **目标读者**：用户（主要）、Lead（转达）。
> **关联文档**：[`../../docs/research/agent-framework/agent-framework-mvp-design.md`](../../docs/research/agent-framework/agent-framework-mvp-design.md)（完整设计）、[`../../docs/research/agent-framework/editable-mvp-spec.md`](../../docs/research/agent-framework/editable-mvp-spec.md)（v0.3 总规格，v0.4 待修订）、[`mvp-defaults-rulings-d282.md`](mvp-defaults-rulings-d282.md)、[`../../todo/plan.md`](../../todo/plan.md) §通信边/control。
> **状态**：简报 v1（2026-11-30，agent-framework-mentor，T-0086）；只设计、不实现；control 通信仍 **BLOCKED**。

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
| **工作循环/验收** | 接任务→步骤→停止→交接；验收标准/证据/评审人 | 定义（声明式 SOP）；运行态是当前任务/阶段；历史是任务/证据/评审 | 新 generation；**不是可执行 FSM**，不自动跑 |
| **记忆卡** | 确认事实/失败路径/坑/被推翻假设 | **历史**（内容）；引用/注入策略才是定义；运行态是注入快照 | 改内容 → 下一次 generation；改策略 → 新 generation |

> 重点：五类单元不全是“定义”。记忆卡内容是历史，session/任务/快照是运行态；把它们都塞进“可编辑定义”会造出假语义。

## 三、编辑后为什么是“新 generation”

```text
inspect → propose（校验+diff）→ 高风险字段审批 → apply
  → 目标 idle：立即；忙：进任务队列，由 worker 在 idle 时执行
  → B 类（身份组成/tools/必读/工作循环）：同一 agentId，新建 g+1
       新 session；seed = 记忆卡快照 + 有界最终状态摘要 + 必读清单
       旧 generation 退役但保留 session/记忆卡/审计
  → C 类（记忆卡内容）：写卡，当前 generation 不变，下一次 generation 生效
  → A 类（description 等纯元数据）：原地改，不换 generation
```

- **“同一个 agent”**：id/名字/角色身份不变，变的是 generation（定义 + session）。
- **不是同一个 session 热改**：DSH 的 preset/model 在会话创建时固定；热改会让同一会话前后组成不一致。
- **不是新 agent**：不换身份、不丢历史。
- **回滚**：前向回滚——用旧定义造新 generation，不复活旧 session 当 active。

## 四、你会看到什么（只读个人视图）

从团队架构图的 agent 节点**下钻**进入，页面分：

```text
身份画像 | tools | 上下文必读 | 工作循环/验收 | 记忆卡 | 运行态 | 历史
```

- 每个字段标来源（定义/运行态/历史）与状态（present / explicit-none / unknown / failed）；
- “必读”与“实际读过”分开显示；缺失写“未记录/未接入”，不推断；
- 没有编辑按钮；编辑由 agent 调 `editagent`（architecture 组）完成；
- 与团队架构图共享 `agentId / definitionRevision / generation`，不各说各话。

## 五、和团队架构图、editagent 的关系

```text
团队架构图（成员节点 + 通信边，实时）
      │ 点节点
      ▼
个人框架视图（五类单元 + 运行态 + 历史，只读）
      ▲
      │ 同一 agentId / revision / generation
editagent（architecture 组，唯一写个人定义与通信设定的工具）
```

- 团队图回答“团队长什么样、谁和谁通信”；
- 个人视图回答“这个 agent 由什么组成、怎么工作”；
- editagent 是写入口，不画图；临时通信边是观察事实，不能手改。

## 六、需要你理解的 5 个决策点（附建议）

| # | 决策点 | 建议 |
|---|---|---|
| D1 | 是否接受“同一身份 + 新 generation”作为 agent 变化单位？ | 接受；记忆靠记忆卡+摘要续接，不是同一段对话 |
| D2 | 五类单元的分层是否认可？（记忆卡=历史；session/任务/快照=运行态） | 认可；否则会把历史当定义 |
| D3 | 工作循环/验收 MVP 是否是“声明式 SOP、不执行、不冒充 FSM”？ | 是；运行态只投影真实任务/会话 |
| D4 | 哪些变更必须新 generation、哪些可原地？ | 身份组成/tools/必读/工作循环→新代；description 原地；记忆卡下次生效 |
| D5 | 个人视图是否从架构图节点下钻、与团队视图共享同一 revision？ | 是；个人视图是详情，不另建事实源 |

## 七、control 通信：仍 BLOCKED，本文不回答

- D-282 已把 control 通信语义标为 **BLOCKED**；前置是“Agent 框架 MVP 设计完成 + 用户理解”。
- 本文**不定义** control 的动作（不列举、不预设），也不定义 control 边字段/生命周期/优先级。
- 原因：control 是 agent 之间的交互，不属于单个 agent 的个人框架；先理解“一个 agent 由什么组成”，才能判断 control 控制的是什么。
- 理解本文后，Lead 会单独就 control 通信提问；在那之前它保持 BLOCKED。

## 八、建议阅读顺序

1. 本简报；
2. [`agent-framework-mvp-design.md`](../../docs/research/agent-framework/agent-framework-mvp-design.md) §2（身份/generation/四层）；
3. 同文 §3（五类单元）与 §4（四层映射总表）；
4. 同文 §5（generation 流程）与 §9（5 个决策点）。

## 变更记录

| 日期 | 变更 | 作者 |
|---|---|---|
| 2026-11-30 | 首版：单 agent 五类单元 + 四层 + 新 generation + 个人视图 + 5 决策点；control 保持 BLOCKED | agent-framework-mentor（T-0086） |
