---
reviewer: "dev-reviewer"
task: "T-0045 / D-244 — implementation review of commits 64c91eb (fix, 12 files, +390/-21) and 2712bcb (evidence commit-hash annotation, +1/-1); read-only, this verdict file is the sole write"
review_task: "Independent read-only dev review of the two commits, evidence/AGENT-UI-ANNOTATIONS-001/t0045-popover-hover-persistence.md, tests/unit/t0045-popover-hover-persistence.test.ts, live popover source and agent-tools-ui.js, and todo/decisions.md D-244, against eight requested checks: (1) isPersistent covers pinned/unpinned/minimized via effectiveMode != hover; (2) show() transient guard precedes !tool->hide so unresolved ids cannot hide a persistent window; (3) scheduleHoverClose and its timer callback guard on effectiveMode HOVER; (4) agent-tools-ui pointerover/out short-circuit on isPersistent; (5) clicking another tool still explicitly replaces; (6) verify/核验 control deleted (not renamed) from markup/action/state/CSS/tests/evidence; (7) the 11 new tests are non-vacuous and cover the requested scenarios; (8) D-241/D-242/D-243 constraints and formatting-only controller compaction to 295 are honest."
risk: R1
verdict: approve   # implementation review only — NOT 验收 L0-L6 acceptance, NOT task/D-239 closure; no task marked complete
checklist:
  acceptance: pass       # eight requested checks all satisfied; see §2
  evidence: pass         # self-reported line counts/gates match independent measurement; no material inaccuracy
  scope: pass            # 64c91eb touches only evidence/, popover modules, shell.css, agent-tools-ui.js, one new test; 2712bcb one evidence line; no out-of-domain write by this review
  gate: pass             # independently re-ran: pnpm test 157/157 files, 1100/1100 tests; typecheck exit 0; check exit 0 (24 pre-existing WARN, no new debt). build not re-run by this reviewer under no-modify constraint — see N3
  regression: unclear    # unit-level state-machine/gating semantics verified non-vacuously; 验收 L5 real-session hover trace and L6 user point-check remain Lead/user-owned and undone
reasons:
  - "Commit identity (§1) PASS: 64c91eb is the sole implementation commit and carries Decision:/Why: (L10); 2712bcb changes only the evidence's commit anchor (+1/-1). `git diff --stat 2712bcb HEAD -- src tests` is empty, so the reviewed source is byte-identical to the submitted implementation."
  - "Check 1 isPersistent PASS: controller.js:35 `const isPersistent = () => !!state.tool && effectiveMode(state) !== POPOVER_STATE.HOVER`. effectiveMode (state.js:21-23) returns MINIMIZED when state.minimized masks the lifecycle, else lifecycle. Hence pinned= PINNED≠HOVER, unpinned=UNPINNED≠HOVER, minimized=MINIMIZED≠HOVER all true; live hover preview and empty state false. Single authority, exported at controller.js:293 for UI reuse."
  - "Check 2 show() guard order PASS: controller.js:272 `if (transient && isPersistent()) return;` is the first statement of show(), before :273 `if (!tool) { hide(); return; }`. A hover (transient) with an unresolved/unregistered id on a persistent window returns without reaching hide(); test t0045:219-225 asserts this discriminating case."
  - "Check 3 effectiveMode close guards PASS: controller.js:50 scheduling guard and :53 timer-callback guard both changed from `state.lifecycle` to `effectiveMode(state)`, so a minimized window whose underlying lifecycle is HOVER neither re-arms nor hides (t0045:207-217 would fail with the old guard). All state-changing paths still cancelClose() first (:118, :274, :76)."
  - "Check 4 UI short-circuit PASS: agent-tools-ui.js:148 `onPointerOver` returns early when `popover.isPersistent()`; :153 `onPointerOut` only calls `scheduleHoverClose()` when `!popover.isPersistent()`. Both use the controller's exported predicate (no duplicate logic); listeners wired at :155-157, torn down at :162-164."
  - "Check 5 click replacement PASS: onClick (agent-tools-ui.js:143-144) calls `show(..., false)`; transient defaults false so the D-244 guard does not fire. t0045:249-258 and the real-mount test :283-285 confirm a pinned window is explicitly replaced (tool B, mode unpinned, second-tool markup)."
  - "Check 6 verify deletion, not rename PASS: diff of 64c91eb removes the verify button node (markup.js), the `['pin','minimize','verify']` action branch (controller.js:127-128), the `verified` field and `verify` reducer case (state.js), and `.cvn-btn.is-on` (shell.css). No verify/核验/verified control remains in src or tests (only unrelated `verifyEvidenceRefs` and 'runtime-verified' prose); t0045:291-302 asserts all four negatives plus `transition(...,'verify')` no-op. Evidence t0040/t0041/t0044 current wording was corrected to point to t0045 with append-only history preserved."
  - "Check 7 tests non-vacuous PASS: 11 tests across three describes (t0045:155-226, 228-259, 261-313). Each asserts observable state (tool/mode/node identity/markup/style/clock.pending) through the real controller/state machine, real mount with manual clock and fake DOM; removing any guard would flip a concrete assertion (old lifecycle guard fails :212-215; guard-after-hide fails :223-225; missing UI short-circuit fails :277-281). Coverage maps to all requested cases: persistent survival (:156,:175,:192), no timer (:170,:187,:204,:214), no replacement/downgrade (:164-169,:183-186), minimized-hover (:192,:207), unresolved id (:219), idle preview (:229), preview replacement (:239), click replacement (:249,:283), real mount (:262), verify negatives (:291), budgets (:304)."
  - "Check 8 constraints/compaction honesty PASS: 64c91eb touches none of geometry.js, frame.js, ui/tokens.css or agent-detail-content.js; no guide/connector, no rAF/token/Q11/focus change. Parent (e330759) controller = 295 lines, current = 295: +3 (isPersistent 2, show guard 1) offset by -3 (point/isControl merged -1, activate compacted -2). Ratchet ≤295 respected. See N1 for a precision nit on 'formatting-only'."
  - "Gates (§3) PASS: independently re-ran pnpm test = 157 files / 1100 tests, 0 failed; pnpm typecheck exit 0; pnpm check exit 0 (version/layout/granularity/src-layout/shared-navigation/role-contracts OK, 24 pre-existing G3/G6/G7 WARN, no new G3 debt or re-baseline). Build re-run detail in N3."
  - "Workspace discipline: unrelated untracked files from other agents (incl. REV-T-0045-design-lead.md / -visual-designer.md) were present; none were read for conclusions, staged, modified or attributed to this review. This reviewer wrote only this verdict file and marked no task complete."
evidence_refs:
  - "git log --oneline -12; git show --stat --format=fuller 64c91eb (12 files +390/-21, Decision:/Why:); git show 2712bcb (evidence +1/-1); git diff --stat 2712bcb HEAD -- src tests (empty)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0045-popover-hover-persistence.md (:1-58; §1 root cause/fix :10-17, §2 requirements :19-27, §3 budgets :29-42, §4 gates :44-51, §5 disclosure :53-58)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/{README.md,t0040,t0041,t0044} current-clause corrections (64c91eb diff: stale verify claims removed, pointer to t0045)"
  - "src/desktop/renderer/shell/content/popover/{controller.js:34-35,49-55,73,115-133,271-295, state.js:20-23,26-28,31-56, markup.js:20-41, README.md}; src/desktop/renderer/shell/content/agent-tools-ui.js:134-167; src/desktop/renderer/shell/shell.css:964-966"
  - "tests/unit/t0045-popover-hover-persistence.test.ts:1-313 (11 tests: :155-226, :228-259, :261-313); grep of src/tests for verify/核验/verified/.cvn-btn.is-on"
  - "todo/decisions.md:238 D-244 (decision, rationale, 生效); docs/conventions/review-protocol.md §4-§6"
  - "independent measurements: controller 295, frame 42, geometry 140, state 60, markup 41, shell.css 1991, test 313, content direct .js 10; independent gate outputs: pnpm test 157/157 files 1100/1100 tests, typecheck exit 0, check exit 0 (24 pre-existing WARN)"
notes:
  - "N1 (non-blocking, precision): evidence §3 calls the controller compaction 'activate / 两常量同行以守住棘轮' and the Decision/Why says no behavior changed. One of the two compactions is a declaration-form change (`function activate()` -> `const activate = () =>`), not purely whitespace. It is behaviorally equivalent (defined before first use, no TDZ) and explicitly disclosed; the 295 ratchet is honest. Flag only if 'formatting-only' is later read as a strict no-syntax-change claim."
  - "N2 (non-blocking, edge case): the D-244 guard is deliberately transient-only. An explicit click with an unresolved tool id (`show(undefined, ..., false)`) still reaches `!tool -> hide()` and would close a persistent window. The stated requirement and test (:219-225) cover the hover/unresolved-id path; in practice `data-tool-id` buttons come from the resolved registry, so this is theoretical. Extending the guard to the non-transient path would change explicit-click semantics and is outside D-244 as written — surfaced for Lead awareness, not a defect."
  - "N3 (non-blocking, verification scope): this reviewer did not independently re-run `pnpm build`, to honor 'do not modify anything' (build emits to gitignored dist/). `pnpm typecheck` (tsc --noEmit) passed, which validates the compile step; the remaining copy-renderer-contracts step is mechanical. Build PASS is Lead gate + implementer self-report; see evidence §4."
  - "N4 (boundary): fake DOM + manual clock prove state machine and gating semantics only. 验收 L5 real DSH hover/pointer trace and L6 user point-check remain Lead/user-owned and were not run; multi-window coexistence remains unimplemented and is not claimed. Evidence §5 states this honestly."
  - "N5 (scope): the reviewer write domain is .chorus/reviews/; only this verdict file was created. No task, evidence, source, dispatch-log or AOCI state was changed, and no task was marked complete."
---

# REV-T-0045 — dev-reviewer verdict (implementation)

> Scope: read-only review of commits `64c91eb` and `2712bcb`, the T-0045 evidence note, the 11 new unit tests, live popover source (`controller.js` / `state.js` / `markup.js` / `agent-tools-ui.js` / `shell.css`) and D-244 (`todo/decisions.md:238`). **Nothing was modified except this verdict file.**
> Verdict: **approve** for the implementation review. This is **not** 验收 L0–L6 acceptance, **not** a task / D-239 closure, and no task is marked complete.

## 1. Commit identity

`64c91eb` is the only implementation commit (12 files, +390/−21, `Decision:`/`Why:` present). `2712bcb` changes one evidence line to pin the implementation hash. `git diff --stat 2712bcb HEAD -- src tests` is empty, so the reviewed source is byte-identical to the submitted implementation.

## 2. Eight requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | `isPersistent` covers pinned/unpinned/minimized via `effectiveMode != HOVER` | pass | `controller.js:35`; `state.js:21-23` maps minimized→MINIMIZED, else lifecycle; exported at `:293` |
| 2 | `show()` transient guard precedes `!tool→hide` | pass | `controller.js:272` before `:273`; `t0045:219-225` unresolved-id case |
| 3 | Close scheduling/callback guard on `effectiveMode HOVER` | pass | `controller.js:50` and `:53`; minimized-hover case `t0045:207-217` |
| 4 | UI pointerover/out short-circuit on `isPersistent` | pass | `agent-tools-ui.js:148,153`; real-mount case `t0045:262-289` |
| 5 | Click still explicitly replaces | pass | `agent-tools-ui.js:143-144` `show(...,false)`; `t0045:249-258,283-285` |
| 6 | `verify/核验` deleted, not renamed | pass | markup/action/state/CSS removed; no live hit in src/tests; `t0045:291-302` negatives; evidence t0040/t0041/t0044 corrected |
| 7 | 11 new tests non-vacuous & cover requested cases | pass | 11 tests, real controller/state/mount + manual clock; guard-removal flips concrete assertions; all 10 topics mapped |
| 8 | D-241/242/243 constraints & formatting-only compaction honest | pass | no geometry/frame/token/detail change; controller 295→295 (+3/−3). See N1 |

## 3. Gates independently re-run

`pnpm test` 157/157 files, 1100/1100 tests, exit 0; `pnpm typecheck` exit 0; `pnpm check` exit 0 (version/layout/granularity/src-layout/shared-navigation/role-contracts all OK; 24 pre-existing G3/G6/G7 WARN, no new G3 debt or re-baseline). `pnpm build` was not re-run by this reviewer under the no-modify constraint; typecheck validates the compile step and build PASS is a Lead gate + implementer self-report (N3). These confirm the self-report and do not substitute for 验收 L5/L6.

## 4. Non-blocking notes

- **N1** — "formatting-only" compaction includes one declaration-form change (`activate` → arrow); equivalent and disclosed, ratchet honest at 295.
- **N2** — explicit click with unresolved tool id would still hide a persistent window; transient-only guard is per D-244, theoretical edge surfaced for Lead.
- **N3** — build gate not re-run by this reviewer (no-modify); typecheck (noEmit) passed.
- **N4** — fake DOM + clock prove semantics only; L5 real-session hover trace and L6 user point-check remain undone, as evidence discloses.

## 5. Boundary

This R1 review approves the implementation against the eight checks and independently confirms the test/typecheck/check gates. It does **not** accept 验收 L0–L6 wholesale: 验收 L5 and L6 remain Lead/user-run. T-0045, D-239 and D-244 stay open. **No task was marked complete, and nothing was modified except this verdict file.**
