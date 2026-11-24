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
- composer（v0.13 UI-64b）：A/B/C + `自由填写` 是**同一个 radio group**；选 A/B/C（或批准 control）→ `choose`/`approve`，textarea disabled、payload 无 note；选自由填写 → textarea 启用且 required，非空才提交，映射 `request_changes(note)`；未选/自由填写空 → submit disabled。`renderDecisionDetail` pending 传 `showOptions:false`，已决才显示只读 `.decision-options`。
- 失败保留文本与选项，允许重试；409/410/403 只提示，不伪造 resolved。

## 约束

- 单 DecisionPage ≤10 个 D tabs；满额不淘汰旧 tab，只 toast。
- 已决/过期/取消只读，不自动关闭当前 tab；关闭最后 tab 由 MainState 收口到 Single/Empty。
- 行/页 ARIA：listbox/option、`aria-selected`、composer fieldset/legend、映射提示 `aria-live=polite`、错误 `role=alert`。

## task-183 追加（UI-64b）

- pending DecisionPage 不渲染只读 `.decision-options`，唯一选项区域是 `.decision-composer-options`；已决/历史才显示只读选项。
- 复用 `.c-textarea`：多行 field 方角 `--radius-square:0`，token 背景/描边/placeholder/focus/danger/disabled；`.c-radio` 自绘 14px ring/dot、amber 选中、focus/disabled。
- composer 的 A/B/C（或批准）+ 自由填写共用同一 fieldset/name；选项态 textarea disabled 且 payload 不含 note，自由填写态 required、非空 request_changes(note)。

## task-186 追加（UI-65 跨工作区）

- 数据来自控制面 IPC `window.chorus.decisions.listAll()`，renderer 不直接读 `.chorus/decisions.jsonl`；items 包装 `workspaceId/workspaceName/workspaceOnline/workspaceKey`。
- 工作区条：全部 + 所有 workspace 名称；真实 pending 计数（按状态轴）；active 标记与 selected 分开；单行横向滚动/8px 品牌滚动条/长名 ellipsis/title；toolbar + aria-pressed + roving tabindex + ←→/Home/End/Enter/Space；unreadable/conflict 计数 `—`、不可拍。
- 列表项 workspace 标签；tab id 使用 `(workspaceId,id)`；同一 D id 跨 workspace 不碰撞。离线页可看不可拍；resolve 走 `window.chorus.decisions.resolve({workspaceId,...})` 控制面→所属 daemon。

## task-190 追加（UI-67）

- 自由填写是同一 radio group 的最后一张 card；仅选中时在 card 内插入 .c-textarea（方角、required、autofocus），A/B/C/未选时 textarea 不存在；空文本不可提交，非空映射 request_changes(note)。
- 证据 path 在 DecisionPage 渲染为带 data-decision-evidence-path/workspace 的 anchor；点击 preventDefault 后经 evidenceOpenIntent 走 onOpenFile({kind:'file'...}) 打开现有 FilePage。跨 workspace/离线/不安全路径只显示可见提示，不开浏览器。

## task-192 追加（UI-68）

- 证据文件链接复用 AgentPage .agent-file-list / .agent-file-link（icon + text + data-tooltip 全路径），无 href/原生 title/旧 .decision-evidence a；点击仍由 DecisionPage 打开 FilePage。
- [edit/](edit/README.md)：pending 内容编辑（字段模型/表单/controller）与 composer，从 decision-page.js 拆出。

## task-256 追加（已决未落地拍板更正）

- [amend/](amend/README.md)：更正可见性矩阵（pending 不显示 / not_landed 与 in_progress 显示 / landed 隐藏 / 离线与跨区只读）、composer 映射复用、summary 字段、inline 二次确认（in_progress 强提示返工风险），取消零写入零事件。
- [binding/](binding/README.md)：证据文件写入通知 hook 与主进程重绑事件订阅；只转发状态变化，不写产品代码或运行数据。
- [events/](events/README.md)：decision 生命周期事件唯一出口，统一 payload 形状；页面不得手拼 `chorus:decision-*` CustomEvent。
- `decision-page-shared.js`：从 DecisionPage 拆出错误文案与 composer 映射，保持旧导出名；`decision-page.js` 只做装配并调用 `emitDecision*`。
- `decisions-view.js` 显示 executionState 徽标与 `previousResolution`/`amendment` 摘要；legacy 显示「历史默认」提示。

## task-255 追加（旧证据章节兜底）

- evidence-intent.js：`sectionFromLabel` 从 label 解析 `§3.6`/`3.6`，`findSectionHeading` 在文件内容中找 `### 3.6 …` 标题行；0 个/多个只回报 count，给可见提示，不伪造、不 clamp。
- 优先级不变：显式 `location` > 唯一 `excerpt` > 章节兜底；章节命中后把标题 startLine 交给既有 smooth/高亮管线，失败分支清 `data-locate-line`。
- label 经 `data-decision-evidence-label` → `evidenceOpenIntent` → `tab.locate.section` → FilePage 公共入口 `locateByReference(ref)` → `locateInViews` 传递；同 tab 重定位也带 section。
