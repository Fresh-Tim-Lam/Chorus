# REV-T-0063 dev-reviewer

```yaml
reviewer: "dev-reviewer"
task: "T-0063"
verdict: approve
risk: R1  # 交互/视觉/可及性改动，非打包、发版、schema 强推；未新增全局 token，无需 R1 门禁批
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
reasons:
  - "D-261/D-262 六项检查逐条核对通过；提交 af41693 为革命式替换、无 shim、无兼容层。"
  - "agent-tool-region 块级 div 完全删除，细项为 .agent-tool-buttons 直接子节点并在同一 flex/wrap 容器回流；aria-controls 精确枚举细项 id、hidden 逐按钮、折叠前焦点归还组按钮。"
  - "组/工具按钮颜色差异用既有 --color-highlight 与 --color-border/--color-text-primary，机器可校验；tokens.css 未改，无 R1 走私。"
  - "角标/aria-label/状态/焦点快照/能力派生/vector/Q11/10-window/rAF 均不在 diff 内，回归面为零。"
  - "旧 t0031 region 断言革命式重写，t0063 九项测试均可证伪；四项预算实测达标。"
  - "证据把 L5（CDP 阻断）与 L6（用户点检）明确留给 Lead/用户，未冒充验收通过。"
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0063-inline-tools.md"
  - "todo/decisions.md (D-261 / D-262)"
  - "src/desktop/renderer/shell/content/popover/tools/accordion.js"
  - "src/desktop/renderer/shell/shell.css"
  - "src/desktop/renderer/shell/content/agent-tools-ui.js"
  - "tests/unit/t0063-inline-tools.test.ts"
  - "tests/unit/t0031-agent-tools-ui.test.ts"
```

## 审阅范围（全程只读）

- 提交 `af41693`（`fix(ui): inline expanded tools into button container and tint group buttons (T-0063)`），`Decision:` / `Why:` 齐备（L10 索引合规）。
- 当前 HEAD `0a0a48c` 是其直接后继；`git diff af41693 HEAD` 对本次涉及的 6 个文件为空，工作树对相关文件无未提交改动，故"当前文件"即提交状态。
- 证据 `t0063-inline-tools.md` / `tools-inline-d261-d262.md`，决策 `todo/decisions.md` D-261 / D-262，当前 `accordion.js`、`shell.css`、`agent-tools-ui.js`、`tests/unit/t0063-inline-tools.test.ts`、`tests/unit/t0031-agent-tools-ui.test.ts`、既有 `l5-cdp-probe-blocked.md` 与 `t0062-review-gate.json`。
- 按盲评纪律未读取其他 reviewer 的本轮 verdict。

## 六项检查逐条结论

### (1) agent-tool-region 块级 div 完全移除、细项直接子节点回流 — PASS

- `accordion.js` diff：删除 `+ '<div id="${controls}" class="agent-tool-region" data-tool-region="${id}" role="group" …>' + groupItemsMarkup(...)`；`accordionMarkup` 现返回唯一 `<div class="agent-tool-buttons" data-testid="agent-tool-buttons">${parts.join('')}</div>`（`:58`），细项 `<button>` 直接由 `groupItemsMarkup` 平铺进 `parts`（`:45–57`）。源码中 `<div` 仅此一处。
- `groupItemsMarkup`（`:33–41`）只返回 `<button>` 串联，无 `<div>`、无 `role="group"`；`data-tool-region` 只是被控归属标记（`aria-controls`/`hidden` 用），非 DOM 包装、非可见元素。
- `shell.css:948` 改为 `display:flex; flex-wrap:wrap; align-content:flex-start`；`:949` 删除 `.agent-tool-region` 与 `.agent-tool-region[hidden]` 两条规则，新增 `.agent-tool-item[hidden]{display:none}`。细项与组按钮、顶层 tool 按钮共用 `.agent-tool-item` 基准，同一序列回流，无新行/缩进/独立区块。全仓 `src` 无 `.agent-tool-region` 样式残留（grep 仅命中测试中的"不应存在"断言）。
- 保留的 `agent-tools-region-<组序>-<叶序>` 只是稳定 id 文本（复数 `tools`），用于 `aria-controls` IDREF，不是旧块级 DOM；测试以 `not.toContain('<div id="agent-tools-region')` 守卫，语义正确。

### (2) aria-controls / hidden / 焦点归还 — PASS

- `accordion.js:51`：`controls = group.leaves.map((_, leaf) => fineId(index, leaf)).join(' ')`；`:55` 输出 `aria-controls="${controls}"`，与 `groupItemsMarkup` 的 `id="${fineId(index, leaf)}"`（`:39`）逐一对应（同一 index/leaf 索引）。空 leaves 时 `ariaControls = ''`，不输出空属性。
- 折叠态细项带 `hidden`（`:39` 的 `${open ? '' : ' hidden'}`）；`hidden` 精确作用于被控按钮而非任何容器，配合 CSS `[hidden]{display:none}` 同时退出布局、可及树、tab 序列。
- `toggleGroup`（`:61–76`）：先捕获 `active`，对每组 `if (!open && active === node) button.focus?.();` 在 `node.hidden = !open` **之前**执行，焦点归还组按钮后才隐藏；切换组与同组再点均正确（测试 `:132–152` / t0031 `:307–321` 双向验证）。
- `focusSnapshot`/`restoreFocus` 函数体未变（仅删空行），细项仍带 `data-tool-id`，整段重绘后可恢复；`agent-tools-ui.js:50` 传入新建 `createAccordionState()`，初始全折叠与 `expanded` 重置一致，无新增失焦路径。

### (3) 组/工具按钮颜色区分用既有 token、机器可校验、无 R1 走私 — PASS

- `shell.css:949` 新增 `.agent-tool-item.agent-tool-group { border-color: var(--color-highlight); color: var(--color-highlight); }`；基准 `.agent-tool-item`（`:950`）仍为 `border: 1px solid var(--color-border)` + `color: var(--color-text-primary)`。选择器特异性 0-2-0 高于基准 0-1-0，虽书写在前仍生效；边框色与文字色两项都可辨。
- `tokens.css:12/14/19` 已有 `--color-border` / `--color-text-primary` / `--color-highlight: #f2a93b`；diff 不含 `tokens.css`，未新增全局 token，无需 Lead R1（与 D-262 约束一致）。
- `t0063-inline-tools.test.ts:160–177` 机器校验：抽取两条规则，比较 `background`/`border-color`/`color` 至少一项不同；两规则无硬编码 `#hex|rgb|hsl`；组规则每个 `var(--token)` 都在 `tokens.css` 有定义。该断言对"组规则被删"或"写死颜色"均会失败，非空转。

### (4) 保留不变量未触碰 — PASS

- 提交仅 6 文件；产品代码只有 `accordion.js`、`shell.css` 改动，`agent-tools-ui.js`（147 行）、`capability.js`、`popover/manager.js`（10-window）、`popover/window-node.js`（rAF）、`tokens.css` 均不在 diff 内。
- `aria-label="${name}，${count} 项"`、`<span class="agent-tool-badge" aria-hidden="true">${count}</span>`（纯数字角标）原样保留；角标仍用 `--state-selected-bg`/`--state-selected-fg`，组按钮底色未改。
- `createAccordionState`、`groupModel`、`indexTools` 重导出、`deriveCapabilityCategoryDisplay`（经 `agent-tools-ui.js` 两处 popover.open 边界）、`createPopoverController` 单例、`cvn-win` 10 窗 z-index/width、`data-dragging`、Q11 视觉、vector 图标均未被改；`no innerHTML` 在 toggle 路径与测试中双向守卫（t0031 `:348`、t0063 `:102`）。无双栏载体、无 shim、无 `resize: both`。

### (5) 旧 region 断言重写、新测试非 vacuous — PASS

- `t0031` diff 革命式改写而非并存：删除 `aria-controls="agent-tools-region-1"` / `id="agent-tools-region-1"[hidden]` / `class="agent-tool-region"` 计数 / `.agent-tool-region[hidden]{display:none}` 正匹配 / `region.hidden` 断言，改为精确 id 列表、`hidden title=` 计数、`fineOf(id)` 逐按钮 toggle、`not.toContain('agent-tool-region')` 与 `node.hidden = !open`；D-234/D-260/R21.2/窗口与 L12 预算覆盖保留。`tests/unit` grep `agent-tool-region` 仅剩 4 处"不应存在"断言，无陈旧正向断言残留。
- `t0063` 9 项测试逐项可证伪：① 容器直接子节点 6 个、内部 0 个 `<div>`（旧结构会失败）；② 细项紧跟组按钮且位于下一组前、hidden 精确；③ `aria-controls` 精确列表；④ `groupItemsMarkup` 无包装默认隐藏；⑤ CSS flex/wrap + `[hidden]` + 无 region 规则 + 源码仅 1 个 `<div>`；⑥ 切换/focus 归还/snapshot-restore；⑦ 颜色差异与 token 归属；⑧ 不变量守卫；⑨ 棘轮检查。fixture 由 `buildToolsView` 真实派生（1 顶层 + 2 组 + 3 细项），数值断言非凭空。
- 实测行数：accordion.js **94**/300、shell.css **1988**/1989、agent-tools-ui.js **147**/182、t0031 **399**/400、t0063 **205**/400 —— 与证据/Lead 预算逐字一致，棘轮未放松。

### (6) 证据对 L5/L6 诚实 — PASS

- 证据 `:97` 标题为"验证（验收 L0–L4，实现者亲跑并贴输出）"，`:100–105` 列 test/typecheck/build/check；`:110` 明确"未标记 T-0063 / D-261 / D-262 完成；验收 L5（CDP 当前阻断）与 L6（用户点检）由 Lead / 用户执行"，`:111` 给出 D-262 的 L6 点检项。
- 与既有 `l5-cdp-probe-blocked.md`（无 CDP 目标，L5 未执行、不是通过）及 `t0062-review-gate.json` 的 outstanding 项一致。未把单测/静态评审冒充真实会话或用户点检。

## 门禁（Lead 提供，本评审未重跑）

- `pnpm test` 162 files / 1173 tests passed；`pnpm typecheck` / `pnpm build` / `pnpm check` pass；WARN 25 条为存量、非本次引入。以上与证据 `:97–105` 自洽，无冲突；为保持只读审阅范围未独立重跑。`gate: pass` 仅指证据与给定门禁自洽，不替代 Lead 亲跑与验收阶梯责任。

## 观察（非阻断）

- 证据 `:78` 对新增测试 ⑧ 的描述写作"角标/aria-label/能力派生/vector 按钮/Q11/10-window/rAF 相关视觉…保留"，但 `t0063` 的该用例（`:181–197`）实际只断言前三项与 `cvn-win`/`cvn-icon`/`cvn-resize`、无双栏；vector/Q11/10-window/rAF 由 `t0056`/`t0041`/`t0052`/`t0044` 等既有测试与 diff 范围外的零改动保证。属证据表述偏宽，不影响结论，建议后续证据措辞收紧。
- id `agent-tools-region-<组序>-<叶序>` 按组内序号生成，跨面板/多 agent 面板并存时不同面板可能产生同名 id，令 `aria-controls` IDREF 歧义。该风险由 T-0062 的 L6 follow-up「cross-panel aria-controls id uniqueness」继承而来（旧 `agent-tools-region-<组序>` 同样如此），非本次引入；建议 Lead 在 L5/L6 真机确认是否需要面板级前缀。
- D-262 的视觉区分最终以渲染色觉为准（琥珀色边框/文字 vs 默认边框/主文字）；机器校验只能证明 token 与规则不同，不能替代 L6 人眼点检。

## 结论

`approve`。六项检查全部满足，改动范围与 D-261/D-262 决策及证据一致，无越界、无 shim、无 vacuous 测试。**本评审不标记 T-0063 / D-261 / D-262 完成**；验收 L5（CDP 阻断）与 L6（用户点检）仍由 Lead / 用户执行；D-262 的 L6 点检须确认组按钮与 tool 按钮颜色一眼可辨。
