# T-0007 实现证据 — ann-mwvo1ryu-622d5565 / D-203 tabs 下方独立历史栏

> **用途**：登记 T-0007 的提交、源文件哈希、门禁结果与未决风险（append-only）。
> **用户原话**：`历史记录下拉列表做在这个栏下方的一个栏`（批注指向 `agent-detail-tabs`：概览 / 会话 / 文件引用）。
> **关联**：[`README.md`](README.md)、[`annotation-ann-mwvo1ryu-d203.md`](annotation-ann-mwvo1ryu-d203.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-203、`../../docs/design/0024-agent-session-detail.md` D-203 修订。
> **记录时间**：2026-11-25T13:17:52.1093471+08:00。
> **状态**：实现已提交；T-0007 **未完成**（未标记 complete，批注保持 open，待重新 dev / design / visual 评审与用户点检）。
> **重要边界**：T-0006 的「Session 内部顶栏」位置被 D-203 覆盖；T-0006 的三类评审与任何 approve **均未**作为本实现的批准依据，不得用于关闭本批注。

## 职责

把历史记录下拉控件从 Session 内部顶栏移到 Agent 详情页 `agent-detail-tabs` 下方的独立一栏，位于 tabs 与内容面板之间、Session 滚动区之外；点击展开历史列表，点击行切换唯一当前命令详情，保留一屏一命令（D-196）。

## 边界

只改 `agent-detail-content.js` 的模板/渲染接线、`shell.css` 样式、`tests/unit` 测试与本证据目录；不写 `docs/`、`todo/`、`.chorus/`、其他 `evidence/` 子目录或他人写域。产品 JS 行数保持 297 行（≤300 且与既有基线一致），未新增视觉 token。

## 依赖

`src/desktop/renderer/shell/content/agent-detail-content.js`、`src/desktop/renderer/shell/shell.css`、`tests/unit/t0007-history-bar-below-tabs.test.ts`、`tests/unit/t0006-history-topbar.test.ts`、`tests/unit/ui38-agent-session.test.ts`。

## 设计取舍

- 新增纯函数 `historyBarMarkup(older, historyOpen)` 产出 `.agent-detail-history-bar`，内部复用 D-202 的 `commandTopBarMarkup`（圆角矩形 `--radius-md` 按钮 + 点击下拉列表），不复制按钮/菜单逻辑。
- 新增纯函数 `detailHeaderMarkup(detailKind, older, historyOpen)` = `tabsMarkup()` + `historyBarMarkup()`；`mountAgentDetailContent` 对 Lead 用它渲染页头，因此历史栏是 tabs 的**紧邻兄弟节点**、位于首个 `data-agent-detail-panel` 之前。非 Lead 仍只渲染 tabs（无历史命令，不出现空控件）。
- `sessionMarkup()` 不再包含 `data-testid="agent-command-topbar"`；`.agent-command-shell` 直接容纳 `.agent-command-list` 滚动区，命令详情在其中独立滚动。
- `mountLeadSession` 取到稳定的 `.agent-detail-history-bar` 节点：`renderCommands()` 把 `historyBarMarkup(older, historyOpen)` 写入历史栏、把 `commandDetailMarkup(current)` 写入 Session 滚动区。点击/键盘委托从旧的 shell 上移到稳定的 `element`，轮询 `refresh()` 重渲染后接线仍有效；下拉菜单查询改为从 `historyBar` 定位。
- CSS 新增 `.agent-detail-history-bar`（`flex:0 0 auto`，非滚动；其内部 `.agent-command-topbar` 覆盖为 `position:static`，显式脱离 D-202 的 sticky-in-shell 形态）；保留 D-202 的圆角矩形/描边/下拉样式规则。
- `aria-expanded`、`aria-controls`、`hidden`、`role="button" tabindex="0"`、Enter/Space、唯一 `<button>`、一屏一命令与行切换语义全部保留。

## 提交与哈希

| 项 | 值 |
|---|---|
| 实现提交（短） | 见文末「提交后追加」 |
| 实现提交（完整） | 见文末「提交后追加」 |
| 提交标题 | `feat(ui): put history dropdown in standalone bar below agent detail tabs (D-203)` |
| 提交含 `Decision:` | 是（tabs 下方独立栏、Session 滚动区外、圆角矩形按钮、点击展开、行切换单一详情、一屏一命令、T-0006 评审不作批准） |
| 提交含 `Why:` | 是（用户新批注明确页面层级位置，D-203 覆盖 D-202 的 Session 内顶栏；连续布局否决后 L6 原话优先） |
| `src/desktop/renderer/shell/content/agent-detail-content.js` | `cb814d1c44138f023d2d9b99d7dadd67678d31aa47085b5db66bffd01ad9a18d`（297 行） |
| `src/desktop/renderer/shell/shell.css` | `d21c2ece27eae2e975485e8199969603058e431b9c5cabe3ed8bada766389d80` |
| `tests/unit/t0006-history-topbar.test.ts` | `72e13c5f78741c67817c8843e3b72bacf52c420467560ab92ae969aeba13af7d` |
| `tests/unit/ui38-agent-session.test.ts` | `8766d02286c41353ba9ac8550466ea435b8d6f4bd8a1561dfc7808b8c0d0bd23` |
| `tests/unit/t0007-history-bar-below-tabs.test.ts` | `f87ec9d6edbd92896190e8635b4968ee9b391459ca4d47b38a3732c850e1a3e5` |

> 两个既有测试文件只更新了被 D-203 覆盖的「顶栏写入 shell」断言（改为历史栏/详情分别写入），其余 T-0006 纯函数与圆角矩形/下拉行为断言保留；未放宽任何断言。

## 门禁结果（亲跑输出，提交前工作树产品代码已稳定）

| 门禁 | 结果 | 摘要 |
|---|---|---|
| `pnpm exec vitest run tests/unit/t0007-history-bar-below-tabs.test.ts tests/unit/t0006-history-topbar.test.ts tests/unit/ui38-agent-session.test.ts` | **PASS** | 3 文件 / 12 测试通过（含 4 条 T-0007 聚焦测试） |
| `pnpm test` | **PASS** | 139 文件 / 922 测试通过，退出码 0 |
| `pnpm typecheck` | **PASS** | `tsc -p tsconfig.json --noEmit` 无诊断，退出码 0 |
| `pnpm build` | **PASS** | `tsc` + `copy-renderer-contracts.mjs` 成功，退出码 0 |
| `pnpm check` | **PASS** | version / layout / granularity / src-layout / NAV1–NAV11 / role-contracts 全通过；24 项既有 WARN（G3/G6/G7）未新增，退出码 0 |

## 新增/更新的聚焦测试钉住的约束

1. **紧邻 tabs**：`detailHeaderMarkup()` 以 `.agent-detail-tabs` 开头，`</div>` 后紧跟 `.agent-detail-history-bar`，无 `data-agent-detail-panel=`/`data-testid="agent-session"`/`data-command-id=`；源码钉住 `element.innerHTML = ${isLead ? detailHeaderMarkup(detailKind) : tabsMarkup(detailKind)}`。
2. **Session 滚动区之外**：`historyBarMarkup()` 不含 `agent-session-commands`/`agent-command-shell`/命令详情；`commandDetailMarkup()` 不含历史控件；源码钉住 shell 不再内嵌 topbar，历史栏与详情分别 `innerHTML`；CSS 钉住 `.agent-detail-history-bar` 为 `flex:0 0 auto` 且无 `overflow-y:auto`，`.agent-command-list` 独立 `overflow-y:auto`。
3. **按钮/下拉行为**：唯一 `<button>` 带 `--rounded`/`--outlined`，默认 `hidden` + `aria-expanded="false"`，展开态 `"true"` 且菜单可见；CSS `--rounded { border-radius: var(--radius-md); }` 且非 `--radius-pill`；源码钉住 `historyOpen = !historyOpen`、`toggle.setAttribute('aria-expanded', String(historyOpen))`、`menu.hidden = !historyOpen` 与 `element` 上的点击委托。
4. **行切换**：历史行带 `role="button" tabindex="0" data-archive-command=`；逐行 `commandDetailMarkup()` 断言只有一个 `class="agent-command"` 且 `data-command-id` 随所选行变化；源码钉住 `selectedCommandId = ...`、Enter/Space 路径与 `renderCommands(currentCommands)`。

## 约束 / 剩余风险

- **T-0007 未标记 complete**：批注 `ann-mwvo1ryu-622d5565` 保持 open；按 D-203 需重新 dev-review、design-lead / visual-designer 复审，及验收 L5（真实 GUI 交互）与 L6（用户点检）后关闭。
- **视觉/交互未在真实 GUI 验证**：本环境无 DOM harness；结构断言基于导出纯函数的真实 markup 输出，点击断言基于源码 wiring（沿用 T-0004–T-0006 同法）。用户否决理由是页面层级位置，必须在 GUI 中点检确认「栏紧邻 tabs 下方、位于内容面板之上、不随命令详情滚动」——这是最大剩余风险。
- `.agent-detail-content` 自身 `overflow:auto`；历史栏虽在 Session 滚动区之外并设 `flex:0 0 auto`，但若整页滚动，它仍可能随时间滚出视口。是否需要 sticky 固定到页顶属视觉决策，未在本批实现，点检时确认。
- 历史栏仅在 Lead 详情页出现；非 Lead 无历史命令故不渲染空控件。若用户希望所有 Agent 页都显示该栏，属新需求，需另立决策。
- 本实现**未**引用 T-0006 的任何评审 approve；提交只含本证据目录、`src` 两个产品文件与 `tests/unit` 三个测试文件。

---

## 提交后追加（2026-11-25T13:19:00+08:00）

> append-only：上方记录保留原样；本节在提交完成后补记可证提交身份与暂存区范围。

| 项 | 值 |
|---|---|
| 实现提交（短 / 完整） | `b49082d` / `b49082dafa4a23241c986ee59ae9319aeeec5ff5` |
| 提交标题 | `feat(ui): put history dropdown in standalone bar below agent detail tabs (D-203)` |
| `Decision:` / `Why:` | 均存在于提交正文（tabs 下方独立栏、Session 滚动区外、圆角矩形按钮、点击展开、行切换单一详情、一屏一命令、T-0006 评审不作批准 / 用户 ann-mwvo1ryu-622d5565 明确页面层级位置，D-203 覆盖 D-202 的 Session 内顶栏） |
| 提交范围核验 | `git diff --cached --name-only` 仅含 7 个文件：`src/desktop/renderer/shell/content/agent-detail-content.js`、`src/desktop/renderer/shell/shell.css`、`tests/unit/t0006-history-topbar.test.ts`、`tests/unit/ui38-agent-session.test.ts`、`tests/unit/t0007-history-bar-below-tabs.test.ts`、`evidence/AGENT-UI-ANNOTATIONS-001/t0007-history-bar-below-tabs.md`、`evidence/AGENT-UI-ANNOTATIONS-001/README.md`；未夹带工作区中其他 agent 的改动 |
| 提交后状态 | 产品代码与测试文件未再改动；本追加仅更新证据文件 |
