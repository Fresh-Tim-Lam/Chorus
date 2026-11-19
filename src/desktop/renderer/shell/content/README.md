# src/desktop/renderer/shell/content/ — UI-30 tab 只读内容

> **状态**：UI-30（task-112）；File / Agent detail / Lead conversation 三个内容 renderer。数据只来自现有 `/api/workspace/file`、`/api/commands` 与 declared architecture catalog，不新增后端、不建 per-Agent 存储。

## 职责

- `content-view.js`：按 tab kind 选择内容模块（file/agent/conversation）；
- `file-content.js`：只读文件内容、language、行数、大小，以及 loading/error/binary/too-large/403/404 状态；
- `agent-detail-content.js`：读取 `architecture-catalog` 的 declared 字段与入/出边，不显示 live；
- `conversation-content.js`：Lead 用 `/api/commands` + result 显示 command/status/result/error/time；其他 Agent 固定显示 P1 未接入；
- 缓存由上层 `tabs-view` 按 `paneId:tabId` 保存，切换 tab 不重复请求。

## 边界

- 不新增/修改后端 API，不建 per-Agent command/message 存储，不挂载旧 sessions 页面；
- 不把 declared catalog 当实时 registry；不显示假绿点、假消息、per-Agent 对话；
- File 只读，不提供编辑/保存；binary/too-large 只显示状态不伪造内容；
- 子 Agent 直连会话通道晚点做（P1），这里只显示明确的未接入提示。

## 依赖

- `../../api.js`：`getWorkspaceFile`、`getCommands`；`../../render-utils.js`：escape/time；`../architecture/architecture-catalog.js`：declared family 数据；
- 浏览器 DOM；无第三方框架。

## 设计取舍

- 内容模块只返回 `{element, destroy}`，由 tabs-view 负责 pane/DOM 与缓存；同一 tab 在双 pane 可各自实例；
- 加载态/错误/重试都在内容模块内闭环，API 失败不白屏；切换 tab 后已加载 DOM 重新挂载，不重发请求；
- Lead conversation 复用现有 command/result 读模型，不造 session；其他 Agent 明确 P1。

## 约束

- 新文件源码 ≤300 行；测试 ≤400 行；
- 不显示 declared 之外的 live/status；不打印 secret；只读、无写操作；
- 文件内容使用 textContent 渲染，避免 XSS；错误/二进制/过大都有可断言状态。
