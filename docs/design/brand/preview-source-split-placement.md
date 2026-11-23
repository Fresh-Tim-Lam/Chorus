# FilePage 阅读视图工具条：源码 / 预览 / 分栏（task-234）

> **状态**：设计/审计，未改 src、未 commit；批注 `ann-mwrxqh0i-aeb9e7b7` 保持 open。
> **task-238 覆盖**：TOC 从左侧 rail 改为顶栏下拉；Split 改为**源码左 / 预览右**；布局/换行以 [`toc-dropdown-and-split-wrap.md`](toc-dropdown-and-split-wrap.md) 为准，本文的 TOC rail/左右顺序部分已被覆盖。
> **用户原话**：“怎么还是把查看源码放在最下面，都说了得像memoria一样有 源码/预览/分栏”。
> **读取源**（直接读，不是 Lead 转述）：
> - `src/desktop/renderer/reading/memoria-preview/b3/views.js`：`VIEW_BUTTONS = [preview, source, split]`；把 `.file-view-switch` 插进 `.content-submeta`；`viewHost` 三态 `preview/source/split`；split 由 vendor + split sync 驱动。
> - `src/desktop/renderer/shell/content/file-content.js`：默认 Markdown 渲染在 `file-doc-layout` 之后追加 `<details class="file-doc-source"><summary>查看源码</summary>`；只有 `resolveReadingEngine() === memoria-vendor` 才 `mountB3ForFile`；默认引擎是 `s1a`。
> - `src/desktop/renderer/shell/shell.css`：`.file-doc-source` 在内容底部；`.file-view-switch` 只做 submeta 内联；`.file-view[data-view-mode]` 的 source/split 布局；split `max-height:72vh`。
> - `docs/architecture/memoria-markdown/preview-and-citation.md` §6.1–6.2：FilePage `Preview | Source | Split`；Split 左 Preview 右 Source；>256 KiB 不 Split。
> - `.refs/memoria/src/memoria/ui/static/app/index.html`：Memoria 顶栏 `.view-toggle` 三按钮 **源码 / 预览 / 分栏**（`data-view=source|preview|split`，role=tablist）。
> - `.refs/memoria/src/memoria/ui/static/app/css/app.css`：`.view-toggle` 右对齐、`margin-left:auto`、分段按钮；`.view-btn.active` 高亮；hover 仅 token/背景色。
> - `.refs/memoria/src/memoria/ui/static/app/js/app.js`：`state.viewMode` 默认 `source`；窄内容 `<720px` 自动 split→preview（`_responsiveSyncPreview`），退出 <760 恢复；不落盘（`skipSave`）。
> - `docs/design/brand/frontend-tooltip-hover-v1.md` / `frontend-system.md`：PRI-14 tooltip、状态 token、禁止原生 title。
> **原型/截图**：
> - [`index.html`](../../../artifacts/design/preview-source-split-placement/index.html)（FAKE；`?mode=preview|source|split`，`?narrow=1`）。
> - [`preview-mode.png`](../../../artifacts/design/preview-source-split-placement/preview-mode.png)。
> - [`source-mode.png`](../../../artifacts/design/preview-source-split-placement/source-mode.png)。
> - [`split-mode.png`](../../../artifacts/design/preview-source-split-placement/split-mode.png)。
> - [`narrow-split-disabled.png`](../../../artifacts/design/preview-source-split-placement/narrow-split-disabled.png)。

---

## 0. 一页结论

| 现状为什么不符合 | 唯一修法 |
|---|---|
| 默认 S1A 只在文章**底部**渲染 `<details class="file-doc-source">查看源码</details>`；源码是折叠块，不是阅读模式。 | **删除底部 details**；在 FilePage 顶部固定一条 reader toolbar，右侧放 **源码 / 预览 / 分栏** 三控件；源码/分栏进入主阅读区。 |
| B3 的三控件只在 `memoria-vendor` flag 下 mount；默认用户根本看不到。 | 三控件对 **所有 Markdown FilePage** 可见；vendor 只决定富预览/同步能力，不决定控件是否存在。 |
| B3 当前顺序是 **预览 / 源码 / 分栏**，且塞在 24px `.content-submeta`；与 Memoria 的 **源码 / 预览 / 分栏** 顶栏不一致。 | 固定顺序 **源码 / 预览 / 分栏**；位置在顶部 reader toolbar 右侧，不在底部、不在 TOC 内。 |
| vendor 模式下顶部有三控件、底部仍留“查看源码”details，重复且误导。 | 三控件是唯一入口；移除 details；source/split 使用同一源码 pane。 |

---

## 1. 位置 / 结构

### 1.1 结构

```html
<div class="file-content">
  <div class="file-reader-toolbar" data-file-reader-toolbar>
    <div class="file-reader-meta">
      <span data-testid="file-lines">420 行</span>
      <span>42.1 KB</span>
      <span>只读</span>
    </div>
    <div class="file-view-switch" role="group" aria-label="阅读视图"
         data-file-view-switch>
      <button type="button" class="file-view-button" data-file-view="source"
              aria-pressed="false" data-tooltip="源码">源码</button>
      <button type="button" class="file-view-button is-active" data-file-view="preview"
              aria-pressed="true" data-tooltip="预览">预览</button>
      <button type="button" class="file-view-button" data-file-view="split"
              aria-pressed="false" data-tooltip="分栏">分栏</button>
    </div>
  </div>

  <div class="file-reader-body" data-file-reader-body>
    <div class="file-view" data-view-mode="preview">
      <aside class="file-doc-toc-rail">…TOC（仅 preview）…</aside>
      <div class="file-preview-pane">…preview…</div>
      <div class="file-source-pane" data-source-pane>…source…</div>
    </div>
  </div>
</div>
```

- toolbar 位于 **FilePage 内容最上方、TOC 之前**；不放在文章底部。
- toolbar 左侧文件 meta（行数/大小/只读）；右侧三控件；`margin-left:auto`。
- body 是唯一滚动区；toolbar **不随文档滚动**（不在 `.content-pane` 滚动流里，或 `position:sticky; top:0`）。推荐 **flex 列 + body overflow:auto**，避免 sticky 与 TOC 抢 top。
- TOC rail 在 body 内（仅 preview），sticky 相对 body；位置见 §4。
- 不再有 `.file-doc-source` details；源码进入 `.file-source-pane`。

### 1.2 与 TOC 的关系

| 模式 | TOC rail | 主区 |
|---|---|---|
| **预览** | 显示（保留展开/折叠状态） | TOC + 预览文章 |
| **源码** | **隐藏** | 源码 pane 全宽（行号） |
| **分栏** | **隐藏** | 左 Preview / 右 Source（或反序？见 §2） |
| 从源码/分栏回预览 | TOC 恢复之前状态（展开/折叠） | 预览文章 |
| 无 headings | 不显示 TOC | 文章全宽 |

- TOC 不是第四个控件；不放进三控件组。
- 源码/分栏没有 TOC 导航意义；隐藏，避免三列挤压。
- TOC 展开/折叠状态在模式切换间保留；不重置。
- 预览时 TOC rail sticky top 改为 **toolbar 高度 + 8px**（task-197 的 12px 需随 toolbar 调整）。

---

## 2. 顺序 / 文案 / 图标 / 样式

### 2.1 顺序

固定从左到右：

```text
源码 | 预览 | 分栏
```

- 与 Memoria 顶栏 `data-view=source|preview|split` 一致；也符合用户原话顺序。
- **默认 active = 预览**（FilePage 是阅读页；与 Memoria 默认 source 不同，属于 Chorus 产品默认；用户切换不改顺序）。
- 三段互斥；不允许同时 active。
- 不新增第四个“编辑/关闭源码”按钮。

### 2.2 文案/图标

| 控件 | 可见文案 | aria-label | tooltip |
|---|---|---|---|
| 源码 | `源码` | `源码视图` | `源码` |
| 预览 | `预览` | `Markdown 预览` | `预览` |
| 分栏 | `分栏` | `分栏（源码与预览）` | `分栏` |

- **文字按钮，无图标**：Memoria 是三段文字；避免自造图标。若后续要图标，必须走 icon system，不在本任务。
- 字号 `--fs-2xs`（11px），单行；中文 2 字，不需要缩写。
- 不使用原生 `title`；tooltip 走 PRI-14 `data-tooltip` + `.c-tooltip`。
- `aria-pressed` 表示当前视图；不用 `aria-selected`（非 tabpanel）。

### 2.3 视觉/状态

```css
.file-reader-toolbar {
  display: flex; align-items: center; gap: 12px;
  min-height: 34px; padding: 3px 14px;
  border-bottom: 1px solid var(--color-border);
  background: var(--color-bg-canvas);
}
.file-reader-meta { display: flex; gap: 10px; color: var(--color-text-disabled); font-size: 10px; min-width: 0; }
.file-view-switch { display: inline-flex; margin-left: auto; gap: 1px; padding: 1px; border-radius: var(--radius-sm); background: var(--color-bg-panel); }
.file-view-button {
  min-height: 24px; padding: 2px 9px; border: 0; border-radius: var(--radius-xs);
  color: var(--color-text-secondary); background: transparent;
  font: inherit; font-size: var(--fs-2xs); cursor: pointer;
}
@media (hover:hover) {
  .file-view-button:hover:not(.is-active) { color: var(--state-hover-fg); background: var(--state-hover-bg); }
}
.file-view-button.is-active { color: var(--color-highlight); background: var(--state-selected-bg); }
.file-view-button:focus-visible { outline: 2px solid var(--color-focus-ring); outline-offset: 2px; }
.file-view-button[aria-disabled="true"] { opacity: var(--state-disabled-opacity); cursor: not-allowed; }
```

- 分段控件背景用 token；active 琥珀文字 + 选中底，不用整块琥珀实底（避免像主行动）。
- hover 只背景/文字；无位移/边框闪烁。
- 三控件与 TOC toggle 不在同一组；TOC toggle 仍在 rail 内。

---

## 3. 模式行为

### 3.1 预览

- 默认；显示 TOC（若 headings）+ 预览文章。
- 控件 active `preview`；TOC 折叠按钮可用。
- 文章加载/错误/空态沿用现有。

### 3.2 源码

- 点击 `源码`：隐藏 TOC 与预览，显示 `.file-source-pane`（Chorus 源码行号）。
- 源码 pane 填充 body 高度，内部独立滚动；行号 `data-src-line`；不 lazy 丢内容。
- 从预览切到源码：保留滚动位置？P0 **源码从顶部开始**；返回预览保留预览滚动位置（记在容器，不伪造同步）。
- 不显示“查看源码”details。

### 3.3 分栏

- 点击 `分栏`：隐藏 TOC；body 变 2 列：**左预览 / 右源码**（与 Memoria/架构文档一致）。
- 两 pane 各自滚动；同步语义/实现另见 [`split-content-correspondence.md`](split-content-correspondence.md)（本文件只定位置与布局）。
- 当前同步仅 vendor block 级近似；S1a 未同步边界、精确锚点、块内比例、回声抑制以 task-236 文档为准。
- >256 KiB 不 Split（沿用架构约束）：按钮 `aria-disabled` + tooltip “大文件请用预览/源码”，不进入错误布局。
- 高度：两 pane 占满 body；不固定 `72vh` 截断；各自 `min-height:0; overflow:auto`。

---

## 4. 窄窗

| 宽度 | 行为 |
|---|---|
| ≥900 | 三控件正常；Split 可用；TOC 预览下可见（默认展开；task-197 窄窗默认折叠适用于更窄或可保留） |
| 720–899 | **分栏禁用**（`aria-disabled=true`，tooltip “窗口较窄，分栏需≥900”；若当前 split，自动切回预览并 toast） |
| <720 | 同上；工具条只保留三控件，meta 可隐藏行数/大小；TOC 默认折叠；源码/预览全宽 |
| 窗口恢复 ≥900 | 若之前因窄窗自动切走 split，且用户未手动改过视图，恢复 split；用户手动改过则尊重用户 |

- 依据 Memoria `_responsiveSyncPreview`：内容宽 <720 自动 split→preview，退出 <760 恢复；Chorus 采用 **900/960** 的壳阈值还是 720？设计建议 **900**（与 Chorus 侧栏/双页阈值一致），低于 900 分栏禁用；720 作为最低可用。
- 窄窗不把 Split 变上下堆叠（Memoria 不堆叠；避免高度失控）；直接禁用并提示。
- TOC 窄窗默认折叠（task-197），源码/分栏无 TOC。
- toolbar 不换行；三按钮总宽约 140px，meta 可压缩/隐藏。

---

## 5. 键盘 / ARIA / Tooltip

- `role="group" aria-label="阅读视图"`；每个按钮 `aria-pressed`。
- Roving tabindex：active 按钮 `tabindex=0`，其余 `-1`；Tab 进入组，`←/→` 移动焦点并选中，`Home/End` 首/尾；`Enter/Space` 选中。
- 切换后焦点留当前按钮；`aria-live` 状态 “已切换到源码/预览/分栏”。
- Tooltip：`data-tooltip` 在 hover + focus 显示；Esc 关闭（PRI-14）；不承载唯一信息。
- 禁止原生 `title`；`aria-label` 比可见文案更完整。
- Split 禁用时仍可聚焦读原因（`aria-disabled` 而非原生 disabled）；点击 no-op + toast。
- TOC toggle 仍独立：Enter/Space；不与视图组混用方向键。

---

## 6. 现状为什么不符合

1. **位置错**：默认 S1A 的源码入口是文末 `<details class="file-doc-source"><summary>查看源码</summary>`；用户必须先滚到底才能看到，源码不是阅读模式。
2. **默认不可见**：三控件只有 `memoria-vendor` flag 才 mount；默认 `s1a` 用户看不到 Preview/Source/Split。
3. **顺序/样式不一致**：B3 当前 `预览/源码/分栏`，塞在 `.content-submeta`（24px），与 Memoria 顶栏 `源码/预览/分栏` 不一致；样式只是三个普通按钮。
4. **重复入口**：vendor 下顶部有控件、底部仍保留 details，两套入口冲突。
5. **无窄窗策略**：Split 在窄窗仍尝试两列，TOC 未按模式隐藏，右侧被挤压。
6. **与 TOC 关系未定义**：Source/Split 仍可能保留 TOC rail，三列拥挤。

---

## 7. Dev 实施要点

- `file-content.js`：
  - Markdown 渲染输出改为：reader toolbar + body；**删除** `.file-doc-source` details。
  - 三控件始终渲染（不只 vendor）；source pane 内容用 raw markdown；split 由视图层实现。
  - toolbar 放 meta + `.file-view-switch`；顺序 source/preview/split；默认 preview。
  - 模式切换：`data-view-mode`；TOC 仅 preview；source/split 隐藏 TOC；保留 toc 展开状态。
  - 大文件 >256 KiB：Split disabled；不渲染双 DOM。
- `.refs`/B3 `views.js`：
  - `VIEW_BUTTONS` 顺序改为 source/preview/split；控件从 `.content-submeta` 移到 reader toolbar（或由 file-content 统一渲染，B3 只负责 pane/split sync）。
  - 不能再向 submeta 重复插入；避免双控件。
  - Source pane 在 S1A 也可用；B3 split sync 仍 vendor 条件。
- `shell.css`：
  - 新增 `.file-reader-toolbar`/`.file-reader-body`/`.file-view-switch`/`.file-view-button` token 样式；删除/废弃 `.file-doc-source`；
  - `.file-view[data-view-mode=source/split]` 布局；source/split pane 高度 `min-height:0`，不 `72vh`；
  - `.file-doc-toc-rail` sticky top = toolbar 高度+8；source/split 下隐藏；
  - 窄窗 `@media` 禁用 split 视觉；TOC 默认折叠。
- 测试：
  - 默认 preview 有 toolbar、无 details；三按钮顺序/文案/aria。
  - source 显示源码 pane、无 TOC、无 details；preview 恢复 TOC 状态。
  - split 两 pane、TOC 隐藏、>256KiB disabled、窄窗 fallback。
  - 键盘/aria/tooltip；无原生 title；1280/960/窄窗截图。
  - 现有 citations/split sync/预览缓存不回归；vendor flag 下不重复控件。

---

## 8. Dev 验收

- FilePage 顶部 reader toolbar：左 meta，右 `源码 | 预览 | 分栏`；默认预览 active；不再把“查看源码”放在底部。
- preview：TOC + 预览；source：全宽源码行号、无 TOC；split：左预览右源码、无 TOC、各自滚动。
- 大文件 Split 禁用且提示；窄窗 Split 禁用/自动回预览；恢复宽度按用户/自动状态处理。
- TOC 展开状态跨模式保留；TOC sticky 不与 toolbar 重叠。
- 键盘：Tab/箭头/Home/End/Enter/Space；aria-pressed；tooltip hover/focus；无原生 title。
- 无底部 details、无两套控件、无三列挤压；vendor 与非 vendor 行为一致（仅同步能力不同）。
- 批注 `ann-mwrxqh0i-aeb9e7b7` 保持 open；不 commit。

---

## 9. 待确认

- 三控件顺序：本设计按 Memoria/用户原话 `源码 | 预览 | 分栏`；若产品希望预览优先可改，但需一次定稿。
- 默认模式：本设计 **预览**；Memoria 默认 source；Chorus 阅读页保留预览。
- 窄窗阈值：本设计 **900**（Chorus 壳阈值）；Memoria 是内容区 720。最终以 dev 实测 + 用户点检。
- Split 左右顺序：本设计左 Preview / 右 Source（架构文档同）；若用户要左源右预览需确认。
- 大文件阈值：沿用 256 KiB；超过不 Split。

