---
reviewer: "visual-designer"
task: "T-0005"
review_task: "D-201 / ann-mwvj9rxt-126a894a — visual/style compliance of rounded-rectangle outlined history button + click-to-open dropdown (token-only styling, top-distinct button, legible dropdown, no clipping/regression, no new palette/icons); supersedes T-0004 visual approval"
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
reasons:
  - "Rounded rectangle via border-radius token: shell.css:1198 .agent-command-history-button--rounded { border-radius: var(--radius-pill); }; --radius-pill is defined in tokens.css:56 (999px). Token-backed, not a dead class name (pinned in ui38 test)."
  - "Outlined via border token: shell.css:1199 .agent-command-history-button--outlined { border: 1px solid var(--color-border-strong, var(--color-border)); }; --color-border-strong defined tokens.css:13, --color-border tokens.css:12."
  - "Existing tokens only: every new declaration reuses tokens defined in src/desktop/renderer/ui/tokens.css (--color-bg-panel, --color-text-secondary/primary/tertiary, --color-border, --color-highlight, --color-focus-ring, --radius-pill/md/xs, --fs-xs). No new hex/rgba literal, no new typography or layout system."
  - "Button visually distinct at top: markup emits <div.agent-command-archive> as first child of .agent-command-list before commandMarkup(current,true); the single <button> is a boxed pill outline with its own bg/min-height 24px/padding, hover + [aria-expanded=true] highlight to --color-highlight and a --color-focus-ring focus ring."
  - "Dropdown legible in normal flow: .agent-command-history-menu has --color-bg-panel bg, --color-border outline, --radius-md, rows with padding 5px 8px/gap, --color-text-tertiary + hover raise; text tokens preserved."
  - "No clipping/regression: in-flow expansion deliberately avoids absolute-positioning clipping by the .agent-command-list scroll container (max-height min(360px,42vh), overflow-y auto, shell.css:1117-1125); one-screen-one-command preserved (single class=\"agent-command\")."
  - "No new palette/icons: only the '▾' Unicode caret glyph (U+25BE, aria-hidden=true) added — a text glyph, not a new SVG/icon asset; no new color token."
  - "PRIMARY RESIDUAL (non-blocking for this gate, top L6 item): the dropdown expands in document flow (pushes the current command down) rather than as an absolutely-positioned floating overlay. It satisfies the literal '点击后展开下拉列表' and is legible/not clipped, but diverges from the conventional floating dropdown visual; must be confirmed at 验收 L6."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0005-history-dropdown-button.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/annotation-ann-mwvj9rxt-l6-rejection.md"
  - "docs/design/0024-agent-session-detail.md (D-201 addendum)"
  - "todo/decisions.md (D-201)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/shell.css"
  - "src/desktop/renderer/ui/tokens.css"
  - "tests/unit/ui38-agent-session.test.ts"
  - "git diff 5679956..HEAD (read-only)"
---

# REV-T-0005 — visual-designer verdict

> Scope: visual/style compliance only. This is a **new** review; the prior T-0004 visual approval (`REV-T-0004-visual-designer.md`) is **superseded** per D-201 and is not used to justify T-0005.
> Inputs: evidence `evidence/AGENT-UI-ANNOTATIONS-001/t0005-history-dropdown-button.md` + L6 rejection annotation, ADR-0024 D-201 addendum (`docs/design/0024-agent-session-detail.md:47-58`), `todo/decisions.md` D-201, and the read-only `git diff 5679956..HEAD` for `shell.css` and the markup in `agent-detail-content.js`.
> Method: read-only source/diff/token inspection. No product code or visual asset was modified; no task status was changed.
> Verdict: **approve** for the visual/style gate. All requested checks pass. This does **not** mark T-0005 complete and does **not** substitute 验收 L5/L6 (see Residual).

## Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Rounded rectangle via border-radius token | pass | `shell.css:1198` `border-radius: var(--radius-pill)`; token at `tokens.css:56` |
| 2 | Outlined via border token | pass | `shell.css:1199` `border: 1px solid var(--color-border-strong, var(--color-border))`; tokens at `tokens.css:12-13` |
| 3 | Existing tokens only | pass | all new declarations use tokens defined in `tokens.css`; no new hex/rgba literal |
| 4 | Button remains visually distinct at top | pass | archive = first child of `.agent-command-list`; single boxed pill button with highlight/focus states |
| 5 | Dropdown legible in normal flow | pass | `shell.css:1203-1205` panel/row styling with text + hover tokens |
| 6 | No clipping/regression | pass (see Residual) | in-flow expansion avoids `overflow-y:auto` clip; one command card preserved |
| 7 | No new palette/icons | pass | only `▾` text glyph (aria-hidden); no new icon asset or color |

## 1–3. Shape, outline and token discipline — pass

The `<details>/<summary>` control is fully removed (`markup` asserts no `<details`/`<summary`). The trigger is now exactly one `<button class="agent-command-history-button agent-command-history-button--rounded agent-command-history-button--outlined …">`. The two look classes are real, token-backed rules, not dead hooks, and the focused test pins both exact CSS declarations. I confirmed every token used is already defined in `src/desktop/renderer/ui/tokens.css`: `--radius-pill`, `--radius-md`, `--radius-xs`, `--color-border`, `--color-border-strong`, `--color-bg-panel`, `--color-bg-raised`, `--color-text-primary/secondary/tertiary`, `--color-highlight`, `--color-focus-ring`, `--fs-xs`. No color literal, font, shadow scale or layout vocabulary is introduced. This directly answers the L6 rejection: a visibly boxed, rounded, outlined button replaces the plain-text `<summary>`.

Nuance (non-blocking): `--radius-pill` (999px) on a 24px-tall button clamps to a ~12px radius, i.e. a full pill/stadium — a legitimate "圆角矩形" with maximally rounded ends. If the user meant gentler corners, `--radius-md` (8px) would read as a conventional rounded rectangle; flag for L6 but do not treat as a form failure.

## 4. Button distinct at top — pass

`commandListMarkup()` emits `<div class="agent-command-archive">` before `commandMarkup(current, true)`, assigned straight to `list.innerHTML`, so the button is the first child above the current command. It is visually separated: own `--color-bg-panel` background, bordered outline, `min-height:24px`, `padding:3px 12px`, a `--color-highlight` hover/expanded state and a `--color-focus-ring` focus ring. It reads as a discrete control, not body text.

## 5–6. Dropdown legibility and clipping — pass (with residual)

The panel uses `--color-bg-panel` on `--color-border` with `--radius-md`; rows keep `--fs-xs`, `padding:5px 8px`, `gap:10px`, `--color-text-tertiary` and a `--color-bg-raised`/primary hover. `hidden`/`aria-expanded` toggling is wired and pinned by tests. Main region still holds a single `class="agent-command"` (one-screen-one-command preserved; clicking a row only switches `selectedCommandId`).

Because the panel is an in-flow block inside `.agent-command-list` (`max-height: min(360px,42vh)`, `overflow-y:auto`, `shell.css:1117-1125`), expanding it grows the scroll height; a long history becomes reachable by scrolling rather than being permanently clipped. This is why the in-flow choice avoids the absolute-positioning clip risk. Trade-off noted below.

## 7. Palette / icons — pass

No new icon asset or color. The only added glyph is the `▾` caret (U+25BE), `aria-hidden="true"`, rendered with existing `--color-text-tertiary` at `10px` — a text affordance, not a new icon in the brand system.

## Specific question: in-document-flow expansion vs "下拉列表"

**Verdict: matches the literal requirement and is not a blocker for the visual gate, but is the single highest-risk item for 验收 L6.**

- The requirement (D-201: "点击后展开下拉列表"; user原话 "圆角矩形框按钮点击下拉列表") asks for a click that reveals a list below the button. The in-flow panel does exactly that and is legible and unclipped, so as a control form it satisfies the stated expectation.
- However, a conventional "下拉列表/dropdown" is usually an absolutely-positioned popover that **overlays** content below with a `z-index`, rather than pushing the current command card downward. This implementation is closer to an inline disclosure/accordion. The implementer's own evidence (`t0005-history-dropdown-button.md:68`) flags this same divergence.
- Since the user already rejected once on visual/interaction grounds, this should be **explicitly demonstrated in the real GUI at 验收 L6**: confirm that clicking the pill button visibly drops a readable list beneath it and that pushing the main command down still reads as a dropdown to the user. If the user specifically expects an overlapping floating menu, an absolutely-positioned popover (portaled outside the `overflow-y:auto` scroll container) would be required — that is a product-code change and outside this review's authority.
- This does not fail the visual/style gate: the requested button shape, outline, token use and legibility criteria are all met.

## Residual items (not closed by this verdict)

1. Source/diff/token-only review — no DOM or GUI was exercised. Real appearance and click behavior require 验收 L5 and user 点检 验收 L6; the textual unit test is not a substitute. Evidence `t0005-history-dropdown-button.md:66-70` lists the same risk as the largest remaining one.
2. In-flow vs floating dropdown (above) and the pill-vs-gentle-corner radius are the two items to put in front of the user at L6.
3. Long-history scroll behavior inside `.agent-command-list` needs a visual check so the expanded list is not perceived as clipped.
4. This closes only the **visual-designer** portion of the D-201 design gate; design-lead sign-off and 验收 L0–L6 (esp. L6) remain outstanding. Per `docs/conventions/review-protocol.md` "评审通过 ≠ 验收通过", this verdict does **not** mark T-0005 complete, does not close annotation `ann-mwvj9rxt-126a894a`, and does not reuse the superseded T-0004 approvals.
