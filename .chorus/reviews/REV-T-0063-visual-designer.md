---
reviewer: "visual-designer"
task: "T-0063"
review_task: "D-261/D-262 visual fidelity — expanded fine buttons inline in the single .agent-tool-buttons flex/wrap container with no wrapper/newline; group-vs-tool button color clearly visible and token-based; numeric corner badge preserved; accordion state/focus/Q11/vector unchanged; no clipping/overlap at narrow widths; shell.css 1988/1989 ratchet; disclose L5/L6 residuals."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
  inline_no_wrapper: pass
  group_tool_color_tokenbased_visible: pass
  numeric_corner_badge: pass
  accordion_focus_q11_vector_unchanged: pass
  narrow_width_clipping_overlap: "accepted with residual — static pass, pixel proof deferred to L5/L6 (see §2.1)"
  shell_css_1988_over_1989: pass
  l5_l6_residuals_disclosed: pass
reasons:
  - "D-261 structural: accordionMarkup() flattens atomic tool button + group buttons + fine buttons into one parts array and emits a single <div class=\"agent-tool-buttons\">; groupItemsMarkup() returns bare <button> siblings joined with '' (no <div>, no role=group, no newline). aria-controls now enumerates the controlled fine-button ids; hidden is applied per button; focus is returned to the group button before a controlled button is hidden (accordion.js:31-59,61-76)."
  - "D-261 flow: shell.css:948 turns .agent-tool-buttons into display:flex; flex-wrap:wrap; align-content:flex-start, and shell.css:949 adds .agent-tool-item[hidden]{display:none} so flex items actually leave layout when collapsed. No .agent-tool-region rule or class survives in src (only the data-tool-region control attribute, which is not a visible wrapper)."
  - "D-262 color: .agent-tool-item.agent-tool-group{border-color:var(--color-highlight);color:var(--color-highlight)} (shell.css:949, specificity 0-2-0, wins over the 0-1-0 base at :950 despite earlier source order). Amber #f2a93b border+text vs base --color-border rgba(246,237,225,.1) + --color-text-primary #f6ede1 is a clear hue/weight difference; both are pre-existing tokens (tokens.css:12,14,19); no new global token, no R1 needed."
  - "Badge: .agent-tool-badge rule is byte-identical (absolute top:-6px/right:-6px, --state-selected-bg/--state-selected-fg, --fs-2xs); group button still emits <span class=\"agent-tool-badge\" aria-hidden=\"true\">${count}</span> with aria-label=\"${name}，${count} 项\" (accordion.js:55). Numeric corner + full aria count preserved."
  - "No regression: commit af41693 touches exactly 6 files (accordion.js, shell.css, tools/README.md, two tests, one evidence); agent-tools-ui.js, capability.js, popover/manager.js, window-node.js, icons.js and .cvn-* rules are untouched. git diff af41693..HEAD shows no diff in scope files. Change scope = visual-only."
  - "Budget: shell.css = 1988 lines (ratchet ≤1989, no growth — replacement in place); accordion.js 94/99, agent-tools-ui.js 147/182, t0031 399/400, t0063 205/400. All inside the frozen ratchet."
  - "L5/L6 disclosed explicitly: no DOM harness, CDP screenshot or real DSH session produced; 'clearly visible' is a CSS-property/token assessment, and narrow-width non-overlap is geometric reasoning. 验收 L5 (evidence reports CDP blocked) and 验收 L6 (user 点检, incl. the D-262 one-glance color check) remain outstanding. Review approval ≠ task complete."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0063-inline-tools.md (:3-5,18-39,45-65,67-78,81-95,97-113)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/tools-inline-d261-d262.md (:3,20-40,42-54)"
  - "todo/decisions.md D-261 (:255), D-262 (:256)"
  - "src/desktop/renderer/shell/content/popover/tools/accordion.js (:30-59,61-76,78-94)"
  - "src/desktop/renderer/shell/shell.css (:946-951,954)"
  - "src/desktop/renderer/ui/tokens.css (:10-14,19,61-62)"
  - "tests/unit/t0063-inline-tools.test.ts (:40-103,159-177,180-204)"
  - "git show af41693 (6-file diff); git diff af41693..HEAD (no diff in scope files); HEAD=0a0a48c (merge, af41693 first parent)"
  - "docs/conventions/review-protocol.md (:38-45,46-68,82)"
---

# REV-T-0063 — visual-designer verdict

> Scope: visual/style compliance only. **Nothing was modified** — no product JS, CSS, test, annotation, design doc, task status or evidence file was touched; only this review file was written.
> Inputs: commit `af41693` (read-only diff), `evidence/AGENT-UI-ANNOTATIONS-001/t0063-inline-tools.md`, `evidence/AGENT-UI-ANNOTATIONS-001/tools-inline-d261-d262.md`, D-261/D-262 in `todo/decisions.md`, and the current on-disk `accordion.js` / `shell.css` / `tokens.css` / tests. HEAD inspected = `0a0a48c` (merge with `af41693` as first parent); `git diff af41693..HEAD` is empty for all in-scope files, so the reviewed bytes are the committed bytes.
> Verdict: **approve** at source / CSS / markup level. This does **not** mark T-0063, D-261 or D-262 complete, does **not** close the annotation, and does **not** substitute 验收 L5 (real GUI) or L6 (user 点检). No DOM harness or screenshot was produced — appearance is inferred from exported markup and static CSS, not pixels. Per `docs/conventions/review-protocol.md`: 评审通过 ≠ 验收通过.

## 1. Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | No wrapper / newline; fine buttons flow inline in the same `.agent-tool-buttons` flex container (D-261) | **pass** | `accordionMarkup()` puts atomic button + group buttons + fine buttons into one `parts` array and emits one `<div class="agent-tool-buttons">` (`accordion.js:43-59`); `groupItemsMarkup()` returns bare `<button>` siblings `.join('')` — no `<div>`, no `role="group"`, no newline (`:33-41`). CSS `.agent-tool-buttons{display:flex;flex-wrap:wrap;align-content:flex-start}` (`:948`) + `.agent-tool-item[hidden]{display:none}` (`:949`) gives one shared reflow model. No `.agent-tool-region` rule/class remains in `src` (only the non-visual `data-tool-region` attribute). |
| 2 | Group vs tool button color clearly visible and token-based (D-262) | **pass** | `.agent-tool-item.agent-tool-group{border-color:var(--color-highlight);color:var(--color-highlight)}` (`shell.css:949`, 0-2-0 > base 0-1-0 at `:950`). Amber `#f2a93b` border+text vs base faint `rgba(246,237,225,.1)` border + `#f6ede1` text (`tokens.css:12,14,19`) is an obvious hue/weight difference. Both tokens pre-exist; test asserts no hardcoded colors and every `var(--…)` resolves (`t0063…test.ts:159-177`). No new token, no R1. |
| 3 | Badge remains a numeric corner | **pass** | `.agent-tool-badge` rule byte-unchanged: `position:absolute; top:-6px; right:-6px; background:var(--state-selected-bg); color:var(--state-selected-fg); min-width:16px; height:16px; border-radius:var(--radius-pill)` (`shell.css:949`). Group button still emits `<span class="agent-tool-badge" aria-hidden="true">${count}</span>` and `aria-label="${name}，${count} 项"` (`accordion.js:55`); count comes from `group.leaves` and does not change on toggle. |
| 4 | Accordion state / focus / Q11 / vector unchanged | **pass** | `createAccordionState`, `focusSnapshot`, `restoreFocus`, `deriveCapabilityCategoryDisplay`, popover `.cvn-*` rules and `icons.js` untouched (commit stat = 6 files; `git diff af41693..HEAD` empty in scope). `toggleGroup()` still returns focus to the group button before hiding a focused controlled button (`accordion.js:70-74`) and keeps the clicked node intact; test pins focusSnapshot/restoreFocus round-trip (`t0063…test.ts:105-156`). |
| 5 | No clipping / overlap at narrow widths | **accepted with residual (static pass)** | Flex-wrap + `max-width:220px` + `.agent-tool-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}` (`shell.css:950-951`) keep button text from overflowing; `.agent-tools` has 14px horizontal / 10px top padding (`:947`) and `.cvn-win` has `overflow:hidden` with `max-width:min(…,100vw - 2*var(--space-4))` (`:954`). The badge's 6px corner protrusion fits inside the 6px item margin + container padding. **Not pixel-verified** — see §2.1. |
| 6 | `shell.css` 1988/1989 | **pass** | On-disk `shell.css` = **1988** lines (≤1989 frozen ratchet, no growth — lines 948/949 replaced in place). Also inside budget: `accordion.js` 94/99, `agent-tools-ui.js` 147/182, `t0031` 399/400, `t0063` 205/400. |
| 7 | L5/L6 residuals disclosed | **pass** | Disclosed in §2 below and in frontmatter; implementer evidence separately states L5 CDP-blocked and L6 user point-check pending. |

## 2. Residuals and limits of this review

1. **Narrow-width non-overlap is geometric, not visual.** Badge geometry (`top:-6px;right:-6px`, height 16px) is unchanged from D-260 and sits in the 6px item margin + 14px container padding, so edge-clipping is not expected. However with `flex-wrap` the only inter-row gap is `margin-bottom:6px`; a badge on a wrapped row protrudes 6px upward into that gap and can visually *touch* a button in the row above when both align at the right edge. This is low-probability with the current 2-group / 6-button fixture and is **pre-existing badge geometry, not a T-0063 regression** — flag for L6 only; do not add a wrapper or spacing hack without a design decision.
2. **"Clearly visible" is a CSS-property/token finding, not a perceptual measurement.** No contrast ratio was computed and no screenshot was captured. The amber border+text vs cream text/faint border is a clear difference in source, but the D-262 L6 point-check (group button vs fine/top-level tool button "一眼可辨") must be confirmed by the user.
3. **验收 L5 not run here.** The implementer's evidence reports CDP currently blocked; no real DSH session script or screenshot asserts that expanding a group actually inserts the fine buttons as visible siblings in one row-reordered flex flow.
4. **验收 L6 not run here.** User point-check on color distinction, inline reflow and narrow widths is outstanding; this review does not substitute for it.
5. **No task status was changed.** T-0063 / D-261 / D-262 remain open; no earlier approval is reused as a pass basis.
6. This closes only the **visual-designer** portion of the T-0063 gate. The dev-reviewer gate (already on file, not read — independence preserved) and 验收 L0–L6 remain with Lead / user.
