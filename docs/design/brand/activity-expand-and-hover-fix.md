# Activity 点击展开 + hover 状态修复（task-193）

> **状态**：设计/审计，未改 src、未 commit；两条批注保持 open。
> **批注**：
> - `ann-mwqmuwds-a435617e`：左栏收起时，点击 Activity 按钮应自动展开，不必经过展缩按钮。
> - `ann-mwqmvbr8-0133bcb6`：Activity 按钮 hover 没有换样式。
> **读取源**（实际实现）：
> - `src/desktop/renderer/index.html`：`nav.activity-bar`；`.activity-button` + `.activity-sidebar-toggle`；Activity 按钮仍有原生 `title=`。
> - `src/desktop/renderer/shell/shell.js`：`setActivity(mode)` 只 `activitySelect`，不检查 collapsed；`activityButtons` click 直接 `setActivity`；`sidebarToggle` 已接入。
> - `src/desktop/renderer/shell/sidebar-toggle.js`：`mountSidebarToggle` 有 `isCollapsed`/`isForced`/`render`；`mountTooltips()` 只在这里初始化。
> - `src/desktop/renderer/shell/shell.css`：`.activity-button:hover` 只改 `color:primary` + `background:--color-bg-panel`（4.5%），与 `.is-active` 同一个背景；无 toggle 专属 hover、无 badge 状态、无 `:active`/disabled 色。
> - `src/desktop/renderer/ui/base.css`：全局 `:focus-visible` 2px `--color-focus-ring`；`button:disabled cursor:not-allowed`。
> - `src/desktop/renderer/ui/tokens.css`：`--color-bg-panel`/`--color-highlight`/`--color-danger`/`--color-focus-ring`；没有 hover 专用状态 token。
> - `docs/design/brand/frontend-main-state.md` §10.6（v0.10）、`frontend-tooltip-hover-v1.md`（PRI-14/hover 允许禁止）、`frontend-system.md` §3（状态/焦点/token）。
> **原型/截图**：
> - [`index.html`](../../../artifacts/design/activity-expand-and-hover-fix/index.html)（FAKE；`?collapsed=1`、`?narrow=1`、`?demo=expand`、`?preview=states`）。
> - [`activity-collapsed-before.png`](../../../artifacts/design/activity-expand-and-hover-fix/activity-collapsed-before.png)。
> - [`activity-after-click.png`](../../../artifacts/design/activity-expand-and-hover-fix/activity-after-click.png)（collapsed 点击拍板 → 展开+owner，不打开 DecisionPage）。
> - [`activity-hover-focus.png`](../../../artifacts/design/activity-expand-and-hover-fix/activity-hover-focus.png)（hover/focus/selected/badge/disabled 对照）。
> - [`activity-narrow.png`](../../../artifacts/design/activity-expand-and-hover-fix/activity-narrow.png)（forced disabled 优先）。

---

## 0. 一页结论

| # | 根因 | 唯一修法 |
|---|---|---|
| 1 | `setActivity()` 只 dispatch `activitySelect`，没有“collapsed 时展开”分支。已有 `sidebarToggle` 只在 toggle 自己 click 时 `sidebarToggle`。 | Activity click 先判断 `sidebarToggle.isCollapsed()`：collapsed 且非 forced → `activitySelect` + `sidebarToggle()` 展开；expanded → 只 `activitySelect`；forced → 不展开；任何 Activity 都不打开 Page；拍板只切左栏。 |
| 2 | `.activity-button:hover` 存在但视觉几乎无变化：背景 `--color-bg-panel` 4.5% 与选中相同，文字 tertiary→primary 在 20px 图标上很弱；toggle/badge 无专属状态；Activity 仍有原生 `title`，PRI-14 不统一。 | 新增 hover/active/selected/disabled/badge 语义 token；用 `@media (hover:hover)` + `.activity-button:hover:not(.is-active):not([aria-disabled])`；selected 独立底色/左侧指示；badge 固定 danger/on-action；移除所有 Activity 原生 `title`，改 `data-tooltip` + PRI-14；不新增 ad-hoc 色值。 |

---

## 1. Click-to-expand 状态机

### 1.1 规则

```text
click Activity(btn):
  if toggle.forced:                  # 窄窗 <900，disabled 优先
      no expand; optional owner switch; toast; focus stays
  else if toggle.isCollapsed():      # 用户折叠
      activitySelect(btn.activity)   # owner 先切
      sidebarToggle()                # 再展开
      no Page open; no DecisionPage
  else:                              # 已展开
      activitySelect(btn.activity)   # 只切 owner
      no Page open; no collapse
```

- **任意 Activity 都适用**，包括当前已选 Activity：collapsed 时点当前项也展开。
- **拍板 Activity 特殊**：只切左栏 owner；不调用 `openDecision`/`openItem`，不打开/聚焦/替换 DecisionPage；主区保持。
- **扩展后 focus**：点击保留在 Activity 按钮（不强制抢焦点）；toggle 自己展开才走既有 `onExpandFocus()` 到 sidebar。键盘 Enter/Space 与鼠标一致。
- **状态顺序**：先 `activitySelect`，再 `sidebarToggle`，确保展开时显示目标 owner 的左栏；两次 render 最终一致。
- **窄窗 forced**：不展开；`Activity` 仍可切 owner（数据/契约），但不显示左栏；toast “窄窗自动折叠，放大窗口后可展开”。若产品希望完全 no-op，需再拍板（本设计倾向保留 owner 切换）。
- **Contract/IC**：沿用 surface controller；Activity click 不打开 Page；collapsed 时展开显示 IC 契约列表/当前 owner；Contract 主区仍全宽；返回 pages 保留展开状态。
- **不改 MainState**：Activity 只改 sidebar/owner，不触发 Page；DecisionPage 仍由左栏列表项打开。

### 1.2 实现伪码（dev）

```js
function setActivity(mode) {
  const focusInSidebar = Boolean(document.activeElement && workspaceSidebar?.contains(document.activeElement));
  const wasCollapsed = sidebarToggle?.isCollapsed() ?? getState().sidebar.collapsed;
  const forced = sidebarToggle?.isForced() ?? false;
  store.dispatch(actions.activitySelect(mode));
  if (wasCollapsed && !forced) store.dispatch(actions.sidebarToggle());
  if (forced && wasCollapsed) showToast('窄窗自动折叠；放大窗口后可展开左栏');
  if (focusInSidebar) focusActiveSidebar();
}
```

- `sidebarToggle.isForced` 由 `matchMedia('(max-width:899px)')` 派生，不写 store。
- 若 `sidebarToggle` 尚未 mount，fallback `getState().sidebar.collapsed`。
- 不调用 `openItem`；不 dispatch `page/*`。
- toggle click 原逻辑不变：expanded→collapse；collapsed→expand；forced no-op。

### 1.3 焦点/ARIA

- Activity button 保持 `aria-controls="workspace-sidebar"`；点击后左栏展开，但**焦点不自动移动**（除 toggle 展开）；Tab 可进入左栏。
- Activity 当前项 `aria-current="page"`；只切 owner 时不变。
- toggle `aria-expanded` 由 effective collapsed 计算；forced `aria-disabled=true`。
- 拍板 Activity click 后主区 Page 不变，不产生 DecisionPage tab。

---

## 2. Hover / focus / selected / disabled / badge

### 2.1 问题拆解

- 现状 `.activity-button:hover` 的 `background: var(--color-bg-panel)`（rgba .045）与 `.is-active` 相同；图标 20px 上 `--color-text-tertiary` → primary 的变化太弱；active 按钮 hover 完全无增量。
- toggle 有 `.activity-button` hover，但无 toggle 专属反馈；`.activity-sidebar-toggle[aria-disabled]` 只 opacity。
- badge 固定 danger/白，无 hover/selected/disabled 规则；hover 父按钮可能让 badge 背景反而显得不一致。
- Activity 仍有原生 `title=`，hover 先出系统 tooltip，且违反 PRI-14；`mountTooltips()` 只在 `mountSidebarToggle` 调用，Activity 组没有统一切换。
- 不是“没有 hover 选择器”，而是**选择器存在但与 selected 同底、无状态 token、无图标/边框增量**，肉眼判定“没生效”。

### 2.2 新增 token（`ui/tokens.css`）

```css
:root {
  --state-hover-bg: rgba(246, 237, 225, 0.10);
  --state-hover-fg: var(--color-text-primary);
  --state-active-bg: rgba(246, 237, 225, 0.14);
  --state-selected-bg: rgba(242, 169, 59, 0.14);
  --state-selected-fg: var(--color-highlight);
  --state-selected-indicator: var(--color-highlight);
  --state-disabled-opacity: 0.45;
  --activity-badge-bg: var(--color-danger);
  --activity-badge-fg: var(--color-on-action);
}
```

- 颜色全部来自 token；禁止在 Activity 写 `#fff`/任意 rgba。
- 不新增第二套 hover 类；hover 只由 `:hover` + `@media (hover:hover)` 触发。
- `--state-hover-bg` 比 `--color-bg-panel`（.045）更明显；selected 用琥珀底，不与 hover 混。

### 2.3 CSS（唯一状态层）

```css
.activity-button {
  color: var(--color-text-tertiary);
  background: transparent;
  transition: background-color var(--dur-fast) var(--ease-standard),
              color var(--dur-fast) var(--ease-standard);
}
.activity-button:focus-visible {
  outline: 2px solid var(--color-focus-ring);
  outline-offset: 2px;
}
.activity-button:active:not([aria-disabled="true"]):not(:disabled) {
  background: var(--state-active-bg);
}
@media (hover: hover) {
  .activity-button:hover:not([aria-disabled="true"]):not(:disabled):not(.is-active) {
    color: var(--state-hover-fg);
    background: var(--state-hover-bg);
  }
}
.activity-button.is-active {
  color: var(--state-selected-fg);
  background: var(--state-selected-bg);
}
.activity-button.is-active::before {
  background: var(--state-selected-indicator);
}
.activity-button[aria-disabled="true"],
.activity-button:disabled {
  color: var(--color-text-disabled);
  background: transparent;
  opacity: var(--state-disabled-opacity);
  cursor: not-allowed;
}
```

- hover 不位移、不缩放、不改变尺寸；只背景/文字色。
- active 选中态常驻，不只靠 hover；hover 不覆盖 selected。
- focus-visible 用全局 ring，禁止 `outline:none`。
- toggle 复用 `.activity-button` 状态；`aria-disabled` forced 时不 hover 变色（规则排除）。
- 无 `@media (prefers-reduced-motion)` 需额外处理；transition 只 color/bg，可保留 120ms。

### 2.4 Badge

```css
.activity-badge {
  background: var(--activity-badge-bg);
  color: var(--activity-badge-fg);
  font: 9px/14px var(--font-mono);
  border-radius: var(--radius-pill);
  min-width: 14px;
  padding: 0 3px;
}
.activity-button:hover .activity-badge { /* 不改变 badge 色 */ }
.activity-button.is-active .activity-badge { box-shadow: 0 0 0 2px var(--color-bg-deep); }
.activity-button[aria-disabled="true"] .activity-badge { opacity: .6; }
```

- badge 始终可见；hover 父按钮不改变 badge 的 danger/on-action；selected 用 2px 深底环保证在琥珀底上分离；disabled 降 opacity。
- badge 数值变化由业务层；本任务不改数据。
- 徽标 `.activity-badge[hidden]` 保持。

### 2.5 Tooltip（PRI-14）

- **移除** Activity 按钮所有原生 `title=`（Workspace/Agent Architecture/数据/模型/Intent Contract）；每个按钮加 `data-tooltip="<相同 aria-label>"`。
- `mountTooltips()` 在 shell 启动时调用一次（不要依赖 toggle mount 的存在）；toggle 已有 `data-tooltip`。
- hover + focus 都显示；Esc/离开/blur 关闭；`role=tooltip`、`aria-describedby`；一个 tooltip；不承载唯一信息。
- 不改 tooltip 库；若现库缺 Esc，先记录差异，别在本任务扩库。
- 禁止 hover-only 内容/动作；hover 只做视觉状态 + tooltip。

---

## 3. Dev 验收点

**Click**
- collapsed（用户折叠）+ 点任意 Activity（含当前项）→ sidebar 展开、owner 切到该 Activity；主区 Page 不变；不打开 DecisionPage。
- expanded + 点 Activity → 只切 owner；sidebar 保持展开；主区不变。
- collapsed + 点“拍板” → 左栏展开为拍板列表；**不打开 DecisionPage**；不新增 tab。
- 窄窗 <900 + 点 Activity → 不展开；toggle `aria-disabled`；toast；owner 切换不崩。
- toggle 自身：expanded→collapsed；collapsed→expanded；forced no-op；焦点按既有 toggle 规则。
- Contract/IC：Activity 不打开 Page；折叠/展开只影响左栏；Contract 主区全宽。
- 焦点：click Activity 后焦点仍在 Activity；Tab 可入左栏；无意外抢焦点。

**Hover**
- 非 selected Activity hover：背景 `--state-hover-bg` + 文字 `--state-hover-fg`；与 selected 明显不同；不位移。
- selected hover：保持 selected 底/文字，不被 hover 覆盖。
- focus-visible：2px focus ring；键盘 focus 与 hover 独立。
- active（按下）：`--state-active-bg`。
- forced/disabled toggle：opacity + no hover + cursor not-allowed；`aria-disabled=true`。
- badge：danger/on-action 不变；selected 有深底环；disabled 降 opacity；hidden 正确。
- 所有 Activity 无原生 `title`；hover/focus 显示 PRI-14 tooltip；tooltip 文案来自 `data-tooltip`。
- 1280/960 截图：hover/selected/disabled 肉眼可区分；无 ad-hoc 内联样式。

**回归**
- Activity 只切 sidebar，不触发 Page；DecisionPage 仍由列表行打开；MainState 不变。
- 不恢复 v0.10 “Activity 保持折叠”；本批注覆盖该默认。
- 两条批注 `ann-mwqmuwds-a435617e`、`ann-mwqmvbr8-0133bcb6` 保持 open。

---

## 4. 待确认

- 窄窗 forced 时 Activity 点击是否保留 owner 切换（本设计倾向保留，只不展开）；若产品要 no-op，需明确。
- Activity 点击展开后焦点是否留在按钮（本设计是）；若希望进入左栏，需与 toggle 行为统一。
- hover token `.10`/selected `.14` 的最终值需在真实深底上目检（1280 + 960）。
- 现有 tooltip 库若缺 Esc/aria-describedby 完整行为，本任务不改库，记录差异给后续。
