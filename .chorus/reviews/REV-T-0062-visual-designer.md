---
reviewer: "visual-designer"
task: "T-0062 / D-259 + D-260 — visual-fidelity review; this verdict file is the sole write"
review_task: "Read-only visual review of commit 3f0d9ad, evidence/AGENT-UI-ANNOTATIONS-001/accordion-region-and-badge-d259-d260.md (annotations ann-mwz04iy0 / ann-mwz04rtv, decisions D-259 / D-260), against current src/desktop/renderer/shell/shell.css :946-951, content/popover/tools/accordion.js :37-61, tests/unit/t0031-agent-tools-ui.test.ts :280-294/363-395, agent-tools-ui.js (frozen) and tokens.css. Checks: expanded region has no left border / indent / background / standalone margin and shares the top-level button rhythm; badge is a numeric corner badge (16px, top/right -6px) with only the number visible while aria-label keeps the full count; no overlap/clipping risk at 220px max button width; no vector / Q11 / accordion regressions; frozen shell.css 1988/1989; L5/L6 residuals disclosed."
risk: R1
verdict: approve   # visual fidelity of the requested static checks passes; NOT implementation acceptance, NOT a gate result, NOT task/D-259/D-260 closure
checklist:
  acceptance: pass        # all six requested visual-fidelity checks satisfied by diff + current source + test assertions
  evidence: pass          # evidence note opens, matches commit and annotations; line budgets and L0-L4 claim recorded
  scope: pass             # only this verdict written; reviewed product/CSS/test/evidence files have zero working-tree delta (HEAD=736fd6e)
  gate: not_run           # L0 typecheck / L1 test / pnpm check / L4 build self-reported by implementer, Lead must re-run (L2); static review only
  regression: pass        # no vector / Q11 / accordion change; L13 revolutionary replacement, no compat shim
  region_no_standalone_chrome: pass   # shell.css:949 .agent-tool-region { margin:0; padding:0; border:0; }; single rule, no border-left/padding-left/background
  same_rhythm_as_top_level: pass      # expanded .agent-tool-fine buttons carry .agent-tool-item with identical chrome; no .agent-tool-fine override anywhere
  numeric_corner_badge: pass          # top/right -6px, min-width/height 16px, radius-pill, line-height 16px; visible text ${count} only; aria-hidden="true"
  aria_label_full_count: pass         # aria-label="${name}，${count} 项" retained verbatim in accordion.js:57 and asserted in t0031:285-286
  no_overlap_clipping: pass           # 6px button margins absorb the 6px badge overhang; .agent-tools headroom/side padding contain it inside .agent-detail-content overflow:auto
  no_vector_q11_accordion_regression: pass  # diff touches only accordion.js badge text, shell.css:949-950, test and evidence; Q11 head tint shell.css:956 byte-identical
  frozen_budgets: pass                # shell.css 1988/1989 (net 0), accordion.js 99/300, t0031 396/400, agent-tools-ui.js 147/182 (unchanged)
  honest_l5_l6_residuals: pass        # evidence §边界 marks task not closed and defers 验收 L5 (CDP) / L6 (user point-check) to Lead/user
blockers: []
non_blocking_notes:
  - "N1 — At the 220px max-width a truncated name's ellipsis sits under the badge's lower-left corner (~1px horizontal graze, ~5px vertical). This is intrinsic to a top-right corner badge and visually negligible, but perceived legibility at long names is an 验收 L6 call; do not patch silently."
  - "N2 — Badge right edge is flush with the next button's left border (6px margin consumed by the 6px overhang); adjacent buttons have zero visual gap at that corner. Acceptable corner-badge rhythm; confirm spacing feel at L6."
  - "N3 — 16px badge uses --fs-2xs (11px) with --state-selected-bg/fg; contrast and legibility of a one-digit badge were not verified in a rendered app (static review only)."
  - "N4 — role=\"group\" on the semantic region now has no visual correlate (intentional D-259: semantics only serve aria-controls/hidden/focus). Screen-reader grouping with no visible boundary is by design; confirm at L6."
  - "N5 — 验收 L0-L4 gates are implementer self-reported; 验收 L5 real CDP session trace and 验收 L6 user point-check remain owed by Lead/user per evidence §边界 and AGENTS.md §4."
---

# REV-T-0062 — visual-designer verdict (visual fidelity)

> Scope: read-only visual review. **Nothing was modified except this verdict file.**
> Verdict: **approve** for the requested visual-fidelity checks. Zero blockers; five non-blocking notes (N1–N5). This is **not** implementation acceptance, **not** a gate result, and does **not** close T-0062 / D-259 / D-260, mark any task complete, or substitute for 验收 L0–L6 (especially 验收 L5 real-session trace and 验收 L6 user point-check).

## 1. Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Expanded region: no left border / indent / background / standalone margin | pass | `shell.css:949` `.agent-tool-region { margin: 0; padding: 0; border: 0; }` — all four visual properties zeroed; grep finds exactly one `.agent-tool-region` rule in shell.css, so no second rule reintroduces them. t0031:369-370 asserts the exact rule and negatives `border-left|padding-left|background`. |
| 2 | Same visual rhythm as top-level buttons | pass | accordion.js:41 fine buttons carry `class="agent-tool-item agent-tool-fine"`; no `.agent-tool-fine` rule exists anywhere in src, so they inherit the identical `.agent-tool-item` chrome (`shell.css:950`: 1px border, radius-md, bg-raised, padding 4px 8px, margin 0 6px 6px 0, fs-xs). Region has no box of its own; fine buttons flow left-aligned in the same `.agent-tool-buttons` container. |
| 3 | Badge is a small numeric corner badge (16px, top/right -6px) | pass | `shell.css:949`: `position:absolute; top:-6px; right:-6px; min-width:16px; height:16px; padding:0 4px; border-radius:var(--radius-pill); line-height:16px; text-align:center;` with `font-size:var(--fs-2xs)` (tokens.css:34 = 11px, fits the 16px box) and `--radius-pill:999px` (tokens.css:56). `shell.css:950` adds `position:relative` to `.agent-tool-item` as the containing block. t0031:372 asserts `position:absolute`. |
| 4 | Only the number visible; aria-label keeps full count | pass | accordion.js:57 badge markup is `<span class="agent-tool-badge" aria-hidden="true">${count}</span>` (text pill `${count} 项` deleted); aria-label `="${name}，${count} 项"` unchanged. t0031:288-289 asserts `>2</span>` and no `\d+\s*项` inside the badge; t0031:285-286 keeps the full-count aria-label assertions. |
| 5 | No overlap / clipping risk at 220px max button width | pass | `.agent-tool-item` has no `overflow:hidden`, so the corner badge renders outside the border. 6px overhang is absorbed by the button's own `margin:0 6px 6px 0` (badge right edge = next button left edge; badge top = previous row bottom margin edge) → no sibling overlap. Ancestor `.agent-detail-content { overflow:auto }` (shell.css:1042-1044) does not clip: headroom = `.agent-tools` padding-top 10px + `.agent-tool-buttons` margin-top 8px = 18px > 6px; side room = `.agent-tools` padding 14px + button margin 6px = 20px > 6px. Minor intrinsic corner graze noted as N1. |
| 6 | No vector / Q11 / accordion regressions | pass | Commit diff is surgical: accordion.js −1/+1 (badge text only; toggleGroup, aria-expanded/controls, focus restore, group derivation untouched), shell.css −2/+2 (only lines 949–950), plus test and evidence additions. `vector-effect: non-scaling-stroke` at shell.css:1296 untouched; Q11 head tint at shell.css:956 `color-mix(in srgb, var(--popover-identity) 12%, var(--color-bg-raised))` byte-identical; z bands 50/60 and no guide/gradient/Covenant copy unchanged. L13: pill styles (`margin-left:6px`, `padding:0 6px`) and region `border-left/padding-left/margin` deleted with no shim; t0031:373 negatives `margin-left`. |
| 7 | Frozen shell.css 1988/1989 | pass | Physical line count measured 1988 (≤1989); diff net 0 lines. Other budgets: accordion.js 99/300, t0031 396/400, agent-tools-ui.js 147/182 (unmodified). t0031:382-386 encodes the caps. |
| 8 | L5/L6 residuals honest | pass | Evidence §边界 (`accordion-region-and-badge-d259-d260.md:109-112`): T-0062 / D-259 / D-260 not marked complete; 验收 L5 (CDP) and 验收 L6 (user point-check) deferred to Lead/user. L0–L4 marked implementer self-run. |

## 2. What this static review actually proves

- **Both annotation defects are corrected revolutionarily (L13), not papered over.** ann-mwz04iy0 ("不需要单独一栏装起来") is answered by deleting the region's `border-left:2px`, `padding-left:12px` and `margin:6px 0 8px`; ann-mwz04rtv ("我说了用角标") by replacing the text pill with a true 16px corner badge. No `hidden` shim, no dual semantics, no old reader path — the old CSS declarations are removed outright and t0031 negative-asserts their return.
- **Semantics and visuals are cleanly separated.** The region keeps `id` / `role="group"` / `aria-label` / `data-tool-region` / `hidden` purely for `aria-controls`, focus management and toggle state; it no longer contributes any box of its own. Fine buttons and top-level buttons now share one border/background/padding rhythm.
- **Badge is a real numeric corner marker, not a relabeled pill.** Absolute positioning against the newly-relative button, 16×16px minimum pill, 6px negative offsets, centered 11px numeral; the full readable "组名，N 项" survives only in the accessible name, with the visual node `aria-hidden="true"` so the a11y tree is unchanged.
- **Geometry is contained, not clipped.** The 6px badge overhang equals the button's 6px margins in both axes, and the scroll container's padding/margin headroom (18px top, 20px side) exceeds the overhang — so at the 220px cap the badge neither clips against `.agent-detail-content` nor collides with a sibling button.
- **Budgets and artifact anchoring match evidence.** HEAD=736fd6e with zero working-tree delta in all four reviewed files; measured counts match the evidence claim exactly.

## 3. What this review does NOT prove

- **No rendered-app inspection.** This is a source/diff/test review; no running app, screenshot or CDP capture was examined. Badge contrast/legibility (N3), perceived spacing (N1/N2) and the overall "保持一致" impression are 验收 L6 user decisions — an Agent must not substitute.
- **No gate result.** L0 typecheck / L1 test / `pnpm check` / L4 build are self-reported by the implementer and must be re-run by Lead per AGENTS.md §4 and L2.
- **No real-session proof.** Accordion expand/collapse, focus restore and aria state remain covered by source-reading and self-reported unit tests; the real pointer/focus path is owed to 验收 L5.
- **Not a closure.** T-0062 / D-259 / D-260 stay open; the visual approve does not replace the sibling dev-reviewer / design-lead reviews or any acceptance level.

## 4. Non-blocking notes to carry forward

- **N1** — At 220px a truncated name's ellipsis may sit under the badge's lower-left corner (~1px graze). Intrinsic to corner badges; confirm legibility at L6, do not patch silently.
- **N2** — Badge right edge is flush with the next button's left border (0px gap beyond the consumed 6px margin); confirm spacing feel at L6.
- **N3** — 11px numeral on `--state-selected-bg/fg` contrast not verified in a rendered app.
- **N4** — `role="group"` now has no visual correlate by design (D-259 semantics-only); confirm at L6 that the unlabeled boundary is acceptable.
- **N5** — 验收 L0–L4 self-reported (Lead re-run); 验收 L5 CDP trace and 验收 L6 user point-check still owed.

## 5. Boundary of this verdict

Per `docs/conventions/review-protocol.md` and `AGENTS.md` §0.5 L10/L13 + §4 验收 L0–L6, this approves **visual fidelity of the requested static checks only**. It does not validate real rendered appearance, user acceptance or gate execution; does not replace sibling reviews; and closes no task or decision. **No task was marked complete, and nothing was modified except this verdict file.**
