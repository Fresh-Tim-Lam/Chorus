---
reviewer: "visual-designer"
task: "T-0034 (narrow recheck of REV-T-0031 N1/N2)"
review_task: "Read-only narrow recheck of commit 66a3e8d against evidence/AGENT-UI-ANNOTATIONS-001/t0034-popover-anchor-hover-n1-n2.md and prior REV-T-0031-visual-designer.md N1/N2. Verified: (1) show() captures trigger rect and render() re-applies clamped top/left after every innerHTML replacement so pin/unpin/minimize/restore keep anchor and clamp; (2) a single scheduleHoverClose 120ms timer handles host pointerout and popover pointerleave, pointerenter/re-hover cancel, pinned immune; (3) no second lifecycle or compatibility shim (L13); (4) line budgets 243<=300, 267<=267, 1995<=1995, test 261<=400; (5) tests genuinely pin anchor retention and hover close lifecycle; (6) Lead gates independently re-run by this reviewer: pnpm test 152/1037, typecheck/build/check all exit 0."
verdict: approve
checklist:
  n1_anchor_retention: pass
  n2_hover_close_lifecycle: pass
  no_second_lifecycle_or_shim_l13: pass
  line_budgets: pass
  tests_genuinely_pin_behavior: pass
  lead_gates_rerun: pass
  l5_l6_residuals_explicit: pass
  task_not_marked_complete: pass
blockers: []
findings: []
non_blocking_notes:
  - "R1 — Real-browser residuals unchanged from REV-T-0031 §5: the suite uses a fake DOM + manual clock, so real pointer-event ordering (pointerout→pointerleave→pointerenter), the felt 120ms window, resize, and visual placement/z-order still need 验收 L5 (real DSH GUI) and 验收 L6 (用户点检). This review proves source-level state-machine and coordinate re-application only."
  - "R2 — createPopoverController is exported for testability; a future second call site could create a second portal. Current production path is a single popoverApp() singleton (if (app) return app;) and the test asserts exactly one appendChild / one instantiating call / one window.setTimeout in source. Not a defect now, but a drift guard to keep."
  - "R3 — Position is captured once in show() and does not follow a trigger that moves while open (consistent with the prior implementation; D-236 does not require following). Scroll/resize still dismiss via the existing onViewport path."
  - "R4 — Out of scope for this narrow recheck, unchanged: prior N3 (narrow-window two-column asymmetry), N4 (reason text not style-distinct), N5/N6, Q22/Q23, and all binding/approval data (13 tools remain verification: declared)."
reasons:
  - "Read-only review: the only file I wrote is this verdict. Commit 66a3e8d was inspected with git show/diff-tree and the working-tree files were read; no task status, task board, dispatch-log, evidence, source, test or config file was changed. `git diff --stat HEAD -- src tests` is empty after my gate runs. T-0034 is NOT marked complete. 评审通过 ≠ 验收通过 (review-protocol.md:82)."
  - "N1 resolved: show() stores trigger.getBoundingClientRect() in state.rect once (agent-tools-ui.js:158), decoupled from the trigger's lifetime; render() calls place(popover) (:152) after every portal.innerHTML replacement (:147); place() (:118-126) recomputes the same clamp bounds from the stored rect plus the NEW node's offsetWidth/offsetHeight and writes style.top/left (:124-125). onPopoverClick() routes pin/unpin/minimize/restore through render() (:143), so all four transitions re-place and stay anchored/clamped. hide() clears rect/top/left (:116). Test 'pin → minimize → restore → unpin preserves coordinates across node replacement' (t0034 test :127-153) asserts the node really changed (not.toBe :137) and coords are equal across all four replacements; clamp bounds are asserted again at :155-164."
  - "N2 resolved: scheduleHoverClose() (:128-132) is the single close path — it no-ops unless state.mode===HOVER (:129), cancels any prior timer (:130), then arms exactly one HOVER_CLOSE_MS=120 timer (:131) with a second mode guard inside the callback. host onPointerOut now calls popover.scheduleHoverClose() (:229) instead of hide(); popover pointerleave re-arms (:150) and pointerenter cancels (:149); re-hover show() cancels then re-arms (:156,:162); pin/minimize clicks cancel first (:136). Tests :167-227 verify delayed (not immediate) close, no timer stacking, enter-cancel/leave-rearm, re-hover cancel, and hover→pin reachability with pinned immunity."
  - "L13 / single lifecycle: createPopoverController() (:108-176) is the one named controller; popoverApp() (:178-182) is the sole production accessor behind `if (app) return app;`. Source contains exactly one document.body.appendChild(portal) (:112), one app = createPopoverController() (:180), one window.setTimeout (:131). No legacy agent-tools.js shim reintroduced (D-237). Commit message carries Decision: and Why: (L10)."
  - "Budgets measured read-only: agent-tools-ui.js = 243 (<=300); agent-detail-content.js = 267 (<=267, untouched); shell.css = 1995 (<=1995, untouched); t0034-popover-anchor-hover.test.ts = 261 (<=400)."
  - "Gates re-run independently by this reviewer (not executor self-report): pnpm test -> 'Test Files 152 passed (152) / Tests 1037 passed (1037)', exit 0; pnpm typecheck -> exit 0; pnpm build -> exit 0 (renderer contracts copied); pnpm check -> exit 0 with 24 pre-existing G3/G6/G7 WARN (no new violation, layout-debt.json unchanged) — matching evidence §3 exactly."
evidence_refs:
  - "git show --stat/--no-renames 66a3e8d; git merge-base --is-ancestor 66a3e8d HEAD (0); git diff --stat HEAD -- src tests (empty)"
  - "src/desktop/renderer/shell/content/agent-tools-ui.js (:106-182 controller: state/place/scheduleHoverClose/render/show/popoverApp; :228-230 onPointerOut)"
  - "tests/unit/t0034-popover-anchor-hover.test.ts (:18-81 fake DOM + manual clock; :119-165 N1; :167-228 N2; :230-260 wiring/single-lifecycle/budgets)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0034-popover-anchor-hover-n1-n2.md (:14-18 writes, :22-32 N1/N2, :34-43 gates, :45-57 residuals)"
  - ".chorus/reviews/REV-T-0031-visual-designer.md (N1 :90-92, N2 :94-96, residuals §5)"
  - "team/tools.json uiModel.detailPopover.states[hover] :254-259; D-229 / D-236; AGENTS.md §0.5 L10/L13, §4 验收 L5/L6; docs/conventions/review-protocol.md :82"
---

# REV-T-0034 — visual-designer verdict (narrow N1/N2 recheck)

> **Scope**: read-only recheck of `66a3e8d` (direct parent of HEAD `c35927d`) against the named evidence and the prior `REV-T-0031` N1/N2 findings. **Nothing was modified except this verdict file.** T-0034 / T-0031 are **not** marked complete. 评审通过 ≠ 验收通过.
> **Verdict: approve.** All six requested verifications pass; both prior request-changes blockers (N1, N2) are resolved at source and test level. Acceptance remains gated on 验收 L5 / L6 (real-browser interaction and user point-check), which this review does not substitute.

## 1. Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | `show()` captures rect; `render()` re-applies clamped top/left after innerHTML replacement; pin/unpin/minimize/restore keep anchor + clamp | **pass** | `agent-tools-ui.js:158,118-126,152,143,116`; test `:127-164`. N1 resolved. |
| 2 | Single 120ms `scheduleHoverClose()` for host pointerout + popover pointerleave; pointerenter/re-hover cancel; pinned immune | **pass** | `agent-tools-ui.js:128-132,229,150,149,156,162,136`; test `:167-227`. N2 resolved. |
| 3 | No second lifecycle / compatibility shim (L13) | **pass** | one controller `:108-176`, one singleton `:178-182`, one appendChild `:112`, one setTimeout `:131`; test `:248-253`; Decision/Why in commit. |
| 4 | Line budgets 243<=300, 267<=267, 1995<=1995, test 261<=400 | **pass** | measured by `Get-Content` and asserted in test `:255-260`. |
| 5 | Tests genuinely pin anchor retention + hover close lifecycle | **pass** | fake node replacement (`FakePortal.innerHTML` setter :54) + manual clock :61-81; `not.toBe` :137; `pending===1` no-stacking :172-174,201-203. |
| 6 | Lead gates re-run: test 152/1037, typecheck/build/check pass | **pass** | independently re-run by this reviewer this round; outputs in §3. |

## 2. N1 — anchor and clamp now survive every re-render

The prior defect was that `show()` wrote inline coordinates **after** `render()`, while `onPopoverClick()` called `render()` alone; `portal.innerHTML` replaced the node and dropped the coordinates. The fix stores the trigger rect once in `state.rect` (`agent-tools-ui.js:158`) and introduces `place()` (`:118-126`), called from `render()` (`:152`) after the innerHTML replacement (`:147`). `place()` recomputes the clamp from the **stored** rect and the new node's `offsetWidth`/`offsetHeight`, then writes both inline styles (`:124-125`). Because `state.rect` is data, not a live element reference, placement no longer depends on the trigger remaining mounted. `hide()` clears the cached rect/coords (`:116`). Pin, unpin, minimize and restore all reach `render()` via `onPopoverClick()` (`:143`), so all four keep the anchor.

The test does not merely assert a helper exists: `FakePortal.innerHTML` constructs a brand-new `FakePopover` on every assignment (test `:54`), and the state-transition test asserts `pinned).not.toBe(first)` (`:137`) before comparing `coords()` across all four replacements (`:139,144,148,152`). Clamp correctness is re-checked after replacement (`:162-163`) and the flip-to-left edge case is pinned (`:123,159`). This is a real regression test for N1.

## 3. N2 — one timer, delayed close, cancel on re-entry, pinned immune

`HOVER_CLOSE_MS=120` (`:10`) and a single `timer` (`:114`). `scheduleHoverClose()` (`:128-132`) no-ops outside `HOVER`, cancels any existing timer, then arms one timeout with a second in-callback mode guard. Host `pointerout` calls it instead of `hide()` (`:229`) — so the pointer can cross the 8px gap to the popover; popover `pointerleave` re-arms it (`:150`); `pointerenter` cancels (`:149`); re-hover `show()` cancels and re-arms (`:156,162`); pin/minimize cancel before changing mode (`:136`). Both halves of the D-236 hover description (`team/tools.json:254-259`) are now live, and pinned/unpinned states are immune through the mode guard rather than a caller-side check.

Tests verify delayed-vs-immediate close (`:168-181`), no stacked timers after re-arm/re-hover (`:172,201-203`), enter-cancel and leave-rearm (`:183-195`), and hover→pin reachability plus pinned immunity (`:212-227`). Genuine N2 coverage.

## 4. Gates re-run (this reviewer, not executor self-report)

| Command | Result observed |
|---|---|
| `pnpm test` | `Test Files  152 passed (152)` / `Tests  1037 passed (1037)` — exit 0 |
| `pnpm typecheck` | exit 0 |
| `pnpm build` | exit 0, `renderer contracts: ...dist\contracts -> ...src\desktop\renderer\contracts` |
| `pnpm check` | exit 0 — `version/layout/granularity/src-layout/shared navigation/role contracts OK`; 24 pre-existing G3/G6/G7 WARN, no new violation |

These match evidence §3 exactly. After the runs, `git diff --stat HEAD -- src tests` is empty — no tracked source or test file was altered by the gates or by this review.

## 5. L13 / budget / boundary notes

`createPopoverController()` is a single named factory, not a second lifecycle; `popoverApp()` remains the one production instance behind `if (app) return app;`. Source has exactly one `document.body.appendChild(portal)`, one controller instantiation, one `window.setTimeout`. The commit message records `Decision:` + `Why:` (L10) and the change is a revolutionary replacement with no legacy shim (D-237 intact). Line budgets were measured directly and are also asserted in the test.

**Residuals (non-blocking for this narrow recheck):** R1 real-browser L5/L6 item-checks remain — the fake DOM and manual clock prove the state machine and coordinate re-application, not real pointer ordering, the felt 120ms window, resize, or visual placement/z-order. R2 the exported controller is a future drift risk, currently guarded by source-count assertions. R3 position is captured once and does not follow a moving trigger (consistent with prior behavior; D-236 silent). R4 prior N3–N6, Q22/Q23, binding/approval data and the 13 `verification: declared` tools are out of scope and unchanged.

**Boundary:** This review clears the two prior request-changes findings and independently confirms the four gates. It is not acceptance: 验收 L5 (real DSH GUI) and 验收 L6 (用户点检) are still owed, and T-0034 / T-0031 remain open for Lead to close. I did not change any task status, task board, dispatch-log, evidence, source, test or config file.
