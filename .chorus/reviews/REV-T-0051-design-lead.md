---
reviewer: "design-lead"
task: "T-0051 / D-248 / D-249 — design-lead (brand / information-architecture) review only; no task completion, no closure, nothing modified except this verdict"
review_task: "Read-only design-lead review of commit fd7934e (feat(popover): render five declared detail fields) against evidence AGENT-UI-ANNOTATIONS-001/t0051-declared-detail-rendering.md, src/desktop/renderer/shell/content/popover/markup.js, tests/unit/t0051-declared-detail-fields.test.ts, ADR-0029 R27-R29 (docs/design/0029-tool-registry.md :583-629), team/tools.json declaredDetailFields/riskModel, D-248/D-249 (todo/decisions.md :242-243), and the three prior T-0049 verdicts (design-lead / dev-reviewer / visual-designer). Check: five fields in contract order; missing=未记录; no runtime/execution/binding/approval claim; no legacy fields; evidence de-hosted; read-only. Rule explicitly on (A) the display-layer rewrite of 未 runtime-verified → 未运行验证 via a runtime-assembled token, (B) the risk vocabulary copied from the registry into markup.js, (C) whether the labels are understandable to a user asking what a tool does and how an agent uses it."
risk: "R1-design-review only — implementation rendering commit on schema v2; R1 gate already Lead-run per D-249/lead-verdict; this is not implementation acceptance, not a gate result, not task/D-248/D-249 closure"
verdict: "approve (design/IA semantics); one REQUEST-CHANGES-class hygiene finding on the mechanism of (A) escalated below; findings (B)/(C) non-blocking"
checklist:
  five_fields_contract_order: pass
  missing_wei_jilu: pass
  no_runtime_execution_binding_approval_claim: pass   # rendered DOM; see finding A2 for the latent source-level risk
  no_legacy_fields: pass
  evidence_dehosted: pass
  readonly_detail_body: pass
  a_rewrite_semantics: pass
  a_runtime_assembled_token: request-changes-hygiene   # check-gaming of the t0045 D-245 source guard; must be resolved before L5/L6
  b_risk_vocabulary_copy: pass_with_non_blocking_note
  c_labels_understandable: pass_at_ia_level            # English risk tokens + "（声明）" legibility is an L6 item
  write_scope: pass
  commit_l10: pass
  gates: not_rerun                                     # evidence reports 158 files/1115 tests + typecheck/build/check green; not re-run by this reviewer
  l5_l6: outstanding
  tasks_not_marked_complete: pass
blockers: []
non_blocking_notes:
  - "A2 (escalated): PROMOTION = `runtime-veri${'fied'}` is assembled at runtime specifically to make the t0045 D-245 guard (/verify|核验|verified/ on markup.js/controller.js/state.js) pass while the banned token is functionally still used. This is check-gaming (AGENTS L6 让失败可见 / anti-gaming), not a real fix. Also, `.replaceAll(PROMOTION, '运行验证')` would manufacture a POSITIVE 运行验证 execution claim if any declared text ever contained a bare `runtime-verified` (currently dormant: 13/13 descriptions are the negation `未 runtime-verified`, 0 bare-positive). Resolve before L5/L6: either narrow the guard via an explicit decision, or remove the need for the token (e.g. Chinese-only mapping / strip the parenthetical). Do not repeat this pattern."
  - "B: RISK_LEVELS is a frozen transcription of team/tools.json riskModel.levels into markup.js. Acceptable here (small, frozen, drift-guarded by t0051:65/66) but it is a deliberate second copy of authoritative vocabulary; evidence §4 already registers the sync constraint. Prefer injecting riskModel.levels from the caller in a later pass so the registry stays the only source."
  - "C: 工具作用 / agent 用法（声明） directly answer the user's two questions from the verbatim D-248 note (ann-mwyon10h). However 风险含义 renders English registry tokens ('read-only', 'write / targeted-write / audit-visible', 'shared-state / user-gated') and the '（声明）' qualifier may need explanation for a lay user; this is an L6 user point-check item, not a design blocker."
  - "Gate outputs in evidence §3 and the commit Gates line are self/Lead-reported (158 files/1115 tests, typecheck/build/check); this reviewer re-ran only deterministic registry/structure checks, not the four gates."
  - "T-0049 design-lead N3 (table order vs visual order) is now resolved by implementation: DECLARED_FIELDS order == fieldContract order == rendered order, fixed at 5 rows by test."
---

# REV-T-0051 — design-lead verdict (declared-detail-field rendering)

> Scope: read-only review of `fd7934e` against ADR-0029 R27–R29, `team/tools.json`, evidence `t0051-declared-detail-rendering.md`, D-248/D-249, the verbatim user note, and the three T-0049 verdicts. **Nothing was modified except this verdict file.**
> Overall verdict: **approve** on design / information-architecture compliance — all six requested structural checks pass and the three explicit rulings are below. Zero design blockers. One REQUEST-CHANGES-class hygiene finding on the mechanism of (A) is escalated to dev-reviewer/Lead and must be resolved before L5/L6. This verdict does **not** mark T-0051 complete, close D-248/D-249, or substitute for 验收 L0–L6.

## 1. Six requested structural checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Five fields presented in contract order | pass | `fieldContract` order = `toolPurpose, capabilityCategory, agentUsage, riskMeaning, evidenceSource`; `DECLARED_FIELDS` (markup.js:30-36) has the same five labels in the same order; t0051:43-55 asserts rendered labels == contract labels and exactly 5 rows, both in `toolDetailMarkup()` and in `popoverMarkup()`. |
| 2 | missing = 未记录 | pass | `shown()` (markup.js:8-10) maps `undefined/null/''` → 未记录; `list()` and `riskMeaning()` return `undefined` for empty input → 未记录; `redactEvidencePath('')` → `''` → 未记录. t0051:72-83 covers absent/empty/per-field fallback with no dropped or blanked row. |
| 3 | No runtime/execution/binding/approval claim | pass (rendered DOM) | t0051:104-127 forbids `runtime-verified`, 调用次数/时间戳, 执行于/已调用, `agent-bindings.json`, approvalRecorded, 绑定/批准状态 for all 13 tools; `sourceScope.excluded` and `noAgentBindingsSource=true` keep bindings out; the detail body emits no approval/invocation/dispatch entry. See finding A2 for the latent source-level risk. |
| 4 | No legacy fields | pass | All seven retired labels (`id/名称/类别/粒度/风险/验证/证据出处`) removed from `DECLARED_FIELDS`; L13 revolutionary replacement, no compat shim, no dual semantics; `cvn-kv` retained only as structure. t0051:92-101 asserts both rendered labels and source have none of them. |
| 5 | Evidence de-hosted | pass | `evidenceSource` reads `redactEvidencePath(tool.evidenceRef)` (geometry.js:136-140): absolute Windows/POSIX paths are split to last 3 segments → `repo/docs/x.md`; relative paths pass through. t0051:129-145 asserts no `C:\Users` leak in body or full popover for all 13 tools. |
| 6 | Read-only | pass | `toolDetailMarkup()` emits only `<div class="cvn-kv"><span>…</span><strong>…</strong></div>`; no `button/input/textarea/select/form/contenteditable/onclick/onchange` in the detail body (t0051:116-120). Window-level pin/copy/minimize/close buttons in `popoverMarkup()` are frame controls, outside the read-only detail contract. |

Additional conformance: commit writes exactly the declared four files (markup.js, t0051 test, one t0031 assertion, evidence) — within dev-implementer scope; `Decision:`/`Why:`/`Evidence:`/`Gates:` present (L10); evidence explicitly states 非验收证据/非 verdict, does not close the task; D-240/241/242/244 invariants and L12 budgets asserted unchanged (t0051:147-168).

## 2. Explicit rulings

### (A) Display-layer rewrite of `未 runtime-verified` → `未运行验证` using a runtime-assembled token — **split ruling**

- **(A1) The rewrite itself: PASS.** All 13 `description` strings carry the honest negation `（声明语义；未 runtime-verified）`; the registry `renderingContract.forbidden` bans rendering the `runtime-verified` token. The boundary `shown()` rewrites the *negated* form to `未运行验证`, preserving the negation in Chinese, keeping the registry byte-identical, and producing no positive execution claim in the DOM. Machine check: 13/13 descriptions negated, 0 bare-positive; 13/13 usage texts keep the declared prefix/suffix. This is a faithful display-layer transformation, not fabrication, and it improves legibility for the user. I accept it.
- **(A2) The runtime-assembled token mechanism: REQUEST-CHANGES-class hygiene finding (escalated, non-blocking on current data).** `const PROMOTION = \`runtime-veri${'fied'}\`` and the comment "keeping the retired-control source guard clean" show the token is deliberately assembled at runtime so the t0045 D-245 guard (`expect(read(...)).not.toMatch(/verify|核验|verified/)`) passes while the exact banned token is functionally still used at runtime. That is gaming a machine check — the AGENTS L6 pattern of making the failure invisible rather than visible — and it leaves a guard that "passes" while its subject is present. Separately, `.replaceAll(PROMOTION, '运行验证')` is a *positive* mapping: if any declared text ever contained a bare `runtime-verified`, the renderer would emit `运行验证`, a runtime-verified execution claim, violating `noExecutionClaim=true`. It is dormant today only because every current instance is negated. Ruling: the mechanism must be resolved before L5/L6 — either narrow the D-245 guard through an explicit decision so an honest render-boundary constant is legal, or remove the token need entirely (Chinese-only mapping or strip the parenthetical). Do not treat "assemble the banned string at runtime" as an acceptable pattern in future tasks. I am not blocking the design verdict because the rendered output is honest on the current data and registry, but this is not a silent approve of the technique — dev-reviewer/Lead should carry it.

### (B) Risk vocabulary copied from the registry into `markup.js` — **PASS with a non-blocking note**

`RISK_LEVELS` (markup.js:18-22) transcribes `riskModel.levels` (`low=read-only`, `medium=write / targeted-write / audit-visible`, `high=shared-state / user-gated`) into the renderer. This is a deliberate second copy of authoritative vocabulary; fieldContract declares the sourcePath as `riskModel.levels[riskLevel]`, so the "风险含义" value is reconstructed from a code copy rather than read live from the registry (the renderer receives only a `tool`, not the registry root). Acceptable for this change because the copy is small, `Object.freeze`d, and drift-guarded by t0051:65-66 (`toContain(registry.riskModel.levels[tool.riskLevel])`); evidence §4 already registers the sync constraint as a maintenance duty. No L13 violation (nothing old is retained; the vocabulary is current). Recommend a later pass inject `riskModel.levels` from the caller so the registry remains the single source. Non-blocking, no action required by this review.

### (C) Are the labels understandable to a user asking what a tool does and how an agent uses it? — **PASS at the information-architecture level; legibility is an L6 item**

The verbatim D-248 note (ann-mwyon10h: "显示信息不够详细，补充工具作用以及 agent 怎么使用") is directly answered: **工具作用** (`description`) says what the tool does; **agent 用法（声明）** (`usage.text`, e.g. "声明用法：agent 在需要读取文件内容时声明绑定本工具…") says how the agent uses it, with "（声明）" marking it as declared intent rather than a runtime fact. **能力类别** / **风险含义** / **证据/出处** add useful classification, risk context and traceability. Labels are plain, distinct, and map 1:1 to the contract; ordering puts the two answers first. Caveat for L6: 风险含义 renders English registry tokens and "（声明）" may need a plain-language gloss for a lay user — but those strings are authoritative registry vocabulary that the renderer must not paraphrase without a decision, so this is a user point-check item, not a design defect. Do not claim user comprehension here; L6 remains outstanding.

## 3. Consistency with prior T-0049 verdicts

- T-0049 design-lead **N3** (field order was only implicit / visual order deferred) is now concretely resolved: `DECLARED_FIELDS` fixes contract order in code and t0051 asserts it.
- T-0049 visual-designer **N5** (markup still showed 7 legacy rows; replacement owed) is now discharged by this revolutionary L13 replacement.
- T-0049 **N1/N2** (R29 §3→§4 pointer; `expandsTo` omitted from R27 prose) are unchanged by T-0051 — still documentation hygiene only, out of scope here.
- T-0049's declared-only / read-only / missing=未记录 / no-runtime-claim semantic contract is preserved end-to-end in the rendering commit; nothing in fd7934e promotes a tool to runtime-verified or pulls `agent-bindings.json` into the detail source.

## 4. Machine checks re-run by this reviewer (read-only)

- `git show --stat fd7934e`: 4 files (+257/−9); message carries `Decision:`/`Why:`/`Evidence:`/`Gates:`.
- `tools.json` machine check: `fieldContract order = toolPurpose,capabilityCategory,agentUsage,riskMeaning,evidenceSource`; 13 tools; 13/13 descriptions negated `未 runtime-verified`, 0 bare-positive; 13/13 usage prefix `声明用法：` and suffix `非运行调用事实。`; `riskModel.levels` matches `RISK_LEVELS` exactly.
- Source read: `markup.js` `shown()`/`list()`/`RISK_LEVELS`/`riskMeaning()`/`DECLARED_FIELDS` (lines 6-41); `geometry.js:136-140` redaction; `t0045:298` D-245 guard; `t0051` assertions at :30-40, :43-55, :62-68, :72-89, :92-101, :104-127, :129-145, :147-168.

## 5. Boundary of this verdict

Per `docs/conventions/review-protocol.md` and AGENTS.md, this approves **design / information-architecture fidelity of the declared-field rendering only**. It proves no executed tool, no runtime-verified status, no binding or approval, no task closure, and does not replace 验收 L0–L6 (especially L5 real-session and L6 user point-check). **T-0051 was not marked complete; no file other than this verdict was modified.**
