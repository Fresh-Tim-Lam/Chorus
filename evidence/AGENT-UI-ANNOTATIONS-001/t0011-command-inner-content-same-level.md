# T-0011 实现证据 — D-209 命令详情内部内容与输入框同层

> **用途**：登记 T-0011 的提交、源文件哈希、门禁结果与未决风险（append-only）。
> **用户原话**：`我希望这个内部的内容改到和输入框同层`（ann-mwvt2cwk-2caa718c，2026-11-25 15:31）。
> **批注指向**：`article.agent-command` / `data-testid=agent-command-detail`。
> **关联**：[`README.md`](README.md)、[`annotation-command-inner-content-same-level-d209.md`](annotation-command-inner-content-same-level-d209.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-209、`../../docs/design/0024-agent-session-detail.md` D-209 修订。
> **记录时间**：2026-11-25T15:47:30+08:00。
> **基线**：当前 HEAD `1fd1f1640af55a1542df175debf70f34df5337d7`（`evidence(ui): register same-level inner content rework`）。
> **状态**：实现已提交；T-0011 **未完成**（未标记 complete，批注保持 open，待重新 dev / design / visual 评审与 L5（真实 GUI）/ L6（用户点检）后由 Lead 关闭）。D-206 的“article 与 composer 同层”在“article 包装本身不合格”处被 D-209 覆盖，不作为本任务通过依据。

## 职责

按 D-209 移除 `article.agent-command` 包装：把 `agent-command-head` / `agent-command-text` / `agent-command-result` / `agent-command-process` / `agent-command-meta` 五个可见节点直接放到 `section.agent-session` 下，成为 `form.lead-composer` 的 DOM 兄弟节点，不再有 article / shell / list 任何包装层。保留一屏一命令、Markdown 渲染、过程时间线、历史行切换、会话页签专用历史栏、覆盖式浮层、不透明下拉，以及 D-204..D-208 中未被覆盖的全部约束。

## 边界

只写 `src/desktop/renderer/shell/content/agent-detail-content.js`、`src/desktop/renderer/shell/shell.css`、`tests/unit`、`evidence/AGENT-UI-ANNOTATIONS-001`；未写 `docs/`、`todo/`、`.chorus/`、其他 `evidence/` 子目录或他人写域，未夹带工作区其他 agent 的改动。产品 JS 由 271 行降到 **270 行**（棘轮只减不增），`shell.css` 由 2070 行降到 **2061 行**（棘轮只减不增）；新增测试 79 行（≤400）；未新增设计 token。`pnpm build` 未产生工作区产品文件差异。

## 依赖

`src/desktop/renderer/shell/content/agent-detail-content.js`、`src/desktop/renderer/shell/shell.css`、`tests/unit/t0011-command-inner-content-same-level.test.ts`（新增），以及为适配 D-209 结构覆盖而最小化更新的 `t0006` / `t0007` / `t0008` / `t0009` / `t0010` / `ui38` 六个既有用例（仅改被明确推翻的 article 包装 / `.agent-command` 盒模型 / `detail.outerHTML` 断言，未删测试）。

## 设计取舍

- **根因**：D-206 只把 `article.agent-command` 提升为 `form.lead-composer` 的兄弟，但命令内容仍包在 article 内；用户再次批注指向同一个 article，说明“包装节点本身”不符合“同层”预期。因此不是换标签名，而是取消整层包装。
- **扁平模板**：`commandDetailNodes()` 直接拼接五个可见节点字符串，每个节点带 `data-agent-command-part`；`data-testid="agent-command-detail"` 与 `data-command-id` 放在 `agent-command-head` 上，继续承担一屏一命令的唯一身份锚点。空态 `emptyDetailMarkup()` 同样降级为单个 `div.agent-session-empty`，不再包 article。
- **原位替换**：`mountLeadSession()` 不再用 `detail.outerHTML = ...`（单一元素替换假设已失效），改为 `replaceDetailNodes()`：删除全部 `[data-agent-command-part]` 节点，用 `<template>` 解析新片段后逐节点 `form.before(node)` 插入到 composer 之前。因此每次刷新 / 历史行切换后，内容节点始终是 composer 的直接兄弟，不会重新长出包装层；错误态与空态也走同一路径，后续成功刷新可正常替换。
- **CSS 去盒**：删除 `.agent-command` 的 border / radius / background / `max-height` / `overflow-y` 盒模型，把 `margin-top: 10px` 移到 `.agent-command-head`，使详情视觉上不再是一个卡片；`.agent-command-result` 仍保留自身 `max-height: 160px; overflow: auto` 与 Markdown 样式，长结果不会撑破布局。`.agent-detail-content` 整体滚动保持。
- **未动的运行时语义**：`commandTopBarMarkup()` / `historyBarMarkup()` / `detailHeaderMarkup()` 完全未改；portal 生命周期、`getBoundingClientRect()` 锚定、点击外部 / Escape 关闭、`historyAllowed()` 会话页签作用域、`selectedCommandId` 行切换、`renderMarkdownInto` / `renderCommandProcess` 调用链均保留。D-207 的 `--radius-md` 圆角矩形与 D-208 的不透明 `--color-bg-raised` 下拉未触碰。
- **测试更新理由**：六个既有用例中对 `<article class="agent-command">` / `.agent-command { overflow-y: auto }` / `detail.outerHTML` 的正向断言，正是 D-209 明确推翻的旧结构；改为负向断言或新结构断言（与 T-0010 更新被 D-207/D-208 推翻断言的先例一致），未删除任何测试文件。新增的 T-0011 聚焦用例直接 pin「五节点扁平相邻」与「详情节点紧邻 composer、section 在 composer 之后立即闭合」。

## 约束

| 项 | 值 |
|---|---|
| 实现提交（短 / 完整） | 见文末「提交后追加」 |
| 提交标题 | `feat(ui): flatten command detail into session siblings (D-209)` |
| 提交含 `Decision:` | 是（移除 article 包装、五节点扁平直挂 section.agent-session、原位替换改为 template + form.before、CSS 去盒并保留结果滚动；保留 D-204..D-208） |
| 提交含 `Why:` | 是（用户明确否决包装节点本身，D-206 的 article 同层不足以通过 L6；继续包装会反复被否决） |
| `src/desktop/renderer/shell/content/agent-detail-content.js` | `de470980ee1ca444292efaa34008371f772cc310228f4f2bd4f3e28263a33f95`（270 行） |
| `src/desktop/renderer/shell/shell.css` | `237415cf0bc84712888110dfece226926fd030ca958989c9617b966530b3f1fc`（2061 行） |
| `tests/unit/t0011-command-inner-content-same-level.test.ts` | `ac0329d49c2070318d65cc1e4fca13aa952de1b083ffdde7a38651868fc59ab5`（79 行） |
| `tests/unit/t0006-history-topbar.test.ts` | `4c210c34153f64b6b54701023a12a5f4812df337d7ef89de81ec7d73cbc01ba9`（88 行） |
| `tests/unit/t0007-history-bar-below-tabs.test.ts` | `82d0575db125f8396bf0d66da2b489fea977ddcd28879217fd11f752102c5911`（113 行） |
| `tests/unit/t0008-session-tab-scoped-history-bar.test.ts` | `300338424007e70080516e92ac1dd575af39abde31bf3bb2feb4d3a2c719dbb0`（116 行） |
| `tests/unit/t0009-overlay-popover-same-level-detail.test.ts` | `e6395a53b04b719066f80c7dcb46352ff00d48ec6a81413b3c26cf565d808659`（148 行） |
| `tests/unit/t0010-tab-style-opaque-menu.test.ts` | `8cdf4a84f67f851c7b850efc0830729843f4c3b5c18ef2efa12f21fe38904cd7`（103 行） |
| `tests/unit/ui38-agent-session.test.ts` | `431647d4354759c15000e34ead36acd5dfe0dd47d59238e83d6d69d2fe7bd3be`（115 行） |

## 门禁结果（亲跑输出，提交前产品代码已稳定）

| 门禁 | 结果 | 摘要 |
|---|---|---|
| `pnpm exec vitest run`（7 个 agent-session 相关文件） | **PASS** | 7 文件 / 31 测试通过（含 4 条 T-0011 聚焦测试），退出码 0 |
| `pnpm test` | **PASS** | 144 文件 / 944 测试通过（含新增 1 文件 / 4 测试），退出码 0 |
| `pnpm typecheck` | **PASS** | `tsc -p tsconfig.json --noEmit` 无诊断，退出码 0 |
| `pnpm build` | **PASS** | `tsc` + `copy-renderer-contracts.mjs` 成功，退出码 0；工作区产品文件无新增差异 |
| `pnpm check` | **PASS** | version / layout / granularity / src-layout / shared navigation / role-contracts 全通过，退出码 0；24 项既有 WARN（G3/G6/G7）未新增 |

## 新增聚焦测试钉住的约束

1. **无包装层**：`commandDetailMarkup()` 不再含 `<article` / `agent-command-shell` / `agent-command-list`；五个顶层节点类名依次为 head / text / result / process / meta，且 `</header><div ...`、`</div><div ...` 相邻链证明节点间没有包装标签。
2. **内容 / 输入框同层 DOM**：`sessionMarkup(true)` 中详情节点紧邻 `<form class="lead-composer">`，`</form>` 之后立即闭合 `</section>`；实现侧 `replaceDetailNodes()` 用 `template.content.children` + `form.before(node)` 插入，且 `detail.outerHTML` 已不存在。
3. **保留语义**：`data-command-id` 仍唯一标识当前命令（一屏一命令），`data-testid="agent-command-result"` / `agent-command-process` 与 `renderMarkdownInto` / `renderCommandProcess` 调用链仍在，空态仍是 `div.agent-session-empty`。
4. **保留 D-204..D-208**：无 `.agent-command` 盒规则、结果仍有 `overflow: auto`；`--radius-md` 圆角按钮、不透明 `--color-bg-raised` 下拉、`.agent-detail-history-bar[hidden] { display: none; }` 均保持。

## 约束 / 剩余风险

- **T-0011 未标记 complete**：批注保持 open；需重新 dev-reviewer、design-lead、visual-designer 评审及 L5（真实 GUI 交互）/ L6（用户点检）后方可由 Lead 关闭。本实现未引用更早任务的任何 approve 作为通过依据。
- **未做真实 GUI 验证**：本环境无 DOM harness；结构与样式断言基于 exported 纯函数真实 markup 与源码 / CSS 静态 pin，非截图或像素实测。用户必须在 GUI 点检：命令内容五节点是否与输入框视觉同层、卡片边框是否消失、长结果是否仍可滚动、展开下拉是否仍不透明且不改变详情位置、点击历史行后切换是否正确、切离会话页签后浮层是否消失。
- **JSON 字符串模板的 DOM 等价性**：`template.content.children` + `form.before(node)` 在浏览器中保证节点成为 composer 的直接兄弟；本轮只用源码 / markup 静态 pin，未以真实浏览器 DOM 检查 `parentElement` 身份（L5 项）。
- **错误态视觉**：读取失败时 `replaceDetailNodes()` 插入的是 `div.agent-session-error` 裸节点（无旧 `agent-command--error` 卡片态），错误文案仍在；若用户要求错误也保持卡片外观需另立决策。
- **历史栏仅在 Lead 详情页出现**：非 Lead 无历史命令故不渲染空控件；未改变该既有行为。

---

## 提交后追加（待提交完成后补记）

> append-only：上方记录保留原样；本节仅在提交完成后补记可证提交身份与暂存区范围。

---

## 提交后追加（2026-11-25T15:50:00+08:00）

| 项 | 值 |
|---|---|
| 实现提交（短 / 完整） | `8bde2c4` / `8bde2c4ad01a2f5aaf43a83c2f874490cddda96b` |
| 提交标题 | `feat(ui): flatten command detail into session siblings (D-209)` |
| `Decision:` / `Why:` | 均存在于提交正文：移除 article 包装、五节点扁平直挂 section.agent-session、原位替换改为 template + form.before、CSS 去盒并保留结果滚动、保留 D-204..D-208 / 用户对同一 article 再次批注“内部内容同层”，包装节点本身不合格，继续包装会再次被 L6 否决 |
| 提交范围核验 | `git show --pretty=format: --name-only HEAD` 仅含 11 个文件：本证据目录 `README.md` 与本文件、`agent-detail-content.js`、`shell.css`、新增 `t0011` 聚焦测试，以及被 D-209 结构覆盖波及的 `t0006` / `t0007` / `t0008` / `t0009` / `t0010` / `ui38` 六个既有用例；未夹带工作区其他 agent 的改动 |
| 提交后状态 | 产品代码与测试文件未再改动；本追加仅更新证据文件本身。 |

**Decision:** 以 append-only 追加可证提交身份与暂存区范围，不改产品代码与测试，不将 T-0011 标记为 complete。

**Why:** 证据须自洽且可追溯（事实源 = `8bde2c4` + `git show --name-only`），提交哈希只能在提交后取得；按本目录 T-0010 先例以独立证据提交收口。

---

## 澄清追加（2026-11-25T15:54:43+08:00）— dev-reviewer N1 / N2（非阻断）

> append-only：仅追加本节；正文与「提交后追加」两节保持原样，不改产品代码与测试，不将 T-0011 标记为 complete。
> 依据：`.chorus/reviews/REV-T-0011-dev-reviewer.md`（verdict `approve`，nits N1 / N2 均标注非阻断）。

### N1 — 第 90 行 `git show --pretty=format: --name-only HEAD` 的 HEAD 指代

- **澄清**：第 90 行的「11 个文件」是**撰写当时** HEAD 指向实现提交 `8bde2c4` 时的真实输出；`HEAD` 是移动引用。其后 evidence-only 提交把 HEAD 先后推进到 `60b738e`，再到 `529878c`。因此该 11 文件范围**只归属命名实现提交 `8bde2c4ad01a2f5aaf43a83c2f874490cddda96b`**（同一表第 87 行已命名），不属于 `60b738e`，也不属于现行 HEAD。
- **本轮亲跑核验**：
  - `git show --pretty=format: --name-only 8bde2c4ad01a2f5aaf43a83c2f874490cddda96b` → **11 文件**：本目录 `README.md`、本文件、`agent-detail-content.js`、`shell.css`，以及 `t0006` / `t0007` / `t0008` / `t0009` / `t0010` / `t0011` / `ui38` 七个测试。与第 90 行清单一致。
  - `git show --pretty=format: --name-only 60b738e` → **1 文件**（仅本文件）；提交标题 `evidence(ui): finalize T-0011 post-commit identity (D-209)`，为 evidence-only 身份提交。
  - `git show --pretty=format: --name-only 529878c`（本轮核验时的当前 HEAD）→ **2 文件**（`.chorus/reviews/REV-T-0011-dev-reviewer.md`、`team/dispatch-log.jsonl`），同为证据 / 流程提交。
- **纠错范围**：仅把第 90 行的裸 `HEAD` 读作「当时的 HEAD = 实现提交 `8bde2c4`」；11 文件归属与门禁结论、哈希 pin 均不变，无产品 / 测试改动。

### N2 — 错误态同时丢失两个身份钩子（低风险观察，非新决策）

- **事实**：成功态 head（`agent-detail-content.js:54`）同时带 `data-testid="agent-command-detail"` 与 `data-command-id`；空态（`:56`）保留 `data-testid="agent-command-detail"`（无 `data-command-id`）；而读取失败路径（`:138`）插入 `<div class="agent-session-error" data-testid="agent-session-error">…`，**两个钩子都丢失**：`data-testid="agent-command-detail"` 与 `data-command-id` 均不存在，且无旧 `agent-command--error` 卡片样式。
- **与既有披露的关系**：第 72 行已披露「裸错误节点、无卡片态、错误文案仍在、卡面外观需另立决策」；本节仅把**同时丢失的两个身份钩子**显式列出，属披露补强，不是新的产品决策，也不扩大实现范围。
- **风险判定**：低。错误态下 `getCommands` 读取失败、无 current 命令对象，没有可供标识的命令；成功态刷新经 `replaceDetailNodes()` 重新写回 head 后两个钩子恢复。若将来要求错误态也暴露身份 / 卡片外观，沿用第 72 行处置——另立决策。

**Decision:** 以 append-only 追加两节澄清：N1 将 11 文件范围锚定到命名实现提交 `8bde2c4ad01a2f5aaf43a83c2f874490cddda96b`，并把 `60b738e`（及现行 `529878c`）标为 evidence-only；N2 显式披露错误态同时丢失 `data-testid=agent-command-detail` 与 `data-command-id` 两个钩子（低风险观察，非新决策）。

**Why:** dev-reviewer 已 approve（`REV-T-0011-dev-reviewer.md`），N1 / N2 为非阻断文档 nit；证据须可追溯且自洽（事实源 = 本轮亲跑 `git show --name-only` 与源码 `:54` / `:56` / `:138`），按本目录 T-0010 先例以独立证据提交追加收口。T-0011 仍为 open；批注 `ann-mwvt2cwk-2caa718c` 仍为 open；L5（真实 GUI）/ L6（用户点检）与新评审仍由 Lead 安排。
