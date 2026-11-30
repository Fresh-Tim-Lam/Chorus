# 单 agent 框架 MVP 设计（个人框架五类单元）

> **用途**：基于 D-277 Q5，设计「单个 agent 的个人框架」MVP：五类单元（身份画像、tools、上下文必读、工作循环/验收、记忆卡）分别是什么、属于定义/运行态/历史哪一层、编辑后如何生成新 generation，以及它与团队架构图、agent 页个人视图、`editagent` 的关系。**本文不定义 control 通信语义**（D-282 仍 BLOCKED）；目标是让用户先理解单 agent 框架，再裁决 control。
> **目标读者**：用户（理解后裁决 control）、Lead（派发/转达）、product-architect / team-architect（建模）、design-lead（个人视图）、dev-implementer（后续实现者）。
> **关联文档**：[`editable-mvp-spec.md`](editable-mvp-spec.md)（v0.4 总规格，Workflow FSM 见其 §5.11）、[`chorus-framework-gap.md`](chorus-framework-gap.md)、[`dsh-harness-concepts.md`](dsh-harness-concepts.md)、[`../../../todo/plan.md`](../../../todo/plan.md) §通信边/control（T-0086 前置）、[`../../../todo/decisions.md`](../../../todo/decisions.md) D-277 / D-279 / D-280 / D-281 / D-282 / D-283 / D-284、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/mvp-defaults-rulings-d282.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/mvp-defaults-rulings-d282.md)、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/d3-plain-language.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/d3-plain-language.md)、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/d284-executable-workloop.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/d284-executable-workloop.md)。
> **状态**：设计简报 v0.2（2026-11-30，agent-framework-mentor，T-0086 + T-0087 同步）；**只设计、不实现**；未改产品代码/测试/todo/decisions/任务状态/索引。v0.1 的“工作循环/验收只是声明式 SOP”已被 D-284 supersede：现在由系统真正执行的 Workflow FSM（§3.4 已同步）。control 通信仍 **BLOCKED**，本文不提供其语义。

## 0. 一句话结论

**一个 agent = 一个稳定身份 + 一个当前 generation；generation = 一套个人框架定义 + 一个运行 session + 一段历史。**

五类单元不在同一层：

- **定义（declare）**：身份画像、tools、上下文必读、工作循环/验收（v0.2 起为 Workflow FSM）、记忆卡的「引用与注入策略」；
- **运行态（runtime）**：当前 generation 的 session、实际工具集、装配后的上下文、当前任务/阶段、WorkflowRun 状态、记忆卡注入快照；
- **历史（history）**：generation 谱系、工具调用/审批审计、任务与证据、记忆卡内容（事实/失败/坑/被推翻假设）；
- **apply（变更过程）**：编辑定义 → 生成新 generation；改记忆卡内容 → 下一次 generation 生效。

**control 通信不在个人框架层**；它属于 agent 间通信（团队/架构层），其语义仍 BLOCKED，等用户读完本文后再裁决。

## 1. 为什么先设计单 agent 框架

D-282 把 `control` 通信语义标为 BLOCKED，前置条件是「Agent 框架 MVP 设计完成 + 用户理解」。原因是：control 是 agent 之间的行为，若不知道“一个 agent 由什么组成、能做什么、如何被修改”，就无法判断 control 到底控制的是什么（身份？工具？上下文？工作循环？还是运行时任务）。

因此本文只回答**单 agent 是什么**，并刻意**不回答**：

- control 通信的动作集合（不在此列举，避免提前框定）；
- control 的边如何显示、生命周期如何；
- control 与消息通信的区别与优先级。

这些留到用户理解本文后，由 Lead 另行提问与记录决策。

## 2. 单 agent 模型：身份、generation、四层

### 2.1 三个对象

```text
AgentIdentity（稳定身份，不变）
  └── GenerationRecord g0, g1, g2 ...（每次“个人组成”变更 +1）
        ├── PersonalFrameworkDefinition（该 generation 的定义快照）
        ├── Session（该 generation 的运行上下文）
        ├── RuntimeState（当前任务/阶段/工具快照/注入上下文）
        └── History（工具调用、任务、证据、记忆卡更新、apply 审计）
```

| 对象 | 含义 | 变化 |
|---|---|---|
| **AgentIdentity** | agent 的稳定身份：`agentId` + 名字 + 所属团队 | 名字可变但 id 稳定；改名记历史，不换身份 |
| **GenerationRecord** | 一次“重新装配”的单位：定义 revision + session + 状态 | 每次个人组成变更新建一代；旧代退役但保留 |
| **PersonalFrameworkDefinition** | 五类单元的定义快照（见 §3） | 由 `editagent` 修改；每次变更生成新 revision |
| **Session** | DSH 会话上下文 | 每个 generation 一个新 session；旧 session 保留供审计 |
| **RuntimeState** | 当前运行事实 | 随会话/任务变化，不是定义 |
| **History** | 追加事实 | 不删除；generation、工具、任务、证据、记忆卡、apply 记录 |

### 2.2 四层的职责（define / runtime / history / apply）

| 层 | 回答的问题 | 本设计中的载体 | 谁写 |
|---|---|---|---|
| **定义 declare** | 这个 agent 应该是什么样 | 个人框架定义（五类单元中的声明部分） | `editagent`（经审批/审计） |
| **运行态 runtime** | 它现在是什么样 | 当前 generation 的 session、工具快照、装配上下文、任务/阶段 | 运行时/投影，不由人直接写 |
| **历史 history** | 它发生过什么 | generation 谱系、工具调用、任务/证据、记忆卡内容、apply 审计 | 事件/审计追加，不删除 |
| **apply** | 如何从定义变成运行态 | 校验→审批→apply→新 generation（或队列） | `editagent` + apply worker |

> 关键区分：**apply 不是第四种存储**，而是“定义 → 运行态”的受控转换。定义、运行态、历史三者不能互相冒充：视图上必须标 `layer` 与 `source`。

### 2.3 generation 生命周期

```text
g0（初始）
  → 编辑个人定义（B 类）
  → 校验/审批
  → apply：同一 agentId，新建 g1
       ├── definitionRevision +1
       ├── sessionId = 新会话
       ├── seed = 记忆卡快照 + 有界最终状态摘要 + 必读清单
       └── status = active；g0.status = retired（session/历史保留）
  → 失败：g0 保持 active；g1 标 failed；不出现“旧代已退役、新代没起来”
```

## 3. 五类单元：分别是什么、在哪一层、编辑后怎样

### 3.1 身份画像（identity / persona）

| 维度 | 内容 |
|---|---|
| **定义（declare）** | `agentId`（稳定）、`name`、`description`、`roleId`/角色规范引用、`persona`（画像/人格/工作风格）、`domain/group` 的**展示引用** |
| **运行态（runtime）** | 当前 active generation、session、运行状态；当前角色/域在团队投影中的值 |
| **历史（history）** | 改名/改角色/改画像的 apply 记录；generation 谱系 |
| **apply** | 改 `name` / `roleId` / `persona` / `description` → **B 类：新 generation**（`description` 仅元数据可原地，见 §3.1.1）；`domain/group` 属团队分配，走 T 类 in-place，不在个人框架改（避免双重 ownership） |
| **MVP 边界** | 只编辑已有 agent 的画像与角色引用；不创建新 role 模板；不定义“人格评分” |

**3.1.1 元数据 vs 组成**：`description` 只用于列表/详情展示，不影响模型行为，可原地更新（A 类）；`name`/`roleId`/`persona` 会影响模型可见上下文，必须新 generation。

### 3.2 tools（能力绑定）

| 维度 | 内容 |
|---|---|
| **定义（declare）** | `bindingSource`（agent / role-template / absent）、`toolIds[]`、高风险审批记录（per-agent bindings，D-233）、`riskLevelMax` |
| **运行态（runtime）** | 当前 generation 实际可调用的工具集快照；工具调用结果/失败 |
| **历史（history）** | 工具调用事件、审批审计、绑定变更审计（D-238 writer） |
| **apply** | 绑定/解绑 toolIds → **B 类：新 generation**（工具集在会话创建时固定）；高风险绑定需 approvalRef；不直接在 JSON 里改（必须走封装 writer） |
| **MVP 边界** | 只编辑已有 tools registry 里的条目；不创建新工具、不写工具实现；未解析 tool id 显示 `unknown` + 原因，不伪造 |

> 为什么必须新 generation：DSH 的 preset/tool scope 在 session 创建时固定；同一 session 内换工具集会让上下文与能力前后不一致。

### 3.3 上下文必读（context required reads）

| 维度 | 内容 |
|---|---|
| **定义（declare）** | `commonReads`（团队共同必读，通常来自 AGENTS/契约）、`requiredReads[]`（该角色/agent 的必读路径/引用）、`memoryCardRefs[]`、注入策略（哪些进新 generation 的 seed） |
| **运行态（runtime）** | 当前 generation 启动时实际装配的上下文；session log；若可观测，记录“实际读取证据” |
| **历史（history）** | 读取事件/证据；上下文变化记录；generation 的 seed 快照引用 |
| **apply** | 改 `requiredReads`/注入策略 → **B 类：新 generation**；`commonReads` 由团队契约改，不在个人框架随意改 |
| **MVP 边界** | “必读”≠“已读”：视图必须分开显示 **declared required** 与 **observed read**；没有观测就写 `unknown/未接入`，不能把 required 当已发生 |

> 这是最容易造假的一类：编辑 requiredReads 后，新 generation 会把它作为 seed 输入；但“agent 真的读了吗”只能由运行态/历史证据回答。

### 3.4 工作循环 / 验收（workLoop / acceptance，D-284 后为可执行 Workflow FSM）

| 维度 | 内容 |
|---|---|
| **定义（declare）** | `WorkflowDefinition`：states（id/kind/entryGuards/exitGuards/allowedActions/timeout）、transitions（from/to/trigger/guards/effects/approval）、exceptions、acceptance（criteria/evidencePolicy/reviewer/pass/fail/maxRework）、permissions；最小 schema 见 `editable-mvp-spec.md` §5.11 |
| **运行态（runtime）** | `WorkflowRun`：当前 state/revision/attempts/status、当前任务、当前 turn/step、guard 求值结果、验收决策 |
| **历史（history）** | 每次 transition/拒绝/重试/验收/override 的追加审计；证据、评审 verdict、失败/返工记录 |
| **apply** | 改 WorkflowDefinition → **B 类：新 generation**；旧 run 钉旧定义版本、新 run 用新 generation；active run 未结束时 apply 入队/不换定义 |
| **MVP 边界** | **系统真执行**：state/transition/guard/exception/permission/audit/rollback 都进入 MVP；不是状态机 UI 展示，也不是给 agent 看的说明书。仅限单 agent、单 active run、顺序状态、有限返工；不做并行分支/子 workflow/control 通信 |

> D-284：工作循环的“循环”现在是**真实执行的 Workflow FSM**（待命→读上下文→执行→等结果→验收→完成 + 异常态）。系统按 state/transition 推进；agent 越权动作被拒；验收不能被 agent 自批。**“可执行 FSM”仅限个人框架工作循环/验收，不把整个工作流页 UI 改成可编辑**（D-215 UI 条款另议）。

### 3.5 记忆卡（memory card）

| 维度 | 内容 |
|---|---|
| **定义（declare）** | `memory.cardRef`（哪张卡）、注入策略（最大行数、包含哪些段、权限/authority 过滤） |
| **运行态（runtime）** | 当前 generation 启动时注入的记忆卡**快照**（只读）；当前 session 不会因卡片被改而变 |
| **历史（history）** | 记忆卡内容本身：确认事实/失败路径/坑/被推翻假设；authority 段（lead/human/self）；更新记录 |
| **apply** | 改卡片内容 → **C 类：写卡，下一次 generation 生效**（不换当前 session、不阻塞）；改注入策略 → **B 类：新 generation** |
| **MVP 边界** | 记忆卡不是“定义”，是历史/提示；注入快照才是运行态；编辑卡片不会让当前 agent 立刻“记住” |

> 这是用户最容易误解的一类：**改记忆卡 ≠ 改当前 agent 的记忆**。当前 session 的上下文已固定；新卡只影响下一次 generation 的 seed。

## 4. 四层映射总表

| 单元 | 定义（declare） | 运行态（runtime） | 历史（history） | apply 类 | 编辑后 |
|---|---|---|---|---|---|
| 身份画像 | agentId/name/description/roleId/persona | active generation、session、status | 改名/改角色/谱系 | A（description）/B（其余） | 元数据原地；组成新 generation |
| tools | toolIds/绑定来源/审批 | 实际工具集快照、调用结果 | 调用事件、审批/绑定审计 | B | 新 generation |
| 上下文必读 | commonReads/requiredReads/注入策略 | 实际装配上下文、读取证据 | 读取证据、seed 快照 | B | 新 generation |
| 工作循环/验收 | WorkflowDefinition（states/transitions/guards/exceptions/permissions/acceptance） | WorkflowRun（state/status/revision/attempts/验收决策） | transition/guard/验收/override 审计 | B | 新 generation；旧 run 钉旧版本 |
| 记忆卡 | cardRef/注入策略 | 注入快照 | 卡片内容/authority/更新记录 | C（内容）/B（策略） | 内容下一次 generation；策略新 generation |

> A 类 = 原地元数据（不影响模型行为）；B 类 = 新 generation；C 类 = 写历史/引用，下一次 generation 生效。

## 5. 编辑后如何生成新 generation（流程）

```text
1 inspect  → 取当前 generation、定义 revision、session 状态、队列状态、active WorkflowRun
2 propose  → 把改动写成受限 patch；校验：
               - 字段属于个人框架，且没有跨到团队分配字段（domain/group 走团队层）
               - roleId/toolIds/path 可解析；requiredReads 路径存在
               - WorkflowDefinition 合法：states/transitions/guards/exceptions/permissions 可解析；
                 无非法跳步、无未知 guard、acceptance 由 reviewer/系统判定（agent 不能自批）
               - 记忆卡 ≤100 行；无密钥
3 审批     → 高风险字段（身份组成如 name/roleId/persona、tools、WorkflowDefinition、
               create/apply/rollback）需要 approvalRef；
               上下文必读按 v0.3 归为非高风险（可审计、不强制 approvalRef）；
               记忆卡不强制
4 apply    → 目标 idle（含无 active WorkflowRun）：立即；非 idle：进入目标 agent 任务队列（D-279，worker 后续处理）
               - B 类：新建 generation g+1（同一 agentId）
                   definitionRevision +1
                   新 session
                   seed = 记忆卡快照 + 有界最终状态摘要 + requiredReads
                   g.status = retired；旧 session/定义/证据保留
               - A 类：原地更新 description，不改 generation
               - C 类：写记忆卡；当前 generation 不变，标 effectiveAt=next-generation
5 verify   → 重新 inspect：新 generation 状态、seed 来源、旧代是否仍可审计
              失败则回滚：旧 generation 保持/恢复 active，新代标 failed
```

**“同一个 agent”是什么意思**：`agentId` 与名字/角色身份不变；变化的是 generation（定义 + session）。用户看到的是“同一个成员，进入了新的一代”，而不是“换了一个 agent”或“同一个会话热改”。

**记忆连续性的准确表述**：

- 不是“同一段原始对话上下文”；
- 是“同一身份 + 记忆卡快照 + 有界最终状态摘要 + 必读清单”；
- 改记忆卡对当前 generation 不生效，对下一次 generation 生效；
- 回滚采用前向回滚（用旧定义造新 generation），不复活旧 session 当 active。

## 6. 用户看到的单 agent 个人视图（只读）

**入口**：从团队架构图的 agent 节点下钻；也可以从团队列表进入。个人视图不是独立写入口。

**页面结构（设计，不实现）**：

```text
标题：agent 名 + 角色 + 域 + [当前 generation g3] + 运行状态
  Tab 1 身份画像：名字/角色/画像/描述；来源与层
  Tab 2 tools：绑定来源、toolIds、展开细项、审批、最高风险；`unknown` 不伪造
  Tab 3 上下文必读：commonReads / requiredReads / 记忆卡引用 / 缺失项；
                     分开显示 declared 与 observed
  Tab 4 工作循环/验收：WorkflowDefinition（状态/转换/守卫/异常/权限）+ 当前 WorkflowRun
                        （state/status/revision/attempts）+ 验收标准/证据要求/评审人 +
                        状态转换历史；明确“FSM 真执行”，不是说明书
  Tab 5 记忆卡：卡片路径/摘要/authority/最后更新/注入到哪一代；不是当前 session 记忆
  Tab 6 运行态：当前 session/任务/阶段/工具快照/WorkflowRun/最近活动
  Tab 7 历史：generation 列表、apply 记录、工具调用、WorkflowRun transition/证据、记忆卡更新
```

**状态规则**：每个字段带 `state`（present/explicit-none/unknown/failed）、`layer`、`source`；缺失写“未记录/未接入”，不推断；不提供编辑按钮（编辑走 `editagent`）。

## 7. 与团队视图、architecture 图、editagent 的关系

```text
团队架构图（team view）
  节点 = member 实例；边 = agent 间通信；实时投影
        │ 点节点下钻
        ▼
个人框架视图（personal view）
  五类单元 + 运行态 + 历史；只读
        ▲
        │ 同一 agentId / definitionRevision / generation
        │
editagent（architecture 工具组）
  inspect / propose / create / apply / rollback / cancel
  唯一写入个人定义与通信设定的路径
```

| 对象 | 负责什么 | 不负责什么 |
|---|---|---|
| 团队架构图 | 成员节点、通信边、运行状态、实时投影 | 不展示五类单元细节；不编辑 |
| 个人框架视图 | 单个 agent 的五类单元、运行态、历史 | 不展示团队边；不编辑；不与团队视图抢事实源 |
| `editagent` | 写个人定义/通信设定；触发 apply/queue | 不画图；不写临时通信边（观察事实） |
| 团队分配（domain/group） | 团队层 T 类 in-place | 不在个人框架里改，避免双重 ownership |

**一致性与实时**：

- 个人定义变更 → 新 generation → 架构图节点更新（generation/status 徽标）→ 个人视图刷新；同一条 `graphRevision`/事件链。
- 个人视图与架构图共享 `agentId`、`definitionRevision`、`generation`；不一致标 `source-conflict`。
- 临时通信边由真实通信事件产生（D-282：按真实状态显示、关闭即消失；MVP 预计无临时通信），**不属于**个人框架五类单元。

## 8. MVP 范围与不做项

**MVP 做**：

1. 只读个人视图：五类单元 + 运行态 + 历史 + 状态/来源；
2. `editagent` 编辑五类单元的定义字段（A/B/C 三类 apply）；
3. B 类变更生成新 generation（同身份、记忆卡+摘要 seed、旧代保留）；
4. C 类记忆卡写入（下一次 generation 生效、不阻塞）；
5. **可执行 Workflow FSM**：状态/转换/守卫/异常/权限/审计/回滚；系统真执行工作循环与验收（D-284）；
6. 高风险字段 approvalRef；审计/回滚；非 idle 入队；
7. 与团队架构图/agent 页个人视图共享 agentId/revision/generation。

**MVP 不做**：

- **control 通信语义**（BLOCKED；见 §10）；
- 团队级/跨 agent FSM、并行分支、子 workflow、任意代码 guard；
- skills、model/mode 编辑（D-277 Q5 未列；model 由部署固定）；
- 人工编辑器 / UI 编辑；
- 创建 role 模板、创建 tool 实现；
- 把记忆卡当“当前 session 记忆”热改；
- 把 team domain/group 当个人框架字段编辑；
- 删除历史/generation。

## 9. 已确认决策与剩余 3 个待用户确认点

**已确认**：

| # | 决策 | 状态 |
|---|---|---|
| D1 | 同一身份 + 新 generation 是 agent 变化单位 | **确认（D-283）** |
| D2 | 五类单元按定义/运行态/历史/apply 分层 | **确认（D-283）** |
| D4 | 元数据原地、组成变更新 generation、记忆卡下一次 generation 生效 | **确认（D-283）** |
| D5 | 架构图成员节点下钻到 agent 页，并在 agent 页显示个人框架视图 | **确认（D-283）** |
| D3 | 工作循环/验收由系统真执行 | **确认（D-284）；v0.2 已同步为 Workflow FSM** |

**剩余 3 个待用户确认点**（与 `editable-mvp-spec.md` §7.2 一致）：

| # | 待确认 | 默认 |
|---|---|---|
| R1 | D-215 的 UI 只读条款是否继续保留？（页签/只读/不写回） | 全部保留；FSM 在后端执行，工作流页不动 |
| R2 | Workflow FSM 的最小状态集与验收权限是否接受？ | 接受 §5.11 最小集；验收由系统 criteria+reviewer 判定，agent 不能自批 |
| R3 | 运行中 run 与定义变更规则是否接受？ | 旧 run 钉旧版本；新 run 用新 generation；active run 未结束时 apply 排队 |

> control 通信**不在 R1–R3 内**，仍 BLOCKED，等用户理解单 agent 与 FSM 后由 Lead 另行提问。

## 10. control 通信：仍 BLOCKED（本文不定义）

```text
状态：BLOCKED（D-282 / todo/plan；D-283/D-284 不解除）
前置：Agent 框架 MVP 设计完成 + 用户理解（本文 + D-284）
解除：用户明确裁决 control 语义，由 Lead 记录新决策
本文不做：
  - 不定义 control 的动作（不列举、不预设）
  - 不定义 control 边的字段/生命周期/显示
  - 不比较 control 与 message 的优先级
  - 不把任何 control 语义写进单 agent 框架（个人框架不包含通信语义；FSM 也不定义通信）
```

**为什么 control 不属于个人框架**：个人框架回答“一个 agent 由什么组成、怎样工作”；通信回答“两个 agent 之间如何交互”。把 control 写进个人框架会把“身份/能力”和“交互”混成一层，重复 D-215 之前的命名拉扯。等用户理解单 agent 后，再由 Lead 单独问 control 的语义、边、生命周期。

## 11. 依赖与风险

- **依赖**：D-277 Q5（五类单元）、D-279（generation/queue/审批）、D-281（架构范围/节点）、D-282（临时边不造语义、control BLOCKED、实时事件驱动）、D-283（D1/D2/D4/D5 确认）、D-284（工作循环/验收改为可执行 Workflow FSM）。
- **规格同步**：`editable-mvp-spec.md` 已升 v0.4，Workflow FSM 最小 schema 见其 §5.11；本文 §3.4/§4/§5/§8/§9 已同步 D-284；D-215 的有限 supersede 与保留条款见 spec §6。
- **未知/待验证**：
  1. “实际读取证据”是否能从现有工具调用/事件中观测；不可观测就显示 `unknown`，不把 required 当 observed；
  2. 记忆卡结构（authority 段）在 Chorus Markdown 卡中如何映射；
  3. Workflow FSM 的 guard/acceptance 判定与现有任务/评审引擎如何接线（实现设计）；
  4. `description` 之外是否还有“纯元数据”字段；
  5. 个人视图与团队视图同屏的信息架构由 design-lead 后续评审。
- **不声称**：本文不是实现、不是验收、不是 control 语义；R1–R3 仍需用户确认，但默认不阻塞设计/实现拆分。

## 变更记录

| 日期 | 变更 | 作者 |
|---|---|---|
| 2026-11-30 | 首版：单 agent 五类单元设计、四层映射、generation 流程、个人视图、与团队/架构/editagent 关系、5 个决策点、control 保持 BLOCKED | agent-framework-mentor（T-0086） |
| 2026-11-30 | v0.2：D-284 后同步——工作循环/验收改为可执行 Workflow FSM（§3.4/§4/§5/§8/§9）；D1/D2/D4/D5 确认；剩余 R1–R3；control 仍 BLOCKED | agent-framework-mentor（T-0087） |
