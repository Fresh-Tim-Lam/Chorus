# 已决但未落地拍板更正协议（Resolved-but-Not-Landed Amendment）v0

> **用途**：把用户纠正后的真实需求落成可执行契约——**用户拍板后发现自己搞错，但团队还没真正落地执行**时，用户应能更正自己的拍板结果（选中的 option / approve / 自由填写 / 补充说明 / 摘要），并通知团队按新结果重执行。本文定义 additive `executionState`、更正字段白名单、`previousResolution`/revision 审计、二次确认、事件通知、UI 可见性、与 task-247 pending 编辑和 D-114 证据定位的边界、回滚条件、dev 清单、测试矩阵与验收点。
> **目标读者**：用户（拍板）、Lead、dev-implementer、dev-reviewer、design-lead（DecisionPage）、daemon/API owner、control-plane owner、todo-curator。
> **关联文档**：[`README.md`](README.md)（本域索引）、[`decision-workspace-scope.md`](decision-workspace-scope.md)（跨工作区/在线路由/离线仅看）、[`acceptance-decision-loop.md`](acceptance-decision-loop.md)（completed≠accepted）、[`decision-evidence-location-authoring.md`](decision-evidence-location-authoring.md)（D-114 新证据 path⇒location）、[`../../design/brand/decision-edit-and-evidence-locate.md`](../../design/brand/decision-edit-and-evidence-locate.md)（task-247 pending 编辑 + Part B 证据定位）、[`../../../src/contracts/decision/protocol.ts`](../../../src/contracts/decision/protocol.ts)、[`../../../src/contracts/decision/update-validation.ts`](../../../src/contracts/decision/update-validation.ts)、[`../../../src/daemon/decisions/decision-store.ts`](../../../src/daemon/decisions/decision-store.ts)、[`../../../src/daemon/decisions/decision-update.ts`](../../../src/daemon/decisions/decision-update.ts)、[`../../../src/daemon/http/decision-update-route.ts`](../../../src/daemon/http/decision-update-route.ts)、[`../../../src/daemon/http/decision-routes.ts`](../../../src/daemon/http/decision-routes.ts)、[`../../../.chorus/metrics/README.md`](../../../.chorus/metrics/README.md)（新事件 kind 先登记）、[`../../../todo/decisions.md`](../../../todo/decisions.md)（D-114/D-123/D-124）。
> **状态**：设计 v0（2026-11-23，task-256 一次性 subagent，依 D-124 改派）；**只设计，不实现、不写 src、不改 journal、不 commit**；RA1–RA7 已由 D-125 裁决（RA1 覆盖文档默认建议：in_progress 可更正但需强确认）。本文所有能力均为「待实现」，不得据本文声称已具备。

---

## 0. 用户纠正与一句话结论

> 用户纠正：**要的不是 pending 草稿编辑（task-247 已做），而是「拍板后发现自己搞错、团队还没真正落地执行」时，用户能更正自己的拍板内容**（选中的 option / approve / 自由填写 / 补充说明 / 摘要）。

- **一句话**：`status='resolved'` 且 `executionState='not_landed'` 的决策，用户可提交一次 **append-only 的拍板更正**：保留 `previousResolution`、`revision+1`、`actor='user'`、审计理由固定为「用户更正拍板」，并发事件通知团队**按新结果重执行**；`landed`（及默认 `in_progress`）不再允许更正，只能开补充拍板 / supersede。
- **不做**：改 `status`/`kind`/`options`/`evidence`/`blocking`/`expiresAt`；静默覆盖旧拍板；自动重开任务或自动宣称执行完成；把跨工作区 / 离线决策改成可写。

---

## 1. 读源事实（2026-11-23 直接读）

| 事实 | 证据 |
|---|---|
| `DecisionResolution={action,optionId?,note?,actor:'user',at,revision}`；`DecisionRecord` 有 `resolution/cancellation/lastEdit`，**无 executionState / previousResolution / amendment** | [`protocol.ts`](../../../src/contracts/decision/protocol.ts) L76–L109 |
| `DecisionStatus` = `pending/resolved/expired/cancelled`；**不新增 status**，executionState 是 additive 正交维度 | [`protocol.ts`](../../../src/contracts/decision/protocol.ts) L10–L11 |
| `resolve` 只 pending→resolved、`revision+1`、写 resolution；`update` 只 pending、`expectedRevision` 乐观锁；`cancel` 只 pending | [`decision-store.ts`](../../../src/daemon/decisions/decision-store.ts) L174–L231 |
| PATCH 只接受 `actor='user'`，白名单 `title/summary/options/recommendation/risk`（+`actor`），白名单外字段 400；resolved 上 PATCH → 409 `not-pending` | [`update-validation.ts`](../../../src/contracts/decision/update-validation.ts) L15/L66–L108、[`decision-update-route.ts`](../../../src/daemon/http/decision-update-route.ts) L36–L43、[`REV-task-247`](../../../.chorus/reviews/frontend/REV-task-247-dev-reviewer.md) E9 |
| task-247 已交付 pending 编辑：append-only、revision N→N+1、`lastEdit.actor=user`、状态仍 pending、**不通知团队重执行** | [`decision-edit-and-evidence-locate.md` Part A](../../design/brand/decision-edit-and-evidence-locate.md)、`REV-task-247` E1–E10 |
| composer 映射固定：A/B/C→`choose(optionId)`、批准→`approve`（无 optionId/note）、自由填写+文本→`request_changes(note)`；**UI 从不发送 reject** | [`decision-page.js`](../../../src/desktop/renderer/shell/decisions/decision-page.js) L38–L50、[`decision-composer.js`](../../../src/desktop/renderer/shell/decisions/edit/decision-composer.js) |
| 跨工作区：控制面只读聚合，写路由到所属 daemon；离线仅看、不伪造成功；身份 `(workspaceId,id)` | [`decision-workspace-scope.md`](decision-workspace-scope.md) W2/W5/W7/W8 |
| 事件先例：`chorus:decision-resolved` / `chorus:decision-edited` 为 renderer `CustomEvent`；sidebar 监听刷新；任务事件 `task.claimed`/`task.completed` 已登记，metrics 新 kind 必须先登记 | [`decision-page.js`](../../../src/desktop/renderer/shell/decisions/decision-page.js) L190/L216、[`decisions-sidebar.js`](../../../src/desktop/renderer/shell/decisions/decisions-sidebar.js) L199–L200、[`.chorus/metrics/README.md`](../../../.chorus/metrics/README.md) L10/L21/L31 |
| D-114：新文件证据 path⇒`location`（startLine/endLine 或 blockId）否则 `schema_error`/400；legacy 只读 fallback、不回填 | [`decision-evidence-location-authoring.md`](decision-evidence-location-authoring.md) R1–R8、D-114 |
| D-123：旧证据 label 章节兜底定位，写侧仍受 D-114 约束 | [`todo/decisions.md`](../../../todo/decisions.md) D-123 |
| request 决策的 task 记在 `requestedBy.task`；**它不自动等于执行 task** | [`protocol.ts`](../../../src/contracts/decision/protocol.ts) L48–L52、[`validation.ts`](../../../src/contracts/decision/validation.ts) L111–L121 |

---

## 2. 状态模型：`executionState`（additive，与 status 正交）

### 2.1 数据结构

```ts
// DecisionRecord 新增（全部可选，additive；旧记录缺字段时由读取层派生）
export type DecisionExecutionStateValue = 'not_landed' | 'in_progress' | 'landed';

export interface DecisionExecution {
  state: DecisionExecutionStateValue;   // 与 executionState 同值，便于整体携带
  source: 'resolve-default' | 'legacy-default' | 'task-signal'
        | 'execution-evidence' | 'human-override';
  changedAt: number;                    // 本状态写入时间（epoch ms）
  changedBy?: string;                   // human-override: 'user'/'lead'；task-signal: taskId
  taskRefs?: string[];                  // 触发信号的任务引用 `workspaceId:taskId`
  landedAt?: number;                    // state==='landed' 时必填
  landedEvidence?: ExecutionEvidenceRef[]; // 见 §2.3；state==='landed' 时建议 ≥1
  note?: string;                        // 人工标记理由/信号说明，≤500
}

export interface ExecutionEvidenceRef {
  kind: 'task.completed' | 'acceptance.approved' | 'lead-mark' | 'user-mark' | 'manual';
  ref: string;                          // task id / decision id / 审计事件 id
  workspaceId?: string;
  path?: string;                        // 若指向文件，必须带 location（D-114）
  location?: { startLine?: number; endLine?: number; blockId?: string };
  at: number;
}

// DecisionRecord 顶层新增字段
executionState?: DecisionExecutionStateValue;
execution?: DecisionExecution;
previousResolution?: DecisionResolution;  // 更正后必填，见 §3.2
amendment?: DecisionResolutionAmendment;   // 最近一次更正元数据，见 §3.2
```

- **不改** `DECISION_STATUSES`、不改 `status` 语义；`expired` 的 pending 仍由读取层按 `expiresAt` 派生（`decision-store.effective` 现状保留）。
- **默认**：`resolve()` 成功时同步写 `executionState:'not_landed'` + `execution:{source:'resolve-default',changedAt:now}`。
- **旧记录**：无 `executionState` ⇒ 读取层派生 `not_landed` + `source:'legacy-default'`（**不写回 journal**，与 `decision-workspace-scope` 的惰性包装同类）。UI 对 `legacy-default` 显示提示「历史决策未记录落地状态，默认按未落地处理；若已落地请先由 Lead 标记」。

### 2.2 状态转移与触发事件

```text
resolve 成功
  └─ not_landed（默认；resolve-default / legacy-default）
       ├─ 绑定 decisionRef 的 task 进入 in_progress（task.claimed/in_progress）→ in_progress（task-signal）
       │    └─ 该 task completed + 完成证据（task.completed）→ landed（execution-evidence）
       ├─ Lead/user 显式标记 landed（带 reason + evidence）→ landed（human-override）
       └─ Lead/user 显式标记 in_progress → in_progress（human-override）
  landed 为终态：仅可由人显式回滚到 not_landed（§6.4），不因 task 重开自动降级。
```

**推进者 / 事件（必须显式绑定 decisionId，禁止凭标题猜测）**：

| 目标状态 | 事件 / 动作 | 写入方 | 依据 |
|---|---|---|---|
| `in_progress` | `task.claimed` / `task.in_progress`，且 task payload 含 `decisionRefs:[{workspaceId,decisionId,decisionRevision}]` | daemon 任务钩子（或控制面监听） | task 明确引用该决策并开始执行 |
| `landed` | `task.completed` + completion evidence，且同上显式 decisionRef；或 P1 `acceptance.approved` 且绑定该 decisionId | daemon 任务/验收钩子 | 有证据证明"真正落地" |
| `landed` / `in_progress` | `lead-mark` / `user-mark`：显式人工标记 + reason（+ 建议 evidence） | Lead / user（CLI 或受控 UI） | 人工权威信号 |
| `not_landed` | `resolve`，或人工显式回滚（§6.4） | daemon / 人 | 初始或回滚 |

**绑定规则（防误判落地）**：

1. `requestedBy.task` 是**请求决策**的 task；只有在 `resolve` 之后该 task 仍处于 open/in_progress 并产生新事件时，才可作为执行信号候选。它在 `resolve` 前已 completed 的，**不算落地**。
2. 执行引用必须显式写 `decisionRefs`（含 `decisionId`；建议含 `decisionRevision`）。仅标题/备注里出现 `D-xxxx` 不算。
3. 若有 `decisionRevision`，必须与当时 record.revision 一致； evolves 后新 revision 的更正会让旧 task 引用过期（§4.3 事件通知新执行）。
4. 多个 task 引用同一决策：任一显式 `task.completed` + evidence 即可写 `landed`；`taskRefs` 记录全部，取最早 `landedAt`。

### 2.3 优先级（用户明确要求定义：团队任务引用 vs 人工 Lead 标记）

**权威顺序（高 → 低，低优先级不得覆盖高优先级；只有显式人类撤销才能降级）**：

1. `human-override`（Lead/user 显式标记，带 reason；**最高**，可覆盖 task 自动信号）
2. `execution-evidence`（绑定 decisionRef 的 `task.completed` + evidence，或 P1 `acceptance.approved`）
3. `task-signal`（绑定 decisionRef 的 `in_progress`；**只能推到 in_progress，不能直接写 landed**）
4. `resolve-default`（resolve 时写 not_landed）
5. `legacy-default`（旧记录读取派生）

- `in_progress` 与 `landed` 都视为「团队已启动」，均**关闭更正按钮**（§5.1）。
- `landed` 后若 task 被重开，**不自动降级**；须人工按 §6.4 显式回滚，才能重新出现更正入口。
- 人工标记必须写 `execution.changedBy`、`note`（理由）与 `landedEvidence`（若标 landed）；缺 evidence 的 landed 标记标 `source:'human-override'` 但 UI 显示「人工标记，无绑定证据」，不得伪装成自动落地。

### 2.4 `landedAt` / `landedEvidence`

- `state==='landed'` ⇒ `landedAt` 必填（epoch ms），`landedEvidence` 建议 ≥1。
- `landedEvidence` 是**执行证据引用**，不是 `DecisionEvidence`（后者受 D-114 约束）。
- 若 `path` 指向文件：必须带 `location`（startLine/endLine 或 blockId），校验与 D-114 同一函数；裸 path 拒绝，不写入。
- 无 path 的 task id / 审计事件引用允许；但 UI 显示「人工/任务引用」而非「文件证据」。

---

## 3. 更正范围与数据模型

### 3.1 字段白名单

| 字段 | 可更正 | 规则 |
|---|---|---|
| `resolution.action` | ✅ | `approve / reject / choose / request_changes`；与 `validateDecisionResolve` 同一枚举 |
| `resolution.optionId` | ✅ | `choose` 必填且必须存在于当前 `options`；非 `choose` 不得携带（沿用 resolve/store 语义） |
| `resolution.note`（自由填写 / 补充说明） | ✅ | ≤2000（`MAX_NOTE`）；自由填写语义固定为 `request_changes(note)`；`request_changes` 必填 note |
| `summary`（摘要 / 补充说明） | ✅ | 1..4000（与 create 同限长）；全文替换，旧值存 `previousSummary` |
| `status` / `kind` / `blocking` / `expiresAt` / `defaultAction` / `options` / `evidence` / `idempotencyKey` / `id` / `createdAt` / `revision` / `resolution.actor` / `resolution.at` | ❌ | 服务端权威或需新 DecisionRequest；出现即 `invalid-amendment`，不静默忽略 |

- UI 表单**复用 composer 映射**（§1）：选项 radio / 批准 / 自由填写+文本 + 一个「摘要（补充说明）」textarea；不提供 reject 入口（与现状一致）。
- `evidence` 不通过更正新增；要补带行号的新证据须走 D-114 的 authoring + 新决策（§6.2）。

### 3.2 审计结构

```ts
export interface DecisionResolutionAmendment {
  actor: 'user';
  at: number;                                  // epoch ms
  revision: number;                            // 更正后 record.revision（= resolution.revision）
  reason: '用户更正拍板';                       // 服务端固定，不接受客户端自定义
  previousResolution: DecisionResolution;      // 完整旧拍板（action/optionId/note/actor/at/revision）
  previousSummary?: string;                    // 仅 summary 变化时写
  executionStateAtAmendment: 'not_landed';     // 更正时快照，服务端强制
  confirm: 'affects-execution';                // 二次确认的服务端凭证，见 §4.2
  fields: Array<'action'|'optionId'|'note'|'summary'>; // 实际改动字段
}

export interface DecisionAmendInput {
  expectedRevision: number;
  action: DecisionAction;
  optionId?: string;
  note?: string;
  summary?: string;
  confirm: 'affects-execution';                // 必填；缺→400 confirmation-required
  // 不接受 actor / reason：actor 由路由强制 'user'，reason 固定「用户更正拍板」
}
```

- `DecisionRecord` 顶层写 `previousResolution = 旧 resolution`（**每次更正都保留完整前一次拍板**，只保留最近一次；更早版本仍可在 journal 中逐 revision 查到）。
- `amendment` 写最近一次元数据；再次更正则 `previousResolution` 改为「本次更正前的 resolution」，新 `amendment` 覆盖旧 `amendment` 元数据；**journal 中旧记录不动**。
- `next.revision = current.revision + 1`；`next.resolution.revision = next.revision`；`next.updatedAt = now`；`next.status = 'resolved'`（不变）；`next.executionState` 保持 `not_landed`。
- **不静默覆盖**：任何更正都 append 一条新快照；API 成功响应必须回传新 revision；UI 显示「已更正为 revision N，团队将按新结果重执行」。

---

## 4. 服务端协议（待实现）

### 4.1 Store：`DecisionStore.amend(id, input)`

```text
withBoardLock:
  current = latest read by id
  if !current                         → not-found (404)
  if current.status !== 'resolved'    → not-resolved (409)   // pending 走 task-247 PATCH
  if current.executionState !== 'not_landed' → execution-started / already-landed (409)
  if input.expectedRevision !== current.revision → revision-conflict (409)，返回 current
  if input.confirm !== 'affects-execution' → confirmation-required (400)
  校验 action/optionId/note/summary（同 resolve + §3.1）
  校验 containsSensitiveData（同 update-validation）
  next = { ...current,
    summary: input.summary ?? current.summary,
    resolution: { action, optionId?, note?, actor:'user', at:now, revision:current.revision+1 },
    previousResolution: current.resolution,
    ...(summary 变化 ? { previousSummary: current.summary } : {}),
    amendment: { actor:'user', at:now, revision:current.revision+1,
                 reason:'用户更正拍板', previousResolution: current.resolution,
                 ...(summary 变化 ? { previousSummary: current.summary } : {}),
                 executionStateAtAmendment:'not_landed', confirm:'affects-execution', fields:[...] },
    revision: current.revision + 1, updatedAt: now,
    // executionState/execution 不变（仍 not_landed）
  }
  append(next)   // 唯一写入点，不改写历史行
  return next
```

- 并发：两个窗口同时更正 → 后者 409 `revision-conflict` + 返回最新 decision；**不覆盖、不重试自动提交**。
- 失败码：`not-found / not-resolved / execution-started / already-landed / revision-conflict / confirmation-required / invalid-amendment / option-not-found / option-required / invalid-action / sensitive-data`。

### 4.2 HTTP / IPC

- **新增** `POST /api/decisions/:id/amend`（独立模块 `decision-amend-route.ts`，不复用 PATCH；PATCH 保持 task-247 的 pending-only 语义）。
  - `actor !== 'user'` → 403 `user-only`；draining → 503；invalid body → 400；成功 → 200 `{decision}`；失败映射见 §4.1。
  - 消息体为 §3.2 的 `DecisionAmendInput`；`confirm` 缺失直接 400（防误调/程序化静默更正）。
- **控制面**：新增 `chorus:decisions:amend` channel + `decisions.amend(request)`；**只在所属 workspace daemon 在线时**代理到该 daemon；离线 → `workspace-offline` 503、不写文件、不伪造成功（同 `decision-workspace-scope` §4）。本文按用户要求**比 resolve 更严**：跨工作区只能看，不能在聚合视图里更正（§5.1）。
- **不新增 renderer fs 写入**；事实源仍是各 root 的 `.chorus/decisions.jsonl`（append-only）。

### 4.3 事件通知团队按新结果重执行

```text
amend 成功 append 后（同一临界区之后）
  ├─ renderer: window.dispatchEvent(new CustomEvent('chorus:decision-amended',
  │      { detail: { workspaceId, decisionId, previousResolution, decision: next,
  │                  reason:'用户更正拍板', revision: next.revision,
  │                  requiresReexecution: true } }))
  │    → sidebar/list/badge 刷新（现有 chorus:decision-edited 同模式）
  └─ metrics: 追加 { kind:'decision.amended', ts, decisionId, workspaceId,
                      previousRevision, revision, previousResolution:{action,optionId?},
                      newResolution:{action,optionId?}, reason:'用户更正拍板',
                      actor:'user', requiresReexecution:true } 到 .chorus/metrics/events.jsonl
       → Lead / 团队消费该事件：向引用该决策的执行任务下发**新执行指令**
         （可新建后继 task 或在原 task 追加指令；不得自动 reopen/自动宣称完成）
```

- **先登记后使用**：`decision.amended`（如需独立提醒可再登记 `decision.reexecution-requested`）必须先写入 [`.chorus/metrics/README.md`](../../../.chorus/metrics/README.md) 的 kind 表，再在代码中使用（§10 现状纪律 3）。本文不改该 README，列在 dev 清单。
- **事件不含正文/密钥**：只写 id、revision、action/optionId 摘要、固定 reason；`note`/`summary` 正文不进 metrics（沿用 L0「不在日志写正文」）。
- **事件失败可见**：append 成功但事件投递失败 → 记录 `amendment.event-delivery-failed`（可诊断状态），UI 不显示「已通知团队」；可重试通知，但**不得重复生成新 revision**。
- 团队收到事件后按**新 resolution** 执行；旧结果的产出由 Lead 判定作废/返工（不自动删除）。`previousResolution` 是判定依据。

---

## 5. UI 契约（DecisionPage / 侧栏，待实现）

### 5.1 「更正拍板」按钮可见性矩阵

| 行 | 状态 | workspace | 按钮 | 说明 |
|---|---|---|---|---|
| 1 | `pending` | 在线 | **不显示**（保持 task-247 的「编辑拍板内容」） | 两套入口互斥 |
| 2 | `resolved` + `not_landed`（含 legacy-default） | 当前 workspace 且在线 | **显示「更正拍板」** | 本文主路径 |
| 3 | `resolved` + `in_progress` | 在线 | **显示「更正拍板」但需强二次确认**：「团队可能已开始执行，旧工作可能返工」 | D-125 RA1 覆盖默认：未 landed 即可更正 |
| 4 | `resolved` + `landed` | 在线 | **隐藏**；显示「补充拍板 / 新建后续决策（supersede）」 | 只能新决策，不能改旧 |
| 5 | 任意 resolved | 离线 / daemon 不可达 | **禁用** + 可见原因「工作区离线，可查看不可更正」 | 只读降级，不本地编辑 |
| 6 | 任意 resolved | 其他 workspace（聚合视图） | **不显示 / 禁用** +「跨工作区只读，请在所属工作区更正」 | 比 resolve 更严（用户要求） |
| 7 | `expired` / `cancelled` | — | 不显示 | 沿用现状 |

- **补充拍板 / supersede**：新建 DecisionRequest，`requestedBy` 或 additive `supersedesDecision:{workspaceId,decisionId,revision,reason}` 指向旧决策；旧记录保留、不动。UI 文案明确「原拍板已落地，不能更正；请开新拍板」。
- **不伪造成功**：403/404/409/503 一律保留原 decision、显示可见原因；不本地改写 resolution、不发 `chorus:decision-amended`。

### 5.2 二次确认（用户明确要求）

点击「更正拍板」→ 填写表单 → 点「提交更正」→ 弹出**二次确认**（inline confirm 或小对话框，不用全屏 modal）：

> 「这会把拍板从 `<旧 action/option>` 改为 `<新 action/option>`， revision N → N+1，并**通知团队按新结果重新执行**；已按旧结果做的工作可能需要返工。确认提交？」
> `[取消]` `[确认更正并通知团队]`

- 取消：不写 journal、不发事件、revision 不变、保留表单草稿。
- 确认：才把 `confirm:'affects-execution'` 随请求发出；服务端强制校验（§4.2）。
- legacy-default 记录额外加一行：「该决策未记录落地状态；若团队其实已落地，请先由 Lead 标记，勿在此更正」。

### 5.3 提交后

- 成功：用返回 decision 重渲染；toast「已更正为 revision N；团队将按新结果重执行」；发 `chorus:decision-amended`；列表/badge 刷新；不切 tab。
- 409 `revision-conflict`：显示「已被其他窗口修改」，加载最新 revision，**保留输入但要求用户再次确认**后重提交；不自动覆盖。
- 409 `execution-started/already-landed`：提示改走补充拍板；刷新状态。
- 400/403/404/503：按既有 errorCopy 语义，不伪造成功。
- 1280/960：表单不横向溢出；键盘 Tab/Ctrl+Enter/Esc（dirty 确认）；`aria-busy`/`aria-live` 沿用编辑表单 token。

---

## 6. 边界、兼容与回滚

### 6.1 与 task-247 pending 编辑的边界

| 维度 | task-247 pending 编辑 | 本文拍板更正 |
|---|---|---|
| 前提 | `status==='pending'` | `status==='resolved' && executionState==='not_landed'` |
| 改什么 | agent 提交的**内容**（title/summary/options 文本/recommendation/risk） | 用户自己的**拍板结果**（resolution.action/optionId/note + summary） |
| status | 保持 pending | 保持 resolved |
| 审计 | `lastEdit{actor,at,revision,fields}` | `previousResolution` + `amendment{reason:'用户更正拍板',...}` |
| 事件 | `chorus:decision-edited`（仅 UI 刷新） | `chorus:decision-amended` + metrics `decision.amended`（**通知团队重执行**） |
| 端点 | `PATCH /api/decisions/:id` | `POST /api/decisions/:id/amend`（新） |
| UI 按钮 | 「编辑拍板内容」 | 「更正拍板」 |
| 互斥 | resolved 上 PATCH → 409 `not-pending`（已验证） | pending 上 amend → 409 `not-resolved` |

- 两条路径**不得互相fallback**：pending  editing 不能写 resolution；amend 不能改 options/evidence。

### 6.2 与 D-114 新证据强制 location / D-123 旧证据兜底的边界

- amend **不接受 `evidence` 字段**（出现即 `invalid-amendment`）；补充说明是纯文本 `note`/`summary`，不得塞入 `path` 伪装证据。
- `landedEvidence` 若带 `path`，必须带 `location`（D-114 R1/R5）；裸 path 拒绝写入，不因「落地证据」而放宽。
- 旧证据的 `legacyLocateByExcerpt` / D-123 label 章节兜底只在**读取/打开**生效；amend 不触发回填、不重写 journal。
- 要补新证据 → 走 D-114 authoring（选区/TOC/citation 生成 path+location）建**新决策**，不塞进更正。

### 6.3 旧决策兼容

- 缺 `executionState` ⇒ 派生 `not_landed` + `source:'legacy-default'`，UI 加提示（§2.1/§5.2）；**默认可更正**是用户明确要求（"旧决策兼容默认 not_landed"），风险由二次确认与可见提示兜住。
- 不回填、不批量迁移、不改 DecisionRecord schema 版本；旧 reader 忽略新字段。

### 6.4 回滚条件（什么情况下不/撤销更正）

| 触发 | 处理 |
|---|---|
| `executionState` 已是 `in_progress` / `landed` | 服务端 409，按钮隐藏；不改状态、不发事件。需人工按下行回滚或开新决策 |
| Lead/user 要把 `landed` 退回 `not_landed` | append 新 revision，`execution:{state:'not_landed',source:'human-override',changedBy,note,changedAt}`；旧快照保留；UI 才重新显示更正按钮 |
| 更正后团队发现新结果也错 | **再发一次更正**（revision+1，`previousResolution` 指向上一次更正结果），不删除旧记录；或开 supersede |
| 更正请求成功但事件投递失败 | 标 `amendment.event-delivery-failed`，重试通知；不新建 revision；不显示「已通知团队」 |
| 团队已按旧结果执行了一部分 | Lead 判定作废/返工；不自动删除产出、不自动 reopen task；`previousResolution` 作为依据 |
| 特性开关 `decision.resolutionAmendment.enabled=false` | 隐藏入口 + 服务端拒绝 amend；既有更正记录仍可读；无数据迁移 |
| 校验把合法场景误拒 | 修校验 bug，不放宽白名单； emergency flag 仅用于关闭整个能力，不用于静默写旧数据 |
| revision 冲突 / 跨窗口并发 | 409 + 最新 decision；用户重读后显式重试；不自动覆盖 |

---

## 7. Dev 实现清单（ordered；全部待实现）

> 行数纪律：L12 棘轮下 `protocol.ts` 130、`validation.ts` 280、`decision-store.ts` 244、`decision-routes.ts` 178 已由 D-115 固定；**新增逻辑优先放新文件 / 子文件夹**（含 README 五段语料），避免继续增行触顶 300。

1. **contracts**：`protocol.ts` additive `DecisionExecutionStateValue`/`DecisionExecution`/`ExecutionEvidenceRef`/`DecisionResolutionAmendment`/`DecisionAmendInput`/`DecisionRecord` 新字段；`validation.ts` re-export 新增类型；新建 `amend-validation.ts` 实现 `validateDecisionAmend`（白名单 + `confirm` + 限长 + `containsSensitiveData` + optionId 存在性）。
2. **store**：新建 `decision-amend.ts`（`buildAmendRecord` + `amend` 主逻辑）；`decision-store.ts` 仅新增薄包装 `amend()`（引用新模块）；`read()`/`effective()` 派生 legacy executionState；新增失败码 `not-resolved/execution-started/already-landed/confirmation-required`。
3. **execution 信号钩子**：新建 `decision-execution.ts`；消费 `task.claimed`/`task.completed`（显式 `decisionRefs`）与人工标记，写 `in_progress`/`landed`（优先级 §2.3）；`landedEvidence` 校验复用 D-114 location 规则；不自动降级。
4. **HTTP**：新建 `decision-amend-route.ts`（`POST /:id/amend`，user-only、draining、400/403/404/409/503）；`decision-routes.ts` 只加一行分派（保持 PATCH 语义不变）。
5. **事件**：在 [`.chorus/metrics/README.md`](../../../.chorus/metrics/README.md) 登记 `decision.amended`（先登记）；daemon append metrics 事件；投递失败状态可诊断。
6. **control-plane/IPC**：`decisions-channels.ts` 加 `chorus:decisions:amend`；`decisions-ipc.ts`/`preload-bridge.ts`/`decisions-requests.ts`/`decisions-aggregate.ts` 加 `amend` 路由（仅所属 workspace 在线、当前 workspace；跨区只读）；透传错误码。
7. **renderer/client**：`decisions-client.js` 加 `amend`；`decision-page.js` 按 §5.1 矩阵渲染按钮、`decision-amend-form.js`（复用 composer 映射 + summary 字段）、二次确认、成功/失败处理、`chorus:decision-amended` 事件；`decisions-view.js`/sidebar 显示 executionState 徽标、`previousResolution`/`amendment` 摘要与 legacy 提示。
8. **tests**：单元（validation/store/execution 信号/route）、IPC/聚合（在线/离线/跨区）、UI（可见性矩阵/二次确认/409/事件）、并发（两窗口 409）、legacy 派生、D-114 边界；不写真实 `.chorus/decisions.jsonl`（用 fixture root）。
9. **docs/索引**：本文 + `docs/architecture/agent/README.md` 索引与变更记录；`docs/README.md` 关键文档条目同步；**不改 src/tests/AGENTS/正式 evidence/journal**。

---

## 8. 测试矩阵（Test Matrix）

| # | 场景 | 前置 | 动作 | 期望 |
|---|---|---|---|---|
| T1 | pending | `status=pending` | 打开详情 | 只有「编辑拍板内容」，无「更正拍板」；amend 请求 → 409 `not-resolved` |
| T2 | resolved + not_landed | resolve 后默认 | 显示并点击更正 | 按钮可见；表单预填当前 action/optionId/note/summary；提交成功 revision N→N+1、`previousResolution`=旧、`actor=user`、reason=「用户更正拍板」、status 仍 resolved |
| T3 | resolved + landed | 有 `task.completed`+evidence | 打开详情 | 无「更正拍板」，显示「补充拍板/supersede」；amend → 409 `already-landed`；旧记录不变 |
| T4 | in_progress | 绑定 task 已 claim | 打开详情并点更正 | 按钮可见；无 `confirm:'affects-execution'` → 400 `confirmation-required`；有确认 → 成功 append + 事件，旧工作可能返工 |
| T5 | offline | daemon 停机、文件可读 | 打开详情 | 可看真实状态；按钮禁用 + 原因；无本地写入、无假成功；事件未发 |
| T6 | cross-workspace | 聚合视图里其他 workspace 的 resolved+not_landed | 打开详情 | 只读，按钮禁用「跨工作区只读」；无 IPC 写请求；不伪造成功 |
| T7 | revision-conflict | 两窗口同 revision | 先后提交两次更正 | 第一成功；第二 409 `revision-conflict` + 最新 decision；不覆盖；用户重读后显式重试 |
| T8 | 二次确认 | 已填新 option | 点提交→取消 / 点确认 | 取消：journal 行数不变、无事件、草稿保留；确认：才发 `confirm:'affects-execution'`、append + 事件各一次 |
| T9 | 事件通知 | T2 成功 | 检查事件 | `chorus:decision-amended` 带 `requiresReexecution:true`；metrics `decision.amended` 已登记且含旧/新 action+revision、不含 note 正文；团队可按新结果生成新指令 |
| T10 | 事件投递失败 | 人为让 metrics 追加失败 | 提交更正 | append 成功；标 `event-delivery-failed`；UI 不显示「已通知团队」；重试通知不增 revision |
| T11 | legacy 兼容 | 旧 resolved 记录无 executionState | 读取/打开 | 派生 `not_landed`+`legacy-default`；显示提示；可更正（用户要求）；journal 未写回 |
| T12 | 边界 | pending 上带 resolution 的 amend body | 请求 | 400 `invalid-amendment`，不静默忽略；resolved 上 PATCH 仍 409 `not-pending` |
| T13 | D-114 | `landedEvidence` 带裸 path、或更正 body 含 `evidence` | 提交 | 裸 path → 拒绝；`evidence` 字段 → `invalid-amendment`；不写 journal |
| T14 | 优先级 | task 信号=in_progress + Lead 标 landed | 读取 | `landed` 胜出；按钮隐藏；task 后重开不自动降级；人工回滚后才可更正 |
| T15 | 提交后失败 | 403/404/503 | 提交 | 原 decision 不变、无 `chorus:decision-amended`、无 metrics 事件；可见原因 |
| T16 | 布局/键盘 | 1280/960 | 表单操作 | 无横向溢出；Tab/Ctrl+Enter/Esc、二次确认可键盘完成；aria 状态正确 |

---

## 9. 验收点（Acceptance）

- **A1** resolved 后默认 `not_landed`（含旧记录派生），且不写回历史。
- **A2** 执行状态优先级：人工 > 落地证据 > task 信号；低优先级不覆盖高优先级；landed 不自动降级。
- **A3** 更正只改白名单字段；`previousResolution` 完整保留；revision+1；actor=user；理由固定「用户更正拍板」；append-only。
- **A4** 更正不改变 status；pending 编辑与 resolved 更正互不串线（双向拒绝码正确）。
- **A5** 并发 409、不覆盖；失败不改本地状态。
- **A6** 二次确认：取消零写入零事件；确认才带 `confirm` 凭证；服务端强制校验。
- **A7** 事件双通道（UI + metrics）只在新快照 append 后发；`requiresReexecution` 明确；正文不进日志；先登记 kind。
- **A8** 可见性矩阵 T1–T6 全对：landed/in_progress/offline/cross-workspace 不出现可写路径。
- **A9** 不伪造成功：任何错误分支都不显示「已更正/已通知团队」。
- **A10** D-114 边界：更正不改证据、`landedEvidence` 裸 path 被拒、旧证据不回填。
- **A11** 回滚路径齐备：特性开关、人工状态回滚、再次更正、事件重试均 append-only。
- **A12** 测试矩阵 T1–T16 通过；`pnpm typecheck/test/check` 由 Lead 亲跑并贴输出；L6 用户点检不可替代（按钮位置、确认文案、事件效果）。

---

## 10. 用户 / Lead 裁决（RA1–RA7，D-125）

| # | 问题 | 裁决 | 影响 |
|---|---|---|---|
| **RA1** | `in_progress` 是否允许更正？ | **允许**（覆盖文档默认建议）：只要尚未 `landed`，用户可更正；UI 必须强二次确认并提示团队可能已开始、旧工作可能返工 | 用户原话“团队还没真正落地”；in_progress 不等于 landed |
| **RA2** | Lead/user 是否可把 `landed` 显式回滚到 `not_landed`？ | **可**，append revision + reason；不自动降级 | landed 后仍需人工显式回滚才能更正 |
| **RA3** | 跨工作区是否严格只读？ | **是**，只在所属/当前 workspace 在线时可更正 | 与 resolve 不对称是有意安全边界 |
| **RA4** | 自动落地信号的充分条件 | `task.completed` + 显式 decisionRef + 完成证据；P1 加 `acceptance.approved`；仅 task.claimed 到 in_progress | 决定 landed 判定宽严 |
| **RA5** | `summary` 是否随更正一起改？ | **不允许**（D-135 覆盖）：摘要只读展示，不进入更正白名单，不写 previousSummary | 用户点检时明确质疑“那个摘要是啥，为什么给我修改” |
| **RA6** | 事件落点与命名 | metrics `decision.amended` 先登记 + renderer `chorus:decision-amended`；正文不进日志 | 团队据此重执行 |
| **RA7** | 是否要求服务端 `confirm:'affects-execution'` | **要求**，缺即 400 | 与 UI 二次确认形成双保险 |

> 本版 RA1–RA7 已生效；任一后续变更须出 v0.1 amendment，不覆盖本文。

---

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-23 | v0 | 首版（task-256，按 D-124 由 subagent 从源设计）：additive `executionState` 与优先级、resolved+not_landed 更正白名单 / `previousResolution` / revision+1 / 固定理由 / 事件通知、二次确认与可见性矩阵、task-247 与 D-114 边界、旧记录兼容、回滚、dev 清单、T1–T16 测试矩阵、A1–A12 验收、RA1–RA7 后由 D-125 裁决（RA1 覆盖默认）；只设计不实现 | subagent (task-256) |
