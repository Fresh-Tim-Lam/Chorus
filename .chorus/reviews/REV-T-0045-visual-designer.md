---
reviewer: "visual-designer"
task: "T-0045 / D-244 — visual-fidelity review; this verdict file is the sole write"
review_task: "Read-only review of commits 64c91eb (fix popover: keep persistent windows alive on hover; remove verify) and 2712bcb (evidence commit-hash record), evidence/AGENT-UI-ANNOTATIONS-001/t0045-popover-hover-persistence.md and popover-hover-state-bug-d244.md, decisions.md D-244 (:238), prior REV-T-0044-visual-designer.md, against current src/desktop/renderer/shell/content/popover/{markup,state,controller}.js, agent-tools-ui.js :135-167, shell.css :953-980 and tests/unit/t0045-popover-hover-persistence.test.ts. Check: no 核验/verify control in rendered markup or CSS; .cvn-pin.is-on is a legitimate pin state, not a verify remnant; no character-glyph redesign (art team owns buttons); Chorus-native visual language / Q11 tint / no guide / gradient / literal Covenant copy unchanged; persistent-window protection introduces no visual regression; L5/L6 residuals honest."
risk: R1
verdict: approve   # visual fidelity of the requested static checks passes; NOT implementation acceptance, NOT a gate result, NOT task/D-239 closure
checklist:
  reviewed_artifacts_unchanged: pass      # HEAD=427d1d2 (dispatch-log only after 2712bcb); no working-tree delta in any reviewed popover module, agent-tools-ui.js, shell.css, t0045 test/evidence
  no_verify_control_rendered: pass        # markup.js has no 核验 button; controller.js no 'verify' action branch; state.js no `verified` field/reducer; shell.css `.cvn-btn.is-on` deleted; t0045 test asserts all four negatives
  pin_is_on_legitimate: pass              # `.cvn-pin.is-on` + `::after` CSS retained verbatim (not `.cvn-btn.is-on`); markup applies `is-on` from `pinned` lifecycle with aria-pressed — pin-state affordance, not verify remnant
  no_glyph_redesign: pass                 # 64c91eb markup diff deletes exactly one node (verify); pin 📌 / copy 复制 / minimize —·▢ / close × / grip ⋮ unchanged; no class/text/font/layout rework of remaining buttons
  chorus_native_visual_language: pass     # only CSS delta is removal of `.cvn-btn.is-on`; geometry, head, grip, dot, title, body, resize, z (50/60), focus ring untouched; no Covenant 360/38/10/2px/280x200 introduced
  q11_tint_unchanged: pass                # shell.css:957 `.cvn-head` background = color-mix(in srgb, var(--popover-identity) 12%, var(--color-bg-raised)) — exactly REV-T-0043/REV-T-0044 Q11 light solid tint; no gradient stops
  no_guide_gradient_covenant_copy: pass   # shell.css:953 comment still no guide/connector; markup.js:1 no guide/gradient; geometry.js:3 guides=49 retired; state.js:7 Covenant 120ms comment pre-existing historical anchor, not edited by T-0045 and not rendered copy
  persistent_window_no_visual_regression: pass  # gating is logic-only (isPersistent + transient guard + effectiveMode close guard); node identity, markup string, left/top and pending-timer count asserted unchanged across unpinned/pinned/minimized; no ghost/duplicate/re-styled node; only intended visual delta = verify button deletion
  honest_l5_l6_residuals: pass            # evidence §4 gates self-reported (Lead re-run required); §5 states L5 real DSH session + L6 user point-check not done, fake DOM + manual clock ≠ browser pointer path, multi-window unimplemented, D-241/242/243 constraints unchanged
  scope_single_write: pass                # only this verdict file written; no product code, CSS, tests, evidence, ADR, task board or dispatch-log touched
  gate: not_run                           # visual/static review only; L0/L1/pnpm check/L4 Lead re-run, L5 real-session trace and L6 user point-check still owed
  regression: not_applicable              # static visual review; no runtime delta introduced by this review
blockers: []
non_blocking_notes:
  - "N1 (carried from REV-T-0044) — ADR §16.3's 4px left identity strip is still not rendered; identity chain remains border/head tint/dot/resize handle. Unchanged by T-0045; clarify at L6, do not patch silently."
  - "N2 (carried) — §16.6's 120ms exit animation remains absent (instant node removal on close). Unchanged by T-0045; needs its own decision if L6 asks."
  - "N3 (carried) — popover-specific `prefers-reduced-motion` / `forced-colors` rules still exist in shell.css :979-980 but are not asserted by a popover-specific unit test; t0045 adds no such assertion. Add a narrow test if regression safety is desired."
  - "N4 (carried) — `pickColor` remains occupancy-ordered rather than keyed by object kind/id as §16.4 suggests; only single-window implemented. Multi-window L6 may reopen."
  - "N5 (carried) — grip uses the ⋮ glyph inside a 6×16px box rather than 3 CSS-drawn dots; visual-equivalent precision nit, unchanged by T-0045."
  - "N6 (carried) — state.js:7 comment 'Covenant: HOVER_CLOSE_MS=120' is a historical anchor, not rendered copy or a visual literal; T-0045 did not touch it."
  - "N7 — Verify-button deletion is an intentional visual change (one fewer header button, narrower button row). It is an approved D-244 removal, not a regression; if L6 expects the old header composition, treat as a new decision rather than restoring the control."
---

# REV-T-0045 — visual-designer verdict (visual fidelity)

> Scope: read-only visual review. **Nothing was modified except this verdict file.**
> Verdict: **approve** for the requested visual-fidelity checks. Zero blockers; seven non-blocking notes (N1–N7, six carried from T-0044 plus one D-244-specific). This is **not** implementation acceptance, **not** a gate result, and does **not** close T-0045 / D-239 / D-244, mark any task complete, or substitute for 验收 L0–L6 (especially 验收 L5 real-session trace and 验收 L6 user point-check).

## 1. Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | No 核验/verify control in rendered markup | pass | `markup.js:27-40` head emits only pin / 复制 / minimize / ×; `data-popover-action` values = pin, copy, minimize, close. `agent-tools-ui.js` renders no verify control. `t0045` test :297-299 negative-asserts `verify\|核验\|verified` absent from markup.js, controller.js, state.js. |
| 2 | No verify control in CSS | pass | `.cvn-btn.is-on` deleted in 64c91eb (shell.css -1 line, 1992→1991); shell.css grep finds only `.cvn-pin.is-on` (legitimate) and unrelated `.decision-workspace.is-online`. `t0045:301` asserts CSS does not contain `.cvn-btn.is-on`. |
| 3 | `pin is-on` is a legitimate pin state | pass | `shell.css:965-966` `.cvn-pin.is-on` + `::after` retained byte-identical; `markup.js:30` applies `is-on` only when `state.lifecycle === PINNED`, with `aria-pressed="${pinned}"`. It encodes pin state, not verification. |
| 4 | No character-glyph redesign | pass | 64c91eb markup diff removes exactly the verify `<button>`; every remaining glyph/label (📌 / 复制 / — / ▢ / × / ⋮) and all class names are unchanged. Button visual redesign/glyph substitution remains explicitly out of scope (art team), per D-244 commit message and evidence §2. |
| 5 | Chorus-native visual language unchanged | pass | Only CSS delta is the `.cvn-btn.is-on` deletion; `shell.css:953-980` comment/geometry/surface/head/grip/dot/title/body/resize/focus/z (50, 60) identical to T-0044 verdict. No Covenant 360/38/10/2px/280×200 tokens introduced. |
| 6 | Q11 light solid tint unchanged | pass | `shell.css:957`: `background: color-mix(in srgb, var(--popover-identity) 12%, var(--color-bg-raised))` — exactly the REV-T-0043 Q11 decision and the T-0044 approved head; no gradient stops, no `#f8fafc`, no hardcoded blue. |
| 7 | No guide / gradient / literal Covenant copy | pass | `shell.css:953` still declares no guide/connector; `markup.js:1` "No event wiring, no guides, no gradient"; `geometry.js:3` guides=49 retired (z map 9 values, no 49). `state.js:7` `Covenant: HOVER_CLOSE_MS=120` is a pre-existing non-rendered historical comment (N6), not edited by T-0045. |
| 8 | Persistent-window protection: no visual regression | pass | 64c91eb changes only gating logic (`isPersistent`, `transient` guard, `effectiveMode` close guard) plus two JS line collapses; `render()`/markup unchanged. `t0045:156-225` asserts node identity, markup string, left/top and `clock.pending === 0` unchanged across unpinned/pinned/minimized after unrelated hover, and `clock.advance(1000)` keeps the original tool. No ghost, duplicate, re-positioned or re-styled window. |
| 9 | L5/L6 residuals honest | pass | Evidence `t0045...md:7-8` marks status `implementation-written-gates-green-re-review-pending-not-accepted` and task not closed; §4 gates self-reported "须 Lead 复跑"; §5 discloses L5/L6 not done, fake DOM + manual clock not a browser pointer trace, multi-window unimplemented, D-241/242/243 constraints untouched. |

## 2. What this static review actually proves

- **Verify removal is revolutionary (L13), not a shim.** The control is deleted across all four layers — markup node, controller action branch (`['pin','minimize','verify']` → `action === 'pin' || action === 'minimize'`), state `verified` field + `verify` reducer case, and `.cvn-btn.is-on` CSS. Old evidence t0040/t0041/t0044 current-tense claims were corrected to point at t0045 while history stays readable. No rename, no hidden/disabled path, no migration elsewhere.
- **`is-on` on the pin button has a single, pre-existing meaning.** The CSS rules at `shell.css:965-966` predate T-0045 and were deliberately preserved; the deleted rule was `.cvn-btn.is-on`, which only served the removed verify button. `aria-pressed` + `📌` + `rotate(-30deg)` + identity dot form a coherent pin-state affordance.
- **No glyph/visual redesign slipped in.** Diff review of `markup.js` shows one deleted line and nothing else. Remaining buttons keep their exact labels, classes and the shared `.cvn-btn, .cvn-pin` token-derived styling. The art team's button redesign remains orthogonal and unstarted in this commit.
- **Line budgets and artifact anchoring match evidence.** markup 41, state 60, controller 295 (cap 295), shell.css 1991 (≤1992, net −1), t0045 test 313 (≤400). `2712bcb` changed only the evidence note's implementation-commit hash; `427d1d2` changed only dispatch-log. No post-commit source delta in any reviewed file.

## 3. What this review does NOT prove

- **No rendered-app inspection.** This is a source/diff/test review; I did not observe the running app or take a screenshot. "一眼可辨为 Chorus", the feel of the pin state, and the new header composition after verify removal remain 验收 L6 user decisions — an Agent must not substitute.
- **No real pointer-path proof.** All hover/persistence evidence uses a fake DOM with a manual clock. Real `pointerover`/`pointerout` ordering, browser hit-testing and timing are owed to 验收 L5.
- **No gate result.** L0 typecheck / L1 test / `pnpm check` / L4 build were self-reported by the implementer and must be re-run by Lead per `AGENTS.md` §4 and L2.
- **Not a closure.** T-0045 / D-244 / D-239 stay open; reopened open questions from REV-T-0044 (Q1/Q3–Q6 L6, Q2 open, Q9 open, Q10 L6) are unaffected by this commit.

## 4. Non-blocking notes to carry forward

- **N1** — ADR §16.3's 4px identity strip is still not rendered; identity chain is border/head/dot/handle. Consistent with §15.2.4 and REV-T-0043, defensible under D-241, but strictly a missing §16.3 row. Clarify at L6.
- **N2** — §16.6's 120ms exit animation remains absent (instant removal on close). Needs its own decision if L6 asks.
- **N3** — popover-specific reduced-motion/forced-colors rules are implemented but not unit-asserted; t0045 adds no such assertion.
- **N4** — identity rotation is occupancy-ordered, not keyed by object kind/id as §16.4 suggests; only single-window implemented.
- **N5** — grip uses the ⋮ glyph instead of three CSS-drawn dots; visual-equivalent precision nit, unchanged.
- **N6** — `state.js:7` comment cites Covenant's 120ms; historical anchor only, not rendered copy, not touched by T-0045.
- **N7** — verify-button deletion is an intentional visual change (one fewer header button). If L6 expects the old header composition, treat restoration as a new decision, not a silent revert.

## 5. Boundary of this verdict

Per `docs/conventions/review-protocol.md` and `AGENTS.md` §0.5 L10/L13 + §4 验收 L0–L6, this approves **visual fidelity of the requested static checks only**. It does not validate real Electron pointer sequences, actual rendered appearance or user acceptance; does not replace the sibling dev-reviewer / design-lead reviews; and does not close any task or decision. **No task was marked complete, and nothing was modified except this verdict file.**
