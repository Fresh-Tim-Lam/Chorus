# T-0006 实现证据 — ann-mwvj9rxt-126a894a / D-202 固定圆角矩形顶栏

> **用途**：登记 T-0006 的提交、源文件哈希、门禁结果与未决风险（append-only）。
> **用户原话**：`按钮做成圆角矩形，并且不是随着滚条滚，而是做成一个顶栏`。
> **关联**：[`README.md`](README.md)、[`annotation-ann-mwvj9rxt-d202-topbar.md`](annotation-ann-mwvj9rxt-d202-topbar.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-202、`../../docs/design/0024-agent-session-detail.md` D-202 修订。
> **记录时间**：2026-11-25T13:03:12.7769910+08:00。
> **状态**：实现已提交；T-0006 **未完成**（未标记 complete，批注保持 open，待重新 dev/design/visual 评审与用户点检）。
> **重要边界**：T-0005 的胶囊按钮与「随滚条滚」形态已被 D-202 否决；T-0005 的 dev / design / visual 评审与任何 approve **均未**作为本实现的批准依据，不得用于关闭本批注。

## 职责

记录把历史控件从 `agent-command-list` 滚动区内的 `--radius-pill` 胶囊按钮，改为滚动区之外固定顶栏里的 `--radius-md` 圆角矩形按钮 + 点击展开下拉列表的可证结果。

## 边界

只改历史控件模板、事件接线、对应样式与 `tests/unit` 测试；一屏一命令（D-196/T-0002）与点击历史行切换当前命令详情的语义不变；不写 `docs/`、`todo/`、`.chorus/`、其他 `evidence/` 子目录或他人写域。产品代码两个文件与测试文件的行数棘轮保持只减不增（`agent-detail-content.js` 由 298 行压缩回 297 行）。

## 依赖

`src/desktop/renderer/shell/content/agent-detail-content.js`、`src/desktop/renderer/shell/shell.css`、`tests/unit/ui38-agent-session.test.ts`、`tests/unit/t0006-history-topbar.test.ts`。

## 设计取舍

- `commandTopBarMarkup(older, historyOpen)` 产出 `.agent-command-topbar`（顶栏 + 历史下拉）；`commandDetailMarkup(current)` 产出 `.agent-command-list`（命令详情滚动区）；`commandListMarkup()` 将两者按顺序拼成兄弟节点，仍是列表模板唯一来源。
- `.agent-command-shell` 为 `display:flex; flex-direction:column` 容器；顶栏 `position:sticky; top:0; z-index:2; flex:0 0 auto`，详情区 `flex:1 1 auto; max-height:min(360px,42vh); overflow-y:auto`。顶栏在滚动容器之外，命令详情在其下方独立滚动，二者互不为祖先/后代。
- 触发器保留 `--rounded` / `--outlined` 类名，但 `--rounded` 现在绑定 `var(--radius-md)`（圆角矩形），**不再**绑定 `var(--radius-pill)`（胶囊）。
- 事件委托从 `agent-command-list` 上移到稳定的 `.agent-command-shell`，因此重渲染（轮询 `refresh()`）后点击/键盘接线仍有效；点击顶栏按钮翻转 `hidden` 与 `aria-expanded`，点击历史行只改 `selectedCommandId` 并重渲染单个详情。
- 保留 `role="button" tabindex="0"`、Enter/Space、`aria-controls`、唯一 `<button>` 等既有可访问性与一屏一命令约束；未引入新 token 或新视觉系统。

## 提交与哈希

| 项 | 值 |
|---|---|
| 实现提交（短） | `9ea6cf3` |
| 实现提交（完整） | `9ea6cf3d2f7877ea60cce940818dcd8a8faa8442` |
| 提交标题 | `feat(ui): move history control into fixed rounded-rectangle top bar (D-202)` |
| 提交含 `Decision:` | 是（圆角矩形 `--radius-md`、顶栏在滚动区外、点击开下拉、保留一屏一命令与行切换、T-0005 评审不作批准） |
| 提交含 `Why:` | 是（用户 L6 连续给出视觉/布局约束，D-202 覆盖 D-201 部分形态；"随滚条滚"与胶囊被否决） |
| `src/desktop/renderer/shell/content/agent-detail-content.js` | `80fad38d151c669fc0a1ab5854e5431391781e22bdeb54eafb52f1c8da94e50d`（297 行） |
| `src/desktop/renderer/shell/shell.css` | `7c9d15d1638c54d82f411d85488aa79b01f6e09218afea208a17431d47bdc238` |
| `tests/unit/ui38-agent-session.test.ts` | `9a74aff5b71f722eb3e46a7c7e0a1aa47cb011285223c42cb2f59ef56b754d41` |
| `tests/unit/t0006-history-topbar.test.ts` | `627eb0de36f1856aa16f09990d8a9c831d7cb0b46b20966dece1a807c0f03e81` |

## 门禁结果（亲跑输出，提交前工作树产品代码已稳定）

| 门禁 | 结果 | 摘要 |
|---|---|---|
| `pnpm exec vitest run tests/unit/t0006-history-topbar.test.ts tests/unit/ui38-agent-session.test.ts` | **PASS** | 2 文件 / 8 测试通过（含 4 条 T-0006 聚焦测试） |
| `pnpm test` | **PASS** | 138 文件 / 918 测试通过，退出码 0 |
| `pnpm typecheck` | **PASS** | `tsc -p tsconfig.json --noEmit` 无诊断，退出码 0 |
| `pnpm build` | **PASS** | `tsc` + `copy-renderer-contracts.mjs` 成功，退出码 0 |
| `pnpm check` | **PASS** | version / layout / granularity / src-layout / NAV1–NAV11 / role-contracts 全通过；24 项既有 WARN（G3/G6/G7）未新增，退出码 0 |

> 首次 `pnpm check` 曾因 `agent-detail-content.js` 由 298 增至 306 行触发 granularity 失败；已把新增 markup helper 压缩回 297 行（低于原基线），重跑全绿。此为让失败可见后修复，而非放宽门禁。

## 新增/更新的聚焦测试钉住的约束

1. `topbar` 与 `agent-command-list` 是兄弟节点：`commandTopBarMarkup()` 不含 `data-testid="agent-session-commands"`，`commandDetailMarkup()` 不含历史控件，`commandListMarkup() === topbar + detail`，且 markup 中 archive 位置早于 scroll 容器、scroll 容器早于唯一 `data-command-id=`。
2. `--radius-md` 圆角矩形而非胶囊：CSS 含 `--rounded { border-radius: var(--radius-md); }`，断言不再含 `--rounded { border-radius: var(--radius-pill); }`，且 JS/CSS 的历史控件规则不出现 `--radius-pill`。
3. 非滚动结构：CSS 钉住 `.agent-command-shell` 为 flex column、`.agent-command-topbar` 为 `position:sticky; top:0; flex:0 0 auto`、`.agent-command-list` 为 `overflow-y:auto`；源码钉住 shell 容器与 `shell.innerHTML = commandListMarkup(current, older, historyOpen);`。
4. 按钮/下拉行为：默认 `hidden` + `aria-expanded="false"`，`commandListMarkup(..., true)` 为可见 + `"true"`；源码钉住 `historyOpen = !historyOpen`、`toggle.setAttribute('aria-expanded', String(historyOpen))`、`menu.hidden = !historyOpen`、`selectedCommandId = row.getAttribute('data-archive-command')` 与 Enter/Space 路径。
5. 一屏一命令与行切换：markup 恰好 1 个 `class="agent-command"`，历史行带 `role="button" tabindex="0" data-archive-command=`。

## 约束 / 剩余风险

- **T-0006 未标记 complete**：批注 `ann-mwvj9rxt-126a894a` 保持 open；按 D-202 需重新 dev-review、design-lead / visual-designer 复审，及验收 L5（真实 GUI 交互）与 L6（用户点检）后方可关闭。
- **视觉/交互未在真实 GUI 验证**：本环境无 DOM harness；结构断言基于导出纯函数的真实 markup 输出，点击断言基于源码 wiring（与 T-0005 同法）。用户否决理由是视觉/布局形态，必须在 GUI 中点检确认「圆角矩形 + 顶栏不随滚条滚 + 下方独立滚动」——这是最大剩余风险。
- `position:sticky` 顶栏的贴合依赖 `.agent-detail-content` 为滚动祖先；在本环境未做浏览器实测，若外层滚动容器变化需复测 sticky 是否仍生效。flex 兄弟结构本身已保证顶栏不随命令列表滚动。
- 下拉面板仍在文档流内展开（带 `--shadow-2`），未做绝对定位浮层；点检时留意视觉层级是否符合预期。
- 本实现**未**引用 T-0005 的任何评审 approve，也未改动 `todo/`、`docs/`、`.chorus/` 或其他 agent 写域；提交仅含上述 6 个文件。

---

## 提交后追加（2026-11-25T13:05:00+08:00）

> append-only：上方记录保留原样；本节在提交完成后补记可证提交身份与暂存区范围。

| 项 | 值 |
|---|---|
| 实现提交（短 / 完整） | `9ea6cf3` / `9ea6cf3d2f7877ea60cce940818dcd8a8faa8442` |
| 提交标题 | `feat(ui): move history control into fixed rounded-rectangle top bar (D-202)` |
| `Decision:` / `Why:` | 均存在于提交正文（圆角矩形 `--radius-md`、顶栏在滚动区外、点击开下拉、一屏一命令与行切换、T-0005 评审不作批准 / 用户 L6 否决胶囊与随滚条滚动，D-202 覆盖 D-201 形态） |
| 提交范围核验 | `git diff --cached --name-only` 仅含 6 个文件：`src/desktop/renderer/shell/content/agent-detail-content.js`、`src/desktop/renderer/shell/shell.css`、`tests/unit/ui38-agent-session.test.ts`、`tests/unit/t0006-history-topbar.test.ts`、`evidence/AGENT-UI-ANNOTATIONS-001/t0006-history-topbar.md`、`evidence/AGENT-UI-ANNOTATIONS-001/README.md`；未夹带工作区中其他 agent 的改动 |
| 提交后状态 | 产品代码与测试文件未再改动；本追加仅更新证据文件 |
