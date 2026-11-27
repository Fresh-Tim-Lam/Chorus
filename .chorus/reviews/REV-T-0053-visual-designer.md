---
reviewer: "visual-designer"
task: "T-0053 / D-251 — narrow recheck of the FORBIDDEN_CLAIM sanitizer replacement in commit 3416e96; this verdict file is the sole write"
review_task: "Read-only recheck of commit 3416e96 (fix(popover): correct D-245 guard and risk-level drift), evidence t0051-request-changes-d251.md, prior REV-T-0051-visual-designer.md, src/desktop/renderer/shell/content/popover/markup.js, tests/unit/t0051-declared-detail-fields.test.ts + t0045-popover-hover-persistence.test.ts, team/tools.json (13 descriptions) and shell.css .cvn-* rules. Verify: displayed detail text still comprehensible after swapping the runtime-assembled token for the named FORBIDDEN_CLAIM sanitizer; no runtime token reaches DOM; negative wording stays negative; no positive 运行验证 promotion; five-row order, missing=未记录, long-text wrap and CSS unchanged; no new visual claim."
risk: R1
verdict: approve   # narrow visual/readability recheck passes; NOT implementation acceptance, NOT a gate result, NOT task/decision closure
checklist:
  acceptance: pass          # all six requested recheck points satisfied; prior N2 latent-branch note is now resolved
  evidence: pass            # 3416e96 diff, t0051 request-changes evidence, REV-T-0051-visual-designer, markup.js, t0051/t0045 tests, tools.json (13 tools), shell.css inspected read-only
  scope: pass               # only this verdict file written; no product code, CSS, tests, registry, evidence, board or dispatch-log touched
  gate: not_run             # static/visual review only; R1 gates are Lead's (implementer-reported test/typecheck/build/check outputs not re-run here)
  regression: pass          # shell.css byte-unchanged vs fd7934e; DECLARED_FIELDS array byte-identical; no new glyph/asset/z-index/animation
  comprehensible: pass      # 13/13 descriptions render as '…（声明语义；未运行验证）。'; byte-identical to pre-fix output (0 differing descriptions)
  no_token_in_dom: pass     # 'runtime-verified' occurs exactly once in markup.js (the named constant, line 12); lines 13/17 only strip; DOM template line 56 has no token
  negation_preserved: pass  # '未 runtime-verified' -> '未运行验证' (negation 未 kept) for all 13 tools and adversarial inputs
  no_positive_promotion: pass # bare 'runtime-verified' -> '' (dropped), never '运行验证'; latent positive branch of prior commit removed entirely
  five_rows_and_missing: pass # fieldContract order/labels unchanged; undefined/null/''/[] -> 未记录; row count stays 5
  long_text_and_css: pass   # .cvn-kv strong { overflow-wrap:anywhere }, .cvn-body { overflow:auto }, .cvn-win max-height unchanged; N1 density note carried, not a regression
  no_new_visual_claim: pass # change is sanitizer semantics + risk-vocabulary guard only; no rendered claim added, bare claim removed
blockers: []
non_blocking_notes:
  - "N1 (density / long text, carried from REV-T-0051-visual-designer) — unchanged by 3416e96: the long contract label 'agent 用法（声明）' still wraps inside the fixed 32px .cvn-kv span (--space-12), values use overflow-wrap:anywhere and .cvn-body scrolls under a bounded .cvn-win. Nothing clips and there is no horizontal overflow; legibility remains acceptable, not a regression. Still a 验收 L6 user point-check item; no CSS change is made or allowed here."
  - "N2 (verification wording, now RESOLVED) — prior review noted a latent branch that would upgrade a future un-negated 'runtime-verified' into positive '运行验证'. Commit 3416e96 deletes that branch: bare token is now dropped to '', and the negated form stays '未运行验证'. This is strictly a claim-reduction safety improvement with no visual regression."
  - "Note on substring — '未运行验证' contains the substring '运行验证'; this is the negated phrase, not a positive claim. The tests correctly assert absence of '运行验证' only for the bare-token case (whose output is empty), so there is no false pass."
---

# REV-T-0053 — visual-designer narrow recheck verdict (FORBIDDEN_CLAIM sanitizer)

> Scope: read-only visual/readability recheck. **Nothing was modified except this verdict file.**
> Verdict: **approve** for the six requested narrow checks. Zero blockers. This is **not** implementation acceptance, **not** a gate result, and does **not** close T-0053 / T-0051 / D-248 / D-251 or mark any task complete, and does **not** substitute for 验收 L0–L6 (especially 验收 L5 real-session and 验收 L6 user point-check). Per the evidence file and commit message, T-0051 / D-248 remain open pending Lead gate re-run and re-review; re-review approval ≠ acceptance.

## 1. Requested rechecks

| # | Recheck | Result | Decisive evidence |
|---|---|---|---|
| 1 | Displayed detail text still comprehensible after replacing runtime-assembled token with the named FORBIDDEN_CLAIM sanitizer | **pass** | `shown()` now strips via one named constant (`markup.js` :12–17). Read-only simulation over all 13 registry descriptions: every rendered value is `…（声明语义；未运行验证）。` — plain Chinese, negation intact. Comparing old vs new `shown()` on the 13 descriptions yields **0 differing outputs** (byte-identical to the pre-fix rendering), so no legibility change. |
| 2 | No runtime token reaches DOM | **pass** | `grep` of `markup.js`: `runtime-verified` appears **once** (:12, the declaration). :13 builds `NEGATED_CLAIM` for stripping; :17 applies `.replace(NEGATED_CLAIM, …).replaceAll(FORBIDDEN_CLAIM, '')`; the DOM template at :56 interpolates only `escapeHtml(shown(value))`. t0045 guard asserts exactly one literal, that no `FORBIDDEN_CLAIM` line is a DOM-template line, and that rendered HTML for adversarial inputs contains no token; t0051 :105–129 asserts no `runtime-verified` in any tool's HTML. |
| 3 | Negative wording stays negative | **pass** | `未\s*runtime-verified → 未运行验证` keeps the negation `未` (\u672a) — confirmed for all 13 tools and for the adversarial `未 runtime-verified` input (t0051 :126). |
| 4 | No positive 运行验证 promotion | **pass** | Bare `runtime-verified → ''` (dropped), never `运行验证`: simulation shows 0 descriptions with a positive-only claim; t0051 :127–128 and t0045 assert bare-token output contains neither `运行验证` nor the token. The prior commit's latent positive branch is deleted, not weakened. |
| 5 | Five-row order / missing=未记录 / long-text wrap / CSS unchanged | **pass** | `DECLARED_FIELDS` (:46–52) is byte-identical to `fd7934e`: labels `工具作用 / 能力类别 / agent 用法（声明） / 风险含义 / 证据/出处` in fieldContract order; rows stay 5; `shown()`/`list()`/`riskMeaning()` keep 未记录 fallback (t0051 :72–90). `git diff fd7934e HEAD -- shell.css` is empty; `.cvn-kv strong { overflow-wrap:anywhere }`, `.cvn-body { overflow:auto }`, `.cvn-win { max-height:calc(100vh - 2*var(--space-4)) }` untouched. N1 density note carried, not a regression (see non_blocking_notes). |
| 6 | No new visual claim | **pass** | The commit's only render-facing change is the sanitizer semantics plus a non-authoritative risk-vocabulary drift guard (`RISK_LEVELS` export + `hasOwnProperty`, t0051 :132–157). No glyph, asset, CSS, z-index, animation or font/CDN introduced; no call-count / timestamp / agent/approval state rendered. Net claims are reduced (bare positive claim removed). |

## 2. What this review proves / does not prove

- **Proves:** the FORBIDDEN_CLAIM replacement is a render-equivalent, strictly safer sanitizer — comprehensible Chinese detail text, negation preserved, forbidden token out of the DOM, no positive verification promotion, and no change to row order, missing-value fallback, text wrapping or CSS.
- **Does not prove:** real GUI appearance, row-fit at every window size, or user comprehension (验收 L5 / 验收 L6, which the Agent does not substitute). The R1 gates (test / typecheck / build / check) were reported by the implementer, not re-run here; visual review ≠ 验收. The N2 risk-vocabulary deep-equal guard is a correctness/authority control outside this visual scope and was not independently judged beyond confirming it adds no rendered claim.

## 3. Boundary of this verdict

Per `docs/conventions/review-protocol.md` §5 and `AGENTS.md` §0.5 L10/L13 + §4 验收 L0–L6, this approves the **narrow visual/readability recheck of 3416e96 only**. It does not replace sibling dev-reviewer / design-lead verdicts, does not re-run the R1 gate, and closes no task or decision. **No task was marked complete, and nothing was modified except this verdict file.**
