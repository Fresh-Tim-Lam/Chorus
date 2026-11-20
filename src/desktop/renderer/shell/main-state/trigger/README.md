# src/desktop/renderer/shell/main-state/trigger/ — UI-41 Trigger Engine

> **状态**：UI-41（task-130）纯 engine；依赖 UI-40 MainState 核心。旧 UI 尚未接入；UI-43 迁移时使用。无 DOM/API/渲染数据。

## 职责

- `trigger-engine.js`：把用户意图映射为 MainState 动作：
  - `architecture-to-agent`：架构页节点 → AgentPage；
  - `agent-to-file`：AgentPage 文件引用 → FilePage；
  - `sidebar-to-page`：侧栏条目 → 对应 Page；
  - `activity`：只返回 `sidebarOnly`，**不改变 MainState**。
- 导出 `applyTrigger(state,payload,options)`、`applyActivity`、`createTriggerIntent`、`normalizeIntent`、`isKnownIntent`、`allowedTargetTypes`、`TRIGGER_INTENTS`。
- 结果状态固定为 `opened | focused | created-other | replaced | blocked | narrow | no-op`。
- 衔接 PageScene archive：Dual 异类型替换前先 `savePageScene`；Single 新建另一页时把 archive 传入 MainState，用 `restoring` + consume 恢复。
- `main-state/index.js` 统一导出本 engine，供 UI-43/测试使用。

## 边界

- **Activity 不是页面触发**：`applyTrigger({intent:'activity'})` / `applyActivity` 返回 `no-op + sidebarOnly`，state 原样返回；UI 只应切 sidebar/activity。
- **source 永远是 state 的 active Page**；payload 只能补充目标/原因，不能指定别的 source；source 页 type/tabs 永不被替换。
- 未知 intent、非法 payload、目标类型不匹配、source 类型不匹配、sourceSide 非 active → `no-op`，状态不变。
- transition 中、限 10、MainState blocked → `blocked`；Single 异类型无法承载 → `narrow`；transition 由 UI-42 推进，本 engine 只启动 cooling 并返回 `replaced`。
- 不写 localStorage；不保存 API/HTML/DOM/文件内容/命令结果；不新增后端。
- 不修改旧 UI；UI-41 只提供纯函数与测试。

## 依赖

- `../main-state.js`：`trigger`、MainState 类型；
- `../selectors.js`：`activePage`、`isTransitioning`、`otherSide`；
- `../tab-id.js`：`normalizePageTab`、`PAGE_TYPES`；
- `../scene.js`：`savePageScene`；
- 测试：`tests/unit/trigger-engine.test.ts`；门禁 `typecheck/test/build/check`。

## 设计取舍

- engine 不重复实现 MainState 状态机；所有页面变化都委托 `trigger`，保证 source 保护/scene 口径一致。
- 同类型目标不传 archive（避免为“加 tab”误消费旧 scene）；只有“新建另一 Page”或替换目标侧才走 archive。
- Dual 异类型先保存目标页 scene，再启动 `cooling`；新目标页的恢复/loading 由 UI-42 在 replacement 时完成，engine 不阻塞 transition。
- Activity 只返回标记而非变更 MainState，避免 UI-41 又变成替代源页面的路径。

## 约束

- 新文件源码 ≤300 行；测试 ≤400 行；本目录 README 五段语料。
- `payload.intent` 必须是已知 intent；`targetView` 必须能规范化为 PageTab。
- 页面 source 规则：架构→Agent 只接受 architecture source；Agent→File 只接受 agent source；sidebar 可接受任意 active Page。
- 结果必须包含 `state` 与 `status`；页面未变化时 state 必须原引用或结构等价。
- 不改变 `Page`/`PageScene` 字段；scene 不存渲染数据。
