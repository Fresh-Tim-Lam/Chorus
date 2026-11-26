---
reviewer: "design-lead"
task: "T-0027 (D-228 – D-232) — design review only, nothing modified"
review_task: "Independent design / information-architecture and state-semantics review of commit 85a2890cdd55afcddf4039d470157dd4d8caa39c ('docs(design): revise tool registry to per-agent bindings and schema v2 (T-0027)'), docs/design/0029-tool-registry.md R9–R16, team/tools.json v2, evidence/AGENT-UI-ANNOTATIONS-001/d228-d232-tool-registry-v2-revision-note.md, evidence/AGENT-UI-ANNOTATIONS-001/tool-registry-rulings-d228-d232.md, and todo/decisions.md D-228..D-232, cross-checked against the prior T-0026 verdicts. Verify: D-228 per-agent authoritative bindings with role as template only; D-229 Tools.组数.项数 and two-column group/fine UI plus core popover states; D-230 binding-time approval; D-231 programmatic write after approval with revocation window and destruction; D-232 schema v2 with history; prior sections preserved as history; minimized/resizable honestly flagged as Chorus extension; Q15–Q19 stated."
risk: R1 (design/schema registry only; declared-policy, no implementation gate)
verdict: approve
checklist:
  D-228_per_agent_authoritative_role_template_only: pass
  D-229_tools_label_two_column_core_popover_states: pass
  D-230_binding_time_approval: pass
  D-231_programmatic_write_revocation_destruction: pass
  D-232_schema_v2_with_history: pass
  prior_sections_preserved_as_history: pass
  minimized_resizable_honestly_flagged_as_chorus_extension: pass
  open_questions_Q15_Q19: pass
  scope: pass
  gate: pass
blockers: []
non_blocking_notes:
  - "N1 — group-vs-operation approval inheritance (carries T-0026 N1 forward): per-item `escalation: user-approval-at-binding-time` / `autoAuthorize: false` now sit on the 3 high-risk operations, while the 2 high-risk groups that real coarse bindings actually use (chorus.decision, chorus.task) carry only `riskLevel: high`; the global `riskModel.approvalModel` declares binding-time / pass-if-approved. Nothing is misrepresented (enforcement remains declared-policy-only-not-an-implementation-gate), but the M1/M2 resolver rule 'binding a high-risk group inherits binding-time approval from its expanded children' must be written into the spec before Q15/Q16 close. Non-blocking for this design revision."
  - "N2 — reason-code granularity for the new D-230 path (extends T-0026 N2): D-230/R11 routes a call-time reference to an unapproved / revoked / rewritten binding into `unknown + reason`, and tools.json `unresolvedToolId.note` folds that into the fixed reason 「绑定 ID 未解析」. That string literally claims the ID is unresolved, which is false for a still-resolvable but unapproved binding, and D-222 requires unknown to explain WHY. Ask M2 to define distinct reason codes (unresolved-id / registry-not-loaded / unapproved-or-revoked / read-failure→failed) and pin the exact strings in negative-control tests, so a revoked binding is not mislabeled. Non-blocking: no implementation exists yet."
  - "N3 — approver identity is not yet pinned: the user rulings and R11/R12 say 提用户拍板 (user approval), while Q19 still lists '审批由用户还是 Lead 执行？' as open. Harmless while nothing is implemented; Q19 must separate who approves from who executes the programmatic write before M1 dispatch."
  - "N4 — append-only readability is intentional (carries T-0026 N3): the historical §2 v1 field table, Q1–Q10 table and R1–R8 rows still read pre-ruling; closure lives in R14 (and R6 for the earlier round) plus the ⚠ override markers at §2/R2/R5/R7. Keep R14 as the single closure map for this round; do not tidy old rows in M1 without a Lead decision."
  - "N5 — no GUI evidence: this is a design-only review of markdown/JSON/diff. L5 real GUI and L6 user point-check remain outstanding; T-0024's L6 closure stays void (D-222). Do not claim tools are callable, shown, approved or verified."
  - "N6 — gate sequencing: this verdict is the design-lead half only. visual-designer and dev-reviewer gates and 验收 L0–L6 are separate; reviewer approval is not task acceptance. Do not mark T-0027 complete on this verdict."
  - "N7 — R1 gate on the version bump: AGENTS.md §0.5 L2/L5 classes 改 schema as R1 ('Lead 亲跑门禁并贴输出'). This commit is a declared design draft with no consumer and an explicit major-version fork (no silent v1 read), so design review is clean; Lead should still record whether an R1 gate entry is required for the v1→v2 bump itself and attach the gate output at implementation time."
  - "N8 — open-question triage: Q15 gates M1 (authoritative per-agent store undefined, so real agents stay unknown until resolved); Q16/Q17 gate revocation-window implementation; Q18 is L6 wording; Q19 is UI persistence plus approver identity. None is a design defect in this revision; all five are stated in ADR R15, the revision note, and gated by R16 / 约束."
reasons:
  - "D-228 (pass): ADR R9 pins the authoritative `agent → toolIds` key to the agent instance; `team/roles/manifest.json` role `toolIds` is demoted to a default/composition template with no authority over any concrete agent. tools.json `bindingModel` = {authority: per-agent, bindingKey: agent.id, roleAuthoritative: false, roleAsTemplate: default-and-composition-template-only, supersedes: 'D-224/R2 …'}, `authoritativeSource.status = OPEN` (Q15), resolution order starts at agent.id and marks role-template fallback with source transparency; `agentBindings` and `roleBindings` both carry `_status: illustrative-draft-not-authoritative` and `approvalRecorded: false`. R14 marks D-224/R2 SUPERSEDED and §4/roleBindings.authoritativeSource REFRAMED. Manifest was not touched."
  - "D-229 (pass): `uiModel.label = Tools.<组数>.<项数>` with an `illustrative-only-not-live-data` example; `counting` defines groups (left column, atomic as single group) and items (expanded children not double-counted, inherits Q11) with `status: pending-L6-confirmation`; `layout.type = two-column` (left groups, right fine items of clicked group, `rightInitial: empty`); `detailPopover.isCoreDesign = true`, five states hover/unpinned/pinned/minimized/resizable, `clicked` folded into unpinned rather than a sixth tool state; popover persistence left OPEN (Q19). ADR R10 mirrors all of this."
  - "D-230 (pass): `riskModel.approvalModel` = {approvalPoint: binding-time, callTimePolicy: pass-if-binding-approved, perCallPrompt: false, supersedes: D-227/R5 + R7 Q12} with `enforcement: declared-policy-only-not-an-implementation-gate`; unapproved/revoked bindings at call time route to unknown + reason instead of silent pass. ADR R11 explicitly SUPERSEDES the 'binding-or-call' trigger and fixes approval at binding time."
  - "D-231 (pass): `bindingLifecycle` = {writeAfterApproval: programmatic-immediate, states: pending-approval→approved→written→revocation-window→destroyed, enforcement: declared-design-not-implemented}; `revocationWindow.duration = null`, `storage = null`, `status = explicit-open-parameter` (Q16/Q17) — no invented seconds/TTL/location; `destruction.target = review-item` with a constraint not to delete decision/evidence audit records (L10, AGENTS.md §6); note states programmatic write does not change `verification: declared` or constitute a T-0024-style 'implemented' claim."
  - "D-232 (pass): `schema = chorus/tool-registry/v2`, `schemaHistory.supersedes = chorus/tool-registry/v1` with basis D-232 and an explicit note that old readers must not silently read v2 as v1; §2's v1 field table is flagged as historical and Q14 is closed; the version bump is recorded as R1 (Lead gate). Independent parse: JSON valid; 13/13 unique ids; all `verification = declared`, all `source = registry`; granularity 4 atomic / 3 group / 6 operation; 0 dangling `expandsTo`/`parent` refs and 0 dangling role/agent binding refs."
  - "Prior sections preserved as history (pass): `git show 85a2890` shows the ADR diff is 108 insertions / 0 deletions — §1–§6, Q1–Q10, the original acceptance checklist, R1–R8 and the change record are byte-unchanged, with override markers added at §2/R2/R5/R7 and a new R9–R16 + R14 closure map + change-record row. The 19 deletions in the commit are all inside tools.json and are note/description/evidenceRef/escalation/authoritativeSource line replacements; no tool entry was removed (7 original group/atomic + 6 operations survive). ADR-0027 remains untouched as history."
  - "minimized/resizable honesty (pass): both popover states carry `source: chorus-design-extension`, empty `covenantVocabulary`, and descriptions stating the Covenant viewer has no same-named popover state (only nav-collapsed, textarea{resize:vertical}, window resize handler, .cvn-win fixed 360px) and must not be written as a Covenant-implemented state. `covenantReference.notLiterallyPresent` lists both. ADR R10's table makes the same distinction; hover/unpinned/pinned are labelled `covenant-observed` with real tokens (HOVER_CLOSE_MS=120, w.pinned, .pin-btn.on, closeUnpinned())."
  - "Q15–Q19 (pass): ADR R15 table states all five with 本 ADR 口径 and 影响; the revision note's 开放问题（承接 ADR R15）repeats all five; R16 acceptance item and the note's 约束 gate implementation on them ('Q15–Q19 在 M1 实现前有拍板记录'). No open question was silently pre-answered as implemented; Q15 authority remains OPEN."
  - "Scope/evidence (pass): `git diff-tree --name-status -r 85a2890` = exactly 3 files (M docs/design/0029-tool-registry.md, A evidence/AGENT-UI-ANNOTATIONS-001/d228-d232-tool-registry-v2-revision-note.md, M team/tools.json); no src/, CSS, tests/, todo/, task-status, index, manifest or prior evidence edits. Working tree for these files matches the commit. Commit message carries both `Decision:` and `Why:` (L10). The revision note is explicitly design-trace-not-acceptance evidence and cites the user-ruling trace and D-228..D-232."
evidence_refs:
  - "85a2890cdd55afcddf4039d470157dd4d8caa39c (commit metadata, Decision:/Why:, full diff: 3 files, +370/-19; ADR +108/-0)"
  - "docs/design/0029-tool-registry.md (:9 T-0027 banner, :73 §2 override marker, :257 R2 override marker, :279 R5 override marker, :302 R7 disposition, :319-415 R9–R16, :419-423 change record)"
  - "team/tools.json (:2-22 schema/schemaHistory/revision, :48-88 riskModel+bindingModel, :89-166 uiModel, :167-186 bindingLifecycle, :187-401 tools, :402-452 roleBindings/agentBindings)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/d228-d232-tool-registry-v2-revision-note.md (:19-25 裁决落点, :27-33 supersession, :35-41 Covenant 只读核对, :70-72 Q15–Q19)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/tool-registry-rulings-d228-d232.md (:9-15 用户原话)"
  - "todo/decisions.md (D-228..D-232, :222-226)"
  - ".chorus/reviews/REV-T-0026-design-lead.md and .chorus/reviews/REV-T-0026-dev-reviewer.md (prior verdicts; cross-checked for carried-forward N1/N2/N3/N4 and gate discipline)"
---

# REV-T-0027 — design-lead verdict (design / information-architecture and state semantics only)

> Scope: read-only review of commit `85a2890`, ADR-0029 R9–R16, `team/tools.json` v2, the T-0027 revision note, the user-ruling trace and decisions D-228..D-232, cross-checked against the T-0026 verdicts. **Nothing was modified** — no product code, CSS, tests, evidence, design doc, task status, manifest, prior review or index; this verdict file is the only write.
> Verdict: **approve** for design compliance. Zero blockers; all eight requested checks pass. Non-blocking notes N1–N8; watch **N1** (group→child binding-time approval derivation), **N2** (distinct reason code for unapproved/revoked bindings so D-222's "explain why" holds), **N3** (who approves vs who writes), **N5** (L5/L6 outstanding) and **N6/N7** (remaining gates, including the R1 record for the v1→v2 bump). This verdict does **not** mark T-0027 complete, close any annotation, or substitute for 验收 L0–L6.

## 1. Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | D-228 per-agent authoritative bindings; role template only | pass | `bindingModel` = per-agent / bindingKey `agent.id` / `roleAuthoritative: false` / role as default-composition template; `authoritativeSource.status = OPEN` (Q15); both `agentBindings` and `roleBindings` illustrative, `approvalRecorded: false`; ADR R9 + R14 mark D-224/R2 SUPERSEDED; manifest untouched. |
| 2 | D-229 `Tools.组数.项数` + two-column UI + core popover states | pass | `uiModel.label`, illustrative `Tools.3.7`, counting groups/items pending L6, `layout.two-column` with empty right until selection, `detailPopover.isCoreDesign: true` and 5 states; `clicked` folded into `unpinned`, no sixth tool state; ADR R10 mirrors. |
| 3 | D-230 binding-time approval | pass | `approvalPoint: binding-time`, `callTimePolicy: pass-if-binding-approved`, `perCallPrompt: false`, supersedes D-227/R5 + Q12; unapproved/revoked binding at call time → unknown + reason; `enforcement` still declared-policy-only; ADR R11. |
| 4 | D-231 programmatic write + revocation window + destruction | pass | `writeAfterApproval: programmatic-immediate`; 5 states; `revocationWindow.duration/storage = null` + `explicit-open-parameter`; `destruction.target = review-item` with no-delete-audit-records constraint; ADR R12. |
| 5 | D-232 schema v2 with history | pass | `schema = chorus/tool-registry/v2`, `schemaHistory.supersedes = v1`, no silent v1 read, §2 v1 table flagged historical, Q14 closed; ADR R13. |
| 6 | Prior sections preserved as history | pass | ADR diff +108/−0; §1–§6, Q1–Q10, original checklist, R1–R8 byte-unchanged with ⚠ override markers at §2/R2/R5/R7; R14 closure map; tools.json's 19 deletions are text replacements only, all 13 tool entries survive. |
| 7 | `minimized` / `resizable` honestly flagged as Chorus extension | pass | Both `source: chorus-design-extension`, empty `covenantVocabulary`, explicit "Covenant 无同名小窗状态 / 不得写成已实现"; `covenantReference.notLiterallyPresent` lists both; ADR R10 table identical. |
| 8 | Q15–Q19 stated | pass | ADR R15 table + revision-note 开放问题 both list all five; R16 and 约束 gate implementation before M1; Q15 remains OPEN, no open question pre-answered as implemented. |

## 2. Non-blocking assessments

| Item | Assessment | Why acceptable / what to watch |
|---|---|---|
| N1 group→child approval inheritance | Accept with M1/M2 action | High-risk groups used by coarse bindings carry `riskLevel: high` but no per-item `escalation`; global `approvalModel` declares the policy and children carry it — no false "implemented gate". Write the inheritance rule into the resolver spec when closing Q15/Q16. |
| N2 reason codes for unapproved/revoked bindings | Accept with M2 test action | The fixed reason 「绑定 ID 未解析」 is reused for the D-230 unapproved-binding path, where the ID is actually resolved; pin distinct strings so D-222's "reason, not just 未声明" rule stays truthful and machine-checkable. |
| N3 approver identity | Accept with Q19 action | Rulings imply user approval; Q19 lists approver as open. Pin who approves vs who executes the programmatic write before M1. |
| N4 append-only readability | Accept | Historical rows are intentionally pre-ruling; R14 (and R6 for the prior round) are the closure maps. Do not rewrite old rows without a Lead decision. |
| N5 no GUI | Accept with gate | Markdown/JSON/diff review cannot prove rendering; L5 + L6 remain mandatory; T-0024's voided closure is not reused. |
| N6 gate sequencing | Accept | Design-lead half only; visual-designer, dev-reviewer and 验收 L0–L6 are separate. Review ≠ acceptance. |
| N7 R1 gate on schema bump | Accept with Lead action | Design draft with no consumer and explicit v2 fork is clean, but 改 schema is R1 per L2/L5; record the gate decision/output at implementation time. |
| N8 question triage | Accept | Q15 gates M1; Q16/Q17 gate revocation implementation; Q18 is L6 wording; Q19 is UI persistence + approver. None is a design defect. |

## 3. Design blockers

None. All eight requested checks pass at the design/schema/state-semantics level.

## 4. Notes for Lead (before/at closure)

- **N1** — In the M1/M2 resolver spec, state explicitly that binding a high-risk group inherits binding-time approval from its expanded children; do not leave coarse bindings silently below the per-operation policy.
- **N2** — M2 negative-control tests: unresolved id → `unknown` with exact reason「绑定 ID 未解析」and the id listed; registry not loaded → `unknown` with a distinct reason; unapproved/revoked binding → `unknown` with a reason that does not falsely say "ID unresolved"; read failure → `failed`; four states mutually exclusive; no fabricated item.
- **N3** — Resolve Q19's approver-vs-writer split before dispatching the review/approval task; do not let "提用户拍板" and an open approver field drift into an implemented flow.
- **N4** — Treat R14 as the authoritative closure map for D-228..D-232 vs history; preserve the override-marked old rows.
- **N5** — At 验收 L5/L6, with real per-agent bindings (authoritative store still undefined), confirm the source transparency (agent vs role-template) and the five popover states actually render, with `minimized`/`resizable` presented as Chorus extensions; keep T-0024's closure void.
- **N6** — Collect the sibling gates (visual-designer, dev-reviewer) and 验收 L0–L6; do not mark T-0027 complete on this verdict.
- **N7** — Decide/record whether the v1→v2 schema bump itself needs an R1 gate entry and attach the gate output; the fork is explicit and no consumer silently reads v2 as v1.
- **N8** — Close Q15 before M1 dispatch (real agents stay unknown until the authoritative per-agent store exists); close Q16/Q17 before implementing the revocation window; Q18 at L6; Q19 before the approval flow.

## 5. Boundary of this verdict

Per `docs/conventions/review-protocol.md` and AGENTS.md, this approves **design compliance only** and does not replace 验收 L0–L6 — especially 验收 L5 (real DSH GUI) and 验收 L6 (user point-check). All 13 registry entries remain `declared`, no tool is proven callable or shown, no binding is proven approved, and the binding-time approval / programmatic write / revocation lifecycle are declared designs rather than implemented gates. **T-0027 was not marked complete by this review.**
