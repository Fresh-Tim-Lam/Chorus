# src/desktop/renderer/shell/decisions/ — UI-64 拍板侧栏与 DecisionPage

## 职责

- `decisions-sidebar.js`：Activity `拍板` 的左栏；从现有 `/api/decisions` 读取 D-xxxx，展示阻塞/可后置/风险/发起人/状态；筛选、列表选中、`↑/↓/J/K` 移动、`Enter` 打开；更新 Activity badge 与 aria-label；行点击是唯一页面触发入口。
- `decision-page.js`：普通 PageType `decision` 的内容；渲染既有 summary/options/recommendation/risk/evidence；提供 v0.12 **选项 + 自由文本 + 单提交** composer（无独立 action 按钮），成功后只读保留 tab，失败不伪造 resolved。

## 边界

- 不新增后端 API；只消费 `GET /api/decisions` / `POST /api/decisions/:id/resolve`（actor=user）。
- Activity 点击只切左栏；本模块不在 mount/load/badge 更新时打开或替换主区页面。
- 不支持取消、重开、批量接受、真正 `reject` 语义；自由文本表达拒绝时只映射 `request_changes + note`。
- 不复制完整 DecisionRecord 到 scene；P0 不跨重启保存列表/页面现场。

## 依赖

`../../api.js`、`../../render-utils.js`、`../../decisions-view.js`、ShellState `store`、MainState 的 `decision` PageType 与 tab identity。

## 设计取舍

- DecisionPage 是普通 Page：复用 singleton/multi-tab/Dual/archive/close 状态机，不恢复 `surface='decisions'` 全主区例外。
- 列表仍只读展示；用户拍板后才更新 badge/列表。提交只发送一次 resolve，不弹二次确认。
- composer 三态映射：选中 option → `choose`（approve/confirm/escalate 的批准 control → `approve`，不发 optionId）；未选 + 文本非空 → `request_changes(note)`；未选 + 空 → 提交按钮 disabled。
- 失败保留文本与选项，允许重试；409/410/403 只提示，不伪造 resolved。

## 约束

- 单 DecisionPage ≤10 个 D tabs；满额不淘汰旧 tab，只 toast。
- 已决/过期/取消只读，不自动关闭当前 tab；关闭最后 tab 由 MainState 收口到 Single/Empty。
- 行/页 ARIA：listbox/option、`aria-selected`、composer fieldset/legend、映射提示 `aria-live=polite`、错误 `role=alert`。
