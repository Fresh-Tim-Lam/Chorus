# UI Chrome v1.0：PRI-14 Tooltip / Hover 规则与审计（task-159）

> **状态**：**UI Chrome v1.0 confirmed（2026-11-21，task-159；用户确认 UI chrome/Tooltip v1.0）**；只写 `docs/design/brand/`，不改 src/业务文档、不 commit。
> **关联**：[`frontend-main-state.md`](frontend-main-state.md) §10.6、[`frontend-inventory.md`](frontend-inventory.md)（PRI-14）、[`frontend-system.md`](frontend-system.md)（基础件/组合件/状态）、[`intent-alignment.md`](intent-alignment.md) §6.7（原型≠app 行为）。
> **目标**：拦掉所有原生 `title=` 系统 tooltip 和未走设计系统的 hover 显示，统一采用 **PRI-14 Tooltip** 与既有 hover token/状态；Activity 图标、tab close、truncated text、icon button 全部纳入。

## 1. PRI-14 Tooltip 契约（唯一 tooltip 实现）

| 项 | 规则 |
|---|---|
| 结构 | `.c-tooltip` 容器 + `role="tooltip"` + 唯一 `id`；触发元素 `aria-describedby="<id>"` |
| 触发 | **hover + 键盘 focus** 都显示；Esc 关闭；离开/blur 关闭；不依赖 hover-only |
| 内容 | 只做**补充说明**；触发元素必须有可见图标/文字 + aria-label，**tooltip 不承载唯一信息** |
| 位置 | 默认 top，空间不足翻 bottom/left/right；不遮挡触发元素 |
| 行为 | 无交互内容（不可放按钮/链接）；不改变布局；不延迟到影响可用性 |
| 样式 | 使用设计 token（背景/边框/文字/阴影/圆角/字号）；不使用系统原生样式 |
| 原生 `title` | **禁止**；不得新增，存量必须移除/替换；`title` 不能作为唯一名称/说明 |
| 状态 | `hidden`/`data-state=open`；`aria-hidden` 与显示同步；只允许一个 tooltip 可见 |

**实现反例**：`<button title="刷新">`、`<span title="完整路径">`、hover 才出现的自定义浮层/额外文字/隐藏操作。

## 2. 存量原生 `title=` 审计（src/desktop/renderer，只读盘点）

| 位置/元素 | 当前 `title` 用途 | 处置 |
|---|---|---|
| `index.html` Activity 图标（Workspace/Agent Architecture/数据/模型/Intent Contract） | 图标名称 | 移除 title；保留 aria-label；改用 PRI-14（Activity bar 统一） |
| `files-screen.js` 文件 Explorer 折叠按钮 | 动作名 | 移除 title；aria-label + PRI-14 |
| `files-workbench.js` 后退/前进/刷新 | 动作名/快捷键 | 移除 title；aria-label 含快捷键 + PRI-14 |
| `files-workbench.js` file tab / close | 路径/关闭 | 移除 title；tab 可见文本/路径 + aria-label；PRI-14 仅补充 |
| `sessions-view.js` session 文本/context value | 截断文本完整值 | 移除 title；行内可展开/复制/详情承载完整信息；PRI-14 不承载唯一信息 |
| `shell/agent-list.js` agent row / status dot | role/状态 | 移除 title；可见文字/aria-label；PRI-14 补充 |
| `ui/files-tree.js` file-tree-name | 完整路径 | 移除 title；路径可由 breadcrumb/详情/复制提供；PRI-14 补充 |
| `ui/primitives.js` icon missing title | 图标缺失名 | 移除 title；aria-label/debug 属性；PRI-14 补充 |
| `ui/dev-annotator/feed-view.js` 删除轨迹 | 动作说明 | 移除 title；按钮文字/aria-label + PRI-14 |
| `dev-annotator.js` marker.title（canvas/DOM marker） | 批注摘要 | 移除原生 title；走自定义 tooltip 或可点击详情；不把唯一信息放 hover |
| `ui/sessions` context value | 完整值 | 同上：详情/复制承载，PRI-14 补充 |

> 迁移原则：**可见文字/aria-label 先承载信息，PRI-14 只补充**；删除 title 不得让用户失去唯一信息。审计范围含 `src/desktop/renderer` 与后续原型。

## 3. Hover 允许 / 禁止清单

### 3.1 允许（必须是设计系统状态/token）

| 元素 | 允许的 hover 变化 |
|---|---|
| PRI-01 Button / PRI-03 IconButton | 背景/边框/文字色变化；focus-visible 同步；不位移 |
| PRI-06 Tabs / 列表行 / 树行 / agent row | 背景/边框高亮；cursor pointer；选中态独立存在，不靠 hover 表达 |
| PRI-09 Card / Decision card | 边框/背景微调；不改变布局/尺寸 |
| PRI-14 Tooltip 触发 | 显示补充 tooltip；focus 同步 |
| Resizer / scrollbar | 命中区/颜色提升；不改变布局；键盘替代存在 |
| 架构节点/popover action | 背景/边框变化；动作可见标签；不 hover-only |

### 3.2 禁止

- 原生 `title=` 系统 tooltip（任何元素）。
- hover 才出现**唯一信息/完整值/操作**；用户无法通过 focus/click/详情获得。
- hover 才出现按钮、菜单、popover、额外卡片或隐藏操作。
- hover 造成布局位移/尺寸变化/周围元素重排；hover 缩放/发光/3D/渐变（品牌禁止项）。
- 未走设计 token 的临时 hover 样式、内联颜色/动画、继承不到设计系统就放任默认。
- 用 hover 表达状态/选中/错误（必须同时有文字/图标/aria，且状态常驻）。
- hover-only tooltip 不响应键盘 focus；tooltip 承载按钮/链接/可交互内容。
- 对非交互文本做可点击 hover；cursor pointer 用在不可点击元素。

## 4. 验收/检查

1. 全量 `title=` 扫描：本 UI chrome v1.0 范围内为 0；存量迁移有清单、无信息丢失。
2. PRI-14：hover + focus 都显示；Esc 关闭；`role=tooltip`/`aria-describedby`；无唯一信息。
3. Hover：仅 token/状态；无布局位移、无 hover-only 内容/动作；键盘可达等价。
4. Activity bar 展缩按钮：`aria-expanded`/aria-label/PRI-14；折叠时点击 Activity 自动展开并切 owner（task-193 覆盖“保持折叠”）；Contract/IC 左栏适用；窄窗 forced。
5. 原型 README 列“与 app 已知差异/未实现”；不得以原型行为代替 app 行为验收（intent-alignment §6.7）。

## 5. 变更记录

| 版本 | 日期 | 变更 | 作者 |
|---|---|---|---|
| v1.0 | 2026-11-21 | task-159：PRI-14 唯一 tooltip、原生 title 审计、hover 允许/禁止清单、Activity chrome 要求 | design-lead |

