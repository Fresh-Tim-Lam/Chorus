---
reviewer: "visual-designer"
task: "T-0007"
review_task: "D-203 / ann-mwvo1ryu-622d5565 — visual/style compliance of the history dropdown relocated from the in-Session top bar into a standalone bar immediately below the agent detail tabs (tabs-adjacent placement, clear separation, --radius-md rounded-rectangle control, existing tokens only, dropdown legibility, no clipping/regression, one-screen-one-command); explicit assessment of whole-pane overflow:auto risk. T-0006 visual approval is superseded and not reused."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
  whole_pane_overflow_risk: "acceptable for D-203 — non-blocking; residual 验收 L6 point-check item, not an L5/L6 blocking question"
reasons:
  - "Tabs-adjacent placement: detailHeaderMarkup() = tabsMarkup() + historyBarMarkup(); mountAgentDetailContent emits it for Lead, so .agent-detail-history-bar is the immediate next sibling of .agent-detail-tabs and precedes every [data-agent-detail-panel] and the Session panel. Non-Lead still renders tabs only (no empty control). CSS comment and DOM order agree (shell.css:1694-1703; agent-detail-content.js:73-79,236)."
  - "Clear separation: tabs carry border-bottom (shell.css:1673); the bar carries its own padding:6px 14px, border-bottom:1px solid var(--color-border) and var(--color-bg-panel) background (shell.css:1696-1703). Two distinct horizontal rules bracket the bar, so it reads as its own strip between tabs and content. The inner .agent-command-topbar is neutralised (position:static; padding:0; border:0; background:transparent; shell.css:1704-1711), so no leftover D-202 top-bar chrome doubles up inside the new bar."
  - "Rounded rectangle --radius-md: the trigger keeps --rounded/--outlined and .agent-command-history-button--rounded { border-radius: var(--radius-md); } (shell.css:1226; tokens.css:52 = 8px); the dropdown panel itself is --radius-md (shell.css:1231). --radius-pill is not bound to any history rule. t0007 test:63-74 pins --radius-md and forbids --radius-pill."
  - "Existing tokens only: every new declaration in the diff resolves to a token already in tokens.css — --color-border(12), --color-bg-panel(11), --radius-md(52), --shadow-2(76), --color-border-strong(13), --color-focus-ring(23), --fs-xs(33), --color-text-primary/secondary/tertiary, --color-bg-raised, --radius-xs(49). z-index:3, padding and top:auto are literals, not new design vocabulary. No new hex/rgba, font, shadow scale or token was introduced."
  - "Dropdown legible: trigger = --color-text-secondary on --color-bg-panel, --color-border-strong outline, --fs-xs, min-height:24px, hover/[aria-expanded=true] brightens to --color-text-primary + --color-highlight border, :focus-visible --color-focus-ring (shell.css:1225-1229). Menu = bordered, --shadow-2 elevated --color-bg-panel panel; rows show id/status/time in three columns, --color-text-tertiary default, --color-bg-raised/primary on hover/focus (shell.css:1231-1234). aria-expanded/aria-controls/hidden/role=button/tabindex=0/Enter-Space all retained (agent-detail-content.js:66-67,189-205)."
  - "No clipping / no regression: menu is in-flow (no position:absolute) and the bar has no overflow:hidden, so expansion grows the bar and pushes panels down rather than being clipped; .content-pane overflow:auto catches any overgrowth. .agent-command-list stays the sole command scroll container (shell.css:1143-1152). One-screen-one-command preserved: commandDetailMarkup renders exactly one .agent-command (test:40-44,90-97). Listener delegation moved from shell to the stable element (agent-detail-content.js:190,201) so re-render via innerHTML does not drop wiring."
  - "Whole-pane overflow:auto risk (explicit): the bar is NOT inside .agent-command-list, so it does not scroll with command details — the D-196/D-202 invariant that matters is preserved. The bar IS a child of .content-pane { display:flex; flex-direction:column; height:100%; min-height:0; overflow:auto } (shell.css:636-642) with flex:0 0 auto and no position:sticky, so if the whole pane overflows the bar scrolls out of view together with the tabs. This is acceptable for D-203 and NOT an L5/L6 blocking question: D-203 specifies position (below tabs, between tabs and content, outside the Session top bar) and click-to-expand, and does not restate D-202's 'fixed/non-scrolling top bar' requirement; scrolling with the whole pane keeps the bar coherent with the tabs it belongs to; and while a command detail is being read the inner .agent-command-list scrolls independently, leaving the bar visible. Carry it forward as an 验收 L6 point-check item only (see Residual #4). A sticky follow-up would be an enhancement beyond D-203, not a gate."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0007-history-bar-below-tabs.md (esp. :12,24-29,65-70)"
  - "docs/design/0024-agent-session-detail.md (D-203 addendum, :64-68)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/shell.css"
  - "src/desktop/renderer/ui/tokens.css"
  - "tests/unit/t0007-history-bar-below-tabs.test.ts"
  - "git diff e3d208b..HEAD (read-only) for shell.css and agent-detail-content.js"
---

# REV-T-0007 — visual-designer verdict

> Scope: visual/style compliance only. **The T-0006 visual approval (`REV-T-0006-visual-designer.md`) is superseded by D-203 / ann-mwvo1ryu-622d5565 and is not used as justification here.** The in-Session top-bar position it approved is exactly what D-203 replaces.
> Inputs: `evidence/AGENT-UI-ANNOTATIONS-001/t0007-history-bar-below-tabs.md`, ADR-0024 D-203 addendum (`docs/design/0024-agent-session-detail.md:64-68`), and the read-only `git diff e3d208b..HEAD` for `src/desktop/renderer/shell/shell.css` and the markup in `src/desktop/renderer/shell/content/agent-detail-content.js`. HEAD = `81a9bf2` on top of implementation commit `b49082d`; the diff touches exactly 7 files (2 product JS/CSS, 3 unit tests, 2 evidence files) — no stray product or asset changes.
> Method: read-only source / diff / token inspection. No product code, visual asset, or task status was modified; only this review file was written.
> Verdict: **approve** for the visual-designer gate. Every requested visual check is satisfied at source level. This does **not** mark T-0007 complete, does **not** close annotation `ann-mwvo1ryu-622d5565`, and does **not** substitute 验收 L5 (real GUI interaction) or L6 (user 点检). The implementer ran no DOM harness (`t0007-history-bar-below-tabs.md:68`), so real appearance stays the largest residual risk.

## Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Bar immediately under tabs, with clear separation | pass | `detailHeaderMarkup()` = tabs + bar, immediate sibling, before any panel (`agent-detail-content.js:73-79,236`); tabs `border-bottom` `:1673` + bar `border-bottom`/`--color-bg-panel`/padding `shell.css:1696-1703` |
| 2 | Rounded rectangle `--radius-md` | pass | `shell.css:1226` `--radius-md` on `--rounded` button, menu `--radius-md` `:1231`; token `tokens.css:52` (8px); test `:63-74` forbids pill |
| 3 | Existing tokens only | pass | all new declarations resolve to `tokens.css` tokens; no new hex/rgba/font/shadow/token |
| 4 | Dropdown legible | pass | trigger/menu contrast, hover/expanded/focus states at `shell.css:1225-1234`; ARIA + keyboard at `agent-detail-content.js:66-67,189-205` |
| 5 | No clipping / regression | pass (source-level; L6 visual pending) | in-flow menu, no `overflow:hidden` on bar, sole scroll container `.agent-command-list`; one-screen-one-command retained (test `:40-44,90-97`) |
| 6 | Command detail still one screen / one command | pass | `commandDetailMarkup()` emits one `.agent-command`; `renderCommands()` writes detail alone to `shell` (`agent-detail-content.js:69-70,112-123`) |

## 1. Bar directly below tabs, clearly separated — pass

`detailHeaderMarkup(detailKind, older, historyOpen)` returns `tabsMarkup() + historyBarMarkup()` (`agent-detail-content.js:78-79`), and `mountAgentDetailContent` uses it as the Lead page header (`:236`), otherwise `tabsMarkup()` alone. The resulting order is `.agent-detail-tabs` → `.agent-detail-history-bar` → overview panel → Session panel → files panel. The bar is the **immediate next sibling of the tabs**, never inside a `[data-agent-detail-panel]` and never inside the Session `.agent-command-list`; the T-0007 test (`:17-29`) pins this exact adjacency and forbids `data-agent-detail-panel=`, `data-testid="agent-session"` and `data-command-id=` in the header.

Separation is real, not implied: the tabs draw a `border-bottom:1px solid var(--color-border)` (`shell.css:1673`), and the bar draws its own `padding:6px 14px`, `border-bottom:1px solid var(--color-border)` and `background:var(--color-bg-panel)` (`:1696-1703`). Two horizontal rules bracket the bar so it reads as a distinct strip. The reused D-202 `.agent-command-topbar` markup is visually neutralised inside the bar (`position:static; top:auto; padding:0; border:0; border-radius:0; background:transparent`, `:1704-1711`), so the new bar does not inherit the old sticky top-bar's border/rounded corners/background — no doubled chrome.

Non-Lead agents render tabs only (`:236`), so no empty history control is introduced where there is no command history.

## 2. Rounded rectangle `--radius-md`, not pill — pass

The trigger keeps `--rounded`/`--outlined`, and `.agent-command-history-button--rounded { border-radius: var(--radius-md); }` (`shell.css:1226`, 8px per `tokens.css:52`); the dropdown panel is also `--radius-md` (`:1231`). No history rule binds `--radius-pill`. The focused test (`:60-74`) asserts exact `--radius-md`, asserts the pill declaration is absent, and pins the classes in the markup. The bar itself is a full-width strip delimited by rules — a rounded rectangle is the correct reading of the design for the *control*, which is what D-201/D-202 specified, and that form is preserved.

## 3. Token discipline — pass

Every declaration added or moved in the diff resolves to an existing `src/desktop/renderer/ui/tokens.css` token: `--color-border` (:12), `--color-bg-panel` (:11), `--color-border-strong` (:13), `--radius-md` (:52), `--radius-xs` (:49), `--shadow-2` (:76), `--color-focus-ring` (:23), `--fs-xs` (:33), plus `--color-text-primary/secondary/tertiary` and `--color-bg-raised`. `z-index:3`, `padding:6px 14px`, `top:auto`, `border:0` are plain CSS values, not new design vocabulary. No new color literal, font, shadow scale or token was introduced; no token was redefined.

## 4. Dropdown legibility — pass

- **Trigger** (`shell.css:1225-1229`): `inline-flex`, `min-height:24px`, `padding:3px 12px`, `--fs-xs`, `--color-text-secondary` on `--color-bg-panel`, `--color-border-strong` outline (with `--color-border` fallback); hover / `[aria-expanded="true"]` → `--color-text-primary` + `--color-highlight` border; `:focus-visible` → `--color-focus-ring` outline. Distinct, readable control.
- **Menu** (`:1231-1234`): bordered `--radius-md` panel on `--color-bg-panel` with `--shadow-2` elevation; rows are three-column id/status/time at `--fs-xs`, `--color-text-tertiary` default, `--color-bg-raised` + `--color-text-primary` on hover/focus.
- **State/a11y** (`agent-detail-content.js:66-67,189-205`): unique `<button>` with `aria-expanded` / `aria-controls`, menu `hidden` when closed, rows `role="button" tabindex="0"`, Enter/Space path, and delegation on the stable `element`. All preserved from D-202.

## 5. Clipping and regression — pass (source-level)

The dropdown is an **in-flow disclosure** (no `position:absolute`) inside a bar that has no `overflow:hidden`; expanding it grows the `flex:0 0 auto` bar and pushes the panels down, so it is not clipped by its own container. `.content-pane { overflow:auto }` (`:636-642`) still catches rare overgrowth, so there is no hard document-level clip. `.agent-command-list` remains the sole `overflow-y:auto` scroller (`:1143-1152`), and the T-0007 test (`:53-57`) pins that the bar has `flex:0 0 auto` and no `overflow-y:auto` while the list keeps it.

`renderCommands()` writes `historyBarMarkup()` to the history bar and `commandDetailMarkup(current)` to `shell` separately (`:118-119`), and click/keydown listeners were moved from `shell` to the stable `element` (`:190,201`) so polling re-renders do not drop wiring — a correct adaptation to the split. The old in-Session top bar was removed from `sessionMarkup()` (`:85-89`) with no other Session change. One-screen-one-command holds: exactly one `.agent-command` card per detail render (test `:40-44,90-97`), and a history-row click only changes `selectedCommandId` (`:189`).

## 6. Explicit: whole-pane `overflow:auto` risk — acceptable for D-203, non-blocking

**Behaviour (fact).** `.content-pane` is `display:flex; flex-direction:column; height:100%; min-height:0; overflow:auto` (`shell.css:636-642`); `.agent-detail-content` adds `overflow:auto` (`:1113-1115`). The new bar is a flex child of this scrolling pane with `flex:0 0 auto` and `position:relative` (no `position:sticky`) at `:1696-1703`. Consequences:

- The bar is **not** inside `.agent-command-list`, so it does **not** scroll with the Session command list / command detail. The D-196/D-202 invariant that the history control stays put while a command detail is read is preserved (the inner list caps at `max-height:min(360px,42vh)` and scrolls independently).
- The bar **is** inside the whole detail pane. If the combined height of tabs + bar + panels exceeds the pane, the pane scrolls and the bar scrolls out of view **together with the tabs** (which are likewise non-sticky).

**Assessment (verdict).** This is **acceptable for D-203 and is not an L5/L6 blocking question**:

1. D-203's requirement is positional — history entry in its own bar below the tabs, between tabs and content, out of the Session top bar, click to expand (`ADR-0024:64-68`; user words "历史记录下拉列表做在这个栏下方的一个栏"). It does **not** restate D-202's "fixed top bar that never scrolls." The relocation necessarily places the control in the page header flow.
2. Scrolling with the whole pane keeps the bar coherent with the tabs it sits beneath — both scroll out as one header group — rather than producing an odd half-sticky state.
3. The behaviour that protects "one screen / one command" (history reachable while reading the current command) is intact because command details scroll in `.agent-command-list`, not in the pane.
4. No clipping or functional loss results; the control is still one page-scroll away.

Carry it as an **验收 L6 point-check item** (confirm the bar remains reachable and reads correctly when the whole pane is scrolled), not as a gate. If the user's L6 intent turns out to be that the history control must remain *persistently* visible like a toolbar, adding `position:sticky; top:0` to `.agent-detail-history-bar` is a small, token-free follow-up — but that is an enhancement beyond D-203's text and must not block this visual verdict. The evidence doc's own flag (`t0007-history-bar-below-tabs.md:69`) is correctly characterised as a visual decision for point-check, which this review now resolves as "acceptable as-is."

## Residual items (not closed by this verdict)

1. **Source/diff/token-only review — no DOM or GUI exercised.** Real radius, bar/tab separation, dropdown contrast and the scroll behaviour above require 验收 L5 and the user's 点检 验收 L6. The textual unit tests are not a substitute; this mirrors the largest remaining risk in `t0007-history-bar-below-tabs.md:68`.
2. **In-flow disclosure, not a floating popover.** The menu has no `max-height`/`overflow`; `recentCommands()` caps at 12 rows (`agent-detail-content.js:46`), so up to ~11 rows can grow the bar and push the current detail down. Confirm at L6 that a full history still leaves the current command comfortably visible.
3. **Menu and bar share `--color-bg-panel`.** Separation relies on the menu's `--color-border` outline and `--shadow-2`; verify at L6 that this is sufficient in the real theme. No change needed for the gate.
4. **Whole-pane scroll of the bar** — accepted as-is per §6; L6 point-check only. Sticky is an optional follow-up, not a gate.
5. This closes only the **visual-designer** portion of the D-203 design gate. The dev-reviewer and design-lead gates and 验收 L0–L6 (especially L5 real-GUI interaction and L6 user 点检) remain outstanding. Per `docs/conventions/review-protocol.md` ("评审通过 ≠ 验收通过"), this verdict does **not** mark T-0007 complete, does **not** close annotation `ann-mwvo1ryu-622d5565`, and does **not** rely on any T-0006 approval.
