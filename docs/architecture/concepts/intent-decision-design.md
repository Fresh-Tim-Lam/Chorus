# Intent Contract / Decision / Design Doc（约束与裁决三概念）

> **状态**：定义 v0（2026-11-20，team-architect，task-140）；`已实现/仅文档/规划` 逐项标注。
> **用途**：把“事前意图确认（Intent Contract）”“事中/事后选择（Decision）”“方案论证（Design Doc）”分开；解决 Decision 同时指治理 D-xxx 与运行时决策请求、Intent Contract 未进索引、Design Doc 与 Spec 边界不清的问题。
> **目标读者**：用户、Lead、design-lead、todo-curator、dev-implementer、评审员。
> **关联**：[`README.md`](README.md)、[`concept-audit.md`](concept-audit.md) §2.6、[`../../design/brand/intent-alignment.md`](../../design/brand/intent-alignment.md)、[`../../../todo/decisions.md`](../../../todo/decisions.md)、[`../../../src/daemon/decisions/decision-store.ts`](../../../src/daemon/decisions/decision-store.ts)、[`../../design/README.md`](../../design/README.md)、[`../../../AGENTS.md`](../../../AGENTS.md) §0.5 L10。

## 0. 一句话区分

- **Intent Contract（意图契约）**：**实现前**，用户确认“要做什么/不做什么/验收是什么”；未确认不得实现（design-lead 的门禁规则，规划）。
- **Decision（决策）**：**事中/事后**做出的**选择与理由**；治理决策记 `D-xxx`，运行时决策请求走 `/api/decisions` 由用户拍板。
- **Design Doc（设计文档）**：**方案与论证**（为什么这样设计、备选、取舍）；是“设计”，不是“承诺”，也不是“拍板”。

> 时序：`Design Doc（方案）→ Intent Contract（用户确认范围）→ 实现 →（途中有选择）Decision`。Intention 是“事前约束”，Decision 是“过程中的裁决”，Design Doc 是“论证材料”。

## 1. Intent Contract（意图契约）

### 1.1 定义

> Intent Contract = 实现开始前，由**用户确认**的意图/范围/验收契约：把“用户到底要什么”固定为可检查的字段（含明确不做什么），确认后作为实现门禁；变更需 diff 重确认。

**是什么**：`docs/design/brand/intent-alignment.md` 定义的 v1.1 协议（设计-lead owner）：原话矩阵、目标/非目标、术语、歧义、颗粒度、状态机、验收、失败/空态、明确不做；用户确认后才允许实现；状态 `draft → in-review → confirmed / blocked → superseded`。
**不是什么**：不是 Decision（Intent 是“事前范围”，Decision 是“选择”）；不是 Design Doc（Intent 是确认契约，Design Doc 是方案论证）；不是 Spec（Spec 描述应当是什么，Intent 是用户确认的具体范围）；不是“用户原话”（原话在 chronicle，Intent 是结构化确认）。

### 1.2 字段与生命周期

| 字段（来自 intent-alignment.md §4） | 说明 |
|---|---|
| 原话矩阵 | 用户原话 ID/摘要/来源（指向 chronicle） |
| 目标 / 非目标 | 这次要/不要什么 |
| 术语 | 本次使用的概念（可指向本目录） |
| 歧义与确认 | 不确定项 + 用户回答 |
| 颗粒度 | 任务/UI 粒度 |
| 状态机 / 验收 | 可观察验收标准 |
| 失败/空态 | 异常路径 |
| 明确不做 | 防范围蔓延 |

```text
draft（起草，UI/状态=design-lead；架构/需求=task-specific owner）
  → in-review（用户/相关 owner 审阅）
  → confirmed（仅用户可确认，Agent 不得代签；版本+hash）
  → superseded（范围变更，diff 重确认后新版本）
  → blocked（用户拒绝/无法确认，禁止实现）
```

**owner**：UI/状态=design-lead；架构/需求=task-specific owner；**确认权**=仅用户。
**存储/审计**：当前是 Markdown 文档 + 用户会话确认（DSH）；Chorus 目标为专门 Intent Confirm UI（UI-46，**规划**）；确认记录建议 append-only（contract id/version/hash/diff/user/at/decision），与任务/原型绑定（**规划**）。

### 1.3 现状

| 项 | 状态 | 证据 |
|---|---|---|
| Intent Contract 协议 v1.1 | **仅文档约定** | `docs/design/brand/intent-alignment.md`（状态：规划能力） |
| 实现门禁（未 confirmed 不派 dev） | **规划（规则已拍板）** | 同上 §10；`docs/design/brand/frontend-inventory.md` §“Intent Contract 门禁”=规划 |
| 用户确认方式 | **当前 DSH 会话确认**（人工） | 同上 §3 |
| Chorus Intent Confirm UI（UI-46） | **规划** | 同上 §6.4；`frontend-inventory.md` UI-46 |
| 确认记录 append-only 存储 | **规划** | 同上 §6 待答问题 3 |

## 2. Decision（决策）

### 2.1 定义

> Decision = 一次**选择/裁决**及其理由与证据；分为**治理决策**（记录在决策索引，人/Lead 做）与**运行时决策请求**（系统对象，用户在 UI/API 拍板）。

**是什么**（三种，必须限定）：

| 限定名 | 定义 | 载体 | 状态 |
|---|---|---|---|
| `Governance Decision`（治理决策） | 人/Lead 对需求、方案、发布、风险的裁决；含日期/理由/状态/证据 | `todo/decisions.md`（D-xxx，append-only 索引） | **已实现（人工维护）** |
| `Runtime Decision Request`（运行时决策请求） | 系统内的待拍板对象：options/推荐/风险/证据，用户 approve/reject/choose/request_changes；agent 不能 resolve | `.chorus/decisions.jsonl` + `/api/decisions` + Decisions 屏 | **已实现（首版，D-069）** |
| `Commit Decision Trailer` | 提交内的 `Decision:` + `Why:`（不变量 L10） | git commit message | **已实现（约定）** |

**不是什么**：不是 Design Doc（文档是论证，Decision 是结论）；不是 Intent Contract（事前 vs 事中/事后）；不是“计划”（计划是 Work Item）；不是“默认动作”（`defaultAction` 只审计，不自动拍板）。

### 2.2 生命周期

**治理决策**：`proposed（候选）→ decided（生效）→ superseded（被新决策取代）`；索引不删旧行（`todo/decisions.md` 记录被推翻）。
**运行时决策请求**：`pending → resolved（approve/reject/choose/request_changes）| cancelled | expired`；`expiresAt` 到期只展示 expired，不自动拍板；`revision` 递增；幂等键防重复。

| 字段（运行时） | 说明 |
|---|---|
| id / idempotencyKey | 唯一/幂等 |
| status | pending/resolved/cancelled/expired（**不是** approved/rejected；结果在 resolution.action） |
| options / recommended / risk / evidence | 供用户拍板 |
| requestedBy | 哪个 command/agent 请求 |
| resolution | {action, note, by, at} |
| expiresAt / defaultAction | 过期展示；defaultAction 仅审计 |

**owner**：治理决策=todo-curator 起草 + Lead 定稿；运行时决策=请求方 agent（create/wait）+ 用户（resolve）+ daemon（存储/路由）。
**存储/审计**：`todo/decisions.md`（入库，索引）；`.chorus/decisions.jsonl`（append-only，last-write-wins，锁内追加，重启恢复）；UI 只读呈现。**Agent 不能 resolve**（HTTP 层 403），不得伪造批准。

### 2.3 现状

| 项 | 状态 | 证据 |
|---|---|---|
| 治理决策索引 D-001…D-106+ | **已实现（人工）** | `todo/decisions.md` |
| 运行时决策存储/API/UI | **已实现（首版）** | `.chorus/decisions.jsonl`（首次创建）、`src/daemon/decisions/decision-store.ts`、`src/daemon/http/decision-routes.ts`、D-069 |
| agent 侧 decision client | **已实现**（create/list/get/wait/cancel，不 resolve） | `src/runtime/decision/decision-client.ts` |
| 决策与 Intent Contract 的绑定 | **规划** | `intent-alignment.md` §6 待答问题 |

## 3. Design Doc（设计文档）

### 3.1 定义

> Design Doc = 说明**方案与论证**的文档：问题、背景、备选方案、取舍、边界、失败模式、验收；用于评审与追溯，不自动产生约束（除非其结论被 Decision/Contract 采纳）。

**是什么**：`docs/design/00NN-*.md`（ADR/提案，如 0001–0022）；`docs/design/brand/**`（前端/品牌设计规范与提案）；`docs/reference/architecture.md`（架构草案）。
**不是什么**：不是 Spec（Spec 是规范性描述；Design Doc 是方案论证）；不是 Decision（Decision 是选定的结论；Design Doc 可以只是提案）；不是 Intent Contract（Intent 是用户确认的具体范围）；不是计划（计划是 Work Item/plan.md）；不是“已实现证明”。

### 3.2 生命周期

```text
proposal（提案，待评审） → accepted/adopted（生效，作为实现依据） → superseded（被新设计取代） / withdrawn（撤回）
```

- 状态写在文件头部（`> **状态**：提议/生效/撤回/被取代`）；**没有状态的 Design Doc 视为提案**（不得当现状）；
- 设计文档与实现冲突：以实现/事实源为准，但必须修文档或登记漂移（不变量 L10 的精神）；
- **owner**：各设计域 owner（如 0018–0021=slow-leader；brand 设计=design-lead；架构草案=Lead）；评审按风险级；
- **存储/审计**：`docs/design/` 入库；`docs/design/README.md` 索引；文档头部三要素（用途/读者/关联）。

### 3.3 现状

| 项 | 状态 | 证据 |
|---|---|---|
| Design Doc 目录与索引 | **已实现** | `docs/design/README.md`（0001–0022） |
| ADR 式决策记录 | **部分实现**（0002/0004 等，未统一 ADR 模板） | `docs/design/0002-output-form-spike-first.md`、`0004-cluster-native-orchestrator.md` |
| 设计文档机器校验（状态/索引/一致性） | **规划**（仅人工/索引检查） | `docs/design/README.md`；`scripts/check-layout.mjs` 不覆盖 design 子目录状态 |
| 设计文档与 Intent Contract 绑定 | **规划** | `intent-alignment.md` §6 |

## 4. 三者关系（时序与判定）

```text
Design Doc（方案/论证）
   └─ 若涉及用户可见范围/UI/状态 → Intent Contract（用户确认；未确认不实现）
        └─ Task/实现
             └─ 途中遇到选择/风险 → Runtime Decision Request（用户拍板）或 Governance Decision（Lead/人裁决）
                  └─ 结论回写 Design Doc / 决策索引；若改变范围 → Intent Contract diff 重确认
```

| 判定问题 | Intent Contract | Decision | Design Doc |
|---|---|---|---|
| 发生在实现前？ | 是 | 可前可后 | 前（方案阶段） |
| 谁拍板/确认？ | **用户**（必须） | 用户（运行时）/ Lead+人（治理） | 作者+评审（采纳） |
| 是否阻断实现？ | **是**（未 confirmed 不实现，规则已拍板/未机器化） | 可阻断（pending decision） | 否（提案可并行） |
| 有无版本/hash | 是（版本+hash） | 治理：D 编号；运行时：revision | 文档版本/变更记录 |
| 事实源 | `intent-alignment.md` + 确认记录（规划） | `todo/decisions.md` / `.chorus/decisions.jsonl` | `docs/design/00NN-*.md` |
| 能否替代彼此 | 否 | 否 | 否 |

## 5. 现状与证据（汇总）

| 概念 | 状态 | 证据 |
|---|---|---|
| Intent Contract | **仅文档约定 + 门禁规划** | `docs/design/brand/intent-alignment.md`（v1.1，明确“规划，未机器强制”） |
| Governance Decision | **已实现（人工）** | `todo/decisions.md`（D-001…D-106+） |
| Runtime Decision Request | **已实现（首版）** | `src/daemon/decisions/decision-store.ts`；`src/daemon/http/decision-routes.ts`；D-069 |
| Design Doc | **已实现（文档级）** | `docs/design/README.md`；0012–0022 等 |
| 三者的机器绑定/门禁 | **规划** | 无实现；本目录只给定义与判定 |

## 6. 争议/待裁决

| # | 问题 | 建议 |
|---|---|---|
| Q1 | Intent Contract 是否进 `docs/` 主索引与 glossary？ | 是；Lead/todo-curator 登记，否则读者找不到（当前只在 brand 目录） |
| Q2 | “Decision”默认指治理还是运行时？ | 默认写全 `Governance Decision`/`Runtime Decision Request`；禁止裸词 |
| Q3 | 治理决策与运行时决策是否要统一编号？ | 不统一；D-xxx 与 decision-id 各自命名空间，互相 `refs` |
| Q4 | Design Doc 是否要模板/状态机器检查？ | 建议 `check-docs` 检查头部状态/索引（规划），不强制内容 |
| Q5 | Intent Contract 门禁何时进任务板？ | 等 task schema 支持 `intent_contract` 引用（D28/Chorus 任务板；规划） |
| Q6 | 用户拍板的 Decision 是否要回写 Design Doc？ | 重要决策要回写/链接；不要求每份文档全量同步 |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-20 | 首版（task-140）：Intent Contract/Decision（治理/运行时/提交 trailer）/Design Doc 定义、生命周期、时序关系、现状与争议。 |
