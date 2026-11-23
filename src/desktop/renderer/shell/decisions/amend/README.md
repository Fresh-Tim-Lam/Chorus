# src/desktop/renderer/shell/decisions/amend/ — 已决未落地拍板更正

## 职责

resolved 且未 landed 的用户拍板更正 UI：可见性矩阵、composer 映射复用、摘要字段、二次确认（in_progress 强确认）、提交/取消/冲突/事件。

## 边界

不改 pending 内容编辑（task-247）、不直接读写 JSONL、不实现 HTTP/IPC；所有写入经 `decisionsClient.amend` → 控制面 → 所属 daemon。landed/跨工作区/离线只读，取消零写入零事件。

## 依赖

`../decision-page-shared.js`（错误文案与 composer 映射）、`render-utils.js`（转义）；由 `decision-page.js` 装配 controller 与事件。

## 设计取舍

模型层保持纯函数（`amendAvailability`/`buildAmendRequest`），便于单测覆盖可见性与白名单；表单与 controller 分开，确认面板 inline 而非全屏 modal，取消只改 DOM 不触发任何写入。

## 约束

- 单文件 ≤300 行；只发送 action/optionId/note/summary/expectedRevision/confirm；
- `confirm:'affects-execution'` 仅在用户显式确认后发送；metrics 正文不进日志；
- 成功才发 `chorus:decision-amended`；失败/离线/跨区不伪造成功。

## 文件

- `decision-amend-model.js`：纯逻辑（派生执行状态、可见性、草稿、请求、确认文案、错误文案）。
- `decision-amend-form.js`：表单 markup 与 DOM 读写、确认面板。
- `decision-amend.js`：controller（打开/取消/二次确认/提交/冲突保留草稿）。
