# src/desktop/renderer/ui/dev-annotator/ — dev 轨迹 UI 子模块

> **状态**：UI-48（task-148）；dev-only 复现轨迹，不进产品主 UI。

## 职责

- `trace-model.js`：纯函数——隐私安全点击目标、主区状态快照、步序/上限、trace cache/outbox；
- `trace-controller.js`：shadow DOM 内轨迹入口/录制、停止后 durable trace、trace 列表与步骤时间线、步骤批注回调；
- `trace-style.js`：轨迹 UI 的 shadow DOM 样式，不污染产品 CSS。

## 边界

- 只由根层 `dev-annotator.js` 在 dev flag 下挂载；不读写产品 MainState、不发产品命令；
- 不记录输入值/文件内容/渲染数据；只读 `window.__CHORUS_SHELL__.state()` 做快照；
- 不把轨迹当普通批注；批注关联通过可选 traceId/stepId。

## 依赖

`ui/dev-annotator-model.js`（selector/缓存工具）、`ui/dev-annotator-template.js`/`dev-annotator-style.js`（宿主）、根层 `dev-annotator.js`、daemon `/api/dev/traces`。

## 设计取舍

- 轨迹 UI 结构由 controller 动态创建，避免改动既有模板基线；
- 录制在浏览器内存中累积，停止时 POST 一条完整 trace；失败落 localStorage outbox 并自动重试；
- 步骤时间线只展示前 200 步；服务端最多 500 步，超限自动停止并标记 truncated。

## 约束

- 新文件源码 ≤300 行；只读点击/状态，不监听 input/change/keydown；
- 不硬删 trace；不带 secret/文件正文；不修改产品状态机。
