---
reviewer: "visual-designer"
task: "T-0051 / D-248 / D-249 — visual readability review of the five declared detail rows; this verdict file is the sole write"
review_task: "Read-only review of commit fd7934e (feat(popover): render five declared detail fields), evidence t0051-declared-detail-rendering.md, src/desktop/renderer/shell/content/popover/markup.js, tests/unit/t0051-declared-detail-fields.test.ts, ADR-0029 R27-R29 (docs/design/0029-tool-registry.md :583-617), D-248/D-249 (todo/decisions.md :242-243), prior REV-T-0049-visual-designer.md, and current shell.css .cvn-* rules (:953-980) + tokens.css spacing/type scale. Check five-row readability: labels/values, long-text handling, missing=未记录, evidence de-hosting, no layout regression, no new CSS/glyph/asset, order from fieldContract. Explicitly rule on the display rewrite 未 runtime-verified -> 未运行验证 and on L5/L6 density."
risk: R1
verdict: approve   # visual readability of the 5-row declared detail passes; NOT implementation acceptance, NOT a gate result, NOT task/D-248/D-249 closure
checklist:
  acceptance: pass          # five-row detail is readable and contract-faithful; two non-blocking notes (N1 density, N2 verification rewrite) carried to L6
  evidence: pass            # fd7934e + t0051 evidence + markup.js + t0051/t0031 tests + ADR R27-R29 + D-248/D-249 inspected read-only
  scope: pass               # only this verdict file written; no product code, CSS, tests, registry, evidence, board or dispatch-log touched
  gate: not_run             # static/visual review only; R1 gates are Lead's (evidence records 158 files/1115 tests + typecheck/build/check PASS), not re-run here
  regression: pass          # CSS/glyph/asset/z/animation untouched; 5 rows replace 7 in the same cvn-kv structure; D-240/241/242/244 invariants covered by tests
  labels_values: pass       # all 5 labels == fieldContract labels; labels and values escapeHtml'd; values read from each declared sourcePath
  long_text: pass_note      # strong has overflow-wrap:anywhere; body overflow:auto under cvn-win max-height; no truncation/clamp but no horizontal overflow — see N1
  missing_value: pass       # shown()/list()/riskMeaning() all fall back to 未记录 for undefined/null/''/empty; row never dropped or blanked; tested
  evidence_dehost: pass     # redactEvidencePath keeps last 3 relative segments for absolute Win/POSIX paths; no host path in DOM; tested
  no_layout_regression: pass # markup.js only; shell.css byte-unchanged; cvn-kv/cvn-body structure reused; row count 7->5; no new z/guide/gradient
  no_new_css_glyph_asset: pass # git show --stat fd7934e = 4 files (markup.js, t0031 test, t0051 test, evidence); zero CSS; glyphs ⋮/📌/▢/—/× unchanged; no font/CDN
  field_order: pass         # DECLARED_FIELDS array order == fieldContract order (toolPurpose, capabilityCategory, agentUsage, riskMeaning, evidenceSource); asserted for 13 tools + full popover
  verification_rewrite: approve # "未 runtime-verified" -> "未运行验证" at render boundary only: negation preserved, forbidden token out of DOM, registry untouched — see N2
  density_l5_l6: note       # acceptable, not a blocker; longest label wraps in fixed 32px column — see N1; L6 user point-check still required (Agent cannot substitute)
blockers: []
non_blocking_notes:
  - "N1 (density / long text) — .cvn-kv span is flex:0 0 var(--space-12)=32px (tokens.css :48) while --fs-sm=13px (:32). The contract label 'agent 用法（声明）' is far wider than 32px and will wrap to several lines, making row 3 the tallest; legacy labels were only 2-4 CJK chars. Values use overflow-wrap:anywhere and .cvn-body has overflow:auto under .cvn-win max-height:calc(100vh - 2*var(--space-4)), so nothing clips and there is no horizontal overflow — legibility is acceptable, not a layout regression. No CSS change was made or is allowed here. Carry to 验收 L5/L6: point-check whether the wrapped label still reads clearly at default 320px window width; if users find it dense, fix by a separate CSS/label decision, not by patching this commit."
  - "N2 (verification rewrite) — shown() rewrites '未 runtime-verified' to '未运行验证' (negation kept) and a generic second branch rewrites a bare 'runtime-verified' to '运行验证'. All 13 rendered descriptions contain only the negated form, so current output is '…（声明语义；未运行验证）。' and assertably contains no forbidden token; the registry original is unchanged. Comprehension ruling: APPROVE — plain Chinese, negation intact, no runtime claim. Residual: the bare-token branch would upgrade a future un-negated 'runtime-verified' into a positive '运行验证'; if such text is ever added to a rendered field it must stay negated per R28/noExecutionClaim. Not a current defect."
---

# REV-T-0051 — visual-designer verdict (five-row declared detail readability)

> Scope: read-only visual/readability review. **Nothing was modified except this verdict file.**
> Verdict: **approve** for the requested readability checks. Zero blockers; two non-blocking notes (N1 density, N2 verification rewrite). This is **not** implementation acceptance, **not** a gate result, and does **not** close T-0051 / D-248 / D-249, mark any task complete, or substitute for 验收 L0–L6 (especially 验收 L5 real-session and 验收 L6 user point-check).

## 1. Explicit rulings requested

| Ruling | Decision |
|---|---|
| Display rewrite `未 runtime-verified` → `未运行验证` for user comprehension | **Approve (pass).** Render-boundary-only rewrite; negation preserved; forbidden token never reaches the DOM (R28 forbidden list); `team/tools.json` original untouched; all 13 tool descriptions render as `（声明语义；未运行验证）。`. See N2 for one latent, currently-inactive branch. |
| Density for L5/L6 | **Acceptable with a note, not a blocker.** Body scrolls (`overflow:auto`) under a bounded window (`max-height:calc(100vh - 2*var(--space-4))`), values wrap anywhere, so there is no clipping or horizontal overflow. The long contract label `agent 用法（声明）` wraps inside the fixed 32px label column and makes row 3 the tallest — a legibility item for L6 point-check, not a regression. See N1. |

## 2. Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Labels / values readable | pass | `toolDetailMarkup()` builds 5 rows from `DECLARED_FIELDS`; labels exactly the `fieldContract` labels; both label and value wrapped in `escapeHtml()`; values read from `description` / `tags.capability` / `usage.text` / `riskModel.levels`+`tags.risk` / `evidenceRef`. |
| 2 | Long-text handling | pass (N1) | `.cvn-kv strong { overflow-wrap: anywhere }` (shell.css :973) prevents horizontal overflow; `.cvn-body { flex:1; min-height:0; overflow:auto }` (:968) + `.cvn-win` max-height (:955) give vertical scroll. No ellipsis/line-clamp — intentional for declared facts; note the wrapped-label density. |
| 3 | missing = 未记录 | pass | `shown()` maps `undefined`/`null`/`''` → 未记录; `list()` returns `undefined` for empty arrays; `riskMeaning()` returns `undefined` when no level/tags; empty tool → 5×未记录; per-field fallback keeps row count 5. Tests at t0051 :72-90. |
| 4 | Evidence path de-hosting | pass | `redactEvidencePath()` (geometry.js :136-140) keeps last 3 relative segments for `C:\…` and `/…` paths; relative paths pass through; t0051 :129-145 asserts no `C:\Users` in body or full popover and exact match to helper for all 13 tools. |
| 5 | No layout regression | pass | fd7934e touches only markup.js + 2 tests + 1 evidence file; `cvn-kv`/`cvn-body` structure reused; row count drops 7→5; markup.js emits no `cvn-guide`/`gradient`/`z-index`; t0051 :147-157 re-checks D-240/241/242/244 invariants and `color-mix` token. |
| 6 | No new CSS / glyph / asset | pass | `git show --stat fd7934e` = 4 files, zero `shell.css`. Glyphs `⋮ / 📌 / ▢ / — / ×` are the pre-existing head controls, unchanged. No font, icon, CDN or remote resource claim. |
| 7 | Order from fieldContract | pass | `DECLARED_FIELDS` is authored in fieldContract order; t0051 :43-55 asserts rendered label list `==` contract label list for tool[0] and inside full popover; :57-70 checks every sourcePath for all 13 tools. Resolves T-0049 N1 (order was previously implicit). |
| 8 | Prior T-0049 notes carried forward | pass | N1 order → now explicit + tested. N2 density / N4 long text → existing CSS scroll+wrap, residual to L6 (N1 here). N3 resources → no new asset, confirmed. N5 legacy 7 rows → now replaced revolutionarily (L13), tested. |

## 3. What this review proves / does not prove

- **Proves:** the rendered five-row body is a byte-faithful, readable realization of the declared-field contract — correct labels/order/values, 未记录 fallback, de-hosted evidence, read-only with no controls, no layout or asset regression, and no forbidden verification token in the DOM.
- **Does not prove:** real GUI appearance, row-fit at every window size, or user comprehension — those are 验收 L5 (real DSH session) and 验收 L6 (user point-check), which the Agent does not substitute. The R1 gates recorded in the evidence (158 files/1115 tests, typecheck/build/check) were run by the implementer/Lead, not re-run here; visual review ≠ 验收.

## 4. Boundary of this verdict

Per `docs/conventions/review-protocol.md` §5 and `AGENTS.md` §0.5 L10/L13 + §4 验收 L0–L6, this approves **visual readability of the declared-field implementation only**. It does not replace sibling dev-reviewer / design-lead reviews, does not re-run the R1 gate, and closes no task or decision. **No task was marked complete, and nothing was modified except this verdict file.**
