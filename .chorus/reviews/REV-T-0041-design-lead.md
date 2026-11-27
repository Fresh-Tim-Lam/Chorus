---
reviewer: "design-lead"
task: "T-0041 — narrow design-lead recheck; this verdict file is the sole write"
review_task: "Independent read-only narrow design recheck of commit fa5746205a91c9bfaa1f69586e0a0b56107218bb ('fix(popover): restore focus, same-color head, body-scroll exclusion (T-0041/D-239)') against evidence/AGENT-UI-ANNOTATIONS-001/t0041-focus-color-scroll-fixes.md, tests/unit/t0041-popover-focus-color-scroll.test.ts, and prior .chorus/reviews/REV-T-0040-design-lead.md N1/N2. Verify: (1) click-open focuses header handle and close returns focus to trigger with tests; (2) head gradient derives from window accent instead of hard-coded blue; (3) .cvn-body scroll exclusion; (4) evidence honesty corrected and no false claim of multi-window palette/cascade/400ms memo; (5) D-240 budgets and z map unchanged."
risk: R1
verdict: approve   # narrow design-compliance recheck only; NOT implementation acceptance, NOT a gate result, NOT task closure
checklist:
  n1_focus_ownership_fixed: pass       # show(...,false) focuses cvn-head; hide() restores lastTrigger only when returnFocus; 5 behavior tests pass
  head_gradient_derived_from_accent: pass # headGradient(color) -> --cvn-head-bg; hardcoded rgba(37,99,235,.16) deleted; neutral #f8fafc fallback
  cvn_body_scroll_exclusion: pass      # capture-phase scroll target.closest('.cvn-body') short-circuits; document scroll/resize still close; test-pinned
  evidence_honesty_no_false_claims: pass # t0040 table corrected; t0041 §2 explicitly denies multi-window/cascade/400ms; no implemented-claim anywhere
  d240_budgets_and_z_map_unchanged: pass # 168/62/48/285 lines, css 1993, content .js 10/10, Z_INDEX frozen, CSS 50/60/49, test 272
  revolutionary_replacement_l13: pass   # no compat shim reintroduced; CSS change is one single-line equivalent substitution
  regression_tests_re_run_by_reviewer: pass # 8 T-0041 + 52 related t0040/t0034/t0031 all green
  prior_notes_disposition: pass_with_notes # N1 fixed; N2 disclosed as not-implemented; N5 index row added
  gate: unclear                         # reviewer re-ran targeted tests only; full L0–L4 remains executor self-report for Lead to re-run; L5/L6 owed
  verdict_is_only_write: pass           # no product code, css, docs, evidence, task board or index changed by this review
blockers: []
non_blocking_notes:
  - "N1' — ADR §7.2 '关闭后焦点回到触发对象' is implemented mode-dependently: focus restoration happens only when returnFocus is true (click-open or post-click re-render), and hover-close deliberately never moves focus. This is the correct trade-off for 'hover 不抢焦点' and is test-pinned (t0041 :190–199), but if L6 reads the clause as mode-agnostic (including a hover-open where the user manually Tabbed into the handle), decide explicitly rather than silently widening."
  - "N2' — controller.js is now 285/300 lines (15-line headroom). The ratchet is honoured, but future focus/visual fixes need re-checking D-240 G4 before adding code."
  - "N3' — precision note: shell.css still contains #2563eb as a var(--cvn-accent) fallback (border-bottom, inset bar) and as the fixed focus-ring outline. The head-tint hard-code rgba(37,99,235,.16) is genuinely removed and test-asserted absent, so 'CSS 不再硬编码蓝色' is accurate in the head-gradient context; no action needed."
  - "N4' — prior N2 (ADR §3.2 multi-window cascade / §2.6 400ms hoverColorMemo) is still NOT implemented; now honestly disclosed in evidence §2 and popover/README.md 设计取舍. Acceptable for this narrow recheck, but it remains an unmet ADR design element requiring an L6 waiver/decision, not a resolved item."
  - "N5' — evidence §4 gates (pnpm test 155 files/1079 tests, typecheck, build, check) are executor self-report. I independently re-ran the T-0041 file (8/8) and 3 related popover files (52/52); this does not replace a Lead re-run of full L0–L4, and L5 real Electron focus/color sequences and L6 user point-check remain owed."
reasons:
  - "Check 1 (focus ownership — PASS, closes prior N1): controller.js adds lastTrigger/returnFocus and focusHead() (:31–32, :44–48). show(..., false) renders then calls focusHead() (:274–275); show(..., true) skips it and schedules hover close (:276). hide() snapshots `returnFocus ? lastTrigger : null`, clears both flags, removes the node, then calls restore.focus() only if still connected (:93–101). onActionClick re-focuses the head after pin/minimize/verify re-render (:141–145). agent-tools-ui.js wiring confirms click→show(...,false) at :144 and hover→show(...,true) at :149, so the controller path is actually reached. The five ADR §7.2 behaviors are asserted in t0041-popover-focus-color-scroll.test.ts :152–211 with a fake DOM that records activeElement; I re-ran them: 8/8 pass. ADR §7.2 (:149) requires exactly 'hover 不抢焦点 / 点击打开焦点移入头栏抓手 / 关闭后焦点回到触发对象'."
  - "Check 2 (same-color head gradient — PASS): geometry.js headGradient() (:142–147) parses #RRGGBB to rgba(r,g,b,.16) and returns the linear-gradient, null otherwise; palette (:18–21) is 8 six-digit hex values so every real color parses. markup.js (:25, :27) injects --cvn-head-bg inline alongside --cvn-accent; shell.css .cvn-head (:957) now uses background: var(--cvn-head-bg, #f8fafc) and the hardcoded rgba(37,99,235,.16) is gone. Fallback #f8fafc is neutral slate-50, not blue, and border/dot/guides continue to read --cvn-accent, so border=head=bar=dot=guide remains one color. Test :237–256 pins blue/red/green exact values, null fallback, markup injection, CSS consumption, and absence of the old literal."
  - "Check 3 (.cvn-body scroll exclusion — PASS): controller.js onViewport(event) (:252–256) returns early on a scroll whose target is an Element and target.closest('.cvn-body') hits; the listener is registered capture-phase (window.addEventListener('scroll', onViewport, true), :260), so element scrolls are observable at window with the real scrolled element as target. markup.js :16 renders the container as class cvn-body / data-testid agent-tool-detail-body and shell.css :970 gives it overflow:auto, so it genuinely scrolls independently. Document scroll (target not an Element) and resize still close. Test :214–235 covers body, nested child, document, and resize."
  - "Check 4 (evidence honesty — PASS): the t0040 evidence table row for controller.js was corrected from '焦点/播报' to 'aria-live 播报（焦点转移未实现；T-0040 评审 N1 指出，T-0041 补齐）' — an accurate historical statement about T-0040. t0041 evidence §2 (:24) states multi-window coexistence, cascade offset, and 400ms same-color memo are all unimplemented and '不声称已验证或已生效'; §1.2 and popover/README.md :33 repeat the single-window limitation. Repository grep finds 400ms/级联/多窗 only inside these disclaimers; no implemented-claim exists. The evidence/README.md index row for the new note was also added, closing prior N5."
  - "Check 5 (D-240 budgets and z map — PASS): measured on the working tree: geometry 168, state 62, markup 48, controller 285 (all ≤300); shell.css 1993 (≤1995, single-line equivalent substitution, net 0 this commit); content/ root direct .js = 10/10 (no new direct module); README retains 职责/边界/依赖/设计取舍/约束; test file 272 (≤400). Z_INDEX remains Object.freeze of 20/40/41/42/49/50/60/100/300/301 (geometry.js :4–15) with no new key; CSS still uses popover=50, dragging=60, guides=49 (:955/:956/:978). No out-of-band z value, no 20+(++zSeq%1000) formula reintroduced."
  - "Regression/discipline: the commit message carries Decision:/Why: (L10). The CSS head-gradient change is a one-line equivalent replacement, so L13 revolutionary replacement is not weakened. I re-ran the targeted file (8/8) plus t0040/t0034/t0031 (52/52) — no behavioral regression. No task was marked complete, no D-239 closure, no acceptance, and no 验收 L5/L6 substituted."
evidence_refs:
  - "fa5746205a91c9bfaa1f69586e0a0b56107218bb (git show --format=fuller/--stat + full diff of 9 files, +362/−6; Decision:/Why: present)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0041-focus-color-scroll-fixes.md (:1–7 status, :11–20 implemented, :22–26 not-implemented/unchanged, :28–36 D-240 table, :38–45 gates, :47–51 residual)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0040-covenant-popover-implementation.md (:14 corrected controller.js row) and evidence/AGENT-UI-ANNOTATIONS-001/README.md (:34 new index row)"
  - "tests/unit/t0041-popover-focus-color-scroll.test.ts (:152–212 focus, :214–235 scroll, :237–257 gradient, :259–271 budgets) — reviewer re-run 8/8 PASS"
  - "src/desktop/renderer/shell/content/popover/{controller.js:31–48,90–102,141–145,252–276; geometry.js:4–21,142–147; markup.js:16,24–28; README.md:10,33} (read in full)"
  - "src/desktop/renderer/shell/content/agent-tools-ui.js (:144 click→show(...,false), :149 hover→show(...,true))"
  - "src/desktop/renderer/shell/shell.css (:955–957, :970, :978; 1993 lines; z map 50/60/49 unchanged)"
  - "docs/design/0030-popover-covenant-style.md §7.2 (:146–154) and §13.4; prior .chorus/reviews/REV-T-0040-design-lead.md N1/N2 (:22–23, :78–79)"
  - "Regression re-run by reviewer: pnpm exec vitest run on t0041 (8 pass) + t0040/t0034/t0031 (52 pass); reviewer wrote only this verdict file"
---

# REV-T-0041 — design-lead narrow recheck verdict (design compliance only)

> Scope: read-only narrow recheck of commit `fa57462`, its T-0041 evidence and test file, against prior design verdict REV-T-0040 N1/N2. **Nothing was modified except this verdict file.**
> Verdict: **approve** for design compliance of the five requested checks. Zero blockers; five non-blocking notes N1′–N5′. This is **not** implementation acceptance, **not** a gate result, and does **not** close T-0040, T-0041, or D-239, mark any task complete, or substitute for 验收 L0–L6.

## 1. Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Click-open focuses header handle; close returns focus to trigger, with tests | pass | `controller.js:31–48,90–102,141–145,274–276`; `agent-tools-ui.js:144/149`; 5 focus tests `:152–211`; reviewer re-run 8/8. |
| 2 | Head gradient derives from window accent, not hard-coded blue | pass | `geometry.js:142–147` `headGradient()`; `markup.js:25,27` `--cvn-head-bg`; `shell.css:957` `var(--cvn-head-bg, #f8fafc)`; old literal deleted and test-asserted absent. |
| 3 | `.cvn-body` scroll exclusion | pass | `controller.js:252–256` capture-phase early return; `markup.js:16` class/`data-testid`; `shell.css:970` `overflow:auto`; 4-case test `:214–235`. |
| 4 | Evidence honesty; no false multi-window/cascade/400ms-memo claim | pass | t0040 table row corrected; t0041 §2 `:24` explicit non-implementation; README `:33`; grep finds disclaimers only; evidence index row added. |
| 5 | D-240 budgets and z map unchanged | pass | 168/62/48/285 ≤300; css 1993; content `.js` 10/10; README 5 sections; test 272; `Z_INDEX` frozen map unchanged; CSS 50/60/49. |

## 2. Design-lead assessment

This is a targeted, source-level repair — not a redesign — and it stays inside the D-240 envelope. Prior **N1** is genuinely closed: the controller now owns focus transfer with a mode flag that distinguishes click from hover, and the falsifiable fake-DOM tests prove all five behaviors (click focus, hover non-steal, close/button return, hover-close non-move, pin re-render retention). Prior **N2** is not implemented, but is now honestly disclosed rather than silently omitted — the correct disposition for a narrow recheck, leaving the ADR §3.2/§2.6 decision to L6.

The head tint now follows the same `--cvn-accent` source as the border, inset bar, dot, and guide, with a neutral slate fallback; the hard-coded blue tint is verifiably gone. The scroll carve-out is correctly placed in the capture-phase window listener so an independently scrolling `.cvn-body` no longer reads as a viewport close, while document scroll and resize retain their close semantics.

## 3. Non-blocking notes to carry forward

- **N1′** — focus restoration is intentionally click-mode-only; confirm at L6 whether ADR §7.2's "关闭后焦点回到触发对象" should also cover a hover-open where the user manually Tabbed into the handle. Test-pinned as-is; not a defect.
- **N2′** — `controller.js` 285/300 lines; re-check the D-240 G4 ratchet before further additions.
- **N3′** — residual `#2563eb` literals are var fallbacks and the focus ring; the head-tint hard-code is truly removed. Precision note only.
- **N4′** — multi-window cascade / 400ms memo remain unimplemented and now honestly marked; L6 waiver or decision still owed.
- **N5′** — evidence §4 gates are executor self-report; reviewer re-ran targeted tests (8/8 + 52/52) but full L0–L4 Lead re-run and L5/L6 remain owed.

## 4. Boundary of this verdict

Per `docs/conventions/review-protocol.md` and AGENTS.md, this approves **design compliance of the five narrow checks only**. It does not replace 验收 L0–L6, does not validate real Electron focus sequences, real colour rendering, or user acceptance, and does not stand in for the sibling visual-designer / dev-reviewer gates. T-0040, T-0041 and D-239 stay open. **No task was marked complete by this verdict.**
