# 最小前端壳（task-106）：Workspace + Agent 架构 + 动态页签/分屏

> **用途**：用户最新指令覆盖旧 7 nav/fixed pages——只保留最小可用的前端壳：窄 activity bar 两个全局入口（**工作区 / Agent 架构**）+ 工作区左栏 Agent/文件页签 + 主区动态页签/左右分屏 + 全族 Agent 架构图。本文给精确 wireframe、动态页签规则、Agent 分组、架构图信息层级与第一版最小范围、旧页面退场、dev 拆分/验收；**只设计，不写产品代码**。
> **目标读者**：用户（继续指挥）、Lead（排期/验收）、dev-implementer（UI-25..）、design-lead（设计）、visual-designer（如需小图标）、slow-leader（Agent family 架构输入）。
> **关联文档**：[`frontend-shell-vscode.md`](frontend-shell-vscode.md)（**被本文件取代**：7 nav/多工作区 switcher 退场）、[`frontend-annotation-triage.md`](frontend-annotation-triage.md)（批注协议/映射更新）、[`frontend-files-layout-options.md`](frontend-files-layout-options.md)（Files 树/预览复用）、[`frontend-sessions.md`](frontend-sessions.md)（对话内容参考）、[`../../../docs/architecture/overview.md`](../../../docs/architecture/overview.md)（Chorus/DSH 事实）、[`../../../docs/architecture/multi-workspace.md`](../../../docs/architecture/multi-workspace.md)（工作区架构，P1）、[`../../../src/desktop/renderer/index.html`](../../../src/desktop/renderer/index.html)、[`../../../src/desktop/renderer/app.js`](../../../src/desktop/renderer/app.js)、[`../../../AGENTS.md`](../../../AGENTS.md)（L6/L12）。
> **状态**：**P0 最小壳设计草案（2026-11-19，task-106）**；只写 `docs/design/brand/`，不改 src/资产、不 commit；用户会继续指挥，P0 只做最小闭环。

## 0. 一页结论

- **两个全局入口**：activity bar（48px）只有 **Workspace** 与 **Agent Architecture**。旧的 7 nav、固定页面导航、默认铺开的说明/状态/装饰全部退场。
- **Workspace**：左栏（240–320，可折叠）顶部两个页签 **Agent / Files**；列表只在左栏；点 Agent 开对话页签，点文件开文件页签；主区无默认页。
- **Agent Architecture**：全族架构图占主区整页；左栏默认收起（不重复做架构列表）；图是 **整个 Chorus family 的层次/协议/触发/通信管道/工作区归属**，不是当前工作区团队；点节点开 Agent 详情页签（自动右侧分屏）。
- **主区**：浏览器式动态页签（点开才生成）+ 左右两分屏；没有默认 tab、没有固定 dashboard、没有默认说明/状态条；空态只给一行“从左侧选择”。
- **P0 不做**：多工作区切换/注册表（当前仅常驻 Chorus）、旧 7 个固定页面、activity bar 之外的第三层导航、底部 panel/状态栏、自由停靠、tab 持久化、实时 Agent 状态/消息流。
- 数据诚实：Agent family/架构图第一版用 **声明式 catalog**（`declared`，不是 live）；没有 API 的字段显示“未知/未接入”，不伪造运行状态或消息。

## 1. Shell 结构（精确 wireframe）

### 1.1 1280×800 Workspace（默认）

```text
┌ 48 ┬──────────── sidebar 260 ─────────────┬──────────── main ──────────────────────┐
│    │ [ Agent ] [ Files ]                  │ [ Agent:Lead ×] [ file:src/... ×]  [⫿] │
│ ◉  │                                      │ ┌───────────────┬────────────────────┐ │
│ WS │ ⌄ 上层共享 Agent · 全族              │ │ conversation  │ file preview       │ │
│    │   ● Lead / 快 leader      [shared]   │ │ (Agent:Lead)  │                    │ │
│ ◇  │   ○ Slow leader           [shared]   │ │               │                    │ │
│ AR │                                      │ │               │                    │ │
│    │ ⌄ 当前工作区 · Chorus                │ └───────────────┴────────────────────┘ │
│    │   ○ Workspace Agent      [ws]        │                                        │
│    │   ○ Worker 1              [ws]       │                                        │
│    │                                      │                                        │
│    │ [折叠侧栏]                           │                                        │
└────┴──────────────────────────────────────┴────────────────────────────────────────┘
   ↑ activity bar：两个全局入口；Workspace 激活
```

- **Activity bar（48px，固定）**：垂直两个图标按钮：`Workspace`、`Agent Architecture`；图标+tooltip/`aria-label`；无文字导航、无 badge 装饰（P1 可加数量 badge，P0 不加）。底部可留空白，不放状态。
- **Workspace sidebar（260px，240–320，可折叠）**：
  - 顶部两个页签 `Agent` / `Files`（`role=tablist`，切换只切换左栏内容，不新建主区页签）。
  - Agent 页签：两个分组——“上层共享 Agent · 全族”和“当前工作区 · `<workspace>`”；组内行 = 状态点 + Agent 名 + scope badge，不写长描述/卡片。
  - Files 页签：文件树（复用现有树；根/展开/选中/键盘），不放主区。
  - 侧栏可折叠为 0/窄条；折叠按钮保留；**默认展开**（用户要工作区列表），但没有任何默认主区页面。
- **Main**：顶部动态 tab 条（高度约 34px）；可左右分屏（两个 pane）；pane 内是对话/详情/文件/架构图。无默认页；无 tab 时显示一行空态（§6）。
- **无全局状态栏/footer 装饰**：连接错误/重载只以 inline banner/toast 出现，不长期占底部。

### 1.2 Agent Architecture（主区整页，左栏收起）

```text
┌ 48 ┬────────────────────────── main（sidebar collapsed）───────────────────────────┐
│    │ Agent Architecture   [family · declared]   [Fit] [100%]        [×]            │
│ ○  │ ┌──────────────────────────────────────────────────────────────────────────┐ │
│ WS │ │  User                                                                    │ │
│    │ │    │ command/trigger                                                    │ │
│ ◉  │ │  ┌─ Shared layer ─────────────────────────────────────────────────────┐  │ │
│ AR │ │  │  Lead / Fast Coordinator ──review request──▶ Slow Leader           │  │ │
│    │ │  │        │ delegate/task                     │ review/response       │  │ │
│    │ │  └────────┼───────────────────────────────────┼───────────────────────┘  │ │
│    │ │  ┌─ Workspace layer ─────────────────────────┼───────────────────────┐  │ │
│    │ │  │  Workspace Agent · Chorus ◀───────────────┘                       │  │ │
│    │ │  │        │ spawn/assign                                         │  │ │
│    │ │  │        ▼                                                       │  │ │
│    │ │  │  Worker(s) ──result/evidence──▶ Lead                              │  │ │
│    │ │  └──────────────────────────────────────────────────────────────────┘  │ │
│    │ │  legend: — command  --- review/decision  ·· data/workspace             │ │
│    │ └──────────────────────────────────────────────────────────────────────────┘ │
└────┴──────────────────────────────────────────────────────────────────────────────┘
```

- Activity bar `Agent Architecture` 激活；左栏宽度 0（可点“展开侧栏”临时显示图例，P1；P0 图例在主区页头/底部）。
- 架构图是 **singleton 页签**；占满主区；可缩放/拖动/适配视图（P0 固定布局 + Fit/100% 即可，不要求自由拖拽）。
- 点节点 → 在**右侧分屏**打开 `Agent detail` 页签；图保留左侧；点空白/关闭详情回到单页。
- 页头只保留：标题、source badge（`declared`）、Fit/缩放、关闭；不铺说明段落/状态卡。

### 1.3 960×640（窄窗）

- Activity bar 48；Workspace sidebar 可自动折叠（≤960 默认折叠，顶部按钮展开为 240 覆盖/推入）；main 最小可用。
- 主区分屏在 `<900px` 时只允许单 pane；分屏按钮 disabled；tab 条横向滚动。
- Architecture 图按宽度缩放，Fit 默认；节点详情不强制分屏，可覆盖/单 pane 打开（宽度不足时降级为单 pane）。
- 不出现页面横滚；无 status/footer 占空间。

### 1.4 空态

- Workspace 无 tab：主区中心一行 `从左侧选择 Agent 或文件`；不放说明卡/快捷键大全/状态卡。
- 左栏加载/空/错误：列表内 skeleton/一行提示/重试，不占主区。
- Architecture 无数据：主区 `Agent family 目录未接入` + source 说明；不画假节点。

## 2. Activity bar、Workspace 模式与侧栏

### 2.1 Activity bar

| 入口 | 激活 | 行为 |
|---|---|---|
| Workspace | 当前 active tab 是 workspace item 或无 tab | 显示侧栏；恢复上次 Workspace tab（无则空态）；不打开默认页 |
| Agent Architecture | 当前 active tab 是 `architecture` | 打开/聚焦 singleton 架构页；侧栏收起；active tab 优先 |

- 只有两个入口，**不再有 7 nav**、不再有 Decisions/Tasks/Team/Timeline/Sessions 固定页。
- 键盘：Tab 到 activity bar，↑/↓ 切换，Enter 激活；`aria-current`/`aria-label`。
- 图标：P0 用现有 `layout-panel-left`/`command`/`share` 等占位也可，visual 如需 2 个小图标另开 P0-F；不阻塞。

### 2.2 Workspace 侧栏页签

- `Agent`（默认）与 `Files` 两个 tab；`role=tablist`，左右方向键切换，内容仅在左栏替换。
- 切换页签**不**自动开主区页签；主区仍保留现有 tabs。
- 侧栏宽度 240–320，折叠状态 P0 不持久化（刷新回默认展开；P1 再记忆）。
- 不把 Agent 列表或文件树放进主区；主区只承载打开后的页。

### 2.3 最小内容清单（Workspace）

- 必须有：activity bar、侧栏两个 tab、Agent 分组列表、Files 树、主区 tab 条/分屏/空态。
- **不显示**：旧 Workspace Overview 计数卡/待决策 banner/团队卡/队列 banner/说明文字；旧 7 nav；固定页头/说明块；默认展开的“状态/统计/装饰”区域；底部 status bar。
- 连接/加载/错误只在当前列表或当前 tab 内提示，不做全局常驻状态。

## 3. Workspace Agent 列表（分组与工作区归属）

### 3.1 分组

```text
⌄ 上层共享 Agent · 全族
    ● Lead / Fast Coordinator        [shared]
    ○ Slow Leader                    [shared]
⌄ 当前工作区 · Chorus
    ○ Workspace Agent                [ws: Chorus]
    ○ Worker 1                       [ws: Chorus]
```

- **上层共享 Agent**：scope=`shared`，不绑定 workspace；所有工作区可见；badge `shared/全族`；分组标题带“全族”。
- **当前工作区 Agent**：scope=`workspace`，带当前 workspace 归属（名称/badge）；只显示当前工作区相关；badge `ws:<name>`；不能把共享 Agent 硬塞进该组。
- 组可折叠（P0 默认展开；折叠状态不持久化）；组头不写解释段落。
- 行：状态点（`declared/unknown/offline` 等，P0 默认 `declared` 灰点，不伪造“运行中”绿点）+ 名称 + 可选角色短标签；点击打开 `conversation:<id>`；行尾小“详情”按钮/双击打开 `agent:<id>`（P0 可仅点击开详情，P1 再加）。
- 空组：`暂无共享 Agent` / `当前工作区暂无 Agent`；不给假行。
- 数据契约（P0）：
  - 声明式 catalog：`{id,name,scope:'shared'|'workspace',layer,role,workspaceId?,status:'declared'|'unknown',source}`；
  - shared 项 `workspaceId:null`；workspace 项 `workspaceId=当前`；catalog 缺失 → 空态；
  - **不把 `/api/team` 开发团队 roster 冒充 Agent family**（两者语义不同）；P1 再接 Agent 注册表/运行态 API。
  - 不显示未提供的 status/描述；不合成“在线”状态。

## 4. Files 侧栏与主区

- Files 页签复用现有树（懒加载、展开/折叠、选中、键盘、错误/截断）；点击文件 → `file:<workspace-relative path>` 页签（已开则聚焦）。
- 文件页签内复用现有只读预览/源码/搜索等能力；不把文件树放主区。
- Files 与 Agent 共用主区 tab 条；互不覆盖。
- 旧 Files 顶级页/模式条/固定导航退场（§7）。

## 5. 动态页签与左右分屏规则

### 5.1 页签类型与 singleton

| 类型 | ID | singleton | 打开方式 |
|---|---|---|---|
| Agent 架构图 | `architecture` | **全局 singleton** | activity bar Agent Architecture；节点点击不新开图 |
| 对话 | `conversation:<agentId>` | 每 Agent 一个（同 Agent 聚焦已有） | Agent 行点击 |
| Agent 详情 | `agent:<agentId>` | 每 Agent 一个 | Agent 行“详情”/架构节点点击 |
| 文件 | `file:<path>` | 每个 path 一个（同文件聚焦） | Files 点文件/深链 |
| （未来） | — | — | P1 再加 task/decision 等 |

- **点开才生成**：启动/切换 Activity bar 不自动开任何 tab；空态只显示提示。
- **重复打开**：同 ID 已在任一 pane 中存在 → 聚焦到该 pane/tab，不重复创建。
- 每个 pane 同一 ID 最多 1 个；**不同 pane 可各自有同 ID**（只读分屏查看，如左边对话/右边文件；P0 允许，不强制唯一）。
- 上限：每个 pane ≤ 10 tabs；超过时新开被拒绝并 toast“先关闭页签”，不静默淘汰。
- 页签条：浏览器式横向滚动；active 下划线；关闭按钮；中键关闭；`role=tablist/tab`；键盘 ←/→/Home/End、Enter/Space。
- 关闭：关闭 active 后激活相邻；关闭最后一个 tab → 空态，不自动开别的页。
- **无持久化**：P0 刷新/重启清空 tabs；不存 tab 状态；P1 再记忆。
- **无默认/固定 tab**：不存在 dashboard/home tab；Workspace 本身不是 tab。

### 5.2 左右分屏

- 最多 2 个 pane（左/右），每个 pane 独立 tab 条。
- 分屏方式：主区右上 `⫿` 按钮“右侧分屏”→ 创建空右 pane（或把当前 active tab 复制到右 pane；P0 推荐**先创建空右 pane**，用户在右 pane 点左侧列表/架构节点打开；不复制）。
- 新开 item 进入**当前 active pane**；若右 pane 存在但为空，左栏点击可默认开在右 pane（需要明确规则：P0 以 active pane 为准；点击左栏 item 进入 active pane；切 active pane 点 tab 条）。
- 同 item 可在两个 pane 各开一个只读实例；关闭一个不影响另一个；P0 不做同步滚动/编辑。
- 关闭右 pane 最后一个 tab → 右 pane 折叠，左 pane 扩展；关闭左 pane 不允许（至少 1 pane）。
- Architecture 页签：默认占满主区；若已分屏，架构在左 pane，节点点击在右 pane 开 `agent:<id>` 详情；架构图不可克隆到两个 pane（singleton）；`Fit` 在左 pane 生效。
- 分屏宽度：每 pane 最小 420px；<900px 总宽禁止分屏（按钮 disabled）。
- 关闭/切换 tab 不改变左右顺序；架构 active 时侧栏收起；点 workspace tab 恢复侧栏。

### 5.3 交互细节

- Activity bar Workspace 点击：若当前 active tab 是 architecture，切到最近 workspace tab（无则空态）；侧栏展开。
- Activity bar Architecture 点击：若 `architecture` 已开 → 聚焦；否则在当前 active pane 新开；侧栏收起。
- 架构节点点击：若 `agent:<id>` 已开 → 聚焦；否则在**非架构 pane**（无则自动右分屏）开详情；不替换架构图。
- 深链（P0 可选）：`#/architecture`、`#/workspace`、`#/files?path=` 映射到 tab；旧 hash 兼容见 §7；P0 以 UI 点击为主，深链后补不阻塞。
- 键盘：F12 保留 devtools；不绑 `Ctrl+W`（关闭窗口）；P0 只用 tab 内键盘 + activity bar 键盘，不做全局单键快捷键。

## 6. Agent 架构图页（全族 family 图）

### 6.1 定位

- 展示 **整个 Chorus Agent family**：层次（family/shared/workspace/run）、协议、触发、通信管道、工作区归属；**不是当前工作区团队列表**，不是某次会话的调用图。
- 页面 singleton；主区整页；左栏收起；点节点开详情，不离开架构页。
- 数据诚实：P0 用 **声明式 catalog**（`source=declared`），节点/边标注来源；没有实时状态不显示绿点/进度；未知字段显示 `未知` 或省略；不编造不存在的工作区/Agent/消息。

### 6.2 信息层级

```text
Layer 0  Family / Chorus（全族根）
Layer 1  Shared Agents（跨工作区共享）
           Lead / Fast Coordinator
           Slow Leader
Layer 2  Workspace Agents（工作区绑定）
           Workspace Agent（当前/可选工作区）
           Worker(s)
Layer 3  Runtime / Session（可选 P1；P0 可只留“run/session”占位）
External  User（触发者）
```

- **节点**：`id/name/layer/scope(shared|workspace|runtime)/role/workspaceId?/status(declared|unknown)/source`；卡片只显示名称、role 短标签、scope/workspace badge；不写长描述。
- **层**：自上而下；层标题只做分区，不做大段说明。
- **边类型（P0 最小集）**：
  - `command`（User → Lead；触发）
  - `delegate`（Lead → Workspace Agent/Worker）
  - `review`（Lead ↔ Slow Leader：请求/返回）
  - `result`（Worker → Lead；结果/证据）
  - `decision`（Lead ↔ User：决策请求/拍板；P1 可细化）
  - `scope`（Workspace → Workspace Agent/Worker；工作区归属）
  - `data`（Workspace Agent ↔ Workspace data/daemon；管道；P1 可细化）
- **触发**：User message、task assignment、queue、decision resolution、review request；P0 只在边 label/tooltip 显示，不做实时动画。
- **通信管道**：用户→Lead→(slow review)→worker→result；decision 回传；workspace data 读写边界；P0 用边表示，不画消息内容。
- **工作区 filter**：页头 `Current workspace: Chorus`（P0 仅当前）+ “全族”开关；选中当前时高亮 workspace 层当前节点/相关边；shared 层始终显示；P1 多工作区列表/过滤。

### 6.3 节点/边细节

- 点击节点：右侧打开 `agent:<id>` 详情（name/layer/scope/workspace/role/status/source + 入/出边清单；无实时状态不展示假状态）；详情内容最小，不做长文。
- 点击边（P1）：显示协议/触发/方向/来源；P0 仅 tooltip + legend。
- 图例：`— command/delegate —▶`、`--- review/decision ◀▶`、`·· scope/data`；P0 页脚一行，不铺大段说明。
- 视图：Fit/100%/缩放；P0 固定分层布局，节点不可自由拖动（P1 可拖）；无自动布局算法依赖。
- 空/未知：catalog 缺失/解析失败 → 主区空态“Agent family 目录未接入”；部分节点缺字段 → 显示“未知”，不补造。

### 6.4 第一版最小范围（P0）

- 6–8 个节点：User、Family/Chorus、Lead、Slow Leader、Workspace Agent、Worker（可加 Runtime 占位）。
- 8–10 条边：command/delegate/review/result/decision/scope。
- 静态声明式 catalog；固定布局；Fit；节点点击 → 详情 tab；当前 workspace 高亮。
- **不做**：实时 Agent 状态/心跳、消息流/日志、按 run/会话展开、自动发现 Agent、编辑/拖拽/持久化、跨工作区聚合、protocol 编辑。
- 数据来源：P0 由前端声明式 catalog（可放 `src/.../family-catalog` 或 dev 选的静态常量）；design 只定义字段/层级；**没有后端 API 也不伪造**；P1 再接 Agent registry/status。
- 图第一版不是当前工作区团队；当前工作区只作为 workspace 层实例/高亮。

## 7. 旧页面退场与临时兼容

### 7.1 退场矩阵

| 旧页面/路由 | P0 处理 |
|---|---|
| 旧 7 nav（Workspace/Files/Decisions/Tasks/Sessions/Team/Timeline） | **删除 DOM/固定导航**；activity bar 只有 Workspace/Architecture |
| `#/workspace` | 新 Workspace 壳（侧栏+动态 tabs）；默认 |
| `#/files`、`#/workspace/files` | 重定向到 Workspace，Files 页签 active（不自动开文件） |
| `#/sessions`、`#/command` | 重定向 Workspace，Agent 页签 active（无自动对话；不伪造旧 session） |
| `#/decisions`、`#/tasks`、`#/team`、`#/timeline` | 重定向 `#/workspace`，显示一次非阻塞“旧页面已下线（P1 重新接入）”提示；不渲染旧页面 |
| `#/architecture` | 新架构图页（singleton） |
| 未知 hash | `#/workspace`，不白屏 |
| 旧页面代码/DOM | P0 不再挂载；源码可留待 P1 清理/重新接入，不删数据/API |

- **是否保留临时兼容**：只保留上述 **hash 重定向**，不保留旧 UI；旧页面不作为 fallback 显示。
- 旧 Workspace Overview 的计数卡/待决策/团队/队列/说明/status 不进入新 Shell；P1 若需要，作为动态 tab 或架构详情重新接入，不回到固定页。
- 旧 tests/README/smoke 中 7 nav/固定页断言由 UI-29 同轮更新；旧数据 API 不动。
- F12/主题/批注板不受影响：不覆盖 token、不改 devtools；批注锚点/testid 由 UI-29 更新，不静默删除。

## 8. 状态与边界（最小）

| 区域 | 状态 |
|---|---|
| Workspace 左栏 Agent | loading/empty/error/declared/unknown；不显示假 running |
| Files 树 | loading/empty/error/truncated；复用现有 |
| 主区无 tab | 单行空态 |
| Tab | active/loading/error/close/overflow；文件/详情错误在 tab 内 |
| Split | single/split/right-empty/关闭折叠 |
| Architecture | declared/empty/unknown/error/zoom；当前 workspace 高亮 |
| Activity bar | 2 项，active/focus/disabled（分屏不适用） |

- 不显示：旧页面、固定 dashboard、默认展开说明/状态/队列/计数/装饰、底部 status、图内假状态/进度/日志。
- 错误：列表内重试；tab 内错误；架构空态；不白屏、不伪造成功。

## 9. Dev 拆分与验收

| 任务 | 内容 | 依赖 | 验收 |
|---|---|---|---|
| **UI-25 Shell 骨架** | activity bar 两个入口、Workspace/Architecture 切换、侧栏折叠、主区空态；旧 7 nav 删除 | 现有 shell/router | 1280/960 截图；只有 2 入口；无旧 nav；空态；F12 正常 |
| **UI-26 Workspace 列表** | Agent/Files 侧栏页签；Agent 分组（shared/workspace）；Files 树复用；行点击开 tab 钩子 | UI-25、现有 team/files 数据 | shared 不绑 workspace；当前组 badge；空/错误；键盘 |
| **UI-27 动态 tabs + 分屏** | tab manager（singleton/按 item/上限/关闭/聚焦）；左右 pane；架构节点自动右开详情；不持久化 | UI-25/26 | 打开/重复聚焦/关闭/空态；分屏/折叠；960 单 pane |
| **UI-28 Agent 架构图** | 声明式 family catalog；分层/边/触发/管道/workspace 高亮；Fit/缩放；节点详情 tab | UI-25/27、catalog | 节点/边符合 §6；点节点开详情；无假状态；空态 |
| **UI-29 旧页面退场/验收** | 旧 nav/固定页移除；旧 hash 重定向；smoke/README/测试更新；testid/批注锚点；无默认装饰 | UI-25..28 | 旧路由重定向；旧页不渲染；7 nav 断言删除；F12/主题/批注不回归；全量测试 |

- **最小顺序**：UI-25 →（UI-26/UI-27 并行）→ UI-28 → UI-29。
- 无新后端 API；P0 catalog 静态声明；P1 再接 Agent registry/status/multi-workspace（task-81）。
- 文件粒度、无新依赖、无 dock/panel 状态机；旧页面代码可留，但不挂载。

## 10. 待确认（用户/Lead）

1. **Agent family catalog**：P0 用设计/前端静态声明 catalog（`declared`）可以吗？默认是；不接真实 Agent 注册表（P1）。
2. **分屏语义**：P0 允许同一只读 item 左右各开一份（对话/文件），架构图不可克隆；可以吗？默认是。
3. **旧页面**：P0 仅 hash 重定向、不保留旧 UI；旧代码留待 P1 清理/重接；可以吗？默认是。
4. **架构节点点击**：自动右侧分屏开 Agent 详情（图保留左）；窄窗降级单 pane；默认是。

## 11. 取代关系与变更记录

- **取代**：本文件取代 [`frontend-shell-vscode.md`](frontend-shell-vscode.md) 的 7 nav/多工作区 switcher/Workspace+Files 顶级方案；旧文件仅作历史参考，不再作为实现依据。
- **批注**：批注 triage 的 #1 Files 导航/#2 根节点/#3 工作区列表映射按本文件更新；多工作区/注册表退 P1（task-81）。
- **UI 任务**：旧 UI-21..24 冻结/作废，以 UI-25..29 为准。
- 变更记录：2026-11-19 v0.1 首版（最小壳、动态 tabs/分屏、Agent family 图、旧页退场、UI-25..29）。
