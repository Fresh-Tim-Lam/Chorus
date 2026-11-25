---
reviewer: "design-lead"
task: "T-0007"
review_task: "D-203 / ann-mwvo1ryu-622d5565 design compliance only: standalone history bar placed directly below agent-detail-tabs and above content panels, outside the Session scroll; preserve --radius-md rounded-rectangle button, click-to-open dropdown, history-row-to-detail and one-screen-one-command; introduce no new information hierarchy; assess whether whole-pane scroll risk is a D-203 violation or only 验收 L5/L6. Prior T-0006 design approval is superseded and was NOT reused."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
blockers: []
non_blocking_notes:
  - "N1 (highest risk, 验收 L5/L6 — NOT a D-203 violation): the history bar is outside the Session (.agent-command-list) scroll as D-203 requires, but it is NOT pinned to the whole detail pane. .agent-detail-content is a plain overflow:auto block (no display:flex), so `.agent-detail-history-bar { flex:0 0 auto }` is inert; the bar is position:relative (not sticky/fixed) and therefore scrolls out of view with the whole pane. D-203 specifies page position (below tabs, between tabs and content, not in Session topbar) and does NOT restate D-202's '不随滚条滚' pinning — D-203 explicitly supersedes D-202's position. Whole-pane scroll is thus a visual/interaction decision + real-GUI observation item, not a structural D-203 breach. 验收 L5 must observe it in a real DSH session; 验收 L6 decides whether the bar needs sticky pinning. The implementer discloses this openly in t0007-history-bar-below-tabs.md §约束/剩余风险; the verdict relies on that disclosure."
  - "N2 (verification limit): read-only, GUI-less review. All structural claims are verified from the actual markup/CSS/wiring and source hashes, not a rendered surface. 验收 L5 (real DSH GUI: bar adjacent under tabs, above panels, not scrolling with command details) and 验收 L6 (user point-check) remain open; this verdict does not substitute for them."
  - "N3 (in-flow dropdown, carried from REV-T-0005 N1): `.agent-command-history-menu` is still in document flow (display:flex + margin-top:4px, no position:absolute). Opening it now grows the page-level bar and pushes the panels below down rather than overlaying them. Functional 'click opens dropdown' is met; visual feel after successive L6 rejections is a first-class point-check item. Do not fold an overlay rewrite into T-0007 without a new decision."
  - "N4 (carried from REV-T-0004/0005 N3, still open): ADR-0024 §旧记录归档 wants history rows to show commandId/时间/状态/一句摘要; the row template still emits only id/status/time. Pre-existing, outside D-203's scope, not requested by the annotation; no new hierarchy was invented. Separate bounded follow-up only."
  - "N5 (minor a11y, carried forward): aria-controls='agent-command-history-menu' still targets a static id; safe on the current single-mount render path, flag only if a second mount is introduced."
  - "N6 (persistence across tabs): the history bar has no data-agent-detail-panel, so setDetail() never hides it — it stays visible under the tabs on 概览/会话/文件引用 alike. This is a consistent reading of '在这个栏下方的一个栏' (a bar below the tab strip), but 验收 L6 should confirm the user did not intend it only on the 会话 tab."
  - "N7 (design-gate sequencing): ADR-0024:3/:76 require design-lead AND visual-designer review before the new layout ships. As with T-0004–T-0006, implementation shipped first; this closes only the design-lead portion after the fact. Lead to confirm visual-designer sign-off on D-203 and record both outcomes. No new visual token or brand asset was introduced."
reasons:
  - "D-203 position met: detailHeaderMarkup(detailKind, older, historyOpen) = tabsMarkup() + historyBarMarkup(); mountAgentDetailContent assigns `element.innerHTML = `${isLead ? detailHeaderMarkup(detailKind) : tabsMarkup(detailKind)}` + panels, so .agent-detail-history-bar is the immediate next sibling after .agent-detail-tabs and before the first [data-agent-detail-panel]. Focused test pins `</div><div class=\"agent-detail-history-bar\"` and absence of panel/session/command-id tokens in the header."
  - "Outside Session scroll met: sessionMarkup() no longer emits the empty in-shell topbar placeholder; renderCommands() writes historyBarMarkup(older, historyOpen) into the stable .agent-detail-history-bar and commandDetailMarkup(current) into .agent-command-shell/.agent-command-list. CSS keeps .agent-command-list as the only overflow-y:auto region; .agent-detail-history-bar is explicitly overridden to position:static inside. Exactly one data-testid=\"agent-command-topbar\" remains (the relocated one) — no duplicate."
  - "Rounded rectangle preserved: commandTopBarMarkup() reuses the single <button class='...--rounded ...--outlined'>; shell.css still binds --rounded { border-radius: var(--radius-md); } (rectangle, not --radius-pill) and --outlined to a 1px border. No new token."
  - "Click dropdown + row-to-detail + one-screen-one-command preserved: click/keydown delegation moved from shell to the stable `element` (survives polling re-render); historyOpen flips, aria-expanded and menu.hidden toggled, menu queried from historyBar; selectArchive() sets selectedCommandId and re-renders only commandDetailMarkup(current), so exactly one article.agent-command; commandDetailMarkup(current) contains no history control. Verified in tests/unit/t0007-history-bar-below-tabs.test.ts."
  - "No new information hierarchy: the bar reuses the D-202 control body verbatim (same single button, same three row fields id/status/time, same count label), adds no content category, tab, field, or token. It is a relocation of an existing control to the user-specified page location, not a new tier."
  - "Scope/integrity: git diff e3d208b..HEAD for the two product files is bounded to the header/history-bar relocation, wiring, and CSS; generated hashes match the evidence table exactly (js cb814d1c44138f0…, css d21c2ece27eae2e…). No product code, task status, visual asset, or other write domain was modified by this review. Prior T-0006 approval and its three reviews were not used as a basis; this verdict cannot close T-0006 or ann-mwvj9rxt-126a894a."
evidence_refs:
  - "docs/design/0024-agent-session-detail.md (D-203 addendum, lines 64-68)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0007-history-bar-below-tabs.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/annotation-ann-mwvo1ryu-d203.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/README.md"
  - "todo/decisions.md (D-203, line 197)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/shell.css"
  - "tests/unit/t0007-history-bar-below-tabs.test.ts"
  - "git diff e3d208b..HEAD -- src/desktop/renderer/shell/content/agent-detail-content.js src/desktop/renderer/shell/shell.css"
---

# REV-T-0007 — design-lead verdict (design compliance only)

> Scope: read-only review of the D-203 addendum in `docs/design/0024-agent-session-detail.md`, `t0007-history-bar-below-tabs.md`, the D-203 annotation, D-203 in `todo/decisions.md`, and the read-only diff `e3d208b..HEAD` for the two permitted product files. **Prior T-0006 design/visual/dev approvals are superseded by D-203 and were not reused as a basis.** Nothing was modified by this review except this verdict file.
> Verdict: **approve** for design compliance. Zero design blockers. Seven non-blocking notes; N1 (whole-pane scroll) is the highest L5/L6 risk but is **not** a D-203 violation. This verdict does **not** close T-0007, does **not** resolve `ann-mwvo1ryu-622d5565`, and does **not** substitute for 验收 L5/L6.

## 1. D-203 acceptance criteria

| Criterion | Result | Decisive evidence |
|---|---|---|
| Bar directly below tabs, above content | pass | `detailHeaderMarkup()` = tabs + `historyBarMarkup()`; assigned as the leading token of `element.innerHTML`, before every `[data-agent-detail-panel]`. Test pins `</div><div class="agent-detail-history-bar"` and no panel/session tokens in header. |
| Not in Session internal topbar; outside Session scroll | pass | In-shell topbar placeholder removed; `renderCommands()` writes bar and detail separately into two stable nodes. Single `data-testid="agent-command-topbar"` (relocated). `.agent-command-list` is the only `overflow-y:auto`; bar overridden to `position:static`. |
| Click button expands history list | pass | `element`-delegated click flips `historyOpen`, `aria-expanded`, `menu.hidden`; default hidden/false, open visible/true. |
| Rounded-rectangle button preserved | pass | One `--rounded`/`--outlined` `<button>`; `--rounded` still bound to `var(--radius-md)`, not `--radius-pill`. No new token. |
| Row-to-detail + one-screen-one-command preserved | pass | `selectArchive()` sets `selectedCommandId`, re-renders only `commandDetailMarkup(current)` ⇒ exactly one `article.agent-command`; detail region has no history control. |
| No new information hierarchy | pass | Control body reused verbatim; same fields/count/label; only its page location changed per user instruction. |

## 2. Whole-pane scroll risk — D-203 violation or only L5/L6?

**Finding: only 验收 L5/L6 — not a D-203 violation.**

- D-203 asks for a page-level position: "tabs 下方的独立一栏", "不再放在 Session 内部顶栏", "在 tabs 与内容区之间". All three are satisfied structurally. The bar is a sibling of the detail panels, not a descendant of `.agent-session` or `.agent-command-list`, so it is outside the Session scroll as required.
- D-203 does **not** restate D-202's "按钮不是随着滚条滚". D-203 explicitly supersedes D-202's *position*; the decision rationale says the user "明确指定了页面层级位置，不是 Session 内部布局". The "不随滚条滚" concern in D-202 was about the command-detail list scroll, and that intent is preserved in substance here (the bar does not scroll with the command details).
- Mechanism: `.agent-detail-content { overflow:auto }` is a plain block scroll container; the bar's `flex:0 0 auto` has no flex parent and is inert, and the bar is `position:relative`, not sticky/fixed. It therefore scrolls with the whole pane. This is a visual/interaction quality question — whether the bar should be pinned — which D-203 left open and which the implementer disclosed in `t0007-history-bar-below-tabs.md` §约束/剩余风险.
- Action: 验收 L5 observes the rendered position/behavior in a real DSH session; 验收 L6 (user point-check) decides whether sticky pinning is required. If the user wants it pinned, that is a follow-up decision, not a correction of this D-203 implementation.

## 3. Scope / integrity

- Diff `e3d208b..HEAD` for the two product files is confined to the header/history-bar relocation, event-delegation rewiring and CSS; no new visual token, no new component, no new field.
- Working-tree SHA-256 matches the evidence table exactly: js `cb814d1c44138f023d2d9b99d7dadd67678d31aa47085b5db66bffd01ad9a18d`, css `d21c2ece27eae2e975485e8199969603058e431b9c5cabe3ed8bada766389d80`.
- No `docs/`, `todo/`, `.chorus/` (other than this verdict), or other agent write domain was touched.

## 4. Design blockers

None.

## 5. Non-blocking notes (Lead to action before/at closure)

- **N1 — whole-pane scroll (highest L5/L6 risk).** See §2. Bar is outside Session scroll but not pinned to the pane; `flex:0 0 auto` is inert because `.agent-detail-content` is not a flex container. Real-GUI observation (L5) + user decision on sticky pinning (L6). Not a D-203 breach.
- **N2 — GUI-less verification limit.** Structure verified from source/hashes; 验收 L5/L6 mandatory.
- **N3 — in-flow dropdown.** Opening still pushes panels down instead of overlaying; point-check the visual feel at L6.
- **N4 — ADR row "一句摘要" gap** (pre-existing, out of scope).
- **N5 — static `id="agent-command-history-menu"`** (single-mount only).
- **N6 — bar visible on all three tabs** (reasonable reading of "栏下方"; confirm at L6).
- **N7 — design-gate sequencing.** Design-lead half only; visual-designer sign-off on D-203 to be confirmed by Lead.

## 6. Boundary of this verdict

Per `review-protocol.md` §6, this approves design compliance only and does not replace 验收 L0–L6 — especially 验收 L5 (real DSH GUI) and 验收 L6 (user point-check). Given D-203 is itself a correction after repeated L6 rejections, the user's point-check is the deciding gate. T-0007 and `ann-mwvo1ryu-622d5565` stay open until Lead closes them.
