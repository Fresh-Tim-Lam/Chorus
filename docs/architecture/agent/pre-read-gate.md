# Agent Pre-Read Gate（预读门）语义 v0.5

> **用途**：定义 Chorus 运行时 Agent 的“干活前必读”能力：per-agent 配置、Reading Set、内容长度上限（可调）、超限策略、触发时机、claim/start/complete 与通信/事件/生命周期门点、可审计 Read Evidence、Protocol hash+摘要策略、上下文防篡改边界、Disable Request；说明它与 Task / Intent Contract / AGENTS / 记忆卡 / DSH 过渡期 / Decision 的边界。
> **目标读者**：Lead、用户、dev-implementer、dev-reviewer、design-lead（P1 UI）、team-architect（与上下文规则/网络对接）。
> **关联文档**：[`README.md`](README.md)、[`pre-read-schema.md`](pre-read-schema.md)（配置/证据/事件/协议 schema）、[`pre-read-options.md`](pre-read-options.md)（决策记录：Q1/Q4/P1（修正）/P3 已拍板、Q2/Q3 研讨中、P2/P4–P8 待拍板）、[`pre-read-protocols.md`](pre-read-protocols.md)（Protocol/摘要/触发矩阵/skill/上下文/例子）、[`pre-read-glossary.md`](pre-read-glossary.md)（MVP 最小术语）、[`pre-read-disable-request.md`](pre-read-disable-request.md)（Q4 修正 + Decision 映射）、[`pre-read-seminar-brief.md`](pre-read-seminar-brief.md)（Q2/Q3 研讨素材）；上游 [`../../../src/runtime/README.md`](../../../src/runtime/README.md)、[`../../../src/daemon/workspace/workspace-brief.ts`](../../../src/daemon/workspace/workspace-brief.ts)、[`../../../.chorus/tasks/README.md`](../../../.chorus/tasks/README.md)、[`../intent/README.md`](../intent/README.md)。
> **状态**：语义 v0.5（2026-11-21，product-architect，task-164/165/168/170/171/173）；**规划，未实现**。P0 = agent 自设 + 无人类 UI；**P1 修正：MVP 统一 Protocol（规范类+CP/EP/LP），Norm 收敛**；**P3：默认必读/审核式关闭**；**task-171：方案2 摘要、上下文边界**；**task-172：skill/经验不拆层**；**task-173：多维协议/启动事件/唤醒压缩判定**；P2/P4–P8 待拍板；Q2/Q3 研讨中。

## 0. 一句话

> **Pre-Read Gate = 运行时在 agent 开始工作之前，按该 agent 自己的配置，把“必读源”在预算内投递进上下文，留下可审计 delivery evidence；未通过则拒绝 claim/start/complete。**

它保证的是 **“必读内容被投递且可追溯”**，不是“agent 看懂了”，更不能替代 Intent confirm / 评审 / L6（见 §10）。

## 1. 定义表

| 概念 | 定义 | 身份/载体 | 事实源 |
|---|---|---|---|
| **Runtime Agent** | Chorus 运行时里的执行实例（worker/任务团队角色/未来 6 角色）；**不是** DSH 过渡期开发团队成员 | `agent_id`（稳定字符串） | 运行时身份（MVP 无注册表，见 §12） |
| **Pre-Read Gate** | 每个 agent 的执行前门禁能力：开关 + 必读源 + 长度上限 + 策略 + 门点 | 本目录语义 | 本目录 |
| **Gate Config** | 某 agent 的 gate 配置（enabled/sources/limits/policies/applies_to/trigger） | `.chorus/agents/pre-read/config.jsonl`（append-only journal） | 该 journal（每 agent 取最新快照） |
| **Required Source（必读源）** | 声明必须被投递的内容源；MVP 类型：`file`（工作区相对路径）、`intent`（契约 revision）；P1：`memory`/`spec`/URL（URL 不建议） | source id + type + ref | 源文件/契约本身（gate 不复制为事实） |
| **Pre-Read Package** | 运行时把解析后的源内容按预算组装出的 prompt 片段（带 source id/路径/hash/截断标记） | 内存 + 注入记录 | evidence（投递事实） |
| **Read Evidence** | 一次 gate attempt 的投递/阻断证明：源/版本/hash/实际字节/是否截断/策略/时间 | `.chorus/agents/pre-read/evidence.jsonl`（append-only） | 该 journal |
| **Delivery Mode** | `runtime_injection`（MVP 默认，运行时投递）\| `agent_tool_read`（P1，agent 自报，弱证据） | config 字段 | config |
| **Gate Attempt** | 某个门点对一个 work item 的一次门禁判定 | `attempt_id` + task_id/run_id | evidence |
| **Gate Point（门点）** | gate 生效的边界：`claim` / `run_start` / `complete`，以及 task-168 扩展的 `on_send` / `on_emit` / `on_consume` / `on_transition` | 运行时/任务板边界 | 本目录 |
| **Protocol（协议）** | **MVP 统一上位词**：所有必读的规范与交互规则；内容形态分**规范类**（原 Norm 收敛）与**交互类**（CP 通信 / EP 类型化事件 / LP 生命周期）；必须带 protocol_hash + 版本化关键条款摘要 | source `type: protocol` + `protocol_kind` | 协议源/摘要工件（gate 只投递摘要+留证） |
| **Protocol Summary（协议摘要）** | 关键条款摘要 + `summary_version` + `summary_hash`；由 Protocol owner 审批；默认投递摘要而非全文 | 摘要工件 + config 引用 | summary 工件（非事实源，权威仍是 Protocol 原文） |
| **Network（网络）** | 多个 agent + 协议 + 覆盖/时序/条件构成的通信/事件网络（task-168 组合模型） | 网络/参与声明（待拍板） | 待定（team-architect 组织模型 vs agent 配置） |
| **Work Item** | gate 作用对象：产品任务（`T-xxx`）或一次 Run/Command；MVP 以任务为主 | task_id / run_id | 任务板 / 运行时结果 |

## 2. 范围与适用性

- **Agent 范围**：Chorus 运行时 agent（当前可接线的对象是单 worker；Lead/慢 leader 可选）。DSH 过渡期开发团队（Lead/dev/design/…）**不由此 gate 强制**，仍走宿主 prompt + 团队上下文规则。
- **任务适用范围**：配置 `applies_to.task_classes`（`.chorus/metrics.yaml` 的 `doc/code-small/code-large/review/research`）与 `applies_to.work_kinds`（任务板 `seminar/implementation/audit/planning/other`）。空=全部适用。**任务元数据缺失时按“适用”处理（保守）**，不得因缺字段而静默跳过。
- **不适用**：纯用户对话（无 work item）、DSH 开发团队任务、P1 人类 UI 操作本身。
- **启用默认（P3 已拍板）**：已有 Pre-Read 配置的 agent **默认 `enabled=true`（默认必读）**；agent 可自设 sources/limits，**不能直接 `enabled=false`**——关闭只能发 **Disable Request**（复用 Runtime Decision Request / Decisions 屏 `/api/decisions`）；**pending 期间仍强制**；用户 `approve` 后才关闭、`reject/request_changes` 保持开启；审计 + P1 lock/强制。见 [`pre-read-disable-request.md`](pre-read-disable-request.md)。无配置 agent 的 gate 行为（Q5）仍待确认，但不得默认“可关”。

## 3. 组件与数据流

```text
agent 自设配置（MVP：bootstrap/runtime API；P1：人类 UI）
        │ 写入
        ▼
Config Store（append-only journal + 锁内重读 + 每 agent 最新快照）
        │
        ▼
Source Resolver ── 解析 file→{path, sha256, bytes} / intent→{contract, revision, hash}
        │            （缺失/不可读/未 confirmed → fail closed）
        ▼
Gate Evaluator ── 适用性 → 预算（bytes）→ 策略（fail_closed/truncate）→ 决策
        │ pass / pass_truncated
        ▼
Package Builder ── 按源声明顺序组装 + 截断标记（UTF-8 边界安全）+ 注入段标签
        │
        ▼
Prompt 注入（runtime prompt section，MVP 接 worker run）
        │
        ▼
Evidence Recorder ── append evidence + metrics event（源/hash/bytes/truncated/策略）
        │
        ▼
Enforcer ── claim / run_start / complete 门点：未通过则拒绝 + 可见原因 + 事件
```

- **配置与证据分离**：配置回答“必须投递什么”，证据回答“这次实际投递了什么”；两者都 append-only，projection 可重建。
- **运行时投递是权威**：`runtime_injection` 下 evidence 由运行时写，agent 无法伪造；`agent_tool_read`（P1）由 agent 自报，evidence 标 `self_reported=true`，**不能单独过硬门**。

## 4. 门点与状态机

### 4.1 门点（Gate Points）

| 门点 | 何时 | 检查/动作 | 未通过行为 |
|---|---|---|---|
| **G1 claim** | agent 认领产品任务前（`ready → in_progress`） | 适用性 + 配置有效 + 源可解析 + 预算（不注入） | 拒绝 claim，任务保持 `ready`；写 gate blocked 事件（任务板无新状态） |
| **G2 run_start** | agent 的一次工作 run/session turn 开始前（含 claim 后首次 run） | 完整解析 + 组装 + 注入 + 写 evidence | **不启动 run**；命令/运行标 failed/blocked，原因可见；不伪造完成 |
| **G3 complete** | 任务完成前（`in_progress → completed`） | 查 evidence 存在、同 agent/task、config revision 未失效、源 hash 未变 | 拒绝完成（复用 `task.completion_rejected` + reason `pre-read-gate:*`）；任务保持 in_progress |

- **start 语义**：当前任务板没有独立 `start` 状态，`claim` 即开始；未来 Run 模型引入独立 start 时，G2 对应“run 真正开始”之前。
- **重复触发**：同一 task 多次 run 默认只做一次 G2 投递（`trigger.per_task_once=true`）；源内容变化时按 §4.3 失效重投。
- **无 work item 的 run**（纯 Command/对话）：只做 G2（按 agent 配置），不做 G1/G3；evidence 以 run_id 关联。

#### 4.1.1 协议扩展门点（task-168 设计模型，待拍板）

| 门点 | 何时 | 读什么（示例） | 未通过行为 |
|---|---|---|---|
| **G-send** `on_send` | 发出通信前（用户/agent/peer/升级） | CP 通信协议（消息类型/顺序/格式/脱敏） | 不发消息；标 blocked；审计 |
| **G-emit** `on_emit` | 发出类型化事件前（task/run/decision/intent/review 事件） | EP 事件协议（kind/schema/version/幂等） | 不追加事件；动作标 failed |
| **G-consume** `on_consume` | 消费/投影事件前（P1） | EP 事件协议 + 消费契约 | 不消费/标 stale |
| **G-transition** `on_transition` | 生命周期转换前（spawn/claim/start/complete/retire/handoff） | LP 生命周期协议 + Protocol（规范类） | 拒绝转换；不伪造状态 |

- 协议类型定义、触发矩阵、网络组合与“MVP 强制必读 vs Q4 自关”的方案见 [`pre-read-protocols.md`](pre-read-protocols.md)；门点清单与条件选择仍在研讨（Q3 相关），实现不得预设。

### 4.2 Gate Attempt 状态机

```text
not_required（未配置/未启用/不适用）
      │ 配置启用且适用
      ▼
  checking ──缺失源/不可读/总预算超限/config 无效──▶ blocked（本次 attempt 终止）
      │ 通过
      ▼
   ready ──注入成功──▶ passed
      │                   │ 源内容在 complete 前变化
      └─显式 truncate──▶ passed_truncated ──┬──▶ verified（complete 校验通过）
                                             └──▶ stale（需重投）
blocked/stale ──修复配置/源/重跑──▶ checking（新 attempt）
error（内部错误）──▶ blocked（fail closed，不静默降级）
```

- **决策词汇**：`not_required` / `passed` / `passed_truncated` / `blocked` / `stale` / `error`；每次 attempt 一条 evidence（含 decision/reason），不合并。
- **blocked 原因枚举**：`not_configured`（仅当有配置记录）、`disabled`、`not_applicable`、`missing_source`、`unreadable_source`、`over_limit_total`、`over_limit_source`、`invalid_config`、`invalid_source_ref`、`stale_evidence`、`missing_evidence`、`internal_error`。

### 4.3 失效（stale）规则

- evidence 绑定源 `content_hash` 与 config `revision`；完成前若：
  - 任一源 hash 变化；或
  - gate config revision 变化；或
  - intent 契约 revision 不再是当前 confirmed → evidence `stale`，complete 被拒，需重新 G2（新 attempt）。
- 若源未变化且同一 task、同一 config revision，G2 evidence 可复用到 complete（避免重复投递）。
- **不允许**“源变了但证据照用”；stale 必须显式记录与拒绝，不静默接受。

## 5. 触发时机（Q3 研讨中，仅候选）

> **Q3 研讨中（2026-11-21，task-165）：不预设答案。** 以下仅为候选方案；现有 `claim/run_start/complete` 是**机械门点**，不等于触发策略。实现任务不得把任一候选取为默认，需等研讨结论或 Lead/用户明确选择。

| 方案 | 行为 | 优点 | 缺点 |
|---|---|---|---|
| A 每 task 一次（claim/run_start 投递 + complete 校验） | 候选 | 成本可控；每任务至少读一次；配合 hash 失效 | 长任务/多 run 不重复注入（内容变化靠失效补） |
| B 每 run/每次 session turn | 候选 | 新鲜度最高 | 重复注入成本高，上下文膨胀 |
| C 每 session 一次 | 候选 | 成本最低 | session 跨任务/内容变化时失真 |
| D 混合（A + 变更失效 + 可选 session 刷新） | 候选 | 平衡 | 语义复杂 |

- Q3 还需回答：用户触发 / Agent 间通信 / 节律唤醒 / 记忆压缩后 / 源-config 变更分别是否触发、事件→门点映射、去重与压缩后重读规则（见 [`pre-read-seminar-brief.md`](pre-read-seminar-brief.md) §3）。

### 5.1 多维判定：协议类型、启动事件、唤醒/压缩（task-171/173）

> **分类是多维向量，不是互斥桶**：一个动作可同时是通信（CP）+ 事件（EP）+ 生命周期（LP/start）+ 规范类内容需求；**Reading Set 取并集**，不能二选一。完整矩阵/理由见 [`pre-read-protocols.md`](pre-read-protocols.md) §4.11。

**判定维度**：
- **D1 CP**：两个及以上主体间**交换消息**（信封/寻址/顺序/ack/格式）→ 读 CP（“发消息协议”）。
- **D2 EP**：**产生/消费类型化事件**（已登记 kind/schema/幂等）→ 读 EP；“发消息动作”不自动等于 EP，只有发送动作有 typed 事件契约或载荷是 typed event 才加 EP。
- **D3 LP/start**：**创建/进入新 run/session/工作回合** → 读 LP（标记 Start Event）。
- **D4 内容需求**：对应维度要求的 Protocol（含摘要）进入 Reading Set。
- **D5 并集**：`Reading Set = ∪(适用维度)`；按 protocol_id+version+hash 去重，证据保留维度标签。
- **D6 读 ≠ 事件**：读协议是 gate 的结果/动作；Start Event 是触发 gate 的生命周期对象，不是“读规范事件”。

**Start Event（启动事件）**：生命周期转换中**创建或进入新的 run/session/工作回合**的那一类（claim 后开始工作、run_start、进入新 work turn、恢复后继续工作）→ 触发 LP/start + Reading Set。**不是**“读规范事件”；**不等于所有生命周期转换**（complete/retire/handoff 不是 start）；通知/唤醒/压缩本身不是 start。

| 动作（示例） | CP | EP | LP/start | Reading Set/结论 |
|---|---|---|---|---|
| Agent 间纯文本通知 | ✅ | ❌ | ❌ | 仅 CP（“发消息协议”） |
| Agent 间发任务消息（载荷是 typed event） | ✅ | ✅ | ❌（除非同时开新工作回合） | **CP + EP 并集，不是二选一** |
| 只发 typed event、无消息 | ❌ | ✅ | ❌ | 仅 EP |
| claim 后开始工作 / run_start / 新 work turn | 视情况 | 视情况 | ✅ Start | LP + 适用 CP/EP + 规范类；Start 触发 gate |
| complete / retire / handoff | 视情况 | 视情况 | ❌（非 start，仍是 LP） | LP + 适用协议；不是 start |
| 定时唤醒：只唤醒/检查/通知 | ❌ | ❌（除非发事件） | ❌ | **不读 start 协议**；发消息/事件则对应 CP/EP |
| 定时唤醒：开启新工作回合 | 视情况 | 视情况 | ✅ Start | LP/start + Reading Set，不得跳过 |
| 上下文压缩 | ❌ | ❌ | ❌（不是 start） | 下一次工作动作前**重读/刷新 Reading Set**（reason=`memory_compaction`）；旧 evidence stale |

**例子结论**：① 任务消息=CP+（若载荷 typed event）EP，读“发消息协议”与事件协议；纯文本仅 CP、纯事件仅 EP。② 启动事件=生命周期转换，不是“读规范事件”；读是 gate 结果。③ 定时唤醒不能一刀切：纯唤醒/检查不读 start 协议，开启新工作回合才走 LP/start。④ 压缩不是启动，但下一次工作前必须重读/刷新（reason=memory_compaction），旧 evidence stale，不得跳过。

## 6. 长度上限与超限策略（概览；Q1 已拍板，Q2 研讨中）

- **权威单位：bytes**（UTF-8 字节）——**Q1 已拍板（2026-11-21）**：bytes 权威、`tokens` 仅 P1 辅助估算且**不参与硬门**。
- **两级上限**：`max_bytes_per_source`（单源）与 `max_total_bytes`（所有源合计）；默认建议 32KB / 64KB（可调；AGENTS.md 约 20.7KB，需能容纳）。范围 clamp：1KB–256KB。
- **策略：Q2 研讨中，不预设答案**；以下仅为候选：
  - `fail_closed`：超限不投递、阻止门点，可见原因；不静默截断。
  - `truncate`：按声明顺序截断，UTF-8 边界安全，加显式 `[TRUNCATED …]` 标记，evidence `truncated=true`，决策 `passed_truncated`。
  - `summarize`：模型生成摘要（记录摘要 hash/模型/源 hash）；成本高、非确定。
  - `manual_override`：人类/Lead 显式 override 事件 + 理由 + 范围/有效期；不允许 agent 自放行。
- **禁止静默**：任何跳过/裁剪/失败都写 evidence/事件；evidence 必须有 `truncated` 与 `totals` 字段。

### 6.1 频率 ↔ 内容长度（task-168 候选，Q3 联动；非默认）

| 频率档 | 典型触发 | 候选预算 profile |
|---|---|---|
| 每消息/每交换 | CP 每条消息前 | tight（示例 8KB） |
| 每回合/每 run | EP/LP 每次 run | standard（16–32KB） |
| 每任务 | claim/start/complete | standard（32–64KB） |
| 每 session/每天/低频 | 节律、日检 | loose（64–128KB） |
| 一次性/onboarding | spawn/首次入网 | extended（128–256KB） |

- 用户 task-168 提出“必读频率宽松时可设计更长内容”；此表仅为候选，分界/换算方式、由谁选择 profile 均待 Q3/P6 研讨，不写成默认。

### 6.2 Protocol 摘要策略（task-171 已拍板：方案 2）

- **内容 = protocol_hash + 关键条款摘要 + pointer**；默认**不注入全文**；摘要必须 `summary_version`、`summary_hash`、`summary_status=approved`。
- **摘要由 Protocol owner 编写/审批**（consumer agent 不得自写/自改）；draft/deprecated 不可用；缺失/未审批 → **fail closed**（不静默回退全文）。
- **证据**：Read Evidence 记 `protocol_hash + summary_version + summary_hash + summary_bytes`；任一变化 → stale 重投。
- 摘要计入 bytes 预算；关键条款用 `clause_refs` 指回原文；摘要不是事实源，冲突以原文+hash 为准。
- 详细字段/失效/审批见 [`pre-read-protocols.md`](pre-read-protocols.md) §4.8、[`pre-read-summary-lifecycle.md`](pre-read-summary-lifecycle.md) 与 [`pre-read-schema.md`](pre-read-schema.md) §2。

## 7. 审计与证据（概览）

- **每次 gate attempt 一条 evidence**：source 列表（id/type/ref/version/hash/bytes/injected_bytes/truncated/status）、totals、decision/reason、策略、config revision、task/run/command、agent、时间。
- **证据只写身份与元数据**：不把必读正文复制进 evidence/metrics（正文仍在源文件），避免第二事实源与泄漏。
- **metrics 事件**（kind 需先登记到 `.chorus/metrics/README.md`，由 metrics owner/Lead 执行；本任务不改 `.chorus/`）：`agent.pre_read.config_changed` / `agent.pre_read.gate_checked` / `agent.pre_read.delivered` / `agent.pre_read.blocked` / `agent.pre_read.completion_blocked` / `agent.pre_read.skipped`。字段与 schema 见 [`pre-read-schema.md`](pre-read-schema.md) §4。
- **可重放**：证据与配置 journal 可重放得到“某 task 某 agent 当时投递了什么”的 projection；不含正文，不能还原内容（内容由 hash + 源文件还原）。

## 8. 未通过 gate 的行为（失败可见）

| 门点 | 失败时用户/系统看到 | 禁止 |
|---|---|---|
| G1 claim | claim 返回拒绝 + 原因（`pre-read-gate:missing_source` 等）；任务仍 `ready`；事件记录 | 不记录、静默跳过、claim 后才发现 |
| G2 run_start | run 标 failed/blocked（`error.category=pre-read-gate`），不产出 completed；原因可见且可重试 | 用 completed + 空结果掩盖；启动后再补证据 |
| G3 complete | `task.completion_rejected` reason `pre-read-gate:missing|stale`；任务保持 `in_progress` | 绕过完成校验；把 gate 证据当任务 evidence |

- **重试**：修复配置/源或 owner 调整后，新的 attempt 重新判定；历史 attempt 保留（append-only）。
- **越权**：agent 不能伪造 passed；运行时凭 evidence journal 判定，不读 agent 自述。
- **卡在 in_progress**：若 G1 claim 成功但后续 G2 run_start 被拒（源变化/config 变更），任务不会自动回退——gate 不改任务状态；需 agent 重试或 owner/Lead release/重新排队（避免 gate 越权改任务板）。

### 8.1 上下文边界与防篡改（task-171 定义）

- 上下文是运行时按 attempt **现组装的只读注入内容**；agent/user **只能改输入**，不能改已注入结果。
- **可改**：sources（受 P2/P4–P8 约束）、limits（≤ hard cap 256KB）、config（写 `config_changed`）、re-enable（安全方向，审计）；**关闭**走 Disable Request（pending 仍强制；user approve 才生效）。
- **不可改**：已注入的 prompt 片段、Read Evidence、Protocol 原文/摘要、历史 journal；没有“原地编辑上下文”的合法接口。
- **不得静默篡改**：任何变化必须版本+hash+事件；旧 evidence 不得复用（stale）；提高 limits 不代表能塞进模型上下文，超限 fail closed 而非静默截断后声称 passed。
- P0 本地无认证是事实：直接改 `.chorus/**` 文件物理上可能但语义禁止；append-only/锁/hash/revision 校验会暴露并 fail closed；P1 用认证/UI 收紧。详细对象/责任表见 [`pre-read-protocols.md`](pre-read-protocols.md) §4.10。

## 9. MVP / P1 / P2

| 能力 | P0（MVP） | P1 | P2 |
|---|---|---|---|
| 配置 | per-agent 配置；journal + 锁；`enabled=true` 默认、sources/limits/policies；**不能直接 enabled=false** | 人类 UI 查看/修改；team 默认；lock/强制 | 多团队/跨工作区策略 |
| 关闭/审批 | **Disable Request**：复用 Runtime Decision Request / Decisions 屏；pending 仍强制；user approve 才关闭；reject/request_changes 保持；审计 | P1 人类 lock/强制；局部关闭（按 source/network）评估 | 多用户/组织策略 |
| 协议/网络 | **P1 修正（task-171）：MVP 统一 Protocol（规范类+CP/EP/LP）**；摘要策略方案2；类型/矩阵/组合为设计模型；G-send/G-emit/G-transition 门点；MVP 只能在运行时可控边界强制 | team/protocols 注册表、网络声明、消息/事件总线拦截 | 团队行为组合与实验 |
| 必读源 | `file`（工作区相对路径）、`intent`（已 confirmed revision；Intent 运行时未实现前 fail closed） | `memory`（提示，非事实）、`spec` 注册表、URL（不建议） | 外部源 + 内容寻址缓存 |
| 长度 | bytes 两级上限；可调 | tokens 辅助预算；按 task class 预设 | 动态预算（按模型上下文） |
| 超限 | fail_closed 默认 + truncate 显式 | summarize、human override、权限放行 | 自动摘要/压缩流水线 |
| 触发 | 每 task（claim/run_start/complete + hash 失效） | 每 run / session 刷新；**协议/网络触发矩阵（task-168）语义/配置先定，强制实现等消息/事件总线** | 自适应频率 |
| 证据 | evidence journal + metrics 事件 | 证据审计视图、完整性链 | 跨工作区审计 |
| 人类 UI | **无**（agent 自设） | design-lead 设计：查看/编辑/强制/放行/审计 | 组织级策略面板 |
| 接线范围 | worker agent（当前唯一非 Lead 执行路径）；Lead/慢 leader 可选 | 6 角色任务团队（D28 后） | 任务团队级策略 |

## 10. 边界（必须分清）

| 相邻概念 | 关系 | 关键边界 |
|---|---|---|
| **Task** | gate 是任务 claim/start/complete 的**前置条件** | 任务状态/完成证据仍归任务板；gate 不新增任务状态；gate 证据≠任务 evidence（L3 仍需任务产物路径） |
| **Intent Contract** | `intent` 源要求投递“当前 confirmed revision”内容并按 hash 绑定 | **读过 ≠ 确认**；gate 不能替代 Gate 2（用户 confirm）/Gate 5（L6）；契约语义变更 → evidence stale；confirm 权仍只属用户 |
| **AGENTS.md（开发团队契约）** | 可作为 Chorus runtime agent 的必读源之一 | gate 不修改 AGENTS；不改团队写域/验收规则；“必读”是运行时 config，不是新团队契约；DSH 过渡团队不受 gate 强制 |
| **记忆卡** | 提示，不是事实；P1 可作为 `memory` 源并显式标注 | 投递记忆卡不能当“已核实事实”；gate 不提升记忆卡可信度；不重复记忆卡内容 |
| **团队上下文规则（operating-model §4.2）** | 组织层软规则（读预算/禁止全史） | team-architect 维护规则文本；product-architect 维护运行时 gate 语义；gate 是把“读预算”变成 per-agent 可配置硬门，不替代团队规则 |
| **DSH 过渡期** | 宿主 prompt/成员协议；无 per-agent gate 强制 | 不得把 DSH 现状写成 gate 已启用；Chorus 产品化后才是本能力范围 |
| **Review / L6** | 独立流程 | 通过 gate 不豁免评审/L6；gate 不产生 verdict |
| **Protocol（task-171/P1 修正）** | **MVP 统一 Protocol 上位词**：规范类 + CP/EP/LP 子类型；Norm 收敛为规范类 | 类型/摘要/例子见 [`pre-read-protocols.md`](pre-read-protocols.md)；P1 修正已拍板；P2/P4–P8 仍待拍板；消息/事件总线级强制依赖 D28/后续切片，不得写成已实现 |
| **Runtime Decision Request / Decisions 屏（P3 已拍板）** | 关闭 gate **只能**发 Disable Request（同一 `/api/decisions`、同一 Decisions 屏，不新建 board）；pending 仍强制；仅 user approve 才关闭 | 映射见 [`pre-read-disable-request.md`](pre-read-disable-request.md)；agent 不能直接 `enabled=false`；审批不替代 Intent confirm/L6 |

## 11. 人类 UI 预留边界（P1，design-lead 负责）

- 本任务**不设计 UI**。为 UI 预留的数据/动作（实现时需稳定）：agent 列表与当前配置、配置变更历史、某 task/run 的 gate 状态与 evidence 时间线、失败原因、强制/锁定、人工放行（带理由/范围/有效期）。
- 配置字段预留 `source`（`agent_self|human|lead|system`）与 `locked`（P1 人类可锁）；gate 动作预留 `manual_override` 事件（P1，host/user only）。
- 人类 UI 的视觉/交互/无障碍归 design-lead；本目录只定义语义与 API/事件契约；UI 设计不得新增未定义状态。
- **Disable Request 的审批 UI 复用现有 Decisions 屏（P3）**，不新建 board；设计-lead 后续只做展示/文案/交互，审批动作仍走 `POST /api/decisions/:id/resolve`（仅 user）；P1 人类 lock/强制可在同一屏或 agent 配置页扩展（design-lead 设计）。

## 12. 实现落点与差距（规划，不实现）

| 现状 | 差距 | 建议切片 |
|---|---|---|
| `runSlice` 用 `buildFastLeaderPrompt`/`buildWorkerPrompt` 注入 prompt；`CommandDispatcher.promptBuilder` 管 Lead | 无 pre-read 段/无 agent 身份 | A4：worker prompt 注入 pre-read package |
| 无 agent 注册表；只有 Lead/worker/慢 leader session | 无 per-agent 配置/身份 | A1：config store + agent_id（MVP 先用 runtime role: `worker`/`lead`；D28 后接真 roster） |
| 无 gate/evidence 存储 | 从零 | A2/A5：resolver + evidence journal + lock |
| 任务板 `claim/complete` 同步文件操作 | 无 gate hook | A6：runtime 包装 claim/complete（或注入同步 gate 回调）；先于 D28 做 worker 场景 |
| Intent 运行时未实现 | `intent` 源不可解析 | 该源类型 MVP 注册但解析失败即 fail closed；实现后打开 |
| 人类 UI 无 | 无查看/强制/放行 | P1：design-lead 设计 + daemon API |

**建议实现顺序**：A1 配置 → A2 解析/schema → A3 评估/组装 → A4 注入 → A5 证据/事件 → A6 claim/complete 强制 → A7 回归/负例。每片单独任务、单独验收；不一次性全做。

## 13. 验收标准（后续实现任务用）

1. 配置启用后，缺失/不可读源 → claim/run/complete 被拒且原因可见；任务状态不被伪造。
2. 超限按配置 fail closed 或显式截断；截断有标记 + evidence `truncated=true`；无静默跳过路径。
3. evidence 含源 hash/bytes/injected_bytes/truncated/config revision/task/agent；不含正文/密钥。
4. 源内容变化或 config revision 变化 → complete 前 stale 被拒并记录。
5. `intent` 源绑定 confirmed revision 的 revision_id/version/hash；未 confirmed 时 fail closed。
6. agent 只能改自己的配置（actor 由运行时注入）；越权写入被拒并审计。
7. 配置/证据 journal 锁内重读，并发写不丢/不覆盖（沿用 board-lock 教训）。
8. 失败不伪装：gate 失败时 run 不能是 completed；命令结果带明确失败类别。
9. 事件 kind 先登记 `.chorus/metrics/README.md` 再使用；事件可从 journal 重算。
10. 人类 UI（P1）只消费本目录定义的 projection/字段，不新增业务状态。

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-21 | v0 | 首版（task-164）：定义表、适用性、组件/数据流、三档门点与状态机、触发/超限概览、证据、失败可见、MVP/P1/P2、六类边界、人类 UI 预留、实现落点与验收 | product-architect |
| 2026-11-21 | v0.2 | task-168：新增 Norm/CP/EP/LP 类型定义行、G-send/G-emit/G-consume/G-transition 协议门点、§6.1 频率↔长度候选、边界与 MVP 表更新；链接 `pre-read-protocols.md`（待拍板模型） | product-architect |
| 2026-11-21 | v0.3 | task-170：P1（四类）与 P3（审核式关闭）落地；启用默认改为“已有配置默认 enabled=true、不能直接 false、只能 Disable Request”；§9 增关闭/审批行；§10 增 Decision 边界；链接术语表/Disable Request | product-architect |
| 2026-11-21 | v0.4 | task-171：统一 Protocol（Norm 收敛为规范类）；§5.1 例子判定；§6.2 摘要策略（方案2）；§8.1 上下文边界；定义表/边界/MVP 表更新；术语/协议/摘要/例子同步 | product-architect |
| 2026-11-21 | v0.5 | task-173：§5.1 改为**多维判定矩阵**（CP/EP/LP/start 并集）；Start Event 定义；定时唤醒分纯唤醒/启动工作回合；压缩非启动但下一次工作前重读（reason=memory_compaction，旧 evidence stale）；changelog | product-architect |
