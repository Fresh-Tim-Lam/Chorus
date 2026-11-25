# T-0017 实现证据 — D-210 + D-214 结果带上提到详情内容窗格

> **用途**：登记 T-0017 的提交、源文件哈希、门禁结果与未决风险（append-only）。
> **用户原话**：`把这一段消息也解放出来到上一层ui结构`（ann-mwvud58z-288d417a，2026-11-25 16:08，D-210）；D-214 三条拍板：①结果带只在「会话」页签显示；②顺序 tabs → 历史栏 → 结果带 → 内容面板；③无结果时直接移除结果带、不显示空态文案。
> **关联**：[`README.md`](README.md)、[`user-annotations-2026-11-25-1608.md`](user-annotations-2026-11-25-1608.md)、[`d210-result-layer-design-note.md`](d210-result-layer-design-note.md)、[`../../docs/design/0025-agent-result-layer.md`](../../docs/design/0025-agent-result-layer.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-210 / D-214、[`t0011-command-inner-content-same-level.md`](t0011-command-inner-content-same-level.md)（D-209 基线）。
> **记录时间**：2026-11-25T17:15:00+08:00。
> **基线**：实现前 HEAD `b41ab1c947144d6e681ea605ab309c060d996562`（`chore(tasks): dispatch implementation sequence`）。
> **状态**：实现已提交；T-0017 **未完成**（不标记 complete，批注保持 open，待 dev/design/visual 评审与 L5 真实 GUI / L6 用户点检后由 Lead 关闭）。D-209/T-0011 的「结果留在 section.agent-session」结论在结果节点归属层级上被 D-210 明确覆盖，不作为本任务通过依据。

## 职责

把 `div.agent-command-result[data-testid=agent-command-result]` 从 `section.agent-session` 上提一层，成为 `section.content-pane.agent-detail-content[data-testid=agent-detail]` 的**直接子节点**，位于 tabs + 历史栏之后、overview/session/files 三个内容面板之前。`agent-command-head/text/process/meta` 与 `form.lead-composer` 保持原位置不动。结果节点仍是裸 `div`，不新增 wrapper / slot，不用 CSS 伪造层级。保留 `data-agent-command-part` 与 `data-command-id`（与当前命令头一致）、`renderMarkdownInto()` 渲染、有界滚动、一屏一命令、D-204..D-209、覆盖式浮层与不透明下拉。按 D-214：仅会话页签可见、无结果直接移除。

## 边界

只写 `src/desktop/renderer/shell/content/agent-detail-content.js`、`src/desktop/renderer/shell/shell.css`、`tests/unit`、`evidence/AGENT-UI-ANNOTATIONS-001`；未写 `docs/`、`todo/`、`.chorus/`、其他 `evidence/` 子目录或他人写域，未夹带工作区其他 agent 的改动。产品 JS 由 270 行降到 **269 行**（棘轮只减不增；新增逻辑按文件既有单行函数风格紧凑落位）；`shell.css` 由 2061 行变为 **2064 行**（+3：1 行结构注释 + 2 行 `.agent-command-result[hidden]` 显式隐藏规则，CSS 无机器行数门禁，见「剩余风险」）；新增测试 128 行（≤400）；未新增设计 token。

## 依赖

`src/desktop/renderer/shell/content/agent-detail-content.js`（`commandDetailNodes` / 新增 `commandResultMarkup` / `replaceDetailNodes` / 新增 `replaceResultNode` / `renderCommands` / `setDetail`）、`src/desktop/renderer/shell/shell.css`、新增 `tests/unit/t0017-result-band-pane-level.test.ts`，以及被 D-210 结构覆盖而最小化更新的 `tests/unit/t0011-command-inner-content-same-level.test.ts`（仅改被推翻的结果节点断言，未删测试）。复用既有 `resultOf()` / `renderMarkdownInto()` / `renderCommandProcess()` / `historyBar` 锚点，不新增数据源。

## 设计取舍

- **真实层级而非伪结构**：结果节点由 `replaceResultNode()` 以 `historyBar` 为稳定锚点用 `anchor.after(node)` 插入到窗格根直接子位置，紧随历史栏、先于 overview 面板；DOM 上不再是 `section.agent-session` 的后代，与会话区、overview、files 面板同级。未新增任何 wrapper / slot，未使用 sticky / absolute 伪造上提。
- **插入锚点与详情簇分离**：`replaceDetailNodes()` 的 `[data-agent-command-part]` 清理作用域从整个 `element` 收窄到 `session`（`section.agent-session`），避免扫到并错误复位窗格级结果带；结果节点由独立 `replaceResultNode()` 管理，先按 `[data-testid=agent-command-result]` 清理再决定是否插入。错误态刷新也先 `replaceResultNode('')` 清掉陈旧答案。
- **同一命令绑定**：结果节点新增 `data-command-id="${command.id}"`，与 `agent-command-head` 的 `data-command-id` 来自同一个 `command` 对象；轮询到终态与历史行切换都经 `renderCommands()` 同周期重建会话详情与结果带，避免陈旧答案。
- **会话页签可见性（D-214①）**：插入时 `node.hidden = !historyAllowed()`，`setDetail()` 切页签时 `resultBand.hidden = !isSessionDetail(kind)`，CSS 补 `.agent-command-result[hidden] { display: none; }` 显式兜底；与 D-204 历史栏同作用域。
- **次序（D-214②）**：窗格模板顺序 tabs → 历史栏 → 面板不变，结果带插在历史栏与面板之间，运行时顺序 `replaceDetailNodes` → `replaceResultNode` → `renderMarkdownInto`。
- **无结果移除（D-214③）**：`commandResultMarkup()` 对无 `result.result/error` 的命令、`null` / `undefined` 一律返回空串；`replaceResultNode('')` 直接移除，不渲染「暂无结果」空态，不伪造答案。
- **未动的既有语义**：`commandTopBarMarkup()` / `historyBarMarkup()` / `detailHeaderMarkup()` / `tabsMarkup()` 未改；portal 生命周期、`getBoundingClientRect()` 锚定、点击外部 / Escape 关闭、`historyAllowed()` 双路径守卫、`selectedCommandId` 行切换、`renderMarkdownInto` / `renderCommandProcess` 调用链、D-207 `--radius-md` 圆角按钮、D-208 不透明 `--color-bg-raised` 下拉均未触碰。
- **测试更新理由**：`t0011` 中对「结果节点属于五个扁平详情节点之一」的正向断言正是 D-210 明确推翻的旧结构，改为「详情簇不再含结果 + 结果单独由 `commandResultMarkup` 发出」（未删测试，与 T-0010/T-0011 更新被推翻断言的先例一致）。新增 T-0017 聚焦用例 pin「窗格级直接子节点 / 插入锚点 / 会话页签可见性 / 无结果移除 / 既有不变量」。

## 约束

| 项 | 值 |
|---|---|
| 实现提交（短 / 完整） | 见文末「提交后追加」 |
| 提交标题 | `feat(ui): lift command result band to pane level (D-210/D-214)` |
| 提交含 `Decision:` | 是（结果节点上提为窗格直接子节点、historyBar.after 锚点、详情清理作用域收窄、data-command-id 绑定、会话页签可见、无结果移除、保留 D-204..D-209） |
| 提交含 `Why:` | 是（用户连续多次要求「上一层/解放出来」，D-210 明确否定留在会话区；D-214 已拍板三项，不得自行臆断） |
| `src/desktop/renderer/shell/content/agent-detail-content.js` | `10bfd47b6efaead08fbc6fd5f2be08eb4d84a98b2321819ae78938a773e1a1b7`（269 行） |
| `src/desktop/renderer/shell/shell.css` | `42e3ec88a1a1b7d19bfbbf713be3ac78c1c1f6796bc08cb243a2af4dab622191`（2064 行） |
| `tests/unit/t0011-command-inner-content-same-level.test.ts` | `ef90f41d80315e6ec02be8dd06e79cb3b037c29cd4d248a7814699304a470127`（79 行） |
| `tests/unit/t0017-result-band-pane-level.test.ts` | `2466a33fdc07127d6ece59d60a344c719fb5bc772c5cdaf3114afb8d06da7112`（128 行） |

## 门禁结果（亲跑输出，提交前产品代码已稳定）

| 门禁 | 结果 | 摘要 |
|---|---|---|
| `pnpm exec vitest run`（9 个 agent-session 相关文件） | **PASS** | 9 文件 / 41 测试通过（含 7 条 T-0017 聚焦测试），退出码 0 |
| `pnpm test` | **PASS** | 145 文件 / 951 测试通过（含新增 1 文件 / 7 测试），退出码 0 |
| `pnpm typecheck` | **PASS** | `tsc -p tsconfig.json --noEmit` 无诊断，退出码 0 |
| `pnpm build` | **PASS** | `tsc` + `copy-renderer-contracts.mjs` 成功，退出码 0；未产生工作区产品文件差异 |
| `pnpm check` | **PASS** | version / layout / granularity / src-layout / shared navigation / role-contracts 全通过，退出码 0；24 项既有 WARN（G3/G6/G7）未新增 |

## 新增聚焦测试钉住的约束

1. **窗格级直接子节点**：`commandResultMarkup()` 发出单个裸 `div.agent-command-result`，带 `data-testid` / `data-agent-command-part` / `data-command-id`，无 wrapper；`commandDetailMarkup()` 不再含结果节点；实现侧 `let anchor = historyBar` + `anchor.after(node)`，且 `[data-agent-command-part]` 清理收窄到 `session`。
2. **次序**：窗格模板 tabs → 历史栏 → 面板顺序不变；同周期 `replaceDetailNodes` → `replaceResultNode` → `renderMarkdownInto`，轮询 / 历史切换都走 `renderCommands()`。
3. **会话页签可见性**：插入时 `node.hidden = !historyAllowed()`，切页签时 `resultBand.hidden = !isSessionDetail(kind)`，CSS `.agent-command-result[hidden] { display: none; }`。
4. **无结果移除**：无结果 / `null` / `undefined` 均返回空串；`if (!html) return;` 与错误态 `replaceResultNode('')` 保证陈旧答案被清掉、不显示空态。
5. **既有不变量**：composer 与 head/text/process/meta 仍在 `section.agent-session`；结果仍有 `max-height` + `overflow:auto` 与 `.is-markdown` 样式；D-204 历史栏 `[hidden]`、D-205 portal、D-208 不透明下拉均未回归。

## 约束 / 剩余风险

- **T-0017 未标记 complete**：批注 `ann-mwvud58z-288d417a` 保持 open；需 dev-reviewer、design-lead、visual-designer 评审及 L5（真实 GUI 交互）/ L6（用户点检）后方可由 Lead 关闭。本实现未引用更早任务的 approve 作为通过依据。
- **未做真实 GUI 验证**：本环境无 DOM harness；结构与样式断言基于 exported 纯函数真实 markup 与源码 / CSS 静态 pin，非截图或像素实测。用户必须在 GUI 点检：结果带是否为窗格直接子节点、是否紧随历史栏且先于面板、切到概览/文件页签是否消失、切回会话是否恢复、长结果是否仍可滚动、Markdown 是否仍渲染、历史行切换与轮询终态是否同步、无结果命令是否完全没有结果带、展开下拉是否仍不透明且不改变结果带位置。
- **`historyBar.after(node)` 的 DOM 等价性**：`template.content.children` + `after()` 在浏览器中保证结果节点成为窗格根直接子节点；本轮只用源码 / markup 静态 pin，未以真实浏览器 DOM 检查 `parentElement` 身份（L5 项）。
- **CSS 行数 +3**：`shell.css` 由 2061 增至 2064（结构注释 1 行 + D-214 显式隐藏规则 2 行）。CSS 不在 `check-granularity` 机器门禁范围，但高于 T-0011 的 2061 棘轮基线；如需严格 CSS 只减不增，可由 design-lead / visual-designer 在评审中裁决是否把注释与规则合并到既有行。
- **错误态身份钩子**：沿用 D-209/T-0011 N2 的既有披露——读取失败时 `section.agent-session` 内的错误节点不带 `data-command-id`；本轮结果带在错误态被移除但当前无命令对象可供标识，属同一低风险观察，未扩大实现范围。
- **非 Lead Agent**：无历史命令、无历史栏、不挂载 `mountLeadSession`，因此不渲染结果带；未改变该既有行为。

---

## 提交后追加（2026-11-25T17:17:00+08:00）

> append-only：上方记录保留原样；本节仅在提交完成后补记可证提交身份与暂存区范围。

| 项 | 值 |
|---|---|
| 实现提交（短 / 完整） | `72f76c4` / `72f76c4a7b486a6dfda9661c3bb62e9022aa51f8` |
| 提交标题 | `feat(ui): lift command result band to pane level (D-210/D-214)` |
| `Decision:` / `Why:` | 均存在于提交正文：结果节点上提为窗格直接子节点、historyBar.after 锚点、详情清理作用域收窄、data-command-id 绑定、会话页签可见、无结果移除、无 wrapper / 伪 CSS 层级、保留 D-204..D-209 / 用户反复要求「上一层/解放出来」且 D-214 已拍板三项，留在会话区或用 CSS 伪层级会再次被 L6 否决 |
| 提交范围核验 | `git show --pretty=format: --name-only HEAD`（HEAD=实现提交时）仅含 6 文件：本目录 `README.md` 与本文件、`agent-detail-content.js`、`shell.css`、新增 `t0017` 聚焦测试，以及被 D-210 结构覆盖而更新断言的 `t0011`；未夹带工作区其他 agent 的改动（另 15 个未暂存文件属他人写域） |
| 提交后状态 | 产品代码与测试文件未再改动；本追加仅更新证据文件本身。 |

**Decision:** 以 append-only 追加可证提交身份与暂存区范围，不改产品代码与测试，不将 T-0017 标记为 complete。

**Why:** 证据须自洽且可追溯（事实源 = `72f76c4` + `git show --name-only`），提交哈希只能在提交后取得；按本目录 T-0011 先例以独立证据提交收口。T-0017 仍为 open；批注 `ann-mwvud58z-288d417a` 仍为 open；L5（真实 GUI）/ L6（用户点检）与新评审仍由 Lead 安排。

---

## 补充记录：T-0017 dev-review L12 偏差修复（2026-11-25）

> 本节仅追加 L12 行数棘轮修复的可证事实；**不 rebaseline**、不重开已拍板的 D-210/D-214、不将 T-0017 标记 complete。上方实现与评审记录保留原样。

| 项 | 值 |
|---|---|
| 触发 | dev-review（REV-T-0017 设计 / 视觉，N1）登记 `shell.css` 由 2061 增至 2064（结构注释 +1、D-214 注释 +1、`.agent-command-result[hidden]` 规则 +1），违反 AGENTS.md L12「存量文件冻结行数、只许减不许增（棘轮）」；机器门禁未覆盖 CSS 不构成豁免 |
| 修复提交（短 / 完整） | `227ca2e` / `227ca2e3aa0d924e5480f8c42a5667e4584766bb` |
| 提交标题 | `fix(ui): fold shell.css back to 2061 lines (L12 ratchet, T-0017)` |
| 提交范围 | `git show --pretty=format: --name-only HEAD` 仅 4 文件：`shell.css` 与三个测试（`t0017` / `t0008` / `ui38`）；未夹带工作区其他 agent 的改动 |
| 行数核验 | `shell.css` 2064 → **2061**（= T-0011 棘轮基线），未 rebaseline；`git diff --check` 无输出、退出码 0 |
| 新 CSS SHA-256 | `3ddce8fd7ece0803f0cc328a08798b5b73bc8368b1be1ab87293887776328f8d`（原 `42e3ec88…`） |

### 折叠方式（层叠语义不变）

| 改动 | 结果 |
|---|---|
| 结构注释 3 行 → 2 行 | 保留 D-209/T-0011「no article/wrapper，detail 节点是 section.agent-session 内 form.lead-composer 的直接兄弟」与 D-210/D-214「结果带是 history bar 之后的窗格直接子节点、仅 Session 页签」两条语义 |
| 删除独立 D-214 注释行与独立 `.agent-command-result[hidden] { display: none; }` 行 | −2 行；隐藏语义转移到已有选择器行 |
| `.agent-command-history-menu[hidden] { display: none; }` → `.agent-command-history-menu[hidden], .agent-command-result[hidden] { display: none; }` | −1 行；history menu 的 `[hidden]` 规则仍在（共享同一 `display:none` 声明），`.agent-command-result[hidden]` 仍强制不绘制、不占位 |

### 保留的语义 / 不变量

- 会话页签可见性：JS 仍 `node.hidden = !historyAllowed()` 与 `if (resultBand) resultBand.hidden = !isSessionDetail(kind)`；CSS `[hidden]` 规则仍生效，只是与 history menu 共用声明。
- D-214 顺序与无结果移除：`historyBar.after(node)` 锚点、`replaceDetailNodes → replaceResultNode → renderMarkdownInto` 顺序、`commandResultMarkup()` 无结果返回空串与 `replaceResultNode('')` 清理均未改动（本次 JS 文件零改动）。
- D-204 `.agent-detail-history-bar[hidden] { display: none; }` 原样保留；history bar / menu 的 `[hidden]` 规则均未删除。
- `.agent-command-result` 的 `max-height:160px` / `overflow:auto` 与 `.is-markdown` 规则原样保留；无视觉 token 变化。
- 三个测试的字符串 pin 从旧的两条独立规则改为合并选择器行，断言的仍是「结果带 `[hidden]` ⇒ `display:none`」。

### 门禁（本轮亲跑）

| 门禁 | 结果 |
|---|---|
| `pnpm test` | **PASS** — 145 文件 / 951 测试通过（首轮 2 个精确字符串 pin 失败，更新 `t0017` / `t0008` / `ui38` 三个测试后复跑全绿） |
| `pnpm typecheck` | **PASS** — `tsc -p tsconfig.json --noEmit`，退出码 0 |
| `pnpm build` | **PASS** — `tsc` + `copy-renderer-contracts.mjs`，退出码 0 |
| `pnpm check` | **PASS** — version / layout / granularity / src-layout / shared navigation / role-contracts 全通过；24 项既有 WARN（G3:7 G6:4 G7:1），无新增 |

### 约束与剩余风险

- 未 rebaseline：2061 是 T-0011 既有基线，不是新设基线。
- T-0017 仍为 open；批注 `ann-mwvud58z-288d417a` 仍为 open；L5（真实 GUI）/ L6（用户点检）与新评审仍由 Lead 安排。
- 未改动 `agent-detail-content.js`、`todo/decisions.md`、`docs/` 或任何评审文件。

**Decision:** 以合并选择器行 + 压缩注释的方式把 `shell.css` 折回 2061 行，保留 D-210/D-214 的结果带语义与 D-204 历史栏/菜单隐藏规则；同步更新三个测试的字符串 pin，不 rebaseline、不关闭 T-0017。

**Why:** L12 对存量文件只许减不许增，dev-review 已把 +3 行登记为偏差；机器门禁不覆盖 CSS 不代表契约豁免。合并 `[hidden]` 选择器既不改变层叠结果，也不触碰 JS 与判定基线，是可回退的最小修复（回退 = revert `227ca2e`）。
