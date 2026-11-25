---
reviewer: "design-lead"
task: "T-0023"
review_task: "D-220 design compliance only: history dropdown rows show a read-only floating detail popover on hover/focus. Detail is strictly limited to the 8 evidence-only CommandRecord/CommandResult fields mapped in the T-0023 evidence; absent data renders as 未记录; no fabricated internal state; popover is non-interactive and does not select a command or touch the composer; placement/visibility coherent with the portaled opaque history dropdown; internal class design delegated to the implementer. Carry-forward: D-204..D-219 preserved. JS 300-line cap and deliberately excluded real-but-unrequested fields are non-blocking notes, not defects."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
  blockers: []
non_blocking_notes:
  - "N1 — JS at the L12 ceiling: agent-detail-content.js is exactly 300/300 lines (SHA matches evidence `108579f…`). No headroom for any further same-file addition; a follow-up must first split/compress (e.g. move the pure 8-field mapping helpers into a sibling module) rather than append. Non-blocking for D-220 as written."
  - "N2 — Excluded real-but-unrequested fields: finishReason / route / sessionId / attempt / slowReview* / resumed* / truncated exist in the merged /api/commands object but are outside D-220's authorized list and are deliberately not shown. This is an honest whitelist decision, not data loss; expanding it requires a new decision plus a re-registered field mapping. Non-blocking."
  - "N3 — GUI-less verification (highest residual risk): all findings come from the read-only diff, exported markup, source text and CSS rules; the 16 pinned tests are source-string consistency guards, not DOM/runtime proofs. L5 real-GUI point-check and L6 user point-check remain mandatory: instant show on hover/focus; immediate hide on leave / menu close / Escape / tab switch / re-render; right-first + left-fallback + viewport clamp in narrow/multi-screen windows; no occlusion of or click interception on menu rows; 120-char truncation with explicit …; result-less commands showing 未记录 rather than an exception."
  - "N4 — design-gate sequencing: this verdict closes only the design-lead half; visual-designer sign-off is still required. No brand asset or new visual token is introduced — the popover reuses the existing opaque `--color-bg-raised` token and existing border/radius/shadow/font tokens."
  - "N5 — Toggle-close relies on hover-out (low risk): `onHistoryClick` toggles the menu closed without calling `closeHistory()`/`hideDetail()` directly. In practice `mouseout`/`focusout` from the hovered row hides the popover before the click, so no orphan is expected; L5 should confirm. If an orphaned popover does appear, add `hideDetail()` to that branch — which first needs the line budget from N1."
reasons:
  - "8-field evidence-only set is sufficient and honest: `historyDetailFields()` returns exactly the fixed ordered whitelist id / status / 时间 / actor / 命令摘要 / 结果摘要 / 错误类别 / 耗时, each sourced from the merged CommandRecord/CommandResult registered in the evidence before implementation. This covers identity, outcome, time, actor, command text, result text, error class and duration — a coherent 'detailed information' set for the D-220 mandate without reaching into any non-contract source. The implementer's delegated class design (pure mapping helpers + a single reusable portal node) is additive and does not change the data contract."
  - "Absent data is uniformly 未记录: `NOT_RECORDED = '未记录'`; `recorded()` maps undefined/null/'' only; `summary()` inherits it; `时间` normalizes `formatTime()`'s '—' back to 未记录; `耗时` requires `typeof === 'number'` (so 0 legitimately renders '0 ms'); `错误类别` reads only when `error` is an object. No '—', 'unknown', empty string or synthesized 'pending' is used as an absence marker. `status` uses `result?.status ?? command?.status` and deliberately does not reuse `statusOf()`'s 'pending' default."
  - "Popover is read-only and non-interactive: `historyDetailMarkup()` emits one bare `div[role=tooltip]` with 8 field rows — no button/input/textarea/contenteditable, no `data-archive-command`, no inline handlers; all label/value/id text is `escapeHtml`-ed. CSS sets `pointer-events: none`, so the popover cannot intercept hover or clicks. `onHistoryHover` only calls `placeDetail()` (record lookup + markup) and contains no `selectArchive`, `startPolling` or `input.value` access; the existing Enter/Space-to-select keydown path is unchanged, so hover never changes the current command, composer or scroll position."
  - "No fabricated internal state: contract fields only; object `result.result` contributes just its `.message` (never `JSON.stringify` of the whole object); result text falls back to `error.message` only when no real result string exists; summaries truncate at 120 chars with an explicit '…'; the evidence's 不生成 list (thinking chain, tool calls, subagent lists, progress %, guessed times, placeholder detail text) is honored in code and pinned by tests. `未记录` is the sole absence sentinel."
  - "Placement/visibility coherent with the history dropdown: a separate `detailPortal` on document.body with `display: contents` avoids the menu's `portal.replaceChildren()` sweep and adds no layout box. `placeDetail(row)` resolves the hovered `data-archive-command` against `currentCommands` using the same identity mechanism as the existing `selectArchive` (so no new type mismatch), then anchors a `position: fixed` popover right-first with left fallback and viewport clamping via `getBoundingClientRect()`/`offsetWidth`/`offsetHeight`. `z-index: 41 > menu 40`; `background: var(--color-bg-raised)` is the opaque hex token `#1b2e2a` proven opaque under D-208; `max-width: calc(100vw - 16px)` and `overflow-wrap: anywhere` keep long text inside the viewport. Hover/focus gating reuses `historyOpen && historyAllowed()`, so the popover cannot appear outside the Session tab. Hide paths cover row mouseout/focusout, hovering the menu off-row, `closeHistory()` (outside click, Escape, archive select, tab switch via `setDetail → closeSessionHistory`), polling re-render, resize/scroll and destroy."
  - "D-204..D-219 preserved: the diff changes no `historyAllowed`, `selectArchive`, `commandDetailNodes`, `replaceDetailNodes`, `replaceResultNode`, `setDetail`, menu portaling or `.agent-command-result` rule — i.e. session-only history bar (D-204), portaled dropdown (D-205), flat no-wrapper detail (D-206/D-209), rounded tab-like styling (D-207), opaque dropdown background (D-208), lifted pane-level result band and no empty state (D-210/D-214), workflow tab (D-211/D-215), hidden placeholder edges (D-212/D-216), tools scope (D-213/D-217/D-218) and natural reply flow / whole-tab scroll with no inner result scroll (D-219) are all untouched. The only non-D-220 CSS edits are seven blank-line deletions (format-only, net line count 2060 → 2059, respecting the L12 ratchet). Tests pin menu opacity/portaling, session-only bar and no `max-height`/`overflow` on `.agent-command-result`."
  - "Integrity/scope: working-tree SHA-256 matches the evidence table exactly (js `108579f…`, css `febf9f…`); physical files are 300/2059 lines as declared. Reviewed range is `3d2d0cd..HEAD` with implementation `066317e` and evidence-only HEAD `709dbb9`; the five-file diff is limited to the two permitted product files plus evidence/tests. This review modified no product code, task status, annotation or other agent's file."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0023-history-hover-detail.md (pre-registered 8-field mapping, 不生成 list, hashes, gates, residuals)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/annotation-history-hover-detail-d220.md (user ruling and D-220 boundary)"
  - "todo/decisions.md (D-204..D-220)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/shell.css"
  - "src/desktop/renderer/ui/tokens.css (`--color-bg-raised: #1b2e2a`, opaque)"
  - "tests/unit/t0023-history-hover-detail.test.ts"
  - "docs/conventions/review-protocol.md"
---

# REV-T-0023 — design-lead verdict (design compliance only)

> Scope: read-only review of the T-0023 evidence annotation, the D-220 ruling in `todo/decisions.md`, and the diff `3d2d0cd..HEAD` for `agent-detail-content.js` and `shell.css` (plus current source and the focused test for context). Internal class design was explicitly delegated to the implementer. **No prior approval was reused; no product code, task status, annotation or other agent's file was modified. This verdict file is the only write.**
> Verdict: **approve** for design compliance. Zero design blockers. Non-blocking notes N1–N5; **N3 (real GUI / user point-check) and N4 (visual-designer half of the design gate) are the outstanding gates.** This verdict does **not** close T-0023, resolve the annotation, or substitute for 验收 L0–L6.

## 1. User ruling + checklist — pass

| Check | Result | Decisive evidence |
|---|---|---|
| 8-field evidence-only detail set is sufficient and honest | pass | `historyDetailFields()` emits exactly the fixed ordered 8-field whitelist from the merged `/api/commands` object registered in evidence; identity/status/time/actor/command/result/error/duration covered; no non-contract source. |
| Absent data → 未记录 | pass | `recorded()`/`summary()` singletons; `formatTime()`'s `—` normalized; result-less status does not fall back to `pending`; `0 ms` preserved as a real value. |
| Popover read-only and non-interactive | pass | Bare `div[role=tooltip]`, no controls/selection hook, `escapeHtml` on all text, CSS `pointer-events: none`; hover handler never calls `selectArchive` or mutates the composer. |
| No fabricated internal state | pass | No thinking/tool/placeholder fields; object result reads only `.message`; `…` is the only added character (explicit truncation); `未记录` the only absence marker. |
| Placement/visibility coherent with history dropdown | pass | Separate `detailPortal` (`display:contents`) + fixed popover right-first/left-fallback/clamped, `z-index 41>40`, opaque `--color-bg-raised`, gated by `historyOpen && historyAllowed()`, hidden on every close/re-render/viewport/destroy path. |
| D-204..D-219 preserved | pass | No change to any of their markup/CSS/behaviors; CSS diff beyond D-220 is seven blank-line deletions only; tests pin menu opacity, session-only bar and no inner result scroll. |

## 2. Non-blocking assessments

| Item | Assessment | Why acceptable / what to watch |
|---|---|---|
| JS exactly 300/300 lines (L12) | Accept | Ceiling reached but not exceeded; SHA/line count match evidence. Any follow-up needs a split or compression first (N1). |
| Real-but-unrequested fields excluded | Accept | Deliberate D-220 whitelist; honest, not missing data. Expansion needs a new decision + re-registered mapping (N2). |
| Static-only verification | Accept with gate | Source-string tests are consistency guards, not behavioral proof; L5/L6 still decide (N3). |
| Toggle-close path | Accept with watch | Hover-out hides the popover before the click in practice; confirm in GUI (N5). |

None of these contradicts D-220 as written; they are hygiene/gating items, not structural defects.

## 3. Design blockers

None. All six requested design checks pass at the markup/CSS/source level.

## 4. Non-blocking notes (Lead to action before/at closure)

- **N1 — JS at the 300-line ceiling.** No headroom; split/compress before any same-file addition.
- **N2 — Excluded real fields.** Whitelist is honest and decision-scoped; do not silently expand.
- **N3 — GUI-less verification.** Confirm the full hover show/hide + placement + truncation + 未记录 checklist on a real DSH page; L5/L6 remain mandatory.
- **N4 — Design-gate sequencing.** Obtain visual-designer sign-off; no new visual token was introduced.
- **N5 — Toggle-close relies on hover-out.** Verify no orphaned popover; fix would need N1's line budget.

## 5. Boundary of this verdict

Per review protocol, this approves **design compliance only** and does not replace 验收 L0–L6 — especially 验收 L5 (real DSH GUI) and 验收 L6 (user point-check). Because the user left class design to us but the requirement is interaction behavior, the user's point-check is the deciding gate. **T-0023 was not marked complete by this review; the annotation stays open until Lead closes it after all three reviews and L5/L6.**
