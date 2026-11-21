# DecisionPage UI 修复审计（task-180 / task-189）

> **状态**：设计/审计，**未改 src、未 resolve 批注**。本文件是给 dev-implementer 的唯一修复方案；用户 6 条批注保留在 app 里，关闭/回复由 Lead 处理。
> **读取源**（实际实现，不是转述）：
> - `src/desktop/renderer/shell/decisions/decision-page.js`：`composerMarkup` / `optionMarkup` / `composerMapping` / `mountDecisionPage`。
> - `src/desktop/renderer/decisions-view.js`：`renderDecisionDetail` / `optionRows` / `.decision-options`。
> - `src/desktop/renderer/shell/shell.css`：`.decision-composer*` / `.decision-compose-*` / `.decision-options` / `.decision-option`。
> - `src/desktop/renderer/ui/controls.css`：`.c-field` / `.c-textarea` / `.c-input`；`ui/tokens.css` 圆角/颜色/焦点 token；`ui/base.css` focus-visible。
> - 设计依据：`frontend-system.md` §3.3 圆角/焦点、`frontend-main-state.md` §10.7、`decisions-board-mvp.md`、`docs/architecture/multi-workspace.md`。
> **证据**：
> - 实际 app 现场截图（用户批注所在页，1280×800）：[`actual-before.png`](../../../artifacts/design/decisions-page-ui-fix/actual-before.png)。
> - 修复后审计原型：[`after-choice.png`](../../../artifacts/design/decisions-page-ui-fix/after-choice.png)（选 A，自由填写 card 收起、无 textarea）、[`after-freeform.png`](../../../artifacts/design/decisions-page-ui-fix/after-freeform.png)（自由填写 card 内嵌展开 textarea）、[`after-none.png`](../../../artifacts/design/decisions-page-ui-fix/after-none.png)（未选，提交 disabled）。
> - 可交互审计原型：[`index.html`](../../../artifacts/design/decisions-page-ui-fix/index.html)（**FAKE**，`?state=choice|freeform|none|before`；非 app）。
> - 审计原型不是产品截图；实际 app 截图只作为 before 证据，不声称已修复。

---

## 0. 一页结论

| # | 批注 | 根因（实际代码） | 唯一修法 |
|---|---|---|---|
| 1 | textarea“不要圆角的框，完全是原始样式” | `composerMarkup` 直接输出裸 `<textarea data-decision-note>`：没有 `.c-textarea`，`.c-field` 不负责 textarea 外观，`.decision-compose-note textarea` 只有 `min-height`；实际落到浏览器 UA 的白底/圆角/内阴影。 | 加 `.c-textarea` 品牌 field 类；多行 field 用方角 `--radius-square:0` + token 背景/描边/焦点/禁用/无效；见 §2。 |
| 2 | radio“纯白的点，没改样式” | `optionMarkup` 只输出原生 `<input type="radio">`；CSS 只有 `margin-top:2px`，没有 `appearance` / 选中 dot / focus / disabled。 | 新增可复用 `.c-radio`（`appearance:none`，品牌 ring/dot，琥珀选中、焦点环、禁用）；见 §3。 |
| 3 | `.decision-options`“为什么有重复的选项区域” | `renderDecisionDetail(decision,{actions:false})` 仍然无条件渲染 `.decision-options`；`composerMarkup` 又渲染 `.decision-composer-options`。pending 页因此有两个选项区域。 | pending 只保留 composer fieldset；`renderDecisionDetail` 增加 `showOptions`，有 composer 时传 `false`；已决/历史才显示只读 `.decision-options`；见 §4。 |
| 4 | “选项里面是单选，自由文本是单独一个选项，只能选一个” | 当前 composer 把 options 与 textarea 并列，允许“选中 A + note”；不是同一 radio group。 | A/B/C + `自由填写` 同一 `<fieldset>`/radio group；选 A/B/C 时自由填写 card 收起、textarea 不存在；自由填写 card 内嵌展开；见 §5。 |
| 6 | “自由填写 UI 应与文本区域直接合并，像 DSH 一样” | 自由填写 card 与 textarea 仍是两个视觉/结构块；textarea 在 fieldset 下方独立 c-field。 | textarea **内嵌在自由填写 card 内部**展开；未选中 card 收起（无 textarea）；选中 A/B/C 时移除；见 §5.1。 |
| 5 | 左栏筛选应有工作区一栏 | 当前筛选只有状态维度（全部/阻塞/可后置/已决）；`DecisionRecord` 没有 `workspaceId`，P0 数据源是当前 daemon workspace。 | 增加“工作区”**第二维横向名字条**：列出所有工作区名字 + 每个真实 pending 计数；点选筛该区、全部视图跨区合并；在线可拍、离线可看不可拍；不伪造；见 §6 与 `decisions-workspace-strip.md`。 |

---

## 1. 现场证据与实测判断

实际 app 截图 `actual-before.png` 可见：

- 文本域是**浅色原生 textarea**：白底、UA 圆角/内阴影，和深松墨界面不属于同一套 field；
- 单选项是浏览器原生 radio（用户看到纯白/系统蓝点），没有品牌 ring/dot；
- 页面同时存在 `.decision-options` 静态选项与 `.decision-composer-options` 可交互选项，形成两个“选项”区域；
- 用户把“自由文本”理解为**选项的一种**，而不是和选项并列的备注框。

审计原型 `after-*.png` 用真实 token/类名复现目标状态；不是 app 已修复的证明。

---

## 2. textarea 品牌 field 规范

### 2.1 规则（设计裁决）

**多行 textarea 一律方角（0px），与卡片/按钮的圆角语言分开。**

- 现状 `--radius-md:8px` 是卡片/按钮的圆角；textarea 被 UA 或 `.c-textarea` 套上圆角后，像“输入卡片”，与用户要求的“原始样式”只差一层皮。
- 设计 token 增加 **`--radius-square: 0px`**；`.c-textarea` 使用它。`--radius-xs/sm/md/...` 继续用于按钮、卡片、badge、dialog；**不改这些圆角**。
- 单行 `.c-input/.c-select` 保持既有 `--radius-sm/md`；它们的圆角与“多行记录面”不是同一语义。若 Lead 要求“所有 field 方角”，再统一切换 `.c-input/.c-select`，但本任务只裁决 textarea。
- 若担心全局 `.c-textarea` 影响其他屏，先加 `--radius-square` token + `.c-textarea` 规则，再让所有用 `.c-textarea` 的屏接受同一品牌；**不要**只给 DecisionPage 一个孤立 override。

### 2.2 token / 属性

| 项 | 值 |
|---|---|
| 背景 | `var(--color-bg-deep)` |
| 文字 | `var(--color-text-primary)` |
| placeholder | `var(--color-text-disabled)` |
| 边框 | `1px solid var(--color-border)`；focus 时 `var(--color-highlight)` |
| 圆角 | `var(--radius-square)` = `0` |
| padding | `var(--space-3) var(--space-5)`（6px 10px） |
| 最小高度 | `72px`（`.c-textarea`）；composer 可用 `min-height:64px` 覆盖，不得回退 UA |
| focus-visible | `outline:2px solid var(--color-focus-ring); outline-offset:2px`，不能 `outline:none` |
| invalid | `aria-invalid="true"` → `border-color: var(--color-danger)` |
| disabled | `opacity: .55; cursor:not-allowed; background:var(--color-bg-deep)` |
| transition | `border-color var(--dur-fast) var(--ease-standard)`（可选） |

### 2.3 代码修改点

- `decision-page.js` `composerMarkup`：
  - `<textarea data-decision-note ...>` → `<textarea class="c-textarea decision-compose-textarea" ...>`。
  - 保持 `maxlength`、`rows`、`aria-describedby`；新增 disabled/required 由 §5 状态控制。
- `ui/controls.css`：
  - `.c-textarea { border-radius: var(--radius-square); ... }`；补 `.c-textarea:focus/.c-textarea:disabled/.c-textarea[aria-invalid="true"]`，以及 `.c-textarea::placeholder`。
  - 若 `--radius-square` 不在 `tokens.css`，先加 token；不要在 CSS 硬编码 `0`。
- `ui/tokens.css`：增加 `--radius-square: 0px;`，放在 radius 组，注释“多行/记录型 field，方形”。
- `shell.css`：`.decision-compose-note textarea { min-height:64px }` 可保留，但不得覆盖 background/border/radius；更推荐移除裸 textarea 选择器，统一由 `.c-textarea` 控制。

---

## 3. radio 品牌控件规范

### 3.1 规则

**禁止浏览器原生 radio 外观。** 使用可复用 `.c-radio`，保留原生 `<input type="radio">` 的键盘/表单/ARIA 语义，只改绘制。

| 状态 | 视觉 |
|---|---|
| default | 14×14，1px `--color-border-strong` 圆环，`--color-bg-deep` 底 |
| selected | 圆环变 `--color-highlight`；内部 3px 琥珀实心圆点（`::after`） |
| hover | 圆环 `--color-border-strong` → `--color-highlight` 或更亮，不改变布局 |
| focus-visible | `outline:2px solid var(--color-focus-ring); outline-offset:2px` |
| disabled | opacity .45；cursor not-allowed；不改变尺寸 |
| invalid | `aria-invalid=true` 时圆环 `--color-danger`（可选，选项本身通常不 invalid） |
| recommended | 文字 `推荐` 用 `--color-highlight`；选项卡片 checked 边框 `--color-highlight`；不只靠颜色，保留文字 |
| selected option card | `.decision-compose-option:has(input:checked)` 边框/背景轻微琥珀；推荐标签不替代选中态 |

### 3.2 可复用 CSS（`ui/controls.css`）

```css
.c-radio {
  appearance: none;
  -webkit-appearance: none;
  width: 14px;
  height: 14px;
  flex: none;
  margin: 1px 0 0;
  border: 1px solid var(--color-border-strong);
  border-radius: 50%;
  background: var(--color-bg-deep);
  cursor: pointer;
  position: relative;
}
.c-radio:checked { border-color: var(--color-highlight); }
.c-radio:checked::after {
  content: ""; position: absolute; inset: 3px;
  border-radius: 50%; background: var(--color-highlight);
}
.c-radio:focus-visible {
  outline: 2px solid var(--color-focus-ring); outline-offset: 2px;
}
.c-radio:disabled { opacity: .45; cursor: not-allowed; }
```

`decision-page.js` `optionMarkup` 的 `<input type="radio" ...>` 加 `class="c-radio"`；`shell.css` 删除仅有的 `.decision-compose-option input { margin-top:2px; }`（或让它只做布局，不再替代绘制）。

### 3.3 标签/ARIA

- 每个 radio 仍包在 `<label class="decision-compose-option">` 内，点击文字可选。
- `<fieldset><legend>` 用可访问标题（视觉可 `.sr-only`）；每个 option description 通过 `<small>` 或 `aria-describedby` 关联。
- 推荐标签用文字 `推荐`，`aria-label` 包含“推荐”也可以；不要只靠颜色。
- 焦点环必须在 radio 上可见；不要在 label 上 `outline:none`。

---

## 4. 重复选项：唯一方案

### 4.1 根因

- `decision-page.js` `mountDecisionPage` 调用：
  `renderDecisionDetail(decision, { actions: false })`。
- `decisions-view.js` `renderDecisionDetail` 在 `options.length > 0` 时**无条件**输出：
  `<div class="decision-options"><strong>选项</strong><ul>...`
- `composerMarkup` 又输出 `<fieldset class="decision-composer-options">...`。
- 于是 pending 页同时有“详情只读选项”和“composer 可交互选项”。不是 CSS 重复，是 DOM 双份。

### 4.2 规则

**有 composer 时，详情不渲染 options；唯一 option surface 是 composer。**

- `renderDecisionDetail(decision, { actions = true, showOptions = true } = {})`：
  - `showOptions && options.length > 0` 才渲染 `.decision-options`。
- pending（有 composer）：`renderDecisionDetail(decision, { actions:false, showOptions:false })`。
- resolved/expired/cancelled（无 composer）：`renderDecisionDetail(decision, { actions:false, showOptions:true })`，只读历史仍能看到选项 label/后果。
- 不得用 CSS `display:none` 隐藏 `.decision-options` 来“看起来不重复”；DOM 必须只有一个选项 surface，否则测试/批注/屏幕阅读器仍双份。
- 若未来 composer 不显示 options（纯文本决策），`showOptions` 仍按“是否有 composer”决定；不要按 kind 猜。

### 4.3 验收 DOM

pending DecisionPage：
- `.decision-options` 数量 = 0；
- `.decision-composer-options` 数量 = 1；
- 只有 composer 内 radio / textarea / 提交。

已决 DecisionPage：
- `.decision-options` 数量 = 1（只读）；
- `.decision-composer-options` 数量 = 0；
- 无提交按钮。

---

## 5. Composer 唯一 radio group（批注 4 + task-189）

### 5.1 交互图（自由填写与 textarea 一体化）

```text
DecisionPage pending
┌ 选项（一个 fieldset / 一个 radio name）─────────────────────────┐
│ ┌ card A ───────────────────────────────────────────────────┐ │
│ │ ( ) A · 推荐                                               │ │
│ │     描述 / 后果                                            │ │
│ └───────────────────────────────────────────────────────────┘ │
│ ┌ card B ───────────────────────────────────────────────────┐ │
│ │ ( ) B                                                     │ │
│ └───────────────────────────────────────────────────────────┘ │
│ ┌ card 自由填写（未选中：收起）─────────────────────────────┐ │
│ │ ( ) 自由填写（拒绝 / 要求修改 / 部分接受 / 补充条件）      │ │
│ │     选中后在此卡片内展开输入…                              │ │
│ └───────────────────────────────────────────────────────────┘ │
│ 映射提示：A/B/C → choose/approve；自由填写+文本 → request_changes │
│ [ 提交 ]  ← 未选/自由填写空文本 disabled                     │
└─────────────────────────────────────────────────────────────┘
```

选中“自由填写”时，**同一个 card 内部展开**：

```text
┌ card 自由填写（选中：展开）───────────────────────────────────┐
│ ( ) 自由填写（拒绝 / 要求修改 / 部分接受 / 补充条件）          │
│ ┌ textarea（方角，直接嵌在 card 内；autofocus）─────────────┐ │
│ │ 例：拒绝 B；A 可接受，但需要补充一致性检查与回滚说明。      │ │
│ └───────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────┘
```

- 不是“选项区 + 下方独立 c-field”；textarea 是自由填写 card 的内容。
- A/B/C 选中时自由填写 card 收起，**textarea 不存在**（不是仅视觉隐藏/disabled）。
- 未选：所有 card 默认收起；textarea 不存在；提交 disabled。
- 自由填写选中：card 展开；textarea 自动 focus；空文本提交 disabled；非空 request_changes(note)。
- 卡片选中态：琥珀边框 + 极浅琥珀背景；内部自绘 radio；卡片 header 可点击选择。
- textarea 方角（`--radius-square:0`），token 背景/描边/focus；不得浏览器 UA 白底/圆角。
- 唯一提交按钮；A/B/C → choose/approve **不发送 note**；自由填写 → request_changes(note)；从不发送 reject。

### 5.2 状态机

| 当前状态 | 切到 A/B/C | 切到自由填写 |
|---|---|---|
| 未选 | 该 card 选中；自由填写 card 收起；textarea 不存在；提交 enabled | 自由填写 card 选中+展开；textarea 插入+focus；空文本 disabled，非空 enabled |
| A/B/C | 切换选中 card；自由填写 card 收起；textarea 不存在；提交 enabled | 自由填写 card 展开；原草稿可恢复；textarea focus；空文本 disabled |
| 自由填写 | 自由填写 card 收起；textarea 移除；A/B/C card 选中；提交 enabled | 保持展开；空文本 disabled；非空 enabled |

- 单选保证只能选一个；自由填写是同一 radio group 的选项，不是第二个独立控件。
- A/B/C 时 textarea 从 DOM 移除（或至少 disabled + 不渲染）；**不发送 note**。
- 自由填写时 textarea 必填；空文本不能提交。
- 卡片选中/展开是两个视觉信号：选中=radio；展开=textarea 可见；自由填写同时拥有两者。
- 草稿策略：切走时保留内存草稿（不发送）；切回自由填写可恢复；不写入 DecisionRecord。

### 5.3 映射（覆盖旧 task-179 的 option+note）

| 选择 | kind=choose | kind=approve/confirm/escalate |
|---|---|---|
| A/B/C（选中） | `{ action:'choose', optionId }`；**无 note** | `{ action:'approve' }`；**无 optionId、无 note** |
| 自由填写 + 文本非空 | `{ action:'request_changes', note:文本 }` | `{ action:'request_changes', note:文本 }` |
| 自由填写 + 文本空 | disabled | disabled |
| 未选 | disabled | disabled |

- **不再允许“选中 A + note”**；旧 `composerMapping(decision, 'A', 'some note')` 必须返回 choose 且不带 note。
- 文本中的“拒绝”仍是 request_changes + note，不发送 reject。
- `approve` kind 的“批准”选项与“自由填写”同一 radio group；批准选中时自由填写 card 收起。
- 纯自由文本不能“批准”任何东西；不能伪造 approve。

### 5.4 代码修改点

- `decision-page.js` `optionMarkup`：
  - A/B/C 每个是 `<label class="decision-compose-option">`（card），radio 同 name。
  - 最后一个自由填写 card：`<div class="decision-compose-option decision-compose-freeform" data-decision-freeform-card role="group" aria-expanded="false">`，header 内 radio `value="__freeform__"`；**仅选中时**在 card 内插入 `<div class="decision-compose-freeform-body"><textarea ...></textarea></div>`；未选中只显示一行 hint。
  - textarea 直接作为 card 子节点；不要放在 fieldset 外的独立 `<label class="c-field">`。
- `composerMarkup`：
  - 移除下方独立 `.decision-compose-note`/textarea。
  - 自由填写选中时渲染 textarea（`class="c-textarea decision-compose-textarea"`、`autofocus`、`required`、`aria-describedby` mapping/error）。
  - `aria-expanded` 同步 true/false；radio 可用 `aria-controls` 指向 textarea id。
- JS 状态：
  - 选择 A/B/C：移除/隐藏 freeform body，清空 draft 发送值，submit enabled；
  - 选择自由填写：插入 textarea、`requestAnimationFrame(() => textarea.focus())`、空文本 submit disabled；
  - 切走：保留 draft 到 state（不发送），移除 textarea；切回恢复；
  - input 只更新 mapping/submit disabled，不整页重渲染。
- CSS（`shell.css`）：
  - `.decision-compose-option` 改为 card 容器（选中 border/highlight 背景）；
  - `.decision-compose-freeform` 展开态 `background/border`；
  - `.decision-compose-freeform-body` margin-left 22（radio 对齐），textarea 100% 方角；
  - `.decision-compose-freeform-hint` 一行省略；未选中不占大块。
- `composerMapping` 规则不变（§5.3）。
- 测试：
  - A/B/C -> `.decision-compose-freeform-body` 不存在；submit enabled；payload 无 note。
  - 自由填写 -> body 存在、textarea `autofocus`、空文本 disabled、非空 request_changes。
  - 未选 -> 无 body、submit disabled；radio 同 name；卡片 checked 边框。
  - aria-expanded/focus/键盘：Space 选择；Tab 从 radio 到 textarea（仅展开时）；文本输入不改变选择。

### 5.5 截图对照

- `after-choice.png`：A 选中；A card 边框；自由填写 card 收起，**无 textarea**；提交 enabled。
- `after-freeform.png`：自由填写 card 展开；textarea 嵌在 card 内（方角、focus 环）；A/B/C card 收起；
- `after-none.png`：未选；所有 card 收起；无 textarea；提交 disabled。
- `actual-before.png`：用户批注现场（独立下方 textarea/原生 radio），保留 open。

---

## 6. 工作区筛选（批注 5）

### 6.1 事实边界

- 当前 `DecisionRecord` **没有 `workspaceId`**；P0 decisions 数据源 = **当前 daemon workspace**，不合并跨工作区（见 `docs/architecture/multi-workspace.md`）。
- 因此 P0 **不能**按记录分配/显示不同 workspace，也不能 mock 多工作区值。
- 数据来源：控制面枚举 workspace root、读各自 `.chorus/decisions.jsonl` 并按 `(workspaceId,id)` 包装合并（task-185 v2）；每个工作区真实 pending 计数；离线可看不可拍；不合成/不直接写 JSONL。

### 6.2 UI 方案（task-184 修订，覆盖“仅当前”）

左栏在状态筛选**上方**增加**工作区名字横条**（不是第五个状态筛选）：

```text
工作区  [全部 34] [chorus 8 active] [chorus-lab 6 online] [research-lab 4 离线] → 横向滚动
状态    [全部 34] [阻塞 18] [可后置 16] [已决 5]
```

- **不显示**“当前工作区”单项/标签；直接列出**所有已注册/可见工作区名字**；单工作区仍显示该名字一项；“全部”是视图项。
- 横向滚动、不换行；长名省略 + `title`；active 标记 + selected 高亮；离线/不可读名字仍显示；键盘/触摸可到最后一个。
- 工作区与状态是**两轴正交**：切工作区保留状态；切状态保留工作区。
- P0 数据（task-185 v2）：控制面枚举所有已注册 root，读各自 `.chorus/decisions.jsonl`，按 `(workspaceId,id)` 包装合并；**每个工作区真实 pending 计数**；点选筛选该区；全部视图跨区合并。
- 在线工作区可拍；离线可看不可拍（提交禁用 + 原因）；unreadable `—`/无数据；不伪造、不直接写 JSONL。
- 名单不可用降级：只显示已知 root（不标“当前”）+ 错误说明；不编造。
- 详细规范：[`decisions-workspace-strip.md`](decisions-workspace-strip.md)（数据流、滚动条、aria、离线、验收）。

### 6.3 代码修改点（供 dev）

- 控制面/Electron main：workspace root registry；枚举读 `workspace.json` + `decisions.jsonl`；包装/合并 `(workspaceId,id)`；在线探测；resolve IPC 路由到所属 daemon；不写 journal。
- `shell/decisions/decisions-sidebar.js`：`FILTERS` 保持状态维度；新增 `renderWorkspaceStrip()` 在状态筛选上方；全部+workspace；真实 counts；selected/active；offline/unreadable；`aria-pressed`/roving；点击筛选；点击 workspace 只换数据源。
- `shell/shell.css`：`.sidebar-decision-workspaces` / `.decision-workspace*`；`flex-wrap:nowrap`、横向滚动条 10px（与全局一致）、长名 ellipsis、active/online/offline/unreadable/selected。
- `shell/decisions/decision-page.js`：提交携带 workspaceId；离线/不可读禁用提交；resolve 只发控制面 IPC；不直接读写 JSONL。
- 测试：包含所有名单项；计数真实；8+ 项溢出；无“当前工作区”文案/伪项；离线可看不拍；unreadable `—`；两轴正交；resolve 路由/409/410；不新增 `workspaceId` 到 record。

---

## 7. 修改文件/函数清单（给 dev）

| 文件/函数 | 修改 |
|---|---|
| `shell/decisions/decision-page.js` `composerMarkup` | 移除下方独立 textarea；自由填写 card 内嵌 textarea；`class="c-textarea decision-compose-textarea"`；aria-describedby |
| 同上 `optionMarkup` | A/B/C card；自由填写 card 同一 radio group；选中时才插入 card 内 textarea；`aria-expanded` |
| 同上 `composerMapping` | 自由填写→request_changes；A/B/C→choose/approve **不带 note**；未选/空文本→null |
| 同上 `mountDecisionPage` render | pending 调 `renderDecisionDetail(decision,{actions:false, showOptions:false})`；resolved 传 `showOptions:true` |
| 同上 change/input | 非 freeform 移除 textarea；freeform 插入/focus/required；不整页重渲染 |
| `decisions-view.js` `renderDecisionDetail` | 新增 `showOptions=true` 参数；条件渲染 `.decision-options` |
| `ui/tokens.css` | 增 `--radius-square:0px` |
| `ui/controls.css` `.c-textarea` | token 背景/描边/方角/focus/disabled/invalid/placeholder |
| `ui/controls.css` | 新增 `.c-radio` 全套状态 |
| `shell/shell.css` `.decision-compose-*` | 删除裸 radio/text area 的 UA 依赖；保留布局；checked card 边框；推荐文本 |
| `shell/decisions/decisions-sidebar.js` | 工作区第二维横向名字条（全部名单；真实计数；离线可看不可拍） |
| `tests/unit/task178-decisions.test.ts` | 更新 composerMapping 断言；加 pending `.decision-options` 0 / `.decision-composer-options` 1；radio 同一 name；freeform 状态 |
| 新增/更新测试 | textarea `class`/computed style 断言；radio `appearance:none`/checked 样式；freeform 禁用/必填；无 option+note |

---

## 8. Dev 验收点（截图/DOM/CSS）

**DOM**
- pending：`.decision-options` 0；`.decision-composer-options` 1；`[name^="decision-option-"]` 数量 = options + 1（freeform）；提交默认 disabled。
- 选中 A/B/C：textarea `disabled`；提交 enabled；payload 无 note、无 freeform。
- 选中自由填写：textarea enabled + focused + required；空文本提交 disabled；非空 request_changes(note)。
- 未选：所有 card 收起；textarea 不存在；提交 disabled。
- 已决：`.decision-options` 1；无 composer；无提交。

**Computed style**
- textarea：`border-radius: 0px`；`background-color` = `--color-bg-deep`；border 1px；focus 时 border highlight + outline 2px。
- radio：`appearance: none`；14×14；checked 时 `border-color` highlight，`::after` 琥珀 dot；focus-visible 有 outline；disabled opacity。
- 无原生白底/系统蓝点；无 UA 圆角 textarea。

**视觉**
- 1280×900 截图：唯一选项区域、方形深色 textarea、自绘琥珀 radio；与 `after-choice.png`/`after-freeform.png` 一致。
- 已决只读页选项仍在、无 composer。

**回归**
- `composerMapping` 旧 option+note 用例必须改；`request_changes`/`reject` 语义不变。
- 其他 `.c-textarea` 页面（Sessions/lead composer）截图不回归；若全局方角影响不可接受，改用 `.c-textarea--square` 明确 opt-in，并在此文档记录例外。
- 工作区条：显示所有工作区名字（不显示“当前工作区”单项）+ 真实 pending 计数；点选筛选；在线可拍、离线可看不可拍；unreadable `—`；不伪造/不直接写 JSONL。

**未解决批注**
- `ann-mwqh3gln-1609e592`（textarea）、`ann-mwqh4cmn-1b8ca8e2`（radio）、`ann-mwqh5bos-332a3605`（重复 options）、`ann-mwqh93j3-e4e7f71b`（freeform 单选）、`ann-mwqhb1ff-4ceb403c`（workspace 筛选）、`ann-mwqk9i1w-abf0b28a`（freeform 与文本一体化）**保持 unresolved**；本设计不关闭、不回复。








