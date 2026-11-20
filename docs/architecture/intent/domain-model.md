# Intent Contract 领域模型

> **用途**：定义 Intent Contract 业务域中的实体、身份、可变性、关系与不变量，回答“确认到底确认了什么、历史如何保留、评论属于谁、状态从哪来”。
> **目标读者**：Lead、design-lead、dev-implementer、dev-reviewer、后续维护者；实现 `src/intent` 前必读。
> **关联文档**：[`README.md`](README.md)（归属与边界）、[`event-schema-and-state-machine.md`](event-schema-and-state-machine.md)（事件与状态机）、[`permissions-audit-storage.md`](permissions-audit-storage.md)（权限/审计/存储）、UI 输入 [`../../design/brand/intent-alignment.md`](../../design/brand/intent-alignment.md)。
> **状态**：定义 v0（2026-11-20，product-architect，task-142）；MVP/P1/P2 分层在文中标注。

## 1. 概念总表

| 概念 | 定义 | 身份 | 可变性 | 是否事实源 |
|---|---|---|---|---|
| **Contract（契约）** | 一次“用户要实现什么”的长期聚合根；承载版本序列、评论流与审计流 | `contract_id`（ULID） | 仅元数据在 P1 可经事件变更；MVP 创建后不可变 | 否（容器；事实在事件） |
| **Revision（版本）** | 契约某一版的**不可变内容快照**；用户确认/拒绝的对象 | `revision_id`（ULID）+ 展示用 `version`（v1, v2…） | **不可变**；新版本=新 Revision | 否（内容由 `revision.opened` 事件固化） |
| **ContractEvent（契约事件）** | append-only 事件记录；系统唯一事实源 | `event_id`（ULID）+ 单契约 `seq` | **不可变、不可删** | **是（唯一）** |
| **Comment（评论）** | 绑定某 Revision 的意见；用户与 Agent 都可写；不改契约状态 | `comment_id`（ULID） | 正文不可编辑；可见性由新事件派生 | 否（由 `comment.*` 事件投影） |
| **Confirm（确认）** | 用户对“当前整版 revision”的终局认可动作；**是事件，不是对象** | 由 `review.confirmed` 事件标识 | 一次性、不可撤销（撤销=新 revision 重确认） | 否（事件是事实） |
| **Reject（拒绝）** | 用户对当前 revision 的“完全拒绝（退回 draft）”动作；**是事件** | 由 `review.rejected` 事件标识 | 一次性、该 revision 终局 | 否（事件是事实） |
| **Projection（投影）** | 从事件折叠出的只读视图：契约摘要、revision 状态、评论可见层、badge、审计视图 | 组合键（如 `contract_id`） | 可随时删除重建 | 否（缓存/派生） |

> 术语纪律：`Contract` 指聚合根，`Revision` 指版本实例；用户可见的“契约状态”是**契约级投影**，revision 自身另有派生状态（见 §5）。禁止把两者混成一个可变 `status` 字段。

## 2. 关系图

```text
Contract 1 ── N Revision 1 ── N ContractEvent
    │                 │
    │                 ├── N Comment（绑定 revision；契约评论流=各 revision 评论按 seq 合并）
    │                 ├── 0..1 Confirm（review.confirmed；终局，该 revision 唯一）
    │                 └── 0..1 Reject （review.rejected；终局，该 revision 唯一）
    │
    ├── 0..1 当前 revision 指针（投影派生：最后一个非终局/最新 revision）
    ├── 0..N 关联 Task（实现任务引用 contract+revision+hash）
    └── 0..N 关联 Design Lab 原型版本（讨论资产，非事实源）

Projection = fold(ContractEvent[] 按 contract_id, seq 排序)
用户可见契约状态 = derive(Contract 的当前 revision 派生状态)
```

## 3. Contract（契约）

### 3.1 是什么 / 不是什么

- **是**：实现前的意图/范围/验收的聚合根；一个 Contract 有且只有一个 owner（起草与提交提交者）；可有多个历史 revision。
- **不是**：不是 Task（Task 是实现工作项，引用 Contract）；不是 Decision（Decision 是过程中的裁决）；不是 Design Doc（Design Doc 是方案论证）；不是用户原话（原话在 chronicle，Contract 只引用 ID）。

### 3.2 身份与创建

- `contract_id`：创建时生成的 ULID，永久不变；对外展示可用短 ID，但事件必须用完整 ID。
- 创建方式：**一次原子追加** `revision.opened` 事件（`payload.initial=true`，携带契约元数据 + 首版内容），reducer 在投影时创建 Contract。不单独发 `contract.created`，避免“契约存在但无首版内容”的空窗。
- 创建者（actor）= owner 的 Agent 身份；`owner` 固定记录在首版内容中。MVP 不支持 owner 变更；P1 用 `contract.reassigned`（仅 user）事件变更。

### 3.3 契约元数据（MVP 最小集）

```ts
interface ContractMeta {
  contract_id: string;
  title: string;
  owner: { agent_id: string; domain: string };   // 业务 owner（非设计 owner）
  owner_domain: string;                           // 起草/维护领域
  refs: {
    original_words?: string[];   // chronicle 条目 ID（如 U-20261120-01），不复制原文
    tasks?: string[];            // 关联任务 ID（P1 由任务板写回）
    design_lab?: string[];       // 原型/资产路径（P1）
    decisions?: string[];        // 相关治理决策 D-xxx
    requirements?: string[];     // docs/requirements 条目
  };
  created_at: string;            // 服务端时间
}
```

### 3.4 契约内容（Revision 载荷）——确认的最小语义集

内容即 v1.3 §4 的必填字段，MVP 要求以下字段齐全（缺一不得 submit）：

| # | 字段 | 说明 | 参与 hash |
|---|---|---|---|
| 1 | `original_words` | 原话矩阵：chronicle ID/时间/说话人/逐字原话指针/意图推断/置信度/未决 | 是 |
| 2 | `goals` | ≤3 条用户可观察目标 + 成功标准 | 是 |
| 3 | `non_goals` | 明确不追求的结果 | 是 |
| 4 | `glossary` | 术语、定义、禁用同义词、状态机字段名 | 是 |
| 5 | `ambiguities` | 每项：id/问题/选项/推荐默认/状态（`pending` / `decided`）/拍板来源 | 是 |
| 6 | `granularity` | G0–G4 级别 + 交付物 + 明确不交付 | 是 |
| 7 | `state_machine` | 状态/事件/转换/不变量/owner（复杂交互必填） | 是 |
| 8 | `acceptance` | 场景+预期+证据+L6 标记 | 是 |
| 9 | `failure_states` | 加载/空/错误/窄窗/无权限/数据缺失 | 是 |
| 10 | `out_of_scope` | 一行条列“明确不做” | 是 |
| 11 | `prototype_refs` | 原型路径/版本/覆盖点/“伪数据”声明（复杂设计必填） | 是 |
| 12 | `diff_from` | 上一 revision_id / 变更摘要（首版为空） | 是 |
| 13 | `changelog` | 版本变更记录（人读） | **否**（非语义字段） |

- **不参与 hash**：`status`、`confirmed_at/by`、`owner` 运行态、任何投影字段。hash 只覆盖“用户确认的语义内容”，保证确认的是内容而不是运行态。
- **MVP 完整性约束**：`ambiguities` 全部为 `decided` 才允许 submit（见 [`event-schema-and-state-machine.md`](event-schema-and-state-machine.md) §4 守卫）；否则返回 `409 ambiguity-unresolved`，owner 需先与用户对齐并出新 revision。
- **内容载体（实现建议，非业务约束）**：结构化 JSON 为规范内容，渲染 Markdown 为视图；hash 见 [`permissions-audit-storage.md`](permissions-audit-storage.md) §5.2。DSH 过渡期的 Markdown 契约可由 owner 转写导入（P1）。

## 4. Revision（版本）

### 4.1 身份与不可变

- `revision_id`：ULID；`version`：`v1`、`v2`…（单契约单调递增，展示用）。
- `content_hash`：契约内容的规范化哈希（算法见存储文档）；`version` 与 `content_hash` 一起构成“确认绑定”。
- **不可变**：revision 内容一旦 `revision.opened` 即固定；任何语义修改=新 revision。confirmed revision 永不修改、永不删除。

### 4.2 每个 revision 的派生状态

| revision 派生状态 | 含义 | 终局？ |
|---|---|---|
| `draft` | 已打开、未提交审核 | 否 |
| `in-review` | 已提交、等待用户确认/拒绝 | 否 |
| `confirmed` | 用户已确认该版内容 | **是**（除非被更新的 confirmed 版取代） |
| `rejected` | 用户“完全拒绝”该版；该版作废 | **是** |
| `withdrawn` | owner 在审核中撤回提交（换新版本） | **是** |
| `superseded` | 该版曾 confirmed，但同契约更新版本已 confirmed | **是（由投影派生）** |

- `rejected` / `withdrawn` **不是**用户可见契约状态（契约回到 draft）；它们是审计事实，用于回答“这版为什么没成”。
- `superseded` **由投影派生**：当 revision N 的 `review.confirmed` 之后，同契约 revision M>N 也 confirmed 时，N 自动成为 superseded；**不追加手工 supersede 事件**（防止 Agent 手改状态，符合用户拍板 #11）。

### 4.3 版本序列规则

- 同一 contract 任意时刻**最多一个非终局 revision**（draft 或 in-review）；开新 revision 前，旧的非终局 revision 必须先终局（rejected/withdrawn）。
- 允许在 `draft` 时直接开新 revision（覆盖未审核草稿）——旧 draft 投影为 `withdrawn`，审计保留。
- confirmed 后开新 revision：旧 confirmed 保持 confirmed（历史事实），新 revision 进入 draft；若新 revision 最终 confirmed，旧版才变 superseded。
- MVP 不允许删除 revision；不允许把 rejected revision 重新 submit。

## 5. ContractEvent（唯一事实源）

- 定义、envelope、事件类型、投影规则、幂等/并发/重放见 [`event-schema-and-state-machine.md`](event-schema-and-state-machine.md)。
- 本文只强调三条领域不变量：
  1. **事件先于状态**：任何状态变化必须可由事件序列唯一重放得到；不存在“只改 projection 不改事件”的合法路径。
  2. **事件不可变**：不提供 update/delete 事件接口；纠错用新事件表达（评论 retract/redact、revision withdrawn、新 revision）。
  3. **事件含 actor 与绑定**：每个状态相关事件必须携带 `contract_id/revision_id/revision_hash/actor`，否则 reducer 拒绝。

## 6. Comment（评论）

### 6.1 定义与边界

- 评论 = 绑定某 revision 的**意见**，不是确认、不是授权、不改契约状态（用户拍板 #10/#11）。
- 作者：`user` 或 `agent`（含 owner，owner 是 agent 的契约角色）。
- 正文不可编辑：`comment.added` 后不提供 edit；更正用新评论或 `comment.retracted` + 新评论。
- 结构：MVP 为**扁平流**，按 `seq` 排序；`reply_to?: comment_id` 字段保留，MVP 可空实现（线程 UI 归 design-lead P1）。

### 6.2 两层模型

| 层 | 内容 | 可变性 |
|---|---|---|
| **审计层** | 全部 `comment.added / resolved / retracted / redacted` 事件（含正文、作者、时间、revision/hash） | 不可改、不可硬删 |
| **可见层** | 由最新事件派生的 `open / resolved / retracted / redacted` + 可见正文 | 随新事件变化，可重建 |

- `comment.resolved`：已处理/已答复，审计保留；UI 默认隐藏（可筛选）。
- `comment.retracted`：作者撤回（软删除），审计保留；UI 显示“已撤回”占位，不显示正文。
- `comment.redacted`（P1，合规）：正文替换为 `[redacted]`，保留 `reason` 与 `content_hash`；审计链不断。**MVP 不做物理删除**。
- 权限（谁可 resolve/retract/redact）待用户拍板，见 [`open-questions.md`](open-questions.md) Q2/Q4；本文档给推荐默认。

### 6.3 评论与拒绝的关系

- `review.rejected` 是**独立状态事件**（用户动作），可携带 `reason`；投影可把它表达为一条“拒绝说明”，但它不是 `comment.added`，不重复计数。
- 普通评论即使写“我拒绝”也**不产生** `review.rejected`；拒绝必须走用户显式动作（composer 内“完全拒绝”选项），保证状态只能由用户事件驱动。

## 7. Confirm / Reject（终局动作，不是对象）

| 动作 | 事件 | 允许 actor | 前置 | 效果 |
|---|---|---|---|---|
| 确认 | `review.confirmed` | **仅 user** | 当前 revision `in-review`、事件 hash = revision hash、该 revision 无终局决策 | revision→confirmed；契约→confirmed |
| 拒绝 | `review.rejected` | **仅 user** | 当前 revision `in-review`、该 revision 无终局决策、`reason` 非空 | revision→rejected；契约→draft（待新 revision） |

- **终局唯一**：同一 revision 只能有 1 次 confirm 或 1 次 reject；重复同决策返回原事件（幂等 no-op）；冲突决策返回 `409 terminal-decision-conflict`。
- **不可撤销**：确认错误只能通过新 revision（内容修正/范围收缩）+ 重新确认来覆盖；审计保留原确认。
- **拒绝理由必填**：拒绝是给 owner 的可执行反馈；无理由时用户可只发评论，不必触发拒绝。
- **无手改路径**：不存在“Lead/owner 把契约设为 confirmed/rejected”的接口或事件。

## 8. Projection（投影）

### 8.1 派生视图（MVP 最小集）

| 投影 | 字段（最小） | 消费者 |
|---|---|---|
| `ContractSummary` | contract_id、title、owner、当前 revision_id/version/hash、契约状态、pending 时长、未决歧义数、open 评论数 | Intent 面板、Task Gate |
| `RevisionView` | revision_id、version、hash、派生状态、时间线（opened/submitted/confirmed/rejected/withdrawn/superseded） | 面板版本区、审计视图 |
| `CommentView` | comment_id、revision_id、author、body（按可见性）、status、at | 面板评论流 |
| `AuditView` | 全事件（按 contract+seq 排序）+ skipped/unknown 警告 | 审计视图/导出 |
| `BadgeView` | 待用户确认的契约数、是否需要 badge | 最左 Activity 栏（UI 归 design-lead） |
| `GateView` | 某 task 引用的 contract/revision 是否 confirmed 且 hash 一致 | Lead 门禁/任务板（P1） |

### 8.2 投影规则

- **纯函数**：`project(events) -> views`，不读时钟、不读外部状态（时间比较只用于展示“pending 时长”，不改变状态）。
- **可重建**：删除 projection 缓存后从事件重放必须得到相同结果；缓存必须带 `last_seq`/投影版本号。
- **不得反写**：投影只读；任何写操作必须先产生事件，再由投影反映。
- **badge 不落库**：badge 数是投影值（待用户拍板多个契约时显示计数还是点，见 open-questions Q6）。
- **一致性**：投影必须与最新事件同步（同进程内先 append 后失效缓存；跨进程用 `last_seq` 校验，不一致则重建）。

## 9. 领域不变量（实现必须机器校验）

| # | 不变量 | 违反后果 |
|---|---|---|
| I1 | 每个事件引用的 `contract_id` 必须存在（首事件除外） | 拒绝写入 |
| I2 | `seq` 在单 contract 内从 1 连续递增，无空洞/重复 | 拒绝写入；重放发现空洞=损坏，告警 |
| I3 | 同一 revision 最多一个终局决策（confirmed 或 rejected） | 拒绝写入，409 |
| I4 | `review.confirmed` 的 `payload.revision_hash` 必须等于该 revision 的 `content_hash` | 拒绝写入，409 hash-mismatch |
| I5 | confirmed revision 内容不可变（无事件可改其内容） | 无接口，逻辑上不可达 |
| I6 | superseded 只能由“更新版本 confirmed”派生，不得手工产生 | reducer 不识别手工 supersede |
| I7 | 只有 `user` 能产生 `review.confirmed/review.rejected` | 403 |
| I8 | 评论正文不可编辑；可见性只由新 `comment.*` 事件变化 | 无 edit 接口 |
| I9 | 契约状态 = 当前 revision 派生状态映射，不得独立存储 | 投影重算一致 |
| I10 | 事件只追加：文件行只增加，不重写历史行 | 审计工具告警 |

## 10. 与相邻概念的边界

| 概念 | 关系 | 边界要点 |
|---|---|---|
| **Task（任务）** | 实现任务引用 `{contract_id, revision_id, revision_hash}` | 契约是**前置约束**；任务不是契约的一部分；未 confirmed 不派 dev（Lead Gate 3） |
| **Design Lab（规划）** | 原型/版本作为讨论资产被 `prototype_refs` 引用 | 原型不是事实源；原型改动不自动改契约；语义变化需新 revision + 重确认 |
| **Chronicle（用户原话）** | 契约 `original_words` 引用 chronicle ID | 原话只存 chronicle 一处；契约不复制、不改写原文；防摘要漂移 |
| **Governance Decision（D-xxx）** | 契约可引用相关治理决策；确认/拒绝本身可被记为一条决策索引（P1） | 治理决策是人的裁决；契约确认是用户在 UI/会话里的范围确认；互不替代 |
| **Runtime Decision Request（D-069）** | 两个不同对象：Decision 是“选项待拍板”，Intent Confirm 是“整版确认/拒绝” | 不复用 `/api/decisions` 作为契约事实源；可共享 actor 校验/幂等模式 |
| **Design Doc / ADR** | 方案论证文档 | 方案不是承诺；用户确认的范围以契约 revision 为准 |
| **事件日志（`.chorus/metrics/events.jsonl`）** | 任务/流程事件流 | Intent 事件是**独立且更严格**的领域事件流（含 hash/权限/终局唯一），不复用 metrics events 文件 |

## 11. 与任务 / Design Lab 的关联（业务规则）

### 11.1 Task 绑定

- 任务创建（gated 范围）必须声明 `intent_ref = {contract_id, revision_id, revision_hash, mode: gate|lightweight}`。
- Gate 判定（Lead 执行；P1 机器化）：
  1. contract 投影状态 = `confirmed`；
  2. `revision_id` = 当前 confirmed revision；
  3. `revision_hash` = 当前 confirmed hash；
  4. 否则拒绝派发/要求重确认（stale contract）。
- 语义变更（新 confirmed revision）→ 依赖旧 revision 的未完成任务标记 `stale-intent`，需重确认/重排；不得静默对齐。
- MVP：任务板尚无 `intent_ref` 字段，先用任务描述/验收中的路径指针 + Lead 人工门禁（见 `implementation-gap.md`）。

### 11.2 Design Lab 绑定

- `prototype_refs` 记录原型 artifact 路径 + 版本 + hash；设计稿/原型是**讨论资产**，不是确认对象。
- 原型更新若改变语义（目标/状态机/验收等）→ 必须新 revision + diff + 重确认；仅视觉/交互微调不改契约时，更新 prototype_ref + design-lead 评审即可。
- Design Lab（规划）负责原型库/版本/回放；契约只引用，不接管其存储。

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-20 | v0 | 首版（task-142）：七实体定义、两层状态模型、不变量 I1–I10、相邻概念边界、Task/Design Lab 关联规则 | product-architect |
