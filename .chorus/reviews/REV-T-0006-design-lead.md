---
reviewer: "design-lead"
task: "T-0006"
review_task: "D-202 / ann-mwvj9rxt-126a894a design compliance only: history control as a fixed/sticky top bar OUTSIDE the command-detail scroll area, --radius-md rounded rectangle (NOT --radius-pill), click opens history dropdown, command details scroll independently beneath, one-screen-one-command and history-row-to-detail switching preserved, and no new information hierarchy invented. Prior T-0005 design approval is superseded by D-202 and was NOT reused."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
blockers: []
non_blocking_notes:
  - "N1 (highest risk, 验收 L6): the history dropdown panel remains IN document flow (.agent-command-history-menu: display:flex + margin-top:4px, no position:absolute), now hanging off the top-bar button. Opening it grows the top bar and pushes/re-layouts the independently scrolling detail beneath instead of floating as an overlay popover. The evidence (t0006-history-topbar.md:69) discloses this. Functional criterion 'click opens a history dropdown' is met; visual feel must be point-checked by the user. Do not fold an overlay rewrite into T-0006 without a new decision."
  - "N2 (verification limit, GUI-less): this is a read-only source/CSS/wiring review. The sticky top bar's pinning relies on .agent-detail-content (or .content-pane) being the scrolling ancestor; flex-sibling structure guarantees the top bar is outside the .agent-command-list scroll container, but no browser/GUI test was run here. 验收 L5 (real DSH GUI: confirm 'rounded rectangle + top bar does not scroll away + detail scrolls independently beneath') and 验收 L6 (user point-check) remain open and are not substituted by this verdict. Evidence t0006-history-topbar.md:67-68 records the same residual risk."
  - "N3 (a11y, carried from REV-T-0005 N4): aria-controls='agent-command-history-menu' is paired with a static id on the panel; duplicated ids would occur if more than one agent-detail mount existed in a single DOM. Harmless on the current single-mount render path; revisit only if multi-instance is introduced."
  - "N4 (ADR hierarchy gap, carried from REV-T-0004 N1 / REV-T-0005 N3, still open): ADR-0024 §旧记录归档 specifies history rows show commandId/时间/状态/一句摘要; the row template still emits only id/status/time. Pre-existing in baseline, unchanged by D-202, not requested by the user annotation; no new hierarchy was invented. Keep as a separate bounded follow-up — do not fold into T-0006."
  - "N5 (design-gate sequencing): ADR-0024:3/:63 require design-lead AND visual-designer review before the new layout ships. As with T-0004/T-0005, implementation shipped first; this closes only the design-lead half after the fact. Lead to confirm visual-designer sign-off against D-202 and record both outcomes. No brand/visual-asset change is present."
reasons:
  - "Fixed/sticky top bar outside the scroll area: commandTopBarMarkup() emits .agent-command-topbar; commandDetailMarkup() emits .agent-command-list; commandListMarkup() concatenates them as siblings (${topbar}${detail}), and sessionMarkup() mounts them as flex children of .agent-command-shell. shell.css: .agent-command-shell{display:flex;flex-direction:column}; .agent-command-topbar{position:sticky;top:0;z-index:2;flex:0 0 auto}; the ONLY overflow-y:auto container is .agent-command-list. The trigger is therefore not inside the scroll area and cannot scroll away with the command detail."
  - "Rounded rectangle, not pill: .agent-command-history-button--rounded is bound to border-radius:var(--radius-md) (8px, defined in ui/tokens.css:52), with min-height:24px — a rounded rectangle. The old --radius-pill binding is gone: no --radius-pill appears in agent-detail-content.js, and the only remaining pill in shell.css is .activity-badge (unrelated). Reused tokens, no new visual system."
  - "Click opens history dropdown: delegated click listener moved from the transient list to the stable .agent-command-shell (survives polling re-renders); clicking [data-testid='agent-command-history-toggle'] flips historyOpen, sets aria-expanded, and toggles menu.hidden. historyOpen is threaded through commandListMarkup() so an open menu survives refresh(); default state is hidden + aria-expanded=false. <details>/<summary> remain absent. Enter/Space on rows kept."
  - "Command details scroll independently beneath: .agent-command-list{flex:1 1 auto;min-height:0;max-height:min(360px,42vh);overflow-y:auto}; top bar is flex:0 0 auto. The two regions are siblings under the flex shell, so detail content scrolls in its own container beneath the pinned bar."
  - "One-screen-one-command + row-to-detail preserved: commandDetailMarkup(current) renders exactly one commandMarkup(current,true) => one article.agent-command (pinned by the focused test). selectArchive(row) sets selectedCommandId, closes the menu, and re-renders the single detail. No CSS stacking was added to fake one-screen-one-command."
  - "No new information hierarchy invented: history rows still emit the same three fields (id/status/time) as baseline; D-202 adds only structural wrappers (.agent-command-shell / .agent-command-topbar) and a box-shadow token on the menu. No new navigation, tabs, grouping, summary field, or token was introduced."
  - "Scope/integrity: git diff f667fbd..HEAD touches exactly 6 files — the two permitted product files (agent-detail-content.js, shell.css), two unit tests (ui38-agent-session.test.ts, t0006-history-topbar.test.ts), and two evidence files (t0006-history-topbar.md, README.md). No docs/, todo/, .chorus/, or other evidence subdirectories were changed by the implementation. Working-tree SHA-256 matches the evidence table exactly (js 80fad38d…, css 7c9d15d1…, tests 9a74aff5… / 627eb0de…). D-202's ban on reusing T-0005 reviews was honored; this verdict is based solely on D-202 sources and the fresh diff. This review modified no product code, task status, or visual assets."
evidence_refs:
  - "docs/design/0024-agent-session-detail.md (D-202 addendum, lines 47-63)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0006-history-topbar.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/annotation-ann-mwvj9rxt-d202-topbar.md"
  - "todo/decisions.md (D-202, line 196)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/shell.css"
  - "src/desktop/renderer/ui/tokens.css"
  - "tests/unit/t0006-history-topbar.test.ts"
  - "git diff f667fbd..HEAD (agent-detail-content.js, shell.css)"
---

# REV-T-0006 — design-lead verdict (design compliance only)

> Scope: read-only review of the D-202 addendum in `docs/design/0024-agent-session-detail.md`, the D-202 annotation and implementation evidence in `evidence/AGENT-UI-ANNOTATIONS-001/`, D-202 in `todo/decisions.md`, and the diff `f667fbd..HEAD` for the two permitted product files. **Prior T-0005 design approval is superseded by D-202 and was not reused.** No product code, task status, or visual assets were modified by this review.
> Verdict: **approve** for design compliance. Zero design blockers. Five non-blocking notes below (N1/N2 carry the L6/GUI risk). This verdict does **not** close T-0006, does **not** resolve `ann-mwvj9rxt-126a894a`, and does **not** substitute for 验收 L5/L6 (real GUI + user point-check), which remain Lead's responsibility.

## 1. D-202 acceptance criteria — all seven met

| Criterion | Result | Decisive evidence |
|---|---|---|
| Fixed/sticky top bar OUTSIDE the scroll area | pass | `commandTopBarMarkup()` + `commandDetailMarkup()` concatenated as siblings; `.agent-command-shell` is flex column; `.agent-command-topbar{position:sticky;top:0;flex:0 0 auto}`; the only `overflow-y:auto` is `.agent-command-list`. |
| Rounded rectangle, NOT pill | pass | `.agent-command-history-button--rounded{border-radius:var(--radius-md)}` (8px); no `--radius-pill` in JS/CSS history rules (only unrelated `.activity-badge`). |
| Click opens history dropdown | pass | Delegated click on stable `.agent-command-shell` flips `historyOpen`, `aria-expanded`, `menu.hidden`; state threaded through re-render; default hidden/false. |
| Command details scroll independently beneath | pass | `.agent-command-list{flex:1 1 auto;min-height:0;max-height:min(360px,42vh);overflow-y:auto}`; top bar is `flex:0 0 auto` sibling. |
| One-screen-one-command preserved | pass | `commandDetailMarkup(current)` emits exactly one `article.agent-command`; focused test pins the count. |
| Row-to-detail switching preserved | pass | `selectArchive()` sets `selectedCommandId`, closes menu, re-renders single detail; Enter/Space kept. |
| No new information hierarchy invented | pass | Rows still id/status/time only; structural wrappers + one reused shadow token; no new nav/fields/tokens. |

## 2. User annotation vs. ADR information hierarchy

- **User 原话 (“按钮做成圆角矩形，并且不是随着滚条滚，而是做成一个顶栏”)**: honored at structure/style level — an 8px-radius (`--radius-md`) rounded-rectangle outlined button now lives in a sticky top bar that is a flex sibling outside the `.agent-command-list` scroll container, so it no longer scrolls with the command detail; the detail scrolls in its own bounded container beneath it.
- **ADR-0024**: §一屏一命令 / §可证过程 / §旧记录归档 “点击切换到详情” all intact. §旧记录归档 “一句摘要” remains unmet — see N4 (pre-existing, out of scope).

## 3. Scope / integrity checks

- `git diff f667fbd..HEAD` bounded to exactly 6 files: 2 product files, 2 focused unit tests, 2 evidence files. No `docs/`, `todo/`, `.chorus/`, or other evidence subdirectories changed by the implementation.
- Working-tree hashes match the evidence table bit-for-bit: js `80fad38d…`, css `7c9d15d1…`, tests `9a74aff5…` / `627eb0de…`. This review inspected the same bytes the implementation recorded.
- No new visual system: all referenced tokens (`--radius-md`, `--radius-sm`, `--radius-xs`, `--color-border`, `--color-border-strong`, `--color-bg-panel`, `--color-highlight`, `--shadow-2`) already exist in `ui/tokens.css` / `shell.css`.

## 4. Design blockers

None. The seven D-202 criteria and the user's specified control form are satisfied at the code/structure level, and ADR one-screen-one-command / archive-click semantics are intact.

## 5. Non-blocking notes (Lead to action before/at closure; none block design compliance)

- **N1 — in-flow dropdown under the new top bar (highest L6 risk).** `.agent-command-history-menu` still expands in document flow (no `position:absolute`), so opening it grows the top bar and reflows the detail area rather than floating as a popover. Disclosed at `t0006-history-topbar.md:69`. Point-check the expanded visual at 验收 L6; an overlay rewrite needs a new decision, not a fold-in.
- **N2 — GUI-less verification limit.** The "top bar does not scroll away" behavior is guaranteed structurally (siblings outside the scroll container) plus `position:sticky`, but sticky pinning against the outer `.agent-detail-content` scroll ancestor was not browser-tested. 验收 L5/L6 mandatory.
- **N3 — static panel id / aria-controls.** Single-mount assumption; harmless now, revisit if multi-instance appears.
- **N4 — ADR history-row “一句摘要” gap.** Carried from earlier reviews; unchanged by D-202 and outside its scope. Separate bounded task.
- **N5 — design-gate sequencing.** ADR-0024 requires design-lead **and** visual-designer review before layout ships; this closes only the design-lead half after the fact. Lead to confirm visual-designer sign-off on D-202.

## 6. Boundary of this verdict

Per `review-protocol.md` §6, this approves design compliance only and does not replace 验收 L0–L6 — especially 验收 L5 (real DSH GUI scenario) and 验收 L6 (user point-check). D-202 is itself a correction after two rounds of user visual rejection, so the user's point-check is the deciding gate. T-0006 and `ann-mwvj9rxt-126a894a` stay open until Lead closes them; do not mark the task complete on this verdict.
