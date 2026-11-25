# 0025 — Agent 结果消息上提一层：以详情内容窗格为归属层

> **用途**：解读用户批注 `ann-mwvud58z-288d417a`（D-210），把 `div.agent-command-result.is-markdown`（命令结果消息）从 `section.agent-session` 再上提一层后的**目标 UI 结构**写成可执行设计。本 ADR **只设计、不实现**。
> **状态**：设计解读完成（design-lead，2026-11-25）；待 Lead 采纳与 design-lead / visual-designer 评审；**未授权实现**。L5（真实 GUI）与 L6（用户点检）尚未进行，设计通过不等于验收通过。
> **日期**：2026-11-25
> **读者**：Lead、dev-implementer、dev-reviewer、visual-designer、todo-curator、用户。
> **关联**：[`README.md`](README.md)、[`0024-agent-session-detail.md`](0024-agent-session-detail.md)（D-196～D-209）、[`../../todo/decisions.md`](../../todo/decisions.md) D-206 / D-209 / D-210、[`../../evidence/AGENT-UI-ANNOTATIONS-001/user-annotations-2026-11-25-1608.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/user-annotations-2026-11-25-1608.md)、[`../../evidence/AGENT-UI-ANNOTATIONS-001/d210-result-layer-design-note.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/d210-result-layer-design-note.md)、`src/desktop/renderer/shell/content/agent-detail-content.js`、`src/desktop/renderer/shell/shell.css`。

## 职责

- 把 D-210 的方向性原话「把这一段消息也解放出来到上一层 ui 结构」解释成**唯一、可执行的 DOM 层级目标**，供后续实现任务与评审引用。
- 规定结果消息节点在目标层的位置、身份绑定、与 `section.agent-session` / `form.lead-composer` 的关系、命令切换时的生命周期，以及必须保留的既有约束（Markdown、一屏一命令、不伪造内容、不新增包装）。
- 给出实现前必须满足的验收清单；不改写产品代码、CSS、测试、todo 或任务状态。

## 边界

- **设计 ADR**：不产生产品代码改动；任何 DOM/CSS/测试变更由后续 dev-implementer 任务完成并重新评审。
- 只处理 D-210 点名的**结果消息节点** `div.agent-command-result`；`agent-command-head` / `agent-command-text` / `agent-command-process` / `agent-command-meta` 与 `form.lead-composer` **位置不变**（仍留在 `section.agent-session` 内）。
- 不重开 D-194（Markdown 渲染）、D-195（真实运行状态）、D-204（历史栏仅限会话页签）、D-205（覆盖式浮层）、D-206 / D-209（无包装、扁平同层）中未被 D-210 明确覆盖的结论。
- 不覆盖 D-211 / D-212 / D-213（状态机页签、边语义、tools 展示），三者另立 ADR。
- 批注是方向性要求，不是批准的视觉稿；本 ADR 给出的是**推荐目标层级**，最终以用户 L6 点检为准。

## 设计取舍

### 「上一层」的精确定义

D-209 之后，结果节点已是 `section.agent-session` 的**直接子节点**、与 `form.lead-composer` 同级。D-210 要求「再上提一层」，因此目标只能是其**父级 DOM 祖先**，即 Agent 详情内容窗格根节点 `section.content-pane.agent-detail-content`（`data-testid="agent-detail"`）。

```text
当前（D-209 已实现）
section.content-pane.agent-detail-content[data-testid=agent-detail]
├─ div.agent-detail-tabs[role=tablist]
├─ div.agent-detail-history-bar[data-testid=agent-detail-history-bar]
├─ div[data-agent-detail-panel=overview]
├─ section.agent-session[data-testid=agent-session][data-agent-detail-panel=session]
│  ├─ header.agent-command-head        ← 命令身份/状态
│  ├─ div.agent-command-text           ← 发出的消息
│  ├─ div.agent-command-result         ← 结果消息（用户批注对象）
│  ├─ div.agent-command-process        ← 可证过程
│  ├─ div.agent-command-meta
│  └─ form.lead-composer               ← 输入框
└─ section.agent-files-section[data-agent-detail-panel=files]
```

```text
目标（D-210 本 ADR）
section.content-pane.agent-detail-content[data-testid=agent-detail]
├─ div.agent-detail-tabs[role=tablist]
├─ div.agent-detail-history-bar[data-testid=agent-detail-history-bar]
├─ div.agent-command-result[data-testid=agent-command-result]   ← 上提一层：窗格级「当前结果」带
│                                                                （data-agent-command-part + data-command-id）
├─ div[data-agent-detail-panel=overview]
├─ section.agent-session[data-testid=agent-session][data-agent-detail-panel=session]
│  ├─ header.agent-command-head
│  ├─ div.agent-command-text
│  ├─ div.agent-command-process
│  ├─ div.agent-command-meta
│  └─ form.lead-composer               ← 输入仍在会话区
└─ section.agent-files-section[data-agent-detail-panel=files]
```

- **确切目标容器**：窗格根 `section.content-pane.agent-detail-content`（`data-testid="agent-detail"`），不是 `section.agent-session`，也不是更外层的 app/tab shell。
- **确切目标位置**：紧跟详情头部（`agent-detail-tabs` + `agent-detail-history-bar`）之后、三个 `[data-agent-detail-panel]` 面板之前，作为窗格级「当前结果」带。它是窗格根的直接子节点，与 `section.agent-session`、overview / files 面板同级。
- **视觉层**：结果仍是**一条裸 `div.agent-command-result`**，不新增任何容器；保留其有界滚动（`max-height` + `overflow:auto`，避免长结果把输入区挤出视口）与 Markdown 结果样式。窗格根是 `.agent-detail-content { overflow:auto }` 滚动容器，结果带处于该滚动流内，位于 sticky 历史栏之下。`.is-markdown` 是 `renderMarkdownInto()` 加上的**渲染状态类**，不是结构身份；结构不得依赖它。

### 结果内容与 `section.agent-session` / `form.lead-composer` 的关系

- **输入／输出分离**：`section.agent-session` 保留「命令侧」——命令头（身份、状态、时间）、发出的文本、可证过程、meta 与输入框 `form.lead-composer`；上提后的结果节点是「答案侧」，作为窗格级首类输出，不再埋在会话页签的详情簇里。这正是「也解放出来」的语义：把答案从命令详情簇里释放为窗格级结构。
- **同一命令绑定**：结果节点保留 `data-agent-command-part` 与 `data-command-id`，且必须等于会话区 `agent-command-head` 的 `data-command-id`。输入（composer 提交）→ 输出（结果带）由 `command.id` 配对；历史切换 / 轮询刷新时，会话区节点与结果节点**原子地来自同一个 `command` 对象**，禁止出现结果带与命令头不同步的陈旧答案。
- **无新包装、可被原地替换**：结果节点仍是 `data-agent-command-part` 节点，实现需用窗格级稳定插入锚点（例如 `historyBar.after(node)` 或首个面板 `.before(node)`）替换它；**不得**为定位而新增 wrapper / slot 元素（用户多次明确「不要再外包」）。
- **内容真实性**：结果文本只取自 `resultOf(command)`（D-194 同一来源），经 `renderMarkdownInto()` 渲染；渲染失败降级纯文本。无结果 / 读取失败时，结果带**移除或显示明确空态**，不得伪造答案、思考链或工具过程。

### 生命周期与作用域取舍

- 结果带随当前命令变化：历史行切换 → `selectArchive` 重渲染；轮询到终态 → 同一刷新周期更新结果带；无结果命令 → 结果带清空。
- **推荐作用域**：结果带是窗格级、跨页签常驻的「当前答案」，不随 `setDetail()` 的面板显隐而隐藏。理由：它已不属于任一页签面板，而是窗格级结构；「解放到上一层」意味着答案不再由「会话」页签独占。
- **弃选方案**：
  - 留在 `section.agent-session`（D-209 现状）——D-210 明确否定，不采用。
  - 提到整个 app / tab shell 根节点——越过两级，脱离 Agent 详情与 `command.id` 归属，破坏一屏一命令与 per-agent 语义，不采用。
  - 新增 wrapper/slot 容器——用户反复否决「外包」，不采用。
  - 仅用 CSS 视觉上提（sticky/absolute 伪造层级）——用户反复要求真实 DOM 层级，伪结构不通过 L6，不采用。

## 依赖

- 运行时数据源：`/api/commands` 与 `command.result.result / error`（与 D-194 同源）；状态与过程沿用 D-195 / ADR-0024 的可证事件，不新增数据源。
- 渲染复用：共享 `renderMarkdownInto()`（`content/markdown-result.js`）与其 `.is-markdown` 状态类；`renderCommandProcess()` 过程时间线。
- 实现载体：`agent-detail-content.js` 的 `commandDetailNodes()` / `commandDetailMarkup()` / `replaceDetailNodes()` / `renderCommands()` / `sessionMarkup()`，以及 `shell.css` 的 `.agent-command-result` / `.is-markdown` 规则。后续实现任务须把结果节点的插入锚点与其余四个详情节点**分离**。
- 既有测试：`t0011`、`ui38`、`t0006`～`t0010` 中对结果节点嵌套位置的断言被 D-210 覆盖，须由实现任务更新（改断言而非删测试），并新增针对窗格级直接子节点的 pin。
- 决策与证据：D-209 证据说明、`user-annotations-2026-11-25-1608.md`、本 ADR 的同名短注。

## 约束

- 本任务写域仅限 `docs/design/0025-agent-result-layer.md` 与 `evidence/AGENT-UI-ANNOTATIONS-001/d210-result-layer-design-note.md`；**不改**产品代码、其它设计文档、todo 与任务状态。
- 保留 D-194 Markdown 渲染（禁止回到 `<pre>` 纯文本）、D-204 历史栏仅会话页签、D-205 覆盖式浮层、D-208 不透明背景、D-206 / D-209 无包装扁平结构；本 ADR 只覆盖结果节点的**归属层级**。
- 一屏一命令：结果必须对应当前 `command.id`，切换历史时不得残留旧答案。
- 不新增包装节点；`data-testid="agent-command-result"` 与 `data-agent-command-part` 保留，便于机器验证与原地替换。
- 实现前后都需 design-lead + visual-designer 评审；**L5 真实 GUI 与 L6 用户点检**完成后才能由 Lead 关闭批注；自报 PASS 不算验收。
- 用户原话未指定跨页签可见性与结果带在头部面板间的精确次序；这两项是本 ADR 的开放问题（见下），实现前须由 Lead / 用户确认，不得自行臆断。

## 验收清单（供后续实现与评审逐项核验）

- [ ] `div.agent-command-result[data-testid="agent-command-result"]` 是 `section.content-pane.agent-detail-content[data-testid="agent-detail"]` 的**直接子节点**，不在 `section.agent-session` 内。
- [ ] 未引入任何新 wrapper / slot 元素；结果节点与 `section.agent-session`、overview / files 面板同级。
- [ ] `form.lead-composer` 及 `agent-command-head/text/process/meta` 仍留在 `section.agent-session` 内，位置未被本 ADR 改动。
- [ ] 结果节点保留 `data-agent-command-part` 与 `data-command-id`，且与当前命令头 `data-command-id` 一致；历史切换 / 轮询后结果不陈旧。
- [ ] Markdown 仍经 `renderMarkdownInto()` 渲染并带 `.is-markdown`，失败降级纯文本（D-194）。
- [ ] 结果带保持有界滚动，不把输入区挤出视口；`.is-markdown` 不被当作结构身份。
- [ ] D-204 / D-205 / D-208 的历史栏与浮层行为无任何回归。
- [ ] `t0011` / `ui38` / `t0006`～`t0010` 相关断言按新结构更新（未删测试），并新增窗格级直接子节点 pin。
- [ ] design-lead + visual-designer 评审记录齐备；L5 真实 GUI、L6 用户点检完成后才关闭批注。
- [ ] 本 ADR 的实现任务未夹带产品代码之外的改动到 todo / 任务状态。

## 开放问题（实现前须确认）

1. **跨页签可见性**：结果带是否应在概览 / 文件引用页签也常驻显示（本 ADR 推荐）？还是仅在「会话」页签显示、但 DOM 仍在窗格级？后者需额外 `hidden` 切换，且与 D-204「历史栏仅会话页签」的取舍不同，须用户 L6 定论。
2. **头部面板间的精确次序**：结果带放在 sticky 历史栏之后、面板之前（本 ADR 推荐），还是紧贴 `section.agent-session` 之前？二者同为窗格级一层，视觉权重不同，须 visual-designer 与用户确认。
3. **无结果命令的空态**：结果带是直接移除，还是保留一条「暂无结果」窗格级空态文案？不得伪造内容。

---

## 决策附录（append-only）：D-219 — 回复自然铺开、整页签滚动（2026-11-25）

> **性质**：本附录为**追加决策记录**，只登记 D-219 对本文既有「有界滚动」条款的覆盖。以上正文（含 D-210 设计取舍、验收清单与开放问题）**逐字保留为历史**，不删改、不回填；被推翻的条款在下表显式标注，不得再作为实现或验收依据。除 D-219 明确覆盖的部分外，本文其它决策保持不变。
> **决策源**：[`../../todo/decisions.md`](../../todo/decisions.md) D-219（用户批注 `ann-mwvziyee-729d5e52`，2026-11-25 18:32：「还是没做到我的要求，我的要求是这整个页签可以上下滚动，agent的回复直接铺开在页面」）。
> **事实源**：[`../../evidence/AGENT-UI-ANNOTATIONS-001/annotation-page-scroll-natural-reply-d219.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/annotation-page-scroll-natural-reply-d219.md)、[`../../evidence/AGENT-UI-ANNOTATIONS-001/t0021-whole-pane-scroll.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/t0021-whole-pane-scroll.md)、[`../../evidence/AGENT-UI-ANNOTATIONS-001/t0022-adr0025-d219-sync.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/t0022-adr0025-d219-sync.md)，以及实现提交 `abe04da`（`fix(ui): flow agent reply in pane without result scroll (D-219)`）。

### 覆盖条款（现行效力）

| 条款 | 效力 |
|---|---|
| `div.agent-command-result` **不得有内部** `max-height` / `overflow`（含 `overflow-y`）、高度上限或 line-clamp / 截断 | **生效（D-219）** |
| agent 回复按内容**自然铺开**（natural flow），不压缩为定高结果框 | **生效（D-219）** |
| 垂直滚动由 **Agent 详情内容窗格**（`.agent-detail-content` / `.content-pane`）承担，为唯一滚动容器 | **生效（D-219）** |
| 正文 §设计取舍「保留其有界滚动（`max-height` + `overflow:auto`，避免长结果把输入区挤出视口）」与 §验收清单「结果带保持有界滚动，不把输入区挤出视口」 | **被 D-219 明确推翻**；仅作历史保留，**不得**作为实现或验收依据 |

### 未被 D-219 覆盖、继续生效的约束

- 结果节点仍是 `section.content-pane.agent-detail-content` 的直接子节点，位于历史栏之后、面板之前；仅「会话」页签可见；无结果直接移除（D-210 / D-214①③）。
- `data-testid="agent-command-result"` / `data-agent-command-part` / `data-command-id` 保留且与当前命令头一致；`renderMarkdownInto()` 与 `.is-markdown` 继续作为渲染状态类；历史切换 / 轮询终态同周期同步（D-194 / D-209）。
- 不新增 wrapper / slot，不用 `position:absolute/fixed/sticky` 伪造层级，不回退到结果框内滚动（D-206 / D-209 / D-219）。
- D-214② 已拍板次序为 tabs → 历史栏 → 结果带 → 内容面板；本附录不动该次序，也不重开正文开放问题。

### 验收口径（仅替换正文中被推翻的滚动项）

- [ ] `.agent-command-result` 规则块无 `max-height` / `overflow` / `overflow-y` / 高度上限 / line-clamp；结果按内容自然增高（`flex:0 0 auto` 或等价手段）。
- [ ] 长回复可在 Agent 详情内容窗格内完整滚动查看；滚动条出现在窗格而非结果框内；无内层滚动容器。
- [ ] L5 真实 GUI 与 L6 用户点检仍是关闭批注的前置条件；本附录只同步设计口径，**不代表验收通过**。

**Decision:** 以 append-only 附录登记 D-219 对本文「有界滚动」条款的覆盖——取消结果内部 `max-height/overflow`、回复自然铺开、由 Agent 内容窗格承担唯一垂直滚动；正文旧文保留为历史并显式标注被推翻。

**Why:** D-219 来自用户 2026-11-25 18:32 的原话否决，T-0021 已按此实现并在证据中登记文档漂移；正文是 D-210 的历史设计记录，直接改写会抹掉决策链，追加并显式 supersede 才能同时满足「现行口径唯一」与「历史可追溯」。
