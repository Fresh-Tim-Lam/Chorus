# Acceptance Decision 事件闭环（改完自动进拍板）v1

> **用途**：把用户“我要求改前端某功能→改完→拍板页面出现验收项，并指示如何验收”落成可执行契约：验收项是**独立 DecisionRequest**（不是任务完成状态），由任务 owner 在 `task.completed` 后生成，进入现有 Decisions 屏/DecisionPage，**只有 user 拍板才算验收通过**；agent 不得自报通过。本文定义 schema/kind、blocking、CDP 真机预检、失败/过期 todo、过期 SLA、步骤结果持久化、UI 预留与 P0/P1。
> **目标读者**：用户（拍板）、Lead、dev-implementer、dev-reviewer、design-lead（DecisionPage）、daemon/API owner、todo-curator。
> **关联文档**：[`decision-workspace-scope.md`](decision-workspace-scope.md)（跨工作区拍板）、[`pre-read-decision-pack.md`](pre-read-decision-pack.md)、[`../../../src/contracts/decision/protocol.ts`](../../../src/contracts/decision/protocol.ts)、[`../../../src/contracts/decision/validation.ts`](../../../src/contracts/decision/validation.ts)、[`../../../src/daemon/decisions/decision-store.ts`](../../../src/daemon/decisions/decision-store.ts)、[`../../../src/tasks/task-store.ts`](../../../src/tasks/task-store.ts)（`task.completed`）、[`../../../.chorus/metrics/README.md`](../../../.chorus/metrics/README.md)（新事件 kind 必须先登记）、[`../../../todo/README.md`](../../../todo/README.md)（todo 条目）。
> **状态**：设计 v1（2026-11-22，product-architect，task-202/203）；**只设计，不实现**；新增 kind/payload 需 Decision 契约与 UI 团队评审；AD1/AD2/AD4 仍待拍板，其他按用户 task-203 拍板修订。

## 0. 用户修订结论（task-203）

1. **blocking 不一定 false**：默认 false；**高风险或用户明确要求验收前不能继续 → true**；字段/规则/影响见 §2.3、§8.3。
2. **CDP 真机预检**：UI 操作可用 CDP 自动跑真机预检，写入 `steps/evidence` 的可选 `cdpPrecheck`（命令/断言/截图/log）。它只是**预检证据**，**不能替代 user 验收**，不能让 AI 自报通过；见 §8.2。
3. **失败/要求修改/过期不自动重开 task**，但**必须生成 todo 条目**（风险/优先级/幂等）；新 revision 新验收；见 §8.4。
4. **过期定义**：`expiresAt` 按 task class/risk/user 指定 SLA 计算；到期展示、可续期（P1，user 批）、**expired 不自动通过**；见 §8.5。
5. **持久化步骤结果**：P0 仅内存勾选、不写盘；P1 每条 step 持久化 pass/fail/skipped + 证据 ref + 执行人 + 时间 + acceptance revision；与验收 revision 绑定；失败/漂移 stale；**勾选 ≠ 用户批准**；见 §8.6。

## 1. 复用 Decision 还是新建？

| 方案 | 描述 | 评价 |
|---|---|---|
| **A（推荐）** | 现有 `/api/decisions` + 新增 `kind:'acceptance'` + 结构化 `acceptance` payload | 复用审批/幂等/审计/Decisions 屏；语义清晰、可按 kind 过滤；需 additive schema 与 UI 展示 |
| B | 复用 `kind:'confirm'`，验收信息塞进 summary/evidence | 无新 kind，但语义弱、无法稳定展示步骤/证据 |
| C | 新建 AcceptanceRecord/board/API | 隔离强，但重复审批/看板/跨工作区/权限逻辑 |

**推荐 A**；本文按 A 定义。`acceptance` 是 Decision 的**子类型**，不是新任务状态。

## 2. 契约 schema（additive）

### 2.1 DecisionInput 扩展

```ts
kind: 'acceptance'
acceptance: AcceptancePayload
blocking: boolean            // 默认 false；高风险/用户指定可 true（§2.3）
// 不使用 options/recommendation/defaultAction
```

- `DECISION_KINDS` 增加 `'acceptance'`；`DecisionAction` 复用 `approve | reject | request_changes`（`choose` 非法）。
- `acceptance` 仅在 `kind==='acceptance'` 时必填；其他 kind 出现 → 校验失败。
- `defaultAction` 禁止；`blocking` 为 true 时 `acceptance.blockingPolicy` 必填（理由/来源）。
- `requestedBy.member`=创建者、`task`=taskId；`title` 以 `[验收]` 开头；`risk` 由 change/impact 填。
- 旧记录/旧 reader 忽略新 kind/payload；不重写历史 journal；部署顺序：daemon/validation 先支持，再开 feature flag。

### 2.2 AcceptancePayload（`chorus/acceptance/v1`）

```ts
interface AcceptancePayload {
  schema: 'chorus/acceptance/v1';
  version: number;                       // acceptance revision，从 1 起；重发/新 revision 递增
  source: {
    taskId: string; taskRevision: number; taskTitle: string;
    changeRequestRef?: string;           // 用户变更请求/原话引用
    completedAt: number;                 // 来自 task.completed
    completionEvidence: EvidenceRef[];   // 至少 1
  };
  changePoints: ChangePoint[];           // 至少 1
  implementationEvidence: EvidenceRef[]; // 至少 1
  environment: { workspaceId?: string; workspaceName?: string; version?: string; build?: string; url?: string; setup?: string[] };
  steps: AcceptanceStep[];               // 1–20，可执行
  expectedOutcome: string;
  failureHandling: { symptom?: string; rollback: string; recovery?: string };
  operationPath: string[];               // 怎么进入验收页面/命令
  evidence: EvidenceRef[];
  blockingPolicy?: {                     // blocking=true 时必填
    reason: string;
    source: 'default' | 'risk' | 'user' | 'task-class';
    decidedBy?: 'system' | 'user';
  };
  expiryPolicy?: {                       // expiresAt 的来源/依据（§8.5）
    slaHours: number;
    source: 'risk' | 'task-class' | 'blocking' | 'user';
    setBy: 'system' | 'user';
  };
  cdpPrecheck?: CdpPrecheck;             // 可选：CDP 真机预检证据（§8.2）
}

interface ChangePoint { id: string; kind: 'file'|'route'|'behavior'|'config'|'api'; ref: string; summary: string }

interface AcceptanceStep {
  id: string; order: number; title: string;
  action: 'navigate'|'click'|'input'|'run'|'observe'|'api';
  path: string; target?: string;
  expected: string; passCriteria: string;
  evidenceRefs?: string[];
  cdpCheckId?: string;                   // 关联 cdpPrecheck.checks[].id
}

interface EvidenceRef {
  id: string; type: 'screenshot'|'log'|'test'|'diff'|'file'|'url'|'command';
  path: string; label: string; sha256?: string; createdAt?: number; redacted?: boolean;
}
```

**校验（fail closed）**：真实 `task.completed`；`changePoints` ≥1、`implementationEvidence` ≥1、`steps` 1–20、`operationPath` ≥1、`failureHandling.rollback` 非空；每个 step 有 path/expected/passCriteria，禁止“看看/正常”不可判定；UI 变更至少 1 个 screenshot/log/E2E；文件证据存在/hash 匹配；`blocking=true` 必须有 `blockingPolicy.reason`；`expiresAt` 与 `expiryPolicy` 一致；总 payload ≤64KB。

### 2.3 blocking 规则、字段与影响

**字段**：`DecisionInput.blocking` + `acceptance.blockingPolicy`（reason/source/decidedBy）。
**默认**：`false`（普通 UI 功能验收不阻塞实现/任务状态）。

| 条件 | blocking | 谁定 |
|---|---|---|
| `risk.level` = high/critical | **true** | creator 按规则；user 可覆盖 |
| 用户明确要求“验收通过前不能继续/不能算完” | **true** | user |
| task class = release/security/data-migration/high blast radius | **true** | creator，user 可覆盖 |
| 普通 frontend/feature、medium/low risk | false（默认） | creator |
| user 明确要求不阻塞 | **false**（user override） | user |
| 用户指定 blocking=true | **true** | user |

- **creator 只能按规则提议；user 可显式覆盖 true/false**；Lead 不能静默改 user 的决定。
- **影响**：
  1. 看板：blocking=true 出现在“阻塞”筛选，优先级更高；pending 仍可见。
  2. 任务：**completed 状态不变**；若 gate/closeout 读取，则 blocking 验收未解决前**阻止任务收口/依赖交接**（P1 强制执行；P0 只携带标记/展示，不自动改任务）。
  3. 失败/过期：blocking 验收失败/过期不自动重开 task，但 todo 优先级 P0、不得当作通过。
  4. 不阻塞 agent 实现/claim 本身；只影响“收口/后续依赖”这类可定义门点。
- blocking=false 为 advisory：仍生成 todo，但不阻断流程。

## 3. 事件闭环

```text
用户变更请求（用户/Lead 记录）
   └─ 任务创建 → claim → 实现/测试 → 证据落盘
        └─ task.completed（现有 task-store；含 evidence/revision）
             ├─ 可选：CDP 真机预检（runtime/tool）→ cdpPrecheck 证据
             ├─ agent 生成 AcceptancePayload（含 blocking/expiry/cdpPrecheck）
             ├─ 校验（必填/证据/步骤/blockingPolicy/expiresAt）
             ├─ POST /api/decisions（kind=acceptance）→ pending + acceptance.requested
             └─ 校验失败 → 不创建；告警/重试；任务仍 completed（≠验收通过）
                  │
                  ▼
        Decisions 屏左栏（验收徽标/待验收/阻塞筛选）
             └─ DecisionPage：来源/变更点/证据/CDP 预检/步骤/预期/回退/操作路径/过期时间
                  ├─ user approve → accepted
                  ├─ user reject → rejected         → todo（§8.4）
                  ├─ user request_changes → changes_requested → todo（§8.4）；不自动 reopen task
                  ├─ expiresAt 到 → expired         → todo（§8.4）；不自动通过
                  └─ cancel/superseded → cancelled
```

**事件 kind**（新 kind 必须先登记 `.chorus/metrics/README.md`）：
- `acceptance.requested`（创建）、`acceptance.resolved`（user 动作）、`acceptance.expired`（扫描到期）、`acceptance.followup_created`（生成 todo）、`acceptance.renewed`（P1 续期）。
- 不新增“acceptance.passed_by_agent”；AI 不能写通过。

## 4. 谁创建 / 谁审批 / 谁定 blocking

| 角色 | 职责 | 禁止 |
|---|---|---|
| **task owner/implementer** | `task.completed` 后生成 payload、创建 Decision、提供证据/步骤/CDP 预检请求；按规则提议 blocking | 不能审批/自报通过；不能改 user 的 blocking 决定 |
| **Lead** | 完整性预检、多 agent 汇总、必要时代创建；可请求 todo 优先级调整 | 不能替代 user 审批；不能伪造证据 |
| **dev-reviewer** | 可选预检：步骤可执行性/证据完整性 | 不能审批/判定通过 |
| **user** | 唯一审批：approve/reject/request_changes；可覆盖 blocking；P1 可续期 | 不要求逐步骤持久化；最终动作是验收结论 |
| **runtime** | 触发/校验/写 Decision/审计/到期扫描/todo 生成 | 不得自动通过、不得 defaultAction |

- creator ≠ approver；审批 actor 固定 `user`（HTTP 层强制）。
- 多 agent：Lead 指定一个 creator；其他 agent 只供证据，避免重复验收项。

## 5. 幂等与版本

- `idempotencyKey = acceptance:<workspaceId>:<taskId>:<taskRevision>:<acceptanceVersion>`。
- 同一 key 重复创建 → 返回已有；不产生重复验收项。
- task rework 后再次 completed → 新 taskRevision/新 key/新验收；旧 pending supersede/cancelled。
- 同一 taskRevision 过期后重发 → `acceptanceVersion+1`、新 key、新 Decision；旧 expired 保留（superseded 标记）。
- 已 accepted/rejected/changes_requested 不可重复 resolve（409/not-pending）；新版本必须新 Decision。
- todo 幂等键：`acceptance-followup:<workspaceId>:<decisionId>:<acceptanceVersion>:<outcome>`；重复生成返回已有，不重复开条。
- 续期（P1）不得改变 acceptance 内容/version，只延长 `expiresAt`；续期动作记审计，不改验收结论。

## 6. 状态机（验收视角）

```text
draft (agent 侧，未创建)
  └─ POST → pending
        ├─ user approve → accepted
        ├─ user reject → rejected
        ├─ user request_changes → changes_requested（note 必填）
        ├─ expiresAt 到 → expired（不通过、不自动执行）
        └─ cancel/superseded → cancelled
```

| DecisionRecord | resolution.action | 验收状态 | todo |
|---|---|---|---|
| pending | — | 待验收 | — |
| resolved | approve | **accepted** | 无 |
| resolved | reject | **rejected** | 必须有（§8.4） |
| resolved | request_changes | **changes_requested** | 必须有（§8.4） |
| expired | — | expired（不通过） | 必须有（§8.4） |
| cancelled | — | cancelled | 按需（supersede 不必） |

- 不新增持久 `acceptanceState` 字段；由 `status + resolution.action` 派生。
- `request_changes`/`rejected` **不自动 reopen task**；Lead/user 决定返工/重开；重开后再完成 → 新 revision/新验收。
- 过期不等于通过；P1 续期只改 expiresAt，不改状态为 accepted。

## 7. 与任务 `completed` 的关系

- `task.completed` 是现有事件，代表实现+证据；**不写 accepted**。
- Acceptance Decision 只在 `task.completed` 成功后创建；`task.completion_rejected` 不创建。
- 任务状态仍是 ready/in_progress/completed；验收状态只存在 Decision；任务板可投影“待验收/已验收/不通过”（P1），不改任务状态。
- blocking=true 时只影响收口/依赖交接门点（P1），不自动回退 completed。
- 创建失败：任务保持 completed，产生告警/指标；**没有验收项 ≠ 验收通过**。

## 8. 验收步骤、CDP 预检、todo、过期、步骤结果

### 8.1 可执行步骤/证据（不变）

每个 step 必须有 action/path/target（适用时）/expected/passCriteria/证据 ref；UI 变更至少 1 个 screenshot/log/E2E；操作路径单独列出；失败回退可执行；禁止“打开看看/正常”。示例见 v0 §8，schema 已覆盖。

### 8.2 CDP 真机预检（可选 `cdpPrecheck`）

```ts
interface CdpPrecheck {
  schema: 'chorus/acceptance/cdp/v1';
  executedBy: 'runtime' | 'tool' | 'user';
  executedAt: number;
  tool: { name: string; version: string };
  target: { url: string; workspaceId?: string; viewport?: { width: number; height: number } };
  checks: Array<{
    id: string; stepId?: string;
    action: 'navigate'|'click'|'input'|'assert';
    target?: string;                         // selector/url
    expected: string; observed?: string;
    status: 'pass'|'fail'|'skipped';
    screenshotRef?: string; logRef?: string;
    durationMs?: number;
  }>;
  summary: { pass: number; fail: number; skipped: number };
  evidenceRefs: string[];
  limitations?: string[];                    // mock 数据/测试账号/未覆盖步骤
}
```

- **定位**：CDP 真机预检是**辅助证据**，不是验收结论；可写入 steps（`cdpCheckId`）和 evidence（screenshots/log）。
- 允许：runtime/tool 在真实浏览器跑点击/输入/断言，产出截图/log；agent 可请求/附加。
- **禁止**：用 `cdpPrecheck.status=pass` 直接设置 accepted；禁止 AI 写“用户已通过”；失败/跳过必须显示，不得隐藏。
- 用户仍必须通过 composer approve；CDP 预检只帮助复核。
- UI 标签：“CDP 预检：通过/失败/未运行（非验收）”；failed/skipped 在通过按钮旁警示，但最终由 user 决定（可要求修改）。
- 预检失败是否阻止创建？P0 允许创建但显著标记；P1 可配置高风险必须在预检通过后才能创建/通过。信息不足不伪造。

### 8.3 blocking 对看板/任务的影响

见 §2.3；补充：
- P0 只携带 `blocking`/`blockingPolicy` 并在看板筛选/优先级展示；**不自动改任务状态**。
- P1 在任务收口/依赖交接处读取 blocking：pending/expired/rejected 时阻止“完成收口/交接”，需 user 决策/新验收；implementation completed 仍保留。
- 高风险验收 blocking=true 时，过期生成 todo 优先级 P0；不得自动放行。

### 8.4 失败/要求修改/过期 → todo（不自动 reopen task）

**触发**：`reject`、`request_changes`、`expired`（以及 P1 的 blocking 未解决提醒）。
**不做**：不自动 reopen task、不自动创建新任务、不改 completed；返工由 Lead/user 明确决策。

**todo 条目（新增 `todo/acceptance-followups.md` 表/JSONL，由 todo-curator 管理）**：

```ts
interface AcceptanceFollowup {
  todoId: string;                        // 稳定 id
  idempotencyKey: string;                // acceptance-followup:<workspace>:<decision>:<version>:<outcome>
  source: { decisionId: string; workspaceId?: string; taskId: string; taskRevision: number; acceptanceVersion: number };
  outcome: 'rejected' | 'changes_requested' | 'expired';
  title: string; reason: string;
  requiredAction?: string;               // 建议返工/补充证据/重新验收
  risk: 'low'|'medium'|'high'|'critical';
  priority: 'P0'|'P1'|'P2';              // risk high/critical 或 blocking → P0；medium → P1；low → P2
  status: 'open'|'closed'|'superseded';
  createdAt: number; updatedAt?: number;
  owner?: string;                        // 由 Lead/todo-curator 分派
}
```

- **谁生成**：runtime/Lead 在 resolve/expiry 时生成；不是 AI 自报；todo-curator 分派/关闭；user/Lead 可覆盖 priority（记录来源）。
- **幂等**：同 decision/version/outcome 只生成一条；重复返回已有；new revision 新 key。
- **与验收关系**：todo 不等于新 task；只有 Lead/user 明确才创建返工 task。新 acceptance accepted 后可关闭对应 todo（P1）。
- 若 blocking=true：todo P0；若 blocking=false：仍生成，按 risk 排 P1/P2。
- 过期 todo 需包含“重新验收/续期”选项说明；不自动通过。

### 8.5 过期（expiresAt/SLA/展示/续期）

**计算**（创建时写入 `expiresAt`，`expiryPolicy` 记录依据）：

| 条件 | 默认 SLA（可配置） |
|---|---|
| user 显式指定 expiresAt | 以 user 为准（clamp 1h–30d） |
| risk high/critical 或 release/security/data | 24h |
| risk medium | 3 天（72h） |
| risk low / 普通 UI | 7 天（168h） |
| blocking=true | min(默认, 48h) |
| 无法判定 | 7 天 + 标记 `source:'default'` |

- `expiryPolicy: {slaHours, source, setBy}`；`expiresAt = createdAt + slaHours*3600s`；user 可显式覆盖；P0 不改已创建值。
- **展示**：DecisionPage/看板显示剩余时间、已过期徽标；左栏“已过期”状态；不影响其他筛选。
- **到期行为**：`expired`；**不自动通过、不自动执行、不自动重开**；生成 todo（§8.4）、事件 `acceptance.expired`；blocking 仍保持未满足。
- **续期**：P1 `POST /api/decisions/:id/renew`，仅 **user**（或 user 明确授权 Lead）可续，pending 才可续；`{extendHours, reason}`；更新 expiresAt + 审计/事件 `acceptance.renewed`；不改内容/version；已 expired 需 **新 acceptanceVersion 重发**，不复活旧项。
- 续期次数/上限（P1 可配）防止无限拖；不允许 agent 给自己续期。
- 过期后重新验收：同一 taskRevision 新 `acceptanceVersion+1`，新 Decision；旧 expired 保留并 superseded。

### 8.6 持久化步骤结果（P0 vs P1）

**“持久化步骤结果”是什么**：把用户/工具在每条验收步骤上的核查结果（pass/fail/skipped + 证据 + 执行人 + 时间 + acceptance revision）写到磁盘，供审计/恢复/判断是否重新验收；**它不是用户批准**。

| 阶段 | 行为 |
|---|---|
| **P0** | DecisionPage 勾选只存内存/组件 state，**不写盘、不进 DecisionRecord**；刷新丢失；仅辅助用户按步骤复核；最终必须通过 composer approve/reject/request_changes；勾选不能当批准 |
| **P1** | 每条 step 结果持久化；绑定 acceptance version；提供审计/恢复/过期判断；仍不能替代 user 批准 |

```ts
interface AcceptanceStepResult {
  stepId: string;
  status: 'pass' | 'fail' | 'skipped';
  evidenceRefs: string[];
  executedBy: { kind: 'user'|'agent'|'runtime'; id?: string };
  executedAt: number;
  acceptanceRevision: number;            // 绑定 acceptance revision（= payload.version）
  decisionRevision: number;              // 记录当时的 DecisionRecord.revision
  decisionId: string;
  note?: string;
}
```

- 存储：`.chorus/agents/acceptance/<decisionId>/step-results.<acceptanceRevision>.jsonl`（append-only、P1）；或 acceptance payload 的独立附件；不塞进 DecisionRecord 主 schema（避免膨胀）。
- **绑定**：`acceptanceRevision`（= `acceptance.version`）+ `decisionRevision`；若 acceptance 重发/内容变化/新 revision → 旧 step results `stale`，不复用。
- **漂移/失败 stale**：环境/version/build 变化、证据 hash 不符、CDP 预检失败/跳过、step 内容变更 → 结果 stale，需重做；不得把 stale 结果当 pass。
- **权限/语义**：agent 可记录工具执行结果（observation），user 可勾选；但 **Decision resolve 仍只由 user**；UI 将“步骤结果”和“验收结论”分开展示；“全部 pass”不等于 approved。
- **P1 API/接口**：步骤结果读写/清空按 decision/version 限定；拒绝跨 version 写入；审计。

## 9. DecisionPage / 左栏 UI 预留（不实现）

### 9.1 左栏
- 验收项同列；kind 徽标 `验收`；建议 kind 过滤 `待验收`；blocking 项进“阻塞”筛选；过期项显示“已过期”。
- 计数/跨工作区按 [`decision-workspace-scope.md`](decision-workspace-scope.md)。

### 9.2 DecisionPage 占位
```text
[验收] <title>                    [待验收/已通过/不通过/要求修改/已过期] [阻塞]
来源：task / 变更请求 / completedAt / 环境（workspace/version/build/url）
变更点；实现证据；操作路径
CDP 预检：通过/失败/未运行（非验收）  [截图/log]
验收步骤：☐ step（action/path/expected/passCriteria/证据）
         P0 本地勾选；P1 持久化结果（执行人/时间/version）
预期结果；失败回退；证据；过期剩余时间/续期（P1）
[通过] [要求修改（必填说明）] [不通过（必填说明）]   ← 复用 composer
横幅：任务完成 ≠ 验收通过；只有你批准才通过；CDP/勾选不替代批准
```
- 步骤勾选 P0 不写盘；P1 持久化但仍是“结果”，不是批准。
- 证据缺失/hash 不符/预检失败 → 警示；P1 高风险可禁用通过直到预检通过。
- 前端不实现；组件名建议 `AcceptancePanel`/`AcceptanceStepList`/`AcceptanceEvidence`/`AcceptanceCdpPrecheck`。

## 10. P0/P1 切片与回滚

| 切片 | 内容 | 回滚 |
|---|---|---|
| **P0.1** | kind+payload schema/校验（含 blockingPolicy、expiryPolicy、cdpPrecheck 可选） | feature flag 关闭创建；旧记录不受影响 |
| **P0.2** | task.completed 触发创建；CDP 预检可选附加；幂等 | 关钩子 → 无验收项；不伪造通过 |
| **P0.3** | 左栏/DecisionPage 展示（步骤/证据/CDP/过期/blocking）；P0 步骤勾选仅内存 | 隐藏验收 UI；普通 Decisions 照常 |
| **P0.4** | user 审批；reject/request_changes/expired 生成 todo；事件 kind 登记；expired 展示 | 关 todo 生成/resolve；pending 保留 |
| **P1.1** | 步骤结果持久化（step pass/fail/skipped + 证据/执行人/时间/version）；stale 规则 | 关闭持久化回内存勾选 |
| **P1.2** | CDP 预检自动 runner/截图；高风险预检门禁；续期 API/UI | 关自动化回手工/展示 |
| **P1.3** | blocking 收口/交接门点强制执行；todo→返工任务；验收历史/统计 | 关强制执行/回 advisory |

- 无 DecisionRecord 破坏性变更；不重写 journal；回滚不迁移数据。
- 前置：事件 kind 在 `.chorus/metrics/README.md` 登记；todo 文件由 todo-curator 建。

## 11. 风险

| 风险 | 缓解 |
|---|---|
| AI 自报通过/伪造证据 | user-only resolve；无 defaultAction；文件 hash；CDP 预检明确“非验收” |
| blocking 误判/滥用 | 默认 false；规则表；user override；Lead 不能静默改 |
| CDP 预检 false confidence | 只作证据；失败/跳过可见；不替代批准；记录限制 |
| todo 风暴/重复 | 幂等 key；risk/priority；todo-curator 分派；new version 新 key |
| 过期 SLA 不合理/拖延 | 按 class/risk/user；展示倒计时；P1 续期仅 user；不自动通过 |
| 步骤结果被当批准 | UI 分离；resolve 独立；P1 权限/审计；stale 不复用 |
| 证据过期/环境漂移 | version/build/url 记录；hash；stale 标记 |
| 失败自动动作误触发 | 明确不自动 reopen/不自动创建任务；todo 只是条目 |
| 截图/日志泄密 | redacted；本地；P1 权限/保留；不注入外部 |
| completed 误当 accepted | 文案/徽标/接口分离；任务状态不变 |

## 12. 决策包条目（A/B/C）

| # | 问题 | A | B | C | 推荐 |
|---|---|---|---|---|---|
| **AD1** | kind | **新 `kind:'acceptance'` + payload** | 复用 `confirm` | 独立 board | **A（待拍板）** |
| **AD2** | 谁创建 | **task owner agent（Lead 可代/预检）** | Lead 统一 | runtime 全自动 | **A（待拍板）** |
| **AD3** | blocking | **默认 false；高风险/用户指定 true（§2.3）** | 永远 false | 永远 true | **A（用户已定方向）** |
| **AD4** | 证据门槛 | **UI 必截图/日志；非 UI 必 test/log/command/diff** | 仅文字 | 可选 | **A（待拍板）** |
| **AD5** | 失败/要求修改 | **不自动 reopen；生成 todo；Lead 决策返工；新 revision 新验收** | 自动 reopen | 不生成 todo | **A（用户已定方向）** |
| **AD6** | 左栏 | **徽标+待验收筛选+blocking/过期标记** | 只在全部 | 独立导航 | **A** |
| **AD7** | 过期 | **SLA 计算、到期 expired、不自动通过；P1 user 续期** | 自动通过 | 自动取消 | **A（用户已定方向）** |
| **AD8** | 步骤结果 | **P0 内存勾选；P1 持久化+stale；勾选≠批准** | P0 持久化 | 不记录 | **A（用户已定方向）** |
| **AD9** | CDP 预检 | **可选 cdpPrecheck，仅证据** | 强制预检才可通过 | 不做 | **A** |
| **AD10** | 过期 SLA | **class/risk/user 表（§8.5）** | 固定 7 天 | 不设过期 | **A** |
| **AD11** | todo 归属/优先级 | **todo-curator 管理；risk/blocking 定 P0/P1/P2** | agent 自管 | 只记录不排优先级 | **A** |
| **AD12** | 续期权限 | **仅 user（P1）** | Lead 可代 | 任何人可续 | **A** |

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-22 | v0 | 首版（task-202）：Acceptance Decision 事件闭环、kind/payload、task.completed 触发、creator/approver、幂等/状态机、证据/步骤、UI 预留、P0/P1、AD1–AD8 | product-architect |
| 2026-11-22 | v1 | task-203 用户修订：blocking 条件化（高风险/用户指定 true）、可选 cdpPrecheck（非验收）、失败/过期生成幂等 todo 且不自动 reopen、SLA/过期/续期、P0/P1 步骤结果持久化与 stale；AD 表更新（AD9–AD12） | product-architect |
