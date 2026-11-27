---
reviewer: "design-lead"
task: "T-0053 / D-251 — narrow recheck of the D-251 guard correction and risk-vocabulary drift guard; no task completion, no closure, nothing modified except this verdict"
commit: "3416e969e248e5eb4e4e690e6d83a492fd8f93ba"
verdict: "approve"
risk: "R1-design-review-only narrow recheck of commit 3416e96 against D-251, the T-0051 request-changes evidence, prior REV-T-0051-design-lead A2, and ADR-0029 R27-R29. Not implementation acceptance, not a gate result, not task/D-248/D-251 closure."
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: unclear          # not re-run by this reviewer; Lead must re-run pnpm test/typecheck/build/check per D-251 + 不变量 L2
  regression: pass
  five_field_semantics_unchanged: pass
  a2_gaming_resolved: pass
  forbidden_claim_narrow_exception: pass
  negation_stays_negative: pass
  risk_vocabulary_drift_guarded: pass
  no_new_visual_language_regression: pass
  no_out_of_scope_product_doc_changes: pass
  l12_budgets: pass
  tasks_not_marked_complete: pass
blockers: []
non_blocking_notes:
  - "Authoritative riskMeaning propagation remains deferred: RISK_LEVELS is still a runtime code transcription; D-251 explicitly accepts the test-time full-key/value deep-equal + unknown-level detection as the minimum interim control, so R27 'single source' is enforced at gate time, not at runtime. Do not claim runtime single-source compliance; a later pass must inject riskModel.levels from the caller (needs agent-tools-ui.js and a fresh Lead dispatch)."
  - "The t0045 guard is stronger than before for the documented literal (exactly one named declaration, exactly one literal, no DOM-template line, extra verification-control/action/state bans), but it is still a source-pattern check; a future novel obfuscation that keeps the single literal while adding a second concatenated token would need human anti-gaming review under D-251 / L6. No such pattern exists in this commit."
  - "Gate outputs are reported green in evidence §门禁 but were not re-run by this reviewer (自报 ≠ 验收, L2). Lead must re-run pnpm test / typecheck / build / check on 3416e96. L5 real-session and L6 user point-check remain outstanding; T-0051 / D-248 / D-251 stay open."
  - "Working tree carries unrelated uncommitted runtime artifacts (.chorus/*.jsonl, team/memory/*, team/trajectory/*, user notes); none is part of commit 3416e96 and none is attributed to T-0053 by this review."
---

# REV-T-0053 — design-lead narrow recheck (D-251 guard correction)

> Scope: read-only review of `3416e96` against `evidence/AGENT-UI-ANNOTATIONS-001/t0051-request-changes-d251.md`, `todo/decisions.md` D-251 (`:245`), `.chorus/reviews/REV-T-0051-design-lead.md` (A2), `docs/design/0029-tool-registry.md` R27–R29 (`:589-618`), and `REV-T-0051-dev-reviewer.md` N1/N2. **Nothing was modified except this verdict file.**
> Overall verdict: **approve** — both prior blocking concerns are resolved at the level D-251 requires, all six requested verifications pass, zero design blockers. This does **not** mark T-0053 complete, close D-248/D-251, or substitute for 验收 L0–L6 / R1 gate re-running.

## 1. The six requested verifications

| # | Verification | Result | Decisive evidence |
|---|---|---|---|
| 1 | Check-gaming resolved, five-field semantics unchanged | pass | `markup.js`: the runtime-assembled `runtime-veri${'fied'}` is gone; `t0045`:298-321 narrows the D-245 guard to one machine-checkable exception and *adds* assertions. `DECLARED_FIELDS` (`markup.js`:46-52) still holds the same five labels in `fieldContract` order with the same `sourcePath` reads, `未记录` fallback, read-only `cvn-kv` body (`:54-57`) and de-hosted evidence. The diff touches only `shown()`, `RISK_LEVELS`/`riskMeaning()` and comments. |
| 2 | `FORBIDDEN_CLAIM` literal is a narrow sanitization exception, not a revived runtime claim | pass | Single literal `const FORBIDDEN_CLAIM = 'runtime-verified';` (`markup.js`:12), used only in `NEGATED_CLAIM` (`:13`) and the strip in `shown()` (`:17`). `t0045`:304-309 proves exactly one declaration, exactly one literal, and no `FORBIDDEN_CLAIM` line matching `cvn-\|<div\|data-testid\|return \``. `t0051`:105-114/122-129 proves the token never reaches the DOM for all 13 tools or adversarial inputs. |
| 3 | Negative text stays negative | pass | `shown()` maps `未\s*runtime-verified → 未运行验证` first, then drops a bare `runtime-verified → ''`; the old positive `.replaceAll(PROMOTION, '运行验证')` is removed (`markup.js`:14-17). `t0051`:26 and `:122-129` assert negation→`未运行验证`, bare token→neither `运行验证` nor `runtime-verified`. `t0045`:317-320 proves the same for bare claim in `description` and `name`. |
| 4 | Risk vocabulary drift guarded | pass | `RISK_LEVELS` exported and marked non-authoritative (`markup.js`:24-34); `riskMeaning()` uses `hasOwnProperty` so `constructor`/`__proto__`/unknown levels borrow no known meaning (`:35-39`). `t0051`:132-156 does full-key `Object.keys` equality + `{...RISK_LEVELS}` deep-equal vs `registry.riskModel.levels`, renders every authoritative level including future keys, and rejects unknown levels with no separator / no known meaning / `未记录`. This is D-251's accepted minimum path. |
| 5 | No new visual / language regression | pass | No CSS, controller, state, tools.json or ADR change in the commit. Deterministic replay of old vs new `shown()` over all 13 `description` + `usage.text` values: `render_diff=0`, `bare=0`, `negated=13`; `风险含义` values deep-equal the registry, so all five rendered rows are byte-identical on current data. Labels and `未记录` unchanged. |
| 6 | No product docs changed beyond allowed evidence | pass | `git show --stat 3416e96`: exactly 4 files — `evidence/AGENT-UI-ANNOTATIONS-001/t0051-request-changes-d251.md` (allowed evidence), `markup.js`, `t0045` test, `t0051` test (+106/−13). No `docs/design/0029-tool-registry.md`, `todo/decisions.md`, `team/tools.json` or `agent-tools-ui.js`; no task state or index touched. |

## 2. Disposition of the prior findings

- **REV-T-0051-design-lead A2 (check-gaming, escalated as request-changes-hygiene): resolved.** The token is no longer assembled at runtime to make a guard pass; the guard is corrected to its real intent and made strictly stronger, and the latent positive-claim rewrite is deleted. The design-lead "do not repeat this pattern" condition is met by construction (single literal, strip-only, DOM-proof).
- **REV-T-0051-dev-reviewer N1: resolved per option (a).** The literal is permitted only in one named constant used for stripping; the guard retains `/verify|核验|verified/` on all three files after removing that one declaration, adds `verify-top-btn` / `data-popover-action=...verify` / `state.verified` / `\.verified\b` bans, keeps the `shell.css` `.cvn-btn.is-on` ban, and adds DOM-output proofs. No concatenation, `eslint-disable`, or widened regex.
- **REV-T-0051-dev-reviewer N2: resolved per the stated minimum.** Full-key deep-equal + unknown-level detection replaced the prose-only sync note. Upstream propagation is explicitly deferred with a recorded reason (out-of-scope `agent-tools-ui.js`), which D-251 permits.

## 3. Read-only checks re-run by this reviewer

```text
git show --stat 3416e96 : 4 files, +106/-13; commit message carries Decision:/Why:
git show 3416e96 (full diff) : only shown(), RISK_LEVELS/riskMeaning(), guard/tests/evidence changed
guard replication (read-only) : oneDeclaration=true, oneLiteral=true, notInDomLine=true,
    markup.js/controller.js/state.js pass both the stripped source guard and the extra
    verification-control/action/state guard; RISK_LEVELS exported
registry replay : tools=13, negated=13, bare=0, render_diff=0 (old vs new shown())
riskModel.levels : {low:'read-only', medium:'write / targeted-write / audit-visible',
    high:'shared-state / user-gated'} == RISK_LEVELS
L12 budgets : markup.js 81<=300, t0051 199<=400, t0045 335<=400, popover dir 6 files
```

## 4. Carried-forward items (non-blocking, restated not newly raised)

1. `RISK_LEVELS` remains a code copy; the drift guard is gate-time, not runtime. A future pass must inject authoritative `riskMeaning` from `team/tools.json` via `agent-tools-ui.js` so R27's single-source rule holds at runtime too.
2. The t0045 guard is a source-pattern check; standing D-251/L6 anti-gaming discipline still applies to future obfuscation attempts.
3. Gates were **not** re-run here (evidence reports them green) — Lead must re-run R1 gates on `3416e96` per D-251 / 不变量 L2. L5 and L6 remain outstanding; this approval is not acceptance.

## 5. Boundary of this verdict

Per `docs/conventions/review-protocol.md` and AGENTS.md, this approves only the **design / information-architecture resolution of the two T-0051 blocking findings**. It proves no executed tool, no runtime-verified status, no binding/approval claim, no task closure, and does not replace 验收 L0–L6 (especially L5 real-session and L6 user point-check). **T-0053 / T-0051 / D-248 / D-251 were not marked complete; no file other than this verdict was modified.**
