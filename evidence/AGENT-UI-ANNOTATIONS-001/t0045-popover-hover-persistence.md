# T-0045：持久悬浮窗不被无关悬停关闭 + 删除核验按钮（D-244）

> schema: chorus/evidence-note/v1
> task: T-0045（实现派发；**不是**任务关闭、D-239 关闭、验收 L5/L6 或评审通过）
> decision: [`../../todo/decisions.md`](../../todo/decisions.md) D-244（commit `e3307598457b171fece323725cb52ee1d915f020`）；bug 登记 [`popover-hover-state-bug-d244.md`](popover-hover-state-bug-d244.md)
> date: 2026-11-27
> implementation commit: `64c91eb2b2c0a613d01528e5b4ccc5e31d0b29a3`（`fix(popover): T-0045 keep persistent windows alive on hover; remove verify`，含 `Decision:` / `Why:`；提交仅含本证据所列 12 个文件）
> status: implementation-written-gates-green-re-review-pending-not-accepted

## 1. 根因与修复

根因（用户 L6 点检）：`agent-tools-ui.js` 的 `onPointerOver` 对所有 `[data-tool-id]` 无条件 `popover.show(tool, button, true)`；`controller.js` 的 `transition('show', transient=true)` 把任何既有窗口重置为 hover 生命周期并 `scheduleHoverClose()`，pinned/unpinned/minimized 窗口在悬停别的按钮后 120ms 消失。

修复分两层，语义单一、无 shim：

- **UI 意图层**：`onPointerOver` / `onPointerOut` 先查 `popover.isPersistent()`；持久窗口存在时，悬停与离开别的按钮都不产生任何 show/close 调用。点击路径不变，`show(..., false)` 仍可显式替换内容。
- **状态机权威层**：`controller.js` 新增 `isPersistent = () => !!state.tool && effectiveMode(state) !== POPOVER_STATE.HOVER`；`show()` 首行 `if (transient && isPersistent()) return;`（在 `!tool → hide()` 之前，故未登记 id 的悬停同样不能关闭持久窗）；`scheduleHoverClose()` 的守卫从 `state.lifecycle !== HOVER` 改为 `effectiveMode(state) !== HOVER`，使「minimized 但底层 lifecycle=hover」也不再被重新排程关闭。对外暴露 `isPersistent` 供 UI 复用同一判定。

## 2. 需求逐条落地

| 需求 | 落点 |
|---|---|
| 非 hover 窗口不被关闭 / 替换 / 降级 / 重排关闭 | `show()` transient 守卫 + `isPersistent()` 守卫 + `effectiveMode` 排程守卫；`t0045` 对 unpinned/pinned/minimized 分别断言节点同一性、markup 不变、坐标不变、`clock.pending === 0` 且 advance(1000) 后仍在 |
| hover 只在无持久窗口时打开 | 空状态 `isPersistent() === false` → 预览打开并排程 120ms；已有 hover 预览时悬停别的按钮仍替换预览（既有行为保留） |
| 点击可显式替换 | `show(..., false)` 不受 transient 守卫影响；pinned 状态下点击别的工具按钮换为第二工具、回到 unpinned |
| 删除核验按钮 | `markup.js` 删该按钮节点；`controller.js` 删 action 分支（仅余 pin/minimize）；`state.js` 删 `verified` 标志与 `verify` reducer 分支；`shell.css` 删只服务该按钮的 `.cvn-btn.is-on`；旧证据 t0040/t0041/t0044 的现行措辞按 D-244 更正并指向本证据。**未重命名、未迁移到别处**。 |
| 按钮视觉与字形不改 | 本轮只删一个 action 节点；未改其余按钮的类名、文案、字形或布局；图标/视觉重设计属独立美术任务，不在本任务范围。 |

## 3. 实际写入与行预算

| 文件 | 变更 | 行数 |
|---|---|---|
| `src/desktop/renderer/shell/content/agent-tools-ui.js` | `onPointerOver` / `onPointerOut` 增加 `isPersistent()` 门控 | 167 ≤300 |
| `.../popover/controller.js` | `isPersistent()`、transient 守卫、`effectiveMode` 排程守卫、删 verify action；`activate` / 两常量同行以守住棘轮 | **295 ≤295** |
| `.../popover/state.js` | 删 `verified` 字段与 reducer 分支 | 60 ≤300 |
| `.../popover/markup.js` | 删核验按钮节点 | 41 ≤300 |
| `.../popover/README.md` | 职责段补记 D-244 持久窗口语义；五段语料不变 | 42 |
| `src/desktop/renderer/shell/shell.css` | 删 `.cvn-btn.is-on`（1992 → **1991**，净 −1，无 re-baseline） | 1991 ≤1992 |
| `tests/unit/t0045-popover-hover-persistence.test.ts`（新增） | 11 个断言：unpinned/pinned/minimized 存活、minimized-hover 不重排、未登记 id 不隐藏、空状态预览、预览替换、点击替换、mount 真事件门控、verify 全链路负向断言、预算 | 313 ≤400 |
| 本目录 `README.md` / `t0040` / `t0041` / `t0044` 证据 | 索引新增；旧现行措辞删除核验按钮声明并指向本证据（append-only 语义：历史仍可读，现行口径以本证据为准） | — |

未改：`agent-detail-content.js`、`geometry.js`、`frame.js`、`ui/tokens.css`、`todo/`、`docs/`、任务板、dispatch-log、AOCI/索引、`scripts/*`（含布局/粒度基线）、既有测试。`content/` 直接 `.js` 实测 **10/10**；`content/popover/` 直接 `.js` 仍 5。无新 G3 debt、无 re-baseline。

## 4. 门禁（执行者自报，须 Lead 复跑；自报不算验收）

| 命令 | 结果 |
|---|---|
| `pnpm test` | PASS — 157 files / 1100 tests，0 failed（新增 11 个 T-0045 断言） |
| `pnpm typecheck` | PASS（exit 0） |
| `pnpm build` | PASS（exit 0；renderer contracts 复制完成） |
| `pnpm check` | PASS（exit 0；version / layout / granularity / src-layout / shared-navigation / role-contracts 全 OK；24 项既有 G3/G6/G7 WARN 均为存量登记债务，未新增违规） |

## 5. 披露与边界

- **未关闭 T-0045 / D-239**；未改任务板、dispatch-log、task status；评审通过 ≠ 验收通过。
- D-241/D-242/D-243 的既有约束未动：无 guide/connector、rAF 合帧拖拽、Chorus-native 令牌/几何、Q11 浅色纯色染、T-0041 焦点/body 滚动修复均由既有测试（t0040/t0041/t0044/t0034/t0031）覆盖并保持通过。
- 验收 L5（真实 DSH 会话 trace）与 L6（用户点检）未做；fake DOM + 手动时钟只证明状态机与门控语义，不替代真实浏览器悬停/指针轨迹。多窗并存仍未实现，不声称多窗行为通过。
- 本轮未改按钮视觉或替换任何字形；美术团队的重设计任务与本修复正交，后续若改动需另立证据。
