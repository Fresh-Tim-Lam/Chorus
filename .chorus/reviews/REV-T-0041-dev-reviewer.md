---
reviewer: "dev-reviewer"
task: "T-0041 — narrow recheck of commit fa57462 (fix(popover): restore focus, same-color head, body-scroll exclusion) and evidence evidence/AGENT-UI-ANNOTATIONS-001/t0041-focus-color-scroll-fixes.md; read-only review, this verdict is the sole write"
review_task: "Independent read-only dev review of commit fa57462 against the T-0040 request-changes note (t0040-request-changes-d239.md 必修 1–4), prior REV-T-0040-dev-reviewer.md / REV-T-0040-design-lead.md N1/N2 / REV-T-0040-visual-designer.md N1/N2/N4, ADR-0030 §2.2/§2.3/§7.2/§13.4/§14, and D-239/D-240. Verify: (1) focus token logic; (2) hover-open does not steal focus; (3) pin/minimize re-render focus retention; (4) focus return only when moved and trigger connected; (5) headGradient exact rgba derivation + CSS var wiring; (6) capture-phase scroll exclusion for .cvn-body/descendants while document scroll/resize still close; (7) tests non-vacuous; (8) shell.css≤1995, modules≤300, content direct .js=10, z map unchanged; (9) evidence honesty. Cross-check gate results."
risk: R1
verdict: approve   # narrow dev recheck of the four T-0040 request-changes fixes in D-239; NOT implementation re-approval, NOT task closure, NOT 验收 L0–L6 acceptance
checklist:
  focus_token_and_return: pass        # 1/4: lastTrigger/returnFocus token set only on non-transient open; restore gated by moved-token + isConnected + focus()
  hover_no_focus_steal: pass          # 2/4: show(...,true) never calls focusHead(); pointerover call site passes true
  pin_minimize_rerender_focus: pass   # 3/4: onActionClick re-focuses head after render() when returnFocus holds (pin/minimize/verify share the branch)
  focus_return_guarded: pass          # 4/4: restore captured before flag clear; null/disconnected/no-focus trigger cannot be focused
  head_gradient_and_css_var: pass     # 5/9: headGradient() derives rgba(r,g,b,.16) from #RRGGBB; --cvn-head-bg wired; hardcoded blue deleted
  capture_scroll_exclusion: pass      # 6/9: onViewport early-returns for .cvn-body/ancestor scroll; document scroll + resize still close
  tests_non_vacuous: pass             # 7/9: 8 tests drive real controller entry points; each assertion would fail if its fix were reverted
  budgets_and_zmap: pass              # 8/9: shell.css 1993; 168/62/48/285; content .js 10/10; Z_INDEX frozen values unchanged
  evidence_honesty: pass              # 9/9: self-reported gates; multi-window/cascade/400ms explicitly disclaimed; t0040 claim corrected
  gate_crosscheck: pass               # independently re-ran: typecheck 0, check 0, build 0, test 155 files/1079 tests 0 fail
  regression: pass                    # no change to Z_INDEX, z CSS bands, agent-tools-ui wiring, or unrelated CSS semantics
reasons:
  - "Focus ownership (checks 1–4) PASS: controller.js:31–32 adds lastTrigger/returnFocus; focusHead() (:44–48) focuses [data-testid=cvn-head] and sets the token only when the handle has focus(); show() (:262–277) sets lastTrigger=trigger, resets returnFocus=false, and calls focusHead() only when !transient; hide() (:90–102) snapshots restore=returnFocus?lastTrigger:null before clearing both, removes the node, then restores only if restore?.isConnected!==false && typeof focus==='function'. onActionClick (:141–146) re-renders pin/minimize/verify and re-focuses the head when the token is held, so focus does not fall to body on node replacement. agent-tools-ui.js:144 (click) passes false and :149 (pointerover) passes true, so the token paths are actually reached."
  - "Gradient (check 5) PASS: geometry.js:142–147 headGradient() parses #RRGGBB, maps pairs to decimal r,g,b, and returns linear-gradient(90deg, rgba(r,g,b,.16), #f8fafc 62%); returns null for any non-#RRGGBB input. This is byte-equivalent in value to Covenant paintWin()/colorAlpha(色,0.16) (tool/covenant/viewer/covenant.html:611–627) and ADR §2.3. markup.js:25,27 injects --cvn-head-bg from that derivation; shell.css:957 consumes var(--cvn-head-bg,#f8fafc); grep confirms rgba(37,99,235,.16) is gone. Border/inset bar/dot/guides still use --cvn-accent (shell.css:955,957,961,978; controller.js:66), so the same-color invariant is restored for every palette color. Fallback #f8fafc is neutral slate, not blue."
  - "Scroll exclusion (check 6) PASS: controller.js:260 registers window scroll with capture=true; onViewport (:252–256) early-returns when event.type==='scroll', target instanceof Element, and target.closest('.cvn-body') is non-null — covering .cvn-body (markup.js:16) and all descendants. Non-body scroll targets (document/window) and resize still fall through to isCloseable()→hide(). t0041 test :214–235 fires body, nested, document and resize events through the real window listener."
  - "Tests (check 7) PASS: 8 new tests in tests/unit/t0041-popover-focus-color-scroll.test.ts drive createPopoverController().show()/hide()/node.emit()/fireWindow through a fake DOM that records activeElement and focusCount, plus real file reads for headGradient/markup/CSS/budgets. Each has discriminating power: removing focusHead() breaks the click-focus test; making focus unconditional breaks the hover test; removing the restore breaks the return test; restoring on hover breaks the hover-close test; removing the post-render re-focus breaks the pin test; removing the scroll early-return breaks the body-scroll test; changing the rgba formula, the CSS var, or the counts breaks the gradient/budget tests. No empty-collection or tautological assertion."
  - "Budgets/z map (check 8) PASS (filesystem-measured at this review): shell.css 1993≤1995; geometry 168 / state 62 / markup 48 / controller 285 (all ≤300); popover/README.md 41 lines with all five sections (职责/边界/依赖/设计取舍/约束 at :5/:12/:19/:26/:35); content/ direct .js exactly 10; t0041 test 272≤400. Z_INDEX (geometry.js:4–15) is unchanged and frozen at 20/40/41/42/49/50/60/100/300/301; CSS popover=50, dragging=60, guides=49; no unbounded formula. The only source deltas in fa57462 are the four fix areas plus budget-neutral README/evidence edits."
  - "Evidence (check 9) PASS: t0041 evidence §4 labels gates self-reported; §2 explicitly states multi-window coexist / cascade / 400ms memo are NOT implemented and L5/L6 not done; §1 states only single-window focus/gradient/body-scroll were added. The t0040 evidence §1 table cell was corrected from '焦点/播报' to 'aria-live 播报（焦点转移未实现；T-0040 评审 N1 指出，T-0041 补齐）' (verified in diff). Claimed line counts (168/62/48/285, 1993, 10/10) match independent measurement. No acceptance/closure overclaim."
  - "Gate cross-check: this reviewer independently ran pnpm typecheck (exit 0), pnpm check (exit 0; same 24 pre-existing G3/G6/G7 WARN, no re-baseline), pnpm build (exit 0), pnpm test (155 files / 1079 tests passed, 0 fail, exit 0). These match evidence §4 exactly. Per L2 these are a reviewer cross-check; the Lead still owns the official R1 gate record."
evidence_refs:
  - "fa5746205a91c9bfaa1f69586e0a0b56107218bb (git show --stat/--format=medium + full diff read; Decision:/Why: present; 9 files, +362/−6)"
  - "Source at HEAD ef6b21f is byte-identical to fa57462 for all reviewed files (git diff fa57462..HEAD touches only team/dispatch-log.jsonl)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0041-focus-color-scroll-fixes.md (:1–51) and t0040-request-changes-d239.md (:6–29) and t0040-covenant-popover-implementation.md (:14 corrected cell)"
  - ".chorus/reviews/REV-T-0040-dev-reviewer.md, REV-T-0040-design-lead.md (N1/N2), REV-T-0040-visual-designer.md (N1/N2/N4)"
  - "docs/design/0030-popover-covenant-style.md §2.2/§2.3 :42–47, §7.2 :149, §13.4 :253–256, §14 :258–333; tool/covenant/viewer/covenant.html :611–627 (colorAlpha/paintWin)"
  - "src/desktop/renderer/shell/content/popover/{controller.js:31–48,90–102,141–146,252–277; geometry.js:4–15,142–147; markup.js:16,25,27; state.js:26–28; README.md:5–35}; agent-tools-ui.js:134–156; shell.css:955–978"
  - "tests/unit/t0041-popover-focus-color-scroll.test.ts (:152–272); gate re-run outputs (see gate_crosscheck)"
notes:
  - "Carry-forward L5 (non-blocking): real Electron focus sequence is not proven. Because paint() re-renders the tools host via innerHTML, a trigger captured at show() may be detached before close; the isConnected guard then (correctly, per the requested 'trigger connected' rule) skips restoration, leaving focus on body. L5 must confirm this is acceptable and confirm actual capture-phase scroll behavior on .cvn-body, pointer capture ordering, and forced-colors/reduced-motion rendering."
  - "Carry-forward L5/L6 (non-blocking): returnFocus is a boolean set at open time; if the user moves focus elsewhere before the popover closes, hide() still restores to the trigger per ADR §7.2. Confirm at L5 whether that is desirable."
  - "Carry-forward L6 (non-blocking, unchanged from T-0040): multi-window coexist / cascade / 400ms same-color memo remain unimplemented and are now explicitly disclosed (evidence §2); openPosition right+8 vs ADR §3.2 at+(16,12), head radius 8px vs 10px, /−16px vs /−24px clamp, minimized 42px outer frame, Q1/Q3–Q6 default-pending-L6, Q2 OPEN."
  - "Housekeeping note (non-blocking): design-lead N5 (t0040 evidence still lacks an evidence/README.md index row) is unchanged; T-0041 added its own index row only."
  - "Workspace discipline: many unrelated uncommitted files from other agents were present; none were staged, modified, or attributed to this review. This reviewer wrote only this verdict file."
  - "Boundary: this R1 dev recheck approves the four requested fixes as reviewed. It does not re-approve the implementation wholesale, does not accept 验收 L0–L6 (L5 real DSH GUI / L6 user point-check remain Lead/user-run), does not close T-0040 / T-0041 / D-239, and marks no task complete."
---

# REV-T-0041 — dev-reviewer verdict (narrow recheck)

> Scope: read-only recheck of commit `fa57462` and its evidence note against the T-0040 request-changes note, the three prior T-0040 verdicts, ADR-0030 (§2.2/§2.3/§7.2/§13.4/§14) and D-239/D-240. **Nothing was modified except this verdict file.**
> Verdict: **approve** for the narrow fix review. This is **not** implementation re-approval, **not** a task-closure approval, and **not** 验收 L0–L6 acceptance.

## 1. Focus ownership (checks 1–4) — pass

`lastTrigger` + `returnFocus` are set only on a non-transient (click) open; `show()` resets the token each time and calls `focusHead()` only when `!transient`, so a `pointerover` open (`agent-tools-ui.js:149` passes `true`) cannot steal focus. `hide()` snapshots the restore target before clearing the token and restores only when the token is set, the trigger's `isConnected !== false`, and it has a `focus()` method — satisfying "only when moved and trigger connected". `onActionClick` re-focuses the head after the node-replacing `render()` for pin/minimize/verify, so focus does not drop to body. Tests pin all five behaviors with real `activeElement`/`focusCount` recording.

## 2. Same-color head gradient (check 5) — pass

`headGradient()` parses `#RRGGBB` → `rgba(r,g,b,.16)` and returns `linear-gradient(90deg, rgba(r,g,b,.16), #f8fafc 62%)`, matching Covenant `paintWin()`/`colorAlpha(色,0.16)` and ADR §2.3; invalid input returns `null` for a neutral `#f8fafc` fallback. `markup.js` injects `--cvn-head-bg`, `.cvn-head` consumes `var(--cvn-head-bg, #f8fafc)`, and the hard-coded blue is gone from CSS. Borders/inset bar/dot/guides keep using `--cvn-accent`, so border=head=anchor=guide color holds for every palette entry (not just blue).

## 3. Capture-phase scroll exclusion (check 6) — pass

The `window` scroll listener stays in capture phase; `onViewport` early-returns for a scroll whose target is inside `.cvn-body` (the element carries `class="cvn-body"`), covering descendants via `closest()`. Document/window scrolls and `resize` still reach `isCloseable()→hide()`. The test fires body, nested-body, document and resize events through the real listener and asserts open/open/closed/closed.

## 4. Tests, budgets, z map, gates (checks 7–9) — pass

Eight new tests drive the real controller/CSS/file inputs and would each fail if the corresponding fix were reverted. Independent measurement: `shell.css` 1993; modules 168/62/48/285; `content/` direct `.js` 10/10; five-section README; test file 272 lines; `Z_INDEX` unchanged and frozen at the ten D-240 values with CSS 50/60/49. Evidence is honest about self-reported gates and explicitly disclaims multi-window/cascade/400ms and L5/L6. Gate cross-check: typecheck 0, check 0 (same 24 prior WARN, no re-baseline), build 0, test 155 files/1079 tests 0 fail.

## 5. Carry-forwards and boundary

L5 must confirm real-Electron focus sequencing (notably the detached-trigger case where the `isConnected` guard intentionally skips restoration), actual `.cvn-body` scroll behavior, and forced-colors/reduced-motion rendering. L6 keeps the T-0040 fidelity/open-question items, now with the unrealized multi-window features explicitly disclosed rather than claimed. Per `docs/conventions/review-protocol.md` and AGENTS.md, this approval does not accept 验收 L0–L6, does not close T-0040/T-0041/D-239, and marks no task complete.
