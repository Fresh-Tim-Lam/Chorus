# src/desktop/assets/ — 桌面静态资产

> **状态**：B5 增补 README（task-100）；资产文件为只读拷贝，设计源在 `docs/design/` 与 `artifacts/brand/`。

## 职责

- 桌面壳/落地页使用的品牌资产：应用图标 `chorus-app.ico`、mark 图 `chorus-mark-dark-256.png`；
- 运行时 UI 插画目录 [`ui/README.md`](ui/README.md)（空态/错误等装饰 SVG）。

## 边界

- 只放 visual-designer/design-lead 交付的只读拷贝；不放 renderer 业务代码、不放设计源、不做生成；
- 不从网络加载；不手改 SVG/ICO/PNG 内容。

## 依赖

- 上游设计源：`docs/design/brand/final/01-refrain-c/exports/**`、`artifacts/brand/ui/illustrations/**`；
- 下游：dev server `/assets/*` 只读服务；renderer 通过 `/assets/ui/*.svg` 引用插画。

## 设计取舍

- 资产按文件拷贝并以 desktop README 的 sha256 表登记，换取构建/发布可复现；代价是替换资产必须同步表格；
- 图标与插画分目录：图标走窗口/任务栏，插画只做装饰且必须配文字。

## 约束

- 不得手改视觉资产；替换/新增需 visual-designer 交付 + design-lead 评审；
- 不引用外部 URL、不写 secret；文件名与 renderer 白名单/CSS 约定保持一致；
- 新增/替换后同步 `src/desktop/README.md` 的资产 sha256 表与 `/assets` 路由测试。

## 文件与子目录

- `chorus-app.ico`：窗口/任务栏图标。
- `chorus-mark-dark-256.png`：landing 品牌图。
- [`ui/README.md`](ui/README.md)：P0-B 插画目录（empty-decisions / empty-history / error）。

- [`reading/README.md`](reading/README.md)：B1 实验阅读引擎的本地 marked 资产与 NOTICE。
