# src/desktop/renderer/shell/main-state/lifecycle/ — UI-42 Page 生命周期与现场恢复

> **状态**：UI-42（task-131）纯状态层；依赖 UI-40/41。旧 UI 未接入；UI-43 迁移时使用。无 DOM/API/渲染数据。

## 职责

- `lifecycle.js`：
  - 确定性推进 transition `cooling→saved→exiting→replaced`：`advanceLifecycle(state,{toPhase,archive})`，可一次推进到目标阶段，已到/超过目标返回 `no-op`（幂等）；
  - 手动单步仍可用 MainState 的 `advanceTransition`；transition 期间 trigger/close/activate 由 MainState/Trigger Engine no-op；
  - `markRestoreStarted(state,side,now)`、`finishRestore(state,side,{ok,now,timeoutMs,archive})`、`failRestore`；
  - `restoreTimedOut(page,now,timeoutMs)`、`isRestoring`、`isRestoreFailed`、`isLifecycleBlocked`；
  - 失败/超时：清空 Page 的恢复 scene、设置 `restoreFailed`，不重放旧内容；如果调用方仍持有 archive，删除对应 scene。
- 与 Trigger Engine 衔接：replacement 前保存 scene（engine 负责）；Single 新 Page 以 `restoring` 创建；lifecycle 完成/失败后 activeSide 保持目标侧。
- `main-state/index.js` 统一导出。

## 边界

- 不拉取真实文件/Agent/架构数据；数据 ready 由 UI-43/content 层通知 `finishRestore({ok})`；lifecycle 只做状态与 loading/错误标记。
- 不在数据 ready 前渲染 scene；`restoring` 期间 Page 只显示骨架/loading（UI-43），本层不提供内容。
- 不把 API 响应、文件内容、HTML、命令结果、DOM、图片写进 PageScene；失败时只清状态。
- 不写 localStorage、不新增后端、不改旧 UI。
- 不跳过 phase：`advanceLifecycle` 只能向前推进；replaced 后 transition 为空，再调用为 `no-transition`。
- 超时是纯函数判定（now/timeout），不启动真实定时器；UI 可驱动。

## 依赖

- `../main-state.js`：`advanceTransition`、MainState 类型；
- `../page.js`：`createEmptyScene`、`syncScene`、`pageIdentityOfPage`；
- `../scene.js`：`takeScene`（失败时删除 archive 残留）；
- `../selectors.js`：`isTransitioning`；
- 测试：`tests/unit/lifecycle.test.ts`；门禁 `typecheck/test/build/check`。

## 设计取舍

- 用 `toPhase` 做幂等推进，避免多个驱动源（动画帧/定时器/用户手动）重复跳过状态；单步 API 保留给 UI-42 动画逐帧驱动。
- 失败恢复保留 Page 外壳（tabs 身份）但 scene 为空并标记 `restoreFailed`，由 UI-43 显示错误；不把 Page 内容伪造成旧数据。
- 失败时优先 consume/drop archive 中的 scene，避免同一 identity 下次误恢复过期状态。
- 同类型加 tab 不进入 lifecycle，也不消费 archive；只由 Trigger Engine 的“新建 Page/替换目标”路径进入 restoring。
- transition 完成时 source 保持 background、target active，activeSide=目标侧；与 MainState 替换语义一致。

## 约束

- 新文件源码 ≤300 行、测试 ≤400 行；本目录 README 五段语料。
- `finishRestore` 只能作用于 `status='restoring'` 的 Page；重复调用/非 restoring → no-op。
- `now`/`timeoutMs` 必须由调用方显式传入；默认超时 15000ms；不读真实时钟。
- `restoreFailed` 页面不再进入 restoring；再次打开同 identity 时按新 Page/scene 流程处理。
- 不改变 MainState 顶层 union；lifecycle 只是动作/selector 层。
