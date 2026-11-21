# source-notes — VS Code 布局拖拽调研证据清单

> **用途**：逐条列出本次调研实际读取并核验过的官方文档与 microsoft/vscode 源码入口，供后续复核、更新与二次调研复用；主结论见 [`report.md`](report.md)。
> **目标读者**：Lead（验收链接可解析）、后续调研者/实现者（按符号检索源码）。
> **关联文档**：[`README.md`](README.md)（五段语料）、[`report.md`](report.md)（主报告）。
> **状态**：核验于 2026-11-21；所有 URL 当日用 `web_fetch` 实测可访问（HTTP 200），GitHub raw 偶发瞬时失败，重试后成功。

## 1. 官方文档（一手，均可解析）

| # | 文档 | URL（`web_fetch` 实测） | 本次用到的要点 |
|---|---|---|---|
| D1 | Custom Layout | https://code.visualstudio.com/docs/configure/custom-layout.md | "Drag and drop views and panels" 小节；跨 Side Bar/Panel 拖放；"VS Code will remember the layout… across your sessions"；Reset Location / Reset View Locations；View: Move View / Move Focused View（键盘）；Panel Position 与 4 个 `workbench.action.positionPanel*`；Panel Alignment；Activity Bar position/size；Customize Layout control |
| D2 | User interface | https://code.visualstudio.com/docs/editing/getting-started/userinterface.md | 六大区域定义；"reorder them by using drag and drop"；Primary↔Secondary Side Bar 拖放；"Each time you start VS Code, it opens up in the same state…" |
| D3 | Views UX Guidelines | https://code.visualstudio.com/api/ux-guidelines/views.md | View / View Locations / View Containers 定义；"drag an entire View Container from the Activity Bar to the Panel (or vice versa) and can also move individual Views"；icon 用于"moved to the Activity Bar" |
| D4 | Activity Bar UX Guidelines | https://code.visualstudio.com/api/ux-guidelines/activity-bar.md | "Users can drag the item to other locations like the Panel to customize their layout" |
| D5 | Contribution Points | https://code.visualstudio.com/api/references/contribution-points.md | `contributes.viewsContainers` 只支持 `activitybar`/`panel` 作为初始位置；`contributes.views` 可挂 explorer/scm/debug/test/自定义容器；`icon`/`contextualTitle` 用途 |

> 备用可读形式：去掉 `.md` 后缀即官方渲染页（如 https://code.visualstudio.com/docs/configure/custom-layout ，实测 HTTP 200）；GitHub 镜像 docs 仓库路径 `microsoft/vscode-docs/docs/configure/custom-layout.md` 亦存在。

## 2. microsoft/vscode 源码（main 分支）

> 检索约定：用符号名 / 命令 ID，不用行号（AGENTS §0.5 L12）。`github.com/.../blob/main/...` 为人读入口；`raw.githubusercontent.com/microsoft/vscode/main/...` 为纯文本入口。

| # | 文件 | 人读 URL | 关键符号 / 证据 |
|---|---|---|---|
| S1 | `src/vs/workbench/common/views.ts` | https://github.com/microsoft/vscode/blob/main/src/vs/workbench/common/views.ts | `Extensions.ViewContainersRegistry` / `Extensions.ViewsRegistry`；`ViewContainerLocation`（Sidebar/Panel/AuxiliaryBar）与 `ViewContainerLocationToString`；`IViewDescriptor.canMoveView`；`IViewContainerModel.move(from,to)`；`IViewsRegistry.moveViews` / `onDidChangeContainer`；`IViewContainersRegistry.registerViewContainer` / `getViewContainerLocation`；`IViewDescriptorService.moveViewContainerToLocation` / `moveViewsToContainer` / `moveViewToLocation` / `canMoveViews` / `reset` |
| S2 | `src/vs/workbench/services/views/browser/viewDescriptorService.ts` | https://github.com/microsoft/vscode/blob/main/src/vs/workbench/services/views/browser/viewDescriptorService.ts | `VIEWS_CUSTOMIZATIONS = 'views.customizations'`；`IViewsCustomizations {viewContainerLocations, viewLocations, viewContainerBadgeEnablementStates}`；`StorageScope.PROFILE` / `StorageTarget.USER`；旧键 `views.cachedViewContainerLocations` / `views.cachedViewPositions`；`saveViewCustomizations`（只存差异）；`reset`；`registerGeneratedViewContainer`（ID 前缀 `workbench.views.service`）；`cleanUpGeneratedViewContainer`；`onDidStorageChange`；`canMoveViews()` = `!isSessionsWindow`；context key `${viewId}.canMove` / `.defaultViewLocation` / `${containerId}.defaultViewContainerLocation`；telemetry `viewDescriptorService.moveViews`；action `${containerId}.resetViewContainerLocation` |
| S3 | `src/vs/workbench/browser/dnd.ts` | https://github.com/microsoft/vscode/blob/main/src/vs/workbench/browser/dnd.ts | `CompositeDragAndDropObserver.INSTANCE`（`registerDraggable` / `registerTarget`）；`CompositeDragAndDropData {type:'view'|'composite', id}`；`DraggedViewIdentifier` / `DraggedCompositeIdentifier`；`LocalSelectionTransfer`；`toggleDropEffect`；`Before2D`；`GlobalWindowDraggedOverTracker` |
| S4 | `src/vs/workbench/browser/parts/views/viewPaneContainer.ts` | https://github.com/microsoft/vscode/blob/main/src/vs/workbench/browser/parts/views/viewPaneContainer.ts | `ViewPaneDropOverlay`；`DropDirection {UP,DOWN,LEFT,RIGHT}`；容器级/视图级 `registerTarget`；`moveViewsToContainer(..., 'dnd')`；`movePane` → `viewContainerModel.move(fromId,toId)`；`registerDraggable(pane.draggableElement, () => ({type:'view', id:pane.id}))`；`canMoveView` / `rejectAddedViews` 检查；命令 `views.moveViewUp/Down/Left/Right`（`Ctrl/Cmd+K` + 方向键）与 `vscode.moveViews({viewIds,destinationId})` |
| S5 | `src/vs/workbench/browser/actions/layoutActions.ts` | https://github.com/microsoft/vscode/blob/main/src/vs/workbench/browser/actions/layoutActions.ts | `workbench.action.moveView`（Quick Pick 选 view → `MoveFocusedViewAction.run`）；`workbench.action.moveFocusedView`（目标 Quick Pick：New Panel/Side Bar/Secondary Side Bar Entry + 现有容器；调用 `moveViewToLocation` / `moveViewsToContainer`）；`workbench.action.resetFocusedViewLocation`；`workbench.action.resetViewLocations` → `reset()`；`workbench.action.toggleSidebarPosition`；`workbench.action.positionPanelLeft/Right/Bottom/Top`；`workbench.action.customizeLayout`；`FocusedViewContext` 前置检查与 `dialogService.error` 文案 |
| S6 | `src/vs/workbench/browser/parts/views/viewMenuActions.ts` | https://github.com/microsoft/vscode/blob/main/src/vs/workbench/browser/parts/views/viewMenuActions.ts | `ViewContainerMenuActions`：scoped context key `viewContainer` 与 `viewContainerLocation`（`ViewContainerLocationToString`），在 `onDidChangeContainerLocation` 时更新；`MenuId.ViewContainerTitleContext` |

> 未逐行核验但由 S1/S2 的 import 关系可确认相邻文件（按需再查）：`src/vs/workbench/services/views/common/viewContainerModel.ts`（`ViewContainerModel`、`getViewsStateStorageId`）、`src/vs/workbench/browser/parts/activitybar/activitybarPart.ts`、`src/vs/workbench/browser/parts/compositeBar.ts`（Activity Bar 图标顺序与持久化）、`src/vs/workbench/browser/parts/panel/panelActions.ts`。**这些文件未作为主报告的一手证据**，其中"图标顺序存储键"等细节本报告未下结论。

## 3. 命令 ID 速查（可直接复制到 VS Code 命令面板核对）

```
workbench.action.moveView                  # View: Move View
workbench.action.moveFocusedView           # View: Move Focused View
workbench.action.resetFocusedViewLocation  # View: Reset Focused View Location
workbench.action.resetViewLocations        # View: Reset View Locations
views.moveViewUp / views.moveViewDown / views.moveViewLeft / views.moveViewRight
                                           # 同容器内排序，Ctrl/Cmd+K + 方向键
vscode.moveViews                           # 内部命令，参数 {viewIds, destinationId}
workbench.action.toggleSidebarPosition     # View: Toggle Primary Side Bar Position
workbench.action.positionPanelLeft/Right/Bottom/Top
workbench.action.customizeLayout           # Customize Layout…
workbench.action.toggleActivityBarVisibility
```

## 4. 证据强度分级

| 级别 | 含义 | 本次对应 |
|---|---|---|
| A（一手、直接引用） | 官方页面原文或源码符号，本次实际读取 | D1–D5、S1–S6 |
| B（一手、由引用关系推断） | 文件存在且被 A 级文件 import，但未逐行读取 | §2 末尾"未逐行核验"清单 |
| C（社区/二手） | web_search 命中的博客/StackOverflow/DeepWiki | 仅用于发现线索，**未进入主报告结论** |

## 5. 复核提示

- `main` 分支是活分支：若未来符号改名，用本报告列出的**命令 ID 与存储键**检索更稳定（它们通常是稳定 API）。
- GitHub raw 偶发 `fetch failed`：属瞬时网络问题，重试即可；不要因此改判"链接失效"。
- 本清单只证明"VS Code 事实如何"，不证明"Chorus 应该怎么做"；后者见 [`report.md`](report.md) §6–§7，且需用户拍板。

## 6. 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-21 | v0.1 | 初稿：5 篇官方文档 + 6 个源码入口 + 命令速查 + 证据分级 | open-source-researcher |
