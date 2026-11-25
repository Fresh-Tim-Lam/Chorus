---
reviewer: "design-lead"
task: "T-0004"
review_task: "D-199 / ann-mwvj9rxt-126a894a design compliance only: placement of history list at top of agent-command-list, collapsed-by-default one-button dropdown, row-click detail switching, one-screen-one-command preservation, and ADR-0024 information hierarchy"
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
blockers: []
non_blocking_notes:
  - "N1 ADR-0024 §旧记录归档 lists four history-row fields (commandId/时间/状态/一句摘要); the row template emits id/status/time but no one-line command summary — pre-existing in baseline fca462a, outside D-199 placement scope; follow-up task recommended."
  - "N2 ADR-0024:3,62 require design-lead + visual-designer review before the new layout shipped; this review closes the design-lead portion after the fact. CSS delta is non-redesign (margins + open-state toggle color); Lead to confirm whether visual-designer sign-off is still required by the design doc's wording."
reasons:
  - "History archive is the first child of .agent-command-list: commandListMarkup() (:78-83) emits <details class=agent-command-archive> as the first token and renderCommands() (:120) assigns it directly to list.innerHTML. Matches D-199 / ann-mwvj9rxt ('做到这个区域的顶部')."
  - "Collapsed by default behind a single dropdown button: <details> carries no open attribute, and the string contains exactly one <summary data-testid=agent-command-history-toggle>. Matches '一个按钮下拉'."
  - "Row click switches the current command detail: delegated handler (:190-195) reads data-archive-command into selectedCommandId and calls renderCommands(currentCommands); :118 re-picks that id as current. Matches '点击历史行仍切换到该命令详情' and ADR-0024 §旧记录归档 '点击切换到详情'."
  - "One-screen-one-command preserved: only commandMarkup(current, true) is rendered in the main region (:81), so exactly one article.agent-command exists. shell.css:1196-1200 changes margins and open-state toggle color only — no CSS stacking used to fake one-screen-one-command (ADR-0024:62 satisfied)."
  - "No design/regression defect found in the diff fca462a..HEAD; product diff bounded to the two permitted files, hashes match evidence (e24b5bfe… / 27806dfd…). This review modified no product code, task status, or visual assets."
evidence_refs:
  - "docs/design/0024-agent-session-detail.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/annotation-ann-mwvj9rxt.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0004-history-dropdown.md"
  - "todo/decisions.md (D-196, D-199)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/shell.css"
---

# REV-T-0004 — design-lead verdict (design compliance only)

> Scope: read-only review of the D-199 addendum in `docs/design/0024-agent-session-detail.md`, `ann-mwvj9rxt-126a894a`, `t0004-history-dropdown.md`, and the diff `fca462a..HEAD` for the two permitted product files. No product code, task status, or visual assets were modified by this review.
> Verdict: **approve** for design compliance. Zero blockers. Two non-blocking notes below. This verdict does **not** close T-0004, does not mark the annotation resolved, and does not substitute for 验收 L5/L6 (real GUI + user point-check), which remain Lead's responsibility.

## 1. Required layout — all four criteria met

| Criterion | Result | Decisive evidence |
|---|---|---|
| History list at top of `agent-command-list` | pass | `commandListMarkup()` at `agent-detail-content.js:78-83` emits `<details class="agent-command-archive">` as the first token; `renderCommands()` at `:120` assigns the string directly to `list.innerHTML` ⇒ archive is the first child. |
| Collapsed by default behind one dropdown button | pass | `<details>` has no `open` attribute; the template contains exactly one `<summary data-testid="agent-command-history-toggle">` labelled `历史记录（n）`. |
| Clicking a row switches current command detail | pass | Delegated handler `:190-195`: `selectedCommandId = target.getAttribute('data-archive-command')` → `renderCommands(currentCommands)`; `recentCommands()` re-picks the selected id as `current` at `:118`, rendered in full by `commandMarkup(current, true)`. |
| One-screen-one-command preserved | pass | Only `commandMarkup(current, true)` renders in the main region (`:81`) ⇒ exactly one `article.agent-command`. `shell.css:1196-1200` changes `margin-top:10px` → `margin:0 0 2px` and adds an `[open]` toggle color; no CSS stacking fake (ADR-0024:62). |

The refactor (extracting `commandListMarkup()` as the single list-template source) is a clean information-hierarchy move: it changes placement and nothing about the main-detail semantics. On the empty-command path the archive is omitted entirely, which is correct — there is no history to archive.

## 2. User annotation vs. ADR information hierarchy

- **User annotation (`原话`: “这个列表做到这个区域的顶部，一个按钮下拉”)**: fully honored. Top placement + single `<details>/<summary>` dropdown, no new navigation invented (matches annotation §设计取舍 and D-199).
- **ADR-0024 information hierarchy**:
  - §一屏一命令 / §可证过程: preserved — the full detail (including `agent-command-process`) still renders for the single current command; no fabricated process events.
  - §旧记录归档 "点击切换到详情，不改变主区当前命令的语义": honored — main region always renders exactly one current command; history rows only change `selectedCommandId`.
  - §旧记录归档 "历史记录只列 commandId/时间/状态/一句摘要": **partial** — the row template renders commandId (`command.id`), status (`statusOf`), and time (`formatTime(command.ts)`) but omits the "一句摘要" one-line summary. See N1.

## 3. Scope / integrity checks

- `git diff fca462a..HEAD -- src` = only `agent-detail-content.js` and `shell.css` (the two enumerated product files).
- SHA-256 of the reviewed working-tree files matches the evidence table exactly: `e24b5bfe…` (js) and `27806dfd…` (css). I reviewed the same bytes the implementation recorded.
- No visual assets, brand artifacts, task status, or decision records were touched by this review.

## 4. Design blockers

None. The four required layout criteria and the user's annotation are satisfied, and the ADR's one-screen-one-command / archive-click semantics are intact.

## 5. Non-blocking notes (Lead to action before/at closure; none block T-0004)

- **N1 — ADR history-row hierarchy gap (information hierarchy).** ADR-0024 §旧记录归档 specifies the archive lists `commandId/时间/状态/一句摘要`; the row template at `:79` emits only id/status/time. This gap is **pre-existing in the baseline `fca462a`** (the refactor copied the row markup verbatim while moving it), is **outside D-199's placement-only scope**, and is **not requested by the user annotation**. Recommend a separate follow-up task to add a bounded one-line command-text summary to the row so the archive hierarchy fully matches the ADR. Do not fold this into T-0004 — it would expand scope past the approved placement change.
- **N2 — design-gate sequencing / visual-designer sign-off.** ADR-0024:3 and `:62` require design-lead **and** visual-designer review *before* the new layout ships; the implementation shipped first and this review closes the design-lead portion after the fact. The CSS delta is non-redesign (spacing + open-state color only), so no brand/visual-asset change is present, but by the design doc's own wording Lead should confirm whether visual-designer sign-off is still required and record both outcomes. This is a process note, not a design-compliance defect.
- **N3 — UX observation (deferred to L6).** Because `renderCommands()` replaces `list.innerHTML`, clicking a history row collapses the `<details>`. This does not violate any D-199/ADR criterion but should be confirmed as acceptable UX at 验收 L6. (Echoes the dev-reviewer's note; informational only.)

## 6. Boundary of this verdict

Per `review-protocol.md` §6, a review approves design compliance only; it does not replace 验收 L0–L6 — in particular 验收 L5 (real DSH GUI scenario) and 验收 L6 (user point-check) remain open. T-0004 and `ann-mwvj9rxt-126a894a` stay open until Lead closes them.
