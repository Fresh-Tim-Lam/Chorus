---
reviewer: "visual-designer"
task: "T-0009"
review_task: "D-205 overlay history popover + D-206 same-level command detail — visual/style compliance: fixed/absolute popover with z-index overlaying without pushing detail, portal escaping overflow clipping, --radius-md rounded-rectangle trigger, existing tokens only, same-level command detail next to the input, no contrast/spacing/focus regression, sound anchoring/resize/scroll strategy, and an explicit verdict on the user's '下拉列表不是把顶栏撑开' requirement. Prior T-0006/T-0007 visual approvals are superseded where they conflict (T-0007 explicitly approved an in-flow disclosure that grows the bar — exactly the shape D-205 replaces)."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
  user_requirement_overlay_not_inline: "met at source level — menu is portaled to body + position:fixed; the bar keeps one row and neither grows nor pushes the detail; real-GUI confirmation still pending 验收 L5/L6"
  residual_portal_menu_replacement: "non-blocking for this visual gate, must-fix before L5/L6 by dev-reviewer/implementer — see Residual #2"
reasons:
  - "Overlay without push: menu CSS is position:fixed; z-index:40 (shell.css:1216), moved out of the bar into a body-level portal (agent-detail-content.js:42-44, renderCommands). Bar stays flex:0 0 auto with no overflow-y:auto (shell.css:1682-1699); no historyBar.style.height/classList write (t0009 test:49-50). z-index 40 sits above every in-page stacking context (sticky header 10, bar 3, topbar 2, session badges 4/5/20), so it overlays content rather than displacing it."
  - "Portal escapes clipping: .agent-command-history-portal { display:contents } (shell.css:1215) creates no box and no clip; the fixed menu is a child of document.body, no longer inside .agent-detail-content { overflow:auto } (shell.css:1113-1115). No transform/filter/will-change ancestor exists on html/body, so fixed coordinates remain viewport-relative as assumed."
  - "Rounded rectangle --radius-md preserved: the single trigger keeps --rounded/--outlined and .agent-command-history-button--rounded { border-radius: var(--radius-md) } (shell.css:1209-1211, 8px per tokens.css:52); menu is also --radius-md (:1216); --radius-pill is bound to no history rule. t0009 test:27-29,60 pins this."
  - "Existing tokens only: every new declaration resolves to tokens.css — --color-border(12), --color-bg-panel(11), --color-border-strong(13), --color-highlight(19), --color-focus-ring(23), --fs-xs(33), --radius-xs(49), --radius-sm(51), --radius-md(52), --shadow-2(76), --color-text-primary/secondary/tertiary, --color-bg-raised. No new hex/rgba/font/shadow/token. z-index:40, paddings and the 4px/8px/240px offsets are plain CSS values, not new design vocabulary."
  - "Same-level detail: sessionMarkup(true) emits emptyDetailMarkup(...) immediately followed by form.lead-composer under section.agent-session (agent-detail-content.js:82-86); t0009 test:83-89 pins '</article><form class=lead-composer…><textarea…' adjacency and forbids agent-command-shell/agent-command-list. renderCommands replaces the one article in place via detail.outerHTML; both wrapper selectors are deleted from CSS and scroll moved to .agent-command (shell.css:1134-1142)."
  - "No contrast/spacing/focus regression: trigger/menu/row colors are byte-identical to the T-0007-approved values; only geometry changed (width/max-height/overflow). Article inherits the old shell's margin:0 0 14px (shell.css:1135) and composer keeps margin:0 0 16px (:1228) — no gap collapse. Button :focus-visible ring (:1213) and textarea focus highlight (:1249-1252) are untouched; aria-expanded/aria-controls/role=menu/role=button/tabindex/Enter-Space retained, plus Escape returns focus to the toggle."
  - "Anchoring strategy sound: placeMenu() reads toggle.getBoundingClientRect() and writes top=rect.bottom+4, left=clamp(rect.left,8,innerWidth−240); it runs on menu rebuild, on open, and on window resize plus capture-phase scroll (agent-detail-content.js:89, onViewport listeners :170-171) so nested-container scrolls are caught. stop() removes all listeners and the portal; setDetail() calls closeSessionHistory() when leaving the Session tab, preserving D-204."
  - "Explicit user requirement: '下拉列表不是把顶栏撑开' is now met at source level. D-205 supersedes T-0007's in-flow disclosure (which the earlier visual approval explicitly described as growing the bar and pushing panels down); the menu now lives in a fixed body portal and the bar/detail geometry is invariant on open."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0009-overlay-popover-same-level-detail.md (:12,24-28,66-74)"
  - "docs/design/0024-agent-session-detail.md (D-205 :75-80, D-206 :82-86)"
  - "src/desktop/renderer/shell/shell.css (:1113-1142,1205-1219,1679-1699)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js (:53-60,79-96,170-171,243-246)"
  - "src/desktop/renderer/ui/tokens.css (:11-13,19,23,33,49-56,76,81-85)"
  - "tests/unit/t0009-overlay-popover-same-level-detail.test.ts (:24-77,80-105,107-124)"
  - "git diff 02f2b89..HEAD (read-only) for shell.css and agent-detail-content.js"
---

# REV-T-0009 — visual-designer verdict

> Scope: visual/style compliance only; no source, asset, test, task status or annotation was modified — only this review file was written.
> Inputs: `evidence/AGENT-UI-ANNOTATIONS-001/t0009-overlay-popover-same-level-detail.md`, ADR-0024 D-205/D-206 addenda (`docs/design/0024-agent-session-detail.md:75-86`), and the read-only `git diff 02f2b89..HEAD` for `src/desktop/renderer/shell/shell.css` and `src/desktop/renderer/shell/content/agent-detail-content.js`. HEAD inspected = `6259cf7` on implementation commit `47376cf` over baseline `02f2b89`; the 9-file diff (2 evidence, 2 product, 5 unit tests) stays inside the declared boundary — no stray product/asset changes.
> Supersession: the T-0006 and T-0007 visual approvals are **not** reused. T-0007 approved an in-flow disclosure that "grows the bar and pushes the panels down" (`REV-T-0007-visual-designer.md:19,96`) — precisely the shape the user rejected and D-205 replaces. Only the still-compatible parts (trigger control form, token palette, legibility, D-203/D-204 placement/scope) carry forward.
> Verdict: **approve** for the visual-designer gate at source/diff/token level. This does **not** mark T-0009 complete, does **not** close either annotation, and does **not** substitute 验收 L5 (real GUI interaction) or L6 (user 点检). The implementer ran no DOM harness (`t0009-overlay-popover-same-level-detail.md:69`), so real appearance remains the largest residual risk.

## Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Fixed/absolute popover with z-index, overlays without pushing detail | pass | `position:fixed; z-index:40` at `shell.css:1216`; menu moved out of bar via `portal.appendChild(menu)` (`agent-detail-content.js` renderCommands); bar `flex:0 0 auto`, no `overflow-y:auto` (`:1682-1699`); no height write (test `:49-50`) |
| 2 | Portal avoids clipping | pass | `.agent-command-history-portal { display:contents }` (`:1215`); portal is `document.body` child (`:42-44`); no `overflow:auto` ancestor between body and menu; no transform/filter on html/body |
| 3 | Rounded rectangle `--radius-md` trigger | pass | `--rounded`/`--outlined` + `border-radius:var(--radius-md)` (`:1209-1211`); menu `--radius-md` (`:1216`); pill unbound; test `:27-29,60` |
| 4 | Existing tokens only | pass | all colors/radii/shadows/sizes resolve to `tokens.css`; no new hex/rgba/font/shadow/token (minor `--z-popover` note below) |
| 5 | Same-level command detail next to input | pass | `</article><form class="lead-composer"…><textarea…` adjacency (`agent-detail-content.js:82-86`, test `:83-89`); wrappers deleted; scroll on `.agent-command` (`:1134-1142`) |
| 6 | No contrast/spacing/focus regressions | pass | colors unchanged from T-0007 palette; article margin inherits old shell margin; composer margin unchanged; focus ring/textarea focus/ARIA/keyboard retained |
| 7 | Anchoring / resize / scroll strategy sound | pass (residuals below) | `getBoundingClientRect()` + fixed `top/left` clamp; `resize` + capture-phase `scroll`; `stop()` cleanup; D-204 close on tab switch |
| 8 | Matches "下拉列表不是把顶栏撑开" | **yes, at source level** | see explicit statement below; GUI confirmation deferred to L5/L6 |

## 1. Overlay, not growth — pass

The menu is no longer a child of the bar at rest: `renderCommands()` writes `historyBar.innerHTML = historyBarMarkup(older, historyOpen)` (one button row only), then `menu = historyBar.querySelector(...)`, `portal.appendChild(menu)`, `placeMenu()` (`agent-detail-content.js` renderCommands). Appending to the portal **moves** the node out of the bar, so the bar contains exactly one row and its computed height does not depend on `historyOpen`. CSS confirms `position: fixed; z-index: 40` with no `margin-top` (`shell.css:1216`; test `:54-57` forbids margin-top), and the bar keeps `flex:0 0 auto` with no `overflow-y:auto` (`:1682-1699`; test `:58-59`). There is no `historyBar.style.height` or class-based expansion (test `:49-50`). Within page stacking, 40 is above the sticky header (10), history bar (3), command topbar (2) and session badges (4/5/20), so the list genuinely overlays the detail.

## 2. Portal defeats the scroll clip — pass

`.agent-detail-content { overflow:auto }` (`shell.css:1113-1115`) was the container that would clip an in-flow dropdown. The portal (`display: contents`, `:1215`) is a direct child of `document.body`, generates no box, establishes no containing block and imposes no clipping; `position: fixed` is therefore viewport-relative. I checked `html`/`body` for `transform`/`filter`/`will-change`/`perspective`/`contain` — none present — so the `getBoundingClientRect()` coordinates used by `placeMenu()` are in the same coordinate space as the fixed menu. This is the correct pattern for escaping an `overflow:auto` ancestor.

## 3–4. Control form and token discipline — pass

The trigger is still the single `--rounded`/`--outlined` button with `--radius-md` (8px, `tokens.css:52`); the panel is `--radius-md` too, and `--radius-pill` is unbound. Every new/moved declaration resolves to an existing token: `--color-border`(12), `--color-bg-panel`(11), `--color-border-strong`(13), `--color-highlight`(19), `--color-focus-ring`(23), `--fs-xs`(33), `--radius-xs`(49), `--radius-sm`(51), `--radius-md`(52), `--shadow-2`(76), `--color-text-primary/secondary/tertiary` and `--color-bg-raised`. No new color literal, font, shadow scale or token; no token redefined. `z-index:40`, `padding`, `min-width:220px`, `max-height:min(320px,50vh)`, the `4px` gap and the `8`/`240` clamp numbers are plain CSS values — the same kind of literal T-0007 already used (`z-index:3`). Note (non-blocking): the design system now has `--z-popover:100` (`tokens.css:82`) used by `.file-toc-popover` (`shell.css:2031`); using that token here would be more consistent and would place this menu above sibling popovers. Current literal 40 still satisfies "above content, below backdrop/dialog/toast" (200/210/300), so it is not a gate.

## 5. Same-level detail beside the composer — pass

`sessionMarkup(true)` emits `${emptyDetailMarkup('正在读取…')}<form class="lead-composer"…><textarea…` directly under `section.agent-session` (`agent-detail-content.js:82-86`). The t0009 test pins `</article><form class="lead-composer" data-testid="lead-composer"><textarea data-testid="lead-composer-input"` adjacency, exactly one `<article>` and one `<textarea>`, and absence of both `agent-command-shell` and `agent-command-list` (`:83-89`). `renderCommands()` replaces the article in place (`detail.outerHTML = commandDetailMarkup(current)`), re-querying `detail` afterward, so the composer remains its next sibling across polls and history-row switches. CSS deletes both wrapper selectors and moves `max-height:min(360px,42vh); overflow-y:auto` onto `.agent-command` (`:1134-1142`); "one screen / one command" is retained (test `:92-96,131-138`).

## 6. Contrast / spacing / focus — pass

- **Contrast:** trigger and row colors are unchanged from the T-0007-approved palette (trigger `--color-text-secondary` on `--color-bg-panel`, hover/expanded `--color-text-primary` + `--color-highlight`; rows `--color-text-tertiary` → `--color-bg-raised`/`--color-text-primary`). The menu gains only geometry (`width`, `max-height`, `overflow-y`), not color; `--shadow-2` still separates it from `--color-bg-panel` content.
- **Spacing:** the old `.agent-command-shell` owned `margin:0 0 14px`; `.agent-command` now carries that same margin (`shell.css:1135`), and the composer's `margin:0 0 16px` (`:1228`) is untouched. The removed `.agent-command-list { padding:8px }` slightly reduces the detail card's left inset (10px vs ~18px) — an intentional consequence of deleting the wrapper, not a regression of rhythm. The history bar's `padding:6px 14px` and tabs' borders are unchanged.
- **Focus/a11y:** button `:focus-visible` ring (`:1213`), textarea focus border (`:1249-1252`), `aria-expanded`/`aria-controls`, menu `hidden`, `role="menu"`, rows `role="button" tabindex="0"` with Enter/Space, and Escape-returns-focus (`toggle?.focus()`) are all present; click-outside and Escape close via document delegation with correct target filtering.

## 7. Anchoring / resize / scroll — pass, with residuals

`placeMenu()` uses `toggle.getBoundingClientRect()` (viewport space) to set `top = rect.bottom + 4` and `left = clamp(rect.left, 8, innerWidth − 240)`, matching `position: fixed`. It is called after every menu rebuild, on open, and through `onViewport` bound to `window.resize` and `window.scroll` with `capture=true` — capture is the right choice because the scroll may originate in nested `.agent-detail-content` / `.content-pane` containers that do not bubble to `window` in bubbling phase. `setDetail()` calls `closeSessionHistory()` when leaving Session (D-204 preserved), and `stop()` removes every listener and the portal node. Strategy is sound for the current DOM (portal directly under `body`).

## Explicit verdict on "下拉列表不是把顶栏撑开"

**Yes — the visual design now matches the requirement, at source level.** The distinguishing fact the user drew is honoured: the dropdown is an overlay popover (`body` portal + `position:fixed` + `z-index`), not an in-flow expanded bar. The top bar keeps exactly one row of content and its height/detail position are invariant whether the list is open or closed; there is no `height` animation, no `margin-top` growth and no pushed-down command detail. T-0007's earlier approval described the opposite behaviour ("expansion grows the bar and pushes panels down") and is superseded by D-205, as instructed. The final visual confirmation is still an **验收 L6** point-check because no DOM harness ran: confirm in the real GUI that opening the list leaves the bar height and detail position unchanged and that the list paints above, not beside, the content.

## Residual items (not closed by this verdict)

1. **Source/diff/token-only review — no DOM or GUI exercised.** Radius, overlay paint order, contrast and the invariance of bar height on open require 验收 L5 and the user's 点检 验收 L6. Textual unit tests are static pins, not a substitute; this mirrors the implementer's own largest-risk note (`t0009-overlay-popover-same-level-detail.md:69`).
2. **Stale portaled menu nodes are not removed on re-render (dev follow-up, non-blocking for this visual gate).** Because `portal.appendChild(menu)` moves the old menu out of the bar, a later `historyBar.innerHTML = …` cannot remove it; the previous menu stays in the portal. When closed it is `hidden`/`display:none` (no visual effect), but if a poll re-render occurs while the popover is open, a second unhidden menu with the same `id="agent-command-history-menu"` and the same fixed coordinates is appended — duplicate/overlapping panels plus duplicate IDs and ARIA targets. This is a lifecycle bug, not a design defect, but it should be fixed (remove or reuse the existing portaled menu before appending) before L5/L6. Visual-design verdict is unaffected because the intended single-popover geometry is correct.
3. **Right/bottom edge clamp uses a fixed 240px estimate; no vertical flip.** Menu is `width:max-content; min-width:220px`, so unusually long IDs can exceed 240px and overflow the right edge on narrow viewports; `top` is not flipped above the trigger when the button sits near the viewport bottom (`max-height:min(320px,50vh)` + `overflow-y:auto` bound its height, but not its placement). Both are L6 point-check items already flagged in the evidence (`:71`) and require no design change now.
4. **`z-index:40` vs `--z-popover:100`** — non-blocking token-consistency nit (§3); acceptable as-is because it still correctly sits above content and below dialog/backdrop/toast.
5. This closes only the **visual-designer** portion of the D-205/D-206 gate. The dev-reviewer and design-lead gates and 验收 L0–L6 (especially L5 real-GUI interaction and L6 user 点检) remain outstanding. Per `docs/conventions/review-protocol.md` ("评审通过 ≠ 验收通过"), this verdict does **not** mark T-0009 complete and does **not** rely on any T-0006/T-0007 approval where it conflicts with D-205/D-206.
