# MVP 规格摘要 v0.4（5 分钟版）：架构图实时投影 + editagent + apply 队列 + 可执行 Workflow FSM

> **用途**：把 D-277 / D-279 / D-280 / D-281 / D-282 / D-283 / D-284 与 v0.4 规格压缩成 5 分钟摘要：你最终定了什么、架构图/个人框架怎么表示、`editagent` 与 apply 队列怎么工作、工作循环/验收如何由系统真执行、D-215 哪些条款被 supersede、还剩什么需要你确认。
> **目标读者**：用户（主要）、Lead（转达）。
> **关联文档**：[`../../docs/research/agent-framework/editable-mvp-spec.md`](../../docs/research/agent-framework/editable-mvp-spec.md)（完整规格 v0.4）、[`agent-framework-mvp-design.md`](../../docs/research/agent-framework/agent-framework-mvp-design.md)（单 agent 设计 v0.2）、[`mvp-final-decisions-d279-d280.md`](mvp-final-decisions-d279-d280.md)、[`architecture-semantics-d281.md`](architecture-semantics-d281.md)、[`mvp-defaults-rulings-d282.md`](mvp-defaults-rulings-d282.md)、[`d3-plain-language.md`](d3-plain-language.md)、[`d284-executable-workloop.md`](d284-executable-workloop.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-215 / D-221 / D-279 / D-280 / D-281 / D-282 / D-283 / D-284。
> **状态**：摘要 v0.4（2026-11-30，agent-framework-mentor，T-0087）；未实现，不改代码/决策/任务状态。control 通信仍 **BLOCKED**。

## 一、范围与入口（D-280/D-281/D-283 D5）

```text
范围   Chorus 开发态内部现有 agent（不含任务团队 agent、retired/历史 generation 主图）
节点   member 实例：一个 agent 圆角框 = 一个节点
边     agent 间通信：永久/临时；按真实状态显示
入口   团队架构图成员节点下钻到 agent 页；agent 页内显示个人框架视图
本质   不是人工画图、不是可选视图；是 Chorus 封装框架按设计自动推导的实时可交互投影
```

## 二、架构图：节点 + 通信边（D-281/D-282）

- 节点：只画开发态当前 member；一个 agent 一个节点；不按 role 模板拆；多个 generation 不拆节点，显示当前 active generation。
- 边：`message` / `control`（已知，可扩展）；`permanent`（设计态通信设定）/ `ephemeral`（消息）/ `until-closed`（控制）。
- **D-282 口径**：边按真实状态显示；通信关闭即从主图消失；**没有“关闭后保留 5 分钟”人工窗口**；没有明确关闭事件就保持 open/unknown，不伪造关闭。MVP 预计不出现临时通信，不为假想行为造语义。
- 实时 = 事件驱动 + 断线重同步，不承诺固定毫秒；事件 → 投影（graphRevision）→ delta 推送 → UI 按 seq 应用/重同步。
- UI 只读：可点节点/边看详情、缩放/筛选；不可拖拽造节点、手动画边、图上编辑。

## 三、editagent（D-278/D-279）

- 名称：`editagent`；组：`architecture`；替代候选 `chorus.framework`。
- D-221 定性：chorus-wrapped tool，不是 Skill/Capability/角色字段；绑定走 per-agent bindings。
- actions：`inspect` / `propose` / `create` / `apply` / `rollback` / `cancel`。
- 高风险字段需要 `approvalRef`（身份组成、tools、**WorkflowDefinition**、create/apply/rollback）；记忆卡不强制。
- 代理不能自报批准；不直接改 JSON/Markdown 定义文档。

## 四、apply：立即或入队 + 新 generation（D-279）

```text
inspect → propose（校验+diff）→ 高风险字段给 approvalRef → apply
  → 目标 idle（含无 active WorkflowRun）：立即
  → 目标非 idle：作为事件进入目标 agent 任务队列（QUEUED），apply worker 在 idle 时消费
  → 同 target FIFO；baseRevision 变化 → STALE；不静默合并
```

- idle = active 阶段 + inactive 运行态 + 无 owned in-progress 任务 + 无 active WorkflowRun + 无 pending inbox（或 not-exposed）+ 无 apply 锁；unknown = 不 idle。
- self-target 只能入队。
- 记忆连续性：**同一身份 + 新 generation + 前向回滚**；P1 变更（身份组成/tools/必读/WorkflowDefinition）新 generation；记忆卡内容下一次 generation 生效；A 类元数据原地。

## 五、工作循环/验收：系统真执行 Workflow FSM（D-284）

```text
待命 → 读上下文 → 执行（调工具）→ 等结果 → 验收 → 完成
异常：blocked / failed / cancelled；验收失败 → 返工（有次数上限）
```

- **定义**：`WorkflowDefinition`（states / transitions / guards / exceptions / permissions / acceptance），最小 schema 见完整规格 §5.11。
- **运行态**：`WorkflowRun`（state/revision/attempts/status、history），每个 run 钉一个 definition 版本。
- **守卫**：声明式白名单，不允许任意代码；unknown = false（fail-closed）。
- **权限**：系统推进；agent 只能触发允许的 action；验收由系统 criteria + reviewer 判定，**agent 不能自批**；用户/Lead override 需 permission + approvalRef + 审计。
- **审计**：每次 transition/拒绝/重试/验收都追加记录，可重放。
- **回滚**：补偿 transition，不删除历史；不“时间旅行”；旧 run 不中途换定义。
- **定义变更**：WorkflowDefinition 属个人组成 → 新 generation；旧 run 继续旧版本；active run 未结束时 apply 排队。

## 六、D-215：哪些被 supersede、哪些仍保留（D-284）

**被 supersede（仅限 agent 个人框架的工作循环/验收）**：

1. 工作循环/验收“只做只读投影”；
2. “不定义状态集合”；
3. “不定义转换规则”；
4. “不冒充正式 FSM”。

**没有被 supersede、默认保留（需你确认是否保留）**：

1. 页签名「工作流」；
2. 工作流页 UI 只读查看/筛选/缩放 + 悬浮详情；
3. 不做写回、不派发（UI）；
4. 不把占位/声明当真实状态；
5. D-216 入边/出边约束；
6. 工作流页不假称显示完整 FSM。

> 一句话：**FSM 真执行 ≠ 工作流页可编辑**。D-284 只改“工作循环/验收”的语义，不改 UI；语义层 supersede 已由 D-284 用户拍板、**不需要再次确认**；UI 条款要继续保留还是改写，由你单独确认（R1）。

## 七、剩余 3 个待你确认（默认不阻塞设计/实现拆分）

| # | 问题 | 默认 |
|---|---|---|
| R1 | **D-215 的 UI 只读条款是否继续保留？**（页签/只读/不写回） | 全部保留；FSM 在后端执行；若改 UI 需另开决策并逐条 supersede |
| R2 | **Workflow FSM 的最小状态集与验收权限是否接受？** | 接受 §5.11 默认；验收由系统 criteria+reviewer 判定，agent 不能自批 |
| R3 | **运行中 run 与定义变更规则是否接受？** | 旧 run 钉旧版本；新 run 用新 generation；active run 未结束时 apply 排队 |

> 若接受默认，可进入设计/实现任务拆分。仍需 Lead/架构定：定义存储权威迁移、0029 schema R1 门禁、schema/view owner、approvalRef 载体、apply/FSM worker 部署。

## 八、control 通信：仍 BLOCKED（不在本文回答）

- D-282 已标 BLOCKED；D-283/D-284 不解除。
- 本文不定义 control 的动作、边字段/生命周期/优先级，也不把 control 写进个人框架或 Workflow FSM。
- 等用户理解单 agent + Workflow FSM 后，由 Lead 另行提问并记录新决策。

## 九、MVP 不做

人工编辑器/图上拖拽、团队级/跨 agent FSM、control FSM、并行分支/子 workflow/任意代码 guard、self-target 立即 apply、同 target 并发 apply、skills/model/mode 编辑、任务板/派发日志编辑、跨团队编辑、自由文本生成定义、删除历史、直接改 JSON 定义文档、watch 自动 apply、双权威/双写、临时通信边人工编辑/隐藏。

## 十、建议阅读顺序

1. 本摘要；
2. 完整规格 §0–§2.5（范围/架构图/实时链）；
3. 完整规格 §4（editagent）与 §5（apply/记忆/Workflow FSM §5.11）；
4. 完整规格 §6（D-215 supersede/保留清单）与 §7（剩余问题）。

## 变更记录

| 日期 | 变更 | 作者 |
|---|---|---|
| 2026-11-30 | v0.3：合入 D-279/D-280/D-281；架构图/临时边/实时链；editagent；apply 队列；高风险字段审批 | agent-framework-mentor（T-0084） |
| 2026-11-30 | v0.4：合入 D-282/D-283/D-284；临时边真实状态、D5 下钻、可执行 Workflow FSM；D-215 有限 supersede 清单；剩余 R1–R3 | agent-framework-mentor（T-0087） |