---
reviewer: "design-lead"
task: "T-0026 (D-223 – D-227) — design review only, nothing modified"
review_task: "Independent design/information-architecture and state-semantics review of commit d0de91d732e8f7eb019a09525261ccde89e8d174 ('docs(design): revise tool registry design for D-223..D-227'), docs/design/0029-tool-registry.md, team/tools.json, evidence/AGENT-UI-ANNOTATIONS-001/d223-d227-tool-registry-revision-note.md, evidence/AGENT-UI-ANNOTATIONS-001/tool-registry-rulings-d223-d227.md and todo/decisions.md D-221..D-227 (with read-only checks of team/roles/manifest.json and the prior ADR-0027). Verify: D-223 coarse/fine hierarchy coherent; D-224 authoritative binding in team/roles/manifest.json with tools.json roleBindings illustrative; D-225 owner clear; D-226 unresolved toolId -> unknown with fixed reason and no fifth state; D-227 risk levels support user-approval escalation but are not presented as implemented gates; prior ADR body preserved as history; Q11–Q14 stated."
risk: R1 (design/schema registry only; declared-policy, no implementation gate)
verdict: approve
checklist:
  D-223_coarse_fine_hierarchy: pass
  D-224_authoritative_binding_and_illustrative: pass
  D-225_owner_ownership: pass
  D-226_unresolved_unknown_no_fifth_state: pass
  D-227_risk_escalation_not_fake_gate: pass
  prior_body_preserved_as_history: pass
  open_questions_Q11_Q14: pass
  scope: pass
  gate: pass
blockers: []
non_blocking_notes:
  - "N1 — escalation metadata placement: `escalation: optional-user-approval` / `autoAuthorize: false` sit on the 3 high-risk **operations** (chorus.decision.create, chorus.task.create, chorus.task.claim), not on the 2 high-risk **groups** (chorus.decision, chorus.task) that the illustrative `lead` binding actually uses. The top-level `riskModel` declares the policy and `enforcement` is explicitly non-gate, so nothing is misrepresented; but a resolver working from a coarse binding must derive escalation from expanded children. Ask M1/M2 to state that derivation rule explicitly when closing Q12 (trigger at bind time vs call time). Non-blocking for the design revision."
  - "N2 — unknown reasons are prose, not a closed machine-readable vocabulary: the ADR distinguishes '绑定 ID 未解析' / '注册表未加载' / '读取失败→failed', but only the first is a fixed field value. M2 four-state negative tests should assert the exact reason string, distinct reasons for the other two paths, and mutual exclusivity, so D-222's 'must give a reason, not just 未声明' discipline stays machine-verifiable. Non-blocking."
  - "N3 — append-only history reads awkwardly by design: historical §2 schema table and Q1–Q10 table still show pre-ruling fields/advice; closure lives in R6/R7, not in the old rows. Acceptable per the append-only intent; keep R6 as the single closure map and do not 'tidy' old tables in M1 without a Lead decision."
  - "N4 — GUI-less verification: this is a design-only review of JSON/markdown/diff. L5 real GUI and L6 user point-check remain outstanding; T-0024's L6 closure stays void (D-222). Do not claim tools are callable, shown, or verified."
  - "N5 — gate sequencing: this verdict is the design-lead half only. visual-designer and dev-reviewer gates and 验收 L0–L6 are separate; reviewer approval is not task acceptance. Do not mark T-0026 complete on this verdict."
  - "N6 — open-question triage: Q13 (who/when writes manifest toolIds) is the only item that gates the immediate M1 dispatch; Q11 (child counting) and Q12 (escalation trigger) are M2/future-gate details; Q14 is additive/non-breaking at this commit (the v1 `id` field has no declared pattern), so no R1 bump is triggered. None is a design defect in this revision."
reasons:
  - "D-223 (pass): team/tools.json declares hierarchy {granularityValues:[group,operation,atomic], coarseBindsAllChildren, fineBindsSingleOperation, roleMayBindEitherLevel, uiExpandsHierarchy}. Inventory is 4 atomic + 3 group + 6 operation = 13 entries, matching the ADR R1/R6 and revision-note claim. Each of the 3 groups has an expandsTo list whose targets all resolve to real operation ids; each of the 6 operations has a parent that resolves to a real group; capability tags of the fine items correspond one-to-one to the coarse groups' original capability tags; no new capability was introduced. Group riskLevelFrom points to the highest-risk child. Expansion is explicitly labelled display-only — it does not change toolIds declarations and does not imply a tool was called. Coherent and symmetric."
  - "D-224 (pass): ADR R2 pins the sole authoritative role→toolIds binding to team/roles/manifest.json roles.*.toolIds; tools.json roleBindings._status = 'illustrative-draft-not-authoritative' and authoritativeSource points to that manifest path (D-224 定稿). Read-only check of team/roles/manifest.json confirms all 12 roles still have no toolIds, and the commit does not touch it; the design honestly states real roles stay unknown until M1. No reverse-dependency on tools.json as a binding source."
  - "D-225 (pass): owner.maintainer = team-architect, owner.reviewer = Lead, gate = R1, basis = D-225, with a note that AGENTS.md write scopes are not expanded. Matches D-225's decision record and the user ruling trace. Ownership is clear and separated between daily maintenance and R1 gate review."
  - "D-226 (pass): unresolvedToolId = {state: unknown, reason: '绑定 ID 未解析', fabricateTool: false, silentSkip: false, fifthState: false}; ADR R4 and roleBindings._note repeat the same rule and keep the four states present/explicit-none/unknown/failed. Registry-not-loaded routes to unknown with its own reason, read failure to failed, so the fixed reason is not overloaded. No fifth state, no fabricated item, no silent deletion."
  - "D-227 (pass): riskModel has low/medium/high levels, highRiskEscalation = optional-user-approval, autoAuthorize = false, and enforcement = 'declared-policy-only-not-an-implementation-gate'; three high operations carry per-item escalation/autoAuthorize. ADR R5 states twice that this is a declared policy, not an execution gate, and that no interception/approval flow is implemented this round. riskLevel (grading) is kept distinct from tags.risk (labelling). Escalation is supported as a design capability without being falsely presented as an implemented gate (see N1 for the group-level metadata gap)."
  - "History preserved (pass): `git show --format= d0de91d` shows the ADR-0029 diff is additions only — a ruling banner, a '历史提案（pre-ruling）' marker on the open-questions table, the new R1–R8 裁决修订 section and a change-record row. §1–§6, the Q1–Q10 table and the original acceptance checklist are byte-unchanged. ADR-0027 is untouched and still cross-linked as history. The 9 deletions in the commit are all in tools.json (note/description/evidenceRef/authoritativeSource line replacements); the original 7 tool ids, kinds, source/verification and tags survive."
  - "Q11–Q14 (pass): ADR R7 table states all four with advice and impact; the revision note's '开放问题（承接 ADR 裁决修订 R7）' repeats all four; R8 acceptance item and the note's 约束 gate implementation on their ruling. R6 maps the closed historical questions Q1/Q2/Q3/Q6/Q9 consistently with the pre-ruling marker. No open question was silently dropped or pre-answered as implemented."
  - "Scope/evidence (pass): commit d0de91d touches exactly 3 files (M docs/design/0029-tool-registry.md, A evidence/AGENT-UI-ANNOTATIONS-001/d223-d227-tool-registry-revision-note.md, M team/tools.json); no product code, CSS, tests, todo, task status, index, manifest or other evidence changed. Commit message carries Decision: and Why: (L10). Independently re-parsed tools.json: schema chorus/tool-registry/v1, 13/13 unique ids, 0 dangling expandsTo/parent refs, verification=declared on 13/13, authority/illustrative fields as above."
evidence_refs:
  - "d0de91d732e8f7eb019a09525261ccde89e8d174 (commit metadata, Decision:/Why:, full diff)"
  - "docs/design/0029-tool-registry.md (:8 banner, :139-150 four states, :207-222 pre-ruling questions, :237-309 裁决修订 R1–R8, :310-315 change record)"
  - "team/tools.json (:12-18 owner, :19-27 hierarchy, :28-36 unresolvedToolId, :37-48 riskModel, :49-263 tools, :264-281 roleBindings)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/d223-d227-tool-registry-revision-note.md (:19-25 裁决落点, :34-40 设计取舍, :55-57 Q11–Q14)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/tool-registry-rulings-d223-d227.md (:9-15 用户原话)"
  - "todo/decisions.md (D-221..D-227, :215-221)"
  - "team/roles/manifest.json (read-only: 12 roles, no toolIds; unchanged by commit)"
  - ".chorus/reviews/REV-T-0026-dev-reviewer.md (sibling gate; cross-checked, not relied on)"
---

# REV-T-0026 — design-lead verdict (design / information-architecture and state semantics only)

> Scope: read-only review of commit `d0de91d`, ADR-0029, `team/tools.json`, the T-0026 revision note, the user-ruling trace and decisions D-221..D-227, with read-only cross-checks of `team/roles/manifest.json` and ADR-0027. **Nothing was modified** — no product code, CSS, tests, evidence, design doc, task status, manifest or other agent's review; this verdict file is the only write.
> Verdict: **approve** for design compliance. Zero blockers, all seven requested checks pass. Non-blocking notes N1–N6; **N1 (group-level escalation derivation), N2 (machine-checkable unknown reasons), N4 (L5/L6 outstanding) and N5 (remaining gates) are the items to watch.** This verdict does **not** mark T-0026 complete, close any annotation, or substitute for 验收 L0–L6.

## 1. Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | D-223 coarse/fine hierarchy coherent | pass | `hierarchy` flags all true; 4 atomic / 3 group / 6 operation = 13 ids; 3 `expandsTo` and 6 `parent` refs all resolve; fine capabilities map 1:1 to coarse capabilities; expansion declared display-only. |
| 2 | D-224 authoritative binding in manifest; tools.json illustrative | pass | ADR R2 + `roleBindings.authoritativeSource` → `team/roles/manifest.json (roles.*.toolIds)`; `_status: illustrative-draft-not-authoritative`; manifest read-only: 12 roles, no `toolIds`, untouched. |
| 3 | D-225 owner/ownership clear | pass | `owner` = maintainer team-architect / reviewer Lead / gate R1 / basis D-225, with explicit no-write-scope-expansion note; matches D-225 and the user ruling trace. |
| 4 | D-226 unresolved toolId → unknown + reason, no fifth state | pass | `unresolvedToolId` = unknown / 「绑定 ID 未解析」 / fabricate=false / silentSkip=false / fifthState=false; ADR R4 retains exactly four states and separates registry-not-loaded (unknown) from read failure (failed). |
| 5 | D-227 escalation supported, not a fake implemented gate | pass | `riskModel` = low/medium/high + optional-user-approval + autoAuthorize=false + `enforcement: declared-policy-only-not-an-implementation-gate`; per-item escalation on 3 high operations; ADR R5 states no interception/approval flow is implemented. Group-level metadata gap noted in N1. |
| 6 | Prior ADR body preserved as history | pass | ADR-0029 diff is additions only; §1–§6, Q1–Q10 table and original acceptance checklist byte-unchanged; ADR-0027 untouched and still cross-linked; 7 original tool entries preserved. |
| 7 | Q11–Q14 stated | pass | ADR R7 table and revision-note 开放问题 both list all four; R8 and 约束 gate implementation on them; R6 closes Q1/Q2/Q3/Q6/Q9 consistently. |

## 2. Non-blocking assessments

| Item | Assessment | Why acceptable / what to watch |
|---|---|---|
| N1 group vs operation escalation | Accept with M1/M2 action | The coarse bindings that real roles will use (`chorus.decision`, `chorus.task`) carry `riskLevel` but not per-item `escalation`; the policy is declared globally and children carry it, so no false "implemented gate" claim exists — but the resolver rule "binding a high-risk group inherits escalation from expanded children" must be written down when Q12 is closed. |
| N2 reason codes | Accept with test action | Only 「绑定 ID 未解析」 is a fixed field value; the other unknown/failed reasons are prose. M2 tests should pin exact strings and state exclusivity so D-222's "reason, not just 未声明" rule is machine-verifiable. |
| N3 append-only readability | Accept | Historical §2/Q1–Q10 rows intentionally remain pre-ruling; R6/R7 are the closure map. Do not rewrite old rows in M1 without a Lead decision. |
| N4 no GUI | Accept with gate | JSON/markdown/diff review cannot prove rendering; L5 + L6 remain mandatory and T-0024's voided closure is not reused. |
| N5 gate sequencing | Accept | Design-lead half only; visual-designer, dev-reviewer and 验收 L0–L6 are separate. Review ≠ acceptance. |
| N6 Q triage | Accept | Q13 gates M1 dispatch; Q11/Q12 are M2/future-gate details; Q14 is additive and needs no v1 bump at this commit. |

## 3. Design blockers

None. All seven requested checks pass at the design/schema/state-semantics level.

## 4. Notes for Lead (before/at closure)

- **N1** — Make the group→child escalation derivation explicit in the M1/M2 resolver spec when closing Q12; do not leave coarse bindings silently below the per-operation policy.
- **N2** — M2 negative-control tests: unresolved id → `unknown` with exact reason「绑定 ID 未解析」and the id listed; registry not loaded → `unknown` with a distinct reason; read failure → `failed`; four states mutually exclusive; no fabricated item.
- **N3** — Treat R6 as the authoritative closure map for the pre-ruling questions; preserve the historical rows.
- **N4** — At 验收 L5/L6, with real roles (currently no `toolIds`), confirm the unknown state actually shows its reason and no fake chips; keep T-0024's closure void.
- **N5** — Collect the sibling gates; do not mark T-0026 complete on this verdict.
- **N6** — Resolve Q13 (owner/timing of manifest `toolIds`) before dispatching M1; close Q11/Q12 by M2; record Q14 as "no bump; additive v1" unless an id pattern/strict validator is later introduced.

## 5. Boundary of this verdict

Per `docs/conventions/review-protocol.md` and AGENTS.md, this approves **design compliance only** and does not replace 验收 L0–L6 — especially 验收 L5 (real DSH GUI) and 验收 L6 (user point-check). All 13 registry entries remain `declared`, no tool is proven callable or shown, and the risk escalation is a declared policy rather than an implemented gate. **T-0026 was not marked complete by this review.**
