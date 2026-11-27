# T-0063 / D-261 / D-262：展开细项内联到按钮容器 + 组按钮颜色区分

> **用户指令**：「点击组后插入进来的 tool，是插入到按钮的容器里面，重新排列，而不是换行；组的按钮和 tool 按钮的颜色得有区分。」
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-261、D-262（均已生效，Lead 已留索引，见 commit `662cf00`）。
> **定位**：这是对 T-0062/D-259 的返工。D-259 只去掉了 `.agent-tool-region` 的边框视觉，块级 `<div>` 仍在，展开项仍换行单独成块；本次按 L13 革命式删除该 DOM，不做兼容 shim。

## 返工前错误现状

```text
accordion.js:58
  <div id="agent-tools-region-N" class="agent-tool-region" role="group">
    <button class="agent-tool-item agent-tool-fine">…</button>  ← 块级 div 的子节点
  </div>
shell.css:948  .agent-tool-buttons { margin: 8px 0 0; }        ← 块流、无 flex/wrap
组按钮与 tool 按钮同用 .agent-tool-item（bg-raised / text-primary / color-border），无法视觉区分
```

## D-261 实现：无包装的直接按钮集合

`src/desktop/renderer/shell/content/popover/tools/accordion.js`（99 → **94 行**）：

```text
groupItemsMarkup(group, registry, state, index = 0)
  · 细项 <button> 直接作为 .agent-tool-buttons 的返回值片段；不再返回 <div>
  · 每个细项带稳定 id = agent-tools-region-<组序>-<叶序>
  · 每个细项带 data-tool-region="<组 id>"（仅作被控归属标记，不是 DOM 包装、不是可见元素）
  · 折叠时带 hidden；展开时不带 hidden

accordionMarkup(groups, registry, state)
  · parts = 组按钮 / 顶层 tool 按钮 / 该组细项按钮，全部平铺进同一个 parts 数组
  · 组按钮 aria-expanded="<open>"
  · 组按钮 aria-controls="<该组细项按钮 id 列表>"（IDREF 列表，非包装元素 id）
  · 输出唯一 <div class="agent-tool-buttons" data-testid="agent-tool-buttons">，无 <div id=…>、无 role="group"

toggleGroup(host, state, groupId)
  · 通过 [data-tool-region] 收集被控按钮；逐个设置 node.hidden = !open
  · 折叠前若 activeElement 属于该组被控按钮，先 button.focus() 再隐藏
  · 不 innerHTML、不动被点按钮节点；focusSnapshot/restoreFocus 原样保留（细项带 data-tool-id，仍可恢复）
```

**可访问性设计取舍**：原生 `<button aria-expanded aria-controls>` + 被控按钮 `hidden` 的 disclosure 模式。
`aria-controls` 改为直接枚举被控按钮 id（而非指向已删除的包装 div），`hidden` 精确作用于这些按钮，
使折叠项同时退出布局、可及树和 tab 序列；无视觉包装、无缩进、无新行，也不产生新的 tab stop。焦点在隐藏前归还给组按钮。

`src/desktop/renderer/shell/shell.css`（**1988 行，未增长**）：

```text
948 .agent-tool-buttons { display: flex; flex-wrap: wrap; align-content: flex-start; margin: 8px 0 0; }
949 删除 .agent-tool-region 与 .agent-tool-region[hidden] 两条规则；
    新增 .agent-tool-item[hidden] { display: none; }（确保 flex 项 hidden 生效）
```

所有按钮共享同一 flex/wrap 回流容器，展开只是在同一序列中插入兄弟按钮，不换行、不单独成块。

## D-262 实现：组按钮/tool 按钮可辨颜色（既有 token）

```css
.agent-tool-item.agent-tool-group { border-color: var(--color-highlight); color: var(--color-highlight); }
```

- 基准 `.agent-tool-item` 仍为 `border: 1px solid var(--color-border)` + `color: var(--color-text-primary)`；
- 组按钮额外 `.agent-tool-group`，边框与文字色均改为 `var(--color-highlight)`，两项明显不同；
- 两个 token 均定义于 `src/desktop/renderer/ui/tokens.css`（`--color-highlight: #f2a93b`），**未新增全局 token，无需 Lead R1**；
- 角标仍用 `--state-selected-bg` / `--state-selected-fg`，组按钮底色未变，角标不与其融合；
- 测试机器校验：提取两条 CSS 规则，比对 `background`/`border-color`/`color` 至少一项不同，且两规则不含硬编码颜色、组规则的每个 `var(--token)` 都在 tokens.css 有定义。

## 测试

- `tests/unit/t0063-inline-tools.test.ts`（新建，205 行）：9 项测试证明
  ① 无 `agent-tool-region` 元素 / 容器直接子节点数为 6（1 顶层 + 2 组 + 3 细项）、内部无 `<div>`；
  ② 展开细项紧跟其组按钮、位于下一组之前、不含 `hidden`，其他组细项仍 `hidden`；
  ③ `aria-controls` 精确列出被控按钮 id，每个被控按钮带 `data-testid`/`hidden`；
  ④ `groupItemsMarkup` 单独调用无包装且默认隐藏；
  ⑤ CSS 为 flex/wrap 单容器 + `[hidden]` 逐按钮隐藏，无 region 规则；
  ⑥ toggle 精确切换、折叠前焦点归还、focusSnapshot/restoreFocus 可恢复；
  ⑦ 颜色差异可机器校验且仅用既有 token；
  ⑧ 角标/aria-label/能力派生/vector 按钮/Q11/10-window/rAF 相关视觉与无双栏不变量保留；
  ⑨ 冻结预算在棘轮内。
- `tests/unit/t0031-agent-tools-ui.test.ts`（396 → 399 行）：革命式改写 D-259 的旧 region 断言（删除 `class="agent-tool-region"` / `.agent-tool-region[hidden]` 正向断言），改为隐藏细项按钮 id / `hidden title=` 计数 / 逐按钮 toggle / no-region CSS 断言；原 D-234/D-260/R21.2/窗口与 L12 预算覆盖保留。

## 保留不变量（未触碰）

- `numeric corner badge` + `aria-label="组名，N 项"` 完整计数；accordion 状态、切换行为、组能力派生（`deriveCapabilityCategoryDisplay`）；
- `agent-tools-ui.js` 保持 147 行未修改；`capability.js`、`popover/manager.js`（10-window）、`popover/window-node.js`（rAF 拖拽）、vector 按钮与 Q11 视觉未改动；
- `.cvn-*` 规则未改；无双栏载体、无 `resize: both`、无 innerHTML 局部重绘。

## 冻结预算（实测）

```text
agent-tools-ui.js 147/182  （未改）
shell.css        1988/1989 （未增长，原地替换）
accordion.js       94/300  （由 99 降为 94；并额外自钉 ≤99）
t0031 test        399/400
t0063 test        205/400
```

## 验证（验收 L0–L4，实现者亲跑并贴输出）

```text
pnpm test      : 162 files / 1173 tests passed（0 failed）
pnpm typecheck : exit 0（tsc -p tsconfig.json --noEmit，无错误）
pnpm build     : exit 0（tsc + copy-renderer-contracts）
pnpm check     : exit 0（version/layout/granularity/src-layout/shared-nav/role-contracts 全 OK；
                  25 条 G3/G6/G7 为存量已登记 WARN，非本次引入）
```

## 边界

```text
未标记 T-0063 / D-261 / D-262 完成；验收 L5（CDP 当前阻断）与 L6（用户点检）由 Lead / 用户执行；
D-262 的 L6 点检项：组按钮（琥珀色边框+文字）与细项/顶层 tool 按钮（默认边框+主文字）一眼可辨。
只写 tools/、shell.css、tests/unit、本 evidence 目录；提交信息带 Decision:/Why:。
```
