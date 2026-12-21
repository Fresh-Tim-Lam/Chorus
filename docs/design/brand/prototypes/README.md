# docs/design/brand/prototypes/ — 品牌与前端设计原型

## 职责

存放 design-lead 维护的、可直接运行的静态设计原型；每个原型一个子文件夹，自带 `index.html`、样式、脚本与运行说明，用于评审交互、视觉与状态，而不是产品运行时。

## 边界

- 只写设计原型与演示种子；**不改 `src/`、不接后端、不写事实源**（`todo/`、`.chorus/`、`docs/chronicle/` 只读）。
- 原型数据统一使用 `localStorage` 与 JSON 导入导出；不包含密钥，不发起外部网络请求。
- 产品实现由 dev-implementer 在 `src/desktop/renderer/**` 落地；原型中的组件与 token 仅作设计依据。

## 依赖

- 品牌 token 与规范：`docs/design/brand/frontend-system.md`、`frontend-main-state.md`、`final/01-refrain-c/`。
- 运行：现代浏览器即可直接打开 HTML；本地服务模式只需 Node.js ≥ 20（`node serve.mjs`），无 npm 依赖。

## 设计取舍

- 原型自包含（相对路径、经典脚本、本地复制品牌标），保证 `file://` 与本地静态服务两种入口行为一致；不引入构建链，避免评审门槛。
- 交互尽量用真实 DOM 事件与真实数据形状，不用假点击演示；未实现项在各自 README 与设计说明中明确列出。

## 约束

- 新原型必须附一份设计说明（或指向 `docs/design/brand/` 下的说明文件）与本目录索引。
- 修改原型后至少验证：直接打开、本地服务、空态/错误态与核心编辑/批注路径；不声称未验证的界面状态。
- 版本日期写进说明文件；不覆盖已被用户确认的旧原型。

## 原型清单

| 原型 | 说明 | 入口 |
|---|---|---|
| 项目看板 v0.1 | 团队与人共用的当前项目看板；四视图、三模式、任意元素批注、localStorage、真实 todo-map 种子 | [`project-board/`](project-board/README.md) · 设计说明 [`../project-board-design.md`](../project-board-design.md) |
