---
reviewer: "design-lead"
task: "T-0009"
review_task: "D-205 + D-206 design compliance only: overlay popover that does not grow the top bar; command detail at the same level as the composer with no extra wrapper; plus carry-forward checks (bar height unchanged, session-tab-only scope, tabs placement, no new information hierarchy, rounded rectangle retained). Prior approvals are superseded where they conflict with D-205/D-206 and were NOT reused."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
blockers: []
non_blocking_notes:
  - "N1 (highest priority; must-fix before task closure / L5-L6, but not a design-hierarchy blocker): stale menu nodes accumulate in the body portal across renderCommands() calls, which can break D-205's click-outside/Escape close in a realistic edge case. renderCommands() sets historyBar.innerHTML = historyBarMarkup(...) then portal.appendChild(menu) (agent-detail-content.js:114-117); appendChild moves the fresh menu in but never removes the previously portaled menu. refresh() re-runs renderCommands() on every poll tick after a submit (startPolling, POLL_MS=1200), and selectArchive() calls it again. If the user opens history while a command is still polling, the old (visible) menu survives in the portal; closeHistory() only hides the current `menu` reference (line 107), so click-outside / Escape leaves the stale menu painted at its fixed coordinates while aria-expanded returns 'false'. Recommend portal.replaceChildren(menu) (or reusing/moving the existing menu node) and hiding/clearing all portaled menus in closeHistory(). Static finding; confirm at L5."
  - "N2 (highest risk for the two stated user requirements): this review is read-only and GUI-less. 'Overlays rather than pushes', 'bar height unchanged', fixed anchoring, overflow-clip escape, click-outside/Escape and tab-switch dismissal are verified from markup/CSS/source wiring, not from a rendered surface. L5 (real DSH GUI) and L6 (user point-check) remain open and are the deciding gates — point-check exactly: open the menu and confirm the history bar height and detail position do not move, the list paints above content without being clipped, it tracks the button on scroll/resize, outside click and Escape close it, and switching to 概览/文件引用 hides it."
  - "N3: left-edge clamp is a hard-coded 240px estimate (menu.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - 240)) at line 106) while the menu is width:max-content / min-width:220px. Very narrow viewports or long command IDs could still overflow the right edge; evidence already lists this as an L6 micro-adjustment item."
  - "N4 (minor a11y, not visual hierarchy): the menu container now carries role='menu' but its rows remain role='button' (not role='menuitem'); aria-controls still points at the portaled menu's static id. Harmless for single-mount rendering; flag only if multi-instance is introduced."
  - "N5 (minor visual framing under D-206, visual-designer to confirm): the empty/loading state is now an article.agent-command.agent-command--empty, so '正在读取…' / '暂无命令' renders inside a bordered, rounded, raised card instead of the previous bare div inside .agent-command-list. This is a visual treatment, not a new information level; confirm acceptable at L6."
  - "N6 (process sequencing): ADR-0024 requires design-lead AND visual-designer review before the new layout ships; as with T-0005 this closes only the design-lead half after implementation. Lead to confirm visual-designer sign-off on D-205/D-206. No brand/visual-asset change is present in the diff."
  - "N7 (supersession hygiene): REV-T-0005 approved the in-flow dropdown (with its in-flow push as N1) and bound --rounded to --radius-pill; D-202 superseded the pill with --radius-md and D-205 superseded the in-flow expansion. This verdict stands on D-205/D-206 and the 02f2b89..HEAD diff alone; no prior approve was used as a basis."
  - "N8 (carried forward, pre-existing): ADR-0024 §旧记录归档 asks history rows to show commandId/时间/状态/一句摘要; rows still emit only id/status/time. Unchanged by T-0009 and outside D-205/D-206 scope; no new hierarchy was invented. Separate bounded follow-up if the project wants full ADR compliance."
  - "N9 (integrity): working-tree SHA-256 of both product files matches the evidence table exactly (js e5ecb541…, css 3e51ffe6…). Get-Content reports 271/2069 physical lines vs the evidence's 272/2070 — a trailing-newline counting convention (wc -l counts the final newline), not a content difference; hashes are authoritative."
reasons:
  - "Popover overlays rather than pushes (D-205): menu is moved out of the history bar into a document.body-level div.agent-command-history-portal (display:contents) via document.body.appendChild(portal) + portal.appendChild(menu); .agent-command-history-menu is position:fixed / z-index:40 with no margin-top (the old in-flow margin-top:4px is gone); placeMenu() anchors top=rect.bottom+4 and left=clamp(rect.left) from toggle.getBoundingClientRect(), re-running on resize and capture-phase scroll. No historyBar.style.height write. Structurally an overlay, not an in-flow disclosure; <details>/<summary> remain absent."
  - "Bar height unchanged (D-205): .agent-detail-history-bar keeps padding:6px 14px and flex:0 0 auto (unchanged from 02f2b89); the nested .agent-command-topbar inside the bar stays position:static / padding:0 / border:0 / border-radius:0 / background:transparent; the menu contributes no height once portaled. The pre-refresh markup also has the menu hidden, so it never contributes height before portaling either."
  - "Command detail is sibling of composer, no extra wrapper (D-206): sessionMarkup(true) emits exactly one article.agent-command[data-testid=agent-command-detail] immediately followed by form.lead-composer (with its textarea), both direct children of section.agent-session; renderCommands() replaces it in place with detail.outerHTML = commandDetailMarkup(current), so the sibling relationship survives every refresh. .agent-command-shell and .agent-command-list are deleted from both JS and CSS; scrolling moved onto .agent-command (max-height:min(360px,42vh); overflow-y:auto). Error and empty states are written inside the same article."
  - "Session-tab-only scope preserved (D-204): historyAllowed() = isSessionDetail(activeDetail()) guards both click and keydown handlers; detailHeaderMarkup() renders the bar with hidden on overview/files; setDetail() sets historyBar.hidden = !isSessionDetail(kind) and now also calls closeSessionHistory?.() when leaving Session; CSS keeps .agent-detail-history-bar[hidden]{display:none}."
  - "Tabs placement preserved (D-203): detailHeaderMarkup() returns tabsMarkup() then historyBarMarkup(), so the bar is the immediate next sibling after .agent-detail-tabs and before every detail panel; CSS still declares .agent-detail-history-bar{position:relative;z-index:3;flex:0 0 auto}."
  - "No new information hierarchy (D-196/D-203/D-204): history rows still show only id/status/time; recentCommands(12) and one-screen-one-command are unchanged (a single article.agent-command after any row switch); no new tabs, groups, summary fields, or nav nodes were introduced. The added data-testid and role='menu' are test/a11y hooks, not visual levels."
  - "Rounded rectangle retained (D-202): the single trigger keeps --rounded + --outlined, CSS binds --rounded to border-radius:var(--radius-md) (not --radius-pill) and --outlined to the border token; the popover menu also uses --radius-md. Reused tokens only — no new visual system."
  - "Scope/integrity: read-only diff 02f2b89..HEAD for the two permitted product files was reviewed; no product code, task status, visual asset, or other agent's file was modified by this review. This review's only write is this verdict file."
evidence_refs:
  - "docs/design/0024-agent-session-detail.md (D-202/D-203/D-204/D-205/D-206 addenda, lines 47-86)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0009-overlay-popover-same-level-detail.md"
  - "todo/decisions.md (D-204, D-205, D-206, lines 198-200)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/shell.css"
  - "tests/unit/t0009-overlay-popover-same-level-detail.test.ts"
  - "docs/conventions/review-protocol.md"
---

# REV-T-0009 — design-lead verdict (design compliance only)

> Scope: read-only review of the D-205/D-206 addenda in `docs/design/0024-agent-session-detail.md`, `t0009-overlay-popover-same-level-detail.md`, D-205/D-206 in `todo/decisions.md`, and the diff `02f2b89..HEAD` for `agent-detail-content.js` and `shell.css`. **Prior approvals are superseded where they conflict with D-205/D-206 and were not reused.** No product code, task status, or visual asset was modified; this verdict file is the only write.
> Verdict: **approve** for design compliance. Zero design blockers against the six stated checks and the two user requirements. Nine non-blocking notes; **N1 is a must-fix implementation defect** (stale portaled menu can defeat click-outside/Escape while polling) and **N2 is the mandatory GUI/user gate** for the two visual-interaction requirements. This verdict does **not** close T-0009, resolve either annotation, or substitute for 验收 L5/L6.

## 1. User requirements + checklist — pass

| Check | Result | Decisive evidence |
|---|---|---|
| History list is a dropdown popover that does not expand the top bar | pass | Menu portaled to body (`display:contents`) and `position:fixed; z-index:40`, no `margin-top`, anchored by `getBoundingClientRect()` + resize/scroll reposition; bar keeps `flex:0 0 auto` and no height writes. Static verification only — see N2. |
| Command detail at the same level as the input box, no extra wrapper | pass | One `article.agent-command` directly before `form.lead-composer` under `section.agent-session`; `detail.outerHTML` in-place replacement; both `.agent-command-shell` / `.agent-command-list` wrappers deleted from JS and CSS. |
| Bar height unchanged | pass | `.agent-detail-history-bar` padding/flex unchanged from baseline; nested `.agent-command-topbar` neutralized; menu out of flow. |
| Session-tab-only scope preserved | pass | `historyAllowed()` guards both handlers; bar `hidden` on overview/files; `setDetail()` hides bar and calls `closeSessionHistory?.()`. |
| Tabs placement preserved | pass | `detailHeaderMarkup()` = tabs → bar → panels; bar is the immediate sibling after `.agent-detail-tabs`; CSS bar rules unchanged. |
| No new information hierarchy | pass | Rows still id/status/time; one-screen-one-command unchanged; no new fields/tabs/groups. |
| Rounded rectangle retained | pass | Single `--rounded`+`--outlined` trigger, `--radius-md` (not `--radius-pill`), reused tokens. |

## 2. Design blockers

None. All D-205/D-206 design criteria and the two stated user requirements are satisfied at the code/structure level, and the ADR's one-screen-one-command / archive-click / tab-scope semantics are intact.

## 3. Non-blocking notes (Lead to action before/at closure)

- **N1 — stale portaled menu (must-fix).** See frontmatter. `portal.appendChild(menu)` never clears the previous menu; a history popover opened during post-submit polling can survive click-outside/Escape. Fix with `portal.replaceChildren(menu)` and clearing all portaled menus in `closeHistory()`. Not a design-hierarchy violation, but it contradicts D-205's explicit close semantics and should be fixed before L5/L6.
- **N2 — GUI-less verification (highest L6 risk).** The two user requirements are visual/interaction criteria; confirm them on a real DSH page. Point-check list in frontmatter.
- **N3 — menu left clamp** uses a fixed 240px estimate vs `width:max-content` — narrow-viewport / long-ID overflow remains an L6 item.
- **N4 — `role="menu"` with `role="button"` rows** — minor a11y inconsistency, not visual hierarchy.
- **N5 — empty-state card** now wrapped in a bordered `article.agent-command--empty` — minor visual framing under D-206, visual-designer to confirm.
- **N6 — design gate sequencing** — visual-designer sign-off still required by ADR-0024; no brand/asset change present.
- **N7 — supersession** — REV-T-0005's in-flow dropdown / pill-radius approvals are superseded by D-202/D-205 and were not relied upon.
- **N8 — ADR "一句摘要"** still unmet (pre-existing, out of scope); no new hierarchy invented.
- **N9 — integrity** — hashes match the evidence table exactly; line-count difference is a trailing-newline counting convention.

## 4. Boundary of this verdict

Per `review-protocol.md` §6, this approves design compliance only and does not replace 验收 L0–L6 — especially 验收 L5 (real DSH GUI) and 验收 L6 (user point-check). Because D-205/D-206 are themselves corrections of repeated L6 rejections and the two user requirements are visual/interaction behavior, the user's point-check is the deciding gate. T-0009 and both annotations (`下拉列表不是把顶栏撑开`, `把这个做到和输入框同层，不要再外包`) stay open until Lead closes them.
