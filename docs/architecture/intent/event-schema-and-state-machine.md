# Intent Contract 事件 Schema 与状态机

> **用途**：定义 ContractEvent 的 envelope、事件类型与载荷、契约/Revision 状态机、守卫条件、幂等/冲突/stale/seq/重放语义、错误码与建议 API 面；是 `src/intent` 实现的业务规格。
> **目标读者**：dev-implementer、dev-reviewer、Lead（门禁验收）、后续维护者；design-lead 用于确认 UI 可读的字段与状态词汇。
> **关联文档**：[`domain-model.md`](domain-model.md)（实体与不变量）、[`permissions-audit-storage.md`](permissions-audit-storage.md)（权限/审计/存储）、[`open-questions.md`](open-questions.md)（待拍板项）。
> **状态**：定义 v0（2026-11-20，product-architect，task-142）；**规划，未实现**。事件表中标注 `v1.3` = 用户已拍板的既有语义；`补全` = 本业务模型为闭合状态机新增的事件（不新增用户按钮）。

## 1. 事件 Envelope

```ts
type ActorKind = 'user' | 'agent' | 'system';
// 说明：v1.3 的 actor.kind='owner' 映射为 kind='agent' + 校验 actor.id === contract.owner.agent_id。
// owner 是契约角色，不是独立 principal 类别；这样权限判断只有 user/agent/system 三类，避免第四类歧义。

interface ContractEvent {
  schema_version: 1;
  event_id: string;          // ULID，全局唯一；重放与去重主键
  contract_id: string;       // 聚合根
  revision_id: string | null;// 归属版本；MVP 全部非空（P1 契约级事件可为 null）
  revision_version: string | null; // 'v3'
  revision_hash: string | null;    // 该 revision 内容哈希（sha256 hex）
  seq: number;               // 单 contract 单调递增，从 1 开始，连续无空洞
  type: ContractEventType;
  actor: { kind: ActorKind; id: string };
  at: string;                // 服务端 ISO8601 UTC；排序与状态不依赖它
  client_nonce?: string;     // 客户端幂等键（用户确认/拒绝必填）
  payload: Record<string, unknown>;
}
```

### 1.1 字段规则

| 字段 | 规则 |
|---|---|
| `event_id` | 服务端生成 ULID；全局唯一；重复 `event_id` 写入视为重试，返回已有事件（no-op） |
| `seq` | 写入时在**单契约写锁**内取 `max(seq)+1`；只用于排序与重放，不用于权限 |
| `at` | 服务端时钟；客户端时间只能放 payload；回放不依赖 `at` |
| `actor.kind` | 只允许 `user/agent/system`；`user` 代表“用户本人通过用户通道操作” |
| `revision_hash` | 绑定“用户确认/拒绝的是哪一版内容”；与 revision 的 `content_hash` 必须一致 |
| `payload` | 按事件类型 schema；未知字段保留（向前兼容），未知关键字段缺失 → 400 |
| `schema_version` | 当前 1；加法字段不升版，破坏性变更升版并保留旧版 reducer |

### 1.2 规范化与哈希

- `content_hash = sha256(canonicalContractContent)`；规范化规则见 [`permissions-audit-storage.md`](permissions-audit-storage.md) §5.2。
- 事件本身不做内容哈希（`event_id` 已是身份）；导出时可对事件行做文件级 sha256 供校验。

## 2. 事件类型目录（MVP）

| 事件 | 允许 actor | 前置状态（守卫） | 效果 | 载荷（MVP） |
|---|---|---|---|---|
| `revision.opened` | agent（owner） | 契约不存在（首版）或当前 revision 为 `draft`/终局 | 新建 revision（draft）；若为审核中撤回则先由 withdraw 终局 | `{initial?, meta?, content, content_hash, version, diff_from?}` |
| `revision.submitted` | agent（owner） | 当前 revision `draft`；内容完整；`ambiguities` 全部 decided | draft→in-review | `{submit_note?}` |
| `revision.withdrawn` | agent（owner） | 当前 revision `in-review` | in-review→withdrawn；契约→draft | `{reason?}` |
| `comment.added` | user / agent | 契约存在；revision 存在且非 superseded | 无状态变化；新增评论 | `{comment_id, body, reply_to?, revision_id}` |
| `comment.resolved` | user / owner | 评论存在且未 retracted/redacted | 无状态变化 | `{comment_id, note?}` |
| `comment.retracted` | 评论作者 / user | 评论存在且作者匹配（或 actor=user） | 无状态变化 | `{comment_id, reason?}` |
| `comment.redacted` | user（P1） | 评论存在 | 无状态变化；正文 tombstone | `{comment_id, reason, content_hash}` |
| **`review.confirmed`** | **仅 user** | revision `in-review`；hash 匹配；无终局决策；`client_nonce` 必填 | in-review→confirmed；契约→confirmed | `{decision_note?, revision_hash}` |
| **`review.rejected`** | **仅 user** | revision `in-review`；无终局决策；`reason` 非空；hash 匹配；`client_nonce` 必填 | in-review→rejected；契约→draft | `{reason, revision_hash, comment_id?}` |

> `contract.created` 不用独立事件：首版用 `revision.opened` + `payload.initial=true` 原子创建（见 `domain-model.md` §3.2）。
> `revision.superseded` 不设手工事件：由“更新版本 confirmed”在投影中派生（符合用户拍板 #11：不得经 Agent 手改状态）。
> P1 候选事件（未拍板，不实现）：`contract.superseded`（契约弃用/被替代）、`contract.reassigned`（owner 变更，仅 user）、`revision.expired`（自动到期，仅 system）。

## 3. 状态机

### 3.1 用户可见契约状态（4 个，唯一词汇）

| 状态 | 含义 | 进入条件（投影） |
|---|---|---|
| `draft` | 有草稿在等 owner 提交；或刚被拒/撤回 | 当前 revision 派生状态 ∈ {draft, rejected, withdrawn} |
| `in-review` | 当前版本已提交，等用户确认/拒绝 | 当前 revision = in-review |
| `confirmed` | 当前版本已被用户确认（可用于实现门禁） | 当前 revision = confirmed |
| `superseded` | 契约整体被替代/弃用（P1；MVP 不可达） | 仅 `contract.superseded` 派生 |

> **`blocked` 不是状态**：v1.1 的 `blocked` 在 v1.3 事件表中已无事件支撑。本模型把它定义为**投影标记** `has_pending_ambiguities`（存在 `ambiguities.status=pending`），用于 UI 提示与 submit 守卫（pending 时不得 submit），不参与契约状态。v1.3 §3.1 仍写 `blocked` 属于文档不一致，见 README §6 漂移。

### 3.2 Revision 派生状态（内部，6 个）

```text
                 revision.opened
                       │
                       ▼
                    ┌──────┐  revision.submitted   ┌───────────┐
                    │ draft│──────────────────────▶│ in-review │
                    └──────┘                       └───────────┘
                       ▲                              │  │  │
      revision.opened  │      revision.withdrawn      │  │  │
      (旧 draft 终局)   │◀─────────────────────────────┘  │  │
                       │                                 │  │
                       │        review.rejected(user)    │  │ review.confirmed(user)
                       │◀────────────────────────────────┘  │
                       │                                    ▼
                  （新 revision）                      ┌───────────┐
                                                      │ confirmed │
                                                      └───────────┘
                                                            │ 后续 revision confirmed
                                                            ▼
                                                      ┌───────────┐
                                                      │ superseded│（派生）
                                                      └───────────┘
```

- `rejected` / `withdrawn` 是终局标记（不在上图主路径重复画）：前者由用户拒绝产生，后者由 owner 撤回产生；两者都使契约回 `draft`，且该 revision 不得再 submit。
- `superseded` 只从 `confirmed` 派生；`draft/in-review/rejected/withdrawn` 不会被标记为 superseded（它们另有终局标记）。
- 契约状态映射：`draft→draft`、`in-review→in-review`、`confirmed→confirmed`、`rejected/withdrawn→draft`、`superseded→superseded`。

### 3.3 合法转换表

| # | 从（revision） | 事件 | 到（revision） | 契约状态变化 | 守卫 |
|---|---|---|---|---|---|
| T1 | —（无契约） | `revision.opened(initial)` | draft | —→draft | 契约不存在；内容完整 |
| T2 | draft | `revision.opened`（新版本） | 新 draft；旧 draft→withdrawn | draft→draft | 旧 draft 非终局；内容完整 |
| T3 | draft | `revision.submitted` | in-review | draft→in-review | 无 pending 歧义；必填字段齐全 |
| T4 | in-review | `revision.withdrawn` | withdrawn | in-review→draft | actor=owner |
| T5 | in-review | `review.rejected(user)` | rejected | in-review→draft | reason 非空；hash 匹配；无终局决策 |
| T6 | in-review | `review.confirmed(user)` | confirmed | in-review→confirmed | hash 匹配；无终局决策；client_nonce |
| T7 | confirmed | `revision.opened`（新版本） | 新 draft；旧 confirmed 保持 | confirmed→draft（当前版） | 旧 confirmed 不终局，仅等新版本确认后 superseded |
| T8 | confirmed | 新版本 `review.confirmed` | 新 confirmed；旧 confirmed→superseded（派生） | confirmed | 同 T6 |
| T9 | draft/in-review/confirmed | `comment.*` | 不变 | 不变 | 评论治理权限 |
| T10 | 任意 | 只读查询 | 不变 | 派生 | — |

### 3.4 非法转换（必须拒绝）

| 尝试 | 返回 |
|---|---|
| draft 上 `review.confirmed/rejected` | 409 `invalid-state`（当前不是 in-review） |
| 已有 confirmed/rejected 的 revision 再 confirm/reject | 同决策→200 no-op（返回原事件）；冲突决策→409 `terminal-decision-conflict` |
| 对 rejected/withdrawn revision `revision.submitted` | 409 `invalid-state`（须先 opened 新版本） |
| 对 in-review revision 直接 `revision.opened` | 允许？**MVP 要求先 `revision.withdrawn`**，否则 409 `invalid-state`（保证审计有“为什么撤回”） |
| agent 发 `review.confirmed/rejected` | **403 `user-only`** |
| `review.confirmed` 携带过期 `revision_hash` | 409 `hash-mismatch` |
| 事件引用非当前 revision（state-changing） | 409 `stale-revision` |
| 无 `client_nonce` 的用户决策事件 | 400 `nonce-required` |
| 任何“设置 status”请求 | 404/405（无此端点） |

## 4. 守卫与业务规则（MVP）

1. **完整性**：`revision.submitted` 前校验 13 个必填字段（见 `domain-model.md` §3.4）；缺字段 400 `contract-incomplete`。
2. **歧义闭合**：`ambiguities` 存在 `pending` → submit 409 `ambiguity-unresolved`；owner 必须先与用户对齐并出新 revision（decided 需记 `decision_source`）。
3. **整版原子**：确认事件必须带 `revision_hash` 且等于当前 revision hash；不提供字段级确认。
4. **终局唯一**：每 revision 最多一次 confirm 或 reject；服务端在锁内检查后追加。
5. **hash 防篡改**：事件写入前校验 `payload.revision_hash === revision.content_hash`；读取时投影也用事件中 hash 校验内容 blob（可选但推荐）。
6. **权限**：actor 校验见 [`permissions-audit-storage.md`](permissions-audit-storage.md) §2；越权一律 403，不静默改写 actor。
7. **评论不改状态**：`comment.*` 事件永不导致契约/revision 状态变化；用户写“拒绝”文本不等于 `review.rejected`。

## 5. 幂等、并发、冲突与 stale

### 5.1 幂等（三层）

| 层 | 机制 | 行为 |
|---|---|---|
| 事件去重 | `event_id` 唯一 | 重复写入 → 返回已存在事件，`idempotent:true`，不追加 |
| 业务幂等 | `(contract_id, revision_id, type, actor.id, client_nonce)` 唯一（`client_nonce` 存在时） | 重复用户动作（双击/重试）→ 返回原事件，状态不变 |
| 终局唯一 | 每 revision 至多一个 confirm/reject | 同决策重试 → no-op；冲突 → 409 |

- **用户决策事件强制 `client_nonce`**（confirm/reject）：UI 每次点击生成新 nonce；重试复用同一 nonce。Agent 的 revision/comment 事件可选 nonce。
- 事件响应统一返回 `{event, idempotent}`，便于客户端判断“是新写入还是重放”。

### 5.2 并发与写锁

- **单契约写锁**：append 前获取 `contract_id` 级（MVP 可用单文件全局锁）跨进程锁；**获锁后重新读取事件并校验**再追加（复用 `src/tasks/board-lock` 的“锁内重读”教训，B0-1 F1）。
- **seq 分配**：锁内 `max(seq)+1`；禁止客户端指定 seq。
- **CAS/OCC**：状态变更类事件必须携带期望的 `revision_id`（隐含版本前置）；不匹配返回 409 `stale-revision`。
- **并发用户操作**：同一 revision 的 confirm 与 reject 并发 → 锁内先到者生效，后者 409 `terminal-decision-conflict`。

### 5.3 冲突与 stale 语义

| 情况 | 判定 | 返回 |
|---|---|---|
| 期望 revision 不是当前 revision | 客户端基于旧版本 | 409 `stale-revision`（payload 带当前 revision/hash） |
| hash 不匹配 | 客户端确认了过期内容 | 409 `hash-mismatch` |
| 终局冲突 | 已 confirmed 又 reject（或反之） | 409 `terminal-decision-conflict` |
| 重复同决策 | 同 actor 同 nonce/同决策 | 200 `idempotent:true` |
| seq 空洞/重复 | 文件损坏或并发写坏 | 读取报告 `skippedLines`/`gaps`；写入拒绝；需恢复工具（不静默修复） |
| 坏行（torn tail） | 崩溃导致末行不完整 | 读取跳过并告警；**不自动截断**；导出/恢复需显式命令 |

## 6. 重放（Replay）与投影

### 6.1 折叠算法

```text
fold(events of contract, sorted by seq):
  state = initial
  for event in events:
    switch event.type:
      revision.opened    -> state.revisions[revision_id] = {status:'draft', ...}
      revision.submitted -> status: draft -> in-review（否则记 warning，不改变）
      revision.withdrawn -> status: in-review -> withdrawn
      review.confirmed   -> status: in-review -> confirmed; decision=confirmed
      review.rejected    -> status: in-review -> rejected; decision=rejected
      comment.*          -> state.comments[comment_id] 更新可见性/正文
    每次 confirmed 新版本 -> 同契约更早 confirmed revision -> superseded
  derive contract_status = map(current_revision.status)
  return projections + warnings(unknown types, invalid transitions, hash mismatches)
```

- **确定性**：重放结果只依赖事件内容与顺序，不依赖当前时间、actor 显示名、外部文件；显示名由单独映射解析。
- **未知事件类型**：保留在审计层，投影记录 `unknown_event_count` 并跳过（不改变状态）；不得因未知类型崩溃。
- **非法转换**：reducer 记 warning 并跳过该事件（fail-soft 读），但写入端必须 fail-closed 拒绝；读到的非法事件视为损坏证据，需人工裁决。
- **投影缓存**：`projection.json` 带 `last_seq` + `projection_version`；启动时若 `last_seq < 最新 seq` 或版本不符 → 重建；投影可随时删除。

### 6.2 重放用途

- 重建投影（缓存丢失/迁移/升级）。
- 导出校验（导出后重放得到同一 projection 摘要）。
- 审计复核（按契约/时间/actor 过滤）。
- 损坏恢复（人工确认后从事件重放，而不是手改状态）。

## 7. 错误码（业务层，供实现映射 HTTP）

| code | HTTP | 含义 |
|---|---|---|
| `user-only` | 403 | 非 user 尝试 confirm/reject（或 P1 其他 user-only 动作） |
| `not-owner` | 403 | 非 owner agent 尝试 revision.* / owner-only 动作 |
| `invalid-state` | 409 | 当前状态不允许该事件 |
| `terminal-decision-conflict` | 409 | revision 已有相反终局决策 |
| `stale-revision` | 409 | 期望 revision 不是当前 revision |
| `hash-mismatch` | 409 | 内容哈希与事件不符 |
| `ambiguity-unresolved` | 409 | 存在 pending 歧义，不能 submit |
| `contract-incomplete` | 400 | 必填字段缺失 |
| `nonce-required` | 400 | 用户决策事件缺 client_nonce |
| `invalid-body` / `invalid-event` | 400 | schema 校验失败 |
| `not-found` | 404 | contract/revision/comment 不存在 |
| `method-not-allowed` | 405 | 包括任何试图“设置 status”的 PATCH/PUT |
| `daemon-draining` | 503 | daemon 停机中拒绝写（读仍可） |

## 8. 建议 API 面（业务规格；具体实现由实现任务决定）

> 原则：**写事件，不写状态**；所有写接口都是“追加一个合法事件”；所有读接口返回 projection（不返回可变状态字段作为可写入口）。

| 方法/路径（建议） | 作用 | actor |
|---|---|---|
| `POST /api/intent/contracts` | 创建契约 + 首版 revision.opened | agent（owner） |
| `POST /api/intent/contracts/:id/revisions` | 开新 revision | owner agent |
| `POST /api/intent/contracts/:id/revisions/:rid/submit` | 提交审核 | owner agent |
| `POST /api/intent/contracts/:id/revisions/:rid/withdraw` | 撤回审核 | owner agent |
| `POST /api/intent/contracts/:id/revisions/:rid/confirm` | 用户确认（body 带 `client_nonce`+`revision_hash`） | **仅 user** |
| `POST /api/intent/contracts/:id/revisions/:rid/reject` | 用户完全拒绝（body 带 reason/nonce/hash） | **仅 user** |
| `POST /api/intent/contracts/:id/comments` | 评论 | user/agent |
| `POST /api/intent/contracts/:id/comments/:cid/resolve` | 标记已解决 | 按权限矩阵 |
| `POST /api/intent/contracts/:id/comments/:cid/retract` | 撤回 | 作者/user |
| `GET /api/intent/contracts` | 契约列表 + 待确认 badge 投影 | 任意本地调用方 |
| `GET /api/intent/contracts/:id` | 契约摘要 + 当前 revision + 评论可见层 | 任意 |
| `GET /api/intent/contracts/:id/events` | 审计视图（全事件，只读） | 任意（P1 权限细化） |
| `GET /api/intent/contracts/:id/export` | 导出 JSONL + manifest（P1） | 任意 |

- **不存在** `PATCH/PUT /status`、`POST /confirm-status`、`POST /set-status` 等端点；实现若加=违反业务约束。
- HTTP 状态码映射见 §7；写操作在 daemon draining 时 503；`user-only` 必须先于 body 校验返回 403（不泄漏内部校验细节）。

## 9. Schema 版本与兼容

- `schema_version: 1` 为当前；新增可选字段不升版，reducer 忽略未知字段。
- 破坏性变更（删除/改名/语义变化）→ 升 `schema_version`，保留旧版 reducer 至少一个版本周期；旧事件不迁移、不改写。
- 未知事件类型/未知字段不得导致写入失败（向前兼容），但投影必须报告 `warnings`，Lead 验收时可见。
- 重放工具必须能按 `schema_version` 选择 reducer；导出 manifest 记录 schema 版本集合。

## 10. 与其他文档的职责边界

- 权限矩阵/审计可见层/存储布局/保留导出 → [`permissions-audit-storage.md`](permissions-audit-storage.md)。
- UI 如何呈现这些状态（badge、抽屉、评论折叠）→ design-lead 的 UI 规范（本文件只给数据与状态词汇）。
- 具体存储路径与实现差距 → [`implementation-gap.md`](implementation-gap.md)。

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-20 | v0 | 首版（task-142）：envelope、10 类事件、双层状态机、合法/非法转换、幂等/并发/stale、重放算法、错误码、建议 API 面、schema 兼容 | product-architect |
