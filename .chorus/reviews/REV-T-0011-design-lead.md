---
reviewer: "design-lead"
task: "T-0011"
review_task: "D-209 design compliance only: command-detail visible nodes emitted as flat siblings of form.lead-composer with the article/card wrapper removed; one-screen-one-command identity and readable hierarchy preserved; Markdown result + process timeline still coherent; D-204..D-208 carry-forward intact; explicit assessment of the bare error-div residual. D-206's article-wrapper form is superseded by D-209; prior approvals were NOT reused."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: not-in-scope
  regression: pass
blockers: []
non_blocking_notes:
  - "R1 bare error div — accept. On getCommands() failure the detail area becomes a single div.agent-session-error (data-testid=agent-session-error) inserted by replaceDetailNodes(), so it is a flat sibling of the composer, tagged data-agent-command-part, and is cleanly removed by the next successful refresh (no stale card residue). Old agent-command--error card state is deliberately gone: keeping a card would reintroduce exactly the wrapper D-209 removes. Failure text is explicit and setStatus('命令记录读取失败','error') still paints the composer status danger-red via [data-kind=error]. Watch item: the node itself inherits .agent-session-error's tertiary colour + --fs-xs (same as the empty state), so the failure reads visually quieter than the command content it replaces; that is a hierarchy trade-off, not a contradiction. If the user wants the error to stand out, change it via a new decision (e.g. danger colour on .agent-session-error), not a silent one-sided patch. L6 point-check."
  - "R2 no outer grouping signal after de-boxing — accept, intended. Removing the .agent-command border/background/max-height leaves the five nodes flush between .agent-session-state and form.lead-composer. Spacing rhythm survives (head margin-top:10px, text 6px, result 8px, process 10px, meta 6px), and result/process keep their own framed blocks, so the reading order head->text->result->process->meta is still legible; but the 'one command = one unit' gestalt is now carried only by spacing, not by a frame. This is the direct, requested consequence of D-209 ('article 包装本身取消'), not a defect. L6 point-check."
  - "R3 result/process inner frames retained — deliberate, not the rejected card. .agent-command-result still has border/radius/max-height:160px/overflow:auto and .is-markdown rules; .agent-command-process keeps its framed timeline. These are content-level blocks present before T-0011 and explicitly preserved by the evidence (line 28). Confirm at L6 that they do not read as 'still a card' to the user."
  - "N4 GUI-less verification (highest L6 risk). Five-node adjacency, section/composer sibling identity, absence of any wrapper, card de-styling, Markdown/process re-render after replacement, and the D-204..D-208 behaviours were verified from exported markup, source strings and CSS static pins — not from a rendered surface. L5 (real DSH GUI) and L6 (user point-check) remain the deciding gates."
  - "N5 design-gate sequencing. ADR-0024 §约束 requires design-lead AND visual-designer review before the new layout ships; this verdict closes only the design-lead half. Lead to obtain visual-designer sign-off on D-209. No brand token or visual asset changed in the diff."
  - "N6 supersession hygiene. D-206 achieved only article<->composer same-level; D-209 explicitly overrides the article wrapper itself. REV-T-0010 covered D-207/D-208 and did not pass on D-206's wrapper form; no earlier approve was used as a basis for this verdict. D-202/D-203 still bind where not overridden."
  - "N7 distinct pre-existing error node. mountAgentDetailContent() also appends a second div.agent-session-error ('工作区文件引用读取失败。') at content-pane level with the same data-testid via insertAdjacentHTML (current source line 263). This is outside section.agent-session and predates T-0011; it is not a D-209 regression, but a GUI/DOM test should not assume the testid is unique."
  - "N8 integrity + gate boundary. Working-tree SHA-256 matches the evidence table exactly (js de470980…, css 237415cf…) and physical line counts are 270/2061, matching the ratchet claim. Read-only diff 1fd1f16..HEAD for the two permitted product files was reviewed; neither product file is uncommitted in git status, and this verdict file is the only write. I did not independently re-run pnpm test/typecheck/build/check (dev-reviewer/Lead scope); the evidence records them as PASS."
reasons:
  - "Flat siblings, no wrapper: commandDetailNodes() emits exactly <header.agent-command-head><div.agent-command-text><div.agent-command-result?><div.agent-command-process?><div.agent-command-meta> with no <article>, .agent-command-shell or .agent-command-list; every node carries data-agent-command-part. emptyDetailMarkup() is likewise a single div.agent-session-empty. sessionMarkup(true) places the initial detail node directly before form.lead-composer and closes </section> immediately after </form>."
  - "Replacement cannot regrow a wrapper: replaceDetailNodes() removes all [data-agent-command-part] nodes in the element, parses the new fragment via <template>, and inserts each child with form.before(node) — so after every refresh and every archive-row switch the nodes remain direct siblings of the composer. The old single-element detail.outerHTML assignment is gone; the error path uses the same function."
  - "One-screen-one-command preserved: renderCommands() still resolves a single current = rows.find(selectedCommandId) ?? rows.at(-1) and renders only that command; history rows only set selectedCommandId and re-render. No stacking was introduced. data-testid=agent-command-detail + data-command-id stay on the single head node as the unique identity anchor."
  - "Readable hierarchy preserved: head (id/status/time, colour-coded status chips) -> text (primary, fs-sm, pre-wrap) -> result (framed, scrollable, monospace or .is-markdown) -> process (framed timeline) -> meta (actor/completion). Only the outer card frame was removed; per-node spacing and type scale survive."
  - "Markdown + process timeline coherent: renderCommands() still calls renderMarkdownInto(node, node.textContent) over [data-testid=agent-command-result] and renderCommandProcess(process, api, current.id) for [data-testid=agent-command-process] AFTER replaceDetailNodes(), so both renderers re-attach to the freshly inserted flat nodes on every refresh/switch. The matching CSS (.agent-command-result.is-markdown*, .command-process-*) is untouched."
  - "D-204..D-208 intact: history bar remains the immediate sibling after .agent-detail-tabs (detailHeaderMarkup unchanged); session-only scope kept via hidden + .agent-detail-history-bar[hidden]{display:none} + historyAllowed(); portal stays at document.body with position:fixed, z-index 40, getBoundingClientRect anchoring, click-outside/Escape close and no in-flow expansion; trigger keeps --radius-md rounded rectangle with no --outlined box; dropdown keeps opaque --color-bg-raised. None of these code paths appear in the diff."
  - "Decisions/evidence alignment: D-209 in todo/decisions.md (line 203) and the D-209 addendum in docs/design/0024-agent-session-detail.md (lines 97-101) match the user's original wording in evidence/AGENT-UI-ANNOTATIONS-001/t0011-command-inner-content-same-level.md and annotation-command-inner-content-same-level-d209.md. The annotation stays open; this verdict does not close it."
evidence_refs:
  - "docs/design/0024-agent-session-detail.md (D-204..D-209 addenda, lines 47-102)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0011-command-inner-content-same-level.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/annotation-command-inner-content-same-level-d209.md"
  - "todo/decisions.md (D-204..D-209, lines 198-203)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/shell.css"
  - "tests/unit/t0011-command-inner-content-same-level.test.ts"
  - "docs/conventions/review-protocol.md"
---

# REV-T-0011 — design-lead verdict (design compliance only)

> Scope: read-only review of the D-209 addendum in `docs/design/0024-agent-session-detail.md`, the two annotation evidence files, D-204..D-209 in `todo/decisions.md`, and the diff `1fd1f16..HEAD` for `src/desktop/renderer/shell/content/agent-detail-content.js` and `src/desktop/renderer/shell/shell.css`. **D-206's article-wrapper form is superseded by D-209; prior approvals were not reused.** No product code, task status, visual asset, or other agent's file was modified; this verdict file is the only write.
> Verdict: **approve** for design compliance. Zero design blockers against the four stated structural checks, the D-204..D-208 carry-forward, or the bare error-div residual. Eight non-blocking notes; **N4 is the mandatory GUI/user gate** and **N5** is the outstanding visual-designer half of the ADR design gate. This verdict does **not** close T-0011, resolve the annotation, or substitute for 验收 L5/L6.

## 1. User requirement + checklist — pass

| Check | Result | Decisive evidence |
|---|---|---|
| Detail content flat siblings of the composer | pass | `commandDetailNodes()` emits five adjacent nodes with no `<article>`/shell/list; initial `sessionMarkup(true)` has the detail node immediately before `<form class="lead-composer">` and closes `</section>` right after `</form>`; `replaceDetailNodes()` uses `<template>` + `form.before(node)` so every refresh/switch re-establishes direct siblinghood. |
| article/card wrapper removed | pass | No `<article>` in detail or session markup; `.agent-command { border/radius/background/max-height/overflow-y }` deleted, `margin-top:10px` moved to `.agent-command-head`. |
| One-screen-one-command + readable hierarchy | pass | Single `current` resolved per render, archive rows only switch identity; per-node spacing/type scale retained; head owns `data-testid=agent-command-detail` + `data-command-id`. |
| Markdown / process timeline coherent | pass | `renderMarkdownInto` and `renderCommandProcess` still run after node replacement on every refresh/switch; `.is-markdown` and `.command-process-*` CSS untouched. |
| D-204..D-208 carry-forward | pass | Bar placement, session-only `hidden` scope, portaled overlay with unchanged height, `--radius-md` non-boxed trigger and opaque `--color-bg-raised` menu all unchanged in the diff. |

## 2. Bare error-div residual — assessed, non-blocking

The command-read failure now inserts a single `div.agent-session-error` as a flat sibling of the composer via `replaceDetailNodes()`, which tags it `data-agent-command-part`; the next successful refresh removes it cleanly. The old `agent-command--error` card is deliberately gone — retaining it would reintroduce the wrapper D-209 removes. Failure text is explicit and the composer status still turns danger-red. **Accept**, with one L6 watch item: the node itself uses tertiary/`--fs-xs` styling (identical to the empty state), so the failure reads quieter than the command content it replaces. If the user wants the error emphasised, that is a new decision, not a silent patch.

## 3. Design blockers

None. The D-209 requirement is met at the markup/CSS level, the information hierarchy and process timeline survive de-boxing, and all still-binding D-204..D-208 constraints are intact.

## 4. Non-blocking notes (Lead to action before/at closure)

- **N4 — GUI-less verification (highest L6 risk).** Confirm on a real DSH page: five nodes visually level with the composer, no card frame, readable head/text/result/process/meta sequence, long result still scrolls, Markdown and process timeline actually render after a refresh/archive switch, dropdown still opaque and non-shifting, tab-scope dismissal still works, and the quiet error state reads clearly.
- **N5 — design gate sequencing.** ADR-0024 requires design-lead **and** visual-designer review; obtain visual-designer sign-off on D-209. No brand/visual-asset change in the diff.
- **N6 — supersession.** D-206's article-wrapper approval is superseded by D-209; D-202/D-203 still bind where not overridden.
- **N7 — duplicate testid is pre-existing.** A second `agent-session-error` (workspace-tree failure, source line 263) is appended at content-pane level with the same `data-testid`; not a D-209 regression, but DOM tests must not assume uniqueness.
- **N8 — integrity/gate boundary.** Hashes and line counts match evidence exactly (js `de470980…` / 270 lines, css `237415cf…` / 2061 lines); products clean in git status; this verdict is the only write. I did not re-run the build/test gates — those remain dev-reviewer/Lead scope.

## 5. Boundary of this verdict

Per `review-protocol.md` §6, this approves design compliance only and does not replace 验收 L0–L6 — especially 验收 L5 (real DSH GUI) and 验收 L6 (user point-check). D-209 is itself a correction of a repeated L6 rejection and is fundamentally visual/DOM-hierarchy, so the user's point-check is the deciding gate. T-0011 and the annotation (`我希望这个内部的内容改到和输入框同层`) stay open until Lead closes them. **Task not marked complete.**
