# src/desktop/renderer/shell/decisions/edit/ — 拍板内容编辑

## 职责

DecisionPage 的 pending 内容编辑：字段模型、内联表单、打开/取消/保存（走 preload IPC，乐观锁）。

## 边界

不做决策状态机、不直接读写 `.chorus/decisions.jsonl`、不实现 HTTP/IPC；只做渲染层表单与纯逻辑。

## 依赖

`render-utils.js`（转义）与同目录模块；`decision-page.js` 装配后把 controller 接到页面事件上。

## 设计取舍

编辑表单与 composer 分开：composer 负责拍板（resolve），本目录只负责「修正内容」；模型层（`decision-edit-model.js`）保持纯函数，便于单测覆盖字段白名单与 dirty diff。

## 约束

- 只允许 `title/summary/options[].label|description|consequence/recommendation/risk`；
- `option id/数量/顺序`、`evidence/kind/blocking/expiresAt/status/revision` 一律不渲染编辑控件；
- 单文件 ≤300 行；错误文案集中在 `decision-page.js`/`decision-edit.js`，不新增 ad-hoc 颜色。

## 文件

- `decision-edit-model.js`：纯逻辑（`draftFromDecision`/`buildUpdatePatch`/`validateEditDraft`/`hasPatchFields`）。
- `decision-edit-form.js`：表单 markup 与 DOM 读写（`editFormMarkup`/`readDraftFromForm`/`showEditErrors`）。
- `decision-edit.js`：controller（`open`/`cancel`/`submit`，409 保留草稿）。
- `decision-composer.js`：拍板 composer markup（从 `decision-page.js` 拆出）。
