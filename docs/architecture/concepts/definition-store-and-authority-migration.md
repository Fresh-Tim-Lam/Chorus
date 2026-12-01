# 定义存储与权威迁移（Definition Store & Authority Migration）

> **状态**：**提案 v0**（2026-12-01，team-architect，T-0097 / D-302 包 1）；`proposed-not-adopted`。本文是**本目录的概念权威**，但"定义存储"这一能力本身**未实现**（规划中）。
> **用途**：回答"`editagent` 写的到底是什么、写到哪里、谁是权威、旧文件还算不算数、没迁移完的字段能不能写"。为一个新概念 `Definition Store（定义存储）` 给定义、边界、权威迁移纪律、四类状态，并把它挂到本目录既有的六个概念组上。
> **目标读者**：用户（拍板范围）、执行 owner team-architect、dev-implementer（实现）、dev-reviewer（评审）、product-architect（评审输入）、后续接任概念 owner 的维护者。
> **关联**：[`README.md`](README.md)（本目录索引与命名规则）、[`skill-tool-agent-capability.md`](skill-tool-agent-capability.md)（Tool/Agent 组，`editagent` 在此登记为 tool）、[`intent-decision-design.md`](intent-decision-design.md)（Decision 组，本文说明 `approvalRef` **为何不是** Decision）、[`concept-registry.md`](concept-registry.md)（准入与 owner）、[`../../design/0029-tool-registry.md`](../../design/0029-tool-registry.md)（工具注册表 schema）、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/t0097-foundation-schema-adr.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/t0097-foundation-schema-adr.md)（本概念的完整 ADR 提案）、[`../../../docs/research/agent-framework/editable-mvp-spec.md`](../../research/agent-framework/editable-mvp-spec.md) §5.3、[`../../../AGENTS.md`](../../../AGENTS.md) 不变量 L13。

---

## 1. 一句话定义

**Definition Store（定义存储）**：存放 agent 框架**可编辑定义**的唯一 declared 权威；`editagent` 是它唯一的写入路径，架构图与个人框架视图是它的**派生只读投影**。

```text
定义存储（唯一 declared 权威）  ──写──  editagent（唯一写入路径）
        │
        ├──派生──→ 架构图（团队视图）
        ├──派生──→ 个人框架视图
        └──派生──→ workspace.json / manifest / agent-bindings（投影文件）
```

**不是**：运行态状态（TurnState / WorkflowRunState）、不是事件流、不是记忆卡、不是派发日志、不是 Harness Contract。

---

## 2. 是什么 / 不是什么

| 问题 | 回答 | 依据 |
|---|---|---|
| 是 Tool 吗？ | **不是**。定义存储是**存储层**；`architecture.editagent` 才是 Tool（可调用、有 schema/副作用/审计）。 | D-221 / 0029 |
| 是 Capability 吗？ | **不是**。Capability 是对外可验收承诺，不是存储位。 | 0029 §4.1 |
| 是可编辑对象吗？ | **是**，但只有 **`WorkflowDefinition` / `PersonalFrameworkDefinition`** 可编辑；运行态实例与 Harness Contract **不可编辑**。 | 规格 A15 / A13 |
| 是唯一事实源吗？ | **是**，但仅限"agent 定义"这一域。工具目录仍属注册表、绑定批准仍属 Approval 记录、记忆卡仍是 markdown。 | §3 边界表 |
| 现在存在吗？ | **不存在（规划中）**。当前尚无 `team/agent-framework/definitions.json`。 | 规划状态 |

---

## 3. 边界：定义存储**不**拥有什么

单一定义存储最容易出的错是"什么都往里塞"。以下各项**明确不在**其管辖内：

| 事实 | 归属（不是定义存储） | 理由 |
|---|---|---|
| Tool 条目（id/kind/risk/hierarchy） | `team/tools.json`（注册表） | 工具是独立能力砖块，不属于某个 agent（D-221） |
| Tool 绑定批准（绑定时，D-230） | `Approval` 记录，`kind=tool-binding` | 两关不可合并（§5） |
| 记忆卡内容（P2） | `team/memory/*.md` | P2 不要求 idle、不入队、不强制 approvalRef；写卡 ≠ 改定义 |
| Harness 五状态 / 调度规则 | 程序固定 | 升级走 ADR+代码，**不通过 `editagent`**（规格 §2.6） |
| TurnState / WorkflowRunState | 运行态实例 | Definition ≠ State（规格 A12） |
| 派发日志、事件流、任务板 | 各自事实源 | 它们是**事实**，不是**定义** |
| 团队配额 `groupQuotas` | 宿主插件 config | 宿主配置不是 Chorus 定义 |
| 角色模板默认值 | `team/roles/manifest.json` | 模板是"默认值来源"，不是 per-agent 权威（D-228/R9） |
| 临时通信边 | 通信事件流（观察事实） | `editagent` 只编辑**通信设定**（永久边），不编辑观察到的事实 |

> **判据**：一个字段能进定义存储，当且仅当它满足 ① 是**声明**（declared）不是**观察**（runtime）② 有明确的 per-agent 或团队级所有者 ③ 有可回滚的版本语义。三条缺一不进。

---

## 4. 权威迁移纪律（本概念的核心，L13）

### 4.1 唯一 declared 权威原则

迁移完成后，**同一时刻、同一字段，只能有一个可写权威**。任何"两边都能写"的过渡态都是违规，不是"兼容期"。

### 4.2 迁移只允许的形态

| 形态 | 内容 | 本项目判定 |
|---|---|---|
| **形态 1** | 定义存储 → 生成/同步现有文件；现有文件降为**派生只读** | **采纳** |
| 形态 2 | 现有文件保持只读事实源，定义存储只存增量；**必须证明不会出现同一字段两处写** | 不采（无法自证） |

### 4.3 三段式（防双写窗口）

因为 `team/agent-bindings.json` **已经是**现行权威（D-233/R17），直接切换会开双写窗口，所以必须分三段：

```text
阶段 A  建权威、不切读   → apply 白名单为空（任何 apply 都 POLICY_DENIED）
阶段 B  切读 + 冻结旧写  → 旧写入入口返回 POLICY_DENIED 并留拒绝审计
阶段 C  撤销旧写路径     → 删除/归档旧写入口；禁止"定义缺失则回退旧文件"分支
```

### 4.4 `migratedFields` 白名单 = apply 边界的唯一机器表达

```text
canApply(path) := path ∈ migratedFields.fields AND phase 已开启
                  AND (要求 approvalRef ⇒ approval 有效)
                  else → POLICY_DENIED
```

- `POLICY_DENIED` 是**唯一**的"未迁移"拒绝码；不新增同义码（避免双语义）。
- 匹配**只允许 `*` 单段通配**，禁止正则/前缀模糊匹配（沿用 0029 R37 对"禁前缀派生"的纪律）。

### 4.5 权威冲突必须写入前置、不能只在展示层降级

```text
apply 前 preflight：definitions vs 派生投影 逐字段比较
  不一致 → SOURCE_CONFLICT（拒绝写入，带字段路径）
  投影缺失 → SOURCE_MISSING（unknown，不 fail-open）
```

---

## 5. 四类状态（诚实标记，沿用本目录 §4 口径）

| 标记 | 对"定义存储"的含义 | 证据要求 |
|---|---|---|
| **已实现** | `definitions.json` 存在，`editagent` 可写，投影由生成器产出 | 文件路径 + 真实写入/回滚产物；**当前不满足** |
| **仅文档约定** | 有 schema 与契约，但无运行时对象 | 本文 + ADR 提案 |
| **规划中** | 有提案，对象不存在 | 本文（当前状态） |
| **能力在宿主** | 由 DSH 提供（如 `spawn_teammate`），Chorus 不拥有 | 不得算 Chorus 定义能力 |

> 当前唯一正确写法：**规划中**。不得写"定义存储已建立"或"`editagent` 已可用"。

---

## 6. 与既有概念组的关系

| 概念 | 关系 |
|---|---|
| **Tool** | `architecture.editagent` 是本存储的唯一写入路径；Tool 属注册表，**不**因是写入路径而归属存储 |
| **Agent** | 存储按 `agent.id` 键控；`agentId` 稳定（D-300），`displayName` 可热改，历史按 id |
| **Decision** | 定义变更**不等于** Decision；`approvalRef` 指向 **Approval 记录**，不是 D-xxx（见 §7） |
| **Contract** | 定义存储 schema 本身是一份 Contract（归 team-architect，R1） |
| **Run / Session** | 定义变更按 P1 产生**新 generation**（同身份、新 session）；旧 WorkflowRun 钉旧定义版本 |
| **Audit** | 每次 apply/rollback 追加审计；不删除，只能 supersede（不变量 L10） |

### 6.1 `approvalRef` 不是 Decision（易错点）

| | Decision（D-xxx） | Approval（apr-xxx） |
|---|---|---|
| 粒度 | 治理级，可覆盖一批字段/多个 agent | 单次高风险变更（可带 `changeId`） |
| 可撤销 | 不可撤销，只能被 supersede | 有 `revoked` 状态 |
| 用途 | 用户/执行 owner 的**裁定** | 高风险字段变更的**前置批准记录** |

**若让 `approvalRef` 直接指 `D-xxx`**，则 `agent-bindings.json` 里已有的 `approvals[toolId].decisionRef="D-238"`（批量绑定批准）会与单次字段变更批准**共用同一字符串表达两种粒度**——这正是 0029 R21.2 修过的"两件事共用一个标识"缺陷。故新增最小 `Approval` 记录（`chorus/approval/v1`，append-only，`kind ∈ {tool-binding, field-change}`）。

---

## 7. 术语与禁用说法

| 不要这样说 | 应说 | 理由 |
|---|---|---|
| "定义存在 workspace.json 里" | 迁移后：存在 `definitions.json`；`workspace.json` 是**派生投影** | 会在切换后继续指向旧权威 |
| "manifest 就是 per-agent 定义" | manifest 是**角色模板**，per-agent 权威在定义存储 | D-228/R9 起 role 不再权威 |
| "approvalRef 就是 D-xxx" | `approvalRef` 指 **Approval 记录**；Decision 是另一粒度 | §6.1 |
| "暂时两边都能写（兼容期）" | 迁移阶段 A/B/C，每阶段**只有一个写者** | L13 禁止双语义；"兼容期"是本项目禁用词 |
| "未迁移字段也能先写着" | 未迁移 ⇒ `POLICY_DENIED` | 规格 §7.1 第 12 条 |
| "`editagent` 能改 harness 状态机" | harness 程序固定，走 ADR+代码 | 规格 A13 |

---

## 8. owner 与准入

| 项 | 值 |
|---|---|
| 概念语义 owner | **team-architect**（执行 owner / 架构 leader） |
| 事实源（实现后） | `team/agent-framework/definitions.json`（`chorus/agent-definitions/v1`） |
| 定义存储 schema owner | **team-architect**；评审 dev-reviewer + product-architect（advisory） |
| 视图字段 owner | **design-lead**（呈现）；team-architect（字段语义与权威） |
| Approval 记录 owner | **team-architect**；评审 dev-reviewer |
| 门禁 | **R1**，由执行 owner 亲跑（不变量 L2） |
| 准入状态 | 本概念已在 [`README.md`](README.md) §2 总表登记为**规划中**；机器化（`concepts.jsonl` + lint）属 P2 |

> 本概念**未注册进** `concept-registry.md` 的 20 条现行表——该表不在本任务写域。本文与 `README.md` 总表已登记；`concept-registry.md` 的补登为后续提案。

---

## 9. 开放问题

| # | 问题 | 本文口径 | 谁定 |
|---|---|---|---|
| Q1 | `migratedFields.revision` 是否进 R1 门禁？ | 建议**是**（它等价于权限边界变更） | 执行 owner |
| Q2 | 定义存储 CAS 用单文件 `revision` 还是 per-agent `generation` 双键？ | 建议**双键**（防并发丢更新 + P1 新代语义） | 执行 owner |
| Q3 | `agent-bindings.json` 降派生时其 audit/revisions 归档到哪？ | 建议进 `evidence/`，文件内留 `append-only-historical` 指针 | 执行 owner |
| Q4 | `editagent` 保持单工具 `riskLevel=high`，还是拆只读/写两个工具？ | 建议保持单工具（规格 §4.1"避免工具数量膨胀"） | **用户** |
| Q5 | `AGENTS.md` 是否写入"定义存储 = definitions.json"？ | **否**：AGENTS 是元契约，不写状态账本 | 用户（若坚持） |

---

## 10. 验收清单

- [ ] 本文给"定义存储"可判定的一句话定义，且明确标注 **规划中**（未实现）。
- [ ] 给出"是什么/不是什么"表与"不拥有什么"边界表，含判据（声明 vs 观察）。
- [ ] 给出唯一 declared 权威原则、允许的迁移形态（选形态 1）、三段式、`migratedFields` 白名单、`POLICY_DENIED` 唯一码、写入前置对账。
- [ ] 四类状态如实标注，未把规划写成现状。
- [ ] 与既有概念组的关系表，并显式说明 `approvalRef ≠ Decision` 及其缺陷来源。
- [ ] 术语禁用表覆盖"workspace.json 是权威""兼容期""两边都能写"三类误说。
- [ ] owner/门禁表齐备；明确指出本文件不改 `AGENTS.md`、不改产品代码、不创建存储文件。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-12-01 | 首版（team-architect，T-0097 / D-302 包 1）：新增 Definition Store 概念（规划中）；权威迁移三段式、`migratedFields` 白名单、`POLICY_DENIED`、四类状态、`approvalRef ≠ Decision`；只设计不实现。 |
