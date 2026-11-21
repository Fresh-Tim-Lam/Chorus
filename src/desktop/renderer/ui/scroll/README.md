# src/desktop/renderer/ui/scroll/ — 滚动交互工具

## 职责

- [`horizontal-wheel.js`](horizontal-wheel.js)：横向-only 容器的普通 `wheel deltaY → scrollLeft` 映射；提供 `attachHorizontalWheel`（返回 cleanup）与 `bindHorizontalWheelTargets`（`[data-wheel-x]` 扫描）。
- 普通滚轮只在**有横向溢出且未到边界**时 `preventDefault`；Shift、trackpad `deltaX`、Ctrl/Cmd+wheel、无溢出、到边界一律放行父级。
- 双向 code/table/textarea **不得**使用本模块，保留原生纵向滚动。

## 边界

- 不改变滚动条视觉；视觉 token/全局规则在 [`../tokens.css`](../tokens.css) 与 [`../base.css`](../base.css)。
- 不做代码/表格方向键滚动（P1），不接管触摸手势、不设置 `touch-action:none`。
- 不扫描/绑定任意滚动容器；只绑定显式横向-only 选择器或 `[data-wheel-x]`。

## 依赖

- 无运行时依赖；被 [`../../shell/tabs-view.js`](../../shell/tabs-view.js)、[`../../files-workbench.js`](../../files-workbench.js)、[`../../shell/decisions/decisions-sidebar.js`](../../shell/decisions/decisions-sidebar.js) 调用。
- 测试：[`tests/unit/ui66-scrollbar-wheel.test.ts`](../../../../../tests/unit/ui66-scrollbar-wheel.test.ts)。

## 设计取舍

- 用显式 `attach` + 返回 cleanup，避免全局事件委托把纵向/双向容器误映射；动态重渲染的工作区条在每次 render 时 detach/attach。
- 边界判断用 `next === scrollLeft`，保证横向条到尽头后父级（面包屑/页面）仍可滚动。
- `deltaMode` 归一化：LINE=16px，PAGE=clientWidth，像素原值。

## 约束

- 只横向-only；新横向容器接入时同时加 `data-wheel-x` 并绑定，selector 清单由 owner 维护。
- 不引入 `touch-action:none`；不隐藏滚动内容；不新增第三方依赖。
