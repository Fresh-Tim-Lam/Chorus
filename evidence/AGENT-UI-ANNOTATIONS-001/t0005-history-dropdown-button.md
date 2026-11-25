# T-0005 实现证据 — ann-mwvj9rxt-126a894a / D-201 圆角矩形框按钮点击下拉列表

> **用途**：登记 T-0005 的提交、源文件哈希、门禁结果与未决风险（append-only）。
> **用户原话**：`不合格，我要的是圆角矩形框按钮点击下拉列表`。
> **关联**：[`README.md`](README.md)、[`annotation-ann-mwvj9rxt-l6-rejection.md`](annotation-ann-mwvj9rxt-l6-rejection.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-201。
> **记录时间**：2026-11-25T11:36:25.2704109+08:00。
> **状态**：实现已提交；T-0005 **未完成**（未标记 complete，批注保持 open，待重新评审与用户点检）。

## 职责

记录把 T-0004 的 `<details>/<summary>` 历史控件替换为「显式圆角矩形框描边按钮 + 点击展开历史命令下拉列表」的可证结果。

## 边界

只改历史控件模板、交互接线与对应样式/测试；一屏一命令（D-196/T-0002）与点击历史行切换当前命令详情的语义不变；不写 `docs/`、`todo/`、其他 `evidence/` 子目录或他人写域。旧的 dev-review / design-lead / visual-designer approve 对 T-0004 形态已失效，**未**作为本实现或关闭批注的依据。

## 依赖

`src/desktop/renderer/shell/content/agent-detail-content.js`、`src/desktop/renderer/shell/shell.css`、`tests/unit/ui38-agent-session.test.ts`。

## 设计取舍

`commandListMarkup(current, older, historyOpen = false)` 仍是列表模板唯一来源，且历史控件仍是 `agent-command-list` 第一个子节点：

- 唯一 `<button>` 触发器带 `agent-command-history-button--rounded` + `agent-command-history-button--outlined`，分别由 `border-radius: var(--radius-pill)` 与 `border: 1px solid var(--color-border-strong, var(--color-border))` 实现；
- 下拉面板 `agent-command-history-menu` 默认带 `hidden`，触发器 `aria-expanded="false"`；点击时用事件委托翻转 `hidden` 与 `aria-expanded`；
- 历史行用 `role="button" tabindex="0"` 的 `<div>`（故整段 markup 只有一个 `<button>`），带 `data-archive-command`，支持点击与 Enter/Space；选中后仅改 `selectedCommandId` 并重渲染单个详情，主区仍一条 `agent-command`；
- `historyOpen` 作为状态参与重渲染，避免轮询刷新把展开的下拉收回；
- 全部样式复用既有 token，未引入新视觉系统或重设计。

## 提交与哈希

| 项 | 值 |
|---|---|
| 实现提交（短） | `85215de` |
| 实现提交（完整） | `85215de2a054e34a682be46ce0f84a63ee3a50dc` |
| 提交标题 | `feat(ui): replace history details/summary with rounded outlined dropdown button` |
| 提交含 `Decision:` | 是（圆角描边按钮 + 点击下拉、保留一屏一命令与历史行切换、仅用既有 token） |
| 提交含 `Why:` | 是（用户 L6 否决 T-0004；D-201 推翻旧 dev/design approve，未引用为批准） |
| `src/desktop/renderer/shell/content/agent-detail-content.js` | `2b98958daf12c72dcbb1f2266bd0b508499a9f8a92804c7d81c99de819860546` |
| `src/desktop/renderer/shell/shell.css` | `05caf5c6e5767323db02399cbdfd94e19d20d0adc26272ecea57be2269837032` |
| `tests/unit/ui38-agent-session.test.ts` | `d48d78efdad8755d9b8eebcadeff8715679b8f7b587d419dc29340b8a5d2b9aa` |

> 提交范围核验：`git diff --cached --name-only` 仅含上表三个文件，未夹带其他 agent 的改动。

## 门禁结果（亲跑输出，提交后工作树未再改动产品代码）

| 门禁 | 结果 | 摘要 |
|---|---|---|
| `pnpm exec vitest run tests/unit/ui38-agent-session.test.ts` | **PASS** | 1 文件 / 4 测试通过（含 T-0005 聚焦测试） |
| `pnpm test` | **PASS** | 137 文件 / 914 测试通过，退出码 0 |
| `pnpm typecheck` | **PASS** | `tsc -p tsconfig.json --noEmit` 无诊断，退出码 0 |
| `pnpm build` | **PASS** | `tsc` + `copy-renderer-contracts.mjs` 成功，退出码 0 |
| `pnpm check` | **PASS** | version / layout / granularity / src-layout / NAV1–NAV11 / role-contracts 全通过；24 项既有 WARN（G3/G6/G7）未新增，退出码 0 |

## 新增测试钉住的约束

1. markup 不含 `<details>` / `<summary>`，archive 仍是 `agent-command-list` 首子节点；
2. 整段 markup **恰好 1 个 `<button>`**，且同时带 `--rounded` 与 `--outlined` 类；CSS 中两者分别绑定 `var(--radius-pill)` 与 `1px solid` 描边 token（非死类名）；
3. 下拉默认 `hidden` 且触发器 `aria-expanded="false"`；`commandListMarkup(..., true)` 渲染为可见且 `aria-expanded="true"`；
4. 源码接线钉住 `historyOpen = !historyOpen`、`menu.hidden = !historyOpen`、`toggle.setAttribute('aria-expanded', ...)` ⇒ 点击开下拉；
5. 历史行带 `data-archive-command`，源码钉住 `selectedCommandId = row.getAttribute('data-archive-command')`，主区仅 1 个 `class="agent-command"` ⇒ 一屏一命令 + 历史行切换详情。

## 约束 / 剩余风险

- **T-0005 未标记 complete**：批注保持 open；按 D-201 需重新 dev-review 与用户点检（验收 L5/L6）后方可关闭。
- **视觉结果未在真实 GUI 验证**：本环境无 DOM/jsdom；结构断言基于导出纯函数 `commandListMarkup()` 的真实输出，点击断言基于源码 wiring。用户否决理由是视觉/交互形态，必须在 GUI 中点检确认「圆角矩形框按钮」外观与点击下拉体验符合预期——这是最大剩余风险。
- 下拉面板采用文档流内展开（未做绝对定位浮层），以避免 `agent-command-list` 的 `overflow-y: auto` 裁切；这与「下拉列表」的常见浮层视觉可能不同，点检时留意。
- 历史行改为 `role="button"` 的 `<div>` 以满足「恰好一个 button」；已补 Enter/Space 键盘接线，但仍需真实辅助技术点检。
- 提交仅保证代码与测试门禁；D-201 要求的 design-lead / visual-designer 重新审阅未在本实现中确认完成，不得据此关闭批注。
