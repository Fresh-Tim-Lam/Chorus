---
reviewer: "dev-reviewer"
task: "T-0005"
review_task: "re-review of the request-changes fix ONLY: ad3be96 (test-only keyboard pin) + 70aad36 (append-only evidence); prior verdict REV-T-0005-dev-reviewer.md check 5 (regression). D-201 / ann-mwvj9rxt-126a894a unchanged."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
reasons:
  - "Check 5 gap closed: the focused it() now contains four additional assertions that pin role=\"button\" tabindex=\"0\" data-archive-command=, the Enter/Space key match, preventDefault()+selectArchive(row) in the keydown path, and refresh()->renderCommands(...) re-render. An in-memory mutation simulation (no repo file written) confirms every targeted removal makes the corresponding assertion fail: role removed, tabindex removed, both removed, Enter/Space match removed, preventDefault removed, selectArchive removed from the keydown handler, whole keydown listener removed, refresh->renderCommands removed, and historyOpen threading removed all FAIL the pin. The prior 'removing keyboard support leaves all 4 tests green' defect no longer holds."
  - "No product code changed by the fix: git diff 675f53b..HEAD touches exactly two files — tests/unit/ui38-agent-session.test.ts (ad3be96) and evidence/AGENT-UI-ANNOTATIONS-001/t0005-history-dropdown-button.md (70aad36). Recomputed SHA-256: agent-detail-content.js = 2b98958daf12c72dcbb1f2266bd0b508499a9f8a92804c7d81c99de819860546 and shell.css = 05caf5c6e5767323db02399cbdfd94e19d20d0adc26272ecea57be2269837032 — both byte-identical to the implementation commit 85215de and the original evidence table. Test file = 86deb8f9cb66709ceb9e7d7823b30f5ef5a1b0d286eb08a2110e6afed18bdfde, matching the appended evidence table."
  - "Gates honest: independently re-ran pnpm exec vitest run tests/unit/ui38-agent-session.test.ts = 1 file / 4 tests pass; pnpm test = 137 files / 914 tests pass (exit 0). The Lead's recorded 137/914 and the evidence table reproduce exactly. Earlier checks 1-3, 5-6 from the prior review remain valid and were not re-opened."
  - "Design gate is satisfied: .chorus/reviews/REV-T-0005-design-lead.md and REV-T-0005-visual-designer.md both exist with verdict: approve for D-201. The only gates still outstanding are 验收 L5 (real DSH GUI scenario) and 验收 L6 (user point-check). NOTE: the evidence appendix line 'design-lead / visual-designer 复审 ... 仍未完成' was true at 11:45:04 but is now stale with respect to those two approval files; it does not change this verdict."
  - "Scope/authority: read-only review. No product code, evidence, task status, or decision was modified. This verdict approves only the request-changes fix; it does NOT mark T-0005 complete, does NOT close ann-mwvj9rxt-126a894a, and does NOT substitute 验收 L0-L6 (评审通过 ≠ 验收通过)."
evidence_refs:
  - ".chorus/reviews/REV-T-0005-dev-reviewer.md"
  - ".chorus/reviews/REV-T-0005-design-lead.md"
  - ".chorus/reviews/REV-T-0005-visual-designer.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0005-history-dropdown-button.md"
  - "tests/unit/ui38-agent-session.test.ts"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/shell.css"
  - "git show ad3be96 / git show 70aad36 / git diff 675f53b..HEAD"
---

# REV-T-0005 — dev-reviewer recheck verdict (request-changes fix)

> Scope: this is a **re-review of the request-changes fix only** — commits `ad3be96` (test-only) and `70aad36` (append-only evidence) plus the appended section of `evidence/AGENT-UI-ANNOTATIONS-001/t0005-history-dropdown-button.md`. The prior verdict `REV-T-0005-dev-reviewer.md` gave `request-changes` solely on check 5 (keyboard support implemented but not test-pinned); checks 1-3, 5-6 already passed and are not re-opened.
> Method: read-only git/diff/file inspection, SHA-256 recomputation, in-memory mutation simulation of the exact `toContain` assertions (no repository file written), and independent re-run of the focused test and `pnpm test`. No product code, evidence, task status, or decision was modified by this review.
> Verdict: **approve** for the request-changes fix. This does **not** mark T-0005 complete, does **not** close `ann-mwvj9rxt-126a894a`, and does **not** replace 验收 L5/L6.

## 0. Requested rechecks — results

| # | Requested check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Test fails if role/tabindex/Enter/Space/preventDefault/selectArchive or refresh->renderCommands wiring is removed | **pass** | `ui38-agent-session.test.ts:81,92-95`; mutation simulation below |
| 2 | No product code changed by the fix | **pass** | `git diff 675f53b..HEAD` = 2 files (test + evidence); both product hashes unchanged |
| 3 | Gates honest — Lead re-ran `pnpm test` 137/914 pass | **pass** | independent re-run: focused 4/4, full 137 files / 914 tests, exit 0 |

## 1. Regression pin is now real (check 1)

The fix adds four assertions inside the existing focused `it()` (`tests/unit/ui38-agent-session.test.ts:79-95`):

- `:81` — `expect(markup).toContain('role="button" tabindex="0" data-archive-command=')`
- `:92` — `expect(source).toContain("event.key !== 'Enter' && event.key !== ' '")`
- `:93` — `expect(source).toContain('if (row) { event.preventDefault(); selectArchive(row); }')`
- `:95` — `expect(source).toContain('renderCommands(Array.isArray(commands) ? commands : []);')`

Each literal is present in the real product file (`agent-detail-content.js:79,203,205,131`) and absent from any unrelated code path, so an `includes`-style removal makes the pin fail. Because these are `toContain` assertions on file contents, an in-memory simulation (read actual source, remove one feature, re-evaluate the exact assertion) is equivalent to running the mutated repo; no repository file was touched.

| Simulated removal | Pinned assertion | Outcome |
|---|---|---|
| `role="button"` removed from row template | `roleTabindex` | **FAILS** (pin works) |
| `tabindex="0"` removed from row template | `roleTabindex` | **FAILS** (pin works) |
| both removed | `roleTabindex` | **FAILS** (pin works) |
| `event.key !== 'Enter' && event.key !== ' '` changed | `enterSpace` | **FAILS** (pin works) |
| `preventDefault()` removed from keydown handler | `preventSelect` | **FAILS** (pin works) |
| `selectArchive(row)` removed from keydown handler | `preventSelect` | **FAILS** (pin works) |
| whole keydown listener removed | `enterSpace` | **FAILS** (pin works) |
| `refresh()` -> `renderCommands(...)` removed | `refreshRender` | **FAILS** (pin works) |
| `commandListMarkup(current, older, historyOpen)` threading removed | `historyThread` (pre-existing pin, `:89`) | **FAILS** (pin works) |

The prior defect ("removing keyboard support still leaves all 4 tests green; repo-wide grep finds no other pin") is closed. The pin is a **source-text** pin, not a DOM behavior test (no DOM harness in this environment) — correct keyboard behavior in a real browser / with assistive technology still belongs to 验收 L5/L6.

## 2. No product code changed (check 2)

- `git diff --name-status 675f53b..HEAD` = `M tests/unit/ui38-agent-session.test.ts`, `M evidence/AGENT-UI-ANNOTATIONS-001/t0005-history-dropdown-button.md` — exactly the two new commits and nothing else.
- Recomputed SHA-256 after the fix:
  - `src/desktop/renderer/shell/content/agent-detail-content.js` = `2b98958daf12c72dcbb1f2266bd0b508499a9f8a92804c7d81c99de819860546` — identical to `85215de` and the original evidence table.
  - `src/desktop/renderer/shell/shell.css` = `05caf5c6e5767323db02399cbdfd94e19d20d0adc26272ecea57be2269837032` — identical to `85215de` and the original evidence table.
  - `tests/unit/ui38-agent-session.test.ts` = `86deb8f9cb66709ceb9e7d7823b30f5ef5a1b0d286eb08a2110e6afed18bdfde` — matches the appended evidence table (original `d48d78ef…` retained as history).
- `git diff --exit-code` on all three files = 0 after review. The fix is genuinely test-and-evidence-only; no product behavior was altered to satisfy the review.

## 3. Gate honesty (check 3)

- `pnpm exec vitest run tests/unit/ui38-agent-session.test.ts`: **1 file / 4 tests pass** (exit 0), including the new keyboard assertions.
- `pnpm test`: **137 files / 914 tests pass** (exit 0) — reproduces the Lead's recorded number and the appended evidence table exactly. No hidden failure, no skipped focused test.

## 4. Earlier checks and design approvals

Checks 1-3 and 5-6 of the prior review were already `pass` and are unchanged by these two commits. The design gate is satisfied: `REV-T-0005-design-lead.md` (`verdict: approve`, design compliance) and `REV-T-0005-visual-designer.md` (`verdict: approve`, visual/style compliance) both exist for D-201 and supersede the T-0004 approvals. One bookkeeping note: the appended evidence section states the design-lead/visual-designer re-review was "仍未完成" — accurate at its 11:45 timestamp but now stale relative to those two approval files. This is a record-keeping discrepancy, not a gate failure; no evidence file was modified by this review.

## 5. Outstanding gates (Lead must clear before closure)

1. **验收 L5** — real DSH session scenario: rounded outlined button appearance, click-to-open dropdown, dropdown staying open across polling, row click/Enter/Space switching detail, one command in the main area, and long-history scroll behavior.
2. **验收 L6** — user point-check against the exact L6 rejection wording (`圆角矩形框按钮点击下拉列表`), including the disclosed in-flow (non-overlay) dropdown, collapse-after-selection, pill-radius, and focus-loss-on-rerender trade-offs. Mock/textual tests do not substitute.

Keep T-0005 and `ann-mwvj9rxt-126a894a` open until Lead closes them. This re-review does not mark T-0005 complete.
