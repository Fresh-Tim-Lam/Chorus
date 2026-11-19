# VS Code 风格 Shell + Files 顶级导航 + 多工作区（P0 设计）

> **用途**：承接用户最新拍板——**Files 与 Workspace 同级导航**、VS Code 风格 Shell、**多工作区切换**（不是单 label）。本文定义 P0 顶级导航/Shell 取舍、Files 升级、workspace 切换器与 daemon 重启语义、布局/迁移/验收；**先设计，不写产品代码**。
> **目标读者**：用户/Lead（拍板）、dev-implementer（UI-21..）、slow-leader（task-81 架构对齐）、design-lead（评审）、visual-designer（如需小图标）。
> **关联文档**：[`frontend-system.md`](frontend-system.md)（§2 IA/§6 布局/§8 任务）、[`frontend-inventory.md`](frontend-inventory.md)（UI-21.. 组件）、[`frontend-files-layout-options.md`](frontend-files-layout-options.md)（Files A-lite，task-75）、[`frontend-sessions.md`](frontend-sessions.md)（Sessions，task-77）、[`../../../docs/architecture/multi-workspace.md`](../../../docs/architecture/multi-workspace.md)（task-81 架构，若已产出）、[`../../../src/desktop/README.md`](../../../src/desktop/README.md)（当前单 workspace daemon 事实）、[`../../../src/desktop/daemon/daemon-session.ts`](../../../src/desktop/daemon/daemon-session.ts)（启动/watchdog）、[`../../../src/desktop/renderer/index.html`](../../../src/desktop/renderer/index.html)（当前 6 nav）、[`../../../src/desktop/renderer/app.js`](../../../src/desktop/renderer/app.js)（hash 路由）、[`../../../AGENTS.md`](../../../AGENTS.md)（L6/L12）。
> **状态**：**P0 设计草案（2026-11-19，task-80）**；只写 `docs/design/brand/`，不改 src/资产，不 commit；**与 task-81 架构并行，架构结论可能收紧切换语义**。
> **已被取代（2026-11-19，task-106）**：用户最新指令改为**最小壳**（activity bar 两个全局入口：Workspace / Agent Architecture；动态 tabs/分屏；旧 7 nav、Files 顶级、多工作区 switcher 退场）。本文仅保留为历史/多工作区架构参考，**不再作为实现依据**；以 [`frontend-minimal-shell.md`](frontend-minimal-shell.md) 为准。

## 0. 一页结论

**P0 推荐：7 nav（不做 activity bar）+ VS Code 风格内容 shell + 显式 workspace 切换（daemon 重启）。**

- **7 nav**：Workspace、Files、Decisions、Tasks、Sessions、Team、Timeline；**Files 与 Workspace 同级**；Sessions 保持第 5 项。旧 `#/workspace/files` → `#/files`；`#/command` → `#/sessions`；路由/深链保持 hash。
- **Shell**：保留现有侧栏 + topbar；侧栏 7 项；Files 全高 Explorer + editor tabs/breadcrumb/history/preview（复用 task-75）；Workspace 变回 Overview 仪表盘；**status bar P0**，**bottom panel P1**；**不做** activity bar（P1）、不做面板停靠/浮动/多窗口。
- **多工作区**：topbar/侧栏 workspace switcher（当前项 + 最近列表 + 添加）；切换是**显式生命周期操作**：P0 **停止当前 daemon → 启动目标 workspace 的 daemon → reload/reconnect**；有运行中/排队 runtime 任务时**阻止切换**（不丢任务）；切换失败保留当前 workspace，不显示目标 workspace 的假数据；**不伪造即时切换**。
- **P0 添加/移除**：推荐 **做添加（原生目录选择 + 校验），不做移除（P1）**；添加只为最近列表/切换服务，不立即切换；移除只移除注册、不删文件。
- **Workspace Overview 保留**：计数卡、待决策、团队、任务、最近事件/队列、Sessions 快捷；**移除 Files 模式条/文件树**；Files 负责文件工作台。
- **layout**：`chorus.layout.v1` 仅 additive 增 `activeWorkspaceId`；切换时清空 Files tabs/history、Sessions 选中；P0 不把 per-workspace tabs 持久化（P1 再 namespaced）。
- **F12/批注板/主题**：不绑定 F12、不改 token/主题；批注板现有 testid/锚点保留；7 nav 引起 smoke/README/测试更新由 UI-21 同轮完成。

## 1. 顶级导航：7 nav vs activity bar

### 1.1 方案 A — 7 nav（P0 推荐）

```text
┌ 侧栏 264 ─────────┐┌ topbar：Workspace switcher | 标题 | [侧栏][重置] ┐
│ Chorus 品牌        │├ 主内容（当前屏幕，full height）─────────────────┤
│ ⌄ chorus (workspace)││ Files：Explorer | tabs/breadcrumb | editor      │
│ [Workspace]        ││ Workspace：Overview 仪表盘                      │
│ [Files]            ││ Sessions：列表/主流程/context                    │
│ [Decisions]        ││ ...                                             │
│ [Tasks]            ││                                                 │
│ [Sessions] (5)     ││                                                 │
│ [Team]             ││                                                 │
│ [Timeline]         ││                                                 │
│ status: localhost  │└─────────────────────────────────────────────────┘
└────────────────────┘
```

- 顺序（P0 建议）：1 Workspace、2 Files、3 Decisions、4 Tasks、**5 Sessions**、6 Team、7 Timeline。
  - 保持 Sessions 第 5 项；Files 插在 Workspace 后；Team/Tasks 相对序按 7 项重排（Sessions 5 是硬约束，Team 移到 6）。
- 现有侧栏宽度/折叠/键盘不变；7 项在 1280/960 均能放下（每项 36–40px）；不新增 activity rail。
- 优点：改动小、可发现性高、现有布局/测试迁移少；不引入 activity bar 的“当前视图/多面板”状态。
- 缺点：不如 VS Code 的 activity bar 紧凑；导航项随未来增长可能拥挤（P1 再评估）。

### 1.2 方案 B — activity bar + nav（P1/备选）

```text
┌ activity 48 ┐┌ nav 220 ─┐┌ 主内容（tabs/breadcrumb/editor/panel）───┐
│ W  F  S  D  ││ Explorer  ││                                          │
│ T  M  ◷     ││ 文件树     ││                                          │
└─────────────┘└───────────┘└──────────────────────────────────────────┘
```

- activity bar 放 7 个 section 图标（Workspace/Files/Sessions/Decisions/Tasks/Team/Timeline）+ 顶部 workspace switcher；nav 区随 section 变化（Files 显示 Explorer，其他显示各自导航）。
- 优点：最接近 VS Code；未来可加 Search/Source Control 等图标。
- 缺点：多一条竖栏，960 更挤；需要 section→nav 映射/折叠/键盘模型；导航语义重复（activity + nav）或需要重构现有 nav；P0 维护成本高。
- **P0 不做**；若用户坚持 activity bar，建议 P1 再切，P0 仍保留 7 nav 作为降级/默认。

### 1.3 7 nav 的路由/兼容

| 路由 | 行为 |
|---|---|
| `#/workspace` | Workspace Overview（仪表盘） |
| `#/files` | Files 顶级工作台（Explorer+tabs+breadcrumb+editor） |
| `#/files?path=<url-encoded>` | 打开指定 workspace-relative 文件（deep link；非法路径→Files 错误态） |
| `#/workspace/files` | **redirect** 到 `#/files`（旧 Files 子模式） |
| `#/sessions` | Sessions（Sessions 第 5） |
| `#/command` | **redirect** 到 `#/sessions`（task-77 兼容） |
| `#/decisions`、`#/tasks`、`#/team`、`#/timeline` | 不变 |
| 未知 hash | 回 `#/workspace`，不白屏 |

- `Files` nav：`data-nav="files"`、`data-testid="nav-files"`；Workspace `data-nav="workspace"` 不变；Sessions 仍 `data-nav="sessions"`。
- 旧的 `files-mode-switch`/Workspace 内 Files chip 删除；旧 `#/workspace/files` 深链重定向；旧 `data-testid`（`files-mode-*`）由 UI-21 同轮迁移，不保留假模式条。
- 7 nav 的 smoke/README/导航断言同轮更新（UI-21）；不破坏 F12、hash 深链。

## 2. VS Code 风格 Shell（P0 取舍）

### 2.1 P0 包含

| 区域 | P0 | 说明 |
|---|---|---|
| 侧栏 7 nav | ✅ | 现有侧栏 + 7 项；宽度/折叠/键盘沿用 UI-7 |
| topbar workspace switcher | ✅ | 当前 workspace + 最近列表 + 添加；替换单 label |
| Files Explorer | ✅ | Files 内左栏（task-75 A-lite；200–320/可折叠） |
| Editor tabs + breadcrumb + history | ✅ | Files 内复用 task-75；不在全局做 tabs |
| 文件预览/源码切换 | ✅ | Files 内 task-75；P0 只读 |
| Status bar | ✅ | 现有 footer 升级：当前 workspace、daemon 状态、当前 screen、queue（只读） |
| Bottom panel | ❌ P1 | 没有稳定 output/problems 内容；P0 不做停靠/panel 组 |
| Activity bar | ❌ P1 | 见 §1.2 |
| 面板停靠/浮动/多窗口 | ❌ P2 | 不在 P0；避免不可维护的 dock 状态机 |
| 命令面板/快速打开 | ❌ P1 | 不在 P0 |

### 2.2 Shell 结构

```text
.app-shell
├─ .sidebar（7 nav + workspace switcher? P0 放 topbar 左侧，侧栏只显示当前 workspace 行）
├─ .app-main
│  ├─ .topbar（workspace switcher / screen title / sidebar toggle / layout reset）
│  ├─ .screen-host（Workspace Overview | Files | Sessions | ...）
│  └─ .status-bar（workspace · daemon · queue · 当前屏幕）
└─ .sidebar-resizer
```

- **workspace switcher 位置**：P0 放 **topbar 左侧**（替换/包裹现有 workspace label）或侧栏 workspace 行；二选一，推荐 topbar，避免侧栏 nav 高度；侧栏仍可显示当前 workspace 短名。
- 不新增全局 tabs/editor；Files/Sessions 自己管理内容区；status bar 固定底部，高度 ≤24px。
- 主题/批注板：不改 token、不改 `data-testid`/锚点；新增 nav/testid 不覆盖批注板选择器；F12 仍由壳层处理。

### 2.3 1280/960

- 1280×800：侧栏 264 + 主内容；Files 全高；status bar 24；switcher 下拉宽 320。
- 960×640：侧栏可折叠（现有）；7 nav 标签仍显示，必要时侧栏 200；Files Explorer 200 或折叠；workspace dropdown 仍可用；无页面横滚。
- 切换确认 modal 在 960 下宽度 ≤480，不遮 composer；F12 不触发。

## 3. 多工作区（P0）

> **架构依赖**：task-81 决定注册表/daemon 策略；本节只定 UI 契约与 P0 切换语义。**不得假设**可在一个 daemon 内即时切换；若 task-81 判定单 daemon 不可多 context，则 P0 走“重启 daemon”路径；若连重启也不可行，则 P0 switcher 只读/禁用，切换降 P1。

### 3.1 注册表与最近列表（UI 契约）

- 数据来源：task-81 的全局 workspace registry（app config；不是每个 workspace 的 `.chorus`）；UI 只消费 `id/name/rootDisplay/lastOpenedAt/status`；**不在 renderer 里持久化 registry**，不把绝对路径发给 agent。
- 当前项：名称 + 状态点 + 可选根 basename；点击打开下拉：
  - 最近工作区列表（按 lastOpened 倒序；当前项勾选）；每项显示 name、root basename、最近时间、`missing`/`unavailable` badge；
  - **添加工作区…**（P0，见 Q3 默认：做添加、不做移除）；打开原生目录选择（main process dialog，renderer 不碰 FS）；
  - 移除（P1；只移除注册，不删文件）。
- 空/加载/错误：
  - registry 加载中：switcher 内 loading；不阻塞当前 workspace 内容；
  - 空：显示当前 workspace + “添加工作区…”；不显示假列表；
  - 错误：switcher 错误行 + 重试；当前 workspace 继续可用；
  - 目标缺失/不可读：列表标 `missing`，点击时显示原因，不启动 daemon。

### 3.2 添加（P0，若拍板）

- 流程：点击“添加工作区…” → 原生目录选择 → **校验**（存在/目录/可读；已有 `.chorus`/workspace marker？；重复根；权限）→ 成功后加入最近列表（**不自动切换**，需用户再选）→ 失败显示具体原因（不存在/不是 Chorus workspace/重复/无权限）。
- 不在 renderer 读取文件系统/不把绝对路径渲染到 `<title>` 之外的可见位置（UI 显示 basename；完整路径放 title/受控详情）。
- 重名：同名不同根显示 root basename 区分；不合并。
- 移除（P1）：只从 registry 移除；不删除工作区文件/`.chorus`；若移除当前项，禁止或先切换；P0 不做。

### 3.3 切换语义（P0：daemon 重启）

**硬原则**：不假装即时切换；不把旧 workspace 数据渲染成新 workspace；不静默丢运行中任务。

```text
选择目标 → 校验可达/注册 → 运行态检查
  ├─ 当前 runtime 有 running/queued/未完成 → 阻止：提示“有运行中/排队任务，完成后切换”
  └─ 空闲 → 确认 modal（将停止当前 daemon，重启目标 daemon；当前数据保留）
        → switching:
            validating → stopping → starting → reconnecting → ready
        → 成功：清空 workspace-scoped UI 状态；进入 #/workspace（默认）
        → 失败：保留当前 workspace/daemon 状态；错误提示 + 重试；不显示目标数据
```

- **运行态检查**：P0 以 `/api/runtime/queue` + Sessions active/waiting 为准；有 running/queued/未完成则**阻止切换**（不提供强制 switch；P1 可做 drain/cancel 后再切）。decisions pending 不阻止（数据持久、无运行中任务），但切换后在新 workspace 查看。
- **daemon 重启**：切换 = 停止当前 daemon（或 main 进程管理的会话）→ 以目标 root 启动/ensure daemon → 重新连接；P0 不允许一个窗口同时显示两个 workspace；不保证旧 workspace 的 queue 自动恢复（P0 阻止活跃切换，空闲时无任务可丢）。
- **切换后数据**：Sessions/Decisions/Tasks/Team/Timeline 数据源全部切到新 workspace；Files 的 tabs/history 清空（从空/最近文件开始）；Sessions 选中清空/选最新；Workspace Overview 重载；旧 workspace `.chorus` 不变。
- **失败态**：
  - 目标不可达：keep current；list 标 missing；不 stop daemon。
  - stop 失败：keep current；显示错误；不显示新 workspace。
  - start 失败：daemon 离线；显示明确“目标 daemon 启动失败”+ 重试/切回；不得显示空数据为“新 workspace”。
  - reconnect 超时：显示离线 + 重试；F12 不受影响。
- **状态文案**：`正在校验工作区…` / `正在停止当前 daemon…` / `正在启动 <name>…` / `正在重新连接…` / `已切换到 <name>` / 失败原因；`aria-live=polite`，切换中禁用 switcher/发送/文件操作。
- **不丢失**：P0 以“活跃任务阻止切换”保证不中断；空闲切换无运行中任务；不做“假后台继续运行旧 workspace”。
- 与现有生命周期：当前 `src/desktop` 是单 workspace daemon（`WORKSPACE_ID`/root 在 main 启动时确定），切换必然经过 main/daemon 重启；task-81 若采用多 daemon/多 context，UI 状态机不变，只替换 adapter。

### 3.4 Workspace 切换后的行为

- 路由：默认 `#/workspace`；旧 `#/files`/`#/sessions` 深链在新 workspace 尝试打开时，按新 workspace 数据解析，不存在→空/错误（不跨 workspace 保留旧 path）。
- Files tabs/history：清空；`filesTabs/filesActiveTab` 清空（P0 不跨 workspace 持久化）。
- Sessions：`sessionsSelectedId` 清空并选最新 runtime run；active/waiting 不应存在（切换前阻止）。
- layout 宽度/折叠：全局保留（shell 布局不随 workspace 重置）；只有 workspace-scoped 状态重置。
- 主题/批注板/F12：不变。

## 4. Files 升级与 Workspace Overview

### 4.1 Files 顶级

- Files 路由 `#/files`，全高；内部复用 [`frontend-files-layout-options.md`](frontend-files-layout-options.md) 的 A-lite（若用户最终选 B/C 则内部适配，不影响 7 nav）。
- Explorer/editor tabs/breadcrumb/history/preview/Split 均复用 task-75；Files 不再依赖 Workspace mode switch。
- 文件打开 deep link：`#/files?path=<encoded>`；Files 内打开/切换 tab 更新 query（replaceState 或 hash replace，避免历史污染）；tab 关闭→无 path；路径不存在→错误态 + 打开 Workspace。
- 旧 `#/workspace/files` 重定向到 `#/files`（保留 query）。

### 4.2 Workspace Overview 保留内容

- 保留：计数卡（tasks/decisions/team/commands/events）、待决策列表/入口、团队概览、任务概览、最近时间线、运行时队列/Sessions 快捷入口、Workarea 信息（name/root/owner）。
- 移除：Workspace 内 Files 模式条/Explorer/Viewer；不再嵌套文件工作台。
- 新增：Files 入口卡/按钮（`打开 Files`）；当前 workspace 指示（与 switcher 一致）。
- 不放：完整文件树、编辑器 tabs、Sessions 主流程（各自顶级屏幕负责）。

### 4.3 Files ↔ Sessions 互跳

- **Sessions → Files**：P0 有结构化 file path 的来源才可跳：decision `evidence[].path` / `requestedBy.task` 关联任务；由 UI 生成 `#/files?path=<encoded>`。Command result 无结构化文件字段，P0 不从文本猜（P1 transcript/refs API 后再做“相关文件”）。
- **Files → Sessions**：Files 工具/上下文可提供 “在 Sessions 中查看相关会话”（仅当有 command/decision 关联字段；否则 P1）；P0 最低提供复制 path + 打开 Sessions 的通用入口，不伪造关联。
- 深链/返回：Files 打开 path 不改变当前 workspace；Sessions 选中不变；返回路径使用 hash history。
- 验收：decision evidence path → Files 打开正确文件；无关联时不显示假链接。

## 5. 布局、状态与 `chorus.layout.v1`

- 不换 key、不换 schema；**additive** 增加：
```json
{
  "activeWorkspaceId": "chorus",
  "shellNavCount": 7
}
```
  - `activeWorkspaceId`：最后打开的 workspace id（string；失效→回退当前启动 workspace，不白屏）；`shellNavCount` 可选兼容标记（7），旧值/缺失→7，防止旧测试/旧状态误判；不持久化最近列表（registry 在 app 层）。
  - 现有 `sidebarWidth/sidebarCollapsed/splitRatio/files*/sessions*` 沿用；**P0 中 `filesTabs/filesActiveTab` 在 workspace 切换时清空**（不跨 workspace 持久化）；`sessionsSelectedId` 同样清空/重选最新。
- P0 不增 activity bar 的 `shellMode`/`activityBarWidth`；P1 若做 activity bar 再 additive。
- workspace-scoped 状态（tabs/selected/history/scroll）P0 不持久化跨 workspace；P1 可 namespaced（`workspaceLayouts[id]`），不在 P0 引入。
- 1280/960：见 §2.3；Files/Sessions 自身布局按各自设计；shell 不引入 dock 布局。
- F12：壳层 devtools 原样；Sessions 不绑定；Files 不绑定；批注板/主题不改 token/testid 锚点。

## 6. 迁移与 UI-21.. 验收

| 任务 | 内容 | 依赖 | 验收 |
|---|---|---|---|
| **UI-21 7 nav Shell/IA** | Workspace/Files 同级 7 nav（顺序见 §1）；Files 顶级路由 `#/files`；`#/workspace/files`→`#/files`；`#/command`→`#/sessions`；Workspace 去掉 Files 模式条；smoke/README/nav 测试更新 | UI-4、UI-7、task-75 Files 基线、task-77 Sessions 基线 | 7 nav；Files/Workspace 同级；旧深链重定向；6→7 nav smoke/测试；1280/960 截图 |
| **UI-22 Files 全高 + Overview + status bar** | Files 复用 A-lite；Workspace Overview 保留/移除项；status bar；bottom panel P1 不做；F12/批注板/主题不动 | UI-21、UI-13..15（Files） | Files 全高 tabs/breadcrumb/history；Overview 无 Files 模式；status bar 正确；F12/主题/批注锚点不回归 |
| **UI-23 Workspace switcher/切换** | topbar switcher/最近列表/添加（若拍板）；确认 modal；运行态阻止；switching 状态机；daemon 重启 adapter；失败保留；切换后重置/路由 | UI-21、task-81 注册表/生命周期 | 最近列表/当前项；添加校验（如 P0）；活跃任务阻止；重启状态；失败不显示假数据；`#/workspace` 成功 |
| **UI-24 响应式/a11y/布局/验收** | 960/1280；switcher 键盘/ARIA；activeWorkspaceId 持久化；切换中 aria-live；无横滚；F12；测试 | UI-21/22/23、UI-7 | 960 无横滚；键盘/ARIA；layout 记忆；切换状态可见；testid/smoke |

- **最小顺序**：UI-21（7 nav/路由/兼容）→ UI-22（Files 全高/Overview/status bar）→ UI-23（switcher/切换，依赖 task-81）→ UI-24（响应式/a11y/验收）。UI-21/22 可先于 task-81 做；UI-23 的 daemon adapter 等 task-81 结论。
- 旧 `files-mode-*`/`#/workspace/files`/`nav-command` 测试同轮迁移；旧 Command 高级能力仍在 Sessions Advanced（task-77）。
- testid：
  - 新增：`nav-files`、`workspace-switcher`、`workspace-switcher-current`、`workspace-switcher-list`、`workspace-item`（`data-workspace-id`）、`workspace-add`、`workspace-switch-confirm`、`workspace-switch-status`、`shell-status-bar`；
  - 保留/迁移：`nav-workspace`、`nav-sessions`、`nav-decisions`、`nav-tasks`、`nav-team`、`nav-timeline`、`screen-root`、`screen-title`、`workspace-label`（改为 switcher 时由 UI-21 决定保留为内部 label 或删除并更新测试）、`files-workbench`/`file-tabs` 等 task-75；
  - 删除/替换：`files-mode-switch`/`files-mode-overview`/`files-mode-files`（Files 顶级后无模式条；测试更新）。

## 7. P0 / P1 / P2

- **P0**：7 nav；Files/Workspace 同级；`#/files`/兼容；VS Code 内容 shell（Files Explorer/tabs/breadcrumb/history/preview；status bar）；Workspace Overview；workspace switcher 最近列表 + 切换（daemon 重启、活跃任务阻止、失败保留）；添加（若 Q3 默认通过）；layout additive `activeWorkspaceId`；1280/960；F12/批注板/主题不回归。
- **P1**：activity bar；bottom panel（输出/问题，不做 dock）；移除工作区；per-workspace layout/tabs；切换前 drain/cancel 活跃任务；Sessions 结构化文件引用/反向互跳；快速打开/命令面板；多窗口/双 workspace。
- **P2**：面板停靠/浮动/多根 explorer；跨 workspace 并行；远程工作区；完整 VS Code 布局状态机。

## 8. 待拍板（3–5）

| # | 问题 | 默认推荐 |
|---|---|---|
| Q1 | 6→7 nav 还是 activity bar + nav？ | **7 nav**（P0）；activity bar P1。改动小、Files/Workspace 同级直接可见；activity bar 960 拥挤且需 section/nav 状态机。 |
| Q2 | workspace 切换是否允许 daemon 重启（有活跃任务时阻止，空闲时显式确认）？ | **允许**；P0 只做重启语义，不假装即时；活跃任务阻止；失败保留当前 workspace。若 task-81 判定不可行，switcher 只读、切换降 P1。 |
| Q3 | P0 是否做添加/移除？ | **做添加（原生目录选择+校验，不自动切换）；不做移除（P1）**。添加是多工作区可用的最小前提；移除只移注册、不删文件，风险低但不阻塞 P0。 |
| Q4 | P0 做底部 panel 还是只 status bar？ | **只 status bar**；bottom panel P1（无稳定输出/问题内容，避免 dock 状态机）。 |
| Q5 | 切换 workspace 时 tabs/selected 状态如何处理？ | **P0 清空 workspace-scoped 状态**（Files tabs/history、Sessions 选中），全局宽度/折叠保留；P1 再做 per-workspace 持久化。 |

## 9. 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-19 | v0.1 | 首版：7 nav/VS Code shell、Files 顶级、多工作区 switcher/daemon 重启语义、layout additive、UI-21..24、5 个待拍板 | design-lead |
