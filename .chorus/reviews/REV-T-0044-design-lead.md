---
reviewer: "design-lead"
task: "T-0044 / D-241/D-242/D-243 — design-lead review of implementation commits 462a1ec + e0a0a52; this verdict file is the sole write"
review_task: "Read-only design review of commits 462a1ec (feat: Chorus-native smooth popover) and e0a0a52 (evidence hash re-anchor), evidence/AGENT-UI-ANNOTATIONS-001/t0044-chorus-native-smooth-popover.md, ADR-0030 §15–§16, todo/decisions.md D-241/D-242/D-243, prior REV-T-0043-design-lead.md (Q11 = light solid tint) / REV-T-0043-dev-reviewer.md, t0043-review-gate.json, l5-drag-performance-preregistration-d243.md, and the current popover source/tests. Verify: Chorus-native tokens/geometry (not Covenant copy); Q11 light solid tint with no gradient; guide/connector visual AND computation fully removed; no-guide z map preserved; rAF smooth-drag strategy; T-0041 focus/identity/body-scroll fixes; readonly provable content; remaining ambiguities honestly left to 验收 L5/L6."
risk: R1
verdict: approve   # design compliance of the requested checks; NOT implementation acceptance, NOT a gate result, NOT task/D-239/D-241/D-242/D-243 closure
checklist:
  reviewed_artifacts_verified: pass      # HEAD b83fd51; 462a1ec = 13 files (+681/-219), e0a0a52 = evidence hash only; no ADR/todo/state/index/product-outside-scope hunks
  chorus_native_tokens_geometry: pass    # §16.2/§16.3 values all from ui/tokens.css/shell.css precedent; no Covenant palette/360/38/10/2px/shadow/type-scale/280x200; --popover-identity local (absent from tokens.css), 3 semantic tokens only
  q11_light_solid_tint_no_gradient: pass # .cvn-head background = color-mix(in srgb, var(--popover-identity) 12%, var(--color-bg-raised)); no gradient in popover CSS/markup; negative tests assert this
  guide_removed_visual_and_computation: pass # guidesMarkup/guideGeometry/updateGuides/GUIDES:49/.cvn-guides/.cvn-guide-line/#insp-guides all deleted from 5 modules + shell.css; negative test across every module + CSS
  no_guide_z_map_preserved: pass         # Z_INDEX = exactly {20,40,41,42,50,60,100,300,301}, frozen, no 49; CSS .cvn-win=50 / [data-dragging]=60; test asserts exact map
  raf_smooth_drag: pass                  # one-shot slot + rAF coalescing + frame-boundary single left/top write + final flush; pointermove schedules only, zero layout reads/render/DOM rebuild; keyboard sync fallback retained
  t0041_focus_identity_scroll: pass      # focusHead/returnFocus/isControl, --popover-identity chain, .cvn-body scroll exclusion in onViewport; t0041 suite retained (8 tests pass in spot check)
  readonly_provable_content: pass        # toolDetailMarkup renders 7 provable fields only, 未记录 on missing, escapeHtml + redactEvidencePath (no absolute host path), no write-back; verify = local visual toggle only (disclosed)
  l5_l6_honesty: pass                    # evidence §4/§5 explicitly: not closed, self-reported gates need Lead re-run, D-243 L5 harness/perf unrun, L5/L6 not done, Agent not judging feel, Q2/Q9/Q10 open, T-0035 L6 still failed
  evidence_honest: pass                  # line counts/affected files match git; stale self-referential hash 4e6978e corrected to real 462a1ec by e0a0a52; boundary matches diff
  scope_two_paths_only: pass             # this review writes only this verdict file; no source/CSS/test/todo/state/index modified
  gate: unclear                          # design-only reviewer: did NOT run full L0/L1/L4 or pnpm check; 5 popover test files spot-checked (70 tests pass). Lead must re-run and paste output
  regression: unclear                    # guide removal / rAF runtime behavior not exercised in a real DSH session; 验收 L5 trace + 验收 L6 user point-check remain owed
blockers: []
non_blocking_notes:
  - "N1 — geometry.js:38 retains CASCADE:18 + cascadeOffset(); ADR §15.1's '不得逐项照搬' list names '18px 级联'. Pre-existing and currently inert (single window, index=1 → offset 0), not introduced by T-0044. If multi-window is implemented, re-derive from a Chorus spacing token (or re-review) rather than keep the Covenant number."
  - "N2 — Two comments still cite Covenant as the value source: state.js:7 'HOVER_CLOSE_MS = 120; // Covenant: ...' and controller.js:47 'Covenant §4.3: a 260ms seal...'. Values are correct under current rules (120ms = --dur-fast; 260ms seal retained by §4/§15.3), but D-237/L13 says history belongs in ADR/evidence, not current config; re-anchor the comments to ADR §16.6 / §15.3 wording."
  - "N3 — ADR §16.6 specifies a 120ms reverse close animation; implementation removes the node instantly. Evidence §5 discloses this and defers it to L6 ('若要求退场过渡需另立决策'). Honest, but a real §16.6 deviation — treat as a separate decision if L6 asks for exit transition."
  - "N4 — §16.4 wants identity assigned by stable kind/id key; implementation rotates by occupancy order. Evidence §5 discloses it; stable within a session, but same-object cross-session constancy is not guaranteed. Non-blocking until L6/§16.4 follow-up."
  - "N5 — Gate self-report (pnpm test 156 files/1089 tests, typecheck/build/check green) was not re-run in full by this reviewer; a targeted run of t0040/t0041/t0044/t0031/t0034 passed 70/70 tests. Self-report is not acceptance: Lead must re-run 验收 L0/L1/L4 + pnpm check and paste output."
  - "N6 — Informational (positive): evidence originally pointed at orphaned pre-amend hash 4e6978e; e0a0a52 re-anchored it to real 462a1ec. Verified 4e6978e and 462a1ec differ only by one evidence line, so the final anchor is correct and the bookkeeping is honest."
reasons:
  - "Chorus-native (PASS): shell.css popover block is fully token-derived — width calc(--space-12*10)=320, min 288, max min(--space-12*14,100vw-2*--space-4)=448, head calc(--btn-height-md+--space-4)=40, minimized 42, body padding 12/16/16, border 1px --color-border-strong, radius --panel-radius, --shadow-2, opaque --color-bg-raised, focus ring --color-focus-ring 2px+2px; PALETTE = 3 existing semantic tokens; --popover-identity is absent from tokens.css (no new global token, R1 gate respected). Covenant hex/shadow/type-scale/360/38/10/2/280x200 are gone from the popover block and negated in tests."
  - "Q11 (PASS): design-lead's REV-T-0043 ruling (light solid tint) is implemented verbatim: color-mix(in srgb, var(--popover-identity) 12%, var(--color-bg-raised)); no gradient, no hardcoded blue, no .16/62% stops. markup.js no longer injects --cvn-head-bg; t0041 replaced gradient assertions with Q11 assertions."
  - "Guide deletion (PASS): full L13 revolutionary removal — no guide SVG node injected, no guideGeometry/updateGuides/guidesMarkup functions, no GUIDES:49 constant, no .cvn-guides/.cvn-guide-line CSS; t0040 adds identifier-level negative assertions over all 5 popover modules + CSS. The §16.3 identity bar is window chrome, not a canvas connector."
  - "z map (PASS): canonical 9-value map preserved and frozen; 49 retired and asserted absent in both JS map and CSS; popover band 50/60 unchanged; zIndex is no longer written inline from JS (comes from CSS [data-dragging])."
  - "rAF drag (PASS): frame.js implements an overwrite-only slot with at most one pending rAF; pointermove only calls frame.schedule(); commitDrag does dragPosition+clampPosition then exactly two writes (left/top), no width/height/zIndex, no getBoundingClientRect/offset*/scroll*, no render/innerHTML/appendChild; endDrag flushes before releasing capture; resize uses the same coalescer; keyboard remains synchronous. t0044's 9 tests prove coalescing, last-coordinate-wins, single write, zero layout reads and final flush."
  - "T-0041 + readonly (PASS): focus ownership and body-scroll exclusion survive; detail body is a read-only projection of provable fields with path de-hosting; the 'verify' control is a local visual state only and the evidence says so."
  - "Honesty (PASS): evidence marks itself implementation-written-gates-green-re-review-pending-not-accepted; §4/§5 explicitly leave D-243 L5 perf (compositor frame source, ≥120 moves/s, p95≤16.7ms), 验收 L5 real session and 验收 L6 user feel unrun; Q1/Q3–Q6 default, Q2 OPEN, Q7 RESOLVED, Q9/Q10 open; T-0035 L6 still failed; multi-window/cascade/colour-memory not implemented. No closure or acceptance overclaim."
evidence_refs:
  - "git log --oneline -15; git show --stat --format=fuller 462a1ec (13 files, +681/-219, Decision:/Why: present); git show e0a0a52 (evidence hash re-anchor); git diff 4e6978e..462a1ec (1 evidence line); git status --short (no source/CSS/test/todo edits by this reviewer)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0044-chorus-native-smooth-popover.md (:1-62; §1 budgets :10-27, §2 requirement mapping :29-36, §3 gates :38-47, §4 boundaries :49-54, §5 risks :56-62)"
  - "docs/design/0030-popover-covenant-style.md §15 (:335-442; S1-S5, §15.2 guide deletion, §15.3 rAF, §15.4 retained T-0041/z map, §15.6 L5/L6 gates) and §16 (:443-569; §16.2 token map, §16.3 geometry, §16.4 identity/Q11, §16.5 compatibility, §16.6 motion, §16.7 open questions)"
  - "todo/decisions.md D-241 (:235), D-242 (:236), D-243 (:237); evidence/l5-drag-performance-preregistration-d243.md (:1-41); evidence/t0043-review-gate.json (:1-27)"
  - ".chorus/reviews/REV-T-0043-design-lead.md (Q11 = LIGHT SOLID TINT, effect at :37/:92) and REV-T-0043-dev-reviewer.md (design feasibility only, P1-P7)"
  - "src/desktop/renderer/shell/content/popover/{frame.js:1-42, geometry.js:1-140, markup.js:1-42, controller.js:1-295, state.js:1-62, README.md:1-42}; agent-tools-ui.js:166; shell.css popover block :953-981"
  - "tests/unit/t0044-popover-smooth-drag.test.ts (:1-341), t0040-popover.test.ts (:27-56 negative guide/z/token assertions), t0041-popover-focus-color-scroll.test.ts (:236-270 Q11 assertions), t0031/t0034 rewrites"
  - "Spot check: pnpm exec vitest run on the 5 popover test files → 5 files / 70 tests passed (2026-11-27); NOT the full suite and NOT a Lead-run gate"
  - "AGENTS.md §0.5 L10/L12/L13, §4 验收 L0-L6; docs/conventions/review-protocol.md §4-§6 (review ≠ acceptance)"
---

# REV-T-0044 — design-lead verdict (implementation design compliance)

> Scope: read-only review of commits `462a1ec` + `e0a0a52` against ADR-0030 §15–§16, D-241/D-242/D-243, the T-0044 evidence, the T-0043 design-lead Q11 ruling and the current source/tests. **Nothing was modified except this verdict file.**
> Verdict: **approve** for design compliance of the requested checks. Zero blockers; six non-blocking notes N1–N6. This is **not** implementation acceptance, **not** a gate result, and does **not** close T-0044 / D-239 / D-241 / D-242 / D-243, mark any task complete, or substitute for 验收 L0–L6 (especially 验收 L5 real-session and 验收 L6 user point-check).

## 1. Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Chorus-native tokens/geometry, not Covenant copy | pass | shell.css `.cvn-*` block is token-derived (320/288/448/40/42/12/16/16/160/12px/1px/`--shadow-2`); PALETTE = 3 semantic tokens; `--popover-identity` not in `tokens.css`; Covenant hex/360/38/10/2/280×200/shadow/type-scale negated in t0040. |
| 2 | Q11 light solid tint, no gradient | pass | `.cvn-head` = `color-mix(in srgb, var(--popover-identity) 12%, var(--color-bg-raised))`; no gradient in popover CSS or markup; t0041 asserts `no gradient`, `no #rrggbb`, no `.16/62%` stops. |
| 3 | Guide/connector visual **and** computation fully removed | pass | `guidesMarkup` / `guideGeometry` / `updateGuides` / `GUIDES:49` / `.cvn-guides` / `.cvn-guide-line` / `#insp-guides` all deleted from the 5 modules and CSS, no shim; t0040 negative assertions over every module + CSS. |
| 4 | No-guide z map preserved | pass | `Z_INDEX` frozen = {20,40,41,42,50,60,100,300,301}, no 49; `.cvn-win`=50, `[data-dragging]`=60; zIndex no longer written from JS. |
| 5 | rAF smooth-drag strategy | pass | One-shot slot + rAF coalescing + single `left/top` write at frame boundary + final flush before capture release; pointermove schedules only; zero layout reads / render / DOM rebuild in frame path; keyboard sync fallback retained. t0044: 9 tests pass. |
| 6 | T-0041 focus / identity / body-scroll fixes | pass | `focusHead()` on click-open, `returnFocus` on hide, `isControl` guard, `.cvn-body` scroll exclusion in `onViewport`; identity chain via `--popover-identity`; t0041 suite retained (8 tests pass). |
| 7 | Readonly provable content | pass | `toolDetailMarkup` renders 7 provable fields, `未记录` on missing, `escapeHtml` + `redactEvidencePath`, no write-back; `verify` is a local visual toggle only (disclosed in evidence §5). |
| 8 | Remaining ambiguities honestly L5/L6 | pass | Evidence §4/§5: not closed, gates self-reported need Lead re-run, D-243 L5 harness/perf unrun, L5/L6 not done, Agent not judging feel, Q2/Q9/Q10 open, T-0035 L6 still failed, multi-window not implemented. |

## 2. Design-lead assessment

This is the first implementation of the §15–§16 design line, and it follows the ruling rather than reverting to the rejected Covenant baseline. The three user-level L6 objections are each answered at the code level: "照抄" → all literal palette/geometry/shadow/type values replaced by Chorus token derivations; "连线" → guide visual *and* its geometry/update path deleted with no compatibility shim; "卡顿" → pointermove reduced to a one-shot coordinate slot with rAF frame-boundary commit and a final flush. Q11 was implemented as the design-lead ruled (light solid `color-mix` tint), not the historical gradient. The no-guide z band, T-0041 focus/identity/scroll semantics and the read-only body are preserved. The evidence is candid about what it is: an implementation with green self-reported gates awaiting re-review, not an accepted result.

The only residuals are the six non-blocking notes in the frontmatter. N1/N2 are source-history hygiene (a dead `CASCADE:18` constant and two Covenant-attributed comments) that do not change any value; N3/N4 are honest, disclosed deviations from §16.6's exit animation and §16.4's stable-key identity assignment; N5 is the standing rule that self-reported gates are not acceptance; N6 records that the originally stale evidence hash was correctly re-anchored.

## 3. Non-blocking notes to carry forward

- **N1** — `geometry.js:38` `CASCADE:18` / `cascadeOffset()` (inert, single window) is a Covenant literal named in §15.1's "do not copy" list; re-derive when multi-window is implemented.
- **N2** — `state.js:7` and `controller.js:47` still cite Covenant as the source of 120ms / 260ms; values are correct tokens/retained semantics, but re-anchor comments to ADR §16.6 / §15.3 per D-237/L13.
- **N3** — No 120ms close animation (ADR §16.6); evidence discloses and defers to L6. Separate decision if wanted.
- **N4** — Identity rotates by occupancy, not by stable kind/id key (§16.4); same-object cross-session constancy is not guaranteed; disclosed.
- **N5** — Full gates not re-run by this reviewer (70/70 targeted tests passed as spot check only). Lead must re-run 验收 L0/L1/L4 + `pnpm check` and paste output.
- **N6** — Informational: evidence hash corrected from orphaned `4e6978e` to real `462a1ec` in `e0a0a52`; verified correct.

## 4. Boundary of this verdict

Per `docs/conventions/review-protocol.md` and `AGENTS.md`, this approves **design compliance of the requested checks only**. It does not replace 验收 L0–L6, validate real Electron pointer-capture sequences or compositor frame timings (D-243 references an L5 harness that does not yet exist in `package.json`), validate visual appearance, or stand in for the user's 验收 L6 point-check ("一眼 Chorus / 无连线 / 拖拽流畅"). T-0044, D-239, D-241, D-242 and D-243 stay open; T-0035 L6 remains failed until the rework is accepted by the user. **No task was marked complete, and nothing was modified except this verdict file.**
