---
reviewer: "design-lead"
task: "T-0063 — design-lead review of commit af41693 (fix(ui): inline expanded tools into button container and tint group buttons / D-261 / D-262). This verdict file is the sole write."
review_task: "Read-only design-compliance review of af41693 against the exact user instruction (expanded tool buttons inserted directly into the button container and reflowed with group buttons, not a new line/block; group and tool buttons visibly distinct using existing tokens), D-261/D-262 in todo/decisions.md, evidence AGENT-UI-ANNOTATIONS-001/t0063-inline-tools.md and its originating record tools-inline-d261-d262.md, and the prior T-0062 design verdict (REV-T-0062-design-lead.md). Verify aria/focus, numeric badge, capability derivation, vector/Q11/10-window/rAF invariants, no compatibility shim (L13), frozen budgets and evidence honesty."
risk: "R1 (design authority + a11y + L13 semantics + frozen L12 budget)"
verdict: "approve   # implementation-layer design compliance of af41693 only; NOT acceptance, NOT gate, NOT task/decision/annotation closure, NOT 验收 L5/L6"
checklist:
  user_instruction_D261_direct_container_insertion: pass
  user_instruction_D261_no_new_line_or_block_wrapper: pass
  user_instruction_D262_group_vs_tool_distinct_color_existing_tokens: pass
  aria_expanded_controls_idref_list_hidden_per_button: pass
  focus_return_before_collapse_and_focusSnapshot_restoreFocus: pass
  numeric_corner_badge_and_aria_label_full_count_preserved: pass
  capability_derivation_group_level_preserved: pass
  vector_Q11_10window_rAF_no_two_column_preserved: pass
  no_compatibility_shim_l13: pass
  frozen_budgets_g3_ratchet: pass
  tests_rewritten_in_place_with_real_assertions: pass
  evidence_honesty_and_no_closure: pass
non_blocking:
  - "N1（低，L6）：`.agent-tool-buttons` 用 `display:flex; flex-wrap:wrap`。展开本身不再强制新行/独立区块（细项是同容器直接兄弟，按 DOM 顺序与组按钮回流），但窄宽度下仍会自然换行——这正是『重新排列』的回流语义，不是旧块级 div 的强制换行。需在 1264px 原始批注视口下由用户点检确认『不换行』的观感符合预期。"
  - "N2（低，L6）：D-262 的组/细项色差依赖 `--color-highlight`（#f2a93b）边框+文字；Windows forced-colors 下系统调色板可能压平该色差。承接 T-0062 D2 的同类提醒，建议把高对比模式一眼可辨并入 D-262 的 L6 点检项。"
  - "N3（低，文档跟进，非实现阻塞）：ADR-0027 §S1/S2 与 ADR-0029 R31 仍描述 `aria-controls` 指向 `role=\"group\"` 受控区；D-261 已明确改用『直接按钮集合 IDREF 列表』，`todo/decisions.md:255` 已记『生效』且实现按此执行，故实现层无歧义，但 ADR 文本已陈旧。应由文档 owner（slow-leader/architect）在后续任务中 supersede，不属 T-0063 实现阻塞。"
  - "N4（低，L5，承接前判）：细项 id 为 `agent-tools-region-<容器序>-<叶序>`，序号为容器内局部值；若同页并存多个 tools 面板，可能生成重复 id 使 aria-controls IDREF 解析歧义。此为 T-0061 D1 / T-0062 D3 已记载的延续项，本轮未新增亦未加剧。"
reasons:
  - "Commit boundary：git show --stat af41693 = 6 files +378/-60（evidence t0063 113、tools/README 12、accordion.js 49、shell.css 4、t0031 55、t0063 test 205），message 带 Decision:/Why:（L10）；git show --check exit=0；仅写 tools/、shell.css、tests/unit、evidence/AGENT-UI-ANNOTATIONS-001，任务状态/索引/AOCI/ADR/todo 未改；HEAD=0a0a48c（dispatch T-0063 reviews），af41693 为其父提交。"
  - "原话核验：t0063 evidence:3『点击组后插入进来的 tool，是插入到按钮的容器里面，重新排列，而不是换行；组的按钮和 tool 按钮的颜色得有区分』与 tools-inline-d261-d262.md:3 同源；D-261/D-262 见 todo/decisions.md:255-256（2026-11-27 生效，Lead 索引于 662cf00）。这是 T-0062/D-259 的返工：D-259 只删了 `.agent-tool-region` 边框视觉、块级 DOM 仍在，本轮按 L13 删除该 DOM。"
  - "D-261（直接插入＋回流）：accordion.js 新增 fineId()，`groupItemsMarkup(group, registry, state, index=0)` 产出 `<button id=\"agent-tools-region-N-L\" ... data-tool-region=\"<组 id>\"${hidden}>`，无 `<div>`、无 wrapper；`accordionMarkup` 把组按钮/顶层 tool 按钮/细项按钮全部平铺进唯一 `.agent-tool-buttons`，`controls` 改为被控细项 id 的 IDREF 列表，空叶组不输出 aria-controls；旧 `<div id=... class=\"agent-tool-region\" role=\"group\">` 完全删除。t0063:41-69 机器证明无 region 元素、容器直接子节点 6 个（1 顶层+2 组+3 细项）、内部零 div、细项紧跟组按钮且位于下一组之前、展开无 hidden/其他组仍 hidden。"
  - "D-262（颜色区分）：shell.css 新增 `.agent-tool-item.agent-tool-group { border-color: var(--color-highlight); color: var(--color-highlight); }`，相对基准 `.agent-tool-item` 的 `border:1px solid var(--color-border)` + `color:var(--color-text-primary)` 有两项可辨差异。tokens.css:12/14/19 实测 `--color-border: rgba(246,237,225,0.1)`、`--color-text-primary: #f6ede1`、`--color-highlight: #f2a93b`（琥珀），差异明显；组规则特异性 (0,2,0) 高于基准 (0,1,0)，虽在 CSS 中先声明仍正确覆盖；未新增全局 token、无需 R1。t0063:160-177 校验至少一项属性不同、无硬编码颜色、每个 var(--token) 都在 tokens.css 有定义，并锁定 markup 中 2 组/3 细项/1 顶层 class。"
  - "A11y/focus：原生 `<button aria-expanded>` + `aria-controls` IDREF 列表 + 被控按钮 `hidden` 的 disclosure 模式（D-261 明确许可『直接按钮集合或同等无视觉包装方案』）；`toggleGroup` 逐 `[data-tool-group]` 设 aria-expanded、逐 `[data-tool-region]` 设 `node.hidden = !open`，折叠前若 `active === node` 先 `button.focus()`；无 innerHTML、被点按钮节点不变即天然保焦点；`focusSnapshot`/`restoreFocus` 按 `data-tool-id` 恢复（细项保留该属性）。t0063:71-82/105-156 与 t0031:264-345 覆盖切换/折叠/焦点归还/整段重绘恢复。"
  - "角标与不变量：`aria-label=\"${name}，${count} 项\"` 与 `<span class=\"agent-tool-badge\" aria-hidden=\"true\">${count}</span>` 原样未动（纯数值角标＋可及层完整计数）；`capability.js`、`agent-tools-ui.js`、`popover/manager.js`（10-window）、`window-node.js`（rAF）、`ui/icons.js`（vector）、tokens.css、team/tools.json 均不在提交文件集；`.cvn-*` / Q11 / z 带 50/60 / 无 z-index:49 / 无 resize:both / 无双栏载体由 t0063:181-197 与 t0031:374-382 断言保留。"
  - "L13 无 shim：源码 CSS/JS 中 `agent-tool-region` 零命中；残留串仅在 decisions/evidence/测试的负向断言（t0063:45/96、t0031:371）/tools README 的删除说明中；新细项 id 用 `agent-tools-region-*`（含 s）仅为 aria-controls 目标名，不是 DOM 包装或双语义，负向 grep 不会误报。旧 region 规则就地删除、无别名/双渲染路径/旧 reader。"
  - "Budgets（本人实测，含空行）：agent-tools-ui.js 147/182、shell.css 1988/1989、accordion.js 94/300（并自钉 ≤99，t0063:200）、capability.js 36、markup.js 99、t0031 399/400、t0063 205/400；t0031:385-397 保留冻结 pin 并全量 tests/unit 禁旧 300/1995/1991 字面量，无 stale 回退；G3 因 tools/ 子目录不变。"
  - "测试真实性：t0063（205 行，9 项）校验 DOM 结构/顺序/aria/hidden/toggle 焦点/色差 token/预算，非仅补充占位；t0031（396→399）就地革命式改写 D-259 旧 region 正向断言，删除 `class=\"agent-tool-region\"` / `[hidden]` 正向锁定，改为隐藏细项 id / `hidden title=` 计数 / 逐按钮 toggle / no-region CSS，原 D-234/D-260/R21.2/窗口与 L12 覆盖保留；沿用本仓源码文本 pin 的既有评审先例。"
  - "Evidence honesty：t0063:97-105 明示 L0–L4 实现者亲跑（pnpm test 162 files/1173 tests、typecheck/build/check exit 0；check 25 条存量 G3/G6/G7 WARN 非本次引入，未独立复跑）；:110-112 明示未标记 T-0063/D-261/D-262 完成、L5（CDP 阻断）与 L6（用户点检）由 Lead/用户执行、写域受限；T-0063 三条 review dispatch 见 team/dispatch-log.jsonl:1194-1197（lead-spawn: dev-implementer/dev-reviewer/design-lead/visual-designer），无完成/关闭记录。"
evidence_refs:
  - "git show --stat/--format=fuller/--check af41693（6 files +378/-60；Decision/Why 齐备；exit=0）；git diff --name-only af41693^ af41693；git log --oneline -6（HEAD 0a0a48c）"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0063-inline-tools.md:1-16（原话/定位/错误现状）/:18-53（D-261 实现）/:55-65（D-262 实现）/:67-79（测试）/:81-95（保留不变量与预算）/:97-113（验证与边界）"
  - "evidence/AGENT-UI-ANNOTATIONS-001/tools-inline-d261-d262.md:3（用户原话）/:20-40（D-261/D-262 要求）/:42-54（L13 与冻结预算约束）"
  - "todo/decisions.md:255-256（D-261/D-262 生效，用户指令 2026-11-27，Lead 索引 662cf00）"
  - "src/desktop/renderer/shell/content/popover/tools/accordion.js:1-99（fineId/:groupItemsMarkup/:accordionMarkup/:toggleGroup/:focusSnapshot/:restoreFocus）；src/desktop/renderer/shell/shell.css:945-951（tools 段）；src/desktop/renderer/ui/tokens.css:12/14/19（三个 token）"
  - "tests/unit/t0063-inline-tools.test.ts:40-157（D-261 DOM/aria/focus）/:159-177（D-262 色差）/:180-204（不变量与预算）；tests/unit/t0031-agent-tools-ui.test.ts:88-108/:264-345/:368-382/:385-397（就地改写与 pin）"
  - ".chorus/reviews/REV-T-0062-design-lead.md（前判 D1–D4 与边界）；team/dispatch-log.jsonl:1194-1197（T-0063 派发）；docs/design/0027-agent-tools-display.md:203、docs/design/0029-tool-registry.md:650（N3 的 ADR 陈旧点）"
  - "行数机器实测：147/182、1988/1989、accordion 94/300、capability 36、markup 99、t0031 399/400、t0063 205/400；AGENTS.md §0.5 L10/L12/L13 + §4 验收 L0–L6；docs/conventions/review-protocol.md §4–§6"
---

# REV-T-0063 — design-lead verdict

> Scope: read-only design-compliance review of commit `af41693`. Nothing was modified except this verdict file. No task, decision, annotation, gate, or acceptance was marked complete.

> Verdict: **approve** for the implementation-layer design compliance of `af41693`. This approves only that the implementation honors the exact user instruction (D-261/D-262) and preserves the T-0061/T-0062 accordion/a11y/invariant contract under L13. It is **not** acceptance, **not** a gate result, **not** task/decision/annotation closure, and **not** 验收 L5/L6.

## 1. Requested checks

| # | Check | Result | Decisive basis |
|---|---|---|---|
| 1 | D-261 — fine buttons inserted directly into the button container | pass | `groupItemsMarkup` emits bare `<button>` (no `<div>`/wrapper); `accordionMarkup` flattens group/top-level tool/fine buttons into one `.agent-tool-buttons` parts array; t0063:41-54 asserts 6 direct siblings, 0 inner divs |
| 2 | D-261 — reflowed with group buttons, not a new line/block | pass | `.agent-tool-buttons { display:flex; flex-wrap:wrap; align-content:flex-start }`; no `agent-tool-region` element/CSS; fine buttons follow their group button before the next group; natural wrap only on narrow width (N1) |
| 3 | D-262 — group vs tool buttons visibly distinct with existing tokens | pass | `.agent-tool-item.agent-tool-group` sets `--color-highlight` border+text vs base `--color-border`+`--color-text-primary`; all three tokens defined; no new token/R1; t0063:160-177 machine-check |
| 4 | aria-expanded / aria-controls IDREF list / hidden per button | pass | native `<button>` disclosure; `aria-controls` enumerates exact fine ids; `hidden` on those buttons only; empty-leaf groups omit aria-controls; tests :71-82 |
| 5 | Focus return before collapse + focus snapshot/restore | pass | `toggleGroup` focuses group button when `active === node` before `node.hidden = !open`; no innerHTML; `focusSnapshot`/`restoreFocus` by `data-tool-id`; tests :105-156, t0031:302-345 |
| 6 | Numeric corner badge + full aria-label count | pass | `aria-label="${name}，${count} 项"` + `<span class="agent-tool-badge" aria-hidden="true">${count}</span>` byte-unchanged; t0031:290-292 retained |
| 7 | Capability derivation (group-level) | pass | `capability.js` untouched; `deriveCapabilityCategoryDisplay` still imported/used in `agent-tools-ui.js`; t0063:187 asserts |
| 8 | Vector / Q11 / 10-window / rAF / no two-column | pass | `manager.js`, `window-node.js`, `icons.js`, tokens, team/tools.json not in commit; t0063:181-197 + t0031:374-382 assert cvn/Q11/z-band/no `resize:both`/no columns |
| 9 | No compatibility shim (L13) | pass | region DOM and both CSS rules deleted in place; zero live `agent-tool-region`; no alias/dual path; negative assertions in tests/README describe deletion only |
| 10 | Frozen budgets + G3 | pass | measured 147/182, 1988/1989, accordion 94/300 (pinned ≤99), t0031 399/400, t0063 205/400; stale literals banned; tools/ subdir keeps parent G3 |
| 11 | Tests rewritten in place, not supplement-only | pass | t0031 old region positive assertions deleted and replaced by fine-button assertions; new t0063 tests assert real DOM/aria/focus/color/budget behavior |
| 12 | Evidence honesty / no closure | pass | L0–L4 implementer-reported with numbers; L5 (CDP-blocked) and L6 (user) explicitly undone; no completion marking; write scope respected |

## 2. Design-lead assessment

The user's instruction has two halves, and the commit answers each at the layer it targets.

For D-261, the complaint was structural: after D-259 removed only the region's *border visuals*, a block-level `<div class="agent-tool-region">` still forced expanded fine items onto a separate line. The commit deletes that DOM entirely. Fine items are now native `<button>` children returned directly into the single `.agent-tool-buttons` container, interleaved with group and top-level tool buttons in DOM order; the container is a single `flex`/`wrap` flow so expansion inserts siblings into the same reflow stream instead of a new block. `aria-controls` was re-pointed from the removed wrapper to the exact list of controlled fine-button IDs, `hidden` now applies per button, and focus is returned to the group button before a controlled button is hidden. This is a faithful, L13-clean execution of "inserted into the container, rearranged, not a new line" — not a cosmetic re-skin.

For D-262, the group button gains `.agent-tool-group`, which overrides border and text color with the existing `--color-highlight` (amber `#f2a93b`) against the base `--color-border` (faint white-alpha) and `--color-text-primary` (near-white). Two properties differ, the rule's higher specificity guarantees the override, no new global token is introduced (so no R1 needed), and the badge keeps its own `--state-selected-bg/fg` so it does not blend into the group button. The difference is machine-verified and has an explicit L6 point-check in the evidence.

The a11y contract survives the DOM simplification: the disclosure pattern (`aria-expanded` + IDREF-list `aria-controls` + `hidden`) is explicitly permitted by D-261, the full count stays in `aria-label` while the badge stays numeric and `aria-hidden`, focus is managed surgically, and `focusSnapshot`/`restoreFocus` still resolve fine buttons by `data-tool-id`. All T-0061/T-0062 invariants are inherited untouched because the commit's file set excludes `capability.js`, `agent-tools-ui.js`, the 10-window manager, the rAF window node, vector icons, tokens, and the registry; the two test files assert their continued presence.

Budgets are honest and independently re-measured here (147/182, 1988/1989, accordion 94/300 with a stricter self-pin ≤99, t0031 399/400, t0063 205/400), with stale literals banned. The tests are substantive — they check DOM order, aria targets, hidden scope, focus return and token usage rather than merely pinning strings. The implementer's evidence withholds acceptance and closure (L5 CDP-blocked, L6 user-owned), consistent with the review protocol and with the prior T-0062 design verdict's boundary.

## 3. Non-blocking notes (L5/L6 follow-ups, not T-0063 blockers)

N1–N4 in the frontmatter are real-render confirmation items or inherited couplings; none introduces a regression against a pre-change guarantee and none changes the design verdict. N1 is the only point where the literal phrase "不换行" needs a human eye: `flex-wrap` permits natural wrapping at narrow widths, which is reflow ("重新排列") rather than the old forced separate block. N3 is a documentation follow-up (ADR-0027/0029 still describe the removed `role="group"` region); the authoritative D-261 decision already records the supersession, so implementation is unambiguous.

## 4. Boundary

Per `docs/conventions/review-protocol.md` §4–§6 and `AGENTS.md` §0.5 L10/L12/L13 + §4 验收 L0–L6, this approves **only** the implementation-layer design compliance of `af41693`. It does not run or substitute for any gate (R1 stays Lead-owned), does not validate a rendered accordion in a real popover, does not close D-261/D-262 or T-0063 (whose review dispatches are recorded at `team/dispatch-log.jsonl:1194-1197`), and does not substitute for 验收 L5 (Lead, real session — CDP-blocked) or 验收 L6 (user point-check). **No task was marked complete, and nothing was modified except this verdict file.**
