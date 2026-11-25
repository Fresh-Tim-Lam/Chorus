---
reviewer: "dev-reviewer"
task: "T-0009"
review_task: "Narrow N1 recheck only: verify commits 648dd9c (fix) + b6501f9 (evidence identity) resolve the design-lead N1 / visual-designer Residual #2 stale-portaled-menu must-fix. Read-only; no product code, task status, annotation, or other agent file modified by this review."
verdict: approve
scope: "N1 lifecycle fix only — NOT a task-closure approval; T-0009 stays open, 验收 L5 and 验收 L6 remain."
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
  l5_l6_status: "open — not substituted by this review"
reasons:
  - "C1 pass: renderCommands() rebuilds the bar (agent-detail-content.js:114), re-queries toggle/menu (:115-116), then mounts with `if (menu) { portal.replaceChildren(menu); placeMenu(); }` (:117) followed by `if (menu) menu.hidden = !historyOpen;` (:118). replaceChildren clears every prior portal child, so poll (:131) and row-switch (:161) re-renders leave exactly one portaled menu."
  - "C2 pass: closeHistory() (:107) iterates `portal.querySelectorAll('[data-testid=\"agent-command-history-menu\"]')`, sets node.hidden = true on all matches, then hides the current menu, then writes aria-expanded='false'. onDocumentClick (:176) and onDocumentKeydown (:177) both route through closeHistory(); stop() still portal.remove() (:199). Ordering is pinned by test 2."
  - "C3 pass: historyBarMarkup(older, historyOpen) regenerates the menu with the current visibility state; the fresh toggle is re-queried before mount and placeMenu() reads that toggle's getBoundingClientRect (:106). Line :118 keeps the menu visible while historyOpen is true, so an open popover survives re-render with a fresh anchor instead of being force-closed or duplicated."
  - "C4 pass: new 3-test regression runs green (focused vitest 2 files/9 tests, exit 0). Independent mutation check on pre-fix source 6259cf7 reproduced all 19 assertions from the 3 tests: fixed = 19/19 pass, reverted = 11/19 with 8 failures spanning all three tests (4 in test 1, 2 in test 2, 2 in test 3). The suite has real discriminating power."
  - "C5 pass: git diff --name-only 6259cf7..648dd9c = exactly 5 files (2 evidence, 1 product JS, 1 new test, 1 updated assertion); product diff is only 2 lines in agent-detail-content.js. b6501f9 touches only the evidence file. No tracked src/ or tests/ change in the working tree; build regenerates only gitignored dist/. No task status or annotation was changed."
  - "C6 pass: independently re-ran all Lead gates — pnpm test 142 files/935 tests exit 0; pnpm typecheck exit 0 with no diagnostics; pnpm build exit 0; pnpm check exit 0 with version/layout/granularity/src-layout/shared navigation/role-contracts OK and 24 pre-existing WARN (G3/G6/G7), none new."
  - "Residual (not a blocker for the narrow recheck): regression pins are source-text assertions, not a DOM harness (none exists in this repo). Single-menu paint, duplicate-id/ARIA removal and click-outside/Escape behavior in a real browser still require 验收 L5 and 验收 L6. Other design/visual notes (N2-N9, visual Residual #1/#3/#4/#5) and both annotations remain open."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0009-n1-portal-menu-lifecycle-fix.md (SHA-256 content verified against working tree)"
  - "git show 648dd9c / 6259cf7..648dd9c diff"
  - "git show b6501f9 --stat"
  - "src/desktop/renderer/shell/content/agent-detail-content.js (SHA-256 d964e16c8b5e3fae92eafe7409174f1d321a2129576db31bac6c00ee48c41182)"
  - "src/desktop/renderer/shell/shell.css (SHA-256 3e51ffe6f7b91e2ad712b708de9cb4da343e95fac460bfe8ea74e8d67a585a9e — unchanged)"
  - "tests/unit/t0009-n1-portal-menu-lifecycle.test.ts (SHA-256 938ea470ca9ac9d17f79ecd85d65ff4581c45223c49b6f9aab3f91452c3b33ac)"
  - "tests/unit/t0009-overlay-popover-same-level-detail.test.ts (SHA-256 99efea535eb849770f134bbedd26dfd62cd2e4c68c858d8f84ec295971c18bee)"
  - ".chorus/reviews/REV-T-0009-design-lead.md (N1), .chorus/reviews/REV-T-0009-visual-designer.md (Residual #2)"
  - "docs/conventions/review-protocol.md"
---

# REV-T-0009 — dev-reviewer N1 recheck verdict

> Scope: read-only recheck of the N1 must-fix only (commits `648dd9c` fix, `b6501f9` evidence identity, baseline `6259cf7`). This verdict file is the only write made by this review. `/` line numbers are from `src/desktop/renderer/shell/content/agent-detail-content.js` at `b6501f9`.
> Verdict: **approve** for the narrow N1 lifecycle fix. This does **not** mark T-0009 complete, does **not** close either annotation, and does **not** substitute 验收 L5 (real DSH GUI) or 验收 L6 (user point-check).

## Six verification points

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | `renderCommands()` uses `portal.replaceChildren(menu)`; one mounted menu after poll/row-switch re-render | pass | `:114` rebuild → `:115-116` fresh toggle/menu query → `:117` `if (menu) { portal.replaceChildren(menu); placeMenu(); }` → `:118` `if (menu) menu.hidden = !historyOpen;`. `replaceChildren` clears all prior portal children. Poll entry `:131`; row-switch `:161`. No `portal.appendChild(menu);` remains. |
| 2 | `closeHistory()` hides all portaled menus before `aria-expanded=false`; outside-click/Escape leave no stale paint | pass | `:107` loops `portal.querySelectorAll('[data-testid="agent-command-history-menu"]')` setting `node.hidden = true`, then hides the current `menu`, then sets `aria-expanded='false'`. `:176` outside-click and `:177` Escape both call `closeHistory()`; `:199` `stop()` still `portal.remove()`. |
| 3 | Open popover survives re-render, anchored to freshly queried toggle | pass | `historyBarMarkup(older, historyOpen)` preserves open state; toggle re-queried at `:115` before mount; `placeMenu()` (`:106`) reads that fresh toggle's `getBoundingClientRect()`; `:118` keeps `menu.hidden = false` while open. |
| 4 | New 3-test regression fails on reverted code, passes on fix | pass | Focused vitest: 2 files / 9 tests green (exit 0). Independent mutation check (scratch script outside the repo, workspace untouched), replicating all 19 assertions from the 3 tests: fixed 19/19 pass; pre-fix `6259cf7` 11/19, with 8 failures across all three tests (T1 ×4, T2 ×2, T3 ×2). |
| 5 | No product code changed beyond the lifecycle fix | pass | `git diff --name-only 6259cf7..648dd9c` = 5 files; product change is 2 lines in one JS file. `b6501f9` = evidence file only. `git status -- src tests` empty; `dist/` gitignored. No task-status/annotation writes. |
| 6 | Lead gates `pnpm test` 142/935, typecheck/build/check pass | pass | Re-ran: `pnpm test` 142 files / 935 tests, exit 0; `pnpm typecheck` exit 0 (no diagnostics); `pnpm build` exit 0; `pnpm check` exit 0 (all six sub-checks OK; 24 pre-existing G3/G6/G7 WARN, none new). |

## Integrity notes

- Working-tree SHA-256 values match the evidence table exactly: product JS `d964e16c…`, `shell.css` `3e51ffe6…` (unchanged, 2069 lines), new test `938ea470…` (68 lines), updated test `99efea535…`.
- The originating findings are exactly addressed: design-lead N1 (`REV-T-0009-design-lead.md:14,65`) and visual-designer Residual #2 (`REV-T-0009-visual-designer.md:86`) both prescribed `replaceChildren` + hiding/clearing all portaled menus in `closeHistory()`; the fix implements that verbatim.
- `648dd9c` carries both `Decision:` and `Why:` in its commit body, satisfying L10.

## Residual / not closed by this review

- Regression pins are source-text assertions (no DOM harness exists in this repo). Real-browser node count, duplicate-id/ARIA elimination, and outside-click/Escape paint behavior remain to be confirmed at 验收 L5 and 验收 L6.
- design-lead N2–N9 and visual-designer Residual #1/#3/#4/#5 remain open/non-blocking; both user annotations remain open.
- T-0009 status was not changed; this review does not mark it complete.
