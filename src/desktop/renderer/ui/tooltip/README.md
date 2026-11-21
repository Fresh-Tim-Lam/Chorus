# src/desktop/renderer/ui/tooltip/ — 自定义 tooltip

## 职责

- [`tooltip.js`](tooltip.js)：全局单例自定义 tooltip；监听 `[data-tooltip]` 的 hover/focus，显示完整文本并同步 `aria-describedby`。
- 供 Activity 侧栏展缩按钮、决策证据文件链接、AgentPage 文件链接共用。

## 边界

- 只读展示，不执行点击/导航；无原生 `title`。
- 不创建多实例；`mountTooltips` 幂等，返回 cleanup。
- 不做富文本、HTML 注入或外部库。

## 依赖

- 浏览器 DOM（`document`/`getBoundingClientRect`）；无第三方依赖。
- 样式 `.c-tooltip` 在 [`../../shell/shell.css`](../../shell/shell.css)；被 [`../../shell/sidebar-toggle.js`](../../shell/sidebar-toggle.js) 挂载。

## 设计取舍

- 使用 `pointerover`/`focusin` 事件委托，避免每个按钮各挂一套监听。
- 固定定位并按视口夹取，避免在侧栏滚动容器内被裁剪；tooltip 自身 `pointer-events:none`。
- 显示时给目标加 `aria-describedby`，隐藏时移除，保留键盘/读屏可访问性。

## 约束

- design token 颜色/圆角/层级；不写死布局尺寸。
- 不劫持目标按钮的原生 click/键盘行为；不用于表单校验错误。
