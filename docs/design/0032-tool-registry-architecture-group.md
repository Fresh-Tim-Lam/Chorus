# 0032 — `architecture` 工具组与 `editagent`（注册表 schema 变更提案）

> **状态**：**提案（proposal）**，`proposed-not-adopted`。本文承接 0029 的工具注册表体系，单独承载 `architecture` 粗组与 `architecture.editagent` 的 schema 变更论证。**未采纳前不改变现行注册表**：`team/tools.json` 仍 `chorus/tool-registry/v2`、`tools[]` 仍 13 条。
> **为什么单独成篇**：按不变量 L12，`0029-tool-registry.md` 是存量文件（冻结 800 行、只许减不许增），不能追加新裁决节；且本变更同时涉及 schema 升版、R1 门禁与一个**待用户拍板的二选一**，独立成篇比塞进 0029 更便于追溯（D-303 要求）。
> **日期**：2026-12-01
> **读者**：执行 owner team-architect、dev-implementer、dev-reviewer、product-architect（评审输入）、用户（拍板 Q-A）。
> **关联**：[`0029-tool-registry.md`](0029-tool-registry.md)（注册表体系与 R1–R38 全部既有口径，本文**不重复**其正文）、[`../../evidence/AGENT-FRAMEWORK-LEARNING-001/t0097-foundation-schema-adr.md`](../../evidence/AGENT-FRAMEWORK-LEARNING-001/t0097-foundation-schema-adr.md)（T-0097 四决定完整 ADR）、[`../../docs/research/agent-framework/editable-mvp-spec.md`](../../research/agent-framework/editable-mvp-spec.md) §4、[`../../team/tools.json`](../../team/tools.json)（`architectureGroupProposal` 声明块）、[`../../todo/decisions.md`](../../todo/decisions.md) D-279 / D-302 / D-303。

---

## 1. 背景

规格 v0.8 §4 已由用户拍板：agent-facing 编辑接口名为 **`editagent`**，所属工具组 **`architecture`**，属 D-221 意义上的 chorus-wrapped tool，承担 inspect / propose / apply / create / rollback / cancel，替代 D-278 的候选名 `chorus.framework.*`。

该结论需要落到 `team/tools.json` 才能被 per-agent bindings（D-233）引用、被 `Tools.<组数>.<项数>`（D-234）计数、被四态（R21.2）展示。本文给出这次 schema 变更的可执行提案。

## 2. 决策

### 2.1 升 `chorus/tool-registry/v3`，**不做** v2 内增补

| 选项 | 判定 | 理由 |
|---|---|---|
| A. v2 内 additive（沿用 T-0028 / T-0049 先例） | **否决** | 先例前提是「新增**字段**，旧 reader 忽略未知字段不产生现行双义」。本次新增**顶层工具组**并改变工具总数 **13 → 15**，直接改变 `Tools.<组数>.<项数>`（D-234 / R32）的**确定性输入**：旧 reader 按 13 条会算出与新注册表**不同但各自合法**的结果 ⇒ 现行双义，不是无害忽略。 |
| B. 升 `chorus/tool-registry/v3` | **采纳** | 结构变化即升 major（与 D-232 的 v1→v2 同一判据）。旧 reader 读到 v3 **显式失败**，不得降级读取。 |

- `schema → chorus/tool-registry/v3`；`schemaHistory.supersedes = ["chorus/tool-registry/v2","chorus/tool-registry/v1"]`。

### 2.2 变更集（封闭枚举，M1 采纳后生效）

| id | kind | granularity | 关系 | riskLevel | escalation | autoAuthorize |
|---|---|---|---|---|---|---|
| `architecture` | chorus-wrapped | `group` | `expandsTo: ["architecture.editagent"]`；`riskLevelFrom: architecture.editagent` | 见 §2.3 | — | — |
| `architecture.editagent` | chorus-wrapped | `operation` | `parent: architecture` | 见 §2.3 | 见 §2.3 | 见 §2.3 |

- 其余 13 条 `id` / `kind` / `granularity` / `parent` / `riskLevel` / `escalation` / `autoAuthorize` / `verification` **逐字节不变**。
- `chorus.framework.*` 是 D-278 候选名，已被 `editagent` 替代；**不保留别名条目**（不变量 L13）。

### 2.3 **待用户拍板**：单工具 vs 拆两工具（Q-A）

> **本文不自行裁决。** 下表两种方案都给出完整、可直接落地的形状；用户选定一种后，另一种作废并在此登记 `SUPERSEDED`。在拍板前，`team/tools.json` 的 `architectureGroupProposal` 保持 `effectiveNow: false`。

#### 方案 A（当前提案默认）：单工具 `architecture.editagent`，工具级 `high`

| 字段 | 值 |
|---|---|
| `architecture.riskLevel` | `high` |
| `architecture.editagent.riskLevel` | `high` |
| `architecture.editagent.escalation` | `user-approval-at-binding-time` |
| `architecture.editagent.autoAuthorize` | `false` |

- **优点**：与规格 §4.1「一个工具多个 action，避免工具数量膨胀」直接一致；工具总数 13 → **15**。
- **代价**：`inspect` / `propose` 这类只读/暂存动作也受工具级绑定审批约束——只读使用者同样必须先获高风险绑定批准。
- **可缓解**：action 级风险在 `architectureGroup.actions` 中仍分级（§2.4），若后续要细化，再拆工具即可（那是新的 schema 变更，另走 R1）。

#### 方案 B：拆两个工具 —— `architecture.inspect`（只读）+ `architecture.editagent`（写）

| id | kind | granularity | parent | riskLevel | escalation | autoAuthorize |
|---|---|---|---|---|---|---|
| `architecture` | chorus-wrapped | `group` | — | `high` | — | — |
| `architecture.inspect` | chorus-wrapped | `operation` | `architecture` | `low` | — | — |
| `architecture.editagent` | chorus-wrapped | `operation` | `architecture` | `high` | `user-approval-at-binding-time` | `false` |

- 工具总数 13 → **16**；`architecture.expandsTo = ["architecture.inspect","architecture.editagent"]`。
- **优点**：只读编排者（如架构图只读消费方）可只绑定 `architecture.inspect`，无需高风险批准。
- **代价**：偏离规格 §4.1 的"单工具多 action"决定；工具数再 +1；`editagent` 的 inspect 与写操作分属两个 id，审计里需按 id 区分只读与写入。
- **注意**：即便选 B，`architecture.editagent` 自身的 `inspect` action 仍可按 §2.4 声明为 low，但**工具级** `high` 仍决定绑定审批——"按 action 决定绑定审批"在当前 schema 不支持，不要写成已支持。

#### 两方案的共同不变项

- 工具绑定审批（D-230 / R21.3）：绑定 `architecture` 粗组时，审批从 `expandsTo` **派生到高风险细项**；未获批 ⇒ `unknown + BINDING_NOT_APPROVED`，不静默放行。
- 变更审批（`approvalRef`）：与绑定审批是**两关**，不得合并（见 §2.5）。
- 能力类别（R30 / R37）：`architecture.*` 的能力类别 = **`architecture`**（`parent` 精确解析组名），**不是** `editagent` / `inspect`。
- 四态闭集（R21.2）：**不变**，仍 6 码；`POLICY_DENIED` 不得加入（§2.5）。

### 2.4 action 级风险（不改工具级 schema 模型）

注册表只有工具级 `riskLevel`。本提案**不扩展为 action 级 schema**（那会把注册表变成另一个审批引擎）；action 分级只作**声明**，且只决定 `approvalRef` 是否需要：

| action | 改变运行态 | action 级 risk | approvalRef |
|---|---|---|---|
| `inspect` | 否 | low | 不需要 |
| `propose` | 否（只暂存 change） | medium | 不需要 |
| `create` | **是** | high | **需要** |
| `apply` | **是** | high | **仅高风险字段需要** |
| `rollback` | **是** | high | **需要** |
| `cancel` | 仅队列 | medium | 不需要（审计） |

### 2.5 两条拒绝码必须分层（易错点）

| 概念 | 码 | 层 | 含义 |
|---|---|---|---|
| 绑定未获批 / 已撤销 | `BINDING_NOT_APPROVED` / `BINDING_REVOKED` | **工具视图四态**（`unknown` 的原因码） | 该 agent 尚无持有资格 |
| 高频变更未获批准 / 字段未迁移 | `POLICY_DENIED` | **`editagent` 写入拒绝** | 有资格，但这次变更不被允许 |

`POLICY_DENIED` **不得**加入 `unresolvedToolId.reasonCodes`。合并会让"没有资格"与"这次不许"塌缩为同一未知态，重演 0029 R21.2 修过的缺陷。

### 2.6 输入契约

```text
写 action 必须带 expectedRevision；不一致 → REVISION_CONFLICT
patch 模型 = 受限 JSON Merge Patch：只允许 migratedFields 已声明路径；
             数组整体替换；required 字段不得用 null 删除；未知路径拒绝
拒绝「直接传完整定义覆盖」（绕过校验与审计）
响应只返回结构化 diff/validation，不返回模型自由文本
目标非 idle → QUEUED（不是错误）；self-target → 仅入队
不得编辑临时通信边（观察事实）；只编辑通信设定（永久边）
```

## 3. 后果

**正**
- `editagent` 可被 per-agent bindings 引用、被计数与四态展示，规格 §4 的接口有了注册表落点。
- 显式 v3 让旧 reader 失败可见，避免"按 13 条算出另一个合法答案"的静默错误。

**负**
- 工具总数变化使所有 pin「13 条」的测试与证据失效，必须同步（禁 supplement-only，沿用 0029 R36 纪律）。
- 若选方案 A，只读流程也要先获高风险绑定批准，短期可用性下降。
- 采纳前 `architecture` 组不存在，视图应落 `unknown`（**不是** `explicit-none`）。

## 4. 替代方案（弃选）

| 方案 | 弃选理由 |
|---|---|
| v2 内 additive 增补 | 改变计数输入 ⇒ 旧 reader 双语义，违反 L13 |
| 保留 `chorus.framework.*` 作别名 | 双语义；D-278 候选名已被用户放弃 |
| 给 action 单列 riskLevel 进工具 schema | 注册表会退化成第二个审批引擎；action 分级属 `editagent` 自身契约 |
| 把 `POLICY_DENIED` 并入工具四态 | 两个不同层级的拒绝混为一谈（§2.5） |

## 5. R1 门禁与回滚

- **分类 R1**：schema 升版 + 新增工具组 + 工具数变化 + 新增顶层契约块。由**执行 owner team-architect 亲跑并贴输出**；执行者自报不算验收（不变量 L2）。
- **风险 F1–F7**：①pin「13 条」的测试/证据失效（须删除或就地改写，禁 supplement-only）；②旧 reader 按 v2 静默读 v3；③高风险组未获批即被绑定；④`POLICY_DENIED` 泄漏进工具四态；⑤能力类别出现 `editagent`/`inspect` 细项串（重演 D-255）；⑥保留 `chorus.framework` 别名；⑦绑定审批与变更审批被合并。
- **回滚**：`git revert` 单文件回 v2 + 删除 `architectureGroupProposal` 块。`editagent` 采纳前未实现，无运行态依赖；**不提供兼容双读回滚路径**（L13）。

## 6. 本提案**未**做的事

未新增工具条目、未升 schema、未创建任何存储文件、未改产品代码 / 测试 / CSS / `AGENTS.md`。`team/tools.json` 仅含 `effectiveNow: false` 的声明块。`architecture` 组与 `editagent` **尚不存在**。

## 7. 开放问题

| # | 问题 | 本文口径 | 谁定 |
|---|---|---|---|
| Q-A | 单工具 `architecture.editagent`（high）还是拆 `architecture.inspect`（low）+ `architecture.editagent`（high）？ | **两方案并列提交，不自行裁决**；`effectiveNow:false` 维持 | **用户** |
| Q-B | 若选方案 B，`Tools.<组数>.<项数>` 与能力类别的现有 pin 是否需要同轮改？ | 需要同轮改（同一次 schema 变更，不得分两次制造中间态） | 执行 owner |
| Q-C | 采纳后是否立即把 `architecture` 绑定给任一 agent？ | 否：绑定属 per-agent 写入，须独立任务 + 用户批准（D-230） | 执行 owner + 用户 |

## 8. 验收清单

- [ ] 本文含状态/日期/背景/决策/后果（正负）/替代方案/开放问题/关联。
- [ ] 显式论证升 v3 而非 v2 内增补，且给出 D-232 先例依据。
- [ ] **方案 A 与方案 B 并列完整保留**，未自行裁决 Q-A；两方案的不变项（审批派生 / 能力类别 / 四态 / 两关分层）均写明。
- [ ] 明确 `POLICY_DENIED` 与 `BINDING_NOT_APPROVED` 属不同层，前者不得进 `reasonCodes`。
- [ ] 未改 0029（≤800 行）、未改产品代码/测试/CSS/AGENTS；`tools.json` 的 `effectiveNow` 仍为 `false`。
- [ ] 已在 `docs/design/README.md` 登记本文。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-12-01 | 首版（team-architect，T-0097 返工 / D-302 + D-303）：从 0029 R39 迁出独立成篇（L12 要求 0029 冻结 800 行）；四决定中本项的单工具/拆两工具改为**两方案并列待用户拍板**；其余三项结论不变。 |
