# 最小前端壳（task-121 v0.3）：Workspace + 工作区架构 + 双 Region 三视图

> **用途**：按用户最新纠正实现**主区最多 2 个独立 region**：每个 region 有自己的 tabs/activeTab；region 之间**不做全局页签/移动语义**；视图内导航（架构→Agent、Agent→文件）永远开到另一个 region；非上下文入口开到 active region。本文定义状态机（design-lead owner）、精确 wireframe、region/tab/context 规则、文件树跟随 Agent、窄窗/合并、旧规则退场、dev 拆分与验收。**只设计，不写代码**。
> **目标读者**：用户（继续指挥）、Lead（排期/验收）、dev-implementer（UI-35..）、design-lead（状态机 owner）、visual-designer、slow-leader。
> **关联文档**：[`frontend-shell-vscode.md`](frontend-shell-vscode.md)（历史 7 nav，已废）、[`frontend-annotation-triage.md`](frontend-annotation-triage.md)、[`frontend-files-layout-options.md`](frontend-files-layout-options.md)（文件树/预览）、[`frontend-sessions.md`](frontend-sessions.md)（旧会话内容参考）、[`../../../docs/architecture/overview.md`](../../../docs/architecture/overview.md)、[`../../../docs/architecture/multi-workspace.md`](../../../docs/architecture/multi-workspace.md)（P1）、[`../../../src/desktop/renderer/shell/shell.js`](../../../src/desktop/renderer/shell/shell.js)、[`../../../src/desktop/renderer/shell/tab-model.js`](../../../src/desktop/renderer/shell/tab-model.js)、[`../../../src/desktop/renderer/index.html`](../../../src/desktop/renderer/index.html)、[`../../../AGENTS.md`](../../../AGENTS.md)（L6/L12）。
> **状态**：**P0 最小壳 v0.3（2026-11-20，task-121）**；只写 `docs/design/brand/`，不改 src/资产、不 commit；**design-lead 是控件状态机 owner**；用户继续指挥，完成后 dev 实现。

## 0. 一页结论

- **主区最多 2 个独立 region（A/B）**：每个 region 有自己的 tabs/activeTab；**没有全局 tab 栏**，也没有“splitMove/把 tab 移到另一边”的语义。
- **三种视图**：`agent:<agentId>` Agent 详情、`architecture:<workspaceId>` 某工作区 Agent 团队架构、`file:<workspaceId>:<path>` 文件编辑/显示。
- **视图内导航永远跨 region**：
  - 架构节点 → Agent 详情；Agent 详情里的文件引用 → 文件；
  - 只有 A 时：建 B，A 保留；
  - A/B 都在：源 A 内导航 → 目标开在 B；B 当前 tab 退到后台不关闭；源 B→A 同理；
  - 目标 view 已在目标 region → 聚焦；目标 region 满 10 → toast；
  - **非上下文入口**（左栏 Agent/Files、架构侧栏工作区列表）→ **active region**。
- **Activity bar**：Workspace → 左栏 Agent/Files；Architecture → 左栏工作区列表（占位，当前 Chorus），点工作区开/聚焦 `architecture:<ws>`；**不再强制收起左栏**。
- **文件树**：workspace 跟随最近 Agent 详情的 Agent 归属；无 Agent 详情用当前 workspace；切 Agent 刷新树但不关闭 file tabs。
- **右键菜单只有**关闭 / 关闭其他 / 关闭右侧（region 内），没有分屏/移动项。
- **同视图可左右各一份**（per-region 唯一，跨 region 可重复）；架构按 workspace 在 region 内 singleton，不同 workspace 可各自开。
- 窄窗：2 region 有最小宽度；不足时拒绝新建 B/降级/合并；合并不丢 tab；详见 §6.4。
- 旧规则作废：全局 tab、splitMove、全局 `architecture` singleton、Architecture 收 sidebar、Agent 列表 conversation、全局 `file:<path>`、节点自动 split。

## 1. 精确布局

### 1.1 Workspace（单 region）

```text
┌ 48 ┬──────── sidebar 260 ─────────────┬──────────── region A ──────────────────────┐
│    │ [ Agent ] [ Files ]               │ [Agent:Lead ×] [file:Chorus:src/... ×]     │
│ ◉  │                                   │ ┌──────────────────────────────────────┐   │
│ WS │ ⌄ 上层共享 Agent · 全族           │ │ Agent 详情 / 文件 / ...              │   │
│    │   ● Lead / 快 leader     [shared] │ │                                      │   │
│ ◇  │   ○ Slow leader          [shared] │ │                                      │   │
│ AR │ ⌄ 当前工作区 · Chorus             │ │                                      │   │
│    │   ○ Workspace Agent       [ws]    │ │                                      │   │
│    │   ○ Worker 1              [ws]    │ └──────────────────────────────────────┘   │
│    │ [折叠]                            │                                            │
└────┴───────────────────────────────────┴────────────────────────────────────────────┘
```

### 1.2 双 region（视图内导航后）

```text
┌ 48 ┬──── sidebar 260 ────┬──────── region A ─────────┬──────── region B ──────────┐
│    │ [ Agent ] [ Files ]  │ [architecture:Chorus ×]  │ [agent:workspace-agent ×]  │
│ ◉  │                      │ ┌──────────────────────┐ │ ┌────────────────────────┐ │
│ WS │ ⌄ 共享 Agent         │ │ 工作区 Agent 团队架构 │ │ │ Agent 详情             │ │
│    │   Lead               │ │                      │ │ │                        │ │
│ ◇  │ ⌄ 当前工作区         │ │                      │ │ │                        │ │
│ AR │   Workspace Agent    │ └──────────────────────┘ │ └────────────────────────┘ │
└────┴──────────────────────┴──────────────────────────┴────────────────────────────┘
   A 是源 region（保留）；B 是目标 region（新开/聚焦）；B 原 active tab 退后台不关闭
```

- 两个 region 各自一条 tab 条，**互不共享 tabs/activeTab**；没有全局 tab 栏。
- 中间 8px 分隔；每个 region 最小 320px；**视口 ≥900px 才可创建 2 region**（P0 阈值，见 §6.4）。
- Activity bar 48、Workspace sidebar 240–320、可折叠；Architecture sidebar 显示工作区列表。
- 无默认 tab/dashboard/status/说明/装饰。

### 1.3 Architecture（侧栏工作区列表，不强制收起）

```text
┌ 48 ┬──── sidebar 240 ─────┬──────── region A ──────────────────────────────────────┐
│    │ Workspaces            │ [architecture:Chorus ×]                               │
│ ○  │ ● Chorus  [current]   │ ┌────────────────────────────────────────────────────┐ │
│ WS │   （P0 仅占位）       │ │ Agent Architecture · Chorus [declared placeholder] │ │
│ ◉  │                       │ │   Shared: Lead → Slow Leader                       │ │
│ AR │                       │ │   Workspace: Workspace Agent → Worker              │ │
│    │                       │ └────────────────────────────────────────────────────┘ │
└────┴───────────────────────┴────────────────────────────────────────────────────────┘
```

- 点 Architecture 只切侧栏为工作区列表；**不自动开图**；点工作区 → 在 **active region** 打开/聚焦 `architecture:<ws>`。
- 侧栏保持可见；用户可手动折叠；architecture 不再强制收起。
- 架构图是 **该 workspace 的 Agent 团队架构**（shared 作为上下文、workspace 层属于该 ws；declared 占位）；不是全局 family 图。

### 1.4 960 / 空态

- 960：activity 48 + sidebar 220–240 + **2 region（≥900px 允许）**，每区约 320–360px；tab 条横向滚动；无全局横滚；低于 900px 不能建第二区。
- 空 region：显示一行空态；A/B 都空 → 回到单 region。
- 无 tab 的 region 保留 tab 条（空）；B 空时自动折叠（§6.4）。

## 2. 状态机所有权（design-lead owner）

**唯一 owner**：design-lead 定义状态/事件/转换/不变量；dev 实现一个 `ShellState` store（纯 reducer/selector + DOM 渲染）。任何 view 不得维护自己的 `tabs/activeTab/selection/agentContext/region` 副本。

- 允许瞬时状态：滚动、hover、输入草稿、popover 坐标；**不允许** view 本地保存 tab 列表、active id、selection、region、context menu open。
- 统一 `dispatch(action)`；view 只渲染 snapshot；副作用由 shell/controller 处理。
- 共享 selector：`activeTabFor(region)`、`activeRegion(state)`、`regionForView(state, viewId)`、`fileTreeWorkspace(state)`、`agentContext(state)`、`architectureViewFor(state, ws)`。
- P0 无 tab/selection/region 持久化；刷新回单 region 空态。

### 2.1 状态原子

| 字段 | 类型 | 说明 |
|---|---|---|
| `activity` | `'workspace'|'architecture'` | 显式切换；不随 tab 激活自动变 |
| `sidebar.collapsed` | boolean | 手动折叠；architecture 不强制改 |
| `sidebar.tab` | `'agent'|'files'` | 仅 workspace activity 有效 |
| `currentWorkspaceId` | string | P0 Chorus |
| `workspaceList` | `{id,name,current}[]` | Architecture 侧栏占位 |
| `regions` | `{A:Region, B:Region|null}` | A 必存在；B 创建后可为空（空则折叠） |
| `regionCount` | `1|2` | 由 B 存在性派生 |
| `activeRegion` | `'A'|'B'` | 焦点 region；非上下文入口开这里 |
| `selection` | `{agentId?,filePath?,architectureWorkspaceId?}` | 侧栏选中态 |
| `agentContext` | `{agentId,workspaceId}|null` | 最近激活的 Agent 详情 |
| `fileTree.workspaceId` | string | selector：`agentContext?.workspaceId ?? currentWorkspaceId` |
| `contextMenu` | `{open,regionId,tabId,x,y}|null` | 右键菜单状态 |

`Region`：
```ts
type Region = { id:'A'|'B'; tabs: ViewTab[]; activeTabId:string|null };
type ViewTab =
  | { id:'agent:'+string; kind:'agent'; title; agentId; workspaceId:string|null }
  | { id:'architecture:'+string; kind:'architecture'; title; workspaceId:string }
  | { id:'file:'+string+':'+string; kind:'file'; title; workspaceId:string; path:string };
```
- **per-region 唯一**：同一 region 内同 ID 只一个；不同 region 可各自有一个同 ID（用户明确“同视图可左右各一份”）。
- **没有全局 tab identity**；打开查找只在目标 region 内；selectors 不得跨 region 判重。
- `architecture:<ws>` 在每个 region 内 singleton（不同 region 可各一份）；不同 ws 可在同 region 各一个。
- `agent:<id>`、`file:<ws>:<path>` 同 region 唯一；跨 region 可重复。
- ID 生成/解析纯函数；禁止手拼。

### 2.2 不变量

1. 1–2 region；A 必存在；B 只有在视图内导航或用户操作创建时存在；B 空则折叠。
2. 每 region tabs ≤10；每 region activeTabId 属于该 region；有 tabs 时非空。
3. **同 region 内 tab ID 唯一**；跨 region 可重复；`open`/`focus` 只在目标 region 内查找。
4. 所有 view 的 per-region singleton：architecture per ws per region；agent/file per id per region。
5. `activeRegion` 指向存在 region；打开非上下文 view 只在 activeRegion。
6. 视图内导航目标 region 必须是 **source region 的另一 region**；只有 A 时创建 B；源 A 保留。
7. 目标 region 已有目标 view → 激活它，activeRegion=目标 region；不新建/不重复。
8. 目标 region 满 10 → toast；**状态不变**（不创建、不切 activeRegion、不关闭任何 tab）。
9. 目标 region 原 active tab 在新目标 tab 打开后**退为背景 tab，不关闭**。
10. 文件树 workspace 只由 selector 计算，不能由 tree 自己改；agent detail 激活更新 context，file/architecture 激活保持 sticky。
11. 右键菜单只有 close/close-others/close-right；关闭最后 B tab 折叠 B。
12. 无全局 splitMove/移动语义；没有跨 region 移动 tab 的 action。

## 3. Activity bar / sidebar

### 3.1 Activity

| 当前 | 事件 | 结果 |
|---|---|---|
| workspace | select('architecture') | 侧栏工作区列表；**不改 tabs/activeRegion/sidebar.collapsed** |
| architecture | select('workspace') | 侧栏 Agent/Files（sidebar.tab）；**不改 tabs/regions** |
| 任意 | 点当前 | 不变 |

- 点 Architecture 只切侧栏，不打开图；点工作区条目才开/聚焦 architecture（activeRegion）。
- Activity `aria-current` 表示 activity；不强制等于 active tab 类型。
- 键盘 ↑↓/Home/End + Enter/Space。

### 3.2 Sidebar

- Workspace：tabs Agent/Files；`sidebar.tab` 只切列表，不开 tab。
- Architecture：显示 `workspaceList`（P0 只有 Chorus），不显示 Agent/Files tabs。
- `sidebar.collapsed` 用户控制；architecture 不自动收起；窄窗可手动折叠（P0 默认保持）。
- 手动折叠不改 activity/tabs/regions/agentContext。

### 3.3 Workspace 列表（Architecture）

- P0 占位 `[Chorus]`；点击 `workspace.open(wsId)`：
  1. 目标 region = **activeRegion**（非上下文入口）。
  2. 目标 region 内已有 `architecture:<ws>` → 聚焦 tab/region；否则打开（满 10 → toast）。
  3. 不自动创建 B；不自动改 activity。
- 同一 workspace 重复点击只聚焦；不同 workspace 可各自开；B 只有视图内导航创建。
- workspace 不存在/占位缺失 → disabled/empty，不打开假图。

## 4. 三视图、打开与视图内导航

### 4.1 视图

| View | ID | 归属 | 内建导航 |
|---|---|---|---|
| Agent 详情 | `agent:<agentId>` | Agent 的 workspace（shared=null） | Agent 详情 + 该 Agent 的 session 同页；文件引用 → `file:<agentWs>:<path>`（跨 region） |
| 工作区 Agent 团队架构 | `architecture:<workspaceId>` | 指定 workspace | 节点 → `agent:<id>`（跨 region） |
| 文件编辑/显示 | `file:<workspaceId>:<path>` | 打开时 workspace | P0 无进一步导航 |

- P0 无 conversation view；Agent 列表行直接开 `agent:<id>`；该页同时承载 Agent 详情与该 Agent 的 session（同一页，不拆两个 tab）。
- 架构图/文件/Agent 不共享一个全局 tab 栏；它们只出现在各自 region 的 tab 条。

### 4.2 非上下文入口（开 activeRegion）

| 入口 | 行为 |
|---|---|
| 左栏 Agent 行 | open `agent:<id>` in activeRegion（同 region 已开则聚焦；满 10 toast） |
| 左栏 Files 文件 | open `file:<treeWs>:<path>` in activeRegion |
| 架构侧栏工作区 | open `architecture:<ws>` in activeRegion |
| 深链（P0 可选） | 同非上下文规则 |

- 非上下文入口不创建 B、不跨 region；只影响 activeRegion 的 tabs。
- 同 region 已有目标 → 聚焦；不重复。
- 打开后 activeRegion 不变（仍是 activeRegion），activeTab 设为新 tab。

### 4.3 视图内导航（永远跨 region）

**源视图所在 region = source**；target region = 另一个 region。

```text
architecture:Chorus (region A) --节点--> agent:workspace-agent (region B)
agent:workspace-agent (region B) --文件引用--> file:Chorus:src/... (region A)
```

规则：

1. **只有 A**：创建 B；目标开在 B；A 保留原 tab/activeTab；activeRegion=B。
2. **A/B 都在**：
   - 源 A → 目标 B；源 B → 目标 A；
   - 若目标 region 已有目标 view → 激活目标 tab；activeRegion=目标；
   - 否则打开新 tab 到目标 region；**目标 region 原 active tab 退为后台（仍在 tabs 中，不关闭）**；activeRegion=目标。
3. **目标 region 满 10**：toast，**不创建/不切换 activeRegion/不关闭任何 tab**；源保持。
4. 同一 view 已存在于 source region 但不在 target → 仍在 target 打开（跨 region 各一份允许）。
5. 目标 view 已在 target region → 聚焦；不重复。
6. 视图内导航不改变 activity/sidebar（侧栏保持当前 activity）；只动 regions/activeRegion。
7. 目标 region 不存在时创建 B（受宽度约束，§6.4）；创建 B 后 A 原 activeTab 不变。
8. 关闭源 region 的源 tab 不自动关闭目标；目标保持。

### 4.4 打开/激活/关闭

- `tab.activate(region,id)`：activeRegion=region；region.activeTabId=id；同步 selection；kind=agent 时更新 agentContext+file tree；file/architecture 不变 agentContext。
- `tab.close(region,id)`：
  - active 关闭 → 同 region 邻居（右→左），无邻则 activeTabId=null；
  - region B 变空 → 折叠 B（regionCount=1，activeRegion=A）；A 变空但 B 有 tabs → 保留 A 空态，activeRegion 可 B；
  - 关闭 agent 时若它是 agentContext：从仍开着的 agent tabs（两个 region）中选最近/首个更新 context；无 agent tab → null，文件树回 current；
  - 关闭 file/architecture 不影响 agentContext；不关闭其他 region 的 tab。
- 无持久化；刷新回单 region 空态。

## 5. 文件树 context

```text
fileTree.workspaceId = agentContext?.workspaceId ?? currentWorkspaceId
```

- `agentContext` = 最近被激活的 agent tab（任意 region）的 `{agentId,workspaceId}`；active file/architecture 时 sticky。
- shared Agent（workspaceId=null）→ 回退 current；无 Agent → current。
- 切换 Agent 详情 → 刷新树 root；**不关闭已有 file tabs**（file tab 永久绑定打开时 workspace）。
- 树打开文件 → 在 activeRegion 开 `file:<treeWs>:<path>`；同 region 已有聚焦；其他 region 有同 view 也允许在本 region 再开一份。
- 同 path 不同 workspace 是不同 tab；file tab 不因文件树 context 切换被关闭/重绑。
- workspace 不存在/占位 → 树显示“工作区不可用”+重试，不静默 fallback（仅 workspaceId=null 才回退 current）。
- 关闭 Agent 后 context 更新顺序：仍开 Agent tabs → 最近/首个；否则 current。

## 6. Region / tab / 右键 / 窄窗

### 6.1 Region 创建/折叠

- 初始只有 A；B 仅由**视图内导航**创建（非上下文入口永不创建 B）。
- B 创建条件：视口宽度 ≥`TWO_REGION_MIN`（P0 阈值 **900px**）；不足时见 §6.4。
- B 空（用户关闭其所有 tab）→ 自动折叠 B，activeRegion=A；A 扩展。
- A 永不为空而折叠；A 空时显示空态；A/B 都空 → 单 region 空态。
- B 无独立关闭按钮（P0）；关闭其 tabs 即折叠；不提供“移动 tab 到另一 region”。

### 6.2 右键菜单（仅三项）

| 菜单项 | 行为 |
|---|---|
| 关闭 | 关闭该 tab；active 邻居；B 空折叠 |
| 关闭其他 | 同 region 保留目标，移除其他；active=目标 |
| 关闭右侧 | 同 region 移除目标右侧 tabs；active 目标；B 空折叠 |

- 无“在右侧分栏打开/移动/关闭分屏”；没有 splitMove。
- 菜单由 `contextMenu` 全局状态（open/region/tab/coords）；点击外/Escape 关闭；键盘 ↑↓/Enter。
- `关闭右侧` 只影响同一 region 的 tab 顺序，不关闭其他 region。

### 6.3 关闭/焦点边界

- 关闭 active tab → 同 region 邻居；没有则 activeTabId=null。
- B 关闭最后 tab → B 折叠；activeRegion=A；A activeTab 保持。
- A 关闭最后 tab 且 B 有 tabs → A 空；activeRegion 建议 B（避免空焦点）；**不把 B 的 tab 迁到 A**。
- 打开非上下文 view 到 activeRegion，即使 activeRegion 空；满 10 toast。
- 右键菜单打开时 activeRegion 不自动变；操作目标 region 由菜单记录。

### 6.4 窄窗 / 合并

- `TWO_REGION_MIN = 900px`；低于该宽度：
  - **禁止创建 B**：视图内导航若只有 A 且宽度不足 → 在 **source region 当前 tab 之后/末尾**打开目标 tab（作为同 region 导航降级），toast“窗口过窄，未开第二分区”；不伪造跨 region。
  - 已有 2 region 且缩窄到 <900 → 尝试 **merge B→A**：
    - A.tabs + B.tabs ≤10 → B tabs append 到 A（保持顺序），B active tab 成为 A active，B 删除，activeRegion=A；
    - >10 → **不合并、不丢 tabs**；保持 2 region 压缩/横向滚动，显示 inline 提示“窄窗：请关闭部分页签”；不自动关 tab。
  - 宽度恢复 ≥900 不自动重建 B。
- B 空时自动折叠；A 始终存在。
- 960 两 region 可各约 320–360px；tab 条横向滚动；sidebar 可折叠；无页面横滚。
- 单 region 时视图内导航降级同 region；A/B 存在时按 §4.3 跨 region。

## 7. Agent 列表 / 架构内容

### 7.1 Workspace Agent 列表

- 组：`上层共享 Agent · 全族`（shared，workspaceId=null）与 `当前工作区 · <name>`（workspace）。
- 行：declared/unknown 状态点 + 名称 + scope badge；不伪造 running。
- 点击行 → `agent:<id>` 详情开在 **activeRegion**（非上下文入口）；同 region 已开聚焦；满 10 toast。
- ↑↓ 只移动 selection/focus；Enter/Space 打开；侧栏 selection 同步 active agent tab。
- 空/加载/错误组内提示；不造假。
- P0 catalog declared；不消费 `/api/team` 冒充 Agent family。

### 7.2 工作区 Agent 团队架构（`architecture:<workspaceId>`）

- 该 workspace 的 Agent 团队架构（shared 作为上下文；workspace 层属于该 ws）；declared 占位；不是全局 family 图。
- 头部 `Agent Architecture · <workspace>` + source declared；节点/边第一版静态，无实时/消息/编辑。
- 点击节点 → `agent:<id>` 开在**另一 region**（视图内导航；只有 A 时创建 B；B 详情保留 A 架构）；不自动 split 之外的动作；节点点击是跨 region 导航。
- 同一 region 内同一 workspace architecture 只一个；不同 region 可各一份；不同 workspace 可各自开（受 tabs 限制）。
- 侧栏工作区列表点击是**非上下文入口** → activeRegion。
- P0 不显示真实运行状态/消息；数据缺失显示占位/空态。

## 8. 旧规则退场 / 最小内容

> **v0.2（task-115）全局 tabs、splitMove、右键分屏、全局 architecture singleton、Architecture 收起 sidebar 全部作废**；以下表逐项给替代规则。

| 旧规则（task-106/115） | v0.3 新规则 |
|---|---|
| 全局 tab 栏/全局 tab identity | 每个 region 独立 tabs；同 region 唯一，跨 region 可重复 |
| splitMove / “在右侧分栏打开”移动 tab | 无 splitMove；视图内导航自动跨 region；右键仅关闭类 |
| 全局 `architecture` singleton | 每 region 内 per-workspace singleton；跨 region 可各一份 |
| Architecture 强制收起 sidebar | 左栏工作区列表常显；仅手动折叠 |
| 点 Architecture 直接开图 | 只切侧栏；点工作区才开 |
| Agent 列表打开 conversation | 开 `agent:<id>`；无 conversation view |
| `file:<path>` | `file:<workspaceId>:<path>` |
| 节点点击自动 split | 视图内导航跨 region（创建 B/目标 B） |
| activity 随 active tab 自动变 | activity 显式 |
| 旧 7 nav/固定页 | 仅 Workspace/Architecture + 动态 region tabs |

### 8.1 最小内容

- 必须有：activity bar、Workspace sidebar（Agent/Files）、Architecture sidebar（工作区列表）、region A/B tabs、region 空态、右键三项、file tree、agent detail、architecture placeholder。
- **不显示**：旧 7 nav/固定页面、Workspace dashboard、计数/队列/说明/状态块、底部 status、全局 family 图、conversation、默认说明/装饰。

### 8.2 旧 hash / 页面

- `#/workspace` → 新 Workspace 壳（不默认开 view）。
- `#/files|/workspace/files` → Workspace + Files sidebar tab。
- `#/architecture` → 在 activeRegion 打开/聚焦当前 workspace architecture tab。
- `#/sessions|/command` → Workspace + Agent sidebar tab（不自动开详情）。
- `#/decisions|tasks|team|timeline` → Workspace + Agent tab + 一次“旧页面已下线”toast。
- 未知 → `#/workspace`；旧页面不挂载，代码留待 P1；F12/主题/批注板不受影响。

## 9. Dev 拆分与验收

| 任务 | 内容 | 依赖 | 验收 |
|---|---|---|---|
| **UI-35 Region 状态模型** | `ShellState`：A/B region、每 region tabs/active、activeRegion、regionCount；删除全局 tab/splitMove/全局 architecture 状态 | 当前 shell | 单/双 region；per-region 唯一；无全局 tab；状态单测 |
| **UI-36 视图内导航** | 架构→Agent、Agent→文件跨 region；只有 A 建 B；A/B 源→另一 region；B 原 tab 退后台不关闭；目标已开聚焦；满 10 toast；非上下文入口 activeRegion | UI-35 | 三种场景（单 A、A→B、B→A）；目标已开；满 10；非上下文 |
| **UI-37 Activity/sidebar/file tree** | Architecture 侧栏工作区列表（占位）不收起；点工作区 activeRegion 开/聚焦；文件树 agentContext 驱动；file tab workspace 绑定；同视图跨 region 可各一份 | UI-35/36 | 侧栏常显；工作区点击；树跟随；file tabs 不关 |
| **UI-38 右键/关闭/窄窗/合并** | 右键仅关闭/关闭其他/关闭右侧；B 空折叠；窄窗禁建 B/同 region 降级；缩窄 merge 成功/失败；无全局横滚 | UI-35 | 三项菜单；关闭；窄窗；合并；不丢 tabs |
| **UI-39 退场/验收** | 旧全局 tab/splitMove/architecture/collapse/conversation 删除；旧 hash/testid/README/smoke；F12/主题/批注板 | UI-35..38 | 旧规则无残留；重定向；全量测试；截图 |

- **最小顺序**：UI-35 → UI-36 →（UI-37/38 并行）→ UI-39。
- 无新后端 API；catalog/workspace list 占位；不做持久化/dock。
- 文件粒度：state/reducer/selectors/renders 分文件；现有 tab-model/content/tree 可复用但按 region 改造。

## 10. 实施前确认（默认）

1. `TWO_REGION_MIN=900px`，窄窗视图内导航降级为同 region + toast；默认是。
2. 缩窄时 merge B→A，总数 ≤10 才合并；超限保持 2 region + 提示、不丢 tab；默认是。
3. 同视图可左右各一份（per-region singleton，跨 region 可重复）；默认是（用户已明确）。
4. 右键只关闭/关闭其他/关闭右侧；无 split/移动；默认是。

## 11. 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-19 | v0.1 | 最小壳首版（task-106） | design-lead |
| 2026-11-19 | v0.2 | task-115 状态机/2 pane 三视图 | design-lead |
| 2026-11-20 | **v0.3** | **task-121：2 个独立 region（各自 tabs/active）、视图内导航跨 region、非上下文 activeRegion、右键仅关闭、窄窗/合并；删除全局 tab/splitMove 语义** | design-lead |
