---
reviewer: "design-lead"
task: "T-0030"
review_task: "Design review only (no task completion): commit 7e31fc3 revolutionary authoritative-source replacement per D-237 / AGENTS invariant L13. Verify the stale authoritative-source flag is rewritten as current fact (not preserved as compatibility); roleBindings/agentBindings dual semantics removed; supersedes trace is the only historical mention; ADR-0029 R25-R26 records current fact and acceptance points; no product code touched; no false implementation/L5/L6 claim."
verdict: approve
checklist:
  authoritative_source_current_fact: pass
  dual_semantics_removed: pass
  supersedes_only_historical: pass
  adr_current_fact_and_acceptance: pass
  no_product_code: pass
  no_false_claim: pass
  json_schema_counts: pass
  tools_byte_identity: pass
  scope_and_write_scopes: pass
  task_not_complete: pass
blockers: []
non_blocking_notes:
  - "N1 — tools[] SHA-256 value not independently reproducible: the ADR (R25) and the evidence note both cite `206e91cc1a33432022c444ab438020eeacc0adcc2512caa1ec444644ab36163b` as the before=after fingerprint of the tools[] segment. I could not reproduce that value with any standard canonicalization (raw byte-slice, JSON.stringify, 2-space pretty, key-sorted compact/pretty, Python-style spacing; Node raw-slice gives 4eab4798…). The SUBSTANTIVE claim — tools[] byte-identical before/after — IS independently verified directly against git blobs (both blobs hash identically; byte-identical=True). Recommend the executor record the exact canonicalization command so the cited hash is machine-checkable per L0 discipline. Non-blocking; does not change the no-change finding."
  - "N2 — ADR-0029 design gate sequencing: ADR-0029 §门禁 (line 200) requires design-lead + visual-designer + dev-reviewer reviews; R1 schema gate is Lead-run. This verdict covers only the design-lead (信息架构/状态语义) half. The change is registry/schema semantics with no visual or 文案-density change, so Lead may waive visual-designer sign-off, but that is Lead's call. R1 gate and 验收 L0–L6 remain outstanding and are not substituted by this verdict."
  - "N3 — Outstanding gates / no closure: L5 real-GUI and L6 user point-check are explicitly still open in all three changed files; T-0024's completed/resolved remain invalid per D-222; T-0030 is still status=ready on the task board (only the 'created' event exists). This review does not close T-0030, resolve any annotation, or claim implementation."
  - "N4 — Historical evidence note traceability: evidence/AGENT-UI-ANNOTATIONS-001/t0029-m1-bindings-resolver.md (:84) recorded the stale flag as an intentional T-0029 scope boundary with a follow-up to be unified by a gated later task. T-0030 is that follow-up. The old note is a historical evidence record and is correctly NOT rewritten (L13 allows history in evidence); the new note could cross-reference it for traceability. Non-blocking."
reasons:
  - "Authoritative-source flag rewritten as current fact, not compatibility (PASS): team/tools.json bindingModel.authoritativeSource.status DEFINED-PATH-NOT-MATERIALIZED -> MATERIALIZED, materialized false -> true; historicalNote and the '本轮不创建 team/agent-bindings.json' design-phase note are DELETED, not retained; basis extended with 'D-237; 不变量 L13'; new state/unboundAgentResolution fields assert current fact (authoritative store = team/agent-bindings.json, agents={}, zero approvals; unbound agent -> unknown + BINDING_ABSENT, never explicit-none). This matches the real store: team/agent-bindings.json is schema chorus/agent-bindings/v1, materialized=true, agents={} (verified). No compat shim, no dual semantics, no old-reader rationale survives as current config."
  - "roleBindings/agentBindings dual semantics removed (PASS): both blocks' _note and authoritativeSource were rewritten from 'OPEN (Q15) / store not yet defined / 落点未定' to point at the same current authoritative fact (team/agent-bindings.json, D-233, materialized). All three authoritativeSource fields in the file now agree; the illustrative blocks remain explicitly non-authoritative and cannot override an agent's own binding."
  - "Supersedes trace is the only historical mention (PASS): repo-wide grep for DEFINED-PATH-NOT-MATERIALIZED / OPEN (Q15) / store not yet defined / 落点未定 / materialized=false finds exactly ONE occurrence inside team/tools.json — line 159, the authoritativeSource.supersedes trace — where L13 explicitly permits history. All other occurrences are confined to D-237 (todo/decisions.md:231), ADR-0029 (R25/R26/change record), and evidence notes (user-word record, T-0030 applied note, historical T-0029 note). No current-config file carries the stale flag as fact."
  - "ADR records current fact and acceptance points (PASS): R25 states the current fact, the revolutionary replacement (not compat debt), the SUPERSEDES of R17's design-phase 'file not created' wording, and the invariant list; R26 adds four machine-checkable acceptance points; the section header marks status as 现行事实口径 with 'conflict -> this section wins' and preserves §1–§6 / R1–R24 as history; a changelog row is appended. D-237's user ruling is recorded in todo/decisions.md and the user-word evidence note; L13 (AGENTS.md §0.5) forbids compat shims/dual semantics/old-reader rationales — all satisfied."
  - "No product code touched (PASS): commit 7e31fc3 changes exactly three files — docs/design/0029-tool-registry.md, evidence/AGENT-UI-ANNOTATIONS-001/t0030-no-compat-authoritative-source-applied.md, team/tools.json. No src/, tests/, CSS, manifest, agent-bindings.json, todo, task status, index, or existing evidence touched. All three paths are within T-0030's declared writeScopes."
  - "No false implementation/L5/L6 claim (PASS): every changed file states 只改注册表/ADR/证据、不实现, L5/L6 仍未做, T-0030 不因此标记完成; tools[] entries all remain verification=declared with no runtime-verified promotion; no binding written or approval fabricated. Commit carries Decision:/Why: per L10."
  - "Machine checks (PASS except hash reproducibility in N1): JSON parses; schema=chorus/tool-registry/v2 unchanged; 13 tools, 13 unique ids, 13 verification=declared; authoritativeSource.status=MATERIALIZED, materialized=true, path=team/agent-bindings.json, bindingKey=agent.id; zero current stale flags. tools[] before/after byte-identical verified directly against git blobs (b13b55b..7e31fc3)."
evidence_refs:
  - "commit 7e31fc3 (parent b13b55b); current state confirmed at HEAD 0d1c028 (only intervening commit is chore dispatch of the reviews)"
  - "team/tools.json (bindingModel.authoritativeSource :149-160; roleBindings :596-615; agentBindings :616-649)"
  - "team/agent-bindings.json (materialized store, agents={}, zero approvals)"
  - "docs/design/0029-tool-registry.md (status line :4; gate :200; R17 supersession target; R25-R26 :560-579; changelog :589)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0030-no-compat-authoritative-source-applied.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/tool-registry-no-compat-d237.md (user word)"
  - "todo/decisions.md D-237 (:231)"
  - "AGENTS.md §0.5 invariant L13; .chorus/tasks/board.jsonl :67 (T-0030 status=ready); team/dispatch-log.jsonl :1018-1020"
---

# REV-T-0030 — design-lead verdict (design review only)

> Scope: read-only review of commit `7e31fc3` (parent `b13b55b`) and its three changed files — `docs/design/0029-tool-registry.md`, `evidence/AGENT-UI-ANNOTATIONS-001/t0030-no-compat-authoritative-source-applied.md`, `team/tools.json` — against D-237 (`todo/decisions.md:231`), the D-237 user-word evidence note, AGENTS invariant L13, and the T-0030 task record. Current state re-confirmed at `HEAD 0d1c028` (only intervening commit is the chore dispatch of the reviews). **No file was modified by this review except this verdict.**
> Verdict: **approve** for design compliance. Zero design blockers. Four non-blocking notes (N1 hash reproducibility, N2 gate sequencing, N3 outstanding gates/no closure, N4 traceability). This verdict does **not** close T-0030, resolve any annotation, or substitute for R1 / 验收 L0–L6.

## 1. Required checks

| Check | Result | Decisive evidence |
|---|---|---|
| Stale authoritative-source flag = current fact, not compatibility | pass | `status MATERIALIZED`, `materialized true`, `historicalNote` and "本轮不创建" note deleted, `basis` += D-237/L13; new `state`/`unboundAgentResolution` assert current fact. Consistent with the real `team/agent-bindings.json` (materialized=true, agents={}). No shim/dual-semantics/old-reader rationale. |
| roleBindings/agentBindings dual semantics removed | pass | Both `authoritativeSource` fields and `_note`s rewritten from `OPEN (Q15)` / `store not yet defined` to the same current fact; illustrative blocks remain non-authoritative. |
| Supersedes trace is the only historical mention | pass | Repo-wide grep: exactly one stale-flag occurrence in `team/tools.json` — `:159` supersedes trace. All other occurrences are in ADR/evidence/decision records (L13-permitted history). |
| ADR records current fact + acceptance points | pass | R25 current fact + revolutionary replacement + SUPERSEDES of R17 + invariant list; R26 four acceptance points; status line declares 现行事实口径 with conflict-wins; changelog row appended. |
| No product code touched | pass | Commit changes exactly 3 files, all within T-0030 writeScopes; no `src/`, `tests/`, CSS, manifest, `agent-bindings.json`, todo, task status, index, or prior evidence. |
| No false implementation/L5/L6 claim | pass | All changed files state 不实现 / L5,L6 未做 / T-0030 不因此标记完成; tools stay `declared`; no fake approval; `Decision:`/`Why:` present. |

## 2. Machine checks

- JSON parses; schema `chorus/tool-registry/v2` unchanged; tools = 13 / unique ids = 13 / `verification: declared` = 13; authoritative source `MATERIALIZED` / `true` / `team/agent-bindings.json` / `agent.id`; current stale flags = 0.
- `tools[]` byte-identical before/after verified directly against git blobs (`b13b55b..7e31fc3`) — this independently confirms the no-change claim behind the (non-reproducible, see N1) hash value.

## 3. Design blockers

None. All six required checks pass at the registry/ADR/evidence level.

## 4. Non-blocking notes (Lead to action before/at closure)

- **N1** — `tools[]` SHA-256 `206e91cc…` cited in ADR R25 and the evidence note could not be reproduced with any standard canonicalization; byte-identity itself is verified. Record the canonicalization command so the fingerprint is machine-checkable.
- **N2** — ADR-0029 gate requires design-lead + visual-designer + dev-reviewer; this verdict is the design-lead half only. Visual-designer is waivable here (no visual/文案 change) at Lead's discretion; R1 gate is Lead-run.
- **N3** — L5 real-GUI and L6 user point-check remain open; T-0024's completed/resolved remain invalid per D-222; T-0030 stays `ready`. No closure by this verdict.
- **N4** — The T-0029 historical evidence note (`:84`) correctly stays unrewritten; consider a cross-reference from the new note for traceability.

## 5. Boundary of this verdict

Per `review-protocol.md`, this approves design compliance only and does not replace 验收 L0–L6 — especially 验收 L5 (real DSH GUI) and 验收 L6 (user point-check) — nor the R1 gate. **T-0030 was not marked complete by this review; the task remains open for Lead to close after all required reviews and gates.**
