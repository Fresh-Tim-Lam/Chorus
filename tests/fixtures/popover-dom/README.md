# tests/fixtures/popover-dom — 悬浮窗单测共享假 DOM

> 引入：T-0080 / D-274。用途：让悬浮窗相关单测（拖拽、hover 门控）共用一份假 DOM，而不是每个测试文件各写约 100 行。

## 职责

- 提供一个**够用的** DOM 替身 `FakeNode`：`innerHTML` 解析成子节点树（带 `data-testid` / `data-popover-action`）、`querySelector` 只支持 `[data-testid="x"]`、`closest()` 额外支持 `.class`、`emit()` 派发到所有监听器、按 `pointerId` 追踪 pointer capture。
- 提供 `createHarness()`：安装/还原 `document`、`window`、`Element`、`requestAnimationFrame`，并给出**确定性**的帧与定时器队列（`runFrame()` / `fireTimers()` 显式触发）。

## 边界

- **不是**真实 DOM：不解析 CSS、不做布局、不模拟真实事件捕获/冒泡顺序。
- **不得被 `src/` 引用**：它只在测试里存在，运行时零依赖。
- 只覆盖悬浮窗模块实际用到的 API；新增 API 前先确认被测模块真的调用它。

## 依赖

- 被 `tests/unit/t0080-popover-drag-hover-gate.test.ts` 使用。
- 结构跟随 `src/desktop/renderer/shell/content/popover/{window-node,interactions,manager}.js` 的 DOM 用法。

## 设计取舍

- **为什么手写而不用 jsdom**：jsdom 在受限沙箱下依赖更重，且本仓既有 popover 测试已用手写替身（`t0044`）；抽取共享件而不是再写一份，避免两份替身行为漂移。
- **为什么定时器要可显式触发**：hover 关闭是 120ms 计时器，测试必须能确定性地「到点」而不真的等，否则用例会慢且不稳。
- **为什么 `createHarness()` 里保存/还原全局**：多个测试文件同进程跑，未还原的全局会污染其他文件。

## 约束

- 任何改动都要保持「拒绝比真实 DOM 更宽松」：替身若比真实实现更宽松，会放过真实缺陷。
- 文件 ≤400 行（L12）；不得引入运行时依赖。
