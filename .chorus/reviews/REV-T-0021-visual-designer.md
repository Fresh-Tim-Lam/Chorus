---
reviewer: "visual-designer"
task: "T-0021"
review_task: "D-219 — visual/source review of whole-tab scrolling and natural reply flow: no internal result scrollbar, natural reply height, pane-level scroll container, no clipping/overlap, session-only result still hidden on other tabs, Markdown legible, spacing coherent, D-204 history bar / opaque dropdown / rounded button intact, CSS 2060 lines. Explicitly assess the stale ADR-0025 bounded-scroll wording (handled by T-0022) and confirm it does not block unless behavior contradicts D-219."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  no_internal_result_scrollbar: pass
  reply_height_natural: pass
  whole_pane_scroll_container: pass
  no_clipping_overlap: "pass (source level) — runtime/L5 visual confirmation pending"
  session_only_result_hidden_other_tabs: pass
  markdown_legible: pass
  spacing_coherent: pass
  d204_history_bar_intact: pass
  opaque_dropdown_rounded_button_intact: pass
  css_2060_lines: "pass — exactly 2060 lines, one under the 2061 ratchet"
  adr0025_stale_bounded_scroll_text: "non-blocking — superseded by T-0022 append-only D-219 appendix; behavior matches D-219"
reasons:
  - "Read-only diff 61799ff..HEAD touches only shell.css for the two source files: 5 lines, 2 insertions / 3 deletions (one reworded structural comment; max-height:160px -> flex:0 0 auto; overflow:auto removed). agent-detail-content.js has a zero-line diff. HEAD inspected = 43cb528; product change = abe04da; the later cbb961c / 43cb528 commits carry evidence/task-dispatch/ADR only."
  - "Working-tree hashes match the evidence exactly: shell.css e05a05f9... (2060 lines), agent-detail-content.js 10bfd47b... (269 lines); both files clean in git status."
  - "No internal result scrollbar: .agent-command-result (shell.css:1172-1185) declares no max-height, overflow, overflow-y, height cap, text-overflow or line-clamp; overflow-wrap:anywhere is a wrapping hint only. The class occurs 5 times in shell.css and no media query reintroduces a bound."
  - "Natural reply height: flex:0 0 auto keeps the band at content height in the flex-column pane; no position:absolute/fixed/sticky, no wrapper (test t0021 pins all of these)."
  - "Whole-pane scroll: .agent-detail-content{overflow:auto} (:1113-1115) and .content-pane{display:flex;height:100%;min-height:0;flex-direction:column;overflow:auto} (:636-642) are the same element and form the single vertical scroll container; no nested scrollbar was introduced."
  - "No clipping/overlap by source: the band is in normal flex flow after the history bar and before the panels; it has no z-index/positioning; .main-content overflow:hidden (:573-579) only bounds the viewport while the pane scrolls internally. Runtime scrollHeight>clientHeight is not measured without a DOM harness (L5 residual)."
  - "Session-only scope intact: JS node.hidden = !historyAllowed() at insert (:106) and resultBand.hidden = !isSessionDetail(kind) in setDetail() (:235), plus .agent-command-result[hidden]{display:none} (:1206, combined with the menu [hidden] rule). Unchanged from T-0017/D-214①."
  - "Markdown legible: .is-markdown switches to sans / --fs-sm / white-space:normal with p{0 0 8px} and ul/ol{4px 0 8px; padding-left:20px} (:1186-1188) and renderMarkdownInto() still runs over every result node (:120); default band keeps mono / --fs-xs / line-height 1.5 / pre-wrap."
  - "Spacing coherent: band margin 8px 0 0 + padding 8px + 1px border + --radius-sm + --color-bg-deep preserved (:1174-1184); 8px gap under the history bar's bottom border, same as T-0017's approved spacing."
  - "D-204 / opaque dropdown / rounded button intact: .agent-detail-history-bar[hidden]{display:none} (:1682) with historyBar.hidden = !isSessionDetail(kind) (:234); D-205 portaled menu untouched; .agent-command-history-button--rounded{border-radius:var(--radius-md)} (:1200) and .agent-command-history-menu{background:var(--color-bg-raised); border-radius:var(--radius-md)} (:1205) unchanged and opaque. None of these rules appear in the diff."
  - "ADR-0025 stale text: the body still carries the D-210-era '保留有界滚动' wording (:64) and the matching acceptance item (:107). T-0022 (evidence t0022-adr0025-d219-sync.md) handles it by an append-only D-219 appendix now present at :121-151, which explicitly marks both clauses as superseded and states the new pane-scroll/natural-flow criteria. docs/ is outside this write scope; the stale text is historical and does not block this visual/source review, because the shipped CSS/JS behavior matches D-219 (no result-internal scroll, natural height, single pane scroll container)."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0021-whole-pane-scroll.md (:12-16,24-38,53-69,71-73)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0022-adr0025-d219-sync.md (:12-21,29-41,43-48)"
  - "docs/design/0025-agent-result-layer.md (:25-64,100-117,121-151)"
  - "todo/decisions.md (:213, D-219)"
  - "src/desktop/renderer/shell/shell.css (:636-642,573-579,1113-1118,1172-1208,1671-1690)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js (:14,62,68-73,99,106,119-120,138,234-235)"
  - "git diff 61799ff..HEAD (read-only) for shell.css and agent-detail-content.js; HEAD inspected = 43cb528, product change = abe04da"
  - "tests/unit/t0021-whole-pane-scroll.test.ts (:17-91)"
  - "docs/conventions/review-protocol.md; .chorus/reviews/REV-T-0017-visual-designer.md (baseline ruling)"
---

# REV-T-0021 — visual-designer verdict

> Scope: visual/style and source-level review only. **Nothing was modified** except this review file — no product JS/CSS, test, annotation, design doc, task status or other evidence was touched.
> Inputs: `evidence/AGENT-UI-ANNOTATIONS-001/t0021-whole-pane-scroll.md`, `docs/design/0025-agent-result-layer.md`, and the read-only `git diff 61799ff..HEAD` for `src/desktop/renderer/shell/shell.css` and `src/desktop/renderer/shell/content/agent-detail-content.js`. HEAD inspected = `43cb528`; the product change is in `abe04da` (`fix(ui): flow agent reply in pane without result scroll (D-219)`), with later commits carrying evidence/dispatch/ADR only.
> Verdict: **approve at source / CSS / markup level** for D-219. This does **not** mark T-0021 complete, does **not** close the annotation, and does **not** substitute 验收 L5 (real GUI) or L6 (user 点检). No DOM harness, screenshot or pixel measurement was produced — appearance is inferred from exported markup and static CSS. Per `docs/conventions/review-protocol.md`: 评审通过 ≠ 验收通过.

## Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | No internal result scrollbar | **pass** | `.agent-command-result` (`shell.css:1172-1185`) has `flex:0 0 auto`, no `max-height`/`overflow`/`overflow-y`/height cap/clamp; `overflow-wrap:anywhere` is a wrapping hint. The diff removes the only bounds (`max-height:160px`, `overflow:auto`); no media query re-adds them |
| 2 | Reply height natural | **pass** | `flex:0 0 auto` in a `display:flex; flex-direction:column` pane keeps content height; no `position:absolute/fixed/sticky`, no wrapper class in JS (pinned by `t0021` test :31-42) |
| 3 | Whole pane scroll container | **pass** | `.agent-detail-content{overflow:auto}` (:1113-1115) and `.content-pane{display:flex;height:100%;min-height:0;flex-direction:column;overflow:auto}` (:636-642) — same element, single vertical scroll container; no nested scroller |
| 4 | No clipping / overlap | **pass (source)** | Result stays in normal flex flow after the history bar and before the panels; no positioning/z-index on the band; `.main-content{overflow:hidden}` (:573-579) bounds the viewport only. Runtime `scrollHeight > clientHeight` and visual stacking require L5 (see §2) |
| 5 | Session-only result hidden on other tabs | **pass** | `node.hidden = !historyAllowed()` (:106), `resultBand.hidden = !isSessionDetail(kind)` (:235), `.agent-command-history-menu[hidden], .agent-command-result[hidden]{display:none}` (:1206). Unchanged from T-0017/D-214① |
| 6 | Markdown legible | **pass** | `.is-markdown` → sans / `--fs-sm` / `white-space:normal`, `p{margin:0 0 8px}`, `ul/ol{margin:4px 0 8px;padding-left:20px}` (:1186-1188); `renderMarkdownInto()` still applied (:120); plain results keep mono / `--fs-xs` / `line-height:1.5` / `pre-wrap` |
| 7 | Spacing still coherent | **pass** | Band `margin:8px 0 0; padding:8px`, 1px border, `--radius-sm`, `--color-bg-deep` all preserved (:1174-1184); 8px separation under the history bar as in the T-0017-approved layout |
| 8 | D-204 history bar / opaque dropdown / rounded button intact | **pass** | History bar session-only hide (:1682, JS :234) and D-205 portal unchanged; `--radius-md` rounded trigger (:1200) and opaque `--color-bg-raised` menu with `--radius-md` (:1205) unchanged — none appear in the diff |
| 9 | CSS 2060 lines | **pass** | Exactly **2060** lines (249 blank + 1811 nonblank), one below the 2061 ratchet; diff is net −1 (2 insertions / 3 deletions). Working-tree SHA-256 `e05a05f9…` matches the evidence |
| 10 | ADR-0025 stale bounded-scroll text | **non-blocking** | See §1 — T-0022 owns the sync; behavior does not contradict D-219 |

## 1. Explicit assessment — ADR-0025 stale bounded-scroll text (T-0022)

The ADR body still contains the D-210-era design recommendation to keep bounded scrolling (`docs/design/0025-agent-result-layer.md:64`: 「保留其有界滚动（`max-height` + `overflow:auto`…）」) and the matching acceptance item (`:107`: 「结果带保持有界滚动，不把输入区挤出视口」). These are superseded by D-219 (`todo/decisions.md:213`) at the decision level.

Handling is owned by **T-0022** (`evidence/AGENT-UI-ANNOTATIONS-001/t0022-adr0025-d219-sync.md`), not by this review: it appends a D-219 decision appendix (now present in the ADR at `:121-151`) that explicitly marks both stale clauses as 「被 D-219 明确推翻；仅作历史保留，不得作为实现或验收依据」, while leaving the body text verbatim for traceability. `docs/` is outside the visual-designer write scope; no doc edit was made or requested here.

**Ruling: does not block this visual/source review.** The sole condition in the brief — "unless behavior contradicts D-219" — is not met: the shipped CSS removes the result-internal `max-height`/`overflow`, sets the band to `flex:0 0 auto`, and leaves `.agent-detail-content`/`.content-pane` as the only scroll container. The stale wording is documentation history, not shipped behavior. L5/L6 must still confirm the runtime matches the source (§2); if a browser reveals that the pane does not scroll or the band is clipped, that would be a behavioral contradiction to escalate, not a reason to revert to the ADR's bounded box.

## 2. Explicit assessment — CSS 2060 lines / ratchet

`shell.css` is exactly **2060** physical lines at HEAD and in the working tree (verified by `@(git show HEAD:…)` and `Get-FileHash`; a prior `Measure-Object -Line` count of 1811 counts nonblank lines only). This is **−1** against the 2061 ratchet baseline recorded in T-0011 and the T-0021 evidence, satisfying L12「只许减不许增」. The diff is 2 insertions / 3 deletions: one reworded structural comment, `max-height:160px` → `flex:0 0 auto`, and removal of `overflow:auto`. No new design token. Accepted without change.

## 3. Other residuals / limits of this review

1. **Source / diff / CSS only — no DOM or pixel verification.** The central D-219 claim — long replies fully laid out with a single scrollbar on the pane — rests on CSS flex semantics (`flex:0 0 auto` + `overflow:auto` + `min-height:0`). It is a static inference, not a browser measurement. L5 must verify `scrollHeight > clientHeight` on the pane, that no inner scrollbar appears on the result, and that the band does not visually collide with the sticky-looking topbar/history bar while scrolling.
2. **L6 user 点检 is required** for the user's exact complaint: whole tab scrollable, reply spread directly on the page. Confirm tab switching (概览/文件) hides the result and switching back restores it; history-row switching and polling end-state keep one non-stale answer; commands with no result still show no band; the dropdown stays opaque and does not push layout.
3. **Pre-existing scope behavior unchanged** — D-214① session-only visibility still overrides ADR-0025's旧 cross-tab recommendation; the D-209/T-0011 N2 error-state identity residual (`.agent-session-error` without `data-command-id`) is not widened here. Neither is a T-0021 regression.
4. **Full gate still open.** This closes only the visual-designer portion. dev-reviewer / design-lead gates and 验收 L0–L6 remain outstanding; T-0021 is **not** marked complete and the annotation stays open. No earlier T-0017 approval is reused as a pass basis.
