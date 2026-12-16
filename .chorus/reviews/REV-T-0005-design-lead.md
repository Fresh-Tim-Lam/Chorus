---
reviewer: "design-lead"
task: "T-0005"
review_task: "D-201 / ann-mwvj9rxt-126a894a design compliance only: explicit rounded rectangular outlined button, click opens history dropdown, dropdown at top of agent-command-list, history-row-to-detail and one-screen-one-command preservation, and no new nav/information hierarchy. Prior T-0004 design approval is superseded and was NOT reused."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
blockers: []
non_blocking_notes:
  - "N1 (highest risk, L6): the dropdown panel is an in-flow block (.agent-command-history-menu uses display:flex + margin-top:4px, no position:absolute); opening it pushes the current-command detail down rather than overlaying it. This is a deliberate choice to avoid agent-command-list overflow-y:auto clipping, but it differs from the common floating '下拉列表' visual. The user rejected T-0004 on visual/interaction grounds; this deviation MUST be point-checked at 验收 L6. Not a design-compliance blocker because 'click opens a history dropdown' is functionally met and the evidence discloses it."
  - "N2 (verification limit): this is a read-only, GUI-less review. Pill radius (--radius-pill=999px on a min-height:24px button) and the click interaction were verified from markup/CSS/wiring and token definitions, not from a rendered surface. L5 (real DSH GUI) and L6 (user point-check) remain open; this verdict does not substitute for them."
  - "N3 (carried from REV-T-0004 N1, still open): ADR-0024 §旧记录归档 specifies history rows list commandId/时间/状态/一句摘要; the row template emits only id/status/time. Pre-existing in baseline, outside D-201's control-form scope, not requested by the user annotation; no new hierarchy was invented. Recommend a separate bounded follow-up — do not fold into T-0005."
  - "N4 (minor a11y): aria-controls='agent-command-history-menu' is paired with a static id on the panel; if more than one agent-command-list/detail mount exists in a single DOM, ids would duplicate. Harmless for the current single-mount render path; flag only if multi-instance is introduced."
  - "N5 (process sequencing): ADR-0024:3/:62 require design-lead AND visual-designer review before the new layout ships. As with T-0004, implementation shipped first; this closes only the design-lead portion after the fact. Lead to confirm visual-designer sign-off against D-201 and record both outcomes. No brand/visual-asset change is present."
reasons:
  - "Rounded rectangular outlined button: commandListMarkup() emits exactly one real <button class='agent-command-history-button agent-command-history-button--rounded agent-command-history-button--outlined' type='button' data-testid='agent-command-history-toggle'>; shell.css binds --rounded to border-radius:var(--radius-pill) and --outlined to border:1px solid var(--color-border-strong,var(--color-border)). Both tokens are defined in ui/tokens.css (--radius-pill:999px; --color-border-strong:rgba(246,237,225,.22)), so the pill/outline actually renders; they are reused tokens, not a new visual system."
  - "Click opens a history dropdown: delegated click handler flips historyOpen, sets aria-expanded on the toggle, and toggles the panel's hidden attribute; historyOpen is threaded into commandListMarkup(current, older, historyOpen) so polling re-renders do not collapse an open menu. Default state is hidden + aria-expanded=false; commandListMarkup(...,true) renders visible + aria-expanded=true. <details>/<summary> are fully removed."
  - "Dropdown at top of agent-command-list: the .agent-command-archive block is the first token of the returned string (${history}${commandMarkup(current,true)}) and renderCommands() assigns it directly to list.innerHTML. First-child placement preserved."
  - "History-row-to-detail and one-screen-one-command preserved: clicking/Enter/Space on a [data-archive-command] row calls selectArchive(), which sets selectedCommandId and re-renders; only commandMarkup(current,true) renders in the main region, so exactly one article.agent-command exists. CSS adds no stacking to fake one-screen-one-command."
  - "No new nav/information hierarchy invented: rows still emit the same three fields (id/status/time) as baseline; no new navigation, tabs, grouping, or summary field was added. This is a control-form swap only."
  - "Scope/integrity: git diff 5679956..HEAD touches only the two permitted product files (agent-detail-content.js, shell.css) plus the focused unit test; the second commit (0534b17) touches only evidence files. Working-tree SHA-256 matches the evidence table exactly (js 2b98958d…, css 05caf5c6…). The T-0004 dev/design/visual approve was superseded by D-201 and was not used as a basis here. This review modified no product code, task status, or visual assets."
evidence_refs:
  - "docs/design/0024-agent-session-detail.md (D-201 addendum, lines 47-58)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0005-history-dropdown-button.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/annotation-ann-mwvj9rxt-l6-rejection.md"
  - "todo/decisions.md (D-201)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/shell.css"
  - "src/desktop/renderer/ui/tokens.css"
  - "tests/unit/ui38-agent-session.test.ts"
---

# REV-T-0005 — design-lead verdict (design compliance only)

> Scope: read-only review of the D-201 addendum in `docs/design/0024-agent-session-detail.md`, the L6 rejection annotation, `t0005-history-dropdown-button.md`, D-201 in `todo/decisions.md`, and the diff `5679956..HEAD` for the two permitted product files. **Prior T-0004 design approval is superseded by D-201 and was not reused.** No product code, task status, or visual assets were modified by this review.
> Verdict: **approve** for design compliance. Zero design blockers. Five non-blocking notes below, N1 carrying the highest L6 risk. This verdict does **not** close T-0005, does **not** resolve `ann-mwvj9rxt-126a894a`, and does **not** substitute for 验收 L5/L6 (real GUI + user point-check), which remain Lead's responsibility.

## 1. D-201 acceptance criteria — all five met

| Criterion | Result | Decisive evidence |
|---|---|---|
| Explicit rounded rectangular outlined button | pass | One real `<button>` carrying `--rounded` + `--outlined`; CSS binds them to `border-radius:var(--radius-pill)` (999px, pill = rounded rectangle) and `1px solid var(--color-border-strong, var(--color-border))`. Tokens defined in `ui/tokens.css`, reused from the existing system. |
| Click opens a history dropdown | pass | Delegated click flips `historyOpen`, `aria-expanded`, and `menu.hidden`; `historyOpen` threaded through `commandListMarkup()` so re-renders keep the open state. Default `hidden` + `aria-expanded="false"`; `<details>/<summary>` removed. |
| Dropdown at top of `agent-command-list` | pass | `.agent-command-archive` is the first token of `commandListMarkup()`'s return (`${history}${commandMarkup(current,true)}`), assigned directly to `list.innerHTML`. |
| history-row-to-detail + one-screen-one-command preserved | pass | `selectArchive()` sets `selectedCommandId` on row click / Enter / Space; main region renders only `commandMarkup(current,true)` ⇒ exactly one `article.agent-command`. No CSS stacking. |
| No new nav / information hierarchy invented | pass | Rows keep the same three fields (id/status/time) as baseline; no new tabs, groups, or fields introduced. Control-form swap only. |

## 2. User annotation vs. ADR information hierarchy

- **User 原话 (“圆角矩形框按钮点击下拉列表”)**: honored at the structure/style level — a single explicit pill-radius outlined `<button>` with a click-toggled history menu; no `<details>/<summary>` remnant (the exact defect D-201 rejected).
- **ADR-0024**: §一屏一命令 / §可证过程 / §旧记录归档 “点击切换到详情” all intact. §旧记录归档 “一句摘要” remains unmet — see N3 (pre-existing, out of scope).

## 3. Scope / integrity checks

- Product diff bounded to the two permitted files plus the focused unit test; the evidence commit touches only evidence files. No `docs/`, `todo/`, other `evidence/`, or third-party write domains changed.
- Working-tree hashes match the evidence table: js `2b98958daf12c…`, css `05caf5c6e5767…`. I reviewed the same bytes the implementation recorded.
- CSS introduces no new visual system: all referenced tokens (`--radius-pill`, `--color-border-strong`, `--color-focus-ring`, `--radius-md`, `--radius-xs`, `--color-highlight`, `--color-bg-panel`) are defined in `ui/tokens.css` and already used in `shell.css`.

## 4. Design blockers

None. The five D-201 criteria and the user's specified control form are satisfied at the code/structure level, and the ADR's one-screen-one-command / archive-click semantics are intact.

## 5. Non-blocking notes (Lead to action before/at closure; none block design compliance)

- **N1 — in-flow dropdown vs. floating overlay (highest L6 risk).** `.agent-command-history-menu` expands in document flow (`display:flex`, `margin-top:4px`, no `position:absolute`), so opening it pushes the current-command detail down. This is deliberate (avoids `overflow-y:auto` clipping) and functionally is a dropdown, but the user is visually sensitive after rejecting T-0004. Treat the visual feel of the expanded menu as a first-class point-check item at 验收 L6. If the user expects an overlay popover, a follow-up (absolute positioning + portal/clip handling) would be needed — do not fold into T-0005 without a new decision.
- **N2 — GUI-less verification limit.** Rounded-pill appearance and click behavior are verified from source/tokens, not a rendered surface. 验收 L5/L6 mandatory.
- **N3 — ADR history-row “一句摘要” gap.** Carried forward from REV-T-0004 N1; unchanged by D-201 and outside its scope. Separate bounded task if the project wants full ADR hierarchy compliance.
- **N4 — static panel id.** `aria-controls`/`id="agent-command-history-menu"` assumes a single mount; harmless on the current render path.
- **N5 — design-gate sequencing.** ADR-0024 requires design-lead **and** visual-designer review before layout ships; this closes only the design-lead half after the fact. Lead to confirm visual-designer sign-off on D-201.

## 6. Boundary of this verdict

Per `review-protocol.md` §6, this approves design compliance only and does not replace 验收 L0–L6 — especially 验收 L5 (real DSH GUI scenario) and 验收 L6 (user point-check). Given D-201 is itself a correction of a failed L6, the user's point-check is the deciding gate. T-0005 and `ann-mwvj9rxt-126a894a` stay open until Lead closes them.
