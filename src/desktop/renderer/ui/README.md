# ui —— 设计 token 与控件工厂

## 职责

- 提供前端 P0 的 token/base 层与纯函数控件工厂（HTML 字符串），供现有屏幕逐步迁移；
- 设计规范来源：`docs/design/brand/frontend-system.md` §3–7、`frontend-inventory.md` UI-1..9；
- 保留旧 class/testid 别名，迁移期零视觉破坏；P0-B 增加**独立 Decisions 屏**、图标 manifest、localStorage 布局与 6 nav。

## 边界

- 不引入框架/构建器/新依赖；不做完整 IDE/面板停靠；不做 Decisions 的 v0.3 最终视觉（结构先落地）；
- 工厂只做「props → HTML」，不 fetch、不持有状态、不操作 DOM（layout-ui 是明确的 DOM 例外）；
- token 外的品牌 hex 禁止出现在其他文件；允许迁移期旧别名存在；

## 依赖

- `html.js` 是唯一转义/属性工具；L1 `primitives.js` 依赖 html、`icons.js`；L2 `feedback.js`/`panels.js` 依赖 L1；
- `status.js` 是 DTF-01 状态映射唯一入口；`layout.js` 是纯布局状态/恢复，`layout-ui.js` 只做 DOM 绑定；
- CSS：`tokens.css` → `base.css`，`controls.css`/`panels.css`/`layout.css`/`decisions.css` 在旧 `styles.css` 后加载。

## 设计取舍

- 工厂输出同时保留 `c-*` 与旧 class，确保 S1/S2/S3 选择器与现有样式兼容；
- 主按钮使用 `--color-on-action` 深松墨文字（对比度 4.57:1）；
- 图标使用 visual-designer `manifest/icons.json` 生成的 `icons.js`（内联 SVG、currentColor、缺图标回退占位）；插画用 `/assets/ui/*.svg`；
- 布局 key `chorus.layout.v1`（侧栏宽/折叠/分栏），键盘可达、损坏值回退；折叠只做 opacity/translate，不做 width/height 动画；
- 所有动态文本 `escapeHtml`，属性经 `attrs()` 校验；body/content 只接受可信工厂 HTML。

## 约束

- 新文件 ≤300 行（L12）；工厂纯函数必须有单测；
- 保留 testid：`loading-state`/`error-state`/`empty-state`/`task-list`/`task-detail` 等；
- 新控件/变体先更新 `frontend-inventory.md` 并经 design-lead 评审。
