---
reviewer: "dev-reviewer"
task: "T-0038 / D-240 — narrow recheck only; nothing modified except this verdict"
review_task: "Independent read-only recheck of commits d2518ba (ADR-0030 §14 append) and c417cb8 (D-240 decision/evidence/review), ADR-0030 §13/§14 (plus the superseded §2.6/§2.7/§11 Q7 originals), evidence AGENT-UI-ANNOTATIONS-001/t0037-adr0030-precision-corrections.md, t0038-adr0030-d240-preconditions.md and popover-file-plan-zmap-d240.md, and prior REV-T-0036-dev-reviewer.md B1/B2/B3. Verify: file plan resolves B1/B2; canonical z map resolves B3 and explicitly supersedes §2.7/§2.6/§11 Q7; Q7 RESOLVED, Q2 OPEN, Q1/Q3-Q6 defaults pending L6; append-only discipline and zero product-code change; no remaining implementation blocker in the ADR."
risk: R1
verdict: approve   # narrow recheck only — NOT implementation approval, NOT a task-closure approval
checklist:
  b1_file_plan: pass          # §14.1 content/popover/ subfolder + five-section README + ≤300-line modules; no new direct content .js
  b2_g3_css_ratchet: pass     # §14.1 no new G3 debt/rebaseline; §14.2 delete/replace old .agent-tool-detail CSS, shell.css net non-increase
  b3_canonical_z_map: pass    # §14.3 ten-value map, source-verified; explicit SUPERSEDES (a)-(d) of §2.7 bands/formula, §2.6 guide z, §11 Q7
  question_status: pass       # §14.4 Q7 RESOLVED by D-240; Q2 OPEN; Q1/Q3-Q6 default-pending-L6; no default promoted to confirmed
  append_only: pass           # d2518ba +130/0, c417cb8 +149/0; §1-§13 preserved verbatim; §14 added after last §13 line
  product_untouched: pass     # no src/** or tests/** hunk in either commit; working-tree src/tests clean; current counts 243/1995/10/16 unchanged
  no_remaining_blocker: pass  # B1/B2/B3 all discharged as recorded authority; residual implementation risks noted in §5, not blockers
  evidence: pass
  scope: pass
  gate: unclear               # design-only: no implementation to gate; 验收 L0-L4 not run (N/A here)
  regression: unclear         # z-map verified against source text; runtime layering not exercised (验收 L5/L6 remain)
reasons:
  - "B1 resolved: §14.1 pins every net-new responsibility (drag/resize/guides/keyboard/per-window color + markup/aria) into new src/desktop/renderer/shell/content/popover/ with a five-section README (职责/边界/依赖/设计取舍/约束 = scripts/src-layout-core.mjs:9 README_SECTIONS) and modules ≤300 lines (G4 at src-layout-core.mjs:146-160). §14.1 also records the budget math (agent-tools-ui.js 243/300, shell.css 1995/1995) that made the original two-file plan infeasible."
  - "B2 resolved: §14.1 forbids new direct .js under content/ (verified 10/10 = DIRECT_HARD_LIMIT, src-layout-core.mjs:12/:139-142) and forbids using ui/ (16/16 debt) or G3 debt re-registration as an escape; a popover/ subfolder is separately counted by G3 (src-layout-core.mjs:126-144) so a small set of modules is structurally viable. §14.2 demands deletion/replacement of the old .agent-tool-detail baseline and shell.css net non-increase (≤1995) with no silent re-baseline (REV-T-0017 N1 precedent)."
  - "B3 resolved: §14.3 defines a single canonical map — tab-context-menu=20, history-menu=40, history-detail=41, tool-detail=42, guides=49, popover=50, dragging=60, file-toc=100, toast=300, tooltip=301 — and independently re-verified every anchor against current source (shell.css:954=42, :1134=40, :1140=41, :1482/:1567=20, :1528=calc(--z-toast+1)=301, :1547=--z-toast=300, :1957=var(--z-popover,40) fallback explicitly not authoritative; ui/tokens.css:82=100, :85=300). file-citation-button=80 (shell.css:1910) is explicitly left out of scope per §14.3 '范围', consistent with L13."
  - "Supersede markers are explicit and addressable: §14.3(a) §2.7 band '5/15/20+/50', (b) §2.7 unbounded formula '20+(++zSeq%1000)', (c) §2.6 guide z=15, (d) §11 Q7 '集成时核对冲突' + its open status. Original §2.6 (:69-74), §2.7 (:76-78) and §11 Q7 (:213) remain verbatim as历史原文; §14 is a later authority layer, not a silent rewrite."
  - "Question honesty: §14.4 marks Q7 RESOLVED by D-240 (no longer a dispatch blocker), Q2 OPEN including D-236 Q22 with an explicit prohibition on writing it as solved, and Q1/Q3/Q4/Q5/Q6 as ADR defaults pending 验收 L6. None of the defaults is presented as user-confirmed."
  - "Append-only/scope: git show --stat d2518ba = ADR (+77) + t0038 evidence (+53), 0 deletions; c417cb8 = REV-T-0036 review (+99) + board.jsonl (+2) + file-plan evidence (+44) + dispatch-log (+3) + decisions.md (+1), 0 deletions. The d2518ba ADR hunk starts only after the last §13 line (256) and adds §14 (ADR now 333 lines). Both commits carry Decision:/Why: (L10). No src/** or tests/** hunk in either; git status shows no src/tests modification; live counts unchanged (agent-tools-ui.js 243, shell.css 1995, content/ 10 direct .js, ui/ 16 direct .js, popover/ not yet created — as intended for a design-only round)."
  - "No remaining implementation blocker in the ADR: every prior NO-GO condition now has an authoritative, machine-checkable disposition (§14.1-§14.4 + §14.5 checklist). §14.5 also adds the line-budget / old-CSS-deletion / z-check rows that REV-T-0036 §3/§6 found missing from §10. D-240 (todo/decisions.md:234) carries the Lead decision, so implementation can be dispatched with unambiguous落点 and z values."
evidence_refs:
  - "d2518ba18109516b446e5281f3d9e807b58253c8 (git show --stat/--format=fuller + full diff; +130/0; Decision:/Why:)"
  - "c417cb845f14d734d5149127da3ba59e9316aeca (git show --stat/--format=fuller; +149/0; Decision:/Why:)"
  - "docs/design/0030-popover-covenant-style.md (§2.6 :69-74, §2.7 :76-78, §11 Q7 :213, §13 :222-256, §14 :258-333)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0037-adr0030-precision-corrections.md, t0038-adr0030-d240-preconditions.md, popover-file-plan-zmap-d240.md"
  - ".chorus/reviews/REV-T-0036-dev-reviewer.md (B1 :16/56-57, B2 :17/58-59, B3 :18/87, Q1-Q7 :79-89, 放行条件 :91-95)"
  - "todo/decisions.md:234 (D-240)"
  - "scripts/src-layout-core.mjs:9-14, :109-160 (G1/G2/G3/G4); source spot-check shell.css/tokens.css line counts and z anchors listed above"
  - "docs/conventions/review-protocol.md:38-45, :46-68, :82; AGENTS.md §0.5 L10/L12/L13, §4 验收 L0-L6"
notes:
  - "Residual implementation risk (not a design blocker): the old .agent-tool-detail CSS occupies only shell.css:953-955 (3 lines), while §14.2/REV-T-0036 estimate ~60-120 new Covenant CSS lines. Keeping shell.css ≤1995 therefore requires offsetting deletions elsewhere in the same commit; §14.2 fixes the constraint and §14.5 makes it checkable but does not name the source lines. Implementer must find them; if infeasible, escalate to Lead for an explicit re-baseline decision (L10) — never silently grow the file."
  - "Carry-forward: tests/unit/t0031-agent-tools-ui.test.ts:238-240 still assert the old visuals (pointer-events:auto / resize:both / z-index:42 / --color-bg-raised); §14.2 correctly records that the implementation task must rewrite them. No test was changed in this design-only round."
  - "Acceptance boundary: this is a narrow M4 dev review. It does not approve implementation, does not run or accept 验收 L0-L6 (L5 real DSH GUI, L6 user point-check remain Lead/user-run), and does not mark any task complete or close D-239. T-0035 L6 stays failed until the rework is re-reviewed and user-accepted."
---

# REV-T-0038 — dev-reviewer narrow recheck verdict

> Scope: read-only recheck of commits `d2518ba` and `c417cb8`, ADR-0030 §13/§14 and the superseded §2.6/§2.7/§11 Q7 originals, T-0037/T-0038 evidence, and prior REV-T-0036-dev-reviewer.md B1/B2/B3. **Nothing was modified except this verdict file.**
> Verdict: **approve** for the narrow precondition-resolution recheck. This is **not** implementation approval, **not** a task-closure approval, and **does not** substitute for 验收 L0–L6.

## 1. B1/B2 — file plan verified

| Requirement | Where | Result |
|---|---|---|
| New `content/popover/` subfolder for all net-new drag/resize/guides/keyboard/color + markup/aria | §14.1 | pass |
| Five-section README (职责/边界/依赖/设计取舍/约束) | §14.1; matches `README_SECTIONS` at `scripts/src-layout-core.mjs:9` | pass |
| Each new module ≤300 lines | §14.1; G4 at `:146-160` | pass |
| No new direct `.js` under `content/` (stays 10/10 = G3 hard limit) | §14.1; `:12`, `:139-142`; live count 10 | pass |
| No new G3 debt / no re-baseline | §14.1 last bullet + §14.2 | pass |
| Old `.agent-tool-detail` CSS deleted/replaced; `shell.css` net non-increase (≤1995) | §14.2; live count 1995 | pass |

`content/` is not a module root (`isModuleRoot = parent === srcRoot`, `src-layout-core.mjs:132`), so the new subfolder gets its own G3 direct-source budget — the plan is structurally viable, not merely aspirational.

## 2. B3 — canonical z map and SUPERSEDES verified

| Use | z | Source anchor | Match |
|---|---|---|---|
| tab-context-menu | 20 | `shell.css:1482`, `:1567` | ✓ |
| history-menu | 40 | `shell.css:1134` | ✓ |
| history-detail | 41 | `shell.css:1140` | ✓ |
| tool-detail (old baseline, to be replaced) | 42 | `shell.css:954` | ✓ |
| guides | 49 | reserved band (above overlays, below popover) | decision |
| popover / dragging | 50 / 60 | new band; `50 ≤ z < 60`, dragging temporarily 60 | decision |
| file-toc | 100 | `ui/tokens.css:82` (`--z-popover:100`); `shell.css:1957` fallback 40 not authoritative | ✓ |
| toast | 300 | `ui/tokens.css:85`, `shell.css:1547` | ✓ |
| tooltip | 301 | `shell.css:1528` (`calc(var(--z-toast)+1)`) | ✓ |

Explicit supersede markers: §14.3(a) §2.7 `5/15/20+/50` bands → canonical map; (b) §2.7 `20+(++zSeq%1000)` formula → bounded popover band; (c) §2.6 guide `z-index:15` → 49; (d) §11 Q7 open "集成时核对冲突" → Q7 RESOLVED. §14.3 "范围" explicitly leaves `file-citation-button`=80 (`shell.css:1910`) untouched, consistent with the no-unrequested-refactor boundary.

## 3. Question status verified

§14.4: Q7 = **RESOLVED by D-240**; Q2 = **OPEN** (with D-236 Q22; explicit "不得写成已解决或已关闭"); Q1/Q3/Q4/Q5/Q6 = **默认，待 L6**. §14.5's checklist repeats the same classification. No default is promoted to a user-confirmed value.

## 4. Append-only and product-code boundary verified

- `d2518ba`: ADR +77, evidence +53, **0 deletions**; the diff begins after §13's last line and adds §14 (ADR 256 → 333 lines). §1–§13 remain verbatim; §13's N1–N5 corrections stay effective.
- `c417cb8`: review file +99, board.jsonl +2, file-plan evidence +44, dispatch-log +3, decisions.md +1, **0 deletions**.
- Neither commit has a `src/**` or `tests/**` hunk; `git status -- src tests` is empty; live counts (243 / 1995 / 10 / 16) are unchanged and `content/popover/` is intentionally not yet created.
- Both commits carry `Decision:` / `Why:` (L10).

## 5. Remaining blocker assessment

No implementation blocker remains **in the ADR**: B1/B2/B3 are discharged as recorded, re-checkable authority, and §14.5 supplies the line-budget / CSS-deletion / z-value / question-status rows that REV-T-0036 found missing from §10. Two honest carry-forwards (neither a design blocker of these design-only commits):

1. **CSS offsetting deletions unnamed.** The old popover CSS is only `shell.css:953-955` (3 lines) versus an estimated ~60-120 new Covenant lines; meeting ≤1995 requires finding other lines to remove in the same implementation commit. §14.2 fixes the constraint and §14.5 makes it checkable; if the implementer cannot meet it, escalate to Lead for an explicit re-baseline decision (L10) rather than silently growing the file.
2. **Stale test assertions.** `tests/unit/t0031-agent-tools-ui.test.ts:238-240` still assert the old visuals; §14.2 correctly assigns their rewrite to the implementation task.

## 6. Boundary of this verdict

Per `docs/conventions/review-protocol.md` and AGENTS.md: approves **only** the narrow B1/B2/B3 + Q-status + append-only recheck. It does not approve implementation, does not run or accept 验收 L0–L6 (L0/L1/`pnpm check`/L4 by implementer + Lead; L5 real DSH GUI and L6 user point-check by Lead/user), and does not close D-239 or mark any task complete. T-0035 L6 stays failed until the rework is re-reviewed and accepted by the user. **No task was marked complete; only this verdict file was written.**
