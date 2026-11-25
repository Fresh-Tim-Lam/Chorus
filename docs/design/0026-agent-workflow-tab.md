# 0026 — Agent 工作流 / 状态机页签（方向性设计，未实现）

> **用途**：登记并解读 D-211 用户批注，给出「在 Agent 详情增加工作流/状态机页签、底层采用迁移 covenant 的可操作架构图」的**方向性设计**；把方向性诉求翻译为可执行问题，不把提议写成现状。
> **状态**：提议（proposal，2026-11-25，design-lead，T-0013 / D-211）；**仅设计，未实现、未评审通过、未开放页签**；待用户/Lead 拍板开放问题后再派实现与视觉任务。
> **日期**：2026-11-25
> **目标读者**：用户（拍板术语与范围）、Lead（派发/门禁/验收）、design-lead（控件状态机 owner）、需求/架构角色（数据与语义澄清）、dev-implementer（后续实现者）、visual-designer、dev-reviewer。
> **关联**：[`README.md`](README.md)（本 ADR 索引由 Lead 在拍板后补登，本文不改索引）、[`../../todo/decisions.md`](../../todo/decisions.md) D-211（本决策登记处）、[`../../evidence/AGENT-UI-ANNOTATIONS-001/user-annotations-2026-11-25-1608.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/user-annotations-2026-11-25-1608.md)（原话 `ann-mwvufp5i-26a0b45c`）、[`0023-agent-runtime-status.md`](0023-agent-runtime-status.md)、[`0024-agent-session-detail.md`](0024-agent-session-detail.md)、[`0016-architecture-visualization-in-chorus.md`](0016-architecture-visualization-in-chorus.md)（Covenant 魔改边界/数据管道）、[`0008-covenant-development-loop.md`](0008-covenant-development-loop.md)、[`../../arch/README.md`](../../arch/README.md)（Covenant 图示契约）、[`brand/frontend-main-state.md`](brand/frontend-main-state.md)（MainState v0.11 控件状态机权威）、[`brand/intent-alignment.md`](brand/intent-alignment.md)（复杂交互先出可点击原型）。
> **数据源（候选，均只读）**：`.chorus/runtime/slice-events.jsonl`、`commands/command-results`、`/api/runtime/queue`、`team/dispatch-log.jsonl`、`.chorus/tasks/board.jsonl`、`.chorus/workspace.json`。

## 背景与原话

用户批注 `ann-mwvufp5i-26a0b45c`（对象 `agent-detail-tabs`）：

> 增加状态机页签……底层采用迁移 covenant 的实现（可操作架构图）。

D-211 已登记一条关键解释边界：**用户承认自己未系统学过 Agent 开发，措辞是方向性而非精确规格**，必须先由需求/设计角色产出可执行设计。因此本文只做「把方向翻译成可拍板的问题」，不替用户定义状态机、不认定 covenant 已迁移、不把占位图当真实语义。

## 职责

1. 解释「状态机 / 工作流页签」在当前 Agent 详情信息架构中的位置与用途；
2. 定义「可操作架构图」在 Chorus 语境下的含义与**不可**含义；
3. 列出可用且可证的数据源、交互模型与只读边界；
4. 给出分阶段交付路径与开放问题，供用户/Lead 拍板；
5. 把本批注与 D-210（结果层）/D-212（边语义）/D-213（tools 优先）分开，避免合并改动。

## 边界（明确不声称的事）

- **不声称已有正式 FSM**：本页签现在不是、也不假装是一个经过验证的状态机。用户用的是方向性词汇；「状态」「转换」「工作流」在本文只作为**待澄清的展示维度**，不是已定义的状态集合，也不是可执行的转换规则。要定义正式状态机必须另立 ADR（业务语义归 product-architect，控件状态机归 design-lead），并经用户确认。
- **不声称 covenant 已迁移**：`tool/covenant/` 仍是上游原样 vendored kit；「迁移 covenant 的实现」在本文中理解为**迁移其看板的交互形态**（缩放/平移/视图切换/节点检查/批注呈现），不是把业务语义写进 Covenant 内核，也不是已经完成 L0/L1/L2 迁移（见 0016 §4）。
- **不伪造语义、不把占位图当真**：D-212 的 `detail-edges` 入边/出边当前语义未澄清；本页签不得沿用占位边冒充真实关系。无数据时显示「未记录 / 未接入」，与 0023/0024 一致——「未记录」不等于「未发生」。
- **不制造可写回的假操作**：「可操作」限于查看/导航/检查/筛选，**不含**在图上改状态、派单、写回批注或执行写域（Covenant 的编辑服务是 human-only，另立任务）。
- **不与相邻需求混为一谈**：D-210 的结果层上提、D-212 的边语义澄清、D-213 的 tools 优先概览各自独立；本 ADR 不替它们做决定。
- **不改产品代码、不开放页签**：本文只写设计文档与一条证据短注；不修改 `src/`、不新建 tab 入口、不改任务状态。

## 设计取舍

### 1. 页签用途（它回答什么问题）

作为 Agent 详情页 tabs 的一个候选项，与现有「概览 / 会话 / 文件引用」并列，暂名「状态机 / 工作流」（术语待 Q1 拍板）。它的定位是**为单个 Agent（及其当前命令）提供可追溯的运行轨迹与结构视图**：

- 它**不是**第二个 runtime 状态点（状态点语义归 0023）；
- 它**不是**第二个会话详情（一屏一命令归 0024）；
- 它是把「这个 Agent 现在处于什么可证阶段、走过哪些步骤、与谁协作」做成**可导航的图 + 可检查的节点**。

纳入 MainState v0.11 的 AgentPage tabs 由 design-lead 维护；页签自身不得维护 open/active/selection 副本（避免 0016/(intent-alignment) 反复出现的「状态各自维护」事故）。

### 2. 「可操作架构图」是什么意思

沿用 0016 的三层魔改边界，把用户的「可操作架构图」落到**能力清单**而非「新内核」：

| 能力 | 含义 | 是否属于本页签 |
|---|---|---|
| 缩放 / 平移 / 视图切换 | 复用 covenant viewer 的交互形态，换成本地只读渲染 | 是（P1） |
| 节点检查（inspector） | 点节点看可证字段：commandId、事件来源、证据路径 | 是（P1） |
| 高亮 / 筛选 | 按角色、阶段、状态筛选；不新增业务状态 | 是（P1/P2） |
| 只读回链 | 节点链回事件日志/任务/文档（只读跳转） | 是（P2） |
| 图上编辑 / 写回批注 / 派单 | 改变运行态或业务状态 | **否**（human-only，另立任务） |
| 把图当权限源或事实源 | 按图执行写域/当作状态真值 | **否**（与 0016 一致） |

上述能力与现有看板 `tool/covenant/viewer/covenant.html` 可对位：视图导航（`#views`）、缩放（`#zoom`）、平移（`#stage-wrap`）、节点检查器（`#inspector`）、只读批注钉（`.pin-btn`）均已在该静态 HTML 中存在；其 CSP 为 `default-src 'none'`、`style-src/script-src 'unsafe-inline'`，是**自包含只读页面**。这正是「迁移」的对象——迁移**交互形态与只读约束**，而不是把该 HTML 直接塞进 Agent 页签或复制编辑语义。

「迁移 covenant」优先走 **L0 适配层**：在 Chorus 侧生成标准投影 + 主题 + 交互，不改 `tool/covenant/`；若 L0 语义不够，按 0016 走 `tool/covenant-chorus/` 的 L1 最小 patch，L2 fork 为最后手段且需用户/Lead 批准（Q4）。

### 3. 数据源（只用可证事实）

```text
候选投影（P0 先定范围，不预设为状态机）：
  command / turn 轨迹  ← .chorus/runtime/slice-events.jsonl + commands/command-results
  运行阶段（answer 等）← /api/runtime/queue（与 0023 同源，不另造状态）
  派发 / 协作关系      ← team/dispatch-log.jsonl（聚合边，不画消息正文）
  Agent 身份 / 角色    ← .chorus/workspace.json
```

- 每个节点必须带**来源路径 + 时间戳**；字段缺失写「未记录」，不得推断。
- 不写模型输出正文、密钥、绝对本机路径（0016 §5.1 脱敏规则）。
- 是否存在「足够画出状态机」的数据，是 Q3 的前置问题；在 answer 之前，页签只展示**已记录的轨迹与结构**，不画伪装的状态转换。

### 4. 交互模型

```text
入口：agent-detail-tabs 增加候选页签（design-lead 纳入 MainState）
  → 主区：只读图（缩放/平移/视图切换）
  → 点节点：inspector 显示可证字段 + 证据路径 + generatedAt
  → 筛选：按阶段/角色/状态高亮（不新增状态）
  → 只读回链：跳事件日志/任务/文档（P2）
  → 无数据：显示「未记录/未接入」，不显示假图
```

- 只读、无编辑、无写回；与 0016「不启用 `serve --edit`」一致；
- 展示 `generatedAt` 与陈旧提示，数据与源 sha256 对比（0016 §5.2）；
- 视觉形态先由 visual-designer 评审；控件状态机先由 design-lead 评审；两者都过才谈开放。

### 5. 分阶段交付（先原型，后实现，先只读，后联动）

| 阶段 | 内容 | 依赖 | 验收 |
|---|---|---|---|
| **P0 设计澄清 + 原型** | 本 ADR 拍板 Q1–Q8；按 `intent-alignment.md` 出**可点击 HTML 原型**（非生产），证明交互形态与「不伪造状态机/不伪造边」 | 用户/Lead 拍板开放问题；design-lead 确认页签进 MainState | 原型可点；节点字段均带来源；无占位边冒充真实语义；无 `src/` 改动 |
| **P1 只读页签** | L0 适配层投影 + 本地只读渲染（缩放/inspector/筛选）+ 数据源 adapter + `generatedAt`/陈旧提示；design-lead 与 visual-designer 评审后才开放 | P0；0023/0024 同源数据；写域登记 | Chorus 窗口内只读可看；字段与事件日志一致；`check` 0 error（如生成 `.cvn`）；无写回路径 |
| **P2 联动与语义裁决** | 只读回链、按需刷新/陈旧告警；若用户明确要**正式状态机**，另立 ADR 定义状态/转换/不变量（业务语义 product-architect，控件 design-lead） | P1；D-212 边语义澄清；用户确认正式语义 | 组织/轨迹变化可刷新或提示；正式 FSM 仅在有新 ADR 与用户确认后出现 |

> 不承诺时间；每阶段以用户 L6 点检与 Lead 验收为准。P0 之前不得开放页签、不得写产品代码。

## 依赖

- 用户/Lead 对开放问题（尤其 Q1/Q2/Q3/Q4）的拍板；
- 0016 的 Covenant L0/L1/L2 边界、`arch/README.md` 的图示契约与 `tool/covenant/` vendored kit；
- 0023（runtime 状态点）、0024（一屏一命令/可证过程）的数据源与字段语义；
- `brand/frontend-main-state.md` v0.11：AgentPage tabs / 控件状态机由 design-lead 统一维护；
- `brand/intent-alignment.md`：复杂交互先出可点击原型、契约确认后才实现；
- D-212 的 `detail-edges` 边语义澄清（否则不得画边）；D-213 的 tools 优先概览（不与本页签合并）。

## 约束

- 只读、非权限源、非业务事实源；图上不得执行写域/派单/写回；
- 「未记录」不等于「未发生」；无数据不画假图、不画假状态转换；
- 不改 `tool/covenant/`；魔改按 0016 L0→L1→L2 逐级申请；
- 页签与 active 状态进 MainState，不在 DOM 内自管副本；
- 一个 owner 同时最多 1–2 active 契约；本文为设计提议，不替代用户拍板与 L6 点检；
- 本文不改产品代码、不改其他设计文档、不改 todo/任务状态；索引补登由 Lead 在拍板后处理。

## 开放问题（待用户/Lead 拍板）

| # | 问题 | 本 ADR 建议 | 影响 |
|---|---|---|---|
| Q1 | 页签叫什么、表达什么：状态机、工作流，还是「运行轨迹/结构」？ | 先按用户原话保留「状态机 / 工作流」候选名，术语在原型阶段定；不预设状态集合 | 决定信息架构与文案 |
| Q2 | 「可操作」的精确含义：只是可看/可点/可筛选，还是要能触发动作？ | 先只读导航（缩放/检查/筛选），不含触发与写回；触发需另立决策 | 决定是否触碰运行时写权限 |
| Q3 | 是否真要一个**正式 FSM**？当前数据是否足以支撑状态/转换定义？ | 不假设。先用已记录轨迹做只读投影；正式 FSM 另立 ADR + 用户确认 | 防止把方向性诉求做成假状态机 |
| Q4 | covenant 迁移层级：L0 适配层、L1 扩展层还是 L2 fork？ | 先 L0；语义不足再按 0016 申请 L1；L2 单独决策 | 决定可升级性与维护成本 |
| Q5 | 范围：单个 Agent / 当前命令，还是团队 + 协议架构？ | 先单 Agent + 当前命令；团队/协议属 0016 与 D-213 后置 | 防止与 D-213（tools 后协议团队架构）重复 |
| Q6 | 与 D-212 `detail-edges` 的关系：复用它的边，还是独立数据源？ | D-212 未澄清前不得复用其边；本页签不画占位边 | 防止把占位语义带进新页签 |
| Q7 | 页签放置与 MainState tabs 上限（v0.11 待拍板项）如何协调？ | 由 design-lead 在原型阶段按 MainState 规则确认，不自管状态 | 影响控件状态机与回归 |
| Q8 | 是否现在就开放页签，还是先原型评审？ | 先 P0 原型 + 双评审，不先开放；避免又一轮连续 L6 否决 | 决定排期与返工风险 |

## 验收清单（供 Lead / 用户点检）

- [ ] 开放问题 Q1–Q8 有明确拍板记录，术语与范围固定；
- [ ] `docs/design/README.md` 的索引补登由 Lead 在拍板后完成（本文不改索引）；
- [ ] P0：可点击原型可运行，节点字段均带来源，无占位边/假状态转换；
- [ ] P0：design-lead 控件状态机评审 + visual-designer 视觉评审通过后才谈开放；
- [ ] P1：页签只读，`generatedAt` 与陈旧提示可见，数据与事件日志/任务板一致，无写回路径；
- [ ] P1：如生成 `.cvn` 投影，`check` 0 error，无敏感信息；
- [ ] 全程未改 `src/`、未改其他 ADR/todo/任务状态；
- [ ] 用户 L6 点检通过后才可标记相关任务 complete；本文不代替用户确认。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-25 | 首版（design-lead，T-0013 / D-211）：只做方向性解读与分阶段设计；不声称正式 FSM、不声称 covenant 已迁移、不实现、不开放页签。 |
