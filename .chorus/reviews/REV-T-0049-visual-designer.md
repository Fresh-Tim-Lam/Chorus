---
reviewer: "visual-designer"
task: "T-0049 / D-248 — visual/contract-fidelity review; this verdict file is the sole write"
review_task: "Read-only review of commit a8e6fcc (docs(registry): T-0049 declared tool detail fields per D-248), team/tools.json declaredDetailFields.fieldContract/renderingContract, ADR-0029 R27-R29 (docs/design/0029-tool-registry.md :583-629), evidence t0049-tool-detail-fields.md, decisions.md D-248 (:242)/D-249 (:243), user-verbatim multiwindow-and-tool-details-d247-d248.md, and current src/desktop/renderer/shell/content/popover/markup.js toolDetailMarkup (:9-17). Check: rendering contract clear for five declared fields; missing=未记录; no execution/runtime claim; field order/visual density/resource paths/长文本 handling specified enough for later implementation or explicitly deferred to L6; no visual/CDN/runtime claim; no product code changed in this task."
risk: R1
verdict: approve   # visual/contract fidelity of the declared-field contract passes; NOT implementation acceptance, NOT a gate result, NOT task/D-248/D-249 closure
checklist:
  five_fields_clear: pass          # fieldContract has exactly 5 entries (toolPurpose/capabilityCategory/agentUsage/riskMeaning/evidenceSource) each with key/label/sourcePath/authority/missing/executionClaim; R27 table maps 展示项→注册表字段→含义→权威→缺失值 1:1
  missing_value: pass              # all 5 fieldContract.missing="未记录"; renderingContract.missingValue="未记录"; absentBySchema shows 未记录 with no placeholder; forbidden lists "缺失时留空或删除该行"
  no_execution_claim: pass         # all 5 executionClaim=false; renderingContract.noExecutionClaim=true; forbidden = call counts/timestamps, bindings/approval state, runtime-verified; usage.text prefix "声明用法：" suffix "非运行调用事实。"
  field_order: pass_note           # recoverable from fieldContract array order == R27/R28 label order; implicit (array order), not an explicit "order" key — see N1
  visual_density: deferred_note    # not specified in contract; legitimately deferred to later implementation + L5/L6 per R28 and evidence §5 — see N2
  resource_paths: pass             # evidenceRef dehost via redactEvidencePath (dehostPaths/evidenceDehost=true); reuses cvn-kv, no new icon/font/asset paths, no CDN reference — see N3
  long_text: deferred_note         # no truncation/wrap/max-lines/scroll spec in contract; deferred to later implementation + L5/L6 per R28 and evidence §5 — see N4
  no_visual_cdn_runtime_claim: pass # every risk-token hit in a8e6fcc added lines is a NEGATION/forbiddance; status="declared-design-not-implemented"; no 一眼可辨/美观/视觉规范, no CDN, no runtime claim
  no_product_code_changed: pass    # a8e6fcc touches only 3 files (docs/design/0029-tool-registry.md, evidence t0049..., team/tools.json); zero src/** / tests/** / CSS; working tree clean for those paths
  scope_single_write: pass         # only this verdict file written; no product code, CSS, tests, evidence, ADR, task board or dispatch-log touched
  gate: not_run                    # contract/visual review only; R1 gate (Lead rerun of test/typecheck/build/check) already recorded by Lead per D-249, not re-run here
  regression: not_applicable       # static contract review; no runtime delta introduced by this review
blockers: []
non_blocking_notes:
  - "N1 — Field order is only implicit: it is the fieldContract array order (toolPurpose, capabilityCategory, agentUsage, riskMeaning, evidenceSource) and matches the R27/R28 label order, but there is no explicit order/序号 key. Sufficient for an implementer to follow; the later implementation task should render in exactly this order and L6 should confirm."
  - "N2 — Visual density (row height, padding, spacing, wrapping density, max body height/scroll) is NOT specified in the contract. This task is explicitly contract-only (R28: 不改 markup.js、不改 CSS; evidence §5: 后续实现 + L5/L6), so density is legitimately deferred to the later implementation task and L6 user point-check, not a blocker here."
  - "N3 — Resource paths: the only path handling specified is evidence de-hosting (redactEvidencePath; dehostPaths/evidenceDehost=true). The contract reuses cvn-kv and introduces no new icon/font/CDN resource; confirm at implementation that no remote/CDN asset is introduced (none is claimed here)."
  - "N4 — 长文本 handling (usage.text / description may be long) has no truncation/ellipsis/line-clamp/scroll rule in the contract. Deferred to the later implementation task and L6 point-check (same general deferral as N2); flag then rather than patching silently."
  - "N5 — Current markup.js renders 7 legacy fields (id/名称/类别/粒度/风险/验证/证据出处). The 5 declared fields are a contract for a LATER implementation task; this verdict approves the contract, not any rendered change. Replacement of the 7-field body with the 5-field contract (revolutionary, L13) remains owed and is not validated here."
---

# REV-T-0049 — visual-designer verdict (declared-field contract fidelity)

> Scope: read-only visual/contract review. **Nothing was modified except this verdict file.**
> Verdict: **approve** for the requested contract-fidelity checks. Zero blockers; five non-blocking notes (N1–N5). This is **not** implementation acceptance, **not** a gate result, and does **not** close T-0049 / D-248 / D-249, mark any task complete, or substitute for 验收 L0–L6 (especially 验收 L5 real-session and 验收 L6 user point-check).

## 1. Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Rendering contract clear for five declared fields | pass | `team/tools.json` `fieldContract` = exactly 5 objects, each `key`/`label`/`sourcePath`/`authority`/`missing`/`executionClaim`; ADR-0029 R27 table (`:591-597`) maps five 展示项 → registry field → 含义 → 权威 → 缺失值. Keys: toolPurpose, capabilityCategory, agentUsage, riskMeaning, evidenceSource. |
| 2 | missing = 未记录 | pass | All 5 `missing:"未记录"`; `renderingContract.missingValue="未记录"`; `absentBySchema` = schema 未声明亦显示 未记录、不生成占位; `forbidden` includes「缺失时留空或删除该行」(R28「缺失」). |
| 3 | No execution/runtime claim | pass | All 5 `executionClaim:false`; `noExecutionClaim:true`; forbidden = 调用次数/时间戳、绑定/批准状态、`runtime-verified`; `usage.text` starts「声明用法：」ends「非运行调用事实。」; status `declared-design-not-implemented`; R28「无执行声明」+「不污染来源」. |
| 4 | Field order / visual density / resource paths / 长文本 specified or deferred | pass (with N1–N4) | Order recoverable from fieldContract array == R27/R28 label order (N1: implicit). Density & 长文本 not specified, legitimately deferred — R28「本轮只定契约，不改 markup.js、不改 CSS；实现与 L5 真实 GUI、L6 用户点检由后续任务与 Lead 组织」and evidence §5 (N2/N4). Resource paths: evidence de-host only (redactEvidencePath), no new asset/CDN (N3). |
| 5 | No visual/CDN/runtime claim | pass | a8e6fcc added-line scan: every CDN/视觉/运行/runtime hit is a negation or forbiddance (e.g.「非运行验证」「非运行调用事实」「禁止渲染…」「不得声称…」). No 一眼可辨/美观/视觉规范 claim, no CDN/URL/font resource, no runtime claim; `structure` is a structural reuse statement (cvn-kv), not a visual claim. |
| 6 | No product code changed in this task | pass | `git show --stat a8e6fcc` = 3 files, all docs/evidence/registry: `docs/design/0029-tool-registry.md` (+40), `evidence/.../t0049-tool-detail-fields.md` (+106), `team/tools.json` (+147). Zero `src/**`, `tests/**`, CSS. `git status --porcelain` for those paths + src/ + tests/ = clean. |
| 7 | L5/L6 residuals honest | pass | ADR header (`:585`) and R28 (`:611`), `tools.json.declaredDetailFields.status/note`, evidence `:6`/`:104-106` all state declared-design-not-implemented, L5/L6 not done, T-0049 not closed, agent self-report ≠ acceptance. |

## 2. What this static review actually proves

- **The five-field contract is semantically complete and internally consistent.** `fieldContract` (tools.json :346-390) and ADR-0029 R27 (:589-602) agree field-for-field on key, label, sourcePath, authority=`declared`, missing=`未记录`, `executionClaim=false`; `supportingPath` / `dehostPaths` carry the derivation and evidence-dehost rules. Four fields reuse existing declared fields; the only new per-tool field is `usage`, consistent with L13 (no double authority).
- **Rendering contract is a declared-fact contract, not an implementation or a runtime claim.** `renderingContract` (:392-406) fixes readOnly / noExecutionClaim / noAgentBindingsSource / missingValue / absentBySchema / structure(cvn-kv) / evidenceDehost / forbidden set. R28 restates each. Nothing promises a rendered result, clickability, or actual agent usage.
- **a8e6fcc is a three-file design/evidence commit only.** No product code, CSS, tests, task state, bindings, or indices changed. Decision line (`Decision: D-248 … Schema stays v2 … R1`) and `Why:` satisfy L10; additive-no-bump + R1-not-waived matches D-249 and the T-0028 precedent.
- **Current popover markup is untouched and still the legacy 7-field body.** `markup.js:9-17` renders id/名称/类别/粒度/风险/验证/证据出处 via `cvn-kv`, with `shown()` mapping null/''→未记录 and `redactEvidencePath` for evidence. This task changed none of it; the 5-field contract is for a later implementation task (N5).

## 3. What this review does NOT prove

- **No rendered-app inspection.** I did not observe the running app or take a screenshot; whether the five fields look right, fit, or read well is 验收 L6 user point-check.
- **No implementation.** The contract is not yet rendered. Replacing the 7-field body with the 5 declared fields, plus density/order/长文本 behavior, is owed to a later implementation task and is not validated here.
- **No gate result.** The R1 gate (Lead rerun of `pnpm test` 1100 pass / typecheck / build / check, recorded in dispatch-log `lead-verdict` T-0049 and D-249) is noted, not re-run by me; Visual review ≠ 验收 L0–L6.
- **Not a closure.** T-0049 / D-248 / D-249 stay open; this verdict does not mark any task complete.

## 4. Non-blocking notes to carry forward

- **N1** — Field order is implicit (fieldContract array order == R27/R28 label order), no explicit order key. Later implementation should render in exactly this order; confirm at L6.
- **N2** — Visual density (row height/padding/spacing/max-body-height/scroll) is not in the contract; deferred to later implementation + L6 (legitimate for a contract-only task).
- **N3** — Resource paths: only evidence de-host is specified; no new icon/font/CDN asset is claimed. Confirm at implementation that no remote/CDN asset enters.
- **N4** — 长文本 handling (usage.text/description length, truncation/wrap/clamp/scroll) is unspecified; deferred to later implementation + L6.
- **N5** — Current markup still renders 7 legacy fields; the 5-field contract is a later, revolutionary (L13) replacement, not validated here.

## 5. Boundary of this verdict

Per `docs/conventions/review-protocol.md` and `AGENTS.md` §0.5 L10/L13 + §4 验收 L0–L6, this approves **contract fidelity of the declared-field design only**. It does not validate rendered appearance, real interaction, or user acceptance; does not replace sibling dev-reviewer / design-lead reviews; does not re-run the R1 gate; and closes no task or decision. **No task was marked complete, and nothing was modified except this verdict file.**
