# Activity 展缩按钮 + 决策证据链接复用（task-191）

> **状态**：设计/审计，未改 src、未 commit；两条批注保持 open。
> **批注**：
> - `ann-mwql4wgx-e1b9b9b9`：Activity bar 没有 v0.10 的顶部侧栏展缩按钮（“怎么这个边栏没有那个展缩左栏的按钮”）。
> - `ann-mwql61ag-4cde7109`：决策证据链接样式应复用 AgentPage 的文件链接（“这个样式完全可以复用agent页里面的那个”）。
> **读取源**（实际实现，不是转述）：
> - `src/desktop/renderer/index.html`：`nav.activity-bar` 只有 `data-activity` 按钮；没有展缩按钮。
> - `src/desktop/renderer/shell/shell.js`：`renderActivity`/`renderSidebar` 只用 `sidebar.collapsed` 写 `shell.dataset.sidebar`；没有 toggle 点击绑定；`activityButtons` 只绑定 `data-activity`。
> - `src/desktop/renderer/shell/shell.css`：`.shell[data-sidebar="collapsed"]` 已支持 48/0/1fr；`.activity-bar`/`.activity-button` 已有 40×40 基线；没有顶部专用按钮/分隔线。
> - `src/desktop/renderer/shell/state/actions.js` 已有 `sidebarToggle`，`shell-state.js` 已处理 `sidebar/toggle`；缺入口。
> - `src/desktop/renderer/ui/layout-ui.js`：`[data-sidebar-toggle]`/`body.is-sidebar-collapsed` 是旧 AppShell 布局链路，不能直接复用为 Activity 按钮（两套状态会打架）。
> - `docs/design/brand/frontend-main-state.md` §10.6.1（v0.10）：按钮位置/icon/aria/tooltip/窄窗/Activity 切换/Contract/持久化；§10.6.3 不变量。
> - `src/desktop/renderer/shell/content/agent-detail-content.js`：`filesMarkup` → `.agent-file-list` + `.agent-file-link` + `data-agent-file-path`；点击经 `onOpenFile`。
> - `src/desktop/renderer/shell/shell.css` `.agent-file-list` / `.agent-file-link`。
> - `src/desktop/renderer/decisions-view.js` `evidenceBlock`：`.decision-evidence` + `<a>` + `data-decision-evidence-*` + **原生 `title`**；`ui/decisions.css` 只有 `.decision-evidence a { color:highlight }`，与 AgentPage 不同。
> **原型/截图**：
> - [`index.html`](../../../artifacts/design/sidebar-toggle-and-evidence-link-fix/index.html)（FAKE；`?collapsed=1`、`?narrow=1`、`?activity=decisions`）。
> - [`activity-toggle-expanded.png`](../../../artifacts/design/sidebar-toggle-and-evidence-link-fix/activity-toggle-expanded.png)。
> - [`activity-toggle-collapsed.png`](../../../artifacts/design/sidebar-toggle-and-evidence-link-fix/activity-toggle-collapsed.png)。
> - [`activity-toggle-narrow.png`](../../../artifacts/design/sidebar-toggle-and-evidence-link-fix/activity-toggle-narrow.png)（forced disabled）。
> - [`evidence-links.png`](../../../artifacts/design/sidebar-toggle-and-evidence-link-fix/evidence-links.png)（AgentPage / DecisionPage 同一组件对照）。

---

## 0. 一页结论

| # | 根因 | 唯一修法 |
|---|---|---|
| 1 | `index.html` 的 `nav.activity-bar` 只有 Activity 按钮，没有展缩按钮；`shell.js` 也没绑定 `actions.sidebarToggle`。v0.10 设计已定但未实现。 | 在 Activity bar **顶部、Workspace 按钮之前**加唯一 toggle；点击 dispatch `actions.sidebarToggle`；`shell.dataset.sidebar` 控制 260→0；aria/icon/tooltip/窄窗 forced/Activity 保持折叠；不碰 pane tabbar。 |
| 2 | 决策证据链接另造 `.decision-evidence a`（amber 裸链 + 原生 `title` + label/path 两行），AgentPage 是 `.agent-file-list` + `.agent-file-link` pill。 | 决策证据改用 **同一** `.agent-file-list` / `.agent-file-link`；文件图标复用 `evidence-file`；长文本 ellipsis + 自定义 tooltip；点击仍走 decision evidence handler；删除 `.decision-evidence a` 自定义样式与原生 title。 |

---

## 1. Activity 展缩按钮

### 1.1 位置/DOM

```html
<nav class="activity-bar" aria-label="全局入口">
  <!-- 唯一 chrome 展缩入口：顶部、WS 之前 -->
  <button
    class="activity-button activity-sidebar-toggle"
    type="button"
    data-activity-sidebar-toggle
    data-testid="activity-sidebar-toggle"
    aria-controls="workspace-sidebar"
    aria-expanded="true"
    aria-label="折叠左栏"
    data-tooltip="折叠左栏"
  >
    <span class="activity-icon activity-sidebar-toggle-icon" data-activity-icon="sidebar-toggle" aria-hidden="true"></span>
  </button>
  <div class="activity-divider" role="separator" aria-hidden="true"></div>

  <!-- 现有 Activity 组，不变 -->
  <button class="activity-button is-active" data-activity="workspace" ...>...</button>
  ...
</nav>
```

- `workspace-sidebar` 加 `id="workspace-sidebar"`（或 aria-controls 指向现有 testid；P0 用 id）。
- toggle 是 `<button>`，不是 Activity（无 `data-activity`），不参与 `activityButtons` 的 roving。
- 位置：`activity-bar` 第一子节点；下方 1px `.activity-divider` 与 Activity 组分隔；不进入 pane tabbar。
- 不新增第二个按钮；展开/折叠同一按钮。

### 1.2 图标/尺寸/token

| 项 | 规范 |
|---|---|
| 按钮尺寸 | `36×36px`（v0.10）；`padding:0`；`border:0`；`border-radius:var(--radius-md)` |
| 图标 | `icon('layout-collapse',20)`（现有 `ui/icons.js`；双 chevron left）；展开态正常，折叠态 `transform:rotate(180deg)`（双 chevron right） |
| 颜色 | 默认 `--color-text-tertiary`；hover `--color-text-primary` + `--color-bg-panel`；focus-visible `2px --color-highlight` |
| 分隔 | `.activity-divider { width:20px; height:1px; background:var(--color-border); margin:2px 0 4px; flex:none; }` |
| 动画 | icon `transform 120ms var(--ease-standard)`；**不**用 width/height 动画（shell grid 切换） |
| disabled | `[aria-disabled="true"] { opacity:.45; cursor:not-allowed; }`；仍可 focus 读原因 |
| 禁止 | 原生 `title`；`main-sidebar-toggle`；底部方案 |

### 1.3 状态/行为

| 状态 | 条件 | `aria-expanded` | `aria-label` / tooltip | 左栏 |
|---|---|---|---|---|
| 展开 | `!collapsed && !forced` | true | 折叠左栏 | 260px |
| 用户折叠 | `collapsed && !forced` | false | 展开左栏 | 0 |
| 窄窗 forced | `<900px` | false | 窄窗自动折叠 | 0 |
| 窄窗 + 用户折叠 | `<900 && collapsed` | false | 窄窗自动折叠 | 0 |

- 点击：非 forced → `store.dispatch(actions.sidebarToggle())`；forced → no-op + toast/`aria-disabled`，不写用户状态。
- `sidebar.collapsed` 是**用户偏好**；`forced` 由 viewport 派生，不写入偏好。
- Activity 切换（`activitySelect`）只改 `activity`/`sidebar.owner`；**不自动展开**，保持当前折叠/展开状态；展开后显示当前 Activity 专属左栏（IC 时契约列表）。
- Contract/IC：`surface=contract` 时同样可用；折叠只隐藏 IC 左栏，Contract 主区仍全宽；返回 pages 保持折叠。
- 窄窗 `<900`：自动折叠，按钮显示但 `aria-disabled=true`，不可切换；恢复 ≥900 回退用户偏好；不写 localStorage/layout（P0 仅内存）。
- 键盘：Tab 到按钮；Enter/Space 切换；`aria-controls` 指向 sidebar；focus 后 tooltip 显示。Activity 组仍用 ↓/↑/Home/End，toggle 不在组内。
- 焦点：折叠后若焦点在 sidebar 内，移到 toggle；展开后可聚焦当前 Activity 左栏。

### 1.4 代码修改点

- `index.html`：加 `id="workspace-sidebar"`；`nav.activity-bar` 首部加 toggle + divider。
- `shell.js`：
  - 查询 `[data-activity-sidebar-toggle]`；`renderSidebar` 计算 `forced = matchMedia('(max-width:899px)').matches`，写 effective `shell.dataset.sidebar = (sidebar.collapsed || forced) ? 'collapsed' : 'expanded'`；同步 aria/tooltip/icon class。
  - toggle click：forced 时 no-op+toast；否则 `store.dispatch(actions.sidebarToggle())`。
  - `resize`/media change 重算 forced，只更新 DOM，不改 store。
  - `focusActiveSidebar` 用 effective collapsed 判断；折叠后焦点回 toggle。
- `shell.css`：`.activity-sidebar-toggle`/`.activity-sidebar-toggle-icon`/`.activity-divider`；折叠 icon rotate；`aria-disabled` 样式；不覆盖 `.activity-button` 基础。
- **不要**接 `layout-ui.js` 的 `[data-sidebar-toggle]`/`body.is-sidebar-collapsed`；两套状态会打架。toggle 用 `data-activity-sidebar-toggle`。
- 测试：按钮存在且是 activity-bar 第一子节点；click 改 `shell[data-sidebar]`；Activity click 后折叠不变；窄窗 forced `aria-disabled`；恢复后回到用户偏好；Contract 折叠；无 `main-sidebar-toggle`；无原生 title。

---

## 2. 决策证据链接复用 AgentPage

### 2.1 现状对比

**AgentPage**（`agent-detail-content.js`）：

```html
<ul class="agent-file-list">
  <li><button class="agent-file-link" type="button" data-agent-file-path="...">path/to/file</button></li>
</ul>
```

```css
.agent-file-list { display:flex; flex-wrap:wrap; gap:6px; margin:0; padding:0; list-style:none; }
.agent-file-link { padding:4px 8px; border:1px solid var(--color-border); border-radius:var(--radius-sm); color:var(--color-text-secondary); background:transparent; font:inherit; font-size:var(--fs-xs); cursor:pointer; }
.agent-file-link:hover, .agent-file-link:focus-visible { color:var(--color-text-primary); border-color:var(--color-highlight); }
```

**DecisionPage**（`decisions-view.js`）：`.decision-evidence` + `<a>` + `title` + `.decision-evidence a { color:highlight }`；没有 pill、没有 icon、没有 AgentPage 的 hover/focus 规则。

### 2.2 唯一结构（复用类，不另造）

```html
<div class="decision-evidence-wrap">
  <strong>证据</strong>
  <ul class="agent-file-list decision-evidence-files">
    <li>
      <button class="agent-file-link" type="button"
        data-decision-evidence-path="docs/..."
        data-decision-evidence-workspace="chorus"
        data-tooltip="docs/...（完整路径）">
        <span class="agent-file-link-icon" aria-hidden="true"><!-- icon('evidence-file',16) --></span>
        <span class="agent-file-link-text">label 或路径</span>
      </button>
    </li>
    ...
  </ul>
</div>
```

- **复用** `.agent-file-list` / `.agent-file-link` 原类；决策只加一个容器上下文类 `.decision-evidence-files`（不定义新的 link 外观）。
- 用 `<button type="button">` 与 AgentPage 一致；不用 `<a>`、不再 `href`、不再原生 `title`。
- 点击仍由 DecisionPage 的 `[data-decision-evidence-path]` handler 处理（preventDefault 可保留，无 href）；保留 `data-decision-evidence-workspace` 以便跨区/离线判断。
- AgentPage 的文件链接也统一补 icon/text 结构（共享组件升级），两页外观完全一致。

### 2.3 文件图标 / hover / focus / 截断

| 项 | 规范 |
|---|---|
| 图标 | `icon('evidence-file',16)`（现有）；`.agent-file-link-icon { width:14px;height:14px;flex:none;color:var(--color-text-tertiary); }`；hover/focus 变 `--color-highlight` |
| 布局 | `.agent-file-link { display:inline-flex; align-items:center; gap:5px; max-width:100%; min-width:0; }` |
| 文本 | `.agent-file-link-text { min-width:0; max-width:280px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }` |
| 路径 | 证据 label 与 path 不同时，仅显示 label + tooltip 全路径；若必须显示 path，用 `.agent-file-link-path` 第二行（更小、tertiary），但默认不双行，避免挤占 |
| hover | 继承 `.agent-file-link:hover`：text primary + border highlight；icon highlight |
| focus | 继承 `:focus-visible`：border highlight + base 2px outline；不新增颜色 |
| 截断 | 单行 ellipsis；完整路径放自定义 tooltip（PRI-14，hover+focus）；**禁止原生 `title`** |
| 空态 | `暂无证据。` 保持 `.muted` |
| 跨区/离线 | 保留 `data-decision-evidence-workspace`；不可打开时不改 link 样式，点击显示既有提示 |

- **不新增** `.decision-evidence a`、不新增 `.evidence-link`/`.file-chip` 等第二套样式；`ui/decisions.css` 删除旧 anchor 规则，只保留容器 margin/heading。
- 文件图标使用现有 `evidence-file` 图标，不新画。
- AgentPage 与 DecisionPage 的 link DOM/CSS/行为同一套；只数据属性不同（`data-agent-file-path` vs `data-decision-evidence-*`）。

### 2.4 代码修改点

- `decisions-view.js` `evidenceBlock`：
  - `<ul class="agent-file-list decision-evidence-files">`；
  - `<button class="agent-file-link" type="button" data-decision-evidence-path ... data-decision-evidence-workspace ... data-tooltip="full path">`；
  - 内含 `.agent-file-link-icon`（`icon('evidence-file',16)`）+ `.agent-file-link-text`；
  - 移除 `href`/原生 `title`/`.decision-evidence-path` 双行（或降级第二行）。
- `ui/decisions.css`：删除 `.decision-evidence a`/`.decision-evidence-path` 旧样式；保留 `.decision-evidence-wrap` 布局。
- `shell.css`：在现有 `.agent-file-link` 增加 icon/text/truncation 规则（共享，AgentPage 同步生效）；不新增第二套。
- `decision-page.js`：click handler 从 anchor 兼容 button（`closest('[data-decision-evidence-path]')` 已是 Element，需确认 button 也匹配）；保留 `preventDefault` 无害；`evidenceOpenIntent` 不变。
- AgentPage `filesMarkup`：同一结构补 icon/text/`data-tooltip`；点击 `data-agent-file-path` 不变。
- 测试：证据 DOM 有 `.agent-file-list`/`.agent-file-link`；无 `.decision-evidence a`；有 icon；无原生 title；长 path ellipsis + data-tooltip；hover/focus 继承；点击仍打开 FilePage；跨区/离线提示不回归。

---

## 3. Dev 验收点

**Activity**
- `activity-sidebar-toggle` 是 `nav.activity-bar` 第一个 button；在 Workspace 之前，下方 divider。
- 展开：`aria-expanded=true`，label 折叠左栏，icon 双左；点击后 `shell[data-sidebar=collapsed]`，侧栏 0。
- 折叠：`aria-expanded=false`，label 展开左栏，icon rotate 180；点击恢复 260。
- 切 Activity：折叠状态不变；展开后显示对应 Activity 左栏；不串内容。
- 窄窗 <900：forced collapse；按钮 `aria-disabled=true`；label “窄窗自动折叠”；click no-op；恢复后回用户偏好。
- Contract：折叠只隐藏 IC 左栏；主区全宽；返回保持折叠。
- 键盘：Tab/Enter/Space；focus tooltip；无原生 title；无 `main-sidebar-toggle`。
- P0 不写 localStorage/layout。

**Evidence**
- 决策证据使用 `.agent-file-list` + `.agent-file-link`，与 AgentPage 同 DOM/CSS。
- `.agent-file-link` 有 `evidence-file` 图标、文本 ellipsis、hover/focus 高亮；无原生 `title`。
- 长路径 tooltip hover/focus 可见全路径；键盘可达；空态/跨区/离线不回归。
- 删除 `.decision-evidence a` 旧样式；点击仍走 decision evidence handler 打开 FilePage。

---

## 4. 待确认/边界

- 展缩按钮尺寸 36×36 vs 现有 Activity 40×40：v0.10 已定 36；若视觉过小可统一 36，作为 chrome 专用按钮，不随 Activity 组变 40。
- 窄窗阈值：v0.10 `<900`；实际 `shell.js` 已有 960 的 Activity 语义；本设计按 v0.10 用 **899px media**，需要 dev 确认不与 960 的 `NARROW` 串。
- 证据路径 label/path 双行是否保留：本设计默认单行 + tooltip；若用户需要可见路径，再开第二行。
- 文件图标：AgentPage 现无 icon；本设计将 icon 加入共享 `.agent-file-link`，两页同时升级；若用户要保留 AgentPage 现状纯文字，需回退 icon。
- 两条批注 `ann-mwql4wgx-e1b9b9b9`、`ann-mwql61ag-4cde7109` **保持 open**，不关闭、不回复。