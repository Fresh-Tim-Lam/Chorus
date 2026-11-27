# 0027 — Agent 概览先显示可调用 Tools：含协议的团队架构后置

> **用途**：解读用户批注 `ann-mwvum7bs-91805632`（D-213 / T-0015），定义 Agent 详情「概览」页签中**可调用 tools** 展示的信息架构、数据源、状态语义与防杂乱策略；把「使用的所有协议 / 含协议的最小测试团队架构」明确后置到后续 ADR。本文**只设计、不实现**。
> **状态**：设计解读完成（design-lead，2026-11-25，T-0015 / D-213）；**提议（proposal）**——待 Lead 采纳、design-lead / visual-designer 评审；**未授权实现**。L5（真实 GUI）与 L6（用户点检）尚未进行，设计通过不等于验收通过。**D-217 / D-218 用户拍板已于 2026-11-25 应用（见「决策落地：D-217 / D-218」节）：先定义 tools 类型 / 数据源 / unknown 态再谈展示；tools 列表 + 点击工具显示悬浮详情窗；折叠阈值与默认状态仍留给视觉 / L6。**
> **日期**：2026-11-25
> **读者**：用户（拍板范围与术语）、Lead（派发/门禁/验收）、design-lead、visual-designer、dev-implementer、dev-reviewer、todo-curator、`agent-detail-content.js` 模块 owner。
> **关联**：[`README.md`](README.md)（索引由 Lead 在拍板后补登，本文不改索引）、[`0023-agent-runtime-status.md`](0023-agent-runtime-status.md)（状态点语义）、[`0024-agent-session-detail.md`](0024-agent-session-detail.md)（一屏一命令与可证过程）、[`0026-agent-workflow-tab.md`](0026-agent-workflow-tab.md)（页签扩张的邻居约束）、[`0016-architecture-visualization-in-chorus.md`](0016-architecture-visualization-in-chorus.md)（团队架构可视化与 Covenant 边界）、[`../../todo/decisions.md`](../../todo/decisions.md) D-212 / D-213、[`../../evidence/AGENT-UI-ANNOTATIONS-001/user-annotations-2026-11-25-1608.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/user-annotations-2026-11-25-1608.md)（原话登记）、[`../../evidence/AGENT-UI-ANNOTATIONS-001/d213-tools-display-design-note.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/d213-tools-display-design-note.md)（本设计短注）、`src/desktop/renderer/shell/content/agent-detail-content.js`、`src/desktop/renderer/shell/agent-catalog.js`、`src/desktop/renderer/shell/architecture/architecture-catalog.js`。
> **数据源现状（只读核查）**：当前 `src/` 与 `team/` **没有** tools 目录、`tools` 字段或 `/api/tools` 之类端点；`buildAgentDetail()` 目前合并 declared family catalog 与 declared agent catalog。权威 tools 源归属列为开放问题 Q1，不得臆造。

## 决策落地：D-217 / D-218（2026-11-25，用户拍板）

> 本节 append-only，记录已生效的用户裁决；上文「数据源现状」及下文原「职责 / 边界 / 设计取舍 / 依赖 / 约束 / 开放问题」保留为历史与推导过程。D-217 / D-218 登记见 [`../../todo/decisions.md`](../../todo/decisions.md)；只读核对 [`../../team/roles/manifest.json`](../../team/roles/manifest.json)（12 个角色契约均无 `tools` 字段或工具注册表）。

### 1. D-217：先有类型与数据源，再谈展示（现状 = 无 tools 类型 / 注册表）

**事实（不是提案）**：截至 2026-11-25，Chorus **没有** tools 类型定义、**没有**可调用工具注册表、**没有** `tools` 字段，也**没有** `/api/tools` 之类端点；`team/roles/manifest.json` 的 12 个角色契约不含工具清单，`buildAgentDetail()` 合并的 declared family / agent catalog 也无 tools 数据。因此不能声称「已能显示该 Agent 调用的所有 tools」，更**不得凭空列出工具名**。上文把权威源留作 Q1 的写法保留为历史；D-217 将「先补类型 / 数据源 / unknown 态」升为展示前的硬性前置。

**落地前必须先固定的最小类型契约（本 ADR 定义；尚未实现，尚无真实数据）**：

```text
AgentTool（最小字段：标识稳定、可追源、可降级）
  id: string             // 稳定 tool id；展示名与 id 分离
  name: string           // 展示名；缺失时退化为 id，不得编造别名
  description?: string   // 悬浮详情窗可选字段；缺失显示「未记录」
  source: 'declared' | 'registry'  // 声明源或未来注册表，不得由事件隐式推断
  evidenceRef?: string   // 可复查出处（声明节点 / 路径），脱敏、无绝对本机路径

AgentDetail.tools?: AgentTool[] | null
  // 字段缺失或 null = unknown（未声明 / 未提供）
  // [] = 明确声明无；非空数组 = 已声明且有工具
```

- **数据源**：当前无权威源，Q1 仍是 P1 前置阻断。源未拍板前，所有 Agent 的 tools 段只显示 `未声明（unknown）`，不写「无」、不生成空 chips、不从调用事件或源码 import 反推能力。
- **unknown 态**：字段缺失或 `null` → `未声明（unknown）`；与「明确声明无」（`[]`）和「读取失败 / 加载中」严格区分（沿用下文四态表）。悬浮详情窗同样不得为 unknown 工具编造 id / 名称 / 描述 / 证据出处。
- 本节即 D-217 要求的「先补类型设计」；类型、权威源与 unknown 判定未定案前，不得进入 P1 实现。

### 2. D-218：列表 + 点击工具显示悬浮详情窗

- 用户裁决：tools 以**列表**呈现；点击某个 tool 后用**悬浮小窗**展示该工具详情（字段取上节 `AgentTool`：id、名称、可选描述、来源、证据出处；缺失一律显示「未记录」）。
- 这覆盖下文 §4「防杂乱」中的**就地内联展开**方案：原 chips + 点击就地展开保留为历史，不再作为交互目标；悬浮窗是覆盖式详情窗，不改变概览面板高度（与 D-205 历史浮层的覆盖式纪律一致，但 tools 窗是**工具详情窗**，不是历史列表下拉，不复用其业务语义）。
- **未定项**：折叠阈值 N0 与默认展开 / 折叠状态按 D-218 保持开放，交 visual-designer 视觉评审 + L6 用户点检；原建议 `N0=8` 降级为历史候选，本文不把它写成定案（Q3 仍开放）。
- 悬浮详情窗只读：无编辑、无「调用 / 派发」按钮；不把工具详情窗写成可执行工具面板。

## 背景与原话

用户批注 `ann-mwvum7bs-91805632`（对象 `agent-detail-content`，2026-11-25 16:15）：

> 增加一个显示，显示这个 agent 在 chorus 能够调用的所有 tools、使用的所有协议啊这些，我不清楚，我感觉有点乱，暂时先只显示 tools，然后我们后面尝试显示最小的一个含协议的测试团队架构，看看效果。

D-213 已确立优先级：**先 tools，协议架构后置，两件事不得合并到同一次 UI 改动**。原话中的「有点乱」是明确约束——本期展示必须收敛，不得借机扩张信息密度；「看看效果」意味着后置部分是**试验性原型**，不是本期承诺。

## 职责

1. 把「显示这个 agent 在 chorus 能够调用的所有 tools」翻译成**唯一、可执行**的概览页签信息段：数据源接口形状、四态语义、位置、折叠规则。
2. 规定 tools 展示与状态点（0023）、会话过程（0024）、入边/出边（D-212）、状态机页签（D-211）的**职责隔离**，避免重复表达同一事实。
3. 定义**明确推迟**的协议/团队架构部分的范围边界与后续 ADR 触发条件，防止被顺手塞进本期。
4. 给出实现前必须满足的验收清单与开放问题；不改写产品代码、CSS、测试、其它 ADR、todo 或任务状态。

## 边界

- **范围**：本期只展示「该 Agent 声明的可调用 tools」（名称 + 数量）。**不**展示协议、协议类型（通信协议/类型事件协议等）、团队架构图、通信拓扑、工具调用过程或工具入参出参。
- **协议架构显式推迟**：「最小的含协议的测试团队架构，看看效果」属于**后续独立 ADR + 独立任务**；本期不得以任何形式（静态图、占位边、隐藏面板、注释里假数据）预置它，也不得与 D-210/D-211/D-212 合并改动。
- **与相邻机制隔离**：不是第二个 runtime 状态点（0023）；不是第二份会话过程（0024 的「可证过程」展示工具*调用过什么*，本段展示*能调用什么*，二者不可互相推断）；不复用、不改写 D-212 的 `detail-edges`（其语义未澄清）。
- **不伪造**：没有声明源时显示 `unknown` / `未声明`，不是 `无`、不是空列表、不是从事件反推的「猜测能力」。
- **只设计**：不改 `src/`、CSS、测试、`todo/`、任务状态、`docs/design/README.md` 索引与其它 ADR；不开放新页签；不新增 API。
- 用户原话是方向性要求而非视觉稿；最终形态以用户 L6 点检为准。

## 设计取舍

### 1. 数据源：declared 单一来源、只读、接口形状先定

```text
首选：tools 作为 Agent 声明节点的字段（declared family catalog / agent catalog node）
读取路径：buildAgentDetail() 现有合并路径 → node.tools?: string[]
不新增 fetch、不新增 /api/tools、不在概览内直接请求后端
```

- 理由：与 0023「不得把 declared 伪装成运行态」、0024「没有事件就写未记录」同一纪律；declared 数据可追、可审、可回退，且不扩大本次 UI 改动面。
- 本期只固定**接口形状**（`tools?: string[]`，建议元素为稳定 tool id，名称仅作展示），**不定义谁产出该字段**——仓库当前无此数据源（见 Q1）。
- `source` 沿用节点既有声明来源（declared / runtime），tools 段必须同节点绑定，不得出现跨 Agent 复用同一份列表。

### 2. 四态语义（互不等价，禁止降级合并）

| 状态 | 触发条件 | 展示文案（建议） | 禁止 |
|---|---|---|---|
| 已声明且有工具 | `tools` 为非空数组 | `Tools · N` + 名称 chips | 把数量写成「已调用次数」 |
| 明确声明无 | `tools: []`（显式空数组） | `未声明可调用 tools` | 显示成 unknown |
| 未知 / 未提供 | 字段缺失或 `null` | `未声明（unknown）` | 显示成「无」或伪造 chips |
| 读取失败 / 加载中 | 声明源读取异常或未就绪 | `读取失败，稍后重试` / `读取中…` | 用空列表冒充成功 |

- `unknown ≠ none`、`failure ≠ empty`、`声明 ≠ 调用过`，三条必须在测试与 L6 点检中逐条可证。
- 〔D-218〕点击任一 tool 打开只读悬浮详情窗（字段见「决策落地」节）；unknown / 明确无 / 失败态不生成可点击的假工具项。
- 失败态文案风格与 0024 的「读取失败；不伪造记录」保持一致，不引入新语气。

### 3. 位置：概览页签内，字段区之后、边区之前

```text
div[data-agent-detail-panel="overview"]
├─ div.detail-fields          （id/role/layer/scope/status/source，位置不变）
├─ section.agent-tools        ← 本期新增：tools 段（data-testid="agent-tools"）
└─ div.detail-edges           （D-212 语义未澄清，位置不变、不复用）
```

- **不新增顶层页签**：当前已有「概览 / 会话 / 文件引用」三个 tab，D-211 还在争取第四个；tools 是概览的一个字段级扩展，不是新页签。
- **只在概览页签显示**；会话页签与文件引用页签不重复渲染，避免同一事实多处维护。
- `data-testid="agent-tools"` 提供稳定验证钩子；节点归属仍以 `agentId` 为唯一键。

### 4. 防杂乱：一行、可折叠、复用既有样式

- 一行 subhead `Tools · N` + chips 行；**超过阈值 N0（建议 8，待 L6 定）默认折叠**为计数 + 前若干项，点击就地展开。**〔D-218 更新：点击 tool 改为打开只读悬浮详情窗；就地内联展开方案已被覆盖，见「决策落地：D-217 / D-218」节；N0=8 仅为历史候选。〕**
- 就地展开是**内容段内联展开**，不是 D-205 所述「会话历史栏顶栏的覆盖式浮层」；D-205 的 portal/顶栏高度约束不适用于本段，但不得因此改动会话历史栏行为。
- 复用 `.detail-subhead` / `.content-note` / 既有 chip 视觉，不引入新配色、新图标语言或新卡片包装。
- 长名称 tooltip 显示全名、列表内截断；总数常驻可见；hover 不改变布局；静态声明数据**不轮询**、不随命令刷新。
- 空态与失败态只占一行，不撑开概览面板。

### 5. 替代方案（弃选）

| 方案 | 弃选理由 |
|---|---|
| 从 runtime 工具调用事件反推「所有 tools」 | 混淆「调用过」与「可调用」；与 0024 的可证过程语义冲突，且会随会话变化产生假能力 |
| 从源码 import / MCP server 列表自动抓取 | 不稳定、可能包含不可调用项；本机路径与内部实现泄漏风险 |
| 新增 `/api/tools` 并在概览内 fetch | 扩大本期改动面，违背用户「先只显示 tools、别太乱」；且当前无后端契约可依 |
| 做成第四个顶层页签 | 与 D-211 状态机页签竞争 tab 宽度，且 tools 不足以独占一屏 |
| 塞进 `detail-edges` 出边 | D-212 边语义未澄清，借用占位边等于伪造关系 |

### 6. 后果（正 / 负）

- **正**：用户能在一个位置看到该 Agent 的声明能力集合；与 0023/0024 的「不伪造」纪律一致；为后续协议团队架构保留独立入口而不抢本期范围。
- **负**：在权威 tools 源（Q1）确定前，多数 Agent 可能只能显示 `unknown`，本期信息的即时价值有限；折叠阈值 N0 与文案仍需 L6 校准，可能返工一次。

## 分阶段后续

| 阶段 | 内容 | 依赖 | 验收要点 |
|---|---|---|---|
| **P0 设计（本 ADR）** | 定数据源接口形状、四态、位置、折叠与开放问题；登记证据短注 | 用户批注 D-213；只读 Agent overview/detail 源码 | 本文与短注产出；**无** `src/` 改动；Lead 采纳 + 双评审 |
| **P1 只读 tools 展示** | 后续独立实现任务：按本 ADR 在概览渲染 tools 段；声明源由 Q1 拍板后接入；补四态与折叠测试 | P0 拍板；Q1 权威源确认；写域登记 | `agent-tools` 钩子可测；unknown/空/失败三态各有负控；D-204~D-209 无回归；L5 + L6 通过后才关闭批注 |
| **P2 最小含协议测试团队架构（显式后置）** | 另立 ADR：定义「测试团队」最小成员集 + **至少一个**协议的模型/数据源/图语义；可点击原型先行（见 0026 的原型纪律），再谈只读渲染 | P1 完成；D-212 边语义澄清；0016 的 Covenant L0/L1/L2 边界；用户明确「看看效果」的原型范围 | 不复用占位边；协议字段带来源；只读、不写回；独立评审与 L6 |

> 不承诺时间。P1 之前不得开放新页签或改产品代码；P2 不得以「顺手加上」的方式并入 P1。

## 依赖

- 只读数据源：`loadFamilyCatalog()` / `declaredAgentCatalog()` / `findAgent()` 与 `buildAgentDetail()` 的合并路径；`/api/team` 仅提供团队身份，不提供 tools（现状）。
- 现有概览 DOM：`.detail-fields` 与 `.detail-edges`（`data-agent-detail-panel="overview"`），`data-testid` 钩子体系。
- 既有视觉资产：`.detail-subhead` / `.content-note` / chip 样式（`shell.css`），tooltip 组件。
- 门禁：design-lead（信息架构/控件状态）+ visual-designer（视觉/密度）双评审；L5 真实 GUI、L6 用户点检由 Lead 组织，Agent 不得替代。
- 决策与证据：D-212 / D-213、`user-annotations-2026-11-25-1608.md`、本 ADR 同名证据短注；索引补登由 Lead 负责。

## 约束

- 本文写域**仅** `docs/design/0027-agent-tools-display.md` 与 `evidence/AGENT-UI-ANNOTATIONS-001/d213-tools-display-design-note.md`；不改产品代码、其它设计文档、todo、任务状态或 README 索引。
- 本轮 T-0016 只追加「决策落地」节与证据短注 `evidence/AGENT-UI-ANNOTATIONS-001/d215-d218-rulings-applied.md`（append-only，不改原注）；不写产品代码 / CSS / 测试 / todo / 任务状态 / 索引。
- 实现任务不得引入协议/团队架构内容；不得复用 D-212 未澄清的边；不得新增顶层页签或 API。
- 「未声明」与「无」必须可区分；失败不得静默降级为空列表；不得伪造 tool 名称或数量。
- 折叠阈值 N0、tools 元素是否含描述字段、跨页签可见性均未由用户指定，列为开放问题，实现前须 Lead / 用户确认。
- 提交须带 `Decision:` 与 `Why:`（不变量 L10）；自报 PASS 不算验收（L2 / 验收 L5–L6）。

## 开放问题（历史表 + D-217 / D-218 收敛结果）

> Q1 / Q2 仍开放且为 P1 前置；Q3 的阈值与默认状态按 D-218 明确留给视觉设计与 L6，本文不定案；其余行保留为历史。D-217 已把「类型 / 数据源 / unknown 态」从原建议升为展示前的硬性前置（见「决策落地」节），相关行已就地标注。

| # | 问题 | 本 ADR 建议 | 影响 |
|---|---|---|---|
| Q1 | 「在 chorus 能够调用的所有 tools」的**权威数据源**是谁？declared 字段、team 配置还是 MCP 工具注册表？当前仓库无此数据 | 先固定 `tools?: string[]` 接口形状；未拍板前所有 Agent 显示 `unknown`，不猜写 **〔D-217 已升为展示前置：当前无 tools 类型/注册表；先定 `AgentTool` 类型、权威源与 unknown 判定，未定前全部 unknown〕** | 决定 P1 能否真正「显示所有 tools」，还是只能显示空态 |
| Q2 | 一个 tool 的粒度与命名：稳定 id、展示名，还是 `mcp:server.tool` 全名？是否带一句话描述？ | 元素为稳定 id，展示名/描述可选；先只显示名称 + 数量 | 影响 chips 宽度与折叠阈值 |
| Q3 | 折叠阈值 N0 取多少、默认展开还是折叠？ | 建议 N0=8、超出折叠；须 visual-designer + L6 确认 **〔D-218：阈值与默认状态留待视觉 / L6，本文不把 N0=8 写成定案〕** | 直接影响「有点乱」是否解决 |
| Q4 | tools 段是否只在概览页签显示？（本 ADR 推荐） | 仅概览；会话/文件引用不重复 | 与 D-210 结果带「跨页签常驻」的取舍不同，须确认不冲突 |
| Q5 | P2「最小含协议测试团队架构」的最小范围：几个成员、几种协议、是否只读原型？ | 另立 ADR；先 1 个测试团队 + ≥1 种协议的可点击原型，看看效果 | 防止与 D-211/D-212/0016 重叠 |
| Q6 | 与 D-212 `detail-edges` 的相邻关系：tools 段放在边区之前是否可接受？ | 放在 `.detail-fields` 之后、`.detail-edges` 之前；边区语义独立处理 | 避免把 tools 误解成出边 |

## 验收清单（供 Lead / 用户点检逐项核验）

- [ ] 本文含用途/状态/日期/读者/关联、职责、边界、设计取舍、依赖、约束、分阶段后续、开放问题与验收清单；**未**改其它 ADR、索引、todo、任务状态或产品代码。
- [ ] Lead 已采纳并登记 D-213 的设计结论；design-lead 与 visual-designer 评审记录齐备（评审通过 ≠ 验收通过）。
- [ ] 本期设计**只含 tools**；协议、协议类型、团队架构图、工具调用过程均未出现在概述段，也未以占位/隐藏形式预置。
- [ ] 四态（有工具 / 明确无 / unknown / 失败-加载）文案与判定条件齐备，`unknown ≠ none`、`failure ≠ empty` 有负控测试设计。
- [ ] 位置明确为概览页签内 `.detail-fields` 之后、`.detail-edges` 之前；无新顶层页签、无新 API、无跨页签重复。
- [ ] 折叠阈值 N0 与 chip 名称截断/tooltip 规则写明；复用既有样式，不新增视觉语言。
- [ ] Q1–Q6 在 P1 实现前有拍板记录；尤其 Q1 权威源未定前不得伪造 tools。
- [ ] P2 明确为**后续独立 ADR + 任务**，未并入本期；D-212 边语义未被借用。
- [ ] L5 真实 GUI 与 L6 用户点检完成后，才由 Lead 关闭相关批注；本 ADR 不代替用户确认。
- [ ] D-217 落地核对：本文明确写出「当前无 tools 类型 / 注册表 / `tools` 字段」，并给出 `AgentTool` 最小类型、`source` 与 unknown 判定；Q1 权威源在 P1 前拍板，未拍板前全部显示 unknown，不伪造工具。
- [ ] D-218 落地核对：tools 列表 + 点击工具打开只读悬浮详情窗；原就地展开已标注为被覆盖；折叠阈值 / 默认状态未在本文定案，交视觉 + L6。

## SUPERSEDE（D-255 / D-256，T-0057）— 概览 tools 段的单容器 accordion

> **状态**：现行展示口径；**只设计、不实现**，L5 / L6 未做，T-0057 不因此标记完成。上文全文（含「决策落地：D-217 / D-218」、职责、边界、设计取舍、分阶段后续、依赖、约束、开放问题与验收清单）**一律保留为历史、逐字未改**；凡与本节冲突，以本节为准，并按下列 `SUPERSEDES` 追溯（D-237 / 不变量 L13，不做兼容补丁）。
> **裁决来源**：[`../../todo/decisions.md`](../../todo/decisions.md) D-255 / D-256；原话留痕 [`../../evidence/AGENT-UI-ANNOTATIONS-001/tools-accordion-and-capability-group-d255-d256.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/tools-accordion-and-capability-group-d255-d256.md)；注册表侧现行契约见 [`0029-tool-registry.md`](0029-tool-registry.md) 的「SUPERSEDE（D-255 / D-256，T-0057）」R30–R35。
> **本轮落地**：只写本 ADR、`0029-tool-registry.md` 与该证据短注的 note additions；未改产品代码、CSS、测试、`team/tools.json`、todo、任务状态或索引。

### S1. 现行展示模型：单一容器，组按钮 + 顶层 tool 按钮（SUPERSEDES「一行 chips / 就地展开 / 双栏」）

- 「概览」页签内 `data-testid="agent-tools"` 是**唯一容器**：顶层同时列出**组按钮**与**顶层 tool 按钮**；点击组后其内部细项在**同一容器**内展开，紧跟该组按钮，不再有左/右两栏。
- 组按钮 = 被绑定的粗组（`granularity = group`）或有被绑定 operation 子项的 `parent` 组；顶层 tool 按钮 = 被绑定的 atomic primitive（独立、无角标）。细项单独绑定仍归入其父组展示（D-234）。
- 点击 tool 仍打开只读悬浮详情窗（D-218 的交互结论保留），但入口是独立顶层按钮或展开区内的按钮，不依赖双栏右栏。

### S2. 状态模型、角标语义与键盘 / aria

- 组件内状态 `expandedGroupId: string | null`，初始 `null`（默认全折叠）；每 agent detail panel mount 一份，切换 agent 重置。
  - 点击组按钮：`expandedGroupId === groupId` → `null`（收起）；否则 → `groupId`（展开，同时隐含收起上一组）。至多一组展开。
  - 点击顶层 tool 按钮：只开详情（`intent:'click'`），**不**改 `expandedGroupId`；展开/收起不改变绑定、不计为调用、不影响浮窗。
- 角标 = 该组**已绑定叶子项数**，按 D-234 口径（`expandsTo` 全计 + 直接绑定子项、按 id 去重、与选中无关）；顶层 tool 按钮无角标。`Tools.<组数>.<项数>` 计数语义不变，展开/收起不改变它。详见 0029 R32。
- aria / 键盘：组按钮为原生 `<button type="button" aria-expanded="..." aria-controls="...">`，角标 `aria-hidden="true"`、可及名称含组名与「<n> 项」；受控区 `role="group"` + 唯一 id + `hidden`（折叠移出可及树，id 仍在 DOM）；tool 按钮可及名称 = 展示名，Enter / Space 原生激活、Tab = DOM 顺序；切换组后焦点留在组按钮，焦点在被折叠区内时先移回；不新增自定义方向键导航。

### S3. 不变量 L13 — 双栏概念删除，无兼容 shim

- 删除 `.agent-tools-columns` / `data-testid="agent-tools-columns"`、`.agent-tools-left` / `agent-tools-left`、`.agent-tools-right` / `agent-tools-right` 标记与 `shell.css` 双栏 grid / `:empty` 规则，以及右栏写入路径；不保留隐藏 wrapper、别名属性、双渲染路径或「旧 reader 还需要」理由。
- 旧「一行 chips / 就地内联展开 / N0=8 折叠阈值」在 D-218 已被覆盖，本轮进一步明确其历史地位：只作 ADR / 证据 / supersede 留痕，不作为现行配置。折叠阈值的旧候选不再适用（现行默认 = 全折叠，点击展开）。

### S4. 能力类别标签（D-255）与保留项（D-234 / D-244 / D-247 / D-248）

- 详情「能力类别」显示**组级身份**：`chorus.evidence.read → evidence`、`chorus.decision.create → decision`、`primitive.read → primitive`；从 `parent` / `granularity` / `name` 派生，未解析显示 `未记录`，**禁止**细项串 `evidence.read` 等；完整算法与 `SUPERSEDES` 见 0029 R30。
- **D-234**：组数 / 项数按 R32 原样保留，仅载体改为单容器；**D-244**：悬停任何组/tool 按钮不得关闭、替换、降级、重排 `unpinned` / `pinned` / `minimized` 详情窗，hover 预览只在无持久窗时创建；**D-247**：浮窗仍为程序级多窗口基础设施，上限 10、逐窗 record、去重激活 → 回收唯一瞬态 → 显式拒绝、绝不静默关闭 pinned，展开组不创建/关闭窗口；**D-248**：详情只读声明事实、缺失 `未记录`、无执行声明。
- 不新增顶层页签、不新增 API、不把展开当调用、不改动四态集合。

### S5. 测试与验收（L5 / L6）

- 单测（后续任务编写）：初始全折叠；点组展开 / 切组 / 再点收起；点 tool 不改 accordion 且走 `intent:'click'`；角标与 `Tools.<组数>.<项数>` 按 D-234、展开后不变；能力类别 `evidence.read → evidence` 且细项串负向断言；L13 负向断言无双栏标记/CSS；`aria-expanded` / `aria-controls` / 唯一 id / 焦点保留；D-244 持久 hover 与 D-247 十窗回归。
- L5（Lead 真实 DSH / Electron 会话 + 截图 / 日志）：单容器 → 角标对账 → 点组展开 → 切组 → 收起 → 点 tool 详情显示 `evidence` → 无关 hover 下已固定窗存活 → 10 窗上限拒绝。
- L6（用户点检，Agent 不得替代）：确认组级能力类别、单容器 accordion、角标数量、无双栏、浮窗未被误关；D-255 / D-256 不因本 ADR 关闭。
- **决策留痕（L10）**：
  ```
  Decision: D-256 以单容器 accordion 革命式替换 Tools 双栏（组/顶层 tool 按钮、角标=D-234 叶子数、至多一组展开、点击 tool 开详情）；D-255 详情能力类别归一到组级身份，禁细项 ID；按 L13 删除双栏 markup/CSS 且无 shim；保留 D-234/D-244/D-247/D-248；本轮只改 ADR/证据。
  Why: 用户明确撤回双栏并纠正类别语义，保留左右栏或细项串即为双语义/兼容污染；单容器 + 至多一组展开收敛信息密度，角标复用 D-234 避免两套计数。设计通过不等于验收，L5/L6 由 Lead/用户执行。
  ```

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-25 | 首版（design-lead，T-0015 / D-213）：tools 优先、协议团队架构后置；只设计不实现。 |
| 2026-11-25 | 应用 D-217 / D-218（design-lead，T-0016）：明确 Chorus 当前无 tools 类型/注册表，先定义 `AgentTool` 最小类型、数据源与 unknown 态；tools 列表 + 点击工具打开只读悬浮详情窗；折叠阈值/默认状态留待视觉/L6；原正文与开放问题表保留为历史，不含实现。 |
| 2026-11-27 | SUPERSEDE（product-architect，T-0057 / D-255 + D-256）：S1 单容器 accordion（组/顶层 tool 按钮）替换 chips/就地展开/双栏；S2 状态模型、D-234 角标与 aria/键盘；S3 L13 删除双栏 markup/CSS、无 shim；S4 组级能力类别与 D-234/D-244/D-247/D-248 保留；S5 测试与 L5/L6。全文历史保留，只改本 ADR / 0029 / 证据，不实现。 |
| 2026-11-27 | 追加 SUPERSEDE（product-architect，T-0060 / D-258）：S6 点名 t0031/t0051 必须删除并改写的旧断言、禁 supplement-only 留存；S7 固定 B4 派生通路（首选 `popover.open` 边界预计算，备选安全 byId 上下文），未解析=未记录、无 `tags.capability` 回退、无字符串前缀派生；S8 冻结预算 182/1989 的模块分配、surgical DOM 更新/focus restore 与「pin 冻结值、禁旧预算」测试。全文逐字保留，只改本 ADR / 0029 / 证据，不实现。 |

## SUPERSEDE（D-258 / T-0060）— dev-reviewer B3 / B4 / B5 的展示侧清除

> **状态**：现行展示侧实现前置口径；**只设计、不实现**，本轮未改产品代码、CSS、测试、`team/tools.json`、`team/agent-bindings.json`、`todo/`、任务状态或索引；L5 / L6 未做，T-0060 不因此标记完成。上文全文（含 S1–S5 与更早所有历史段）**保留为历史、逐字未改**；凡与本节冲突，以本节为准（D-237 / 不变量 L13，不做兼容补丁）。
> **来源**：[`../../todo/decisions.md`](../../todo/decisions.md) D-258；[`../../.chorus/reviews/REV-T-0057-dev-reviewer.md`](../../.chorus/reviews/REV-T-0057-dev-reviewer.md) §2 B3/B4/B5、§3 行数预算核算；证据映射追加节 [`../../evidence/AGENT-UI-ANNOTATIONS-001/tools-accordion-implementation-blockers-d258.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/tools-accordion-implementation-blockers-d258.md)；注册表侧权威落点为 [`0029-tool-registry.md`](0029-tool-registry.md) R36–R38。
> **本轮落地**：只写本 ADR、`0029-tool-registry.md` 与该证据短注的 append-only note additions；未改 `src/`、CSS、测试、registry、`todo/`、任务状态或索引。B1（schemaChange 现行块）、B2（Lead 亲跑 R1）、B6（L5 CDP 阻断）不在本 ADR 写域内，仍按评审原文由 owner 清除，本 ADR 不写成已通过。

### S6. B3 — 旧测试正向锁定的删除/重写（禁止 supplement-only 留存）

- 下列断言在 `tests/unit/t0031-agent-tools-ui.test.ts` 与 `tests/unit/t0051-declared-detail-fields.test.ts` 中**正向 pin 了已被 D-255 / D-256 删除的语义**，实现任务必须**就地删除或重写**，不得「新增 accordion/组级类别测试 + 保留旧断言并存」：
  - `t0031:75` `describe('T-0031 / D-229 two-column behavior', …)` —— 整块改为单容器 accordion 行为块（S1 / R31）。
  - `t0031:79` `it('renders left groups and an initially empty right column', …)` —— 标题与断言一并重写为「顶层组按钮 + 同容器折叠区默认 `hidden`」。
  - `t0031:81` `expect(markup).toContain('data-testid="agent-tools-columns"');`
  - `t0031:82` `expect(markup).toContain('data-testid="agent-tools-left"');`
  - `t0031:83` `expect(markup).toContain('data-testid="agent-tools-groups"');`
  - `t0031:84` `expect(markup).toMatch(/data-testid="agent-tools-right"><\/div>/);`
  - `t0031:85` `expect(markup).not.toMatch(/data-testid="agent-tools-right">[^<]*data-tool-id/);`
  - `t0031:147` `it('shows the reason in the right column without fabricating a tool or a numeric count', …)` —— 「right column」改为单容器内原因区，负向断言保留。
  - `t0031:250` `it('pins the two-column CSS and the Chorus-native popover baseline without growing the ratchet', …)` —— CSS 断言块重写。
  - `t0031:252` `expect(css).toMatch(/\.agent-tools-columns\s*\{[^}]*display:\s*grid/);`
  - `t0031:253` `expect(css).toMatch(/\.agent-tools-right:empty\s*\{[^}]*display:\s*none/);`
  - `t0051:63` `expect(detail[1].value).toBe(tool.tags.capability.join(' / ')); // tools[].tags.capability` —— 细项能力串断言删除，改为按 R30 / S7 的组级派生值断言，并加「细项串不出现在能力类别字段」负向断言。
  - 完整逐条清单（含预算行改写）以 [`0029-tool-registry.md`](0029-tool-registry.md) R36 为准；本节的 `t0031:29`「3 left groups」措辞也改为「3 顶层按钮」，计数结论 `Tools.3.4` 不变。
- **L13 翻转**：旧断言必须从「**有**双栏标记 / **有** grid / `:empty`」翻转为「**无** `agent-tools-columns` / `-left` / `-right`、无双栏 grid 选择器、无 `:empty` 隐藏规则、无 shim 标识」（R33 / S3）。保留任何双栏正向或细项能力正向断言 = 双语义污染，判为未清除。
- 本 ADR 不写测试文件；上述为实现任务的**写域内显式待办**，不是本轮已完成的改动。

### S7. B4 — 组级派生展示值的精确通路（首选 `popover.open` 边界预计算）

- **首选路径（a，设计默认）**：在 `src/desktop/renderer/shell/content/agent-tools-ui.js` 的 `popover.open` 边界（`onClick` 的 `intent:'click'` 与 `onPointerOver` 的 `intent:'hover'` **两处都要**）预计算**渲染派生展示值** `capabilityCategoryDisplay`，随 `open()` 传入并以 renderer-only 字段进入 `popoverMarkup` → `toolDetailMarkup(tool, derived)` 的第二参数；`markup.js` 的「能力类别」reader 只读该派生值，缺省一律 `未记录`。该派生值是**渲染派生、非新权威**：不写回 `team/tools.json`、不持久化、不是 `runtime-verified`、不改变 `tags.capability` 的绑定/筛选语义。
- **派生算法（唯一口径，R30）**：按 id **精确解析** `registry.tools` 索引（`Object.create(null)` 之类的纯索引，不按名称/前缀模糊匹配）→ `granularity = operation` 取 `parent` 精确解析到组条目后取该组 `name`；`granularity = group` 取自身 `name`；`granularity = atomic`（primitive）取 `primitive`；组条目不存在、`parent` 悬空或组条目无 `name` ⇒ **`未记录`**。
- **去前缀对象写死**：`group.name` 现已是裸 `evidence` / `decision` / `task`，命名空间前缀只在 `id` 上；因此只允许取**已精确解析的组条目自身的 `name`**，**禁止**对 `operation.id` / `parent` 字符串做任何截取（含 `replace(/^chorus\./,'')`、`split('.')[0]`、去 `.read` 后缀等「字符串前缀派生」）——那会在 parent 悬空时仍产出标签，违反「未解析 ⇒ 未记录、不臆造组名」（design-lead N3 同点）。
- **禁止 `tags.capability` 回退**：派生值不存在时显示 `未记录`，**不得**写 `derived ?? tool.tags.capability` 或任何细项串兜底；`tags.capability` 仅保留给绑定/能力筛选，不进该字段。
- **备选路径（b）**：若实现选择「安全传入 registry/byId 查找上下文」，必须是**调用点注入、精确 id 查找、只读、无全局 registry 单例**，并满足同一套派生算法与三条禁令；不得波及 `popoverMarkup` 的 24 处测试调用去伪造旧语义。设计默认仍为 (a)；若选 (b)，须在实现任务说明中写清入参来源与去前缀对象后再派发。
- **SUPERSEDES**：S4 中「从 `parent` / `granularity` / `name` 派生」只给了算法、未给传参/预计算口径；本节固定通路。无论哪条路径，必须带 R35 第 3 项负向断言（细项串不得出现在能力类别字段）与 `parent` 未解析 ⇒ `未记录` 的正向断言。

### S8. B5 — 冻结预算内的模块分配、surgical DOM 与 focus 恢复

- **模块归属（冻结值不可放宽）**：

  | 模块 | 冻结 / 上限 | 本轮归属（accordion state / aria / badge / focus） |
  |---|---|---|
  | `src/desktop/renderer/shell/content/agent-tools-ui.js` | **182 / 300**（当前实测 182） | 唯一持有 `expandedGroupId`（每 mount 一份，初始 `null`）；组按钮 / 顶层 tool 按钮 markup；`aria-expanded` / `aria-controls` / `aria-hidden` / `role="group"` / `hidden`；角标 = D-234 叶子数；toggle / 切组 / 收起事件委托；`popover.open` 派生值预计算（S7）；**焦点恢复**。不得净增行；若 182 行放不下，按 L12 在同目录新建 ≤300 行模块承载 expand/collapse 逻辑，不得抬高旧文件上限。 |
  | `src/desktop/renderer/shell/content/popover/markup.js` | 98 / 300（新文件上限） | 只渲染五声明字段行；「能力类别」行读 S7 传入的派生值；不访问 registry、不做 byId、不读 `tags.capability`。空间充足，不是行数瓶颈。 |
  | `src/desktop/renderer/shell/shell.css` | **1989 / 1995**（当前实测 1989） | 删除 `shell.css:948–950` 双栏 grid / `:empty` 规则（腾出 3 行）；新增折叠区 / 角标 / `hidden` 样式必须**净减或持平且 ≤1989**；不得恢复 `.agent-tool-detail` 旧视觉或 `resize: both`。 |
  | `tests/unit/t0031-*.test.ts`、`tests/unit/t0051-*.test.ts` | ≤400 | 按 S6 / R36 就地改写，并新增下列预算 pin 与 no-retention 断言。 |

- **surgical DOM 更新（首选，避免焦点丢失）**：组按钮 toggle / 切组 / 收起时**不调用** `setHostInner`（`agent-tools-ui.js:123–129` 的整体 `innerHTML` 替换会丢焦点）；只对受控按钮/区做局部变更——设置 `aria-expanded`、切换受控区 `hidden`、保持 `aria-controls` 目标 id 在 DOM（折叠时仍可解析，靠 `hidden` 移出可及树）；被点组按钮保持 DOM 节点不变 ⇒ 焦点天然保留。若焦点位于将被折叠的区内，先 `groupButton.focus()` 再置 `hidden = true`。
- **fallback focus restore**：任何必须整段重绘的路径（首载 / 切 agent / 进入 failed 态）在 `setHostInner` 前记录 `document.activeElement` 的 `data-tool-group` / `data-tool-id`，重绘后按同一键在新 DOM 中恢复焦点；目标已不存在时把焦点落到 `data-testid="agent-tools"` 容器（程序化焦点，不新增 tab stop）。两者都要满足 R31「焦点留在组按钮 / 折叠区内先移回」。
- **pin 冻结值与禁旧预算（测试）**：
  - `t0031` 原 `:262–267` 的 `≤300` / `≤1995` 改为 `lineCount(MODULE) ≤ 182`、`lineCount(CSS) ≤ 1989`、`lineCount(PANE) ≤ 267`、本文件 `≤400`；并断言测试源码**不再出现** `≤300`（对本模块）、`1995`、`1991` 作为这些文件的预算字面量。
  - `t0051:197` 的 `lineCount(CSS) ≤ 1991` 改为 `≤ 1989`，并断言不再出现 `1991` / `1995` 旧预算字面量。
  - 新增 L13 负向断言（无双栏标记 / CSS）与 aria / 焦点断言并入 R35 第 4、5 项；「测试全绿」不得被写成 L12 合规证明，除非 pin 的是 182 / 1989。
- **决策留痕（L10）**：
  ```
  Decision: D-258 展示侧按 L13 就地删除 t0031/t0051 的正向双栏与细项能力断言，禁 supplement-only 并存；B4 派生值首选在 popover.open 边界预计算（hover/click 两处），精确解析组条目 name、去前缀对象为组 name、未解析=未记录、无 tags.capability 回退、无字符串前缀派生；B5 按 182/1989 冻结预算分配 state/aria/badge/focus，toggle 用 surgical DOM 更新或重绘后 focus restore，测试 pin 冻结值并禁旧预算 300/1995/1991。
  Why: 旧断言留在文件里即为双语义/兼容污染；细项串冒充类别与前缀截取会在 parent 悬空时臆造组名；整体 innerHTML 重绘丢焦点直接违反 R31；测试只 pin 300/1995/1991 无法证明 L12 棘轮不增长。设计通过 ≠ 验收，L5/L6 由 Lead/用户执行。
  ```
