---
reviewer: "visual-designer"
task: "T-0061 / D-255 / D-256"
review_task: "Read-only visual-fidelity review of commit bd4c1e6 (`feat(ui): T-0061 single-container accordion + group-level capability label`). Inputs: evidence `AGENT-UI-ANNOTATIONS-001/t0061-accordion-and-group-capability-implementation.md`; ADR-0027 SUPERSEDE S1–S5 (D-255/D-256) and S6–S8 (D-258); ADR-0029 SUPERSEDE R30–R35 (D-255/D-256) and R36–R38 (D-258); original annotations `tools-accordion-and-capability-group-d255-d256.md`; `todo/decisions.md` D-255/D-256/D-258; and current `agent-tools-ui.js`, `popover/tools/{accordion,capability}.js`, `popover/markup.js`, `popover/manager.js`, `popover/window-node.js`, `shell.css` read-only. Checks: group/tool button layout, badge presentation, expanded region, no two-column grid, no orphan left/right empty space, readable labels and group-level capability text, focus ring, no glyph/CSS regressions to vector buttons/Q11, no new CSS beyond frozen shell.css 1988/1989, reduced-motion/forced-colors applicability, L5/L6 residuals."
verdict: approve
verdict_scope: "static/source-level visual fidelity only — NOT acceptance, NOT task closure; L5 (real session) and L6 (user point-check) remain unexecuted"
checklist:
  single_container_layout: pass
  group_and_tool_button_layout: pass
  badge_presentation: "pass-with-residual — V1 (badge sits on its own line below the label)"
  expanded_region: pass
  no_two_column_grid: pass
  no_orphan_empty_space: pass
  readable_labels: pass
  group_level_capability_text: pass
  focus_ring: "pass-with-residual — V2 (UA default focus ring, no explicit --color-focus-ring rule for .agent-tool-item; pre-existing, not introduced here)"
  no_glyph_or_q11_regression: pass
  css_frozen_budget: pass
  reduced_motion_forced_colors: "not-applicable-to-new-accordion-with-residual — V3 (forced-colors flattening of badge/region tokens needs L6)"
  l5_l6_residuals_explicit: pass
  task_not_marked_complete: pass
blockers: []
non_blocking_findings:
  - id: V1
    severity: note
    title: "Badge is a second line inside the group button, not an inline trailing pill"
    where: "shell.css:949-951 (`.agent-tool-badge` + `.agent-tool-name { display:block }`); accordion.js:57"
    detail: "`.agent-tool-name` is `display:block`, so the `<span class=\"agent-tool-badge\">N 项</span>` that follows it inside the same native `<button>` wraps to its own line. The badge is legible and token-consistent (`--state-selected-bg/fg`, `--radius-pill`, `--fs-2xs`) and is correctly `aria-hidden=\"true\"` with the count also in `aria-label`, so D-256/ADR-0029 R32 is satisfied. The visual placement differs from a trailing inline pill and should be confirmed at 验收 L6. Not a regression: the previous two-column `.agent-tool-item` had no badge at all."
  - id: V2
    severity: note
    title: "No explicit focus-ring rule for the new group/tool buttons"
    where: "shell.css:947-951; no `.agent-tool-item:focus-visible` rule (compare `.cvn-*` at :958/:977 and other controls at :53/:1124/:1912)"
    detail: "The new native `<button>`s rely on the browser UA focus ring. Focus is preserved programmatically (surgical `toggleGroup` keeps the clicked node; `focusSnapshot`/`restoreFocus` handle whole-pane repaints), which is the specified behavior (ADR-0029 R31/0027 S2). The pre-change `.agent-tool-item` also had no explicit focus rule, so T-0061 introduces no regression; if the design system requires the standard 2px `--color-focus-ring` treatment consistently, that is a separate UX debt to resolve at 验收 L6, not a T-0061 blocker."
  - id: V3
    severity: note
    title: "Reduced-motion / forced-colors applicability"
    where: "shell.css:975-977 (cvn-* media queries preserved); shell.css:949-951 (new .agent-tool-* rules)"
    detail: "The accordion adds no animation or transition (expansion is an instant `hidden` toggle), so `prefers-reduced-motion` is not applicable to the new UI; the existing `cvn-win` reduced-motion rule is untouched. Under `forced-colors: active` the new badge background (`--state-selected-bg`) and region border (`--color-border`) will be overridden by the OS palette; text/count and `hidden` semantics remain, but the pill affordance may flatten. No explicit `.agent-tool-*` forced-colors rule was added — confirm the badge remains distinguishable at 验收 L6. Not a blocker for static fidelity."
evidence_refs:
  - "git show --stat/--format=fuller bd4c1e6; git show --format= bd4c1e6 (read-only full diff)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0061-accordion-and-group-capability-implementation.md (:5-21 write scope, :24-30 semantics, :32-43 budgets, :45-54 gates, :56-61 residuals)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/tools-accordion-and-capability-group-d255-d256.md (:8-17 user annotations, :61-69 annotation→decision→ADR map, :87-100 residuals)"
  - "docs/design/0027-agent-tools-display.md:185-235 (SUPERSEDE S1–S5 + D-258 S6–S8); docs/design/0029-tool-registry.md:620-716 (SUPERSEDE R30–R35 + R36–R38)"
  - "src/desktop/renderer/shell/content/agent-tools-ui.js (:43-60 shell/placeholder, :86-95 repaint+focus, :109-133 open boundaries)"
  - "src/desktop/renderer/shell/content/popover/tools/accordion.js (:14-34 groupModel, :37-60 markup, :64-99 toggle/focus)"
  - "src/desktop/renderer/shell/content/popover/tools/capability.js (:22-36 derivation)"
  - "src/desktop/renderer/shell/content/popover/markup.js:55-67,88-97; manager.js:111-131,185-188; window-node.js:77-86"
  - "src/desktop/renderer/shell/shell.css:946-951 (tools block), :953-977 (cvn-* / Q11 / reduced-motion / forced-colors)"
  - "team/tools.json:569-711 (group `name` = evidence/decision/task without `chorus.` prefix, so the derived capability text is the intended group-level word)"
  - "read-only line counts: shell.css=1988, agent-tools-ui.js=147, accordion.js=99, capability.js=36, markup.js=99 — all within frozen 182/1989 and ≤300 budgets"
---

# REV-T-0061 — visual-designer verdict

> **Scope.** Read-only visual review of `bd4c1e6` against evidence `t0061`, ADR-0027/ADR-0029 supersede sections, D-255/D-256 and the current markup/CSS. **Nothing was modified except this verdict file.** I did not re-run gates, did not open a browser, and did not change any task status. T-0061 / D-255 / D-256 are **not** marked complete. 自报 PASS 不算验收 (AGENTS.md §4 / review-protocol).
>
> **Verdict: approve — static visual fidelity only.** This is not acceptance and not task closure. All requested visual-fidelity checks pass at source level; three non-blocking notes (V1–V3) are 验收 L6 confirmation items. L5 is still blocked by the CDP entry (`l5-cdp-probe-blocked.md` per evidence `t0061` §5), and L6 has not been performed.

## 1. Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Single-container layout | **pass** | `agent-tools-ui.js:44` `shell()` = one `<section class="agent-tools">` + header + body; `accordion.js:60` one `.agent-tool-buttons` wrapper. No two-column carrier in `src/` (grep: only comments) and only negative assertions in `tests/unit/t0031-*.ts`. |
| 2 | Group / tool button layout | **pass** | `accordion.js:46-60`: `granularity==='atomic'` → independent top-level `.agent-tool-item` (no badge/region); else group button + inline `.agent-tool-region`. `toggleGroup` (:64-79) enforces at most one open, same-group click collapses, tool click opens detail only (`agent-tools-ui.js:118-124`). |
| 3 | Badge presentation | **pass with V1** | `accordion.js:57` `aria-label="<name>，<n> 项"`, badge `aria-hidden="true"`, count = D-234 `group.leaves.length` (evidence derived example: evidence = 2, task = 1), token-styled pill `shell.css:949`. |
| 4 | Expanded region | **pass** | `accordion.js:58`: unique `id="agent-tools-region-N"`, `role="group"`, `aria-label="<name> 的内部工具"`, `hidden` when collapsed; `shell.css:949` `.agent-tool-region[hidden]{display:none}`. `toggleGroup` mutates only `aria-expanded`/`hidden`; no `innerHTML` in accordion.js (pinned by t0031). |
| 5 | No two-column grid | **pass** | `shell.css:946-951`: the `grid-template-columns: 1fr 1fr`, `:empty` and `.agent-tools-list` rules are deleted; net −1 line (1989→1988). No `z-index:49` guide band reintroduced; `.cvn-*`/guide line untouched. |
| 6 | No orphan left/right empty space | **pass** | No grid/columns remain; `.agent-tool-buttons` is a plain block, buttons are inline-block with wrapping margins (`shell.css:948,950`). The former empty right column and its `:empty` workaround no longer exist in any state. |
| 7 | Readable labels | **pass** | `.agent-tool-name` uses `--fs-xs` with ellipsis (`shell.css:950-951`); group/fine items carry `title="<name>"` (`accordion.js:41,52`) and native `<button>` semantics; header `Tools.<组数>.<项数>` stays in `.content-note` (`agent-tools-ui.js:44`). |
| 8 | Group-level capability text | **pass** | `capability.js:22-36` derives `evidence / decision / task / primitive / 未记录` from exact registry id and group `name`; `team/tools.json:571,635,701` group names have no `chorus.` prefix, so the rendered label is the intended group-level word. No `tags.capability` fallback, no prefix forging (negative-pinned in t0051). Flow: `openDetail` → `manager.open` → WindowRecord → `popoverMarkup` → `toolDetailMarkup(tool, derived)` (`markup.js:65,96`), and dedupe refresh uses the same record (`window-node.js:77-86`). |
| 9 | Focus ring | **pass with V2** | Native `<button>` + programmatic focus preservation: surgical toggle keeps the clicked node; `focusSnapshot`/`restoreFocus` return focus after whole-pane repaint and fall back to the container (`tabindex="-1"`, no new tab stop). No explicit `var(--color-focus-ring)` rule for `.agent-tool-item` — same as before T-0061; see V2. |
| 10 | No glyph/CSS regression to vector buttons / Q11 | **pass** | `popover/markup.js:88-97` still uses `vectorIcon()` for grip/pin/copy/minimize/restore/close/resize; `shell.css:954-977` (`cvn-*`, D-240 z band, Q11 `color-mix(...12%)` head tint at :956, reduced-motion :976, forced-colors :977) byte-unchanged by this commit; t0056 only updates the budget literal 1991→1989. |
| 11 | No new CSS beyond frozen shell.css 1988/1989 | **pass** | Measured `shell.css` = 1988 lines; diff is net −1 (5 removed, 4 added in the tools block only). No new tokens: the new `.agent-tool-*` rules reuse existing `--state-selected-*`, `--radius-pill`, `--fs-2xs`, `--color-border`, `--color-bg-raised`, `--color-text-primary`, `--fs-xs`, `--space-*` variables. |
| 12 | Reduced-motion / forced-colors | **not applicable / V3** | No animation added to the accordion (instant `hidden` toggle), so `prefers-reduced-motion` has nothing to suppress; existing `cvn-*` media queries preserved. Forced-colors flattening of the badge/region tokens is an L6 look-and-feel item, not a static defect. |
| 13 | L5/L6 residuals explicit | **pass** | §2 below; evidence `t0061` §5 states L5 CDP-blocked and L6 not done, and explicitly does not mark T-0061/D-255/D-256 complete. |
| 14 | Task not marked complete | **pass** | No task/status file was touched by this review; commit message and evidence both state L5/L6 undone and no closure. |

## 2. What passes (details behind the "pass" rows)

- **Revolutionary replacement, no shim (L13).** `src/` contains no `agent-tools-columns/-left/-right/-groups` markup or CSS — only explanatory comments in `shell.css:946`, `accordion.js:2,36` and the `tools/README.md:13` prohibition. The old right-column click write path is gone (`agent-tools-ui.js:118-124`); `tests/unit/t0031-*.ts` pins the absence in present and non-present states (`:84,114-115,124,344,362`).
- **Layout/wrapping.** Without the grid, top-level buttons flow inline and wrap naturally; opening a group inserts one full-width, left-bordered `.agent-tool-region` immediately after its group button, with fine buttons flowing inline inside it. This is the specified "display its internals in the same container" behavior (D-256 / R31 / S1). No fixed 1fr track remains to leave an orphan half-panel.
- **Capability text is the group word, not the fine id.** `deriveCapabilityCategoryDisplay` resolves the operation's `parent` group entry (exact id) and reads that group's `name`; group→own name; atomic→`primitive`; unresolved→`未记录`. The registry stores group names as `evidence`, `decision`, `task` — already prefix-free — so the detail row reads `能力类别: evidence`, matching the user annotation `ann-mwyvoiyy`. The fine string `evidence.read` cannot appear in that field, and missing/invalid data fails honest rather than falling back.
- **Preserved visuals.** Q11's light solid tint (`color-mix(in srgb, var(--popover-identity) 12%, var(--color-bg-raised))`), vector icon buttons, five-ordered detail fields, D-240 z band, rAF drag, and no guide line are all unchanged by the diff; `agent-detail-content.js` is untouched (still 267 lines).

## 3. Non-blocking notes (V1–V3)

See frontmatter `non_blocking_findings`: badge line placement (V1), pre-existing UA focus ring (V2), and forced-colors badge affordance (V3). None is introduced as a regression by T-0061 in the sense of losing an existing visual guarantee; all three are candidates for 验收 L6 confirmation. If the team decides the badge must be an inline trailing pill or that all interactive controls must use the 2px `--color-focus-ring` token, treat that as a separate follow-up design task rather than a T-0061 blocker — the frozen 1989-line shell.css budget means such polish must displace lines, not add them.

## 4. Explicit 验收 L5 / 验收 L6 residuals (not resolved by this review)

- **验收 L5 (real DSH/Electron session) — blocked.** Evidence `t0061` §5 states the CDP entry is blocked (`l5-cdp-probe-blocked.md`); no real-session screenshot or step assertions were produced. Still outstanding at L5: actual rendering of the single container and wrapping at narrow widths; badge counts against real bindings (`Tools.<组数>.<项数>`); click group → expand → switch → collapse in the real DOM; click tool → detail shows `evidence`; the dedupe-activation repaint path for a hover-derived label (`manager.js:128-131` — source-reviewed only, never observed in a GUI); unrelated hover leaving a pinned window alive; 10-window cap and 11th explicit rejection.
- **验收 L6 (user point-check) — not done.** User must confirm: "能力类别组是 evidence 不是 evidence.read", the single-container accordion feel, badge number readability, no two columns / no orphan empty space, badge/focus/forced-colors look (V1–V3), and that detail windows are not wrongly closed. Agent cannot substitute for L6 (AGENTS.md §4).
- **Classification residual.** Top-level tool detection depends on `groupModel().granularity === 'atomic'` (registry `kind=primitive`). A future non-primitive atomic entry would need an L6 re-check of its label (evidence `t0061` §5). No such entry exists today.
- **Budgets/gates are implementer-reported, not re-run by me.** `t0061` §4 records `pnpm test/typecheck/build/check` exit=0; I verified the line counts read-only (1988/147/99/36/99) but did not re-run the gates. 评审通过 ≠ 验收通过.

## 5. Boundary

This review approves the source-level visual fidelity of `bd4c1e6` only. It does not validate any tool as callable, bound, approved or runtime-verified; all 13 registry tools remain `verification: declared`. It does not substitute 验收 L0–L6 — especially 验收 L5 and 验收 L6 — or any R1 gate. T-0061 / D-255 / D-256 remain open for Lead/user closure after L5/L6 and all applicable gates pass; I did not mark any task complete.
