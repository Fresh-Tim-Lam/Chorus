---
reviewer: "design-lead"
task: "T-0049 / D-248 / D-249 — design-lead review only; no task completion, no product code; nothing modified except this verdict"
review_task: "Independent design-lead review of commit a8e6fcc (docs(registry): T-0049 declared tool detail fields per D-248) against team/tools.json declaredDetailFields + 13 tools[].usage, ADR-0029 R27–R29, evidence AGENT-UI-ANNOTATIONS-001/t0049-tool-detail-fields.md, the user-quote note D-247/D-248, D-248/D-249 in todo/decisions.md, and review-protocol.md. Check: five declared fields convey tool purpose and general agent usage; all content declared/readonly/missing=未记录; usage wording cannot read as a real runtime invocation; no agent-bindings source; no runtime-verified claim; no fabrication; R27–R29 authority/render contract coherent; field order & density left to visual/L6; no product code."
risk: "R1-design-review only — schema-semantic addition kept at v2; Lead gates recorded green (D-249 / lead-verdict); no implementation, no task closure, no acceptance substitution"
verdict: approve
checklist:
  five_fields_purpose_and_usage: pass
  declared_readonly_missing: pass
  usage_not_runtime_invocation: pass
  no_agent_bindings_source: pass
  no_runtime_verified_claim: pass
  no_fabrication: pass
  r27_r29_coherent: pass
  order_density_left_to_visual_l6: pass
  no_product_code: pass
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
  tasks_not_marked_complete: pass
blockers: []
non_blocking_notes:
  - "N1 — ADR-0029 R29 line 618 points to '本轮证据短注 §3' for the verifiable commands, but the commands and measured output are in evidence t0049-tool-detail-fields.md §4 ('机器核验'); §3 is the R1-boundary narrative. Pointer error only — semantics and commands are correct; fix the section number in a follow-up (this review changed nothing)."
  - "N2 — ADR-0029 R27 line 595 summarises agent-usage derivation as 'description + tags.capability（高风险项另引用 riskLevel / escalation / autoAuthorize / riskModel.approvalModel）'; the actual tools.json usage.basis for the three coarse groups also contains 'expandsTo', and evidence §2 line 31 states '粗组另加 expandsTo'. ADR prose is narrower than the materialized basis arrays (no contradiction). Treat basis arrays in tools.json as the precise source."
  - "N3 — R27's five-row table order could be misread as a mandated display order. R28 only says '沿用现有 cvn-kv（每字段一行 label/value）' and explicitly leaves implementation/L5/L6 later; visual-designer has a parallel review for rendering contract and visual density (dispatch-log T-0049 visual-designer line). Confirm at L6 that table order is a semantic listing, not a fixed visual sequence."
  - "N4 — T-0049 was marked completed by Lead in b519a05 in the same commit that dispatched the three reviews, so review findings arrive post-closure. No blocker found here; if a later review raises one, Lead needs a reopen path. This verdict neither marks nor unmarks any task."
  - "N5 — The R1 gate evidence (1100 tests / typecheck / build / check green, D-249 and lead-verdict) is Lead-reported; this read-only review re-ran only the registry structure/count/immutability checks, not the four gates. 验收 L0–L5/L6 remain separate."
reasons:
  - "Five fields (pass): fieldContract has exactly five keys — toolPurpose←tools[].description, capabilityCategory←tags.capability, agentUsage←usage.text (+basis/verification), riskMeaning←riskModel.levels[riskLevel] (+tags.risk), evidenceSource←evidenceRef (+source/verification). Fields 1–2 answer '工具作用', field 3 answers 'agent 怎么使用' at declared-intent level; 13 usage texts all follow '声明用法：agent 在需要…时声明绑定本工具，按 <能力> …' (coarse groups add expandsTo, high-risk add binding-time approval policy). Field order/density not fixed as a new visual spec."
  - "Declared / readonly / missing (pass): reproduced 5/5 authority=declared, executionClaim=false, missing=未记录; 13/13 tools verification=declared; renderingContract readOnly=true, missingValue=未记录, absentBySchema shows 未记录 with no placeholders; evidence §4.1 output reproduced exactly."
  - "Usage wording (pass): 13/13 usage.text start with '声明用法：' and end with '非运行调用事实。'; basis lists only existing declared fields; verification fixed 'declared'; renderingContract.forbidden bans call counts/timestamps, binding-approval state and 'runtime-verified'. The approval sentences say '声明策略，非实现门禁'."
  - "No agent-bindings source (pass): sourceScope.authoritative='team/tools.json declared fields only', excluded includes team/agent-bindings.json; renderingContract.noAgentBindingsSource=true; ADR R27/R28 and evidence §2/§3 repeat that bindings serve resolution only. Agent-bindings remains authoritative only for bindings (R25), a separate concern."
  - "No runtime-verified claim (pass): no entry promoted; description strings say '（声明语义；未 runtime-verified）' (an honest negative); ADR R27 '非运行验证', R28 forbids rendering 'runtime-verified'; evidence §5 says no promotion, no binding write. lead-verdict covers gates, not tool runtime status."
  - "No fabrication (pass): usage is derived from existing declared fields with explicit basis; riskModel.levels exists in registry; cvn-kv (markup.js:14–16) and redactEvidencePath (geometry.js:136) are real current code, not invented helpers; user quote note matches D-248 wording; no new agent usage asserted as fact."
  - "R27–R29 coherence (pass, see N1/N2): banner makes R27–R29 the current 口径 over R1–R26; field table ↔ fieldContract 5/5, render flags ↔ renderingContract, R1/no-bump/immutable six-tuple ↔ schemaChange + evidence §3/§4 + D-249 all align. Re-check against parent commit a8e6fcc^: 13/13 immutable six-tuple equal, verifications all declared, schema still v2, only new top-level key declaredDetailFields and 13 usage objects."
  - "Order/density & no product code (pass): commit touches exactly team/tools.json, docs/design/0029-tool-registry.md and the t0049 evidence note (stat: 3 files, +293/−0); no src/**, tests/**, CSS; evidence §1 white-list matches; L5/L6 explicitly outstanding; visual-designer review dispatched for density."
evidence_refs:
  - "a8e6fccd853b86c3f66273153c6b4f48a2feb164 (3 files, +293/−0; Decision:/Why:)"
  - "b519a05ac3553ab2aaf00614d066440636e0e93a (closure + review dispatch; lead-verdict 'r1-gates-green')"
  - "team/tools.json (declaredDetailFields :326–407; fieldContract :346–391; renderingContract :392–406; tools[] :463–796)"
  - "docs/design/0029-tool-registry.md (banner :12; 五次修订 :583–629; R27 :589–602; R28 :604–611; R29 :613–618)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0049-tool-detail-fields.md (§1–§5; §4 machine checks reproduced)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/multiwindow-and-tool-details-d247-d248.md (:23–24 user quote, :47–58 D-248)"
  - "todo/decisions.md (D-248 :242, D-249 :243)"
  - "docs/conventions/review-protocol.md (§4 checklist, §5 verdict, §6 quorum)"
  - "src/desktop/renderer/shell/content/popover/geometry.js (:136 redactEvidencePath); markup.js (:3, :14–16 cvn-kv)"
---

# REV-T-0049 — design-lead verdict (declared tool detail fields; semantics only)

> Scope: read-only review of `a8e6fcc` against ADR-0029 R27–R29, `team/tools.json`, evidence `t0049-tool-detail-fields.md`, D-248/D-249 and the user-quote note. **Nothing was modified** — no product code, CSS, tests, registry, ADR, evidence, task status, `team/*`, sibling review or index; this verdict file is the only write.
> Verdict: **approve**. All nine requested design checks pass; zero blockers. Non-blocking notes N1–N5. This verdict does **not** mark T-0049 complete, close D-248/D-249, or replace 验收 L0–L6.

## 1. Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Five fields convey tool作用 + general agent usage | pass | `fieldContract` five keys; `description` / `tags.capability` for purpose, `usage.text` for declared agent usage; 13/13 usage texts materialized with `basis`. |
| 2 | All content declared / readonly / missing=未记录 | pass | 5/5 `authority=declared`, `executionClaim=false`, `missing=未记录`; 13/13 `verification=declared`; `readOnly=true`, `absentBySchema` → 未记录, no placeholders. |
| 3 | Usage wording ≠ runtime invocation | pass | 13/13 prefix 「声明用法：」 / suffix 「非运行调用事实。」; `basis` only declared fields; approval text marked 「声明策略，非实现门禁」; forbidden list bans invocation data. |
| 4 | No agent-bindings source | pass | `sourceScope.excluded` + `noAgentBindingsSource=true`; R27/R28/evidence exclude bindings from detail source (bindings still authoritative for binding resolution per R25 — separate concern). |
| 5 | No runtime-verified claim | pass | No promotion; `未 runtime-verified` is an honest negative; R28 forbids rendering the string; evidence §5. |
| 6 | No fabrication | pass | Derived usage with explicit `basis`; `riskModel.levels`, `cvn-kv`, `redactEvidencePath` all exist in current registry/code; user quote and D-248 match. |
| 7 | R27–R29 authority / render contract coherent | pass | Banner supersedes R1–R26; table ↔ `fieldContract`, flags ↔ `renderingContract`, R1/no-bump/immutability ↔ `schemaChange` + evidence §4 + D-249. See N1/N2. |
| 8 | Field order & density left to visual/L6 | pass | R28 reuses existing `cvn-kv` only; no new geometry/glyph/colour; visual-designer review dispatched for density; L5/L6 outstanding. See N3. |
| 9 | No product code | pass | Commit stat: 3 files (registry/ADR/evidence), +293/−0; no `src/**`, `tests/**`, CSS. |

## 2. Machine re-check performed by this reviewer (read-only)

- Evidence §4.1 reproduced verbatim: `parse=PASS schema=chorus/tool-registry/v2 tools=13 declared=13 usage=13`; prefix/suffix/verify/basis `13/13`; `contract=5 authority_ok=5 no_exec_ok=5 missing_ok=5`; `readonly=True no_exec=True no_bindings=True missing_ok=True r1=R1 bump=…v2 (no bump)`.
- Parent-commit comparison (`git show a8e6fcc^:team/tools.json`): 13/13 immutable six-tuples (`id`, `granularity`, `riskLevel`, `escalation`, `autoAuthorize`, `tags.capability`) unchanged; all verifications `declared` before and after; only new top-level key `declaredDetailFields`, plus 13 `usage` objects; `riskModel.levels` present. Evidence §4.2 `IMMUTABLE_MISMATCH=0` confirmed independently.
- Referenced render helpers are real: `redactEvidencePath` at `geometry.js:136`, `cvn-kv` at `markup.js:14–16`. No invented API was smuggled into the contract.

## 3. Non-blocking notes

See front matter N1–N5. N1 (§3→§4 pointer in R29) and N2 (`expandsTo` omitted from R27 prose) are documentation hygiene; N3 (table order vs visual order) and N4 (post-closure review dispatch) are process notes; N5 (Lead-reported gates) is a gating note. None changes the design verdict.

## 4. Design blockers

None. The declared-only, read-only, missing=未记录 and no-execution-claim contract is internally coherent and matches the user's D-248 ruling without promoting any tool to a runtime-verified status or pulling agent-bindings into the detail source.

## 5. Notes for Lead / sibling reviewers

- Fix R29's section pointer (N1) and consider aligning R27's derivation prose with the `expandsTo` basis (N2) in a later docs-only pass; do not treat as a re-review blocker.
- visual-designer owns field order/density and visual review; design-lead does not pre-empt it (N3).
- Re-run/attach 验收 L0–L4 as Lead; L5 real GUI and L6 user point-check remain (N5). The five fields' actual legibility and the 「声明用法：…非运行调用事实。」 copy are L6 items.

## 6. Boundary of this verdict

Per `docs/conventions/review-protocol.md` and AGENTS.md, this approves **design / semantics / information-architecture compliance only**. It proves no tool is callable or rendered, no usage fact is runtime-verified, no binding is approved, and no task is closed. **T-0049 was not marked complete by this review.**
