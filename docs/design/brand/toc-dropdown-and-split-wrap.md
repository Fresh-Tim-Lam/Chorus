# TOC 顶栏下拉 + Split 源码左/预览右 + 拥挤换行（task-238）

> **状态**：设计/审计，未改 src、未 commit；批注 `ann-mwsm4mth-e0400af4` 保持 open。
> **用户原话**：“改成从这面顶栏下拉，不占横向空间”（selector 指向 FilePage `.file-doc-toc-rail`）。
> **同轮明确要求**：① split 源码在左、预览在右；② 拥挤时 Markdown 单行跨行显示，不左右移动（Memoria 设计）。
> **关系**：本任务覆盖 task-197 的 TOC rail/折叠、task-234 的 TOC rail + split 左右顺序；task-236 的“按源码行对应”语义不变。不重开 EXP-002。

---

## 0. 读源证据（直接读）

### 0.1 当前 Chorus
- `src/desktop/renderer/shell/content/file-content.js`：Markdown 输出 `readerToolbarMarkup` + `.file-reader-body`；TOC 仍渲染 `.file-doc-toc-rail`（left rail），`tocExpanded` 控制展开/折叠；点击 `data-file-toc-toggle` 切换；窄窗默认折叠。
- `src/desktop/renderer/reading/memoria-preview/b3/reader-toolbar.js`：`READER_VIEWS` 源码/预览/分栏；toolbar 右侧视图组，没有 TOC trigger。
- `src/desktop/renderer/reading/memoria-preview/b3/views.js`：创建 `previewPane` 后 `viewHost.append(previewPane)`，再 `viewHost.append(sourcePane)` ⇒ **预览在左、源码在右**（与用户要求相反）。
- `src/desktop/renderer/reading/memoria-preview/split-sync.js`：已实现顶部行+块内比例 anchor、按 pane echo、reanchor；使用实际 rect，因此源码行换行后仍可定位（不能回到固定 `lineHeight`）。
- `src/desktop/renderer/shell/shell.css`：
  - `.file-doc-layout` 左侧 `--file-doc-toc-width` 180/210px；`.file-doc-toc-rail` sticky；占横向空间。
  - `.file-view[data-view-mode="split"]` grid 两列；DOM 顺序 preview 先 source 后。
  - `.file-source-lines { white-space: pre; }`；`.file-source-line` flex；长行横向滚动。
  - `.doc-reading { overflow-wrap:anywhere; }`，但 `.doc-code`/表格/公式的横向策略未统一。
- 当前分栏布局截图：`artifacts/design/preview-source-split-placement/split-mode.png`（预览左/源码右）；内容对应见 `docs/design/brand/split-content-correspondence.md`。

### 0.2 Memoria 原始源
- `.refs/memoria/src/memoria/ui/static/app/index.html` 213–228：`.view-toggle` 顶部三按钮 `源码/预览/分栏`；随后 `#editor-split`，**`#editor-pane` 在 `#preview-pane` 之前**（源码左、预览右）。
- `.refs/memoria/src/memoria/ui/static/app/css/app.css` 3928–3963：
  - `#editor-split { flex:1; display:flex; min-height:0; overflow:hidden; }`
  - `.-pane { flex:1; min-width:0; overflow:auto; min-height:0; }`
  - split 下两 pane 等宽，editor-pane 左边框；各自滚动。
- `.refs/memoria/src/memoria/ui/static/app/css/app.css` 4180–4189：
  - `.-line-content { flex:1; padding:0 16px; white-space:pre-wrap; word-break:break-word; color:...; }`
  - 源码行内容在窄宽时**换行**，不横向移动。
- `.refs/memoria/src/memoria/ui/static/app/css/app.css` 4122–4132 / 4153–4157：`.-preview mjx-container { overflow-x:auto; max-width:100%; }`，display math 块单独居中；公式可局部横滚。
- `.refs/memoria/src/memoria/ui/static/theme/memoria.css` 558/575–585：`.markdown-body pre { overflow-x:auto; }`；table 结构；`.markdown-body p { line-height:1.7 }`；正文本身走 normal wrap。
- `.refs/memoria/src/memoria/ui/static/app/js/app.js`：split 锚点/scroll 逻辑（task-236 已读）；本次只确认排序无关：pane 顺序变化不影响 `_getViewTopSrcLine`/`_scrollToSrcLine` 的「源码行↔预览 block」映射。

---

## 1. 现状问题

1. **TOC 占横向**：`.file-doc-toc-rail` 是 180/210px 左列；用户明确要求改成顶栏下拉，不占横向空间。折叠只缩到 44px，仍占一列。
2. **Split 左右反了**：`views.js` 先 append preview 后 append source；Memoria `editor-pane` 在 `preview-pane` 前；用户要求源码左、预览右。
3. **拥挤横向移动**：源码 `.file-source-lines { white-space:pre }` 长行横向滚动；预览正文虽 `overflow-wrap:anywhere`，但代码/表格/公式与容器缺统一约束，窄窗出现横向滚动/内容被推走。
4. **TOC 与 split 的关系未定义**：TOC rail 在 split 预览侧，挤压 pane；需要改为顶栏下拉，且 split 下无 TOC。
5. **同步回归风险**：源码换行后每行高度不再固定 20px；如果 split-sync 再用固定 `lineHeight` 会错位。当前 task-236 实现已用实际 rect，但 dev 必须保持，不得退回固定行高。

---

## 2. TOC：顶栏下拉（不占横向）

### 2.1 结构

```html
<div class="file-reader-toolbar" data-file-reader-toolbar>
  <div class="file-reader-meta">…行数/大小/只读…</div>
  <div class="file-toc-control" data-file-toc-control>
    <button class="file-toc-trigger" type="button"
      data-file-toc-trigger data-testid="file-toc-trigger"
      aria-expanded="false" aria-controls="file-doc-toc-menu"
      aria-haspopup="true" aria-label="打开目录" data-tooltip="目录">
      <span>目录</span>
      <span class="file-toc-chevron" aria-hidden="true">▾</span>
    </button>
    <div class="file-toc-popover" id="file-doc-toc-menu" data-testid="file-toc"
      data-file-toc-popover hidden>
      <nav aria-label="文档目录">
        <ul class="doc-toc-list">…原 TOC links…</ul>
      </nav>
    </div>
  </div>
  <div class="file-view-switch" role="group" aria-label="阅读视图">…源码/预览/分栏…</div>
</div>
```

- 删除 `.file-doc-toc-rail`/左侧列；`.file-doc-layout` 变为 **单列**（或完全移除 wrapper），正文始终占满 FilePage 宽度。
- TOC trigger 在 toolbar 左侧 meta 后、view switch 前；下拉从 trigger 下方弹出。
- 只有 **预览模式** 显示 TOC trigger；源码/分栏隐藏（`hidden`），进入时关闭 popover。
- 无 headings：不渲染 trigger/popover，不显示空“目录”。

### 2.2 视觉

```css
.file-reader-toolbar { display:flex; align-items:center; gap:10px; min-height:34px; padding:3px 14px; position:relative; overflow:visible; }
.file-toc-control { position:relative; flex:none; }
.file-toc-trigger { display:inline-flex; align-items:center; gap:5px; min-height:24px; padding:2px 8px; border:1px solid var(--color-border); border-radius:var(--radius-sm); color:var(--color-text-secondary); background:transparent; font-size:var(--fs-2xs); cursor:pointer; }
.file-toc-trigger:hover { color:var(--color-text-primary); background:var(--state-hover-bg); }
.file-toc-trigger[aria-expanded="true"] { color:var(--color-highlight); border-color:var(--color-highlight); background:var(--state-selected-bg); }
.file-toc-trigger:focus-visible { outline:2px solid var(--color-focus-ring); outline-offset:2px; }
.file-toc-chevron { transition: transform var(--dur-fast) var(--ease-standard); }
.file-toc-trigger[aria-expanded="true"] .file-toc-chevron { transform: rotate(180deg); }
.file-toc-popover { position:absolute; left:0; top:calc(100% + 4px); z-index:var(--z-popover); width:280px; max-width:min(280px, calc(100vw - 24px)); max-height:min(60vh, 420px); overflow-y:auto; overflow-x:hidden; padding:6px; border:1px solid var(--color-border-strong); border-radius:var(--radius-md); background:var(--color-bg-raised); box-shadow:var(--shadow-2); }
.file-toc-popover[hidden] { display:none; }
.file-toc-popover .doc-toc-list { margin:0; padding:0; list-style:none; }
.file-toc-popover .doc-toc-item a { display:block; padding:4px 7px; border-radius:var(--radius-xs); color:var(--color-text-secondary); text-decoration:none; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.file-toc-popover .doc-toc-item a:hover { color:var(--color-highlight); background:var(--state-hover-bg); }
```

- 顶栏 trigger 本身只占约 52–60px；TOC 内容浮层 overlay，不再挤正文。
- 不用原生 `title`；用 `data-tooltip`/PRI-14。
- 浮层不裁切 toolbar：toolbar `overflow:visible`；若被 shell 裁切，使用 portal/position fixed（见 §2.4）。
- 浮层不遮挡 trigger；`top:100%+4px`；右侧用 `left:0`；窄窗 `right:0; left:auto` 防溢出。

### 2.3 交互/键盘/aria

- Trigger：`aria-expanded`、`aria-controls="file-doc-toc-menu"`、`aria-haspopup="true"`；label “打开目录/关闭目录”；tooltip 同步；`data-testid=file-toc-trigger`。
- 点击/Enter/Space 切换；`ArrowDown` 打开并聚焦第一个 TOC link；`Escape` 关闭并 focus trigger；点击外部关闭；`focusout` 到 popover 外关闭。
- 打开时 link 可 Tab；`ArrowUp/Down` 在 link 间移动焦点（可选 roving）；`Home/End` 首/尾；link 点击后关闭 + `scrollIntoView({block:'start', behavior:'smooth'})`。
- 不做 modal/focus trap；不阻止阅读；打开 popover 不改变正文滚动。
- 目录项单行 ellipsis；`aria-current` 可选（当前标题），P1；不靠 hover 才显示信息。
- 窄窗：trigger 保留；popover 宽 `min(280px, calc(100vw - 24px))`，`right:0` clamp；不出横向滚动；触发后正文不变形。
- 源码/分栏：trigger `hidden`，popover 关闭；切换回预览恢复 trigger（默认关闭）。
- 无 TOC：trigger 不渲染。

### 2.4 溢出/层级

- toolbar 在 FilePage 顶部、`file-reader-body` 外；popover absolute 在 toolbar 内；若 FilePage 有 `overflow:hidden`，用 `position:fixed` + trigger rect 计算 left/top，滚动/Resize 时重定位并关闭。
- z-index `--z-popover`；不盖 reader toolbar；不盖全局 toast/dialog。
- 打开 popover 时 Escape 只关闭 popover，不退出页面/不切视图。

---

## 3. Split：源码左、预览右

### 3.1 DOM 顺序

用户要求 + Memoria：**源码 pane 在 DOM 前，预览 pane 在后**。

```html
<div class="file-view" data-view-mode="split">
  <div class="file-source-pane" data-source-pane>…源码…</div>
  <div class="file-preview-pane" data-preview-pane>…预览文章…</div>
</div>
```

- `views.js` 创建顺序改为 `viewHost.append(sourcePane, previewPane)`；已有 viewHost 时 `viewHost.prepend(sourcePane)` 并确保 preview 紧随其后。
- 预览模式：source 隐藏，preview 全宽（TOC 已移出，不再 rail）。
- 源码模式：source 全宽，preview 隐藏。
- 分栏：source 左、preview 右，等宽；源码 pane `border-right:1px` 分隔；各自滚动。
- 不要用 CSS `order` 把视觉换序而 DOM 仍 preview 先：读屏/键盘顺序应与视觉一致。

### 3.2 CSS

```css
.file-view[data-view-mode='split'] {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
  min-width: 0;
  min-height: 0;
  height: 100%;
  padding: 0 14px 14px;
  box-sizing: border-box;
}
.file-view[data-view-mode='split'] > .file-source-pane {
  order: 1;
  border-right: 1px solid var(--color-border);
  padding-right: 12px;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
}
.file-view[data-view-mode='split'] > .file-preview-pane {
  order: 2;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
}
```

- 两 pane 等宽但 `minmax(0,1fr)` 允许收缩；`min-width:0` 必须。
- 源码 pane 左；preview 右；不交换 TOC（split 无 TOC）。
- Split 下 toolbar 仍在顶部；TOC trigger 隐藏。
- 不用固定 `72vh`；各自 `height:100%`/body 高度滚动。
- 同步仍由 task-236 的 `split-sync` 负责；顺序变化只改 DOM，不改 `sourcePane`/`previewPane` 引用。

---

## 4. 拥挤换行（Markdown 单行不横向移动）

### 4.1 原则

- 正文/源码在窄容器内 **折行**，页面整体不出现横向滚动。
- 代码块、表格、公式是**局部例外**：允许自身横向滚动，但不把整个 FilePage 推宽；不强制断行破坏语义。
- 所有 pane/正文容器 `min-width:0; max-width:100%`。

### 4.2 源码 pane

```css
.file-source-pane { min-width:0; max-width:100%; overflow-y:auto; overflow-x:hidden; }
.file-source-lines { white-space: pre-wrap; word-break: break-word; overflow-wrap: anywhere; min-width:0; }
.file-source-line { display:flex; min-width:0; }
.file-source-gutter { flex:0 0 3ch; }
.file-source-text { flex:1; min-width:0; white-space:pre-wrap; word-break:break-word; overflow-wrap:anywhere; }
```

- 长源码行换行，行号仍在行首；一个逻辑源码行可占多视觉行。
- 不横向滚动；复制源码仍按逻辑行文本。
- **同步影响**：源码行高不再固定 20px；`split-sync` 必须用 `getBoundingClientRect()`，不得用 `(line-1)*20`。task-236 当前实现已是 rect；dev 保留并加测试。

### 4.3 预览正文

```css
.doc-reading { min-width:0; max-width:100%; overflow-wrap:anywhere; word-break:break-word; }
.doc-reading p, .doc-reading li, .doc-reading blockquote { overflow-wrap:anywhere; word-break:break-word; }
.doc-reading a { overflow-wrap:anywhere; }
.doc-reading img { max-width:100%; height:auto; }
```

- URL/长英文/中文混排换行；不出现正文横向滚动。
- 标题也遵守 `overflow-wrap:anywhere`；避免超长标题推宽。
- 列表 marker 保持缩进，不因换行错位。

### 4.4 例外（局部横向滚动，不推宽页面）

| 元素 | 规则 | 理由 |
|---|---|---|
| 代码块 `.doc-code pre` | `white-space:pre; overflow-x:auto; max-width:100%;` | 代码换行破坏语义；局部滚动 |
| 表格 `.doc-table-wrap` | `overflow-x:auto; max-width:100%;`；table `min-width:max-content`（或自然宽） | 表格列不可随意断；局部滚动 |
| Display Math `mjx-container[display="true"]` | `overflow-x:auto; max-width:100%;`；块居中 | 公式不拆行；局部滚动 |
| Inline Math | 尽量不换行；不可控时可 `overflow-wrap:anywhere` 在 token 外断 | 不破坏公式内部 |
| Mermaid/图片 | `max-width:100%; overflow-x:auto;` | 图/图宽不推页面 |
| 行内代码 | `overflow-wrap:anywhere`（token 可断） | 避免长路径推宽；代码块不在此列 |

- 例外只允许 **pane 内部横向滚动**；`.file-reader-body`/`.file-view`/`.doc-reading` 不得横向滚动。
- 表格/代码块滚动条出现时不得造成 pane 高度塌陷/遮挡正文。

### 4.5 Toolbar/窄窗

- `.file-reader-toolbar { flex-wrap:nowrap; min-width:0; }`；meta 可 `min-width:0; overflow:hidden; text-overflow:ellipsis`；view switch 固定不缩。
- `<900`：meta 隐藏（任务-234 已有）；TOC trigger 保留；三视图按钮可缩；不换行；不横向滚动。
- TOC popover 与工具栏都不推正文宽度。
- Split 在 <900 仍禁用（task-234/236），保持；wrap 规则对 preview/source 单视图同样生效。

---

## 5. 与 split 内容对应的关系

- 本次 **不改变 task-236 语义**：顶部源码行 ±1、块内比例、回声抑制、精确锚点、S1a/vendor 边界、>256KiB 限制全部保持。
- 仅允许的变更：
  1. pane 顺序 source 左 / preview 右（DOM+CSS）；
  2. TOC 从 rail 改 toolbar dropdown（split 下隐藏）；
  3. 源码/预览换行；源码行高可变。
- 因此 dev 必须保证：
  - `split-sync` 的 `captureSourceAnchor`/`scrollSourceToAnchor` 用实际 line rect，不用固定行高；
  - split 下 `file-source-text` 换行后，源码行↔预览 block 仍按 `data-src-line`/sourceMap 映射；
  - TOC 打开/关闭不改变 split 的 pane 尺寸；不在 split 中显示 TOC trigger；
  - 切换视图后 TOC 关闭、视图组 active 正确。

---

## 6. Dev 修改清单

1. `file-content.js`：
   - 删除 `.file-doc-toc-rail` 输出；把 TOC 数据放进 toolbar 的 `.file-toc-control`/popover。
   - 删除 `tocExpanded` rail 状态；新增 `tocOpen` ephemeral；切换视图时关闭。
   - 事件：trigger click/Enter/Space/ArrowDown；Escape/outside/focusout 关闭；TOC link 点击关闭+scroll。
   - 无 TOC 不渲染 trigger。
2. `reader-toolbar.js`：
   - `readerToolbarMarkup` 接受 `toc`/`hasToc` 选项，在 meta 后渲染 trigger+popover（或由 file-content 注入 slot）。
   - 视图 `update` 在 source/split 时隐藏 TOC trigger；切换时关闭 popover。
3. `views.js`：
   - `viewHost.append(sourcePane, previewPane)` / `prepend(sourcePane)`；已有宿主确保 source 在 preview 前。
   - split 下 TOC trigger 隐藏；保留 sync/anchor 逻辑不变。
4. `shell.css`：
   - 删除/废弃 `.file-doc-toc-rail`/`.file-doc-layout` 左侧列/TOC sticky；新增 toolbar 下拉样式；`.file-doc-layout` 单列。
   - split grid source 左/preview 右；两 pane `min-width:0`、各自滚动。
   - source/preview wrap；代码/表格/公式例外；toolbar nowrap/ellipsis。
   - 旧 `.file-doc-layout[data-toc-state]` 清理；避免残留。
5. 测试：
   - 1280/960/窄窗：无页面横向滚动；长英文/URL/中文换行；代码/表格/公式仅局部横滚。
   - TOC：开合/键盘/Esc/外部点击/aria/tooltip；无原生 title；无横向占位。
   - Split：DOM 顺序 source 左 preview 右；滚动同步仍按源码行±1；长行 wrap 后同步不回归；切换视图 TOC 关闭。
   - 不回归 citation/窗口化/大文件 disabled/reader toolbar。

---

## 7. 验收

### 7.1 TOC
- TOC 不再有左侧 rail；正文在 1280/960/窄窗都占满宽度。
- 顶栏“目录”trigger 可见；点击下拉；`aria-expanded`/`aria-controls`/`aria-haspopup`/label/data-tooltip 正确；无原生 title。
- 键盘 Enter/Space/ArrowDown 打开并聚焦首项；Escape 关闭回 trigger；外部点击关闭；link 点击跳转并关闭。
- 窄窗 popover 不超出视口、不出现横向滚动；无 headings 时无 trigger。
- 源码/分栏下 trigger 隐藏；切回预览恢复且默认关闭。

### 7.2 Split 左右
- DOM 子元素顺序：`.file-source-pane` 在 `.file-preview-pane` 前；视觉源码左、预览右；读屏顺序一致。
- 1280/960：两 pane 等宽、各自滚动、源码 pane 左边框；无页面横向滚动。
- 切换 preview/source/split：视图组 active/aria 正确；TOC 关闭；焦点不被抢。
- 内容对应不回归：滚源码/预览顶部行 ±1；长块中间、切视图、布局后仍对应（复用 task-236 验收）。

### 7.3 换行
- 长英文单词/URL/中文长段：正文折行，页面无横向滚动。
- 源码长行折行、行号在行首、不横向滚动；复制仍按逻辑行。
- 代码块：内部横向滚动、不换行、不推宽页面；表格：局部横向滚动；display math：局部横向滚动、不拆公式。
- 图片/Mermaid：max-width 100%，不推宽。
- 960/窄窗 split 禁用；1280 split 下长行仍折行；pane 内无水平滚动（除例外元素）。

### 7.4 不通过
- TOC 仍占左侧列；下拉推正文/出现横向滚动。
- Split 仍预览左/源码右（视觉或 DOM）。
- 长行导致整个 FilePage 横向滚动；代码/表格/公式被强制换行破坏。
- 源码换行后 split 按固定行高定位，内容对应错位。
- TOC 在 source/split 仍可见或挤压 pane。

---

## 8. 待确认

- TOC trigger 文案/图标：本设计“目录 + ▾”，无自造图标；若 visual 要图标需另批。
- TOC 下拉宽度 280px / 窄窗 clamp 是否合适；最终用户点检。
- split 源码左/预览右是用户明确要求，不再保留左右切换设置。
- 代码块/表格/公式“局部横向滚动”是例外；若用户要求完全无横向滚动，需要另行决定（本设计不强制断代码/公式）。
- task-197 的 TOC rail/折叠、task-234 的左右顺序被本任务覆盖；task-236 同步语义不变。
- 批注保持 open；不 commit；不重开 EXP-002。
