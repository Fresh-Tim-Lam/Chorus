# T-0097 / D-302 包 1：底座与 schema 的可执行提案

> **用途**：把规格 v0.8 §6 的实现前 4 项决定（①定义存储与权威迁移 ②`editagent`/`architecture` 组 schema 变更 ③schema/视图 owner ④`approvalRef` 载体）写成**可执行的 ADR 级提案 + 迁移步骤**，供执行 owner 采纳、供 T-0098 / T-0099 作为共同底座引用。
> **状态**：**提案（proposal）**，`status = proposed-not-adopted`。本文**只设计、不实现**：未改产品代码、测试、CSS，未改 `AGENTS.md`，未创建/修改任何定义存储或审批存储文件。
> **权威边界**：本文不是契约本身。采纳前，现行权威仍是 `AGENTS.md`（人的写域）+ `team/tools.json`（v2）+ `team/agent-bindings.json`（v1）。本文提出的是**变更后的目标态**。
> **基线**：2026-12-01（Asia/Shanghai）；`AGENTS.md` v0.2（D-302）；`team/tools.json` = `chorus/tool-registry/v2`，13 条工具全 `declared`。
> **关联**：[`mvp-spec-summary.md`](mvp-spec-summary.md) §6、[`../../docs/research/agent-framework/editable-mvp-spec.md`](../../docs/research/agent-framework/editable-mvp-spec.md) §5.3/§4/§7.2、[`../../docs/design/0029-tool-registry.md`](../../docs/design/0029-tool-registry.md)（只读引用，**未改**）、[`../../docs/design/0032-tool-registry-architecture-group.md`](../../docs/design/0032-tool-registry-architecture-group.md)（决定 ② 的独立 ADR）、[`../../team/tools.json`](../../team/tools.json)、[`../../team/agent-bindings.json`](../../team/agent-bindings.json)、[`../../todo/decisions.md`](../../todo/decisions.md) D-221/D-223/D-230/D-233/D-238/D-279/D-284/D-302/D-303。
> **返工记录（D-303）**：首轮门禁 request-changes。① `0029-tool-registry.md` 曾由 800 → 854 行，违反不变量 L12；已 `git checkout` 还原至 800 行（现存文件零改动），决定 ② 的论证迁至新 ADR [`0032`](../../docs/design/0032-tool-registry-architecture-group.md)（160 行，≤300）并补 `docs/design/README.md` 登记；② Q-A 原被写成"建议单工具"，已改为**方案 A / 方案 B 并列、等用户拍板**（见 §3.5 与 0032 §2.3）。其余三项结论不变。

---

## 0. 一页结论

| # | 决定 | 结论 | 是否需用户拍板 |
|---|---|---|---|
| ① | 定义存储位置与权威迁移 | **形态 1（推荐形态）**：新建 `team/agent-framework/definitions.json` 为**唯一 declared 权威**；`workspace.json` / `roles/manifest.json` / `agent-bindings.json` / 角色规范降为**派生只读投影**。**白名单驱动**：只有登记进 `migratedFields` 的字段可 apply，其余一律 `POLICY_DENIED` | **否**（实现决策，§5.3 明确） |
| ② | `editagent` / `architecture` 组 | 注册表**升 `chorus/tool-registry/v3`**（不是 v2 内增补）：新增粗组 `architecture` + 细项 `architecture.editagent`。**工具数取决于 Q-A**：方案 A（单工具）→ **15**；方案 B（拆 `architecture.inspect` + `architecture.editagent`）→ **16** | **是**（Q-A：单工具 vs 拆两工具，两方案并列见 §3.5） |
| ③ | schema / 视图 owner | **schema owner = team-architect（执行 owner）**；**视图 owner = design-lead**；product-architect 参与评审但**不共管写入**（否决规格 §6 的"共管"建议，理由见 §4） | **否** |
| ④ | `approvalRef` 载体 | **新增最小 `Approval` 记录**（`chorus/approval/v1`，append-only 于 `team/agent-framework/approvals.jsonl`），**不复用** decision。`approvalRef = "apr-<ulid>"` | **否**（规格 §4.4 已把载体列为"实现决策"） |

**唯一需要用户确认的一点**：**Q-A** —— `editagent` 保持单工具 `riskLevel=high`（方案 A），还是拆成只读 `architecture.inspect`（low）+ 写 `architecture.editagent`（high）（方案 B）。两方案在 §3.5 与 ADR [`0032`](../../docs/design/0032-tool-registry-architecture-group.md) §2.3 均完整给出，**本文不自行裁决**。其余均有现行条款可指，不构成用户问题。

---

## 1. 现状事实（本提案的输入，全部可复核）

| 事实 | 值 | 来源 |
|---|---|---|
| 注册表 schema | `chorus/tool-registry/v2` | `team/tools.json` |
| 工具条目数 | **13**（4 atomic + 3 group + 6 operation），全部 `verification: declared` | 同上，脚本计数 |
| 已有工具组 | `chorus.evidence` / `chorus.decision` / `chorus.task`（+ primitive 族） | 同上 |
| 权威 per-agent 绑定 | `team/agent-bindings.json`，`chorus/agent-bindings/v1`，`bindingKey = agent.id`，12 agent / 9 批准 | 同文件 |
| 绑定的批准记录形态 | `approvals: { "<tool.id>": { state, decisionRef, ts } }` | 同上 `perAgentEntrySchema` |
| 角色 manifest | 12 角色，**无 `toolIds` 字段** | `team/roles/manifest.json` |
| 现有定义事实源（分散） | `.chorus/workspace.json`、`team/roles/manifest.json`、`team/agent-bindings.json`、`team/roles/*.md` 角色规范 | 仓库 |
| 规格硬约束 | ① 必须有**唯一 declared 权威** ② 迁移只允许形态 1 或形态 2 ③ 未迁移字段禁止 apply（`POLICY_DENIED`）④ 不做双权威/双写 | 规格 §5.3 / §7.1 第 12 条 |
| 不变量 | L13 禁止补丁式设计；不得留兼容 shim / 双语义 / "旧 reader 还需要" | `AGENTS.md` |

> **关键冲突已识别**：`agent-bindings.json` 是**现行权威**（D-233/R17），而规格 §5.3 要求它**不能继续作为可写权威**。这两条只能在迁移完成后同时成立——所以迁移必须是"**先建权威、再切读、再冻结旧写**"的三段式，不是一次性覆盖。见 §2.3。

---

## 2. 决定 ①：定义存储位置与权威迁移

### 2.1 结论：存储位置

```text
team/agent-framework/
  definitions.json     # 唯一 declared 权威（新建）
  approvals.jsonl      # 最小 approval 记录（append-only，见 §5）
```

- `definitions.json`：`schema = "chorus/agent-definitions/v1"`，按 `agent.id` 键控，顶层含 `revision`（单调递增，CAS 用）与 `generation`（per-agent）。
- **路径选择理由**：放 `team/` 而非 `.chorus/`，因为它是**治理声明**不是运行态记录；放独立子目录 `agent-framework/` 而非直接 `team/`，因为 §2.1 需要它与派发日志、记忆卡、注册表**物理分离**（同一目录下 `definitions.json` 会和 `tools.json` 争夺"这是谁的定义"的语义）。
- 与既有文件的关系：`tools.json` 仍是**能力目录**（tool 定义），`agent-bindings.json` 仍是**绑定**，`definitions.json` 是**agent 定义本体**。三者不重叠：工具不复制进 definitions，绑定不复制进 definitions。

### 2.2 字段归属矩阵（谁升权威、谁降派生）

| 字段 | 现行事实源 | 迁移后 | 迁移阶段 |
|---|---|---|---|
| `agent.agentId` / `roleId` / `domain` / `group` | `workspace.json` + manifest | **definitions.json 权威**；workspace.json **派生只读** | M1 |
| `agent.displayName` / `persona` / `identity.description` | 角色规范 / 会话描述 | **definitions.json 权威** | M1 |
| `tools.toolIds`（per-agent 绑定） | **`agent-bindings.json`（现行权威）** | **definitions.json 权威**；agent-bindings.json **派生只读** | **M2（危险迁移，见 §2.3）** |
| `tools.approvals` | agent-bindings.json | **`approvals.jsonl` 权威**（绑定只剩 `toolIds` + `approvalRef[]`） | M2 |
| `memory`（记忆卡 P2） | `team/memory/*.md` | **保持 markdown 权威**（不迁；P2 明确不强制 approvalRef） | — |
| `workLoop.definition`（Workflow FSM） | 无（新定义） | **definitions.json 权威**（MVP 首次承载） | M3 |
| `context.requiredReads` | manifest `requiredReads` | **definitions.json 权威**；manifest 派生只读 | M3 |
| 角色模板 `role.toolIds`（默认值） | manifest（无该字段） | **manifest 保持"默认模板"角色，不迁权威** | — |
| Harness Contract（五状态/调度） | 程序固定 | **不可编辑，不进 definitions** | — |
| 团队配额 `groupQuotas` | 插件 config | **不迁**（宿主配置，不是 Chorus 定义） | — |

**降级清单（必须显式改写，不得保留为可写）**：
1. `.chorus/workspace.json` → 标注 `_authority: "derived-readonly-projection-of-team/agent-framework/definitions.json"`，程序化生成，任何手改在门禁里拒绝。
2. `team/roles/manifest.json` → 保留（角色**模板/规格**仍是它的事实源），但删除任何"per-agent 实际值"的读取路径。
3. `team/roles/*.md` 角色规范 → 保留为**人类可读说明**（Skill 性质），不再是任何字段的机器事实源。
4. `team/agent-bindings.json` → 迁移后降为 **derived shim-free 投影**：只由 writer 从 definitions 生成，`approvals` 块删除并入 `approvals.jsonl`。

> ⚠️ 第 4 条是 L13 高风险点：`agent-bindings.json` 有 940 行、含完整 audit/revisions。**迁移不得删除审计历史**——`audit` 与 `revisions` 块整体**归档**到 `evidence/` 或保留在文件内但标注为 `append-only-historical`，`agents` 块降为投影。

### 2.3 迁移三段式（避免"同一时刻两处权威"）

规格允许形态 1 或形态 2。本提案选**形态 1**（定义存储 → 生成同步现有文件），但**分三段**执行，因为 `toolIds` 已经有一个"现行权威"，直接切换会制造双写窗口：

```text
阶段 A（建权威，不切读）
  新建 definitions.json，从现有四源**一次性导入**已登记字段
  同时：现有文件保持权威、保持不变；definitions 标 status=seeding
  验收：definitions 的每个字段都能指回其源文件与行号（导入对账表）
  apply 白名单：空（任何 apply → POLICY_DENIED）

阶段 B（切读 + 冻结旧写）
  读路径切到 definitions；现有文件改为由 writer 生成（派生只读）
  同时：旧写入入口（若存在）返回 POLICY_DENIED，并写一条拒绝审计
  验收：同一请求读两侧结果逐字段一致（对账脚本）；旧写入口 0 成功

阶段 C（撤销旧写路径）
  删除/归档旧写入口与 shim；现有文件仅由生成器改写
  验收：L13 负向断言——代码中不存在"若 definitions 缺失则回退旧文件"的分支
```

**每阶段的 `apply` 白名单是迁移边界的唯一机器表达**（见 §2.4）。阶段 A 的白名单为空，意味着**迁移完成前 `editagent` 的任何写 action 都返回 `POLICY_DENIED`**——这正是规格 §5.3 末段的要求，且它是 fail-closed 的。

### 2.4 `migratedFields` 白名单（未迁移字段禁止 apply 的唯一真源）

```jsonc
// definitions.json 顶层
"migratedFields": {
  "schema": "chorus/migrated-fields/v1",
  "revision": 3,
  "fields": [
    { "path": "agents.*.identity.description", "phase": "A", "approvalRefRequired": false },
    { "path": "agents.*.context.requiredReads", "phase": "A", "approvalRefRequired": false },
    { "path": "agents.*.domain",                       "phase": "A", "approvalRefRequired": true },
    { "path": "agents.*.group",                        "phase": "A", "approvalRefRequired": true },
    { "path": "agents.*.tools.toolIds",                "phase": "B", "approvalRefRequired": true },
    { "path": "agents.*.workLoop.definition",          "phase": "B", "approvalRefRequired": true },
    { "path": "agents.*.memory",                       "phase": "A", "approvalRefRequired": false }
  ],
  "notMigratedExamples": [
    "agents.*.agentId  (不可写；stable id，见 D-300)",
    "harness.*         (程序固定，永不开放)",
    "team.groupQuotas  (宿主配置，非 Chorus 定义)"
  ]
}
```

**判定规则（resolver 规格，非实现）**：

```text
canApply(path) :=
  path 命中 migratedFields.fields[*].path 的模式匹配（仅支持 * 单段通配）
  AND 命中条目的 phase ∈ {A, B, C 中已开启的阶段}
  AND (命中条目 approvalRefRequired ⇒ approval 记录有效)
  else → POLICY_DENIED + reason code
```

- `POLICY_DENIED` 是**唯一**的"未迁移"拒绝码，不新增第二个同义码（避免双语义）。
- 模式匹配**只允许 `*` 单段通配**，禁止正则/前缀模糊匹配（沿用 0029 R37 对"禁前缀派生"的同一条纪律）。
- `migratedFields.revision` 单调递增；新增一项迁移必须 bump，并留一条审计。

### 2.5 权威冲突的检测（不靠人记）

三源对账必须在**每次 apply 前**跑一次（不是周期性跑），否则"双权威"只有在出事时才发现：

```text
preflight(targetAgent):
  1. 读 definitions.json[agentId]  → D
  2. 读派生投影 workspace.json / agent-bindings.json → P
  3. 逐字段比较 D 与 P 中**已迁移字段**
  4. 全部一致 → pass
     任一不一致 → SOURCE_CONFLICT（拒绝 apply，原因带字段路径与两侧值摘要）
  5. 投影文件缺失 → 不算冲突，算 SOURCE_MISSING（unknown，不 fail-open）
```

> 这与 0029 的 `source-conflict` 同一思路（规格 §B 也要求两视图 `definitionRevision` 同源），但**此处是写入前置门**，不是展示层降级。

---

## 3. 决定 ②：`editagent` 与 `architecture` 组的 schema 变更（R1）

> **本节是摘要；完整论证见 ADR [`0032`](../../docs/design/0032-tool-registry-architecture-group.md)**（因不变量 L12 冻结 `0029-tool-registry.md` 的 800 行上限，R39 论证迁出独立成篇，D-303）。

### 3.1 结论：升 `chorus/tool-registry/v3`，不做 v2 内增补

| 选项 | 判定 | 理由 |
|---|---|---|
| A. v2 内 additive 增补（沿用 T-0028 / T-0049 先例） | **否决** | 先例的前提是"新增字段、旧 reader 忽略也不产生现行双义"。本次**新增一个顶层工具组并改变工具总数**，直接改变 `Tools.<组数>.<项数>` 的**确定性输入**（D-234 口径：组数=顶层按钮数、项数=全部叶子）。旧 reader 若按 13 条缓存/断言，会得到与新注册表**不同的合法结果**——这是现行双义，不是无害忽略。 |
| B. 升 `chorus/tool-registry/v3` | **采纳** | 显式版本号使旧 reader **显式失败**而非静默算错，符合 L13 与 D-232 先例（v1→v2 同样因结构变化升版）。 |

**v3 相对 v2 的变更集（封闭枚举，不做别的）**：

1. `schema` → `chorus/tool-registry/v3`；`schemaHistory.supersedes = ["chorus/tool-registry/v2","chorus/tool-registry/v1"]`。
2. 新增 `architecture` 粗组 + 细项。**细项构成与工具总数取决于 Q-A（§3.5）**：

| 方案 | 新增条目 | 工具数 |
|---|---|---|
| **A（单工具）** | `architecture`（group）+ `architecture.editagent`（operation，high） | 13 → **15** |
| **B（拆两工具）** | `architecture`（group）+ `architecture.inspect`（operation，low）+ `architecture.editagent`（operation，high） | 13 → **16** |

3. `architecture.expandsTo`：方案 A = `["architecture.editagent"]`；方案 B = `["architecture.inspect","architecture.editagent"]`。
4. 新增顶层 `architectureGroup` 契约块（§3.3；`team/tools.json` 中现名 `architectureGroupProposal`，`effectiveNow:false`）。
5. 其余 13 条**逐字节不变**：`id` / `kind` / `granularity` / `parent` / `riskLevel` / `escalation` / `autoAuthorize` / `verification` 全部不动。

> 注：`chorus.framework` 候选名**不再出现**（规格 §4.1 已判它被 `editagent` 替代）。不得在注册表里为兼容旧候选加别名条目——那正是 L13 禁止的。

### 3.2 `editagent` 的 action 级风险（工具级 high，但 action 分级不同）

规格 §4.2 给了一个工具多个 action。注册表现有模型是**工具级 `riskLevel`**，没有 action 级。本提案**不扩展为 action 级 schema**（那会把注册表变成另一个审批引擎），而是用 `architectureGroup.actions` **声明式**记录，并明确：**工具级 `riskLevel = high` 是绑定审批的依据；action 级分级只影响 `approvalRef` 需要与否**。

| action | 改变运行态 | action 级 risk | 需要 approvalRef | 依据 |
|---|---|---|---|---|
| `inspect` | 否 | low | 否 | 规格 §4.2 |
| `propose` | 否（只暂存 change） | medium | 否 | 同上 |
| `create` | **是** | high | **是** | 同上 |
| `apply` | **是** | high | **仅高风险字段** | 同上 + §5 |
| `rollback` | **是** | high | **是** | 同上 |
| `cancel` | 是（仅队列） | medium | 否（审计） | 同上 |

> **两关不可合并**：绑定审批（D-230，绑定时，per-resolved-fine-item）≠ 变更审批（`approvalRef`，每次高风险变更）。0029 R21.3 已经规定绑定粗组时审批从 `expandsTo` 子项派生——绑定 `architecture` 组 ⇒ 自动要求 `architecture.editagent` 获批。§5 的 `Approval` 记录**必须能区分这两类**（`kind` 字段），否则会重演 R21.2 那个"两件事共用一个文案"的错误。

### 3.3 新增契约块 `architectureGroup`（装进 `team/tools.json`）

```jsonc
"architectureGroup": {
  "basis": "D-279 / D-302 + 规格 §4",
  "status": "declared-design-not-implemented",
  "groupToolId": "architecture",
  "toolId": "architecture.editagent",
  "isChorusWrapped": true,
  "isSkill": false,
  "isCapability": false,
  "isRoleField": false,
  "isEditorUi": false,
  "singleToolMultipleActions": true,
  "actions": {
    "inspect":  { "mutatesRuntime": false, "risk": "low",    "approvalRef": "not-required" },
    "propose":  { "mutatesRuntime": false, "risk": "medium", "approvalRef": "not-required" },
    "create":   { "mutatesRuntime": true,  "risk": "high",   "approvalRef": "required" },
    "apply":    { "mutatesRuntime": true,  "risk": "high",   "approvalRef": "high-risk-fields-only" },
    "rollback": { "mutatesRuntime": true,  "risk": "high",   "approvalRef": "required" },
    "cancel":   { "mutatesRuntime": "queue-only", "risk": "medium", "approvalRef": "not-required-audit" }
  },
  "inputContract": {
    "writeActionsRequire": ["expectedRevision"],
    "conflictCode": "REVISION_CONFLICT",
    "patchModel": "restricted-json-merge-patch",
    "patchRules": [
      "only paths declared in migratedFields are accepted",
      "arrays replaced wholesale (no element merge)",
      "required fields may not be deleted via null",
      "unknown paths rejected"
    ],
    "wholeDefinitionOverwrite": "refused (bypasses validation and audit)",
    "diffResponse": "structured diff/validation only; never model free text"
  },
  "nonIdleBehavior": "QUEUED (not an error)",
  "selfTargetBehavior": "QUEUED only (apply worker at next idle)",
  "temporaryEdgeEditing": "forbidden (temporary edges are observations, not settings)",
  "supersedesCandidate": "chorus.framework.* (D-278 candidate name, abandoned — no alias entry retained)"
}
```

### 3.4 对现有可见行为的连带影响（必须在门禁里核）

| 影响点 | v2 现状 | v3 后 | 处理 |
|---|---|---|---|
| 工具总数 | 13 | **15** | 所有 pin "13 条"的测试/证据须同步；不得写"13 或 15 均可" |
| 组级能力类别（0029 R30/R37） | `evidence`/`decision`/`task`/`primitive` | 新增 **`architecture`** | `architecture.editagent` 的能力类别 = `architecture`（parent 精确解析），**不是** `editagent` |
| `Tools.<组数>.<项数>`（D-234/R32） | 输入为 13 条 | 输入为 15 条 | 语义**不变**，只是可选值域变大 |
| 四态 / reason codes | 6 个码闭集 | **不变**（不新增 `POLICY_DENIED` 到 tool 展示层） | `POLICY_DENIED` 是 **editagent 写入**的拒绝码，不是 tool 视图的四态，**不得混入** `unresolvedToolId.reasonCodes` |
| `roleBindings` / `agentBindings` 示意 | 无 `architecture` | 不自动加 | 示意块**不加**；真实绑定须走 `agent-bindings.json` + 用户批准 |

> ⚠️ 最容易犯的错：把 `POLICY_DENIED` 塞进 `unresolvedToolId.reasonCodes`。那会让"绑定未解析"和"字段未迁移"变成同一类未知态，重演 0029 R21.2 修过的缺陷。两者必须分属不同层。

### 3.5 R1 风险与门禁（schema 变更的显式风险清单）

**R1 声明**：新增顶层工具组 + 工具数 13→15 + 新增顶层契约块 + **schema v2→v3**，全部属 R1。按 `AGENTS.md` 不变量 L2，R1 级由**执行 owner（team-architect）亲跑门禁并贴输出**，执行者自报不算验收。

| # | 风险 | 后果 | 门禁检查 |
|---|---|---|---|
| F1 | 工具数变化（13→15 或 13→16）使已 pin 13 的测试/证据失效 | 假绿（旧断言仍过）或假红 | grep 全仓 `13` 计数断言；R36 式"旧断言必须删除或改写，禁 supplement-only" |
| F2 | 旧 reader 按 v2 静默读取 v3 | 静默算错 | schema 版本严格相等校验；读到非 v3 → 显式失败，**不得降级** |
| F3 | `architecture` 组高风险未获批即被绑定 | 越权持有 editagent | 绑定 `architecture` → 按 R21.3 派生，`architecture.editagent` 未获批 ⇒ `unknown + BINDING_NOT_APPROVED` |
| F4 | 把 `POLICY_DENIED` 混进 tool 四态 | 未知态语义塌缩 | 断言 `unresolvedToolId.reasonCodes` 仍为原 6 码闭集 |
| F5 | 能力类别出现 `editagent` / `inspect` 细项串 | 重演 D-255 错误 | 断言能力类别 == `architecture`；负向断言不含 `editagent` / `inspect` |
| F6 | 为兼容保留 `chorus.framework` 别名 | 双语义 | 全仓 grep `chorus.framework` 只允许出现在证据/supersede 留痕，**不得**在注册表 `tools[]` 中 |
| F7 | 审批两关被合并成一个 `approvals` 字段 | 重演 R21.2 | `Approval.kind` 必填 ∈ {`tool-binding`,`field-change`} |

**可机器判定的门禁命令（提案，供采纳后执行；工具数按 Q-A 选定值 `$N` = 15 或 16）**：

```bash
# 结构
node -e "const t=require('./team/tools.json'); if(t.schema!=='chorus/tool-registry/v3') process.exit(1);
         if(t.tools.length!==Number(process.argv[1])) process.exit(2);
         const ids=t.tools.map(x=>x.id); if(new Set(ids).size!==ids.length) process.exit(3);
         const g=t.tools.find(x=>x.id==='architecture');
         if(!g||g.granularity!=='group') process.exit(4);
         if(!g.expandsTo.includes('architecture.editagent')) process.exit(5);
         if(t.tools.some(x=>x.id.startsWith('chorus.framework'))) process.exit(6);
         console.log('OK tools='+t.tools.length+' expandsTo='+g.expandsTo.join(','));" $N
# 四态闭集未被污染
node -e "const t=require('./team/tools.json');const c=Object.keys(t.unresolvedToolId.reasonCodes);
         if(c.length!==6||c.includes('POLICY_DENIED')) process.exit(7);"
# L13：无兼容 shim
! grep -rn "旧 reader\|compat shim\|fallback.*v2" team/tools.json
```

**回滚方案（L5 要求先给回滚再执行）**：v3 的回滚 = 还原 `team/tools.json` 到 v2（git revert 单文件）+ 删除新增 `architectureGroup` 块；因为 `editagent` 在采纳前**未实现**，无运行态依赖，回滚无数据后果。**不提供"兼容双读"回滚路径**——那是 L13 禁止的。

### 3.6 Q-A：两方案并列，等用户拍板（本文不裁决）

| | **方案 A：单工具** | **方案 B：拆两工具** |
|---|---|---|
| 条目 | `architecture` + `architecture.editagent`(high) | `architecture` + `architecture.inspect`(low) + `architecture.editagent`(high) |
| 工具数 | 13 → **15** | 13 → **16** |
| 只读使用者是否需高风险绑定批准 | **需要** | **不需要**（只绑 `architecture.inspect`） |
| 与规格 §4.1「一个工具多 action，避免数量膨胀」 | **一致** | 偏离 |
| 审计区分只读/写入 | 靠 action 字段 | 靠 tool id |
| 代价 | 只读流程也要先获批 | 工具数 +1；偏离已拍的单工具决定 |

- **两方案均完整可用**：§3.2 的 action 级风险表、§3.3 的契约块、§3.5 的门禁（工具数参数化）、§5 的 Approval 两关分层，对 A / B 都成立，无需改结构。
- **未拍板期间**：`team/tools.json` 的 `architectureGroupProposal.effectiveNow` 保持 `false`；不得按任一方案提前落条目。
- 完整论证与两方案表格另见 ADR [`0032`](../../docs/design/0032-tool-registry-architecture-group.md) §2.3。

---

## 4. 决定 ③：schema / 视图 owner

### 4.1 结论

| 对象 | 语义 owner | 写者 | 评审者 | 门禁 |
|---|---|---|---|---|
| **工具注册表 schema**（`team/tools.json` 结构 + `chorus/tool-registry/v*`） | **team-architect**（执行 owner / 架构 leader） | team-architect | dev-reviewer + design-lead（信息架构） | R1，team-architect 亲跑 |
| **架构图 schema**（`chorus/framework-view/v1`，`architecture.*` 节点/边） | **team-architect** | team-architect | slow-leader（第二意见）+ dev-reviewer | R1 |
| **个人框架视图字段**（五类单元、`sections.*`、层/来源/状态三元） | **design-lead**（视图呈现） + **team-architect**（字段语义与权威） | design-lead（视图）/ team-architect（字段契约） | visual-designer + dev-reviewer | 视图属 R0/R1 视范围；字段语义属 R1 |
| **定义存储 schema**（`chorus/agent-definitions/v1`） | **team-architect** | team-architect | product-architect + dev-reviewer | R1 |
| **`approvalRef` / `Approval` 记录 schema** | **team-architect** | team-architect | dev-reviewer | R1 |
| schema **校验器**与服务端校验逻辑 | dev-implementer（实现） | dev-implementer | team-architect（语义）+ dev-reviewer | 验收 L0–L2 |

### 4.2 为什么否决规格 §6 的"product-architect + team-architect 共管"

规格 §6 第 3 条建议 `schema/视图 owner` 由 "product-architect + team-architect 共管，design-lead 负责视图"。

**否决理由（可指到现行条款）**：
1. **共管 = 双权威**。0029 从 D-224 → D-228 → D-233 的整条演进史就是在消除"同一事实两处权威"；"共管 schema" 会把这个教训直接倒回去。
2. **product-architect 不在本地 roster 的活跃态**（`list_agents` 显示 inactive / 非本任务成员），把 R1 schema 的共同 owner 交给一个不在线角色，等于让门禁依赖一个不能签字的人。
3. **规格自己的角色表**（§9.1）把"架构审批"归 team-architect，"执行 owner"也归 team-architect；schema 是架构审批的产物，不是产品语义的产物。

**折中（吸收规格意图而不制造双权威）**：product-architect 保留 **评审权（advisory）**，写入权单一归 team-architect。这样 `docs/architecture/team/contract-owners.md` 里 C-16 的"team-architect 写 / 评审"结构不变，只是把 product-architect 列为额外评审输入。

### 4.3 与 `contract-owners.md` 的衔接（提案，不改该文件）

- C-16（Agent Teams 插件契约）已存在，**不需要新增行**。
- 建议新增 **C-20：Agent 定义存储与 `editagent` 契约**（事实源 `team/agent-framework/definitions.json` + `team/tools.json#architectureGroup`；语义 owner team-architect；评审 dev-reviewer + product-architect）。
- 建议新增 **C-21：Approval 记录契约**（事实源 `team/agent-framework/approvals.jsonl`；语义 owner team-architect；评审 dev-reviewer）。
- ⚠️ `contract-owners.md` **不在本任务写域**（本任务写域是 `docs/architecture/concepts`、`docs/design/0029-tool-registry.md`、`team/tools.json`、`evidence/AGENT-FRAMEWORK-LEARNING-001`）。以上为**提案内容**，由 team-architect 在后续任务落 `docs/architecture/team/`。

---

## 5. 决定 ④：`approvalRef` 载体

### 5.1 结论：新增最小 `Approval` 记录，**不复用** decision

```text
team/agent-framework/approvals.jsonl      # append-only
schema: chorus/approval/v1
approvalRef = "apr-<ulid>"
```

单条记录：

```jsonc
{
  "schema": "chorus/approval/v1",
  "approvalRef": "apr-01J...",
  "kind": "tool-binding" | "field-change",       // 必填，两类不可混
  "grantedBy": { "kind": "user" | "owner-ruling", "id": "user" | "D-xxx" },
  "grantedAt": "2026-12-01T04:00:00.000Z",
  "scope": {
    "agentId": "dev-implementer",
    "toolId": "architecture.editagent",          // kind=tool-binding 时必填
    "fieldPaths": ["agents.*.tools.toolIds"],    // kind=field-change 时必填
    "changeId": "chg-..."                        // 可选：绑定到具体 change
  },
  "expectedRevision": 12,
  "state": "approved" | "revoked",
  "supersedes": "apr-..." | null,
  "revokedAt": "..." | null,
  "revokedBy": "..." | null,
  "note": "可读说明，不含自由文本凭证"
}
```

### 5.2 为什么不复用 decision

| 维度 | 复用 `decision` | 新增最小 `Approval` | 判定 |
|---|---|---|---|
| 粒度 | D-xxx 是**治理级**决策，一条记录通常覆盖一批字段/多个 agent | 一次高风险变更 = 一条批准，**可逐次追溯到 changeId** | 新增胜 |
| 生命周期 | decision 一旦写下不可撤销（只能被 supersede） | 批准需要 **revoked** 状态（0029 R21.2 `BINDING_REVOKED` 已要求） | 新增胜 |
| 与 0029 一致性 | 现有 `agent-bindings.json` 用 `decisionRef: "D-238"` | 会变成同一体系两套批准语义：一套 `decisionRef`、一套 `approvalRef` | **危险** |
| 数量 | 用户拍板级，应稀少 | 每次高风险字段变更一条 | 新增胜 |
| 实现成本 | 0（已有） | 一个 append-only jsonl + 一个校验器 | 可接受 |

**最关键的否决理由**是第三行：如果 `approvalRef` 直接指 `D-xxx`，那么 `agent-bindings.json` 里已有的 `approvals[toolId].decisionRef = "D-238"` 与新的 `approvalRef = "D-238"` 会**共用同一个字符串表示两种不同粒度的批准**（一个是批量绑定批准，一个是单次字段变更批准）。这正是 0029 R21.2 花了一整节修掉的"两件事共用一个标识"的同一类错误。

**调和（不制造双语义、也不保留兼容 shim）**：迁移时把 `agent-bindings.json` 的 `approvals.*.decisionRef` **革命式改写**为指向新的 `Approval` 记录（`approvalRef`）。历史 `decisionRef` 只保留在 `revisions` / `audit` 归档块中作为历史，**不再作为现行批准依据**。

### 5.3 与 D-230 绑定审批的关系（两关，不可合并）

```text
第一关 工具绑定审批（D-230 / 0029 R21.3）
  kind = "tool-binding"
  粒度 = per-resolved-fine-item（绑定粗组时按 expandsTo 派生）
  时机 = 绑定时（一次，之后调用不再弹窗）
  缺失 ⇒ unknown + BINDING_NOT_APPROVED（不是 POLICY_DENIED）

第二关 具体变更审批（approvalRef / 规格 §4.4）
  kind = "field-change"
  粒度 = 单次 change（可带 changeId）
  时机 = apply 每个高风险字段前
  缺失/失效 ⇒ POLICY_DENIED（不是 BINDING_NOT_APPROVED）
```

> 两关的**拒绝码分属不同层**：第一关是 tool 视图的 `unknown` 态，第二关是 `editagent` 的写拒绝。混用会让"配置错"和"越权"无法区分。

### 5.4 诚实边界（不得写成现状）

- `grantedBy.kind = "user"` 的记录**只能由用户交互产生**；**agent 不能自报批准**（规格 §4.4）。MVP 无 UI 时，用户批准经 Lead 转达 → 写入，且记录须带 `grantedBy.id = "lead-relayed"` + 指向用户原话的 evidence 路径。
- 写入器**只允许 append**；`revoked` 也追加新记录 + `supersedes`，不就地改状态（承接 0029 R19 "不删除审计"）。
- 本提案**不实现**审批流、审批 UI 或 `approvalRef` 校验器；这些属 T-0098/T-0099 之后的实现任务。

---

## 6. 可执行迁移步骤（M0–M4，每步可回退）

| 阶段 | 内容 | 产物 | 回退 |
|---|---|---|---|
| **M0**（本任务） | 写本 ADR；不改任何 schema/存储/代码 | 本文 + 0029 增补节 + `tools.json` 契约块 | 无副作用（纯文档 + 声明块） |
| **M1** | 注册表 v2→v3 + 新增 2 条工具 + `architectureGroup` 块；R1 门禁亲跑；同步 pin 13→15 | `team/tools.json` | git revert 单文件；`editagent` 未实现故无运行依赖 |
| **M2** | 新建 `definitions.json`（阶段 A 导入、`migratedFields` 白名单、`apply` 全拒）+ 对账脚本 | `definitions.json` + 对账证据 | 删除新文件；四源未动 |
| **M3** | 切读 + 冻结旧写（阶段 B）→ 撤销旧写（阶段 C）；`agent-bindings.json` 降派生、`approvals` 迁 `approvals.jsonl` | 派生投影 + 拒绝审计 | 回退读路径开关（单一开关，非双写） |
| **M4** | `editagent` inspect/propose/apply 实现（S4–S6），逐字段按 `migratedFields` 放行 | 实现 + 测试 | 按 change 前向回滚（规格 §D） |

**M1–M4 均在 T-0097 之外**，本文只交付 M0。

---

## 7. 开放问题与需要拍板的点

| # | 问题 | 本提案口径 | 谁定 | 是否阻塞 T-0098/T-0099 |
|---|---|---|---|---|
| Q-A | `editagent` 保持单工具 `riskLevel=high`（方案 A），还是拆只读 `architecture.inspect`(low) + 写 `architecture.editagent`(high)（方案 B）？ | **两方案并列，不自行裁决**（§3.6 + ADR 0032 §2.3）；未拍板期间 `effectiveNow:false` 维持 | **用户** | **否**（T-0098/99 不依赖该字段落地） |
| Q-B | M3 的 `agent-bindings.json` 降派生时，其 940 行 audit/revisions 归档到哪？ | 建议 `evidence/AGENT-FRAMEWORK-LEARNING-001/archive/`，文件内保留 `append-only-historical` 指针 | 执行 owner | 否 |
| Q-C | `migratedFields` 白名单的 `revision` 是否要进 R1 门禁？ | 建议**是**（它决定 apply 边界，等价于权限变更） | 执行 owner | 否 |
| Q-D | definitions.json 的 CAS 用单文件 `revision` 还是 per-agent `generation` 双键？ | 建议**双键**：文件级 `revision`（防并发丢更新）+ per-agent `generation`（P1 新代语义） | 执行 owner | 否 |
| Q-E | `AGENTS.md` 是否需要写"定义存储 = definitions.json"？ | **否**。AGENTS 是元契约，不写状态账本（`agents-contract-v02.md` 边界）；只在 `team/` 与 ADR 层记录 | 用户（若坚持写入） | 否 |

---

## 8. 决策留痕（不变量 L10）

```text
Decision: D-302 包 1 底座与 schema 定四件事——①定义存储 = team/agent-framework/definitions.json
（唯一 declared 权威，workspace.json/manifest/agent-bindings/角色规范降派生只读），迁移采用规格
形态 1 的三段式（建权威→切读冻结旧写→撤销旧写），以 migratedFields 白名单为 apply 边界，
未命中一律 POLICY_DENIED；②注册表升 chorus/tool-registry/v3（非 v2 内增补），新增
architecture 粗组 + architecture.editagent，工具数 13→15，其余 13 条逐字节不变，R1 门禁含
F1–F7 风险清单与回滚；③schema owner 单一归 team-architect（否决规格"product-architect 共管"，
保留其评审权），视图 owner = design-lead；④新增最小 Approval 记录 chorus/approval/v1
（append-only approvals.jsonl，kind 分 tool-binding / field-change），不复用 decision。

Why: ①规格 §5.3 强制"唯一 declared 权威 + 未迁移字段禁止 apply"，而 agent-bindings.json 已是
现行权威（D-233），直接切换会开双写窗口，故必须三段式；白名单是 L13 的机器可判定表达。
②v2 内增补的先例前提是"旧 reader 忽略无害"，但新增组改变 Tools.<组数>.<项数> 的确定性输入，
旧 reader 会算出不同但合法的结果 = 现行双义，按 L13 必须升 v3 让旧 reader 显式失败。
③共管 schema 会倒回 D-224→D-233 辛苦消除的双权威；且 product-architect 非在线，R1 签字不可依赖
不在线角色。④复用 decision 会让 decisionRef="D-238"（批量绑定批准）与 approvalRef 共用同一
字符串表达两种粒度，正是 0029 R21.2 修过的缺陷；新增 Approval 可带 revoked 状态与 changeId 粒度，
且迁移时把旧 decisionRef 革命式改写为 approvalRef，不留双语义。
唯一上抬用户的点：Q-A（editagent 单工具 vs 拆 architecture.inspect + architecture.editagent）。
两方案并列提供、均可用，本文不自行裁决。本提案只设计不实现，
未改产品代码/测试/CSS/AGENTS.md，未改 0029（保持 800 行）。
```

---

## 9. 验收清单（供执行 owner 逐项核验）

- [ ] 本文含：四决定的结论 + 理由 + 拒绝的替代方案 + 迁移步骤 + 回退 + 风险 + 开放问题 + L10 留痕。
- [ ] 决定 ①：给出存储路径、字段归属矩阵（含 `agent-bindings.json` 现行权威与规格冲突的处理）、三段式迁移、`migratedFields` 白名单语义、`POLICY_DENIED` 唯一拒绝码、三源对账前置门。
- [ ] 决定 ②：显式论证**为什么升 v3 而非 v2 内增补**；变更集按 **Q-A 两方案**给出（15 或 16 条）；action 级风险表；`architectureGroup` 契约块；F1–F7 风险与回滚；`POLICY_DENIED` 不得混入 `unresolvedToolId.reasonCodes`；**Q-A 两方案并列未裁决**（§3.6）。
- [ ] 决定 ③：owner 表（schema/视图/定义存储/Approval 各自 owner+写者+评审者+门禁）；显式否决"共管"并给理由；指出 `contract-owners.md` 不在本任务写域，C-20/C-21 仅为提案。
- [ ] 决定 ④：`Approval` 记录 schema；与 decision 的对比表；两关不可合并的拒绝码分层；"agent 不能自报批准"的诚实边界。
- [ ] 未改产品代码、测试、CSS、`AGENTS.md`；未创建 definitions.json / approvals.jsonl / protocols.json；未改 `agent-bindings.json` / manifest / workspace.json。
- [ ] **未改 `docs/design/0029-tool-registry.md`，其行数 = 800**（L12，D-303）；决定 ② 的正式论证在 ADR `0032`（≤300 行）且已登记进 `docs/design/README.md`。
- [ ] `pnpm check` exit 0，WARN 计数不变。
- [ ] 提交带 `Decision:` + `Why:`；自报 PASS 不算验收（验收 L0–L6，R1 由执行 owner 亲跑）。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-12-01 | 首版（team-architect，T-0097 / D-302 包 1）：四决定 ADR 提案 + M0–M4 迁移步骤 + 10 项验收清单；只设计不实现。 |
| 2026-12-01 | 返工（D-303，门禁 request-changes）：0029 还原至 800 行（原 854 违反 L12）；决定 ② 论证迁至 ADR `0032` 并登记 README；Q-A 由"建议单工具"改为**两方案并列待用户拍板**（§3.6、门禁命令参数化、验收清单同步）；其余三项结论不变。 |
