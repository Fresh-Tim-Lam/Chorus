# content/popover/tools/ — 工具区 accordion 与组级能力派生（D-255 / D-256 / D-261 / D-262）

> 状态：T-0061 / T-0062 / T-0063 实现层。按 D-258 B4/B5 把 accordion 状态/aria/角标/焦点与 renderer-only 能力标签派生拆成两个单一职责模块；本目录是 `content/popover/` 的子目录，父目录直接源码保持 10/10（G3 硬上限）。T-0063 按 D-261 删除块级 `agent-tool-region` 包装，细项按钮作为 `.agent-tool-buttons` 直接子节点同容器回流；按 D-262 用既有 Chorus token 区分组按钮颜色。不标记任务完成；验收 L5/L6 由 Lead 与用户执行。

## 职责

- `capability.js`：唯一能力类别派生函数 `deriveCapabilityCategoryDisplay(tool, registry)` 与纯 id 索引 `indexTools()`；operation→已解析 parent 组 `name`，group→自身 `name`，primitive→`primitive`，未解析→`未记录`；派生值只读、renderer-only；
- `accordion.js`：`createAccordionState()` / `groupModel()` / `groupItemsMarkup()` / `accordionMarkup()` / `toggleGroup()` / `focusSnapshot()` / `restoreFocus()`；单一容器内组按钮、顶层 tool 按钮与插入的细项按钮全部为直接子节点，D-234 叶子角标、`aria-controls` 指向被控细项按钮 id、`hidden` 逐按钮折叠与局部 DOM 更新。

## 边界

- 不访问 `tags.capability`、不对 id 做前缀/后缀截取、不写回 `team/tools.json`、不构成新权威或运行验证声明；
- 不渲染或写入任何 `.agent-tools-columns` / `-left` / `-right` 双栏载体，不保留块级 `agent-tool-region` 包装、隐藏 wrapper、别名属性或双渲染路径（L13）；
- toggle 不使用整体 `innerHTML` 替换；整段重绘只在 `agent-tools-ui.js` 的 `setHostInner` 边界发生，并由 `focusSnapshot` / `restoreFocus` 归还焦点。

## 依赖

- `capability.js`：无 DOM、无副作用，可在 node 单测直接调用；
- `accordion.js` → `../../../../render-utils.js`（`escapeHtml`）+ 本目录 `capability.js`（`indexTools`）；不导入 `markup.js`、不访问 popover 窗口 registry；
- 样式由 `shell.css` 的 `.agent-tool-*` 规则提供；`shell.css` 冻结 1989 行，只许减不许增。

## 设计取舍

- 派生值在 `agent-tools-ui.js` 的两处 `popover.open` 边界（click/hover）预计算，经 `manager.open` → WindowRecord → `popoverMarkup` → `toolDetailMarkup(tool, derived)` 传递；`markup.js` 只读该值，缺省 `未记录`，从而无需给 24 处直接调用注入 registry；
- 角标直接复用 `groupModel().leaves`（D-234 项数口径，id 去重、粗组 `expandsTo` 全计），不另立计数；展开/收起不改变 `Tools.<组数>.<项数>`；
- 组按钮为原生 `<button>`，`aria-expanded` 表示状态，`aria-controls` 列出被控细项按钮的稳定 id（`agent-tools-region-<组序>-<叶序>`）；折叠用 `hidden` 逐按钮移出布局/可及树/tab 序列，无视觉包装；被点按钮节点不变即天然保焦点，焦点在被折叠按钮上时先 `focus()` 组按钮再隐藏；
- D-262：组按钮与细项/顶层 tool 按钮共用 `.agent-tool-item` 基准，组按钮额外 `.agent-tool-group` 用既有 `var(--color-highlight)` 改边框与文字色（相对 `--color-border` / `--color-text-primary`），不新增全局 token；
- D-261：`.agent-tool-buttons` 为 `display:flex; flex-wrap:wrap`，所有按钮共享同一行/换行回流模型，展开不产生新行或独立区块。

## 约束

- 每个模块 ≤300 行、单一职责；`agent-tools-ui.js` 冻结 182 行、`shell.css` 冻结 1989 行（D-258 B5）；`markup.js` 不访问 registry、不读细项能力串；
- 测试必须 pin 182/1989 且不得把 300/1995/1991 当作这些文件的预算字面量；保留 D-234/D-244/D-247/D-248 覆盖；
- 验收 L0–L4 由实现者跑并贴输出；L5（CDP 当前阻断）与 L6（用户点检）未做，本目录不声称验收通过。
