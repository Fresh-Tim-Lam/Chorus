---
reviewer: "visual-designer"
task: "T-0027"
review_task: "Design-only review of commit 85a2890 (docs(design): revise tool registry to per-agent bindings and schema v2): ADR-0029 R9-R16, team/tools.json v2 uiModel, D-228..D-232 evidence note and rulings. Check two-column group/fine UX coherence, Tools.组数.项数 count explicitness pending L6, popover state honesty (Covenant vs Chorus extension), no product code change, no implemented-UI claim, and list remaining visual ambiguities."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
  two_column_coherence: pass
  count_display_pending_L6: "pass-with-residual — see §2"
  popover_state_honesty: pass
  no_product_code: pass
  no_implemented_ui_claim: pass
  visual_ambiguities_listed: pass
reasons:
  - "Scope verified read-only: commit 85a2890 changes exactly three files (docs/design/0029-tool-registry.md, evidence/AGENT-UI-ANNOTATIONS-001/d228-d232-tool-registry-v2-revision-note.md, team/tools.json); no src/, tests/, CSS, package.json. HEAD's follow-up 05cd347 touches only board.jsonl, evidence/README.md, dispatch-log.jsonl. I modified nothing; only this review file was written."
  - "Two-column UX is consistently specified in all four layers (D-229 ruling, ADR R10, tools.json uiModel.layout, evidence note §裁决落点): left groups (granularity=group, atomic primitives as single-item groups), right fine items of the clicked group (expandsTo / parent), right empty until selection, click-driven, expansion display-only and does not alter toolIds or imply calls."
  - "Count display is explicit in format (Tools.<组数>.<项数>; example Tools.3.7 flagged illustrative-only-not-live-data) and honestly deferred in semantics (uiModel.counting.status=pending-L6-confirmation; ADR R10/Q18; R14 'final wording pending L6'). Residual: 'bound items' vs 'expanded children' remains two-readable for a coarse-bound group and no worked example exists — register as an L6 checkpoint, not a blocker."
  - "Popover honesty is strong: five states hover/unpinned/pinned (source=covenant-observed) and minimized/resizable (source=chorus-design-extension), with covenantVocabulary arrays empty for the two extensions; covenantReference.notLiterallyPresent and ADR R10 both state .cvn-win has no minimized/resizable state (only nav-collapsed, textarea resize:vertical, window resize handler, fixed 360px). Verified against tool/covenant/viewer/covenant.html read-only."
  - "No false implemented-UI claim: all three changed files and the commit message repeat design-only / not-implemented / declared-not-runtime-verified / L5+L6 outstanding / T-0024 closure invalid; agentBindings agentIds are placeholders with approvalRecorded=false, roleBindings illustrative."
  - "team/tools.json parses; schema=chorus/tool-registry/v2, schemaHistory.supersedes=v1, 13 tools with 13 unique ids and zero non-declared; bindingModel.authority=per-agent, roleAuthoritative=false; approvalPoint=binding-time; revocation duration/storage=null explicit-open-parameter."
evidence_refs:
  - "git show --stat 85a2890; git diff-tree --name-status -r 85a2890 (read-only); git show 05cd347 --stat"
  - "docs/design/0029-tool-registry.md (:8-9 T-0027 banner, :319-323 R9 preamble, :325-341 R9, :343-360 R10, :396-404 R15, :406-415 R16, :417-423 changelog)"
  - "team/tools.json (:89-166 uiModel, :97-101 counting, :102-108 layout, :109-149 detailPopover, :150-165 covenantReference)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/d228-d232-tool-registry-v2-revision-note.md (:3-7, :17-25, :35-41, :43-48, :64-72)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/tool-registry-rulings-d228-d232.md (:9-15, :17-19)"
  - "todo/decisions.md (:222-226 D-228..D-232)"
  - "tool/covenant/viewer/covenant.html (:123 .cvn-win fixed 360px, :290 HOVER_CLOSE_MS, :698 closeUnpinned, :733 scheduleHoverClose, :1150-1158 pin toggle, :1843 nav-collapsed; read-only)"
  - "docs/conventions/review-protocol.md (:38-45, :46-68, :82)"
  - ".chorus/reviews/REV-T-0024-visual-designer.md (house format / L5-L6 boundary ruling)"
---

# REV-T-0027 — visual-designer verdict

> **Scope**: visual-design / specification review only. **Nothing was modified** — no product code, CSS, test, design doc, evidence, task status or earlier review was touched; only this review file was written. T-0027 is **not** marked complete by this review.
> **Inputs**: commit `85a2890` (three-file diff, read-only), `team/tools.json` v2 `uiModel`, ADR-0029 R9–R16, `d228-d232-tool-registry-v2-revision-note.md`, `tool-registry-rulings-d228-d232.md`, `todo/decisions.md` D-228–D-232, and read-only `tool/covenant/viewer/covenant.html`.
> **Verdict: approve (design-only), with residual L6 items in §2 and §4.** This approves the *specification*, not an implemented UI. It does not substitute 验收 L5 (real GUI) or L6 (user 点检); 评审通过 ≠ 验收通过 (`docs/conventions/review-protocol.md:82`). No gates were re-run (nothing executable changed); a read-only JSON parse/structure check was performed.

## Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Two-column group/fine UX coherent | **pass** | D-229 ruling + ADR R10 + `uiModel.layout` + evidence note all state the same model: left = groups (`granularity=group`; atomic primitives as single-item groups), right = fine items of the clicked group (`expandsTo`/`parent`), right initial empty, click-driven, expansion display-only (does not alter `toolIds` or imply calls). (`0029…:343-347`; `tools.json:102-108`) |
| 2 | `Tools.组数.项数` explicit enough pending L6 | **pass with residual** | Format explicit (`uiModel.label`, example `Tools.3.7` marked `illustrative-only-not-live-data`); semantics explicitly deferred (`counting.status=pending-L6-confirmation`, ADR R10/Q18, R14). Residual: see §2 — needs a worked example at L6. (`tools.json:91-101`; `0029…:345-346,392,403`) |
| 3 | Popover states honest Covenant-vs-extension | **pass** | All five states tagged with `source`; three `covenant-observed`, two `chorus-design-extension` with empty `covenantVocabulary`; `notLiterallyPresent` + ADR R10 table say no `minimized`/`resizable` window state exists in Covenant. Cross-checked in `covenant.html`. (`tools.json:109-165`; `0029…:348-360`) |
| 4 | No product code changed | **pass** | Commit touches exactly three non-product files; HEAD follow-up touches board/index/dispatch only. (`git diff-tree --name-status -r 85a2890`) |
| 5 | No false implemented-UI claim | **pass** | Repeated design-only / not-implemented / declared / L5+L6 outstanding / T-0024 invalid; illustrative bindings with `approvalRecorded=false`. (`tools.json:15,21,404-405,422-425`; `0029…:321-323`; commit message) |
| 6 | Remaining visual ambiguities listed | **pass** | Eight items enumerated in §4, each with a disposition (L6, Q15–Q19, or handoff clarification). |

## 1. Two-column group/fine UX — coherence ruling

**Accept.** The hierarchy that feeds the right column is already defined in R1 / `hierarchy` (`group` with `expandsTo`, `operation` with `parent`, `atomic` primitives with no children), so "left group → right fine items" is mechanically derivable rather than hand-waved. All four layers agree on the interaction: selection is by click, right column starts empty, and expansion is a display behavior that neither changes the `toolIds` declaration nor turns children into "called tools" — consistent with the 0029 core discipline (`unknown ≠ none`, `declared ≠ runtime-verified`). No competing single-list or fourth-tab model survives in the current section; historical §1–§6 and R1–R8 carry explicit覆盖 markers (`0029…:8-9,257,279,302,321-323`).

Coherence is at the **specification** level only. Concrete rendering (row density, selection affordance, empty-state copy, focus behavior) is not defined and is intentionally deferred; see §4 items V3–V5.

## 2. `Tools.组数.项数` count display — explicitness ruling

**Accept the deferral; do not manufacture a count rule now.** The label format is fixed and the example is honestly marked non-live (`tools.json:92-96`), and both ADR and registry mark the counting口径 as pending L6 / open Q18 (`tools.json:100`; `0029…:346,403`). That is the correct handling under AGENTS.md — L6 是用户点检, Agent 不得替代.

Residual to carry into L6 (non-blocking, but must be settled before implementation reads the counter):

- The two documents agree verbally — `组数` = left-column bound group-level entries (primitive atomic counts as one group); `项数` = bound atomic/operation items, expanded children not double-counted — but for a **coarse-bound group** (`hierarchy.coarseBindsAllChildren=true`) the phrase "bound items" can be read either as (a) the group entry itself, or (b) all its `expandsTo` children. "Expanded children are details and not double-counted" leans toward (a), but the spec never states it explicitly.
- The illustrative `Tools.3.7` cannot be reproduced from any binding shown in `roleBindings` / `agentBindings` (e.g. lead's five bound entries yield neither 3 groups nor 7 items under a consistent reading), so it does **not** disambiguate the rule. Since it is flagged illustrative-only this is not a defect, but an L6 worked example (one coarse binding + one fine-only binding + one atomic) would remove the ambiguity at zero implementation cost.

**Ruling:** acceptable as a design-stage spec because the deferral is explicit; attach the worked-example requirement to Q18/L6.

## 3. Popover states — honesty ruling

**Accept.** `detailPopover.states` gives each state a `source`: `hover`, `unpinned`, `pinned` = `covenant-observed` with concrete vocabulary (`state:'hover'`, `HOVER_CLOSE_MS=120`, `scheduleHoverClose()`, `w.pinned === false`, `closeUnpinned()`, `.pin-btn.on`, `clearTimeout(closeTimer)`); `minimized`, `resizable` = `chorus-design-extension`, empty `covenantVocabulary`, and descriptions that explicitly say Covenant has no same-named window state. `covenantReference.notLiterallyPresent` repeats it. ADR R10's table independently does the same, and the evidence note §Covenant 只读核对 records the same find.

Read-only cross-check of `tool/covenant/viewer/covenant.html` confirms: `.cvn-win` fixed `width:360px` (:123), `HOVER_CLOSE_MS=120` (:290), `closeUnpinned()` (:698), `scheduleHoverClose()` (:733), pin toggle `w.pinned`/`.pin-btn.on` (:1150-1158), sidebar `nav-collapsed` (:1843), `textarea{resize:vertical}` (:90), window `resize` handler (:1787). There is no `minimized` window state and no window-level `resizable` handle. The honesty claim is accurate, not decorative.

Two small clarity notes (not defects): `clicked` appears in both the `unpinned` and `pinned` vocabulary lists; the discriminator is `w.pinned` and ADR R10 states it, but a future implementer should be told explicitly that "`clicked` + `pinned=false` → unpinned; `clicked` + `pinned=true` → pinned". Also, `persistence.status=OPEN` (Q19) covers minimized/resizable persistence but not popover size, stacking vs existing history overlays, or token usage — see §4 V6.

## 4. Remaining visual ambiguities (carried forward, none blocking this design-only verdict)

| # | Ambiguity | Disposition |
|---|---|---|
| V1 | Coarse-bound group: does `项数` count the group entry or its `expandsTo` children? (§2) | Q18 + L6; add worked example |
| V2 | `Tools.3.7` illustrative value is not derivable from shown bindings, so it neither confirms nor refutes V1 | L6; keep flagged illustrative or replace with a derived example |
| V3 | Fine-only binding (e.g. `chorus.evidence.read` in `agentBindings`) — does the left column show the parent group with one child, or the operation as its own left row? `hierarchy.fineBindsSingleOperation=true` but no UI rule | Visual-design follow-up / L6; affects column hierarchy and count |
| V4 | Selecting an `atomic` primitive (no `expandsTo`): what populates the right column, and is its empty state different from "no group selected" (`rightInitial`)? | Visual-design follow-up; define right-column empty-state copy |
| V5 | Deselect/re-select behavior, keyboard focus/selection semantics, and whether left-column hover competes with the detail popover's `hover` state | L5/L6 interaction probe; not specified in R10 |
| V6 | Popover visual parameters: dimensions, z-index vs history overlays (40/41) and toast/popover tokens, portal/clipping, text density, tokens; `minimized` glyph/representation and `resizable` handle. Q19 covers persistence only | Explicit open (Q19) + L6; do not hard-code before user point-check |
| V7 | `clicked` used in both `unpinned` and `pinned` vocabulary rows; needs the `w.pinned` discriminator stated at handoff | Handoff clarification (see §3) |
| V8 | Four honest states (`present`/`explicit-none`/`unknown`/`failed`) were defined against the old single-list model (§5) and are **not re-specified for the two-column layout** — e.g. does `unknown` render one line with both columns empty, or an empty left column plus a reason in the right? | Visual-design follow-up; ensure the state messages remain legible in the new layout |
| V9 | `sourceTransparency` (view must state `agent` vs `role-template`) has no visual treatment — badge, icon, or text — and no wording/token | Visual-design follow-up; "来自模板 ≠ 显式声明" must be perceivable, not just stored |

## 5. Boundary and non-claims

- This review approves only the **design specification** of commit `85a2890`. It does not approve implementation, does not close the tools annotation, and does not validate that any tool is callable, displayed, approved, or verified. All 13 tools remain `verification: declared`; bindings are illustrative; `authoritativeSource` is `OPEN (Q15)`.
- T-0027's *authoring* task was marked `completed` in HEAD commit `05cd347` at the same time the three reviews were dispatched. That is the authoring task's evidence-backed closure (three files exist), **not** a claim that the UI exists. I did not change any task status; per instruction the task is **not** marked complete by me, and the review gate remains separate from 验收 L0–L6.
- Working tree contains unrelated modified/untracked harness and memory artifacts; none were touched by this review and none are attributable to the `85a2890` diff.
