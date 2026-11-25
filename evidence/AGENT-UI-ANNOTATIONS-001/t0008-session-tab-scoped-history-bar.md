# T-0008 实现证据 — ann-session-tab-scope / D-204 历史栏仅限会话页签

> **用途**：登记 T-0008 的提交、源文件哈希、门禁结果与未决风险（append-only）。
> **用户原话**：`这个顶栏只是做成会话页签的顶栏`。
> **关联**：[`README.md`](README.md)、[`annotation-session-tab-scope-d204.md`](annotation-session-tab-scope-d204.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-204、`../../docs/design/0024-agent-session-detail.md` D-204 修订。
> **记录时间**：2026-11-25T13:37:01.8146974+08:00。
> **状态**：实现已提交；T-0008 **未完成**（未标记 complete，批注保持 open，待重新 dev / design / visual 评审与用户点检）。
> **重要边界**：T-0007 的「全 tabs 下方常驻」作用域被 D-204 覆盖；T-0007 的三类评审与任何 approve **均未**作为本实现的批准依据，不得用于关闭本批注。仅沿用其被 D-203 保留的「tabs 下方紧邻兄弟节点」结构约束。

## 职责

把历史栏限定为「会话」页签的顶栏：仅当 `data-agent-detail="session"` 面板激活时显示；「概览/文件引用」页签不显示该栏，且任何历史点击（按钮展开、历史行选择、Enter/Space）都不得更新隐藏的 Session 面板。保留 D-203 位置、D-202 圆角矩形按钮与点击下拉、行切换详情与一屏一命令（D-196）。

## 边界

只改 `agent-detail-content.js` 的模板/渲染/接线、`shell.css` 样式、`tests/unit` 新测试与本证据目录；不写 `docs/`、`todo/`、`.chorus/`、其他 `evidence/` 子目录或他人写域。产品 JS 行数保持 297 行（≤300 且与既有基线一致，未增长），未新增视觉 token；未实现 D-205 的下拉浮层形态（属后续任务）。

## 依赖

`src/desktop/renderer/shell/content/agent-detail-content.js`、`src/desktop/renderer/shell/shell.css`、`tests/unit/t0008-session-tab-scoped-history-bar.test.ts`。

## 设计取舍

- 新增纯函数 `isSessionDetail(kind)`，作为「会话页签」作用域的唯一判定：`historyBarMarkup(older, historyOpen, hidden)` 据它为初始页签写入 `hidden` 属性；`setDetail()` 据它同步 `historyBar.hidden`。(overview/files 时栏仍在 DOM 中但带 `hidden`，不显示、不接收点击，并保留稳定的 tabs 紧邻兄弟节点。)
- `mountLeadSession(element, { isDisposed, activeDetail })` 通过 `historyAllowed = () => isSessionDetail(activeDetail())` 在点击与键盘委托入口守卫；`activeDetail: () => currentDetail` 与 `setDetail()` 共用同一状态源。隐藏面板上的历史点击/按键直接返回，不调用 `selectArchive` / `renderCommands`，因此不会改写隐藏 Session 的 `shell.innerHTML`。
- 轮询 `refresh() → renderCommands()` 只重写历史栏 innerHTML（`historyBarMarkup(older, historyOpen)` 默认不写 wrapper 的 `hidden`），wrapper 可见性始终归 `setDetail()` 所有；展开态 `historyOpen` 与 `aria-expanded` 继续保留。
- CSS 新增 `.agent-detail-history-bar[hidden] { display: none; }`，与 HTML `hidden` 语义双保险；保留 `.agent-detail-history-bar` 为 tabs 之后、`data-agent-detail-panel` 之前的 `flex:0 0 auto` 非滚动栏，内部 `.agent-command-topbar` 仍 `position:static`。
- D-202 的圆角矩形（`--radius-md`，非 `--radius-pill`）、唯一 `<button>`、点击下拉、`role="button" tabindex="0"` 历史行、Enter/Space、一屏一命令与行切换语义全部保留。

## 提交与哈希

| 项 | 值 |
|---|---|
| 实现提交（短） | 见文末「提交后追加」 |
| 实现提交（完整） | 见文末「提交后追加」 |
| 提交标题 | `feat(ui): scope history bar to the session tab (D-204)` |
| 提交含 `Decision:` | 是（历史栏只属会话页签；overview/files 隐藏且不处理历史点击；沿用 D-203 位置、圆角矩形、点击下拉、行切换、一屏一命令；T-0007 评审不作批准） |
| 提交含 `Why:` | 是（用户明确作用域，D-204 覆盖 T-0007 全 tabs 常驻；其它页签显示会造成隐藏面板被更新） |
| `src/desktop/renderer/shell/content/agent-detail-content.js` | `69e5d2b30c954bc5269c02afbab6236803803b99420b6dfe0267a2028ea7644f`（297 行） |
| `src/desktop/renderer/shell/shell.css` | `9e21f8a5fb270c9baac5a9c582cf9760f5b634e018085a5ca4bd1aaa75e79101`（2083 行） |
| `tests/unit/t0008-session-tab-scoped-history-bar.test.ts` | `a56b1a706d2d8f201cfd36bfd2bd5993ea73a74e856757b802c74ebf77a0f7d3`（112 行） |
| `evidence/AGENT-UI-ANNOTATIONS-001/README.md` | `6519c1723652c3207d9bac8d0ee9b8d4b360a4f9b5c38e80e8382e7fbade4f24`（34 行） |

> 既有 `t0006-history-topbar.test.ts`、`t0007-history-bar-below-tabs.test.ts`、`ui38-agent-session.test.ts` 未修改；D-203 结构断言与 D-202 控件断言全部原样通过，未放宽任何断言。

## 门禁结果（亲跑输出，提交前工作树产品代码已稳定）

| 门禁 | 结果 | 摘要 |
|---|---|---|
| `pnpm exec vitest run tests/unit/t0008-session-tab-scoped-history-bar.test.ts tests/unit/t0007-history-bar-below-tabs.test.ts tests/unit/t0006-history-topbar.test.ts tests/unit/ui38-agent-session.test.ts` | **PASS** | 4 文件 / 16 测试通过（含 4 条 T-0008 聚焦测试） |
| `pnpm test` | **PASS** | 140 文件 / 926 测试通过，退出码 0 |
| `pnpm typecheck` | **PASS** | `tsc -p tsconfig.json --noEmit` 无诊断，退出码 0 |
| `pnpm build` | **PASS** | `tsc` + `copy-renderer-contracts.mjs` 成功，退出码 0 |
| `pnpm check` | **PASS** | version / layout / granularity / src-layout / shared navigation / role-contracts 全通过；24 项既有 WARN（G3/G6/G7）未新增，退出码 0 |

## 新增聚焦测试钉住的约束

1. **tab 作用域可见性**：`isSessionDetail()` 对 `session` 为真、`overview`/`files`/未知为假；`detailHeaderMarkup('session')` 产出的 wrapper 无 `hidden`，`detailHeaderMarkup('overview'|'files')` 的 wrapper 首标签带 `hidden`；轮询用的 `historyBarMarkup(older)` 默认不写 wrapper 的 `hidden`。
2. **隐藏面板不被更新**：点击与键盘两个委托均在归档行处理**之前**执行 `if (!historyAllowed()) return;`（断言两者出现次数=2 且在 `closest('[data-archive-command]')` 之前）；`activeDetail: () => currentDetail` 与 `setDetail` 共用状态源；`selectedCommandId = ...` / Enter-Space 行切换仍接线。
3. **可见性同步**：源码钉住 `panel.hidden = panel.dataset.agentDetailPanel !== kind;` 后紧跟 `historyBar.hidden = !isSessionDetail(kind);`，且挂载时 `setDetail(currentDetail, false)`；CSS 钉住 `.agent-detail-history-bar[hidden] { display: none; }`。
4. **形态保留**：`detailHeaderMarkup()` 仍以 `.agent-detail-tabs` 开头、`</div>` 后紧跟 `.agent-detail-history-bar`，无面板/命令详情；唯一 `<button>` 带 `--rounded`/`--outlined`，默认 `hidden` + `aria-expanded="false"`，展开态 `"true"`；历史行 `data-archive-command` 不含当前命令；`commandDetailMarkup()` 仅一条 `class="agent-command"`、无历史钩子；CSS `--radius-md` 且非 `--radius-pill`、栏 `flex:0 0 auto` 无 `overflow-y:auto`。

## 约束 / 剩余风险

- **T-0008 未标记 complete**：批注保持 open；按 D-204 需重新 dev-review、design-lead / visual-designer 复审，及验收 L5（真实 GUI 交互）与 L6（用户点检）后关闭。
- **视觉/交互未在真实 GUI 验证**：本环境无 DOM harness；可见性断言基于导出纯函数的真实 markup 输出，点击守卫断言基于源码 wiring（沿用 T-0004–T-0007 同法）。用户必须在 GUI 点检：切到概览/文件引用时栏消失、切回会话时栏出现、隐藏态下点击/按键不改写会话详情——这是最大剩余风险。
- **DOM 中保留隐藏节点**：为维持 D-203 的「tabs 紧邻兄弟节点」稳定锚点，非会话页签的栏以 `hidden` 属性保留在 DOM 而非移除节点。它不可见、不可点且点击已被守卫；若用户要求 DOM 层面也不存在该节点，属新需求需另立决策。
- **D-205 未实现**：用户后续澄清「下拉列表不是把顶栏撑开」，要求覆盖式浮层；本批仅完成 D-204 作用域，浮层形态与点击外部/Escape 关闭留待后续任务。
- **历史栏仅在 Lead 详情页出现**：非 Lead 无历史命令故不渲染空控件；若用户希望所有 Agent 页都显示该栏，属新需求。
- 本实现**未**引用 T-0007 的任何评审 approve 作为批准依据；提交只含本证据目录、`src` 两个产品文件与 `tests/unit` 一个新测试文件，未夹带工作区其他 agent 的改动。

---

## 提交后追加（2026-11-25T13:39:00+08:00）

> append-only：上方记录保留原样；本节在提交完成后补记可证提交身份与暂存区范围。

| 项 | 值 |
|---|---|
| 实现提交（短 / 完整） | `58c7743` / `58c7743963b92ed3caf8ae3bbf7b6bfd549b884c` |
| 提交标题 | `feat(ui): scope history bar to the session tab (D-204)` |
| `Decision:` / `Why:` | 均存在于提交正文（会话页签才显示、overview/files 隐藏且忽略历史点击/按键、隐藏面板不被更新；保留 D-203 位置/圆角矩形/点击下拉/行切换/一屏一命令；T-0007 评审不作批准 / 用户原话限定作用域，D-204 覆盖 T-0007 全 tabs 常驻，L6 原话优先） |
| 提交范围核验 | `git diff --cached --name-only` 仅含 5 个文件：`src/desktop/renderer/shell/content/agent-detail-content.js`、`src/desktop/renderer/shell/shell.css`、`tests/unit/t0008-session-tab-scoped-history-bar.test.ts`、`evidence/AGENT-UI-ANNOTATIONS-001/t0008-session-tab-scoped-history-bar.md`、`evidence/AGENT-UI-ANNOTATIONS-001/README.md`；未夹带工作区其他 agent 的改动 |
| 提交后状态 | 产品代码与测试文件未再改动；本追加仅更新证据文件本身 |
