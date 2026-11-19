# Sessions（P0）：混合会话屏 — 对话 + 结构化事件

> **用途**：把现有 `Command` 升级为 **Sessions**（6 nav 不变）：左侧 run 列表 + 主会话流（user message / answer / 阶段摘要 / 截断 / 队列 / 错误 / decision 引用）+ 窄上下文栏 + composer；低层“仅记录/派发”收进 Advanced。**先设计，不实现**。
> **目标读者**：dev-implementer（UI-17..）、design-lead（评审）、Lead（排期/决策）、visual-designer（如需小图标）、用户（拍板）。
> **关联文档**：[`frontend-system.md`](frontend-system.md)（§2 IA/§6 布局/§7 Decisions/§8 任务）、[`frontend-inventory.md`](frontend-inventory.md)（UI-17.. 组件）、[`frontend-files.md`](frontend-files.md)（Files 引用目标）、[`../../../src/runtime/README.md`](../../../src/runtime/README.md)（runtime/队列/慢 leader 事实）、[`../../../src/runtime/command-results.ts`](../../../src/runtime/command-results.ts)（结果字段）、[`../../../src/daemon/runtime-routes.ts`](../../../src/daemon/runtime-routes.ts)（队列 API）、[`../../../src/daemon/decision-protocol.ts`](../../../src/daemon/decision-protocol.ts)（`requestedBy.command`）、[`../../../AGENTS.md`](../../../AGENTS.md)（L6/L12）。
> **状态**：**P0 设计草案（2026-11-19，task-77）**；只写 `docs/design/brand/`，不改 src/资产，不 commit；**先设计，Lead 派 dev 后再实现**。

## 0. 一页结论

**Sessions 是「混合会话」而不是 ChatGPT 克隆**：自然语言输入 + Chorus 的结构化事件（run 状态、路由/慢 leader/worker 的事后摘要、队列、截断、错误、decision 引用、Tasks/Files 跳转）。P0 的硬边界是**只用现有数据**：

- `GET /api/commands`（含 command 与 command result 字段）；
- `GET /api/runtime/queue`；
- `POST /api/runtime/messages`；
- 不新增消息/transcript 存储；**不伪造 streaming、中间消息或阶段进度**。
- **唯一额外只读引用**：decision 链接需要现有 `GET /api/decisions?status=pending` 按 `requestedBy.command` 匹配（不复制到消息存储、不做审批）；若 Lead 要求严格只用三端点，则 decision 卡/needs-decision 降 P1（见 §13 Q1）。

**P0 IA**：`Command` → `Sessions`（nav 仍 6）：`#/sessions` 主路由，`#/command` 重定向兼容；旧“仅记录/派发/legacy 命令”收进 **Advanced**（非导航项）。布局：左会话列表（240–320）+ 中间主会话流 + 右侧窄上下文栏（240–320，可折叠）；960 窄窗 context 收起/抽屉；顶部无额外模式条。Composer 固定在底部（自然语言，Ctrl+Enter 发送）。

**P0 不做**：纯聊天频道、多角色群聊、agent 间对话、真 streaming、编辑/审批内联、@mention、表情、富文本、附件上传、消息搜索/导出。

## 1. 导航、路由与兼容

- 6 nav 不变，第 5 项：
  - `data-nav="sessions"`，label **Sessions**，`#/sessions`，`data-testid="nav-sessions"`；
  - Workspace/Decisions/Tasks/Team/Timeline 其他 5 项不变；nav 计数仍 6。
- 兼容：
  - `#/command` → redirect `#/sessions`（保留 hash 可解析；不保留旧页面作为主视图）；
  - `#/command/<id>` → `#/sessions/<id>`；
  - 旧 `Command` 的低层能力（仅记录、手动派发、legacy 命令列表）收进 Sessions 的 **Advanced** 折叠区，不占 nav（见 §8）。
- 深链：`#/sessions/<commandId>` P0 支持（选中该 run；不存在→空/404 状态，不伪造）；`#/sessions` 默认选最新 runtime run。
- 标题：topbar 标题 **Sessions**；`screen title` 随 nav 更新；原 `Command` 文案/测试断言由 dev 同轮更新（UI-19）。
- F12：保留给 devtools；Sessions 不绑定 F12；也不绑定 `Ctrl+W`（关闭窗口）。见 §9。

## 2. 屏幕布局

### 2.1 桌面（≥1200）

```text
┌ global 6 nav ┐┌ Sessions ────────────────────────────────────────────────────────┐
│ Workspace    ││ [All|Active|Waiting|Needs decision|Done|Failed]      [刷新]     │
│ Decisions    ││┌ 会话列表 260 ┐┌ 主会话流（flex）───────────────────────────────┐│
│ Tasks        │││ C-0042 active ││ 头部：C-0042 · waiting/active · 时间 · 重试/关闭? ││
│ Team         │││ 总结当前...   ││ ┌ user message（命令原文）                     ││
│ Sessions     │││ C-0041 done   ││ ├ 队列/运行状态卡                              ││
│ Timeline     │││ 设计文件树... ││ ├ route 卡（事后摘要）                         ││
│              │││ C-0040 failed ││ ├ slow-leader 卡（已审查/异议/失败，事后摘要） ││
│              │││ ...           ││ ├ worker 卡（delegate 事后摘要；无则无）       ││
│              │││               ││ ├ answer/error/truncated/decision 引用         ││
│              │││ [Advanced ▸]  ││ └ composer（textarea + 发送）                  ││
│              ││└───────────────┘│└─────────────────────────────────────────────────┘│
│              ││                  ┌ 上下文栏 260（可折叠）──────────────────────────┐│
│              ││                  │ 状态/队列/渠道/sessionId/耗时/attempt/route/slow ││
│              ││                  │ 截断/finishReason/resumed/任务·文件·decision 快捷 ││
│              ││                  └──────────────────────────────────────────────────┘│
└──────────────┘└───────────────────────────────────────────────────────────────────┘
```

- 列：`sessions-list`（240–320，默认 260）| resizer 8px | `session-main`（flex，min 480）| resizer 8px（context 展开时）| `session-context`（240–320，默认 260，可折叠）。
- 整体占满 `.screen-host` 可用高度（`flex:1`/`min-height:0`），主会话流/上下文各自内部滚动，页面不出现双层滚动；composer 固定在主列底部。
- 顶部**只有工具/筛选行**，不重复 Overview/Files 式模式条；Advanced 在左列底部（或右列底部）折叠，不占主流程。

### 2.2 960–1199 与窄窗

- context 自动折叠为右侧抽屉/头部“上下文”按钮；列表 220–260；主列仍 ≥440。
- 960 以下（P0 最小 960×640）：列表可折叠为顶部会话选择器；context 收入抽屉；composer 全宽；无页面横滚。
- 所有宽度用 CSS 变量 + layout 字段；不新增全局布局；不改变 6 nav。

## 3. 数据与状态映射（只用现有 API）

### 3.1 数据源

| 数据 | API | 用途 |
|---|---|---|
| run 列表 + 结果 | `GET /api/commands`（含 `result`） | commandId 作为 P0 run；列表/主流程/结果卡 |
| 队列 | `GET /api/runtime/queue` | waiting/active、depth/queued/running、队列卡 |
| 发送 | `POST /api/runtime/messages` | composer 入队；返回 `{commandId,status,queued,depth}` |
| decision 引用 | `GET /api/decisions?status=pending`（**只读引用**） | 按 `requestedBy.command` 匹配 pending decision，显示链接/needs-decision；不复制内容到消息存储、不做审批 |

- **不新增**消息/transcript/session store；不写 `.chorus`；不在客户端保存消息；不改 `/api/commands`、`/api/runtime/*`、`/api/decisions` 契约。
- `CommandRecord`：`{id,text,actor,status:'pending',ts,channel:'legacy'|'runtime',result:CommandResultRecord|null}`。
- `CommandResultRecord`：`{commandId,status:'running'|'completed'|'failed',attempt?,startedAt,completedAt?,durationMs?,sessionId?,result?,finishReason?,resumed?,resumeReason?,route?:'answer'|'delegate',slowReview?,slowLeaderStatus?:'skipped'|'completed'|'failed',slowLeaderDissent?,truncated?,error?}`。
- P0 **Sessions 列表只收 `channel==='runtime'`**；`legacy` 命令只在 Advanced 展示/派发（保留旧行为）。
- `POST /api/runtime/messages` 的 202 响应只表示入队/运行，不代表完成；UI 不伪造中间消息。

### 3.2 Session 状态（P0 五值）

| Session 状态 | 判定（优先级从上到下） | 说明 |
|---|---|---|
| `needs-decision` | 存在 pending decision 且 `decision.requestedBy.command === command.id` | 需用户去 Decisions 屏处理；主流程显示 decision 引用卡；**不在 Session 内审批** |
| `failed` | `result.status === 'failed'` | 错误卡 + 重试；attempt/error.category/message |
| `active` | `result.status === 'running'` 或 `queue.running === id` | 运行中；无实时阶段，仅系统状态卡 |
| `waiting` | `channel==='runtime'` 且无 result（或队列 queued） | 排队/等待；显示队列位置/depth；若不在 queue 中则标注“等待/未入队” |
| `done` | `result.status === 'completed'` | 完成；`truncated===true` 时加警告徽章/卡 |
| （legacy） | `channel==='legacy'` | 不进 Sessions 列表；Advanced 中显示旧状态/派发 |

- 优先级说明：`needs-decision` 是**用户待办**，覆盖显示状态；详情仍显示基础 result 状态（如 done/failed），不丢失失败/完成信息。
- 单 worker 队列 run 排序：列表按 `ts` 倒序（新→旧）；筛选 `All/Active/Waiting/Needs decision/Done/Failed`；active/waiting 不强制置顶（避免列表跳动），用状态色和筛选查找。
- **不伪造**：没有 `route/slow/worker` 字段时不显示对应卡；不在 running 时声称“fast-leader 已完成/worker 执行中”；阶段卡统一标“完成后摘要”（§5.2）。

### 3.3 date/decision 引用映射

- 只对 `requestedBy.command === command.id` 的 pending decision 建卡；decision 标题/summary/kind/blocking 展示，链接 `#/decisions/<id>`（现有 Decisions 屏参数；若实现不支持深链则 `#/decisions` + 高亮，P0 以现有路由能力为准）。
- decision 查询失败：**不显示 decision 卡/needs-decision**，在上下文栏显示“决策引用暂不可用（只读查询失败）”；不伪造。
- 同一 command 多个 pending decision：显示 1 张“+N”引用卡，点击进 Decisions 屏；不内联审批。
- 任务引用：若 decision `requestedBy.task` 存在，卡内提供 `#/tasks` 任务链接；文件/产物引用当前 command result **没有结构化字段**，P0 不按文本猜测（详见 §5.5/§13 Q3）。

## 4. 会话列表（SessionsList）

- 每项 = 一次 runtime run（P0 以 commandId 为 run id；未来 sessionId 扩展时保持 commandId 作为 run）。
- 行内容：状态点/标签 + `C-####` + 文本首行（截断 60–80 字符，title 全文）+ 相对/绝对时间 + 可选 badges（route/slow/truncated）。
- 状态文案/色：active 琥珀；waiting 灰绿/中性；needs-decision 琥珀+`!`；done 湖水青；failed 危险红；不只靠颜色（文字/图标）。
- 选中：`aria-selected` + 左侧高亮条/背景；点击/Enter 选中；深链同步 `#/sessions/<id>`（P0 可用）。
- 键盘：`role=listbox`/`option`；↑/↓ 移动、Home/End、Enter/Space 选中；Tab 进入列表一次；不抢 composer 焦点。
- 空：无 runtime session →“还没有会话。发一条消息开始；旧记录/派发在 Advanced。”；加载：3–5 行骨架；错误：错误行 + 重试；legacy-only：提示去 Advanced。
- 过滤：顶部 chips（All/Active/Waiting/Needs decision/Done/Failed）；P0 筛选为会话状态（不写入 layout；P1 可记忆）；无搜索结果不适用。
- 刷新：列表头刷新按钮 + 自动轮询（§3.4）；不轮询时保留内容。

### 3.4 轮询/刷新

- `setInterval` 1.5s（沿用现有节奏）仅在**当前选中为 active/waiting**（或列表有 active/waiting）时轮询 `/api/commands` + `/api/runtime/queue`（+ decisions 引用按需）；done/failed 后停止；单次失败不覆盖已有内容，显示非阻塞状态。
- 最长轮询 3 分钟（与现有 120×1.5s 对齐）；超时显示“结果稍后刷新”，不让 UI 永久转圈。
- 页面不可见/窗口 hidden 时暂停（P1 可选）；P0 避免多 timer 并存；切换 session 取消旧请求。
- 不显示假进度百分比；只显示队列 depth/位置、状态、耗时（已有结果字段）。

## 4.5 主会话流头部

- 标题：`C-0042` + 命令文本首行（title 全文）；右侧状态 label、刷新、复制 ID（P1）、上下文 toggle。
- 选中会话不存在/失效：Empty/404 状态 + 返回列表，不显示旧内容。
- 头部不重复队列 banner（队列进状态卡/上下文）。

## 5. 主会话流（SessionFlow）

### 5.1 事件顺序（P0）

1. **user message**：命令原文（`command.text`）、actor、ts；等宽/可换行，不用气泡独占（混合流）。
2. **run/status card**：状态、queue depth/位置、开始时间、当前 attempt、`resumed` 信息；waiting/active 时显示“结果完成后显示阶段摘要”；**无实时阶段**。
3. **route card**（完成后）：`route=answer`/`delegate`；`delegate` 表示 worker 路径；无 route 字段则不显示（不猜）。
4. **slow-leader card**（完成后，仅 `slowReview===true` 或 `slowLeaderStatus` 非空）：`completed`（已审查）/`dissent`（有异议，琥珀警告，强调“非审批、不阻塞 worker”）/`failed`（失败，明确“审查未完成”）/`skipped`（未触发，中性；可省略）。
5. **worker card**（完成后，仅 `route==='delegate'`）：completed/failed；truncated 警告；不显示实时 worker 进度。
6. **answer card**：`result.result` 文本（安全转义、`pre-wrap`、不渲染 HTML）；若为空显示“结果为空”；`finishReason`/duration/attempt/resumed 作为 meta。
7. **error card**：failed 时 error.category/message（已 redact）+ 重试按钮；attempt。
8. **decision card**：pending decision 引用（标题/kind/blocking/risk?）+ “去 Decisions 处理”链接；不内联 approve/reject。
9. **truncated card/banner**：`truncated===true` 时明确“worker 输出因 max tokens 被截断，结果不完整”，状态仍 done；不得隐藏。
10. **refs**：decision 的 `requestedBy.task` → Tasks 链接；context 栏提供 Files/Tasks 通用入口；P0 不对 command 文本做文件路径猜测。

- 卡片顺序按事实产生；没有字段的卡不渲染；unknown/缺失用“未记录”，不伪造。
- answer 是纯文本，不把 Markdown 当 HTML；如需 Markdown 渲染另开 P1（当前 runtime result 无格式契约）。

### 5.2 阶段卡是“事后摘要”（硬边界）

当前现有 API **没有 transcript / 实时 phase 事件**（`slice-events.jsonl` 未通过 HTTP 暴露，且任务限定只用 `/api/commands`、`/api/runtime/queue`、`/api/runtime/messages`）。因此：

- P0 **不能**展示 fast-leader/slow-leader/worker 的实时进度或中间消息；
- 只能从 `CommandResultRecord.route/slowReview/slowLeaderStatus/slowLeaderDissent/truncated` 生成**完成后**的阶段摘要卡，并在卡角标“完成后摘要”；
- active/waiting 时只显示队列/运行状态，**不伪造**“fast/slow/worker 进行中”；
- 若未来需要实时阶段，另开 API（把 `slice-events` 以只读路由暴露）与 UI 任务（P1），不在本任务假装。

### 5.3 截断 / slow dissent / 重试 / 排队

- 截断：`truncated` → 顶部 `/answer` 上方 warning 卡 + 状态 badge；不把结果当完整。
- slow dissent：`slowLeaderDissent===true` → 琥珀 warning 卡“慢 leader 有异议（非审批；worker 仍执行）”，不显示为 rejected/failed。
- 重试：仅 failed 显示；复用现有 runtime 重试行为（重发 text，attempt+1；legacy 走旧派发）；重试后新 command 选中；不自动重试。
- 排队：waiting 卡显示 depth/queued；active 卡显示 running；queue 失败显示可用性 banner，不改变 session 状态。

### 5.4 空/加载/错误

- 无选中：EmptyState“选择左侧会话” + composer 提示。
- 选中加载：主流程 skeleton（保留列表）；错误：错误状态 + 重试；不覆盖其他 run。
- 列表空/错误/队列失败/decisions 失败分别有独立非阻塞状态；服务端错误不显示堆栈/绝对路径。

### 5.5 任务/文件/产物引用（P0 证据边界）

- **有结构化依据才显示**：decision 的 `requestedBy.task`（Tasks 链接）；context 栏的 Tasks/Files 通用按钮。
- command/result 没有 task/file/artifact 字段，**不从自然语言文本解析路径/ID**；不伪造引用。P1 需要 transcript/structured refs API 后再做“相关任务/文件/产物”内联卡。

## 6. 上下文栏（SessionContext，P0 窄）

- 字段（只用现有 result/queue；缺失显示 `—`，不猜）：
  - 状态、commandId、channel、run 时间/耗时；
  - queue：depth/queued/running/total；
  - `sessionId`（或 `—`）、`attempt`、`route`、`slowLeaderStatus`/`dissent`、`truncated`、`finishReason`、`resumed`/`resumeReason`、`durationMs`；
  - **model 字段当前 API 不暴露** → 显示“—（API 未暴露）”或整行省略，**不得伪造模型**；
  - decision 链接（如有）、Tasks/Files 快捷入口、复制 commandId。
- 可折叠（`sessionsContextCollapsed`）；960 窄窗默认折叠/抽屉；刷新当前 run。
- 不承载 composer/审批；与 Decisions 屏职责分离。

## 7. Composer

- 固定在主列底部：`textarea`（自然语言，≤4000 字符，label “发送消息”）+ 发送按钮；`Ctrl/Cmd+Enter` 发送，Enter 换行；空文本禁用按钮；提交中禁用防双发。
- 成功后清空、选中新 command、显示“已入队/运行中 · queue depth”；失败保留文本 + 错误提示（400/409/503/网络）。
- 可在 active/waiting 时继续发送（单 worker 会排队）；显示队列状态；**不显示乐观消息**（只有 POST 202 返回 commandId 后才出现新 run，避免伪造）。
- P0 无附件/富文本/@mention/编辑/审批；不引入 streaming 占位。
- 键盘/ARIA：textarea label、按钮 label、状态 `aria-live=polite`；焦点在发送后回到 textarea；不绑定 F12/Ctrl+W。

## 8. Advanced（旧 Command 低层能力）

- 位置：左列底部 `Advanced ▸` 折叠区（或主列底部替代面板；P0 选左列底部，避免污染主流程）。
- 内容（从现有 Command 迁移/保留）：
  - “仅记录”表单（legacy `POST /api/commands`）与 actor；
  - legacy 命令列表 + 手动派发（`POST /api/commands/:id/dispatch`）、retry；
  - 原始 runtime 队列详情。
- 保留旧 testid/行为到迁移完成或同轮更新测试：`command-note`、`command-input`、`command-actor`、`command-submit`、`runtime-submit`、`command-list`、`runtime-queue`、`dispatch-<id>`、`retry-<id>`；主 Sessions 用新 `session-*` testid。
- Advanced 默认折叠；不占 nav；不影响主 composer 的 runtime 语义。
- legacy 不进入 Sessions 列表；需要看旧记录/派发时才展开 Advanced。

## 9. 布局、F12 与 `chorus.layout.v1`

- 新增字段（additive，不换 key）：
```json
{
  "sessionsListWidth": 260,
  "sessionsContextWidth": 260,
  "sessionsContextCollapsed": false,
  "sessionsSelectedId": "C-0042"
}
```
  - list/context 240–320；context 折叠；selected id 仅 path-like string（`C-####`），失效回退最新；不存消息/滚动/筛选。
  - 实际实现需在 `ui/layout.js` 的 normalize/apply/resizer 中扩展；旧数据缺字段 → 默认；不写非法值。
- 6 nav 不变；`#/sessions` 与 `#/command` 兼容；F12 归 devtools（不做应用快捷键）；不绑定 Ctrl+W；布局 resizer 键盘 ←/→、Home/End，折叠按钮 Enter/Space。
- 960：context 自动折叠；列表可折叠；主列 ≥440；无页面横滚；1280/960 截图验收。

## 10. 状态、键盘与 ARIA

| 区域 | 状态 |
|---|---|
| 列表 | loading/empty/error/selected/filtered/无 runtime |
| 主流程 | no-selection/loading/active/waiting/done/failed/truncated/slow-dissent/decision |
| 队列 | idle/running/queued/error |
| 上下文 | normal/collapsed/loading/error |
| Composer | empty/submitting/success/error/queueing |

- listbox/option + `aria-selected`；主流程各卡片用 section/标题；状态/answer 更新用 `aria-live=polite`，错误 `role=alert`，不打断输入。
- 键盘：列表 ↑↓/Home/End/Enter；composer Ctrl/Cmd+Enter；context 折叠按钮；resizer 键盘；F12 不动；不设置全局单键快捷键。
- 对比度/焦点环沿用 system token；不用颜色-only 状态（状态文字+图标）；`prefers-reduced-motion` 下无脉冲/动画。

### 10.1 testid（保留 / 新增）

**保留（Advanced/旧行为，UI-19 迁移）**：`command-note`、`command-input`、`command-actor`、`command-submit`、`runtime-submit`、`command-list`、`runtime-queue`、`dispatch-<id>`、`retry-<id>`、`decisions-entry`；旧 `nav-command` 由 `nav-sessions` 替代，UI-19 同轮更新 nav 断言；`#/command` 兼容保留。

**新增（Sessions）**：`sessions-screen`、`nav-sessions`、`sessions-list`、`sessions-list-item`（`data-command-id`）、`sessions-empty`、`sessions-error`、`sessions-filter-all`/`-active`/`-waiting`/`-needs-decision`/`-done`/`-failed`、`session-main`、`session-title`、`session-user`、`session-status-card`、`session-phase-route`、`session-phase-slow`、`session-phase-worker`、`session-answer`、`session-error`、`session-truncated`、`session-decision-link`、`session-context`、`session-context-toggle`、`session-composer`、`session-input`、`session-send`、`session-queue`、`session-refresh`、`sessions-advanced`、`session-advanced-toggle`。

- 所有 testid 只做稳定钩子，不把 commandId/decisionId 拼进 testid（用 `data-command-id`/`data-decision-id`）；动态 id 不污染选择器。
- 空/错误/加载状态使用独立 testid，避免测试以文本断言；P0 不删旧 Command 的 testid，直到 Advanced 迁移完成。

## 11. UI-17.. 拆分、依赖与验收

| 任务 | 内容 | 依赖 | 验收 |
|---|---|---|---|
| **UI-17 Sessions 壳 + 数据映射** | nav Command→Sessions、`#/sessions` + `#/command` 兼容、左列表/主列/context/composer 骨架；runtime-only 列表、五状态映射、队列/结果轮询；不建消息存储 | UI-4（Command 基线）、UI-7 布局、现有 runtime API | 6 nav 不变；`#/command` 重定向；列表五状态；active/waiting 轮询；空/加载/错误；1280/960 截图 |
| **UI-18 主会话流卡片** | user/answer/status/queue/route/slow/worker（事后摘要）/truncated/error/retry/decision 引用；截断/dissent 文案；无实时阶段伪造 | UI-17、`GET /api/decisions` 引用映射（按 Q1） | answer/error/truncated/dissent 正确；无字段不渲染；decision 链接到 Decisions；重试/排队；a11y |
| **UI-19 Advanced + 兼容迁移** | 仅记录/派发/legacy 列表/队列收进 Advanced；保留旧 testid/行为或同轮更新测试；nav/route/标题/README 迁移 | UI-17、现有 command-view/runtime-ui 行为 | 旧 Command 能力可用；Advanced 默认折叠；6 nav/测试更新；`#/command` 兼容 |
| **UI-20 Context/布局/响应式/ARIA** | context 栏字段、折叠/宽度持久化、960 窄窗、F12、键盘/ARIA、轮询停止/性能 | UI-17、layout v1 字段 | 宽度/折叠记忆；960 无横滚；F12 不冲突；键盘全路径；轮询 stop；测试 |

- **最小可实现顺序**：UI-17（壳/列表/状态映射/composer）→ UI-18（主流程卡）→ UI-19（Advanced/兼容/测试）→ UI-20（context/响应式/a11y）。UI-17/18 可先以现有 Command 测试数据实现；无新 API。
- 现有 `command-view.test`/`desktop-renderer` nav 断言在 UI-19 同轮更新；`#/command` 兼容兜底。
- 无新依赖/框架；不新增 daemon/存储/路由；不伪造 streaming。

## 12. P0 / P1 / P2

- **P0**：Sessions nav/route；runtime run 列表五状态；主流程 user/answer/status/queue/route/slow/worker 事后摘要/truncated/error/retry/decision 引用；context；composer；Advanced；空/加载/错误；键盘/ARIA；960；F12 保留；layout list/context 宽度/折叠/selected。
- **P1**：实时 transcript/phase（需新只读 API，如暴露 slice-events）；消息搜索/导出；任务/文件/产物结构化引用（需 result/transcript 字段）；多选/批量；context 固定/抽屉优化；未读/标记；session 分组；模型信息（需 API）。
- **P2**：纯聊天频道、群聊/agent 间对话、编辑/附件/富文本/@mention、inline 审批、自动重试策略、跨设备同步。

## 13. 待拍板问题（默认推荐）

| # | 问题 | 默认推荐 |
|---|---|---|
| Q1 | decision 引用/`needs-decision` 允许**只读**查现有 `/api/decisions?status=pending`、按 `requestedBy.command` 匹配吗？（不建消息存储、不内联审批） | **允许**（只读引用）；若严格限定三端点，则 decision 卡与 needs-decision 降 P1，并另开 API 字段 |
| Q2 | 当前 API 无实时阶段，P0 只做**完成后阶段摘要**、运行中不显示 fast/slow/worker 进度，可接受吗？ | **接受**；P1 再开 transcript/slice-events API，绝不伪造 |
| Q3 | 任务/文件/产物引用 P0 只做 decision.task + 通用 Tasks/Files 入口，不按文本猜路径，可接受吗？ | **接受**；P1 需结构化 refs API |
| Q4 | nav 由 Command 改 Sessions（`#/sessions`，`#/command` 重定向；Advanced 收低层操作），可接受吗？ | **接受**；6 nav 不变，旧测试同轮更新 |
| Q5 | P0 composer 只发送自然语言到 runtime（无附件/富文本/@/编辑/内联审批），可在 active/waiting 时排队，可接受吗？ | **接受**；保持单 worker/无 streaming |

## 14. 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-19 | v0.1 | 首版：Sessions IA/五状态/混合会话流/阶段事后摘要/context/composer/Advanced/layout/UI-17..20/待拍板 | design-lead |
