# ui —— 设计 token 与控件工厂

## 职责

- 提供前端 P0 的 token/base 层与纯函数控件工厂（HTML 字符串），供现有屏幕逐步迁移；
- 设计规范来源：`docs/design/brand/frontend-system.md` §3–4、`frontend-inventory.md` UI-1/2；
- 保留旧 class/testid 别名，迁移期零视觉破坏，Command/Decisions 行为不动。

## 边界

- 不引入框架/构建器/新依赖；不做全局布局/导航/Decisions 最终视觉（task-65 后续）；
- 工厂只做「props → HTML」，不 fetch、不持有状态、不操作 DOM；
- token 外的品牌 hex 禁止出现在其他文件；允许迁移期旧别名存在。

## 依赖

- `html.js` 是唯一转义/属性工具；L1 `primitives.js` 依赖 html；L2 `feedback.js`/`panels.js` 依赖 L1；
- `status.js` 是 DTF-01 状态映射唯一入口；
- CSS：`tokens.css` → `base.css`，`controls.css`/`panels.css` 在旧 `styles.css` 后加载。

## 设计取舍

- 工厂输出同时保留 `c-*` 与旧 class，确保 S1/S2/S3 选择器与现有样式兼容；
- 主按钮使用 `--color-on-action` 深松墨文字（对比度 4.57:1）；
- 所有动态文本 `escapeHtml`，属性经 `attrs()` 校验；body/content 只接受可信工厂 HTML；
- 图标先使用占位（`c-icon` 虚线框），visual-designer manifest 接入后替换；不做自定义下拉/拖拽。

## 约束

- 新文件 ≤300 行（L12）；工厂纯函数必须有单测；
- 保留 testid：`loading-state`/`error-state`/`empty-state`/`task-list`/`task-detail` 等；
- 新控件/变体先更新 `frontend-inventory.md` 并经 design-lead 评审。
