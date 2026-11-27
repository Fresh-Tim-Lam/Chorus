---
reviewer: "dev-reviewer"
task: "T-0042 / D-241 — design-feasibility review of commit d26915b (ADR-0030 §15) and evidence evidence/AGENT-UI-ANNOTATIONS-001/t0042-adr0030-chorus-adapted-rework.md; read-only, this verdict is the sole write"
review_task: "Independent read-only dev review of commit d26915b, ADR-0030 §15 (:335-442) and §14 (D-240), D-241 (decisions.md:235), the D-241 rejection note, and current popover source read-only. Verify: no guide SVG/computation; controller ≤300 after guide removal; shell.css ≤1995; no new direct content .js; rAF drag strategy (coordinate slot / frame commit / ≤1 position write per frame / final flush) implementable and testable; performance criteria (p95≤16.7ms, 0 >50ms long task, ≤2 dropped frames, ≤1 frame drift) measurable with a Lead-fixed environment; Q8 token owner and Q9 environment explicit; no product code changed; identify implementation blockers."
risk: R1
verdict: approve   # design feasibility only — NOT implementation approval, NOT task/task-closure approval, NOT 验收 L0-L6 acceptance
checklist:
  acceptance: pass       # every asked feasibility item checked against commit + live source; see §1-§7
  evidence: pass         # t0042 self-check matches git numstat/line counts; no acceptance/closure overclaim
  scope: pass            # d26915b = ADR +109/0, evidence +59/0; zero src/tests/CSS/todo/state/index hunks
  gate: unclear          # design-only: no product implementation to gate; 验收 L0-L4 N/A this round
  regression: unclear    # guide/rAF runtime behavior not exercised; 验收 L5 trace + L6 user point-check remain
reasons:
  - "Commit scope (check scope) PASS: git show --stat/numstat d26915b = docs/design/0030-popover-covenant-style.md (+109/-0) and evidence/.../t0042-adr0030-chorus-adapted-rework.md (+59/-0) only; git diff --numstat = 109 0 / 59 0. Decision:/Why: present in commit message (L10). git diff d26915b..HEAD -- src tests shell.css package.json is empty; no product code changed in this round or the follow-up bookkeeping commit 15f6cc9 (board/evidence README/dispatch-log only)."
  - "No guide SVG/computation (check 1) PASS as design: §15.0 S2/S3/S4 + §15.2 explicitly retire #insp-guides SVG, guidesMarkup(), updateGuides(), guideGeometry(), the border=head=anchor=guide color chain (reduced to border=head), and z=49; markup/controller/geometry/CSS locations are named for deletion. Live guide residue to remove at implementation: controller.js:4,7,22,36,59-67,82; geometry.js:9,110-130; markup.js:45-48; shell.css:978-979; tests/unit/t0040-popover.test.ts:24-41,125-134 and t0041:255 pin the guide behavior/z=49."
  - "Controller ≤300 after guide removal (check 2) PASS with tight margin: live controller.js = 285 lines. Removing guide code frees ~13-14 lines (guideGeometry/guidesMarkup/PALETTE imports, guidesMarkup injection, line() helper, updateGuides() body + call). The §15.3 rAF pipeline needs ~30-35 lines (coordinate slot, rAF guard/scheduler, frame callback, final flush) if it reuses the existing place() as the single write point and one generic frame-commit helper shared by drag and resize; projected ≈290-295 ≤300. Feasible but with only ~5-10 lines of headroom: a naïve implementation with separate drag/resize rAF callbacks plus transform bookkeeping can exceed 300. Risk, not blocker; re-measure at implementation."
  - "shell.css ≤1995 / no new direct content .js (checks 3-4) PASS: live shell.css = 1993 (≤1995, 2 lines below cap; removing .cvn-guides/:978-979 adds headroom), ratchet requires net non-increase. content/ direct .js = exactly 10/10 (= DIRECT_HARD_LIMIT, scripts/src-layout-core.mjs:12/:139-142); all new code stays in content/popover/ (4 .js + five-section README, each module ≤300). D-240's 'agent-tools-ui.js 243/300, shell.css 1995/1995' figures are stale vs live 166/300 and 1993 — non-blocking, more headroom than the decision assumed."
  - "rAF strategy implementable (check 5) PASS: pure helpers dragPosition()/clampPosition()/resizeSize() already exist at geometry.js:49-83 and are unit-pinned; controller is the sole DOM writer. §15.3 is a coherent sequence: pointerdown capture + 3px threshold; pointermove writes one overwrite coordinate slot and schedules one rAF (no DOM/state/layout work); frame callback computes position, commits state.left/top/dragging, performs at most one left/top (or translate3d) write on a stable node; width/height/zIndex excluded from the frame path; pointerup/cancel/lostpointercapture flush a pending frame before release; keyboard path stays immediate. No forced layout in the frame path (viewport() reads window.innerWidth/Height, not getBoundingClientRect/offset*/scroll*)."
  - "Testability (check 5, conditional) PARTIAL: pure geometry is already covered by t0040; controller rAF cadence is not testable with the current fake DOM — t0041-popover-focus-color-scroll.test.ts:121-147 stubs window with setTimeout/clearTimeout but NO requestAnimationFrame/cancelAnimationFrame. The implementer must add an rAF stub to the fake window and new tests for slot overwrite/coalescing, one write per frame, final flush, and no layout reads; otherwise L1 cannot catch a regression to synchronous per-event place(). ADR §15.6 correctly relies on L5 DevTools trace for the perf proof. Dispatch prerequisite, not a design blocker."
  - "Performance measurability (check 6, conditional) PARTIAL: each metric has a standard browser source (rAF/compositor frame timestamps for p95; PerformanceObserver 'longtask' for >50ms; frame trace for consecutive drops; rendered left/top vs pointer-derived target for ≤1-frame drift). No perf harness exists in package.json (only bench:n1 CLI orchestration), so Lead must supply one. Two measurement-spec gaps must be closed in Q9 pre-registration: (i) '≥60 pointermove over 2s' is ≤30/s — if p95 is computed from on-demand rAF callbacks instead of compositor frames, cadence reads ~33ms and falsely fails; define the frame-interval source (DevTools/compositor frames) or require ≥60 moves/s; (ii) percentile method and timestamp source must be fixed before comparing runs. Measurable in principle; not infeasible."
  - "Q8/Q9 explicit (check 7) PASS at current workspace state, with provenance caveat: ADR §15.7 (:430-431) still lists Q8/Q9 OPEN, and the commit's own evidence only says '需 Lead / design-lead 确认' and '由 Lead 固定' — owners were NOT explicit inside d26915b. D-242 (decisions.md:236, added after this commit) makes them explicit: Q8 = visual-designer proposes + design-lead reviews, Lead guards R1 if needed, dev-implementer must not invent tokens/geometry; Q9 = Lead fixes reference environment (device/Electron/DPR/frame-stat口径) and pre-registers before 验收 L5, no cross-environment comparison without baseline; Q10 = user at L6. Doc-sync nit: §15.7 does not yet cross-reference D-242."
  - "No implementation blocker found (check 8) PASS: no fatal design contradiction. Five dispatch prerequisites are listed in §8 and must be carried in the implementation task; none requires reopening the ADR."
evidence_refs:
  - "d26915b3ff3b8c6f85867b7347ead2c54452721f (git show --stat/--format=fuller + --numstat; ADR +109/0, evidence +59/0; Decision:/Why: present)"
  - "git diff d26915b..HEAD -- src tests shell.css package.json (empty); 15f6cc9 --stat (board/evidence README/dispatch-log only)"
  - "docs/design/0030-popover-covenant-style.md §14 :258-333 (D-240 file plan, CSS ratchet, canonical z map), §15 :335-442 (S1-S5, §15.2 guide deletion, §15.3 rAF pipeline, §15.6 perf gates, §15.7 Q8-Q10, §15.8 Decision/Why)"
  - "todo/decisions.md D-240 :234, D-241 :235, D-242 :236 (Q8/Q9 owner assignment)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0042-adr0030-chorus-adapted-rework.md (:1-59), popover-l6-rework-d241.md (:1-32)"
  - "src/desktop/renderer/shell/content/popover/{controller.js:1-285, geometry.js:1-168, markup.js:1-48, state.js:1-62, README.md:1-41}; shell.css:978-979; agent-tools-ui.js (166 lines, ≤300)"
  - "tests/unit/t0040-popover.test.ts:24-41,125-134,211-227; tests/unit/t0041-popover-focus-color-scroll.test.ts:121-147,259-272 (fake DOM has no rAF; guide/z=49 assertions)"
  - "scripts/src-layout-core.mjs:9,11-12,126-160 (README_SECTIONS, G3 6/10, G4 300/400); package.json:15-28 (no perf harness)"
  - "docs/conventions/review-protocol.md:38-45,46-68,82; AGENTS.md §0.5 L10/L12/L13, §4 验收 L0-L6"
notes:
  - "Dispatch prerequisite P1 (test rewrite, must-do): §15.2 deletes guideGeometry/guidesMarkup/Z_INDEX.GUIDES/z=49, but t0040 test imports them (:8,:13), pins Z_INDEX with GUIDES:49 (:24-31), asserts .cvn-guides z=49 (:37), and tests guideGeometry/guidesMarkup (:125-134); t0041:255 pins .cvn-guides z=49. Implementation must rewrite these assertions in the same commit or L1 fails. ADR §14.2 already names the analogous t0031 rewrite; §15 does not name these — add them to the dispatch单."
  - "Dispatch prerequisite P2 (test harness): add requestAnimationFrame/cancelAnimationFrame stubs to the t0041 fake window and add deterministic tests for coordinate-slot overwrite/coalescing, ≤1 position write per frame, final flush on pointerup/cancel, and absence of layout reads in the frame callback."
  - "Dispatch prerequisite P3 (budget): keep controller.js ≤300 using one shared frame-commit helper and the existing place() as the single write point; re-measure all four modules, shell.css and content/ counts at implementation. Do not re-baseline or register G3 debt."
  - "Dispatch prerequisite P4 (token values): D-242 assigns Q8 to visual-designer proposal + design-lead review; dev-implementer must not invent Chorus-native token/geometry values (§15.1). Visual implementation cannot finalize until those values are delivered."
  - "Dispatch prerequisite P5 (measurement): Lead fixes the Q9 reference environment and pre-registers metric definitions before 验收 L5, explicitly defining the frame-interval source, percentile method and pointermove rate; a perf trace harness must be supplied (none exists today)."
  - "Measurement caution (non-blocking): '≥60 pointermove over 2s' is below 60 Hz; if p95 is read from controller rAF callbacks rather than compositor frames the criterion mis-fires. Fix in Q9 pre-registration, not by weakening the acceptance number."
  - "Provenance caveat: explicit Q8/Q9 ownership comes from D-242, which postdates the reviewed commit; §15.7 still reads OPEN. This is accurate (values remain open) but the ADR does not point at D-242 — harmless doc-sync nit."
  - "Workspace discipline: many unrelated uncommitted files from other agents were present; none were staged, modified, or attributed to this review. This reviewer wrote only this verdict file."
  - "Boundary: this R1 dev review approves design feasibility only. It does not approve implementation, does not accept 验收 L0-L6 (L5 real DSH session trace and L6 user point-check remain Lead/user-run), does not close T-0042 / T-0035 / D-239, and marks no task complete. T-0035 L6 stays failed until the rework is re-reviewed and user-accepted."
---

# REV-T-0042 — dev-reviewer verdict (design feasibility)

> Scope: read-only review of commit `d26915b`, ADR-0030 §15 (:335–442) and §14 (D-240), D-241 (D-242 for Q8/Q9), the evidence note, and current popover source. **Nothing was modified except this verdict file.**
> Verdict: **approve** for design feasibility. This is **not** implementation approval, **not** a task-closure approval, and **not** 验收 L0–L6 acceptance. No task is marked complete.

## 1. Commit scope and append-only discipline — pass

`d26915b` contains exactly two files: ADR +109/−0 and evidence +59/−0; §15 begins at line 335, after §14 ends at 333, so §1–§14 remain verbatim. `git diff d26915b..HEAD -- src tests shell.css package.json` is empty, and the follow-up bookkeeping commit `15f6cc9` touches only board/evidence README/dispatch-log. **No product code changed.** The commit message carries `Decision:` / `Why:` (L10). The evidence's self-check (only two paths, no product/CSS/test/todo/state/index changes) matches the measured diff.

## 2. D-240 constraints — pass

| Constraint | Live measurement | Result |
|---|---|---|
| No guide SVG / computation | §15.0 S2/S3/S4 + §15.2 mandate deletion of `#insp-guides`, `guidesMarkup()`, `updateGuides()`, `guideGeometry()`, guide color chain, z=49 | pass (design) |
| controller ≤300 after guide removal | 285 now; −13/14 guide lines, +30/35 rAF lines ⇒ ≈290–295 | pass, tight |
| shell.css ≤1995, net non-increase | 1993 now; guide CSS at :978–979 removable | pass |
| No new direct `content/` `.js` | 10/10 (= G3 hard limit); new code in `content/popover/` (4 .js + README) | pass |

Guide residue the implementation task must delete: `controller.js:4,7,22,36,59-67,82`; `geometry.js:9,110-130`; `markup.js:45-48`; `shell.css:978-979`. Current D-240 figures (243/300, 1995/1995) are stale but only give *more* headroom — non-blocking.

## 3. rAF drag strategy — implementable; testability conditional

The pipeline in §15.3 is coherent and fits the existing architecture: pure `dragPosition()` / `clampPosition()` / `resizeSize()` already exist (`geometry.js:49–83`) and are unit-pinned; the controller is the only DOM writer. Overwrite coordinate slot → single rAF guard → frame callback computes and commits `state.left/top/dragging` with at most one `left/top` (or `translate3d`) write → width/height/zIndex excluded → final flush on `pointerup`/`pointercancel`/`lostpointercapture`. No `getBoundingClientRect()` / `offset*` / `scroll*` read enters the frame path (`viewport()` reads `window.innerWidth/Height`). Keyboard stays immediate per §13.1.

**Testability gap (P2):** the `t0041` fake DOM (`:121–147`) has no `requestAnimationFrame`/`cancelAnimationFrame`, and no test exercises the frame cadence. The design is testable, but the implementation task must add the rAF stub and deterministic coalescing / one-write / final-flush / no-layout-read tests; otherwise L1 cannot catch a synchronous-place regression.

## 4. Performance acceptance — measurable in principle; two pre-registration gaps

p95 frame interval, 0 >50 ms long tasks, ≤2 consecutive dropped frames and ≤1-frame position drift all have standard browser trace sources. However:

- No perf harness exists in `package.json` (only `bench:n1` for CLI orchestration); Lead must supply one.
- “≥60 pointermove over 2 s” is ≤30/s. If p95 is read from on-demand controller rAF callbacks rather than compositor frames, the observed cadence is ~33 ms and the criterion falsely fails. Q9 pre-registration must define the frame-interval source (DevTools/compositor frames) and percentile method, or require ≥60 moves/s. Fix the measurement spec, not the threshold.

## 5. Q8 / Q9 ownership — explicit at current state, provenance caveat

At `d26915b`, §15.7 still marks Q8/Q9 OPEN and the evidence only implies owners. **D-242** (`decisions.md:236`, added after this commit) makes them explicit: Q8 = visual-designer proposes + design-lead reviews (Lead R1 if needed; implementer must not invent tokens/geometry); Q9 = Lead fixes the reference environment and pre-registers before L5; Q10 = user at L6. §15.7 does not cross-reference D-242 — accurate (values remain open) but a doc-sync nit.

## 6. Implementation blockers — none fatal; five dispatch prerequisites

No design contradiction blocks implementation. The implementation dispatch must carry:

1. **P1 test rewrite** — `t0040:24-41,125-134` and `t0041:255` pin guide behavior/z=49; rewrite in the same commit or L1 fails.
2. **P2 rAF test harness** — stub rAF; add coalescing / one-write / final-flush / no-layout-read tests.
3. **P3 budget** — one shared frame-commit helper + `place()` as single write point; re-measure ≤300 / ≤1995 / 10/10; no re-baseline.
4. **P4 token values** — D-242 owners must deliver Chorus-native values before visual implementation.
5. **P5 measurement** — Lead fixes Q9 environment and pre-registers metric definitions (incl. frame-interval source and pointermove rate) before L5.

## 7. Boundary

This R1 review approves design feasibility only. It does not accept 验收 L0–L6 — L0/L1/L4 and the G3 check remain Lead-run gates, L5 requires a real DSH session with trace, and L6 remains the user's point-check. It does not close T-0042/T-0035/D-239 and marks no task complete; T-0035 L6 stays failed until the rework is re-reviewed and user-accepted.
