# 分栏内容对应：预览 ↔ 源码（task-236）

> **状态**：设计/审计，未改 src、未 commit；不重开 EXP-002，用户已通过分栏布局，本次只补“内容对应”。
> **task-238 覆盖顺序**：Split 改为**源码左 / 预览右**；本文的“左 Preview / 右 Source”布局描述由 [`toc-dropdown-and-split-wrap.md`](toc-dropdown-and-split-wrap.md) 覆盖；同步语义/锚点/验收不变。
> **用户要求**：分栏要像 Memoria 一样“预览内容和源码内容对应”；明确要求查看 Memoria 实现。
> **原型/现状**：布局见 [`preview-source-split-placement/index.html`](../../../artifacts/design/preview-source-split-placement/index.html) 的 `split-mode.png`；当前 Chorus 同步实现是 block 级近似，不是本文定义的“内容对应”。

---

## 0. 读源证据（直接读，不由 Lead 转述）

### 0.1 Memoria 原文
- `.refs/memoria/src/memoria/ui/static/app/js/app.js`：
  - 3576–3632：`splitSyncLock`、按 mode 的 `splitEcho`、`_markSplitEcho`/`_consumeSplitEcho`、`_onSplitPaneScroll`、`setupSplitScrollSync`；程序化滚动 300ms 回声抑制，记录实际 `scrollTop`，preview 渲染中不反向同步。
  - 3806–3864：`_getViewTopSrcLine` 取 `bottom > containerTop + 0.5` 的首条源码行/预览 `data--src-line` 块；`_scrollToSrcLine` 把目标行/块顶对齐。
  - 3866–3980：`_captureViewAnchor`（源码行+offset；预览 blockIndex + start/end + 块内比例）；`_previewBlockForAnchor`；`_scrollToViewAnchor`（精确回位，块内比例）；`_scheduleViewAnchorReanchor`（80/260/700/1500ms 补差，用户 wheel/mousedown/touchstart 立即取消）。
  - 4156–4225：`stampBlockLines` 以 AST `block.srcLine/srcLineEnd` 写预览 block 的 `data--src-line`/`data--src-line-end` 与 blockIndex；unmapped 如实计数，不伪造。
  - 11908–11909 / 12065–12070：懒物化占位与真实块都补 `data--src-line`/`data--src-line-end`，保证滚动新物化的块仍可映射。
- `.refs/memoria/src/memoria/ui/static/app/index.html`：`.view-toggle` 顶栏三按钮 `源码 / 预览 / 分栏`；`#editor-split` 两 pane。
- `.refs/memoria/src/memoria/ui/static/app/css/app.css`：`#editor-split` flex；`.-pane` 各自 `overflow:auto`、`min-height:0`；split 两 pane 等宽；编辑器/预览各自滚动。
- `.refs/memoria/src/memoria/ui/static/app/js/app.js`：`state.viewMode` 默认 source；分栏同步只在 split 模式生效；窄内容自动 split→preview（此行为不改变同步语义）。

### 0.2 Chorus 现状
- `src/desktop/renderer/reading/memoria-preview/b3/split-sync.js`：`readBlockRanges` 只读 `article.children` 的 `data-chorus-block-id` + `data-src-start-line/end-line`；`sourceLineAtCenter` 用 `scrollTop + min(20% viewport,80)`；`previewLineAtTop` 只取最近 block 顶、fraction 恒 0；`scrollPreviewToLine` 用 12% viewport 偏移；单 `createEchoGuard` 140ms；`ResizeObserver` 重锚。
- `src/desktop/renderer/reading/memoria-preview/b3/views.js`：`initSplit()` 只有 `vendor === true` 才 `mountSplitSync`；否则 status “分栏（未同步）”；`initSplit` 先 `ensureSource()`；vendor 下若窗口化 active 会先 destroy windowing 再 enhance。
- `src/desktop/renderer/reading/memoria-preview/b3/reader-toolbar.js`：三控件 source/preview/split 已在顶部；split disabled 用 `aria-disabled`；不是同步实现。
- `src/document/vendor/memoria-preview/line-attrs.ts`：vendor block 根写 `data-chorus-block-id`、`data-src-start-line`、`data-src-end-line`、mapped/unmapped。
- `src/document/render/reading.ts`：S1a block 根写 `data-block-id`、`data-src-start`、`data-src-end`、offset；**没有** `data-chorus-block-id`、`data-src-start-line/end-line`。
- `src/document/source-map/index.ts`：`buildSourceMap` 扁平化 AST blocks；`rangeLines` 输出 1-based `{startLine,endLine}`；`getBlockAtLine` 为坐标权威。
- 现有分栏截图：`artifacts/design/preview-source-split-placement/split-mode.png`（只有布局，没有同步证明）。

---

## 1. “内容对应”的可验收语义

### 1.1 定义

“对应”不是两侧 `scrollTop` 百分比相等，也不是整块顶部相等；定义：

> 在分栏任一时刻，**预览 pane 顶部可见的源码行** 与 **源码 pane 顶部可见的源码行** 是同一条 1-based 源码行（容差 ±1 行）；该行在两侧的**块内相对位置**一致（±10% 块高）；用户滚动任一侧，另一侧在 300ms 内对齐且不来回弹。

- 坐标唯一来源：Chorus AST/sourceMap 的 `startLine/endLine`（1-based）。
- 预览 block `[start,end]` 对应源码行区间；源码 pane 每行 `data-src-line`。
- 长块（代码块/表格/公式/图片）内部允许按比例；不声称 inline token 级。
- 预览 block 不在源码区间（unmapped）→ 跳过该块，不猜；边界如实显示“未映射”。
- 不要求像素级相同高度；要求**同源行在顶部**，且不因布局高度差异漂移。

### 1.2 交互语义

| 场景 | 要求 |
|---|---|
| 源码 pane 滚轮/拖动/键盘 | 顶部源码行变化 → 预览对齐同一行；预览不反向回写 |
| 预览 pane 滚轮/拖动 | 顶部 block + 块内比例 → 源码对齐同一行；源码不反向回写 |
| 程序化滚动 | 被同步的一侧产生一次 scroll；必须被回声抑制，不得再次触发反向同步 |
| 切换 preview→split | 以预览当前顶部行为锚点，split 后两侧显示同一行；不跳回顶部 |
| 切换 source→split | 以源码当前顶部行为锚点，split 后两侧同一行 |
| 布局变化（MathJax/Mermaid/表格/图片） | 80/260/700/1500ms 补差；用户一旦 wheel/pointer/touch 立即停止 |
| 窗口化/懒物化 | 占位与物化块都必须带行区间；物化后重锚 |
| 焦点 | 焦点留在用户操作的 pane；同步不抢焦点；键盘 PageUp/PageDown 原生 |
| 滚动条 | 两 pane 各自滚动，不隐藏/不合并；不劫持 wheel 方向 |

### 1.3 精度等级

| 等级 | 语义 | P0 |
|---|---|---|
| L0 行级 | 顶部源码行相同，允许块顶对齐 | 否（不够） |
| **L1 行+块内比例** | 顶部行相同，块内比例一致 | **是** |
| L2 inline/字符级 | 字符/选区坐标 | 否（P1/P2，和编辑同步一起） |

- L1 对长块中间、公式块、表格块都成立；只用 `start/end` + 块高比例。
- 不引入 Memoria mapper（第二套坐标）；继续用 Chorus sourceMap。

### 1.4 当前行/块高亮

- **P0 不要求常驻高亮**：内容对应由“同源行在顶部”保证；高亮不是语义前提，避免分栏变成两块闪烁的编辑器。
- **P1 可选**：源码当前行 2px 琥珀左标记 + 预览当前块 1px 琥珀 outline，仅在 split 且同步稳定时显示；滚动结束 200ms 后淡出；不得造成布局位移。若做，必须不影响阅读、不遮挡内容。
- P0 验收不包含高亮；若 dev 顺手做，必须可关闭。

---

## 2. 对照：Memoria 事实 vs Chorus 当前差异

| 维度 | Memoria | Chorus 当前 | 差异/后果 |
|---|---|---|---|
| 顶部判定 | `bottom > top+0.5` 第一条 line/block；源码行/块 | 源码：`scrollTop+min(20%height,80)` 中心偏上；预览：最近 block 顶 | 不是同一“顶部行”，手指位置不同 |
| 预览内部比例 | 捕获 blockIndex/start/end + 块内 `frac`；恢复按 `frac` 回位 | `previewLineAtTop` fraction 恒 0；`scrollPreviewToLine` 加 12% 视口偏移 | 长块中间切换会跳块首；预览↔源码相差多行 |
| 源码行 | `#line-N` 顶对齐 | 行高固定 20，`scrollTop=(line-1)*20`，无实际 rect | 行高/换行/缩放时不准 |
| 精确锚 | 源码行+offset；预览 block+frac；切视图恢复 | 无 `_captureViewAnchor`；只有 ResizeObserver 重锚 | 切 split 跳顶部；布局变后漂移 |
| 回声 | 每 mode 记录实际 `scrollTop` + 300ms；渲染 in-flight 忽略 | 单 guard 140ms；记录 suppressed 次数不是落点；无 render in-flight | 双 pane 同时切、clamp 后匹配不上，来回弹 |
| 程序化滚动 | 记录目标 pane 实际落点，消费下一次同位置 scroll | 只按时间窗吞掉任意 scroll | 可能吞用户滚动/漏回声 |
| 重锚 | 80/260/700/1500，用户输入取消 | 仅 ResizeObserver，可能连续/过早 | 公式/表格布局后不对应 |
| 懒物化 | 占位与真实块都写 `data--src-line/end` | vendor windowing placeholder 有 `data-src-start-line/end-line`；split 初始化时 destroy windowing | 窗口化与 split 映射不稳定 |
| S1a | 同一编辑器/预览体系 | S1a block 只有 `data-block-id`/`data-src-start/end`；split 只在 vendor 挂 sync | 默认 s1a 分栏“未同步”，用户看到不对应 |
| >256KiB | 分栏受限 | split disabled by largeFile | 边界一致（不 Split） |

**结论**：当前 Chorus 不是“内容对应”，只是“块级近似 + 12% 偏移 + 140ms 时间窗”；默认 S1a 分栏甚至不同步。用户点检看到的是布局对了、内容不对应。

---

## 3. 目标实现

### 3.1 统一 bridge 属性（S1a/vendor 同一套）

预览 block 根必须有：

```html
data-chorus-block-id="b-…"
data-chorus-block-kind="paragraph|heading|codeBlock|table|…"
data-src-start-line="12"
data-src-end-line="14"
```

- vendor `line-attrs.ts` 已写；S1a `document/render/reading.ts` 的 `blockAttrs` 补 `data-chorus-block-id` 与 `data-src-start-line/end-line`（可保留旧 `data-block-id`/`data-src-start/end` 兼容）。
- 源码 pane 行：`data-src-line="N"`（已有）。
- `sourceMap` 仍是唯一行号权威；bridge 只是把 sourceMap range 投影到 DOM，不另造坐标。
- unmapped block：`data-chorus-unmapped="true"`，split 时跳过并计数，不伪造。
- 窗口化占位必须带同一组属性（当前 placeholder 有 blockId/start/end；确认 line 字段别名一致）。

### 3.2 Split 同步器（替换 split-sync.js 核心）

**状态**

```js
anchor = {
  origin: 'source' | 'preview',
  line: number,          // 1-based
  offset: number,        // top 相对 pane top（可负）
  blockIndex?: number,
  blockStart?: number,
  blockEnd?: number,
  fraction: number       // 0..1，块内位置
}
```

**捕获（任一 pane scroll 或切 split）**

- source：取第一条 `bottom > paneTop + 0.5` 的 `[data-src-line]`；`line = data-src-line`；`offset = rect.top - paneTop`。
- preview：取第一条 `bottom > paneTop + 0.5` 的最外层 `[data-chorus-block-id]`；`start/end` 来自 `data-src-start-line/end-line`；`height` 为 rect.height；`fraction = clamp(-offset / height)`；`line = start + floor(fraction * (end - start + 1))`，并夹到 `[start,end]`。
- 只取最外层块（`closest('[data-chorus-block-id]') === node`）。

**恢复（另一 pane）**

- source：`lineEl = [data-src-line="${line}"]`；`targetTop = offset?` 若同来源为 source 用 anchor.offset，否则 0（顶对齐）；`scrollTop += lineRect.top - paneTop - targetTop`。
- preview：
  - 同块（blockIndex 相同）→ `targetTop = anchor.offset`；精确回位。
  - 不同块/跨块 → 找包含 line 的 block（`start<=line<=end`）；`fraction=(line-start)/(end-start+1)`；`targetTop = -fraction * blockHeight`（让同源行落在 pane 顶）。
  - 顶部边界：line<=1 且 source scrollTop<=0 时保留自然 0，不把预览 1.5rem padding 滚掉。
- 设置 `scrollTop` 后读回实际 `scrollTop`，记录 echo；不要用预期值。

**滚动事件**

```text
if mode != split or lock or renderInFlight: return
if consumeEcho(pane): return
lock = true
anchor = capture(pane)
other = ...
if scrollTo(anchor, other):
   markEcho(other, actualScrollTop)
requestAnimationFrame(() => lock = false)
```

- `splitEcho` **按 pane 各一条**：`{scrollTop, until}`；300ms；匹配 ±2px 或 fresh；消费即清。
- `renderInFlight`/`enhanceInFlight` 期间不反向同步；preview 重渲染后由 reanchor 处理。
- 用户输入（wheel/mousedown/touchstart/keydown Page/Arrow）取消待执行的 reanchor。
- 不监听 scroll 判断用户意图（程序化 scroll 也会触发）；用输入事件 + echo。

### 3.3 切换视图的锚点

- 进入 split 前捕获当前 preview 顶部 anchor（若从 preview）或 source 顶部 anchor（若从 source）。
- split mount 完成后调用 `scrollToViewAnchor(anchor, 'split')`；两侧都定位同一行。
- 由于 split 宽度变化导致重排：安排 80/260/700/1500ms 补差；用户滚轮/指针/触摸立即取消。
- 退出 split 回到 preview/source 时，以 split 中最后 anchor 恢复；不重置到顶部。

### 3.4 长块/公式/表格/窗口化

- 长代码块/表格/公式块：用 block 内 `fraction`；`end-start+1` 分母；不能只用 `end-start`。
- MathJax/Mermaid/图片加载改变高度 → 上述补差；不要在 `ResizeObserver` 里无条件反复 roll（只补差，不重设锚点）。
- 窗口化：
  - **P0 建议 split 时关闭窗口化**（`initSplit` 先 destroy windowing 并 enhance 全文），避免占位/物化映射抖动；文档 ≤256KiB 可接受。
  - 若保留窗口化，placeholder 与物化块都必须带 `data-src-start-line/end-line`，且 materialize 后触发 reanchor；验收必须测滚动到底部。
- >256KiB：split 不可用；toolbar `aria-disabled`；“大文件只支持源码/预览”。不伪造同步。

### 3.5 S1a / vendor 边界

- **P0 要求 S1a 默认分栏也同步**：补 S1a bridge 后 `mountSplitSync` 不再 `vendor` 门控；vendor 只决定富渲染/引用。
- 若某 block 无映射 / vendor 初始化失败：
  - 仍显示分栏，但状态 `分栏（未同步：缺少映射）`；两侧独立滚动，不假装对应；unmapped 计数可见（开发诊断）。
  - 不得白屏；不得把 unmapped block 硬塞到最近行。
- 若只有 S1a 预览（vendor 失败）：S1a bridge 仍可同步。
- EXP-002 验收不变；本任务不重开/不改 accept 结论。

### 3.6 视觉/焦点

- 两 pane 等宽（`minmax(0,1fr)`），各自 `overflow:auto; min-height:0`；不固定 72vh。
- 不永久高亮；P1 可选当前块/行标记（见 §1.4）。
- 焦点留在用户 pane；同步不 focus；不阻止原生键盘滚动。
- 状态栏/aria-live：`已切换到分栏；同步已开启` / `未同步：缺少映射`；不要只靠颜色。

---

## 4. Dev 修改清单

1. `src/document/render/reading.ts`：S1a `blockAttrs` 增加 `data-chorus-block-id`、`data-src-start-line`、`data-src-end-line`（保留旧属性）。
2. `src/document/vendor/memoria-preview/line-attrs.ts`：确认根块属性齐全；与 S1a 命名一致；unmapped 标 `data-chorus-unmapped`。
3. `src/desktop/renderer/reading/memoria-preview/split-sync.js`：
   - `readBlockRanges` 支持 `data-src-start-line/end-line`，过滤最外层 block；保留 `data-chorus-block-id`。
   - 实现 §3.2 anchor capture/restore、块内比例、按 pane echo、render-in-flight、rAF lock、用户输入取消。
   - 暴露 stats：`topSourceLine`、`topPreviewLine`、`anchored`、`echoed`、`unmapped`，供测试/诊断。
4. `src/desktop/renderer/reading/memoria-preview/b3/views.js`：
   - `initSplit` 不再 `vendor` 门控；两种引擎都 mount sync；vendor 仅增强/引用。
   - split 前捕获锚点；mount 后 restore；退出 split 保留最后锚点。
   - 大文件/窄窗仍禁用 split；无映射时状态“未同步”。
5. `src/desktop/renderer/shell/shell.css`：split pane 等宽、各自滚动、`min-height:0`；不要 `max-height:72vh` 固定截断；可选 P1 高亮 token。
6. 测试：
   - 单测：`lineToBlock/blockToLine` 用 `end-start+1`、边界/夹取；anchor capture/restore；echo per pane；同块 offset 精确。
   - 组件/集成：真实文档滚动同步（见 §5）；S1a/vendor 各一条；窗口化/无窗口化。
   - 不回归 citation/窗口化/reader toolbar；不伪造同步。
7. 不改 `line-attrs` 以外的 Memoria vendor 行为；不新增第二套坐标；不重开 EXP-002。

---

## 5. 验收（可执行）

### 5.1 文档样本
- 3 篇真实 Markdown：
  1. 长代码块 32+ 行 + 前后段落；
  2. 表格 + 列表 + 引用 + 图片；
  3. 公式块（MathJax）+ 长段 + 窗口化 >24 blocks。
- 1280×900 与 960×800；S1a 与 vendor 各跑一遍。

### 5.2 断言
1. **滚动对应**：源码 pane 滚到任意 block 的 start/mid/end；停止后预览顶部行 == 源码顶部行（±1）；反向同理。
2. **长块中间**：32 行代码块内滚到中间，切换/回滚后仍停在同一行；不跳回块首；误差 ≤1 行。
3. **回声/回弹**：连续 10 次 wheel 上下；每次同步后 `topSourceLine` 变化单调符合滚动；无 >1 行回弹；`echoed` 计数增加但不再反向。
4. **切换视图**：preview→split、source→split 顶部行保持 ±1；不跳顶部；退出 split 再进仍保持。
5. **布局后**：公式/表格/Mermaid 渲染完成后 1500ms 内回到同一行；用户 wheel 后不再自动拉回。
6. **窗口化**：滚动到最底部，新物化块仍可对应；若 split 关闭窗口化，则全文块均有 bridge 属性。
7. **S1a 边界**：S1a split 同步可用；若人为移除 bridge，状态显示“未同步：缺少映射”，不伪造；>256KiB split disabled。
8. **焦点/滚动条**：滚动同步不抢焦点；两 pane 各自滚动条可用；无布局位移；窄窗 split 禁用。
9. **数据诊断**：`data-sync-top-source`/`data-sync-top-preview`/`data-sync-echo` 或 stats 可被测试读取；无 console 报错。

### 5.3 不通过条件
- 只是两侧按百分比滚动；长块中间跳块首；切换视图回顶部；程序化滚动触发反向回弹；S1a 分栏无同步却标“已同步”；unmapped 猜行；>256KiB 仍可 split。

---

## 6. 待确认

- 块内比例容差：本文 ±10% 块高 / ±1 行；若用户要更严格需 L2 mapper（P1/P2）。
- P1 高亮：是否要常驻当前块 outline / 当前行左标记；本设计 P0 不做，避免干扰阅读。
- S1a bridge：是否直接改 `reading.ts` 加 canonical 属性，还是 split-sync 兼容旧 `data-src-start/end`；本文建议前者（一套属性）。
- windowing：split 时是否一律关闭；本文建议关闭（≤256KiB），换取稳定。
- 窄窗阈值沿用 900；与 task-234 一致。
- 批注用户已通过，不重开 EXP-002；本任务只做内容对应。
