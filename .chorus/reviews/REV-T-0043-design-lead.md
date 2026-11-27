---
reviewer: "design-lead"
task: "T-0043 / D-242 — design-lead review only; this verdict file is the sole write"
review_task: "Retry review after the first review agent failed without a closing message. Read-only re-review of ADR-0030 §16 (:443-570, Q8 Chorus-native popover tokens/geometry) and evidence/AGENT-UI-ANNOTATIONS-001/t0043-adr0030-q8-chorus-native-tokens.md against src/desktop/renderer/ui/tokens.css, src/desktop/renderer/shell/shell.css overlay precedents, docs/design/brand/frontend-system.md §3, todo/decisions.md D-241/D-242/D-243, ADR-0030 §15 (S1-S5 / §15.2 no-guide / §15.3 rAF / §15.4 retained T-0041 fixes), evidence/popover-q8-q9-rulings-d242.md, evidence/l5-drag-performance-preregistration-d243.md and prior REV-T-0042-design-lead.md / REV-T-0042-dev-reviewer.md, under AGENTS.md §0.5 L10/L13 + §4 验收 L0-L6. Verify: Q8 resolved by a concrete Chorus-native proposal; values derive from tokens.css / shell.css overlay precedents / brand §3; no Covenant palette / 360 / 38 / 10 / 2px / shadow / type-scale copied; no new global token unless R1-gated; per-window identity, geometry, focus ring, motion, resize bounds and minimized height specified; §15 no-guide and rAF drag rules preserved; Q9 preregistration consistent with D-243; evidence honest. Explicitly decide Q11 (header identity: light tint / flat brand treatment / retained same-color gradient) and record rationale."
risk: R1
verdict: approve   # design compliance of the requested checks + explicit Q11 decision; NOT implementation acceptance, NOT a gate result, NOT task/D-239/D-242 closure
checklist:
  reviewed_artifacts_unchanged: pass      # git diff ab44fb6..HEAD (a1a4bdc) AND ab44fb6..0563dc0 for ADR §16 + evidence: empty
  q8_concrete_chorus_native_proposal: pass # §16.2 token map + §16.3 geometry table give reproducible values, not "reference Covenant again"
  values_derive_from_tokens_shell_brand: pass # every §16.2/§16.3 value traced to tokens.css / shell.css overlays / brand §3 (one precision nit N1)
  no_covenant_literal_copy: pass          # 320/40/12px/1px/--shadow-2/Chorus type scale; explicit non-360/38/10/2/280x200/shadow/stops deltas
  no_new_global_token_r1_gated: pass      # §16.1: zero new global tokens; --popover-identity is local, value domain = 3 existing semantic tokens; promotion needs Lead R1
  per_window_spec_complete: pass          # identity rotation §16.4; geometry §16.3; focus ring §16.2; motion §16.6; resize bounds §16.3; minimized height 42px §16.3
  q15_no_guide_and_rAF_preserved: pass    # §16.0 "明确不覆盖" + §16.5: no guide/z=49, rAF coalescing, no per-frame DOM/layout, no drag transition
  q9_preregistration_consistent_d243: pass # §16.6 metric = D-243 ④; §16.7 no cross-env compare = D-243 ⑤; stale 60-moves figure not reintroduced (doc-sync nit N2)
  evidence_honest: pass                   # §1 anchors verified; §2 two paths; §3 boundary matches git; §5 keeps Q9/Q10/Q11 open; no acceptance/closure overclaim
  q11_decided: pass                       # LIGHT SOLID TINT (§16.4 preferred branch); gradient branch declined; flat uniform treatment declined - rationale in §2
  scope_two_paths_only: pass              # only this verdict file written by this review
  gate: unclear                           # design-only: no gates run; L0/L1/pnpm check/L4 Lead re-run, L5 real session and L6 user point-check still owed
  regression: not_applicable              # design-only, no runtime delta to regress
blockers: []
non_blocking_notes:
  - "N1 — evidence §1 (:18) and ADR §16.1.2 (:463) say history-menu / history-detail / file-toc all use `--color-border-strong`; measured shell.css:1132/:1138 use `--color-border`, only file-toc:1955 uses `--color-border-strong`. The popover's chosen `--color-border-strong` is still grounded in a real overlay precedent (file-toc) and `--color-border` is correctly used for the inner separator (§16.2); derivation stands, but the 'all three' phrasing should be tightened to avoid a false anchor. Precision nit, not a design defect."
  - "N2 — §16.7 (:557) ties Q9 pre-registration to D-242 and does not cite D-243. D-243 entered todo/decisions.md in commit 0563dc0 (after §16 was authored in ab44fb6), so this is an expected doc-sync lag, not a contradiction: §16 defers the concrete spec to Lead pre-registration and D-243 supplies it. Implementation/L5 must cite D-243 (compositor frame source, ≥120 moves/s or recorded actual rate, percentile method) rather than relying on the §15.6 '≥60 pointermove over 2s' historical figure."
  - "N3 — user brief states HEAD=0563dc0; actual HEAD is a1a4bdc ('docs(audit): record failed T-0043 design review dispatch'), a bookkeeping commit created after the first review agent failed. `git diff ab44fb6..0563dc0` and `ab44fb6..a1a4bdc` for both reviewed files are empty, so the reviewed artifacts are byte-identical regardless of which HEAD is used. Bookkeeping only."
  - "N4 — evidence §4 (:51) reproduction uses `git show --stat HEAD`; at current HEAD (a1a4bdc) that no longer yields the two-file T-0043 stat verbatim. Use `git show --stat ab44fb6` / `git diff ab44fb6^ ab44fb6`. Same class as REV-T-0042 N1."
  - "N5 — Q8 is marked RESOLVED by T-0043 but remains a design proposal: per D-242 it still needs design-lead review (this verdict) and, if Lead elects, an R1 guard before implementation. This verdict does not authorize implementation; dev-implementer must not invent token/geometry values."
decision_q11:
  question: "Header identity form - light solid tint, flat brand treatment, or retained same-color gradient (ADR §16.4 / §16.7 Q11)."
  decision: "LIGHT SOLID TINT - `color-mix(in srgb, var(--popover-identity) 12%, var(--color-bg-raised))` as specified in §16.4."
  rationale:
    - "Brand compliance: brand §3.1⑤ (:84) forbids gradients/3D/glow, with a single narrow exception for an existing page-background radial gradient. A per-window header gradient is not that exception; a solid tint is fully compliant. This is the decisive constraint."
    - "D-241 user intent: the explicit L6 rejection was '没让你完全照抄covenant的样式', and Covenant's signature header was precisely the `rgba(color,0.16) -> #f8fafc 62%` gradient. A solid 12% tint keeps per-window identity while removing the gradient stops the user objected to; a re-derived gradient would retain the visual echo of the copied element."
    - "Retains the protected T-0041 semantic without rollback: §15.4 protects the same-color head fix as '由窗色派生、无硬编码蓝'. Light tint is still derived from the window identity token with no hardcoded blue, so the semantic survives; only the form changes from gradient to solid - which is exactly the form-level tension Q11 was opened to resolve."
    - "Rejects flat uniform brand treatment: it would drop head dyeing from the identity chain, breaking §15.2.4's retained '边框 = 头栏同色' and §16.4's '边框/身份点/头栏/手柄同源' requirement, and weakening the per-window identity the review explicitly requires."
    - "Contrast safety: 12% of a semantic identity color into opaque #1b2e2a keeps --color-text-primary (#f6ede1) at ~14:1 on brand §3.1 (:73/:84) figures, clearing the ≥4.5:1 requirement in §16.6 and brand §3.1①."
  effect: "Q11 is resolved to the light-tint branch. The gradient alternative in §16.4 is historical only; implementation must not use it unless a later Lead/user decision reopens Q11, and any such gradient must be token-derived, carry no hardcoded blue and no Covenant .16/62% stops, and be re-reviewed."
reasons:
  - "Q8 (PASS): §16.2 and §16.3 convert the previously OPEN §15.7 Q8 into concrete, reproducible values (opaque --color-bg-raised base, 1px --color-border-strong, 12px --panel-radius, --shadow-2, 320px default width in a 288-448px range, 40px head / 42px minimized, 12/16/16px body padding, 288x160 resize floor, 120/160ms motion). Each is derived from an existing token, not from a second look at Covenant. This directly answers REV-T-0042-design-lead N3 before implementation, and keeps D-242's owner split intact (design proposal, design-lead review, Lead R1 if elected)."
  - "Derivation (PASS, nit N1): every numeric/ colour claim in §16.2/§16.3 was checked against src/desktop/renderer/ui/tokens.css (:10/:12/:13/:14/:15/:19-23/:26-34/:37-48/:51-56/:76-80/:82/:90/:93) and the shell overlay precedents at :1132/:1138/:1955, plus brand §3.1-§3.3 (:65-100). Values match exactly; --shadow-2, --panel-radius, --space-12, --btn-height-md, --dur-fast/base and --ease-standard are all real tokens. The single imprecision is the 'all three use --color-border-strong' phrasing (N1)."
  - "No literal copy (PASS): §16.3 explicitly contrasts each Chorus value against the Covenant one (320 vs 360, 40 vs 38, 12 vs 10, 1px vs 2px, 0 8px 24px vs 0 14px 36px, 8px vs 9px dot, 6x16 vs 14x16 grip, 288x160 vs 280x200). Font sizes 12/13/15px coincide with Covenant's stack but are Chorus --fs-xs/--fs-sm/--fs-h2; §16.2 (:489) and §15.1 (:364) pre-empt the 'equal means copied' misreading. Line heights 1.6/1.35 come from brand §3.2, not Covenant's 1.5. Identity uses three existing semantic tokens, not Covenant's eight hex colours."
  - "Token governance (PASS): §16.1 (:467) adds no global design token. --popover-identity is a component-local custom property whose value domain is limited to --color-highlight/--color-success/--color-action; --color-danger is reserved for severity; any promotion to a global ui/tokens.css token or any new geometry/colour constant must first get Lead R1. That is exactly D-242's R1 gate."
  - "Per-window spec (PASS): identity rotation by stable kind/id key (§16.4), full geometry table (§16.3), global focus ring --color-focus-ring 2px+2px offset that does not follow identity (§16.2), motion limited to opacity/transform with reduced-motion zeroing and no drag transition (§16.6), resize bounds 288x160 .. min(448px,100vw-16)x100vh-16 (§16.3), minimized height 42px derived as 40+2x1px (§16.3). No requested dimension is missing."
  - "§15 preservation (PASS): §16.0's '明确不覆盖' list and §16.5 keep §15.2 guide deletion (no #insp-guides / updateGuides / guideGeometry / z=49, no shim) and §15.3 rAF pipeline (one-shot coordinate slot, frame-boundary commit, ≤1 position write per frame, no per-frame DOM/layout reads, final flush). §16.6 additionally forbids a CSS transition on drag position so it cannot compete with rAF. S6/S7/S8 supersede only the 280x200 placeholder and Q8 status."
  - "Q9/D-243 (PASS, nit N2): §16.6's L5 metric 'p95 <=16.7ms' matches D-243 ④ verbatim, §16.7's '无基线不跨环境比较' matches D-243 ⑤, and §16 does not reintroduce the stale '≥60 pointermove over 2s' figure that dev-reviewer flagged in REV-T-0042. D-243 postdates §16's authoring commit, so §16 cites D-242 for ownership; the pre-registration spec itself is consistent and is carried in D-243 + l5-drag-performance-preregistration-d243.md."
  - "Evidence honesty (PASS): §1 anchors were spot-checked against tokens.css brand §3 and current shell.css; §2 declares exactly two writes (ADR §16 + this evidence); §3 boundary matches the measured git diff (no src/tests/css/todo/state/index/existing-evidence changes); §5 keeps Q9/Q10/Q11 open and states gates were not run and acceptance is not implied. No task, D-239 or T-0043 closure is claimed."
  - "Boundary: per docs/conventions/review-protocol.md and AGENTS.md §0.5 L10/L13, this approves design compliance of the requested checks and decides Q11 only. It does not replace 验收 L0-L6, validate real Electron pointer sequences, frame timings, visual appearance or user acceptance, and does not stand in for the sibling dev-reviewer review. T-0043, D-242 and D-239 stay open; T-0035 L6 remains failed until the rework is accepted by the user. Nothing was modified except this verdict file; no task was marked complete."
evidence_refs:
  - "git diff ab44fb6..HEAD (a1a4bdc) and ab44fb6..0563dc0 -- docs/design/0030-popover-covenant-style.md evidence/AGENT-UI-ANNOTATIONS-001/t0043-adr0030-q8-chorus-native-tokens.md (both empty); git log --oneline -12 (ab44fb6 = T-0043 §16 commit; 0563dc0 = verdict/Q8-Q9 prereq record; a1a4bdc = failed-review dispatch record)"
  - "docs/design/0030-popover-covenant-style.md §16 (:443-570; §16.0 :450-458, §16.1 :460-467, §16.2 :469-489, §16.3 :491-512, §16.4 :514-519, §16.5 :521-525, §16.6 :527-550, §16.7 :552-562, §16.8 :564-570) and §15 (:335-442; S1-S5 :342-352, §15.2 :367-375, §15.3 :377-387, §15.4 :389-394, §15.7 :426-435)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0043-adr0030-q8-chorus-native-tokens.md (:1-63; §1 anchors :11-25, §2 two-path write :27-38, §3 boundary :40-46, §4 reproduction :48-56, §5 Q8/Q9/Q10/Q11 :58-63)"
  - "src/desktop/renderer/ui/tokens.css (:10/:12/:13/:14/:15/:18-23/:26-34/:37-48/:51-56/:58-63/:76-82/:88-93) - all §16.2/§16.3 token values verified"
  - "src/desktop/renderer/shell/shell.css (:1129/:1132/:1138/:1952/:1955 overlays; :955-982 current rejected Covenant-literal baseline; :978-979 guide residue to delete at implementation)"
  - "docs/design/brand/frontend-system.md §3 (:59-100; §3.1⑤ no-gradient :84, §3.1① contrast :84, §3.2 type scale :89, §3.3 motion/shadow/focus :97-100)"
  - "todo/decisions.md D-241 (:235), D-242 (:236), D-243 (:237); evidence/popover-q8-q9-rulings-d242.md (:9-26); evidence/l5-drag-performance-preregistration-d243.md (:6-41)"
  - ".chorus/reviews/REV-T-0042-design-lead.md (N1-N5, especially N3 Q8-before-implementation), .chorus/reviews/REV-T-0042-dev-reviewer.md (P4 token values, P5 measurement, frame-source/moves-per-sec caution)"
  - "AGENTS.md §0.5 L10/L13, §4 验收 L0-L6; docs/conventions/review-protocol.md (review ≠ acceptance)"
---

# REV-T-0043 — design-lead verdict (design compliance + Q11 decision)

> Scope: read-only retry review of ADR-0030 §16 and its T-0043 evidence after the first review agent failed without a closing message. **Nothing was modified except this verdict file.**
> Verdict: **approve** for design compliance of the requested checks, with an explicit **Q11 decision: light solid tint**. Zero blockers; five non-blocking notes N1–N5. This is **not** implementation acceptance, **not** a gate result, and does **not** close T-0043 / D-242 / D-239, mark any task complete, or substitute for 验收 L0–L6 (especially 验收 L5 real-session and 验收 L6 user point-check).

## 1. Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 0 | Reviewed artifacts unchanged | pass | `git diff ab44fb6..HEAD` and `ab44fb6..0563dc0` for ADR + evidence both empty (N3). |
| 1 | Q8 resolved by concrete Chorus-native proposal | pass | §16.2 token map + §16.3 geometry table give reproducible values; answers REV-T-0042 N3. |
| 2 | Values derive from tokens.css / shell.css / brand §3 | pass | Every value traced to `ui/tokens.css`, shell overlays :1132/:1138/:1955 and brand §3.1–§3.3; one precision nit N1. |
| 3 | No Covenant palette / 360 / 38 / 10 / 2px / shadow / type-scale copied | pass | §16.3 explicit deltas; coincident font sizes pre-empted at §16.2 :489; three semantic tokens, not eight hex colours. |
| 4 | No new global token unless R1-gated | pass | §16.1 :467: zero new global tokens; `--popover-identity` local, value domain = 3 existing tokens; promotion needs Lead R1. |
| 5 | Per-window identity / geometry / focus ring / motion / resize bounds / minimized height | pass | §16.4, §16.3, §16.2, §16.6 all specify values; minimized = 42px = 40+2×1px. |
| 6 | §15 no-guide and rAF drag rules preserved | pass | §16.0 non-supersede list + §16.5; no guide/z=49, rAF coalescing, no per-frame DOM/layout, no drag transition. |
| 7 | Q9 preregistration consistent with D-243 | pass | §16.6 metric = D-243 ④; §16.7 no cross-env comparison = D-243 ⑤; stale ≥60-moves figure not reintroduced (doc-sync nit N2). |
| 8 | Evidence honest | pass | §1 anchors verified; §2 two paths; §3 boundary matches git; §5 keeps Q9/Q10/Q11 open; no closure overclaim. |
| 9 | Q11 explicitly decided | pass | **Light solid tint** chosen; rationale in §2 below. |

## 2. Q11 decision — header identity form

**Decision: light solid tint** — `color-mix(in srgb, var(--popover-identity) 12%, var(--color-bg-raised))`, i.e. §16.4's preferred branch. I decline both the retained same-color gradient and a flat uniform brand treatment.

Rationale:

1. **Brand rule is decisive.** `frontend-system.md` §3.1⑤ (:84) forbids gradients / 3D / glow; its sole exception is an existing page-background radial gradient, which a per-window header is not. A solid tint complies; a re-derived gradient does not.
2. **D-241 user intent.** The L6 rejection named copying Covenant style, and Covenant's signature was the `rgba(color,.16) → #f8fafc 62%` header gradient. A 12% solid tint keeps per-window identity while removing the stops the user objected to; retaining a gradient — even re-derived — preserves the visual echo of exactly the element rejected.
3. **No T-0041 rollback.** §15.4 protects the same-color head fix as "由窗色派生、无硬编码蓝". Light tint is still derived from the identity token with no hardcoded blue, so the protected semantic survives; only the *form* changes — which is the form-level tension Q11 was opened to settle.
4. **Flat treatment rejected.** A uniform brand header would drop head dyeing from the identity chain, breaking §15.2.4's retained "边框 = 头栏同色" and §16.4's "边框/身份点/头栏/手柄同源" requirement, and weakening the per-window identity this review explicitly requires.
5. **Contrast holds.** 12% of an identity colour into opaque `#1b2e2a` keeps `--color-text-primary` (#f6ede1) near 14:1 on brand §3.1 figures, clearing the ≥4.5:1 gate in §16.6.

**Effect:** Q11 is resolved to the light-tint branch. The gradient alternative in §16.4 is historical only. Implementation must not use it unless a later Lead/user decision reopens Q11; any such gradient must be token-derived, carry no hardcoded blue and no Covenant `.16/62%` stops, and be re-reviewed. The ADR is not edited by this review — the implementation dispatch must cite this verdict for Q11.

## 3. Design-lead assessment

§16 is a clean, append-only design overlay that converts §15's deliberately valueless "don't copy Covenant" rule into an auditable token/geometry proposal. The discipline is sound: S6/S7/S8 supersede only the 280×200 placeholder and the Q8 status, §1–§15 survive verbatim, and everything §15 protects (guide deletion, rAF coalescing, T-0041 semantics, D-240 file plan and z map except 49) is re-listed as not-superseded. No new global token is introduced, and the one local variable is fenced to existing semantic tokens with an explicit R1 promotion gate — exactly D-242's assignment. The evidence is honest about being a design proposal: it claims no gate, no acceptance and no closure, and leaves Q9/Q10/Q11 open.

The two accuracy notes (N1 border token, N2 D-243 doc-sync lag) are precision issues that do not change any design value; both are the same class as REV-T-0042's notes and should be carried into the implementation dispatch rather than reopening the ADR.

## 4. Non-blocking notes to carry forward

- **N1** — evidence §1 and §16.1.2 say all three shell overlays use `--color-border-strong`; measured: history-menu/history-detail use `--color-border`, only file-toc uses `--color-border-strong`. The chosen border token is still grounded in file-toc, and `--color-border` is correctly used for inner separators; tighten the phrasing, no value change.
- **N2** — §16.7 cites D-242, not D-243, because D-243 entered `decisions.md` in the later `0563dc0` commit. Consistent, just a doc-sync lag. L5 must cite D-243's compositor frame source, ≥120 moves/s (or recorded actual rate) and fixed percentile method — never the historical §15.6 "≥60 pointermove over 2s" figure.
- **N3** — brief says HEAD=0563dc0; actual HEAD=a1a4bdc (failed-review dispatch record). Both reviewed files are byte-identical from `ab44fb6` onward, so the artifact-unchanged verification holds either way.
- **N4** — evidence §4's `git show --stat HEAD` reproduction is stale at current HEAD; use `git show --stat ab44fb6` / `git diff ab44fb6^ ab44fb6` (same class as REV-T-0042 N1).
- **N5** — Q8 is RESOLVED as a *design proposal* only; D-242 still requires design-lead review (this verdict) and, if Lead elects, an R1 guard before implementation. dev-implementer must not invent token/geometry values.

## 5. Boundary of this verdict

Per `docs/conventions/review-protocol.md` and AGENTS.md, this approves **design compliance of the requested checks and decides Q11 only**. It does not replace 验收 L0–L6, validate real Electron pointer-capture sequences, frame timings, visual appearance or user acceptance, and does not stand in for the sibling dev-reviewer review. T-0043, D-242 and D-239 stay open; T-0035 L6 remains failed until the rework is re-reviewed and accepted by the user. **No task was marked complete, and nothing was modified except this verdict file.**
