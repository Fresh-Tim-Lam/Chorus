# FilePage TOC 固定展缩 + 自由填写输入即选中（task-197）

> **状态**：设计/审计，未改 src、未 commit；两条新批注保持 open。
> **task-238 覆盖**：TOC 已改为顶栏下拉（不占横向空间），本文件的 sticky rail/折叠方案被 [`toc-dropdown-and-split-wrap.md`](toc-dropdown-and-split-wrap.md) 取代；freeform 部分不受影响。
> **批注**：
> - `ann-mwr4q2in-dcf251c2`：FilePage `.file-doc-toc` 往下滚后看不到，应固定可见并支持展开/折叠。
> - `ann-mwr4rc9y-a2fb3992`：拍板 composer 自由填写不需要先选中才能写；直接输入即自动选中自由填写，写完仍可改选 A/B/C；切换保留草稿，切回恢复；不能因未选中禁用/清空 textarea。
> **读取源**（实际实现）：
> - `src/desktop/renderer/shell/content/file-content.js`：`renderMarkdown` 生成 `.file-doc-layout` + `.file-doc-toc`；TOC 点击 `scrollIntoView({block:'start'})`；无折叠按钮。
> - `src/desktop/renderer/shell/shell.css`：`.file-doc-layout` grid；`.file-doc-toc { position:sticky; top:0; max-height:calc(100vh - 140px); overflow:auto }`；无 sticky rail、无折叠态、无窄窗规则。
> - `src/desktop/renderer/shell/decisions/decision-page.js`：`freeformCardMarkup` 初始不渲染 textarea；`syncFreeformBody()` 在选中时插入、离开时移除；`updateComposerState` 把 `note.disabled = !freeform`；`input` 只存 `noteDraft`，不自动选中。
> - `docs/design/brand/decisions-page-ui-fix.md` §5（task-189 的“选中自由填写才展开 textarea”需被本任务覆盖）。
> - `docs/design/brand/frontend-system.md`（状态/token/PRI-14）、`frontend-tooltip-hover-v1.md`（无原生 title）。
> **原型/截图**：
> - [`index.html`](../../../artifacts/design/toc-sticky-and-freeform-inline-fix/index.html)（FAKE；`?doc=scrolled|collapsed|narrow`、`?composer=a-draft|freeform|none`）。
> - [`file-toc-sticky.png`](../../../artifacts/design/toc-sticky-and-freeform-inline-fix/file-toc-sticky.png)。
> - [`file-toc-collapsed.png`](../../../artifacts/design/toc-sticky-and-freeform-inline-fix/file-toc-collapsed.png)。
> - [`file-toc-narrow.png`](../../../artifacts/design/toc-sticky-and-freeform-inline-fix/file-toc-narrow.png)。
> - [`freeform-autoselect.png`](../../../artifacts/design/toc-sticky-and-freeform-inline-fix/freeform-autoselect.png)。
> - [`freeform-a-draft.png`](../../../artifacts/design/toc-sticky-and-freeform-inline-fix/freeform-a-draft.png)（A 选中但草稿保留、textarea 可写）。

---

## 0. 一页结论

| # | 根因 | 唯一修法 |
|---|---|---|
| 1 | `.file-doc-toc` 虽然声明 `position:sticky`，但它是 grid 的直接子项，没有独立的 sticky rail/高度边界；`top:0` 相对 `.content-pane` 滚动区，实际滚出/被裁；没有折叠控件、没有窄窗规则。 | 把 TOC 拆成 **sticky rail（固定外框）** + **内部滚动 body**；rail `position:sticky; top:var(--file-doc-toc-top); max-height:calc(100dvh - ...)`；grid `align-items:start`；提供展开/折叠按钮；窄窗默认折叠、可展开；不遮挡正文。 |
| 2 | `freeformCardMarkup` 不渲染 textarea；`syncFreeformBody()` 选中才插入、离开即移除；`note.disabled = !freeform`；输入只存草稿，不选自由填写。 | textarea **常驻自由填写 card**，始终可写（离线/submitting 除外）；input 时自动 check `__freeform__`；A/B/C 切换只改 radio，不删/不清 textarea；切回恢复；空文本 freeform 提交禁用；选择 A/B/C 时提交不发送 note。 |

---

## 1. FilePage TOC：sticky + 折叠

### 1.1 结构

```html
<div class="file-doc-layout" data-toc-state="expanded">
  <aside class="file-doc-toc-rail" data-file-toc-rail>
    <div class="file-doc-toc-head">
      <span class="file-doc-toc-label">目录</span>
      <button class="file-doc-toc-toggle" type="button"
        data-file-toc-toggle data-testid="file-toc-toggle"
        aria-controls="file-doc-toc-list" aria-expanded="true"
        aria-label="折叠目录" data-tooltip="折叠目录">
        <!-- chevron-left/right，20px；不新增图标体系 -->
      </button>
    </div>
    <nav class="file-doc-toc" id="file-doc-toc-list" data-testid="file-toc"
         aria-label="文档目录">
      <!-- 原 doc-toc-list；内部滚动 -->
    </nav>
  </aside>
  <article class="file-markdown doc-reading" data-testid="file-markdown">…</article>
</div>
```

- `.file-doc-layout` 仍是 2 列 grid：`grid-template-columns: var(--file-doc-toc-width, 210px) minmax(0,1fr); align-items:start; gap:18px;`
- `--file-doc-toc-width` expanded `210px`；collapsed `44px`。
- rail 是 sticky 的唯一元素；内部 `.file-doc-toc` 只负责滚动，不再 `position:sticky`。
- 折叠只收 TOC，不收正文；正文列自动变宽；不 overlay。

### 1.2 CSS（唯一来源）

```css
.file-doc-layout {
  --file-doc-toc-width: 210px;
  --file-doc-toc-top: 12px;
  display: grid;
  grid-template-columns: var(--file-doc-toc-width) minmax(0, 1fr);
  align-items: start;
  gap: 18px;
  padding: 0 14px 24px;
  min-height: 0;
}
.file-doc-layout[data-toc-state="collapsed"] { --file-doc-toc-width: 44px; }

.file-doc-toc-rail {
  position: sticky;
  top: var(--file-doc-toc-top);
  align-self: start;
  display: flex;
  flex-direction: column;
  max-height: calc(100dvh - var(--file-doc-toc-top) - 24px);
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg-panel);
  z-index: var(--z-sticky, 10);
}
.file-doc-toc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  padding: 8px 8px 6px 12px;
  border-bottom: 1px solid var(--color-border);
}
.file-doc-toc-label {
  color: var(--color-text-secondary);
  font-size: 10px;
  letter-spacing: .08em;
  text-transform: uppercase;
  white-space: nowrap;
}
.file-doc-toc-toggle {
  display: grid; place-items: center;
  width: 24px; height: 24px; padding: 0;
  border: 0; border-radius: var(--radius-sm);
  color: var(--color-text-tertiary); background: transparent;
  cursor: pointer;
}
.file-doc-toc-toggle:hover { color: var(--color-text-primary); background: var(--state-hover-bg); }
.file-doc-toc-toggle:focus-visible { outline: 2px solid var(--color-focus-ring); outline-offset: 2px; }
.file-doc-toc { flex: 1; min-height: 0; overflow: auto; padding: 8px 10px 10px; }
.file-doc-layout[data-toc-state="collapsed"] .file-doc-toc-label { display: none; }
.file-doc-layout[data-toc-state="collapsed"] .file-doc-toc { display: none; }
.file-doc-layout[data-toc-state="collapsed"] .file-doc-toc-head { justify-content: center; padding: 6px; border-bottom: 0; }
.file-doc-layout[data-toc-state="collapsed"] .file-doc-toc-toggle { width: 32px; height: 32px; }
```

- `position:sticky` 只放 rail；TOC body 内部滚动；不再用 `top:0`。
- `z-index` 用 token；sticky 不覆盖正文（grid 列 + gap），不是绝对定位。
- `100dvh` 有 fallback `100vh`。
- 折叠 rail 44px 仍可点击按钮；不隐藏整个侧栏。
- 不引入 `overflow:hidden` 到正文；rail 的 overflow hidden 只裁圆角，body 才滚动。

### 1.3 布局/窄窗

| 视口 | 默认 | 行为 |
|---|---|---|
| ≥900 | 展开 | sticky rail；210px；TOC 内部滚动；正文不遮 |
| <900 | **默认折叠** | rail 44px；正文优先；用户可点按钮展开为 180px（不 overlay，grid 挤压正文） |
| 任意 | 用户手动折叠/展开 | 当前 document 内存；不做 localStorage；新 tab 重新默认 |
| TOC 空 | 不渲染 | 只渲染 article；无 rail |

- 窄窗展开仍为 grid 两列，正文 `minmax(0,1fr)` 可缩；不允许 overlay 盖正文。
- 窄窗默认折叠，避免正文被长目录挤窄；用户可主动展开。
- 折叠时 TOC links `display:none`，不可 Tab；展开后恢复；焦点在 toggle 上。
- sticky top 12px 基于 `.content-pane` 滚动容器；不硬编码窗口 header 高度；如未来有 sticky tab bar，用 CSS var 覆盖。

### 1.4 交互/aria/键盘

- toggle：`aria-expanded` true/false；`aria-controls="file-doc-toc-list"`；label 折叠目录/展开目录；`data-tooltip` 同步；无原生 title。
- 点击/Enter/Space 切换；折叠后焦点留 toggle；列表 hidden 时不可聚焦；重新展开首个 link 可 Tab 进入。
- TOC link 点击：保留 `scrollIntoView`；不要再让 sticky rail 改变文章滚动偏移；`scroll-margin-top` 可加 §1.5。
- Escape：焦点在 TOC/toggle 时可折叠（可选 P1）；不劫持正文。
- `nav aria-label="文档目录"`；`data-testid=file-toc-toggle`；不改变既有 `data-testid=file-toc`。
- 折叠状态只用 `data-toc-state`，不靠 CSS class 堆叠。

### 1.5 正文偏移/不遮挡

- `.doc-reading h1..h4 { scroll-margin-top: calc(var(--file-doc-toc-top) + 8px); }` 仅用于锚点滚到顶部时不被窗口 chrome 遮；TOC 在侧栏，不盖正文。
- rail `max-height` 不超过视口；内部滚动；不对 article 设 `padding-right`，grid gap 即可。
- 测试：滚到 50%/底部，rail `getBoundingClientRect().top` 保持 12；rail.right + 18 <= article.left；无水平溢出。

---

## 2. 自由填写：直接输入即选中

### 2.1 新结构（覆盖 task-189 的“选中才展开”）

```html
<div class="decision-compose-option decision-compose-freeform" data-decision-freeform-card>
  <label class="decision-compose-option-main">
    <input class="c-radio" type="radio" name="decision-option-<id>"
      value="__freeform__" data-decision-option aria-controls="decision-note-<id>">
    <span class="decision-compose-option-label">
      <strong>自由填写</strong>
      <span class="decision-compose-option-desc">拒绝 / 要求修改 / 部分接受 / 补充条件</span>
    </span>
  </label>
  <div class="decision-compose-freeform-body" data-decision-freeform-body>
    <label class="c-field">
      <span>自由填写文本（可直接输入；输入即选中自由填写）</span>
      <textarea class="c-textarea decision-compose-textarea" id="decision-note-<id>"
        data-decision-note rows="3" maxlength="2000"
        aria-describedby="decision-mapping-<id> decision-compose-error-<id>"
        placeholder="直接输入即代表选择自由填写；拒绝/修改/部分接受均可写在这里。"></textarea>
    </label>
  </div>
</div>
```

- textarea **常驻 card**；不再 `syncFreeformBody` 插入/移除；不因 A/B/C 选中而 `disabled`/清空。
- 仅 `offline` / `submitting` 时 disabled；其余始终可写。
- 自由填写 radio 未选中时 textarea 也可写；第一次 `input` 自动 `checked=true`。
- 不再需要 `aria-expanded`（card 始终展示 textarea）；radio `aria-controls` 指向 textarea。
- 空卡提示不占额外高度；placeholder 说明直接输入。

### 2.2 状态机

| 当前状态 | 用户动作 | 结果 |
|---|---|---|
| 未选 | 在 textarea 输入任意字符 | 自动 check `__freeform__`；card selected；draft=文本；mapping 转 request_changes；空文本不发 |
| 未选 | 点 A/B/C | 选 A/B/C；textarea 保留空/草稿且可写；submit 按选项 |
| A/B/C 选中 | 在 textarea 输入 | 自动切到自由填写；原 A/B/C 取消；draft 保留；submit 变 request_changes（非空） |
| 自由填写选中 | 改选 A/B/C | 只改 radio；textarea **不清空、不禁用**；draft 保留；submit 按 choose/approve，**不发送 note** |
| 自由填写选中 | 再切回自由填写 | 原 draft 仍在；可继续编辑 |
| 自由填写 + 空文本 | submit | disabled；显示“自由填写需输入文本” |
| A/B/C + 任意草稿 | submit | 发送 choose/approve；note 不进入 payload；草稿仅 UI 保留 |
| offline/submitting | 任意 | textarea disabled；draft 保留；提交 disabled/进行中 |

- 输入即选中：监听 `input`，不是 `focus`；聚焦本身不改变选择（用户可点入而不写）。
- 自动选中的事件顺序：设置 radio.checked →（可选 dispatch change）→ updateComposerState；不要重新渲染 composer。
- 切换 A/B/C 不清空 textarea；`noteDraft` 始终从 textarea 读取，无需单独的隐藏 draft 状态。
- `required` 可仅 freeform 时设置；表单 `novalidate`，以 JS 映射为准；不要因 A/B/C 时 textarea 空触发浏览器阻断。
- 空 freeform 不提交；不发送 reject；文本“拒绝”仍是 request_changes+note。
- 离线可看：textarea disabled；切换 radio 不丢草稿；在线后恢复可写。

### 2.3 代码修改点

- `decision-page.js`：
  - `freeformCardMarkup` 直接包含 `freeformBodyMarkup` 常驻；删除 `syncFreeformBody` 的插入/移除逻辑（至少不再 remove）。
  - `composerMarkup` 不变（textarea 在 card 内）。
  - `updateComposerState`：
    - `note.disabled = submitting || !online()`；**删除 `!freeform`**；
    - `note.required = freeform`（可保留，form novalidate）；A/B/C 时 `required=false`；
    - `aria-invalid` 只在 freeform 且空提交尝试/错误时；A/B/C 清除。
  - `input` 事件：
    ```js
    if (note) {
      noteDraft = note.value;
      if (!isFreeform()) {
        const radio = form.querySelector(`input[value="${FREEFORM}"]`);
        if (radio) radio.checked = true;
      }
      updateComposerState();
    }
    ```
    不要 focus 抢焦点（已经在 textarea）。
  - `change` 事件仍更新；选择 A/B/C 时不要 remove textarea/clear draft；选择自由填写可 focus textarea（可选）。
  - `execute()`：沿用 mapping；A/B/C 不带 note；freeform 空 `action=null`；不伪造。
- `shell.css`：
  - `.decision-compose-freeform-body` 始终显示（删除 `display:none` 状态）；
  - textarea 保持品牌方角；card `is-open` 不再控制 body；
  - A/B/C 选中时 textarea 正常色；不 disabled；
  - card selected 边框仍由 `:has(input:checked)`；输入后 radio checked 自动生效。
- 测试：
  - A/B/C 选中时 textarea 在 DOM、enabled、value 保留；
  - 在 textarea 输入 → freeform radio checked、submit request_changes；
  - 切 A/B/C → textarea 值不变、enabled；submit choose/approve；payload 无 note；
  - 切回 freeform → 原值仍在；
  - 空 freeform disabled；离线 disabled 但草稿保留；不发送 reject。

---

## 3. Dev 验收

**TOC**
- 打开含目录的 Markdown FilePage；滚到 article 50%/底部：TOC rail 仍可见，`top` 固定；不被正文遮挡；正文列宽不被 rail 覆盖。
- TOC 展开 210px；折叠 44px；正文自动变宽；toggle `aria-expanded`/label/tooltip 同步；无原生 title。
- 窄窗 <900：默认折叠；可展开；正文仍可读、无水平溢出；不 overlay。
- TOC 内部可滚动；点击链接仍跳转；折叠时 links 不可 Tab；焦点留 toggle；键盘 Enter/Space。
- 无 TOC 文档不渲染 rail；不影响 plain text/source fallback。
- 1280/960/窄窗截图；sticky rail 无 `overflow:hidden` 藏正文。

**Freeform**
- 未选时 textarea 存在、enabled；直接输入 → freeform radio 自动选中、card selected、submit 变 request_changes。
- A 选中 + 草稿：textarea 保留、enabled；submit choose/approve；payload 无 note。
- 切自由填写：原草稿恢复；不重新插入/清空；焦点不丢。
- freeform 空文本 submit disabled；有文本 request_changes(note)。
- 离线/submitting：textarea disabled、草稿保留；online 恢复；不伪造提交。
- 不再有“选中才展开/未选中禁用”行为；旧 task-189 截图/文档已标注覆盖。
- 输入/切换不整页重渲染；不抢焦点；aria/键盘正常。

---

## 4. 待确认

- TOC 折叠宽度 44px 是否合适；是否需要在窄窗改为 180px 展开。
- 窄窗默认折叠是否用户接受；是否允许手动展开（本设计允许）。
- TOC 折叠是否持久化：本设计 P0 仅当前 document 内存，不写 localStorage。
- 自由填写 `input` 自动选中后，是否需要在 radio 上显示“自动选择”提示；本设计 card 选中态足够。
- 文本草稿切换 A/B/C 保留但不发送；提交成功/resolved 后是否清空：沿用页面生命周期，不在本任务改。
- 两条批注 `ann-mwr4q2in-dcf251c2`、`ann-mwr4rc9y-a2fb3992` 保持 open；旧 activity 批注已实现待用户 resolve，不处理。
