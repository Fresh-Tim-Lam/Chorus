# Decisions 左栏工作区横向条（task-184）

> **状态**：设计草案，未改 src，未 commit；P0 数据能力依赖 product task-182 契约 + 控制面最小只读名单（尚未实现）。
> **用户已定**：不显示“当前工作区”单项；直接列出所有已注册/可见工作区名字；内容多时**横向滚动、不换行**；当前 active 高亮；“瀑布”若指瀑布流布局**待确认**，本设计不实现。
> **读取源**（直接读，不是 Lead 转述）：
> - `docs/architecture/agent/decision-workspace-scope.md`（task-182 修订 v1：W4 已定、P0 最小名单、P1 registry/聚合）。
> - `docs/architecture/multi-workspace.md`（P0 单活跃；registry `/workspaces.json` 字段；切换/离线语义）。
> - `docs/design/brand/decisions-page-ui-fix.md`（DecisionPage/composer/工作区第 5 批注的既有裁决）。
> - `docs/design/brand/frontend-main-state.md` §10.7、`frontend-system.md` §3.3/§3.4、`src/desktop/renderer/shell/shell.css` 的 `.sidebar-decision-*`/`.decision-filter`、`ui/base.css` 滚动条基线。
> **原型/截图**：
> - [`index.html`](../../../artifacts/design/decisions-workspace-strip/index.html)（FAKE，10 个工作区，`?scroll=end` / `?select=...`）。
> - [`workspace-strip.png`](../../../artifacts/design/decisions-workspace-strip/workspace-strip.png)（默认，横向溢出可见滚动条）。`n> - [`workspace-strip-1280.png`](../../../artifacts/design/decisions-workspace-strip/workspace-strip-1280.png)（1280×800 侧栏宽度验证）。
> - [`workspace-strip-end.png`](../../../artifacts/design/decisions-workspace-strip/workspace-strip-end.png)（滚到末尾，验证所有名字可达）。
> - [`workspace-strip-unavailable.png`](../../../artifacts/design/decisions-workspace-strip/workspace-strip-unavailable.png)（选中离线工作区的 unavailable 态）。

---

## 0. 一页结论

```text
拍板
22 待决 · 13 阻塞
┌ 工作区（全部已注册/可见；不换行；横向滚动）─────────────────────────┐
│ [chorus 22 ●] [chorus-mobile — 未连接] [research-lab — 离线] → ...  │
└─────────────────────────────────────────────────────────────────────┘
[全部 22] [阻塞 13] [可后置 9] [已决 0]     ← 状态筛选轴，保持不变
┌ 决策列表（纵向；不是瀑布流）───────────────────────────────────────┐
│ D-0022 ...                                                         │
└─────────────────────────────────────────────────────────────────────┘
```

- **不出现**“当前工作区”标签/单项，也不出现“全部工作区”伪项。
- 工作区是**第一轴**（名字横条），状态筛选是**第二轴**（现有四项）；切换工作区不清空状态筛选，切换状态不改变工作区。
- 单工作区：仍显示该工作区名字（列表一项），不隐藏。
- P0 仅当前 daemon 有 decisions 数据；其他工作区名字可见但计数 `—`/状态 `离线`/`未连接`，**不合成数据**；点击其他工作区 unavailable，不假装切换。
- 长名字 `text-overflow:ellipsis` + `title` 全文；不换行；键盘/触摸可滚动到最后一个。
- **“瀑布”**：如果用户指 masonry/瀑布流，与“左栏横向条”冲突；本设计不实现，Q1 待确认。

---

## 1. 数据契约（必须先读）

### 1.1 P0：最小只读名单 + 当前 decisions

```text
控制面（Electron main / IPC；P0 最小只读名单）
  chorus.workspaces.list() → [{ id, displayName, status }]  // status: active|online|offline|unconnected
  chorus.workspaces.current() → { id, displayName }
renderer（Decisions 左栏）
  ├─ 工作区横条：全部 list 项（不换行、横向滚动）
  ├─ active：current().id，高亮
  ├─ 计数：仅当前 workspace 的 /api/decisions 真实计数
  ├─ 其他：计数 “—”；offline/unconnected 名字仍显示
  └─ 点击非 active：unavailable 提示，不请求/不伪造数据
```

- **P0 名单来源**：控制面最小只读名单（task-182 §3.1）。名单不可用 → **降级**：只显示当前已知 workspace 名字（仍是列表项，不标“当前”），下加 `暂无其他已注册工作区`；绝不编造名字/计数。
- **P0 不切换**：单 daemon 单活跃；其他工作区只展示名字/状态；P1 才做 registry 切换与多 daemon 聚合。
- 当前 workspace 判定：`chorus.workspaces.current().id`（或 `/api/state.workspaceId` 作为 fallback）；不把“当前”作为可见文案。
- 当前计数：`GET /api/decisions?status=pending` 的 `pending`（或其他状态轴下本地过滤计数）；其他工作区不读取。

### 1.2 P1：完整 registry + 每 daemon 数据

- 应用级 registry `chorus/workspaces/v1`；`id/displayName/rootLabel/kind/status/lastOpenedAt`。
- 每个 online workspace 由控制面路由到对应 daemon，前端聚合 `(workspaceId,id)`；**不做服务端 all**。
- 离线：名字仍显示；计数 `—` 或 last-known + `stale`/时间（W5 仍待拍板）；不能合成 0/总数。
- 计数只统计当前**状态筛选轴**下的真实条数；状态筛选切换时逐工作区重新计算/刷新，不在前端把未知当 0。

### 1.3 数据状态矩阵

| 状态 | 名字 | 计数 | 样式 | 可点击 |
|---|---|---|---|---|
| active | 显示 | 当前真实计数（如 `22`） | 琥珀高亮 + 实心点 | 是（当前） |
| online（P1，未加载） | 显示 | `…` loading 或 `—` | 青色点 | P1；P0 unavailable |
| offline | 显示 | `—`；P1 可 last-known `~22` + stale | 灰点/斜体? 不删名 | 否/P1 连接 |
| unconnected | 显示 | `—` | 灰色空心点 | 否/P1 添加连接 |
| 注册表加载中 | 骨架条 | 骨架 | shimmer/静态占位 | 否 |
| 注册表失败 | 已知名字 + 错误条 | `—` | 危险色说明 | 否 / 重试 |

**不伪造**：没有真实数据时只显示 `—`/`未连接`/`离线`；不显示 `0` 冒充计数，不显示其他 workspace 的假列表。

---

## 2. 视觉/布局规范

### 2.1 容器

- 位置：**状态筛选之上**（名字条优先），与 `sidebar-decision-head` 之间；宽度=侧栏内宽。
- 高度：`36px`（含滚动条预留）；上下 `6px` 内边距；与状态筛选间距 `8px`。
- 单行：`display:flex; flex-wrap:nowrap; overflow-x:auto; overflow-y:hidden;`
- 不换行、不截断成“更多”菜单；全部名字必须能滚动到达。
- 滚动条始终可见（不在 hover 才出现），细滚动条；滚动条不遮挡最后一项（padding-bottom 预留）。
- 边缘渐隐只作提示，不隐藏滚动能力；键盘/触摸可滚。

### 2.2 工作区项

- 高度 28px；padding `4px 8px`；gap `4px`；`flex:0 0 auto`；`white-space:nowrap`；`max-width:180px`。
- 名称：`font-size:10.5px`；长名 `text-overflow:ellipsis; overflow:hidden`；`title` 全文。
- 计数：`font:9.5px var(--font-mono)`；`margin-left:2px`；不下沉为第二行。
- 状态点：6px；active 琥珀实心；online 青实心；offline 灰环/空心；unconnected 虚线环。
- active：border `--color-highlight`；文字 `--color-text-primary`；背景 `rgba(242,169,59,.08)`；左侧不使用粗条，避免抢状态筛选。
- hover：border `--color-border-strong`；focus-visible：全局 outline 2px offset 2。
- disabled/unavailable：`opacity:.55`；cursor not-allowed；不隐藏名字；`aria-disabled=true`。
- 选中/active 不等于“当前工作区”文案；视觉只高亮，不写“当前”。

### 2.3 横向滚动条样式（“注意样式”）

沿品牌 `ui/base.css` 细滚动条，但横向条局部覆盖高度：

```css
.sidebar-decision-workspaces {
  --ws-scroll-thumb: rgba(246, 237, 225, .32);
  display: flex;
  flex-wrap: nowrap;
  gap: 4px;
  overflow-x: auto;
  overflow-y: hidden;
  padding: 4px 12px 6px;
  scrollbar-width: thin;
  scrollbar-color: var(--ws-scroll-thumb) rgba(246, 237, 225, .04);
}
.sidebar-decision-workspaces::-webkit-scrollbar { height: 8px; }
.sidebar-decision-workspaces::-webkit-scrollbar-track { background: rgba(246, 237, 225, .04); border-radius: 999px; }
.sidebar-decision-workspaces::-webkit-scrollbar-thumb {
  min-width: 36px; border: 2px solid transparent; border-radius: 999px;
  background: var(--ws-scroll-thumb); background-clip: padding-box;
}
.sidebar-decision-workspaces::-webkit-scrollbar-thumb:hover {
  background: rgba(242, 169, 59, .55); background-clip: padding-box;
}
```

- 滚动条 8px、圆角、透明轨道；不隐藏；hover 变琥珀。
- 禁用 `scrollbar-gutter` 造成的布局跳动；列表宽度稳定。
- 如果 Electron/Chromium 只显示 overlay，必须保证 wheel/触控板/Shift+wheel/keyboard 均可横向滚。

### 2.4 不换行/溢出

- **禁止** `flex-wrap:wrap`，禁止 `overflow-x:hidden` 截断。
- 容器总宽超出侧栏即可滚；最后一项右侧至少 12px padding，保证滚动到底能完整看到。
- 初始滚动到 active 项：`scrollIntoView({ inline:'nearest', block:'nearest' })`；切换选中时同。
- 首项 active 时仍显示右边缘渐隐/滚动条，提示还有更多。

---

## 3. 交互/键盘/ARIA

### 3.1 结构

```html
<div class="sidebar-decision-workspaces" role="toolbar" aria-label="工作区筛选" aria-orientation="horizontal">
  <button class="decision-workspace is-active" type="button" role="button"
          aria-pressed="true" aria-label="chorus，当前工作区，22 个待决"
          title="chorus" data-workspace-id="chorus" tabindex="0">…</button>
  <button class="decision-workspace" type="button" aria-pressed="false"
          aria-label="chorus-mobile，未连接，计数不可用" disabled aria-disabled="true">…</button>
</div>
```

- `role="toolbar"` + `aria-orientation="horizontal"`；容器 `aria-label="工作区筛选"`。
- 每项 `<button>` + `aria-pressed`（选中/active），不要用 `tab`/`tablist`（它不是页面 tab，切换会过滤列表）；不要 `aria-current` 冒充当前页。
- 禁用项仍可聚焦？P0 设计：`disabled` 按钮不可聚焦，键盘会跳过离线项，违反“名字可读/可发现”。**选择**：不用原生 `disabled`，用 `aria-disabled="true"` + `data-unavailable` + click no-op/toast，使其仍可聚焦、可读、可读屏；`tabindex` 参与 roving。这样所有名字都可键盘到达。
- 计数/状态放在 `aria-label`：`"research-lab，离线，计数不可用"`；视觉子元素 `aria-hidden=true` 避免重复朗读。
- active 项 `aria-pressed=true`；其他 `aria-pressed=false`。
- 长名 `title` 全文；`aria-label` 也带全文，不能只靠省略号。

### 3.2 键盘

| 键 | 行为 |
|---|---|
| `Tab` | 进入 toolbar 时落在 active 项（roving tabindex=0），其余 -1 |
| `ArrowLeft/ArrowRight` | 在当前名单内移动焦点（不改变选择），自动 `scrollIntoView` |
| `Home/End` | 首/末工作区 |
| `Enter/Space` | 选中聚焦项（active 或 available；unavailable 提示不切换） |
| `Shift+Wheel` / 触控板横向 | 浏览器原生横向滚动 |
| `Escape` | 不关闭侧栏；保持焦点（如需清除 toast 可退到正常） |

- roving 焦点：只有 active/focused item `tabindex=0`，其他 `-1`；focus 与 selection 分离（arrow 只移动焦点，Enter/Space 才选）。
- 选中后调用 `scrollIntoView({inline:'nearest'})`；不把焦点丢到列表。
- `aria-live` 状态消息：切换工作区后 `该工作区未连接，暂无拍板数据` 或 `已切换到 X`；不伪造成功。

### 3.3 触摸

- 横向滑动原生 `overflow-x:auto`；不拦截 `touchmove`，不设置 `touch-action:none`。
- 项最小 44×28 触控目标；间距足够；滚动条可拖动（桌面）。

---

## 4. 两轴正交

| 操作 | 工作区轴 | 状态轴 |
|---|---|---|
| 点工作区 | 改变 active/数据源 | **不变**（保留全部/阻塞/可后置/已决） |
| 点状态筛选 | **不变** | 改变当前工作区内的状态过滤 |
| 计数 | 每工作区在当前状态轴下的真实 count | 当前状态轴下逐项 count；未知 `—` |
| 空态 | 该工作区无数据/未连接 | 当前状态筛选无结果 |

- 不要把工作区做成第五个状态 chip；不要把“全部工作区”当成状态。
- 状态筛选仍为 `全部 / 阻塞 / 可后置 / 已决` 四项；工作区条独立一行。
- 切换工作区不改变 scroll 位置? 列表滚回顶部（新数据）；工作区条 scroll 保持/把 active 滚入视野。

---

## 5. 状态/空态/降级

| 场景 | 呈现 |
|---|---|
| 名单 loading | 横条骨架 3 项；不显示 0 或伪名字 |
| 名单 empty | `暂无已注册工作区`；若当前已知 workspace 可用，降级显示该项 + `暂无其他已注册工作区` |
| 名单 error | 保留已知项 + 小错误 `无法加载工作区名单` + `重试`；不伪造其他项 |
| active 工作区无 decisions | 横条正常；列表空态 `当前工作区暂无拍板`（这里“当前”仅在空态文案，不是横条标签） |
| 其他工作区 offline | 名字显示；计数 `—`；`未连接/离线`；aria；点击 toast “P1 可切换/暂无连接” |
| P0 点击其他工作区 | 不请求、不切换；显示 unavailable；状态筛选保留 |
| P1 切换失败 | 保留 active；错误可见；不显示目标数据 |
| 名称重复/同名 | 名字右侧可选短 id/rootLabel 区分（P1）；P0 不合并；`title` 全文 |

P0 最小降级路径：控制面名单不可用 → 只显示当前 workspace 名字（作为列表项）+ “暂无其他已注册工作区”；**不显示“当前工作区”文案**，也不编造其他项。

---

## 6. “瀑布”待确认

- 用户原话含“瀑布”；**未确认**其含义。两种可能：
  1. **瀑布/瀑布流 masonry 布局**：与左栏横向条冲突；若用户要 masonry，需要另做决策列表布局设计，不在本任务实现。
  2. **内容纵向流动/自然瀑布**：即普通纵向决策列表；本设计已按此实现。
- 本设计**不实现 masonry**，列表仍是单列纵向；在 Q1 拍板前不把“瀑布”写成已实现能力。

---

## 7. 实现修改点（给 dev，后续 task）

| 文件/位置 | 修改 |
|---|---|
| `shell/decisions/decisions-sidebar.js` | 在 `render()` 的状态筛选前渲染工作区条；`workspaces` 来自控制面注入/store；`renderWorkspaceStrip()`；active/selected、count、status；`aria-pressed`/`aria-label`/roving。 |
| 同上 事件 | 工作区点击/键盘（Arrow/Home/End/Enter/Space）；active 变化→重新取数；非 active unavailable→toast，不伪造。 |
| 同上 数据 | P0 只读名单 API/IPC；fallback 当前已知名字 + 暂无其他；不把 `workspaceId` 写进 DecisionRecord（P0）。 |
| `shell/shell.css` | 新增 `.sidebar-decision-workspaces`/`.decision-workspace*`；横向滚动条；长名省略；active/online/offline/unconnected；focus/disabled。 |
| `ui/tokens.css` | 不新增品牌色；滚动条复用 base；可选 `--workspace-strip-height:36px`。 |
| `ui/base.css` | 全局 `::-webkit-scrollbar` 10px；工作区条局部覆盖 height 8px，不改变全局。 |
| 测试 | 工作区条 DOM/ARIA/键盘；8+ 项溢出；不换行；active 高亮；offline `—`；P0 不请求其他 workspace；状态筛选保持；长名 title；`scrollIntoView`。 |
| 截图 | 1440/1280 横向溢出；滚到末尾截图；offline/unavailable；不出现“当前工作区”单项。 |

---

## 8. 验收点

**DOM/ARIA**
- 横条包含**所有** P0 名单项（≥8 时示例）；无“当前工作区”标签/单项；无“全部工作区”伪项。
- `.sidebar-decision-workspaces` 内 `flex-wrap:nowrap`；`scrollWidth > clientWidth` 时有横向滚动条；不出现换行/更多菜单。
- 每项有 `aria-label`（名称 + 状态 + 计数可用性）；`aria-pressed` active；`role=toolbar`；roving tabindex。
- 离线/未连接项仍可聚焦/读屏，点击不伪造数据；`—`/状态清晰。
- 状态筛选四项不变；切换工作区后状态筛选保持；状态切换不清空 active workspace。

**视觉**
- 1440/1280 截图：名字条单行、横向溢出、8px 品牌滚动条可见；active 琥珀高亮；长名省略+title；offline 灰但可读。
- 滚到末尾可看到最后一个名字（无截断）；最后一项有右侧 padding。
- 不实现 masonry；列表纵向。

**数据**
- P0 只展示当前 workspace 真实计数；其他 `—`；不合成 0/跨区数据。
- 名单失败降级：仅当前已知名字 + 空提示；不显示伪名字。
- P1 计数/stale 另按契约实现；本设计只定义样式和状态。

**未解决**
- “瀑布”Q1 待用户确认；确认前不实现 masonry。
- P0 最小只读名单 IPC/registry 尚未实现；需 dev/control-plane 按 task-182 契约补齐。
- 计数/stale 的 P1 规则仍按 W5 待拍板。

---

## 9. 待用户拍板

| # | 问题 | 设计倾向 |
|---|---|---|
| Q1 | “瀑布”是指 masonry 瀑布流，还是“内容纵向流动”？ | 纵向列表；masonry 未确认不实现 |
| Q2 | P1 其他在线工作区计数显示实时 count 还是 `—`/last-known？ | 按 W5；P0 只当前真实，其他 `—` |
| Q3 | 工作区条放在状态筛选上方还是下方？ | 上方（名字优先，`task-184` 图）；用户若更想要下方可改 |
| Q4 | 长名省略宽度上限 180px 是否够？ | 180px，title 全文；P1 可显示 rootLabel 区分 |
| Q5 | 窄侧栏（<280px）是否仍强制单行滚动？ | 是；不换行，滚动 |




