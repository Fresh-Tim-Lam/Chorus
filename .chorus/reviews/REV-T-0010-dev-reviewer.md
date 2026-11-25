---
reviewer: "dev-reviewer"
task: "T-0010"
review_task: "D-207 (tab-styled history bar) + D-208 (opaque dropdown); implementation commit 4b841a6bf5b6e648b10cdaedf2b07eea6135905a, evidence-identity commit 881e052, review-dispatch commit 10483e8 (HEAD), diff 0f3abd3..HEAD; evidence/AGENT-UI-ANNOTATIONS-001/t0010-tab-style-opaque-menu.md; todo/decisions.md D-203/D-204/D-205/D-206/D-207/D-208; docs/design/0024-agent-session-detail.md (ADR-0024) D-203-D-208 addenda"
verdict: request-changes
checklist:
  acceptance: pass
  evidence: fail
  scope: pass
  gate: pass
  regression: pass
required_changes:
  - "Evidence-only correction (no product code/test change): t0010-tab-style-opaque-menu.md:46 quotes t0009-overlay-popover-same-level-detail.test.ts as SHA-256 188dd14d… and calls it a retained 原值. That is the PRE-N1 hash recorded by the original T-0009 evidence; commit 648dd9c (T-0009 N1 fix) legitimately updated that file, and the N1 recheck + its evidence already record the current value 99efea535eb849770f134bbedd26dfd62cd2e4c68c858d8f84ec295971c18bee. Independent recomputation this review confirms 99efea535… in both working tree and HEAD. The statement 'T-0010 did not touch t0009/t0009-n1/t0006' is TRUE (git diff 0f3abd3..HEAD excludes them); only the quoted hash is stale. Per the file's own append-only rule, append a correction entry (do not rewrite the body) with the verified hash and a note that the value changed in 648dd9c, not in T-0010. Original reviewer rechecks; no new vote."
blockers: []
non_blocking_notes:
  - "N1 (验收 L5/L6): no DOM/screenshot harness here. The 5 focused tests read real exported markup plus exact CSS/token source strings; they fail if any pinned token/structure is reverted, but a logic error behind an intact string would not fail them. The evidence discloses this at t0010...md:68. Real GUI point-check remains mandatory: tab/bar visual identity, 8px rounded rectangle with no boxed idle outline, fully opaque dropdown over content, unchanged top-bar height/detail position, outside-click/Escape close, and menu disappearance on tab switch."
  - "N2 (verification authority): this reviewer independently re-ran the focused 6-file/27-test set (PASS), the full `pnpm test` (143 files / 940 tests, PASS), `pnpm typecheck` (exit 0), and `pnpm check` (exit 0, 24 WARN = G3:19 G6:4 G7:1 exactly as declared). `pnpm build` was NOT re-run because it writes dist/** and this review is read-only; typecheck already runs the same tsc step. Per review-protocol.md §4.4, a re-run-to-green does not by itself add authority."
  - "N3 (active-state --color-bg-panel is honestly disclosed — PASS on the disclosure question): shell.css:1211 gives the expanded/hovered button `background: var(--color-bg-panel)` (rgba(246,237,225,0.045)), identical to `.agent-detail-tab.is-active` at shell.css:1673. This does NOT violate D-208, whose text (todo/decisions.md:202; ADR-0024:92-95) scopes the opacity requirement to 下拉列表 (the popover list) only, and D-207 explicitly demands tab-identical styling. It is disclosed three times, not hidden: evidence:69 states the rationale and the 'needs a new decision if extended to all states' boundary; evidence:26 lists the token explicitly; and test:49-51 positively pins `background: var(--color-bg-panel)` on both the active tab and the active button. Menu opacity is separately pinned at test:64-72. Honest. Residual L6 question only: if the user later reads '不透明' as applying to every state, both the tab strip and the button must change together under a new decision."
  - "N4 (test strength): `rule()` (test:18-22) slices the FIRST body of a given selector. Today each pinned selector is unique in shell.css, so pins are effective; a future duplicate later in the cascade could override background without failing the test. Consider a stronger pin (all matching rule bodies) in a follow-up hardening task, not a T-0010 change."
  - "N5 (hairline doubling): the evidence itself flags at :70 that a transparent bar under the tab strip yields two adjacent 1px border-bottom hairlines. That is a direct consequence of 'same as tabs' and is an L6 point-check, not a D-207 failure."
  - "N6 (prior approvals): no T-0009 (original or N1) approve, nor any T-0004..T-0008 approve, was used as closure evidence. Where D-207/D-208 conflict with the T-0009 boxed --outlined look, the newer annotations govern, as the task requires."
  - "N7 (closure): this verdict does not mark T-0010 complete, does not close either annotation, does not substitute for design-lead / visual-designer verdicts, and does not replace 验收 L5/L6 or the Lead's own closure."
reasons:
  - "Check 1 (D-207 bar mirrors tabs, rounded rectangle, no boxed style) — PASS. `.agent-detail-history-bar` (shell.css:1681-1690) now carries the same `display:flex; gap:4px; padding:8px 0 0; border-bottom:1px solid var(--color-border)` as `.agent-detail-tabs` (:1653-1658), with `background:transparent` instead of a --color-bg-panel panel. Base trigger (:1209) matches `.agent-detail-tab` (:1660-1669) on padding 5px 10px, `border:1px solid transparent`, --color-text-tertiary, transparent background, font-size 12px; expanded/hover (:1211) matches `.agent-detail-tab.is-active` (:1671-1676) on --color-highlight, border-color --color-border and font-weight 600. `--rounded` still resolves to `--radius-md` = 8px (:1210; tokens.css:52); `--radius-pill` is absent from the implementation; the `--outlined` rule and class are gone from both shell.css and agent-detail-content.js (global grep: 0 matches). No independent boxed surface remains in idle state."
  - "Check 2 (D-208 opaque menu + test + honest disclosure) — PASS. `.agent-command-history-menu` (shell.css:1215) uses `background: var(--color-bg-raised)` = `#1b2e2a`, a fully opaque 6-digit hex (tokens.css:10); no --color-bg-panel / transparent / rgba / hsla / color-mix remains in that rule. Row hover moved to `--state-hover-bg` (:1218) so rows stay visible on the opaque surface. Test:64-72 pins the exact background declaration plus token opacity and the rgba root cause; test:75-79 pins the hover change. The active-button --color-bg-panel retention is scoped, disclosed and separately pinned (see N3)."
  - "Check 3 (D-204/205/206/203 preserved) — PASS. D-204: `historyAllowed = () => isSessionDetail(activeDetail())` still guards both row handlers (js:104,164,175); bar is `hidden` off-session (js:237; css:1691) and `closeSessionHistory?.()` fires on tab switch (js:238). D-205: menu is portaled to document.body (js:100-101) and re-hosted with `portal.replaceChildren(menu)` (:117), `position:fixed; z-index:40` (css:1215), bar stays `flex:0 0 auto` with no `overflow-y:auto` (:1686) — no bar growth; rect anchor + resize/scroll + outside-click/Escape close intact (:106,176-186). D-206: `commandDetailMarkup()` still returns one article and `detail.outerHTML = commandDetailMarkup(current)` replaces it in place (:69,119); no shell/list wrappers. D-203: `detailHeaderMarkup()` emits tabs before the history bar (js:77), pinned at test:85."
  - "Check 4 (row-to-detail + one-screen-one-command) — PASS. `selectArchive()` sets `selectedCommandId`, closes the overlay and re-renders exactly one article (js:161,119); rows keep `role=\"button\" tabindex=\"0\" data-archive-command` with Enter/Space handling (:66,175); the diff changed only the button class string plus one comment in the JS — no runtime semantics touched."
  - "Check 5 (focused tests genuinely pin new styling/opacity) — PASS with N1/N4 limits. t0010...test.ts (5 tests, 103 lines) compares exact rule bodies of `.agent-detail-tabs` vs `.agent-detail-history-bar` and of `.agent-detail-tab` / `.is-active` vs the button, asserts --radius-md (not pill) and absence of --outlined in both CSS and markup, and pins the menu background token plus token opacity/row hover. Re-run: 5/5 PASS; adjacent set 6 files/27 tests PASS. The three amended legacy tests switched only the D-207-superseded --outlined assertions (t0007:69, t0008:93, ui38:64,107) to negative/transparent-token assertions; test counts stayed 4/4/4, no file deleted or weakened."
  - "Check 6 (evidence hashes / gates honesty) — FAIL on one supporting hash only; all primary hashes and all gates honest. The six SHA-256 values in the 约束 table (evidence:39-44) recompute exactly against both working tree and HEAD: JS 4fe7ceb5… (271 lines), shell.css cf59dd9e… (2070), t0010 6052d8ee… (103), t0007 4d0fc1f2… (112), t0008 899b498d… (116), ui38 3fff5068… (113). Line counts match the files as read. Commit 4b841a6 exists with that exact hash, carries `Decision:` and `Why:`, and contains exactly the 8 declared files; `git diff 0f3abd3..HEAD` adds only team/dispatch-log.jsonl from the later Lead dispatch commit 10483e8, not a dev scope violation. Gates verified: focused 6/27, full 143/940, typecheck exit 0, check exit 0 with 24 WARN (G3:19 G6:4 G7:1) — all match. The sole defect is the stale t0009 hash at evidence:46; see required_changes."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0010-tab-style-opaque-menu.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/annotation-tab-style-and-opaque-menu-d207-d208.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0009-overlay-popover-same-level-detail.md (pre-N1 hash 188dd14d…)"
  - ".chorus/reviews/REV-T-0009-dev-reviewer-n1-recheck.md:29,52 (current hash 99efea535…)"
  - "todo/decisions.md:197-202 (D-203..D-208)"
  - "docs/design/0024-agent-session-detail.md:64-96 (ADR-0024 D-203..D-208)"
  - "src/desktop/renderer/shell/shell.css:1205-1218,1653-1692"
  - "src/desktop/renderer/ui/tokens.css:10-11,52,56,58"
  - "src/desktop/renderer/shell/content/agent-detail-content.js:65-77,100-119,161-186,220-238"
  - "tests/unit/t0010-tab-style-opaque-menu.test.ts"
  - "tests/unit/t0007-history-bar-below-tabs.test.ts, t0008-session-tab-scoped-history-bar.test.ts, ui38-agent-session.test.ts"
  - "docs/conventions/review-protocol.md"
---

# REV-T-0010 — dev-reviewer verdict

> Scope: read-only review of commit `4b841a6`, the evidence identity/dispatch commits `881e052` / `10483e8` (HEAD), the diff `0f3abd3..HEAD`, evidence `evidence/AGENT-UI-ANNOTATIONS-001/t0010-tab-style-opaque-menu.md`, D-203..D-208 in `todo/decisions.md:197-202`, and ADR-0024 `docs/design/0024-agent-session-detail.md:64-96`. Per dispatch, prior T-0009 approvals are superseded where they conflict and were not used as closure evidence.
> Method: read-only git/file/diff inspection, independent SHA-256 recomputation, commit-scope verification, and independent re-runs of the focused suite, full `pnpm test`, `pnpm typecheck` and `pnpm check`. Only this verdict file was written.
> Verdict: **request-changes** — every implementation/history/gate check passes; the single required change is a one-line, append-only evidence correction of a stale `t0009` SHA-256 at `t0010...md:46`. No product code or test change is requested. This does not close T-0010 or either annotation.

## 0. Six requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | D-207 bar mirrors tabs, rounded rectangle, no boxed outline | pass | css:1681-1690 vs :1653-1658; button :1209/:1211 vs tab :1660-1676; `--radius-md` :1210, no `--outlined` anywhere |
| 2 | D-208 opaque dropdown + pinning + honest active-state disclosure | pass | css:1215 `--color-bg-raised` = `#1b2e2a`; test:64-79; disclosure evidence:26,69; scope `todo/decisions.md:202` |
| 3 | D-204 / D-205 / D-206 / D-203 preserved | pass | js:104,164,175,237-238,100-101,117,119; css:1215,1686; test:82-102 |
| 4 | Row-to-detail + one-screen-one-command preserved | pass | js:69,119,161,175; JS diff = one class string + comment only |
| 5 | Focused tests pin new styling and opacity | pass (N1/N4 limits) | test:24-80, 5/5 re-run; adjacent 6 files/27 tests PASS; legacy 4/4/4, only superseded assertions flipped |
| 6 | Evidence hashes / gates honest | **fail (one stale hash)** | 6/6 primary SHA-256 exact; gates exact; `t0009` hash at evidence:46 is pre-N1 `188dd14d…`, should be `99efea535…` |

## 1. Required evidence correction (only change requested)

`evidence/AGENT-UI-ANNOTATIONS-001/t0010-tab-style-opaque-menu.md:46` asserts that `t0006`, `t0009` and `t0009-n1` were unchanged and that their SHA-256 values remain `282562f5…` / `188dd14d…` / (implied) originals. The "unchanged **by T-0010**" fact is true — `git diff 0f3abd3..HEAD` does not include any of them. But `188dd14d3999a8b9e3d219b50864458e08d2b437920f74adbb3a4dfda33979ac` is the **pre-N1** value from the original T-0009 evidence (`t0009...md:40`). Commit `648dd9c` (T-0009 N1 fix) legitimately modified that test; the N1 recheck already records the current value `99efea535eb849770f134bbedd26dfd62cd2e4c68c858d8f84ec295971c18bee` (`REV-T-0009-dev-reviewer-n1-recheck.md:29,52`). Independent recomputation here confirms `99efea535…` in both working tree and HEAD.

Fix by appending a correction to the evidence (its own append-only rule at :78): state the verified current hash, note the change occurred in `648dd9c` rather than T-0010, and keep the existing body intact. The six hashes in the 约束 table (:39-44) and every gate figure are correct and need no change. No code, test, decision or task-status edit is authorized by this review.

## 2. D-207 visual fidelity

The history bar is now a hairline-bottomed transparent flex strip with the exact tab-strip tokens; it is no longer an independent `--color-bg-panel` panel. The trigger matches `.agent-detail-tab` in idle state and `.agent-detail-tab.is-active` in expanded/hover state, keeps `--radius-md` (8px rounded rectangle), and the `--outlined` boxed class/rule is deleted. Extra properties on the bar (`position:relative; z-index:3; flex:0 0 auto`) serve D-205 anchoring and no-growth, not a competing visual style. The button's all-round border radius and inline-flex internals are mandated by D-202 (rectangle, caret) rather than a regression to a pill.

## 3. D-208 and the active-state token

The popover list background is `var(--color-bg-raised)` (`#1b2e2a`, opaque hex), row hover is `--state-hover-bg`, and the test pins the exact declaration plus the token's hex-vs-rgba contrast. The expanded/hovered **button** still uses `--color-bg-panel` because it deliberately mirrors `.agent-detail-tab.is-active`; D-208's wording constrains the 下拉列表, not the trigger. This is openly written in the evidence and positively asserted in the test — it is not a hidden exemption. If the user later extends "opaque" to all states, both the tab strip and the button must change together under a new decision.

## 4. Preserved invariants and gates

D-204 scope, D-205 portaled overlay with no bar growth, D-206 same-level detail, D-203 below-tabs position, row-to-detail and one-screen-one-command are all still present in source and pinned by tests. Independently verified gates: focused 6 files / 27 tests PASS; full `pnpm test` 143 files / 940 tests PASS; `pnpm typecheck` exit 0; `pnpm check` exit 0 with 24 WARN (G3:19 G6:4 G7:1) matching the evidence exactly. `pnpm build` was not re-run under the read-only instruction.

## 5. Outstanding gates before closure

1. Evidence correction of §1 (append-only), rechecked by this reviewer.
2. 验收 L5 real-GUI scenario for the tab/bar identity, opaque overlay, unchanged layout, close behaviour and tab-switch disappearance.
3. 验收 L6 user point-check of both 15:02 annotations, including the adjacent-hairline observation (N5).
4. Fresh design-lead and visual-designer verdicts; dev approval does not substitute.
5. Keep T-0010 and both annotations open; do not cite any T-0009 approval as closure evidence. **This review did not mark the task complete.**
