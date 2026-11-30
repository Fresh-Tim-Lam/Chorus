# MVP 规格摘要 v0.3（5 分钟版）：架构图实时投影 + editagent + apply 队列

> **用途**：把 D-277 / D-279 / D-280 / D-281 与 T-0084 规格压缩成 5 分钟摘要：你最终定了什么、架构图怎么表示、编辑接口叫什么、apply 与记忆怎么工作、还剩什么需要你拍板。
> **目标读者**：用户（主要）、Lead（转达）。
> **关联文档**：[`../../docs/research/agent-framework/editable-mvp-spec.md`](../../docs/research/agent-framework/editable-mvp-spec.md)（完整规格 v0.3）、[`mvp-final-decisions-d279-d280.md`](mvp-final-decisions-d279-d280.md)、[`architecture-semantics-d281.md`](architecture-semantics-d281.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-215 / D-221 / D-279 / D-280 / D-281。
> **状态**：摘要 v0.3（2026-11-30，agent-framework-mentor，T-0084）；未实现，不改代码/决策/任务状态。

## 一、你最终定的范围（D-280/D-281）

```text
范围   Chorus 开发态内部现有 agent（不含任务团队 agent、retired/历史 generation 主图）
节点   member 实例粒度：一个 agent 圆角框 = 一个节点
边     agent 间通信：可永久、可临时；架构界面必须实时正确显示
类型   消息通信、控制通信（已知）；行为未设计完，必须可扩展
本质   不是人工画图，也不是可选视图；是 Chorus 封装框架按设计自动推导的可交互界面
```

## 二、架构图：节点 + 边 + 实时更新

**节点**：只画开发态当前 member；一个 agent 一个节点；不按 role 模板拆；多个 generation 不拆节点，节点显示当前 active generation。

**边**：来自 agent 间通信，有生命周期：

| 边类型 | 何时出现 | 何时消失 |
|---|---|---|
| `permanent`（永久） | 设计态通信设定（谁可向谁发消息/控制、允许通道） | 设计删除/撤销 |
| `message`（临时） | 消息发送 | 送达/处理 + 保留窗口结束；超时关闭 |
| `control`（临时） | 控制请求 | 响应/取消/超时/撤销 |
| 未来类型 | 通过 `edgeType` 注册扩展 | 同生命周期策略 |

- 已知类型先做 `message` / `control`；其他类型不得静默丢弃，标 `unknown-type` 并告警。
- 每条边有 `edgeId/type/from/to/lifetime/state/openedAt/closedAt/closeReason/sourceEvent`；不承载消息正文或密钥。
- 关闭边不立即删除：主图显示“打开 + 最近关闭窗口”（默认最近 5 分钟，见 Q1）；更早只进事件日志/历史。

**实时更新链（核心）**：

```text
agent 调 editagent / 消息收发 / 控制请求 / roster 变化
  → 追加 architecture 事件（单调 seq）
  → 投影服务折叠成图（graphRevision+1）+ 生成 delta
  → SSE/WebSocket 推送
  → UI 初始 snapshot + 按 seq 应用 delta；发现 gap 就重同步
```

验收“实时正确”= 事件提交后下一次推送必达、无幽灵 open 边、无漏节点、断线可重同步；不承诺固定毫秒（见 Q3）。

**交互**：可点节点/边看详情、缩放/筛选、回链任务/证据；**不可**拖拽造节点、手动画边、图上编辑。

## 三、editagent：架构组里的工具（D-279）

- 工具名：**`editagent`**；所属组：**`architecture`**；替代之前候选 `chorus.framework`。
- 按 D-221：它是 **chorus-wrapped tool**，不是 Skill、不是 Capability、不是角色字段；绑定走 per-agent bindings（D-233）。
- 一个工具、多个 action：

| action | 作用 | 风险 | approvalRef |
|---|---|---|---|
| `inspect` | 读架构图/个人视图/队列 | low | 不需要 |
| `propose` | 校验 patch + diff + 暂存 | medium | 不需要 |
| `create` | 创建新 agent | high | 需要 |
| `apply` | 提交变更（idle 立即 / 非 idle 入队） | high | **高风险字段**需要 |
| `rollback` | 前向回滚 | high | 需要 |

- 它编辑 **member 定义** 与 **通信设定**（永久边）；临时通信边是观察事实，不能手改。
- 架构图/个人视图不是 tool：它们是只读投影；tool 是 agent 用来读/改的接口。

## 四、apply：先立即，忙则入队（D-279）

```text
inspect → propose（校验+diff）→ 高风险字段给 approvalRef → apply
  → 目标 idle：立即执行
  → 目标非 idle：作为事件进入目标 agent 的任务队列（QUEUED），不拒绝
  → apply worker 在目标 idle 时消费：CAS 复核 → 执行 → 审计
```

- **idle 判据**：active 阶段 + inactive 运行态 + 无 owned in-progress 任务 + 无 pending inbox（或 not-exposed）+ 无 apply 锁；**unknown 一律视为不 idle**（fail-closed），转队列。
- **self-target**（agent 改自己）：只能入队，等它下次 idle 由 worker 处理；不立即生效。
- 队列同 target FIFO、一次一个；`baseRevision` 变了就 `STALE`，需要重新 propose。
- 队列状态显示在架构图节点/`architecture.queue[]`，队列变化也推动实时更新。

## 五、记忆连续性：同一身份 + 新 generation + 前向回滚（D-279）

```text
agent 身份（id/名字）不变
  └── generation g0 → g1 → g2 ...
        P1 类个人组成变更 → 新 generation；旧 generation 退役但保留 session/记忆卡
```

- **不是同一个 session 热改**：DSH 的 preset/model 在会话创建时固定；热改会让同一 session 前后组成不一致。
- **不是新 agent**：id/名字/角色身份保留。
- **不默认 fork**：fork 是并行探索，不作为改框架后的默认语义。
- 新 generation 的“记忆” = 记忆卡快照 + 有界最终状态摘要 + 必读清单；不注入完整旧对话。
- 改记忆卡：当前 agent **不会立刻变**；新卡对下一次 generation 生效，当前 session 不重写。
- **回滚 = 前向回滚**：用旧定义造新 generation/revision，旧 session 只作历史，不复活旧 session 当 active。

## 六、审批：只卡高风险字段（D-279）

- 两关：工具绑定审批（D-230）+ **高风险字段**变更审批（approvalRef）。
- 高风险字段首版：身份/角色/域/组、tools 绑定、通信设定、create/apply 到运行态/rollback。
- 非高风险：description、requiredReads、声明式 workLoop/acceptance 等；审计但不强制 approvalRef。
- **记忆卡（P2）暂不强制 approvalRef**，可审计、不阻塞。
- `approvalRef` 必须可复查（现有 decision 或新的最小 approval 记录）；agent 不能自报批准。

## 七、与 D-215 的关系：MVP 不需要改

- D-215 管的是「工作流」页：只读查看/筛选/缩放 + 悬浮详情，不写回、不派发、不冒充 FSM。
- MVP 的编辑只在 `editagent` tool 面；架构图/个人视图只读；工作流页原样不动。
- 架构图不是工作流页，两者都是只读投影；只有未来要在图上直接编辑，才需要新的架构图决策（D-215 本身仍不需要改）。

## 八、MVP 明确不做

人工编辑器/图上拖拽造节点或边、正式 FSM、self-target 立即 apply、同 target 并发 apply、skills/model/mode 编辑、任务板/派发日志编辑、跨团队编辑、自由文本生成定义、删除历史、直接改 JSON/Markdown 定义文档、watch 自动 apply、双权威/双写、临时通信边人工编辑/隐藏、除 message/control 外的硬编码类型。

## 九、还剩 3 个需要你拍板的问题（可接受默认）

| # | 问题 | 默认 |
|---|---|---|
| Q1 | 临时通信边在架构图保留多久、是否聚合？ | 打开边全显示；关闭边保留最近 5 分钟；每条消息/控制一条边，不按会话聚合 |
| Q2 | `control` 通信 MVP 做到什么程度？ | 只做通用 request→response/timeout/cancel 四态 + action 扩展字段，不内建业务动作 |
| Q3 | “实时”的验收口径？ | 事件驱动、提交后下一次推送必达、断线可重同步；不承诺固定毫秒 |

> 若没有额外答复，可按默认进入设计/实现任务拆分；Q1/Q2 影响最大，建议优先确认。

## 十、建议阅读顺序

1. 本摘要；
2. [`editable-mvp-spec.md`](../../docs/research/agent-framework/editable-mvp-spec.md) §0–§2.5（范围/架构图语义/实时链）；
3. 同文 §4（`editagent` 契约）与 §5（apply 队列/记忆/审批）；
4. 同文 §6–§8（D-215、不做项、冲突核对）。

## 变更记录

| 日期 | 变更 | 作者 |
|---|---|---|
| 2026-11-30 | v0.3：合入 D-279/D-280/D-281；架构图/临时边/实时链；editagent；apply 队列；高风险字段审批；剩余 3 问 | agent-framework-mentor（T-0084） |
