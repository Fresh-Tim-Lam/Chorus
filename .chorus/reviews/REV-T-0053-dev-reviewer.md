# REV-T-0053 — dev-reviewer verdict (narrow recheck)

```yaml
reviewer: "dev-reviewer"
task: "T-0053"
recheck_of: "REV-T-0051-dev-reviewer.md (N1, N2)"
commit: "3416e969e248e5eb4e4e690e6d83a492fd8f93ba"
verdict: approve   # narrow recheck only: both prior blocking findings resolved; no task/task-state closure
checks:
  N1_runtime_concat_removed: pass
  N1_single_literal_strip_only: pass
  N1_no_eslint_disable_no_widened_guard: pass
  N2_guard_corrected_named_exception_stronger_bans: pass
  N3_shown_negation_and_bare_drop: pass
  N4_adversarial_render_tests_nonvacuous: pass
  N5_risk_levels_deepequal_unknown_detection: pass
  N6_five_fields_and_d240_241_242_244_unchanged: pass
  N7_evidence_honesty_single_source_open: pass
  gate_test_158_1118: pass-as-reported-and-independently-rerun
  gate_typecheck_build_check: pass-as-reported (not rerun by reviewer)
  budgets_markup_controller_css: pass  # 81 / 295 / 1991
reasons:
  - "N1: the runtime-assembled PROMOTION token is gone; one literal FORBIDDEN_CLAIM feeds only the negation regex and replaceAll-strip; no eslint-disable, no concatenation, guard regex retained and strengthened rather than widened."
  - "N2: the D-245 source guard keeps /verify|核验|verified/ over all three files (narrow, machine-checked declaration exception) and adds control/action/state bans, transition('verify') and shell.css assertions."
  - "N3/N4: rendered output verified directly — negated token -> 未运行验证, bare token -> empty string, no positive claim; adversarial tests fail under the old promotion logic, so they are non-vacuous."
  - "N5/N6: RISK_LEVELS is fully deep-equal to registry.riskModel.levels with per-level render probe and prototype/unknown-level detection; five-field contract and D-240/241/242/244 blocks are byte-identical to the prior reviewed commit."
  - "N7: evidence explicitly records that authoritative upstream propagation remains out of scope / deferred and T-0051/D-248 are not complete."
evidence_refs:
  - "commit 3416e96 (4 files: evidence/t0051-request-changes-d251.md, markup.js, t0045 test, t0051 test)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0051-request-changes-d251.md"
  - "src/desktop/renderer/shell/content/popover/markup.js"
  - "tests/unit/t0045-popover-hover-persistence.test.ts"
  - "tests/unit/t0051-declared-detail-fields.test.ts"
  - "team/tools.json (declaredDetailFields.fieldContract, riskModel.levels, 13 tools)"
  - ".chorus/reviews/REV-T-0051-dev-reviewer.md (N1/N2)"
```

## Verdict summary

**`approve` — narrow recheck only.** Both blocking findings from REV-T-0051-dev-reviewer (N1 guard gaming, N2 risk-vocabulary single-source violation) are resolved to the accepted remediation paths. All seven requested checks pass against commit `3416e96`, and the independent re-runs below corroborate the reported gates.

This verdict does **not** close T-0051 or T-0053, does **not** mark D-248 complete, does not change any task state, and does not replace the Lead's R1 gate re-run (不变量 L2), acceptance L0–L6, or 验收 L6 user check. Review pass ≠ acceptance pass.

## Checklist detail (7 requested verifications)

| # | Check | Result | Independent basis |
|---|---|---|---|
| (1) | Runtime concatenation removed; exactly one literal `FORBIDDEN_CLAIM`, strip-only; no eslint-disable / widened guard | pass | `markup.js`: literal `runtime-verified` count = **1**; `split(DECLARATION)` length = **2**; `PROMOTION` absent; no concatenation (`veri${` / `['runtime'` / `+`); no `eslint-disable`. Template expressions referencing the constant: only `` `未\\s*${FORBIDDEN_CLAIM}` `` (regex) and `replaceAll(FORBIDDEN_CLAIM, '')`. Every line containing `FORBIDDEN_CLAIM` is a declaration/regex/strip line — none matches `cvn-\|<div\|data-testid\|return \``. |
| (2) | D-245 guard corrected: named exception + strengthened control/action/state bans | pass | `t0045` lines 298-315 keep `not.toMatch(/verify\|核验\|verified/)` for all three files (markup.js has the one documented declaration stripped first), and **add** `/verify-top-btn\|data-popover-action=["'][^"']*verify\|state\.verified\|\.verified\b/`, the one-literal/one-declaration assertions, the DOM-template-line exclusion, `transition(...,'verify')` no-op and `.cvn-btn.is-on` CSS ban. Net guard strength increased, not decreased. |
| (3) | `shown()` preserves negation → `未运行验证`; bare token → `''`; no positive claim | pass | Direct render (imported `markup.js`): `未 runtime-verified` → `未运行验证`; sole `runtime-verified` → empty `<strong></strong>` with neither token nor `运行验证`. All 13 registry descriptions are negation-form (13/13), so rendered detail is unchanged from the pre-fix build. |
| (4) | Adversarial render tests non-vacuous | pass | `t0045:317-321` and `t0051:122-129` assert the bare positive case contains neither the token nor `运行验证` — under the old `.replaceAll(PROMOTION,'运行验证')` logic these assertions fail. `t0051:124` requires real negation data (`未运行验证`) and the `scrub` oracle drives all 13 tools, so an all-`未记录` render or mapping error fails. |
| (5) | RISK_LEVELS propagated **or** full all-key deep-equal + unknown-level detection | pass (minimum path) | Upstream propagation deferred (needs out-of-scope `agent-tools-ui.js`), so the accepted floor applies: `Object.keys(RISK_LEVELS)` equals `Object.keys(registry.riskModel.levels)`, `{...RISK_LEVELS}` deep-equals authoritative levels, every authoritative level (incl. a future added key) is render-probed, and `unlisted`/`constructor`/`__proto__`/`''` borrow no known meaning (verified: `__proto__` renders only `probe`, no ` · ` separator; `unlisted` → `未记录`). `riskMeaning()` uses `hasOwnProperty`. |
| (6) | Five-field rendering and D-240/241/242/244 invariants unchanged | pass | `git show fd7934e:markup.js` vs `3416e96`: tail from `const DECLARED_FIELDS` to EOF byte-identical; `controller.js` and `shell.css` byte-identical; `t0051` D-240/241/242/244 + budgets block byte-identical. Five rows in contract order, 13/13 sourcePath mappings, 未记录 fallback, de-hosted evidence, read-only body intact. |
| (7) | Evidence honesty about full single-source fix remaining open | pass | Evidence §N2 records that authoritative propagation requires editing `agent-tools-ui.js` (out of scope, Lead must re-dispatch) and is the deferred minimum path; `markup.js:24-29` labels `RISK_LEVELS` **NOT authoritative**; evidence §边界 states T-0051/D-248 not complete and "复审通过 ≠ 验收通过". |

## Independent reproduction record (read-only; no files modified except this verdict)

```text
HEAD                       : 12ef80b2... (3416e96 is an ancestor; no later commit touches the 4 reviewed paths; working tree == 3416e96)
commit 3416e96 name-status : M evidence/t0051-request-changes-d251.md, M markup.js, M t0045 test, M t0051 test  (4 files)
line counts                : markup.js 81, controller.js 295, shell.css 1991, t0045 335, t0051 199; popover dir 6 files; content/*.js 10
markup literal token count : 1 ; declaration split length 2 ; PROMOTION = false ; eslint-disable = false ; concatenation = false
guard (strip declaration)  : base /verify|核验|verified/ match = false for markup.js / controller.js / state.js ; strong ban match = false
render negated             : <strong>未运行验证</strong> ; token absent ; positive 运行验证 absent
render bare                : <strong></strong> ; token absent ; positive 运行验证 absent
render __proto__/unlisted  : 'probe' only (no borrowed meaning) / 未记录
RISK_LEVELS == riskModel.levels (JSON equality) : true
13 tools                   : with token 13, with 未 <token> 13, bare-only 0
contract/invariant blocks  : DECLARED_FIELDS..EOF identical; D-240/241/242/244 block identical; controller.js/css identical vs fd7934e
tests (reviewer re-run)    : pnpm test -> 158 files / 1118 tests passed; focused t0045+t0051 -> 29 passed
typecheck/build/check      : not re-run by reviewer (Lead-reported pass, 不变量 L2)
```

## Non-blocking observations

- In `t0045:317`, the `{ name: CLAIM }` adversarial case is trivially satisfied by `toolDetailMarkup` (the detail body does not render `name`); it does not weaken the two substantive assertions (bare-positive / negated description), which are non-vacuous as shown above.
- The named-exception mechanism is self-consistent but couples the guard to the exact declaration spelling (`const FORBIDDEN_CLAIM = 'runtime-verified';`); the `split(...).toHaveLength(2)` assertion makes drift fail closed, which is acceptable for the narrow recheck.
- The full single-source remedy (authoritative `riskMeaning` propagated into the tool object) remains a genuine open item; the deep-equal guard is a tripwire, not runtime authority. This is honestly disclosed in both evidence and source comments and does not block this narrow recheck.

## Boundaries

- This review only cross-checked commit `3416e96` and its four paths plus the two authority sources (`team/tools.json`, prior verdict). **No file other than this verdict was modified** — no source, test, CSS, evidence, decision, task state, dispatch log or index changes.
- No task was marked complete; T-0051 / D-248 / T-0053 remain open for Lead gate re-run and closeout. Review pass ≠ acceptance pass, and this verdict does not certify 验收 L5/L6.
