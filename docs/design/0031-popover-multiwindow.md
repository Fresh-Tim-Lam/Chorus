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
