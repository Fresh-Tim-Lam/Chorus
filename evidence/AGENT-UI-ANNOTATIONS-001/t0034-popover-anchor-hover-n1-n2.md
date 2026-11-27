# T-0034：M2 浮窗 N1/N2 视觉评审返工（锚点保持 + hover 生命周期）

> schema: chorus/evidence-note/v1
> task: T-0034（视觉 review request-changes N1/N2 修复；**不是**任务关闭、验收 L5/L6 或评审通过）
> review basis: `.chorus/reviews/REV-T-0031-visual-designer.md`（verdict=request-changes，N1 `:90-92` / N2 `:94-96`）
> design basis: `team/tools.json` `uiModel.detailPopover.states[hover]`（`:254-259`，「瞬态预览；离开延时关闭，指针移入窗体或再次悬停取消关闭」，`HOVER_CLOSE_MS=120`、`scheduleHoverClose()`、`pointerenter/leave`）；D-229 / D-236；AGENTS L13（不做第二套生命周期/兼容 shim）
> date: 2026-11-27
> status: implementation-written-gates-green-re-review-pending-not-accepted

## 1. 实际写入（全部在派发写域内）

| 文件 | 变更 |
|---|---|
| `src/desktop/renderer/shell/content/agent-tools-ui.js`（226 → 243 行，≤300） | ① `state` 增 `rect/top/left`；`show()` 一次性捕获触发元素 rect；`place()` 在每次 `render()` 重建节点后重算并回写已 clamp 的 `top/left`。② `render()` 增 `pointerleave → scheduleHoverClose`。③ `scheduleHoverClose()` 统一负责「仅 hover 态、先取消旧定时器、再挂唯一 120ms 定时器」。④ host `pointerout` 从 `popover.hide()` 改为 `popover.scheduleHoverClose()`。⑤ 单一生命周期 `createPopoverController()` 由 `popoverApp()` 单例调用一次。 |
| `tests/unit/t0034-popover-anchor-hover.test.ts`（新增，261 行，≤400） | 11 个行为/接线测试：极简 fake DOM + 手动时钟，真实验证 `render()` 替换节点后坐标回写、clamp 仍有效、hover 延时关闭/取消/重挂、hover→pin 可达、pin 态不受 hover-out 影响；另含单生命周期与行预算断言。 |
| 本证据 | 实现痕迹（design trace，**不是**验收或评审通过）。 |

未改 `agent-detail-content.js`（267 行冻结）、`shell.css`（1995 行冻结）、`team/*`、ADR、todo、任务板、dispatch-log、索引、AOCI、既有证据、其他测试。

## 2. N1 / N2 逐条落地

### N1 — pin/unpin/minimize/restore 不再丢锚点与 clamp

- 根因（评审 `:31`）：`show()` 在 `render()` 之后写 inline `top/left`；`onPopoverClick()` 只调 `render()`，`portal.innerHTML` 换成全新节点，inline 坐标丢失；`.agent-tool-detail` 是 `position: fixed` 且 portal 为 `display: contents`，故跳到静态位置。
- 修复：`show()` 把 `trigger.getBoundingClientRect()` 存进 `state.rect`（脱离触发元素生命周期）；`render()` 每次建完节点即调 `place(popover)`，用**存储的 rect** 加新节点的 `offsetWidth/offsetHeight` 重算 clamp 并回写 `style.top/left`。`hide()` 清空 `rect/top/left`。坐标不再依赖触发元素是否仍挂载，状态切换只重建 chrome，位置保持锚定且在视口内。
- 行为证据（测试）：`show()` → `{top:'592px',left:'268px'}`（800×1000 视口下 `top=700` clamp 为 `800-200-8`，`right=260` → `268`）；pin → minimize → restore → unpin 四次节点替换后 `coords()` 全等；edge case `right=990` 翻转为 `left=8px`，clamp 仍有效。

### N2 — hover 离开延时关闭、进入取消、再离开重挂

- 根因（评审 `:37`）：host `pointerout` 立即 `hide()`，浮窗在触发项右侧 8px，指针跨死区即被销毁，`pointerenter` 与「钉住」不可达；浮窗自身也无 `pointerleave` 重挂定时器。
- 修复（单一状态机，无第二套生命周期）：`scheduleHoverClose()` 只在 `state.mode === hover` 时动作，先 `cancelClose()` 再挂一个 `HOVER_CLOSE_MS=120` 定时器；host `pointerout` 与浮窗 `pointerleave` 都调它；浮窗 `pointerenter` 仍 `cancelClose`；再次 `show()`（re-hover）在 `cancelClose()` 后重挂。`pin/minimize` 点击先 `cancelClose()` 再改 mode，pin 态下 hover-out/pointerleave 均为 no-op。
- 术语对齐：`createPopoverController` 是**同一个**控制器的具名工厂，`popoverApp()` 仍是唯一生产实例（`if (app) return app;`）；测试断言 `document.body.appendChild(portal)` / `app = createPopoverController()` / `window.setTimeout` 各出现一次，不设兼容 shim 或第二生命周期（D-237 / L13）。

## 3. 门禁（执行者自报，须 Lead 复跑；自报不算验收）

| 命令 | 结果 |
|---|---|
| `pnpm test` | PASS — 152 files / 1037 tests（既有 151 files / 1026 tests + 本任务 11 tests） |
| `pnpm typecheck` | PASS（exit 0） |
| `pnpm build` | PASS（exit 0；renderer contracts 复制完成） |
| `pnpm check` | PASS（exit 0；version / layout / granularity / src-layout / shared-navigation / role-contracts 全 OK；24 项既有 G3/G6/G7 WARN 均为存量债务，未新增违规，未改 `scripts/layout-debt.json`） |

行预算复核：`agent-tools-ui.js` 243 ≤ 300；`agent-detail-content.js` 267 ≤ 267（未改）；`shell.css` 1995 ≤ 1995（未改）；`t0034-popover-anchor-hover.test.ts` 261 ≤ 400。

## 4. 明确未做 / 不得误读

- **未关闭 T-0034 / T-0031**，未改任务板、dispatch-log、task status；修复须由 visual-designer 复审 N1/N2，评审通过 ≠ 验收通过。
- 验收 L5（真实 DSH GUI 逐步操作）与 L6（用户点检）未做：真实 hover→pin→minimize→restore、120ms 体感、resize、弹窗视觉仍待实机验证；本测试用 fake DOM + 手动时钟，只证明源码层状态机与坐标回写，不声称真实浏览器行为。
- 评审 N3（窄窗双栏）、N4（reason 文案无专属样式）、N5/N6 非本次派发范围，未处理。
- 未触碰任何绑定/批准数据，未把任何 tool 升为 runtime-verified，未实现审批写入器或执行门禁；13 条工具仍 `verification: declared`。
- Q22（进程重启持久化）/ Q23（审批执行者）仍开放。

## 5. 剩余风险

- 本轮坐标在 `show()` 时捕获一次；若触发项在浮窗打开期间因布局变化移动，浮窗不跟随（与旧实现一致，未新增跟随语义）；D-236 未规定跟随。需要时用 scroll/resize 的既有 `onViewport` 关闭浮窗。
- 手动时钟测试未覆盖浏览器真实 pointer 事件序列（pointerout→pointerleave→pointerenter 的实际触发顺序与触摸指针差异），须 L5 实机确认。
- `createPopoverController` 为可测性导出；若后续新增第二个调用点会形成第二个 portal，仍由 `if (app) return app;` 与测试断言守住单例约束。
