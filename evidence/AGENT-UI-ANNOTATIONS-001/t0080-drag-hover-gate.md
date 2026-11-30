# T-0080：拖拽状态下的全局 hover 门控（D-274）

> 执行者：常驻成员 dev-implementer（domain=core）。
> 任务：T-0080，write_scopes = `src/desktop/renderer/shell/content/popover`、`tests/unit`、`evidence/AGENT-UI-ANNOTATIONS-001`。
> 本文件只追加实现留痕；不改 ADR / todo / 任务状态 / 索引。

---

## 1. 问题（D-274 用户状态机指令）

用户指出：**正在拖拽某个小窗时，`pointerenter` 不得触发别的小窗的悬停预览 / 替换 / 关闭。**

现状的三处缺口（读码确认，非推测）：

| # | 缺口 | 位置（改前） |
|---|---|---|
| G1 | `pointerenter` 无条件取消关闭 | `window-node.js` → `ctx.onPointerEnter(record)`，manager 实现为 `(record) => cancelClose(record)` |
| G2 | `suppressed(record)` 只看**单个** record 的 `suppressedUntil` | `manager.js` `const suppressed = (record) => record.state.suppressedUntil > Date.now()` |
| G3 | `dragging=true` 只写在**当前** record | `interactions.js` `commitDrag` → `record.state.dragging = true` |

结论：**单窗抑制无法看到另一窗的拖拽**，所以门控必须是 manager 级（全局），而不是再叠一层 per-record 标志。

---

## 2. 实现

### 2.1 manager 级全局 drag gate（`popover/manager.js`）

```js
const isDragging = () => registry.list().some((record) => !!record.state.dragging);
const hoverBlocked = (record) => isDragging() || suppressed(record);
```

- `isDragging()` 从 **registry 全量**派生：任一 window `state.dragging === true` 即为真。这是唯一权威，不新增并行状态字段。
- `hoverBlocked()` = 全局拖拽 **或** 逐窗 `suppressedUntil`：既满足新要求，又**不改变**拖拽结束后的逐窗短期抑制语义。

四处接入点：

| 接入点 | 改前 | 改后 |
|---|---|---|
| `armHoverClose` 首行 | `suppressed(record)` | `hoverBlocked(record)` |
| `armHoverClose` 计时器回调 | `suppressed(record)` | `hoverBlocked(record)`（拖拽期间到点也不关） |
| `ctx.onPointerEnter` | 无条件 `cancelClose` | `if (!isDragging()) cancelClose(record)` |
| `open()` hover intent | 无门控 | 早退 `{ ok: false, reason: 'dragging' }`，**在任何 DOM/state 变更之前** |

`open()` 的早退位置在 `no-tool` / `no-such-id` 校验之后、dedupe 激活与预览回收之前，因此拖拽期**不会**创建预览、不会回收旧预览、不会替换。

### 2.2 UI 层同源门控（`content/agent-tools-ui.js`）

`onPointerOver` / `onPointerOut` 增加 `popover.isDragging()` 短路：hover intent 从**源头**就不产生，而不是产生后到 manager 才被拒。两层同源，与 D-244 的 `isPersistent()` 双层写法一致。

### 2.3 明确**未**改动（红线）

- 不关闭被拖窗；不隐式 pin（`lifecycle` 保持 `unpinned`）。
- **D-265 不变**：`isCloseable(state)` 仍只对 `pinned` 返回 false；unpinned 仍可被外部点击关闭。
- D-244 / D-247 多窗语义、z map、rAF 拖拽路径、`suppressedUntil` 的 D-244 逐窗语义均未改。

---

## 3. 测试（`tests/unit/t0080-popover-drag-hover-gate.test.ts`，14 例）

| 组 | 用例 | 断言要点 |
|---|---|---|
| 门控存在 | `exposes isDragging() derived from any record.state.dragging` | 拖前 false / 拖中 true |
| A 拖拽 + B hover | `refuses hover intent with reason "dragging" and mutates nothing` | `ok=false`、`reason='dragging'`、`ids()`/`size()` 不变、A 仍 dragging 且仍 unpinned |
| | `positive control: the same hover intent opens once the drag ends` | **同一个调用在拖拽结束后确实创建成功**（证明拒绝不是恒真） |
| | `does not close the dragged window, does not implicitly pin it, keeps D-265` | A 仍存在、`unpinned`、`isCloseable(a)===true` |
| pointerenter | `BEHAVIOUR: entering a transient window mid-drag never cancels its pending close` | 拖拽中进入 B → B 的 close timer 仍在；拖拽结束后进入 B → timer 被清（**正负对照**） |
| | `a second window entering mid-drag adds no timer and changes no state` | 定时器数量不变、A 仍 dragging、仍持有 pointer capture |
| 计时器 | `armHoverClose refuses to arm while dragging, and a queued timer is inert` | 拖拽中 `scheduleHoverClose` 不新增 timer；已排队 timer 到点**不关** B |
| 逐窗抑制保留 | `drag end sets suppressedUntil within SUPPRESS_MS and that window stays suppressed` | `suppressedUntil ∈ (now, now+SUPPRESS_MS+50]` |
| 非拖拽 hover 正常 | `idle hover opens a preview and pointerleave arms the 120ms close` | 预览创建、timer delay = `HOVER_CLOSE_MS`、到点关闭 |
| | `hovering another tool while a preview is live still recycles that preview` | 预览回收语义未回归 |
| D-244 / D-247 不回归 | `ten click-opened windows coexist and only the dragged one is gated` | 10 窗共存、仅 1 窗 dragging |
| | `D-244: a persistent window still wins over hover after the drag ends` | `reason='persistent-owned'` |
| 源码门控位置 | `the gate is manager-wide, not a second per-record suppressUntil` | 断言 `isDragging`/`hoverBlocked`/`open()` 早退/`onPointerEnter` 门控/UI 层短路均在位 |
| | `keeps file budgets and the single-manager contract` | manager ≤300、test ≤400、无第二个 manager |

### 3.1 非空转证明（变异注入，本轮实际重放）

改前先备份，逐条注入 → 跑 T-0080 → 从备份还原（还原后两文件 sha256 与备份相等）。

| # | 注入的缺陷 | 失败数 | 命中用例（真实失败输出） |
|---|---|---|---|
| M1 | 删掉 `open()` 的 `if (intent === 'hover' && isDragging()) return { ok:false, reason:'dragging' }` | 3 | `refuses hover intent…`；`positive control…`；`the gate is manager-wide…` |
| M2 | `hoverBlocked` 退回只看 `suppressed` | 2 | `armHoverClose refuses to arm while dragging…`；`the gate is manager-wide…` |
| M3 | `onPointerEnter` 退回无条件 `cancelClose` | 2 | `BEHAVIOUR: entering a transient window mid-drag never cancels its pending close`；`the gate is manager-wide…` |
| M4 | `isDragging` 恒返回 false | 6 | 门控存在 / 拒绝 hover / 正对照 / pointerenter 行为 / 计时器 / 源码门控 |

要点：**M3 由行为用例独立打红**（不只是源码字符串断言），说明门控在运行时真的生效，而非「写了注释」。

### 3.2 测试共享件

新增 `tests/fixtures/popover-dom/fake-dom.ts`（`FakeNode` + `createHarness()`）+ 五段 README。
抽取原因：假 DOM 约 100 行，t0044 已有一份；再复制一份会 (a) 让 t0080 超 400 行上限（实测首版 405 行），(b) 产生两份会漂移的替身。抽取后 t0080 为 **250 行**（`fake-dom.ts` 183 行，均 ≤400）。

> 说明：本轮**没有**把 t0044 改为引用共享件——那属于其写域外的重构，且会扩大本任务 diff。共享件是新增，t0044 原样保留。二者行为一致，但**目前是两份独立实现**，这是已知的后续收敛项（见 §5）。

---

## 4. 门禁（本代理自跑；R1 仍需 Lead 亲跑）

```text
pnpm test      → Test Files 164 passed (164) / Tests 1222 passed (1222)   （基线 1208 → +14）
pnpm typecheck → exit 0
pnpm build     → exit 0
pnpm check     → exit 0（src-layout 25 debt WARN 为存量已登记，本轮未新增）
```

`shell.css` **未改动**，仍 1988 行（T-0073/T-0077 口径 A `lineCount()` = 1988）。

---

## 5. 风险 / 未做

### 风险

1. **`isDragging()` 是每次调用全量扫 registry（≤10 窗）**：`armHoverClose` 与 `open()` 都会调用，属 O(n) 且 n≤10，性能可忽略；但若将来 CAPACITY 上调需重新评估。
2. **拖拽期间到点的 hover timer 不关窗，但也没有被取消**：timer 回调只是跳过关闭。若拖拽长期持续（秒级），大量到点 timer 会堆积到下一个帧才清理——数量上界是「同时存在的 transient 预览数 ≤1」，实际无风险，但语义上「跳过」而非「取消」是有意选择（避免在拖拽路径里改 timer 状态）。
3. **两层门控（UI + manager）是冗余而非冲突**：UI 层短路后 manager 层早退通常不再触发。冗余是 D-244 既有模式，但若只测 UI 层会漏掉 manager 层，故测试同时钉住两层。
4. **拖拽未结束就松开指针到窗外**（`pointercancel` / `lostpointercapture`）：`endDrag` 会置 `dragging=false` 并设 `suppressedUntil`，门控随之解除；这是既有行为，本轮未改。

### 未做

- **L5 真实 DSH/Electron 会话未做**：需真实指针拖拽 A 窗、同时把指针移入 B 窗，确认 B 不出现悬停预览/替换/关闭。mock ≠ 真实会话，须 Lead 组织。
- **L6 用户点检未做**：用户 only。
- **t0044 与共享假 DOM 的收敛**：见 §3.2，属后续独立任务，本轮不做。
- 不改 `interactions.js`（拖拽仍只写本窗 `dragging`）、不改 `container`/z map/rAF 路径。
