---
reviewer: "design-lead"
task: "T-0062 — design-lead review of commit 3f0d9ad (fix(ui): T-0062 accordion 去独立栏视觉 + 数字角标 / D-259/D-260). This verdict file is the sole write."
review_task: "Read-only design-compliance review of 3f0d9ad against evidence AGENT-UI-ANNOTATIONS-001/accordion-region-and-badge-d259-d260.md, D-259/D-260 in todo/decisions.md, the two original user annotations ann-mwz04iy0 / ann-mwz04rtv in .chorus/dev-annotations.jsonl, and the prior T-0061 design verdict (REV-T-0061-design-lead.md). Check exact honoring of both annotations: expanded fine items NOT visually separated into their own column/region; group count is a real numeric corner badge, not a '2 项' text pill; aria label keeps the full accessible count; no compatibility shim (L13); accordion/aria/focus/capability/vector/Q11/10-window invariants preserved; frozen budgets and evidence honesty."
risk: "R1 (design authority + a11y + L13 semantics + frozen L12 budget)"
verdict: "approve   # implementation-layer design compliance of 3f0d9ad only; NOT acceptance, NOT gate, NOT task/decision/annotation closure, NOT 验收 L5/L6"
checklist:
  ann_mwz04iy0_no_separate_region_visual: pass
  ann_mwz04rtv_numeric_corner_badge: pass
  aria_label_full_count_preserved: pass
  badge_aria_hidden_preserved: pass
  no_compatibility_shim_l13: pass
  semantic_region_aria_controls_hidden_focus_preserved: pass
  accordion_state_and_toggle_preserved: pass
  capability_vector_q11_10window_invariants_preserved: pass
  agent_tools_ui_js_frozen_untouched: pass
  frozen_budgets_and_g3: pass
  tests_rewritten_in_place_no_supplement_only: pass
  evidence_honesty_and_no_closure: pass
non_blocking:
  - "D1（低，L6）：角标为 position:absolute / top:-6px right:-6px，超出按钮边界 6px，靠 .agent-tool-item 的 6px margin 留白容纳；未见 overflow:hidden 裁剪，但角标与相邻按钮/长名称的间距需在真实渲染与窄宽度下点检（延续 T-0061 V1 的角标视觉位，已由本角标化修正，但 L6 仍需确认）。"
  - "D2（低，L6）：forced-colors 下角标背景 --state-selected-bg 可能被系统调色板压平；本轮删除了 region 边框，故 T-0061 V3 的『region 边框压平』已不成立，仅余角标可辨识度一项；展开为瞬时 hidden 切换、无动画，prefers-reduced-motion 不适用。"
  - "D3（低，L5/L6，承接前判）：aria-controls 受控区 id 仍为 agent-tools-region-${index}（容器内序号）；单容器内唯一，跨面板并存时可能重复。本轮未触碰，维持 REV-T-0061-design-lead D1 / REV-T-0061-dev-reviewer N1 的 L5/L6 顺带确认。"
  - "D4（低，承接前判）：expanded 状态对象仍由 mountAgentTools 持有、agentToolsUiMarkup 以 createAccordionState() 新对象渲染；本轮未改渲染路径，维持 REV-T-0061-design-lead D2 的后续维护留意。"
reasons:
  - "Commit boundary：git show --stat 3f0d9ad = 4 files +69/-3（evidence 57 行、accordion.js 1 行、shell.css 2 行、t0031 9 行），含 Decision:/Why:/Verification:（L10）；git show --check exit=0；写域仅 tools/accordion.js、shell.css、tests/unit/t0031、evidence/AGENT-UI-ANNOTATIONS-001；agent-tools-ui.js、capability.js、markup.js、manager.js、window-node.js、team/tools.json、todo/、任务状态、索引、AOCI 均未改。HEAD=736fd6e（dispatch reviews），3f0d9ad 为其父提交。"
  - "Ann-mwz04iy0（『不需要单独一栏装起来，保持一致就行』→ #agent-tools-region-2）：shell.css:949 .agent-tool-region 由 margin:6px 0 8px; padding:6px 0 0 12px; border-left:2px solid 改为 margin:0; padding:0; border:0，无边框/背景/缩进/独立 margin；细项沿用 .agent-tool-item 同一按钮样式，与顶层按钮同容器同层级同左对齐节奏（accordion.js:60 单 .agent-tool-buttons、:58 细项置于同容器 .agent-tool-region）；语义容器 id/role=group/aria-label/hidden/data-tool-region 保留，仅服务 aria-controls/hidden/focus，符合 D-259 许可边界。t0031:369-370 机器锁定 region 无 border-left/padding-left/background。"
  - "Ann-mwz04rtv（『我说了用角标』→ span.agent-tool-badge『2 项』）：accordion.js:57 可见 badge 由 ${count} 项 改为 ${count}（纯数字）；shell.css:949 badge 由文本胶囊（margin-left:6px/padding:0 6px/行内）改为右上角数字角标（position:absolute; top:-6px; right:-6px; min-width:16px; height:16px; padding:0 4px; border-radius:var(--radius-pill); line-height:16px; text-align:center），shell.css:950 .agent-tool-item 增 position:relative 作定位上下文。真角标非文本胶囊，符合 D-260。t0031:288-289/372-373 锁定可见文本仅数值、不含『项』且为 absolute 角标、无 margin-left 胶囊。"
  - "Aria 完整计数：accordion.js:57 aria-label=\"${name}，${count} 项\" 原样保留（完整可读名称+数量），badge 仍 aria-hidden=\"true\" 不改变可及树播报；t0031:285-286 保留 aria-label=\"evidence，2 项\"/\"task，1 项\" 断言。可见层去『项』、可及层留『项』，双层职责分离正确。"
  - "L13 无 shim：accordion.js 仅改 badge 可见文本一行；shell.css 旧胶囊/区域框选值就地删除，无旧 reader/别名/双渲染路径；tests/unit 负向断言就地新增（非 supplement-only），全仓 grep 无 agent-tool-badge『项』可见文本、无 region 的 border-left/padding-left 旧值残留（其余 border-left/padding-left 命中属 command-row/file-tree 等无关组件）。"
  - "不变量：accordion.js createAccordionState/toggleGroup/focusSnapshot/restoreFocus 与 groupModel 按字节未动——aria-expanded/aria-controls、单 expandedGroupId 切组/收起、折叠区焦点先 focus() 再 hidden、整段重绘 restoreFocus 全部保留；toggleGroup 仍为 surgical DOM 更新、无 innerHTML。capability 派生、click/hover 两处 open 边界、D-244 持久 hover 守卫、D-247 十窗与第 11 次拒绝、D-248 五字段、vector 图标、Q11 12% 浅染、D-240 z 带 50/60、无 z-index:49/cvn-guide、rAF 拖拽均未触碰；本轮 diff 仅 tools 段 CSS。"
  - "Budgets：机器实测 agent-tools-ui.js 147/182、shell.css 1988/1989（仍是净低于上限）、accordion.js 99/300、capability.js 36、markup.js 99、t0031 396/400、t0051 235、agent-detail-content.js 267/267；t0031:382-394 pin ≤182/≤267/≤1989/≤400 并全量 tests/unit 禁 1995/1991 与旧 300 字面量，无 stale 回退。"
  - "Evidence honesty：evidence 第 97-105 行明示验收 L0–L4 实现者亲跑（pnpm test 161 files/1164 tests、typecheck/build/check passed，check 25 条存量 G3/G6/G7 WARN 非本次引入）；第 107-112 行明示未标记 T-0062/D-259/D-260 完成、验收 L5（CDP）与 L6（用户点检）由 Lead/用户执行、写域受限；T-0062 三条 review dispatch 见 team/dispatch-log.jsonl:1187-1189，无完成/关闭记录。"
evidence_refs:
  - "git show --stat/--format=fuller/--check 3f0d9ad（4 files +69/-3；Decision/Why/Verification 齐备；exit=0）；git log --oneline -4（HEAD 736fd6e）；git status --short（实现写域干净，未跟踪文件与本提交无关）"
  - "evidence/AGENT-UI-ANNOTATIONS-001/accordion-region-and-badge-d259-d260.md:1-16（原批注）/:18-50（现状与修正）/:57-95（T-0062 实现记录与预算）/:97-112（验证与边界）"
  - ".chorus/dev-annotations.jsonl:169 ann-mwz04iy0-2646d844（note『不需要单独一栏装起来，保持一致就行』→ #agent-tools-region-2，status=open）与 :170 ann-mwz04rtv-93c2aac2（note『我说了用角标』→ span.agent-tool-badge『2 项』，status=open）；:168 ann-mwyvth1g-8eef54a6（T-0061 原始总批注）"
  - "todo/decisions.md:253-254（D-259/D-260 生效，用户批注 2026-11-27）"
  - "src/desktop/renderer/shell/content/popover/tools/accordion.js:46-61（markup/:57 badge+aria-label/:58 region）、:63-99（toggle/focus，未改）；src/desktop/renderer/shell/shell.css:949-951（tools 段）"
  - "tests/unit/t0031-agent-tools-ui.test.ts:280-294（badge/aria 断言）/:363-380（D-259/D-260 CSS pin + cvn/Q11 基线）/:382-394（冻结预算）"
  - ".chorus/reviews/REV-T-0061-design-lead.md（前判 D1-D5）、REV-T-0061-dev-reviewer.md（N1/N2）、REV-T-0061-visual-designer.md（V1-V3）；team/dispatch-log.jsonl:1185-1189（T-0062 派发）"
  - "行数机器实测：147/182、1988/1989、accordion 99/300、capability 36、markup 99、t0031 396/400、t0051 235、pane 267；AGENTS.md §0.5 L10/L12/L13 + §4 验收 L0–L6；docs/conventions/review-protocol.md §4–§6"
---

# REV-T-0062 — design-lead verdict

> Scope: read-only design-compliance review of commit `3f0d9ad`. Nothing was modified except this verdict file. No task, decision, annotation, gate, or acceptance was marked complete.

> Verdict: **approve** for the implementation-layer design compliance of `3f0d9ad`. This approves only that the implementation honors the two user annotations exactly and preserves the T-0061 accordion/a11y/invariant contract under L13. It is **not** acceptance, **not** a gate result, **not** task/decision/annotation closure, and **not** 验收 L5/L6.

## 1. Requested checks

| # | Check | Result | Decisive basis |
|---|---|---|---|
| 1 | `ann-mwz04iy0` — no separate column/region visual | pass | `.agent-tool-region` = `margin:0; padding:0; border:0`; no border/background/indent/standalone margin; fine items reuse `.agent-tool-item`, same container/level/left-rhythm as top-level buttons |
| 2 | `ann-mwz04rtv` — real numeric corner badge | pass | badge visible text `${count} 项` → `${count}`; `position:absolute; top:-6px; right:-6px; 16×16 min` corner badge; text pill removed |
| 3 | aria keeps full accessible count | pass | `aria-label="${name}，${count} 项"` unchanged; badge stays `aria-hidden="true"`; t0031 asserts `evidence，2 项` / `task，1 项` |
| 4 | No compatibility shim (L13) | pass | in-place CSS/text replacement, no alias/dual render path/old reader; no stale `项` badge text or region `border-left/padding-left` in src |
| 5 | Semantic region + aria-controls/hidden/focus | pass | `id`/`role=group`/`aria-label`/`hidden`/`data-tool-region` retained; `[hidden]{display:none}` retained; D-259 expressly permits semantic-only container |
| 6 | Accordion state/toggle preserved | pass | `createAccordionState`/`toggleGroup`/`focusSnapshot`/`restoreFocus` byte-unchanged; single `expandedGroupId`, surgical DOM update, no `innerHTML` |
| 7 | Capability/vector/Q11/10-window invariants | pass | only badge text + tools CSS changed; capability derivation, click/hover open boundaries, D-244 guard, D-247 10-window, D-248 fields, vector icons, Q11 12% tint, z band, rAF untouched |
| 8 | `agent-tools-ui.js` frozen & untouched | pass | not in commit's 4 files; measured 147/182 |
| 9 | Frozen budgets + G3 | pass | 147/182, 1988/1989, accordion 99/300, t0031 396/400, pane 267, t0051 235; pins ban stale literals |
| 10 | Tests rewritten in place | pass | new D-259/D-260 assertions added to existing tests; no supplement-only retention; old pill/region values absent from src |
| 11 | Evidence honesty / no closure | pass | L0–L4 implementer-run stated; L5/L6 explicitly undone; T-0062/D-259/D-260 not closed |

## 2. Design-lead assessment

Both annotations are honored exactly, at the two layers each one targets.

`ann-mwz04iy0` ("不需要单独一栏装起来，保持一致就行", pointing at `#agent-tools-region-2`) complained about the *visual framing* of the expanded region. The commit deletes every visual separator on `.agent-tool-region` (`border-left`, indentation `padding-left`, and the standalone `6px 0 8px` margin) and leaves a bare `margin:0; padding:0; border:0` box. The fine items remain native `.agent-tool-item` buttons inside the same single `.agent-tool-buttons` container, immediately after their group button, with the same left alignment and button rhythm as top-level buttons. The container is not removed — D-259 explicitly permits a semantic-only container for `aria-controls`/`hidden`/focus — so the a11y contract survives while the "own column" look is gone. This is a faithful execution of the annotation, not a cosmetic approximation.

`ann-mwz04rtv` ("我说了用角标", pointing at `span.agent-tool-badge` showing "2 项") complained that a text pill is not a badge. The commit converts the visible badge to a numeric-only corner badge: absolute-positioned at the button's top-right with a fixed 16px min footprint and `--radius-pill`, backed by `position:relative` on `.agent-tool-item`. The full readable name and count stay in `aria-label` (`name，N 项`) and the badge remains `aria-hidden="true"`, so the accessible tree reports the full count once while the visual layer shows only the numeral. This cleanly separates visible badge from accessible label and satisfies both D-260 and a11y.

This is a clean L13 revolutionary replacement: the old pill values and region framing are deleted in place, not retained behind an alias attribute, hidden wrapper, dual render path, or "old reader" shim. The commit is deliberately narrow — only the badge text in `accordion.js` and the tools block in `shell.css` changed — so the entire T-0061 contract (single container, D-234 leaf count, `toggleGroup` state machine, focus/aria semantics, group-level capability derivation, D-244/D-247/D-248, vector/Q11/z-band/rAF visuals, 10-window manager) is inherited unchanged. `agent-tools-ui.js` is untouched and stays frozen at 147/182.

Budgets are honest and machine-verified (147/182, 1988/1989, accordion 99/300, t0031 396/400, pane 267, t0051 235) with stale literals banned. The implementer's evidence explicitly withholds acceptance and closure (L5 CDP-blocked, L6 user-owned), consistent with the review protocol and with the prior T-0061 design verdict's boundary.

## 3. Non-blocking notes (L5/L6 follow-ups, not T-0062 blockers)

D1–D4 in the frontmatter are L5/L6 confirmation items or latent couplings carried forward from T-0061, all non-blocking. Note that this commit *resolves* the prior visual-designer V1 concern (badge wrapped to a second line): the badge is now taken out of flow and pinned to the button corner. The remaining badge-spacing (D1) and forced-colors legibility (D2) items, plus the inherited cross-panel id (D3) and `expanded`-state coupling (D4), need real-render confirmation but introduce no regression against a pre-change guarantee. None changes the design verdict.

## 4. Boundary

Per `docs/conventions/review-protocol.md` §4–§6 and `AGENTS.md` §0.5 L10/L12/L13 + §4 验收 L0–L6, this approves **only** the implementation-layer design compliance of `3f0d9ad`. It does not run or substitute for any gate (R1 stays Lead-owned), does not validate a rendered accordion or badge in a real popover, does not close D-259/D-260, T-0062, or the two user annotations (both still `status:open` in `.chorus/dev-annotations.jsonl`), and does not substitute for 验收 L5 (Lead, real session — CDP-blocked) or 验收 L6 (user point-check). **No task was marked complete, and nothing was modified except this verdict file.**
