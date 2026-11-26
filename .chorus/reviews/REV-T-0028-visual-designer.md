---
reviewer: "visual-designer"
task: "T-0028"
review_task: "Design-only review of commit 5ebb402 (docs(design): apply D-233..D-236 tool registry rulings): ADR-0029 R17-R24, team/tools.json v2 uiModel/popoverInfrastructure/reason codes, D-233..D-236 evidence note and decisions, prior T-0027 visual review. Check: two-column four-state re-specification coherent; reason codes and app-wide popover model honest; Tools group/item counting selection-independent; no product UI code changed or falsely claimed; remaining visual ambiguities (V3, Q18/Q22) listed; L5/L6 outstanding."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
  two_column_four_state_coherence: pass
  reason_codes_honest: pass
  popover_model_honest: pass
  counting_selection_independent: pass
  no_product_code: pass
  no_implemented_ui_claim: pass
  visual_ambiguities_listed: "pass-with-residual — see §5"
  l5_l6_outstanding: pass
reasons:
  - "Scope verified read-only: commit 5ebb402 changes exactly three files (docs/design/0029-tool-registry.md +144, evidence/AGENT-UI-ANNOTATIONS-001/d233-d236-tool-registry-third-revision-note.md +85 new, team/tools.json +229/-17); no src/, tests/, CSS, package.json or any product UI code. The two follow-up commits 58b864c (board.jsonl, evidence/README.md) and ff5579a (dispatch-log.jsonl) touch only board/index/dispatch. I modified nothing; only this review file was written."
  - "Two-column four-state re-specification is coherent: R21.1 and uiModel.honestStatesTwoColumn re-define present/explicit-none/unknown/failed with left/right/countLabel/forbidden per state; mutuallyExclusive=true, fifthState=false, four invariants preserved; popover 'clicked' explicitly folded into unpinned and NOT into the tool-data four states. This closes prior T-0027 V8."
  - "Reason codes are honest: unresolvedToolId.reasonCodes is a closed 6-code set (BINDING_ID_UNRESOLVED, BINDING_ABSENT, REGISTRY_NOT_LOADED, BINDING_NOT_APPROVED, BINDING_REVOKED, READ_FAILED), each with state/display/appliesWhen/basis. '绑定 ID 未解析' is scoped (reasonScope=only-BINDING_ID_UNRESOLVED) and BINDING_NOT_APPROVED/REVOKED carry explicit 'must NOT be labelled 未解析' notes; D-222's 'explain why' is now machine-verifiable. Closes prior N2."
  - "Popover model is honest: top-level popoverInfrastructure is application-wide, notBoundTo [single-agent-tab, tools-list, any-single-view]; detailPopover.scope marks all-navigation-positions-in-process with future types/triggers OPEN. Persistence splits in-process navigation (intended) from process-restart (OPEN, no promise). minimized/resizable remain source=chorus-design-extension with empty covenantVocabulary; notLiterallyPresent repeats that Covenant has no same-named window state."
  - "Counting is selection-independent: D-234/R18 fixed uiModel.counting with selectionIndependent=true, coarseBindsAllChildren=true, dedupeByToolId=true; group count = left-column bound groups, item count = ALL bound leaf items regardless of current selection, coarse groups contribute all expandsTo children, duplicate leaf ids deduped. The derived example Tools.3.4 (bindings primitive.read + chorus.evidence + chorus.task.create -> 3 left groups / 4 leaf items) is arithmetically consistent. This closes prior V1/V2 ambiguity; wording remains L6."
  - "No false implemented-UI claim: every changed file and the commit message repeat design-only / declared-design-revision-not-implemented / declared-not-runtime-verified / L5+L6 outstanding / T-0024 voided. tools[] body is byte-unchanged (all 13 tools verification=declared, unique ids); team/agent-bindings.json was NOT created; agentBindings entries are illustrative placeholders with approvalRecorded=false; authoritativeSource.status=DEFINED-PATH-NOT-MATERIALIZED."
  - "Remaining visual ambiguities are listed: V3 (fine-only binding left-column presentation) gets a default under parent group with L6 reviewable; Q18 counting semantics closed by D-234 with wording still L6; Q22 (process-restart popover persistence) explicitly OPEN. ADR R23 and the evidence note 开放问题 enumerate Q20-Q23 plus carried Q16/Q17/V3. Prior V4-V7/V9 remain carried (not readdressed by D-233..D-236)."
  - "L5/L6 outstanding is stated in the ADR banners (:10,:432), R24 acceptance (:557), tools.json thirdRevision.note (:40) and popoverInfrastructure.note (:323), evidence note 边界 (:58-59), and commit message Why. Review approves the specification only; it does not close the tools annotation or substitute 验收 L5/L6 (review-protocol.md:82)."
evidence_refs:
  - "git show --stat --format=fuller 5ebb402; git diff-tree --name-status -r 5ebb402; git diff-tree --name-status -r 58b864c ff5579a (read-only)"
  - "docs/design/0029-tool-registry.md (:10 T-0028 banner, :430-435 R17-R24 preamble, :437-453 R17, :455-461 R18, :463-473 R19, :475-483 R20, :485-520 R21, :522-534 R22, :536-545 R23 incl. V3/Q18/Q22, :547-558 R24)"
  - "team/tools.json (:23-41 thirdRevision, :58-110 unresolvedToolId.reasonCodes, :170-308 uiModel — counting :178-196, honestStatesTwoColumn :197-233, detailPopover.scope/persistence :241-290, :309-324 popoverInfrastructure, :325-379 bindingLifecycle, :380-594 tools[] unchanged)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/d233-d236-tool-registry-third-revision-note.md (:16-23 ruling landing, :25-32 supersession, :34-40 review-gap fixes N1/N2/V8, :50-54 popover scope, :56-61 boundary, :83-85 open questions V3/Q18/Q22)"
  - "todo/decisions.md (:227-230 D-233..D-236)"
  - ".chorus/reviews/REV-T-0027-visual-designer.md (:60-69 V1/V2 residual, :79-91 V1-V9, :93-97 boundary)"
  - "docs/conventions/review-protocol.md (:38-45 checklist, :46-68 verdict format, :82 review ≠ acceptance)"
---

# REV-T-0028 — visual-designer verdict

> **Scope**: visual-design / specification review only. **Nothing was modified** — no product code, CSS, test, design doc, evidence, task status or earlier review was touched; only this review file was written. T-0028 is **not** marked complete by this review.
> **Inputs**: commit `5ebb402` (three-file diff, read-only), `team/tools.json` v2 `uiModel` / `popoverInfrastructure` / `unresolvedToolId.reasonCodes`, ADR-0029 R17–R24, `d233-d236-tool-registry-third-revision-note.md`, `todo/decisions.md` D-233–D-236, and the prior T-0027 visual review.
> **Verdict: approve (design-only), with residual L6 items in §5.** This approves the *specification*, not an implemented UI. It does not substitute 验收 L5 (real GUI) or L6 (用户点检); 评审通过 ≠ 验收通过 (`docs/conventions/review-protocol.md:82`). No gates were re-run (nothing executable changed); a read-only JSON parse and git scope check were performed.

## Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Two-column four-state re-specification coherent | **pass** | R21.1 + `uiModel.honestStatesTwoColumn` define all four states with left/right/countLabel/forbidden; `mutuallyExclusive=true`, `fifthState=false`, four invariants; `clicked` stays in `unpinned`. (`0029…:489-499`; `tools.json:197-233`) |
| 2 | Reason codes honest | **pass** | Closed 6-code vocabulary with per-code state/display/appliesWhen/basis; `reasonScope=only-BINDING_ID_UNRESOLVED`; `BINDING_NOT_APPROVED`/`BINDING_REVOKED` explicitly must not say 「未解析」. (`tools.json:58-110`; `0029…:501-513`) |
| 3 | App-wide popover model honest | **pass** | `popoverInfrastructure.level=application-wide`, `notBoundTo` single tab/list/view; in-process navigation intended vs process-restart OPEN; minimized/resizable tagged `chorus-design-extension`, empty `covenantVocabulary`. (`tools.json:241-290,309-324`; `0029…:475-483`) |
| 4 | Counting selection-independent | **pass** | `selectionIndependent=true`, `coarseBindsAllChildren=true`, `dedupeByToolId=true`; derived `Tools.3.4` checks out (3 groups / 4 leaves). (`tools.json:178-196`; `0029…:455-461`) |
| 5 | No product code changed / no false claim | **pass** | Commit touches exactly three non-product files; tools[] body unchanged; 13 tools `declared`; authority file not materialized; design-only repeated. (`git diff-tree`; `tools.json:23-41,380-594`) |
| 6 | Remaining visual ambiguities listed | **pass with residual** | V3, Q18 (wording), Q22 listed in ADR R23 + evidence note §开放问题; prior V4–V7/V9 carried in §5. (`0029…:545`; note `:83-85`) |
| 7 | L5/L6 outstanding | **pass** | Stated in ADR banners/R24, tools.json notes, evidence note 边界, commit message. (`0029…:10,432,557`; `tools.json:40,323`; note `:58-59`) |

## 1. Two-column four-state re-specification — coherence ruling

**Accept.** The prior V8 gap (four honest states defined against the old single-list model) is closed directly: R21.1 and `uiModel.honestStatesTwoColumn` restate each state against the two-column layout with explicit left-column content, right-column content, count label and forbidden behaviors. `present` renders bound groups left / fine items right with `Tools.<groups>.<items>`; `explicit-none` renders `Tools.0.0`; `unknown` renders a reason code (no numeric count) and forbids `Tools.0.0` impersonation; `failed` renders a retry message with no numeric count. Four states remain mutually exclusive with no fifth state, the four invariants (`unknown ≠ none`, `failure ≠ empty`, `declared ≠ runtime-verified`, `role-template ≠ explicit-agent-declaration`) are preserved, and the popover `clicked` transition is explicitly excluded from tool-data states. No competing single-list model survives; historical §1–§6/R1–R8/R9–R16 carry supersession markers.

Residual (L6, non-blocking): `unknown`'s left column is specified as "empty or only the resolvable part" — a partially resolvable binding is not given a distinct visual treatment. Concrete rendering (row density, selection affordance, empty-state copy, focus) remains intentionally deferred. See §5.

## 2. Reason codes — honesty ruling

**Accept.** The closed six-code set is coherent with the state model: five `unknown` codes (`BINDING_ID_UNRESOLVED`, `BINDING_ABSENT`, `REGISTRY_NOT_LOADED`, `BINDING_NOT_APPROVED`, `BINDING_REVOKED`) plus one `failed` code (`READ_FAILED`). The prior N2 defect — resolvable-but-unapproved/revoked bindings being mislabelled 「绑定 ID 未解析」 — is fixed by `reasonScope=only-BINDING_ID_UNRESOLVED` plus explicit per-code "must NOT be labelled" notes and fixed display strings, pinned by M2 negative-control tests (`closedVocabulary=true`). D-222's "explain why" is now machine-verifiable rather than a single ambiguous label. No claim is made that an approval has actually been recorded (`approvalRecorded=false` in all illustrative agents).

## 3. App-wide popover model — honesty ruling

**Accept.** D-236/R20 is landed in two places consistently: a new top-level `popoverInfrastructure` (application-wide, content types and trigger points OPEN) and `uiModel.detailPopover.scope` (all-navigation-positions-in-process, `notBoundTo` single-agent-tab / tools-list / any-single-view). The Tools view is retained only as one usage instance — R10's list-local framing is explicitly superseded. The two persistence questions are cleanly separated: in-process navigation persistence is "intended" (directly supported by "跨所有导航位置"), process-restart persistence is `OPEN` with "no promise, not inferred from 'independent window'". The five-state vocabulary stays honest: `hover`/`unpinned`/`pinned` are `covenant-observed`, `minimized`/`resizable` are `chorus-design-extension` with empty `covenantVocabulary`, and `covenantReference.notLiterallyPresent` repeats that `.cvn-win` has no same-named window state. This is a design declaration, not an implemented window (`note` fields say so).

## 4. Counting — selection-independence ruling

**Accept.** D-234/R18 replaced the prior two-readable "expanded children not double-counted" rule (V1/V2) with a single decidable rule: group count = left-column bound groups (coarse group counts 1, atomic primitive counts as one group, fine-only binding shown under its parent); item count = ALL bound leaf items regardless of current selection, with coarse groups contributing all `expandsTo` children and duplicate leaf ids deduplicated. `selectionIndependent`, `coarseBindsAllChildren`, `dedupeByToolId` are all `true`. The derived example `Tools.3.4` is internally consistent: `primitive.read` + `chorus.evidence` + `chorus.task.create` yields 3 left groups (`primitive.read`, `chorus.evidence`, `chorus.task`) and 4 leaf items (`primitive.read`, `chorus.evidence.read`, `chorus.evidence.append`, `chorus.task.create`), and is flagged `derived-illustrative-not-live-data`. The earlier non-reproducible `Tools.3.7` remains in `labelExample` still flagged illustrative-only; since the derived example now demonstrates the rule, it is no longer a disambiguation blocker. Wording/font-size remains L6 (`counting.status=semantics-fixed-by-D-234-wording-pending-L6`).

## 5. Remaining visual ambiguities (carried forward, none blocking this design-only verdict)

| # | Ambiguity | Disposition |
|---|---|---|
| V3 | Fine-only binding (e.g. `chorus.evidence.read`) left-column presentation — parent group with one child vs operation as its own left row | R18/`counting.groups` gives "shown under its parent group (V3 default, L6 reviewable)"; ADR R23 + note §开放问题 list it as L6 visual复核 |
| Q18 | `Tools.<组数>.<项数>` final wording/font size (semantics now fixed by D-234) | `counting.status=...wording-pending-L6`; ADR R22/R23 — L6 |
| Q22 | Popover persistence across process restart (position/size/minimized) | `popoverInfrastructure.persistence.processRestart=OPEN`; ADR R23 Q22 — user ruling needed; do not infer from "independent window" |
| V4 | Selecting an `atomic` primitive: what populates the right column, and is its empty state distinct from "no group selected" | Carried from T-0027 §4; visual-design follow-up / L6 |
| V5 | Deselect/re-select, keyboard focus/selection, left-column hover vs popover `hover` state | Carried from T-0027 §4; L5/L6 interaction probe |
| V6 | Popover visual parameters (dimensions, z-index vs history overlays, tokens, `minimized` glyph, `resizable` handle) | Carried from T-0027 §4; Q19 covers persistence only — do not hard-code before L6 |
| V7 | `clicked` in both `unpinned` and `pinned` vocabulary; needs `w.pinned` discriminator stated at handoff | Carried clarification; now also covered by `counting`/state forbiddens but still worth a handoff note |
| V9 | `sourceTransparency` (agent vs role-template) has no visual treatment/token | Carried from T-0027 §4; "来自模板 ≠ 显式声明" must be perceivable, not just stored |

## 6. Boundary and non-claims

- This review approves only the **design specification** of commit `5ebb402`. It does not approve implementation, does not close the tools annotation, and does not validate that any tool is callable, displayed, approved, or verified. All 13 tools remain `verification: declared`; bindings are illustrative with `approvalRecorded=false`; `team/agent-bindings.json` was not created and `authoritativeSource.status=DEFINED-PATH-NOT-MATERIALIZED`.
- 验收 L5 (real DSH GUI script) and L6 (用户点检) remain outstanding across all three files and the commit message; Agent 不得替代 (AGENTS.md 验收阶梯). T-0024's voided L6 closure remains invalid per D-222. This review did not change any task status; T-0028 is **not** marked complete.
- Working tree contains unrelated modified/untracked harness, memory and trajectory artifacts; none were touched by this review and none are attributable to the `5ebb402` diff.
