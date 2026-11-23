# 拍板看板 MVP：UI 设计与交互草案（v0.1）

> **任务**：task-176 / task-179 / task-180 / task-189。目标是把 22 条 pending decision（D-0001..D-0022，13 阻塞 / 9 可后置）变成用户可审阅、**选项 + 自由文本 + 单提交**的**拍板看板**，不再淹没在会话里。
> **task-246 覆盖**：pending 增加“编辑拍板内容”（新 revision/审计）；证据链接不再只是审计线索，带 path+line/block 打开 FilePage 并定位。详见 [`decision-edit-and-evidence-locate.md`](decision-edit-and-evidence-locate.md)。
> **状态**：**task-179/180/189/197 已更新**：task-179 删除独立 action 按钮改单提交；task-180 改为 A/B/C + 自由填写同一 radio group；task-189 将 textarea 内嵌进自由填写 card；task-197 改为 textarea 常驻、直接输入即选中自由填写、A/B/C 切换保留草稿；并加工作区第二维筛选；task-177 已按 v0.11 收编为 DecisionPage（普通 PageType）。本文的列表/详情/API/键盘/aria 设计继续有效；位置/页面归属以 [`frontend-main-state.md`](frontend-main-state.md) §10.7 和 [`frontend-layout-unified-v11.md`](frontend-layout-unified-v11.md) 为准。本文只写设计，不写 `src/`，不 commit。
> **读取源**（设计判断依据，非 Lead 转述）：
> 1. `.chorus/decisions.jsonl` 当前 22 条 pending 真数据（字段、blocking/options/recommendation/risk/evidence 实测）。
> 2. `src/daemon/http/decision-routes.ts`、`src/contracts/decision/validation.ts`、`src/daemon/decisions/decision-store.ts`：API/状态/校验。
> 3. `src/desktop/renderer/decisions-view.js`、`decisions-ui.js`、`src/desktop/renderer/ui/decisions.css`：退役旧 Decisions 屏的组件/交互基线。
> 4. `docs/design/brand/frontend-system.md`（token/对比度）、`frontend-main-state.md` v0.10/v0.11（Activity/Sidebar 所有权与 Activity 语义）。
> 5. `docs/design/brand/frontend-inventory.md`、`frontend-tooltip-hover-v1.md`（控件/tooltip 规则）。
>
> **原型**：[`artifacts/design/decisions-board-mvp/index.html`](../../../artifacts/design/decisions-board-mvp/index.html)；截图见同目录 `prototype-board.png`、`prototype-confirm.png`、`prototype-empty.png`。

---

## 0. 一页结论

### 0.1 唯一推荐位置

**新增 Activity `拍板`（id `decisions`），放在 Workspace 之后、Architecture 之前（Activity 第 2 项）**；不恢复已退役的 7 nav 中的 Decisions 导航项。

- Activity 图标：清单/勾选线框（与现有最小线框 Activity 一致），文字 label 仅在 sidebar 标题/tooltip 出现。
- **badge 同时表达两个事实**：Activity 图标右上角显示 pending 总数（现 22）；`aria-label="拍板，22 个待决，13 个阻塞"`。不把“阻塞数”单独做成第二个 badge，避免 48px bar 拥挤；sidebar 顶部再用红/琥珀 stat 卡显示 13 阻塞。
- **v0.11 修正**：Activity `decisions` **只切左栏**；点左栏 D-xxxx 才打开/聚焦 `DecisionPage`（普通 PageType，参与 Empty/Single/Dual，不再有全主区 surface）。

### 0.2 为什么不是“复用现有 Activity / 放回 7 nav”

| 方案 | 判断 | 理由 |
|---|---|---|
| **A. 新增 Activity `拍板`（推荐）** | ✅ | 拍板是跨 Workspace/Architecture/Data/Model/Intent 的**一等用户动作**；独立 Activity 才能承载 badge、阻塞优先和“看完一条继续下一条”的专用 sidebar。 |
| B. 复用 Workspace Activity 的 sidebar/Overview 卡片 | ⚠️ 备选 | 不增加 Activity 数量、不碰 v0.10 的 Activity 语义；但拍板会被埋进 Workspace，阻塞提醒弱，且 Workspace sidebar 的 owner 冲突。 |
| C. 恢复旧 7 nav 的 Decisions 项 | ❌ 不推荐 | 用户/设计已把导航收敛为当前壳；task 也明确“不放回 7 nav”。会和现有 shell/route 测试、移动端宽度冲突。 |
| D. 仅 Command/Sessions 内嵌 Inbox | ❌ | 仍是“会话附件”，不解决 22 条被淹没的主诉。 |

### 0.3 v0.11 架构修正（取代 task-176 初稿的 surface 例外）

- **不存在** `surface='decisions'`；`surface` 仍只有 `pages|contract`。
- `activity='decisions'`、`sidebar.owner='decisions'`；Activity 点击不改变 MainState。
- 左栏 D-xxxx 行点击是 `openDecision` 触发：`DecisionPage` 是新的普通 `PageType='decision'`，参与 v0.8 的 `Empty|Single|Dual`、singleton、同类型 tabs、冷却/关闭/窄窗。
- 一个 MainState 最多一个 DecisionPage；页面内允许多个 D-xxxx tabs（≤10；理由见 v0.11 §10.7.2）。
- 与 Intent/Contract：Contract 仍是唯一全主区 surface；DecisionPage 是 pages 内普通 Page；Contract 打开/关闭保留/恢复 MainState；Intent Confirm 业务不进入 DecisionPage 定义。
- 位置仍推荐 Activity 第 2 项（Workspace 后）；详见 [`frontend-layout-unified-v11.md`](frontend-layout-unified-v11.md)。

---

## 1. 读源发现与设计取舍

### 1.1 数据事实（来自 `.chorus/decisions.jsonl`）

- 22 条全部 `kind='choose'`、`status='pending'`；13 条 `blocking=true`，9 条 `blocking=false`。
- 每条有 `id/title/summary/options/recommendation/risk/evidence/requestedBy`；当前没有 `expiresAt`。
- ID 形如 `D-0001`；`requestedBy` 主要是 `product-architect` + `task-174`。
- 选项通常 A/B/C，`recommendation.optionId` 明确；risk 有 high/medium/low 与 `reversible`。
- **含义**：MVP 看板必须优先解决“22 条 choose 的集中拍板”，approve 类型作为通用分支保留。

### 1.2 API 事实

| 能力 | 端点 | 说明 |
|---|---|---|
| 列表 | `GET /api/decisions?status=pending` | 返回 `{ decisions, pending }`；`pending` 是数量；没有 blocking 聚合字段 |
| 详情 | `GET /api/decisions/:id` | 单条 `DecisionRecord` |
| 拍板 | `POST /api/decisions/:id/resolve` | body `{ action:'choose'|'approve'|'reject'|'request_changes', optionId?, note?, actor:'user' }`；UI 只映射 choose/approve/request_changes，不发送 reject；`actor` 必须 `user`，agent 403 |
| 取消 | `POST /api/decisions/:id/cancel` | **agent 发起**；UI 只读，不提供用户 cancel |
| 长轮询 | `GET /api/decisions/:id/wait?timeoutMs=` | 可选；MVP 不做实时流，用显式刷新/重进 |

- `choose` 必须带 `optionId`；`request_changes` 必须带 `note`（服务端校验）；`approve/reject` note 可选。
- 只能 pending → resolved；非 pending 返回 409，过期 410，404 不存在，403 agent；**UI 不乐观伪造成功**，等 200 后再更新。
- 当前 API **不返回 blocking 聚合计数**；客户端用 `decisions.filter(d=>d.blocking).length`（22 条可本地算）。P1 可加 `blockingPending` additive 字段，MVP 不依赖。

### 1.3 旧 Decisions 屏可复用/不可直接复用

- 可复用：列表/详情模型、`choose` 选项、risk/evidence/recommendation 渲染思路、`actor=user` 约束、空/错误态。
- 不可直接复用：旧屏是 `#/decisions` 全屏路由 + 三栏（列表/详情/历史），而当前用户要的是**Activity 内看板**；旧屏挂载已退役。**MVP 用现有 API + 组件语义重做布局**，不复活旧 route/旧 CSS。

---

## 2. 信息架构与布局

### 2.1 窗口骨架（1280×800 基准，960×640 最小）

```
┌────────────────────────────────────────────────────────────────────┐
│ titlebar: Chorus · workspace · 当前屏 · FAKE 标记 / 在线状态       │
├────┬───────────────┬───────────────────────────────────────────────┤
│ 48 │ 308 sidebar   │ 拍板看板 main                                  │
│    │ Decision Inbox│ [标题/待决/阻塞/可后置统计] [下一条][历史]     │
│    │ 22 待决       │ ┌───────────────────────────────────────────┐ │
│    │ 13 阻塞 9 后置│ │ D-0001 | 待决 | 阻塞 | 选择 | revision 1  │ │
│    │ [全部][阻塞]  │ │ 标题                                      │ │
│    │ [可后置][已决]│ │ summary                                   │ │
│    │ ─ 阻塞实现 13 │ │ 元信息 / 推荐 / 选项 / 风险 / 证据         │ │
│    │   D-0001 ...  │ │                                           │ │
│    │ ─ 可后置 9    │ ├───────────────────────────────────────────┤ │
│    │               │ │ 选项 + 自由文本 + [提交]  映射提示          │ │
│    └───────────────┴───────────────────────────────────────────────┘
```

- 左栏 = **Activity 列表**，不是页面 tabs；右栏（sidebar）是拍板专用，不出现其他 Activity 的视图。
- 主区一次只处理一条（列表 + 详情）；不把 22 条做成表格（标题长、需读 summary/证据）。
- 窄窗（<1040）sidebar 280，主区单列；标题/选项可换行，不出现横向滚动。
- 保持现有深松墨 token；朱砂=主行动/阻塞，琥珀=推荐/焦点，湖水青=已决成功；状态同时有文字/图标，不只靠颜色。

### 2.2 Sidebar

- 标题：`拍板看板` / `Decision Inbox` 小 eyebrow；副标题 `22 个待决 · 13 个阻塞`。
- 统计：两张 stat 卡（13 阻塞 / 9 可后置），阻塞用危险色，可后置用中性。
- 筛选（`role=group`，按钮 `aria-pressed`）：`全部 22` / `阻塞 13` / `可后置 9` / `已决 0`。筛选只改列表，不改主区当前详情；若当前项被筛掉，自动选该筛选第一条。
- **工作区第二维筛选（task-180/184/185）**：状态筛选**上方**加一行 `工作区 [全部 34] [chorus 8] [chorus-lab 6] ...`，横向滚动、不换行；**不显示“当前工作区”单项**；每项真实 pending 计数来自控制面跨工作区合并；点选筛选该区，在线可拍、离线可看不可拍；`(workspaceId,id)` 限定，不伪造/不直接写 JSONL（见 `decisions-workspace-strip.md`、`decisions-page-ui-fix.md` §6）。
- 分组标题：`阻塞实现 13`（红色）→ 行；`可后置 9`（中性）→ 行。行内顺序按 ID 升序（当前 D-0001..D-0022；P1 可按风险/更新时间）。
- 行：`D-0001` + `选择` + `阻塞` + 标题 + `风险 high · product-architect`；选中行琥珀描边；标题单行省略，避免撑破 308px。
- 空筛选：`当前筛选没有决策。`；真正空：列表空 + 主区空态。
- 列表 `role=listbox`，行 `role=option`，`aria-selected`；键盘 `↑/↓/J/K/Home/End`；`aria-activedescendant` 指向当前行。

### 2.3 Main 详情

- 顶栏：`拍板看板` + `待决 22 · 阻塞 13 · 可后置 9`；右侧 `下一条 J`、`历史`。
- 详情：ID/status/blocking/kind/revision；标题；summary（可多段，`white-space:pre-wrap`）；元信息 4 格（发起人/任务/类型/创建）。
- 推荐块（琥珀左线）：推荐选项 label + `why`；不把推荐伪装成已选。
- 选项：单选卡（label/description/consequence），推荐项加 `推荐` 小徽章；选中项琥珀描边；选项是 `fieldset/legend` 或 `group`，radio 必须可键盘操作。
- 风险块：level/reversible/impact/notes；不可逆用危险色 + 文字，不只颜色。
- 证据：label + path + excerpt；path 只作为可审计线索，原型点击只 toast，不打开 app 文件；真实实现由宿主决定是否打开文件/新 tab。
- **Composer（单提交）**：A/B/C 选项卡片 + **自由填写 card（textarea 常驻，直接输入自动选中）** + 一个 `提交` 按钮；**不提供**“确认选择/拒绝/要求修改”三个独立 action 按钮。文本可表达拒绝、要求修改、部分接受、补充条件；按钮是否可用由映射规则决定。
- 已决/过期/取消：只读摘要，无 composer；历史区列出 resolution/cancellation + 时间/revision。

### 2.4 加载/错误/空态

| 状态 | 呈现 |
|---|---|
| loading | 列表 skeleton + 主区“正在加载拍板…”；不显示 0 当空态 |
| empty | 列表空 + 主区 ✓“暂无待拍板”；文案说明历史仍保留，agent 新请求会再出现；操作：`查看历史`/刷新 |
| error | 主区错误卡：`无法加载拍板` + 错误原因 + `重试`；列表保留上次数据时标 `缓存/可能过期`，绝不显示“已全部处理” |
| offline/409/410/403 | 操作后：409 非 pending→刷新详情；410 过期→标已过期、禁止再操作；403 actor 非 user→提示“只有用户可以拍板”；网络错误保留当前选择，不丢备注，允许重试 |

---

## 3. 交互流

### 3.1 进入

1. 用户点 Activity `拍板`（图标 badge 22）。
2. 打开看板：`GET /api/decisions?status=pending`；客户端分组 blocking / later。
3. 默认选中**第一条 blocking**（当前 D-0001）；若没有 blocking，选第一条 pending；若列表空，selected=null，显示空态。

### 3.2 列表 → 详情 → 下一条

- 点击行 / `↑↓` 移动 + `Enter` 选中；主区更新详情；不跳路由、不丢左侧滚动位置。
- `下一条 J` / `J`：在同一筛选列表中前进；到末尾停在末尾（不循环，避免误拍板）；到末尾时提示“已到最后一条”。
- 选择后不自动提交；用户可在同一 composer 中改选项/文本，再按唯一 `提交`。

### 3.3 单提交 composer（task-179 / task-180）

```text
┌ DecisionPage · D-0001 ─────────────────────────────────────────────┐
│ summary / recommendation / risk / evidence                          │
│ 选项（一个 fieldset / 一个 radio name）                              │
│  ( ) A · 最小可审计      ( ) B · front-matter      ( ) C · config   │
│  ( ) 自由填写（拒绝 / 要求修改 / 部分接受 / 补充条件）                 │
│ 自由文本（常驻 card；直接输入自动选中；A/B/C 时保留可写）           │
│ ┌─────────────────────────────────────────────────────────────────┐ │
│ │ 例：拒绝 B；A 可接受但需补 ...                                    │ │
│ └─────────────────────────────────────────────────────────────────┘ │
│ 映射：A/B/C → choose/approve；自由填写+文本 → request_changes       │
│ [ 提交 ]（未选/自由填写空文本时 disabled）                          │
└────────────────────────────────────────────────────────────────────┘
```

- **没有**“确认选择 / 拒绝 / 要求修改”三个并列按钮；只有 `提交`。
- 默认**不预选**推荐项；推荐块只提示，用户必须明确选择 A/B/C 或“自由填写”。
- **自由填写本身是一个 radio 选项**，与 A/B/C 同一个 radio group，只能选一个；不是与选项并列的备注框。
- A/B/C 选中时 textarea 常驻、可写、保留草稿但不发送 note；自由填写选中时必填；空文本不能提交；直接输入即自动选中。
- 自由文本是用户意图 note，不是 action selector；可写“拒绝/要求修改/部分接受/补充条件”。UI 不根据关键词猜 action。
- 提交前实时显示**当前映射**（aria-live polite）。
- 提交后**直接执行一次** resolve；不弹二次确认（用户明确“单提交”）；错误保留 composer 内容，允许重试。

### 3.4 action 映射（用户不选 action，系统映射）

| 用户输入 | kind=choose | kind=approve/confirm/escalate |
|---|---|---|
| 选中 A/B/C 中的一个 | `{ action:'choose', optionId }`；**无 note** | `{ action:'approve' }`；**无 optionId、无 note** |
| 选中“自由填写” + 文本非空 | `{ action:'request_changes', note:文本 }` | `{ action:'request_changes', note:文本 }` |
| 选中“自由填写” + 文本空 | **不可提交（disabled）** | **不可提交（disabled）** |
| 未选任何 radio | **不可提交（disabled）** | **不可提交（disabled）** |

- 对当前 22 条（全部 choose）：选 A/B/C → `choose`；自由填写 + 文本 → `request_changes`；未选/空文本 → 不能提交。
- **不再允许“选中 option + note”**；A/B/C 选中时 note 不进入 payload。
- **自由文本表达“拒绝”时仍记 request_changes + note**，不调用 `reject`，不伪造 reject；将来若需要真 reject 语义，另立设计/API 决策。
- `approve/confirm/escalate` 的“批准”与“自由填写”同一 radio group；批准选中时文本禁用；未选/空文本 disabled。
- 任何文本都不参与选择 option；`choose` 必须 optionId，`request_changes` 必须 note（API 校验）。

### 3.5 事实源边界（resolve 后的程序化写入）

```text
用户 composer ──submit──▶ POST /api/decisions/:id/resolve
                              │ 只写 DecisionRecord.resolution（事实）
                              ▼
                     append-only decisions.jsonl
                              │
              确定性 materializer（无需 AI，幂等、审计）
                              │ 仅对 approved/choose 的既定结果按固定映射
                              ▼
                     config / journal（事实源）
```

- `POST /api/decisions/:id/resolve` **只记录用户决议事实**：action/optionId/note/actor=user/at/revision；不需要 AI 参与，也不调用 AI 决定。
- **确定性 materializer** 可以对 approved/choose 的结果做程序化写入（config/journal）；必须：
  - 只处理已 resolved 的合法结果，按固定映射，不解析自由文本；
  - 幂等键用 `decisionId + revision`，重复调用 no-op；写审计记录；
  - 写失败可见、可重试；不得把“写入成功”伪装成用户拍板。
- **自由文本不是自动指令**：note 只是用户决议的一部分；materializer 不得把“拒绝/要求修改/部分接受”的文本解析成配置变更。
- **语义变更必须新 proposal/decision**：若用户文本要求改变方案含义，必须由 agent 生成新的 DecisionRequest（或 proposal）再拍板；AI 不得静默修改 config/journal/事实源。
- 当前 22 条 pending 是 pre-read 决策；MVP 不做 materializer，原型只演示 composer 与事实边界。

### 3.6 历史/已决

- `已决` 筛选显示 resolved/expired/cancelled；只读；不提供取消/重开。
- 当前 22 条无历史；原型初始 0；拍板后进入。

### 3.7 空态后的行为

- 最后一条拍板成功：列表空、主区空态、badge 0；不自动关闭 Activity；可点历史。
- 新 pending 出现：重进/刷新后出现；MVP 不做后台实时推送（可选 10s 轮询，P1）。

---

## 4. 键盘与 ARIA

| 交互 | 键 | 规则 |
|---|---|---|
| 列表移动 | `↑`/`↓` 或 `J`/`K` | 不在输入框/提交中时生效；更新 `aria-activedescendant` |
| 打开/选中 | `Enter` | 聚焦行后选中并渲染详情；不提交 |
| 筛选 | `Tab` 到筛选按钮 + `Enter/Space` | `aria-pressed` 同步 |
| 下一条 | `J` / 按钮 | 到末尾停留 |
| 提交 | `Ctrl/Cmd + Enter` 或 `提交` 按钮 | composer 聚焦时也可用；只触发一次；无选项且空文本时不提交并提示 |
| 改选项 | `↑/↓`/`Tab` + `Space` | radio 原生键盘；不再有独立 action 快捷键 |
| 历史 | 按钮 | 无隐含快捷键，避免误触 |

- 列表：`role=listbox` + `role=option` + `aria-selected`；分组标题 `role=presentation`，不抢占 option 语义。
- 详情：`role=region aria-labelledby`（标题 id）；区块用 `h2/h3`；推荐/风险/证据皆有文字标签。
- Composer：`fieldset/legend`（选项）+ `textarea`（label/aria-describedby 绑定映射提示）+ `button` 提交；映射提示 `role=status aria-live=polite`；`disabled` 时 `aria-disabled=true` 且有文本说明。
- 动态消息：toast `role=status aria-live=polite`；错误 `role=alert`；不要把整屏都设为 live。
- 状态色对比：朱砂/琥珀/湖水青/危险红均按 frontend-system token 校验；状态同时有文字标签。

---

## 5. 与 Decisions API 对齐（不新造后端）

### 5.1 读

```http
GET /api/decisions?status=pending
→ 200 { decisions: DecisionRecord[], pending: number }
```

- 只用 `status=pending`；blocking 分组在客户端。
- badge 用 `pending`；13/9 用本地 filter；如果 API 未来返回 `blockingPending`，可作为 additive 优化，但 MVP 不要求。
- 详情从列表记录直接渲染（列表已含完整字段），无需每条 `GET /:id`；刷新/深链时再 `GET /:id`（MVP 不做 URL 深链，保持简单）。

### 5.2 写（单提交的映射结果）

```http
# 选了选项
POST /api/decisions/D-0001/resolve
{ "action":"choose", "optionId":"A", "actor":"user", "note":"可选自由文本" }

# 未选选项、文本非空（即使文本写“拒绝”）
POST /api/decisions/D-0003/resolve
{ "action":"request_changes", "actor":"user", "note":"拒绝 B；A 可接受但需补 ..." }
```

- 不发送 `reject`：自由文本拒绝也记 `request_changes` + note；真 reject 另立设计。
- `approve/confirm/escalate` 的“批准” radio 选中 → `{action:'approve', actor:'user'}`，不发送 optionId/note。
- 未选 radio 且自由填写文本空 → 提交按钮 disabled；不发送空 request_changes。
- `actor` 固定 `user`；agent 不能拍板。
- `choose` 必须 optionId；`request_changes` 必须 note（API 校验）；`approve` note 可选。
- 成功才把本地记录置 resolved；失败按 400/403/404/409/410 展示；不伪造 revision。
- `cancel` 是 agent 侧动作，UI 只读展示，不提供用户 cancel。
- `wait` 长轮询只用于 agent 侧等待；看板 MVP 不做，避免多请求与状态合并复杂。

### 5.3 状态映射

| 服务端 status | UI |
|---|---|
| pending | 待决，可操作 |
| resolved | 已决，历史只读；显示 action/option/note/时间/revision |
| expired | 已过期，历史只读；明确“不会自动执行” |
| cancelled | agent 取消，历史只读；显示 reason |
| 409 not-pending | 刷新详情/列表，提示已被处理 |
| 410 expired | 标过期，禁用按钮 |
| 403 user-only | 提示只有用户可以拍板（UI bug/代理调用） |
| 404 | 从列表移除/提示不存在 |

### 5.4 事实源边界（resolve 之后）

- `POST /api/decisions/:id/resolve` **只写用户决议事实**：`resolution.action/optionId/note/actor='user'/at/revision`，append-only；不需要 AI 参与，也不调用 AI 决定。
- 确定性 **materializer** 可以把 approved/choose 的既定结果程序化写入 config/journal：
  - 只按固定映射处理，不解析自由文本；
  - 幂等键用 `decisionId + revision`；重复调用 no-op；写审计记录；
  - 写失败可见/可重试，不把“已写”伪装成用户拍板。
- **自由文本不是自动指令**：note 只是用户决议的一部分；materializer 不得把“拒绝/要求修改/部分接受”的文本解析成配置变更。
- **语义变更必须新 proposal/decision**：若文本要求改变方案含义，agent 必须提交新的 DecisionRequest/proposal 再拍板；AI 不得静默修改 config/journal/事实源。
- 当前 22 条 pending 是 pre-read 决策；MVP 不做 materializer，原型只演示 composer 与事实边界。

---

## 6. MVP 范围 / 非目标

**MVP**
- Activity `拍板` + badge；sidebar 筛选/分组；列表+详情；**选项 + 自由文本 + 单提交 composer**；action 映射；空/加载/错误/已决；键盘/aria；与现有 API 对齐。
- 不提供独立 approve/reject/request_changes 按钮；不发送 `reject`。

**非目标**
- 不新增后端字段/路由/存储；不改 `DecisionStore`。
- 不做 materializer 实现（仅设计边界）。
- 不做 22 条批量 approve（高风险，需单独设计）。
- 不做实时推送/多人协同；不做移动端；不做 deep link。
- 不做旧 `#/decisions` 全屏屏复活；不恢复 7 nav。
- 不在本任务实现 app；原型只证明视觉/交互意图。

---

## 7. 待用户拍板

| # | 问题 | 设计倾向 |
|---|---|---|
| Q1 | 位置：新增 Activity `拍板`（第 2 位） vs 复用 Workspace 卡片？ | 新增 Activity；v0.11 已确认只切左栏/DecisionPage |
| Q2 | Activity `拍板` 只切左栏、列表点击才开 DecisionPage；是否确认？ | v0.11 按 v0.8 规则确认；文档 §10.7 |
| Q3 | badge 显示 `22` 还是 `13`（阻塞）？ | 显示 pending 总数 22；aria 同时说 13 阻塞；sidebar stat 显示 13 |
| Q4 | 自由填写是否必须文本？ | 是；A/B/C 选中时 textarea disabled 且不发 note |
| Q5 | 自由文本写“拒绝”是否要真 reject？ | **不**；MVP 一律 request_changes + note；真 reject 另立设计 |
| Q6 | 是否允许取消已选 radio？ | P0 不允许点同项取消；重新加载/清空 P1；当前按“选中即映射” |
| Q7 | 历史入口：sidebar 筛选 `已决` 是否足够？ | 足够；不单独做 History 页面 |
| Q8 | 22 条是否合并成“批量推荐接受”？ | MVP 不做；批量拍板需要单独风险设计 |
| Q9 | 是否需要 resolve 后立即显示 materializer 状态？ | MVP 不显示；P1 可在已决记录上展示“程序化写入成功/失败/未执行” |

---

## 8. 原型与验收

- 原型：[`artifacts/design/decisions-board-mvp/index.html`](../../../artifacts/design/decisions-board-mvp/index.html)（FAKE；内嵌当前 22 条 actual 数据；file:// 可打开，无网络）。
- 截图：
  - `prototype-board.png`：默认 D-0001，22 pending/13 blocking；选项 + 自由文本 + 单提交（未选/空文本时 disabled）；
  - `prototype-request.png`：无选项 + 文本“拒绝 B；A 可接受但需补…” → 映射 request_changes；
  - `prototype-choose.png`：选 A + 文本 → 映射 choose；
  - `prototype-empty.png`：空态。
- 原型操作：`J/K` 或 ↑↓ 切换；选择 radio / 输入 textarea；`Ctrl/Cmd+Enter` 或 `提交`；提交后本地 FAKE 状态更新、badge/列表减少；不调用 API。
- 原型中独立 action 按钮已删除；旧 `prototype-confirm.png` 只保留为历史版本，不代表当前形态。

**验收 checklist**
- [ ] 22 pending 全可见、13/9 分组正确；badge 与列表一致。
- [ ] **只有一个提交按钮**；无 choose/approve/reject/request_changes 按钮。
- [ ] 选 option（文本可空）→ choose/approve；未选 + 文本 → request_changes(note)；未选 + 空 → disabled。
- [ ] 文本“拒绝”不产生 reject；不伪造状态。
- [ ] 事实源边界文案可见；API 成功才更新；失败保留文本可重试。
- [ ] 空/加载/错误/已决只读；键盘/aria 可用。
- [ ] 未改 src/权威文档/AGENTS；未 commit。











