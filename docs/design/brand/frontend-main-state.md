# 主页面状态机 v0.11：Activity 左栏 + DecisionPage + UI Chrome v1.0

> **用途**：v0.9 建立 Activity/Sidebar 所有权；v0.10 在 **Activity bar** 增加左栏展缩按钮与 UI chrome v1.0；v0.11 增加 **Activity `拍板` + `decision` PageType（DecisionPage）**，明确 Activity 只切左栏、列表点击才打开页面，并取消 `surface='decisions'` 全主区例外。手写 HTML 仅视觉/交互意图，行为验收仍需真实 app/同一 state 回放。**只设计，不写代码**。
> **目标读者**：用户（拍板）、Lead（排期/验收）、dev-implementer（UI-63..）、design-lead（状态机 owner/tooltip owner）、visual-designer、product-architect（Intent 业务边界）。
> **唯一权威**：**控件状态机以本文 v0.11 为准**；§10.7 覆盖 Activity `拍板`/DecisionPage/触发规则；§10.6 的顶部展缩与 UI chrome v1.0 继续有效；§10.5 的 Activity/Sidebar 所有权继续有效；Intent Contract v1.1 confirmed 仍约束 Page 类型；Intent Confirm 业务不由此文定义。
> **关联文档**：[`frontend-layout-unified-v11.md`](frontend-layout-unified-v11.md)（统一布局/IA 总览）、[`frontend-tooltip-hover-v1.md`](frontend-tooltip-hover-v1.md)（UI chrome v1.0/PRI-14/hover 清单）、[`decisions-board-mvp.md`](decisions-board-mvp.md)（拍板看板视觉/API）、[`intent-contract-ia-v08.md`](intent-contract-ia-v08.md)、[`frontend-inventory.md`](frontend-inventory.md)、[`intent-alignment.md`](intent-alignment.md)（§6.7）、[`../../../AGENTS.md`](../../../AGENTS.md)（L6/L12）。
> **状态**：**v0.11 草案（2026-11-21，task-177；用户已纠正为 DecisionPage 普通 Page；待确认多 tabs 上限与 Dual 目标替换策略）**；只写 `docs/design/brand/`，不改 src/资产、不 commit；design-lead 是控件状态机 owner；Intent Confirm 业务语义仍归 product-architect；可派 UI-63..65。

## 0. 一页结论

- **根因裁决**：`Activity` 点击被实现为“在 activeRegion 打开页面”；`openInRegion` 遇到不同 type 直接替换 activeRegion，等价于**替换源页面**。Activity 应是**侧栏上下文切换**，不是页面触发。侧栏条目/页面内导航才是触发；触发源页面永不替换，目标永远是**另一个分页面槽位**。
- **MainState**：`Empty | Single(Page) | Dual(left,right,activeSide)`；Dual 是复合状态（两侧 Page + activeSide + 可选 transition）。
- **Page**：`type ∈ file|agent|architecture|decision`；**已拍板保留同类型 tabs**；Page 有自现场（scroll/selection/draft/selectedNode/popover，仅状态）。
- **有向触发**：`architecture→agent`、`agent→file`、`activity/sidebar→page`；源页面不替换；Single 下目标类型不同时，若主区可承载两页则创建另一页，否则 **no-op**（绝不替换源）。
- **Activity 只切 sidebar**：`拍板` Activity 的左栏列出 D-xxxx/筛选/阻塞；点击列表项才触发 `decision` 页面；Activity 点击本身绝不打开/替换主区页面。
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

| v0.4 | v0.6 |
|---|---|
| Activity 按钮直接打开/替换 activeRegion 页面 | **Activity 只切侧栏上下文；不产生页面触发** |
| 非上下文入口（sidebar）直接作用 activeRegion 并替换其 type | sidebar 条目是**有向触发**：source=active page，target=另一槽位；源不替换 |
| `MainState` 等价于 `{regions:{A,B}}` | 顶层 `Empty/Single/Dual`；Page 才是页面单位；region 是布局实现 |
| 跨类型“立即整区替换” | 目标页 `cooling→saved→exiting→replace`；源不变 |
| 同类型 tab 只在 region 内 | 同类型 tab 在 Page 内（已拍板）；跨类型永不同栏 |
| 窄窗 merge/保留 activeRegion | Dual 容量丢失 → 收敛到 Single(active Page)；另一 Page cooling/exit |
| v0.3 对侧保留后台异类页签 | 仍然作废；异类型目标页整体退出，不后台保留 |

## 2. 类型定义

```ts
type Side = 'left' | 'right';
type PageType = 'file' | 'agent' | 'architecture' | 'decision';

type MainState =
  | { kind: 'empty' }
  | { kind: 'single'; page: Page }
  | { kind: 'dual'; left: Page; right: Page; activeSide: Side; transition: Transition | null };

type Page = {
  type: PageType;
  // 用户已拍板：保留同类型 tabs（仍不混栏）
  tabs: PageTab[];
  activeTabId: string | null;
  status: 'active' | 'background' | 'cooling' | 'saved' | 'exiting' | 'restoring';
  scene: PageScene;       // 仅可序列化 UI 状态；不含渲染数据
};

type PageTab =
  | { id: `agent:${string}`; type:'agent'; agentId:string; workspaceId:string|null; title:string }
  | { id: `architecture:${string}`; type:'architecture'; workspaceId:string; title:string }
  | { id: `file:${string}:${string}`; type:'file'; workspaceId:string; path:string; title:string }
  | { id: `decision:${string}:${string}`; type:'decision'; workspaceId:string; decisionId:string; title:string };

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
  identity: string;              // 页面身份（type + 主身份，见 §6.1）
  tabIds: string[];              // 只存 tab 身份，不存内容
  activeTabId: string | null;
  scrollByTab: Record<string, number>; // 每 tab 的滚动位置
  selection: PageSelection | null;     // 选中身份，不存对象副本
  draft: string | null;                // 用户未提交草稿（可序列化）
  selectedNodeId: string | null;       // architecture 选中节点
  popover: PagePopover | null;         // 节点 popover 身份/锚点
};

type PageSelection = { kind:'agent'|'file'|'architecture-node'; id:string };
type PagePopover = { nodeId:string; anchor:'node'|'canvas'; pinned:boolean };
```

- `MainState` 是**唯一**控制页面布局/替换的状态；不得再用 `activeRegion` 作为顶层。
- `Page` 是**单类型页面**；`Page.tabs` 全为同一 `PageType`；不同类页签永不同栏。
- `Dual` 必须两侧 Page 均非空；任一 Page 空 → 收敛 Single/Empty（§5.3）。
- `Transition` 只在跨类型替换时存在；同类型打开/聚焦不创建 transition。
- **scene 只存可序列化 UI 状态**（身份/active/scroll/selection/draft/selectedNode/popover）；**禁止** API 响应、文件内容、HTML、命令结果、DOM/节点实例或任何渲染数据。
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
| DecisionPage | `decision` | 拍板列表触发的单条 DecisionRequest 页面（D-xxxx；summary/options/evidence/actions） | `decision:<workspaceId>` | 其他 D-xxxx（同类型 tabs，≤10；见 §10.7） |

- **不同类页签绝不能同栏**：File/Agent/Architecture/Decision 永不混排；跨类型只能通过**目标 Page 替换**。
- 同一 Page 内 tabs 必须同 type；每 Page 的 activeTab 唯一；每 Page tabs ≤10。
- **用户已拍板：Page 保留同类型 tabs**：不是全局 tab，只是该 Page 内的同类型页；File 可多文件、Agent 可多 Agent、Architecture 可多 workspace；仍严格同类型，不混栏。
- 同类型 tab 命中：同 identity 聚焦现有 tab；否则追加；每 Page ≤10。

### 4.2 PageScene（每页自己的现场，只存状态）

- **允许字段**：`pageType`、`identity`、`tabIds`（身份列表）、`activeTabId`、每 tab 的 `scroll`、`selection`（身份）、`draft`（未提交文本）、`selectedNodeId`、`popover`（node/anchor/pinned）。
- **禁止字段**：API 响应/实体对象、文件内容或编辑器 buffer、HTML/outerHTML、命令结果/日志正文、DOM 节点/事件对象、图片/二进制、渲染缓存。
- 类型附加状态：
  - FilePage：每 tab 滚动位置、（可选 P0）selection 光标/行号；不含文件文本。
  - AgentPage：滚动位置、选中消息/文件引用 id、composer 草稿；不含消息内容。
  - ArchitecturePage：缩放/平移、选中节点 id、popover 身份；不含节点/边数据。
- 现场**不跨重启持久化**（P0）；见 §6。
- scene 只是**恢复提示**：恢复时必须按 identity 重新拉数据，拿到数据后再套 scroll/selection/draft/popover；不得先渲染 scene 里的旧数据。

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
- 退出后旧 Page 的 tabs/内容不再存在于 MainState；旧 Page 现场写入内存 archive（仅 scene 状态，不含渲染数据）。
- `reduced-motion`：cooling/exiting 视觉时长 0，但 scene 保存/状态替换逻辑仍执行。
- 同类型目标不进入 cooling：直接加/聚焦 tab，旧 active tab 留为同 Page 背景页签（这是页内导航，不是跨类型替换）。

### 5.2.1 现场恢复生命周期（saved → restoring → active）

当用户再次触发到**同一 page identity**、且 archive 有该 identity 的 scene：

```text
archive.scene(saved)
  → new Page status = restoring      // 目标槽位先建 Page，显示 loading/骨架
  → re-fetch by identity             // 按 tabIds/activeTabId 重新拉文件/Agent/架构数据
  → data ready                       // 不得先渲染旧数据
  → apply scene state                // scroll/selection/draft/popover/selectedNode
  → status = active                  // activeSide=目标；source 保持
```

- `restoring` 期间：Page 只显示 loading/骨架与目标 tab 标题；不允许把 scene 的旧内容当数据渲染。
- 数据拉取失败/identity 不存在：丢弃该 scene，Page 转 fresh 或错误态（按页面错误规范），不阻塞源页面；不伪造数据。
- 恢复只发生在**新建 Page** 时；如果目标类型/identity 的 Page 已存在，只聚焦现有 Page，不再从 archive 恢复（避免覆盖当前状态）。
- 成功恢复后从 archive **consume** 该 scene（移除），避免下次重复恢复过期状态；页面再次冷却时重新保存。
- `restoring` 不是跨类型替换 transition；不改变源 Page，不阻塞源 Page（目标侧 loading 独立）。
- P0 默认 loading 可见（不隐藏网络/解析耗时）；reduced-motion 只影响动画，不影响 loading。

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

identity（只存身份，不含内容）:
  architecture:  <workspaceId>              // 例 Chorus
  agent:         <agentId>                  // 例 workspace-agent
  file:          <workspaceId>:<path>       // 例 Chorus:src/desktop/renderer/shell/shell.js

示例:
  chorus.pageScene.v1:architecture:Chorus
  chorus.pageScene.v1:agent:workspace-agent
  chorus.pageScene.v1:file:Chorus:src/desktop/renderer/shell/shell.js
```

- 写入时机：目标 Page 进入 `saved` 时；保存**当前 Page 的 scene 状态**（tabIds/activeTabId/scroll/selection/draft/selectedNode/popover）。
- **禁止写入**：API 响应、文件内容/buffer、HTML、命令结果/日志正文、DOM/节点实例、图片/二进制、渲染缓存。scene 必须可 JSON 序列化且通过 purity 测试。
- 内存 archive：`Map<sceneKey, PageScene>`；P0 **LRU 最多 8 个 scene、单 scene ≤8KB、总预算 ≤64KB**；命中/写入 touch，超限淘汰最久未用；不立即删除旧 Page，直到恢复/失败/LRU。
- P1 storage namespace：`chorus.pageScene.v1`（若未来持久化；P0 不写）。
- MainState 若未来持久化：`chorus.mainState.v1`（P0 不写；见 §6.3）。

### 6.2 恢复：先拉数据、loading、再套状态

- 恢复入口：**新建 Page** 时，若 `pageType + identity` 在内存 archive 中有 scene，则 Page 以 `status='restoring'` 创建。
- 恢复顺序（不可反）：
  1. 用 `tabIds/activeTabId` 重建 Page tab 外壳（只显示标题/loading）；
  2. 按 identity 重新拉取 active tab 数据（文件/Agent/架构）；背景 tabs 可 lazy 拉取；
  3. active tab 数据 ready → 应用该 tab 的 `scroll/selection/draft/selectedNode/popover`；
  4. `status='active'`；背景 tab 激活/加载后各自应用自己的 scene；
  5. 成功恢复后 archive **consume** 该 scene；失败则丢弃 scene（页面 fresh/错误态）。
- 只恢复**同 session、同 workspace、同 page identity**；不跨重启；不跨 workspace。
- scene 不是数据源，不得在数据 ready 前渲染旧内容；loading 必须可见（不隐藏网络/解析耗时）。
- 若目标 Page 已存在（同 type+identity）→ 只聚焦现有 Page，不从 archive 恢复，避免覆盖当前状态。
- 恢复期间源 Page 不变；`restoring` 不算跨类型 transition；源可用。

### 6.3 P0 持久化（已拍板）

- **P0 不跨重启持久化**：MainState、Page tabs、scene archive 均在内存；刷新回 `Empty`。
- `chorus.mainState.v1`、`chorus.pageScene.v1` 仅作为 P1 key 预留；P0 不写 localStorage。
- 现场恢复：**同会话内按 identity 恢复（内存）**；刷新/重启不恢复。
- 约束一句话：**scene 只存可序列化 UI 状态标识，绝不存渲染数据；恢复先按 identity 拉数据并 loading，再套状态；源页面永不替换。**

## 7. Dual 复合状态 / 关闭 / 窄窗 / 空态

### 7.1 Dual 复合状态

- `left/right` Page 均非空；`activeSide` 是当前焦点；一个 Page `active`，另一个 `background`（transition 时目标 `cooling/saved/exiting`；恢复时目标 `restoring`）。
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
11. PageScene 只由 pageType+identity 索引；**只含可序列化 UI 状态标识**；禁止 API 响应/文件内容/HTML/命令结果/DOM；P0 不写 localStorage；不跨重启。
12. 恢复必须 `saved → restoring →（重新拉数据/loading）→ active`；数据未 ready 不得套/渲染旧数据；失败丢弃 scene。
13. archive 同会话内存 + LRU（≤8 scene、单 scene ≤8KB、总 ≤64KB）；恢复成功 consume，失败丢弃。
14. 触发只由用户动作产生，渲染/数据刷新不得自动替换页面。

## 9. v0.4 作废与 legacy 映射

| v0.4 旧规则 | v0.6 替代 |
|---|---|
| Activity 按钮 = 打开页面到 activeRegion | Activity 只切 sidebar；不产生页面触发 |
| `activeRegion` 顶层模型 | `MainState` 顶层；Page 是单位 |
| sidebar 条目直接替换 activeRegion 的 type | sidebar = Trigger；source=active Page；target=另一侧；source 永不替换 |
| 跨类型立即整区替换 | 目标 Page cooling→saved→exiting→replace；源保留 |
| 同类型 tabs 在 region | Page 内同类型 tabs（已拍板）；跨类型不同栏 |
| v0.3 对侧保留异类后台页签 | 仍作废；目标页整体退出 |
| 窄窗合并 activeRegion 类型 | Dual→Single(active Page)；另一页冷却/exit |
| `chorus.mainState`/Page scene 持久化 | P0 内存；P1 key 预留 |

- 旧 hash/页面、F12/主题/批注板保留；sidebar/文件树/内容视图可复用，但 state 层重写。

## 10. 用户已拍板（P0 定稿约束）

### a) 每个分页面内部是否保留同类型页签？

- **已拍板：保留**。FilePage 可多文件、AgentPage 可多 Agent、ArchitecturePage 可多 workspace；仍严格同类型，不混栏。
- Page 状态包含 `tabs/activeTab`；冷却快照保存整页 tab 身份与 active；恢复时重建 tab 外壳。

### b) 被替换页面现场再次触发时是否恢复？

- **已拍板：恢复，但只保留状态，不保留渲染数据。** scene 只含 page/tab identities、activeTab、scroll、selection、draft、selectedNode/popover 等可序列化状态；**禁止 API 响应、文件内容、HTML、命令结果、DOM**。
- 恢复时按 identity **重新拉数据并 loading**，数据 ready 后再套 scene；失败丢弃 scene。
- P0 **同会话内存恢复，不跨重启持久化**；scene archive LRU（≤8 scene、单 scene ≤8KB、总 ≤64KB）；恢复成功 consume。
- 一句话约束：**scene 只存可序列化 UI 状态标识，绝不存渲染数据；恢复先按 identity 拉数据并 loading，再套状态；源页面永不替换。**

### 剩余实现确认（非用户开放点）

- 具体 loading 骨架/冷却时长由 visual/dev 在 P0 实现时定；不得改变状态机顺序与 source 保护。
- 若后续要跨重启恢复，需另开 P1 设计（`chorus.mainState.v1`/`chorus.pageScene.v1`），P0 不写 localStorage。

### 10.3 v0.7 修订（task-144，覆盖 §4/§5 冲突处）

**范围**：Intent Contract 全主区、AgentPage 单 agent + 详情页签、文件树 workspace 跟随、文件树/Agent 切换/主区对应关系。**Intent Confirm 的业务事件/权限/审计/存储不在此文定义**，由 product-architect 负责。

#### 10.3.1 外层 Surface

```ts
type Surface =
  | { kind: 'pages'; main: MainState }
  | { kind: 'contract'; returnTo: MainState; contractId: string };

type MainState = Empty | Single(Page) | Dual(left,right,activeSide);
```

- 左栏 IC：`Surface.pages → Surface.contract`；Contract **占满主区**，不是 Page、不是右侧抽屉。
- Contract 打开时 `returnTo` 保存原 MainState；关闭/返回恢复原布局与 activeSide，**不替换页面**。
- Contract 打开时是否允许侧栏导航：**A6 已确认**——点其他 Activity 先关闭 Contract/恢复 pages，再切到该 Activity；不是 no-op。
- Contract 的确认/评论业务由 product-architect 定义；UI 只承载入口/状态占位。

#### 10.3.2 Page 与 tabs

```ts
type AgentPage = {
  type:'agent'; agentId:string; workspaceId:string|null;
  tabs: AgentDetailTab[]; activeTabId:string;
  status:'active'|'background'|'cooling'|'saved'|'exiting'|'restoring';
  scene: PageScene;
};

type AgentDetailTab = {
  id: `agent-detail:${string}:${'overview'|'session'|'files'}`;
  type:'agent-detail'; kind:'overview'|'session'|'files'; title:string;
};
```

- **AgentPage 只绑定一个 agent**；tabs = 该 agent 的详情页签；**取消一个 AgentPage 内多个 agent tabs**。
- 暂定 detail tabs：**概览 / 会话 / 文件引用**（A1 待拍板）。
- FilePage：保留同 workspace 多文件 tabs（A4 待拍板）。
- ArchitecturePage：建议单 workspace，不再多 workspace tabs（A5 待拍板）。
- AgentPage 的 `identity = agent:<agentId>`；切换 detail tab 不改变 Page identity。

#### 10.3.3 触发规则（按 type + identity，源永不替换）

| 当前状态 | 目标 | 规则 |
|---|---|---|
| Empty | Agent/File/Architecture | Single(target Page) |
| Single Page | 同 type + 同 identity | 聚焦现有页；Agent 可切到目标 detail tab；File 可加/聚焦文件 tab |
| Single AgentPage | 同 type + **不同 agentId** | 不能加 agent tab；`canFitDual` → Dual(source, target Agent)；否则 no-op；源不替换 |
| Single FilePage | 同 type 不同文件 | 同 workspace → 加/聚焦 FilePage tab；不同 workspace → 按不同 identity 建 Dual/no-op |
| Single ArchitecturePage | 同 type 不同 workspace | 建议建 Dual 或 no-op；不向同 Page 加异 workspace tab（A5） |
| Single Page | 类型不同 | 既有规则：`canFitDual` → Dual；否则 no-op；源不替换 |
| Dual | 目标侧可承载同 identity | 聚焦/页内 detail tab；Agent 不新增 agent tab |
| Dual | 目标侧 Agent 不同 agentId | **替换目标 AgentPage**（cooling→saved→exiting→replaced）；源侧不变 |
| Dual | 目标类型/目标 identity 不同 | 替换目标 Page（既有 lifecycle）；源侧不变 |

- **源页面始终不替换**；只有目标槽位可以替换。
- Agent 切换不再产生“多 agent tabs”；不同 agent 必须成为另一个 Page（Dual）或替换目标 Page。
- 同类型不同 identity 不能当作“同 type tab”；FilePage 的多文件是唯一保留的同类型多 tab 例外（A4）。
- 冷却/保存/退出/替换、窄窗、关闭、scene restore 沿用 v0.6。

#### 10.3.4 文件树 workspace 上下文

```ts
type WorkspaceContext = {
  currentWorkspaceId: string;        // 默认 Chorus
  activeAgentWorkspaceId: string|null; // 来自 active AgentPage
  fileTreeWorkspaceId: string;       // 派生
};

fileTreeWorkspaceId =
  activeAgentWorkspaceId ?? currentWorkspaceId;
```

- 默认文件树显示 **Chorus 当前工作区**。
- 当 active/当前 Page 是 AgentPage，且该 agent 的 `workspaceId` 属于另一工作区 → 文件树切到该 workspace。
- Agent 的 workspace 为 `null`/shared → fallback `currentWorkspaceId`（A7）。
- 文件树点文件 → 以 `fileTreeWorkspaceId` 触发 FilePage；source=当前 active Page；按 §10.3.3 决定目标页。
- 切到 File/Architecture 或其他 Agent 后，是否回到 currentWorkspace / 跟随最后 agent workspace：A2/A3 待拍板；原型用“active Agent 优先，离开 Agent 回 currentWorkspace”演示。
- 手动切换 workspace 与 active Agent 异 workspace 冲突：待拍板（A3）；不得静默覆盖用户选择，需显式提示。

#### 10.3.5 v0.7 不变量

1. `AgentPage` 只含一个 agent；绝不出现多个 agent tabs。
2. AgentPage tabs 全是 `agent-detail`，且都属于该 agent。
3. Contract 打开不改 `returnTo` 页面；关闭恢复原 MainState/activeSide。
4. 任何触发源 page 不被替换；不同 agent 只能替换目标 Page 或建 Dual/no-op。
5. 文件树 root = active Agent workspace 优先，否则 currentWorkspace；FilePage 使用该 workspace。
6. FilePage 多文件 tabs 仅在同 workspace；跨 workspace 不混 tab。
7. 冷却/保存/退出/替换/窄窗/关闭/scene 规则沿用 v0.6。
8. 原型只作 UI 输入，不定义 Intent Confirm 业务事件/权限/存储（product-architect）。

#### 10.3.6 待用户拍板（A1–A7，见 Intent Contract）

- A1 Agent detail tabs 集合（推荐概览/会话/文件引用）。
- A2 active Agent 离开后文件树是否回 currentWorkspace（推荐回）。
- A3 手动切 workspace 与 active Agent 冲突（推荐 Agent 优先，直到失活）。
- A4 FilePage 是否保留多文件 tabs（推荐保留）。
- A5 ArchitecturePage 是否单 workspace（推荐单 workspace）。
- A6 Contract 打开时侧栏导航行为（推荐先返回 pages 再导航）。
- A7 Agent 无 workspace/shared 时文件树 fallback（推荐 currentWorkspace）。

#### 10.3.7 UI/验收拆分（v0.7，后续）

| 任务 | 内容 | 验收 |
|---|---|---|
| UI-47 Surface/Contract | 外层 Surface；IC 全主区 Contract；returnTo/关闭恢复 | 打开/关闭不丢页面；全宽；无右侧抽屉 |
| UI-48 Agent 单实体 | AgentPage 单 agent + detail tabs；移除多 agent tabs | 单 AgentPage 不出现第二 agent tab；切换 detail 不动 Page |
| UI-49 导航 identity | Trigger 按 type+identity；不同 agent 建 Dual/替换目标；源保留 | Agent 切换目标正确；源不变；无多 agent tabs |
| UI-50 文件树 context | 文件树 workspace 跟随 active agent；文件触发 FilePage | Atlas/Chorus 切换；文件树 root；FilePage workspace |
| UI-51 验收/退场 | 窄窗/关闭/scene 回归；原型截图；旧多 agent tabs 删除 | 全量场景；用户点检 |

### 10.4 v0.8 单例页面（task-147，覆盖旧触发/多 tabs 冲突）

**根因**：v0.7 触发按 type+identity 决定“加 tab / 建 Dual / 替换目标”，但没有全局类型唯一性；同类型不同 identity 仍可能建第二个同类型 Page，交错点击会把文件加到错误侧。v0.8 把**每种 PageType 最多一个**提升为顶层不变量。

#### 10.4.1 唯一性不变量

```text
countPagesOfType(File) <= 1
countPagesOfType(Agent) <= 1
countPagesOfType(Architecture) <= 1
Dual: left.type != right.type
Dual: 两个 Page 类型不同；activeSide 指向存在的一侧
```

- FilePage 唯一；多个文件 = 该页 tabs，不是多个 FilePage。
- AgentPage 唯一；不同 agent identity = in-place 替换该页（或替换它在 other side 的位置），不新增第二个。
- ArchitecturePage 唯一；不同 workspace = in-place 替换该页。
- 任何触发后不得出现同类型 Dual、两 FilePage、两 AgentPage、两 ArchitecturePage。

#### 10.4.2 触发算法（目标类型存在 / 不存在）

```text
findPageByType(T)
if exists:
  existing = 唯一 T Page; side = sideOf(existing)
  File:          add/focus file tab in existing FilePage; activeSide = side
  Agent:         same identity ? focus/detail : replace existing.agent in place (archive old scene)
  Architecture:  same workspace ? focus : replace existing.workspace in place
  return                      // 不新建第二页
else:
  Empty  -> Single(target)
  Single -> canFitDual && target.type != source.type ? Dual(source, target) : no-op
  Dual   -> replace OTHER side with target; source 不变
```

- **目标类型已存在**：无论它在 source side 还是 other side，只更新/聚焦那唯一 Page；不新建、不加第二个同类型 Page。
- **目标类型不存在**：Empty 建 Single；Single 可承载建 Dual；Dual 只能替换**对侧**（不能三页）。
- **FilePage**：目标类型 File 已存在 → 加/聚焦 file tab；绝不新建第二个 FilePage。
- **AgentPage**：不同 agent → in-place 替换唯一 AgentPage（保存旧 agent scene）；不新增 agent tab，也不新增第二个 AgentPage。
- **ArchitecturePage**：不同 workspace → in-place 替换唯一 ArchitecturePage。
- **源保护**：跨类型目标不替换 source；目标类型已存在时更新既有 Page；Agent in-place 替换是 singleton 语义，不是“新建目标页替换 source”。

#### 10.4.3 交错点击回归（必须）

| 场景 | 期望 |
|---|---|
| Agent A → Agent B | 唯一 AgentPage in-place 变 Agent B；仍 1 个 AgentPage |
| Agent A → File 1 → File 2 | Dual(Agent, File)；FilePage 只有 1 个，File 2 加 tab；A 保留 |
| File 1 → File 2 → Agent A → File 3 | 唯一 FilePage tabs（1,2,3）+ 唯一 AgentPage；无第二 FilePage |
| Agent → File → Agent B → File 2 | AgentPage in-place 变 B；FilePage 保留并加 tab；仍各 1 |
| Dual(File,Agent) → Architecture | 目标类型不存在 → 替换对侧；结果双类型，source 保留 |
| 任意顺序 | `count(file)<=1, count(agent)<=1, count(architecture)<=1`；Dual types distinct |

#### 10.4.4 关闭/窄窗/scene

- 关闭唯一 Page 最后 tab → Page 移除；Dual→Single/Empty；不会生成同类型双页。
- 窄窗 Dual→Single(active)；不自动重建第二页。
- Agent in-place 替换：旧 agent scene archive，新 agent 用自身 scene；FilePage scene 含全部 file tabs/active/scroll。
- Contract 全主区、文件树跟随 active Agent workspace、Agent detail tabs、A1–A7 全部沿用 v0.7。

#### 10.4.5 已确认规则（B1–B5 为 singleton 必然结果）

- **主区最多两页；Agent 类型最多一个**。source 保护 = 不另开目标 Page 替换 source。
- B1 唯一 AgentPage 是 source 时，打开另一个 Agent 必须原地更新该 AgentPage；这是 singleton 自身更新，不是“源页面不替换”的例外。
- B2 目标类型已存在但位于 other side 时，更新它并 activeSide=该 side。
- B3 Agent/Architecture identity 更新走 cooling/saved→替换；File tab 即时。
- B4 旧 agent scene archive，新 agent 独立恢复。
- B5 Dual 第三类型一定替换对侧，不允许三页/同类型双页。

#### 10.4.6 Activity 栏“数据/模型”占位（task-149）

- Activity 顺序：`Workspace | Architecture | 数据 | 模型 | Intent(IC)`；图标为最小线框占位，label 用 `数据`/`模型`（图标按钮 tooltip/aria，侧栏标题可见）。
- **数据**：点击只切左侧栏；空态“暂无内容 / 未规划”；不新增主区 Page、不触发/替换 MainState、不伪造数据/卡片。
- **模型**：点击只切左侧栏；空态“未接入”；边界为“设置模型 / 统计 token”；当前无 API，不显示统计、不伪造数据。
- 选中态、窄窗、键盘行为沿用最小 Activity；Activity 仍不是页面触发（§7.4/§10.3）。
- 不改变 Intent/Agent/File/Architecture 状态机、A1–A7、Contract 全主区、文件树跟随、scene。
- 待用户拍板：最终图标形状/是否常显文字 label；当前用线框图标 + tooltip/侧栏标题。

#### 10.4.7 UI 拆分（v0.8）

| 任务 | 内容 | 验收 |
|---|---|---|
| UI-52 Singleton 状态层 | countPagesOfType/唯一性校验；Dual 双类型断言；FilePage tabs | 任意序列类型计数 ≤1；Dual 不同类 |
| UI-53 Trigger v0.8 | 目标类型存在→in-place/加 tab；不存在→Single/Dual/替换对侧 | Agent 替换；File tabs；第三类型替换对侧 |
| UI-54 交错回归 | R1–R4/任意顺序；File 删除同步；Agent scene | 无两 FilePage/AgentPage；删除只影响唯一页 |
| UI-55 验收/退场 | 全量截图/L6；旧 v0.7 多 agent/双 File 路径删除 | 用户点检 |

### 10.5 v0.9 Activity/Sidebar 所有权（task-152）

**问题**：IC 打开 Contract 后仍能看到前一 Activity 的左栏，UI 状态串台；每个 Activity 没有自己的 sidebar owner；pane tabbar 的 `main-sidebar-toggle` 让左栏展缩与 Activity 所有权混淆。

#### 10.5.1 模型

```ts
type ActivityId = 'workspace' | 'decisions' | 'architecture' | 'data' | 'model' | 'intent';

type SidebarOwner =
  | 'workspace'      // Agents/Files tabs
  | 'decisions'      // 拍板列表：D-xxxx/阻塞分组/筛选
  | 'architecture'   // workspace list
  | 'data'           // 空态：暂无内容/未规划
  | 'model'          // 空态：未接入；设置模型/token 边界
  | 'intent';        // Contract list / empty

type SidebarState = {
  owner: SidebarOwner;       // 必须等于 activity（contract 时 intent）
  view: Record<string, unknown>; // 各 Activity 自己的 tab/scroll/filter/selected
};

type AppState = {
  // v0.11：只有 pages / contract 两个 surface；拍板不是 surface，DecisionPage 属于 main pages
  surface: 'pages' | 'contract';
  main: MainState;
  activity: ActivityId;
  sidebar: SidebarState;
  previousActivity?: ActivityId;     // 打开 Contract 前
  previousSidebar?: SidebarState;    // 打开 Contract 前
  returnTo?: MainState;              // 打开 Contract 前的 pages
};
```

#### 10.5.2 不变量

1. **`sidebar.owner === activity`**；除了 `surface=contract` 时强制 `activity=intent`、`sidebar.owner=intent`。
2. **每个 Activity 只渲染自己的左栏**；切换 Activity 时替换整个左栏内容，不保留/不串入上一 Activity 的 DOM/数据/滚动。
3. **Contract ⇔ Intent Activity**：打开 Contract 同时设置 `surface=contract`、`activity=intent`、`sidebar.owner=intent`；IC 左栏显示契约列表或空态。
4. **返回恢复**：关闭 Contract 恢复 `previousActivity` + `previousSidebar`（tab/scroll/filter/selected）+ `returnTo` MainState；不得重置为默认 Activity。
5. **Contract 打开期间，其他 Activity 点击按 A6 处理**：先关闭 Contract、恢复 pages/MainState，再切到被点击的 Activity 及其专属左栏；不得出现 Contract 主区 + 非 IC 左栏，也不是 no-op。
6. **IC 左栏空态**：契约列表为空时显示“暂无契约/空态”，不显示其他 Activity 内容；空态仅展示，**不提供“新建契约”入口（用户未要求）**；列表有契约时选中项与 Contract surface 同步。
7. **移除 `main-sidebar-toggle`**：pane tabbar 只保留 tabs/页面操作，不再承载“展缩左栏”；左栏归属由 Activity 决定，不再由 pane 按钮控制。
8. **Sidebar view 默认保留粒度**：同一 Activity 内保留可序列化 view（workspace tab、architecture filter/scroll、data/model 无需、intent selected/scroll）；切换到另一 Activity 用该 Activity 自己的 view；无保存则用默认（workspace Agents、architecture list、data/model 空态、intent 首项/空态）。不把上一 Activity 的 view 带入新 Activity；P0 仅内存，不跨重启。

#### 10.5.3 Activity 与左栏映射

| Activity | 左栏 owner | 内容 | 主区 |
|---|---|---|---|
| workspace | workspace | Agents/Files tabs | pages |
| decisions | decisions | 拍板列表（D-xxxx、阻塞/可后置、筛选、badge 22/13） | pages（不触发；点列表项才开 DecisionPage） |
| architecture | architecture | workspace list | pages |
| data | data | 空态“暂无内容/未规划” | pages（不变） |
| model | model | 空态“未接入；设置模型/统计 token” | pages（不变） |
| intent | intent | 契约列表/空态；选中项与 Contract 同步 | contract（全主区） |

- Activity 点击：普通切换仅改 `activity` + `sidebar`，不触发/替换 MainState；**拍板 Activity 也一样只切左栏**；IC 是唯一同时切 Surface 的 Activity。
- **v0.11 取消 `surface='decisions'`**：DecisionPage 是普通 Page，进入 `main: Empty|Single|Dual`；不存在“拍板全主区 surface”。
- **Contract 打开时点其他 Activity（A6）**：先 `closeContract` 恢复 pages/MainState（不恢复 previous Activity 作为最终选中），再切到被点击的 Activity 及其 sidebar；不是 no-op。
- Contract 返回按钮：`closeContract` → pages + previous activity/sidebar + returnTo MainState。
- 打开 Contract 前必须保存 previous；重复打开 IC（已 contract）no-op。

#### 10.5.4 与 v0.8 的关系

- v0.8 的 PageType singleton、Dual 双类型、FilePage tabs、Agent in-place、Contract 全主区、文件树跟随全部保留。
- v0.9 只新增 Activity/Sidebar 所有权与 Contract/IC sidebar 同步；不改 v0.8 的 page 触发规则。
- 删除 `main-sidebar-toggle` 不得影响 tabs/关闭/窄窗/scene。

#### 10.5.5 原型行为一致性（task-152 追加）

- **手写 HTML 原型只做视觉/布局/交互意图讨论，不能作为行为验收。**
- 涉及交互行为（Activity/Sidebar、Contract、trigger、scene 等）必须在**真实 app** 或**使用同一 state/trigger 模型的回放/测试 harness** 验证；原型截图只是视觉证据。
- 原型 README 必须列“与 app 的已知行为差异/未实现项”；不得把原型行为当 app 行为，也不得声称 parity。
- 当前 task-152 批注（IC 看到其他 Activity 左栏、pane toggle）就是原型/验收传递损失的证据；后续行为验收不得只依赖手写 HTML。

#### 10.5.6 已确认与默认

- **A6 已确认**：Contract 打开时点其他 Activity = 先关闭 Contract/恢复 pages，再切到该 Activity 及其专属左栏；**不是 no-op**。
- **IC 空态**：只显示“暂无契约/空态”，**不提供“新建契约”入口**（用户未要求）。
- **Sidebar view 默认保留**：同 Activity 内保留可序列化 view；切换到其他 Activity 用其自己的 view；无保存用默认；不把上一 Activity view 带入。P0 仅内存，不跨重启。
- `main-sidebar-toggle` 在真实 app 的删除由 dev 实施；设计已移除，src 未改。
- 真实 app 行为回放/验收方案何时接入（UI-60 之后）。

#### 10.5.7 UI 拆分（v0.9）

| 任务 | 内容 | 验收 |
|---|---|---|
| UI-57 Sidebar ownership | `activity/sidebar.owner` 状态、按 Activity 渲染、禁止串台 | 切 Activity 左栏完全替换；Contract 时只有 IC 左栏 |
| UI-58 IC sidebar + contract sync | IC 契约列表/空态；选中项与 Contract surface 同步 | 列表/空态；打开 Contract 同步；返回恢复 |
| UI-59 返回恢复 | previousActivity/previousSidebar/returnTo | 打开前 Activity/tab/scroll 恢复 |
| UI-60 移除 toggle/验收 | 删除 `main-sidebar-toggle`；行为回放/README 差异 | pane tabbar 无 toggle；真实 app 回放通过 |

### 10.6 v0.10 / UI Chrome v1.0：Activity 左栏展缩 + Tooltip/Hover

#### 10.6.1 Activity bar 左栏展缩按钮

- **位置**：Activity bar **顶部**，位于 WS 图标之前；按钮下方用 1px divider 与 Activity 组分隔；不进入主区、不进入 pane tabbar。用户已确认顶部方案，底部方案废弃。
- **形状**：36×36 图标按钮；展开态用 chevron-left（指向左，表示可收起），折叠态用 chevron-right（指向右，表示可展开）；同一按钮切换，不新增第二个按钮。
- **状态**：`sidebar.collapsed: boolean`；默认展开；展开/折叠只改左栏可见性，不改 `activity`、`sidebar.owner`、`MainState`、Contract surface。
- **tooltip/aria**：
  - `aria-expanded="true|false"`；`aria-controls="workspace-sidebar"`；`aria-label="折叠左栏"` / `"展开左栏"`；`data-tooltip` 同文案；必须走 PRI-14（`.c-tooltip`/`role=tooltip`，hover + 键盘 focus 显示），**禁止原生 `title`**。
  - 按钮本身有可见图标 + aria-label；tooltip 不承载唯一信息。
- **折叠后 Activity 切换**：**task-193 覆盖**——collapsed 时点击任意 Activity（含当前项）应**自动展开左栏并切换 owner**；expanded 时只切 owner；窄窗 forced 时不可展开；展开后显示当前选中 Activity 的专属左栏（IC 时显示契约列表）。拍板 Activity 只切左栏，不打开 DecisionPage，不把上一 Activity 的左栏内容带入。
- **Contract/IC**：`surface=contract` 时左栏 owner=intent，展缩按钮同样适用；折叠只隐藏 IC 左栏，Contract 主区仍全宽；展开恢复 IC 契约列表/空态；返回 pages 保留当前折叠状态。
- **窄窗**：`<900` 自动折叠（forced），按钮仍显示但 `aria-disabled=true`，tooltip/aria 文案“窄窗自动折叠”；窗口恢复后回退到用户手动折叠状态，不把 forced 写成用户偏好。
- **持久化**：P0 仅内存（刷新重置），不写 localStorage；后续持久化需另立。
- **禁止**：不得恢复 pane tabbar 的 `main-sidebar-toggle`；左栏展缩只能由 Activity bar 的该按钮或 Activity 自己 affordance 控制。

#### 10.6.2 UI chrome v1.0：Tooltip / hover

- 统一规则见 [`frontend-tooltip-hover-v1.md`](frontend-tooltip-hover-v1.md)：
  - **禁止原生 `title=` 作为 tooltip**；所有说明走 **PRI-14**（`.c-tooltip`、`role="tooltip"`、`aria-describedby`、hover + focus 显示、Esc 关闭、不承载唯一信息）。
  - hover 只允许设计系统定义的状态（背景/边框/颜色/透明度/光标/focus-visible）；**不允许** hover 才出现的内容、动作、布局位移或原生系统 tooltip。
  - Activity 图标、文件 tab close、truncated text、icon button 等纳入统一替换清单。
- 原型必须用自定义 `.c-tooltip` 演示；原型 README 列与 app 差异；真实 app 验收需走同一 chrome 规则。

#### 10.6.3 不变量

1. `sidebar.collapsed` 与 `activity/sidebar.owner/surface` 正交；展缩不改 Activity/MainState。
2. 折叠时点击 Activity 自动展开并切 owner（task-193 覆盖 v0.10 的“保持折叠”）；expanded 时只切 owner。
3. Contract 打开时折叠只影响 IC 左栏，不影响 Contract surface；返回 pages 保留折叠。
4. 窄窗 forced collapse 与用户偏好分离；恢复窗口回退用户状态。
5. Activity bar 展缩按钮是唯一 chrome 展缩入口；pane tabbar 无 `main-sidebar-toggle`。
6. 原生 `title` 0 容忍；PRI-14 是唯一 tooltip 实现。

#### 10.6.4 已确认与默认

- **按钮位置：顶部（用户已确认）**；位于 WS 前，底部方案废弃。
- 折叠后点 Activity：**task-193 用户改口：自动展开并切 owner**（覆盖 v0.10 “保持折叠”）；窄窗 forced 优先。
- 窄窗 `<900`：**forced collapse，按钮 disabled，无 overlay**（用户确认）。
- 折叠状态：**P0 仅内存**，不写 localStorage/layout（用户确认）。
- `main-sidebar-toggle` 在真实 app 的删除由 dev 实施；设计已移除，src 未改。
- 原生 title 清零与 PRI-14 迁移由 dev UI-62 实施；本次不改 src。

#### 10.6.5 UI 拆分（v0.10 / UI chrome v1.0）

| 任务 | 内容 | 验收 |
|---|---|---|
| UI-61 Activity bar 展缩 | 按钮位置/图标/aria/tooltip/state/窄窗/Contract/Activity 切换 | 折叠/展开不串 Activity；Contract 可折叠；窄窗 forced |
| UI-62 Tooltip/Hover chrome | 移除所有原生 title；PRI-14 统一；hover 允许/禁止清单 | 原生 title=0；键盘 focus 显示；hover 无内容/布局突变 |

### 10.7 v0.11：Activity `拍板` + DecisionPage（task-177）

#### 10.7.1 核心裁决

- **拍板不是 surface**：不存在 `surface='decisions'`；`surface` 仍只有 `pages|contract`。
- **Activity `拍板` 只切左栏**：`activity='decisions'`、`sidebar.owner='decisions'`、`surface='pages'`；`main` 完全不变。点击 Activity **不打开/聚焦/替换任何页面**。
- **列表项才是触发源**：左栏 D-xxxx 行点击/Enter 是 `openDecision` 有向触发，targetType=`decision`，targetView=`decision:<workspaceId>:<decisionId>`；按 §3 的 Single/Dual 规则打开或聚焦 DecisionPage。
- **DecisionPage 是普通 Page**：与 File/Agent/Architecture 一样参与 `Empty|Single|Dual`、Dual 双类型、冷却/替换、关闭/窄窗/恢复；不再是“全主区例外”。

#### 10.7.2 类型

```ts
type DecisionPageTab = {
  id: `decision:${workspaceId}:${decisionId}`; // tab 身份
  type: 'decision';
  workspaceId: string;
  decisionId: string;   // D-0001
  title: string;        // `D-0001 · 标题`
};

// Page.identity = `decision:<workspaceId>`；Page.type='decision'
// Page.tabs 为 DecisionPageTab[]（≤10，全部同 type）
```

- **每种 PageType 仍 singleton**：一个 MainState 中最多一个 DecisionPage；**DecisionPage 内允许多个 D-xxxx tabs**（不是多个 DecisionPage）。
- **设计裁决：为什么多 tabs 而不是单 D 单页**：
  1. 用户需要横向比较 D-0001/D-0003/D-0005 的推荐/风险，单 D 页面会每次跨类型替换、丢失现场；
  2. v0.8 已拍板“同类型 Page 内保留同类型 tabs”，decision 与 file/agent 同构，复用同一规则与测试；
  3. 左栏列表仍是唯一入口/筛选源；页面 tabs 只表示“已打开/最近查看的 D-xxxx”，不复制完整 22 条列表。
- 同 identity tab 命中：聚焦已有 tab，不重复添加；新 D 追加；Page ≤10；满 10 toast。
- 关闭最后一个 decision tab → DecisionPage 消失；Dual 收敛 Single/Empty（§7）。

#### 10.7.3 打开/聚焦状态机

| 当前 MainState | 事件（列表项 D） | 条件 | 结果 | 说明 |
|---|---|---|---|---|
| Empty | `openDecision(D)` | — | Single(DecisionPage[tabs:[D]]) | 新页面 |
| Single(DecisionPage) | `openDecision(D2)` | 已存在 D2 tab | 聚焦 D2 tab；页面不变 | 不新建页 |
| Single(DecisionPage) | `openDecision(D2)` | 新 D2 | 加 tab（≤10）并聚焦；页面不变 | 同类型 tabs |
| Single(P≠decision) | `openDecision(D)` | `canFitDual` | Dual(left=P,right=DecisionPage,active=right) | 源 P 不替换 |
| Single(P≠decision) | `openDecision(D)` | `!canFitDual` | no-op + toast | **绝不替换 P** |
| Dual(一侧 DecisionPage) | `openDecision(D2)` | — | 聚焦该侧 + 加/聚焦 tab；activeSide=该侧 | 不新建第二 DecisionPage |
| Dual(两侧均非 decision) | `openDecision(D)` | transition=null | 目标=active 的对侧；目标 `cooling→saved→exiting` → DecisionPage；activeSide=目标 | 源 active Page 不替换；对侧旧页进 archive |
| Dual | `openDecision(D)` | transition!=null | no-op | 不排队/不叠加 |
| Dual/Single | Activity `拍板` 点击 | — | 只切 sidebar；main 不变 | **不是页面触发** |
| Dual | 关闭 DecisionPage 最后 tab | — | DecisionPage 移除；Single(另一 Page) | 另一页保留 |
| Single(DecisionPage) | 关闭最后 tab | — | Empty | — |
| Dual | 宽高 <900（canFitDual=false） | — | Single(activePage)；另一页冷却/exit | 不混排；已开 DecisionPage 若是 active 保留 |
| Single | 窄窗下点 D | `!canFitDual` 且无 DecisionPage | no-op + toast | 不替换 source |

- **已有 DecisionPage 时任何侧都优先聚焦它**，不再创建第二个；这保持 PageType singleton。
- **触发只由用户动作产生**：Activity 点击、数据刷新、badge 更新、后台新 D 出现都不得自动打开/切换 DecisionPage。
- **target 对侧的替换**遵循 v0.8：目标页 cooling→saved→exiting，旧 Page scene 进 archive；源 active Page 永不替换。
- `canFitDual` 与 §3.3 相同（主区 ≥900px，每页 ≥320px）；不看 sidebar 宽度；左栏折叠/展开不改变 MainState（§10.6）。

#### 10.7.4 列表 → 页面交互

- 左栏 `sidebar.view.decisions` 保留：`filter`（all/blocking/later/history）、`selectedId`、`scrollTop`；P0 仅内存。
- 行显示 `D-xxxx · title · blocking/可后置 · kind · risk`；点击行即 `openDecision`；键盘 `↑/↓/J/K` 只移动列表选中，`Enter` 才触发；`Enter` 与点击等价。
- 已有 DecisionPage 且当前 tab 是该 D：点击行只聚焦页面/tab，不重复开 tab。
- 列表与页面不双向强制：关闭 DecisionPage 不清空列表筛选/选中；拍板成功后列表行移出 pending（若 filter=pending），但已打开的 tab 保留为只读已决，**不自动关闭**；用户可手动关闭 tab。
- 若当前选中行被 filter 隐藏，列表自动选该 filter 第一条 pending；页面 tab 保持。
- **page tab 上限 10**：第 11 个 D 触发 toast“最多打开 10 个 D-xxxx 页签，请先关闭一个”，不淘汰旧 tab。

#### 10.7.5 DecisionPage 内容与动作

- 页面内容沿用 `decisions-board-mvp.md` 的详情：summary/options/recommendation/risk/evidence；页签标题 `D-0001`（+ 标题 tooltip 走 PRI-14，不原生 title）。
- 动作（task-179/180/189 单提交）：A/B/C 与“自由填写”同一 radio group；自由填写是 card，选中时 textarea **内嵌在 card 内展开**（不是下方独立 c-field）；A/B/C 选中时 card 收起、textarea 不存在。映射：A/B/C → choose（approve kind → approve），**不带 note**；自由填写 + 文本 → request_changes(note)；未选/自由填写空 → disabled；文本拒绝不伪造 reject。actor 必须 `user`；提交后 tab 状态改 `已决` 只读、badge 更新；失败 409/410/403 不伪造状态。
- 事实源：`POST /api/decisions/:id/resolve` 只写用户 resolution 事实，不需要 AI；确定性 materializer 可幂等写 config/journal，但不得解析自由文本；语义变更必须新 proposal/Decision。
- 已决/过期/取消的 tab 只读；不提供取消/重开；历史筛选在左栏，不在页面里复制历史列表。
- 页面级状态：`active/background/cooling/saved/exiting/restoring` 沿用 Page；DecisionPage scene 额外允许 `selectedOptionByTab: Record<tabId, optionId>`、`scrollByTab`、`activeTabId`；禁止保存 DecisionRecord 全文/渲染内容；恢复先 `GET /api/decisions/:id` 再套 UI 状态。

#### 10.7.6 关闭/恢复/窄窗

- 关闭单个 D tab：同 Page 邻居 active；MainState 不变；关闭最后 D tab → Page 移除 → Single/Empty（§7）。
- 关闭 DecisionPage 后再次打开同一 D：按 identity 从内存 archive 恢复 scene（若存在），先 loading 拉 `/api/decisions/:id`，ready 后才套 option/scroll；若已 resolved/expired，恢复为只读。
- 窄窗：Activity 左栏仍可 forced collapse；DecisionPage 在 Single 下全宽；`<900` 不开第二页；已有 Dual 收敛到 Single(active Page)；已开 DecisionPage 若是 active 保留。
- `surface=contract`：Intent/Contract 仍是唯一全主区 surface；Contract 打开会隐去 pages 但**保留 MainState/DecisionPage**；关闭 Contract 恢复原 DecisionPage 与页面 tabs；Contract 打开时点拍板 Activity 按 A6 先关 Contract、恢复 pages，再只切左栏，**不自动打开 DecisionPage**。

#### 10.7.7 与 Intent/Contract 的边界

- `decision` PageType 仅承载 `/api/decisions` 的 DecisionRecord 审阅/拍板；**不是 Intent Contract**。
- Intent Contract 仍是 `surface='contract'` 全主区，IC sidebar=契约列表；Contract 内的 Intent Confirm 业务由 product-architect 定义；若 Confirm 产生 DecisionRecord，只通过 `/api/decisions` 进入拍板列表/DecisionPage，不在 Contract 内复制 DecisionPage。
- 拍板左栏 owner=decisions；Contract 左栏 owner=intent；两者不共享列表/DOM/filter；切换时按 §10.5 替换整个左栏。
- DecisionPage 不获得 Contract 的 action bar/返回按钮；它使用普通 Page 的关闭/tab 规则。

#### 10.7.8 Invalidation / 验收

1. **Activity 点击不触发页面**：有 DecisionPage 时点拍板左栏/其他 Activity，MainState 不变（只改 sidebar）。
2. **列表触发**：Empty→Single；Single(DecisionPage)→加/聚焦 tab；Single(other)+宽→Dual；窄→no-op；源 Page 永不替换。
3. **singleton**：任何路径最多一个 DecisionPage；不会出现两个 decision Page。
4. **tab 规则**：同 D 聚焦不重复；≤10；关闭最后 tab 收敛正确。
5. **动作/事实源**：A/B/C 与“自由填写”同一 radio group；A/B/C → choose/approve（不带 note）；自由填写 + 文本 → request_changes(note)；未选/空 → disabled；文本拒绝不生成 reject；resolve 只写用户事实，materializer 幂等且不解析自由文本；失败不伪造 resolved；badge 更新。
6. **Contract 边界**：Contract 打开不改 DecisionPage；关闭恢复；A6 后只切拍板左栏。
7. **窄窗/展缩**：forced collapse 不影响 MainState；DecisionPage 单页可读。
8. **scene purity**：不存 DecisionRecord 全文/HTML/API 响应；恢复先拉数据。



| 任务 | 内容 | 依赖 | 验收 |
|---|---|---|---|
| **UI-40 MainState 核心** | 新 `main-state` 纯模块：Empty/Single/Dual、Page/PageTab/PageScene/Transition、selectors；Page 保留同类型 tabs；替换 `shell-state.regions`；不保留 activeRegion 顶层 | 当前 shell | 状态单测；三态转换；Dual 复合；Page 同类型 tabs；无 activeRegion 顶层 |
| **UI-41 Trigger Engine** | 有向触发图/载荷；source=active Page；target=另一侧；Single 同类型 tab/异类型 Dual/no-op；Activity 不触发页面 | UI-40 | 根因场景：Agent 页 + Activity Architecture/工作区点击 → Agent 不被替换；单/双/空；同/异类型 |
| **UI-42 Page 生命周期/现场** | `active→cooling→saved→exiting→replaced`；`saved→restoring→active`；transition 阻塞；scene 只存状态标识；archive LRU/预算；恢复先拉数据/loading 再套状态；consume/失败丢弃 | UI-40/41 | 冷却/退出/替换；恢复加载顺序；scene purity（无 API/content/HTML/DOM）；LRU；源不变；transition 不叠加 |
| **UI-43 UI 迁移** | Activity 只切 sidebar；sidebar 条目走 trigger；tabs/content/file tree 从 Page 读取；删除 activeRegion 替换路径；关闭/窄窗/Dual 收敛 | UI-40..42 | 两页/单页/空态；关闭；窄窗；无旧 activeRegion 替换 |
| **UI-44 验收/退场** | v0.4 旧触发/activeRegion/merge 删除；旧 testid/hash/README/smoke；根因回归；F12/主题/批注板；scene purity/内存上限测试 | UI-40..43 | 根因场景；全量测试；截图；旧规则无残留；无渲染数据入 scene |

- **最小顺序**：UI-40 → UI-41 → UI-42 → UI-43 → UI-44。
- 关键回归用例（必须）：
  1. 打开 AgentPage（`agent:workspace-agent`）→ 点 Activity Architecture（只切 sidebar）→ AgentPage 仍在，主区不出现架构页。
  2. AgentPage → Architecture 工作区条目 → 创建 Dual（architecture 在另一侧），AgentPage 保留；不能替换 AgentPage。
  3. 再点 Agent 文件中引用 → FilePage 替换 Dual 的另一侧（architecture 冷却/退出），AgentPage 保留。
  4. 窄窗 Single 异类型触发 → no-op，source 不变；Dual 缩窄 → 保留 active Page。
  5. 同类型触发 → 同 Page 加/聚焦 tab；满 10 toast。
  6. Page 冷却后再次以同一 identity 打开 → Page `restoring` 先 loading，按 identity 重新拉数据后才套 scroll/tab/selection/draft；scene JSON 无 API 响应/文件内容/HTML/命令结果/DOM；archive LRU 生效。
- 无新后端 API；catalog/workspace list 占位；不做持久化。

## 12. 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-19 | v0.1 | 最小壳首版（task-106） | design-lead |
| 2026-11-19 | v0.2 | task-115 状态机/2 pane 三视图 | design-lead |
| 2026-11-20 | v0.3 | task-121 独立 region/跨 region | design-lead |
| 2026-11-20 | v0.4 | task-123 单类型 region/异类型替换 | design-lead |
| 2026-11-20 | **v0.6 / v1.0 语义** | **task-128：用户拍板 a) Page 保留同类型 tabs；b) scene 只存状态不存渲染数据，恢复先按 identity 拉数据 + loading 再套状态；archive 内存 LRU（≤8/8KB/64KB）；生命周期 saved→restoring→active；scene purity/禁止 API/HTML/DOM/命令结果/文件内容；UI-40..44 最终拆分** | design-lead |
| 2026-11-20 | **v0.7** | **task-144：Intent Contract 全主区 Surface；AgentPage 单 agent+详情 tabs；取消多 agent tabs；文件树 workspace 跟随；按 type+identity 重抽象触发；§10.3 覆盖旧冲突；UI-47..51** | design-lead |
| 2026-11-21 | **v0.8** | **task-147：每种 PageType singleton；Dual 必须双类型；FilePage 多文件 tabs；Agent in-place 更新；交错回归 R1–R4；§10.4 覆盖旧冲突；UI-52..55；Intent Contract v1.1 confirmed。task-149：Activity 数据/模型占位只切侧栏；UI-56** | design-lead |
| 2026-11-21 | **v0.9** | **task-152：Activity/Sidebar 所有权不变量；IC 专属契约列表/空态左栏；Contract surface 与 IC sidebar 同步；返回 pages 恢复 previous Activity/sidebar；移除 `main-sidebar-toggle`；原型行为一致性机制；UI-57..60** | design-lead |
| 2026-11-21 | **v0.10 / UI chrome v1.0** | **task-159：Activity bar 顶部左栏展缩按钮（位置/icon/aria/tooltip/折叠后切换/窄窗/Contract）；PRI-14 Tooltip 统一与原生 title 禁令；hover 允许/禁止清单；UI-61..62；用户确认默认全部接受、按钮改顶部** | design-lead |
| 2026-11-21 | **v0.11** | **task-177：新增 Activity `拍板`（只切左栏）+ `decision` PageType/DecisionPage；列表点击触发、singleton DecisionPage + 多 D-xxxx tabs（≤10）；移除 `surface=decisions`；Dual/关闭/恢复/窄窗/Intent-Contract 边界；§10.7；UI-63..65。task-179：DecisionPage 提交改为选项+自由文本+单提交；action 映射（choose/approve/request_changes；不发 reject）；事实源/materializer 边界** | design-lead |










