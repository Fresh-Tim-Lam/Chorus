---
reviewer: "design-lead"
task: "T-0035 / D-238 — design-lead review only, nothing modified"
review_task: "Independent read-only design review of commit 460e564217250f75eab617c4799f9e5624b91e18 ('feat(bindings): add programmatic bindings writer and apply D-238 matrix'), src/team-bindings/writer.ts, src/team-bindings/d238.ts, src/team-bindings/README.md, team/agent-bindings.json, evidence/AGENT-UI-ANNOTATIONS-001/t0035-bindings-writer.md, evidence/AGENT-UI-ANNOTATIONS-001/per-agent-bindings-approval-d238.md, docs/design/0029-tool-registry.md (ADR-0029 R11/R17/R19/R21/R23), team/tools.json and todo/decisions.md D-230/D-233/D-235/D-238. Verify: (1) applied 12-agent matrix equals the user-approved D-238 matrix; (2) high-risk approval point is binding-time with decisionRef D-238; (3) authoritativeness remains per-agent with no role-template fallback; (4) source transparency / bindingSource remains 'agent'; (5) no runtime-verified claim; (6) audit/rollback design consistent with D-233/D-235; (7) Q20/Q21/Q22/Q23 remain open and are not falsified."
risk: R1 (authoritative store materialization + schema/binding semantics; Lead must re-run gates herself)
verdict: approve
checklist:
  matrix_matches_user_approved_d238: pass
  high_risk_binding_time_approval_decisionref_d238: pass
  per_agent_authority_no_role_template_fallback: pass
  source_transparency_bindingsource_agent: pass
  no_runtime_verified_claim: pass
  audit_rollback_consistent_d233_d235: pass
  q20_q21_q22_q23_open_not_falsified: pass
  scope: pass
  evidence: pass
  gate: pass
  regression: pass
blockers: []
non_blocking_notes:
  - "N1 — audit/revision history carries a metadata-wording replay: 24 audit records (12 initial applies + 12 metadata-correction replays) and revisions[agentId] = [{entry:null},{entry:<bound>}]. The first rollbackAgentBinding therefore restores the same bound entry (a binding-level no-op) and a second rollback is needed to reach no-binding. This is honest LIFO behaviour and the evidence discloses it (§3, §6.3); it is not a contract violation. If a clean 'one apply = one audit' history is required, Lead must decide whether to rollback-then-replay via the same API (which appends further audit, never deletes history)."
  - "N2 — approval timestamp provenance: D238_APPROVAL_TS (2026-11-27T03:16:33.079Z) is taken from the lead-verdict entry in dispatch-log.jsonl that records the user's D-238 approval, not from a separately timestamped user-approval artifact (per-agent-bindings-approval-d238.md has no ts). The writer requires caller-supplied approval and does not fabricate it; this is acceptable, but the provenance should be stated when the approval-flow task (Q23) is designed."
  - "N3 — perAgentEntrySchema still documents an optional roleTemplate field (出处标注, '永不权威'). The writer never writes it and the resolver never reads it, so no fallback exists today; keep it as a non-authoritative provenance slot only and do not let it become a source of authority."
  - "N4 — gates are executor self-report only (pnpm test/typecheck/build/check), with acceptance L0–L4 Lead re-run, L5 real DSH GUI and L6 user point-check still outstanding; no tool is proven callable or runtime-verified. Review ≠ acceptance; T-0035 must not be marked complete on this verdict."
  - "N5 — R1 gate record: this commit materializes the authoritative store and changes binding facts (zero→12). Keep the commit's Decision:/Why: record (present) and have Lead attach her own gate output at closure."
  - "N6 — this is the design-lead half only; visual-designer and dev-reviewer gates are separate; do not count this verdict as quorum for them."
reasons:
  - "Check 1 (matrix, pass): compared the user-approved enumeration in todo/decisions.md D-238 (line 232) against D238_MATRIX (d238.ts:13-26) and agents{} in team/agent-bindings.json (:83-266), shorthand mapped to exact ids (read=primitive.read, write=primitive.write, edit=primitive.edit, grep=primitive.grep, evidence.read=chorus.evidence.read, evidence.append=chorus.evidence.append, decision.create=chorus.decision.create, decision.wait=chorus.decision.wait, task.create=chorus.task.create, task.claim=chorus.task.claim). All 12 ids and all per-agent tool sets match exactly: lead 8, dev-implementer 8, dev-reviewer 4, docs-curator 6, design-lead 3, visual-designer 3, todo-curator 8, slow-leader 4, markdown-porter 5, team-architect 10, product-architect 7, open-source-researcher 3. t0035 test :165-178 pins the same 12-entry object; test :226-227 asserts the materialized store.keys/toolIds equal D238_MATRIX. No extra agent was bound; Object.keys(agents) is exactly the 12 D-238 ids."
  - "Check 2 (binding-time, pass): ADR-0029 R11 (line 369-374) + D-230 fix the approval point to binding-time only, SUPERSEDING R5/Q12's two-trigger idea, with call-time放行 per already-approved binding and declared-only enforcement. writer.ts implements this at write time: isHighRisk (riskLevel==='high' && autoAuthorize!==true, :151-153) and validateApprovals (:156-168) require caller-supplied {state:'approved', decisionRef:'D-238', ts, actor:'user'} and otherwise throw HIGH_RISK_NOT_APPROVED before any disk mutation; only 3 fine items qualify (chorus.decision.create / chorus.task.create / chorus.task.claim, confirmed against tools.json riskLevel=high + autoAuthorize=false). D238_APPROVALS (d238.ts:31-35) carries exactly those 3 with DECISION_REF = 'D-238' (:16). The writer rejects any decisionRef other than D-238 (DECISION_REF_NOT_APPROVED, :209) and never synthesizes approvals. 9 approvals land (lead 3 / dev-implementer 2 / todo-curator 1 / team-architect 3), matching evidence §3 and the store."
  - "Check 3 (per-agent authority, pass): writer.ts rejectRoleTemplateAuthority (:123-129) hard-fails on roleTemplate/bindingSource/role/roleBindings inputs with ROLE_TEMPLATE_NOT_AUTHORITATIVE; all writes are keyed by exact agent.id (validateAgentId :116-121, reserved keys rejected). Store authority (:16-30) declares the sole authoritative落点 with centralized programmatic-write/audit/rollback and SUPERSEDES tools.json agentBindings/roleBindings and manifest role toolIds; ADR-0029 R17 (:437-453) and tools.json (:148, :598-600, :618-620) keep those as illustrative templates. The read-only resolver (src/desktop/renderer/shell/content/agent-bindings.js:121-169) reads only the authoritative store and returns BINDING_ABSENT (unknown) when the key is missing — no role-template fallback exists. t0035 tests :67-76 exercise the rejection paths."
  - "Check 4 (bindingSource, pass): writer.ts:215 always writes { toolIds, bindingSource: 'agent' }, with approvals added only for high-risk fine items (:216). All 12 entries in team/agent-bindings.json carry \"bindingSource\": \"agent\" (lead :95, dev-implementer :125, dev-reviewer :146, docs-curator :157, design-lead :165, visual-designer :173, todo-curator :186, slow-leader :202, markdown-porter :212, team-architect :227, product-architect :256, open-source-researcher :264) and so do all rollback snapshots (:648-939). The resolver labels present/explicit-none views 'agent' (agent-bindings.js:90). No bindingSource='role-template' is materialized."
  - "Check 5 (no runtime-verified claim, pass): tools.json has 13 unique ids, every tools[].verification = 'declared' and top-level status = 'declared-not-runtime-verified'; the three high-risk items are declared with autoAuthorize=false. grep found 16 'runtime-verified' occurrences, all in negations/prose ('declared-not-runtime-verified', '未 runtime-verified'), none as a verification value. Store verification (:77-81) = registryTools 'declared-not-runtime-verified', bindings 'declared-12-agent-bindings-9-approvals-not-runtime-verified', fabricatedApproval false; d238.ts meta (:52-56) and writer.ts refreshDerived (:170-181) keep the same wording. t0035 test :22-27 + :232 performs an exact-value (not substring) claim check over the store and passes; t0029 test was updated consistently to assert the 'not-runtime-verified' string."
  - "Check 6 (audit/rollback, pass): D-233/R17 fixes one centralized store with programmatic write/audit/rollback; writer.ts:79-88 atomic temp-file+rename, :183-201 commit appends exactly one 7-field audit record ({ts,actor,agentId,action,toolIds,decisionRef,sha256}) with sha256 over canonical agents after the write, :224-240 rollback restores a revision through the same atomic/audit path and never deletes history (NO_ROLLBACK_TARGET when no snapshot), :203-222 all validation before any mutation. Store writeAuditRollback (:51-76) mirrors this: appendOnlyAudit/centralized true, neverDelete includes decision/evidence/constraint/L10-audit/superseded history, and boundedRetention (D-235/R19) keeps auditRetentionTtl/auditMaxRecords/auditMaxBytes/archiveLocation/archiveFormat null + explicit-open-parameter with infiniteRetention=false. hide≠delete and 'destroy only the review item' discipline is preserved. t0035 tests :119-159 verify seven-field append-only audit, reproducible digest, rollback-to-null and no temp-file residue. See N1."
  - "Check 7 (Q20–Q23 open, pass): ADR-0029 R23 (:536-545) records Q20 (TTL/caps), Q21 (archive location/format), Q22 (popover restart persistence), Q23 (approver/writer split) as OPEN; R19 (:472) and R20 (:483) say numbers were not derived from rulings and JSON stays null. Store boundedRetention (:65-75) keeps all five fields null + explicit-open-parameter and infiniteRetention false. evidence t0035 §6 (:59-60) restates all four as open and explicitly says the writer's actor='user'+decisionRef='D-238' is only a machine-checkable condition, not a governance ruling; d238.ts note (:57) repeats 'Q20/Q21/Q22/Q23 仍为开放参数'. No field pre-answers a number, names an approver beyond the caller-supplied record, or claims restart persistence; nothing is falsified."
  - "Scope/evidence (pass): commit 460e564 carries Decision:/Why: (L10) and touches exactly 9 files (src/team-bindings/{README.md,writer.ts,d238.ts}, team/agent-bindings.json, t0035 + t0029 tests, t0035 evidence + evidence README, src/README.md). tools.json is NOT in the commit (verified by git diff-tree); all 13 tools remain byte-stable declared. The two extra files beyond the original write-domain (t0029 assertion update, src/README.md index line) were pre-disclosed to Lead in the evidence §1/§6 and are required by check/tests; writer.ts/d238.ts are 250/58 lines (<300), README has five sections, consistent with L12/G3/G8. No design doc, task status, manifest, prior evidence or index was altered by this review."
evidence_refs:
  - "460e564217250f75eab617c4799f9e5624b91e18 (commit metadata: Decision:/Why:, 9 files, tools.json absent from diff)"
  - "src/team-bindings/writer.ts (:15-17 DECISION_REF/STORE_SCHEMA, :123-129 rejectRoleTemplateAuthority, :131-168 exact-id/fine-item + high-risk approval, :170-181 refreshDerived, :183-201 commit/audit, :203-240 write + rollback, :242-249 applyApprovedMatrix)"
  - "src/team-bindings/d238.ts (:13-26 12-agent matrix, :28-35 approval ts + three high-risk approvals, :38-58 store meta incl. Q20-Q23 note)"
  - "team/agent-bindings.json (:16-30 authority, :51-76 write/audit/rollback + boundedRetention nulls, :77-81 verification, :83-266 12 agents with bindingSource=agent and 9 approvals, :268-647 24 audit records, :648-939 revisions)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0035-bindings-writer.md (:14-22 written files/scope, :26-33 API contract, :35-39 matrix application, :41-48 self-reported gates, :50-63 not-done/open parameters)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/per-agent-bindings-approval-d238.md (:9-19 approval, :23-38 '封装好的接口' and writer requirements)"
  - "todo/decisions.md (D-230 :224, D-233 :227, D-235 :229, D-237 :231, D-238 :232)"
  - "docs/design/0029-tool-registry.md (R11 :369-374, R17 :437-453, R19 :463-473, R20 :475-483, R21 :485-498, R23 :536-545)"
  - "team/tools.json (:8-9 declared-not-runtime-verified, :148/:598-600/:618-620 authority supersession, :369-377 boundedRetention, :380-594 13 declared tools)"
  - "tests/unit/t0035-bindings-writer.test.ts (:46-104 validation/approval, :106-160 audit/rollback, :162-234 matrix + store invariants, :236-246 budgets)"
  - "src/desktop/renderer/shell/content/agent-bindings.js (:90 bindingSource=agent, :121-169 resolver with no role-template fallback)"
  - ".chorus/reviews/REV-T-0028-design-lead.md (prior verdict; B1/B4 carried into this round's N1/N2)"
---

# REV-T-0035 — design-lead verdict (design / authority & audit semantics only)

> Scope: read-only review of commit `460e564`, the bindings writer (`writer.ts`), the D-238 matrix data (`d238.ts`), the materialized authoritative store (`team/agent-bindings.json`), the T-0035 implementation evidence, the user-approval evidence, ADR-0029 (R11/R17/R19/R21/R23), `team/tools.json`, decisions D-230/D-233/D-235/D-238 and the T-0035 tests. **Nothing was modified** — no product code, tests, evidence, design doc, store, task status or prior review; this verdict file is the only write.
> Verdict: **approve** for design compliance. Zero blockers; all seven requested checks pass. Non-blocking notes N1–N6; watch **N1** (audit/revision replay affects rollback depth) and **N2** (approval-ts provenance). This verdict does **not** mark T-0035 complete, close any annotation, prove any tool callable, or substitute for 验收 L0–L6.

## 1. Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Applied 12-agent matrix = user-approved D-238 matrix | pass | D-238 enumeration (decisions.md:232) mapped to exact ids matches `D238_MATRIX` (d238.ts:13-26) and store `agents{}` (:83-266) id-for-id and tool-for-tool; no extra/missing agent; t0035 test :165-178, :226-227 pins it. |
| 2 | High-risk approval point = binding-time, decisionRef D-238 | pass | R11/D-230 fix binding-time only; writer `isHighRisk`+`validateApprovals` (:151-168) require caller-supplied `{approved,D-238,ts,user}` pre-write; only 3 fine items; `DECISION_REF_NOT_APPROVED` on any other ref; 9 approvals land. |
| 3 | Per-agent authority, no role-template fallback | pass | `rejectRoleTemplateAuthority` (:123-129); exact `agent.id` keys; store authority + ADR R17 + tools.json demote templates; resolver reads only store, absent key → `unknown/BINDING_ABSENT`; no fallback implemented. |
| 4 | Source transparency / `bindingSource` = agent | pass | writer always writes `bindingSource:'agent'` (:215); all 12 entries + all snapshots carry it; resolver labels present/explicit-none as `agent`; no `role-template` materialized. |
| 5 | No runtime-verified claim | pass | 13 tools all `declared`; every 'runtime-verified' string is a negation; store verification 'not-runtime-verified', `fabricatedApproval:false`; exact-value claim test passes. |
| 6 | Audit/rollback consistent with D-233 / D-235 | pass | Centralized atomic write, one 7-field append-only audit per mutation, rollback via same entry with snapshots and no history deletion; `boundedRetention` params null + open, `infiniteRetention:false`. See N1. |
| 7 | Q20/Q21/Q22/Q23 open, not falsified | pass | ADR R23 + R19/R20 say OPEN; store retention fields all null + `explicit-open-parameter`; evidence §6 restates all four; writer's `actor='user'`+`decisionRef` is only a machine-checkable condition, not a governance answer. |

## 2. Non-blocking assessments

| Item | Assessment | Why acceptable / what to watch |
|---|---|---|
| N1 audit/revision replay | Accept with Lead decision | 24 audits (12 + 12 replay) and `[null, bound]` snapshots make the first rollback binding-level no-op; honest but not clean. If purity matters, rollback+replay via API (appends history, deletes nothing). |
| N2 approval-ts provenance | Accept with Q23 action | ts comes from the lead-verdict that recorded user approval; the approval evidence has no own ts. State the source when designing the approval flow. |
| N3 documented roleTemplate slot | Accept, keep non-authoritative | Store schema mentions an optional `roleTemplate` provenance field; writer never writes and resolver never reads it — no fallback today. |
| N4 gates / L5–L6 | Accept with gate | Gates are self-reported; Lead must re-run L0–L4, L5 real DSH GUI and L6 point-check remain; review ≠ acceptance. |
| N5 R1 gate record | Accept with Lead action | Commit has `Decision:`/`Why:` (L10); attach Lead's own gate output at closure for this authoritative-store materialization. |
| N6 sibling gates | Accept | design-lead half only; visual-designer and dev-reviewer verdicts and 验收 L0–L6 are separate. |

## 3. Design blockers

None. All seven requested checks pass at the design/authority/audit-semantics level. The D-238 matrix is faithfully materialized through the encapsulated writer, the approval point is binding-time with a reviewable D-238 `decisionRef`, authority is per-agent without a role-template fallback, `bindingSource` stays `agent`, no claim is upgraded to `runtime-verified`, audit/rollback follows D-233/D-235, and Q20–Q23 stay open.

## 4. Notes for Lead (before/at closure)

- **N1** — Decide whether the 24-record/2-snapshot history is acceptable; if a clean single-apply history is required, do rollback+replay *through the API* and attach the resulting audit — never hand-edit the JSON.
- **N2** — When Q23 is resolved, pin the approval record's own timestamp/source so the machine-checkable `actor='user'` condition is grounded in an explicit user-approval artifact.
- **N3** — Keep `roleTemplate` as provenance-only; no role-template authority or fallback may be introduced in the approval-flow / resolver tasks.
- **N4** — Re-run 验收 L0–L4 yourself and attach output; L5 real DSH GUI + L6 user point-check remain outstanding; do not treat tool bindings as runtime capability.
- **N5** — Record the R1 gate for this authoritative-store change and attach output at closure.
- **N6** — Collect the sibling gates (visual-designer, dev-reviewer); do not mark T-0035 complete on this verdict.

## 5. Boundary of this verdict

Per `docs/conventions/review-protocol.md` and AGENTS.md, this approves **design/authority/audit compliance only** and does not replace 验收 L0–L6 — especially 验收 L5 (real DSH GUI) and 验收 L6 (user point-check). All 13 registry tools remain `declared`; no tool is proven callable, no binding is proven runtime-enforced, and the retention/popover/approval-lifecycle parameters remain declared or open. **T-0035 was not marked complete by this review.**
