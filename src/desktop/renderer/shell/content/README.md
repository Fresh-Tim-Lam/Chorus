# src/desktop/renderer/shell/content/ — UI-35/47 tab 只读内容

> **状态**：UI-30 + UI-31 + UI-35 + **UI-47 Agent 详情页签** + **task-155/157 移除 Agent/File 主内容标题头（页签已显示完整标题）**；File / Agent detail+session / DecisionPage 三个内容 renderer。数据只来自现有 `/api/workspace/file`、`/api/workspace/tree`、declared architecture catalog 与 `/api/decisions`，不新增后端、不建 per-Agent 存储。

## 职责

- [`../decisions/decision-page.js`](../decisions/decision-page.js)：DecisionPage 详情与 v0.12 单提交 composer；API 失败不伪造 resolved，成功后 tab 只读保留；

- `content-view.js`：按 tab kind 选择内容模块（file/agent/decision），透传 `onOpenFile` 跨 region 导航、Agent 详情页签 `detail`/`onDetailChange`；
- `file-content.js`：只读文件内容、language、行数、大小，以及 loading/error/binary/too-large/403/404 状态；
- `agent-detail-content.js`：AgentPage 单 agent 的详情页签（概览/会话/文件引用）+ declared 字段/入出边 + Session composer/文件引用；文件引用来自真实 workspace tree 顶层文件，点击触发 `onOpenFile`；
- 缓存由上层 `tabs-view` 按 `regionId:tabId` 保存，切换 tab 不重复请求。

## 边界

- 不新增/修改后端 API，不建 per-Agent command/message 存储，不挂载旧 sessions 页面；
- 不保留旧 conversation view；Agent 页只展示 declared 详情 + declared session 文件引用（P0 无真实子 Agent 消息通道）；
- 不把 declared catalog 当实时 registry；不显示假绿点、假消息、per-Agent 对话；Session 明确标注 declared/P0 未接入；
- File 只读，不提供编辑/保存；binary/too-large 只显示状态不伪造内容。

## 依赖

- `../../api.js`：`getWorkspaceFile`；`../../render-utils.js`：escape；`../architecture/architecture-catalog.js`：declared family 数据；
- 浏览器 DOM；无第三方框架。

## 设计取舍

- 内容模块只返回 `{element, destroy}`，由 tabs-view 负责 pane/DOM 与缓存；同一 tab 在双 pane 可各自实例；
- 加载态/错误/重试都在内容模块内闭环，API 失败不白屏；切换 tab 后已加载 DOM 重新挂载，不重发请求；
- Agent detail 复用 declared catalog，不造 session/conversation。

## 约束

- 新文件源码 ≤300 行；测试 ≤400 行；
- 不显示 declared 之外的 live/status；不打印 secret；只读、无写操作；
- 文件内容使用 textContent 渲染，避免 XSS；错误/二进制/过大都有可断言状态。
## 文件

- `content-view.js`：tab → 内容模块工厂。
- `file-content.js`：FilePage 只读文件（markdown/text/binary/error/large）。
- `agent-detail-content.js`：Agent 详情（overview/session/files）。
- `file-locate.js`：证据定位结果上报（可见状态行 + dataset + 未 ready 排队），不实现滚动算法。
- `popover/README.md`：T-0040 / D-239/D-240 Covenant 风格悬浮小窗（拖拽/缩放/键盘/同色引导线/五态），净新增职责均在此子目录。
