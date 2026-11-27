---
reviewer: "visual-designer"
task: "T-0031 / T-0032 / T-0033"
review_task: "Visual-design review of commits f5b8939 (M2 tools UI: two-column overview + app-wide popover), e07838b (T-0032 coverage-migration ledger), f2c8878 (T-0033 stale lineage comment rewrite). Inputs: t0031-tools-ui-m2.md evidence, ADR-0029 R10/R18/R20/R21.1/R21.2/R25, decisions D-229/D-234/D-236/D-237, and the read-only diff of agent-tools-ui.js / agent-detail-content.js / shell.css. Checks: two-column legibility; Tools group/item count; four honest states; distinct reason display; popover opaque/read-only/portal/anchored/clamped; hover/unpinned/pinned/minimized/resizable specified honestly; no regression to hidden edges/history/result/composer/hover detail; shell.css 1995<=1995; no new CSS token. Explicit L5/L6 residuals for popover interactions, short windows, and real api.getWorkspaceFile('team/*.json') availability."
verdict: request-changes
checklist:
  acceptance: fail
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
  two_column_legible: "pass-with-residual — see §5 (short windows)"
  group_item_count_present: "pass-with-residual — code/tests only; authoritative store agents={} (see §5)"
  four_states_honest: pass
  reason_distinct: "pass-with-residual — distinct by text, not by styling (see §4)"
  popover_opaque_readonly_portal: pass
  popover_anchored_clamped_on_show: pass
  popover_position_preserved_across_state_changes: fail
  popover_state_lifecycle_matches_spec: fail
  no_regression_edges_history_result_composer_hover_detail: pass
  css_line_budget: pass
  no_new_token: pass
  l5_l6_residuals_explicit: pass
  task_not_marked_complete: pass
blockers: []
findings:
  - id: N1
    severity: request-changes
    title: "Pin/minimize re-render destroys the anchor/clamp inline styles"
    where: "agent-tools-ui.js:130-136 (render) vs :137-151 (show); :118-129 (onPopoverClick)"
    detail: "show() anchors and clamps the popover by writing popover.style.top/left at :147-148 AFTER render(). onPopoverClick() calls render() alone at :128, and render() reassigns portal.innerHTML at :132, creating a brand-new .agent-tool-detail element with no inline top/left. CSS .agent-tool-detail (shell.css:954) is position:fixed with no default top/left, so after clicking 钉住/取消钉住/最小化/还原 the popover jumps to its static position (end of body, since the portal is display:contents appended to document.body) and is no longer anchored to the trigger or clamped to the viewport. The 'pinned' and 'minimized' states therefore do not preserve the D-229/D-236 anchored-window behavior."
    fix: "Preserve state.tool/anchor across render() (e.g. store the trigger rect or the computed top/left in state and re-apply after innerHTML replacement, or mutate only data-popover-state/chrome text instead of replacing the whole node)."
  - id: N2
    severity: request-changes
    title: "Hover lifecycle contradicts tools.json D-236 state description"
    where: "agent-tools-ui.js:206-213 (onPointerOver/onPointerOut) and :134/:150 vs team/tools.json:257-258"
    detail: "tools.json:257 specifies hover = '瞬态预览；离开延时关闭，指针移入窗体或再次悬停取消关闭' (delay close on leave; entering the popover cancels close). The implementation arms HOVER_CLOSE_MS=120 in show() (:150) and cancels it on popover pointerenter (:134), but the host's pointerout handler (:211-213) calls popover.hide() immediately on leaving the item button — there is no delay and the popover sits 8px to the right (:148), so moving the pointer toward it destroys it before pointerenter can fire and 钉住 is unreachable from a hover trigger. Conversely there is no pointerleave handler on the popover to re-arm the 120ms timer after entering it, so a hover popover that is entered never closes via the hover path. Both halves of the specified hover lifecycle are inert."
    fix: "On host pointerout, schedule the 120ms close instead of hiding immediately; add a popover pointerleave handler that re-schedules close; keep pointerenter cancelClose. Re-verify hover→unpinned→pinned→minimized→restore at 验收 L5."
non_blocking_notes:
  - "N3 — Visual asymmetry in short/narrow windows: with two equal tracks (shell.css:948), .agent-tools-right:empty{display:none} (:949) hides the right column while the left track still occupies only 1fr, so the group list renders in half the panel width until a group is clicked; in unknown state the reason sits in the right half while the left half stays blank (agent-tools-ui.js:77-81). No responsive breakpoint is declared. Legible in a normal window; 验收 L6 point-check needed at narrow widths."
  - "N4 — Reason is distinct by text (six fixed REASON_DISPLAY strings, agent-bindings.js:44-51) but reuses the same .agent-tools-empty <p> markup as the empty state (agent-tools-ui.js:65, :78), with no dedicated CSS rule. No distinct visual treatment for fine items either (.agent-tool-fine unstyled); acceptable, but L6 may want differentiation."
  - "N5 — Popover class .agent-tools-popover exists only as a JS closest() hook (agent-tools-ui.js:132/:154); no CSS rule remains (D-237/L13 removal of the旧覆盖规则 is correct). data-popover-resizable='true' is a capability marker, not a sixth data-popover-state — consistent with the evidence note :30 and tools.json :279-283."
  - "N6 — agentToolsPlaceholderMarkup() labels the transient loading state data-tools-state='failed' with text '工具读取中…' (agent-tools-ui.js:95-97). Consistent with 'no fifth state' but a minor semantic mismatch worth an L6 look."
reasons:
  - "Read-only review: I modified nothing except this verdict file. The three commits were inspected with git log/show/diff-tree/read-only git diff; no gate was re-run by me and no task status was changed. T-0031/T-0032/T-0033 are NOT marked complete by this review. 自报 PASS 不算验收 (AGENTS.md §4 / review-protocol.md:82)."
  - "Two-column layout is specified honestly: shell.css:948 defines grid 1fr/1fr with gap 10px; :949 uses min-width:0 and hides the empty right column; :950-952 wraps chips with ellipsis (max-width 220px). groupModel() (:30-47) places coarse groups/atomic primitives as left groups and fine-only bindings under their parent (ADR R18 :457 / V3). The right column is filled only by groupItemsMarkup() on click (:86-92, :196-201). Legible; short-window caveat in N3."
  - "Tools group/item count is present and D-234-correct: countTools() (:49-56) returns left-group count and new Set(view.leafIds).size, selection-independent; countLabel() (:58-63) emits Tools.<groups>.<items> for present, Tools.0.0 only for explicit-none, Tools.unknown · reason for unknown, and 工具读取失败 for failed. The Tools.3.4 derived example is pinned by t0031 test :26-27. Caveat: current authoritative store agents={} so a real GUI resolves unknown + BINDING_ABSENT and shows no numeric count until bindings exist (evidence :53)."
  - "Four states are honest and mutually exclusive: BINDING_STATE has exactly PRESENT/EXPLICIT_NONE/UNKNOWN/FAILED (agent-bindings.js:16-21); unknown/failed carry no numeric count (agent-tools-ui.js:55-62); no fifth tool-data state; popover 'clicked' folds into unpinned (:6-9). ADR R21.1 (:489-499) and tools.json honestStatesTwoColumn (:198-234) are respected."
  - "Reason display is distinct by text: REASON_DISPLAY (:44-51) gives six closed-code strings verbatim; BINDING_NOT_APPROVED='绑定未获批准' and BINDING_REVOKED='绑定已撤销' contain no 未解析; formatReason lists unresolved ids only for BINDING_ID_UNRESOLVED (agent-bindings.js:78-82). The unknown state renders the reason in the right column (agent-tools-ui.js:78) and in the header label (:61). See N4 for styling nuance."
  - "Popover opaque/read-only/portal pass: background var(--color-bg-raised)=#1b2e2a (tokens.css:10) is fully opaque, with border and --shadow-2 (shell.css:954); no opacity/rgba. toolDetailMarkup() (:100-104) emits only label/value fields and 'declared（声明，非运行验证）'; no approval/invocation/dispatch control (test :211-221 pins this). Portal is a module singleton appended to document.body (:106-114, :163) with display:contents (shell.css:953); no localStorage/sessionStorage/indexedDB; pane stop() only unbinds listeners and hides, never removes the portal (:219-225)."
  - "Anchored/clamped is implemented on show() (:144-149): getBoundingClientRect trigger rect, top clamped to [8, innerHeight-height-8], left prefers right+8 and flips/clamps to >=8; z-index 42 and pointer-events:auto/resize:both/overflow:auto/max-height:70vh at shell.css:954. However N1 shows it is lost after pin/minimize re-render, so the check 'popover anchored/clamped' passes only for the initial show(), not across state transitions."
  - "State vocabulary is honest but the lifecycle is not (N1/N2): five words pinned in POPOVER_STATE (:7-9) and by test :183-187; HOVER_CLOSE_MS=120 matches Covenant; clicked→unpinned; pinned immune to outside-click/Escape/scroll (:152-161); minimized hides only the body (shell.css:955) and restores via state.previous (:124-127); resizable is a capability marker (:132 + resize:both) and explicitly a Chorus design extension, not claimed as Covenant (tools.json :273-283). The failures are behavioral, not naming."
  - "No regression: the agent-detail-content.js diff is exactly four lines — import (:7), placeholder (:221), mount (:241), destroy (:265). edgeRows (:17-23), commandResultMarkup (:53), commandTopBarMarkup/historyBarMarkup (:56-69), sessionMarkup with composer (:75-79), mountLeadSession (:84-200), and createHistoryDetailOverlay (:9) are byte-unchanged; file stays 267 lines. No CSS outside the T-0024 block was touched."
  - "Budgets/tokens verified read-only: shell.css = 1995 lines (<=1995); agent-tools-ui.js = 226 (<=300); agent-detail-content.js = 267 (<=267, frozen). Added var() tokens are only --color-bg-raised, --color-border, --color-text-disabled, --color-text-primary, --fs-xs, --radius-md, --shadow-2 — all present in the a5997a7 base; Compare-Object shows zero new tokens."
evidence_refs:
  - "git log/show --stat f5b8939, e07838b, f2c8878; git diff a5997a7..f2c8878 -- <three files> (read-only)"
  - "src/desktop/renderer/shell/content/agent-tools-ui.js (:6-10 vocabulary, :30-63 two-column/count, :68-104 markup/detail, :106-165 portal + show/render/listeners, :168-226 mount + pointer handlers)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js (:7, :221, :241, :265 — only four changed lines)"
  - "src/desktop/renderer/shell/shell.css (:946-955 tools/popover; token file src/desktop/renderer/ui/tokens.css:10)"
  - "src/desktop/renderer/shell/content/agent-bindings.js (:15-21 states, :24-41 codes, :44-51 fixed strings, :110-120 precedence)"
  - "tests/unit/t0031-agent-tools-ui.test.ts (:26-27 count example, :180-222 popover pins, :224-249 wiring/CSS/line budgets)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0031-tools-ui-m2.md (:25-31 requirements, :40-44 G3, :59-60 residuals, :62-95 append-only corrections)"
  - "docs/design/0029-tool-registry.md (:348 D-229, :455-461 R18, :475-483 R20, :489-513 R21.1/R21.2, :542 Q22, :560-579 R25/R26)"
  - "team/tools.json :171-325 (uiModel.counting, honestStatesTwoColumn, detailPopover.states, popoverInfrastructure)"
  - "todo/decisions.md :223 (D-229), :228 (D-234), :230 (D-236), :231 (D-237)"
  - "docs/conventions/review-protocol.md :38-68 (checklist/verdict), :82 (review ≠ acceptance)"
---

# REV-T-0031 — visual-designer verdict

> **Scope**: read-only visual-design review of `f5b8939` / `e07838b` / `f2c8878` against the named evidence, ADR, decisions and the three-file diff. **Nothing was modified except this verdict file.** T-0031 / T-0032 / T-0033 are **not** marked complete. No gates were re-run by me; 自报 PASS is not acceptance.
> **Verdict: request-changes.** Nine of eleven checks pass (eight clean, three with an L6 caveat). Two source-level defects in the popover state machine (N1, N2) make the "anchored/clamped" and "hover/unpinned/pinned/minimized specified honestly" checks fail. Neither is a fatal contract/security issue, so this is not `block`; both are locally fixable and should be re-checked by the same reviewer.

## 1. Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Two-column layout legible | **pass with residual** | `shell.css:948-952`; `agent-tools-ui.js:30-47,68-92`; narrow-window caveat N3. |
| 2 | Tools group/item count present | **pass with residual** | `agent-tools-ui.js:49-63`; test `:26-27`; store `agents={}` caveat (evidence `:53`). |
| 3 | Four states visually honest | **pass** | `agent-bindings.js:16-21`; `agent-tools-ui.js:55-62`; ADR R21.1 `:489-499`; no fifth state. |
| 4 | Reason displays distinct | **pass with residual** | `agent-bindings.js:44-51,78-82`; `agent-tools-ui.js:61,78`; styling nuance N4. |
| 5 | Popover opaque / read-only / portal | **pass** | opaque `tokens.css:10` + `shell.css:954`; fields-only `:100-104`; singleton portal `:106-114,163`. |
| 6 | Popover anchored / clamped | **pass on show, fail across states** | clamp `:144-149`; lost on re-render `:128,132` → N1. |
| 7 | hover/unpinned/pinned/minimized/resizable honest | **fail** | vocabulary honest `:7-9,124-127,152-161`; lifecycle broken `:211-213,134,150` → N2. |
| 8 | No regression to edges/history/result/composer/hover detail | **pass** | four-line diff of `agent-detail-content.js`; 267 lines unchanged. |
| 9 | shell.css 1995<=1995 | **pass** | measured exactly 1995 lines. |
| 10 | No new token | **pass** | 7 added var() tokens all in base; zero new. |
| 11 | L5/L6 residuals explicit | **pass** | §5 below. |

## 2. N1 — pin/minimize re-render drops the anchor (request-changes)

`show()` writes `popover.style.top/left` at `agent-tools-ui.js:147-148` **after** `render()`. `onPopoverClick()` calls `render()` alone at `:128`, and `render()` reassigns `portal.innerHTML` at `:132`, replacing the whole popover node. The replacement has no inline coordinates; `shell.css:954` gives `position: fixed` but no default `top`/`left`, and the portal is `display: contents` at the end of `<body>` (`shell.css:953`, `agent-tools-ui.js:113`). Result: after clicking 钉住 / 取消钉住 / 最小化 / 还原, the window jumps out of the trigger-anchored, viewport-clamped position. The five state words are honest; the *placement* guarantee is only true for the first `show()`. Fix by keeping the anchor (trigger rect or computed top/left) in `app`/`state` and re-applying it after every `render()`, or by mutating only `data-popover-state` and the chrome labels instead of replacing the node. Re-check at 验收 L5.

## 3. N2 — hover lifecycle contradicts the design basis (request-changes)

`team/tools.json:257` (D-236 state `hover`) specifies: 「瞬态预览；离开延时关闭，指针移入窗体或再次悬停取消关闭」. The code arms `HOVER_CLOSE_MS=120` at `:150` and cancels it on popover `pointerenter` at `:134`, which matches the *intent* — but the host's `pointerout` handler at `:211-213` calls `popover.hide()` immediately when the pointer leaves the item button. Because the popover is placed 8px to the right (`:148`), the pointer must cross dead space; the popover is destroyed before `pointerenter` can fire, so 钉住 is unreachable from a hover trigger. In the other direction there is no popover `pointerleave` handler to re-arm the timer, so a popover that is entered stays in hover state indefinitely. Both halves of the specified lifecycle are inert. Fix: schedule (do not immediately execute) close on host `pointerout`; add popover `pointerleave` to re-schedule; retain `pointerenter → cancelClose`. Re-check hover→unpinned→pinned→minimized→restore at 验收 L5.

## 4. What passes (and the nuance behind each pass)

- **Two columns**: `grid-template-columns: minmax(0,1fr) minmax(0,1fr)` + `gap:10px` + `min-width:0` + ellipsis on `.agent-tool-name`; `groupModel()` honours ADR R18 (coarse/atomic as left groups, fine-only under parent) and the right column is click-driven only. Honest implementation of D-229.
- **Count**: `countTools()` uses `groupModel().length` and `new Set(view.leafIds).size` — selection-independent, id-deduped, coarse groups fully expanded per D-234; test pins `Tools.3.4`. Unknown/failed carry no numeric label, so `Tools.0.0` cannot impersonate `explicit-none` (ADR R21.1 `:461`).
- **States/reasons**: four mutually exclusive tool-data states; six closed reason codes with fixed strings, `BINDING_NOT_APPROVED` / `BINDING_REVOKED` free of 「未解析」. Reason text is distinct, though it currently shares the `.agent-tools-empty` markup and has no dedicated visual treatment (N4) — text-distinct, not style-distinct.
- **Popover container**: opaque `--color-bg-raised` (#1b2e2a), `z-index:42`, `pointer-events:auto`, `resize:both`, `overflow:auto`, `max-height:70vh`; body is fields-only with no approval/invocation/dispatch control; single process-level portal on `document.body` with no storage APIs; pane `stop()` never removes the portal. All match the evidence note `:30` and D-236.
- **No regression / budgets**: only the import, placeholder, mount and destroy lines changed in `agent-detail-content.js`; edges, history bar, result band, composer and the existing hover-detail overlay are untouched. Line counts and token set verified (see frontmatter).

## 5. Explicit L5 / 验收 L6 residuals (not resolved by this review)

**A. Popover interactions (验收 L5 + L6).** All interaction claims are source/assertion-level only; the vitest suite runs in a node environment without DOM, so no real hover/click/resize was exercised. Specifically outstanding: hover→unpinned→pinned→minimized→restore, the 120ms hover-close and cancel-close behavior (**N1/N2 above must be fixed first**), drag-resize via `resize:both`, outside-click / Escape / scroll dismissal, focus behavior of `role="dialog"` with pin/minimize buttons, and in-process persistence of an open popover across tab/navigation changes. 验收 L6 must also confirm the window's visual feel (placement, z-order, chrome). Q22 (process-restart persistence of position/size/minimized state) remains OPEN per D-236 / ADR `:542`; Q23 (approver vs writer) remains OPEN.

**B. Short / narrow windows (验收 L6).** No responsive breakpoint exists. At narrow widths, the two equal tracks (`:948`) plus `.agent-tools-right:empty{display:none}` (`:949`) leave the group list in a half-width track until a click; the `unknown` state puts the reason in the right half with a blank left half. `.agent-tool-item` has `max-width:220px` and ellipsis; long group/leaf names truncate. The popover uses `min-width:220px`, `max-width:460px`, `max-height:70vh` with an 8px clamp margin; fallback dimensions (`offsetWidth||280`, `offsetHeight||200` at `:146`) can mis-clamp before layout, and on a short window the chrome + scrolled body must be visually confirmed. All of this is 验收 L6 point-check material; I did not run a browser.

**C. Real `api.getWorkspaceFile('team/*.json')` availability (验收 L5).** `mountAgentTools()` reads both `team/agent-bindings.json` and `team/tools.json` via `api.getWorkspaceFile` at `agent-tools-ui.js:185`; any rejection/parse failure honestly falls to `failed/READ_FAILED` (`:189-191`) and never fabricates a present state. However, no real DSH GUI run has proven that the bridge resolves those paths — especially in a packaged install whose workspace root may not contain `team/`. With the current authoritative store `agents={}`, every real agent resolves `unknown + BINDING_ABSENT` (evidence `:53`), so even a successful read shows a reason, not a `Tools.<组数>.<项数>` count. 验收 L5 must verify the read path in the real app and confirm the honest fallback; 验收 L6 must decide whether this is acceptable for shipping.

## 6. Boundary

This review approves the **structural/honesty** parts of the M2 UI and flags two fixable popover defects. It does not validate any tool as callable, bound, approved or runtime-verified; all 13 registry tools remain `verification: declared`. It does not substitute 验收 L0–L6 — especially 验收 L5 (real DSH GUI) and 验收 L6 (用户点检) — nor the R1 gate; 评审通过 ≠ 验收通过 (`review-protocol.md:82`). D-237 / L13 removal of the legacy `agent-tools.js` and its CSS override is correctly revolutionary (no shim, no dual semantics); I found no residual import. T-0031 / T-0032 / T-0033 remain open for Lead to close after N1/N2 are fixed and re-reviewed and all gates/acceptance pass.
