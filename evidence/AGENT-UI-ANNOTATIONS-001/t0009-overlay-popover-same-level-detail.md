# T-0009 实现证据 — D-205 覆盖式历史浮层 + D-206 命令详情同层

> **用途**：登记 T-0009 的提交、源文件哈希、门禁结果与未决风险（append-only）。
> **用户原话**：`下拉列表不是把顶栏撑开`；`把这个做到和输入框同层，不要再外包`。
> **关联**：[`README.md`](README.md)、[`ui-pattern-dropdown-vs-inline-disclosure.md`](ui-pattern-dropdown-vs-inline-disclosure.md)（D-205）、[`annotation-command-same-level-as-input-d206.md`](annotation-command-same-level-as-input-d206.md)（D-206）、[`../../todo/decisions.md`](../../todo/decisions.md) D-205/D-206、`../../docs/design/0024-agent-session-detail.md` D-205/D-206 修订。
> **记录时间**：2026-11-25T13:45:07.9700058+08:00。
> **基线**：当前 HEAD `02f2b89 chore(ui): queue popover and same-level rework`（T-0008 / D-204 会话页签作用域已提交）。
> **状态**：实现已提交；T-0009 **未完成**（未标记 complete，两个批注保持 open，待重新 dev / design / visual 评审与用户点检 L5/L6）。T-0008 及更早任务的任何 approve 均不作为本次关闭依据。

## 职责

把 D-202 以来一直为「文档流内展开」的历史列表改为真正的覆盖式下拉浮层：脱离文档流、顶栏高度不变、命令详情不被下推；用 body 级 portal + `position: fixed` + `z-index` 绕开 `.agent-detail-content` 的 overflow 裁剪，按按钮视口矩形锚定，支持点击外部 / Escape 关闭。并按 D-206 去掉 `.agent-command-shell` / `.agent-command-list` 外包，`article.agent-command` 直接作为 `section.agent-session` 的子节点与 `form.lead-composer`（含 textarea）同层。保留 D-204 会话页签作用域、D-203 tabs 下方位置、D-202 `--radius-md` 圆角矩形按钮、行切换详情与一屏一命令（D-196）。

## 边界

只写 `src/desktop/renderer/shell/content/agent-detail-content.js`、`src/desktop/renderer/shell/shell.css`、`tests/unit`、`evidence/AGENT-UI-ANNOTATIONS-001`；未写 `docs/`、`todo/`、`.chorus/`、其他 `evidence/` 子目录或他人写域，未夹带工作区其他 agent 的改动。产品 JS 由 297 行降到 **272 行**（棘轮只减不增，仍在 L12 的 300 行上限内）；新增测试 148 行（≤400）；未新增视觉 token。`pnpm build` 未产生工作区产品文件差异。

## 依赖

`src/desktop/renderer/shell/content/agent-detail-content.js`、`src/desktop/renderer/shell/shell.css`、`tests/unit/t0009-overlay-popover-same-level-detail.test.ts`（新增）以及为适配新 DOM/浮层而最小化更新的 `t0006` / `t0007` / `t0008` / `ui38` 四个既有用例（仅改被 D-205/D-206 有意推翻的断言，未删测试）。

## 设计取舍

- **portal + fixed 锚定**：挂载时创建 `div.agent-command-history-portal[data-testid=agent-command-history-portal]` 追加到 `document.body`；每次 `renderCommands()` 重建顶栏后把新菜单节点 `portal.appendChild(menu)` 移出顶栏。CSS 令菜单 `position: fixed; z-index: 40` 且无 `margin-top`，JS 用 `toggle.getBoundingClientRect()` 写 `top = rect.bottom + 4`、`left = clamp(rect.left)`；`resize` / 捕获阶段 `scroll` 重新定位。portal 用 `display: contents`，自身不占布局、不产生裁剪盒。由此顶栏只含按钮一行，菜单不再撑高父容器，也不被 `.agent-detail-content { overflow: auto }` 裁掉。
- **关闭语义**：`document` 上的 click 委托在点击目标既非按钮也非菜单时 `closeHistory()`；`document` keydown 在 `Escape` 时关闭并把焦点还给按钮。`closeHistory()` 统一写 `menu.hidden = true` 与 `aria-expanded="false"`；`portal` 与 `element` 共用同一组 row/toggle 处理器，portal 中的历史行点击/Enter/Space 仍可切换详情。
- **D-204 作用域延伸到浮层**：`historyAllowed()` 仍由 `activeDetail()` 判定；切离会话页签时 `setDetail()` 除 `historyBar.hidden = true` 外，还调用挂载返回的 `closeSessionHistory()`，避免 portal 中的菜单在隐藏页签上残留可见。
- **D-206 同层 DOM**：`sessionMarkup()` 直接在 `section.agent-session` 内输出 `<article class="agent-command" data-testid="agent-command-detail">`，紧邻 `<form class="lead-composer">`；`renderCommands()` 用 `detail.outerHTML = commandDetailMarkup(current)` 原位替换单一 article，读取失败时在该 article 内写入错误态（不新增 wrapper）。滚动从原 `.agent-command-list` 移到 `.agent-command` 自身（`max-height` + `overflow-y: auto`），CSS 中两个旧 wrapper 选择器被删除。
- **保留项**：按钮唯一、带 `--rounded` / `--outlined`、`--radius-md` 而非 `--radius-pill`；顶栏仍为 tabs 紧邻兄弟节点、`flex:0 0 auto`；历史行 `role="button" tabindex="0"` + Enter/Space；`recentCommands(12)` 与「一屏一命令」不变。

## 提交与哈希

| 项 | 值 |
|---|---|
| 实现提交（短 / 完整） | 见文末「提交后追加」 |
| 提交标题 | `feat(ui): overlay history popover and same-level command detail (D-205 + D-206)` |
| 提交含 `Decision:` | 是（覆盖式浮层取代 in-flow 展开；portal + fixed 锚定绕开裁剪；点击外部/Escape 关闭；详情 article 与 composer 同层并删除 wrapper；D-204/D-203/D-202 约束保留） |
| 提交含 `Why:` | 是（用户明确否决「把顶栏撑开」与「外包」，要求下拉浮层与同层；内联展开不满足视觉与交互定义） |
| `src/desktop/renderer/shell/content/agent-detail-content.js` | `e5ecb541c36f28a34bd5525ef16ed1d0a50f99e861bbf1357397c544e154b54b`（272 行） |
| `src/desktop/renderer/shell/shell.css` | `3e51ffe6f7b91e2ad712b708de9cb4da343e95fac460bfe8ea74e8d67a585a9e`（2070 行） |
| `tests/unit/t0009-overlay-popover-same-level-detail.test.ts` | `188dd14d3999a8b9e3d219b50864458e08d2b437920f74adbb3a4dfda33979ac`（148 行） |
| `tests/unit/t0008-session-tab-scoped-history-bar.test.ts` | `ff40c3182964494990dbc79e983cacb494132cd48fe1107fa8d1000745ef7544`（116 行） |
| `tests/unit/t0007-history-bar-below-tabs.test.ts` | `6c6a942fab6430c394048c4439df44cf4b5c1da9882da9466f3ddbaacc014d66`（112 行） |
| `tests/unit/t0006-history-topbar.test.ts` | `282562f5271e6cc3f40701a52f74043b5f1673f657b8250db5b2ca468f6e2f0b`（86 行） |
| `tests/unit/ui38-agent-session.test.ts` | `039623cf400f312acb59a8251e91ba746746ae20415551e43246c51d1d85b38b`（114 行） |

> 四个既有用例只更新了被 D-205/D-206 有意推翻的结构断言（wrapper → 同层 article、`shell.innerHTML` → `detail.outerHTML`、element 内联监听 → 命名处理器 + portal 监听、`.agent-command-list` CSS → `.agent-command`），测试数量未减少（各文件 4/4/4/4）。

## 门禁结果（亲跑输出，提交前产品代码已稳定）

| 门禁 | 结果 | 摘要 |
|---|---|---|
| `pnpm exec vitest run tests/unit/t0009-… t0008-… t0007-… t0006-… ui38-…` | **PASS** | 5 文件 / 22 测试通过（含 6 条 T-0009 聚焦测试），退出码 0 |
| `pnpm test` | **PASS** | 141 文件 / 932 测试通过（T-0008 基线 140/926；+1 文件 +6 测试），退出码 0 |
| `pnpm typecheck` | **PASS** | `tsc -p tsconfig.json --noEmit` 无诊断，退出码 0 |
| `pnpm build` | **PASS** | `tsc` + `copy-renderer-contracts.mjs` 成功，退出码 0；工作区产品文件无新增差异 |
| `pnpm check` | **PASS** | version / layout / granularity / src-layout / shared navigation / role-contracts 全通过；24 项既有 WARN（G3/G6/G7）未新增，退出码 0 |

## 新增聚焦测试钉住的约束

1. **浮层而非内联展开**：唯一 `<button>` 带 `--rounded` / `--outlined`，`aria-expanded` 与 `aria-controls` 配对，菜单默认 `hidden`、展开态去掉 `hidden`；无 `<details>/<summary>`、无 `style="height`、菜单 CSS 无 `margin-top`。
2. **脱离文档流 / 不裁剪 / 不撑高**：源码钉住 `document.body.appendChild(portal)` → `portal.appendChild(menu)` → `getBoundingClientRect()` 锚定 `top/left`，`resize` 与捕获阶段 `scroll` 重定位，未写 `historyBar.style.height`；CSS 钉住 portal `display: contents`、菜单 `position: fixed` + `z-index` + `overflow-y:auto`，栏仍 `flex:0 0 auto` 且无 `overflow-y:auto`。
3. **点击外部 / Escape**：源码钉住 document 级 click/keydown 委托、`event.key === 'Escape' || !historyOpen`、`closeHistory()`、`aria-expanded="false"`、焦点回按钮、portal/element 共享行处理器，并在 `stop()` 中移除全部监听与 portal 节点。
4. **同层 DOM**：`sessionMarkup(true)` 中恰好一个 `<article class="agent-command">` 与一个 `<textarea>`，且 `</article><form class="lead-composer" …><textarea …` 相邻同层；无 `agent-command-shell` / `agent-command-list`；`commandDetailMarkup()` 返回单一 article（含空态），渲染用 `outerHTML` 原位替换；CSS 中旧 wrapper 选择器不存在、滚动在 `.agent-command` 上。
5. **保留 D-204/行切换**：会话页签外栏带 `hidden`、`isSessionDetail()` 判定、`if (!historyAllowed()) return;` 两处、`if (!isSessionDetail(kind)) closeSessionHistory?.();`；历史行 `data-archive-command` 不含当前命令，切换后只出现一条 `article.agent-command`，Enter/Space 接线仍在。

## 约束 / 剩余风险

- **T-0009 未标记 complete**：两个批注保持 open；按 D-205/D-206 需重新 dev-review、design-lead / visual-designer 复审及 L5（真实 GUI 交互）/ L6（用户点检）后方可关闭。
- **未做真实 GUI 验证**：本环境无 DOM harness；浮层断言基于导出纯函数的真实 markup 输出与源码/CSS 静态钉住，非点击实测。用户必须在 GUI 点检：展开时顶栏高度与详情位置不变、列表覆盖在内容之上不被滚动容器裁切、点击外部与 Escape 能关闭、按钮始终贴着锚点、切到概览/文件引用后浮层消失。这是最大剩余风险。
- **portal 坐标随视口**：使用 `getBoundingClientRect()` + `position: fixed`，在缩放/滚动时通过 resize/scroll 重定位；若后续引入带 `transform`/`filter` 的祖先或嵌套 iframe，需要重新验证锚定（当前 portal 直挂 `document.body`，无此类祖先）。
- **浮层宽度下界**：`min-width: 220px` + `left` 右边界钳制使用固定 240px 估算；极端窄视口下可能仍需视觉微调，属 L6 点检项。
- **隐藏态节点保留**：为维持 D-203 的 tabs 紧邻兄弟节点稳定锚点，非会话页签的栏仍以 `hidden` 属性留在 DOM；portal 菜单在页签切换时仅隐藏不删除（关闭时 `hidden = true`），若用户要求 DOM 层面彻底移除需另立决策。
- **历史栏仅在 Lead 详情页出现**：非 Lead 无历史命令故不渲染空控件；未改变该既有行为。
- 本实现**未**引用 T-0008 或更早任务的任何评审 approve 作为批准依据。

---

## 提交后追加（2026-11-25T13:45:57.1162237+08:00）

> append-only：上方记录保留原样；本节在提交完成后补记可证提交身份与暂存区范围。

| 项 | 值 |
|---|---|
| 实现提交（短 / 完整） | `47376cf` / `47376cfdf69ba2e42bb571eec50cd444b60a63d6` |
| 提交标题 | `feat(ui): overlay history popover and same-level command detail (D-205 + D-206)` |
| `Decision:` / `Why:` | 均存在于提交正文：portal + fixed/z-index 浮层按按钮矩形锚定、外部点击/Escape 关闭、绕开 overflow 裁剪、顶栏不撑高；详情 article 与 composer 同层并删除 wrapper；保留 D-204/D-203/D-202 约束 / 用户否决内联展开与外包，D-205/D-206 覆盖既有形态 |
| 提交范围核验 | `git show --pretty=format: --name-only HEAD` 仅含 9 个文件：本证据目录的 `README.md` 与本文件、`agent-detail-content.js`、`shell.css`、新增 `t0009` 聚焦测试，以及被 D-205/D-206 结构变更波及的 `t0006` / `t0007` / `t0008` / `ui38` 四个既有用例；未夹带工作区其他 agent 的改动 |
| 提交后状态 | 产品代码与测试文件未再改动；本追加仅更新证据文件本身 |
