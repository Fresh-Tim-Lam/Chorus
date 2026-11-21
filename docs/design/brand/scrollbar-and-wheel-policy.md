# 全局滚轮与滚动条规范（task-187）

> **状态**：设计/审计，未改 src、未 commit。
> **用户要求**：所有有滚动条的区域支持滚轮（横向工作区条也要）；所有可能出现滚动条的地方统一品牌样式；滚动条横向/纵向一致；FF + WebKit；禁原生默认条；禁 `overflow:hidden` 藏内容。
> **读取源**（直接读，不是转述）：
> - `src/desktop/renderer/styles.css`：全局 `* { scrollbar-width:thin; scrollbar-color... }` + `::-webkit-scrollbar`。
> - `src/desktop/renderer/ui/base.css`：另一套全局 `html` + `::-webkit-scrollbar`。
> - `src/desktop/renderer/shell/shell.css`：`.main-tabs` 的 2px 极细滚动条 override；`.sidebar-decision-workspaces` 的 8px 横向条；`.sidebar-decision-list`/`.decision-page`/`.main`/`.sidebar` 等 overflow。
> - `src/desktop/renderer/ui/files.css`、`sessions.css`、`panels.css`、`layout.css`、`surface/contract.css`：文件树、tabs、breadcrumb、editor、sessions、contract 等滚动容器。
> - `src/desktop/renderer` 全量 `overflow`/`scrollbar` 审计（本文件 §1）。
> **原型/截图**：
> - [`../../../artifacts/design/scrollbar-wheel-policy/index.html`](../../../artifacts/design/scrollbar-wheel-policy/index.html)（FAKE：横向滚轮、纵向、嵌套、无溢出、边界）。
> - [`scrollbar-wheel-policy.png`](../../../artifacts/design/scrollbar-wheel-policy/scrollbar-wheel-policy.png)（默认）。
> - [`scrollbar-wheel-horizontal.png`](../../../artifacts/design/scrollbar-wheel-policy/scrollbar-wheel-horizontal.png)（模拟横向滚轮后）。
> - 工作区条原型也加同一 wheel handler：[`decisions-workspace-strip/index.html`](../../../artifacts/design/decisions-workspace-strip/index.html)。

---

## 0. 先回答：`chorus-mobile` 是什么？

**不是 mobile 形态，也不是产品工作区**。当前 `decisions-workspace-strip/index.html` 里它是 **FAKE 的第二个示例工作区名字**，用于展示“多工作区名字/计数/在线状态”。问题：名字容易被误读为 Chorus 的移动端形态。

**已改**：FAKE 工作区名改为 **`chorus-lab`**；原型顶部仍标 `FAKE / 10 个工作区 · 真实计数`，README 说明“所有 workspace 名为 FAKE 示例，不对应真实注册表”。产品实际名字来自控制面 registry，不使用该假名。

---

## 1. 滚动区域审计清单

> `overflow:hidden` 分两类：**几何裁剪**（圆角/防止内容溢出卡片，允许）与**藏内容**（本应滚动却 hidden，禁止）。下表列出实际滚动容器与策略；`overflow:hidden` 的裁剪容器见 §1.3。

### 1.1 横向滚动容器（必须支持滚轮）

| 区域/选择器 | 当前 | 滚轮策略 |
|---|---|---|
| 工作区条 `.sidebar-decision-workspaces` | `overflow-x:auto; flex-wrap:nowrap`，8px 自定义条 | **deltaY→scrollLeft**；deltaX/shift 原生；边界放行；无溢出不劫持 |
| 主区 tab 条 `.main-tabs` | `overflow-x:auto`，**2px 极细条 + `scrollbar-width:auto` 原生** | 统一 10px 品牌条；deltaY→scrollLeft；去掉 2px/auto override |
| Files tabs `.c-files-tabs` | `overflow-x:auto` | 同上 |
| Files breadcrumb `.c-files-breadcrumb` | `overflow-x:auto` | 同上；长路径可滚 |
| 表格/宽 code 容器（`.file-text`、`.file-markdown pre` 的横向部分） | `overflow:auto` 双向 | **不劫持**普通 deltaY（保留纵向）；shift/trackpad deltaX 原生横向；若只有横向溢出则按横向策略 |
| 任意未来 `.scroll-x` 工具类 | — | 统一用 `data-wheel-x` / `.scroll-x` 绑定 |

### 1.2 纵向滚动容器（原生滚轮 + overscroll 防嵌套）

| 区域/选择器 | 当前 | 策略 |
|---|---|---|
| `.screen-host` | `overflow:auto` | 原生；`overscroll-behavior:contain` |
| `.workspace-sidebar` / `.sidebar-decision-list` | `overflow:auto` | 原生；contain |
| `.decision-page` | `overflow:auto` | 原生；contain |
| `.file-tree` | `overflow:auto` | 原生；contain |
| `.c-files-editor-body` | `overflow:auto` | 原生；contain |
| `.c-files-ranges` | `max-height:180; overflow:auto` | 原生；contain |
| `.c-sessions-list__body` / `.c-session-flow` / `.c-session-context__body` / `.c-sessions-advanced__body` | `overflow:auto` | 原生；contain |
| `.contract-*` / `.c-panel__body` 等 | `overflow:auto` | 原生；contain |
| 模态/下拉/命令面板 | 按内容 `max-height` + `overflow:auto` | 原生；contain；不得 `overflow:hidden` 藏选项 |
| `textarea` | 浏览器内滚动 | 原生；品牌 scrollbar；不劫持 wheel；不隐藏 |
| 代码块/表格 | `overflow:auto` | 双向：普通 wheel 纵向原生；横向 shift/trackpad；只有横向溢出时映射 |

### 1.3 `overflow:hidden` 审计

**允许（几何裁剪/布局，不是滚动内容）**：
- `body`/`.shell`/`.app` 外壳裁掉外部溢出（页面自身不滚，内部 `.screen-host` 滚）。
- 圆角卡片/图标/头像/ellipsis 容器（`.task-title`、`.decision-row-title`、`.file-tree-name` 等）——单行省略。
- 侧栏/面板的 flex 裁剪，内部有显式滚动子元素（`.c-files-explorer` 内部 `.file-tree`，`.c-files-editor` 内部 body）。
- `.c-session-context__row strong` 等省略。

**禁止/需检查**：
- 任何承载列表/正文的容器用 `overflow:hidden` 代替 `overflow:auto`。
- `.main-tabs` 等横向内容被隐藏而非滚动。
- `textarea`/code block 内容被 hidden 截断。
- 对话框/下拉选项被 hidden 裁掉。
- 检查动作：`overflow:hidden` + 可滚动内容 = FAIL；`overflow:hidden` + 圆角/ellipsis/装饰 = OK，但必须有 `title`/可访问全文。

**当前具体偏差（需 dev 修）**：
1. `.main-tabs`：`scrollbar-width:auto; scrollbar-color:auto` + 2px WebKit 条 → 与全局 10px 品牌不一致，FF 原生条可见；删除 override，统一 token。
2. `.sidebar-decision-workspaces`：8px 自定义条 → 改为统一 10px（横向/纵向一致）；保留局部 thumb 颜色 token 可，但尺寸一致。
3. `styles.css` 与 `ui/base.css` 两套全局 scrollbar 规则：thumb 色 `.18` vs `.22`、track/尺寸差异；合并为**唯一**来源（建议 `ui/tokens.css` token + `ui/base.css` 选择器），删 `styles.css` 重复/旧规则。
4. `.main` `overflow:hidden` 外层 + `.screen-host` 内部滚动：合法，但确保 `.screen-host` 是唯一滚动者；不要出现嵌套双纵向滚动条。
5. 工作区条/其他横向容器当前无 wheel 映射：需统一 `attachHorizontalWheel`。
6. 部分 `overflow:auto` 容器没有 `overscroll-behavior`：补 `contain`，避免滚到边界带动父级。

---

## 2. 滚动条 token 与全局样式（唯一来源）

### 2.1 Token（建议加在 `ui/tokens.css`）

```css
:root {
  --scrollbar-size: 10px;                 /* 横/纵一致 */
  --scrollbar-track: transparent;         /* 或 rgba(246,237,225,.03) */
  --scrollbar-thumb: rgba(246,237,225,.22);
  --scrollbar-thumb-hover: rgba(242,169,59,.55);
  --scrollbar-thumb-active: rgba(228,87,46,.72);
  --scrollbar-radius: 999px;
  --scrollbar-thumb-border: 3px;          /* 透明内边距，thumb 更细 */
}
```

- 不新增品牌色；复用现有语义色（text/border/highlight/action）。
- 横向与纵向用同一 `--scrollbar-size`；禁止 `.main-tabs` 2px、工作区 8px 等局部尺寸。
- 滚动条始终可见/可操作；不做 hover 才显示（`scrollbar-width:thin` 始终保留）。

### 2.2 全局 CSS（建议 `ui/base.css`，删 `styles.css` 重复）

```css
* {
  scrollbar-width: thin;
  scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);
}
::-webkit-scrollbar {
  width: var(--scrollbar-size);
  height: var(--scrollbar-size);
}
::-webkit-scrollbar-track { background: var(--scrollbar-track); }
::-webkit-scrollbar-thumb {
  min-width: 36px; min-height: 36px;
  border: var(--scrollbar-thumb-border) solid transparent;
  border-radius: var(--scrollbar-radius);
  background: var(--scrollbar-thumb);
  background-clip: padding-box;
}
::-webkit-scrollbar-thumb:hover { background: var(--scrollbar-thumb-hover); background-clip: padding-box; }
::-webkit-scrollbar-thumb:active { background: var(--scrollbar-thumb-active); background-clip: padding-box; }
::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
::-webkit-scrollbar-corner { background: transparent; }
```

- Firefox 无 WebKit 伪元素，`scrollbar-width/color` 是唯一路径；`scrollbar-color` 只支持两色，hover/active 不能细分，可接受。
- Chromium/Electron `::-webkit-*` 完整；不要混用 `scrollbar-color:auto` / 原生。
- 移除 `.main-tabs` 的 2px 条与 `scrollbar-width:auto`。
- 工作区条保留 `scrollbar-color` 可用 token，但尺寸用全局 10px；不要单独 8px。
- `textarea` 继承全局；Firefox 在某些版本忽略 textarea scrollbar-color，验收需实测；如失败，用页面级 wrapper 或明确降级，不允许回到原生白条。

---

## 3. 横向滚轮行为（统一实现）

### 3.1 策略

| 输入 | 行为 |
|---|---|
| 普通滚轮 `deltaY`（无 shift，无横向 deltaX） | 若容器**横向溢出**且可滚：`scrollLeft += normalize(deltaY)`；`preventDefault` |
| `Shift+wheel` | **不劫持**；浏览器原生横向（或垂直转为水平），保留用户预期 |
| Trackpad `deltaX` | **不劫持**；原生横向 |
| `deltaY` 但 `deltaX` 占主导 | **不劫持**；原生横向/斜向 |
| `Ctrl/Cmd+wheel` | **不劫持**（缩放/系统手势） |
| 容器无横向溢出 | **不劫持**；不 preventDefault |
| 已到边界且方向继续向外 | **不劫持**；允许父级/页面滚动（不 trap） |
| 容器双向溢出（如 code block） | 普通 wheel **不劫持**（纵向原生）；横向用 shift/trackpad |
| 键盘 | 容器内已有可聚焦项用原生；单独滚动条区建议 `tabindex=0` + `ArrowLeft/Right`/`Home/End`（每步 32/整页）；不与文本编辑/工作区 roving 冲突 |
| 触摸 | 原生横向滑动；不 `touch-action:none` |

### 3.2 参考实现（dev）

```js
function normalizeWheel(event, el) {
  const line = 16;
  const page = el.clientHeight || 800;
  const factor = event.deltaMode === 1 ? line : event.deltaMode === 2 ? page : 1;
  return event.deltaY * factor;
}

export function attachHorizontalWheel(el) {
  if (!el) return () => {};
  const onWheel = (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey) return;
    if (el.scrollWidth <= el.clientWidth + 1) return;      // 无溢出不劫持
    if (event.shiftKey) return;                             // shift 原生
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return; // trackpad 横向原生
    const delta = normalizeWheel(event, el);
    if (!delta) return;
    const max = el.scrollWidth - el.clientWidth;
    const next = Math.max(0, Math.min(max, el.scrollLeft + delta));
    if (next === el.scrollLeft) return;                     // 边界放行
    event.preventDefault();
    el.scrollLeft = next;
  };
  el.addEventListener('wheel', onWheel, { passive: false });
  return () => el.removeEventListener('wheel', onWheel);
}
```

- 只在**横向-only**容器绑定；不要绑 `.file-text` 等双向容器。
- `passive:false` 只在该 handler；不要全局注册。
- 滚动后不要 `stopPropagation`；只 `preventDefault` 已被消费的滚轮。
- `deltaMode` 归一化，避免行/页模式跳变。
- 组件卸载/重渲染必须移除监听，避免重复绑定。
- 横向容器如果会动态变为无溢出，handler 每次检查 `scrollWidth`，不缓存。

### 3.3 验收行为（自动化）

- 有溢出：dispatch `wheel {deltaY:100}` → `scrollLeft` 增加；`defaultPrevented=true`。
- 无溢出：同事件 → `scrollLeft` 不变，`defaultPrevented=false`。
- 到 max 再 deltaY>0 → `scrollLeft=max`，`defaultPrevented=false`（父级可滚）。
- 到 0 再 deltaY<0 → 0，`defaultPrevented=false`。
- `shiftKey=true` → 不 preventDefault。
- `deltaX=120, deltaY=10` → 不 preventDefault。
- `deltaMode=1` 行模式 → 按 16px/行。
- 双向容器 → 普通 deltaY 不 preventDefault。
- cleanup 后不再阻止。

---

## 4. 纵向滚轮 / 嵌套 / overscroll

- 纵向容器保持原生 wheel；不转横向。
- 所有显式滚动容器加 `overscroll-behavior: contain`（或 `overscroll-behavior-y: contain`），防止内层到边界后带动外层；横向工作区条**不加 inline contain**，因为边界要放行父级纵向滚动（用户要求边界不劫持）。
- 代码块/表格双向容器：`overscroll-behavior: contain`；普通 deltaY 纵向原生；shift/deltaX 横向原生。
- 模态/下拉：打开时 body 不应滚动（如已有 scroll lock 保留）；内部列表 `overscroll-behavior: contain`；不允许内层滚到边界后滚背景。
- `textarea`：内部滚动原生；不拦截 wheel；`overscroll-behavior: contain`；不隐藏滚动条。
- 嵌套滚动最多两层；超过两层在 PR 中标注并说明必要性（防滚动陷阱）。

---

## 5. 滚动条可见性/布局

- 始终可见、可操作；不使用 `::-webkit-scrollbar { display:none }` 隐藏。
- 需要稳定布局的容器加 `scrollbar-gutter: stable`（如 `.screen-host`），避免内容宽度跳动；横向容器不需要。
- 滚动条不覆盖内容：thumb 透明 border 内缩；容器 padding 预留。
- 深浅主题（未来）：token 支持；目前深松墨背景，thumb 米白。
- 高对比/减少动态：滚动条不依赖 hover 才能发现；hover 仅变色。
- 触摸设备：滚动条可隐藏是系统行为，但内容仍可滑动；不因此禁滚动。

---

## 6. 审计表：谁必须支持 wheel / 谁禁止劫持

| 区域 | 横向 wheel→scrollLeft | 纵向原生 | overscroll contain | 备注 |
|---|---|---|---|---|
| 工作区条 | ✅ 必须 | 无 | —（边界放行父级） | 无溢出不劫持；8→10px |
| 主区 tabs | ✅ 必须 | 无 | — | 删除 2px/auto override |
| Files tabs/breadcrumb | ✅ 必须 | 无 | — | 长路径 |
| 文件树 | ❌ 不适用 | ✅ | ✅ | 单纵向 |
| 文件 editor/code | ❌ 不劫持普通 deltaY | ✅ | ✅ | 横向用 shift/trackpad；双向 |
| sessions 列表/flow/context | ❌ | ✅ | ✅ | |
| decision 列表/详情 | ❌ | ✅ | ✅ | |
| contract 面板 | ❌ | ✅ | ✅ | |
| 模态/下拉 | 表格才映射 | ✅ | ✅ | 不藏选项 |
| textarea | ❌ | ✅ | ✅ | 原生文本滚动 |
| 表格 | ✅（只有横向溢出时） | ✅ | ✅ | wrapper 映射；不裁列 |

---

## 7. Dev 验收点

**样式**
- 所有滚动条 10px、同 track/thumb/hover/active/圆角；横向/纵向一致。
- FF：`scrollbar-width:thin` + 正确 `scrollbar-color`；WebKit：`::-webkit-scrollbar` 尺寸与 token 一致。
- 无原生默认条：`.main-tabs` 2px/auto 移除；工作区 8px 移除；无 `scrollbar-width:auto`。
- 无 `overflow:hidden` 藏列表/正文/选项；允许列表见 §1.3。
- `textarea`/code block 滚动条品牌一致（或明确降级并记录）。

**wheel**
- 横向有溢出：普通 deltaY→scrollLeft，preventDefault；到边界放行父级。
- 无溢出：不 preventDefault。
- shift/trackpad deltaX/Ctrl+wheel：不 preventDefault。
- 双向容器普通 wheel 不劫持纵向。
- 行/页 deltaMode 正常。
- cleanup 无重复监听；re-render 不叠 listener。

**纵向**
- 嵌套滚动内层到边界不带动外层（contain）；不出现滚动陷阱。
- 模态/下拉打开时背景不滚；内部列表可滚。

**回归**
- 工作区条、main tabs、Files tabs/breadcrumb、decision 列表、sessions、contract、code、textarea 截图/DOM 检查。
- 1280/1440 滚动条不遮内容；滚动条在深浅背景可见。

---

## 8. 待拍板

| # | 问题 | 倾向 |
|---|---|---|
| Q1 | 所有滚动条统一 10px，还是横向 8px/纵向 10px？ | 统一 10px（用户要求横纵一致） |
| Q2 | 滚动条一直可见还是 hover 才明显？ | 一直可见（thin），hover 变色 |
| Q3 | 横向容器到边界时允许父级滚动吗？ | 允许，不劫持（用户要求边界不劫持） |
| Q4 | 双向 code block 普通 wheel 是否也映射横向？ | 不映射；shift/trackpad 原生，避免抢纵向 |
| Q5 | 代码/表格横向滚动是否加 tabindex+方向键？ | 可加，但优先级 P1；先原生 shift+wheel |
| Q6 | 嵌套滚动最多几层？ | 最多 2 层，超过需说明 |
| Q7 | 是否为滚动条新增 `--scrollbar-*` token 到 tokens.css？ | 是，唯一来源 |
