---
reviewer: "visual-designer"
task: "T-0006"
review_task: "D-202 / ann-mwvj9rxt-126a894a — visual/style compliance of history control moved from an in-scroll --radius-pill capsule into a --radius-md rounded-rectangle button in a fixed top bar outside the scroll container (token-only styling, button/dropdown distinctness, separate command-detail scroll area, no clipping/contrast/spacing regression); T-0005 visual approval is superseded and not reused"
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
reasons:
  - "Radius form: shell.css:1224 .agent-command-history-button--rounded { border-radius: var(--radius-md); } (8px, tokens.css:52). The --radius-pill binding is gone from the history rules; t0006 test:34-43 pins --radius-md and forbids --radius-pill in both CSS history rules and JS. The only remaining --radius-pill in shell.css (:1943 .activity-badge) is an unrelated component. The D-202 rejection of the T-0005 capsule is directly addressed."
  - "Top bar outside the scroll container: shell.css:1119-1126 .agent-command-shell is display:flex/flex-direction:column; :1128-1140 .agent-command-topbar is position:sticky; top:0; z-index:2; flex:0 0 auto with a bottom border and --color-bg-panel; :1142-1151 .agent-command-list carries the only overflow-y:auto (with max-height:min(360px,42vh)). Markup agent-detail-content.js:75-81 emits topbar and detail as sibling children of .agent-command-shell (commandListMarkup = topbar + detail), wired at :90/:114. Topbar is not a descendant/ancestor of the scroll area, so scrolling the command detail cannot move the button; outer-pane scrolling is held at top:0 by sticky."
  - "Button/dropdown visually distinct: trigger is a compact boxed control (min-height:24px, padding:3px 12px, --color-bg-panel, --color-border-strong outline, --color-highlight hover/[aria-expanded=true], --color-focus-ring focus ring at shell.css:1223-1227). Dropdown is a bordered, --shadow-2 elevated panel (shell.css:1229, shadow newly added in this diff) over --color-bg-panel with --radius-md and hover-raised rows (:1231-1232). The top bar's own bottom border (:1137) separates it from the detail region."
  - "Existing tokens only: every new/changed declaration resolves to a token already in src/desktop/renderer/ui/tokens.css — --radius-md(:52), --radius-xs(:49), --shadow-2(:76), --color-border(:12), --color-border-strong(:13), --color-bg-panel(:11), --color-bg-raised, --color-text-primary/secondary/tertiary, --color-highlight, --color-focus-ring(:23), --fs-xs(:33). Fallbacks (var(--color-border), transparent) are existing values. No new hex/rgba literal, font, shadow scale or layout vocabulary."
  - "Command-detail scroll area separate + no clipping: the sole command scroll container remains .agent-command-list (overflow-y:auto). The dropdown moved OUT of that overflow container into the non-clipping top bar, removing the T-0005 in-flow-inside-scroller clip risk; one-screen-one-command preserved (exactly one class=\"agent-command\", t0006 test:31)."
  - "No contrast/spacing regression: button keeps --color-text-secondary and brightens to primary on hover/expanded (higher contrast); rows keep --color-text-tertiary with --color-bg-raised/primary hover; focus ring retained. Outer 14px bottom margin moved from .agent-command-list to .agent-command-shell (:1123) so it is preserved; list gained symmetric 8px inner padding."
  - "Residuals are non-blocking for this visual gate and are L5/L6 items, not gates: (a) source/diff/token review only — no DOM/GUI exercised, so real radius, sticky behaviour and contrast must be confirmed in the real GUI; (b) 'fixed' is implemented as position:sticky on the .agent-detail-content scroll ancestor, correct for a panel top bar but not viewport-fixed — confirm it reads as a non-scrolling bar in practice; (c) the dropdown is still an in-flow disclosure inside the top bar (no absolute popover) and the top bar has no max-height/overflow, so a full 11-row history can grow the bar and push the detail down; (d) the menu uses the same --color-bg-panel as the bar, so it relies on border + --shadow-2 for separation."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0006-history-topbar.md"
  - "docs/design/0024-agent-session-detail.md (D-202 addendum, :59-63)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/shell.css"
  - "src/desktop/renderer/ui/tokens.css"
  - "tests/unit/t0006-history-topbar.test.ts"
  - "git diff f667fbd..HEAD (read-only) for shell.css and agent-detail-content.js"
---

# REV-T-0006 — visual-designer verdict

> Scope: visual/style compliance only. **The T-0005 visual approval (`REV-T-0005-visual-designer.md`) is superseded by D-202 and is not used as justification for T-0006.** The rejected pill/in-scroll form is the specific defect this change must correct.
> Inputs: `evidence/AGENT-UI-ANNOTATIONS-001/t0006-history-topbar.md`, ADR-0024 D-202 addendum (`docs/design/0024-agent-session-detail.md:59-63`), and the read-only `git diff f667fbd..HEAD` for `src/desktop/renderer/shell/shell.css` and the markup in `src/desktop/renderer/shell/content/agent-detail-content.js`.
> Method: read-only source / diff / token inspection. No product code, visual asset, or task status was modified; only this review file was written.
> Verdict: **approve** for the visual-designer gate. Every requested check is satisfied at source level. This does **not** mark T-0006 complete, does **not** close annotation `ann-mwvj9rxt-126a894a`, and does **not** substitute 验收 L5 (real GUI interaction) or L6 (user 点检). Per the evidence doc, the implementer did not run a DOM harness and flagged real-appearance confirmation as the largest remaining risk; §"Residual items" below carry that forward.

## Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | `--radius-md` rounded rectangle, not `--radius-pill` | pass | `shell.css:1224` `border-radius: var(--radius-md)`; token `tokens.css:52` (8px); test `t0006…:34-43` forbids pill in history rules/JS |
| 2 | Top bar sticky/fixed outside the scroll container | pass | `shell.css:1119-1140,1142-1151`; `agent-detail-content.js:75-81` sibling nodes; test `:45-56` |
| 3 | Button and dropdown visually distinct | pass | `shell.css:1223-1227` (trigger) vs `:1229-1232` (shadowed panel); top bar bottom border `:1137` |
| 4 | Existing tokens only | pass | all new declarations resolve to `tokens.css` properties; no new literals |
| 5 | Command-detail scroll area separate | pass | only `.agent-command-list` has `overflow-y:auto` (`:1149`); top bar is its sibling, not ancestor/descendant |
| 6 | No clipping / contrast / spacing regression | pass (source-level; L6 visual pending) | dropdown moved out of the overflow scroller; contrast/spacing tokens preserved; one command card retained |

## 1. Radius form — `--radius-md`, not `--radius-pill` — pass

The trigger still carries the `--rounded` / `--outlined` look classes, but `--rounded` now binds `var(--radius-md)` (`shell.css:1224`, 8px per `tokens.css:52`) instead of the T-0005 `var(--radius-pill)` (999px). The diff explicitly removes the pill binding from the history rule; the focused test (`tests/unit/t0006-history-topbar.test.ts:34-43`) pins the exact `--radius-md` declaration, asserts the pill declaration is absent, and asserts no `--radius-pill` string in either the history CSS rules or the JS. The one remaining `--radius-pill` in `shell.css` is `:1943 .activity-badge`, an unrelated component. This is the direct visual answer to the user's rejection of the capsule.

## 2. Top bar outside the scroll container — pass

CSS establishes three distinct layers:

- `.agent-command-shell` (`shell.css:1119-1126`) — `display:flex; flex-direction:column`, owns the outer `margin:0 0 14px` and the `--color-border` frame with `--radius-md`.
- `.agent-command-topbar` (`:1128-1140`) — `position:sticky; top:0; z-index:2; flex:0 0 auto`, `padding:6px 8px`, a `--color-border` bottom border, top-only `--radius-md` corners and a `--color-bg-panel` background.
- `.agent-command-list` (`:1142-1151`) — `flex:1 1 auto; min-height:0; max-height:min(360px,42vh); overflow-y:auto; padding:8px`.

Markup matches the CSS: `commandListMarkup()` (`agent-detail-content.js:81`) returns `commandTopBarMarkup() + commandDetailMarkup()`, so `.agent-command-topbar` and `.agent-command-list` are sibling children of `.agent-command-shell` (`:75-81`, inserted at `:90`, re-rendered at `:114`). The button is **not** inside the scroll container; scrolling the command detail cannot drag it. The outer `.agent-detail-content { overflow:auto }` (`:1113-1115`) is the sticky ancestor, so the bar holds at `top:0` when the pane itself scrolls. Test `:45-56` pins the flex-column shell, the sticky/top:0/flex:0-0-auto bar, the `overflow-y:auto` list, and the `shell.innerHTML = commandListMarkup(...)` wiring.

## 3. Button / dropdown visual distinctness — pass

- Trigger (`shell.css:1223-1227`): `inline-flex`, `min-height:24px`, `padding:3px 12px`, `--color-bg-panel` on a `--color-border-strong` outline (with `--color-border` fallback), `--fs-xs`, hover/`[aria-expanded=true]` → `--color-text-primary` + `--color-highlight` border, `:focus-visible` → `--color-focus-ring`. It reads as an independent control, not body text.
- Dropdown (`shell.css:1229-1232`): bordered `--color-bg-panel` panel with `--radius-md` and **newly added `box-shadow: var(--shadow-2)`** in this diff, giving it an elevated layer distinct from the bar; rows keep `gap:10px`, `padding:5px 8px`, `--color-text-tertiary` and a `--color-bg-raised`/primary hover.
- The top bar's own `border-bottom` (`:1137`) draws a hard line between the control zone and the command detail beneath it.

## 4. Token discipline — pass

Every added/changed declaration resolves to a token already defined in `src/desktop/renderer/ui/tokens.css`: `--radius-md` (:52), `--radius-xs` (:49), `--shadow-2` (:76), `--color-border` (:12), `--color-border-strong` (:13), `--color-bg-panel` (:11), `--color-bg-raised`, `--color-text-primary/secondary/tertiary`, `--color-highlight`, `--color-focus-ring` (:23), `--fs-xs` (:33). Fallbacks (`var(--color-border)`, `transparent`) are existing values. No hex/rgba literal, no new font, no new shadow scale, no new layout vocabulary was introduced.

## 5. Separate command-detail scroll — pass

`.agent-command-list` remains the single scroll container for command details (`overflow-y:auto`, `:1149`). Because the top bar is its sibling, detail scrolling is fully independent of the control. This also removes the T-0005 clip risk: the dropdown no longer lives inside the `overflow-y:auto` box, so an expanded history cannot be cut off by that scroller. One-screen-one-command is preserved — the main region still renders exactly one `class="agent-command"` (test `:31`); clicking a history row only changes `selectedCommandId` (`agent-detail-content.js:188`).

## 6. Clipping, contrast, spacing — pass (source-level)

- **Clipping:** moving the in-flow dropdown out of the `overflow-y:auto` list into the non-clipping top bar is an improvement; the bar has no `overflow:hidden`, so the panel is not clipped. The outer `.agent-detail-content { overflow:auto }` still catches any rare overgrowth, so there is no hard document-level clip.
- **Contrast:** button stays `--color-text-secondary` and brightens to primary on hover/expanded (higher, not lower, contrast); rows keep `--color-text-tertiary` with a raised/primary hover; the `--color-focus-ring` focus ring is retained. No hover/focus feedback was removed.
- **Spacing:** the previous `margin:0 0 14px` on `.agent-command-list` moved to `.agent-command-shell` (`:1123`), so the outer separation from the composer is preserved. The list gained symmetric `padding:8px` (previously `padding-right:4px`), giving the command card breathing room inside the new frame — a deliberate, non-cramping adaptation to the added border.

## Residual items (not closed by this verdict)

1. **Source/diff/token-only review — no DOM or GUI was exercised.** Actual corner radius, sticky behaviour, contrast and spacing still require 验收 L5 and the user's 点检 验收 L6; the textual unit test is not a substitute. This mirrors the largest remaining risk recorded in `t0006-history-topbar.md:66-70`.
2. **"Fixed" is implemented as `position:sticky`** relative to `.agent-detail-content` (not viewport-fixed `position:fixed`). This is the correct pattern for a panel-local top bar and structurally satisfies "does not scroll with the command detail," but confirm at L6 that it reads as a non-scrolling bar when the outer pane is scrolled.
3. **In-flow disclosure, not a floating popover.** The dropdown still expands in document flow inside the top bar. Opening it grows the (already `flex:0 0 auto`) bar and pushes the detail list down. There is no `max-height`/`overflow-y` on `.agent-command-history-menu`; `recentCommands()` caps at 12 rows (`agent-detail-content.js:49-51`), so up to ~11 rows can make the bar noticeably tall. Confirm at L6 that a full history still leaves the current command comfortably visible.
4. **Menu/bar share `--color-bg-panel`.** The panel is separated from the bar only by its `--color-border` outline and `--shadow-2`; verify at L6 that this is enough visual separation (no change needed for the gate — the shadow addition already improves on T-0005).
5. This closes only the **visual-designer** portion of the D-202 design gate. The dev-reviewer and design-lead gates and 验收 L0–L6 (especially L5 real-GUI interaction and L6 user 点检) remain outstanding. Per `docs/conventions/review-protocol.md` ("评审通过 ≠ 验收通过"), this verdict does **not** mark T-0006 complete, does **not** close annotation `ann-mwvj9rxt-126a894a`, and does **not** rely on any T-0005 approval.
