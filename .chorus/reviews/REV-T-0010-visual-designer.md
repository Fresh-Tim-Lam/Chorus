---
reviewer: "visual-designer"
task: "T-0010"
review_task: "D-207 tab-styled history bar + button (rounded rectangle, no boxed outline) and D-208 opaque dropdown background — visual/style compliance: history bar mirrors the tab strip, button mirrors the tab, dropdown uses opaque --color-bg-raised, row hover stays legible, existing tokens only, no clipping/regression, D-204/205/206 constraints intact. Explicit assessment of the active-state translucent button and the double hairline border residuals. Prior visual approvals (T-0007 boxed/in-flow, T-0009 --outlined boxed trigger) are superseded where they conflict with the user's 2026-11-25 15:02 rejections."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
  active_state_translucent_button: "non-blocking, deliberate — hover/expanded uses --color-bg-panel (rgba .045) identical to .agent-detail-tab.is-active; D-208 scopes opacity to the dropdown list only; opaque canvas beneath; L6 point-check"
  double_hairline_border: "non-blocking, deliberate — two sequential 1px --color-border hairlines (tab strip bottom + bar bottom) bound the history bar row; direct result of 'same as tab strip'; not a stacked 2px line; L6 point-check"
  supersession: "T-0009's approval of the --outlined boxed trigger is not reused; D-207 explicitly rejects it. T-0009's --radius-md / overlay / portal / token findings remain compatible and carry forward."
reasons:
  - "History bar mirrors tab strip: .agent-detail-history-bar now has display:flex, gap:4px, padding:8px 0 0, border-bottom:1px solid var(--color-border), background:transparent (shell.css:1684-1689) — byte-identical to .agent-detail-tabs (shell.css:1653-1658); only extra declarations are position:relative/z-index:3/flex:0 0 auto from prior tasks."
  - "Button mirrors tab with rounded rectangle, no box: base state matches .agent-detail-tab on padding:5px 10px, border:1px solid transparent, color:--color-text-tertiary, background:transparent, font-size:12px (shell.css:1209 vs 1660-1669); hover/expanded matches .agent-detail-tab.is-active on all four tokens (shell.css:1211 vs 1671-1676). --outlined rule deleted from CSS and class deleted from markup (agent-detail-content.js:66); --rounded keeps --radius-md 8px, not pill."
  - "Dropdown opaque: .agent-command-history-menu background is var(--color-bg-raised) = #1b2e2a opaque hex (tokens.css:10), no --color-bg-panel/transparent/rgba/hsla/color-mix; matches the existing .file-toc-popover family (shell.css:2032). The rejected --color-bg-panel is rgba(246,237,225,0.045) (tokens.css:11)."
  - "Row hover legible: changed from --color-bg-raised (same as new menu background → invisible) to --state-hover-bg rgba(246,237,225,0.10) (tokens.css:58), giving a visible lighter overlay on the opaque surface; focus-visible retained."
  - "Existing tokens only: no new hex/rgba/font/shadow/token in the diff; all declarations resolve to tokens.css. font-size:12px is the same literal already used by .agent-detail-tab and equals --fs-xs."
  - "No clipping/regression: menu remains position:fixed, z-index:40, max-height:min(320px,50vh), overflow-y:auto, body-level display:contents portal — escapes .agent-detail-content overflow:auto; bar stays flex:0 0 auto with no overflow-y:auto; bar padding change 6px 14px → 8px 0 0 aligns the trigger with the first tab and removes ~4px bar height without clipping."
  - "D-204/205/206 intact: session-only bar + historyAllowed() guard + close on tab switch (agent-detail-content.js:104,114,164,175,237-238); portaled fixed overlay with getBoundingClientRect anchoring and portal.replaceChildren(menu) (fixing T-0009 residual #2); article.agent-command remains direct sibling of form.lead-composer under section.agent-session (:83-87,119)."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0010-tab-style-opaque-menu.md (:4-9,23-29,60-71)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/annotation-tab-style-and-opaque-menu-d207-d208.md (:4-5,10,14)"
  - "docs/design/0024-agent-session-detail.md (D-204 :69-73, D-205 :75-80, D-206 :82-86, D-207 :87-90, D-208 :92-95)"
  - "src/desktop/renderer/shell/shell.css (:1205-1218,1653-1676,1678-1700)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js (:64-77,82-87,91-124,161-186,232-249)"
  - "src/desktop/renderer/ui/tokens.css (:8-23,49-58)"
  - "tests/unit/t0010-tab-style-opaque-menu.test.ts (:24-103)"
  - "git diff 0f3abd3..HEAD (read-only) for shell.css and agent-detail-content.js; HEAD inspected = 10483e8, product change in 4b841a6"
---

# REV-T-0010 — visual-designer verdict

> Scope: visual/style compliance only. **Nothing was modified** — no source, CSS, test, annotation, task status or evidence file was touched; only this review file was written.
> Inputs: `evidence/AGENT-UI-ANNOTATIONS-001/t0010-tab-style-opaque-menu.md`, the D-207/D-208 addenda in `docs/design/0024-agent-session-detail.md:87-95`, and the read-only `git diff 0f3abd3..HEAD` for `src/desktop/renderer/shell/shell.css` and `src/desktop/renderer/shell/content/agent-detail-content.js`. HEAD inspected = `10483e8`; the product change lives in implementation commit `4b841a6`. The 9-file diff stays inside the declared boundary (2 evidence, 2 product, 4 unit tests, dispatch log) — no stray product/asset change.
> Supersession applied: the T-0009 visual approval of the `--outlined` **boxed** trigger is **not** reused — the user's 15:02 rejection (ann-mwvs066x) and D-207 supersede it. The still-compatible T-0009 findings (`--radius-md`, fixed overlay portal, token palette, D-204/205/206 semantics) carry forward. No T-0007 in-flow approval is reused.
> Verdict: **approve** for the visual-designer gate at source/diff/token level. This does **not** mark T-0010 complete, does **not** close either annotation, and does **not** substitute 验收 L5 (real GUI) or L6 (user 点检). The implementer ran no DOM harness; appearance is asserted from exported markup plus static CSS/token pins, not pixels.

## Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | History bar mirrors tab strip styling | pass | `shell.css:1684-1689` vs `:1653-1658` — same `display:flex`, `gap:4px`, `padding:8px 0 0`, `border-bottom:1px solid var(--color-border)`, `background:transparent` |
| 2 | Button mirrors tab, rounded rectangle, no boxed outline | pass | base `:1209` vs tab `:1660-1669`; active/hover `:1211` vs `:1671-1676`; `--outlined` deleted from CSS and JS `:66`; `--radius-md` retained, pill unbound |
| 3 | Dropdown background opaque `--color-bg-raised` | pass | `background:var(--color-bg-raised)` at `:1215`; token is `#1b2e2a` opaque hex (`tokens.css:10`); no `--color-bg-panel`/`transparent`/`rgba`/`hsla`/`color-mix` |
| 4 | Row hover remains legible | pass | hover/focus uses `--state-hover-bg` rgba(...,0.10) (`:1218`, `tokens.css:58`) over opaque surface; no longer equal to menu background |
| 5 | Existing tokens only | pass | no new hex/rgba/font/shadow/token in diff; `12px` already used by tabs and equals `--fs-xs` |
| 6 | No clipping / regression | pass | fixed `z-index:40` menu + `display:contents` body portal escapes `.agent-detail-content{overflow:auto}` (`:1113-1115`); `max-height:min(320px,50vh)`; bar `flex:0 0 auto`, no `overflow-y:auto`; bar height ~4px shorter, trigger aligns with first tab |
| 7 | D-204/205/206 constraints intact | pass | session-only bar + `historyAllowed()` guard + close-on-tab-switch; portaled overlay anchored by `getBoundingClientRect()`, `portal.replaceChildren(menu)`; `article` sibling of `form.lead-composer` |
| 8 | Active-state translucent button assessed | **non-blocking residual** | see §1 — deliberate tab parity; D-208 scoped to list only; L6 point-check |
| 9 | Double hairline border assessed | **non-blocking residual** | see §2 — two sequential strip dividers, not a stacked line; L6 point-check |

## 1. Explicit assessment — active-state translucent button

The button's hover/expanded state is `color:var(--color-highlight); background:var(--color-bg-panel); border-color:var(--color-border); font-weight:600` (`shell.css:1211`), i.e. **byte-identical to `.agent-detail-tab.is-active`** (`:1671-1676`). `--color-bg-panel` is `rgba(246,237,225,0.045)` — translucent.

**Assessment: acceptable, non-blocking.** (a) D-208 says the **dropdown list** must be opaque ("下拉列表必须不透明背景", ADR-0024:92-95); it does not extend to control active states. The menu itself is now opaque. (b) D-207 explicitly requires "same style as the tab strip"; the tab active state uses this exact token, so replacing it only on the button would *break* D-207 and desynchronise the two controls. (c) The failure mode the user rejected was a large list surface letting underlying text bleed through; a 4.5% highlight on a ~24px control over an opaque canvas cannot reproduce that — `body`/`.main` carry `background:var(--color-bg-canvas)` = `#10201d` (`:11`,`:453`) and the strip/bar backgrounds are transparent over that opaque base. (d) The token change is reserved (`border:1px solid transparent` → `border-color`, no width change), so there is no reflow.

This matches the implementer's own disclosure (`t0010-…md:69`). **L6 point-check:** confirm in the real GUI that the expanded button reads as a highlight, not as a see-through panel; if the user extends "opaque" to every state, that is a new decision and must change the tab strip too — do not patch the button alone.

## 2. Explicit assessment — double hairline border residual

Both `.agent-detail-tabs` (`:1657`) and `.agent-detail-history-bar` (`:1688`) carry `border-bottom:1px solid var(--color-border)`. With the bar background now transparent (was `--color-bg-panel`), the page shows tab row → hairline → history button row → hairline → detail content.

**Assessment: acceptable, non-blocking.** These are **two separate dividers bounding a real row**, not two stacked borders on one edge producing a 2px line — there is no `border-top` on the bar and no negative margin overlapping them. Carrying the same `border-bottom` is precisely what "mirrors the tab strip styling" means, so the residual is a faithful consequence of D-207, not an implementation slip. The border token is unchanged (`--color-border`, existing). **L6 point-check:** confirm the two hairlines read as intentional strip separators; if the user wants a single merged divider, raise a new decision (merging would require diverging the bar from the tab strip and therefore touching D-207).

## 3. Other residuals (unchanged from prior gates)

1. **Source/diff/token-only review — no DOM or GUI exercised.** Rounded corners, actual paint order/opacity, hover contrast and strip alignment require 验收 L5 and the user's 点检 验收 L6. The five T-0010 tests and the three flipped legacy assertions are static pins, not pixel proof.
2. **Edge clamp / no vertical flip** (`placeMenu()` uses a fixed 240px estimate, `agent-detail-content.js:106`) — inherited from T-0009, unchanged by D-207/D-208; L6 point-check on narrow viewports.
3. **Right/bottom overflow of long command IDs** — same inherited residual; `max-height` bounds height but not placement.
4. **Stale portaled-menu residual from T-0009 Review #2 is resolved** — `portal.replaceChildren(menu)` (`agent-detail-content.js:117`) now removes the previous menu on every re-render, so no duplicate IDs/unhidden panels. No regression introduced here.
5. This closes only the **visual-designer** portion of the T-0010 gate. The dev-reviewer and design-lead gates and 验收 L0–L6 (especially L5 real-GUI interaction and L6 user 点检) remain outstanding. Per `docs/conventions/review-protocol.md` ("评审通过 ≠ 验收通过"), this verdict does **not** mark T-0010 complete and relies on no superseded approval.
