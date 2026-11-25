---
reviewer: "dev-reviewer"
task: "T-0007"
review_task: "D-203 / b49082d (implementation) / 81a9bf2 (evidence append) / diff e3d208b..HEAD: history dropdown relocated from the in-Session top bar into a standalone bar immediately after agent-detail-tabs and before content panels, outside the Session command scroll; rounded-rectangle trigger, click-to-open dropdown, row-to-detail, one-screen-one-command, polling re-render via stable parent, focused tests, evidence hashes/gates, whole-pane scroll residual risk"
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
blockers: []
non_blocking_notes:
  - "N1 (验收 L5/L6, highest residual risk — explicitly requested check 7): the bar is outside the Session .agent-command-list and .agent-command-shell, so list scrolling cannot move it. It is NOT outside the whole detail pane: .content-pane{height:100%;display:flex;flex-direction:column;overflow:auto} (shell.css:636-642) and .agent-detail-content{overflow:auto} (shell.css:1113-1115) remain scroll containers, while the new .agent-detail-history-bar is position:relative + flex:0 0 auto with NO position:sticky (shell.css:1694-1711). If total pane content exceeds viewport height (tall overview/file list, expanded ~11-row dropdown, short window), the bar scrolls out of view together with the tabs. D-203 only pins DOM hierarchy (tabs → bar → panels), so this is not a D-203 violation; D-202's '不随滚条滚' is still satisfied with respect to the command-detail list. Whether the bar must be sticky to the pane top is a design/L6 call — the evidence itself discloses this at t0007-history-bar-below-tabs.md:69. Do not silently add sticky in a later fix without a decision."
  - "N2 (verification limit): the four new focused tests exercise real exported markup functions for placement/scroll-boundary/one-command and pin exact source & CSS strings for click/keyboard/aria/render wiring, but no DOM harness dispatches events. Removing a required wiring line fails a test; a logic error behind an intact line would not. Same accepted method as T-0004..T-0006; 验收 L5 (real GUI) and L6 (user point-check) remain mandatory."
  - "N3 (interaction residual): because the bar sits outside every [data-agent-detail-panel], it stays visible while the 概览 / 文件引用 tabs are active. selectArchive() (agent-detail-content.js:189) switches the current command but does not call setDetail('session'), so a row click on a non-Session tab updates a hidden panel with no visible feedback until the user switches tabs. D-203 does not specify this case; confirm in L5/L6 whether row selection should auto-select the 会话 tab. Not a blocker for the dev checks."
  - "N4 (test-strength nuance): the two amended legacy tests still assert placement via commandListMarkup(), which is now a test-only helper (production uses historyBarMarkup() + commandDetailMarkup() separately at agent-detail-content.js:118-119); T-0006's 'top bar non-scrolling' CSS assertions check the base .agent-command-topbar{position:sticky} rule, which is intentionally overridden to position:static inside .agent-detail-history-bar. The T-0007 test pins the shipped path and the override, so no regression gap remains, but the legacy descriptions are now partly historical."
  - "N5 (scope choice): the bar is rendered only for the Lead detail page (agent-detail-content.js:236: isLead ? detailHeaderMarkup : tabsMarkup). Non-Lead agents have no history commands and intentionally show no empty control (evidence:70). If the user expects the bar on every agent page, that is a new requirement."
  - "N6 (gate scope): reviewer independently reproduced focused tests, pnpm test, pnpm typecheck and pnpm check. pnpm build was NOT re-run by this reviewer to honour the read-only instruction; it writes dist/**. Typecheck runs the same tsc project with --noEmit and the evidence plus the Lead gate statement both report build pass; the build chain is untouched by this diff."
  - "N7 (closure): this approve does not close T-0007 or ann-mwvo1ryu-622d5565, does not reuse any T-0004/T-0005/T-0006 approval as evidence, and does not substitute for design-lead / visual-designer verdicts, 验收 L5/L6, or the Lead's own closure. Prior T-0006 approvals are treated as superseded by D-203."
reasons:
  - "Check 1 (immediate sibling AFTER tabs, BEFORE panels): detailHeaderMarkup() = tabsMarkup() + historyBarMarkup() (agent-detail-content.js:77-79); mountAgentDetailContent writes `${isLead ? detailHeaderMarkup(detailKind) : tabsMarkup(detailKind)}` followed by the first [data-agent-detail-panel=overview] at :236-237. The history bar is a direct sibling of .agent-detail-tabs and precedes overview/session/files panels. t0007 test 1 pins the exact `</div><div class=\"agent-detail-history-bar\"` adjacency, the ordering, and the absence of panel/session/command markers in the header."
  - "Check 2 (outside Session command scroll): sessionMarkup() now mounts .agent-command-shell directly around .agent-command-list with no embedded topbar (agent-detail-content.js:88); .agent-command-list is the only overflow-y:auto region under the shell (shell.css:1143-1151). The bar lives at pane level, before the Session section — list scrolling cannot carry it away. Tests assert the bar markup contains no agent-session/agent-session-commands/agent-command-shell markers and pin both innerHTML hosts."
  - "Check 3 (rounded rectangle / click / row-to-detail / one-screen-one-command): commandTopBarMarkup() emits a single native <button> with --rounded/--outlined (agent-detail-content.js:66-67); shell.css:1226 binds --radius-md (not pill), :1227 the outline, :1231-1232 the hidden menu. Delegated click flips historyOpen, updates aria-expanded and menu.hidden (:190-200); rows carry role=button/tabindex=0/data-archive-command and Enter/Space is handled (:189,:201-205); selectArchive sets selectedCommandId and re-renders exactly one article.agent-command via commandDetailMarkup(current) (:69-70,:112-123). Tests pin hidden/expanded states, single-button count, row hooks and single-article count."
  - "Check 4 (polling wiring via stable parent): listeners are attached once to the stable `element` (:190,:201), not to a node replaced by re-render. renderCommands() writes historyBar.innerHTML and shell.innerHTML (:118-119); refresh() is called on mount (:213) and by setInterval (:151-156) and routes through renderCommands(), threading historyOpen back into the template. The historyBar node itself is queried once (:95) and never replaced, only its innerHTML. Tests pin all four wiring lines."
  - "Check 5 (tests genuinely pin placement/behavior): tests/unit/t0007-history-bar-below-tabs.test.ts calls the real exports detailHeaderMarkup/historyBarMarkup/commandDetailMarkup and asserts actual output (adjacency, ordering, no panels, no command ids, one article, closed/open aria+hidden, row hooks), then pins source/CSS wiring with exact strings. The two amended files changed only the superseded 'topbar written into shell' assertions to the new two-host wiring; no assertion was deleted or weakened. Independent run: 3 files / 12 tests pass (4 new). See N2/N4 for the known limits."
  - "Check 6 (evidence hashes/gates honest): recomputed SHA-256 of all five listed files matches t0007-history-bar-below-tabs.md:40-44 byte-for-byte (js cb814d1c… 297 lines; css d21c2ece…; t0006 72e13c5f…; ui38 8766d022…; t0007 f87ec9d6…). Implementation b49082dafa4a23241c986ee59ae9319aeeec5ff5 carries Decision:/Why:; evidence append 81a9bf2d7700a17d678de27725f5d686b28ed523 touches only the evidence file (git diff b49082d..HEAD = that one file). Commit scope is exactly the 7 declared files; no docs/, todo/, .chorus/ or other agent write-domain was included. Independent gate run: focused 3 files/12 tests PASS; pnpm test 139 files/922 tests PASS (exit 0); pnpm typecheck PASS (exit 0, no diagnostics); pnpm check PASS (exit 0, 24 pre-existing G3/G6/G7 WARN, no new ones). Build caveat: N6."
  - "Check 7 (whole-pane scroll residual risk): assessed explicitly in N1. Structurally sound for the required boundary (outside Session scroll); not pinned to the viewport because the bar is non-sticky inside two overflow:auto ancestors. Evidence discloses the same risk; it must be settled by 验收 L5/L6 rather than by this dev verdict."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0007-history-bar-below-tabs.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/annotation-ann-mwvo1ryu-d203.md"
  - "todo/decisions.md (D-203, line 197)"
  - "docs/design/0024-agent-session-detail.md (D-203 addendum, lines 64-68; gate at :3/:76)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/shell.css"
  - "tests/unit/t0007-history-bar-below-tabs.test.ts"
  - "tests/unit/t0006-history-topbar.test.ts"
  - "tests/unit/ui38-agent-session.test.ts"
  - "docs/conventions/review-protocol.md"
---

# REV-T-0007 — dev-reviewer verdict

> Scope: read-only review of implementation commit `b49082d`, evidence-append commit `81a9bf2` (HEAD), the diff `e3d208b..HEAD`, evidence `evidence/AGENT-UI-ANNOTATIONS-001/t0007-history-bar-below-tabs.md`, D-203 in `todo/decisions.md:197`, and ADR-0024 in `docs/design/0024-agent-session-detail.md:64-68`. Per dispatch, **prior T-0006 approvals are superseded and were not used as approval evidence**.
> Method: read-only git/file/diff inspection, independent SHA-256 recomputation, and independent re-run of the focused tests plus `pnpm test` / `pnpm typecheck` / `pnpm check`. Only this verdict file was written; no product code, tests, evidence, task status, decision, or other agent write-domain was modified.
> Verdict: **approve** — all seven requested checks pass at code level, zero blockers. This does **not** close T-0007 or `ann-mwvo1ryu-622d5565`, does **not** substitute for design-lead / visual-designer verdicts, and does **not** replace 验收 L5/L6 or the Lead's own closure.

## 0. Seven requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Bar is immediate sibling AFTER `agent-detail-tabs`, BEFORE content panels | pass | `detailHeaderMarkup()` = tabs + bar; `element.innerHTML = ${isLead ? detailHeaderMarkup(...) : tabsMarkup(...)}` then first `[data-agent-detail-panel]`; t0007 test 1 pins `</div><div class="agent-detail-history-bar"` |
| 2 | Outside Session command scroll | pass | `.agent-command-shell` now wraps only `.agent-command-list` (sole `overflow-y:auto`); bar is at pane level before the Session section; t0007 test 2 |
| 3 | Rounded rectangle, click→dropdown, row→detail, one-screen-one-command | pass | `--rounded` + `--radius-md` (not pill); delegated click/aria/hidden; `role=button` rows + Enter/Space; exactly one `article.agent-command` |
| 4 | Polling re-render wiring via stable parent | pass | click/keydown on stable `element`; `historyBar`/`shell` innerHTML rewritten by `renderCommands()` from `refresh()` + `setInterval`; `historyBar` node never replaced |
| 5 | Tests genuinely pin placement and behavior | pass | 4 new focused tests use real exported markup + exact source/CSS pins; 3 files/12 tests re-run green; amended assertions replaced rather than weakened (limits: N2/N4) |
| 6 | Evidence hashes / gates honest | pass | 5 SHA-256 values match table exactly; 297 lines; commit identity/scope verified; focused/test/typecheck/check reproduced (build caveat N6) |
| 7 | Whole `.agent-detail-content` overflow:auto residual risk | assessed | Bar outside Session scroll but non-sticky inside two `overflow:auto` ancestors; real risk, honestly disclosed at evidence:69; design/L6 decision, non-blocking (N1) |

## 1. Placement: tabs → bar → panels

`detailHeaderMarkup(detailKind, older = [], historyOpen = false)` returns `tabsMarkup(detailKind)${historyBarMarkup(older, historyOpen)}` (`agent-detail-content.js:77-79`). `mountAgentDetailContent` writes that header first and the overview panel immediately after (`:236-237`), with session and files panels following (`:251-252`). The bar therefore is the **immediate next sibling** of `.agent-detail-tabs` and precedes every `[data-agent-detail-panel]`. `historyBarMarkup()` wraps the D-202 `commandTopBarMarkup()` body in `.agent-detail-history-bar` (`:73-76`); the initial header uses empty history, then `mountLeadSession()` → `refresh()` → `renderCommands()` fills the stable bar node (`:112-123`, `:213`). Test 1 asserts the adjacent `</div><div class="agent-detail-history-bar" data-testid=...` sequence, tab-before-bar ordering, and absence of panel/session/command markers in the header. Non-Lead pages intentionally render tabs only (N5).

## 2. Outside the Session command scroll

`sessionMarkup()` previously embedded `<div class="agent-command-topbar">` inside `.agent-command-shell`; that element is removed (diff at `:88`). The shell now opens directly on `.agent-command-list` with the "正在读取…" placeholder. `renderCommands()` writes `historyBar.innerHTML = historyBarMarkup(...)` and `shell.innerHTML = commandDetailMarkup(current)` separately (`:118-119`). In CSS, `.agent-command-shell` is a non-scrolling flex column (`:1120-1127`), `.agent-command-list` is the only `overflow-y:auto` container (`:1143-1151`), and the bar is `flex:0 0 auto` with no `overflow-y:auto` (`:1696-1703`). Test 2 pins both directions: bar markup contains no session/shell/command markers; detail markup contains no history markers and exactly one command article.

## 3. Trigger and interaction semantics

- **Shape:** one native `<button>` with `agent-command-history-button--rounded --outlined` (`:66-67`); `.agent-command-history-button--rounded { border-radius: var(--radius-md); }` and the outline rule (`shell.css:1225-1227`). No `--radius-pill` in the history rules. The bar's nested `.agent-command-topbar` is reset to `position:static` (`shell.css:1704-1711`), so the D-202 sticky-in-shell form is explicitly retired rather than left as a conflicting rule.
- **Click / aria:** delegated click on `element` finds `[data-testid="agent-command-history-toggle"]`, flips `historyOpen`, writes `aria-expanded` and `menu.hidden` (`:190-200`). Template defaults to `hidden` + `aria-expanded="false"`; `historyOpen=true` yields visible menu + `"true"`; `aria-controls` matches the menu id.
- **Row → detail / one command:** rows are `role="button" tabindex="0" data-archive-command="…"` (`:67`); `selectArchive()` sets `selectedCommandId`, closes the dropdown and re-renders (`:189`). `commandDetailMarkup(current)` emits exactly one `article.agent-command` (`:69-70`). Enter/Space on a focused row call `preventDefault()` + `selectArchive()` (`:201-205`). No `<details>/<summary>` remnant.
- **Limits:** N3 (row click on a non-Session tab) and N2 (no DOM event execution in tests).

## 4. Delegation survives polling

`mountLeadSession()` queries the stable shell and bar nodes once (`:94-95`) and attaches `click`/`keydown` to `element` (`:190`,`:201`) — the mount root is never replaced. `renderCommands()` replaces only `historyBar.innerHTML` and `shell.innerHTML` (`:118-119`); `refresh()` calls `renderCommands()` both on mount (`:213`) and from `window.setInterval(..., POLL_MS)` (`:151-156`), and threads `historyOpen` into `historyBarMarkup()` so the expanded state survives a poll. Tests pin `element.addEventListener(...)`, `historyBar.innerHTML = ...`, `shell.innerHTML = ...` and `renderCommands(Array.isArray(commands) ? commands : []);`.

## 5. Test strength

The new `tests/unit/t0007-history-bar-below-tabs.test.ts` (4 tests, 106 lines) is not tautological: three of its assertions operate on the **actual returned markup** of the exported pure functions (header adjacency/ordering, bar/detail boundary, single article, closed/open aria+hidden, row hooks), while source/CSS text pins cover the runtime wiring that a pure function cannot exercise. The two amended legacy files changed only the superseded `shell.innerHTML = commandListMarkup(...)` expectation to the new two-host form (plus one comment each); no assertion was removed or loosened. Independent run: `3 files / 12 tests passed`. Known limits in N2 and N4; real GUI behavior remains 验收 L5/L6.

## 6. Evidence honesty, scope, gates

- **Hashes (recomputed at HEAD, all match evidence:40-44):** `agent-detail-content.js` = `cb814d1c44138f023d2d9b99d7dadd67678d31aa47085b5db66bffd01ad9a18d` (297 lines, verified); `shell.css` = `d21c2ece27eae2e975485e8199969603058e431b9c5cabe3ed8bada766389d80`; `t0006-history-topbar.test.ts` = `72e13c5f78741c67817c8843e3b72bacf52c420467560ab92ae969aeba13af7d`; `ui38-agent-session.test.ts` = `8766d02286c41353ba9ac8550466ea435b8d6f4bd8a1561dfc7808b8c0d0bd23`; `t0007-history-bar-below-tabs.test.ts` = `f87ec9d6edbd92896190e8635b4968ee9b391459ca4d47b38a3732c850e1a3e5`.
- **Identity / scope:** HEAD = `81a9bf2d7700a17d678de27725f5d686b28ed523`; implementation = `b49082dafa4a23241c986ee59ae9319aeeec5ff5` (both `Decision:` and `Why:` present, T-0006 approvals explicitly disclaimed). `git diff --name-only b49082d..HEAD` = only the T-0007 evidence file; `e3d208b..HEAD` = exactly the 7 declared files (2 product, 3 tests, 2 evidence). No `docs/`, `todo/`, `.chorus/`, or other write-domain in the commits.
- **Gates independently re-run:**

| Gate | Result |
|---|---|
| focused vitest (3 files) | PASS — 3 files / 12 tests (4 T-0007 tests) |
| `pnpm test` | PASS — 139 files / 922 tests, exit 0 |
| `pnpm typecheck` | PASS — exit 0, no diagnostics |
| `pnpm check` | PASS — exit 0, 24 pre-existing G3/G6/G7 WARN, no new ones |
| `pnpm build` | Not re-run by reviewer (writes `dist/**`); evidence and Lead gate statement both report PASS; same `tsc` project verified by typecheck (N6) |

The evidence's append-only pattern (commit-hash/scope appended in `81a9bf2`, original record untouched) is honest and independently checkable.

## 7. Whole-pane scroll residual risk (explicit assessment)

The bar satisfies the required boundary: it is **outside** `.agent-command-shell` and its only `overflow-y:auto` child `.agent-command-list`, so command-detail scrolling cannot move it, and it has `flex:0 0 auto` with no own scroll. However, both `.content-pane` (`:636-642`) and `.agent-detail-content` (`:1113-1115`) are `overflow:auto`, and the new bar is `position:relative` **without `position:sticky`** (`:1696-1703`). Therefore, when the visible panel plus the header exceeds the pane height, the entire pane scrolls and the bar (together with the tabs) leaves the viewport. This is a genuine residual risk, not a phantom: a tall overview, a long file list, an expanded ~11-row dropdown, or a short window can trigger it. D-203 specifies hierarchy (tabs → bar → content), not viewport pinning, so this is **not** a D-203 failure; D-202's "不随滚条滚" remains satisfied relative to the command list only. Evidence line 69 discloses exactly this and defers the sticky question to point-check. Recommendation: settle in 验收 L5/L6 with the user; if the bar must stay visible, make a new decision covering both tabs and bar (the tabs are non-sticky too), do not retrofit silently. Non-blocking for this dev verdict.

## 8. Outstanding gates (Lead must clear before closure)

1. **验收 L5** — real GUI scenario: bar directly under tabs and above panels, bar and tabs stay put while the command list scrolls independently, rounded rectangle, click/Enter/Space open dropdown, row switches the single visible command, and N1/N3 behavior confirmed.
2. **验收 L6** — user point-check against the exact annotation "历史记录下拉列表做在这个栏下方的一个栏" and the earlier "不是随着滚条滚" wording, including whether a sticky pane-top bar is required.
3. **ADR-0024:3/:76** — design-lead and visual-designer outcomes for D-203; dev approval does not substitute for them.
4. Keep T-0007 and `ann-mwvo1ryu-622d5565` open; no T-0004/T-0005/T-0006 approval may be cited as closure evidence. **This review did not mark the task complete.**
