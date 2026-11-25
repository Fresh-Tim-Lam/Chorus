---
reviewer: "design-lead"
task: "T-0021"
review_task: "D-219 design compliance (retry after first review agent failed without a closing message). User原话: '整个页签可以上下滚动，agent的回复直接铺开在页面'. Verify: no internal result scroll; reply flows naturally in pane; whole tab/pane is the sole vertical scroll container; pane-level placement / session-only scope / data-command-id / Markdown / history-switch & polling sync / one-screen-one-command all preserved; D-204..D-209 intact; CSS within 2061-line ratchet (actual 2060). ADR-0025 now carries the now-synced append-only D-219 appendix (T-0022) — confirm alignment, non-blocking."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
  no_internal_result_scroll: pass
  reply_natural_flow: pass
  whole_pane_scroll_container: pass
  pane_placement_and_session_scope: pass
  preserved_invariants: pass
  d204_d209_intact: pass
  css_2060_lines_within_ratchet: pass
  adr0025_alignment: pass
blockers: []
non_blocking_notes:
  - "N1 — L5 real-GUI / L6 user point-check still required. All findings are source/diff/CSS-level static inference, not a rendered DOM or pixel measurement. The central D-219 claim (long reply fully laid out, one scrollbar on the pane, none on the result) rests on flex semantics (flex:0 0 auto + overflow:auto + min-height:0) and is NOT browser-measured. Confirm on a real DSH page: scrollHeight>clientHeight on the pane, no inner scrollbar on the band, Markdown renders, tab switch hides/restores the band, history switch & polling keep one non-stale answer, no-result commands show no band, dropdown stays opaque and does not shift layout."
  - "N2 — design-gate sequencing: ADR-0025 requires design-lead AND visual-designer review. This verdict closes only the design-lead half; visual-designer already filed REV-T-0021-visual-designer.md (approve). No brand asset or visual token change is present in the diff; no new design token introduced."
  - "N3 — gate evidence, not independently re-run here: t0021-whole-pane-scroll.md records 亲跑 outputs (vitest 6/29, pnpm test 957, typecheck, build, check, git diff --check on the 7 task files all PASS). As design-lead I re-verified only read-only integrity (diff, hashes, line counts, git status); independent gate re-run / R1 门禁亲跑 remains dev-reviewer + Lead territory."
  - "N4 — error-state identity hook (carried over, not introduced): on /api/commands failure .agent-session-error lacks data-command-id (pre-existing D-209/T-0011 N2). T-0021 does not widen scope; band is cleared via replaceResultNode(''). Not a T-0021 defect."
  - "N5 — reviewed HEAD is 9ded26d (three docs/evidence/task commits beyond the visual-designer's 43cb528: 2d8b727 ADR sync, 840cee9 evidence index, 9ded26d task close). None touch product code; the product change remains abe04da and the two-file diff is identical to what the evidence/visual-designer reviewed."
reasons:
  - "D-219 core satisfied at source level: git diff 61799ff..HEAD for the two product files is 5 lines (2 insertions / 3 deletions), shell.css only — one reworded structural comment (adds D-219 note), max-height:160px -> flex:0 0 auto, and removal of overflow:auto. agent-detail-content.js has a zero-line diff. This is the exact minimal, reversible CSS change D-219 calls for; roll-back = revert abe04da."
  - "No internal result scroll: .agent-command-result (shell.css:1172-1185) declares flex:0 0 auto, margin 8px 0 0, padding 8px, border, --color-bg-deep, mono/--fs-xs/1.5/pre-wrap; no max-height, overflow, overflow-y, height cap, text-overflow or line-clamp. overflow-wrap:anywhere is a wrapping hint only; .is-markdown overrides (:1186-1188) are render-state, not scroll bounds. The class occurs with no media query re-adding a bound. Pin: t0021 test :18-29."
  - "Natural reply flow / whole-pane scroll: the band sits in normal flex flow after the history bar and before the panels, with no position:absolute/fixed/sticky and no wrapper (t0021 test :31-42). The single vertical scroll container is the Agent detail pane — .agent-detail-content{overflow:auto} (:1113-1115) and .content-pane{display:flex;height:100%;min-height:0;flex-direction:column;overflow:auto} (:636-642) are the same element. .main-content{overflow:hidden} (:573-579) only bounds the viewport. No nested scroller introduced."
  - "Pane-level placement + session-only scope preserved: replaceResultNode() anchors on historyBar (itself a direct pane child) with anchor.after(node) (JS :106); commandResultMarkup() emits one bare div.agent-command-result with data-testid/data-agent-command-part/data-command-id (:57). Hidden guards unchanged: node.hidden = !historyAllowed() (:106), resultBand.hidden = !isSessionDetail(kind) (:235), CSS .agent-command-history-menu[hidden],.agent-command-result[hidden]{display:none} (:1206). D-214① / D-204 session-only visibility intact."
  - "data-command-id / one-screen-one-command / history & polling sync preserved: a single current command feeds both commandDetailMarkup(current) and commandResultMarkup(current) (:111,118-119) sharing data-command-id (:54,:57); selectArchive -> renderCommands (:160) and polling refresh -> renderCommands (:130) both rebuild detail, result and Markdown in the same cycle (:118-120). No stale answer; error path clears the band (:138). No-result command emits no band (:57,70)."
  - "Markdown preserved: renderMarkdownInto(node,node.textContent) still applied across result nodes (:120); .is-markdown switches to sans/--fs-sm/white-space:normal with p/ul/ol spacing (:1186-1188), never used as a structural hook. No scrollTop/wrapper class in JS (grep clean; only 'wrapper' hit is a comment)."
  - "D-204..D-209 intact: none of their rules appear in the diff. D-204 history bar session-only hide (CSS :1682, JS :234); D-205 portaled fixed overlay with getBoundingClientRect anchoring and outside/Escape close (:94-97,116,161-176; CSS :1205 position:fixed); D-207 rounded --radius-md trigger (CSS :1200); D-208 opaque --color-bg-raised menu (CSS :1205); D-206/D-209 flat no-wrapper detail (:51-54,104). No new data source."
  - "CSS line ratchet: shell.css is exactly 2060 physical lines (Get-Content) / 1811 nonblank, one below the 2061 T-0011 baseline and the t0021 pin (<=2061), satisfying L12 '只许减不许增'. Working-tree SHA-256 e05a05f9… and agent-detail-content.js 10bfd47b… match the evidence table exactly; both files clean in git status."
  - "ADR-0025 now aligned (non-blocking): the now-synced appendix at docs/design/0025-agent-result-layer.md:121-151 registers D-219, explicitly marks the body's '保留有界滚动' wording (:64) and acceptance item (:107) as 被 D-219 明确推翻/仅作历史保留, and states the new pane-scroll/natural-flow criteria. Shipped CSS/JS behavior matches the appendix, so the historical body text does not block. L5/L6 still required; supersession is documentation hygiene owned by T-0022/todo-curator."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0021-whole-pane-scroll.md (:4,12-16,24-38,53-69,71-73)"
  - "todo/decisions.md (:198-204 D-204..D-210, :208 D-214, :213 D-219)"
  - "docs/design/0025-agent-result-layer.md (:25-64,100-117,121-151 appendix D-219)"
  - "src/desktop/renderer/shell/shell.css (:573-579,636-642,1113-1118,1172-1208,1671-1690)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js (:51-57,87-120,138,160,203-248)"
  - "tests/unit/t0021-whole-pane-scroll.test.ts (:17-91)"
  - "read-only `git diff 61799ff..HEAD` for shell.css and agent-detail-content.js; reviewed HEAD = 9ded26d; product change = abe04da"
  - "docs/conventions/review-protocol.md; REV-T-0017-design-lead.md and REV-T-0021-visual-designer.md (baseline/peer rulings)"
---

# REV-T-0021 — design-lead verdict (design compliance only)

> Scope: read-only review of `evidence/AGENT-UI-ANNOTATIONS-001/t0021-whole-pane-scroll.md`, `docs/design/0025-agent-result-layer.md` (with the now-synced D-219 appendix), `todo/decisions.md` D-204..D-210/D-214/D-219, and the read-only `git diff 61799ff..HEAD` for `src/desktop/renderer/shell/shell.css` and `src/desktop/renderer/shell/content/agent-detail-content.js` (plus current source and the focused test). **Nothing was modified** except this verdict file — no product JS/CSS, test, annotation, design doc, task status or other agent's file was touched.
> Verdict: **approve** for design compliance with D-219 at source/CSS/markup level. Zero design blockers. This does **not** mark T-0021 complete, does **not** close the annotation, and does **not** substitute 验收 L5 (real GUI) / L6 (user 点检) or the R1 gate re-run. Per `docs/conventions/review-protocol.md`: 评审通过 ≠ 验收通过.

## 1. Requested checks — pass

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | No internal result scroll | pass | `.agent-command-result` (shell.css:1172-1185) has `flex:0 0 auto`, no `max-height`/`overflow`/`overflow-y`/height cap/clamp/truncation. Diff removes the only two bounds. |
| 2 | Reply flows naturally in pane | pass | Band in normal flex flow after history bar, before panels; no `position:absolute/fixed/sticky`, no wrapper; `white-space:pre-wrap` + `.is-markdown` render-state overrides retained. |
| 3 | Whole tab/pane scrolls (sole container) | pass | `.agent-detail-content{overflow:auto}` (:1113) and `.content-pane{display:flex;height:100%;min-height:0;flex-direction:column;overflow:auto}` (:636) — same element; no nested scroller. `.main-content` only clips viewport. |
| 4 | Pane-level placement / no wrapper | pass | `replaceResultNode()` anchors `historyBar.after(node)` (:106); bare `div.agent-command-result` (:57); unchanged from T-0017. |
| 5 | Session-only scope preserved (D-214①/D-204) | pass | `node.hidden = !historyAllowed()` (:106), `resultBand.hidden = !isSessionDetail(kind)` (:235), `[hidden]{display:none}` (:1206, :1682). |
| 6 | data-command-id / one-screen-one-command | pass | Same `current` command drives detail + result with shared id (:54,:57,:111,:118-119); no-result removes band; error path clears it. |
| 7 | Markdown + history/polling sync | pass | `renderMarkdownInto()` over every result node (:120); archive switch and polling route through `renderCommands()` rebuilding detail→result→Markdown same cycle (:118-120). |
| 8 | D-204..D-209 intact | pass | None of their rules in the diff; history bar, portaled opaque dropdown, rounded button, flat no-wrapper detail all unchanged. |
| 9 | CSS within ratchet | pass | Exactly 2060 physical lines (≤2061), net −1; SHA-256 `e05a05f9…` matches evidence; no new token. |
| 10 | ADR-0025 now-synced D-219 appendix | pass (non-blocking) | Appendix :121-151 supersedes the stale bounded-scroll clauses; shipped behavior matches it. |

## 2. Integrity / exactness

- Read-only diff `61799ff..HEAD` for the two product files: **5 lines, 2+/3−, shell.css only**; `agent-detail-content.js` zero-line diff. Reviewed HEAD `9ded26d`; product change `abe04da` (the three later commits are docs/evidence/task only).
- Working-tree hashes match the evidence table byte-for-byte: shell.css `e05a05f9…` (2060 lines), agent-detail-content.js `10bfd47b…` (269 lines); both clean in `git status`.
- The change is the minimal reversible CSS edit D-219 demands; no domain/doc/test-status file was touched by this review.

## 3. Design blockers

None. All D-219 criteria and the carry-forward checks are satisfied at the DOM/markup/CSS level.

## 4. Non-blocking notes (Lead to action before/at closure)

- **N1 — L5/L6 mandatory.** The whole-tab-scroll / natural-reply claim is a CSS-semantic inference, not a browser measurement. Real GUI point-check of every item in N1 (frontmatter) is the deciding gate for the user's exact complaint.
- **N2 — design-gate sequencing.** This closes only the design-lead half; visual-designer approval is already on file.
- **N3 — gate evidence, not re-run here.** Evidence records all gates PASS; independent gate re-run / 门禁亲跑 belongs to dev-reviewer + Lead.
- **N4 — error-state identity residual** (`.agent-session-error` without `data-command-id`) carried over, not introduced.
- **N5 — reviewed HEAD** is `9ded26d`; the extra commits vs the visual-designer review are non-product, so the diff verdict is unchanged.

## 5. Boundary of this verdict

Per `review-protocol.md` §6, this approves design compliance only and does not replace 验收 L0–L6 — especially L5 (real DSH GUI) and L6 (user point-check). D-219 is itself a correction of repeated L6 rejections and the requirement is DOM/interaction behavior, so the user's point-check is the deciding gate. **T-0021 is not marked complete by this review; the annotation stays open until Lead closes it after all reviews and L5/L6.**
