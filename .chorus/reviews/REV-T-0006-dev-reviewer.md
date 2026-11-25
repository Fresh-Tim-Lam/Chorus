---
reviewer: "dev-reviewer"
task: "T-0006"
review_task: "D-202 / 9ea6cf3 / 1855598 / diff f667fbd..HEAD: history control moved from an in-scroll --radius-pill button to a --radius-md rounded-rectangle trigger in a sticky/fixed top bar that is a sibling OUTSIDE the command-detail scroll container; click-to-open dropdown, aria-expanded/hidden, Enter/Space, row-to-detail switching, one-screen-one-command, event delegation across polling re-render, focused tests, evidence hashes/gates"
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
blockers: []
non_blocking_notes:
  - "N1 (验收 L6, highest residual risk): the history dropdown is still IN document flow (.agent-command-history-menu: display:flex + margin-top:4px, no position:absolute, now with box-shadow:var(--shadow-2)) and hangs off the top-bar button, so opening it grows the sticky bar and reflows the detail region instead of floating as an overlay. 'Click opens a dropdown' is functionally met; the visual layering/feel must be user point-checked. Evidence t0006-history-topbar.md:69 discloses this. Do not fold an overlay rewrite into T-0006 without a new decision."
  - "N2 (验收 L5, GUI-less verification limit): the 'does not scroll with the list' property is guaranteed structurally — .agent-command-topbar is a flex sibling of the ONLY overflow-y:auto container (.agent-command-list) under .agent-command-shell, so list scrolling cannot move the bar. The additional position:sticky;top:0 pinning resolves against the outer .agent-detail-content/.content-pane scroll ancestor and was NOT browser-tested here. Run a real DSH GUI scenario to confirm 'rounded rectangle + top bar stays put + detail scrolls independently beneath'. Evidence t0006-history-topbar.md:67-68 records the same limit."
  - "N3 (test strength): the four focused tests genuinely pin structure (via exported pure markup functions) and code/CSS wiring (via exact source-text assertions), but no DOM harness executes the click/keydown handlers. Removing a wiring line would fail a test; subtle logic errors behind an intact line would not. This is the same accepted method as T-0005 and is honestly disclosed in the evidence — not a blocker, but L5/L6 remain mandatory."
  - "N4 (a11y, carried): aria-controls='agent-command-history-menu' pairs with a static id; duplicate ids would occur only if more than one agent-detail mount existed in one DOM. Harmless on the current single-mount path."
  - "N5 (ADR-0024 §旧记录归档): history rows still emit id/status/time only, no '一句摘要'. Pre-existing in baseline, unchanged by D-202, not requested by the annotation — keep as a separate bounded follow-up."
  - "N6 (gate sequencing): per ADR-0024:3/:63 and review-protocol §6, dev approval does not replace 验收 L0–L6 — especially L5 (real GUI) and L6 (user point-check) — nor the design-lead/visual-designer outcomes. Lead must confirm both and close the annotation/task itself. This verdict does NOT mark T-0006 complete."
reasons:
  - "Check 1 (top bar sibling / non-scrolling structure): commandTopBarMarkup() emits .agent-command-topbar; commandDetailMarkup() emits .agent-command-list; commandListMarkup() concatenates them as siblings (${topbar}${detail}); sessionMarkup() mounts both as flex children of .agent-command-shell. shell.css: .agent-command-shell{display:flex;flex-direction:column;min-height:0}; .agent-command-topbar{position:sticky;top:0;z-index:2;flex:0 0 auto}; the ONLY overflow-y:auto container is .agent-command-list{flex:1 1 auto;min-height:0;max-height:min(360px,42vh);overflow-y:auto}. The trigger is not a descendant of the scroll container, so the list cannot scroll it away."
  - "Check 2 (radius token): .agent-command-history-button--rounded{border-radius:var(--radius-md)} replaces the former --radius-pill binding. No '--radius-pill' appears in agent-detail-content.js; the only pill left in shell.css is the unrelated .activity-badge. Both focused tests assert the positive --radius-md binding, the negative pill binding, and the absence of the token in the history rules."
  - "Check 3 (click/keyboard/aria/row/one-command): delegated click on .agent-command-shell flips historyOpen, calls toggle.setAttribute('aria-expanded', String(historyOpen)) and menu.hidden = !historyOpen; the toggle is a native <button> so Enter/Space reach it via native activation. Rows are role=button tabindex=0 data-archive-command=... and a keydown listener accepts Enter/' ' with preventDefault + selectArchive(row). aria-controls points to the menu's id. selectArchive() sets selectedCommandId, closes the menu and re-renders; commandDetailMarkup(current) emits exactly one article.agent-command. All wired states are pinned by the tests."
  - "Check 4 (delegation across polling re-render): listeners are attached once to the stable shell node (element.querySelector('[data-testid=\"agent-command-shell\"]')); renderCommands() replaces only shell.innerHTML, and refresh() (setInterval polling) calls renderCommands(), so click/keydown wiring survives every re-render and historyOpen is threaded back into commandListMarkup(current, older, historyOpen). This is a real fix over attaching to a replaced node."
  - "Check 5 (focused tests genuinely pin): the new tests/unit/t0006-history-topbar.test.ts (4 tests) exercises the real exported commandTopBarMarkup/commandDetailMarkup/commandListMarkup and pins sibling placement/ordering, exactly one command article, --radius-md-not-pill, CSS flex/sticky/overflow-y:auto structure, default hidden + aria-expanded=false vs open state, history rows, and the exact wiring lines. The updated ui38 test adds a 5th pin covering single-button count, outlined class, ordering, keyboard path and refresh() call. T-0005's keyboard-coverage gap (REV-T-0005 check 5) is now closed by explicit event.key/role/tabindex/listener assertions."
  - "Check 6 (honest evidence/gates): recomputed SHA-256 of all four files matches the evidence table byte-for-byte (js 80fad38d..., css 7c9d15d1..., ui38 9a74aff5..., t0006 627eb0de...); line count 297, HEAD 1855598 and implementation commit 9ea6cf3d2f78... verified; commit scope is exactly the 6 declared files with Decision:/Why: present. Independently re-ran all gates: focused 2 files/8 tests, pnpm test 138 files/918 tests, pnpm typecheck/build/check all pass (check: 24 pre-existing G3/G6/G7 WARN, no new ones). Numbers are honest."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0006-history-topbar.md"
  - "todo/decisions.md (D-202, line 196)"
  - "docs/design/0024-agent-session-detail.md (D-202 addendum, lines 47-63; gate at :3/:66)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/shell.css"
  - "tests/unit/t0006-history-topbar.test.ts"
  - "tests/unit/ui38-agent-session.test.ts"
  - "docs/conventions/review-protocol.md"
  - ".chorus/reviews/REV-T-0005-dev-reviewer.md (superseded — cited only as the prior gap now closed)"
---

# REV-T-0006 — dev-reviewer verdict

> Scope: read-only review of commits `9ea6cf3` (implementation) and `1855598` (evidence append), the diff `f667fbd..HEAD`, evidence `evidence/AGENT-UI-ANNOTATIONS-001/t0006-history-topbar.md`, D-202 in `todo/decisions.md:196`, and ADR-0024 in `docs/design/0024-agent-session-detail.md`. Per the dispatch, **all prior T-0005 approvals are superseded and were not reused** (REV-T-0005 is cited only as the record of a gap that this change closes).
> Method: read-only git/file/diff inspection, independent SHA-256 recomputation, and independent re-run of the focused tests and all four Lead gates. No product code, evidence, task status, decision, or other agent write-domain was modified by this review.
> Verdict: **approve** on all six requested dev checks, zero blockers. This does **not** close T-0006, does **not** resolve `ann-mwvj9rxt-126a894a`, and does **not** substitute for 验收 L5/L6 or the design-lead/visual-designer sign-offs.

## 0. Six requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Sticky/fixed top bar is a sibling outside the command-detail scroll container; does not scroll with the list | pass | `commandTopBarMarkup()` / `commandDetailMarkup()` concatenated as siblings; `.agent-command-shell{display:flex;flex-direction:column}`; `.agent-command-topbar{position:sticky;top:0;z-index:2;flex:0 0 auto}`; only `.agent-command-list` has `overflow-y:auto` |
| 2 | `--radius-md` used, `--radius-pill` not used for the trigger | pass | `shell.css:1224`; no pill binding in history JS/CSS; tests pin both directions |
| 3 | Click opens dropdown, aria-expanded/hidden wiring, Enter/Space, row-to-detail, one-screen-one-command | pass | `agent-detail-content.js:75-81,189-205`; `t0006-history-topbar.test.ts:58-77`; `ui38-agent-session.test.ts:45-104` |
| 4 | Event delegation survives polling re-render | pass | listeners on stable `shell`; `renderCommands()` replaces only `innerHTML`; `refresh()` → `renderCommands()` with `historyOpen` threaded |
| 5 | Focused tests genuinely pin placement/radius/non-scrolling structure/wiring | pass | 4 new focused tests exercise real exported markup functions + exact source/CSS pins; updated ui38 adds a 5th; T-0005 keyboard gap now closed |
| 6 | Evidence hashes/gates honest | pass | 4 SHA-256 recomputed = evidence table; commit identity/scope verified; all gates independently reproduced |

## 1. Top-bar placement and non-scrolling structure (check 1)

`commandTopBarMarkup()` (`:75-77`) emits `<div class="agent-command-topbar">` containing the archive button and dropdown; `commandDetailMarkup()` (`:78-80`) emits `<div class="agent-command-list" data-testid="agent-session-commands">` containing the single current command; `commandListMarkup()` (`:81`) returns `${commandTopBarMarkup(older, historyOpen)}${commandDetailMarkup(current)}`. `sessionMarkup()` (`:90`) mounts both as children of `<div class="agent-command-shell" data-testid="agent-command-shell">`.

In `shell.css`, `.agent-command-shell` is `display:flex; flex-direction:column; min-height:0` (`:1119-1126`), `.agent-command-topbar` is `position:sticky; top:0; z-index:2; display:flex; flex:0 0 auto` (`:1128-1140`), and `.agent-command-list` is `flex:1 1 auto; min-height:0; max-height:min(360px,42vh); overflow-y:auto` (`:1142-1151`). The top bar is therefore **not a descendant** of the only scrolling region; list scrolling physically cannot carry it away. The `position:sticky` pinning against the outer detail-pane scroll is an additional layer, not the load-bearing guarantee — see N2 for the untested browser detail.

Focused test `:17-32` pins this using the real exported functions: top bar does not contain `data-testid="agent-session-commands"` or `data-command-id=`, detail does not contain the archive/toggle testids, `commandListMarkup() === topbar + detail`, archive precedes the scroll container which precedes the single `data-command-id=`. The ui38 test adds the exact adjacent-`</div>` ordering assertion (`:57-59`).

## 2. Radius token (check 2)

`shell.css:1224` binds `.agent-command-history-button--rounded { border-radius: var(--radius-md); }`, replacing the T-0005 `--radius-pill` binding visible in the diff. The trigger keeps `--rounded`/`--outlined` class names but they are live, token-backed rules (`--radius-md`, `--color-border-strong`), not dead classes. A repo grep confirms the only remaining `--radius-pill` use in `shell.css` is `.activity-badge` (unrelated), and none appears in `agent-detail-content.js`. Test `:34-43` asserts the positive binding, the negative pill binding, absence of any `--radius-pill` in history rules, and absence of the token in the JS.

## 3. Click, keyboard, aria, row switching, one-screen-one-command (check 3)

- **Click / aria:** the delegated click listener (`:190-200`) finds `[data-testid="agent-command-history-toggle"]`, flips `historyOpen`, writes `toggle.setAttribute('aria-expanded', String(historyOpen))` and `menu.hidden = !historyOpen`. The template renders `aria-expanded="${historyOpen}"`, `aria-controls="agent-command-history-menu"` and a `${historyOpen ? '' : ' hidden'}` menu with matching id (`:76`); default is hidden/false, `commandListMarkup(..., true)` is visible/true. The toggle is a native `<button>`, so Enter/Space activate it via the browser's default button behavior and reach the same delegated click handler.
- **Keyboard on rows:** rows are `<div class="agent-command-history-row" role="button" tabindex="0" data-archive-command="…">`; the keydown listener (`:201-205`) accepts `Enter` or `' '`, calls `preventDefault()` and `selectArchive(row)`. This is the exact gap REV-T-0005 check 5 flagged; both new tests now pin `role="button" tabindex="0" data-archive-command=`, `"event.key !== 'Enter' && event.key !== ' '"`, and the `selectArchive(row)` line.
- **Row-to-detail / one-screen-one-command:** `selectArchive()` (`:189`) sets `selectedCommandId = row.getAttribute('data-archive-command')`, closes the dropdown and re-renders. `renderCommands()` (`:113-123`) picks `current = rows.find(id === selectedCommandId) ?? rows.at(-1)` and `older = rows.filter(id !== current.id).reverse()`; only `commandMarkup(current, true)` is emitted into the detail region, so exactly one `article.agent-command` exists. `escapeHtml` covers the interpolated attribute. Tests pin the single-article count and the row hooks.

No `<details>`/`<summary>` remnant. All requirements of D-202 and ADR-0024 §一屏一命令 / §旧记录归档 ("点击切换到详情") are preserved.

## 4. Delegation across polling re-render (check 4)

`mountLeadSession` queries the stable `.agent-command-shell` once (`:96`) and attaches `click` and `keydown` to it (`:190`, `:201`). `renderCommands()` replaces only `shell.innerHTML` (`:119`); `refresh()` — invoked immediately (`:213`) and by `setInterval(..., POLL_MS)` (`:151-156`) — calls `renderCommands()`, which rebuilds the markup with `commandListMarkup(current, older, historyOpen)`. Because the listener host node survives `innerHTML` replacement and `historyOpen` is re-threaded into the template, an open dropdown stays functionally wired and open across polls. This is a genuine structural improvement: the listener host is now the stable shell rather than a node inside the replaced subtree. The tests pin `shell.innerHTML = commandListMarkup(current, older, historyOpen);` and `renderCommands(Array.isArray(commands) ? commands : []);`.

Residual (not a stated criterion, for L5): re-render replaces nodes, so keyboard focus inside the dropdown is lost on each poll — carry forward from REV-T-0005 §2.

## 5. Do the focused tests genuinely pin the requirements? (check 5)

Yes. The four tests in `tests/unit/t0006-history-topbar.test.ts` are not tautological: tests 1 and 4 call the real exported `commandTopBarMarkup` / `commandDetailMarkup` / `commandListMarkup` and assert on their actual output (sibling placement, ordering, single command article, hidden/expanded states, row selection hooks); tests 2 and 3 assert exact CSS/`source` strings for the radius token and the flex/sticky/overflow structure plus the `innerHTML` host. Deleting or inverting any required wiring line would turn a test red. The updated `ui38-agent-session.test.ts` test adds the single-`<button>` count, outlined class, adjacent-`</div>` ordering, and the keyboard/refresh pins.

Limitations (honestly disclosed in the evidence and recorded as N3): assertions are structural/text-level, not DOM-event execution — no harness instantiates the page. This is the accepted T-0005 method and is adequate to pin the six asked-for properties at code level; real interaction remains 验收 L5/L6.

## 6. Evidence honesty, scope, and gates (check 6)

- **Hashes:** independently recomputed SHA-256 of all four files matches `t0006-history-topbar.md:39-42` exactly — `agent-detail-content.js=80fad38d…` (297 lines, verified by array count), `shell.css=7c9d15d1…`, `ui38-agent-session.test.ts=9a74aff5…`, `t0006-history-topbar.test.ts=627eb0de…`.
- **Identity/scope:** `HEAD = 1855598cab3e993a6c600d35f6f9af97e803de22`; implementation `9ea6cf3d2f7877ea60cce940818dcd8a8faa8442` carries `Decision:` and `Why:`. `git diff --name-status f667fbd..HEAD` is exactly the 6 declared files (2 product, 2 tests, 2 evidence); no `docs/`, `todo/`, `.chorus/`, or other agent write-domain was touched by the implementation. The append in `1855598` touches only the evidence file. T-0005 approvals are explicitly disclaimed in both commit body and evidence.
- **Gates (independently re-run):**

| Gate | Result |
|---|---|
| `pnpm exec vitest run tests/unit/t0006-history-topbar.test.ts tests/unit/ui38-agent-session.test.ts` | PASS — 2 files / 8 tests |
| `pnpm test` | PASS — 138 files / 918 tests |
| `pnpm typecheck` | PASS — no diagnostics |
| `pnpm build` | PASS |
| `pnpm check` | PASS — 24 pre-existing G3/G6/G7 WARN, no new ones |

The evidence's note that an initial `check` failed on granularity (298→306 lines) and was fixed by compressing to 297 rather than by loosening the gate is consistent with the verified line count and current green check. Numbers are honest.

## 7. Outstanding gates (non-blocking for this dev verdict; Lead must clear before closure)

1. **验收 L5** — real DSH GUI scenario: confirm the trigger renders as an `--radius-md` rounded rectangle, the top bar stays put while the command list scrolls, the detail scrolls independently beneath it, click/Enter/Space open the dropdown and switch rows, and exactly one command is in the main area (N1/N2).
2. **验收 L6** — user point-check against the exact rejection wording "按钮做成圆角矩形，并且不是随着滚条滚，而是做成一个顶栏", including the in-flow expanded dropdown (N1). This is the deciding gate after two rounds of visual rejection.
3. **ADR-0024:3/:66** — confirm design-lead and visual-designer outcomes against D-202; dev approval does not substitute for them.
4. Keep T-0006 and `ann-mwvj9rxt-126a894a` open until Lead closes them; do not cite any T-0005 review/approval as closure evidence. This review did **not** mark the task complete.
