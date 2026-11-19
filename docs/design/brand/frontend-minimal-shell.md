# 最小前端壳（task-106/115）：Workspace + 工作区架构 + 动态页签/双分区

> **用途**：用户最新最小壳指令：activity bar 两个全局入口（Workspace / Agent Architecture）、Workspace 左栏 Agent/Files、Architecture 左栏工作区列表、主区最多 2 分区（每分区 tabs）、三种视图（Agent 详情 / 某工作区 Agent 团队架构 / 文件编辑显示）、动态页签与右键分屏。本文定义**控件状态机所有权 + 状态表/转换**、精确 wireframe、视图/页签/文件树上下文规则、旧规则退场、dev 拆分与验收；**只设计，不写代码**。
> **目标读者**：用户（继续指挥）、Lead（排期/验收）、dev-implementer（UI-30..）、design-lead（状态机 owner）、visual-designer（如需小图标）、slow-leader（Agent 架构输入）。
> **关联文档**：[`frontend-shell-vscode.md`](frontend-shell-vscode.md)（历史 7 nav，已被取代）、[`frontend-annotation-triage.md`](frontend-annotation-triage.md)（批注协议）、[`frontend-files-layout-options.md`](frontend-files-layout-options.md)（文件树/预览复用）、[`frontend-sessions.md`](frontend-sessions.md)（旧会话内容参考）、[`../../../docs/architecture/overview.md`](../../../docs/architecture/overview.md)（Chorus/DSH 事实）、[`../../../docs/architecture/multi-workspace.md`](../../../docs/architecture/multi-workspace.md)（多工作区 P1）、[`../../../src/desktop/renderer/index.html`](../../../src/desktop/renderer/index.html)、[`../../../src/desktop/renderer/shell/shell.js`](../../../src/desktop/renderer/shell/shell.js)、[`../../../src/desktop/renderer/shell/tab-model.js`](../../../src/desktop/renderer/shell/tab-model.js)、[`../../../AGENTS.md`](../../../AGENTS.md)（L6/L12）。
> **状态**：**P0 最小壳 v0.2（2026-11-19，task-115）**；只写 `docs/design/brand/`，不改 src/资产、不 commit；**design-lead 是控件状态机 owner**；用户继续指挥。

## 0. 一页结论

- **两个 activity 入口**：Workspace（左栏 Agent/Files）、Agent Architecture（左栏工作区列表，**不强制收起侧栏**）。
- **主区最多 2 分区（pane）**；每个 pane 有独立 tabs；三种视图：
  1. `agent:<agentId>` Agent 详情；
  2. `architecture:<workspaceId>` 某工作区的 Agent 团队架构；
  3. `file:<workspaceId>:<path>` 文件编辑/显示。
- **所有视图的状态集中在一个 `ShellState`**：activity、sidebar、pane、tab、selection、agentContext、fileTree、contextMenu；视图只渲染 + dispatch，不各自维护 open/active/selected。
- **同 workspace architecture singleton**（全局一个 tab，已有则聚焦到所在 pane）；**不同 workspace 可各自开一个**。Agent/file tab 按 item 全局唯一（同 item 已开则聚焦）。
- **文件树 workspace 跟随当前/最近 Agent 详情页的 Agent 归属**；无 Agent 详情用当前 workspace；切 Agent 详情刷新树，但**不关闭已有 file tabs**（file tab 永久绑定打开时的 workspace）。
- **右键分屏**：分区最多 2；右键 tab“在右侧分栏打开”把 active tab 移到右 pane；关闭右分屏时合并回左（容量允许）；窄窗禁用/降级。
- **旧规则被取代**：全局 `architecture` singleton、Architecture 强制收起 sidebar、Agent 列表打开 conversation、`file:<path>` 无 workspace、节点自动分屏，全部作废。
- 架构图仍是 **declared 占位**，不加真实数据/额外操作；P0 无多工作区切换（工作区列表只有当前 Chorus 占位）。

## 1. 精确布局

### 1.1 Workspace（默认）

```text
┌ 48 ┬──────── sidebar 260 ─────────────┬──────────── main ──────────────────────────┐
│    │ [ Agent ] [ Files ]               │ [Agent:Lead ×] [file:Chorus:src/... ×] [⋯] │
│ ◉  │                                   │ ┌──────────────┬──────────────────────────┐ │
│ WS │ ⌄ 上层共享 Agent · 全族           │ │ Agent 详情    │ file 编辑/显示            │ │
│    │   ● Lead / 快 leader     [shared] │ │ (agent:lead) │ (file:Chorus:src/...)     │ │
│ ◇  │   ○ Slow leader          [shared] │ │              │                          │ │
│ AR │                                   │ │              │                          │ │
│    │ ⌄ 当前工作区 · Chorus             │ └──────────────┴──────────────────────────┘ │
│    │   ○ Workspace Agent       [ws]    │                                              │
│    │   ○ Worker 1              [ws]    │                                              │
│    │                                   │                                              │
│    │ [折叠]                            │                                              │
└────┴───────────────────────────────────┴──────────────────────────────────────────────┘
```

- Activity bar 48px，仅两个按钮（icon + tooltip/aria-label），无文字导航/badge；当前 activity 高亮。
- Sidebar 240–320，可手动折叠；Workspace 模式顶部两个页签 Agent/Files；列表只在侧栏，不放主区。
- 主区：pane tab 条（浏览器式）+ pane content；最多左右两 pane；pane 分隔条固定 8px 可拖拽（P0 可用 CSS width；不持久化）。
- 无默认 tab、无 dashboard、无默认说明/状态/装饰、无底部 status bar。

### 1.2 Agent Architecture（左栏工作区列表，侧栏不收起）

```text
┌ 48 ┬──────── sidebar 240 ─────────────┬──────────── main ──────────────────────────┐
│    │ Workspaces                        │ [architecture:Chorus ×]                     │
│ ○  │ ● Chorus              [current]   │ ┌──────────────────────────────────────────┐ │
│ WS │   （占位：当前仅 Chorus）          │ │ Agent Architecture · Chorus              │ │
│ ◉  │                                   │ │ [declared placeholder]                   │ │
│ AR │                                   │ │   Shared layer: Lead → Slow Leader        │ │
│    │                                   │ │   Workspace layer: Workspace Agent → ...  │ │
│    │                                   │ └──────────────────────────────────────────┘ │
└────┴───────────────────────────────────┴──────────────────────────────────────────────┘
```

- 点 Architecture 只切换左栏为 **工作区列表**（占位，当前只有 Chorus）；**不自动打开图**；点工作区 → 打开/聚焦 `architecture:<id>` tab。
- **侧栏保持可见**，不因 architecture 自动收起；用户可手动折叠。旧“Architecture 默认收起 sidebar”规则作废。
- 架构 tab 在任意 pane；图适配 pane 宽度；同一 workspace 全局 singleton（已在另一 pane 则聚焦）；不同 workspace 可各自开。
- 架构图第一版仍 declared 占位，不加真实数据/编辑/额外操作。

### 1.3 960×640 / 空态

- 960：activity 48 + sidebar 220–240 + main；sidebar 可折叠；tab 条横向滚动；分屏阈值 `<900px` 禁用（P0 窗口最小 960，正常可用）。
- 空态：主区无 tab → 一行“从左侧选择 Agent 或文件”；architecture 无 workspace tab → 一行“选择工作区查看 Agent 团队架构”；列表加载/空/错误只在侧栏内。
- 不显示旧页面/说明块/状态卡/装饰。

## 2. 状态机所有权（design-lead owner）

**唯一 owner**：design-lead 定义状态、事件、转换、不变量；dev 实现一个 `ShellState` store（纯 reducer/selector + DOM 渲染）。任何 view 不得维护自己的 `openTabs/activePane/selected/agentContext/fileTreeWorkspace` 副本。

- 允许的局部/瞬时状态：滚动位置、hover、popover 坐标、输入框草稿、动画；**不允许**局部保存 tab 列表、active id、selection、workspace context、context menu open。
- 事件统一 `dispatch(action)`；view 只发 action、渲染传入的 snapshot；副作用（网络/文件树/架构 catalog）由 shell/controller 处理。
- 共享 selectors：`activeTab(state)`、`activePane(state)`、`visibleTabs(state)`、`fileTreeWorkspace(state)`、`agentContext(state)`、`architectureTabFor(state, ws)`。
- 状态持久化 P0：**无 tab/selection/context 持久化**；刷新清空（工作区/页面 P1 再定）。

### 2.1 状态原子

| 字段 | 类型 | 说明 |
|---|---|---|
| `activity` | `'workspace'|'architecture'` | 控件当前 activity；只由 activity bar 点击改变；不随 tab 激活自动变 |
| `sidebar.collapsed` | boolean | 手动折叠；architecture 不强制改；窄窗可自动（P1） |
| `sidebar.tab` | `'agent'|'files'` | 仅 activity=workspace 有效；architecture 时侧栏渲染工作区列表 |
| `currentWorkspaceId` | string | 当前 daemon workspace（P0 Chorus） |
| `workspaceList` | `{id,name,current}[]` | Architecture 侧栏占位数据；P0 只有当前项 |
| `panes.left/right` | `{tabs, activeTabId}` | 左 pane 必存在；右 pane 仅 split 时存在/可见 |
| `split` | boolean | 是否两 pane |
| `activePane` | `'left'|'right'` | 仅 split 时可为 right；否则 left |
| `tabs[]` | `ViewTab[]` | 每个 tab 归属一个 pane；身份全局唯一 |
| `selection` | `{agentId?, filePath?, architectureWorkspaceId?}` | 侧栏选中态，不等同 active tab；由打开/激活同步 |
| `agentContext` | `{agentId,workspaceId}|null` | 最近激活的 Agent 详情；驱动文件树 workspace |
| `fileTree.workspaceId` | string | selector：`agentContext?.workspaceId ?? currentWorkspaceId` |
| `contextMenu` | `{open,paneId,tabId,x,y,canSplit}|null` | 右键菜单状态 |

`ViewTab`：
```ts
type ViewTab =
  | { id: 'agent:'+string; kind:'agent'; title; agentId; workspaceId:string|null }
  | { id: 'architecture:'+string; kind:'architecture'; title; workspaceId:string }
  | { id: 'file:'+string+':'+string; kind:'file'; title; workspaceId:string; path:string }
```
- `agent` 的 `workspaceId` 来自 Agent 归属（shared=null）；`architecture`/`file` 必有 workspaceId。
- ID 生成/解析由纯函数负责（`tabId.agent(agentId)` 等），禁止手拼不一致。

### 2.2 不变量（必须测试）

1. pane 数 ∈ {1,2}；`split=false → activePane='left'`；右 pane 只在 split 时显示。
2. 左 pane 永远存在；右 pane 可有 0 tabs；关闭右最后一个 tab → `split=false`。
3. tab id 全局唯一；**同 id 已存在时打开 = 聚焦其 pane/tab**，不重复创建。
4. `architecture:<ws>` 每个 workspace 全局唯一；不同 workspace 各自一个；**不把不同 workspace 折叠成同一个 id**。
5. `agent:<id>` 全局唯一；`file:<ws>:<path>` 全局唯一；同 path 不同 workspace 是不同 tab。
6. 每 pane tabs ≤10；打开超限 → toast，不静默淘汰。
7. `activeTabId` 必须属于 pane；pane 有 tabs 时 activeId 非空；pane 空时 null。
8. `agentContext` 只在 Agent tab 被激活时更新；无 Agent tab 时为 null。
9. `fileTree.workspaceId` 只能由 selector 计算，**不能由 file tree 自己改**；agent detail 切换时刷新树。
10. `activity` 由 activity bar 显式改变；tab 激活不自动改变 activity/sidebar。
11. `selection` 与 active tab 同步（打开/激活时更新），但侧栏键盘移动可选择不打开（见转换）。
12. `contextMenu.open` 全局最多一个；关闭时清空。

## 3. Activity bar / sidebar 状态与转换

### 3.1 Activity

| 当前 | 事件 | 下一状态 | 副作用 |
|---|---|---|---|
| workspace | `activity.select('architecture')` | activity=architecture | 侧栏渲染工作区列表；**不改 tabs**；**不改 sidebar.collapsed** |
| architecture | `activity.select('workspace')` | activity=workspace | 侧栏渲染 Agent/Files（用 sidebar.tab）；**不改 tabs** |
| 任意 | 点击当前 activity | 不变 | 无（不关闭/不重置 tabs） |

- **不自动打开 architecture tab**：点 Architecture 只切侧栏；用户点工作区条目才开/聚焦 `architecture:<ws>`（覆盖旧“点 Architecture 直接开图”）。
- Activity bar 的 `aria-current` 表示 activity，不表示 active tab；主区 active tab 可为 file/agent 而侧栏处于 architecture（反之亦然）。
- 键盘 ↑/↓/Home/End 在 activity bar 内移动；Enter/Space 切换。

### 3.2 Sidebar

| 状态 | 行为 |
|---|---|
| `activity=workspace` | 顶部 tabs Agent/Files；`sidebar.tab` 决定列表；宽度 240–320 |
| `activity=architecture` | 顶部标题 Workspaces；显示 `workspaceList`（P0 仅 Chorus 占位）；不显示 Agent/Files tabs |
| `sidebar.collapsed=true` | 侧栏隐藏；activity bar/tab bar 仍有展开按钮；architecture 不自动收起 |
| 手动折叠 | 只切 `sidebar.collapsed`；不改 activity/tabs/agentContext |

**转换**：
- `sidebar.tab.select('agent'|'files')`：仅 activity=workspace；只改 `sidebar.tab`，**不打开/不关闭 tab**；files 首次显示时按 `fileTree.workspaceId` 加载树。
- `sidebar.toggle`：collapsed 反转；architecture 不禁用。
- `currentWorkspaceId` 变化（P1 多工作区）：重置 agentContext=null、fileTree 当前、workspaceList 当前项、保留 shell layout；P0 不发生。

### 3.3 Workspace 列表（Architecture 侧栏）

- P0 数据占位：`[{id:'chorus',name:'Chorus',current:true}]`；不伪造其他工作区；空/加载/错误只有占位/错误。
- 点击条目 `workspace.open(wsId)`：
  1. 找 `architecture:<wsId>` 全局 tab；存在 → 激活其 pane/tab；
  2. 不存在 → 在 active pane 打开（active pane 已满 10 → toast，不切 pane）；
  3. 不改 split；不自动分屏；**不关闭**任何已有 tab；
  4. selection.architectureWorkspaceId=wsId。
- 同一 workspace 双击/重复点击只聚焦；不同 workspace 可各开一个（受 2 pane/10 tabs 限制）。
- workspace 不存在/占位缺失 → 行 disabled/empty，不打开假图。

## 4. 三种视图与 tab 规则

| View | ID | 归属 | singleton | 打开来源 |
|---|---|---|---|---|
| Agent 详情 | `agent:<agentId>` | Agent 归属 workspace（shared=null） | 全局唯一 | 侧栏 Agent 行；架构节点 |
| 工作区 Agent 团队架构 | `architecture:<workspaceId>` | 指定 workspace | 每 workspace 全局唯一 | Architecture 侧栏工作区条目 |
| 文件编辑/显示 | `file:<workspaceId>:<path>` | 打开时 `fileTree.workspaceId` | 全局唯一 | Files 树/深链 |

- **P0 无 conversation view**：旧 Agent 列表打开的 `conversation:<id>` 作废；Agent 行打开 `agent:<id>` 详情。会话内容若在详情内已有段落，不另开 tab。
- 打开/聚焦规则统一：
  - `openView(tab)`：若全局已有同 ID → 激活其 pane/tab（若在另一 pane，activePane 切过去）；否则插入 active pane 末尾并激活。
  - 若 active pane tabs=10 → toast“每个分区最多 10 个页签”，不淘汰、不换 pane。
- Tab 条：浏览器式，active 下划线、关闭按钮、中键关闭、横向滚动；`role=tablist/tab`、键盘 ←/→/Home/End、Enter/Space。
- 关闭：
  - 关闭 active → 同 pane 邻居（右→左）；无邻居则 pane activeId=null。
  - 关闭右 pane 最后一个 → 自动 `split=false`，activePane=left。
  - 关闭左 pane 最后 tab 且 split → 保留右 pane；activePane 切右（避免焦点丢失）。
- 无持久化：刷新清空 tabs/split/selection；不默认打开任何 view。

### 4.1 打开/激活的同步

- `tab.activate(pane,id)`：
  - `activePane=pane`；`pane.activeTabId=id`；
  - `selection` 同步：agent→`agentId`；file→`filePath`；architecture→`architectureWorkspaceId`；
  - 若 kind=agent：`agentContext={agentId,workspaceId}`（shared 的 workspaceId=null，selector 回退 current）；刷新文件树（§5）；
  - 若 kind=file/architecture：**不改变 agentContext**（保持最近 Agent 详情；用于文件树上下文）。
- `agent.open(agentId)`：openView(`agent:<id>`)；激活后设置 agentContext；侧栏 Agent 选中同步。
- `file.open(path)`：workspaceId=当前 `fileTree.workspaceId`；openView(`file:<ws>:<path>`)；selection.filePath=path。
- `architecture.open(wsId)`：openView(`architecture:<ws>`)。
- 关闭 Agent tab：
  - 若关闭的是当前 `agentContext` 对应 tab，且还有其他 agent tab → 从仍开着的 agent tabs 中选最近激活/第一个，更新 context/文件树；
  - 若没有 agent tab → `agentContext=null`；文件树回 currentWorkspace；
  - 关闭 agent tab 不关闭 file tabs。
- 关闭 file tab 不影响 agentContext/file tree。
- 关闭 architecture tab 不影响其他。

## 5. 文件树 context（workspace 跟随 Agent 详情）

### 5.1 选择器

```text
fileTree.workspaceId =
  agentContext?.workspaceId ?? currentWorkspaceId
```

- `agentContext` = 最近一次被激活的 `agent:*` tab 的 `{agentId, workspaceId}`；**不是** active tab（active file/architecture 时 sticky）。
- Agent 详情共享 Agent（workspaceId=null）→ 回退 currentWorkspace；Workspace Agent → 其 workspaceId。
- 无 Agent 详情 ever/全部关闭 → currentWorkspace。
- **file tree 不自行维护 workspace**；只读 selector；当 selector 变化，shell dispatch `fileTree.contextChanged` → 树 root 切换/刷新（P0 单 workspace 时无实际网变，但状态必须正确）。

### 5.2 切换规则

| 事件 | agentContext | fileTree.workspaceId | 已有 file tabs |
|---|---|---|---|
| Agent A 详情激活 | A.workspace | A.workspace | 保留（各自绑定原 workspace） |
| File tab 激活 | 不变（sticky A） | 仍 A.workspace | 不变 |
| Architecture tab 激活 | 不变 | 仍 A.workspace | 不变 |
| Agent A 关闭，Agent B 仍开 | 选 B（最近/首个） | B.workspace | 保留 |
| 所有 Agent tab 关闭 | null | currentWorkspace | 保留 |
| currentWorkspace 变（P1） | 重置 null | 新 current | 原有 file tabs 保留旧 workspace |
| 树打开文件 | 不变 | 不变 | 新增 file:<treeWs>:<path> |

- 树刷新时：root label = workspace.name/占位；不自动打开文件；建议清空 file selection；**不关闭 tabs**。
- file tab 标题至少含 path；workspace 归属可用 root 名/badge 表达（P0 可只在 title 内隐含；P1 加 badge）。
- workspace 不存在/占位：file tree 显示 `工作区不可用` + 重试；**只有 agentContext.workspaceId=null 才回退 current**；不静默 fallback 失效 workspace。

## 6. Pane / tab / context menu 状态与转换

### 6.1 Pane 状态

```ts
{ split:boolean, activePane:'left'|'right',
  left:{tabs:ViewTab[],activeTabId:string|null},
  right:{tabs:ViewTab[],activeTabId:string|null} }
```

- 1 pane：`split=false`，right 无 tabs，只显示 left。
- 2 pane：左右都显示；右 pane 可空；`activePane` 指向聚焦 pane。
- 宽度 <900：分屏按钮/右键分栏 disabled；若已 split 后缩窄，见 §6.4。

### 6.2 右键菜单（tab context）

| 菜单项 | 可用条件 | 行为 |
|---|---|---|
| 关闭 | 任意 tab | 关闭该 tab |
| 关闭其他 | 同 pane 其他 tabs | 保留目标，移除其他；active=目标 |
| 关闭右侧页签 | 同 pane 目标右侧有 tabs | 移除右侧；active 目标 |
| **在右侧分栏打开** | `!split` 且宽度≥900 且 active tab 存在 | **把 active tab 移到新右 pane**；split=true；activePane=right；左 pane active 取邻居 |
| **关闭右侧分栏** | `split=true` 且合并可行 | 右 tabs 合并到左；若总数>10 → 禁用/toast；split=false；active=left 原 active 或右 active |
| 窄窗提示 | `<900` | 分屏项 disabled + tooltip“窗口太窄” |

- 菜单为全局 `contextMenu` 状态（open/tab/pane），不归 view；点击外部/Escape 关闭；键盘 ↑↓/Enter。
- **移动语义**：跨 pane 不重复创建同一 view；移动后所有视图仍是同一 state store（不重建 store）。
- 节点/行点击不自动分屏；先开 tab，用户右键分屏（覆盖旧“节点自动右开详情”）。
- 关闭右最后一个 tab → split=false；关闭分屏时右 tabs 不能丢；合并失败则保持 split 并提示，不静默删。

### 6.3 Split 转换表

| 事件 | 条件 | 结果 |
|---|---|---|
| `split.open`（右键 tab） | !split, width≥900 | 右 pane 新建，active tab 从源 pane 移到右；split=true, activePane=right |
| `split.open` | split 已开 | 不重复；菜单显示关闭分屏 |
| `split.close` | split, left+right tabs ≤10 | 右 tabs append 到左（保持顺序），active 优先原 active，否则右 active；split=false, activePane=left |
| `split.close` | merge >10 | 拒绝 + toast；保持 split |
| `tab.close` | 右 pane 最后一个 | split=false, activePane=left |
| `resize` | width<900 且 split | 尝试 merge；成功→split=false；失败→保持 split + inline 提示“窄窗，请关闭右侧页签”；不丢 tabs |
| `resize` | width≥900 | 不自动 split |

### 6.4 状态边界

- 空 pane：右 pane 无 tabs 但 split=true → 显示空态；用户点左侧列表在当前 active pane（右）打开；关闭右最后一个自动合。
- 左右都空（无 tabs）→ split=false（无意义），activePane=left，主区空态。
- 关闭 active pane 左最后 tab、右有 tabs → activePane=right（避免焦点丢失）；否则 activePane=left。
- 窄窗：<900 禁止新 split；tab 条滚动；menu split disabled；不强制关闭已有 tabs。
- **不持久化** split/tabs/selection/context；刷新回单 pane 空态。

## 7. Agent 列表 / 架构图内容

### 7.1 Workspace Agent 列表

- 两个组：`上层共享 Agent · 全族`（scope shared，workspaceId=null）与 `当前工作区 · <name>`（scope workspace，workspaceId=current）。
- 行：状态点（declared/unknown，不伪造 running）+ 名称 + scope badge；shared 不绑 workspace，workspace 组带 ws badge。
- 点击行 → `agent:<id>` 详情 tab（不再开 conversation）；侧栏 selection 同步；Enter/Space 同效；↑↓ 移动只改 focused/selection（不打开），Enter 打开。
- 空组/加载/错误：组内一行提示/重试；不造假 Agent。
- P0 数据：声明式 catalog；不消费 `/api/team` 冒充 Agent family；没有运行态不显示“在线”。

### 7.2 工作区 Agent 团队架构（`architecture:<workspaceId>`）

- **不是全族全局图**；是该 workspace 的 Agent 团队架构（shared 层作为跨工作区上下文可见，workspace 层只显示该 workspace 的 Agent；declared 占位）。
- 头部：`Agent Architecture · <workspace>` + `source: declared`；图分层：Family 上下文 / Shared Agents / Workspace Agents（该 workspace）；第一版只声明节点/边，无实时状态。
- 节点点击（P0）：打开/聚焦 `agent:<id>` 详情 tab（active pane；**不自动 split**）；无编辑/实时。
- 同一 workspace singleton 全局；不同 workspace 可各自开；图 fit 当前 pane；侧栏工作区列表保持可见。
- P0 不显示：运行状态、消息、真实团队实例、工作区切换操作、全局 family 图；数据缺失显示占位/空态，不伪造。
- 旧全局 architecture 图规则作废；旧 graph 可抽为 workspace 图内容源，但 tab 身份改为 workspace-scoped。

## 8. 最小内容 / 旧页面退场 / 状态

### 8.1 最小内容

- 必须有：activity bar、Workspace sidebar（Agent/Files）、Architecture sidebar（workspace list）、pane tabs、pane content、empty state、context menu、file tree、agent detail、architecture placeholder。
- **不显示**：旧 7 nav/固定页面、Workspace Overview dashboard、计数/队列/说明/状态块、底部 status bar、全局 family 架构图、conversation view、默认展开的说明/装饰。

### 8.2 旧规则被取代

| 旧规则 | 新规则 |
|---|---|
| `architecture` 全局 singleton | `architecture:<workspaceId>` 按 workspace singleton；不同 workspace 可各自开 |
| Architecture 默认收起 sidebar | 侧栏保持可见（工作区列表）；仅手动折叠/窄窗策略 |
| 点 Architecture 直接打开图 | 点 Architecture 只切侧栏；点工作区才开/聚焦 |
| Agent 列表打开 conversation | 打开 `agent:<id>` 详情；P0 无 conversation view |
| `file:<path>` | `file:<workspaceId>:<path>`；打开时绑定 fileTree workspace |
| 架构节点点击自动右分屏 | 打开 agent 详情 tab；分屏由右键菜单控制 |
| activity 随 active tab 自动变 | activity 显式；tab 激活不改 activity/sidebar |
| 7 nav/固定页 | 2 activity + 3 view 动态 tabs |

### 8.3 旧页面/路由

| 旧入口 | P0 |
|---|---|
| 7 nav | 删除 DOM/固定导航；仅 activity 两个入口 |
| `#/workspace` | 新 Workspace 壳（空态），不默认开 view |
| `#/files`、`#/workspace/files` | Workspace + Files sidebar tab（不自动开文件） |
| `#/architecture` | 打开/聚焦当前 workspace architecture tab（P0 占位） |
| `#/sessions|/command` | Workspace + Agent sidebar tab（不自动开详情） |
| `#/decisions|tasks|team|timeline` | Workspace + Agent tab + 一次“旧页面已下线”toast；不渲染旧页 |
| 未知 hash | `#/workspace`，不白屏 |
| 旧页面代码 | P0 不挂载；保留待 P1 清理/重接；不删数据 API |

- F12/主题/批注板不受影响；旧 testid/锚点由 UI-34 同轮更新或保留。

### 8.4 状态矩阵（最小验收）

| 场景 | 期望 |
|---|---|
| 启动/无 tabs | Workspace activity；sidebar Agent；主区空态 |
| Activity Architecture | 左栏工作区列表；不自动开图；tabs 不变 |
| 点工作区 | 打开/聚焦 `architecture:<ws>`；sidebar 仍工作区列表 |
| Agent 行 | 打开/聚焦 `agent:<id>`；selection/agentContext 更新 |
| Files 树 | workspace=agentContext/current；根切换；file tab 绑定打开时 ws |
| 同 Agent 重复点 | 聚焦已有 tab，不重复 |
| 同 workspace 架构重复点 | 聚焦，不重复；不同 workspace 可各开 |
| 关闭 Agent | 文件树回退/切换；file tabs 不关闭 |
| 右键分屏 | 移动 active tab 到右；split=2；关闭分屏合并（容量允许） |
| 窄窗 | 分屏禁用；tabs 不丢；无横滚 |
| 旧 hash | 重定向/提示，不显示旧页 |
| 刷新 | tabs/split 清空；无默认 view |

## 9. Dev 拆分与验收

| 任务 | 内容 | 依赖 | 验收 |
|---|---|---|---|
| **UI-30 ShellState 状态机抽取** | 纯 `shell-store`/reducer/selectors：activity/sidebar/pane/tab/selection/agentContext/fileTree/contextMenu；所有视图改为 dispatch；移除各 view 本地 open/active/selected | 当前 shell | 状态单测/转换表；无 view 维护 tabs/selection；打开/激活/关闭一致 |
| **UI-31 三视图 + workspace 绑定** | `agent:<id>` 详情、`architecture:<ws>`、`file:<ws>:<path>`；Agent 行打开详情（不再 conversation）；architecture 按 workspace singleton；文件树 workspace 跟随 agentContext | UI-30、现有 content/tree/catalog | 三视图；ID 规则；同 ws 聚焦/不同 ws 各自开；file tab 绑 ws |
| **UI-32 Activity/sidebar 行为** | Activity 显式；Architecture 侧栏工作区列表（占位）；侧栏不强制收起；点工作区开/聚焦架构 tab；旧全局架构规则删 | UI-30/31 | 两入口；架构侧栏可见；工作区点击；旧规则无残留 |
| **UI-33 Pane/tab/分屏/context menu** | 2 pane、右键移动/关闭分屏/合并容量；关闭自动合；窄窗；空态；active pane | UI-30 | 2 pane 上限；右键分屏；关闭不丢 tab；<900 禁用；空态 |
| **UI-34 退场/测试/验收** | 旧页/旧 nav/conversation/全局 architecture 删除或重定向；tests/README/smoke/testid；F12/主题/批注板 | UI-30..33 | 旧页不渲染；旧 hash 重定向；F12/主题/批注不回归；全量测试 |

- **最小顺序**：UI-30 → UI-31 →（UI-32/33 并行）→ UI-34。
- 无新后端 API；catalog/工作区列表仍 declared/占位；不引入 dock/持久化。
- 文件粒度：状态模型/渲染拆文件，≤300 行；现有代码可复用（tab-model/content/tree），但状态归属改为 ShellState。

## 10. 待用户确认

1. **同 item 全局唯一**（Agent/file 同一身份在左右 pane 不复制；分屏用于不同 view）默认是；若必须同一文件左右对照，P1 开放只读 duplicate。
2. **右键分屏=移动 active tab 到右 pane**（不是复制），关闭分屏合并回左；默认是。
3. **旧 conversation view 不保留**（Agent 详情替代）；默认是。
4. Architecture 侧栏工作区列表 P0 仅 Chorus 占位、不接多工作区；默认是。

## 11. 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-19 | v0.1 | 最小壳首版（task-106） | design-lead |
| 2026-11-19 | v0.2 | task-115：控件状态机/2 分区三视图/workspace-scoped architecture/文件树 context/右键分屏；取代旧全局架构/收起规则 | design-lead |
