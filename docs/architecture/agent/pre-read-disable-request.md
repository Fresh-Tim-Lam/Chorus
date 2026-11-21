# Disable Request：Q4 修正语义与 Runtime Decision 映射

> **用途**：落实用户 task-170 对 Q4 的修正：**默认必读；agent 可以自关，但只能发 Disable Request（复用现有 Runtime Decision Request / Decisions 屏 `/api/decisions`），不能直接设 `enabled=false`；pending 期间仍强制；用户 approve 后才关闭；reject 保持开启；全程审计；P1 人类 lock/强制。** 并给出与现有 Decision 协议/字段/发起/审批/幂等/审计/metrics kind 的映射。
> **目标读者**：dev-implementer、dev-reviewer、Lead、design-lead（Decisions 屏文案/交互）、metrics owner（登记新 kind）。
> **关联文档**：[`pre-read-gate.md`](pre-read-gate.md)、[`pre-read-schema.md`](pre-read-schema.md)、[`pre-read-options.md`](pre-read-options.md)（Q4 已拍板）、[`pre-read-glossary.md`](pre-read-glossary.md)、[`../../../todo/decisions.md`](../../../todo/decisions.md)（D-069 运行时决策）；实现 [`src/contracts/decision/protocol.ts`](../../../src/contracts/decision/protocol.ts)、[`src/contracts/decision/validation.ts`](../../../src/contracts/decision/validation.ts)、[`src/daemon/decisions/decision-store.ts`](../../../src/daemon/decisions/decision-store.ts)、[`src/daemon/http/decision-routes.ts`](../../../src/daemon/http/decision-routes.ts)、[`src/runtime/decision/decision-client.ts`](../../../src/runtime/decision/decision-client.ts)。
> **状态**：语义 v1（2026-11-21，product-architect，task-170）；**已拍板**（Q4 修正）；**未实现**；不新建 board、不改 src。

## 0. 一句话

> **Gate 默认开启（`enabled=true`）。agent 只能“申请关闭”，不能直接关闭；申请是一条 Runtime Decision Request，显示在现有 Decisions 屏；申请 pending 期间 gate 仍强制；只有用户 `approve` 才把 gate 关闭；`reject`/`request_changes` 都保持开启；所有动作有审计。**

## 1. 为什么不是“agent 直接自关”

- 用户 task-170：**默认必读；可以自关，但必须走审核事件/拍板看板**。直接自关会让“必读”变成口头承诺，且无法审计“谁在什么时候放行了什么”。
- 复用现有 Runtime Decision Request（D-069、`/api/decisions`、Decisions 屏），**不新建 board**；不引入第二套审批 UI/存储。
- 与 Q4 原结论的关系：**Q4 已修正**——原“允许自关+审计”改为“允许**申请**关闭 + 用户审批 + 审计”；P1 人类 lock/强制不变。

## 2. 状态与语义

```text
GateConfig.enabled = true（默认；agent 可改 sources/limits，不能直接改 false）
        │ agent 发 Disable Request（创建 Decision，pending）
        ▼
   pending ──► gate 仍强制（未批准不生效）
        │
        ├── user approve ──► gate 关闭（materialize：config.enabled=false，记录 decision_id）
        ├── user reject ──► 保持开启（无 config 变更）
        ├── user request_changes ──► 保持开启（note 记录；agent 可调整后重新申请）
        ├── agent cancel（/cancel）──► 保持开启（审计）
        └── expired（Decision 到期）──► 保持开启；agent 可重新申请

之后：agent 可自行 re-enable（enabled=true，无需审批；安全方向），写审计；
      P1 人类 lock/强制可使 approved disable 失效/禁止关闭。
```

**硬语义**：
1. `enabled=true` 为默认；agent **不能**直接 `enabled=false`（配置写入返回 `disable-request-required`）。
2. **pending 期间仍强制**：不得因“已申请”而跳过/放宽 gate；pending 只影响可见状态，不影响强制。
3. **approve 才关闭**：关闭以用户 `action=approve` 的 DecisionResolution 为准；materialize 到配置 journal（system actor，记录 decision id/revision）。
4. **reject / request_changes 保持开启**；reject 无 note 也可，request_changes 必填 note（Decision 协议要求）。
5. **审计**：Decision journal（`.chorus/decisions.jsonl`）记录申请/审批/理由/actor/时间；pre-read config journal 记录 materialized enable/disable/re-enable；metrics 事件记录申请/审批结果。
6. **P1 lock/强制**：人类可 lock（禁止申请/审批关闭）或强制必读；approved disable 在 lock 下不生效；MVP 不做。
7. **单一 pending**：每个 agent 同时最多一条 pending Disable Request；重复申请幂等返回已有，不重复创建。
8. **scope**：MVP 仅“关闭该 agent 的整个 gate”，不支持按 source/network 局部关闭（P1 再议）；申请 summary 必须写理由与影响。

## 3. 与现有 Decision 协议映射

### 3.1 决策类型（Decision.kind，旧称 type）

现有 `DECISION_KINDS = ['approve','choose','confirm','escalate']`。Disable Request 使用 **`kind: 'approve'`**：
- 语义是“请用户批准一个动作（关闭 gate）”；用户 resolve 用 `approve` / `reject` / `request_changes`。
- **不用 `choose`**（无多选项；且 `choose` 需要 options）。
- **不用 `confirm`**（confirm 语义更接近“确认信息”而非批准动作，避免与 Intent confirm 混淆）。
- **不用 `escalate`**（升级语义）。
- 若未来需要多选项（如“只在某任务关闭”），P1 可改 `kind:'choose'` + options，另立决策。

### 3.2 字段映射（`DecisionInput`）

| Decision 字段 | Disable Request 取值 | 说明 |
|---|---|---|
| `idempotencyKey` | `pre-read-disable:<agent_id>:<config_revision>:<fingerprint>`（≤200） | fingerprint = sha256(reason + scope) 前 16 hex；重复提交同内容返回已有 |
| `title` | `[Pre-Read] Disable Request · <agent_id>` | 前缀 `[Pre-Read]` 便于识别/过滤；≤200 |
| `summary` | 关闭理由 + 影响（哪些任务/网络会失去强制）+ 期望范围/时长（MVP 仅整 gate） | ≤4000；不写正文/密钥 |
| `kind` | `'approve'` | 见 §3.1 |
| `requestedBy.member` | `agent_id` | 服务端必须校验 = requester；**不得**代他人发起 |
| `requestedBy.task` / `command` | 可选（当前任务/命令） | 便于追溯 |
| `blocking` | `false` | pending 仍强制，agent 可继续工作；无需用户立即响应 |
| `options` | 不填 | approve kind 不需要；若填会显示为选项，MVP 不用 |
| `recommendation` | 不填（**尤其不得推荐关闭**） | 避免 agent 引导用户放行 |
| `risk` | `{level:'high', reversible:true, impact:'将失去协议/规范必读强制', notes:'...'}` | 关闭必读属高风险；reversible 因可 re-enable |
| `evidence` | 最多 10 条：当前 config 摘要（`label:'current config'`, `path:'.chorus/agents/pre-read/config.jsonl'`）、相关任务/网络清单 | 只给路径/摘要，不贴正文 |
| `expiresAt` | 不设（MVP） | 若设，到期=未批准，保持开启 |
| `defaultAction` | **绝不设置** | Decision 协议只存审计、不自动拍板；审核式自关必须用户实际 approve |

### 3.3 谁可发起 / 谁可审批

| 动作 | 允许者 | 机制/限制 |
|---|---|---|
| 发起 Disable Request | **该 agent 本人** | 由 Pre-Read 服务代发 `POST /api/decisions`；校验 `requestedBy.member === requester`；不得代发 |
| 查看 | 任意本地调用方（当前无认证） | `GET /api/decisions`；Decisions 屏 |
| 审批 | **仅 user** | `POST /api/decisions/:id/resolve`，body `actor='user'`；agent 调用→**403 user-only**（现有路由已强制） |
| `approve` | 仅 user | materialize 关闭 |
| `reject` | 仅 user | 保持开启 |
| `request_changes` | 仅 user | 保持开启，note 必填 |
| 取消 pending | agent（`/cancel`，actor 字符串） | 保持开启；审计 |
| 过期 | 系统（读取时计算，不自动拍板） | 保持开启；不自动执行 defaultAction（现有 Decision 语义） |

> **信任限制（必须如实）**：P0 无用户认证（D-069 同），`actor='user'` 是协议约定；审批安全边界见 [`pre-read-options.md`](pre-read-options.md) Q8/权限章节。Disable Request 不改变该限制。

### 3.4 幂等与并发

- **Decision 层**：`idempotencyKey` 相同 → 返回已有记录（`idempotent:true`），不重复创建；这是现有 `DecisionStore.create` 行为。
- **Pre-Read 层**：同一 agent 已有 pending → 直接返回该 pending（不新建）；fingerprint 相同 → 返回已有（可能是 resolved）；不同理由 → 新 pending（需先无 pending）。
- **审批并发**：`resolve` 只接受 pending；重复 resolve 返回 `409 not-pending`（现有）；approve/reject 并发只有先到者成功。
- **审批 stale**：申请记录 `config_revision`；若审批时 config revision 已变，materialize 不得静默关闭新配置——标记 `stale`/要求重新申请（P1 细化；MVP 至少记审计并保持开启或拒绝 materialize，二选一需实现前确认，当前取“保持开启+审计 stale”更安全）。
- **materialize 幂等**：以 decision id 为键，只写一次 config 记录；重复调用返回已有。

### 3.5 审计

| 存储 | 内容 | 关系 |
|---|---|---|
| `.chorus/decisions.jsonl`（现有） | 申请全文、requestedBy、status/revision、resolution（action/note/actor/at）、cancel | **审批事实源**；append-only |
| `.chorus/agents/pre-read/config.jsonl`（本设计） | `enabled=false/true`、`source='system'`/`'agent_self'`、`disable_decision_id`、revision、actor、at | **生效事实源**；由 materialize 写；re-enable 由 agent 写 |
| evidence journal | 不新增“关闭证据”；gate skipped 记录 `reason=disabled_by_decision` + decision_id | 读证据仍只记投递 |

- Agent 发起/取消、用户审批、materialize/re-enable 均留审计；决策正文不进 metrics/日志冗余。

### 3.6 metrics kind（需先登记；本任务不写 `.chorus/`）

现有 `.chorus/metrics/README.md` 规定新 kind 必须先登记再用。建议新增（metrics owner/Lead 登记后才允许实现）：

| kind | 触发 | 必填字段 |
|---|---|---|
| `agent.pre_read.disable_requested` | agent 成功创建 Disable Request | `agent`, `decision`, `config_revision` |
| `agent.pre_read.disable_approved` | 用户 approve + materialize 成功 | `agent`, `decision`, `config_revision` |
| `agent.pre_read.disable_rejected` | 用户 reject/request_changes | `agent`, `decision`, `action` |
| `agent.pre_read.re_enabled` | agent 重新开启 | `agent`, `config_revision` |

> 现有 `agent.pre_read.config_changed` 仍用于所有 config 写入（含 materialize/re-enable），新 kind 是审计细化；未登记前不得使用。Decision 本身的审计仍以 `.chorus/decisions.jsonl` 为准。

## 4. 与现有流程/边界的合并

| 相邻概念 | 关系 |
|---|---|
| **Decisions 屏 / D-069 Runtime Decision Request** | 复用同一屏、同一 API、同一存储；不新建 board；UI 文案归 design-lead（P1） |
| **Intent Contract** | Disable Request **不是** Intent confirm；审批关闭 gate 不改变 Intent 范围；不得用 Disable Request 绕过 Intent 读 |
| **Task** | pending/approve 不自动改任务状态；gate 仍按 claim/start/complete 门点行为；关闭后 gate skipped 并审计 |
| **AGENTS.md** | 团队契约不因此修改；P1 human lock/强制由人类治理决定 |
| **P0 认证现实** | approve 仅 user 是协议约束，不是密码学保证；与 pre-read 权限章节一致 |

## 5. 待确认/待拍板（不预设）

1. **stale 审批**：审批时 config revision 变化 → 保持开启+审计 vs 拒绝 materialize vs 自动重新申请（建议保持开启+审计，P1 细化）。
2. **re-enable 权限**：MVP agent 可自 re-enable（安全方向）；P1 是否只允许人类/或需审批（待 P4/P5 边界）。
3. **局部关闭**：MVP 整 gate；P1 是否允许按 source/network 关闭（需 decision kind/options 扩展）。
4. **决策分类字段**：当前靠 `idempotencyKey` 前缀 + title 识别；P1 是否给 Decision 增加 `category` 字段（改协议需评估）。
5. **metrics kind 登记**：4 个新 kind 需 metrics owner/Lead 先登记（本任务未写 `.chorus/`）。

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-21 | v1 | 首版（task-170）：Q4 修正语义、状态机、Decision kind/字段/发起/审批/幂等/审计/metrics kind 映射、边界与待确认 | product-architect |
