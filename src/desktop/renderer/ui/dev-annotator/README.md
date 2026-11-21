# src/desktop/renderer/ui/dev-annotator/ — dev 轨迹 UI 子模块

> **状态**：UI-48（task-148）+ **task-153 统一 Feed / 细滚动条**（2026-11-21）；dev-only 复现轨迹，不进产品主 UI。

## 职责

- `trace-model.js`：纯函数——隐私安全点击目标、主区状态快照、步序/上限、trace cache/outbox；
- `feed-view.js`：统一 `DevItem` 视图——annotations + traces 合并按时间排序，trace 行可展开步骤，step annotations 作为子项；
- `trace-controller.js`：shadow DOM 内轨迹入口/录制、停止后 durable trace、统一 Feed 刷新、步骤批注回调、整条轨迹删除（确认后 DELETE + 本地级联清理）；
- `trace-style.js`：统一批注/轨迹列表与 shadow DOM 自定义 3px 滚动条；不污染产品 CSS。

## 边界

- 只由根层 `dev-annotator.js` 在 dev flag 下挂载；不读写产品 MainState、不发产品命令；
- 不记录输入值/文件内容/渲染数据；只读 `window.__CHORUS_SHELL__.state()` 做快照；
- 统一 Feed 在客户端合并 `/api/dev/annotations` 与 `/api/dev/traces`；不新增后端业务；轨迹删除走 daemon tombstone + 批注级联软删；
- 普通批注与轨迹步骤批注共用 edit/resolve/delete；滚动条全部在 shadow DOM 内定义，不继承主 UI 默认样式。

## 依赖

`ui/dev-annotator-model.js`（selector/缓存工具）、`ui/dev-annotator-template.js`/`dev-annotator-style.js`（宿主）、根层 `dev-annotator.js`、daemon `/api/dev/traces`。

## 设计取舍

- 统一 Feed 结构：普通批注行 + trace 行按 createdAt/startedAt 排序；trace 展开后显示步骤时间线，带 traceId/stepId 的批注嵌在对应 step 下；
- 录制在浏览器内存中累积，停止时 POST 一条完整 trace；失败落 localStorage outbox 并自动重试；
- 步骤时间线只展示前 200 步；服务端最多 500 步，超限自动停止并标记 truncated；滚动条固定 3px，仅在溢出时由 `overflow:auto` 出现。

## 约束

- 新文件源码 ≤300 行；只读点击/状态，不监听 input/change/keydown；
- 不硬删 trace；不带 secret/文件正文；不修改产品状态机。
