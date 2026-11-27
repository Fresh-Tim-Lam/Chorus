# REV-T-0062 dev-reviewer

```yaml
reviewer: "dev-reviewer"
task: "T-0062"
verdict: approve
risk: R1  # 交互/视觉/可及性改动，非打包、发版、schema 强推
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
reasons:
  - "D-259/D-260 六项检查全部逐条核对通过，改动为革命式替换、无 shim。"
  - "语义容器、状态/焦点/能力派发与 10-window/rAF 等不变量未被触碰（提交仅 4 文件、3 处产品代码行变更）。"
  - "测试新增断言非空转，四项冻结预算实测达标；证据明确把 L5/L6 留给 Lead/用户。"
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/accordion-region-and-badge-d259-d260.md"
  - "todo/decisions.md (D-259 / D-260)"
  - "src/desktop/renderer/shell/content/popover/tools/accordion.js"
  - "src/desktop/renderer/shell/shell.css"
  - "tests/unit/t0031-agent-tools-ui.test.ts"
```

## 审阅范围（全程只读）

- 提交 `3f0d9ad`（`fix(ui): T-0062 accordion 去独立栏视觉 + 数字角标 (D-259/D-260)`，`Decision:`/`Why:`/`Verification:` 齐备）。
- 当前 HEAD `736fd6e` 是 `3f0d9ad` 的直接后继；`git diff 3f0d9ad HEAD` 对相关 4 个文件为空，工作树中这些文件无未提交改动，故"当前文件"即提交状态。
- 证据 `accordion-region-and-badge-d259-d260.md`、决策 `todo/decisions.md` D-259/D-260、当前 `accordion.js` / `shell.css` / `tests/unit/t0031-agent-tools-ui.test.ts`。
- 按盲评纪律未读取其他 reviewer 的 verdict。

## 六项检查逐条结论

### (1) region 视觉分离完全移除，语义容器保留 — PASS

- `shell.css:949`：`.agent-tool-region { margin: 0; padding: 0; border: 0; }`。旧的 `margin: 6px 0 8px; padding: 6px 0 0 12px; border-left: 2px solid` 被**整条替换**，无 `background`、无 `border-left`、无 `padding-left`、无独立 margin。全仓 `src` 仅此一处 `.agent-tool-region` 样式规则，无第二处覆盖。
- `.agent-tool-region[hidden] { display: none; }` 保留；`accordion.js:58` 的 `<div id=... class="agent-tool-region" data-tool-region=... role="group" aria-label="… 的内部工具" hidden>` 语义容器原样保留，继续服务 `aria-controls` / `hidden` / 焦点归还（`toggleGroup` 用 `region.contains?.(active)` 归还焦点）。展开细项与顶层按钮同左对齐、同 `agent-tool-item` 节奏。

### (2) badge 纯数字、aria-label 保全文案、绝对角标 + 相对按钮、旧胶囊清除 — PASS

- `accordion.js:57`：可见文本 `${count} 项` → `${count}`（实测 `>2</span>`）；`aria-label="${name}，${count} 项"` 原样保留（测试断言 `aria-label="evidence，2 项"` 仍在）；`aria-hidden="true"` 保留，不污染可及树。
- `shell.css:949`：`.agent-tool-badge` 改为 `position:absolute; top:-6px; right:-6px; min-width:16px; height:16px; padding:0 4px; border-radius:var(--radius-pill); line-height:16px; text-align:center`；旧 `margin-left:6px` / `padding:0 6px` 文本胶囊布局删除。
- `shell.css:950`：`.agent-tool-item` 增 `position:relative` 作为角标定位上下文（group button 亦带该类，角标挂靠成立）。
- 旧断言核查：父版本 `3f0d9ad^` 的 t0031 **没有**可见 badge 文本胶囊断言（只有 aria-label 计数断言），因此没有陈旧断言需要删除；全 `tests/` 目录 grep 仅见本次新增的 5 条 badge 断言，无残留 `>2 项</span>` 之类断言。"旧断言已删除"在无旧断言的前提下成立（无矛盾残留），非缺陷。

### (3) 无 shim — PASS

- `tools/` 目录 grep `shim|compat|legacy|margin-left|2 项` 仅命中 `accordion.js:2` 的声明注释"No two-column carrier, no shim"，无兼容代码。
- `agent-tools-ui.js`（147 行）未修改；`shell.css` 旧 region / badge 规则是替换而非并存；测试仍守卫 `.agent-tool-detail` 等旧 shim 不存在（`:378`）。符合 L13。

### (4) 不变量未变 — PASS

- 提交仅改 4 文件；产品代码仅 `accordion.js` 1 行、`shell.css` 2 行。
- `createAccordionState` / `accordionMarkup` 的 `aria-expanded` / `aria-controls` / `hidden`、`toggleGroup` 的单组展开+焦点归还、`focusSnapshot` / `restoreFocus`、`groupModel` 与 `indexTools`（`capability.js` 未改，仍在 `accordion.js:7` 重导出）、`groupItemsMarkup` 原生按钮路径均未改。
- `toggleGroup` 仍为局部 DOM 更新（`setAttribute` / `region.hidden`），无 `innerHTML`（源码与测试 `:343` 双向守卫）。
- vector 按钮、Q11 视觉、`cvn-win` 10-window manager（`z-index:50`、`width:calc(var(--space-12)*10)`、`data-dragging="true"` → `z-index:60`、`z-index:49`/`cvn-guide` 退役）与 rAF drag 所在 CSS/JS 均不在 diff 内，测试 `:374`–`:379` 守卫原样保留。

### (5) 测试更新非空转、预算冻结 — PASS

- 新增断言均可证伪：`<span class="agent-tool-badge" aria-hidden="true">2</span>`（旧代码输出 `2 项`，会失败）、`not.toMatch(/…>\d+\s*项/)`（旧代码会命中，会失败）、region `margin:0;padding:0;border:0` 正匹配 + `border-left|padding-left|background` 反匹配、badge `position:absolute` 正匹配 + `margin-left` 反匹配。fixture `groupModel` 的 evidence 组 leaf 数为 2，与既有 `aria-label="evidence，2 项"` 断言一致，数值断言非凭空。
- 实测行数：agent-tools-ui.js **147**/182、shell.css **1988**/1989、accordion.js **99**/300、t0031 test **396**/400 —— 四项均与证据/Lead 预算一致，棘轮未放松（测试 `:382`–`:394` 的 ≤182/≤267/≤1989/≤400 及陈旧字面量守卫未改）。

### (6) 证据对 L5/L6 诚实 — PASS

- 证据 `:97` 明确标注"验证（验收 L0–L4，实现者亲跑）"，与 L5/L6 分离；`:110` 明确"未标记 T-0062 / D-259 / D-260 完成；验收 L5（CDP）与 L6（用户点检）由 Lead / 用户执行"。
- 未把 mock/单测冒充真实会话或用户点检，未声称完整验收通过。诚实。

## 门禁（Lead 提供，本评审未重跑）

- `pnpm test` 161 files / 1164 tests passed；`pnpm typecheck` / `pnpm build` / `pnpm check` passed；WARN 25 条为存量 G3/G6/G7、非本次引入。
- 为保持只读审阅范围，本次未独立重跑门禁；上述数值来自派单给定的 Lead gates 且与证据 `:97`–`:105` 逐字一致，无冲突。`gate: pass` 指"证据与给定门禁自洽"，不替代 Lead 亲跑的验收责任。

## 观察（非阻断）

- 角标 `top:-6px; right:-6px` 会超出按钮边界 6px；`.agent-tools` 有 10px/14px 内边距且未见 `overflow:hidden`，常规布局不会裁切。此处属视觉细节，留待 L5(CDP)/L6(用户点检) 实证，不作为评审缺陷。
- 建议 Lead 在 L5 用真实 CDP 确认两件事：展开细项与顶层按钮确为同一左对齐节奏；角标在窄面板/长组名下不遮挡、不溢出。

## 结论

`approve`。六项检查全部满足，改动范围与决策/证据一致，无越界、无 shim、无 vacuous 测试。**本评审不标记 T-0062 / D-259 / D-260 完成**；验收 L5（CDP）与 L6（用户点检）仍由 Lead / 用户执行。
