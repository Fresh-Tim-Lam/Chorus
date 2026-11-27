---
reviewer: "visual-designer"
task: "T-0044 / D-241/D-242/D-243 — visual fidelity review; this verdict file is the sole write"
review_task: "Read-only review of commits 462a1ec (feat popover) and e0a0a52 (evidence commit-hash record), evidence/AGENT-UI-ANNOTATIONS-001/t0044-chorus-native-smooth-popover.md, ADR-0030 §15-§16 (:335-570), todo/decisions.md D-241/D-242/D-243 (:235-237), visual token decisions from T-0043 (t0043 evidence + REV-T-0043-design-lead.md Q11=light solid tint), against the implemented src/desktop/renderer/shell/content/popover/{geometry,markup,frame,controller,state}.js, shell.css :953-981 and tests/unit/{t0040,t0041,t0044}. Verify: Chorus-native window (320px default / 40px head / 42px minimized / 12px radius / 1px border-strong / --shadow-2 / opaque bg-raised / light solid tint head / focus ring), no Covenant gradient/guide line/hardcoded blue, no connector SVG, z map without 49, readable readonly content, reduced-motion handling, honest L5/L6 residuals."
risk: R1
verdict: approve   # visual fidelity of the requested static checks passes; NOT implementation acceptance, NOT a gate result, NOT task/D-239 closure
checklist:
  reviewed_artifacts_unchanged: pass      # git log: 462a1ec = implementation, e0a0a52 = evidence hash record only; no post-commit source delta found
  chorus_native_geometry: pass            # .cvn-win width calc(--space-12*10)=320, 288-448 range, head 40 (--btn-height-md+--space-4), minimized 42 (40+2px), radius --panel-radius=12px, 1px --color-border-strong, --shadow-2, opaque --color-bg-raised; WINDOW constants 320/288/448/40/42/160 match
  light_solid_tint_head: pass             # .cvn-head background = color-mix(in srgb, var(--popover-identity) 12%, var(--color-bg-raised)) — exactly REV-T-0043 Q11 decision; no gradient stops
  focus_ring: pass                        # .cvn-head/.cvn-resize/.cvn-btn/.cvn-pin :focus-visible → 2px solid --color-focus-ring + 2px outline-offset; ring is global, not identity-derived
  no_covenant_gradient_blue_guide: pass   # grep: no 'gradient'/'#f8fafc'/hex/rgba in .cvn-* block; identity only 3 existing semantic tokens; --color-danger reserved for severity; no Covenant 360/38/10/2px/280x200 in WINDOW or CSS
  no_connector_svg: pass                  # markup.js has no <svg>/guide/anchor node; grep over 5 popover modules found 'guide' only in "guides=49 retired"/"no guides" comments
  z_map_without_49: pass                  # Z_INDEX = 9 values (20/40/41/42/50/60/100/300/301), no 49; CSS 50 / dragging 60; t0040 asserts no z-index:49
  readable_readonly_content: pass         # toolDetailMarkup: 7 provable fields, escapeHtml, 未记录 fallback, evidence path de-hosted, --fs-sm/1.6, 12/16/16 padding, mono values, secondary label ~5:1 on opaque raised; verification 'declared' explicitly labeled non-runtime; no write-back controls
  reduced_motion: pass                    # @media (prefers-reduced-motion: reduce) zeroes animation + transition; motion is opacity/transform only; no drag-position transition; forced-colors fallback also present
  raf_drag_semantics: pass                # frame.js one-shot slot, N moves → 1 commit, last coordinate wins; pointermove writes slot only; frame boundary writes left/top once, zero layout reads; final flush before capture release; t0044 fake-DOM tests prove these
  honest_l5_l6_residuals: pass            # evidence §3 gates self-reported (Lead re-run required); §4/§5 state rAF stub ≠ frame-rate proof, D-243 compositor/≥120 moves/s/p95≤16.7ms owed, L5 real session + L6 user point-check not done, multi-window/cascade/400ms color memory unimplemented, T-0035 L6 still failed
  scope_single_write: pass                # only this verdict file written by this review; no product code, CSS, tests, ADR, evidence, task board or dispatch-log touched
  gate: not_run                           # visual/static review only; L0/L1/pnpm check/L4 Lead re-run, L5 real Electron trace and L6 user point-check still owed
  regression: not_applicable              # static visual review; no runtime delta introduced by this review
blockers: []
non_blocking_notes:
  - "N1 — ADR §16.3 geometry table lists a 4px left identity strip (左侧内嵌 var(--space-2) 4px，窗口 chrome), but the implementation omits it; the identity chain rendered is border = head tint = dot = resize handle (shell.css :955/:957/:961/:975). This matches §15.2.4's reduced chain and REV-T-0043's approved '边框/身份点/头栏/手柄同源' reading, and omitting a left strip is defensible under D-241 (no connector-like line). Still, the §16.3 row is not literally implemented. If L6 expects the 4px strip, treat as a new decision, not a silent patch."
  - "N2 — ADR §16.6 calls for a 120ms exit animation (关窗反相 --dur-fast); implementation has a 160ms entrance on .cvn-win > * and instant node removal on close (controller.js hide() :76-89). Evidence §5 risk discloses this and says L6 may require a separate decision. Non-blocking, but a real fidelity gap vs §16.6."
  - "N3 — @media (prefers-reduced-motion: reduce) and forced-colors rules exist in shell.css :980-981 but are not asserted by a popover-specific unit test (t0041 checks motion properties only; global base.css reduced-motion is asserted in desktop-renderer.test.ts). Add a narrow assertion if regression safety is desired."
  - "N4 — §16.4 recommends per-window identity assigned by a stable object kind/id key; pickColor(geometry.js :116-119) rotates by current occupancy order (stable within a session, not by object key). Evidence §5 discloses it; only single-window is implemented, so L6/multi-window may reopen."
  - "N5 — §16.3's grip is drawn as 3 tokens dots (6×16px); implementation uses the ⋮ glyph inside a 6×16px .cvn-grip box (shell.css :960, markup.js :29). Visually equivalent vertical ellipsis; purely a precision nit."
  - "N6 — state.js :7 comment 'HOVER_CLOSE_MS=120 // Covenant: HOVER_CLOSE_MS=120' is a historical anchor, not a copied visual literal; the 120ms value is also --dur-fast. Pre-existing file, not part of T-0044 delta; no action needed unless brand copy review is strict."
---

# REV-T-0044 — visual-designer verdict (visual fidelity)

> Scope: read-only visual review. **Nothing was modified except this verdict file.**
> Verdict: **approve** for the requested visual-fidelity checks. Zero blockers; six non-blocking notes N1–N6. This is **not** implementation acceptance, **not** a gate result, and does **not** close T-0044 / D-239 / D-242 / D-243, mark any task complete, or substitute for 验收 L0–L6 (especially 验收 L5 real-session trace and 验收 L6 user point-check).

## 1. Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Chorus-native window geometry / surface | pass | `shell.css:955-957,971`: 320px default (`calc(--space-12*10)`), 288–448 range, 40px head, 42px minimized, 12px `--panel-radius`, 1px `--color-border-strong`, `--shadow-2`, opaque `--color-bg-raised`; `geometry.js:26-39` mirrors constants. |
| 2 | Light solid tint head (Q11) | pass | `.cvn-head` background = `color-mix(in srgb, var(--popover-identity) 12%, var(--color-bg-raised))` — byte-for-byte the REV-T-0043 Q11 decision; no gradient stops, no hardcoded blue. |
| 3 | Focus ring | pass | `shell.css:959`: `2px solid var(--color-focus-ring)` + `outline-offset:2px` on all focusable parts, `:focus-visible`; ring never follows identity color. |
| 4 | No Covenant gradient / guide line / hardcoded blue | pass | grep over `.cvn-*` block: no `gradient`, no hex/rgba literals; `PALETTE` = 3 existing semantic tokens; `--color-danger` reserved; no 360/38/10/2px/280×200 in `geometry.js` or CSS; `t0040` asserts `not 360/200`. |
| 5 | No connector SVG | pass | `markup.js` emits no `<svg>`, no guide/anchor node; identifier grep finds `guide` only in retired/zero-guide comments. |
| 6 | z map without 49 | pass | `geometry.js:4-14` = 9 canonical values, no 49; CSS `z-index:50` / dragging `60`; `t0040:27-45` asserts no `z-index:49`. |
| 7 | Readable readonly content | pass | `markup.js:9-17`: 7 provable fields, `escapeHtml`, `未记录` fallback, evidence path de-hosted, mono values, secondary label tokens; `verification:'declared'` rendered as "声明，非运行验证"; no write-back affordances. |
| 8 | Reduced-motion handling | pass | `shell.css:978-981`: entrance animation only on open, `@media (prefers-reduced-motion: reduce)` zeroes animation + transition, `@media (forced-colors: active)` fallback; drag position has no transition. |
| 9 | Honest L5/L6 residuals | pass | evidence `t0044...md:38-62`: self-reported gates flagged for Lead re-run; rAF stub tests explicitly called "不是帧率证据"; D-243 compositor/≥120 moves/s/p95≤16.7ms/≤2 drops/≤1-frame lag owed; L5/L6 not done; multi-window behavior unimplemented; T-0035 L6 still failed. |

## 2. What the static review actually proves

- **Geometry and surface are token-derived, not Covenant-copied.** Every value in §16.3 resolves to `ui/tokens.css` (`--space-12=32`, `--btn-height-md=32`, `--panel-radius=--radius-xl=12`, `--color-border-strong=rgba(246,237,225,.22)`, `--shadow-2=0 8px 24px rgba(0,0,0,.35)`, `--color-bg-raised=#1b2e2a`, `--color-focus-ring=#f2a93b`). This is the derivation design-lead approved in REV-T-0043.
- **Q11 is honored exactly.** The header uses the light solid tint, so the T-0041 "same-color head, no hardcoded blue" semantic survives in form-compliant way. No `.16 → 62%` stops, no `#f8fafc`.
- **Guide removal is revolutionary (L13), not a shim.** `guidesMarkup / updateGuides / guideGeometry / Z_INDEX.GUIDES:49 / .cvn-guides / data-testid=cvn-guides` are absent from source and negative-asserted in tests. No "temporarily hidden" path exists.
- **Drag path is frame-coalesced at the code level.** `frame.js` one-shot slot + `commitDrag()` writing only `left/top` once per frame, zero layout reads, final `flush()` before capture release; `t0044` fake-DOM tests prove N-moves→1-commit, last-coordinate-wins, no width/height/zIndex/layout in the frame path, and synchronous keyboard fallback. This satisfies §15.3's *static* contract.
- **Line budgets unchanged from evidence**: controller 295, geometry 140, markup 42, frame 42, state 62 (all ≤300), shell.css 1992 (≤1993, net −1), `t0044` test 341 (≤400), `content/` direct `.js` 10/10 — all match the evidence snapshot.

## 3. What this review does NOT prove

- **No real pointer capture proof.** All drag evidence comes from a fake DOM with a manual rAF stub. Real `setPointerCapture` / `lostpointercapture` ordering, 8px-margin feel, and compositor frame rate need the D-243 L5 harness in a real Electron window (compositor frame source, ≥120 moves/s or recorded actual rate, p95 ≤16.7ms, >50ms long task = 0, ≤2 consecutive drops, ≤1-frame position lag).
- **No visual inspection.** This is a source/test review; I did not observe the rendered app or take a screenshot. "一眼可辨为 Chorus" and "拖拽流畅" remain 验收 L6 user decisions — Agent must not substitute.
- **No gate result.** L0 typecheck / L1 test / `pnpm check` / L4 build were self-reported by the implementer and must be re-run by Lead per `AGENTS.md` §4 and L2.
- **Not a closure.** Q1/Q3/Q4/Q5/Q6 (default, L6), Q2 (OPEN), Q9 (OPEN until Lead pre-registration), Q10 (OPEN, L6) remain open; D-239 stays open; T-0035 L6 stays failed until user acceptance.

## 4. Non-blocking notes to carry forward

- **N1** — ADR §16.3's 4px identity strip is not rendered; current identity chain is border/head/dot/handle. Consistent with §15.2.4 and REV-T-0043, defensible under D-241, but strictly a missing §16.3 row. Clarify at L6 rather than patch silently.
- **N2** — §16.6's 120ms exit animation is absent (instant removal on close). Disclosed in evidence §5; needs its own decision if L6 asks for it.
- **N3** — popover-specific reduced-motion / forced-colors rules are implemented but not unit-asserted; add a narrow test if desired.
- **N4** — identity rotation is occupancy-ordered, not keyed by object kind/id as §16.4 suggests; only single-window implemented.
- **N5** — grip uses the ⋮ glyph instead of three CSS-drawn 2px dots; visual-equivalent nit.
- **N6** — pre-existing `state.js:7` comment cites Covenant's 120ms; historical anchor only, not a copied literal.

## 5. Boundary of this verdict

Per `docs/conventions/review-protocol.md` and `AGENTS.md` §0.5 L10/L13 + §4 验收 L0–L6, this approves **visual fidelity of the requested static checks only**. It does not validate real Electron pointer sequences, actual frame timings, rendered appearance or user acceptance; does not replace the sibling dev-reviewer review; and does not close any task or decision. **No task was marked complete, and nothing was modified except this verdict file.**
