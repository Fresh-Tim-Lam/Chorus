---
reviewer: "dev-reviewer"
task: "T-0005"
review_task: "D-201 / 85215de / 0534b17 / diff 5679956..HEAD: rounded outlined history button + dropdown, re-render state, row switching, keyboard, focused tests, evidence hashes/gates"
verdict: request-changes
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: fail
reasons:
  - "Checks 1-4 and 6 pass in the implementation: commandListMarkup() emits exactly one <button> (rounded + outlined, aria-expanded/aria-controls) as the first child of agent-command-list, no <details>/<summary>; historyOpen closure state is threaded into every renderCommands() call so polling survives; a history row sets selectedCommandId and only one article.agent-command is rendered; a keydown listener handles Enter/Space on role=button rows. All hashes and gates independently reproduce."
  - "Check 5 fails narrowly: the focused test pins markup, CSS, click wiring and row-selection wiring but contains NO assertion for the keydown/Enter/Space path (no check of event.key === 'Enter' / ' ', role=\"button\" tabindex=\"0\", or the keydown listener). Removing or breaking keyboard support would still leave all 4 focused tests green. A repo-wide grep confirms no other test pins it. Minimal fix: add 2-3 assertions to the single it() block."
  - "Check 2 is only indirectly pinned (source-text presence of 'commandListMarkup(current, older, historyOpen)'); acceptable given no DOM harness, but a DOM-level test would be stronger."
  - "Outstanding (not a defect of this verdict, but blocks closure): ADR-0024:66 requires design-lead/visual-designer review before the new layout; evidence t0005:70 says it is unconfirmed; 验收 L5/L6 and user 点检 remain. This review does not mark T-0005 complete."
evidence_refs:
  - ".chorus/reviews/REV-T-0005-dev-reviewer.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0005-history-dropdown-button.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/annotation-ann-mwvj9rxt-l6-rejection.md"
  - "todo/decisions.md"
  - "docs/design/0024-agent-session-detail.md"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/shell.css"
  - "tests/unit/ui38-agent-session.test.ts"
---

# REV-T-0005 — dev-reviewer verdict

> Scope: implementation commit `85215de`, evidence commit `0534b17`, diff `5679956..HEAD`; D-201 in `todo/decisions.md:195`, ADR-0024 in `docs/design/0024-agent-session-detail.md` (D-201 revision at :47-58, gate at :66); evidence `evidence/AGENT-UI-ANNOTATIONS-001/t0005-history-dropdown-button.md`.
> Method: read-only file/git/diff/SHA-256 inspection plus independent re-run of the focused test and all four Lead gates. No product code, evidence, task status, or decision was modified by this review. Prior T-0004 approvals are treated as superseded per D-201.
> Verdict: **request-changes** — one fixable test-coverage gap; the implementation behavior itself satisfies all requested checks. This review does **not** close T-0005 or mark it complete.

## 0. Six requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Exactly one rounded outlined button at top, no details/summary, click toggles hidden dropdown with aria-expanded | pass | `agent-detail-content.js:78-82,191-201`; `shell.css:1196-1205`; `ui38-agent-session.test.ts:53-72,87-91` |
| 2 | Dropdown state survives polling re-render | pass (source-text pin) | `agent-detail-content.js:107,114-124,131`; `ui38-agent-session.test.ts:85` |
| 3 | History rows switch current command detail; one-screen-one-command remains | pass | `agent-detail-content.js:117-120,190,193-194`; `ui38-agent-session.test.ts:74-77,84` |
| 4 | Keyboard Enter/Space on rows | pass (implementation) / **not test-pinned** | `agent-detail-content.js:79,202-206`; no assertion in `ui38-agent-session.test.ts` |
| 5 | Focused tests genuinely pin these | **fail** | `ui38-agent-session.test.ts:44-92` omits keyboard entirely; repo-wide grep finds no other pin |
| 6 | Evidence hashes/gates honest | pass | recomputed 3 SHA-256 = evidence table; gates re-run; both commits carry `Decision:`/`Why:` |

## 1. Button, dropdown and aria state (check 1)

`commandListMarkup(current, older, historyOpen = false)` (`agent-detail-content.js:78-82`) returns the archive as a `<div class="agent-command-archive">` before `commandMarkup(current, true)`; there is no `<details>` or `<summary>`, and exactly one `<button class="…--rounded …--outlined" data-testid="agent-command-history-toggle" aria-expanded="…" aria-controls="agent-command-history-menu">`. The menu is `<div data-testid="agent-command-history-menu" id="agent-command-history-menu" hidden>` by default. CSS at `shell.css:1198-1201` binds `--rounded` to `border-radius: var(--radius-pill)` and `--outlined` to `border: 1px solid var(--color-border-strong, var(--color-border))` — token-backed, not dead class names. The delegated click handler (`:191-201`) flips `historyOpen`, calls `toggle.setAttribute('aria-expanded', String(historyOpen))` and `menu.hidden = !historyOpen`. The focused test asserts all of this against the real exported template plus source/CSS text (`ui38-agent-session.test.ts:53-72,87-91`).

## 2. State across polling re-render (check 2)

`historyOpen` is declared once in the `mountLeadSession` closure (`:107`) and passed into `commandListMarkup(current, older, historyOpen)` on every `renderCommands()` call (`:120`); `refresh()` (polling, `:125-131`) calls `renderCommands()`, so an expanded dropdown is rebuilt expanded. Event listeners are attached to the stable `list` container, so `list.innerHTML` replacement does not detach them. The test pins the mechanism textually (`ui38-agent-session.test.ts:81,85`) rather than executing a poll; acceptable absent a DOM harness, but weaker than a behavioral test. Note for L5: re-render replaces nodes, so keyboard focus inside the dropdown is lost on poll — not a stated criterion, worth confirming as acceptable UX.

## 3. Row selection and one-screen-one-command (check 3)

`renderCommands()` picks `current = rows.find(id === selectedCommandId) ?? rows.at(-1)` and `older = …filter(id !== current.id).reverse()` (`:117-119`); only `commandMarkup(current, true)` enters the main region, so exactly one `article.agent-command` exists (`:81`). Clicking a row calls `selectArchive` (`:190`) which sets `selectedCommandId = row.getAttribute('data-archive-command')`, collapses the dropdown and re-renders. EscapeHtml escapes quotes (`src/desktop/renderer/ui/html.js:5-12`), so the attribute interpolation is not an injection regression. Test pins row hooks and single-article count at `ui38-agent-session.test.ts:74-77,84`.

## 4. Keyboard (check 4 — implemented, not pinned)

Rows are `<div class="agent-command-history-row" role="button" tabindex="0" data-archive-command="…">` (`:79`), and a `keydown` listener (`:202-206`) accepts `Enter` or `' '`, calls `preventDefault()` and `selectArchive(row)`. The toggle is a native `<button>`, so Enter/Space reach the click handler through native activation. Behavior is correct. However, `ui38-agent-session.test.ts:44-92` contains no assertion about `keydown`, `event.key`, `role="button"`, `tabindex`, or the listener; a repo-wide grep shows no other test covering it. Removing the listener or changing the key match would not fail any test.

## 5. Required change (check 5)

Add to the existing `it()` in `tests/unit/ui38-agent-session.test.ts` (no new file needed):
- `expect(markup).toContain('role="button" tabindex="0" data-archive-command=')` (pins focusable row semantics);
- source pins for the listener, e.g. `expect(source).toContain("event.key !== 'Enter' && event.key !== ' '")` and `expect(source).toContain("if (row) { event.preventDefault(); selectArchive(row); }")`.

Optionally strengthen check 2 with a source pin that `refresh()` calls `renderCommands(...)`. Then re-run the focused test and re-request review. This is a test-only change; do not alter product behavior to satisfy it.

## 6. Evidence, scope and gates (checks 6 and scope)

- `git diff --name-status 5679956..HEAD` = exactly 5 files: 3 product/test files in `85215de` and 2 evidence files in `0534b17`; no unrelated product change. Both commits carry `Decision:` and `Why:` (L10).
- Independently recomputed SHA-256 of the three files matches `t0005-history-dropdown-button.md:40-42` byte-for-byte: `agent-detail-content.js=2b98958d…`, `shell.css=05caf5c6…`, `ui38-agent-session.test.ts=d48d78ef…`; `git diff --exit-code` on all three = 0 (working tree unmodified after commit).
- Independently re-ran all gates: focused `4/4` pass; `pnpm test` **137 files / 914 tests pass** (exit 0); `pnpm typecheck`, `pnpm build`, `pnpm check` exit 0 (`check` reports 24 pre-existing WARN, no new ones). The Lead's gate numbers and the evidence table are honest.

## 7. Outstanding gates (non-blocking for this verdict; Lead must clear before closure)

1. Add the keyboard assertions in §5 and re-review.
2. ADR-0024:66 requires design-lead / visual-designer review before the new layout; `t0005:70` states it is unconfirmed. D-201 does not waive this.
3. Run 验收 L5 (real DSH GUI: rounded outlined button appearance, click-to-open dropdown, dropdown stays open across polling, row click/keyboard switches detail, one command in main area) and 验收 L6 (user point-check against the exact L6 rejection wording). Confirm the three disclosed UX choices: in-flow dropdown (no overlay), collapse-after-selection, focus loss on re-render.
4. Keep T-0005 and `ann-mwvj9rxt-126a894a` open until Lead closes them; do not cite any T-0004 approval as closure evidence.
