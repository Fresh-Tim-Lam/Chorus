# ui assets —— P0-B 插画

## 职责

- 运行时静态插画：`empty-decisions.svg`、`empty-history.svg`、`error.svg`；
- 由 renderer `ui/feedback.js` 的 `illustration(name)` 引用 `/assets/ui/*.svg`。

## 边界

- 只放 visual-designer 交付的 P0-B 插画；不放图标（图标由 `ui/icons.js` 内联 manifest）；
- 不从网络加载、不引入第三方图像；仅 SVG 文本、`aria-hidden` 装饰用途。

## 依赖

- 来源：`artifacts/brand/ui/illustrations/**`（task-61 v0.2，design-lead 评审可集成）；
- 运行时通过 dev-server `/assets/*` 只读服务。

## 设计取舍

- 原样复制视觉资产、不改 SVG；文件名与 `illustration(name)` 白名单一致；
- 96/160 两档由 `.c-illustration` CSS 控制；插画不承载唯一信息，旁边必须有文字。

## 约束

- 不得手改视觉资产内容；新增/替换需 visual-designer 交付 + design-lead 评审；
- 不得引用外部 URL；DPI/对比度按前端视觉评审执行。
