# 0031 — 悬浮小窗多窗口管理器（D-247 / T-0048）

> **用途**：响应 D-247（用户原话「悬浮小窗显示上限调高到 10」，追问确认「上限 10 = 最多同时显示 10 个小窗」），把当前**单例 portal + 单 state + 单 windowNode** 的悬浮小窗**革命式替换**为多窗口管理器。本文**只设计、不实现**；不改产品代码、CSS、测试、决策、任务状态、索引或共享证据。
> **状态**：设计提案（architecture designer，2026-11-27，T-0048 / D-247）；待 design-lead / dev-reviewer 评审与 Lead 采纳；未授权改实现。验收 L5（真实 DSH 会话）与 L6（用户点检）未做，本文不关闭任何决策或任务。
> **日期**：2026-11-27
> **读者**：用户（L6 点检「最多 10 个同时显示」）、Lead（派发 / 门禁 / 裁决）、dev-implementer（后续实现）、dev-reviewer、design-lead、todo-curator（原话留痕）。
> **关联决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-237（不做兼容、一律革命式 → 不变量 L13）、D-239（视觉基线重做）、D-240（文件计划 / 统一 z 映射）、D-241（去引导线 / z=49 退役 / rAF 合帧）、D-242（Q8 Chorus-native 令牌几何）、D-243（L5 拖拽性能预注册）、D-244（持久窗不被无关悬停关闭）、D-245（删除核验按钮）、D-246（按钮组视觉交美工）、D-247（本文上限 10）、D-248（工具详情来源，另案）。
> **关联文档**：[`0030-popover-covenant-style.md`](0030-popover-covenant-style.md) §3（五态）、§14.1–§14.3（文件落点 / CSS 棘轮 / z map）、§15–§17（现行口径）；[`../../evidence/AGENT-UI-ANNOTATIONS-001/multiwindow-and-tool-details-d247-d248.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/multiwindow-and-tool-details-d247-d248.md)（用户原话登记）；[`../../evidence/AGENT-UI-ANNOTATIONS-001/t0048-multiwindow-design.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/t0048-multiwindow-design.md)（本轮设计证据）。

## 1. 目的与范围

把「同时最多显示的小窗数」从实现事实上的 **1** 提升为用户确认的 **10**。这不是把常量 `1` 改成 `10`：当前实现是**单例结构**，一处 state、一个 windowNode、一个悬停定时器、一份拖拽/缩放手势、一个焦点归还目标、一次置顶动作。若只改上限，开第二个窗口会覆盖第一个窗口的内容、坐标、颜色、钉住态与焦点目标，并重新引入 D-244 的「无关悬停误关」。

按 **D-237 / 不变量 L13**：删除单例语义，替换为**多窗口管理器（WindowManager）**；不留兼容 shim、不留「单例模式开关」、不保留双语义。历史单例只在本 ADR 与证据中留痕，不作为现行配置。

范围限定：只设计窗口的**身份 / 并存 / 生命周期 / 几何 / z / 焦点 / 满窗策略 / 清理 / 验收**；**不定义工具详情字段内容（D-248）**、**不定义按钮字形或视觉（D-246）**、不改 z 权威表（D-240）。

## 2. 当前单例上限（根因盘点）

| 单例载体 | 现状文件 | 开第 2 个窗会怎样 |
|---|---|---|
| 单 portal（进程级） | `agent-tools-ui.js:99–105` `app` 单例；`controller.js:17–20` 一个 `.cvn-portal` | portal 可保留单份，但必须容纳多个窗节点 |
| 单 `state` | `controller.js:22`、`state.js:10–18` | `show()` 的 `transition('show')` 会返回全新 state，第 1 窗内容/坐标/钉住态被丢弃 |
| 单 `windowNode` | `controller.js:23` | `render()` 先 `windowNode.remove()`，旧窗 DOM 被销毁 |
| 单 `timer` / `frame` / `drag` / `resize` | `controller.js:24–27`、`frame.js` | 第二个窗的 hover 关闭会关掉整个屏幕；拖拽状态串到两窗 |
| 单 `lastTrigger` / `returnFocus` | `controller.js:28–29` | 关闭任一窗都会把焦点还到「最后一个被点过的按钮」，可能不是该窗来源 |
| 单 `occupied` 颜色集 | `controller.js:27`、`geometry.js:116–119` | 只有一个色位；第 2 窗会挤掉第 1 窗的色 |
| 单 `active` 概念（无） | `controller.js:73` `activate()` 直接 `portal.appendChild(windowNode)` | 没有「当前焦点窗」概念，Esc / 外部点击 / 视口事件会误关全部 |
| 单窗级联索引 | `geometry.js:121–133` `cascadeOffset = 18 × ((n-1) % 8)` | 8 余数在 10 窗时第 9、10 窗与第 1、2 窗**完全重叠** |

结论：上限是**结构性**的，不是数值性的；必须新建 registry 与逐窗记录，并把上述每份单例状态降为记录内字段。

## 3. 决策总览

1. 引入进程级 `WindowManager`：持有**唯一** portal、`Map<windowId, WindowRecord>`、窗序数组、单调 `touchSeq`、每工具序号分配器、单一 `activeId`、单一 manager 级 `aria-live`。
2. `CAPACITY = 10`；按窗口记录计数（含最小化窗），不含 portal 本身。
3. 稳定身份 `windowId = toolId + '#' + ordinal`；同 toolId 的重复实例用递增 ordinal 区分，序号进程内不复用。
4. 每个窗拥有独立 lifecycle / geometry / state / DOM node / 手势 / 定时器 / 帧调度器 / 触发元素 / 焦点归还标志 / 颜色 / z 序位。
5. z 顺序只用 D-240 带：普通窗 `50`、拖拽中 `60`；置顶靠 DOM 移到末尾；**不使用 49**（guide 已退役），不取带外值，不占用 20/40/41/42/100/300/301。
6. 焦点单一所有权 `activeId`；关闭时仅当被关窗是焦点属主才归还其自身触发元素。
7. D-244 推广为**逐窗不变式**：任何 hover 都不得关闭 / 替换 / 降级 / 重排任何持久窗；hover 预览至多一个且只在没有持久窗时创建。
8. 满 10 策略：**先去重激活 → 再回收唯一瞬态预览 → 否则显式拒绝**；无队列、无 LRU 自动驱逐、绝不静默关闭已钉住窗。显式替换只作为调用方传入目标窗的 API 能力，不自动发生。
9. 实现落点沿用 D-240 §14.1：`src/desktop/renderer/shell/content/popover/` 子文件夹内新增纯模块；不在 `content/` 新增直接 `.js`（仍 10/10）；不新增 CSS 行数（沿用现有 `.cvn-*` 规则）。

## 4. 窗口身份模型

### 4.1 稳定 id 与实例序号

```
windowId      = toolId + '#' + ordinal        // 例：bash#1、bash#2、fs.read#1
ordinal       = 每个 toolId 独立、从 1 开始、进程内单调递增、关闭后不复用
toolId        = 来自工具注册表 id；约束不含 '#'（现行 registry id 为 kebab/snake 形式）
```

- 内部规范身份用元组 `(toolId, ordinal)`；DOM 上写 `data-window-id="<windowId>"` 仅用于调试与测试定位，**不作为权威**（权威是 registry 的 Map key）。
- 同 toolId 再次请求：默认**激活已存在实例**（去重），不静默开第二份；仅当调用方显式 `forceNew: true` 才分配下一个 ordinal。这既满足「重复实例」能力，又避免点击同一按钮刷出 10 个重复窗。
- 身份与内容解耦：窗口 id 在生命周期内不变；工具详情快照更新只刷新正文，不换 id、不换坐标、不换颜色。

### 4.2 Keyed registry（单一权威）

```
ManagerState = {
  portal,                 // 单份，进程级
  registry: Map<windowId, WindowRecord>,
  order: windowId[],      // 最旧 → 最新；镜像 portal 子节点顺序，供纯函数测试
  nextOrdinal: Map<toolId, number>,
  counter: number,        // 单调 touchSeq，仅用于排序，不写进 z-index
  activeId: windowId | null,
  live: HTMLElement,      // manager 级 aria-live（满窗拒绝 / 批量清理播报）
  cap: 10,
}
```

`WindowRecord`：

| 字段 | 语义 |
|---|---|
| `id / toolId / ordinal / color` | 身份与逐窗身份色（来自 D-242 三令牌轮换，见 §4.3） |
| `state` | 现有 `state.js` 形状逐窗一份：`lifecycle`、`minimized`、`resizable`、`left/top/width/height`、`suppressedUntil`、`dragging` |
| `node` | 该窗 `.cvn-win` 节点；唯一 DOM 权威 |
| `frame` | 该窗独立 `createFrameScheduler`；拖拽/缩放帧边界互不串线 |
| `timer` | 该窗的 hover 关闭定时器；仅瞬态窗持有，关闭/回收即 clear |
| `drag / resize` | 该窗手势快照（pointerId、起点、origin、viewport、moved） |
| `trigger / returnFocus` | 该窗来源元素与「是否由本窗抢走焦点」标志；逐窗独立 |
| `ownerId` | 创建它的 mount 实例 id；面板卸载时按此精确回收 |
| `touchSeq` | 最近激活序号；仅排序，不参与 CSS z-index 计算 |

### 4.3 颜色身份

沿用 [`geometry.js`](../../src/desktop/renderer/shell/content/popover/geometry.js) 的 `pickColor(used)` 与 D-242 的三个既有语义令牌（`--color-highlight` / `--color-success` / `--color-action`），**不新增色板、不引入 D-248 字段**。10 窗超过 3 色必然重复：重复是允许的，身份消歧靠标题 + ordinal（`bash#2`），不靠扩色板；若要 10 色需另立设计决策（见 §15 OQ-3）。

## 5. 并发上限与满窗策略

### 5.1 上限定义

- `CAPACITY = 10`，指**同时存在的窗口记录数**，包括 `hover` 瞬态窗与 `minimized` 窗；portal 不计入。
- 最小化窗仍占槽位：它仍是打开的小窗，隐藏正文只是折叠；只有显式 close 释放槽位（OQ-1 待 L6 确认）。
- 瞬态预览至多 1 个（全局），持久窗最多 9 个；这是从「hover 不得影响持久窗」推出的上界，不是独立配额。

### 5.2 打开决策阶梯（纯函数可测）

`open({ toolId, tool, trigger, intent, ownerId, forceNew })` 按序判定：

1. **无工具** → `{ok:false, reason:'no-tool'}`；不关闭任何既有窗（D-244 未登记 id 的悬停也不得关窗）。
2. **去重** → 同 toolId 已有窗且 `forceNew !== true`：激活该窗（置顶 + 必要时聚焦头栏 + 刷新正文），返回 `{ok:true, action:'activated', id}`；不占新槽位。
3. **hover 意图** → 若存在任一持久窗（`lifecycle ∈ {unpinned, pinned}` 或 `minimized`），直接 `{ok:false, reason:'persistent-owned'}`，**不触碰任何记录**；否则若已有唯一瞬态预览，复用其槽位（同 toolId 复用 id，不同 toolId 回收预览后以新 ordinal 开窗）；否则进入 4。
4. **容量** → `registry.size < 10` 则创建新记录；否则进入 5。
5. **满窗** →
   - 5a 若存在唯一瞬态预览：回收它（announce「临时预览已让位」），再创建新窗。**只回收瞬态**，持久/钉住窗一律不动。
   - 5b 否则 `{ok:false, reason:'cap', cap:10}`，manager 级 aria-live 播报「已达 10 个小窗上限，请先关闭一个」；不建节点、不改任何状态。
   - 5c 显式替换：调用方可传 `replaceId` 指定一个目标窗，管理器先按 §10 关闭该目标再开新窗；这是**用户/调用方显式选择**，必须播报，**绝不自动触发**。钉住窗也只在显式 close / 显式 replace 下才关闭。

### 5.3 被否决的替代方案

| 方案 | 否决理由 |
|---|---|
| LRU 自动驱逐最旧窗 | 会静默关闭用户已固定 / 正在操作的窗，直接违反 D-247「不得静默关闭已固定窗口」与 D-244 |
| 队列排队等空位 | 悬停/点击意图有强时效性；排队会在用户早已转移注意力后弹出「迟到」的窗，制造 surprise window |
| 复用单窗内容、只换标题 | 退化为补丁式单例，无法「同时显示 10 个」 |
| 把第 11 个窗临时抬到 z>60 | 越出 D-240 带，会撞进 file-toc/toast/tooltip |

## 6. 独立 lifecycle / geometry / state

- **lifecycle**：每窗一份五态（D-239 / ADR-0030 §3）：`hover` / `unpinned` / `pinned` 互斥，`resizable` 可叠加，`minimized` 遮蔽但不销毁原生命周期。过渡只在目标 `WindowRecord.state` 上运行，绝不写其他记录。
- **geometry**：每窗自己的 `left/top/width/height`、`suppressedUntil`、手势快照与帧调度器。拖拽窗 A 只写 A 的 `left/top`；缩放窗 B 只写 B 的 box；C 的颜色、钉住、位置与内容保持不变。
- **打开位置**：沿用 `openPosition(anchor, size, viewport, index)` 与视口钳制，但 `index` 改为**当前持久窗计数 + 1**，并须把 `cascadeOffset` 的 `mod 8` 改为覆盖 1..10 的确定性序列（例 `CASCADE × ((index-1) % 10)`，最大 162px，仍钳制）。现行 `% 8` 在 10 窗时产生完全重叠，属实现必须修正项；这仍是确定性级联，**不是**自动避让/平铺（非目标）。
- **互锁禁止**：任何窗的 open / close / pin / minimize / drag / resize 都不触发其他窗的 state 迁移、定时器重排或 DOM 重建；唯一允许的跨窗影响是 `activate()` 改变 DOM 顺序（§7）。

## 7. z 顺序与置顶（D-240，无 guide=49）

**权威映射仍为 D-240 §14.3，且 §15.2 已退役 `guides=49`：本设计不使用 49，也不恢复任何 guide 常量/节点。**

| 用途 | z | 本设计用法 |
|---|---|---|
| tab-context-menu / history-menu / history-detail / tool-detail | 20 / 40 / 41 / 42 | 不占用、不重排 |
| **popover（所有普通小窗）** | **50** | 10 个窗**全部**取 50，靠 DOM 顺序定上下 |
| **dragging popover** | **60** | 仅当前拖拽的那一个窗临时取 60（单指针，同时至多一个） |
| file-toc / toast / tooltip | 100 / 300 / 301 | 不占用；拖拽窗仍低于它们 |
| guides | ~~49~~ | 退役，禁止出现（D-241） |

- `activate(id)`：`counter += 1`；记录 `touchSeq`；把该窗 `node` `portal.appendChild(node)` 移到末尾；更新 `order` 与 `activeId`。**不改 z-index 数值**，不使用 `20 + (++zSeq % 1000)` 无界公式（D-240 已作废）。
- 同 z=50 的堆叠顺序 = DOM 子节点顺序 = `order`；最后一个子节点在最上。拖拽结束把 `data-dragging` 置回 `false`，该窗回落到 50 但仍保持在 DOM 末尾（顶层）。
- 现有 `shell.css:955–956` 的 `.cvn-win{z-index:50}` / `[data-dragging="true"]{z-index:60}` 已经满足多窗；**本设计不新增 CSS 行**（CSS 棘轮 D-240 §14.2 不变）。

## 8. 焦点所有权与焦点归还

- **单一焦点属主**：`activeId` 同时表示「最上层窗」与「拥有键盘焦点的窗」；`role="dialog" aria-modal="false"` 保持非模态，不设焦点陷阱。
- 点击工具按钮开窗 / 激活既有窗 → 焦点进入该窗头栏抓手（`focusHead()`），置 `returnFocus=true`；hover 预览不抢焦点（D-241 / T-0041）。
- 在窗内 pointerdown（含拖拽开始）→ `activate(id)` 置顶；若该窗不是 activeId，切换 activeId，但**不额外抢焦点**（焦点跟随用户实际点击的控件）。
- **关闭归还**：仅当被关窗 `id === activeId && returnFocus === true` 时，把焦点还给该窗**自己的** `trigger`（且 `isConnected !== false`）；否则不改焦点。关闭非活动窗绝不抢走当前焦点。
- 关闭活动窗后：`activeId` 切到 `order` 中剩余最末的窗（视觉最上层），但**不自动把焦点移给它**；避免焦点跳变。最后一窗关闭 → `activeId = null`，归还其 trigger。
- 触发元素已随面板卸载：`isConnected === false` → 跳过归还，焦点落回 body，不抛错。

## 9. hover / 瞬态 vs 持久（D-244 不回归）

D-244 的单例守卫 `isPersistent()` 升级为**逐窗谓词 + registry 查询**，语义不变、适用对象扩展到 10 窗：

```
isPersistent(record) = !!record.state.tool &&
                       effectiveMode(record.state) !== POPOVER_STATE.HOVER
hasPersistent()      = [...registry.values()].some(isPersistent)
```

不变式（任何路径都不得违反）：

1. hover 任何工具按钮，**不得**关闭、替换、降级、重排任何 `unpinned` / `pinned` / `minimized` 窗；`show()` 的瞬态守卫在 `!tool → hide()` 之前判定（保留 D-244 的次序细节）。
2. hover 预览至多一个；已有持久窗时 hover 请求被拒绝（§5.2 步骤 3），连定时器都不排程。
3. 点击是显式意图：可激活既有窗、可开新窗、可按 §5.2 步骤 5c 显式替换；点击路径不受瞬态守卫拦截。
4. 持久窗的 hover-close 定时器恒为 `null`；只有瞬态窗持有 `timer`，其 120ms 关闭只作用于自己。
5. 视口滚动 / 外部点击只作用于 `activeId` 指向的可关闭窗，不批量关闭持久窗（§10.4）。

## 10. 逐窗 close / minimize / resize / drag 交互

**10.1 拖拽**：每窗独立 `drag` 快照与 `frame` 调度器；沿用 D-241/D-242 的 `pointerdown`（左键 / `preventDefault + stopPropagation` / `setPointerCapture`）、3px 曼哈顿阈值、260ms 封印、`rAF` 合帧、帧边界**至多一次** `left/top` 写、`pointerup/pointercancel/lostpointercapture` 先 `flush()` 再释放、整窗视口钳制 + 8px 边距、`Alt+方向` 16px / `Shift+Alt+方向` 64px 键盘等价与 `aria-live` 播报。拖拽开始先 `activate(id)`；只改变该窗 DOM 顺序，其他窗几何不变。同一时刻至多一个拖拽手势（单指针）；第二个 pointerdown 若来自另一窗，先正常激活，但不并行驱动第二个拖拽。

**10.2 缩放**：每窗独立 `resize` 快照与 `frame`；锚点左上不变、288×160 下限、`rAF` 合帧、键盘等价；`minimized` 时该窗手柄隐藏。缩放窗 A 不写窗 B 的宽高。

**10.3 最小化**：逐窗切换；折叠到仅头栏（42px），保留该窗 geometry / lifecycle / 内容 / 颜色 / ordinal / `trigger` / `returnFocus`；仍计入 10 槽位；再次点击还原到原生命周期态。最小化窗可被 `activeId` 指向并可被关闭按钮显式关闭。

**10.4 关闭与外部意图**：

| 触发 | 作用对象 | 规则 |
|---|---|---|
| 窗内 close 控件 | 该窗（含 pinned） | 显式关闭，允许；释放资源并归还焦点（§8） |
| `Escape` | 仅 `activeId` | 仅当可关闭（非 pinned）时关闭该窗；pinned → no-op + 播报，不关其他窗 |
| 点击空白 / 非工具区 | 仅 `activeId` | 仅关闭该可关闭窗；不批量关闭其他 unpinned 窗 |
| `.cvn-body` 内滚动 | 无 | 不关闭（T-0041 修复保持） |
| 视口 resize | 无关闭 | 逐窗重新钳制 geometry，全部保留 |
| 视口外 scroll | 同「点击空白」 | 仅 activeId 可关闭窗 |
| mount `stop()` | 该 mount 的 `ownerId` 全部窗 | 面板卸载清理，显式播报「已关闭 N 个小窗（来源面板已卸载）」；触发元素已 detach 则跳过焦点归还 |

**10.5 按钮字形与视觉**：本设计只引用既有语义动作（pin / minimize / close / copy / grip），**不新增、不重排、不改字形**；按钮组视觉属 **D-246** 美工任务，不在本文范围。

## 11. 清理与进程期边界

- **硬上界**：`registry.size ≤ 10`；DOM `.cvn-win` 节点 ≤10；portal 全进程唯一；无第二个 `app` 实例（保留现有 `if (app) return app` 工厂语义，只是内部改为 manager）。
- **资源回收**：`close(id)` 必须幂等完成——清 hover timer、cancel 该窗 frame、释放该窗 pointer capture、移除该窗节点、`registry.delete(id)`、从 `order` 移除、清空该记录的 `trigger` 引用、更新 `activeId`；任一步不依赖其他窗。
- **手势 / 帧上界**：至多 1 个 hover timer（唯一瞬态窗）、至多 1 个待执行 rAF（单指针拖拽或缩放）、至多 1 个 drag + 1 个 resize 手势快照。
- **进程期**：manager 随 renderer 进程存活；不持久化窗口跨进程状态（**D-236 Q22 / ADR Q2 保持 OPEN**），不做会话恢复、不写磁盘、不用 interval 轮询。renderer 卸载时清空 registry、取消全部 timer/rAF、移除 portal。
- **孤立防护**：节点被外部移除时 `close(id)` 仍安全（`node?.remove?.()`）；记录删除后不存在指向已删窗的悬空引用；重复 close 无副作用。
- **无泄漏方言**：不引入事件委托全局监听的二次注册；每个 mount 只注册自己的 click/pointerover/pointerout，`stop()` 时全部注销（现有 `agent-tools-ui.js:160–166` 语义扩展为按 ownerId 收窗）。

## 12. 实现落点与预算（沿用 D-240）

- 新增纯模块放 `src/desktop/renderer/shell/content/popover/`：`ids.js`（id 规范 / 序号分配）、`registry.js`（open/activate/close/cap 纯决策）、`zorder.js`（order/touchSeq 排序，可与 registry 合并）；每模块 ≤300 行，测试 ≤400 行，README 保持五段语料。
- `controller.js` 瘦身为「事件 → manager API」的编排层；原 `state` / `windowNode` / `timer` / `drag` / `resize` / `lastTrigger` 单例字段**删除**（D-237/L13），不保留单例兼容路径。
- `content/` 直接 `.js` 仍 10/10；不塞入 `ui/`（16/16 债务登记）；不登记新 G3 debt、不 re-baseline。
- `shell.css` 行数不增（当前 1991）：z=50/60 已存在，DOM 移末不需要新规则；若 L5/L6 要求窗间视觉分隔需新增样式，须先走设计评审与 CSS 棘轮抵扣，**本文不预设**。

## 13. 可测试性与 L5 / L6 验收

### 13.1 单测（验收 L1，纯函数 + fake DOM）

- id：`toolId#ordinal` 格式化 / 解析；同 toolId 递增；关闭后序号不复用；去重激活不增 ordinal。
- registry：10 窗上限；第 11 次 open 返回 `reason:'cap'`；瞬态回收优先；显式 `replaceId` 才关闭目标；pinned 在 hover / Esc / 外部点击 / 满窗下全部存活。
- 隔离：拖拽窗 A 后 B 的 geometry/state/node 不变；minimize A 不影响 B；close 非活动窗不改变 activeId 与焦点。
- z：DOM 顺序 == `order`；所有普通窗 z=50、拖拽窗 60；源码无 `49`、无无界 z 公式。
- 焦点：点击开窗聚焦本窗头栏；hover 预览不聚焦；关闭活动窗归还**本窗** trigger；关闭非活动窗不抢焦点；detach 的 trigger 跳过归还。
- 清理：close 后 timer/frame/capture/node/registry 全部释放；重复 close 幂等；mount `stop()` 只关自己 ownerId 的窗。

### 13.2 验收 L5（真实 DSH 会话，Lead 组织；mock ≠ 真实会话）

- 逐步脚本：打开 10 窗 → 断言 registry/DOM 均为 10 → 悬停无关工具按钮，10 窗全部存活 → 拖拽其中一窗，其余 9 窗坐标不变 → 最小化一窗仍占槽 → 第 11 次开窗收到拒绝播报且无节点新增 → 显式替换一窗成功 → 关闭活动窗焦点正确归还 → mount 卸载只关本面板窗。
- 性能（承接 D-243 预注册）：10 窗全部打开时做 ≥120 moves/s 的真实拖拽，p95 帧间隔 ≤16.7ms、>50ms long task = 0、可见连续丢帧 ≤2 帧；trace + 帧统计落盘。门禁用语按 D-243 固定环境，不跨口径比较。
- 门禁 L0 typecheck、L1 test、`pnpm check`（G3）、L4 build 由 Lead 亲跑并贴输出；本文为设计，不代替任何门禁。

### 13.3 验收 L6（用户点检，Agent 不得代替）

- 用户确认「最多同时显示 10 个小窗」；确认 D-244 bug 未回归（悬停别的按钮持久窗不消失）；确认多窗拖拽/最小化/关闭各自独立、层级无错乱、焦点不跳。
- 用户确认满窗拒绝提示可理解；最小化是否计槽（OQ-1）、点击同工具是激活还是开新窗（OQ-5）、同工具重复实例的视觉消歧（OQ-3）由 L6 复核。
- 否决/确认只写 `evidence/` 与 `todo/plan.md`；D-239 未关闭前 T-0035 L6 仍记失败。本文不关闭 D-247 / T-0048。

## 14. 非目标

- 不定义工具详情字段内容或来源（**D-248 / T-0049** 另案）；窗口正文继续只读展示现有可证字段，缺失「未记录」。
- 不设计 / 不重排按钮字形、图标、颜色（**D-246** 美工任务）；不新增 pin/minimize/close 之外的控件。
- 不恢复引导线 / 连线 / 锚点 overlay，不占用 z=49，不留兼容开关（D-241 / D-237 L13）。
- 不做自动避让、吸附、平铺、最大化、移动端专属手势、主题覆盖。
- 不做队列、不做 LRU 自动驱逐、不做「静默替换用户已固定窗」。
- 不改 D-240 z 权威表；不新增全局设计令牌；不改 CSS 行数棘轮。
- 不做跨进程持久化（D-236 Q22 / ADR Q2 OPEN）。
- 本文不修改产品代码、CSS、测试、决策、任务状态、dispatch-log、索引或既有证据。

## 15. 开放问题

| # | 状态 | 口径 / 默认 |
|---|---|---|
| OQ-1 | 默认，待 L6 | 最小化窗计入 10 槽位；只有 close 释放。若用户期望「最小化腾槽」需另立决策 |
| OQ-2 | OPEN（需 UI 设计） | 显式 `replaceId` 的触发手势/控件由后续交互设计给出（不属 D-246 字形设计，也不在本文发明）；管理器 API 先行定义 |
| OQ-3 | 默认，待 L6 | 3 色令牌轮换到 10 窗必然重复；靠标题 + ordinal 消歧。若要求 10 色需 design-lead 新决策 |
| OQ-4 | OPEN | 跨进程窗口持久化（D-236 Q22 / ADR Q2）保持 OPEN，本设计不碰 |
| OQ-5 | 默认，待 L6 | 点击已有 toolId 的按钮默认「激活既有窗」，`forceNew` 才开新实例 |
| OQ-6 | 默认，待 L6 | 外部点击 / Esc / 视口滚动只作用于活动窗，不批量关闭全部 unpinned 窗 |
| OQ-7 | 默认，待 L5 | 10 窗同时存在时的拖拽性能按 D-243 门槛核验；若 p95 超标需拆分帧调度策略 |

## 16. 后果与替代方案

**正**：真正满足「最多同时 10 窗」；每窗状态/几何/焦点/资源彻底隔离；D-244 语义在多窗下更强且不变；满窗行为确定、可测、不伤用户固定内容；z 与文件预算沿用既有权威，不引入新冲突。

**负／代价**：registry + 逐窗记录带来状态复杂度；需要重写 controller 的单例编排与相关单测；`cascadeOffset` 的 8→10 修正需同步测试；10 窗同屏的物理遮挡由用户自行摆放（不做自动避让）；3 色重复与焦点单所有权需在 L6 解释。

**替代方案**（均否决，见 §5.3 / §7 / §14）：改常量、LRU、排队、复用单窗、无界 z、自动避让。

## 17. 决策留痕（L10）

```
Decision: D-247 以革命式替换（D-237/L13）落地为 ADR-0031 多窗口管理器而非改常量：进程级唯一 portal + keyed registry（windowId=toolId#ordinal；同 toolId 序号递增不复用）+ 逐窗 lifecycle/geometry/state/node/frame/timer/手势/trigger/焦点/颜色/touchSeq；CAPACITY=10（含 minimized），open 决策阶梯为去重激活→回收唯一瞬态预览→显式拒绝（无队列、无 LRU、显式 replaceId 才替换，绝不静默关闭 pinned）；z 只用 D-240 带（普通窗 50、拖拽 60、DOM 移末置顶、49 退役不用）；单一 activeId 管焦点与归还；D-244 推广为逐窗不变式（hover 不触碰任何持久窗，至多一个瞬态预览）；逐窗拖拽/缩放/minimize/close 沿用既有 rAF、3px、260ms、钳制、键盘等价；落点沿用 D-240 §14.1，不新增 content/ 直接 .js、不增 shell.css 行、不碰 D-246 按钮视觉与 D-248 详情字段。本文只设计不实现，L5/L6 由 Lead 组织、Agent 不代替。
Why: 当前单例（单 state / 单 windowNode / 单 timer / 单手势 / 单触发焦点 / 单色位 / mod8 级联）在结构上只能显示 1 窗，改常量会造成状态串线、悬停误关（重犯 D-244）、焦点错还和 8→10 完全重叠；按 D-237/L13 必须删除单例语义、不留 shim。满窗用显式拒绝+显式替换可保证「用户固定内容不被静默关闭」且行为可测；z 与文件/CSS 预算沿用 D-240 可避免越带与棘轮返工。按 L10 在提交内留 Decision/Why，按验收阶梯 L5/L6 不由 Agent 代替用户点检。
```

## 18. D-250 request-changes 修订（T-0050；append-only SUPERSEDES）

> **适用规则**：本节是 D-250 接受 dev-reviewer `request-changes` 后的返工定稿。**append-only**：§1–§17 原文保留为历史；凡与本节冲突，一律以本节为准，并按下面逐条 `SUPERSEDES` 追溯（D-237 / 不变量 L13，不做兼容补丁）。本节**只定设计**：不实现、不关闭 T-0048 / D-247、不代替验收 L0–L6、不授权实现派发。
> **依据**：`.chorus/reviews/REV-T-0048-dev-reviewer.md`（verdict=request-changes：M1–M6、R1–R5、§5）；`.chorus/reviews/REV-T-0048-design-lead.md`（approve，N1–N5）；`todo/decisions.md` D-250（:244）；`evidence/AGENT-UI-ANNOTATIONS-001/multiwindow-adr-request-changes-d250.md`。
> **复核基线（2026-11-27 实测）**：`controller.js` 295、`agent-tools-ui.js` 167、`geometry.js` 140、`state.js` 60、`markup.js` 41、`frame.js` 42、`shell.css` 1991、`content/` 直接 `.js` 10/10、`team/tools.json` 13 个工具（足够用不同 toolId 达到 10 窗）。

### 18.1 M1–M6 决议（逐条 SUPERSEDES / resolution）

#### M1 — `forceNew` / `replaceId` 的调用路径

- **SUPERSEDES** §4.1「同 toolId 再次请求默认激活，`forceNew:true` 才开新实例」的**未定调用者**、§5.2 步骤 5c「显式替换只作为调用方 API 能力」的**未定触发**、§15 OQ-2；§13.2 的 L5「显式替换一窗成功」步骤。
- **决议（Decision）**：**API-only scope**。D-250 不新增 UI 控件、不发明手势（保持 OQ-2 原边界，字形与视觉仍属 D-246）。`forceNew` 与 `replaceId` 是 manager 的公开 API 能力，由 **L5 真实 Electron 会话中的可执行 harness 调用**驱动；API 签名固定为 §5.2 的 `open({ toolId, tool, trigger, intent, ownerId, forceNew?, replaceId? }) -> { ok, action?, id?, reason? }`，其中 `intent:'hover'|'click'`，`tool` 由 harness 从 `team/tools.json` 声明字段提供（无运行时验证声明），`trigger` 可为真实按钮元素。
- **可执行性（替代「无 UI 路径」）**：实现时在 renderer 安装**唯一**测试缝 `window.__CHORUS_POPOVER__ = () => controller`（一个返回进程唯一 manager facade 的只读访问器，零业务逻辑、不得创建第二个 manager；仅在 URL 带 `chorusTest=1` 时安装）。L5 在**真实 DSH Electron 窗口**以该 URL 打开页面，通过 CDP `Runtime.evaluate` 执行：
  1. `window.__CHORUS_POPOVER__().open({ toolId:'chorus.decision.create', tool, trigger, intent:'click', ownerId:'l5-bridge', forceNew:true })`；
  2. `window.__CHORUS_POPOVER__().open({ toolId:'chorus.task', tool, trigger, intent:'click', ownerId:'l5-bridge', replaceId:'chorus.decision.create#1' })`。
  两次调用即 §13.2「显式替换」步骤的可执行实现；`l5-bridge` 是独立 ownerId，不会被面板 `stop()` 误收。
- **验收断言（非空洞）**：调用 1 后 `registry.size` 由 N 增为 N+1 且同时存在 `chorus.decision.create#1` 与 `#2`；调用 2 后 `#1` 消失、size 不变、新 id 出现、portal 级 live 文本含「已替换」；未知 `replaceId` 返回 `{ok:false, reason:'no-such-id'}` 且 size 与 DOM 节点数均不变。`open()` 返回确定性 result，禁止「调用成功但什么都没发生」通过。

#### M2 — `ownerId` 贯通与 `stop()` 收口

- **SUPERSEDES** §4.2 `WindowRecord.ownerId` 字段（只声明未贯通）、§10.4「mount `stop()` → 该 ownerId 全部窗」、§11「按 ownerId 收窗」、§12（未列 `agent-tools-ui.js` 编辑项）。
- **决议**：`mountAgentTools(element, agentId)` 在挂载时生成**进程单调**的 `ownerId = 'tools:' + agentId + ':' + (++mountSeq)`，闭包持有至 `stop()`。
  - `agent-tools-ui.js:144` 的点击路径改为 `manager.open({ toolId, tool, trigger, intent:'click', ownerId })`；`:150` 的 hover 路径改为 `intent:'hover'` 并带同一 `ownerId`；`:153` 的 `pointerout` 改为 `manager.scheduleHoverClose(ownerId)`（只作用于**本 mount 的**瞬态预览，进一步强化 D-244：一个面板的 hover-out 不得关另一面板的窗）。
  - `stop()`（`:160–166`）**删除** `popover.hide()`，改为 `manager.closeByOwner(ownerId)`；先注销本 mount 的 click/pointerover/pointerout 监听，再按 ownerId 收窗；触发元素已 detach 则跳过焦点归还。
  - `hide()` 不再是 mount 清理原语，降为 manager 内部逐窗 close 的实现细节；**不得**在 `agent-tools-ui.js` 中出现任何全局 `hide()` 调用（负向断言）。
  - 旧 `show(tool, trigger, boolean)` 签名**删除不 shim**（L13）：`open({...})` 是唯一入口，`intent:'hover'` 取代 `transient=true`。
  - 预算：`agent-tools-ui.js` 167 → 预计 ≤200（上限 300）；pane 测试文件仍 ≤267。

#### M3 — 单例假设测试的显式迁移（保留覆盖 + 非空洞）

- **SUPERSEDES** §13.1（只列新测、未列迁移）、§16「需要重写相关单测」的笼统表述。
- **决议**：实现任务必须**同提交**重写下表的单例/source-regex 断言；每条都必须保留原有行为覆盖，并把断言落到**接手该职责的新模块**，不得靠删除断言或放宽为「不抛错」过关；沿用 REV-T-0044/0045 的非空洞标准（断言具体值、计数、`reason` 字符串、节点同一性）。
  
| 测试 | 必须迁移的断言（现状行号） | 保留的行为覆盖 | 非空洞要求 |
|---|---|---|---|
| `t0034-popover-anchor-hover.test.ts`（264） | `:239–241` `windowNode.addEventListener('pointerleave/pointerenter', …)` 与 `render()` 正则 `windowNode = fromMarkup(popoverMarkup(state))` / `place();` → 改为对 `window-node.js` 的逐 record 绑定与 `place(record)` 断言；`:251–256` `window.setTimeout` 计数从 controller 的 1 改为**全 `popover/*.js` 合计恰好 1**（timer 落 `manager.js`），portal `appendChild` 恰好 1、`if (app) return app;` 恰好 1、`app = createPopoverController();` 恰好 1 | 锚点在 open 时捕获、节点替换后 clamp 回写、120ms hover 关闭/取消/重挂、pin/minimize 不受 hover-out 影响 | 计数为具体数字（不是 `≥0`）；对旧实现必须 FAIL |
| `t0040-popover.test.ts`（256） | `:103–110` `cascadeOffset(9)=0` 的 `%8` 期望改为 `%10` 全序列；`:215–236` `aria-labelledby="cvn-title"` 改为逐窗唯一 id（见 M4）、`aria-live="polite"` 从逐窗 markup 断言改为「portal 恰 1、逐窗 0」（见 M6）；`:239–255` 模块清单加入全部新模块、`shell.css ≤1991` | z 映射、阈值/钳制、键盘/缩放、五态、只读正文脱敏 | `cascadeOffset(1..10)` 十个具体值；id 唯一且等于对应 title 节点 |
| `t0041-popover-focus-color-scroll.test.ts`（283） | `:171–210` 单窗 `ctrl.show(TOOL, trigger, bool)` 改为 manager `open({…, ownerId})` + 逐 record 焦点；pin 重渲染焦点断言改为**该 record 的头栏** | 点击聚焦本窗头栏、hover 不抢焦点、关闭活动窗归还**本窗** trigger、pin 重渲染焦点不丢；新增：关 A 不把焦点还给 B 的 trigger | 比较具体 `activeElement` 与 `focusCount`；另加 detach trigger 跳过归还 |
| `t0044-popover-smooth-drag.test.ts`（341） | `:290–291`、`:309–310`、`:323–324` 从 `node.querySelector('[data-testid="cvn-live"]')` 改为读取 **portal 级唯一 live 节点**；断言逐窗 markup 无 live 节点 | rAF 合帧（N moves→1 提交）、末帧 flush、仅写 left/top、帧路径零布局读、3px 阈值、缩放合帧、键盘同步回退 | 拖拽后 live 文本为具体「窗口已移动」，阈值下为 `''`；live 节点总数恰 1 |
| `t0045-popover-hover-persistence.test.ts`（313） | `:156–250` 的 `isPersistent()` 单例断言改为 `isPersistent(record)` + `hasPersistent()` registry 查询；`:262–289` mount 门控加 ownerId；`:304` 预算加 controller 净减断言 | unpinned/pinned/minimized 在无关 hover 下存活、minimized-hover 不重排、未登记 id 不隐藏、空态预览、预览替换、点击显式替换、verify 全链路负向 | 节点同一性 / markup 不变 / 坐标不变 / `clock.pending===0` / advance(1000) 仍在；新增：A 面板 hover-out 不关 B 面板持久窗 |
- 迁移后新增负向断言：controller 中不得残留单例字段 `state` / `windowNode` / `timer` / `occupied` / `lastTrigger` / `returnFocus`（L13），也不得残留 `show(tool, trigger, boolean)` 兼容路径。
- 每个改写/新增测试文件 ≤400 行；若单文件超限按职责拆分（如 `t0050-registry`、`t0050-identity-a11y`、`t0050-cascade`、`t0050-owner`、`t0050-live`），不得靠合并超预算文件规避。

#### M4 — 10 窗标题、DOM id 与 `aria-labelledby`

- **SUPERSEDES** §4.1「`data-window-id` 仅调试、不作权威」（保留权威口径，但 DOM id 现有 a11y 用途）、§4.2 `WindowRecord` 字段表（新增三字段）、§4.3「标题 + ordinal 消歧」的未落实表述、§12/§13.1（未列 markup 改造与断言）。
- **决议**：`markup.js:25/27/32` 改为逐 record 渲染：
  - `WindowRecord` 在 open 时一次性分配并生命周期内不变：`titleId`、`windowOrdinal`（见 M5）、`createSeq`（进程单调，保证 DOM id 唯一）。SUPERSEDES §4.2 字段表：这三字段加入记录表；权威仍是 `Map<windowId, WindowRecord>` 的 key，DOM id 只用于显示 / a11y / 测试定位。
  - 可见标题固定为 `shown(tool.name) + ' #' + ordinal`（例 `bash #2`），**每个窗都显示 ordinal**（不只重复实例），使 3 令牌轮换重复时也可靠消歧（同时闭合 design-lead N2）。
  - `titleId = 'cvn-title-' + slug(windowId) + '-' + createSeq`，其中 `slug` 把 `[^A-Za-z0-9_-]` 换为 `-`（现行工具 id 含 `.`，如 `chorus.decision.create#2` → `cvn-title-chorus-decision-create-2-<seq>`）；根元素 `aria-labelledby="<titleId>"`，标题 `<span class="cvn-title" id="<titleId>">…</span>`。
  - **禁止**任何硬编码 `id="cvn-title"` 或 `aria-labelledby="cvn-title"`（负向断言）；10 窗时 10 个 `titleId` 两两不同，且每个 `aria-labelledby` 等于本窗 title 节点的 `id`（不是 first-match）。
  - 无新增 CSS：`.cvn-title` 现有规则（`shell.css:962`）直接复用。

#### M5 — cascade 调用点修复（不是只改 `%8`）

- **SUPERSEDES** §6「`index` 改为当前持久窗计数 + 1」、§13.1 / t0048 §4「把 `%8` 改 `%10`」的单一函数级口径。
- **决议**：
  - `geometry.js:121–123`：`cascadeOffset(index) = WINDOW.CASCADE * (((Math.max(1, n(index)) - 1) % 10))`，产生 1..10 → `0,18,36,54,72,90,108,126,144,162`（最大 162px，仍走 `clampPosition`）。
  - **调用点**：`controller.js:280` 现传 `occupied.size`（≤3，因只有 3 个身份令牌，`geometry.js:16–19`），只改模数会在第 4 窗起复现重叠。改为传 `record.windowOrdinal` ∈ 1..10：open 时由 `ids.js` 的**最小空闲槽分配器**从当前 registry 已用槽中取 `min k ∈ 1..10` 未占用者，写入 record 并生命周期内不变；`openPosition(rect, size(), viewport(), record.windowOrdinal)`。
  - 采用最小空闲槽而非「持久窗计数 + 1」：后者在关闭中间窗后会让新窗与既有窗撞槽（例 1..10 关 5 后新窗又取 10）。SUPERSEDES §6 的旧计数口径；仍是确定性级联，**不是**自动避让 / 平铺。
  - `occupied` 集合只服务颜色轮换，**不得**进入任何位置计算；负向断言：`openPosition` 调用点不含 `occupied.size`，controller 无 `occupied` 单例字段。
  - **测试 1..10**：`cascadeOffset(1..10)` 十个具体值两两不同；`openPosition(anchor, size, bigViewport, k)` 对 `k=1..10` 产生 10 组不同坐标（用足够大 viewport 避免 clamp 饱和掩盖差异）；集成断言 10 个同时打开的窗拿到 10 个不同 `windowOrdinal` 与不同级联位置。

#### M6 — 单一 portal-level `aria-live`

- **SUPERSEDES** §3.1 中「manager 级 aria-live」的未落地细节、§12（未列 `markup.js:39` 删除）、§13.1（未列 live 节点计数）。
- **决议**：
  - manager 创建 portal 时**恰好创建一次** `<span class="cvn-live" data-testid="cvn-live" aria-live="polite"></span>` 作为 portal 直接子节点（复用 `shell.css:976` 的 `.cvn-live`，零 CSS 增长）。
  - `markup.js:39` 删除逐窗 `<span class="cvn-live" …>`；`popoverMarkup()` 不再输出 `aria-live` / `cvn-live`。
  - `announce(message)` **只在 manager 上实现**，写上述唯一节点；逐窗拖拽 / 缩放 / 复制 / 满窗拒绝 / 显式替换 / `closeByOwner` 的播报一律经 `manager.announce()`，禁止任何 `node.querySelector('[data-testid="cvn-live"]')` 式逐窗写入（负向断言）。
  - 验收：10 窗时 portal 下 `[data-testid="cvn-live"]` 计数恰为 1、`.cvn-win [data-testid="cvn-live"]` 计数恰为 0；来自不同窗的播报都落到同一节点。

### 18.2 源码模块分配与行数预算（SUPERSEDES §12）

约 250 行逐窗 DOM / 手势 / 焦点逻辑从 `controller.js` 迁出；**每个新模块 ≤300 行、单一职责**，`controller.js` 自 295 **净减**（L12 棘轮只许减），`shell.css` **不增长**（1991）：

| 模块 | 单一职责 | 迁入 / 内容 | 行数上限 |
|---|---|---|---|
| `popover/ids.js`（新） | 身份与槽位分配（纯） | `windowId` 格式化 / 解析、`nextOrdinal` 按 toolId 递增不复用、`windowOrdinal` 最小空闲槽 1..10、`slug()`/`titleId` 生成 | ≤300（约 50） |
| `popover/registry.js`（新） | 窗口记录与开/关决策（无 DOM） | `Map` + `order[]` + `activeId` + `touchSeq`；§5.2 决策阶梯、`activate` / `close` / `closeByOwner` 的纯判定 | ≤300（约 150） |
| `popover/window-node.js`（新） | 单个 `.cvn-win` 的 DOM 与焦点 | `createWindowNode(record, ctx)`：建节点、逐窗 listener 绑定/解绑、`place(record)`、`focusHead(record)`、unique title/aria 接线 | ≤300（约 150） |
| `popover/interactions.js`（新） | 单个窗的指针 / 键盘手势 | 逐窗 drag/resize 快照、3px 阈值、260ms 封印、rAF 调度委托、键盘等价、仅写本窗 left/top/box | ≤300（约 110） |
| `popover/manager.js`（新） | 进程级编排（生命周期 / 焦点 / 清理 / 播报路由） | 唯一 portal + 唯一 live 节点、创建 record（含 frame/timer/ownerId）、驱动 registry 决策、`announce()`、renderer 卸载清空 | ≤300（约 160） |
| `popover/controller.js`（存量，295） | 事件 → manager API 的薄适配 + 公开工厂 | 保留 `createPopoverController()` 名称与 `if (app) return app` 工厂语义；不含逐窗 DOM / 手势 / 焦点细节 | **≤180（净减 ≥115）** |
| `popover/markup.js`（存量，41） | 窗口外壳模板 | 删逐窗 live span；渲染唯一 titleId / 可见 ordinal | ≤300 |
| `agent-tools-ui.js`（存量，167） | mount 编排 | M2 的 ownerId 贯通 + `closeByOwner` | ≤300（约 200） |
| `shell.css`（存量，1991） | 样式 | **0 新增行**：`.cvn-live`(:976) / `.cvn-win` z=50、拖拽 60(:955–956) 已存在 | **1991（不增）** |

- **~250 行归属**：主要迁往 `window-node.js`（DOM/焦点约 150）与 `interactions.js`（手势约 110），合计约 260，即评审 R1 所指的那部分；其余决策/编排进入 `ids.js` / `registry.js` / `manager.js`。
- 新模块不得塞进 `content/` 直接 `.js`（仍 10/10）；不得塞入 `ui/`（16/16 债务）；不得登记新 G3 debt、不得 re-baseline。
- 实现提交须按 G2 更新 `popover/README.md` 五段语料以索引新模块（本轮设计**不改**该文件；由实现任务承担）；不得发明 `manager.js` 之外的第二个「大杂烩」模块（R2）。
- 负向断言：`controller.js` 行数 < 295；`shell.css` 行数 ≤1991；`content/` 直接 `.js` = 10。

### 18.3 测试要求（SUPERSEDES §13.1，合并 M3）

1. **新增 — id / 槽位**：`toolId#ordinal` 格式/解析；同 toolId 递增、关闭后不复用；**`windowOrdinal` 1..10 最小空闲槽**（关中间窗后新窗不撞槽）；`titleId` 十窗唯一且 DOM-safe。
2. **新增 — registry / cap**：10 窗上限、第 11 次 `reason:'cap'`；去重激活不增 ordinal、且 `minimized` 目标还原 `previous` 生命周期（design-lead N4）；仅回收唯一瞬态预览；`replaceId` 未知 id 返回 `no-such-id` 且不改状态；pinned 在 hover / Esc / 外部点击 / 满窗下全存活；10 个显式点击得 10 个持久窗（闭合 design-lead N1）；新增 `replaceId` 成功与 `forceNew` 成功各一例（M1）。
3. **新增 — cascade（M5）**：`cascadeOffset(1..10)` 具体值；`openPosition` 十组不同坐标；集成断言 10 窗 10 个不同 `windowOrdinal`；负向断言无 `occupied.size` 参与位置。
4. **新增 — a11y（M4）**：可见标题含 `#ordinal`；10 个 `titleId` 唯一；`aria-labelledby` 等于本窗 title 节点 id；无硬编码 `cvn-title`。
5. **新增 — live（M6）**：portal 恰 1 个 live 节点、逐窗 0 个；不同窗播报落到同一节点；阈值下文本为 `''`。
6. **新增 — owner（M2）**：两个 mount 各有 ownerId；`stop()` 只关本 owner 的窗；`closeByOwner` 后其他窗节点仍在；`agent-tools-ui.js` 无全局 `hide()`；`scheduleHoverClose(ownerId)` 只作用本 mount 瞬态窗。
7. **隔离 / 焦点 / 清理（沿用 §13.1 并多窗化）**：拖 A 不动 B 的 geometry/state/node；minimize/close 非活动窗不动 `activeId` 与焦点；关闭活动窗归还**本窗** trigger，detach trigger 跳过；close 幂等释放 timer/frame/capture/node/order；DOM 顺序 == `order`、普通窗 z=50、拖拽 60、源码无 `49` / 无无界 z 公式。
8. **迁移**：按 §18.1-M3 表逐文件重写 t0034 / t0040 / t0041 / t0044 / t0045；保留原覆盖与非空洞标准；新增 L13 负向断言。
9. **预算**：每个新模块 ≤300、每个测试文件 ≤400、`controller.js` <295、`shell.css` ≤1991、`content/` 直接 `.js` = 10。

### 18.4 验收 L5 / L6 更新（SUPERSEDES §13.2 / §13.3）

- **验收 L5（Lead 亲跑，真实 DSH Electron；mock ≠ 真实会话）**
  - 步骤 1–9 沿用 §13.2；**「显式替换一窗成功」改写为 §18.1-M1 的可执行 bridge 调用**（`forceNew` + `replaceId`），并断言 result / registry size / id / live 文本；新增 `ownerId` 双 mount 场景（关一面板只收本面板窗）。
  - 新增可断言项：10 窗 10 个可见 `#ordinal`、10 个唯一 `aria-labelledby`、portal live 节点恰 1；10 窗级联坐标经 `windowOrdinal` 1..10 分布（不重叠到完全重合）。
  - 性能门禁用语按 D-243 **四项逐条列出**（闭合 design-lead N5）：compositor 帧源、≥120 moves/s（真实轨迹记录实际值）、p95 ≤16.7ms、>50ms long task = 0、连续丢帧 ≤2、**窗口位置相对指针偏差 ≤1 帧**；固定环境记录 Electron 版本 / DPR / 窗口尺寸 / 刷新率，不跨设备比较。
  - 门禁 L0 typecheck、L1 test、`pnpm check`（G3）、L4 build 由 Lead 亲跑并贴输出；本 ADR 不代替。
- **验收 L6（用户点检，Agent 不得代替）**
  - 沿用 §13.3；补充确认：每窗标题带序号可区分（3 色重复时）、满窗拒绝提示可理解、显式替换不是静默关闭已固定窗。
  - OQ-1 / OQ-3 / OQ-5 / OQ-6 / OQ-7 仍按 §15 待 L6；**OQ-2 由本修订收口为「API-only，L5 经 bridge，UI 触发另案」**（见 §18.5），不再作为实现前阻塞。
  - 否决/确认只写 `evidence/` 与 `todo/plan.md`；D-239 未关闭前 T-0035 L6 仍记失败；本修订**不关闭** D-247 / T-0048 / D-250。

### 18.5 OQ 与精度项收口（SUPERSEDES §15 OQ-2；承接 design-lead N1–N5）

- **OQ-2**：由 OPEN → **RESOLVED（D-250 / T-0050）**：API-only scope；`forceNew` / `replaceId` 由 manager 暴露，L5 经 `window.__CHORUS_POPOVER__` 可执行；UI 控件/手势不在 D-250 范围（D-246 另案）。
- **design-lead N1**：SUPERSEDES §5.1「持久窗最多 9 个」→ 条件式「**当且仅当存在唯一瞬态预览时持久窗 ≤9**；10 个显式点击可得 10 个持久窗」（已由 §18.3-2 的 10 持久窗用例固定）。
- **design-lead N2**：由 M4 的「每窗可见 `#ordinal` + 唯一 `titleId`」闭合。
- **design-lead N3**：SUPERSEDES §8 把 `activeId` 同时说成「最上层」与「键盘焦点属主」→ 定义为**最上层 / 最后激活的窗**，是 Esc / 外部点击目标；键盘焦点跟随原生点击与逐 record 的 `returnFocus`，pointerdown 只置顶不抢焦点。
- **design-lead N4**：SUPERSEDES §5.2 步骤 2 去重激活的未定语义 → 若目标窗 `minimized`，**先还原到 `previous` 生命周期**（`state.js:45–48` 的 minimize reducer 已保存 `previous`），再置顶 / 刷新正文 / 必要时聚焦头栏；不得只留下 42px 折叠头栏。已由 §18.3-2 的去重激活用例固定。
- **design-lead N5**：由 §18.4 的四项 D-243 指标逐条列出闭合。
- **保留 OPEN / 边界观察**：OQ-1 / OQ-4 / OQ-7（Q2 跨进程持久化保持 OPEN）；**dev-reviewer N3**（拖拽期间若另一窗被 `activate()` 并 `appendChild`，拖拽窗释放后落到其下方）按 §10.1 单指针规则作为 L5 边界观察项，本轮不新增规则。

### 18.6 决策留痕（L10）

```
Decision: T-0050/D-250 以 append-only SUPERSEDES 修订 ADR-0031，逐条闭合 dev-reviewer 的 M1–M6：M1 选 API-only scope，forceNew/replaceId 保持 manager API，经真实 Electron 的 window.__CHORUS_POPOVER__ 测试缝给出可执行 L5 步骤并断言 result/size/id/live；M2 ownerId 从 mount 贯通到 open/scheduleHoverClose，stop() 改 closeByOwner() 且删除全局 hide() 与旧 show 三元签名；M3 显式迁移 t0034/t0040/t0041/t0044/t0045 的单例/source-regex 断言并保留行为覆盖与非空洞标准；M4 每窗可见 #ordinal、titleId=slug(windowId)+createSeq 且 aria-labelledby 逐窗唯一，禁硬编码 cvn-title；M5 cascade 同时改 geometry 模数 10 与调用点 windowOrdinal（最小空闲槽 1..10），弃 occupied.size，测 1..10；M6 单一 portal-level aria-live，删逐窗 live span，announce 只走 manager。源码分配：约 250 行逐窗 DOM/手势/焦点迁至新 window-node.js(≈150)/interactions.js(≈110)，另建 ids.js/registry.js/manager.js，每个 ≤300 且单一职责；controller.js 自 295 净减至 ≤180，shell.css 保持 1991 不增，content/ 直接 .js 仍 10/10。新增测试要求与 L5/L6 更新（含 D-243 四指标 verbatim、OQ-2 收口为 API-only）。本轮只改 ADR 与 D-250 证据两文件，不实现、不关闭任务或决策。
Why: dev-reviewer 已判架构可行但这些缺口会阻塞一次性实现派发：无调用路径会让 L5 显式替换步骤无法执行、ownerId 未贯通会让面板卸载误关或泄漏、单例测试不改会让 L1 立刻失败、重复 cvn-title 与逐窗 live 是真实 a11y 缺陷、只改 cascade 模数会被 occupied.size≤3 掩盖重叠、controller 295/300 无余量且未说明 250 行去向会违反 L12 棘轮。按 D-237/L13 用显式 SUPERSEDES（非补丁/非双语义）固化修订，按 L10 在提交内留 Decision/Why；验收 L5（Lead 真实会话、bridge 可执行、D-243 四指标）与 L6（用户点检，Agent 不代替）不由本设计代替。
```
