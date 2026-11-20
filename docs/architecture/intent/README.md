# Intent Contract 业务域（docs/architecture/intent/）

> **用途**：定义 Intent Contract 的**业务语义**——Contract / Revision / ContractEvent / Comment / Confirm / Reject / Projection 是什么、如何转换、谁有权做什么、审计与存储如何保证“事件是唯一事实源”；并明确该业务域由 **product-architect** 负责，不是前端设计或团队组织职责。
> **目标读者**：用户、Lead、design-lead、team-architect、dev-implementer、dev-reviewer、后续维护者；任何要改 Intent Confirm 业务规则或实现事件/状态/权限/存储的人。
> **关联文档**：[`domain-model.md`](domain-model.md)、[`event-schema-and-state-machine.md`](event-schema-and-state-machine.md)、[`permissions-audit-storage.md`](permissions-audit-storage.md)、[`open-questions.md`](open-questions.md)、[`implementation-gap.md`](implementation-gap.md)、UI 输入 [`../../design/brand/intent-alignment.md`](../../design/brand/intent-alignment.md)（v1.3，仅作 UI/交互输入）、原型 [`../../../artifacts/design/main-state-v06/index.html`](../../../artifacts/design/main-state-v06/index.html)、概念边界 [`../concepts/intent-decision-design.md`](../concepts/intent-decision-design.md)、[`../../chronicle/user-words.md`](../../chronicle/user-words.md)、[`../../../todo/decisions.md`](../../../todo/decisions.md)。
> **状态**：业务语义定义 v0（2026-11-20，product-architect，task-142）；**业务规则已定义，产品实现尚未开始**（现状见 [`implementation-gap.md`](implementation-gap.md)）。本文档是业务语义 owner 的规范；v1.3 设计文档中属于 UI/交互的部分仍归 design-lead，二者冲突时**业务语义以本目录为准**。

## 0. 一页结论：业务逻辑到底谁负责

用户指出重大角色错误：Intent Confirm 的 ContractEvent、契约状态机、评论治理、append-only 审计、幂等、权限、存储属于**业务逻辑**，之前被放在 design-lead 的前端设计域里是错的。本目录是纠正后的业务语义事实源。归属一句话：

| 角色 | 对 Intent Contract 的职责 | 不是什么 |
|---|---|---|
| **product-architect（本目录）** | 契约/版本/事件/评论/确认/拒绝/投影的**语义**、状态机、权限规则、审计与评论治理、幂等/并发/冲突、存储/保留/导出/重放、与任务/Design Lab 的业务绑定、业务验收标准 | 不画 UI、不做视觉、不定团队组织 |
| **design-lead** | **呈现与交互设计**：入口/面板/抽屉/badge/状态可视化、无障碍、视觉与交互规范、可点击原型 | **不定义状态机/事件类型/权限/审计语义**；不得新增业务状态或“设置 status” |
| **team-architect** | 团队组织/角色/写域/契约 owner 登记（C-xx）/上下文治理；把 product-architect 的写域与业务域登记进 `team/module-owners.md`、`../team/contract-owners.md` | 不定义 Intent Contract 业务语义 |
| **Lead** | 执行 Gate 0–5 门禁（未 confirmed 不派 dev）、派发、验收、升级用户 | 不解释/裁决业务语义、不手改状态、不代签 |
| **user** | **唯一** confirm/reject 权；对本文档 §待拍板 的业务问题最终拍板 | — |
| **dev-implementer / dev-reviewer** | 按本目录实现/独立评审 `src/intent`、daemon 路由、renderer 接线 | 实现不得自行改业务规则；规则不清提回 product-architect |

**判断口诀**：改的是“用户要确认什么、确认算不算数、谁能确认、历史能不能改、存在哪、怎么重放” → product-architect；改的是“它长什么样、点哪里、怎么动、怎么读屏” → design-lead；改的是“谁在团队里、写哪个目录、谁验收” → team-architect/Lead。

**为什么 v1.3 会放错**：v1.3 把 §6.5 事件溯源、§6.6 评论治理和 §2 RACI owner 写在前端品牌设计文档里，于是“设计文档 owner”被误读成“业务语义 owner”。纠正方式不是否定 v1.3 的用户拍板（§10.1 共 13 项是**用户**的裁决，继续有效），而是把业务语义迁到本目录，v1.3 退回 UI 输入与交互规范。

## 1. 职责

- 维护 Intent Contract 业务域的唯一语义定义：实体、状态机、事件、权限、审计、评论治理、存储/保留/导出/重放、与任务/Design Lab 的关联。
- 区分三层并分别标注：**MVP（P0）**、**P1**、**目标形态（P2）**；未实现能力必须写“规划”，不得写成现状。
- 对未定业务问题给出**方案选项 + 推荐 + 影响**，不替用户拍板（见 [`open-questions.md`](open-questions.md)）。
- 为后续实现任务提供可验收的业务规格（见 [`implementation-gap.md`](implementation-gap.md)）；实现完成后由 product-architect 做语义一致性评审（不是 dev-reviewer 的代码质量评审替代项）。

## 2. 边界

- **不是** UI/视觉规范：面板布局、badge 形态、动效、无障碍归 design-lead；本目录只规定 badge 的**数据来源**（projection 计数，不落库）与业务含义。
- **不是**团队组织模型：角色、写域、契约 owner 登记归 team-architect；本目录只声明“业务活动需要哪些角色权限”。
- **不是**通用 Decision 协议：运行时的 `Runtime Decision Request`（D-069、`/api/decisions`）与 Intent Confirm 是**两个不同对象**；本目录只在 [`domain-model.md`](domain-model.md) 说明边界，不接管 Decision 存储。
- **不是**原始用户原话档案：原话唯一档案在 `docs/chronicle/`；契约只引用 ID，不复制、不改写。
- **不是** Design Doc/ADR：方案论证在 `docs/design/`；契约是“用户确认的范围”，本目录定义其业务结构。
- **不是**任务板：任务与契约的绑定规则在本目录定义，任务板字段/CLI 由实现任务改。
- **不**修改 design-lead 的设计文档与原型、不修改 `src/`、不修改 `AGENTS.md`；发现跨域漂移只登记并交对应 owner/Lead（见 §6）。

## 3. 依赖

- **上游**：用户拍板（`docs/chronicle/` 原话 + 会话确认；v1.3 §10.1 的 13 项决定）、业务需求（`docs/requirements/`、`todo/plan.md`）、现有事件/存储基建（`.chorus/`、`src/daemon/`）。
- **实现依赖（现状）**：`.chorus/tasks/board.jsonl` 任务板、`src/tasks/board-lock`（跨进程锁）、`src/daemon/decisions/decision-store`（append-only + 幂等 + 405/403 语义的既有先例）、`src/daemon/http` 路由分发、`src/desktop/renderer` 壳。
- **下游消费者**：Lead 门禁、design-lead 的 UI 规范、dev-implementer 的实现任务、dev-reviewer 的业务一致性评审、后续 Design Lab/任务板门禁。

## 4. 设计取舍

1. **为什么独立成 `docs/architecture/intent/` 而不是继续放 brand/**：业务语义与视觉规范生命周期不同、owner 不同、读者不同；混放导致“设计 owner 被当成业务 owner”的角色错误（本次问题的根因）。
2. **为什么两层模型（Contract 容器 + Revision 版本）**：用户确认的是“某一版内容”，历史确认不能被新版本抹掉；只用一个可变 status 字段无法同时表达“当前版在审”和“历史版已确认”。
3. **为什么 append-only 事件是唯一事实源**：确认/拒绝是**有法律与审计意义**的用户行为，不能靠 Lead/成员记忆、聊天记录或可改字段；projection 可删可重建，事件不可改。
4. **为什么把“拒绝”做成 review.rejected 事件而不是一个状态字段**：拒绝既改状态又留理由，且只能由用户触发；事件化后 natural 幂等、可审计、不可被 Agent 手改。
5. **为什么评论分“审计层/可见层”**：审计不可改是硬约束；但 UI 不能让已解决/已撤回评论继续污染上下文，因此可见性由新事件派生（resolved/retracted/redacted），不破坏审计链。
6. **为什么不在 MVP 做硬删除/逐项确认/自动过期**：先验证“用户在 Chorus 内确认/评论/拒绝且可追溯”的最小闭环；提前堆控件/合规机制会让 MVP 失焦（与 v1.3 用户拍板一致）。
7. **为什么存储先本地文件**：与现有 `.chorus/*.jsonl` / task store 一致，零新依赖、可导出、可重放；数据库/服务化留到 P2，不改变事件语义。

## 5. 约束（硬规则）

1. **append-only**：`ContractEvent` 只追加，不修改、不删除；更正用新事件（评论用 resolve/retract/redact），禁止静默改历史。
2. **单一事实源**：契约状态、评论可见性、badge、审计视图一律由事件 projection 派生；不得以 Lead/成员记忆、聊天记录、可改 `status` 字段作为事实源。
3. **无设置 status 接口**：任何 API/UI/命令都不得“直接设 status”；状态只能由符合权限的事件驱动。
4. **用户唯一确认权**：`review.confirmed` / `review.rejected` 只能由 user actor 产生；Agent/owner 只能 `revision.*` / `comment.added`；协议层必须拒绝越权（403）。
5. **确认是整版原子确认**：一次确认绑定 `contract_id + revision_id + revision_version + revision_hash`；不得按字段局部确认。
6. **确认后不可改**：confirmed revision 内容不可变；语义变更必须开新 revision、给 diff、重新确认。
7. **拒绝=退回**：`review.rejected` 使该 revision 终局、契约回到 draft；重新提交必须开新 revision，不得复用被拒版本。
8. **评论不可编辑**：原评论正文不提供编辑接口；更正用新评论或 retract + 新评论。
9. **不硬删**：MVP 不物理删除评论/事件；合规场景用 redacted tombstone（P1，见 `permissions-audit-storage.md`）。
10. **状态词汇唯一**：用户可见契约状态只有 `draft / in-review / confirmed / superseded`；`blocked` 不是状态（见 `event-schema-and-state-machine.md` §3）。

## 索引

| 文件 | 内容 | 状态 |
|---|---|---|
| [`domain-model.md`](domain-model.md) | 实体定义与关系：Contract / Revision / ContractEvent / Comment / Confirm / Reject / Projection，与 Task / Design Lab / Chronicle / Decision 边界 | 定义 v0 |
| [`event-schema-and-state-machine.md`](event-schema-and-state-machine.md) | 事件 envelope/类型/载荷、契约与 revision 状态机、幂等/冲突/stale/seq/重放、错误码、建议 API 面 | 定义 v0 |
| [`permissions-audit-storage.md`](permissions-audit-storage.md) | principal 与权限矩阵、审计层/可见层、评论治理、存储布局、保留/导出/重放、与任务/Design Lab 的存储绑定 | 定义 v0 |
| [`open-questions.md`](open-questions.md) | 待用户拍板的 7 个业务问题（选项+推荐+影响）+ 已有拍板约束 + 建议内部默认 | 待用户拍板 |
| [`implementation-gap.md`](implementation-gap.md) | 与现有实现差距、可复用的先例、P0/P1 实现切片与验收标准 | 差距审计 + 规划 |

## 6. 与其他文档的已知漂移（只登记，不在本任务修改）

| 位置 | 漂移 | 应有 owner/动作 |
|---|---|---|
| [`../../design/brand/intent-alignment.md`](../../design/brand/intent-alignment.md) | §2 RACI/§6.5/§6.6 把业务语义放在品牌设计文档、owner 写 design-lead；v1.3 内部不一致：§3.1 仍有 `blocked` 状态与 `revision.superseded` 由 owner/agent 触发，但 §6.5 事件表无 blocked、且 Agent 手改状态与用户拍板 #11 冲突 | design-lead 改文档头部/§2/§6.5-6.6 指针，指向本目录；业务语义以本目录为准 |
| [`../concepts/intent-decision-design.md`](../concepts/intent-decision-design.md) | 仍写 v1.1、Intent Contract owner=design-lead、“设计-lead 的门禁规则” | team-architect 更新为 v1.3 + 业务 owner=product-architect |
| [`../concepts/concept-registry.md`](../concepts/concept-registry.md) | `concept/intent-contract` 行 owner=design-lead | team-architect 改为“业务=product-architect / UI=design-lead” |
| `team/module-owners.md`、`../team/contract-owners.md` | 无 `docs/architecture/intent/` 与 product 业务域登记（当前缺口） | Lead/team-architect 增补 carve-out 与 C-xx owner 行 |
| `AGENTS.md` §团队事实、`docs/architecture/README.md` 索引 | 未列出 product-architect / intent 业务域 | Lead（AGENTS）+ 本次已补 architecture 索引；团队事实由 Lead 更新 |
| [`../../design/brand/frontend-inventory.md`](../../design/brand/frontend-inventory.md) UI-46 | 仍以 design-lead 为业务 owner 口径 | 实现前由 design-lead 改为“UI 呈现 owner；业务语义 product-architect” |

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-20 | v0 | 首版（task-142）：业务域归属纠正、语义文件集与索引、边界与漂移登记 | product-architect |
