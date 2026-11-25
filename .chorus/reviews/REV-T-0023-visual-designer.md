---
reviewer: "visual-designer"
task: "T-0023"
review_task: "D-220 — visual/source review of the history-dropdown hover detail popover: opaque + legible surface above the dropdown (z-index), existing tokens only, pointer-events:none, no clipping by the .agent-detail-content overflow container (body portal), anchored + viewport-clamped position, no visual regression to history bar / dropdown / result band / session scope, D-204..D-219 preserved. Explicitly assess the narrow-window positioning residual as an L6 point-check, not necessarily a blocker."
verdict: approve
verdict_qualifier: "approve at source/CSS/markup level only — does not mark T-0023 complete, does not close the annotation, does not substitute 验收 L5 (real GUI) or L6 (user 点检). No DOM harness / screenshot / pixel measurement was produced."
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
  popover_opaque: pass
  popover_legible: pass
  z_index_above_dropdown: pass
  uses_existing_tokens: pass
  pointer_events_none: pass
  no_overflow_clipping_via_portal: pass
  position_anchored_and_clamped: pass
  no_visual_regression_history_bar_dropdown_result_session: pass
  d204_through_d219_preserved: pass
  css_line_ratchet: "pass — 2059 lines, net −1 vs 2060/2061 baseline (L12 只许减不许增)"
  js_line_ratchet: "pass — 300 lines, exactly at L12 ceiling (no headroom)"
  narrow_window_positioning_residual: "non-blocking — L6 point-check required (see §1)"
reasons:
  - "Read-only diff 3d2d0cd..HEAD for the two source files: shell.css is 2 insertions (the D-220 detail rule block; the rest of the hunk is blank-line removal) and agent-detail-content.js is purely additive hover lifecycle + one detailPortal. HEAD inspected = 709dbb9; product change = 066317e (feat ui, D-220); 709dbb9 carries evidence only. Working tree clean for both files; SHA-256 match the evidence exactly (shell.css febf9f64… / 2059 lines, agent-detail-content.js 108579f9… / 300 lines)."
  - "Opaque + legible: .agent-command-history-detail{background:var(--color-bg-raised)} = #1b2e2a (opaque hex, the D-208-proven token), color:var(--color-text-primary)=#f6ede1 on it; labels --color-text-tertiary, values --color-text-secondary=#8fa39d; 1px --color-border, --shadow-2 lift it off the menu. 8 rows in flex space-between, --fs-xs (12px) / line-height 1.5, values max-width:70% + overflow-wrap:anywhere + text-align:right — long summaries wrap instead of spilling."
  - "Above the dropdown: popover z-index:41 vs menu z-index:40; both position:fixed with display:contents wrappers appended to document.body, no intervening stacking context, so 41 paints over 40."
  - "Existing tokens only: --color-border, --radius-md, --color-bg-raised, --shadow-2, --color-text-primary, --fs-xs, --color-text-tertiary, --color-text-secondary all defined in ui/tokens.css; no new token. Same token set as the already-approved menu rule."
  - "pointer-events:none on the popover keeps mouseover/mouseout/focus on the underlying history rows — no tooltip flicker, no click interception, hover stays read-only."
  - "No clipping: detailPortal is appended to document.body (class .agent-command-history-detail-portal{display:contents}) and the popover is position:fixed, so .agent-detail-content{overflow:auto} cannot clip it — same escape pattern as the D-205 menu portal. detailPortal is separate from portal, so portal.replaceChildren(menu) never disturbs it; stop() removes detailPortal (no orphan)."
  - "Anchored + clamped: placeDetail() measures the hovered row with getBoundingClientRect() and the rendered popover with offsetWidth/offsetHeight (fallbacks 280/180), right-first with left flip, horizontal 8px margins, top = max(8, min(rect.top, innerHeight − height − 8)); repeated mouseover of the same row is a no-op (detailRowId guard). Resize / scroll / tab-away / close / poll re-render / destroy all hideDetail()."
  - "No visual regression: the two markup functions for the bar/menu/result/session are byte-identical across the diff; the only CSS property changes in the whole diff are the new detail rules — every earlier shell.css edit in the hunk is blank-line removal. hideDetail() is additive cleanup. Scope gates (historyAllowed(), historyBar.hidden, resultBand.hidden, setDetail) unchanged."
  - "D-204..D-219 preserved: D-204 session-only bar, D-205 portaled overlay menu, D-206/D-209 flat detail nodes, D-207 --radius-md rounded trigger, D-208 opaque --color-bg-raised menu, D-210/D-214 pane-level result band + ordering + no-result-removes-band, D-211/D-212/D-213/D-215/D-216/D-217/D-218 untouched (tabs/edges/tools unchanged), D-219 whole-pane scroll + natural reply flow (no max-height/overflow added to result; popover out of flow)."
  - "Gate evidence is the implementer's self-report in t0023-history-hover-detail.md (:85-94: vitest 16/16, pnpm test 973, typecheck, build, check, diff --check all PASS); not re-run by visual-designer, which is a read-only visual/source review."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0023-history-hover-detail.md (:23-43 field mapping, :50-63 design choices/constraints, :68-94 anchors/gates, :104-115 residuals)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/annotation-history-hover-detail-d220.md (:1-27)"
  - "todo/decisions.md (:198-214, D-204..D-220)"
  - "src/desktop/renderer/shell/shell.css (:1113-1120 overflow:auto container, :1197-1200 portal + opaque z-40 menu, :1203-1207 new detail rules, :1204 z-41/opaque/pointer-events:none)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js (:51-60 field/markup mapping, :108-124 detail portal + placeDetail, :125 closeHistory, :138 poll re-render hide, :198-203 hover handlers, :206 onViewport, :211/228 listener attach/detach, :258-279 scope gates)"
  - "src/desktop/renderer/ui/tokens.css (:10,12,14-16,33,52,58 token definitions)"
  - "git diff 3d2d0cd..HEAD (read-only) for shell.css and agent-detail-content.js; HEAD = 709dbb9, product change = 066317e"
  - "docs/conventions/review-protocol.md; .chorus/reviews/REV-T-0021-visual-designer.md (baseline ruling style)"
---

# REV-T-0023 — visual-designer verdict

> Scope: visual/style and source-level review only. **Nothing was modified** except this review file — no product JS/CSS, test, annotation, design doc, task status or other evidence was touched.
> Inputs: `evidence/AGENT-UI-ANNOTATIONS-001/t0023-history-hover-detail.md`, D-220 in `todo/decisions.md` (with D-204..D-219), and the read-only `git diff 3d2d0cd..HEAD` for `shell.css` and `agent-detail-content.js`. HEAD inspected = `709dbb9`; the product change is `066317e`, the later `709dbb9` carries evidence only.
> Verdict: **approve at source / CSS / markup level** for D-220, with one non-blocking residual (§1). This does **not** mark T-0023 complete, does **not** close the annotation, and does **not** substitute 验收 L5 (real GUI) or L6 (user 点检). Appearance and positioning are inferred from exported markup, CSS and DOM API semantics — no screenshot, DOM harness or pixel measurement was produced. Per `docs/conventions/review-protocol.md`: 评审通过 ≠ 验收通过.

## Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Popover opaque + legible | **pass** | `shell.css:1204` `background:var(--color-bg-raised)`=`#1b2e2a` opaque hex (D-208 token), `color:var(--color-text-primary)`=`#f6ede1`; labels `--color-text-tertiary`, values `--color-text-secondary`=`#8fa39d`; 1px `--color-border` + `--shadow-2`; `--fs-xs`/1.5; values `max-width:70%; overflow-wrap:anywhere; text-align:right` (`:1205-1207`) wrap long summaries instead of spilling |
| 2 | Above dropdown (z-index) | **pass** | Popover `z-index:41` (`:1204`) > menu `z-index:40` (`:1198`), both `position:fixed`, both children of `display:contents` wrappers on `document.body` — no stacking context between them |
| 3 | Uses existing tokens | **pass** | `--color-border`, `--radius-md`, `--color-bg-raised`, `--shadow-2`, `--color-text-primary`, `--fs-xs`, `--color-text-tertiary`, `--color-text-secondary`; all defined in `ui/tokens.css:10,12,14-16,33,52,58`. No new token; token set matches the approved menu rule |
| 4 | `pointer-events:none` | **pass** | `:1204` — popover cannot become the hover target; rows keep mouseover/mouseout/focus; no flicker, no click interception; hover stays read-only (no `selectArchive`/composer/scroll in the handler, JS `:198-203`) |
| 5 | No clipping via portal | **pass** | `detailPortal` appended to `document.body` with `.agent-detail-history-detail-portal{display:contents}` (`:1203`) + popover `position:fixed`, so `.agent-detail-content{overflow:auto}` (`:1113-1120`) cannot clip it. Separate from `portal`, so `portal.replaceChildren(menu)` does not disturb it; `stop()` removes it (JS `:228`) |
| 6 | Position anchored / clamped | **pass (source)** | `placeDetail()` (JS `:115-124`) uses row `getBoundingClientRect()` + rendered `offsetWidth/offsetHeight` (280/180 fallback), right-first → left-flip, 8px margins, `top = max(8, min(rect.top, innerHeight − height − 8))`, same-row no-op guard. Real narrow/short-window behavior is the L6 residual in §1 |
| 7 | No regression to bar / dropdown / result / session scope | **pass** | Bar/menu/result/session markup functions are byte-identical across the diff; every earlier shell.css hunk edit is blank-line removal; only the new detail rules add CSS properties. `hideDetail()` calls in `closeHistory`/`renderCommands`/`onViewport` are additive cleanup. Scope gates (`historyAllowed()`, `historyBar.hidden`, `resultBand.hidden`, `setDetail`) unchanged |
| 8 | D-204..D-219 preserved | **pass** | D-204 session-only bar, D-205 portaled overlay, D-206/D-209 flat nodes, D-207 `--radius-md` trigger, D-208 opaque menu, D-210/D-214 result band/order/no-empty-band, D-211..D-218 untouched, D-219 pane scroll + natural flow — none of their rules appear as property changes in the diff (§2) |
| 9 | Line ratchets (L12) | **pass** | `shell.css` **2059** lines (net −1, below 2060/2061 baseline), SHA `febf9f64…` matches evidence; `agent-detail-content.js` **300** lines (exact ceiling, no headroom), SHA `108579f9…` matches evidence. Both clean in `git status` |
| 10 | Narrow-window positioning | **non-blocking** | Flagged as L6 point-check — see §1 |

## 1. Explicit assessment — narrow-window positioning residual (L6 point-check, not a blocker)

The brief asks specifically whether the popover still positions sanely in a narrow/short window. Source-level assessment:

- **Horizontal is robust.** `max-width:calc(100vw − 16px)` bounds the box to the viewport; the left-flip fallback `Math.max(8, rect.left − width − 8)` clamps to an 8px margin, so with a cramped window the popover lands at left 8 and fits. No horizontal overflow is expected.
- **Vertical has a genuine edge case.** `top = Math.max(8, Math.min(rect.top, innerHeight − height − 8))` has no flip-above and no inner scroll (the latter is deliberate — an inner scrollbar would echo the rejected D-210-era bounded box). If the viewport is shorter than the popover's height + 16px (roughly < ~190px tall, or a very small window with OS chrome), `innerHeight − height − 8` falls below 8, the `Math.max` forces `top:8`, and the lower fields extend past the bottom viewport edge. That is viewport clipping (not an `overflow` container), and the lower rows would be unreachable until the window is enlarged or the pointer moves off the row (which hides the popover).
- **Measured size, not assumed:** `offsetWidth/offsetHeight` are read after `innerHTML` insertion, so the clamp uses real dimensions; `window.innerWidth/innerHeight` (rather than `documentElement.clientWidth`) can differ by a scrollbar width — a few-pixel discrepancy at most.
- **Not verified in a real small window:** this is an inference from `getBoundingClientRect()` / `offsetWidth` semantics; the environment has no DOM harness.

**Ruling: non-blocking.** The default/desktop and ordinary narrow-window cases are correct by construction; the failure needs an unusually short viewport. Per the brief and the acceptance ladder (验收 L6 is the user's 点检, which an Agent must not replace), this is recorded as an **L6 point-check item**, not a request-changes. Suggested L6/L5 probe: open the history dropdown in a window reduced vertically until the popover is taller than the free space, hover the last row, and confirm the `耗时`/`错误类别` rows remain reachable (or that the popover hides cleanly). If the user rejects the clipped state, the fix belongs in a **new decision** (e.g. flip-above or a bounded/scrollable detail) with a fresh evidence mapping — do not widen this task's write scope or silently add an inner scrollbar.

## 2. Explicit assessment — D-204..D-219 preservation

Walked decision-by-decision against the two-file diff:

| Decision | Status | Basis |
|---|---|---|
| D-204 (bar session-only) | preserved | `historyAllowed()` gates click/hover (JS `:186,199`); `historyBar.hidden = !isSessionDetail(kind)` (`:265`); unchanged |
| D-205 (overlay dropdown via portal) | preserved | menu still `position:fixed; z-index:40` portaled to body; popup pattern unchanged |
| D-206 / D-209 (flat detail nodes, no wrapper) | preserved | `commandDetailNodes` / `replaceDetailNodes` byte-identical |
| D-207 (rounded rectangle, tab-strip style) | preserved | `.agent-command-history-button--rounded{border-radius:var(--radius-md)}` (`:1193`) unchanged; popover uses the same `--radius-md` |
| D-208 (opaque dropdown) | preserved | menu `background:var(--color-bg-raised)` (`:1198`) unchanged; popover reuses the same opaque token |
| D-210 / D-214 (pane-level result band, ordering, no-result→no band) | preserved | `replaceResultNode` byte-identical; no max-height/overflow added |
| D-211 / D-212 / D-213 / D-215 / D-216 / D-217 / D-218 | untouched | `DETAIL_TABS` still the three original tabs; no edges/tools/workflow changes anywhere in the diff |
| D-219 (whole-tab scroll, natural reply flow) | preserved | `.agent-detail-content{overflow:auto}` unchanged; popover `position:fixed` + body portal is out of flow; no inner scrollbar introduced |

**No decision was weakened, replaced or re-interpreted.**

## 3. Other residuals / limits of this review

1. **Source-level only.** Stack order (41 > 40), portal escape, and wrapping rely on CSS/DOM semantics, not a painted frame. L5 must confirm: hover shows the window immediately, leaving/closing/Escape/tab-switch hides it, the window never covers or intercepts a history row, and the 120-char truncation + `overflow-wrap:anywhere` produce a readable two-column layout with no `未记录` regression.
2. **Field-level correctness is out of scope** (dev-reviewer's domain): the 8-row whitelist, `未记录` default, and no-fabrication guarantees were read but not re-tested here.
3. **Gate results are the implementer's self-report** (`t0023-history-hover-detail.md:85-94`); visual-designer did not re-run vitest/typecheck/build.
4. **No task/annotation closure.** T-0023 stays open; annotation `ann-mwvzqi4i-3fc3ec2c` stays open; dev-reviewer / design-lead gates and 验收 L0–L6 remain outstanding. No earlier approval (T-0017/D-219 etc.) is reused as a pass basis.
