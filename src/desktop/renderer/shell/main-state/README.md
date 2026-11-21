# src/desktop/renderer/shell/main-state/ — UI-40 MainState 纯状态层

> **状态**：UI-40（task-129）+ UI-41 + UI-42 + UI-43（task-132）+ UI-45 + UI-47 v0.7 IA + **UI-52 v0.8 singleton Page**（task-146/150）；Surface=pages|contract 在 ShellState，AgentPage 全局唯一 + 详情页签场景，FilePage 全局唯一多文件 tabs，ArchitecturePage 全局唯一；双页两个不同类型，第三类型替换对侧。不新增后端、不写 localStorage、不 commit。

## 职责

- `tab-id.js`：PageTab 身份（agent/architecture/file）规范化、`pageIdentityOf`、`sceneKey`、旧 ViewTab 兼容转换；每 Page 最多 10 个同类型 tab。
- `page.js`：`createPage/withTab/withoutTab`、PageScene（`chorus.pageScene.v1`）构造与 sanitize；只保留 tab 身份/active/scroll/selection/draft/selectedNode/popover/detailTab；UI-45 起 `scrollByTab[tabId]` 为 `scrollKey→scrollTop` 对象；UI-47 AgentPage 只绑定一个 agent，`detailTab` 记录概览/会话/文件引用。
- `scene.js`：内存 `Map` 语义 LRU archive（≤8 scene、单 scene ≤8KB、总 ≤64KB）；`putScene` touch/evict、`takeScene` consume、`savePageScene`、scene purity。
- `main-state.js`：`emptyMainState`、`openPage`、`trigger`、`advanceTransition`、`closeTab/closePage`、`activateSide`、`updatePageScene`；状态形状严格为 `Empty | Single(page) | Dual(left,right,activeSide,transition)`。
- `selectors.js`：`activePage/activeTabOfState/pageAt/pages/canFitDual/isTransitioning/otherSide`；`TWO_PAGE_MIN=900`。
- `index.js`：公共纯 API 出口；同时包含 `mainStateFromLegacy` / `legacyFromMainState` 旧 ShellState 薄适配（未启用 page mode 的 legacy 测试/兼容 backstop 使用；真实 UI 由 `state/bridge/` 把 old action 路由到 Trigger/Lifecycle）；不 import DOM、API、渲染模块。
- [`trigger/README.md`](trigger/README.md)：UI-41 Trigger Engine（有向触发图、Activity 不触发页面、source 保护、archive save/restore）。
- [`lifecycle/README.md`](lifecycle/README.md)：UI-42 生命周期（cooling→saved→exiting→replaced 幂等推进、restoring→active、失败/超时丢 scene）。
- [`singleton/README.md`](singleton/README.md)：UI-52 v0.8 每类 Page 全局唯一（Agent 替换 identity、File 唯一页多 tabs、Architecture 单页、第三类型替换对侧、旧同类型 Dual 收敛）。
- UI-44：真实 UI 状态不保留 `activeRegion` 顶层，`activeRegion` 仅是 selector 从 `activeSide` 派生；`regions` 只作 DOM 派生；旧 `view/open|navigate|close|focus|merge` 不再被 tabs-view dispatch（由 `state/bridge/` 兼容 backstop）。

## 边界

- 不做 Trigger Engine（UI-41）、不做 cooling/saved/exiting/restoring 的 DOM/动画/数据拉取（UI-42/43）；本层只推进状态。
- 不存渲染数据：API 响应、文件内容/buffer、HTML/outerHTML、命令结果正文、DOM/节点实例、图片/二进制、渲染缓存一律禁止进入 PageScene。
- 不写 localStorage/跨重启持久化；MainState 与 archive 只在同会话内存。
- 不保留 `activeRegion` 作为 MainState 顶层；旧 `activeRegion` 仅在 `legacy-adapter` 的旧 UI 兼容出口存在。
- 不修改现有 UI 行为：旧 ShellState 仍在用 regions 运行；UI-40 只新增镜像与纯模块，UI-41/43 才切换。
- 不伪造页面数据/恢复数据；`restoring` 状态只表示待 UI-42 拉数据，不由本层补内容。

## 依赖

- 仅依赖同目录 `tab-id/page/scene/selectors`；无外部运行时依赖。
- 旧 `shell/state/shell-state.js` 单向 import `legacy-adapter` 生成 `mainState` 镜像；main-state 不反向 import 旧 state。
- 测试：`tests/unit/main-state.test.ts`；门禁 `pnpm typecheck/test/build/check`。
- 设计单一事实源：`docs/design/brand/frontend-main-state.md` v0.6 §8 不变量、§6 scene 限制。

## 设计取舍

- **Page 为页面单位，region 只是旧 UI 布局适配**；MainState 不出现 regions。
- **源页面永不替换**：`trigger` 的 Single 异类型只在 `canFitDual` 时新建另一 Page；否则 `cannot-fit` no-op；Dual 只冷却/替换目标侧。
- **同类型 tab 在 Page 内**：`withTab` 同 identity 聚焦、异 type 直接 `type-mismatch`，不 append。
- **transition 串行**：cooling→saved→exiting→replaced；期间 `trigger/closeTab/activateSide` 一律 no-op，避免 P0 队列。
- **scene 先 sanitize 再入 archive**：超过单 scene/总预算拒绝；LRU 淘汰最久未用；`takeScene` 原子 consume，避免恢复后重复套旧状态。
- **adapter/legacy 仅兼容**：task-129 的镜像 adapter 保留给未启用 page mode 的旧单测与 backstop；task-132/133 真实 UI 已由 `page/*` + bridge 接管，production state 不存 `activeRegion` 顶层，不再走 type replacement/merge。

## 约束

- 新文件源码 ≤300 行、测试 ≤400 行；文件夹 README 五段语料保留。
- PageScene JSON 必须可序列化；不得出现函数/DOM/循环引用；恢复时先按 identity 拉数据（UI-42），数据 ready 前不得渲染 scene 内容。
- 每 Page tabs 同 type、≤10；Dual 两侧 Page 非空；activeSide 指向存在侧；Empty 没有 activeSide。
- `canFitDual` 默认阈值 900px；窄窗 Single 异类型 no-op、Dual 收敛由 UI-43 执行。
- 本层不写 `localStorage`；`chorus.pageScene.v1` 仅是 P1 key 预留。
