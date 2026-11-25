# T-0023 实现证据 — D-220 历史下拉项 hover 只读详情悬浮小窗

> **用途**：先登记 D-220 的**精确字段映射**（实现前约束伪造），再登记实现提交、哈希、门禁与未决风险（append-only）。
> **用户原话**：`要求下拉后在选项悬停能够看到悬浮小窗显示各种详细的信息（具体看类的设计……）`（`ann-mwvzqi4i-3fc3ec2c`，2026-11-25 18:38，D-220）。
> **关联**：[`README.md`](README.md)、[`annotation-history-hover-detail-d220.md`](annotation-history-hover-detail-d220.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-204..D-220。
> **状态**：字段映射先行登记；实现提交与门禁在本文后段追加。**T-0023 未标记 complete**，批注保持 open。

## 职责

历史下拉打开后，鼠标悬停（或键盘聚焦）某个历史选项，显示**只读**详情悬浮小窗。小窗只呈现 `/api/commands` 已返回的 `CommandRecord` / `CommandResult` 可证字段；任何契约中不存在的字段（模型思考链、工具调用、猜测的 session 内容）一律不生成。

## 边界（数据来源唯一事实源）

`GET /api/commands` 由 `src/daemon/http/api.ts` 把 `.chorus/commands.jsonl` 的 `CommandRecord` 与 `.chorus/command-results.jsonl` 的 `CommandResultRecord` 按 `commandId` 合并为：

```
CommandRecord  = { id, text, actor, status:'pending', ts, channel }
CommandResultRecord | null = { commandId, status:'running'|'completed'|'failed', attempt?, startedAt, completedAt?, durationMs?, sessionId?, result?, finishReason?, resumed?, resumeReason?, route?, slowReview?, slowLeaderStatus?, slowLeaderDissent?, truncated?, error?:{ category, name, message } }
```

该合并对象即 hover 小窗的**唯一输入**。小窗不读取事件日志、session 文本或任何其它来源；绝不把缺省值伪装成真实记录。

## 精确字段映射（实现前登记）

小窗字段固定为 8 行，顺序如下；`label` 为界面文案，`source` 为取值表达式，`transform` 为变换，`absent` 为字段缺失时的显示。所有值都经 HTML 转义。

| # | 界面 label | source（合并命令对象上的路径） | transform | absent（字段缺失/空） |
|---|---|---|---|---|
| 1 | `id` | `command.id` | `String()` | `未记录` |
| 2 | `status` | `command.result.status ?? command.status` | `String()` | `未记录`（两者都没有时；**不**默认成 `pending`） |
| 3 | `时间` | `command.ts` | 与详情区一致的 `formatTime`（`zh-CN`, 24h）；无效值归一 | `未记录` |
| 4 | `actor` | `command.actor` | `String()` | `未记录` |
| 5 | `命令摘要` | `command.text` | 原样字符串；超过 120 字符取前 120 + `…`（省略号显式表示截断） | `未记录` |
| 6 | `结果摘要` | `command.result.result`（string，或 object.message）→ 否则 `command.result.error.message` | 原样字符串；同样 120 字符截断 + `…` | `未记录`；**不**对任意对象做 `JSON.stringify` 冒充摘要 |
| 7 | `错误类别` | `command.result.error.category` | `String()`；仅在 `error` 对象存在时读 | `未记录` |
| 8 | `耗时` | `command.result.durationMs` | 仅 `typeof === 'number'` 时显示 `${n} ms`（含 `0`） | `未记录` |

### 明确不展示 / 不伪造

- **不展示** `finishReason` / `route` / `sessionId` / `attempt` / `slowReview*` / `resumed*` / `truncated` 等虽然真实存在但不在 D-220 许可列表的字段。
- **不生成** 模型思考链、工具调用、子 agent 名单、进度百分比、推测的时间或任何“看起来像详情”的占位文本。
- `未记录` 是唯一的缺省文案；不使用 `—` / `unknown` / 空串来混入真实字段。
- 摘要的 `…` 只表示“原文更长”，不添加原文中没有的内容。
- hover **只读**：不触发 `selectArchive`、不改当前命令、不改 composer、不滚动页面，保留一屏一命令与自然回复流。

## 依赖

`src/desktop/renderer/shell/content/agent-detail-content.js`（导出纯映射函数 + 悬浮小窗 markup + portal hover 生命周期）、`src/desktop/renderer/shell/shell.css`（fixed overlay / 不透明背景 / `pointer-events:none`）、`tests/unit/t0023-history-hover-detail.test.ts`。

## 设计取舍

| 项 | 值 |
|---|---|
| 内部实现 | 内部类名/结构自选；采用独立 `detailPortal` + 单个复用节点，`position:fixed` 锚定被 hover 行，右置优先、空间不足左置，并做视口夹取 |
| 只读保证 | 小窗无 button/input/`data-archive-command`，CSS `pointer-events:none`，不会截获 hover 或点击 |
| 生命周期 | `mouseover`/`focusin` 显示；`mouseout`/`focusout`、关闭菜单、选中历史行、轮询重渲染、视口变化、tab 切换、destroy 均隐藏 |
| 不透明背景 | `background: var(--color-bg-raised)`（D-208 已证明为不透明 hex token），z-index 41 高于菜单 40 |
| 回退 | revert 实现提交即可；小窗是加法，不改变既有 DOM 层级 |

## 约束

保留 D-204..D-219：历史栏只在会话页签、菜单仍是 portaled overlay、背景不透明、结果自然铺开且整页签滚动、自然回复流、一屏一命令。CSS 行数保持 ≤2060（L12 棘轮，只减不增）。不关闭任何任务或批注；评审（dev/design/visual）、L5 真实 GUI 与 L6 用户点检仍待 Lead 裁决。
