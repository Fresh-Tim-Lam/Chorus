# T-0048：多窗口管理器设计（D-247）

> schema: chorus/evidence-note/v1
> task: T-0048（设计派发；**不是**任务关闭、D-247 关闭、验收 L5/L6 或评审通过）
> decision: [`../../todo/decisions.md`](../../todo/decisions.md) D-247（commit `538441b decision(popover): dispatch 10-window and tool detail designs`）
> date: 2026-11-27
> deliverable: [`../../docs/design/0031-popover-multiwindow.md`](../../docs/design/0031-popover-multiwindow.md)（本轮唯一 ADR 产物）
> status: design-written-review-pending-not-implemented-not-accepted

## 1. 用途

记录 D-247「悬浮小窗显示上限调高到 10（最多同时显示 10 个小窗）」的设计派发结果：为什么不能改常量、多窗口管理器的身份 / 并存 / z / 焦点 / 满窗 / 清理 / 验收口径，以及本轮严格边界。

## 2. 只读核对的权威来源

| 来源 | 核对事实 |
|---|---|
| [`../../evidence/AGENT-UI-ANNOTATIONS-001/multiwindow-and-tool-details-d247-d248.md`](multiwindow-and-tool-details-d247-d248.md) | 用户原话「上限 10 = 最多同时显示 10 个小窗」；明确「单例 portal + 单 state + 单 windowNode，不能把上限常量从 1 改成 10」；要求稳定 id / 独立 lifecycle+geometry+state / 统一 z / 焦点策略 / 满 10 策略 / 不静默关闭已固定窗 |
| `../../todo/decisions.md` D-237 / L13 | 不做兼容、一律革命式；本设计删除单例语义，不留 shim、不双语义 |
| `../../todo/decisions.md` D-240；ADR-0030 §14.1–§14.3 | 文件落点 `content/popover/`；`content/` 直接 `.js` 10/10；CSS 棘轮；z 权威 20/40/41/42/50/60/100/300/301 |
| `../../todo/decisions.md` D-241；ADR-0030 §15.2 / §15.3 | 去引导线、z=49 退役、rAF 合帧 + 帧边界提交 + 每帧至多一次位置写；3px / 260ms / 钳制 / 键盘等价保留 |
| `../../todo/decisions.md` D-244；`popover-hover-state-bug-d244.md`；`t0045-popover-hover-persistence.md` | 持久窗（pinned/unpinned/minimized）不得被无关悬停关闭 / 替换 / 降级 / 重排；hover 只在无持久窗时创建预览；点击可显式替换；`show()` 瞬态守卫须在 `!tool → hide()` 之前 |
| `../../todo/decisions.md` D-246 | 按钮组视觉属美工任务，本轮不碰字形 / 图标 / 布局 |
| `../../todo/decisions.md` D-248 | 工具详情字段另案（T-0049），本轮不定义、不编造 |
| `src/desktop/renderer/shell/content/agent-tools-ui.js`（167 行） | `app` 单例 + `popoverApp()`；`onPointerOver` / `onPointerOut` 的 `isPersistent()` 门控；mount `stop()` 调用 `popover.hide()` |
| `src/desktop/renderer/shell/content/popover/controller.js`（295 行） | `state` / `windowNode` / `timer` / `frame` / `drag` / `resize` / `occupied` / `lastTrigger` / `returnFocus` 全为单份；`activate()` 仅 `portal.appendChild(windowNode)` |
| `src/desktop/renderer/shell/content/popover/state.js`（60 行）、`geometry.js`（140 行）、`frame.js`（42 行）、`markup.js`（41 行）、`popover/README.md`（42 行） | 五态模型；z map；`pickColor` 三令牌；`cascadeOffset = 18*((n-1)%8)` 在 10 窗时第 9/10 窗与第 1/2 窗完全重叠；`openPosition` 钳制；单槽 rAF |
| `src/desktop/renderer/shell/shell.css:954–980` | `.cvn-portal{display:contents}`；`.cvn-win{z-index:50}`、拖拽 60 已存在；多窗置顶只需 DOM 移末，无需新增 CSS 行 |

## 3. 设计落地清单

| 议题 | 定稿口径 |
|---|---|
| 身份 | `windowId = toolId + '#' + ordinal`；ordinal 按 toolId 独立递增、进程内不复用；去重激活为默认，`forceNew` 才开新实例 |
| 权威 | 进程级单 portal + `Map<windowId, WindowRecord>` + `order[]` + `activeId` + manager 级 aria-live；controller 降为事件编排 |
| 并存 | `CAPACITY=10`，含 minimized 窗；瞬态预览全局至多 1 个（故持久窗最多 9） |
| 逐窗 | 每窗独立 lifecycle / geometry / state / node / frame / timer / drag+resize / trigger+returnFocus / color / touchSeq |
| 满窗 | 去重激活 → 回收唯一瞬态预览 → 显式拒绝（`reason:'cap'` + 播报）；无队列、无 LRU、`replaceId` 只在调用方显式指定时替换；绝不静默关闭 pinned |
| z | 普通窗 50、拖拽窗 60、DOM 移末置顶；不使用 49、不取带外值、不用无界 z 公式 |
| 焦点 | 单一 `activeId`；点击聚焦本窗头栏、hover 不抢焦点；关闭活动窗才归还**本窗** trigger；关闭非活动窗不改焦点 |
| D-244 推广 | `isPersistent(record)` 逐窗谓词 + `hasPersistent()` registry 查询；hover 不触碰持久窗，连定时器都不排程 |
| 逐窗交互 | drag/resize/minimize/close 全部沿用既有 rAF / 3px / 260ms / 钳制 / 键盘等价；仅激活改变 DOM 顺序 |
| 清理 | close 幂等释放 timer/frame/capture/node/registry；mount `stop()` 按 `ownerId` 只关本面板窗；无跨进程持久化（Q2 OPEN） |
| 实现约束 | 新纯模块落 `content/popover/`，每模块 ≤300 行；`content/` 直接 `.js` 仍 10/10；`shell.css` 不增行；不改按钮视觉（D-246）与详情字段（D-248） |

## 4. 关键实现前置项（派发实现时须带上）

1. `cascadeOffset` 现行 `%8` 必须改为覆盖 1..10 的确定性序列（如 `CASCADE × ((index-1)%10)`），否则第 9/10 窗完全重叠。
2. controller 的单例字段必须**删除**，不得保留「单例路径 + 多窗路径」双语义（D-237/L13）。
3. z 顺序权威是 DOM 顺序 + 固定 50/60；禁止在 50–60 内发明逐窗 z 差，禁止复用 `guides=49`。
4. 满窗拒绝必须可测：`open()` 返回确定性 result（含 `reason`），manager 级 aria-live 播报；不创建 DOM 节点。

## 5. 边界与未做

- 本轮只写两份文件：本证据与 ADR-0031。**未改**产品代码、CSS、测试、todo/decisions、任务板、dispatch-log、索引、既有证据（含 `popover/README.md`）。
- 未关闭 T-0048 / D-247；未产出实现、未跑门禁、未做验收 L0–L6；评审通过 ≠ 验收通过。
- 验收 L5（真实 DSH 会话，含 10 窗拖拽 p95 ≤16.7ms）与 L6（用户点检「最多 10 窗 / 无 D-244 回归 / 焦点正确」）由 Lead 组织，Agent 不代替。
- 按钮组视觉（D-246）与工具详情字段（D-248 / T-0049）未触碰；本设计不发明任何字形或声明字段。

## 6. 开放问题

- OQ-1：最小化窗是否计入 10 槽（默认计入，待 L6）。
- OQ-2：显式 `replaceId` 的 UI 触发方式未定（API 先行，不发明控件）。
- OQ-3：3 个身份令牌轮换到 10 窗必然重复；默认靠标题 + ordinal 消歧（待 L6）。
- OQ-4：跨进程窗口持久化（D-236 Q22 / ADR Q2）保持 OPEN。
- OQ-5：点击已有 toolId 默认激活而非开新实例（待 L6）。
- OQ-6：外部点击 / Esc / 视口滚动只作用活动窗而非批量关闭（待 L6）。
- OQ-7：10 窗同屏的拖拽性能按 D-243 门槛在 L5 核验。

## 7. 决策留痕（L10）

```
Decision: T-0048 产出 ADR-0031——D-247 的多窗口能力按 D-237/L13 以革命式替换实现：进程级 keyed registry + 稳定 windowId(toolId#ordinal) + 逐窗 lifecycle/geometry/state/资源，CAPACITY=10，满窗用「去重激活→回收唯一瞬态→显式拒绝/显式替换」且绝不静默关闭 pinned；z 沿用 D-240（50/60、DOM 移末、49 退役），焦点单所有权，D-244 推广为逐窗不变式。本轮只写 ADR 与本证据两处，不实现、不关闭任务或决策。
Why: 单例结构在改常量时会状态串线、重犯 D-244 悬停误关、焦点错还，且 cascade mod8 在 10 窗完全重叠；必须先以 ADR 固化身份、满窗、z、焦点与清理口径，才能让 dev-implementer 一次派发到位而不返工。按 L10 在提交内留 Decision/Why，按验收阶梯 L5/L6 不由 Agent 代替用户点检。
```
