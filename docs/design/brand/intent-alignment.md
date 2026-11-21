# Intent Alignment Protocol v1.4（task-135/136/139/141/152）

> **用途**：解决团队“意图分析/颗粒度对齐差、Markdown 表达不了复杂设计”的问题。任何实现前先产出 **Intent Contract（意图契约）**，用原话矩阵、目标/非目标、术语、歧义、颗粒度、状态机、验收、失败/空态和明确不做把“用户到底要什么”固定下来；用户确认后才允许实现。复杂/空间/多状态设计默认生成**可点击 HTML prototype** 讨论，而不是继续堆 Markdown。本文同时登记 **Design Lab / Intent Contract / Chorus Intent Confirm UI 为 Chorus 后续能力**（规划中，非当前已实现）。
> **目标读者**：用户（最终拍板/L6）、Lead（派发/门禁/验收，不做语义解释）、design-lead（UI/状态契约 + 控件状态机 owner）、task-specific owner（架构/需求按领域动态指定）、slow-leader（低频架构/需求顾问/评审，不做默认 owner）、dev-implementer（实现）、visual-designer（视觉资产）、dev-reviewer（独立评审）。
> **关联文档**：[`frontend-main-state.md`](frontend-main-state.md)（MainState v0.9 Activity/Sidebar + Page 状态机）、[`frontend-inventory.md`](frontend-inventory.md)（能力登记）、[`README.md`](README.md)（索引）、[`../../../AGENTS.md`](../../../AGENTS.md)（L6/L10/L12）、[`../../../docs/conventions/review-protocol.md`](../../../docs/conventions/review-protocol.md)（评审）、[`../../../artifacts/design/main-state-v09/index.html`](../../../artifacts/design/main-state-v09/index.html)（v0.9 可点击原型）。
> **状态**：**v1.4 设计规范（2026-11-21，task-152）**；只写 `docs/design/brand/` 与 `artifacts/design/`，不改 src/资产、不 commit；**新增 §6.7 原型行为一致性机制：手写 HTML 只做视觉/布局讨论，行为验收必须在真实 app/同一 state 模型回放；原型 README 必须列与 app 差异**；Intent Confirm 业务仍归 product-architect。


## 0. 一页结论

- **实现前必须有 Intent Contract**；没有用户确认的契约，不做实现（Lead 不派 dev task，dev 不写代码）。
- **门禁范围（已拍板）**：UI/交互/状态/空间/验收相关变更必须有 confirmed Intent Contract；纯文案/样式微调可轻量记录、不阻断，但不得借轻量通道改语义。
- **HTML prototype（已拍板）**：多状态/空间/分屏/响应式/时序设计**强制**生成可点击 HTML prototype；简单单状态可用 Markdown/线框。
- **确认形式（已拍板）**：当前 DSH 过渡环境 Gate 2 = 会话明确确认 + 契约版本/hash + 原话记录；**Chorus 产品目标必须有专门的 Intent Confirm UI**（用户原话：“当前dsh内部确认事件只能对话下替，chorus内确认事件应该有专门的前端交互”）。**MVP 只有“确认”“评论”两个动作**；仅用户本人可确认，Agent 只能 draft/评论；append-only + 版本/hash；整版原子确认；入口在最左 Activity 栏。**评论中可记录意见，用户也可“完全拒绝”；契约回 draft 必须由 append-only 用户交互事件驱动，不得经 Agent/Lead**。Chorus UI 为**规划能力**，原型只放入口/状态占位，不冒充已实现。
- **事实源（已拍板）**：契约状态/确认/拒绝/评论治理一律以 **append-only 事件日志**为规范化事实源，状态由 projection 派生；**不得以 Lead/成员记忆、聊天记录或可改状态字段作为事实源**。
- 契约必须包含：**原话矩阵 / 目标 / 非目标 / 术语 / 歧义待拍板 / 颗粒度 / 状态机 / 验收 / 失败空态 / 明确不做**。
- **用户确认门**：`draft → in-review → confirmed`；确认绑定契约版本+hash；语义变更必须 **diff 复核并重新确认**。
- **表达分级**：简单文案/单状态用 Markdown；空间、布局、多状态、交互、分屏、时序等复杂设计**默认生成可点击 HTML prototype**，用真实点击讨论，而不是让用户读长文想象。
- **Owner（已拍板）**：UI/状态契约 = design-lead（控件状态机 owner）；架构/需求契约 = **按任务领域动态指定的 task-specific owner**（优先该领域 owner；必要时 Lead 可 spawn fresh requirements/architecture 分析成员或子代理）；一个 owner 同时只接 1–2 个契约；slow-leader 只做低频顾问/评审，不做默认 owner；Lead 只门禁/派发/验收，不解释/裁决语义。
- **L6 不可替代**：契约确认是“意图对齐”，不是 L6 收货；L6 仍在真实构建上由用户点检；prototype 用于讨论/预验收，不替代真实 L6。
- **原型规则**：自包含、假数据、可点击、明确标注非真实数据；原型是讨论资产，不是生产代码，不允许 API/真实写操作。
- **Chorus 后续能力**：Intent Contract 门禁、Intent Confirm UI、Design Lab（原型/版本/评审/回放）为规划；当前只有本规范与含 Confirm 演示区的 MainState 原型。

## 1. 为什么需要它（失败模式）

| 失败模式 | 典型表现 | 协议干预 |
|---|---|---|
| 原话丢失/二手转述 | “用户说大概要分屏”，实现后才发现要“两个独立页面” | 原话矩阵逐字+来源+时间；禁止只写总结 |
| 意图与方案混写 | Markdown 里直接写实现细节，用户无法判断是否符合意图 | 目标/非目标/状态机/验收分层；方案另列 |
| 颗粒度错位 | 设计给概念图，dev 需要状态表；或设计过度到像素 | 契约声明颗粒度+交付物级别 |
| 术语漂移 | “页面/分区/页签/region/page”混用 | 术语表+禁止同义词；状态机字段同名 |
| Markdown 表达不了空间/交互 | 用户读文字无法想象分屏/替换/窄窗 | 复杂设计默认 HTML prototype |
| 变更不重确认 | 实现中改语义，用户没同意 | 契约版本+diff+用户重确认门 |
| 失败/空态漏设计 | 只画成功态，加载/空/错误/窄窗无定义 | 契约强制失败/空态/窄窗清单 |
| 状态各自维护 | 每个视图自管 open/active，互相覆盖 | design-lead 状态机 owner；契约包含状态表/不变量 |

## 2. 角色与权限（RACI）

| 活动 | 用户 | Lead | design-lead | task-specific owner | slow-leader | dev | reviewer |
|---|---|---|---|---|---|---|---|
| 原话捕获/时间戳 | A | R | C | C | C | I | I |
| Intent Contract 起草（UI/状态） | C | A | **R** | I | C | I | C |
| 架构/需求意图分析 | C | A | C | **R（按领域动态）** | C（顾问） | I | C |
| 用户确认门 | **A** | R | C | C | I | I | I |
| 状态机定义/变更 | **A**（确认） | C | **R** | I | C | I | C |
| 实现 | I | A | C | C | I | **R** | I |
| 独立评审 | I | A | C | C | C（架构/需求评审） | C | **R** |
| L6 点检 | **R/A** | C | C | C | I | I | I |

- **A=最终拍板/负责，R=执行，C=被咨询，I=知会。**
- **Owner 已拍板**：UI/状态契约 = **design-lead**（控件状态机 owner）；架构/需求契约 = **task-specific owner**（按任务领域动态指定；优先该领域 owner；需要时 Lead 可 spawn fresh requirements/architecture 分析成员/子代理）；**slow-leader 不做默认 owner**，只做低频顾问/评审。
- **Lead 不解释/裁决 UI/状态机/架构语义**：Lead 只检查契约是否存在、版本是否 confirmed、owner 是否明确、派发/验收；语义分歧升级 owner/design-lead/slow-leader + 用户。
- **design-lead 是控件状态机 owner**；契约中状态机/触发/不变量由 design-lead 维护，Lead/其他成员不得口头改。
- **slow-leader** 负责低频架构/需求顾问与评审，不做默认 owner；与 design-lead/领域 owner 冲突时以用户拍板为准。
- **L6** 始终是用户对真实构建的点检；任何 Agent 不得代签。
- **确认权**：只有用户能确认/拒绝 Intent Contract；Agent 不得代签。当前 DSH 用会话确认，Chorus 目标用专门的前端 Intent Confirm UI（§6.4，规划）。

### 2.1 Owner 与上下文治理（task-136 修正）

**原则**：契约 owner 按“领域匹配 + 上下文容量”动态指定，不设一个包揽所有架构/需求契约的固定 owner；避免任何成员因长期累积契约而上下文撑爆。

| 契约类型 | Owner | 规则 |
|---|---|---|
| UI/状态/交互/空间 | **design-lead** | 控件状态机 owner；同时最多 1–2 个契约；复杂状态机建议只接 1 个 |
| 架构/需求 | **task-specific owner** | 优先该领域 owner；领域无 owner 时 Lead 可提名 / spawn fresh requirements 或 architecture 分析成员/子代理；owner 可因容量/利益冲突拒绝 |
| 跨域/综合 | **Lead 指定主 owner + 被咨询 owner** | 主 owner 对契约完整性负责；不得让一个 owner 同时吞下所有领域 |
| 低频顾问/评审 | **slow-leader** | 不做默认 owner；做架构/需求评审、跨契约基线/教训；不替代 owner 签契约 |

- **1–2 契约上限**：一个 owner 同时最多 2 个 active 契约；复杂状态机/跨域契约建议 1 个。达到上限时 Lead 排队、拆分或 spawn fresh owner，不得硬塞。
- **Owner 选择记录**：任务必须记录 `contract_owner`、`owner_domain`、`backup_owner`；Lead 派单前确认没有冲突/超限；owner 变更需写交接。
- **上下文预算**：owner 只加载契约、原话矩阵、相关状态机/原型/验收与必要源码；不要求读完整聊天/全部历史；新 owner 用交接包，不靠“重读所有东西”。
- **交接包**：契约路径/version/hash、原话与未决歧义、目标/非目标/术语/明确不做、状态机/原型、验收/失败空态、已决/未决、下一步、已读来源；新 owner 确认后才继续。
- **连续性**：同一领域优先连续 owner；backup owner 在主 owner 不可用时接管；slow-leader 维护跨契约架构基线/教训，弥补动态 owner 的记忆断点。
- **退出/冲突**：owner 退役/超限必须交接，Lead 不关闭任务直到新 owner 确认；owner 与 reviewer/其他 owner 冲突 → 先按契约证据对齐；仍不一致 → 用户拍板；Lead 只组织和记录，不裁决语义。
- **Lead 边界**：Lead 可以提名/更换 owner、控制容量、停线、验收证据；**不得替 owner 写契约、解释语义或代签**。

## 3. 硬门禁（Hard Gates）

```text
Gate 0  原话/背景捕获（todo/requests 或当轮原话）
   ↓
Gate 1  Intent Contract draft（UI/状态=design-lead；架构/需求=task-specific owner）
   ↓
Gate 2  用户确认（DSH：会话明确确认+版本/hash；Chorus 目标：专用 Intent Confirm UI）
   ↓
Gate 3  Lead 建实现任务（任务引用 contract path/version/hash）
   ↓
Gate 4  实现中变更：diff → 用户重确认 → 才继续
   ↓
Gate 5  真实构建 L6（用户点检）
```

- **Gate 2 前禁止实现**：Lead 不派 dev 任务；dev 不写产品代码；visual 不做最终资产（探索草图必须标未确认）。
- **Gate 2 分环境（已拍板）**：

| 环境 | 确认通道 | 记录 | 状态 |
|---|---|---|---|
| **当前 DSH 过渡** | 会话中用户明确“确认/按这个做” | `confirmed_at`、`contract_version`、`contract_sha256`、确认原话、确认人=用户 | **当前可用** |
| **Chorus 产品目标（MVP）** | 最左 Activity 栏入口 → Intent Contract 面板；用户动作只有 **确认 / 评论**（不做逐项勾选） | append-only 事件：contract id/version/hash、confirmed_by=用户、confirmed_at、comment events；版本/hash 绑定；整版原子确认 | **规划**；原型只做入口/状态/交互占位，不冒充实现 |
| **Chorus 目标形态（后续）** | 更丰富的 diff/拒绝/blocked/逐项 review 等 | 同上 + diff/decision 事件 | **规划（MVP 之后）** |

- **Chorus 目标原话（用户）**：“当前dsh内部确认事件只能对话下替，chorus内确认事件应该有专门的前端交互。” 因此协议把“Chorus Intent Confirm UI”列为必备后续能力；在它实现前，DSH 过渡仍用会话确认。
- **Gate 2 确认物**：契约状态 `confirmed`，记录 `confirmation_channel`、`confirmed_at`、`contract_version`、`contract_sha256`、`confirmed_by`、确认原话/事件 id；用户未明确确认 = 未确认。
- **Gate 4 变更**：任何语义字段（目标/非目标/术语/状态机/颗粒度/验收/失败空态/明确不做）变化 → 新版本 + diff 表 + 用户重确认；**纯错别字/格式/文案微调且无语义变化** 记轻量记录，不阻断，但不得借此改语义。
- **Gate 5**：L6 不因 Gate 2 通过而豁免；契约确认 ≠ 验收通过。

### 3.1 状态机

```text
draft ──submit──▶ in-review ──user confirms──▶ confirmed
  ▲                    │                          │
  │                    └──needs changes──▶ draft   │
  │                                               └──semantic change──▶ draft(new rev) + diff + reconfirm
confirmed ──superseded by new contract──▶ superseded
confirmed ──blocked by unresolved ambiguity──▶ blocked
```

- `blocked` 必须有具体未决问题+推荐默认；未决问题不能进入 confirmed。
- `superseded` 保留旧版本，不得删除；实现任务必须引用当前 confirmed 版本。
- 契约与实现版本不一致 → Lead 停止验收/返工。

## 4. Intent Contract 必填字段

> 模板见 §8；以下字段缺一不可。字段值必须可核验，不得写“尽量/大概/看情况”作为最终值。

| # | 字段 | 必填内容 | 失败条件 |
|---|---|---|---|
| 1 | 原话矩阵 | 逐字原话、说话人、时间/来源、上下文、意图推断、置信度、未决 | 只有二手总结；无时间/来源 |
| 2 | 目标 | 用户可观察结果；≤3 条主目标；成功标准 | 把实现方案当目标 |
| 3 | 非目标 | 明确不追求的结果；防 scope creep | 只写目标不写非目标 |
| 4 | 术语 | 中英词、定义、禁用同义词、状态机字段名 | 页面/分区/页签混用 |
| 5 | 歧义待拍板 | 每个歧义：选项/推荐默认/影响；用户拍板 | 隐藏假设；把推荐当拍板 |
| 6 | 颗粒度 | 概念/线框/状态机/可点击原型/像素/代码；交付物与排除项 | 未声明级别，dev 自行猜 |
| 7 | 状态机 | 状态、事件、转换、不变量、owner；复杂交互必须完整 | 只画 happy path；无 owner |
| 8 | 验收 | 场景+预期+证据；含 L6；回归场景 | 无验收/仅“完成” |
| 9 | 失败/空态 | 加载/空/错误/窄窗/无权限/数据缺失 | 只设计成功态 |
| 10 | 明确不做 | 一行条列，用户可见 | 用“暂不做”含糊带过 |
| 11 | 变更/版本 | version、hash、diff、重确认记录 | 改语义不重确认 |
| 12 | 原型（如需） | 路径、假数据声明、覆盖点、非目标；复杂设计必须有 | 原型当生产代码/隐藏假数据；该有却没有 |
| 13 | **确认记录** | `confirmation_channel`（DSH 会话 / Chorus UI）、confirmed_at、confirmed_by、version、hash、确认原话/事件 id | 无版本/hash；Agent 代签；用聊天替代 Chorus 确认 UI |

### 4.1 原话矩阵格式

| 时间/来源 | 说话人 | 逐字原话 | 上下文 | 意图推断 | 置信度 | 未决 |
|---|---|---|---|---|---|---|
| 2026-11-20 13:xx / 当轮消息 | 用户 | “……”（原文，不改写） | 讨论什么 | 推断什么 | high/med/low | 对应歧义 # |

- **禁止**把 Agent 的总结放进“原话”列；总结放“意图推断”。
- 原话矩阵只追加/标注来源；不得事后润色成“用户说”。
- **门禁范围（已拍板）**：UI/交互/状态/空间/验收相关变更必须 confirmed；纯文案/样式微调可轻量记录、不阻断，但不得借轻量通道改语义。
- **确认记录（DSH/Chorus）**：DSH 记会话确认原话+contract version/hash；Chorus 目标记 Intent Confirm UI 的事件/版本/hash/diff，不靠聊天记录回溯。

## 5. 颗粒度分级与“什么情况生成什么”

| 颗粒度 | 适用 | 交付物 | 是否默认 HTML prototype |
|---|---|---|---|
| G0 意图 | 目标/边界/术语/风险 | Intent Contract（Markdown） | 否 |
| G1 结构 | IA/页面关系/流程 | 状态机/线框/表格 | 若空间关系复杂则是 |
| G2 交互 | 状态转换/触发/分屏/冷却/恢复 | 状态表+转换图+HTML prototype | **是** |
| G3 视觉 | 布局/层级/密度/响应式/动画 | 高保真 HTML/CSS 原型/视觉稿 | **是** |
| G4 实现 | 组件 API/测试/状态管理 | 设计契约+任务拆分 | 原型作为参考，不替代实现 |

### 5.1 决策矩阵：什么情况生成什么

| 情况 | 默认产出 | 理由 |
|---|---|---|
| 文案/措辞/单屏静态说明 | Markdown | 无需交互 |
| 单一状态/简单表单 | 线框 + 简短状态表 | HTML 可省略，除非布局争议 |
| 多状态、触发、冷却、恢复、分屏 | **状态机 + 可点击 HTML prototype** | 文字无法验证时序/状态 |
| 空间布局/分栏/响应式/窄窗 | **HTML prototype（多尺寸）** | 需要真实宽度/折行/滚动 |
| 图形/关系/架构图/节点 popover | **HTML/SVG prototype** | 关系与命中区域需点 |
| 动画/过渡/loading/骨架 | **HTML prototype（可暂停/标注）** | 时序不可用文字证明 |
| API/数据/协议为主 | 契约 + sequence/schema/错误表 | HTML 不是主证据 |
| 高风险/不可逆/跨团队 | 契约 + prototype + 评审/用户确认 | 先对齐再实现 |
| 已确认契约的语义变更 | diff + 受影响 prototype + 重确认 | 防止实现漂移 |
| 纯内部重构 | 技术设计/ADR，非本协议主路径 | 不改变用户意图 |

- **已拍板强制规则**：多状态/空间/分屏/响应式/时序设计**必须有可点击 HTML prototype**；缺 prototype 不得进入实现。简单单状态可用 Markdown/线框。
- **默认规则**：只要设计包含“状态/触发/空间/时序/分屏/响应式/复杂层级”，就生成可点击 HTML prototype；Markdown 只做契约与索引，不用来让用户“想象”。
- prototype 不是规格：契约是规格；prototype 是讨论/验证装置。冲突时以 confirmed contract 为准，prototype 更新后重新确认。

## 6. 可点击 HTML prototype 规范

### 6.1 输出与边界

- 目录：`artifacts/design/<slug>/index.html` + `README.md`；自包含（inline CSS/JS，无外部依赖/URL）。
- **必须标注**：`FAKE DATA / DESIGN PROTOTYPE`；不得接真实 API、不得写真实文件/命令、不得伪装成已完成产品。
- 交互：可点击、可重置、可切换关键状态/窄窗；提供状态/事件日志或 inspector，便于讨论。
- 可访问性：键盘可操作、aria-label/role、焦点可见；不依赖颜色单一表达。
- 性能：单文件可打开；无构建；不引入 npm。
- 不进入 `src/`；不被生产代码 import；不替代测试/验收。

### 6.2 原型覆盖清单

- Empty/Single/Dual；页面类型与同类型 tabs；源页面不替换；目标页冷却/保存/退出/替换；关闭；窄窗；场景恢复。
- 关键失败/空态：加载、空数据、错误、窄窗 no-op、无权限/数据缺失（可模拟）。
- 原型 README 列出：覆盖点、不覆盖点、假数据、如何操作、与契约版本对应。

### 6.3 与状态机 owner / L6 的关系

- design-lead 是控件状态机 owner；prototype 必须实现契约中的状态机，不得改变状态/触发/不变量。
- 若 prototype 暴露契约没写清的歧义 → 回到契约加“歧义待拍板”，用户拍板后再改 prototype；**不得用 prototype 事实替代契约**。
- prototype 用于用户讨论/预演，不替代 L6；L6 仍看真实构建。
- UI-45 指本协议下 MainState v0.6 的示例 prototype；未来 Design Lab 负责原型库/版本/评审/回放。

### 6.4 Chorus Intent Confirm UI（MVP 已拍板，目标形态后续）

**目标**：用户原话“当前dsh内部确认事件只能对话下替，chorus内确认事件应该有专门的前端交互”。Chorus 内必须提供专门的前端确认交互；**MVP 先做最小闭环，不把完整 review 表单一次做完**。

#### 6.4.1 MVP（task-139 已拍板）

| 项 | MVP 决定 |
|---|---|
| 用户动作 | **只有“确认”“评论”两个按钮**；不做逐项勾选、不做“要求修改/blocked”按钮 |
| 确认人 | **仅用户本人**；Agent 只能 draft/评论，不能点确认/代签 |
| 记录 | **append-only** 事件；绑定 contract id/version/hash；确认事件含 `confirmed_by=用户`、`confirmed_at` |
| 确认语义 | **整版原子确认**：确认当前版本整体，不能只确认部分字段；语义变更 → 回 draft + 新版本 + 重确认 |
| 入口 | **最左 Activity 栏**的 Intent Contract 入口（图标/状态 badge）；点开面板确认/评论 |
| 状态 | `draft → in-review → confirmed`；Agent 提交审核（draft→in-review）不是用户按钮，由 Agent/流程完成；语义变更回 draft |
| 面板内容 | 契约标题/版本/hash/owner/status、原话/目标/非目标/歧义/明确不做摘要、评论列表；**不要求逐项勾选** |
| 评论 | 用户与 Agent 都可评论；append-only；MVP 不做编辑/删除；**普通评论不改状态；“完全拒绝”作为评论内的显式选项，产生 `review.rejected` 并由用户事件直接回 draft** |
| 原型 | 顶栏 **“确认”“评论”** + 左侧栏入口；FAKE，占位演示，不接后端/不写真实事件 |

**MVP 最小交互**：
```text
最左 Activity 栏 [Intent Contract · badge] → 打开面板（不覆盖主区）
面板：契约摘要 + 评论列表
用户：[确认]（仅 in-review 可用） / [评论]（打开评论输入）
确认：整版原子确认 → confirmed + append-only event(version/hash/user/time)
语义变更：owner 出新版本 → 回 draft → 重新确认
```

- **确认前可见**：版本/hash/owner/status、原话摘要、目标/非目标/明确不做、歧义（已拍板/待拍板）、本次版本变更点；MVP 不强制逐项勾选，但必须可见。
- **确认按钮规则**：只有 `in-review` 且当前用户是确认人时可点；draft/confirmed 禁用；无版本/hash 不确认；Agent 视角不显示/禁用确认。
- **评论规则**：追加到 append-only 评论流；评论不是确认也不是授权；MVP 不通过评论自动拒绝或改状态。
- **入口规则**：最左 Activity 栏是全局入口；不占用当前 MainState 页面；打开面板为覆盖层/抽屉，关闭后回到原页面；badge 表示有待确认契约（具体形态待定，见 §10.2）。
- **原型**：MainState 原型顶栏改为 `确认`/`评论`，左侧 Activity 栏新增 Intent Contract 入口；仅演示状态与交互，不写存储/不冒充实现。

#### 6.4.2 目标形态（MVP 之后）

- 更完整的面板：diff 展开、逐项 review、拒绝/要求修改、blocked、历史版本、评论 resolve、审计筛选。
- 入口仍是左侧栏；可增加 pending 提醒/角色视图（用户 vs Agent）。
- 目标形态不是 MVP 验收条件；MVP 先验证“用户能在 Chorus 内确认/评论，不靠聊天”。

#### 6.4.3 关系

- design-lead 是 UI/状态契约 + 状态机 owner；Chorus Intent Confirm UI 属未来产品能力，当前只做原型/规范。
- 契约 confirmed 仍不等于 L6；真实构建仍由用户点检。
- 当前 DSH 过渡仍用会话确认；MVP 实现前不得把原型当已交付。

### 6.5 事件溯源事实模型（task-141，不靠 Lead 记忆）

**核心原则**：**append-only 事件日志 = 事实源；契约状态、评论可见性、badge 均由 projection 派生**。不得把 `status` 当可随手修改的事实字段，不得让 Lead/成员记忆、聊天记录成为事实源。

#### 6.5.1 事件结构

```ts
type ContractEvent = {
  event_id: string;          // UUID/ULID，全局唯一；重放去重键
  contract_id: string;
  revision_id: string;       // 契约版本实例
  revision_version: string;  // v1.3
  revision_hash: string;     // 该版本内容 hash
  type: ContractEventType;
  actor: { kind: 'user'|'agent'|'owner'|'system'; id: string };
  at: string;                // ISO
  seq: number;               // 单 contract 单调递增
  client_nonce?: string;     // 客户端幂等键
  payload: Record<string, unknown>;
  schema_version: 1;
};
```

#### 6.5.2 事件类型与状态转换

| 事件 | 允许 actor | 契约状态 | 说明 |
|---|---|---|---|
| `revision.opened` | owner/agent | draft（新版本） | 新版本/hash；替代旧 draft；不是确认 |
| `revision.submitted` | owner/agent | draft → in-review | 提交审核；不是用户确认 |
| `comment.added` | user/agent/owner | 不变 | 普通意见；append-only |
| **`review.confirmed`** | **仅 user** | in-review → confirmed | 整版原子确认；版本/hash 绑定 |
| **`review.rejected`** | **仅 user** | in-review → draft | **“完全拒绝”**；payload 含理由/comment；不回 Agent/Lead 手改 |
| `comment.resolved` | user/owner | 不变 | 评论可见性 resolved |
| `comment.retracted` | 作者（user/agent；必要时 user） | 不变 | 评论软删除/撤回；审计保留 |
| `revision.superseded` | owner/agent | confirmed → superseded | 新版本替代 |

```text
draft ──revision.submitted──▶ in-review
in-review ──review.confirmed(user)──▶ confirmed
in-review ──review.rejected(user)───▶ draft   // 新 revision 才能重新提交
confirmed ──revision.opened(new)──▶ draft     // 语义变更/新版本
confirmed ──revision.superseded──▶ superseded
comment.added / comment.resolved / comment.retracted：不改变契约状态
```

- **“完全拒绝”不是第三个按钮**：仍在“评论”动作内，通过评论 composer 的“完全拒绝（退回 draft）”选项提交；产生 `review.rejected` 事件（带理由），不会走 Agent/Lead 改状态。
- **只有 user 能发 `review.confirmed`/`review.rejected`**；Agent/owner 发 `revision.*`/`comment.added`；命令层拒绝越权 actor。
- **没有“设置 status”接口**：状态只能由事件 reducer 派生；Lead/owner/Agent 不能口头/手改 `draft`/`confirmed`。
- **事实不靠记忆**：任何“已确认/已拒绝/待确认”从事件 projection 查询；聊天记录/Lead 记忆不是权威。

#### 6.5.3 幂等与并发

- **事件 ID 去重**：`event_id` 全局唯一；reducer 忽略已存在 `event_id`；写入用唯一索引/条件写。
- **客户端幂等**：`(contract_id, revision_id, type, actor.id, client_nonce)` 唯一；重复提交返回已存在事件，不重复追加。
- **终局决策唯一**：同一 `revision_id` 只接受一次 `review.confirmed` 或 `review.rejected`；重复同决策返回原事件（no-op）；冲突决策（先 reject 后 confirm）返回 409，不追加、不改状态。
- **版本前置校验**：事件必须带当前 `revision_id/version/hash`；stale 版本返回 409，不追加；owner 需先 `revision.opened` 新版本。
- **顺序**：单 contract `seq` 单调递增；并发写用 CAS/唯一约束；projection 按 `seq` 重放。
- **可重建**：状态/评论可见性/badge 均可从事件日志从 0 重放；不得只存 projection 而丢事件。
- **P0/P1**：原型只演示内存事件；真实 Chorus 需持久化 append-only 事件存储（P0 本地/P1 任务/Design Lab 关联，具体存储待拍板）。

### 6.6 评论治理：审计历史 vs 可见性（task-141）

**设计意图**：append-only 是不可破坏的审计事实；但 UI 不应把所有历史/已解决评论都摊开，造成维护/上下文/outdated 污染。因此分成两层：

| 层 | 内容 | 是否可改 |
|---|---|---|
| **审计层** | 全部 `comment.added`/`resolved`/`retracted` 事件，含正文、作者、时间、版本/hash | **不可改、不可硬删** |
| **可见性层** | 由最新事件派生 `open / resolved / retracted`；UI 默认隐藏 resolved、retracted 显示占位 | 可随新事件变化 |

- `comment.resolved`：新事件，表示“已处理/已答复”；审计保留；UI 默认隐藏（可“显示已解决”/筛选查看）。
- `comment.retracted`：新事件，作者撤回（软删除）；审计保留；UI 默认隐藏正文，显示“已撤回”占位；不是物理删除。
- **不允许编辑原评论正文**；更正用新评论或 retract + 新评论；避免静默改历史。
- **硬删除**：MVP 不做物理删除。若未来有隐私/合规硬删除要求，追加 `comment.redacted` tombstone（记录 reason/content_hash，正文替换为“[redacted]”），审计链路保留；不物理抹除事件。
- **UI 默认**：只展示 open 评论；resolved 折叠/隐藏；retracted 显示占位；提供“显示已解决/已撤回”审计视图（权限待定）。
- **谁可 resolve/retract**：推荐 user 可 resolve/retract；Agent 只能 retract 自己的评论；owner 只能 resolve（不删他人）；最终权限待用户拍板（§10.2）。
- **与确认/拒绝的关系**：评论/治理事件不改契约状态；`review.rejected` 是唯一由“完全拒绝”驱动的状态事件（带理由，可投影为一条评论）。
- **badge**：由 projection 派生“是否有待用户确认的 in-review 契约”；确认/拒绝后 badge 消失，直到 owner 提交新 revision。

### 6.7 原型行为一致性（task-152，强制机制）

**问题**：用户指出“agent 给我预检查的 HTML，前端行为本身和 app 不一致，有传递损失”。手写 HTML 可以演示视觉/布局/交互意图，但**不能证明 app 行为**；原型与 app 的差异不得被当作 app 已实现/已验收。

**规则**：

1. **手写 HTML 只用于视觉/布局/交互意图讨论**，不能作为行为验收依据，也不能替代真实 app 点击/L6。
2. **涉及交互行为**（Activity/Sidebar、Contract、trigger、状态切换、scene、关闭/窄窗等）必须在以下之一验证：
   - **真实 app**（Electron/DSH 实际运行）逐步操作 + 日志/截图；
   - **使用同一 state/trigger 模型的回放/测试 harness**（同一 reducer/trigger 代码，而非另写一份行为）。
3. **原型 README 必须列“与 app 的已知行为差异/未实现项”**；没有列全时，不得声称 parity。
4. 原型截图/录屏只能作为视觉证据；报告必须区分“原型观察到”与“app 观察到”。
5. 发现原型行为与 app 不一致时，作为**机制缺陷/传递损失**记录，不要求用户替 Agent 调试原型；优先在 app/同一状态模型上复现。
6. 当前 task-152（IC 左栏串台、pane tabbar `main-sidebar-toggle`）就是该损失的证据；v0.9 设计不得再以“原型能点”作为行为验收。

**检查**：

- 原型 README 是否存在“已知差异/未实现”章节；是否列出 Activity/Sidebar、Contract、toggle、持久化/API/Timing 等差异。
- 报告是否把原型观察写成 app 行为；是否缺少 app/同一 state 模型证据。
- 行为类 task 的验收是否只凭 HTML 截图。



## 7. 变更 diff 与重确认

### 7.1 变更分类

| 类型 | 例子 | 处理 |
|---|---|---|
| 语义变更 | 目标/非目标/术语/状态机/触发/验收/失败空态/明确不做 | **新版本+diff+用户重确认**；实现暂停 |
| 范围变更 | 颗粒度提升/新增页面/新增能力 | 同语义变更 |
| 原型变更 | 交互/布局/视觉调整但契约不变 | 更新 prototype + design-lead 评审；若影响状态则按语义 |
| 纯编辑 | 错别字/格式/链接 | Lead+design-lead 记录；下次确认批量确认；不隐藏语义 |

### 7.2 diff 表（必须给用户看）

| 字段 | 旧值 | 新值 | 影响 | 需要重确认 |
|---|---|---|---|---|
| Goal | … | … | 实现范围/验收 | 是 |
| State | … | … | 状态机/回归 | 是 |
| Prototype | … | … | 讨论材料 | 视情况 |

- diff 必须附旧/新契约路径+hash；用户确认新版本后才继续。
- 实现中发生变更：dev 停止受影响部分；Lead 更新任务；重新确认后恢复。

## 8. Intent Contract 模板（复制即用）

```md
# Intent Contract: <title>
- contract_id: <slug>
- version: v0.x
- status: draft | in-review | confirmed | superseded | blocked
- owner: design-lead（UI/状态） | task-specific owner（架构/需求）
- owner_domain:
- backup_owner:
- active_contracts:
- confirmation_channel: dsh-session | chorus-intent-confirm-ui
- confirmed_at:
- confirmed_by:
- contract_sha256:
- diff_from:
- prototype:
- related_tasks:

## 1. 原话矩阵
| 时间/来源 | 说话人 | 逐字原话 | 上下文 | 意图推断 | 置信度 | 未决 |
|---|---|---|---|---|---|---|
| | | | | | | |

## 2. 目标（≤3）
- G1:
- G2:

## 3. 非目标
- NG1:

## 4. 术语表
| 术语 | 定义 | 禁用同义词 | 状态机字段 |
|---|---|---|---|

## 5. 歧义待拍板
| ID | 问题 | 选项 | 推荐默认 | 影响 | 状态（待拍板/已拍板） |
|---|---|---|---|---|---|

## 6. 颗粒度
- 级别: G0/G1/G2/G3/G4
- 交付物:
- 明确不交付:

## 7. 状态机（复杂交互必填）
- 状态:
- 事件:
- 转换:
- 不变量:
- owner: design-lead

## 8. 验收
| 场景 | 预期 | 证据 | L6 |
|---|---|---|---|

## 9. 失败 / 空态 / 窄窗
| 场景 | 预期 |
|---|---|

## 10. 明确不做
- [ ] ...

## 11. 变更记录
| 版本 | 日期 | 变更 | diff | 用户重确认 |
|---|---|---|---|---|
```

## 9. Chorus 后续能力登记（规划，非已实现）

| 能力 | 状态 | 说明 |
|---|---|---|
| Intent Contract 门禁 | **规划（规则已拍板）** | 任务/派发层强制 `intent_contract` 引用；未 confirmed 拒绝 dev task；变更 diff 门禁；门禁范围见 §10 |
| HTML prototype 强制 | **已拍板规则（当前手工执行）** | 多状态/空间/分屏/响应式/时序必须可点击 HTML；简单单状态可 Markdown；尚无机器强制 |
| **Chorus Intent Confirm UI** | **规划（MVP 已拍板）** | MVP：最左栏入口；用户只有确认/评论；仅用户确认、Agent 只 draft/评论；append-only+版本/hash；整版原子确认；评论可“完全拒绝”并由用户事件回 draft；评论治理 resolved/retracted 事件、UI 隐藏已解决。目标形态再加 diff/逐项/blocked 等 |
| Design Lab | **规划** | 原型库、版本/评审/回放、与 DSH 任务板/注释板/Intent Contract 集成；未来 Chorus 能力 |
| 原型→状态机一致性检查 | **规划** | 自动/半自动核对 prototype 状态与契约；当前人工 |
| L6 联动 | **规划** | 契约确认/L6 记录可视化；当前人工记录 |

- 这些能力**不属于当前已实现产品**；README/inventory 已标注“规划”。不得在对外说明中写成“已具备”。

## 10. 用户已拍板与继续待拍板

### 10.1 已拍板（task-136 四项 + task-139 MVP 五项 + task-141 评论/拒绝/事件，写死）

| # | 决定 | 落地 |
|---|---|---|
| 1 | **门禁范围**：UI/交互/状态/空间/验收相关必须有 confirmed Intent Contract；纯文案/样式微调轻量记录、不阻断 | §3 Gate 2/Gate 4、§4 |
| 2 | **HTML prototype**：多状态/空间/分屏/响应式/时序强制；简单单状态可 Markdown/线框 | §5 强制规则、§6 |
| 3 | **确认形式**：DSH 过渡=会话确认+版本/hash+原话记录；**Chorus 目标=专门前端 Intent Confirm UI**（不靠聊天）；当前原型仅状态占位 | §3 Gate 2、§6.4、§9 |
| 4 | **Owner**：UI/状态契约 design-lead；架构/需求契约 **按任务领域动态指定的 task-specific owner**（可 spawn fresh 分析成员/子代理）；一个 owner 同时 1–2 契约；slow-leader 只低频顾问/评审；Lead 只门禁/派发/验收 | §2/§2.1、§3 |
| 5 | **MVP 动作只有“确认”“评论”两个按钮**，不做逐项勾选 | §6.4.1 |
| 6 | **仅用户本人可确认**；Agent 只能 draft/评论，不能代签 | §6.4.1 |
| 7 | **append-only + 版本/hash**：确认/评论事件追加，不覆盖；绑定 contract version/hash | §6.4.1、§4 |
| 8 | **整版原子确认**；语义变更 → 回 draft + 新版本 + 重确认；不按字段局部确认 | §6.4.1、§7 |
| 9 | **入口放最左 Activity 栏**；打开时不覆盖主区（抽屉/浮层），关闭回到原页面 | §6.4.1 |
| 10 | **评论可记录意见，用户也可“完全拒绝”**；完全拒绝是评论 composer 内的显式选项，不新增第三个顶栏按钮 | §6.4.1、§6.5 |
| 11 | **契约回 draft 必须由 append-only 用户交互事件驱动**；不得经 Agent/Lead 手改状态 | §6.5 |
| 12 | **append-only 事件日志是事实源**；状态/评论可见性/badge 由 projection 派生；不靠 Lead/成员记忆/聊天记录 | §6.5 |
| 13 | **评论治理分层**：审计历史不可改/不硬删；resolved/retracted 用新事件；UI 默认隐藏 resolved、retracted 占位（软删除方案） | §6.6 |

### 10.2 还需用户继续拍板（拒绝/评论治理/MVP 细节）

1. **“完全拒绝”入口形态**：在评论 composer 内加“完全拒绝（退回 draft）”选项，还是评论输入特定标记/独立二级操作？MVP 仍只有“确认/评论”两个顶栏按钮。
   - 推荐：**composer 内显式 checkbox/segmented**；提交产生 `review.rejected`（含理由），普通评论仍只 `comment.added`。
2. **resolve/retract 权限**：谁可 resolve 评论、谁可 retract？用户可处理所有评论，Agent 只能撤回自己的？owner 只能 resolve？
   - 推荐：**user 可 resolve/retract；Agent 只能 retract 自己的；owner 只能 resolve**；不允许编辑他人评论。
3. **可见性默认**：resolved 完全隐藏、折叠，还是默认显示但置灰？retracted 显示占位还是完全隐藏？是否提供“显示已解决/已撤回”审计视图？
   - 推荐：**open 默认显示；resolved 默认隐藏/可筛选；retracted 默认占位；审计视图可看全部（权限待定）**。
4. **硬删除/合规**：是否永远不物理删除？若隐私/合规要求硬删除，接受 `comment.redacted` tombstone（保留 reason/content_hash）吗？
   - 推荐：**不物理删除**；合规场景用 redacted tombstone，保证审计链不断。
5. **事件存储/保留**：append-only 事件存哪（本地/任务/Design Lab）？保留多久？P0/P1 分层？是否需要导出/重放工具？
   - 推荐：**P0 本地 append-only + projection 可重放；P1 与任务/Design Lab 关联；保留策略按审计需求另定**。
6. **badge/状态细节**：拒绝后 badge 立即消失，直到 owner 提交新 revision？多契约时 badge 显示计数还是点？
   - 推荐：**拒绝/确认后当前版本 badge 消失；新 revision submitted 后重新出现；多契约显示数量**。
7. **MVP→目标形态升级阈值**：何时加 diff/逐项/blocked/提醒？
   - 推荐：**先验证确认/评论/拒绝/治理闭环**；真实需求出现再加，不提前堆控件。

- 以上为 MVP 细节/治理问题；在拍板前，DSH 仍按 §3 会话确认执行，不阻塞当前交付。

## 11. 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-20 | v1.0 | task-135 首版：Intent Contract 字段/用户确认门/变更 diff/HTML prototype 规则/Design Lab 登记 | design-lead |
| 2026-11-20 | v1.1 | task-136：四项总决定（门禁范围/强制 HTML/DSH 会话确认 vs Chorus Intent Confirm UI/owner 动态 task-specific）；新增上下文治理与 Confirm UI 规划 | design-lead |
| 2026-11-20 | v1.2 | task-139：Intent Confirm MVP（确认/评论、仅用户确认、append-only+版本/hash、整版原子确认、最左栏入口）；原型同步 | design-lead |
| 2026-11-20 | **v1.3** | **task-141：评论可记录意见/用户可“完全拒绝”；契约回 draft 仅由 append-only 用户事件驱动（不经 Agent/Lead）；新增 §6.5 事件溯源事实模型/幂等/状态转换，§6.6 评论审计与 resolved/retracted 可见性治理（不硬删/软删除方案）；v1.2 MVP 其余不变** | design-lead |
| 2026-11-21 | **v1.4** | **task-152：新增 §6.7 原型行为一致性机制——手写 HTML 只做视觉/布局，不能作为行为验收；行为必须在真实 app 或同一 state/trigger 模型回放验证；README 必须列与 app 已知差异/未实现；当前 IC/sidebar 串台批注作为损失证据** | design-lead |
