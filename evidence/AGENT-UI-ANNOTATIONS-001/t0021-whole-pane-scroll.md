# T-0021 实现证据 — D-219 整页签滚动与回复自然铺开

> **用途**：登记 T-0021（用户否决 T-0017 后的返工）的提交、源文件哈希、门禁结果与未决风险（append-only）。
> **用户原话**：`还是没做到我的要求，我的要求是这整个页签可以上下滚动，agent的回复直接铺开在页面`（`ann-mwvziyee-729d5e52`，2026-11-25 18:32，D-219）。
> **关联**：[`README.md`](README.md)、[`annotation-page-scroll-natural-reply-d219.md`](annotation-page-scroll-natural-reply-d219.md)、[`t0017-result-band-pane-level.md`](t0017-result-band-pane-level.md)（被本决策部分覆盖）、[`../../docs/design/0025-agent-result-layer.md`](../../docs/design/0025-agent-result-layer.md)（其「保留有界滚动」条款被 D-219 覆盖）、[`../../todo/decisions.md`](../../todo/decisions.md) D-204..D-209 / D-210 / D-214 / D-219。
> **记录时间**：2026-11-25T18:40:34+08:00。
> **基线**：实现前 HEAD `61799ff50595980aca7fe06388a3f7edb46fa84d`（`evidence(ui): register whole-tab scroll rework`）。
> **状态**：实现已提交；**T-0021 未标记 complete**，T-0017 仍为被否决形态、不关闭；批注保持 open，待 dev-reviewer / design-lead / visual-designer 评审与 L5（真实 GUI）/ L6（用户点检）后由 Lead 裁决。

## 职责

取消 `div.agent-command-result` 的内部有界滚动（`max-height:160px; overflow:auto`），让 agent 回复在 Agent 详情内容窗格中自然铺开；由整个页签/内容窗格承载垂直滚动。结果继续留在窗格根层、仅「会话」页签可见，保留 `data-command-id`、Markdown 渲染、历史切换 / 轮询同步与一屏一命令；不重新引入任何包装节点。

## 边界

只写 `src/desktop/renderer/shell/shell.css`、`tests/unit`、`evidence/AGENT-UI-ANNOTATIONS-001`。`agent-detail-content.js` **零改动**（SHA-256 与 T-0017 相同：`10bfd47b…`）。未写 `docs/`、`todo/`、`.chorus/`、其他 `evidence/` 子目录或他人写域；工作区其他 agent 的未提交改动未被暂存或提交。D-219 仅覆盖 D-210/D-214 关于结果带**内部有界滚动**的部分；D-204..D-209 其余约束与 D-214① 会话页签可见性、③ 无结果移除保持不变。

## 依赖

`src/desktop/renderer/shell/shell.css`（`.agent-command-result` / `.agent-detail-content` / `.content-pane`）、`src/desktop/renderer/shell/content/agent-detail-content.js`（只读核对，未改）、新增 `tests/unit/t0021-whole-pane-scroll.test.ts`，以及被 D-219 覆盖而最小化更新断言的 `t0006` / `t0007` / `t0011` / `t0017` / `ui38` 五个既有测试（只改被推翻的滚动 pin，未删测试）。

## 设计取舍

| 项 | 值 |
|---|---|
| 实现提交（短 / 完整） | `abe04da` / `abe04dabe03866ceaea534210606d7d934f28aa4` |
| 提交标题 | `fix(ui): flow agent reply in pane without result scroll (D-219)` |
| `Decision:` / `Why:` | 均在提交正文：移除结果内部 `max-height` / `overflow`，以 `flex:0 0 auto` 让结果保持自然高度，由 pane 承担唯一垂直滚动；保留窗格级 / 会话可见 / data-command-id / Markdown / 同步；用户明确否决内滚与伪层级，回退 = revert 该提交 |
| 提交范围 | 7 文件：`shell.css` + 五个既有测试 + 新增 `t0021` 测试；无 JS、无证据/文档、无他人文件 |
| `src/desktop/renderer/shell/shell.css` | `e05a05f934e2369787771ec7f32cf338f6933463b9cb3cbfd70a3bafdf9f7fab`（**2060 行**，较 2061 棘轮基线 −1；L12 只许减不许增） |
| `src/desktop/renderer/shell/content/agent-detail-content.js` | `10bfd47b6efaead08fbc6fd5f2be08eb4d84a98b2321819ae78938a773e1a1b7`（269 行；与 T-0017 记录一致，零改动） |
| `tests/unit/t0021-whole-pane-scroll.test.ts` | `7a98a929a0f0523d696aea1cf77d5a95a02eca9f2a4333343a5b002912a0cd45`（91 行，≤400） |
| 更新后的五个既有测试 | `t0006` `1b81d968…`（90）、`t0007` `1e535f65…`（115）、`t0011` `0ef942dd…`（82）、`t0017` `5ed90dfc…`（132）、`ui38` `fe80357d…`（118） |

- **唯一滚动容器**：`.agent-command-result` 删除 `max-height:160px` 与 `overflow:auto`，改为 `flex:0 0 auto`，在 `display:flex; flex-direction:column; height:100%; min-height:0` 的窗格中不再被压缩、按内容自然增高；`.agent-detail-content` / `.content-pane` 的 `overflow:auto` 是唯一垂直滚动容器。未新增嵌套滚动、未用 `position:absolute/fixed/sticky` 伪造层级、未用 `text-overflow`/line-clamp 截断回复。
- **纯 CSS 改动**：结果节点的 DOM 层级、插入锚点（`historyBar.after(node)`）、`data-agent-command-part` / `data-command-id` 绑定、`node.hidden = !historyAllowed()` 与 `resultBand.hidden = !isSessionDetail(kind)`、`renderMarkdownInto()` / `renderCommandProcess()` 调用链、`replaceDetailNodes → replaceResultNode → renderMarkdownInto` 同周期顺序全部未动。
- **样式保留**：结果带仍有 `margin:8px 0 0; padding:8px`、边框、`--color-bg-deep` 背景、`white-space:pre-wrap` / `overflow-wrap:anywhere`（`.is-markdown` 仍覆盖为 sans/`--fs-sm`/`white-space:normal` 与 p/ul/ol 间距），仅取消有界滚动；未新增设计 token。
- **D-219 覆盖**：`docs/design/0025-agent-result-layer.md` 的「保留有界滚动」验收项与 ADR 的设计推荐与本决策冲突，本任务写域不含 `docs/`，未改文档；以 D-219 与 `todo/decisions.md` 为现行事实源，文档同步留给 design-lead / todo-curator。

## 门禁结果（亲跑输出，提交前产品代码与测试已稳定）

| 门禁 | 结果 | 摘要 |
|---|---|---|
| 定向 `pnpm exec vitest run`（6 个 agent-session 相关文件） | **PASS** | 6 文件 / 29 测试通过，退出码 0 |
| `pnpm test` | **PASS** | 146 文件 / 957 测试通过（基线 145/951；+1 文件 / +6 测试），退出码 0 |
| `pnpm typecheck` | **PASS** | `tsc -p tsconfig.json --noEmit` 无诊断，退出码 0 |
| `pnpm build` | **PASS** | `tsc` + `copy-renderer-contracts.mjs` 成功，退出码 0；未产生额外产品文件差异 |
| `pnpm check` | **PASS** | version / layout / granularity / src-layout / shared navigation / role-contracts 全通过；24 项既有 WARN（G3:19 G6:4 G7:1）未新增 |
| `git diff --check`（仅本任务 7 文件） | **PASS** | 无输出，退出码 0 |

> 全仓 `git diff --check` 退出码 2，来自工作区其他 agent 未提交的 `team/memory/design-lead.archive.md:1028` 与 `dev-implementer.archive.md:2049`（new blank line at EOF），均不在本任务写域；未代为修改。

## 新增聚焦测试钉住的约束

1. **无内部滚动**：`.agent-command-result` 规则块无 `max-height` / `overflow` / `overflow-y` / 高度上限声明，也无截断或 line-clamp；`overflow-wrap:anywhere` 仅是换行提示。
2. **自然铺开**：结果带 `flex:0 0 auto`，无绝对/固定/sticky 定位，保留 `white-space:pre-wrap` 与 `.is-markdown` 渲染类；JS 不含 `scrollTop` 或 wrapper 类名。
3. **整页签滚动**：`.agent-detail-content` 与 `.content-pane` 均为 `overflow:auto`，后者为 `display:flex; flex-direction:column; height:100%; min-height:0`；`shell.css` 行数 ≤2061。
4. **保留语义**：结果仍是单个裸 `div`（`data-testid` / `data-agent-command-part` / `data-command-id`），无结果返回空串；`historyBar.after(node)` 锚点、会话页签隐藏、`[hidden]` 合并选择器、同周期 `replaceDetailNodes → replaceResultNode → renderMarkdownInto` 均被 pin。
5. **既有测试更新理由**：`t0006` / `t0007` / `t0011` / `t0017` / `ui38` 中「结果带必须 `overflow:auto` / `max-height`」的正向断言正是 D-219 明确推翻的旧形态，改为「无内部滚动 + 窗格承担滚动」；未删测试、未放宽其它断言。

## 约束 / 剩余风险

- **T-0021 与 T-0017 均未标记 complete**：D-219 只授权重做，不等于验收；批注保持 open，需 dev-reviewer、design-lead、visual-designer 评审及 L5（真实 GUI 交互）/ L6（用户点检）后由 Lead 关闭。本实现未复用 T-0017 的 approve 作为通过依据。
- **未做真实 GUI / DOM 验证**：本环境无 DOM harness，结论来自导出 markup、源码与 CSS 静态 pin，非截图或像素实测。需用户在 GUI 点检：长回复是否完整铺开且可被整页签滚动、滚动条是否出现在窗格而非结果框内、Markdown 是否仍渲染、切到概览/文件页签结果是否消失且切回恢复、历史行切换与轮询终态是否仍同步、无结果命令是否仍无结果带、下拉是否仍不透明且不改变布局。
- **flex 高度行为为 CSS 语义推断**：`flex:0 0 auto` + 窗格 `overflow:auto` 应使长结果撑开滚动区，但未以浏览器 `scrollHeight > clientHeight` 实测；若 L5 发现窗格未滚动，应另立决策检查更外层 `.main-content`（`overflow:hidden`）与窗格高度约束，不在本任务内扩大写域。
- **文档漂移**：ADR-0025 §设计取舍「保留有界滚动」与验收清单对应项已与 D-219 冲突；`docs/` 不在本任务写域，未改，需 design-lead / todo-curator 同步。
- **错误态身份钩子（继承）**：读取失败时 `.agent-session-error` 无 `data-command-id`（D-209/T-0011 N2 既有观察），本轮未扩大范围。
- **非 Lead Agent**：无历史命令、无结果带，行为未变。
- **CSS 行数**：2060（较 T-0011 基线 2061 少 1 行），未 rebaseline；无新设计 token。

**Decision:** 以 `abe04da` 实现 D-219 的最小可逆改动（仅 CSS + 断言更新），并把 T-0021 证据与索引以独立 append-only 提交登记，不关闭任何任务或批注。

**Why:** 用户连续否决「包装 / 内滚 / 层级不对」，本轮必须可追溯到原话与决策；证据中的提交哈希只能在提交后取得，按同目录 T-0017 先例分两次提交，保证事实源自洽且不夹带他人写域。
