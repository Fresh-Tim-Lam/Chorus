---
reviewer: "design-lead"
task: "T-0018"
review_task: "D-216 design compliance only: hide the declared in/out edge block (div.detail-edges) in the Agent detail overview until a real data source with source / generatedAt / evidenceRef exists; hide rather than negate — keep buildAgentDetail's declared edge model and API intact, add no placeholder, no 'declared / illustrative / non-live' label, and no 'no relations' claim; overview stays coherent without the block; D-204..D-220 preserved; JS 268->267 and CSS 2059->1998 stay inside the L12 ratchets. No product, task-status, or other agent file modified by this review."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
  blockers: []
non_blocking_notes:
  - "N1 — GUI-less verification (highest L6 risk): all findings are from the read-only diff, current source, and static pins; no rendered DOM, CDP, or screenshot. Point-check on a real DSH page: overview shows only the six detail fields (id/role/layer/scope/status/source) with no edge block, no leftover empty area, and no placeholder text; 概览/会话/文件引用 tab switching still works; the session composer, pane-level result band, history bar, portaled opaque dropdown, hover detail and whole-pane scroll are unaffected; no visual reflow from removing the two-column edge grid."
  - "N2 — design-gate sequencing: ADR-0028 §约束 records that later semantic changes need a new ADR plus design-lead AND visual-designer review and user L6. This verdict is the design-lead half only. No new visual token, brand asset or icon is introduced, so no visual-design defect is present; Lead to decide whether a visual-designer sign-off is still required for this display-only removal and to obtain L6 point-check. Approval here does not close T-0018 or the D-212 annotation."
  - "N3 — evidence wording precision: t0018-hide-declared-edges.md line 31 calls the CSS deletion '六条规则' (six rules), but the diff removes eight selectors (the six named ones plus the descendant selectors .detail-edges h2 and .detail-edges ul). The reported -61 line delta and both hashes are correct; documentation precision only, no code impact."
  - "N4 — preserved data still carries dead class strings: edgeRows() still emits li.detail-edge / .detail-edge-type / .detail-edge-label / .detail-edge-other in the preserved declared model, while those CSS rules are deliberately gone. This is intentional (data preserved, styling dropped); a future real-source ADR must supply its own rendering and styles with provenance, and must not revive the illustrative edges by reverting the hide."
  - "N5 — integrity/scoping verified: base 3db9251 is exactly HEAD^; HEAD 88f12ca is the single T-0018 commit and carries Decision:/Why: (L10). The commit touches exactly the five declared files (evidence doc + README index + two product files + test), all inside the declared write scope. Working-tree hashes match the evidence table byte-for-byte: js 2fe2e43b…edf613d4 / 267 lines, css 419a7b92…ab85e8 / 1998 lines."
reasons:
  - "Display-only, no data deletion: the JS diff changes only `const { node, incoming, outgoing } = detail;` to `const { node } = detail;` and deletes the single `<div class=\"detail-edges\">…</div>` template line. edgeRows() (lines 17-23) and buildAgentDetail() (lines 24-37) are byte-identical to the base and still return incoming/outgoing declared edge rows; the DOM template no longer consumes them. Grep confirms no 入边/出边/无入边/无出边/无关系/没有关系/no relations string remains in the JS. This is a display decision, not a statement that the Agent has no relations."
  - "Overview remains coherent: the overview panel keeps `<div data-agent-detail-panel=\"overview\">` containing `<div class=\"detail-fields\" data-testid=\"agent-detail-fields\">` with all six fields (id/role/layer/scope/status/source) and balanced closing tags; .detail-fields has its own padding (12px 14px) and border-bottom, so the field grid is self-contained. No new wrapper, no empty placeholder container, no CSS-faked hierarchy. The removed .detail-edges rule carried flex:1 on a non-flex parent, so no layout dependency was left behind."
  - "No replacement placeholder and no misleading empty state: the diff adds no text at all. The only '无' survives inside edgeRows()'s non-rendered data string, not in the UI. The evidence doc discloses that a first-draft test over-broadly banned the composer's own placeholder= attribute and was narrowed to ban only 'no relations' claims and edge empty-states — the pin on the hide itself was not relaxed."
  - "Declared data preserved for a future source: buildAgentDetail()'s incoming/outgoing and architecture-catalog.js's ARCHITECTURE_SOURCE = 'declared' / ARCHITECTURE_SOURCE_NOTE = '示意，未接真实注册表' are unchanged and pinned by the new test. ADR-0028 §决策落地 requires that any later real source (team-architecture projection or protocol registry) bring source / generatedAt(or version) / evidenceRef and a new ADR. Both the evidence doc and commit message explicitly forbid using this commit to revive illustrative edges."
  - "D-204..D-220 preserved: all decisions D-204..D-220 are intact in todo/decisions.md (lines 198-214). In the reviewed files the carry-forward features are still present: session-only history bar and portaled opaque dropdown (D-204/205/207/208), flat no-wrapper command detail beside form.lead-composer (D-206/209), pane-level result band with no internal max-height/overflow scroll and .agent-detail-content as the sole overflow:auto scroll container (D-210/214/219), and the history-hover detail overlay import plus .agent-command-history-detail-* styles (D-220). The diff removes only edge markup and its dead CSS; no shared hook, token, or guard was touched."
  - "Line budget shrink is clean: JS 268->267 (-1; the whole edge block was one long template line and the destructure was edited in place) and CSS 2059->1998 (-61). Both are strictly below the ratified ceilings (268 / 2059), no rebaseline, fully reversible by revert. CSS is outside check-granularity's machine line gate but the T-0018 test pins <=2059 explicitly, so the shrink is tracked rather than unenforced."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0018-hide-declared-edges.md (implementation evidence, hashes, gates, residuals)"
  - "todo/decisions.md (D-216 at line 210; D-204..D-220 at lines 198-214)"
  - "docs/design/0028-agent-detail-edges-semantics.md (§决策落地：D-216, §当前事实, §边界, §任一真实语义所需的最小数据绑定, §约束)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/shell.css"
  - "tests/unit/t0018-detail-edges-hidden.test.ts"
  - ".chorus/reviews/REV-T-0017-design-lead.md (prior review format / carry-forward convention)"
  - "docs/conventions/review-protocol.md"
---

# REV-T-0018 — design-lead verdict (design compliance only)

> Scope: read-only review of `evidence/AGENT-UI-ANNOTATIONS-001/t0018-hide-declared-edges.md`, D-216 in `todo/decisions.md`, ADR-0028 (`docs/design/0028-agent-detail-edges-semantics.md`), and the diff `3db9251..HEAD` for `src/desktop/renderer/shell/content/agent-detail-content.js` and `src/desktop/renderer/shell/shell.css` (plus full current source and the new test for context). `3db9251` is exactly `HEAD^`; the range is the single T-0018 commit `88f12ca`. **No prior approval was reused; no product code, task status, visual asset, or other agent's file was modified — this verdict file is the only write.**
> Verdict: **approve** for design compliance. Zero design blockers. Five non-blocking notes — **N1 (real GUI / L6 point-check) and N2 (visual-designer half of the design gate) are the outstanding gates**. This verdict does **not** close T-0018, resolve the D-212 annotation, or substitute for 验收 L5/L6.

## 1. User ruling + checklist — pass

| Check | Result | Decisive evidence |
|---|---|---|
| Removal is display-only | pass | Diff edits one destructure line and deletes one `div.detail-edges` template line; `edgeRows()` and `buildAgentDetail()` unchanged and still return `incoming`/`outgoing`; no "no relations" string anywhere in the JS. |
| Overview coherent without edge block | pass | `data-agent-detail-panel="overview"` → `div.detail-fields` with six fields, balanced tags; `.detail-fields` owns its padding and bottom border; no new wrapper or empty container. |
| No replacement placeholder / misleading text | pass | Zero added text in the diff; only "无" is in non-rendered `edgeRows()` data; test pins absence of 无关系 / 没有关系 / 无入边 / 无出边 / no relations and of both edge testids. |
| Declared data preserved for future real-source ADR | pass | `buildAgentDetail()` model, `edgeRows()`, catalog `ARCHITECTURE_SOURCE`/`ARCHITECTURE_SOURCE_NOTE` unchanged; ADR-0028 §决策落地 requires new ADR + `source`/`generatedAt`/`evidenceRef`; commit/evidence forbid revival via revert. |
| D-204..D-220 preserved | pass | All 17 decisions intact in `todo/decisions.md`; history bar, portaled opaque dropdown, flat detail, pane-level band with natural flow + whole-pane scroll, and hover-detail overlay still present; diff touches only edge markup/CSS. |
| Line budget JS 268→267 / CSS 2059→1998 | pass | -1 / -61, both strictly under the ratified 268 / 2059 ceilings; no rebaseline; hashes and physical line counts match the evidence table exactly. |

## 2. Line-budget assessment

| File | Base → HEAD | Ceiling | Assessment |
|---|---|---|---|
| `agent-detail-content.js` | 268 → 267 (−1) | 268 (ratified) | Clean ratchet shrink. Edge block was a single long template line; destructure was edited in place, so no growth path. |
| `shell.css` | 2059 → 1998 (−61) | 2059 (ratified) | Significant headroom gain. Eight dead selectors removed (including two descendant selectors — see N3). Pinned by the T-0018 test even though CSS has no machine gate. |

Both files only shrink, so revert is a complete rollback — consistent with D-216's reversible, hide-not-delete intent.

## 3. Design blockers

None. Every D-216 criterion and the carry-forward checks are satisfied at the DOM/markup/CSS level.

## 4. Non-blocking notes (Lead to action before/at closure)

- **N1 — GUI-less verification (highest L6 risk).** Confirm the six-field overview, absence of the edge block/gap/placeholder, tab switching, and unaffected session/result/history/hover/scroll behavior on a real DSH page; static markup/CSS pins cannot prove rendered layout or reflow.
- **N2 — design-gate sequencing.** ADR-0028 §约束 names design-lead **and** visual-designer review plus L6 for later semantic changes; this verdict is design-lead only and no visual token changed. Lead to decide on visual-designer sign-off and obtain the user point-check.
- **N3 — evidence wording.** "六条规则" in the evidence doc undercounts by two descendant selectors; −61 lines and the hashes are correct.
- **N4 — dead class strings in preserved data.** `edgeRows()` still emits `detail-edge*` markup strings; intentional, but a future real-source ADR must add its own styles and must not restore illustrative edges by reverting the hide.
- **N5 — integrity.** Base `3db9251` = `HEAD^`; single commit `88f12ca` with `Decision:`/`Why:`; five-file write scope; `2fe2e43b…edf613d4` / 267 and `419a7b92…ab85e8` / 1998 match evidence byte-for-byte.

## 5. Boundary of this verdict

Per `review-protocol.md` §6, this approves design compliance only and does not replace 验收 L0–L6 — especially 验收 L5 (real DSH GUI) and 验收 L6 (user point-check). Because D-216 is itself a user ruling about how declared illustration must not read as real data, the user's point-check remains the deciding gate. **T-0018 was not marked complete by this review; the D-212 annotation stays open until Lead closes it after the remaining reviews and L5/L6.**
