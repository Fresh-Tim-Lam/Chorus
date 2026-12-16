---
reviewer: "design-lead"
task: "T-0017"
review_task: "D-210 + D-214 design compliance only: the result band is lifted one level to become a direct child of the Agent detail content pane (not section.agent-session), with no new wrapper/slot and no CSS-faked hierarchy; order tabs -> history bar -> result band -> content panels; band visible on the Session tab only; removed outright when the command has no result. Carry-forward: head/text/process/meta/composer stay in section.agent-session, Markdown via renderMarkdownInto() + bounded scroll, one-screen-one-command, D-204..D-209 preserved. Prior approvals are superseded where D-210/D-214 conflict and were NOT reused."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
blockers: []
non_blocking_notes:
  - "N1 — CSS +3 lines (2061 -> 2064): 1 line extending the existing structure comment (D-210/D-214 pane-child note) + 2 lines adding `.agent-command-result[hidden] { display: none; }` with its own comment. CSS is outside check-granularity's machine line gate, but this is above the T-0011 2061 ratchet baseline. Non-blocking; if the project later extends the L12 ratchet to CSS, fold the D-214 comment into the existing two-line comment (net +1) and drop the standalone rule comment (net +0 for the rule). No visual token changed; no new design token introduced."
  - "N2 — error-state disclosure (carried over, not introduced): on `/api/commands` failure `replaceDetailNodes()` inserts a `.agent-session-error` node without `data-command-id` (pre-existing D-209/T-0011 N2 observation). T-0017 adds `replaceResultNode('')` in the same catch path, so a stale answer is cleared and the failure is disclosed by status text + error node; there is no command object to bind an id to on a failed read. Low risk, unchanged scope. If identity on error nodes is ever required, that is a separate decision, not a T-0017 defect."
  - "N3 — GUI-less verification (mandatory L5/L6 gate): all structural findings come from the read-only diff, exported markup and static pins, not a rendered DOM or screenshot. Point-check on a real DSH page: band is a direct child of `section.content-pane.agent-detail-content`, sits immediately after the history bar and before overview/session/files; hidden on 概览/文件引用 and restored on 会话; long result still scrolls inside its own max-height; Markdown still renders; archive switching and polling-to-terminal stay in sync; no-result commands show no band; the portaled opaque dropdown is unchanged and does not shift the band."
  - "N4 — design-gate sequencing: ADR-0025 §约束 requires design-lead AND visual-designer review. This verdict closes only the design-lead half; Lead to obtain visual-designer sign-off. No brand asset or visual token change is present in the diff."
  - "N5 — deliberate supersession, not a deviation: ADR-0025 recommended a cross-tab-persistent band and allowed an explicit empty state. D-214①③ overrode both with session-only visibility and outright removal; the implementation follows D-214. D-209/T-0011's 'result stays in section.agent-session' is likewise explicitly superseded by D-210. No prior approve was used as a basis for this verdict."
  - "N6 — integrity/scope: working-tree SHA-256 matches the evidence table exactly (js `10bfd47b…`, css `42e3ec88…`); physical files are 269/2064 lines as declared. Baseline `b41ab1c`, implementation `72f76c4`, reviewed HEAD `033797a` (evidence-only commit after implementation). The read-only diff for the two permitted product files contains only the intended changes; no other file was modified by this review."
reasons:
  - "Pane-level direct child, no wrapper: `replaceResultNode()` anchors on `historyBar` (`let anchor = historyBar; anchor.after(node); anchor = node;`). `historyBar` is emitted by `detailHeaderMarkup()` as a direct child of `element` (`.agent-detail-content[data-testid=agent-detail]`), so `after()` makes the result a sibling of the history bar under the pane root. `commandResultMarkup()` emits one bare `<div class=\"agent-command-result\" data-testid=\"agent-command-result\" data-agent-command-part data-command-id=\"…\">`; no article/shell/list/slot is created. The `[data-agent-command-part]` cleanup sweep was narrowed from `element` to `session`, so the pane-level band is not swept or re-parented — the key structural separation the ADR requires."
  - "Order (D-214②): pane template children are tabs -> history bar -> overview -> session -> files; inserting after the history bar yields tabs -> history -> result -> panels. Runtime sequence in `renderCommands()` is `replaceDetailNodes` -> `replaceResultNode` -> `renderMarkdownInto`, and both history-row switching (`selectArchive`) and polling funnel through `renderCommands()`, so result and head are rebuilt in the same cycle."
  - "Tab scope (D-214①, aligned with D-204): insertion sets `node.hidden = !historyAllowed()` where `historyAllowed = () => isSessionDetail(activeDetail())`, and `setDetail()` sets `resultBand.hidden = !isSessionDetail(kind)`; CSS adds `.agent-command-result[hidden] { display: none; }` as an explicit fallback. Same guard and same hook as the D-204 history bar — no new scope logic, no panel-level duplication."
  - "Session section intact: `commandDetailNodes()` no longer emits `agent-command-result`; head/text/process/meta are still emitted flat and inserted by `replaceDetailNodes()` immediately before `form.lead-composer` inside `section.agent-session`. `sessionMarkup()` still owns the composer. Result is the only node that moved."
  - "Markdown + bounded scroll coherent: `renderMarkdownInto(node, node.textContent)` now scans `[data-testid=agent-command-result]` across the whole pane, so it reaches the lifted band; `.is-markdown` remains a render-state class (never a structural selector), with its white-space/font overrides intact, while the base `.agent-command-result` rule keeps `max-height: 160px` and `overflow: auto` so long answers scroll inside the band rather than pushing the composer out of view. The pane root remains the `overflow:auto` scroll container."
  - "One-screen-one-command and D-204..D-209 preserved: a single `current` command feeds both `commandDetailMarkup(current)` and `commandResultMarkup(current)`, and both carry the same `data-command-id`, so no stale answer survives archive switch or polling. Error path clears the band first (`replaceResultNode('')`). D-204 session-only bar, D-205 body-level portaled overlay with `getBoundingClientRect()` anchoring and outside/Escape close, D-207 rounded button styling, D-208 opaque `--color-bg-raised` dropdown, and D-206/D-209 flat no-wrapper detail are all untouched in the diff; no new data source or design token."
  - "No-result removal (D-214③): `commandResultMarkup()` returns '' for a command without `result.result/error`, and for null/undefined; `replaceResultNode('')` removes any prior band and returns before insertion. No '暂无结果' text is emitted — no fabricated answer or empty-state band."
evidence_refs:
  - "docs/design/0025-agent-result-layer.md (ADR target DOM, §设计取舍/约束/验收清单/开放问题)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0017-result-band-pane-level.md (D-210/D-214 rulings, hashes, gate results, residuals)"
  - "todo/decisions.md (D-204..D-209 at lines 198-203; D-210 line 204; D-214 line 208)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/shell.css"
  - "tests/unit/t0017-result-band-pane-level.test.ts"
  - "tests/unit/t0011-command-inner-content-same-level.test.ts"
  - "docs/conventions/review-protocol.md"
---

# REV-T-0017 — design-lead verdict (design compliance only)

> Scope: read-only review of `docs/design/0025-agent-result-layer.md`, `evidence/AGENT-UI-ANNOTATIONS-001/t0017-result-band-pane-level.md`, D-204..D-214 in `todo/decisions.md`, and the diff `b41ab1c..HEAD` for `src/desktop/renderer/shell/content/agent-detail-content.js` and `src/desktop/renderer/shell/shell.css` (plus the full current source for context). **D-210/D-214 supersede the conflicting parts of D-209 and ADR-0025's open-question recommendations; no prior approve was reused.** No product code, task status, visual asset, or other agent's file was modified; this verdict file is the only write.
> Verdict: **approve** for design compliance. Zero design blockers. Six non-blocking notes — **N3 (real GUI / user point-check) and N4 (visual-designer half of the ADR design gate) are the outstanding gates**. This verdict does **not** close T-0017, resolve the annotation, or substitute for 验收 L5/L6.

## 1. User rulings + checklist — pass

| Check | Result | Decisive evidence |
|---|---|---|
| Result = pane-level direct child, no wrapper | pass | `replaceResultNode()` uses `historyBar` (itself a direct pane child) as anchor with `anchor.after(node)`; `commandResultMarkup()` emits one bare `div.agent-command-result` with `data-testid`/`data-agent-command-part`/`data-command-id`; `[data-agent-command-part]` cleanup narrowed from `element` to `session`; no wrapper/slot, no CSS-faked hierarchy. |
| Order tabs → history → result → panels (D-214②) | pass | Pane template keeps tabs → history bar → overview/session/files; `after(historyBar)` puts the band between history and panels. `renderCommands()` order `replaceDetailNodes` → `replaceResultNode` → `renderMarkdownInto`; archive switch and polling both route through it. |
| Session-tab-only scope (D-214①, D-204) | pass | `node.hidden = !historyAllowed()` at insertion; `setDetail()` sets `resultBand.hidden = !isSessionDetail(kind)`; CSS `.agent-command-result[hidden]{display:none}`. Same guard as the D-204 history bar. |
| head/text/process/meta + composer stay in `section.agent-session` | pass | `commandDetailNodes()` drops the result node; `replaceDetailNodes()` still inserts flat nodes before `form.lead-composer` inside `section`; `sessionMarkup()` still owns the composer. Result is the only node that moved. |
| Markdown + bounded scroll coherent (D-194) | pass | `renderMarkdownInto()` scans result nodes across the pane; `.is-markdown` render-state overrides retained; base `.agent-command-result` keeps `max-height:160px` + `overflow:auto`; pane root stays the `overflow:auto` scroll container. `.is-markdown` is never used as a structural hook. |
| One-screen-one-command + D-204..D-209 preserved | pass | Both detail and result derive from the same `current` command and share `data-command-id`; error path calls `replaceResultNode('')`. D-204/205/207/208 markup/CSS and D-206/209 flat no-wrapper detail untouched; no new data source or token. |
| No result → no band (D-214③) | pass | `commandResultMarkup()` returns `''` for no-result/null/undefined; `replaceResultNode('')` removes before deciding; no empty-state text emitted. |

## 2. Disclosed residuals — assessed, non-blocking

| Residual | Assessment | Why acceptable / what to watch |
|---|---|---|
| CSS +3 lines (2061 → 2064) | **Accept** | One comment line + a two-line `[hidden]` rule/comment; visual tokens unchanged and CSS has no machine line gate. Still above the T-0011 ratchet baseline — see N1 for the fold-down option if the ratchet is extended to CSS. |
| Error node lacks `data-command-id` | **Accept** | Pre-existing D-209/T-0011 N2; on a failed read there is no command object to bind. T-0017 clears the band and discloses via status + error node, so no stale answer leaks. See N2. |

Neither residual contradicts D-210/D-214 as written; both are hygiene items, not structural defects.

## 3. Design blockers

None. All D-210/D-214 criteria and the carry-forward checks are satisfied at the DOM/markup/CSS level.

## 4. Non-blocking notes (Lead to action before/at closure)

- **N1 — CSS +3 lines.** 2061 → 2064 (structure-comment extension + `.agent-command-result[hidden]` rule and comment). Non-blocking; fold-down recipe in frontmatter if CSS ratchet becomes enforced.
- **N2 — Error-state disclosure.** `.agent-session-error` without `data-command-id` is carried over from D-209/T-0011 N2; band is cleared on failure. Non-blocking.
- **N3 — GUI-less verification (highest L6 risk).** Confirm on a real DSH page every item listed in the frontmatter; static markup/CSS pins cannot prove `parentElement` identity or overlap/clipping behavior.
- **N4 — design-gate sequencing.** ADR-0025 requires design-lead **and** visual-designer review; obtain visual-designer sign-off.
- **N5 — supersession hygiene.** D-214①③ override ADR-0025's cross-tab recommendation and empty-state option; D-210 overrides D-209's result placement. This verdict stands on D-210/D-214 and the `b41ab1c..HEAD` diff alone.
- **N6 — integrity.** Hashes match evidence exactly (`10bfd47b…` / `42e3ec88…`); 269/2064 lines; reviewed HEAD `033797a` after implementation `72f76c4`; diff limited to the two permitted product files.

## 5. Boundary of this verdict

Per `review-protocol.md` §6, this approves design compliance only and does not replace 验收 L0–L6 — especially 验收 L5 (real DSH GUI) and 验收 L6 (user point-check). Because D-210/D-214 are themselves corrections of repeated L6 rejections and the requirements are DOM/interaction behavior, the user's point-check is the deciding gate. **T-0017 was not marked complete by this review; the annotation stays open until Lead closes it after all three reviews and L5/L6.**
