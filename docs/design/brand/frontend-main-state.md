# 主页面状态机 v0.5（task-127）：Empty / Single / Dual + 有向触发

> **用途**：用户指出 v0.4 的根因是**把 Activity 按钮当成“打开到 active region 并替换其 type”**，导致 Agent 页被架构图整页顶掉。本文重新抽象唯一权威的控件状态机：`MainState = Empty | Single(Page) | Dual(left,right,activeSide)`；Page 类型 File / Agent / Architecture；页面间是有向触发，源页面永不替换，目标页冷却→保存现场→退出→被目标类型替换。**只设计，不写代码**。
> **目标读者**：用户（拍板两个开放点）、Lead（排期/验收）、dev-implementer（UI-40..重写）、design-lead（状态机 owner）、visual-designer、slow-leader。
> **唯一权威**：**控件状态机以本文 v0.5 为准**。`frontend-minimal-shell.md` v0.4 仅保留布局/内容参考；其 Activity 作为页面触发、`activeRegion` 直接替换、v0.4 region 顶层模型**作废**（§9）。
> **关联文档**：[`frontend-minimal-shell.md`](frontend-minimal-shell.md)（布局/旧 v0.4，历史）、[`frontend-system.md`](frontend-system.md)（体系）、[`frontend-inventory.md`](frontend-inventory.md)（可执行清单）、[`frontend-annotation-triage.md`](frontend-annotation-triage.md)、[`frontend-files-layout-options.md`](frontend-files-layout-options.md)、[`../../../src/desktop/renderer/shell/state/shell-state.js`](../../../src/desktop/renderer/shell/state/shell-state.js)、[`../../../src/desktop/renderer/shell/state/selectors.js`](../../../src/desktop/renderer/shell/state/selectors.js)、[`../../../src/desktop/renderer/shell/tabs-view.js`](../../../src/desktop/renderer/shell/tabs-view.js)、[`../../../src/desktop/renderer/shell/shell.js`](../../../src/desktop/renderer/shell/shell.js)、[`../../../AGENTS.md`](../../../AGENTS.md)（L6/L12）。
> **状态**：**P0 设计 v0.5（2026-11-20，task-127）**；只写 `docs/design/brand/`，不改 src/资产、不 commit；design-lead 是控件状态机 owner；两个开放点待用户拍板（§10），dev 在拍板后重写。

## 0. 一页结论

- **根因裁决**：`Activity` 点击被实现为“在 activeRegion 打开页面”；`openInRegion` 遇到不同 type 直接替换 activeRegion，等价于**替换源页面**。Activity 应是**侧栏上下文切换**，不是页面触发。侧栏条目/页面内导航才是触发；触发源页面永不替换，目标永远是**另一个分页面槽位**。
- **MainState**：`Empty | Single(Page) | Dual(left,right,activeSide)`；Dual 是复合状态（两侧 Page + activeSide + 可选 transition）。
- **Page**：`type ∈ file|agent|architecture`；同 type 的 tabs（推荐，待用户拍板）；Page 有自现场（scroll/selection/draft/active tab 等）。
- **有向触发**：`architecture→agent`、`agent→file`、`activity/sidebar→page`；源页面不替换；Single 下目标类型不同时，若主区可承载两页则创建另一页，否则 **no-op**（绝不替换源）。
- **目标页替换**：目标 Page `active/background → cooling → saved → exiting → 新 Page(type=target)`；源页保持；替换完成后 activeSide=目标。冷却期间阻塞新触发。
- **P0**：现场/主状态**不跨重启持久化**（默认内存）；两个开放点：a) 每 Page 是否保留同类型 tabs；b) 被替换 Page 现场是否在同会话恢复。
- **验收核心**：打开 Agent 页后点 Agent Architecture（activity 或工作区条目），**Agent 页不得被架构替换**；只能新开另一分页面/加同类型 tab/no-op。

## 1. 根因裁决：v0.4 为什么不等价于触发

### 1.1 现有错误链（必须消除）

```text
点击 Activity Architecture
  → openView({kind:'architecture'})
  → openInRegion(state, state.activeRegion, view)
  → targetRegion.type != architecture
  → targetRegion = {type:'architecture', tabs:[architecture], activeTabId:...}
  ⇒ 原 activeRegion 的 Agent Page 被覆盖/丢弃
```

- 这把 **“切换侧栏/选择架构入口”** 与 **“页面有向触发”** 混成一个动作；目标槽位错误地选为 **active（源）页面**，而不是另一个分页面。
- `activeRegion` 是 v0.4 的实现变量，不是用户心智中的触发源/目标；它不能作为状态机顶层。
- v0.4 的“异类型整区替换”本身可保留为**目标槽位替换**，但必须满足：**触发有源、目标=另一槽位、源不替换、先冷却/保存/退出**；v0.4 在 Activity/侧栏路径上三者都不满足。

### 1.2 v0.4 作废清单

| v0.4 | v0.5 |
|---|---|
| Activity 按钮直接打开/替换 activeRegion 页面 | **Activity 只切侧栏上下文；不产生页面触发** |
| 非上下文入口（sidebar）直接作用 activeRegion 并替换其 type | sidebar 条目是**有向触发**：source=active page，target=另一槽位；源不替换 |
| `MainState` 等价于 `{regions:{A,B}}` | 顶层 `Empty/Single/Dual`；Page 才是页面单位；region 是布局实现 |
| 跨类型“立即整区替换” | 目标页 `cooling→saved→exiting→replace`；源不变 |
| 同类型 tab 只在 region 内 | 同类型 tab 在 Page 内（推荐）；跨类型永不同栏 |
| 窄窗 merge/保留 activeRegion | Dual 容量丢失 → 收敛到 Single(active Page)；另一 Page cooling/exit |
| v0.3 对侧保留后台异类页签 | 仍然作废；异类型目标页整体退出，不后台保留 |

## 2. 类型定义

```ts
type Side = 'left' | 'right';
type PageType = 'file' | 'agent' | 'architecture';

type MainState =
  | { kind: 'empty' }
  | { kind: 'single'; page: Page }
  | { kind: 'dual'; left: Page; right: Page; activeSide: Side; transition: Transition | null };

type Page = {
  type: PageType;
  // 推荐：保留同类型 tabs（待用户拍板 a）；若拍板 no，则 tabs.length 恒为 1
  tabs: PageTab[];
  activeTabId: string | null;
  status: 'active' | 'background' | 'cooling' | 'exiting';
  scene: PageScene;       // 当前现场（运行中）
};

type PageTab =
  | { id: `agent:${string}`; type:'agent'; agentId:string; workspaceId:string|null; title:string }
  | { id: `architecture:${string}`; type:'architecture'; workspaceId:string; title:string }
  | { id: `file:${string}:${string}`; type:'file'; workspaceId:string; path:string; title:string };

type Transition = {
  sourceSide: Side;              // 触发源所在侧；Empty/Single 时为 null 处理
  targetSide: Side;              // 目标槽位
  targetType: PageType;
  targetView: PageTab;           // 目标页视图
  phase: 'cooling' | 'saved' | 'exiting';
  startedAt: number;
  savedSceneKey: string | null;  // 目标页现场 key
  reducedMotion: boolean;
};

type PageScene = {
  version: 'chorus.pageScene.v1';
  pageType: PageType;
  identity: string;              // type + 主身份（见 §6.2）
  activeTabId: string | null;
  tabIds: string[];
  scrollByTab: Record<string, number>;
  selectedId: string | null;     // architecture node / agent selection
  draft: string | null;          // Agent composer/输入草稿（如有）
};
```

- `MainState` 是**唯一**控制页面布局/替换的状态；不得再用 `activeRegion` 作为顶层。
- `Page` 是**单类型页面**；`Page.tabs` 全为同一 `PageType`；不同类页签永不同栏。
- `Dual` 必须两侧 Page 均非空；任一 Page 空 → 收敛 Single/Empty（§5.3）。
- `Transition` 只在跨类型替换时存在；同类型打开/聚焦不创建 transition。
- 组件（sidebar/tabs/content）只读 snapshot + dispatch action；不得维护自己的 page/tab/active 状态。

## 3. MainState 转换图

### 3.1 总图

```text
                         openPage(target)
        Empty ───────────────────────────────▶ Single(target)

        Single(P) ── trigger same type ───────▶ Single(P + tab/focus)   // 源页加同类型 tab
        Single(P) ── trigger diff type + canFitDual ─▶ Dual(P, target, active=target)
        Single(P) ── trigger diff type + !canFitDual ─▶ Single(P)       // no-op + toast（绝不替换 P）

        Dual(L,R,active) ── trigger same type in target ─▶ Dual(...,target tab; active=target)
        Dual(L,R,active) ── trigger diff type in target ─▶ target status cooling
                                                         → saved → exiting
                                                         → new Page(targetType)
                                                         → Dual(..., active=target)
        Dual(L,R,active) ── close last tab/Page ────────▶ Single(remaining) | Empty
        Dual(L,R,active) ── capacity lost ─────────────▶ Single(active Page)；另一 Page cooling/exit
        Single(P) ── close last tab ───────────────────▶ Empty
```

### 3.2 转换表

| 当前 | 事件 | 条件 | 结果 | 说明 |
|---|---|---|---|---|
| Empty | `openPage(target)` | target 合法 | Single(target) | 没有源页；直接建单页 |
| Single(P) | `trigger` 目标类型=P.type | P 支持同类型 tabs | Single(P + target tab/focus) | 源页不变；不建第二页 |
| Single(P) | `trigger` 目标类型≠P.type | `canFitDual` | Dual(left=P,right=target,active=right) | P 保留；无冷却（目标为新页） |
| Single(P) | `trigger` 目标类型≠P.type | !`canFitDual` | Single(P)；toast | **no-op，绝不替换 P** |
| Dual(L,R,a) | `trigger` 目标=target side，target.type=目标类型 | — | 目标 Page 加/聚焦 tab；activeSide=target | 源页不变；不冷却 |
| Dual(L,R,a) | `trigger` 目标=target side，target.type≠目标类型 | — | target: cooling→saved→exiting→新 Page；activeSide=target | 源页不变；目标页整体替换 |
| Dual | `trigger` 来自 source，目标页满 10（同类型） | — | toast；状态不变 | 不淘汰、不替换、不切 activeSide |
| Dual | `trigger` 时 transition!=null | — | no-op | P0 不排队、不叠加触发 |
| Dual | 关闭 target Page 最后 tab | — | target Page 移除；Single(其余 Page) | activeSide 调整 |
| Dual | 关闭 active Page 最后 tab | — | Single(其余 Page) | 另一页保留 |
| Dual | 宽高不足 canFitDual=false | — | Single(activePage)；另一 Page exit | 另一页冷却/保存；不混排 |
| Dual | 宽高恢复可承载 | — | Dual 不变 | 不自动创建第二页 |
| Single | 关闭最后 tab | — | Empty | — |
| Dual/Single | Activity 点击 | — | 状态不变；只改 sidebar/activity | **不是页面触发**；根因修复 |

### 3.3 `canFitDual`

- 依据**主区可用宽度**，常量 `TWO_PAGE_MIN = 900px`（P0 可用现有 900；实现可调）：
  - `mainWidth >= 900` → `canFitDual=true`，可创建第二分页面；
  - `<900` → false：Single 的异类型触发 **no-op**；Dual 若已在，进入容量收敛（§5.5）。
- 分页面最小宽度 320px（两页 + 分隔 8px）；主区估算不足则不要创建（不压缩到不可用）。
- 窗口尺寸变化不影响已有 Page 内容；只影响 MainState Single/Dual 与 transition 是否可发生。

## 4. Page 模型与“同类型页签”边界

### 4.1 Page 类型

| Page | type | 内容 | 身份 identity | 页内可打开 |
|---|---|---|---|---|
| FilePage | `file` | 文件编辑/显示 | `file:<workspaceId>:<path>` | 同 workspace 其他文件（同类型 tabs） |
| AgentPage | `agent` | Agent 详情 + 该 Agent session 同页 | `agent:<agentId>` | 其他 Agent 详情（同类型 tabs） |
| ArchitecturePage | `architecture` | 某工作区 Agent 团队架构（declared 占位） | `architecture:<workspaceId>` | 其他工作区架构（同类型 tabs） |

- **不同类页签绝不能同栏**：File/Agent/Architecture 永不混排；跨类型只能通过**目标 Page 替换**。
- 同一 Page 内 tabs 必须同 type；每 Page 的 activeTab 唯一；每 Page tabs ≤10。
- **推荐（待用户拍板 a）Page 保留同类型 tabs**：不是全局 tab，只是该 Page 内的同类型页；这样 File 可多文件、Agent 可多 Agent、Architecture 可多 workspace。
- 若用户拍板 **不保留**：Page 只有 1 个 view，同类型触发需另开 Page 或替换；这会显著改变双页语义，需用户确认后改 v0.6。

### 4.2 PageScene（每页自己的现场）

- 最小字段：`activeTabId`、`tabIds`、`scrollByTab`、`selectedId`、`draft`（有则保存）。
- 类型附加：
  - FilePage：滚动位置、光标/选区（P0 可仅滚动）。
  - AgentPage：滚动位置、选中消息/文件引用、composer 草稿（P0 可仅滚动/草稿）。
  - ArchitecturePage：缩放/平移、选中节点、workspace filter。
- 现场**不跨重启持久化**（P0）；见 §6。

## 5. 有向触发、冷却、保存、退出、恢复

### 5.1 触发图

```text
ArchitecturePage ──node/popover──▶ AgentPage
AgentPage        ──file ref──────▶ FilePage
Activity/Sidebar ──workspace/agent/file entry──▶ FilePage | AgentPage | ArchitecturePage
FilePage         ──(P0 无出边)
```

- **有向**：边必须声明 source；source page 永不替换。
- **目标槽位**：
  - Dual：source 在左 → 目标右；source 在右 → 目标左。
  - Single：目标类型≠source 类型且 canFitDual → 新建另一页；否则 no-op；目标类型=source → 同类型 tab/focus。
  - Empty：新建 Single(target)。
- **Activity 不是触发**：点击 Activity 只改 `activity/sidebar`，MainState 不变；不得打开/替换页面。
- **侧栏条目是触发**：
  - Source = 当前 active Page（Single 的 page / Dual 的 activeSide page）；
  - 目标类型不同 → 目标=另一侧（Single 建 Dual 或 no-op；Dual 替换另一侧）；
  - 目标类型相同 → 源 Page 内同类型 tab/聚焦。
  - 这保证打开 Agent Page 后点 Architecture 工作区，**Agent Page 永远不会被替换**（目标在另一侧或 no-op）。
- **页面内触发**：source=所在 Page；目标=另一侧；Single 同上。
- **触发载荷**：
```ts
type Trigger = {
  source: { side: Side | null; page: Page | null; kind: 'page' | 'sidebar' | 'activity' };
  targetType: PageType;
  targetView: PageTab;
  reason: 'architecture-node' | 'agent-file' | 'workspace-list' | 'agent-list' | 'file-tree';
};
```
- 触发只由用户动作产生；不得由渲染/数据刷新自动触发。

### 5.2 冷却/保存/退出/替换（跨类型）

目标 Page（另一侧）当前类型 ≠ targetType：

```text
target.status: active|background
  → cooling        // 禁止交互；显示冷却态；保存 scene snapshot
  → saved          // sceneKey 写入内存 archive（P0 不写 localStorage）
  → exiting        // 退出过渡；可 reduced-motion 0ms
  → replaced       // 目标槽位变为新 Page(type=targetType, tabs=[targetView], active)
  → Dual.activeSide = targetSide; source Page 保持 background
```

- 顺序不可跳过；`cooling` 期间目标页不可点击/输入；source 页保持可用（P0 建议 source 可继续，但新触发被忽略）。
- 冷却/退出期间 `transition != null`；任何新 trigger **no-op**（P0 不排队）。
- 退出后旧 Page 的 tabs/内容不再存在于 MainState；旧 Page 现场在内存 archive，P0 是否恢复见 §6.3/§10b。
- `reduced-motion`：cooling/exiting 视觉时长 0，但 scene 保存/状态替换逻辑仍执行。
- 同类型目标不进入 cooling：直接加/聚焦 tab，旧 active tab 留为同 Page 背景页签（这是页内导航，不是跨类型替换）。

### 5.3 Single 下点击 target 的确定规则

用户原话“主页面可以承载两个分页面”作为准绳：

1. target.type = source.type → 在 source Page 内加/聚焦同类型 tab；**不创建第二页**（即使 canFitDual）。
2. target.type ≠ source.type：
   - `canFitDual` → **创建 Dual**，source 保留，target 作为另一 Page；activeSide=target。
   - `!canFitDual` → **no-op**（toast“窗口过窄，无法再开一个分页面”）；**不替换 source**。
3. Empty → Single(target)。
4. 绝不使用“替换 source 页面”作为 fallback。

## 6. 快照 key、恢复与持久化

### 6.1 快照 key

```text
场景 key（内存/P1 storage）:
  chorus.pageScene.v1:<pageType>:<identity>

identity:
  file:          file:<workspaceId>:<path>
  agent:         agent:<agentId>
  architecture:  architecture:<workspaceId>

示例:
  chorus.pageScene.v1:architecture:architecture:Chorus
  chorus.pageScene.v1:agent:agent:workspace-agent
  chorus.pageScene.v1:file:file:Chorus:src/desktop/renderer/shell/shell.js
```

- 写入时机：目标 Page 进入 `saved` 时；只保存当前 Page 的 scene（含 tabs/active/scroll/selection/draft）。
- 内存 archive：`Map<sceneKey, PageScene>`，P0 建议 LRU ≤8；关闭/替换不立即删除，供同会话恢复判断。
- P1 storage namespace：`chorus.pageScene.v1`（若未来持久化；P0 不写）。
- MainState 若未来持久化：`chorus.mainState.v1`（P0 不写；见 §6.3）。

### 6.2 何时恢复

- 恢复入口：新 Page 创建时，若其 `pageType + identity` 在内存 archive 中有 scene，且用户拍板 b 为“同会话恢复”，则应用 scene（scroll/activeTab/selection/draft）；否则 fresh。
- 只恢复**同 session、同 workspace、同 page identity**；不跨重启；不跨 workspace。
- 页面数据（文件内容/Agent 消息/架构数据）重新加载；scene 不替代数据。

### 6.3 P0 持久化（推荐默认）

- **P0 不跨重启持久化**：MainState、Page tabs、scene archive 均在内存；刷新回 `Empty`（或实现可选恢复 `activeSide`，但 P0 默认不写 localStorage）。
- `chorus.mainState.v1`、`chorus.pageScene.v1` 仅作为 P1 key 预留；P0 不写。
- 现场恢复默认：**同会话内按 identity 恢复（内存）**；是否采用由用户拍板 b。若用户希望更简单，可选“不恢复，永远 fresh”。

## 7. Dual 复合状态 / 关闭 / 窄窗 / 空态

### 7.1 Dual 复合状态

- `left/right` Page 均非空；`activeSide` 是当前焦点；一个 Page `active`，另一个 `background`（transition 时目标 `cooling/exiting`）。
- 两侧各自独立 tabs/activeTab/scene；没有全局 tabs。
- `activeSide` 变化：点击/聚焦一侧；打开目标触发后 activeSide=目标。
- `transition != null` 时，Dual 仍存在但目标页不可交互；新触发 no-op。

### 7.2 关闭

| 操作 | 结果 |
|---|---|
| 关闭 Page 内非最后 tab | 同 Page 邻居 active；MainState 不变 |
| 关闭 active Page 最后 tab（Dual） | 该 Page 移除 → Single(另一 Page)；activeSide=另一侧；另一 Page active |
| 关闭 background Page 最后 tab（Dual） | 该 Page 移除 → Single(active Page) |
| 关闭 Single 最后 tab | Empty |
| 关闭时 transition!=null | 禁止关闭目标 Page / 禁止替换中操作（P0）；源页可关闭但关闭源会取消 transition？**P0 简化：transition 期间禁用所有 page 关闭** |

### 7.3 窄窗/容量收敛

- `canFitDual` 为 false 且当前 Dual：
  - 保留 **activeSide 的 Page**，另一 Page 进入 cooling→saved→exiting 后移除；
  - MainState → Single(activePage)；activeSide 无效（Single 无 side）；
  - 另一 Page 的现场写入 archive；不混排、不合并 tabs（不同类不能同栏；同类 tabs 也因只保留 active Page 而不合并，避免超限/歧义）；
  - toast“窄窗：已保留当前分页面，另一分页面已收起”。
- 宽度恢复 ≥`TWO_PAGE_MIN`：**不自动重建 Dual**；用户触发可重新创建（Single 规则）。
- 960：若 `canFitDual` 按 900 计算，可 Dual；每页约 320–360；tab 条横向滚动；无页面横滚。
- 空态：Empty 主区一行“从左侧选择 Agent、文件或架构”；Single/Dual 单页空由 Page 自身空态处理。

### 7.4 Activity / sidebar 映射

- Activity 点击：只改 `activity` + 侧栏内容；MainState 完全不变。
- Workspace sidebar：
  - Agent 行 → Trigger(agent)；Files 文件 → Trigger(file)；
  - source=当前 active Page；同 type → 当前 Page tab；异 type → 另一侧/新建 Dual/no-op。
- Architecture sidebar：
  - 工作区行 → Trigger(architecture)；source=active Page；规则同上。
  - **Activity Architecture 点击本身绝不打开/替换架构页**；必须点工作区条目才触发。
- 这直接满足“Agent 页面不被架构按钮顶掉”：点 Activity Architecture 只改侧栏；点工作区后目标在另一侧，Agent 仍保留。

## 8. 不变量（必须测试）

1. `MainState` 只有 `Empty|Single|Dual`；Dual 两侧 Page 非空；activeSide 指向存在侧。
2. Page 单一 `type`；同一 Page tabs 全同 type；不同类页签绝不同栏。
3. 每 Page activeTab 属于该 Page；tabs ≤10；active Page 只有一个（Dual 另一侧 background/cooling/exiting）。
4. **源 Page 永不替换**：任何触发的 source side/page 在替换后仍存在且 type/tabs 不变（同类型触发可加 tab，但不替换 type）。
5. 活动 Activity 不改变 MainState；Activity 点击不产生 Trigger。
6. Single 异类型触发：`canFitDual` → Dual；否则 no-op；**禁止替换 Single.page**。
7. Dual 触发目标=source 的另一侧；跨类型：目标 `cooling→saved→exiting→replace`；同类型：加/聚焦 tab，不替换 type。
8. `transition != null` 时新触发/关闭目标 no-op；transition 最终必须清空。
9. 关闭 Page 最后 tab → Page 消失；Dual→Single/Empty；Empty 无 activeSide。
10. capacity 丢失：Dual→Single(active Page)，另一 Page 现场进入 archive，不混排。
11. PageScene 只由 pageType+identity 索引；P0 不写 localStorage；不跨重启。
12. 触发只由用户动作产生，渲染/数据刷新不得自动替换页面。

## 9. v0.4 作废与 legacy 映射

| v0.4 旧规则 | v0.5 替代 |
|---|---|
| Activity 按钮 = 打开页面到 activeRegion | Activity 只切 sidebar；不产生页面触发 |
| `activeRegion` 顶层模型 | `MainState` 顶层；Page 是单位 |
| sidebar 条目直接替换 activeRegion 的 type | sidebar = Trigger；source=active Page；target=另一侧；source 永不替换 |
| 跨类型立即整区替换 | 目标 Page cooling→saved→exiting→replace；源保留 |
| 同类型 tabs 在 region | Page 内同类型 tabs（推荐）；跨类型不同栏 |
| v0.3 对侧保留异类后台页签 | 仍作废；目标页整体退出 |
| 窄窗合并 activeRegion 类型 | Dual→Single(active Page)；另一页冷却/exit |
| `chorus.mainState`/Page scene 持久化 | P0 内存；P1 key 预留 |

- 旧 hash/页面、F12/主题/批注板保留；sidebar/文件树/内容视图可复用，但 state 层重写。

## 10. 两个必须用户拍板的点（推荐默认，不定稿）

### a) 每个分页面内部是否保留同类型页签？

- **推荐：保留**。FilePage 可多文件、AgentPage 可多 Agent、ArchitecturePage 可多 workspace；仍严格同类型，不混栏。
- 影响：Page 状态增加 `tabs/activeTab`，冷却快照需保存整页 tabs；实现比单 view 复杂，但避免“每点一个文件就替换页面”。
- 若选不保留：Page 只有 1 个 view；同类型触发需要创建另一个同类型 Page 或替换页，双页语义和 target 规则要重写，需另出 v0.6。

### b) 被替换页面现场再次触发时是否恢复？

- **推荐：同会话内按 `pageType+identity` 在内存恢复；P0 不跨重启持久化。** 例：architecture:Chorus 被 Agent 替换后，下次再打开同一 workspace 架构时恢复 scroll/selected node；刷新/重启后 fresh。
- 备选：完全不恢复（更简单、永远 fresh）；或恢复并写入 localStorage（P0 不做，P1 再议）。
- 影响：恢复需要 scene archive + 数据重新加载；不恢复则“保存现场”只用于退出过渡，不提供回访连续性。

## 11. Dev 重写拆分与验收（状态层重写，不做补丁）

| 任务 | 内容 | 依赖 | 验收 |
|---|---|---|---|
| **UI-40 MainState 核心** | 新 `main-state` 纯模块：Empty/Single/Dual、Page、PageTab、Transition、selectors；替换 `shell-state.regions`；不保留 activeRegion 顶层 | 当前 shell | 状态单测；三态转换；Dual 复合；无 activeRegion 顶层 |
| **UI-41 Trigger Engine** | 有向触发图/载荷；source=active Page；target=另一侧；Single 同类型 tab/异类型 Dual/no-op；Activity 不触发页面 | UI-40 | 根因场景：Agent 页 + Activity Architecture/工作区点击 → Agent 不被替换；单/双/空；同/异类型 |
| **UI-42 Page 生命周期/现场** | `cooling→saved→exiting→replace`；transition 阻塞；scene capture/restore；内存 archive；P0 不持久化 | UI-40/41 | 目标页冷却/退出/替换；源不变；transition 不叠加；快照 key；恢复按拍板 |
| **UI-43 UI 迁移** | Activity 只切 sidebar；sidebar 条目走 trigger；tabs/content/file tree 从 Page 读取；删除 activeRegion 替换路径；关闭/窄窗/Dual 收敛 | UI-40..42 | 两页/单页/空态；关闭；窄窗；无旧 activeRegion 替换 |
| **UI-44 验收/退场** | v0.4 旧触发/activeRegion/merge 删除；旧 testid/hash/README/smoke；根因回归；F12/主题/批注板 | UI-40..43 | 根因场景；全量测试；截图；旧规则无残留 |

- **最小顺序**：UI-40 → UI-41 → UI-42 → UI-43 → UI-44。
- 关键回归用例（必须）：
  1. 打开 AgentPage（`agent:workspace-agent`）→ 点 Activity Architecture（只切 sidebar）→ AgentPage 仍在，主区不出现架构页。
  2. AgentPage → Architecture 工作区条目 → 创建 Dual（architecture 在另一侧），AgentPage 保留；不能替换 AgentPage。
  3. 再点 Agent 文件中引用 → FilePage 替换 Dual 的另一侧（architecture 冷却/退出），AgentPage 保留。
  4. 窄窗 Single 异类型触发 → no-op，source 不变；Dual 缩窄 → 保留 active Page。
  5. 同类型触发 → 同 Page 加/聚焦 tab；满 10 toast。
- 无新后端 API；catalog/workspace list 占位；不做持久化。

## 12. 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-19 | v0.1 | 最小壳首版（task-106） | design-lead |
| 2026-11-19 | v0.2 | task-115 状态机/2 pane 三视图 | design-lead |
| 2026-11-20 | v0.3 | task-121 独立 region/跨 region | design-lead |
| 2026-11-20 | v0.4 | task-123 单类型 region/异类型替换 | design-lead |
| 2026-11-20 | **v0.5** | **task-127：MainState Empty/Single/Dual；Page 类型/现场；有向触发；源永不替换；冷却/保存/退出；根因裁决；UI-40..44 重写** | design-lead |
