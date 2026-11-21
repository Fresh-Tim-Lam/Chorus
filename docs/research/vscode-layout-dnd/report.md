# VS Code「拖拽按钮/图标调整显示位置」开源调研报告

> **用途**：回答用户原话"现在你们的布局还不具备 vscode 那种拖拽一个按钮或者图标就能把显示这个的东西的显示位置随意调整，这具体是什么意思、有没有名字、实现方案是什么"；给出术语、官方证据、机制与对 Chorus 的可拍板方案。
> **目标读者**：用户（拍板）、Lead（排期）、design-lead（MainState owner）、dev-implementer（后续实现）、todo-curator（原话留痕）。
> **关联文档**：[`README.md`](README.md)（五段语料与目录索引）、[`source-notes.md`](source-notes.md)（逐条证据 URL 与可检索符号）、[`../../../docs/design/brand/frontend-main-state.md`](../../../docs/design/brand/frontend-main-state.md)（Chorus 当前唯一权威状态机 v0.10）、[`../../../src/desktop/renderer/ui/layout.js`](../../../src/desktop/renderer/ui/layout.js) 与 [`../../../src/desktop/renderer/ui/layout-ui.js`](../../../src/desktop/renderer/ui/layout-ui.js)（Chorus 现有布局持久化与交互）。
> **状态**：调研完成 2026-11-21（task-158）；只读产出，不改 `src/`、不改设计文档、不 commit；结论为**建议**，待用户拍板。

---

## 0. 一页结论（先看这个）

用户口述在 VS Code 里**不是单一功能名**，而是官方统称 **Workbench 布局自定义（Custom Layout）** 下的一组有名字的操作：

| 用户说 dragged 的"按钮/图标" | VS Code 的准确名字 | 官方是否支持 | 名称锚点 |
|---|---|---|---|
| Activity Bar 上的图标 | **View Container** 图标（官方也叫 Activity Bar Item / composite），可**拖拽重排**、可**拖到 Panel 或 Secondary Side Bar** | ✅ 用户可用，内置 | `ViewContainerLocation` / `moveViewContainerToLocation` |
| 侧栏里某个"显示的东西"的标题 | **View**，可 **Move View**（同容器内排序 / 跨容器 / 跨 Sidebar↔Panel↔Auxiliary Bar） | ✅ 用户可用，内置 + 命令 | `canMoveView` / `moveViewsToContainer` |
| 底部/侧面那一整条区域 | **Panel** 与 **Primary/Secondary Side Bar**，可换边/换位置 | ✅ 用户可用，配置 + 命令 | `View: Move Panel Left/Right/To Bottom/To Top` |
| 扩展新增的图标/视图 | **contributes.viewsContainers / contributes.views** | ⚠️ 扩展只能声明**初始位置**，用户仍可拖动改 | 官方 Contribution Points |

**一句话术语答案**：最接近用户说法的官方词组是 **"drag and drop views and panels"**（官方文档小节标题）与 **"Move View"**（命令名）；图标本体在源码里叫 **View Container / composite**，位置枚举叫 **ViewContainerLocation（Sidebar / Panel / AuxiliaryBar）**。

**给 Chorus 的 P0 建议**：只做 **Activity 入口顺序重排**（排序状态，不跨区域、不 dock），并提供**命令式 "移动视图"** 作为鼠标 DND 的键盘等价替代；完整跨区域停靠与跨重启持久化先列为 P1/P2，因为当前权威状态机 [`frontend-main-state.md`](../../../docs/design/brand/frontend-main-state.md) v0.10 明确规定 P0 不跨重启持久化，且 Page 只允许同类型 tabs。

---

## 1. 术语边界：把用户口述拆成三个有名字的功能

### 1.1 三层对象模型（VS Code 官方抽象）

```
Workbench（整个窗口布局）
├─ Activity Bar            ← 最左侧图标条，图标 = View Container
├─ Primary Side Bar        ← 默认左侧，装 View
├─ Secondary Side Bar      ← 默认右侧（源码枚举名 AuxiliaryBar），装 View
├─ Panel                   ← 默认编辑器下方，装 View / 终端 / 输出
├─ Editor                  ← 编辑器组与 tabs（本报告不展开）
└─ Status Bar
```

- **View（视图）**：内容容器，可出现在 Side Bar 或 Panel；官方 UX 文档原话："Views are containers of content that can appear in the Sidebar or Panel… Views can also be rearranged by the user or moved to another View Container (for example, from the Primary Sidebar to the Secondary Sidebar)."（[Views UX](https://code.visualstudio.com/api/ux-guidelines/views.md)）
- **View Container（视图容器）**：View 的"父容器"；官方 UX 文档原话："Users can drag an entire View Container from the Activity Bar to the Panel (or vice versa) and can also move individual Views."（同上）
- **ViewContainerLocation（位置枚举）**：`Sidebar | Panel | AuxiliaryBar`，字符串化为 `'sidebar' | 'panel' | 'auxiliarybar'`（源码 `src/vs/workbench/common/views.ts`）。

### 1.2 用户口述 → 精确术语映射表

| 用户口述的动作 | 精确术语 | 触发对象 | 目标 | 官方入口/命令 | 分类 |
|---|---|---|---|---|---|
| "拖一个**图标**换个位置" | View Container 拖拽重排 / 移动到其他位置 | Activity Bar Item（= View Container / composite） | 同条内换序；或 Panel / Secondary Side Bar | 鼠标 DND；官方文档 "Activity Bar position/size"、"Drag and drop views and panels" | 内置、用户可用 |
| "把**显示这个的东西**挪到别处" | **Move View / Move Focused View** | View 的标题/draggable element | 另一个 View Container；或新 Side Bar/Panel Entry；或 Secondary Side Bar | `workbench.action.moveView`、`workbench.action.moveFocusedView`、`workbench.action.resetFocusedViewLocation` | 内置、命令 + DND |
| "调整整个下方面板的位置" | Panel Position / Panel Alignment | Panel 整块 | 左/右/下/上；对齐 center/justify/left/right | `workbench.action.positionPanelLeft` 等；设置 `workbench.panel.defaultLocation` | 内置、设置 + 命令 |
| "把侧栏挪到右边" | Primary Side Bar Location | Side Bar 整块 | left/right | `workbench.action.toggleSidebarPosition`；`workbench.sideBar.location` | 内置、设置 + 命令 |
| "我想让扩展加的图标也能拖" | contributes.viewsContainers / views | 扩展声明 | 初始挂 activitybar 或 panel | 官方 Contribution Points（**只声明初始位置，不改用户拖拽权**） | 扩展 API |
| "像窗口那样随便浮起来/拆分" | Floating windows / editor groups / grid layout | Editor、Terminal、View | 新窗口、分栏、网格 | `workbench.action.moveEditorToNewWindow` 等 | 相关但**不同机制**，本报告不展开 |

### 1.3 易混淆点（必须在拍板前澄清）

1. **"重排图标" ≠ "移动视图"**：前者只改同一容器列表里的顺序（源码里是 `viewContainer.requestedIndex` + 容器数组重排），后者改 `viewId → containerId` 的归属与 `containerId → location` 的区域（源码里是 `views.customizations` 的两个 map）。二者共用 DND 基础设施，但**状态模型不同**。
2. **"用户可拖" ≠ "扩展可声明"**：扩展只能在 `package.json` 里声明视图容器初始去 `activitybar` 还是 `panel`；用户后续拖到别处由 workbench 的持久化覆盖，扩展 API **没有**"禁止用户移动"的通用开关（内部有 `canMoveView`、`rejectAddedViews` 标志，但那是 workbench 内部/内置扩展用的）。
3. **"Secondary Side Bar" 在源码里叫 AuxiliaryBar**：用户文档与源码命名不一致，写状态字段时建议用 `auxiliarybar` 以对齐 VS Code 持久化格式，展示文案用"次要侧栏/Secondary Side Bar"。
4. **拖拽与键盘是两条一等入口**：官方明确写 "You can also customize layouts via the keyboard with the **View: Move View** and **View: Move Focused View** commands"；因此 Chorus 不该把 DND 当唯一交互。

---

## 2. 官方证据（文档链接均可解析，2026-11-21 实测 HTTP 200）

1. **[Custom Layout](https://code.visualstudio.com/docs/configure/custom-layout.md)** — 用户可见行为的总权威页。关键原文：
   - "At any time, you can drag and drop views and panels into the Primary or Secondary Side Bar. **VS Code will remember the layout of views and panels across your sessions.**"（持久化语义）
   - "You can move the region to the left, right, bottom, or top of the editor… **View: Move Panel Left/Right/To Bottom/To Top**"（整块位置）
   - "you can drag and drop views and panels between these regions… Source Control view into the Panel… Problems panel into the Primary Side bar"（跨区域）
   - "add views and panels to existing view or panel to create groups… dragging over the Explorer Activity Bar item and then dropping into the view"（拖到图标上=合并进该容器）
   - "You can also customize layouts via the keyboard with the **View: Move View** and **View: Move Focused View** commands, where dropdowns let you pick the UI element to move and the destination"
   - 重置入口：右键 "Reset Location" 与 `View: Reset View Locations`
2. **[User interface](https://code.visualstudio.com/docs/editing/getting-started/userinterface.md)** — 六大区域定义；关键原文："You can show or hide views by right-clicking the Activity Bar, and **reorder them by using drag and drop**."（这就是用户说的"拖图标换位置"）；"Drag and drop views from the Primary Side Bar to the Secondary Side Bar to move them."；"Each time you start VS Code, it opens up in the same state it was in when you last closed it."
3. **[Views UX Guidelines](https://code.visualstudio.com/api/ux-guidelines/views.md)** — 扩展作者视角的概念定义（View / View Container / View Locations 四图）；"Add an icon to every View (in case it is moved to the Activity Bar or Secondary Side Bar—both of which use icons to represent the View)"——解释"视图被拖到 Activity Bar 后会变成图标"。
4. **[Activity Bar UX Guidelines](https://code.visualstudio.com/api/ux-guidelines/activity-bar.md)** — "Users can drag the item to other locations like the Panel to customize their layout."
5. **[Contribution Points](https://code.visualstudio.com/api/references/contribution-points.md)** — 边界权威：`contributes.viewsContainers` "At present, you can contribute them to the Activity Bar (`activitybar`) and Panel (`panel`)"; `contributes.views` 可挂 `explorer`/`scm`/`debug`/`test` 或自定义容器；`icon` 用于"title 无法显示时（例如拖到 Activity Bar）"，`contextualTitle` 用于"视图被移出默认容器时"。

> 以上链接均为 `code.visualstudio.com` 官方页；`.md` 后缀返回干净 Markdown，便于复核原文。

---

## 3. 源码证据：入口、机制与边界

> 以下 `microsoft/vscode` 链接指向 `main` 分支文件；检索用**符号名/命令 ID**，不用行号（AGENTS §0.5 L12）。逐条 URL 见 [`source-notes.md`](source-notes.md)。

### 3.1 核心数据模型 —— [`src/vs/workbench/common/views.ts`](https://github.com/microsoft/vscode/blob/main/src/vs/workbench/common/views.ts)

| 符号 | 作用 | 证据要点 |
|---|---|---|
| `ViewContainerLocation` | 位置枚举 | `Sidebar / Panel / AuxiliaryBar`；`ViewContainerLocationToString` → `'sidebar'/'panel'/'auxiliarybar'` |
| `IViewDescriptor.canMoveView` | 单个视图能否被移动 | DND 与命令都先检查此标志 |
| `IViewContainerDescriptor` | 容器描述 | `id/title/icon/order/ctorDescriptor/storageId/hideIfEmpty/requestedIndex` 等 |
| `IViewsRegistry` / `ViewsRegistry` | 视图→容器注册表 | `registerViews`、`moveViews(views, viewContainer)`、`onDidChangeContainer`；内部 `Map<ViewContainer, IViewDescriptor[]>` |
| `IViewContainersRegistry` / `ViewContainersRegistryImpl` | 容器→位置注册表 | `registerViewContainer(descriptor, location, options)`、`getViewContainers(location)`、`getViewContainerLocation(container)`；内部 `Map<ViewContainerLocation, ViewContainer[]>` |
| `IViewContainerModel.move(from, to)` | **同一容器内**视图排序 | `onDidMoveVisibleViewDescriptors` 事件 |
| `IViewDescriptorService` | 面向 UI 的服务契约 | `moveViewContainerToLocation(vc, location, requestedIndex?, reason?)`、`moveViewsToContainer(views, vc, visibilityState?, reason?)`、`moveViewToLocation(view, location, reason?)`、`canMoveViews()`、`reset()`，以及 `onDidChangeContainer/Location/ContainerLocation` 三类事件 |

**关键结论**：VS Code 把"谁在哪个容器"（view→container）与"容器在哪个区域"（container→location）建成**两个独立映射**，并分别提供 move API 与事件；这正是用户口述里两类动作在源码层面的分界。

### 3.2 持久化与恢复 —— [`src/vs/workbench/services/views/browser/viewDescriptorService.ts`](https://github.com/microsoft/vscode/blob/main/src/vs/workbench/services/views/browser/viewDescriptorService.ts)

- 存储键：`views.customizations`，写到 `StorageScope.PROFILE` + `StorageTarget.USER`（即跟随用户 profile，而非 workspace）。结构：
  ```ts
  interface IViewsCustomizations {
    viewContainerLocations: IStringDictionary<ViewContainerLocation>; // containerId -> 区域
    viewLocations: IStringDictionary<string>;                        // viewId -> containerId
    viewContainerBadgeEnablementStates: IStringDictionary<boolean>;
  }
  ```
- 迁移：从旧键 `views.cachedViewContainerLocations` / `views.cachedViewPositions` 迁移到 `views.customizations`。
- **只存差异**：`saveViewCustomizations()` 跳过"仍在默认位置/默认容器"的条目；因此 `reset()` 清空两个 map 即回到默认布局——这是"Reset View Locations"的实现。
- **生成容器**：把视图移到一个新区域但目标容器不存在时，`registerGeneratedViewContainer(location)` 创建 ID 形如 `workbench.views.service.{location}.{uuid}` 的容器（`ViewPaneContainer`，`mergeViewWithContainerWhenSingleView: true`、`hideIfEmpty: true`）；空容器会被 `cleanUpGeneratedViewContainer` 清理。这解释了"拖到 Activity Bar 后多出一个图标"。
- **跨窗口同步**：`onDidChangeValue(StorageScope.PROFILE, 'views.customizations', …)` → `onDidStorageChange()` → 重放容器/视图移动。
- 安全边界：`canMoveViews()` 返回 `!isSessionsWindow`（agent sessions 窗口禁移动）；DND 与命令都会检查。
- 可访问性/上下文键：`${viewId}.canMove`、`${viewId}.defaultViewLocation`、`${containerId}.defaultViewContainerLocation`、`${viewId}.active`、`.visible`。
- 遥测：`viewDescriptorService.moveViews` 事件记录 viewCount/fromContainer/toContainer/fromLocation/toLocation。
- 右键 "Reset Location" action：`${containerId}.resetViewContainerLocation`，挂在 `ViewContainerTitleContext` 且仅当非默认位置时显示。

### 3.3 DND 基础设施 —— [`src/vs/workbench/browser/dnd.ts`](https://github.com/microsoft/vscode/blob/main/src/vs/workbench/browser/dnd.ts)

- `CompositeDragAndDropObserver`（单例）：`registerDraggable(element, provider, callbacks)` 与 `registerTarget(element, callbacks)`。
- `CompositeDragAndDropData` 携带 `{ type: 'view' | 'composite', id }`：
  - `type: 'composite'` = **整个 View Container（Activity Bar 图标）**；
  - `type: 'view'` = **单个 View**。
- 传输用 `LocalSelectionTransfer` + `DraggedViewIdentifier` / `DraggedCompositeIdentifier`；`setDragImage` 设置拖拽影像；`toggleDropEffect(dataTransfer, 'move'|'none', …)` 控制光标反馈；`Before2D { verticallyBefore, horizontallyBefore }` 表达插入前后。
- 全局拖拽跟踪 `GlobalWindowDraggedOverTracker` 跨窗口广播（`BroadcastDataChannel`），用于"拖出窗口开新窗口"等。

### 3.4 拖放落点 —— [`src/vs/workbench/browser/parts/views/viewPaneContainer.ts`](https://github.com/microsoft/vscode/blob/main/src/vs/workbench/browser/parts/views/viewPaneContainer.ts)

- `ViewPaneDropOverlay` + `DropDirection { UP, DOWN, LEFT, RIGHT }`：按鼠标在目标中的半区计算插入位置，画出 50% 高/宽的半透明覆盖层；`dragover` 调用 `toggleDropEffect(..., 'move', overlay !== undefined)`。
- 容器级落点 `registerTarget(parent, …)`：拖入 `'view'` 时检查 `oldViewContainer !== this.viewContainer && viewDescriptor.canMoveView && !this.viewContainer.rejectAddedViews`，drop 时调用 `moveViewsToContainer([viewDescriptor], this.viewContainer, undefined, 'dnd')`；拖入 `'composite'`（整个容器）时把其所有 views 拖过来。
- 视图级落点 `registerTarget(pane.dropTargetElement, …)`：drop 后先 `moveViewsToContainer`，再按 `DropDirection` 调 `movePane(from, to)`；`movePane` 最终调用 `viewContainerModel.move(fromId, toId)` 完成**容器内排序**。
- 每个可拖 pane 注册：`registerDraggable(pane.draggableElement, () => ({ type: 'view', id: pane.id }), {})`。
- 键盘命令（同一文件）：`views.moveViewUp/Down/Left/Right`，默认快捷键 `Ctrl/Cmd+K + ↑/↓/←/→`，`when: FocusedViewContext.notEqualsTo('')`，走 `model.move(viewDescriptor.id, newPosition.id)` ——**同容器内排序的键盘等价**。
- 内部命令 `vscode.moveViews`，参数 `{ viewIds: string[]; destinationId: string }`，逐个调用 `moveViewsToContainer(..., ViewVisibilityState.Default, desc.id)`（注释说明不能一次性传多个，因为要求同源同位置）。

### 3.5 命令层 —— [`src/vs/workbench/browser/actions/layoutActions.ts`](https://github.com/microsoft/vscode/blob/main/src/vs/workbench/browser/actions/layoutActions.ts)

| 命令 ID | 标题 | 行为 |
|---|---|---|
| `workbench.action.moveView` | Move View | Quick Pick 选视图 → 委托 `MoveFocusedViewAction.run(accessor, viewId)` |
| `workbench.action.moveFocusedView` | Move Focused View | Quick Pick 选目标：New Panel Entry / New Side Bar Entry / New Secondary Side Bar Entry，或现有 Side Bar / Panel / Secondary Side Bar 中的容器；分别调用 `moveViewToLocation` 或 `moveViewsToContainer` |
| `workbench.action.resetFocusedViewLocation` | Reset Focused View Location | 移回 `getDefaultContainerById` |
| `workbench.action.resetViewLocations` | Reset View Locations | `IViewDescriptorService.reset()` |
| `workbench.action.toggleSidebarPosition` | Toggle Primary Side Bar Position | 改 `workbench.sideBar.location` |
| `workbench.action.positionPanelLeft/Right/Bottom/Top` | Move Panel … | 改 Panel 整体位置 |
| `workbench.action.customizeLayout` | Customize Layout… | 标题栏下拉的 Quick Pick（可见性 / Side Bar 位置 / Panel 对齐 / Quick Input 位置 / 布局密度 / 模式） |

- `MoveFocusedViewAction` 的前置检查：聚焦视图存在且 `canMoveView`，否则 `dialogService.error`（"There is no view currently focused." / "The currently focused view is not movable."）——**这是 a11y/失败反馈的现成范式**。
- 目标列表过滤：排除当前容器、排除 `rejectAddedViews` 的容器；`isViewSolo` 时不再提供"新建同区域 entry"（避免空容器）。
- 上下文键 `viewContainer`/`viewContainerLocation` 由 [`src/vs/workbench/browser/parts/views/viewMenuActions.ts`](https://github.com/microsoft/vscode/blob/main/src/vs/workbench/browser/parts/views/viewMenuActions.ts) 的 `ViewContainerMenuActions` 以 scoped context key 注入，并在 `onDidChangeContainerLocation` 时更新——菜单项据此显示/隐藏。

---

## 4. 机制数据流（从拖拽到持久化）

```text
dragstart（图标=View Container /composite，或视图标题='view'）
  → CompositeDragAndDropObserver.writeDragData(id, type) + setDragImage
  → dragover 目标 registerTarget：
       读 transfer data；检查 canMoveView / rejectAddedViews / 同源容器
       → 创建 ViewPaneDropOverlay，按半区算 DropDirection
       → toggleDropEffect(..., 'move', allowed)
  → drop：
       单个 view  → IViewDescriptorService.moveViewsToContainer([view], to, …, 'dnd')
       整个容器   → 其所有 views 同上；或 moveViewContainerToLocation(vc, loc, index, 'dnd')
       容器内排序 → viewContainerModel.move(fromId, toId)
  → Service 内部：moveViewsWithoutSaving / moveViewContainerToLocationWithoutSaving
       → 触发 onDidChangeContainer / onDidChangeLocation / onDidChangeContainerLocation
       → UI（Activity Bar、Side Bar、Panel、菜单 context key）重渲染
       → saveViewCustomizations() 写 views.customizations（仅存与默认不同的项）
       → telemetry viewDescriptorService.moveViews
  → 其他窗口：storage onDidChangeValue → onDidViewCustomizationsStorageChange → 重放移动
  → 重置：Reset Location / workbench.action.resetViewLocations → 清 map + 回默认
```

**对 Chorus 最重要的三个可借鉴点**：① 拖什么与移到哪用**两类对象 + 一个 type 字段**区分；② 只存**与默认的差异**，reset 即清空；③ 鼠标 DND 与键盘命令共用同一个 service API，不做两套逻辑。

---

## 5. 映射到 Chorus 现状

### 5.1 现状事实（只读核对）

| 维度 | Chorus 现状 | 对应 VS Code 概念 |
|---|---|---|
| 渲染 | `src/desktop/renderer/**` 下 plain HTML/CSS/ESM，纯函数生成 HTML 字符串；Electron 壳在 `src/desktop/app/`、`src/desktop/shell/`、`src/desktop/preload.ts` | 无 Webpack/打包框架，不能用 VS Code 的 DI/Registry 体系 |
| 布局状态 | [`src/desktop/renderer/ui/layout.js`](../../../src/desktop/renderer/ui/layout.js)：`chorus.layout.v1`，`DEFAULT_LAYOUT`/`normalizeLayout`/`parseLayout`/`readLayout`/`writeLayout`/`resetLayout`/`layoutCssVars`，字段为宽度、折叠、splitRatio、files*/sessions* | 类似 `views.customizations`，但**只有尺寸没有归属/顺序** |
| 交互 | [`src/desktop/renderer/ui/layout-ui.js`](../../../src/desktop/renderer/ui/layout-ui.js)：`data-resizer` 的 pointer drag + 键盘 Arrow/Home/End + ARIA `aria-valuenow`；`data-layout-reset` 重置；CSS 变量驱动 | 已有"指针 + 键盘 + ARIA + 持久化 + 重置"的完整范式，可复用 |
| 主状态机 | [`frontend-main-state.md`](../../../docs/design/brand/frontend-main-state.md) v0.10：`MainState = Empty | Single(Page) | Dual(left,right,activeSide)`；`Page.type ∈ file|agent|architecture`；Activity bar 只切侧栏上下文，不产生页面触发；**P0 现场/主状态不跨重启持久化** | 类似 Workbench 的"区域"概念，但没有 ViewContainer/View 两层抽象 |
| Activity bar | 两个入口：Workspace / Architecture（见 [`frontend-minimal-shell.md`](../../../docs/design/brand/frontend-minimal-shell.md) 与 MainState v0.10 §10.5/§10.6）；另有左栏展缩按钮 | 对应 VS Code Activity Bar Item（View Container）的数量极少版本 |
| 设计治理 | design-lead 是控件状态机 owner；任何 view 不得维护自己的 tabs/active/selection/region 副本，统一 `dispatch(action)` | 新 DND 状态必须进 MainState，不得在 DOM 里藏状态 |

### 5.2 映射结论

1. **最贴合用户口述的 Chorus 对象**是 Activity bar 的两个入口（Workspace / Architecture）以及 sidebar 内的条目（Agent/Files/工作区列表）。用户说"按钮/图标换位置"，在 Chorus 里只能先落到"入口顺序"或"条目顺序"。
2. **Chorus 还没有"可移动的 View 容器"抽象**：`chorus.layout.v1` 存的是尺寸与选中项，不是 `viewId → containerId` 与 `containerId → location`。因此"跨区域移动视图"需要先引入最小注册表，成本高。
3. **P0 不持久化是硬约束**：当前 MainState v0.10 明确 P0 不跨重启持久化；而 VS Code 的核心价值恰是"remember the layout across sessions"。**做不做持久化是本次最重要的待拍板点**。
4. **键盘/a11y 已有范式**：layout-ui.js 的 resizer 证明团队接受"鼠标操作 + 键盘等价 + ARIA"三件套；DnD 方案应照此办理，而不是引入 `aria-grabbed`（已废弃）。

---

## 6. 实现方案（2–3 个，含最小状态模型、事件/API、持久化、a11y、风险）

> 三案共用前提：**状态进 MainState/dispatch，不在 DOM 里藏**；**不碰 design-lead 的 Page 类型语义**；所有新字段 additive 到 `chorus.layout.v1`，经 `normalizeLayout` 白名单化。

### 方案 A（推荐 P0）：Activity 入口顺序重排 —— "拖图标换位置"的最小实现

**范围**：只重排 Activity bar 的入口顺序（Workspace / Architecture，未来可扩展到更多入口），**不**把入口拖到另一个区域。

- **最小状态模型**：`chorus.layout.v1` additive 增加
  ```ts
  activityOrder: string[]   // 例如 ['workspace','architecture']，白名单校验、去重、补齐缺失项
  ```
  `DEFAULT_LAYOUT.activityOrder = ['workspace','architecture']`；`normalizeLayout` 对未知 id 丢弃、对缺失 id 追加到末尾，保证旧存档可升级。
- **事件/API**（纯函数放 `ui/layout.js`，DOM 绑定放 `ui/layout-ui.js`）：
  - `normalizeActivityOrder(value)`、`reorderActivity(order, fromId, toId)` / `moveActivityBy(order, id, delta)`；
  - 渲染层按 `activityOrder` 生成 Activity 按钮；
  - 交互层用 **Pointer Events**（与现有 `data-resizer` 同一套 `pointerdown/move/up`）做拖拽：目标高亮 + `dropEffect` 视觉；**或**先不做拖拽，只提供每个入口的"上移/下移"按钮（更省事、天然键盘可达）。
- **持久化**：沿用 `writeLayout`/`readLayout`；重置按钮 `data-layout-reset` 一并清空 `activityOrder`。
- **键盘/a11y**：入口容器 `role="toolbar"`（或 `role="listbox"` + `aria-activedescendant`），每个入口 `tabindex=0`；`Alt+ArrowUp/Down` 调 `moveActivityBy`；拖拽过程用 `aria-live="polite"` 播报"Workspace 已移到第 1 位"；**不使用** `aria-grabbed`。焦点顺序与视觉顺序一致（DOM 顺序即 `activityOrder`）。
- **风险**：① Activity 在 v0.10 是"侧栏上下文切换"，重排不能改变其语义；② 入口数只有 2 个时收益很小，需确认用户是否期待更多入口；③ 若后续设计把 Activity 改为可拖到 Panel，本方案的 `activityOrder` 需升级为带 location 的结构（预留字段命名不要写死为"顺序"）；④ 与 `chorus.layout.v1` 其他字段的归一化顺序要一致，避免旧数据丢失。

### 方案 B（P1）：命令式 Move View —— 键盘优先的"视图换位置"

**范围**：用户提供"移动当前视图"命令（Quick Pick 选目标），把 sidebar 条目或 Page 内的 view 移动到另一个"槽位"；**不**做鼠标拖拽覆盖层。

- **最小状态模型**：
  ```ts
  viewPlacements: Record<ViewId, 'primary-sidebar' | 'secondary-sidebar' | 'page-a' | 'page-b'>
  ```
  `ViewId` 为 Chorus 自有 id（如 `agent-list` / `file-tree` / `workspace-list`）；`DEFAULT_LAYOUT.viewPlacements = {}`（缺省即初始位置）；`normalizeLayout` 只接受已注册 ViewId 与合法槽位。
  **前置依赖**：MainState v0.10 的 Page 只允许同类型 tabs，且 P0 无持久化；本方案要么作为"会话内状态"（不持久化）先做，要么由用户拍板允许持久化。
- **事件/API**：
  - `moveView(viewId, destination)`（纯函数，返回新 state）；
  - 命令 `chorus.moveView` / `chorus.moveFocusedView` / `chorus.resetViewLocations`，走 `dispatch({type:'moveView',…})`；
  - 目标列表过滤：排除当前槽位、排除不允许承载该 ViewId 的槽位（如 architecture node 只能进 architecture Page）；
  - 失败反馈沿用 VS Code 范式：无聚焦视图 / 不可移动时显示明确提示，而非静默 no-op。
- **持久化**：默认跟随 P0"不持久化"；若用户拍板要，则写入 `viewPlacements` 并与 `activityOrder` 同轮 normalize/reset。
- **键盘/a11y**：命令面板/Quick Pick 全键盘可达；每个视图标题栏提供"移动…"菜单项；`aria-live` 播报"已将 X 移到 Y"；移动后焦点跟随到目标槽位的对应视图。
- **风险**：① 与 MainState v0.10 的"有向触发、源页不替换"规则可能冲突，必须由 design-lead 裁决目标槽位；② Page 类型约束（file/agent/architecture 不同栏）限制了可移动目标，别承诺"任意位置"；③ Quick Pick 的交互成本高于拖拽，需用户确认接受"命令等价"。

### 方案 C（P2，不推荐现在做）：完整 Panel/Side Bar 停靠与跨区域拖拽

**范围**：把 VS Code 的 `ViewContainerLocation` 四向停靠、Panel Alignment、Secondary Side Bar、拖出成浮动窗口整套搬过来。

- **最小状态模型**：需要 `containers: Record<ContainerId, { location: 'left'|'right'|'bottom'|'top'|'floating'; order: number; size: number }>` + 一套 splitter/grid 布局引擎 + 跨窗口窗口管理；远超 additive 字段范畴。
- **事件/API**：需要 DND overlay、dropEffect、多窗口 transport、窗口关闭/恢复状态机等；对应 VS Code 十余个源码文件与 LayoutService。
- **持久化**：必须持久化才有用（用户拖完关掉再开应保留），直接挑战 P0"不持久化"决策。
- **a11y**：每个可停靠容器需要键盘移动路径、焦点管理、 announces；复杂度显著上升。
- **风险**：状态机与渲染耦合高、易回归；960px 窄窗下多区域不可行。**明确列为不做项**，除非用户明确提出"要像 VS Code 一样任意停靠"并接受排期扩大。

### 推荐 P0 切片与不做项

**P0 切片（建议）**：
1. 只做方案 A：`activityOrder` additive + normalize + 指针拖拽或上/下移按钮 + `Alt+Arrow` 键盘 + `aria-live` + 重置；
2. 同时提供方案 B 的**最小命令版** `chorus.moveView`（先只支持"移动到另一 Activity 槽位/侧栏"的 2–3 个合法目标），作为 DND 的键盘等价；
3. 测试：normalize 的旧数据兼容/去重/补缺、拖拽后 DOM 顺序与焦点顺序一致、键盘可完成同一操作、重置回默认；
4. 状态机评审：由 design-lead 确认 `activityOrder`/`viewPlacements` 进入 MainState 的方式（只读 snapshot + dispatch）。

**明确不做（P0）**：完整 dock/floating（方案 C）；Panel 四向位置与 alignment；Secondary Side Bar；跨重启持久化页面现场；把 VS Code 的 `views.customizations` 原样照搬；在 DOM 里维护私有 DND 状态。

---

## 7. 待用户拍板点（交 Lead 汇总）

| # | 问题 | 默认建议 | 若不拍板的后果 |
|---|---|---|---|
| Q1 | 用户口述的"拖按钮/图标换位置"具体指 **Activity 入口顺序**、**视图跨侧栏/面板移动**，还是**整块面板停靠**？ | 先做 Activity 入口顺序（方案 A）；视图移动做命令版（方案 B 最小） | 无法定 P0 边界，可能做出用户不要的东西 |
| Q2 | P0 是否接受"命令式 Move View"作为鼠标 DND 的等价替代？ | 接受；键盘/a11y 更稳，成本更低 | 若坚持鼠标 DND，需要额外 overlay/dropEffect 工作量 |
| Q3 | 布局（顺序/归属）是否**跨重启持久化**？当前 MainState v0.10 明确 P0 不持久化。 | 若用户要"像 VS Code 一样记住"，需显式推翻 v0.10 的 P0 约束并 additive 加字段；否则只做会话内 | 与现有状态机冲突，实现者无所适从 |
| Q4 | 是否引入第二个 Side Bar / Panel 区域（Secondary/辅助栏）？ | 不引入；Chorus 当前 MainState 是 Empty/Single/Dual 两页槽，不是两栏 | 会牵动 design-lead 的 Page 类型与触发规则 |
| Q5 | Activity 入口数量目前只有 2 个，是否近期会增加到 ≥4？ | 若会，方案 A 的收益更明确；若不会，优先做方案 B | 影响 P0 切片选择 |

---

## 8. 证据可信度与复核方式

- 官方文档：全部为 `code.visualstudio.com` 一手页面，2026-11-21 用 `.md` 形式 `web_fetch` 实测 HTTP 200；引文为原文摘录。
- 源码：全部为 `github.com/microsoft/vscode/blob/main/...` 与 `raw.githubusercontent.com/...`，2026-11-21 实测可读取；检索符号见 [`source-notes.md`](source-notes.md)。`main` 分支是活分支，未来行号/细节可能漂移，因此本报告只引用**符号名与文件名**，不写行号。
- Chorus 现状：直接读取本工作区文件（[`layout.js`](../../../src/desktop/renderer/ui/layout.js)、[`layout-ui.js`](../../../src/desktop/renderer/ui/layout-ui.js)、[`frontend-main-state.md`](../../../docs/design/brand/frontend-main-state.md)、[`frontend-minimal-shell.md`](../../../docs/design/brand/frontend-minimal-shell.md)），未修改。
- 级别声明：本报告是**单一调研角色的建议**，未经独立评审与用户验收；不代表"已决定"或"已具备"。

## 9. 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-21 | v0.1 | 初稿：术语边界 + 官方/源码证据 + 机制数据流 + Chorus 映射 + 3 方案 + 5 个拍板点 | open-source-researcher |
