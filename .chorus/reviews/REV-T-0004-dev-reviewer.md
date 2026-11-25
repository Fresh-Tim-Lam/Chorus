---
reviewer: "dev-reviewer"
task: "T-0004"
review_task: "D-199 / ann-mwvj9rxt-126a894a history dropdown: layout, scope, D-200 pin fix, tests, evidence, outstanding gates"
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
reasons:
  - "Check 1 pass: agent-detail-content.js:78-83 makes commandListMarkup() emit <details class=agent-command-archive> as the first token of the list markup with no open attribute and exactly one <summary data-testid=agent-command-history-toggle>; :120 assigns it as list.innerHTML; :190-195 re-selects selectedCommandId from data-archive-command and re-renders; :60-71 / :81 keep exactly one article.agent-command in the main area. CSS shell.css:1196-1200 only restyles the archive, no stacked-command fake."
  - "Check 2 pass: git show --name-only 25b8b9e = exactly agent-detail-content.js, shell.css, tests/unit/ui38-agent-session.test.ts; 450d71f = exactly tests/unit/desktop-ime-001-selectors.test.ts; 0b0c707/53d90d1/8e68eae/09ff076 touch only evidence/AGENT-UI-ANNOTATIONS-001. git diff fca462a..HEAD -- src = only the two permitted product files. The D-200 decision record f2ddcc5 touches team/dispatch-log.jsonl and todo/decisions.md, which are L10 decision-index files outside the enumerated product scope and were authored by the parent agent, not by T-0004 implementation."
  - "Check 3 pass: 450d71f replaces the working-tree hash comparison with git show df33996:<file> blob-byte comparison, keeps expect(report.head).toBe(BASELINE_COMMIT) and the sourceHashes key-set assertion, and does not touch evidence/DESKTOP-IME-001/report.json (last change 752cbb9). Independent SHA-256 of git-show blobs: dev-annotator-template.js=c9524c8f…, agent-detail-content.js=9c14d9a1…, matching report.json:18-19. The pin still fails on any report-byte or baseline-byte change; semantic target corrected, not loosened."
  - "Check 4 pass: tests/unit/ui38-agent-session.test.ts:45-74 executes the real exported commandListMarkup() and pins first-child order, absence of open, single summary, both archive-row hooks, single article.agent-command, plus source wiring for selection and re-render. Caveat (disclosed in evidence): click behavior is a textual source pin, not a DOM-executed assertion (no jsdom/happy-dom)."
  - "Check 5 pass: independently recomputed SHA-256 of the four claimed files matches the evidence table exactly (e24b5bfe…, 27806dfd…, 93dc9470…, 4cafe8bd…). Re-run gates: focused 2 files/9 tests pass; pnpm test 137 files/914 tests pass, exit 0; typecheck/build/check exit 0 with 24 pre-existing WARN. The initial wrong commit hash and stale FAIL were corrected by append-only commits 53d90d1/8e68eae/09ff076 rather than rewritten; honesty preserved."
  - "Check 6 pass: evidence t0004-history-dropdown.md:6,62-65,109-112 keeps T-0004 incomplete, annotation open, L5/L6 unverified, no DOM/GUI claim, and design-lead/visual-designer review unconfirmed; docs/design/0024-agent-session-detail.md:3,62 still says review pending. Nothing claims design approval or user check done; Lead retains closure."
evidence_refs:
  - ".chorus/reviews/REV-T-0004-dev-reviewer.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0004-history-dropdown.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/annotation-ann-mwvj9rxt.md"
  - "evidence/DESKTOP-IME-001/report.json"
  - "docs/design/0024-agent-session-detail.md"
  - "todo/decisions.md"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/shell.css"
  - "tests/unit/ui38-agent-session.test.ts"
  - "tests/unit/desktop-ime-001-selectors.test.ts"
---

# REV-T-0004 — dev-reviewer verdict

> Scope: commits `25b8b9e` (implementation), `0b0c707` / `53d90d1` / `8e68eae` / `09ff076` (evidence), `f2ddcc5` (D-200 decision record), `450d71f` (D-200 pin fix); D-199 / D-200 in `todo/decisions.md`.
> Method: read-only file/git/diff/SHA-256 inspection plus independent re-run of focused tests and all four Lead gates. No product code, evidence, task status, or decision was modified by this review.
> Verdict: **approve**. This review does **not** close T-0004; Lead closes after the outstanding design gate and 验收 L5/L6.

## 0. Six requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | History first child, collapsed, one dropdown; row click still switches detail; one-screen-one-command | pass | `agent-detail-content.js:78-83,120,190-195`; `shell.css:1196-1200`; `ui38-agent-session.test.ts:45-74` |
| 2 | Write scope bounded | pass | `git show --name-only` per commit; `git diff fca462a HEAD -- src` = 2 permitted files |
| 3 | D-200 fix uses `df33996` baseline, report/pin intact | pass | `450d71f` diff; `desktop-ime-001-selectors.test.ts:12-38`; `report.json:6,17-20`; independent blob SHA-256 |
| 4 | Focused tests genuinely pin layout/wiring | pass (textual wiring caveat) | `ui38-agent-session.test.ts:51-73` executes `commandListMarkup()`; wiring asserted from real source |
| 5 | Evidence hashes/gates honest | pass | recomputed hashes; gates re-run; append-only corrections at `53d90d1`/`8e68eae`/`09ff076` |
| 6 | Design review + L5/L6 listed outstanding | pass | `t0004-history-dropdown.md:6,62-65,109-112`; `0024-agent-session-detail.md:3,62` |

## 1. Layout and wiring (check 1)

`commandListMarkup(current, older)` is now the single list-template source (`agent-detail-content.js:78-83`). For a populated list it returns the `<details class="agent-command-archive" data-testid="agent-command-archive">` string before anything else, with no `open` attribute and one `<summary data-testid="agent-command-history-toggle">`; `renderCommands()` assigns that string directly to `list.innerHTML` at `:120`, so the archive is the first child of `.agent-command-list`. Each history row is a `<button data-archive-command="…">` inside the details; the delegated click handler at `:190-195` sets `selectedCommandId` and calls `renderCommands(currentCommands)`, and `recentCommands()` re-picks that command as `current` at `:117-119`. Only `commandMarkup(current, true)` is rendered in the main region (`:81`), so exactly one `article.agent-command` exists and D-196/T-0002 one-screen-one-command is preserved. `escapeHtml()` escapes quotes (`src/desktop/renderer/ui/html.js:5-12`), so the new attribute interpolation is not an injection regression. CSS changes (`shell.css:1196-1200`) are margin/toggle-color restyling only, not visual redesign.

## 2. Scope (check 2)

Per-commit `git show --name-only` confirms `25b8b9e` changed exactly the two product files plus the focused unit test; `450d71f` changed exactly the D-200 test; the four evidence commits changed only `evidence/AGENT-UI-ANNOTATIONS-001/`. `git diff fca462a HEAD -- src` lists only `agent-detail-content.js` and `shell.css`, and `git diff fca462a HEAD -- evidence/DESKTOP-IME-001` is empty. The only files outside the enumerated set in this review window are `team/dispatch-log.jsonl` and `todo/decisions.md` from `f2ddcc5` (D-200): these are the L10 decision index and dispatch record authored by the parent agent, not product code and not part of T-0004 implementation. No out-of-scope product change found.

## 3. D-200 baseline pin (check 3)

`450d71f` imports `execFileSync`, defines `BASELINE_COMMIT = 'df33996a7e781af85005bbb97af7946c7b61fcda'`, and hashes `git show <baseline>:<file>` bytes (`desktop-ime-001-selectors.test.ts:12-22,30-37`). It keeps the `report.head` equality check and the exact two-key `sourceHashes` key-set assertion, so changing the report, changing the baseline, or removing a pinned file still fails. `evidence/DESKTOP-IME-001/report.json` was last touched by `752cbb9` and is byte-identical across the task window. Independently computed baseline blobs match the report pins: `c9524c8fc940…` and `9c14d9a10685…`. This is a correction of the assertion's referent (diagnosis-time snapshot, per D-200), not a relaxation: it cannot turn the stale working-tree hash into a pass. Minor portability note: the test now requires `git` on PATH and a real repo checkout; acceptable here, worth remembering if tests are ever copied to a source-only bundle.

## 4. Test strength (check 4)

The new case at `ui38-agent-session.test.ts:45-74` calls the real exported function with representative commands and asserts: markup begins with `<details`, archive appears before `data-command-id=`, no `<details … open>`, exactly one `<summary>` with the specified testid, both `data-archive-command` hooks, exactly one `class="agent-command"`, and source-level presence of the selection assignment, `renderCommands(currentCommands)` and `commandListMarkup(current, older)`. These would fail on reordering, adding a second summary, defaulting open, dropping row hooks, duplicating the current command, or removing the click wiring. Honest limitation (recorded in evidence): no DOM/jsdom, so the click path is pinned by source text rather than executed events; 验收 L5/L6 must cover real GUI behavior. Observation for the GUI check: re-rendering replaces `list.innerHTML`, so a row click collapses the details element; this does not violate the stated criteria but should be confirmed as acceptable UX at L6.

## 5. Evidence and gates (check 5)

Recomputed SHA-256 of `agent-detail-content.js` (`e24b5bfe…`), `shell.css` (`27806dfd…`), `ui38-agent-session.test.ts` (`93dc9470…`) and `desktop-ime-001-selectors.test.ts` (`4cafe8bd…`) matches `t0004-history-dropdown.md:31-33,91-94` exactly. The initial evidence mislabeled `f2ddcc5` as the implementation commit and recorded a stale `pnpm test` FAIL; both were corrected in append-only commits `53d90d1`, `8e68eae`, `09ff076`, with the original text preserved and a correction note. Independent re-run: focused 2 files / 9 tests pass; `pnpm test` 137 files / 914 tests pass (exit 0); `pnpm typecheck`, `pnpm build`, `pnpm check` all exit 0 (`check` reports the same 24 pre-existing WARN, no new ones). The Lead's gate numbers in the task brief are confirmed.

## 6. Outstanding gates (check 6)

`t0004-history-dropdown.md:6` states T-0004 is not complete and the annotation stays open; `:62-65` and `:109-112` explicitly list dev-reviewer acceptance and user 点检 (验收 L5/L6) as pending, no DOM/GUI verification, and design-lead/visual-designer review unconfirmed. `docs/design/0024-agent-session-detail.md:3` still says 待 design-lead / visual-designer 审阅, and `:62` requires that review before new layout. No artifact claims design approval, L5 execution, or L6 confirmation. This review likewise does not close the task or mark the annotation resolved.

## Required follow-ups (non-blocking for this verdict; Lead to action before closure)

1. Complete the design-lead / visual-designer review required by `docs/design/0024-agent-session-detail.md:3,62` (D-199 constraint) and record its outcome; the current design doc still marks it pending.
2. Run 验收 L5 (real DSH GUI scenario: open agent session detail, verify archive is first/collapsed/one toggle, click a history row, confirm the one-screen-one-command result) and 验收 L6 (user point-check); do not treat the textual unit test as a substitute. Confirm whether dropdown collapse-after-selection is acceptable UX.
3. Keep T-0004 and `ann-mwvj9rxt-126a894a` open until Lead closes them; add the D-200 baseline-pin fix to the closure evidence so the stale-pin incident and its resolution remain traceable.
4. Optional hardening: add a DOM-level test (jsdom/happy-dom) for the delegated click handler, or document permanently why source-text wiring assertions are the accepted substitute.
