# Pre-Read Gate 配置 / 证据 / 事件 Schema v0.4

> **用途**：给出 Agent Pre-Read Gate 的可实现 schema：agent 配置、read evidence、审计事件、存储布局、校验规则、版本与失效；含 task-171 的 **Protocol（规范类+CP/EP/LP）统一**、**hash+版本化摘要**、Disable Request 状态。
> **目标读者**：dev-implementer、dev-reviewer、Lead、metrics owner（登记事件 kind）、P1 人类 UI 设计者。
> **关联文档**：[`pre-read-gate.md`](pre-read-gate.md)（语义/门点/边界）、[`pre-read-options.md`](pre-read-options.md)（决策记录：Q1/Q4/P1（修正）/P3 已拍板、Q2/Q3 研讨中、P2/P4–P8 待拍板）、[`pre-read-protocols.md`](pre-read-protocols.md)（Protocol/摘要/触发矩阵/组合模型）、[`pre-read-glossary.md`](pre-read-glossary.md)（MVP 最小术语）、[`pre-read-disable-request.md`](pre-read-disable-request.md)（Disable Request ↔ Decision 映射）、[`pre-read-seminar-brief.md`](pre-read-seminar-brief.md)、[`../../../.chorus/metrics/README.md`](../../../.chorus/metrics/README.md)（事件登记纪律）、[`../../../src/tasks/board-lock.ts`](../../../src/tasks/board-lock.ts)（锁/锁内重读先例）、[`../../../src/daemon/workspace/workspace-brief.ts`](../../../src/daemon/workspace/workspace-brief.ts)（bytes 预算/截断先例）。
> **状态**：schema v0.4（2026-11-21，product-architect，task-164/168/170/171）；**规划，未实现**；字段 additive 扩展，破坏性变更升版本；task-171 已定 Protocol 统一 + 摘要方案2；P2/P4–P8 待拍板；Q4 已修正为 Disable Request（P3 已拍板）。

## 1. 存储布局

```text
.chorus/agents/pre-read/
  config.jsonl        # 配置 journal（append-only；每 agent 取最新快照；一行一条 set 记录）
  config.lock         # 跨进程锁（wx 创建 + 有限重试 + 锁内重读）
  evidence.jsonl      # read evidence journal（append-only；一行一条 gate attempt）
  evidence.lock       # 证据写锁
  projection.json     # 可选缓存（配置/证据摘要；可删可重建；不是事实源）
```

- **为什么 journal 不是单文件配置**：配置变更（尤其 agent 自关/人类强制）必须可审计；单文件可被静默覆盖。沿用 `.chorus/tasks/board.jsonl` 的“append-only + 每 id 最新快照 + 锁内重读”模式。
- **不写正文**：evidence 只写源 id/路径/hash/尺寸/截断标记；正文仍在源文件，避免第二事实源与泄漏。
- **workspace 作用域**：`.chorus/` 属当前工作区；多工作区各自独立（P2 再谈聚合）。
- **不混入 `.chorus/metrics/`**：metrics 事件是跨切面指标；gate 的配置/证据是领域数据，事件另行派生（§4）。

## 2. 配置 Schema（`chorus/agent-pre-read-config/v1`）

### 2.1 配置对象

```ts
type TaskClass = 'doc' | 'code-small' | 'code-large' | 'review' | 'research';
type WorkKind = 'seminar' | 'implementation' | 'audit' | 'planning' | 'other';

interface AgentPreReadConfig {
  schema: 'chorus/agent-pre-read-config/v1';
  agent_id: string;                  // ^[a-z0-9][a-z0-9-]{1,63}$
  enabled: boolean;                  // P3 已拍板：默认 true；agent 不能直接写 false（只能 Disable Request）；re-enable 可 agent 写
  /** P3/Disable Request（additive）：materialize 时记录来源 Decision；agent 写入时禁止携带 */
  disable_decision_id?: string;
  sources: PreReadSource[];          // 0..20；enabled=true 时建议非空
  limits: {
    unit: 'bytes';                   // Q1 已拍板：MVP 只允许 bytes；tokens=P1 辅助、不参与硬门
    max_bytes_per_source: number;    // clamp 1024..262144；默认 32768
    max_total_bytes: number;         // clamp 1024..262144；默认 65536；>= per_source
  };
  overflow: 'fail_closed' | 'truncate'; // Q2 研讨中：schema 仅支持枚举，实现不得预设默认
  applies_to: {
    task_classes?: TaskClass[];      // 省略/空 = 全部适用
    work_kinds?: WorkKind[];         // 省略/空 = 全部适用
  };
  trigger: {
    at: Array<'claim' | 'run_start' | 'complete'>; // Q3 研讨中：均为候选，不预设默认
    per_task_once: boolean;          // Q3 研讨中（候选）
    invalidate_on_source_change: boolean; // Q3 研讨中（候选）
  };
  /** task-168 草案（待拍板）：协议/网络扩展；字段为 additive，不改变 v1 既有语义。 */
  networks?: NetworkMembership[];
  trigger_rules?: TriggerRule[];
  budget_profile?: BudgetProfile;
  delivery: 'runtime_injection' | 'agent_tool_read'; // MVP 只允许 runtime_injection（P1 开放后者）
  updated_at: number;                // 服务器真实时间（ms）
  updated_by: string;                // actor（MVP 必须 == agent_id）
  source: 'agent_self' | 'human' | 'lead' | 'system'; // MVP 只允许 agent_self
  locked?: boolean;                  // P1 人类可锁定，防自关；MVP 不适用
  reason?: string;                   // 变更理由（≤200 字；不写正文/密钥）
}

type PreReadSource =
  | { id: string; type: 'file'; ref: string; role?: 'required' }   // 工作区相对路径；MVP 全部 required
  | { id: string; type: 'intent'; contract_id: string; revision: 'current_confirmed' | string; role?: 'required' }
  // task-171：MVP 统一 Protocol（规范类 + CP/EP/LP）；原 norm 收敛，不再有独立 type
  | { id: string; type: 'protocol'; protocol_id: string; protocol_kind: ProtocolKind; version: string;
      ref: string; protocol_hash: string; role?: 'required';
      summary: ProtocolSummaryRef };

type ProtocolKind = 'standard' | 'communication' | 'event' | 'lifecycle'; // standard=规范类（原 Norm）
type Frequency = 'per_message' | 'per_run' | 'per_task' | 'per_session' | 'per_day' | 'onboarding';
type BudgetProfile = 'tight' | 'standard' | 'loose' | 'extended';

interface ProtocolSummaryRef {
  summary_ref: string;             // 摘要工件路径/ID（由 protocol owner 维护；非 agent 自写）
  summary_version: number;         // 单调递增；变化必重投
  summary_hash: string;            // sha256(摘要 bytes)
  summary_status: 'draft' | 'approved' | 'deprecated'; // approved 才可用于 gate
  clause_refs: string[];           // 关键条款定位（章节/锚点/条款 id）
  approved_by?: string;            // protocol owner（摘要审批人）
  approved_at?: number;
}

interface TriggerRule {
  id: string;
  when: {
    events?: string[];             // 类型化事件名（EP）
    directions?: Array<'send' | 'receive' | 'emit' | 'consume' | 'transition'>;
    phases?: string[];             // spawn/active/收口/retire…
    roles?: string[];
    task_classes?: TaskClass[];
    work_kinds?: WorkKind[];
    network?: string;
    conditions?: string[];         // 条件标签（高风险/跨组/冲突…；谓词表达力待拍板 P5）
  };
  require: Array<{ type: 'protocol' | 'file' | 'intent'; id?: string; ref?: string; role: 'required' }>;
  enforcement: 'required' | 'advisory'; // MVP 暂 required；advisory P1（待拍板）
  budget_profile?: BudgetProfile;
}

interface NetworkMembership {
  network_id: string;
  kind: 'communication' | 'event' | 'mixed';
  coverage: 'always' | 'partial' | 'ordered' | 'conditional' | 'event' | 'rhythmic' | 'onboarding';
  protocols?: string[];            // protocol_id 列表
  trigger_rules?: string[];        // TriggerRule.id
  role?: string;
  conditions?: string[];
  budget_profile?: BudgetProfile;
  frequency?: Frequency;           // 频率提示；预算映射待拍板 P6
}
```

> `reason` 为普通字符串（≤200 字）；任何字段都不得写正文/密钥。
> **Q1/Q2/Q3 状态（2026-11-21）**：`unit=bytes` 已拍板；`overflow` 与 `trigger` 字段为**研讨中**的 schema 占位，实现不得预设默认值。Q4 已修正为 Disable Request（P3 已拍板）：`enabled` 默认 true、agent 不能直接 false、pending 仍强制、user approve 才关闭。
> **task-171 状态（2026-11-21）**：`ProtocolKind`（standard/communication/event/lifecycle）+ `ProtocolSummaryRef`（hash+版本化摘要）已定；原 `norm` 类型移除；`TriggerRule`/`NetworkMembership`/`BudgetProfile` 仍待 P2/P4–P8 拍板；摘要策略方案2 已拍板。实现不得把待拍板字段当默认。

### 2.2 Journal 记录

```ts
interface ConfigRecord {
  schema: 'chorus/agent-pre-read-config-record/v1';
  seq: number;        // journal 全局单调（审计用）
  ts: number;         // 真实时间 ms
  agent_id: string;
  revision: number;   // 该 agent 配置版本，单调递增；evidence 绑定此值
  config: AgentPreReadConfig;
}
```

- 回放：每个 `agent_id` 取最新 `revision` 的 config；`revision` 相同的重复写入视为幂等重试（返回已有、不追加）。
- 配置写入必须校验 `updated_by`：MVP 仅 `agent_self` + `updated_by === agent_id`；P1 允许 human/lead 并带 `source`；**actor 由运行时/API 注入，不信任请求体**。
- **`enabled` 写入规则（P3 已拍板）**：默认 `true`；agent 写入 `enabled=false` → **拒绝 `disable-request-required`**（只能发 Disable Request）；agent 可写 `enabled=true`（re-enable，安全方向，审计）；`enabled=false` 只允许 system materialize（带 `disable_decision_id`，见 [`pre-read-disable-request.md`](pre-read-disable-request.md)）；P1 human lock 另立。
- 配置变更 → 该 agent 所有未完成任务 evidence 视为 stale（`pre-read-gate.md` §4.3）。

### 2.3 校验规则

| 规则 | 失败行为 |
|---|---|
| `schema` 必须匹配；未知字段忽略（向前兼容） | 400 invalid_config |
| **agent 写 `enabled=false`**（无 `disable_decision_id`） | **400 `disable-request-required`**（只能发 Disable Request）；system materialize 例外 |
| agent 写 `enabled=true`（re-enable） | 允许；审计 `agent.pre_read.re_enabled` |
| `unit` 只允许 `bytes`（v1）；`tokens` 返回 400 `unsupported-unit`（P1 升 v2） | 400 |
| limits 范围 clamp；`max_total_bytes >= max_bytes_per_source` | 400 |
| `sources` ≤20；`id` 唯一、`^[a-z0-9-]{1,32}$`；`enabled=true` 建议非空（空=no-op，允许但告警） | 400 |
| `file.ref` 必须是 workspace 相对路径：非空、无 `..`、无绝对路径、无反斜杠、解析后仍在 workspace 内（防 symlink 逃逸） | 400 `invalid_source_ref` |
| `file` 源文件必须存在且可读（写入配置时校验一次；gate 时再校验） | 400 或 gate blocked |
| `intent.contract_id` 非空；`revision` 为 `current_confirmed` 或合法 revision id；**解析时**该 revision 必须 confirmed | 写入可接受；gate 时 fail closed |
| `delivery` MVP 只允许 `runtime_injection` | 400 |
| `protocol.protocol_id/kind/version/ref/protocol_hash` 非空；`protocol_kind` ∈ `standard/communication/event/lifecycle`；协议 major 不兼容 → 阻断 | 400 / gate blocked |
| **摘要（方案2）**：`summary.summary_ref/version/hash/status/clause_refs` 必填；`summary_status=approved` 才可投递；`summary_hash` 必须匹配摘要工件；摘要由 protocol owner 审批（非 consumer agent） | 400 / gate blocked `summary_missing|summary_unapproved|summary_stale` |
| `protocol_hash` 变化但摘要未更新 → `summary_stale`；`summary_version` 变化 → evidence stale 重投 | gate blocked/stale |
| `trigger_rules`：id 唯一；`require` 非空；`enforcement` 仅 `required`（MVP）；引用 `protocol_id` 必须存在于 sources 或注册表 | 400 |
| `networks`：`network_id` 唯一；`coverage`/`kind` 枚举合法；`protocols` 引用存在；参与方声明待 P4 决定 | 400 |
| `budget_profile` 与频率映射待 P6；MVP 不得把 profile 当已定默认 | 400/暂缓 |
| 配置 JSON ≤16KB；`reason` ≤200 字；不写正文/密钥 | 400 |

- **失败不静默**：配置写入失败保留旧配置并返回可见错误；gate 读取到坏行/坏 schema → `invalid_config` → **fail closed（block）**，不得 fallback 为 disabled。

## 3. Read Evidence Schema（`chorus/agent-read-evidence/v1`）

```ts
interface ReadEvidence {
  schema: 'chorus/agent-read-evidence/v1';
  attempt_id: string;              // ULID；一次 gate attempt 唯一
  at: number;                      // 真实时间 ms
  agent_id: string;
  task_id?: string;                // 产品任务 T-xxx（有则必填）
  run_id?: string;                 // Run/Command id（无 task 时）
  command_id?: string;
  gate_point: 'claim' | 'run_start' | 'complete'
    | 'on_send' | 'on_emit' | 'on_consume' | 'on_transition'; // task-168 草案扩展
  gate_config_revision: number;    // 本次依据的 config revision
  trigger: 'claim' | 'run_start' | 'complete' | 'retry'
    | 'send' | 'receive' | 'emit' | 'consume' | 'transition'; // task-168 草案扩展
  /** task-171：协议/摘要/网络上下文 */
  network_id?: string;
  protocol?: { protocol_id: string; protocol_kind: ProtocolKind; version: string; protocol_hash: string;
    summary_version: number; summary_hash: string; summary_status: 'approved' };
  trigger_rule_id?: string;
  frequency?: Frequency;
  budget_profile?: BudgetProfile;
  decision: 'not_required' | 'passed' | 'passed_truncated' | 'blocked' | 'stale' | 'error';
  block_reason?: 'not_configured' | 'disabled' | 'not_applicable' | 'missing_source'
    | 'unreadable_source' | 'over_limit_total' | 'over_limit_source' | 'invalid_config'
    | 'invalid_source_ref' | 'stale_evidence' | 'missing_evidence' | 'internal_error'
    | 'protocol_missing' | 'protocol_version_mismatch' | 'network_not_allowed' | 'trigger_unresolved'
    | 'summary_missing' | 'summary_unapproved' | 'summary_stale'; // task-171 摘要
  sources: Array<{
    source_id: string;
    type: 'file' | 'intent' | 'protocol'; // task-171：norm 收敛，无独立 type
    ref: string;
    resolved_ref?: string;         // 解析后的规范路径/契约 id（不含正文）
    version: { kind: 'sha256' | 'revision' | 'protocol'; value: string };
    hash: string;                  // 内容 sha256（intent=revision content hash；protocol=protocol_hash）
    bytes: number;                 // 源实际字节
    injected_bytes: number;        // 实际投递字节（摘要，截断后）
    truncated: boolean;
    status: 'delivered' | 'blocked' | 'skipped';
    summary?: { summary_version: number; summary_hash: string; summary_bytes: number; clause_refs: string[] };
  }>;
  totals: { source_bytes: number; injected_bytes: number; limit_bytes: number };
  overflow_policy: 'fail_closed' | 'truncate';
  delivery: { mode: 'runtime_injection'; prompt_section: 'pre-read'; prompt_id?: string };
  duration_ms: number;
  notes?: string;                  // 脱敏；≤200 字
}
```

- **一个 attempt 一条 evidence**；`complete` 门点的校验也写 evidence（`gate_point=complete`，decision=passed/blocked/stale），便于回答“完成时证据是否有效”。
- **hash**：`file` = sha256(raw bytes)；`intent` = 契约 revision 的 `revision_id` + `content_hash`；`protocol` = `protocol_hash`（权威内容）+ `summary_version/summary_hash`（摘要）；摘要细节见 [`pre-read-protocols.md`](pre-read-protocols.md) §4.8。
- **不写正文、prompt 全文、key**；不写完整本机绝对路径（只写 workspace 相对路径）。
- **evidence 不可改、不可删**；错误用新 attempt 表达；journal 坏行 → 读取报告 + fail closed（不得静默跳过证据校验）。

## 4. 审计事件（metrics）

> 纪律：新 `kind` 必须**先**写进 [`.chorus/metrics/README.md`](../../../.chorus/metrics/README.md)（metrics owner/Lead 执行）再使用；本任务不改 `.chorus/`。事件字段沿用 `{ts, kind, task, agent, note}`，扩展字段需在 README 登记。

| kind | 触发 | 必填扩展字段 |
|---|---|---|
| `agent.pre_read.config_changed` | 配置写入成功（含 system materialize / agent re-enable） | `agent`, `revision`, `source`, `enabled`, `decision?` |
| `agent.pre_read.gate_checked` | 每次 gate attempt（含 blocked/skipped） | `agent`, `gate_point`, `decision`, `reason?`, `total_bytes?` |
| `agent.pre_read.delivered` | 投递成功（passed/passed_truncated） | `agent`, `task?`, `run?`, `total_bytes`, `truncated`, `config_revision` |
| `agent.pre_read.blocked` | 任一门点因 gate 被拒 | `agent`, `gate_point`, `reason`, `task?`, `run?` |
| `agent.pre_read.completion_blocked` | complete 校验失败 | `agent`, `task`, `reason`（missing/stale） |
| `agent.pre_read.skipped` | 有配置但 disabled(by decision) / not_applicable / not_configured（仅当有配置记录） | `agent`, `reason`, `decision?` |
| **`agent.pre_read.disable_requested`（task-170 新增，需先登记）** | agent 成功创建 Disable Request | `agent`, `decision`, `config_revision` |
| **`agent.pre_read.disable_approved`（task-170 新增，需先登记）** | 用户 approve + materialize 成功 | `agent`, `decision`, `config_revision` |
| **`agent.pre_read.disable_rejected`（task-170 新增，需先登记）** | 用户 reject / request_changes | `agent`, `decision`, `action` |
| **`agent.pre_read.re_enabled`（task-170 新增，需先登记）** | agent 重新开启 | `agent`, `config_revision` |
| `agent.pre_read.protocol_required`（task-168 草案，P1 候选） | 协议触发门点需要读 | `agent`, `protocol_id`, `protocol_kind`, `gate_point` |
| `agent.pre_read.protocol_blocked`（task-168 草案，P1 候选） | 协议缺失/版本不兼容/未读阻止参与 | `agent`, `protocol_id`, `reason`, `network?` |
| `agent.pre_read.network_blocked`（task-168 草案，P1 候选） | 网络参与被拒（含自关 gate 后参与） | `agent`, `network_id`, `reason` |

- 事件只记元数据（id/hash/尺寸/原因），**不记正文**；可从 evidence journal 重算关键计数。
- 具体指标（gate 阻断率、截断率、stale 率等）由 metrics owner 按 `.chorus/metrics.yaml` 流程另立，不在本设计直接定义口径。

## 5. 读取 / 投影

| 投影 | 内容 | 用途 |
|---|---|---|
| `AgentConfigView` | 每 agent 最新 config + revision + updated_by/source | gate 读取、P1 UI |
| `GateAttemptView` | 单 attempt 的 evidence 摘要 | 排障/UI 时间线 |
| `TaskGateView` | 按 task 聚合最近 attempt + 是否 satisfied/stale | claim/complete 校验、UI |
| `ConfigHistoryView` | 某 agent 的配置变更序列 | 审计/人类 UI（P1） |
| `DisableRequestView` | agent 的 Disable Request（pending/approved/rejected）+ decision id + config revision | gate 有效状态、P1 UI（复用 Decisions 屏） |

- 投影可删可重建；判定以 journal 为准；缓存需带 `last_seq`。
- **Disable Request 详情（kind/字段/发起/审批/幂等/审计）见 [`pre-read-disable-request.md`](pre-read-disable-request.md)**；本 schema 只保留 `enabled`/`disable_decision_id` 与事件 kind。

## 6. 版本、迁移与兼容

- `schema` 版本：v1 对应 bytes-only、runtime_injection-only、file/intent 源；task-171 的 Protocol/摘要/网络字段以 **additive** 形式预留；P1（修正：统一 Protocol）与 P3（Disable Request）、摘要方案2 已拍板，P2/P4–P8 仍待拍板后才可启用为默认。
- 加法字段（如 `role`、`notes`）不升版；破坏性变更（启用 tokens、改 evidence 字段语义）升 v2，并保留旧 reducer 至少一个周期。
- 未知字段忽略；未知 `source.type` / 未知 `decision` → 视为 `invalid_config`/`internal_error`，fail closed（不猜）。
- 迁移：旧配置 journal 不改写；读取时按 schema 版本适配；evidence 旧版本保留。

## 7. 示例

### 7.1 配置记录

```json
{"schema":"chorus/agent-pre-read-config-record/v1","seq":12,"ts":1795000000000,"agent_id":"worker","revision":1,
 "config":{"schema":"chorus/agent-pre-read-config/v1","agent_id":"worker","enabled":true,
 "sources":[{"id":"agents","type":"file","ref":"AGENTS.md"},{"id":"intent","type":"intent","contract_id":"K-0001","revision":"current_confirmed"}],
 "limits":{"unit":"bytes","max_bytes_per_source":32768,"max_total_bytes":65536},
 "overflow":"fail_closed","applies_to":{"work_kinds":["implementation"]},
 "trigger":{"at":["claim","run_start","complete"],"per_task_once":true,"invalidate_on_source_change":true},
 "delivery":"runtime_injection","updated_at":1795000000000,"updated_by":"worker","source":"agent_self"}}
```

### 7.2 Evidence（投递成功）

```json
{"schema":"chorus/agent-read-evidence/v1","attempt_id":"PR-0001","at":1795000001000,"agent_id":"worker",
 "task_id":"T-0001","gate_point":"run_start","gate_config_revision":1,"trigger":"run_start",
 "decision":"passed","sources":[{"source_id":"agents","type":"file","ref":"AGENTS.md","resolved_ref":"AGENTS.md",
 "version":{"kind":"sha256","value":"<64hex>"},"hash":"<64hex>","bytes":20717,"injected_bytes":20717,"truncated":false,"status":"delivered"}],
 "totals":{"source_bytes":20717,"injected_bytes":20717,"limit_bytes":65536},
 "overflow_policy":"fail_closed","delivery":{"mode":"runtime_injection","prompt_section":"pre-read"},
 "duration_ms":8}
```

### 7.3 协议/网络示例（task-168 草案，待拍板，非默认）

```json
{"schema":"chorus/agent-pre-read-config/v1","agent_id":"worker","enabled":true,
 "sources":[{"id":"cp","type":"protocol","protocol_id":"team-comm","protocol_kind":"communication","version":"1.0","ref":"docs/architecture/team/direct-user-channel.md","protocol_hash":"<64hex>","summary":{"summary_ref":".chorus/agents/pre-read/summaries/team-comm/2.json","summary_version":2,"summary_hash":"<64hex>","summary_status":"approved","clause_refs":["§3","§5"]}},
            {"id":"ep","type":"protocol","protocol_id":"task-events","protocol_kind":"event","version":"1.0","ref":".chorus/metrics/README.md","protocol_hash":"<64hex>","summary":{"summary_ref":".../task-events/1.json","summary_version":1,"summary_hash":"<64hex>","summary_status":"approved","clause_refs":["kind 登记","task.completed"]}},
            {"id":"std","type":"protocol","protocol_id":"agents-contract","protocol_kind":"standard","version":"1.0","ref":"AGENTS.md","protocol_hash":"<64hex>","summary":{"summary_ref":".../agents-contract/3.json","summary_version":3,"summary_hash":"<64hex>","summary_status":"approved","clause_refs":["§0.5","§2"]}}],
 "limits":{"unit":"bytes","max_bytes_per_source":32768,"max_total_bytes":65536},
 "networks":[{"network_id":"N1","kind":"communication","coverage":"always","protocols":["team-comm"]},
             {"network_id":"N2","kind":"event","coverage":"event","protocols":["task-events"]}],
 "trigger_rules":[{"id":"before-send","when":{"directions":["send"],"network":"N1"},"require":[{"type":"protocol","id":"team-comm","role":"required"}],"enforcement":"required"},
                  {"id":"before-task-event","when":{"events":["task.completed"],"network":"N2"},"require":[{"type":"protocol","id":"task-events","role":"required"}],"enforcement":"required"}],
 "budget_profile":"standard","delivery":"runtime_injection"}
```

> 该例仅说明字段形状；`enforcement=required`、网络/规则默认值、频率/预算映射、协议注册表仍待 P2/P4–P8 拍板；P1（修正：统一 Protocol）与 P3（Disable Request）已拍板；摘要方案2 已拍板，不得当默认实现。

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-21 | v0 | 首版（task-164）：存储布局、配置/记录 schema、校验、证据 schema、事件 kind、投影、版本迁移、示例 | product-architect |
| 2026-11-21 | v0.3 | task-170：`enabled` 默认 true/不能直接 false；Disable Request 状态；disable 事件 kind；DisableRequestView；映射指向 disable-request | product-architect |
| 2026-11-21 | v0.4 | task-171：Protocol 统一（`type:'protocol'` + `protocol_kind: standard/communication/event/lifecycle`，移除 `norm`）；新增 `ProtocolSummaryRef`（summary_ref/version/hash/status/clause_refs/approved_by）；证据记 protocol_hash+摘要；block reasons summary_*；示例/版本/校验同步 | product-architect |
| 2026-11-21 | v0.3 | task-170：`enabled` 默认 true/agent 不能直接 false（`disable-request-required`）+ `disable_decision_id`；materialize/re-enable 校验；4 个 disable 事件 kind 候选（需先登记）；DisableRequestView 投影；映射指向 `pre-read-disable-request.md`；P1/P3 拍板状态同步 | product-architect |
| 2026-11-21 | v0.2 | task-168：additive 预留 norm/protocol 源类型、ProtocolType、TriggerRule、NetworkMembership、BudgetProfile；evidence 扩展协议/网络/门点字段；新增协议事件 kind 候选、校验与 7.3 示例；标注待拍板 | product-architect |
