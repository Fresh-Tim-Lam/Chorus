---
reviewer: "dev-reviewer"
task: "T-0009"
review_task: "D-205 (overlay history popover) + D-206 (same-level command detail); implementation commit 47376cf, evidence-append commit 6259cf7 (HEAD), diff 02f2b89..HEAD; evidence/AGENT-UI-ANNOTATIONS-001/t0009-overlay-popover-same-level-detail.md; todo/decisions.md D-204/D-205/D-206; docs/design/0024-agent-session-detail.md (ADR-0024) D-204-D-206 addenda"
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
blockers: []
non_blocking_notes:
  - "N1 (验收 L5/L6, highest residual risk): no DOM harness exists in this environment; the six focused tests validate real exported markup functions plus exact source/CSS string pins, but never dispatch a real click/Escape/resize/scroll. They fail if a required line is removed; a logic error behind an intact line would not fail them. The evidence itself discloses this at t0009...md:69. Real GUI point-check (no bar growth, no clipping, anchor tracking, outside-click/Escape, tab-switch close) remains mandatory and cannot be replaced by this verdict."
  - "N2 (verification limit — gates): this reviewer re-ran the focused file (6/6 PASS) and independently recomputed all seven SHA-256 values and the commit scope. The full `pnpm test` 141/932 and `pnpm typecheck`/`pnpm build`/`pnpm check` PASS results were supplied by the Lead and are internally consistent with the evidence and with the T-0008 baseline (140/926 +1 file/+6 tests), but were not re-run in full by this reviewer; per review-protocol.md §4.4 a re-run-to-green does not add authority. `pnpm build` also writes dist/** and was intentionally not re-run under the read-only instruction."
  - "N3 (test strength): 3 of 6 focused tests are pure markup assertions on exported functions; the other 3 pin implementation strings. This genuinely pins the declared overlay/same-level structure (reverting any pinned structure fails a test) but is not a behavioral DOM test. Same accepted method as T-0004..T-0008; see N1."
  - "N4 (ARIA nuance): the menu container carries role=\"menu\" while its rows remain role=\"button\" (agent-detail-content.js:66). If role=\"menu\" is kept, WAI-ARIA expects role=\"menuitem\" children; current rows predate D-205 and were deliberately preserved for D-196 keyboard semantics. Minor a11y polish, not a D-205/D-206 violation; resolve via design/L6 if needed, do not silently rewrite row roles."
  - "N5 (portal lifecycle residual): the body-level portal and its document/window listeners are removed only in the returned `stop()` (agent-detail-content.js:192-200). The shell caches views and calls `destroy()` on restoring (tabs-view.js:131-133) but not on ordinary tab close (tabs-view.js:224-230), a pre-existing pattern; a cached, closed Lead tab therefore keeps an empty display:contents portal plus global listeners. A document-level click on close will call closeHistory() first, so no orphaned visible menu is expected. Low risk; recommend a follow-up lifecycle task, not a T-0009 blocker."
  - "N6 (hardcoded ids/clamp): the menu id `agent-command-history-menu` and `aria-controls` are hardcoded (:66), so two simultaneously mounted Lead detail panes would collide; D-106 P0 has no split view, so low risk. `placeMenu()` clamps left with a fixed 240px estimate (:106) and uses min-width:220px (shell.css:1216); extreme narrow viewports may need visual tuning — already declared as an L6 item at evidence:71."
  - "N7 (prior review supersession): no T-0004..T-0008 approval, including the T-0007 dev approval, was used as evidence for this verdict. Where D-205/D-206 conflict with earlier shapes, the newer decisions govern. The T-0007 N1 whole-pane-scroll observation is partially mitigated for the menu (fixed portal escapes `.agent-detail-content` overflow) but the trigger bar itself is still non-sticky inside two overflow:auto ancestors; that remains a design/L6 question, not a D-205 failure."
  - "N8 (closure): this approve does not mark T-0009 complete, does not close either annotation, does not substitute for design-lead / visual-designer verdicts, acceptance L5/L6, or the Lead's own closure."
reasons:
  - "Check 1 (true overlay popover): at mount `document.body.appendChild(portal)` then `portal.appendChild(menu)` moves the menu out of the history bar (agent-detail-content.js:98-101, :117); `.agent-command-history-portal{display:contents}` and `.agent-command-history-menu{position:fixed;z-index:40;...;min-width:220px;max-height:min(320px,50vh);overflow-y:auto}` (shell.css:1215-1216) with no margin-top and bar `flex:0 0 auto` / no overflow-y (shell.css:1682-1689). `placeMenu()` anchors top=rect.bottom+4 and clamped left to the toggle's viewport rect (:106) and re-runs on window resize and capture-phase scroll (:178, :185-186). `onDocumentClick`/`onDocumentKeydown` close on outside click/Escape and restore aria-expanded/focus (:176-177). No `historyBar.style.height` and no inline height anywhere. Pass."
  - "Check 2 (same-level command detail): `sessionMarkup(true)` emits exactly one `<article class=\"agent-command\" data-testid=\"agent-command-detail\">` immediately followed by `<form class=\"lead-composer\">...<textarea...` under `section.agent-session` (agent-detail-content.js:83-87); `commandDetailMarkup()` returns a single article for both normal and empty state (:62, :69); `renderCommands()` uses `detail.outerHTML = commandDetailMarkup(current)` for in-place replacement (:119). No `.agent-command-shell`/`.agent-command-list` in JS or CSS; the scroll moved to `.agent-command` (shell.css:1134-1142). Pass."
  - "Check 3 (D-204 scope + tab-switch close): `historyAllowed = () => isSessionDetail(activeDetail())` still guards both row handlers (:104, :164, :175); the bar keeps `hidden` off-session (:237, shell.css:1691) and `setDetail()` additionally calls `closeSessionHistory?.()` on any non-session tab (:238), wired from `mountLeadSession().closeHistory` (:246-249). The portal lives outside the bar, so hiding the bar alone would be insufficient; the explicit close is present. Pass."
  - "Check 4 (preserved invariants): single native button keeps `--rounded`/`--outlined` with `--radius-md` (JS :66; shell.css:1210-1211, no --radius-pill); rows keep `role=\"button\" tabindex=\"0\" data-archive-command` and Enter/Space selection (:66, :175); `selectArchive()` sets selectedCommandId, closes overlay and re-renders exactly one article (:161); `recentCommands(12)` unchanged (:43, :111). Pass."
  - "Check 5 (focused tests pin structure): tests/unit/t0009-...test.ts calls real exports `sessionMarkup`, `commandDetailMarkup`, `detailHeaderMarkup`, `historyBarMarkup`, `isSessionDetail` and asserts concrete markup (rounded/aria/hidden/menu role, one article + one textarea with `</article><form...><textarea` adjacency, no wrappers, one article per command, hidden bar off-session), then pins overlay/portal/close/scope source/CSS strings. Re-run: 6/6 PASS. The four amended legacy tests changed only intentionally superseded assertions and kept 4/4/4/4 test counts (no deletion/weakening). Pass with N1/N3 caveat."
  - "Check 6 (evidence honesty): all seven recomputed SHA-256 values match t0009...md:38-44 exactly (JS e5ecb541…, shell.css 3e51ffe…, t0009 188dd14d…, t0008 ff40c318…, t0007 6c6a942f…, t0006 282562f5…, ui38 039623cf…). Line counts use `split('\\n').length` (271→272, 2069→2070, 147→148, etc.), consistently one above newline-delimited line count — a convention, not a discrepancy. Commit 47376cf carries `Decision:`/`Why:` and contains exactly the 9 declared files; 6259cf7 touches only the evidence append; `git diff 02f2b89..HEAD` = those 9 files, no docs/, todo/, .chorus/ or other write-domain. Gate numbers are internally consistent (140/926 + 1 file + 6 tests = 141/932). Pass with N2 caveat."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0009-overlay-popover-same-level-detail.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0008-session-tab-scoped-history-bar.md (baseline 140/926)"
  - "todo/decisions.md (D-204 line 198, D-205 line 199, D-206 line 200)"
  - "docs/design/0024-agent-session-detail.md (D-204-D-206 addenda, lines 69-86)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/shell.css"
  - "tests/unit/t0009-overlay-popover-same-level-detail.test.ts"
  - "tests/unit/t0006-history-topbar.test.ts"
  - "tests/unit/t0007-history-bar-below-tabs.test.ts"
  - "tests/unit/t0008-session-tab-scoped-history-bar.test.ts"
  - "tests/unit/ui38-agent-session.test.ts"
  - "src/desktop/renderer/shell/content/content-view.js, tabs-view.js (lifecycle context)"
  - "docs/conventions/review-protocol.md"
---

# REV-T-0009 — dev-reviewer verdict

> Scope: read-only review of implementation commit `47376cf`, evidence-append commit `6259cf7` (HEAD), the diff `02f2b89..HEAD`, evidence `evidence/AGENT-UI-ANNOTATIONS-001/t0009-overlay-popover-same-level-detail.md`, D-204/D-205/D-206 in `todo/decisions.md:198-200`, and ADR-0024 `docs/design/0024-agent-session-detail.md:69-86`. Per dispatch, **all prior T-0004..T-0008 approvals are superseded where they conflict and were not used as approval evidence**.
> Method: read-only git/file/diff inspection, independent SHA-256 recomputation, commit-scope verification, and an independent re-run of the focused test file. Only this verdict file was written; no product code, tests, evidence, task status, decision, or other agent write-domain was modified.
> Verdict: **approve** — all six requested checks pass at code level, zero blockers. This does **not** close T-0009 or either annotation, does **not** substitute for design-lead / visual-designer verdicts, and does **not** replace 验收 L5/L6 or the Lead's own closure.

## 0. Six requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | True overlay popover (fixed/absolute, z-index, out of flow, no bar growth, outside/Escape, resize/scroll anchor, portal vs clipping) | pass | body portal + `display:contents`, `position:fixed;z-index:40`, rect-based `placeMenu()`, resize/capture-scroll, document click/keydown (js :98-101,:106-107,:117,:176-186; css :1215-1216, :1682-1689) |
| 2 | `article.agent-command` direct sibling of composer/textarea under `section.agent-session`, no wrapper | pass | `sessionMarkup(true)` :83-87, `commandDetailMarkup()` :62/:69, `detail.outerHTML` :119, no shell/list selectors in CSS |
| 3 | D-204 session-tab-only scope preserved + popover closes on tab switch | pass | `historyAllowed()` :104/:164/:175, bar `hidden` :237, `if (!isSessionDetail(kind)) closeSessionHistory?.()` :238, wired :246-249 |
| 4 | Rounded rectangle, row→detail, Enter/Space, one-screen-one-command preserved | pass | `--rounded`+`--radius-md` (js :66, css :1210-1211), row hooks :66/:175, `selectArchive()` :161, `recentCommands(12)` :43 |
| 5 | Focused tests genuinely pin overlay + same-level structure | pass | 6 new tests on real exports + source/CSS pins, 6/6 re-run, 4 legacy files 4/4/4/4 unchanged (limits N1/N3) |
| 6 | Evidence hashes / gates honest | pass | 7/7 SHA-256 recomputed match; commit identity/scope verified; gate arithmetic consistent (limits N2) |

## 1. Overlay popover, not inline disclosure

`mountLeadSession()` creates `div.agent-command-history-portal[data-testid=agent-command-history-portal]`, appends it to `document.body` (js :98-101), and on every `renderCommands()` re-hosts the freshly built menu with `portal.appendChild(menu)` (:117). CSS gives the portal `display:contents` (no layout box, no clipping ancestor) and the menu `position:fixed; z-index:40; ... overflow-y:auto` with no `margin-top` (shell.css:1215-1217). The bar stays one row (`flex:0 0 auto`, no `overflow-y:auto`, shell.css:1682-1689); there is no `historyBar.style.height` or inline height write anywhere. `placeMenu()` reads `toggle.getBoundingClientRect()` and writes `top = rect.bottom+4`, clamped `left` (:106), and is re-invoked on `resize` and capture-phase `scroll` while open (:178, :185-186), so the menu tracks the anchor through viewport changes. Because the menu is portaled to `body`, `.agent-detail-content { overflow:auto }` (shell.css:1113-1115) no longer clips it — this is the concrete fix for the overflow concern named in D-205. Close semantics: `onDocumentClick` ignores clicks on the toggle/menu and closes otherwise (:176); `onDocumentKeydown` closes on Escape and returns focus to the toggle (:177); `closeHistory()` writes `menu.hidden = true` and `aria-expanded="false"` (:107). All listeners and the portal are removed in `stop()` (:192-200). Test 1/2/3 pin the markup, portal/fixed/anchor strings, and close/cleanup strings.

## 2. Same-level command detail (D-206)

`sessionMarkup(true)` now places `emptyDetailMarkup('正在读取 Lead 命令记录…')` — a single `<article class="agent-command" data-testid="agent-command-detail">` — directly before `<form class="lead-composer">...<textarea...` inside `section.agent-session` (js :83-87). Both normal and empty detail paths return exactly one article (:62, :69); `renderCommands()` replaces it in place with `detail.outerHTML = commandDetailMarkup(current)` (:119). The `.agent-command-shell` / `.agent-command-list` wrappers are gone from both JS and CSS, and scrolling moved to `.agent-command` (`max-height:min(360px,42vh); overflow-y:auto`, shell.css:1134-1142). Test 4 pins the `</article><form class="lead-composer" ...><textarea` adjacency, single-article counts, absence of wrappers, `outerHTML`, and CSS selector removal. This satisfies D-206's "与输入框同层，不再外包".

## 3. D-204 scope and tab-switch close

`historyAllowed = () => isSessionDetail(activeDetail())` still guards both the click and keydown row paths (:104, :164, :175), so a hidden Session panel cannot be driven from another tab. `setDetail()` keeps the bar `hidden` off-session (:237, shell.css:1691). Critically, because the menu is now in a body-level portal, hiding the bar would **not** hide an open menu; the implementation adds `if (!isSessionDetail(kind)) closeSessionHistory?.()` (:238), with `closeSessionHistory` wired to `mountLeadSession().closeHistory` (:246-249). Test 5 pins `isSessionDetail` truth table, the hidden bar for overview/files, the guard count of two, and the exact close-on-tab-switch line. Pass.

## 4. Preserved invariants

The trigger remains one native `<button>` with `--rounded`/`--outlined` and `--radius-md` (js :66; shell.css:1210-1211, no `--radius-pill`). History rows keep `role="button" tabindex="0" data-archive-command` and Enter/Space selection via `onHistoryKeydown` on both the element and the portal (:66, :175, :181-182). `selectArchive()` sets `selectedCommandId`, closes the overlay and re-renders exactly one article (:161); `recentCommands(12)` is unchanged (:43, :111). No `<details>/<summary>` regression. Pass.

## 5. Test strength

`tests/unit/t0009-overlay-popover-same-level-detail.test.ts` (6 tests, 147 lines) calls real exported functions (`sessionMarkup`, `commandDetailMarkup`, `detailHeaderMarkup`, `historyBarMarkup`, `isSessionDetail`) and asserts concrete output: single rounded/aria-controlled trigger with hidden default and `role="menu"`, one article + one textarea with exact sibling adjacency, no wrappers, one article per command, hidden bar off-session, row-to-detail hooks. It then pins the overlay/portal/close/scope source and CSS strings that a pure markup function cannot exercise. Independent run: **6/6 PASS**. The four amended legacy tests changed only the assertions D-205/D-206 intentionally superseded (wrapper → same-level article, `shell.innerHTML` → `detail.outerHTML`, element-only → element+portal handlers, `.agent-command-list` CSS → `.agent-command`), kept 4/4/4/4 test counts, and added new negative assertions (no wrappers). No assertion was deleted or weakened. Limits N1/N3 apply; real GUI behavior remains 验收 L5/L6.

## 6. Evidence honesty, scope, gates

- **Hashes (all match `t0009...md:38-44`):** JS `e5ecb541c36f28a34bd5525ef16ed1d0a50f99e861bbf1357397c544e154b54b`; shell.css `3e51ffe6f7b91e2ad712b708de9cb4da343e95fac460bfe8ea74e8d67a585a9e`; t0009 `188dd14d3999a8b9e3d219b50864458e08d2b437920f74adbb3a4dfda33979ac`; t0008 `ff40c3182964494990dbc79e983cacb494132cd48fe1107fa8d1000745ef7544`; t0007 `6c6a942fab6430c394048c4439df44cf4b5c1da9882da9466f3ddbaacc014d66`; t0006 `282562f5271e6cc3f40701a52f74043b5f1673f657b8250db5b2ca468f6e2f0b`; ui38 `039623cf400f312acb59a8251e91ba746746ae20415551e43246c51d1d85b38b`.
- **Line counts:** the evidence's 272/2070/148/116/112/86/114 are `split('\n').length`; newline-delimited counts are 271/2069/147/115/111/85/113. Consistent convention across all seven files — not a discrepancy.
- **Identity / scope:** HEAD = `6259cf784eb37dd478593bdf94d351a3e2b80e1c`; implementation = `47376cfdf69ba2e42bb571eec50cd444b60a63d6` (both `Decision:` and `Why:` present, prior approvals disclaimed). `git diff --name-only 02f2b89..HEAD` = exactly 9 files (2 evidence, 2 product, 5 tests); 6259cf7 touches only the evidence file. No `docs/`, `todo/`, `.chorus/`, or other write-domain in either commit. Working-tree noise from other agents is not in these commits.
- **Gate arithmetic:** T-0008 baseline 140 files/926 tests (t0008 evidence:51) + 1 new file + 6 new tests = Lead's 141/932; consistent. Focused file independently re-run 6/6. Full `pnpm test`/`typecheck`/`build`/`check` PASS results are Lead-supplied (N2).

## 7. Outstanding gates (Lead must clear before closure)

1. **验收 L5** — real GUI scenario: open the popover and confirm the top bar height and detail position do not change, the list overlays content without clipping, outside click and Escape close it, the anchor tracks resize/scroll, and switching to 概览/文件引用 makes the menu disappear.
2. **验收 L6** — user point-check against "下拉列表不是把顶栏撑开" and "把这个做到和输入框同层，不要再外包", including the narrow-viewport clamp (N6) and the ARIA/role question (N4).
3. **ADR-0024 / D-205 / D-206** — design-lead and visual-designer verdicts for the new overlay shape and the removed wrappers; dev approval does not substitute.
4. Keep T-0009 and `ann-mwvotsyh-7c04c8e5` (plus the D-205 annotation) open; no T-0004..T-0008 approval may be cited as closure evidence. **This review did not mark the task complete.**
