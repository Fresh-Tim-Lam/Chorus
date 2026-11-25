---
reviewer: "dev-reviewer"
task: "T-0023"
review_task: "Narrow recheck of the N1 JS-ratchet fix commit 9cc5fbf, scoped strictly to the six requested checks. Read-only: this verdict file is the only write. Sources: git diff 3d2d0cd..9cc5fbf, fix commit tree, src/desktop/renderer/shell/content/agent-detail-content.js, src/desktop/renderer/shell/content/history-hover-detail.js, shell.css/tokens.css, tests/unit/t0023-history-hover-detail.test.ts, evidence/AGENT-UI-ANNOTATIONS-001/t0023-n1-js-ratchet-fix.md, prior REV-T-0023-dev-reviewer.md (N1)."
risk_level: "R1 (UI interaction/structure) — dev-review recheck verdict only; not an acceptance gate."
verdict: approve
n1_status: resolved
checks:
  line_counts_and_no_rebaseline: pass
  d220_behavior_unchanged: pass
  d204_d219_untouched: pass
  evidence_hashes_line_counts_gates: pass
  lead_gates: pass
  g3_detail_disclosed_and_warn_total_unchanged: pass
blockers: []
non_blocking_notes:
  - "L5/L6 remain outstanding and are NOT satisfied by this recheck. Every assertion here is static (source, exported function outputs, CSS tokens, hashes, command output). No rendered DOM, screenshot, pixel measurement or user point-check was performed. Annotation ann-mwvzqi4i-3fc3ec2c stays open; T-0023 is NOT marked complete; Lead closes after design/visual verdicts and 验收 L5/L6. This carries forward N2/N3 of the prior verdict."
  - "Evidence-text nuance (non-substantive): t0023-n1-js-ratchet-fix.md line 36 states the grep 'git log --all --grep=rebaseline -i' hits only T-0017's two commits. That was true when written (pre-commit); post-commit the same grep also matches 9cc5fbf because its body uses the word 'rebaseline' in negation ('no rebaseline' / 'a rebaseline would erase the binding baseline'). No commit actually changed the baseline; scripts/granularity-baseline.json blob is identical at 3d2d0cd and HEAD (85a22f3a…)."
  - "Prior N3 test-method limitation is unchanged: hover hide/placement lifecycle is pinned by exported functions plus non-vacuous source-string assertions and CSS rule extraction, not a DOM harness. The two added tests are wire-up and L12 line-count pins; they do not add runtime event proof."
reasons:
  - "Check 1 PASS: agent-detail-content.js = 268 physical lines (≤269; −1 vs the ratified 269 baseline at 3d2d0cd, which I reproduced as 269). New history-hover-detail.js = 58 lines (≤300). HEAD = 9cc5fbf, a 5-file commit (2 src JS, 1 test, 1 new evidence file, 1 evidence README index). No rebaseline: granularity-baseline.json has no diff and identical blob at 3d2d0cd/HEAD; the only 'rebaseline'-matching commits are T-0017 historical fixes and 9cc5fbf's own negating message."
  - "Check 2 PASS: D-220 behavior is byte-for-byte the relocated implementation. 8 evidence-only fields in order id/status/时间/actor/命令摘要/结果摘要/错误类别/耗时; uniform 未记录 for undefined/null/''; no thinking/tool/unknown fabrication; result.status precedence, 0 ms kept, summary via .message only, >120 chars truncated to '…' (history-hover-detail.js:11-22). Tooltip is a single role=tooltip div with no interactive controls (markup line 22; test 81-97); CSS pointer-events:none, opaque var(--color-bg-raised)=#1b2e2a, z-index 41 > menu 40 (shell.css:1203-1207,1198; tokens.css:10). detailPortal is its own document.body node with display:contents, so portal.replaceChildren(menu) cannot duplicate/remove it. Hover branch calls only placeDetail/hideDetail — no selectArchive/startPolling/input.value. All hide triggers present: mouseout/focusout with row.contains(relatedTarget), closeHistory (outside click/Escape/tab switch/row select), re-render/poll, resize + capture scroll, destroy. Re-export keeps the external API; focused test 18/18 pins all of the above and passes."
  - "Check 3 PASS: git diff 3d2d0cd..HEAD on agent-detail-content.js contains exactly the 8 D-220 integration edits (import+re-export, formatTime moved out, factory call, hideDetail in closeHistory/re-render/viewport, attach, detach). historyAllowed, selectArchive, replaceDetailNodes, replaceResultNode, setDetail, menu portaling and .agent-command-result rules are untouched; shell.css hash febf9f64… / 2059 lines unchanged. D-204..D-219 preserved."
  - "Check 4 PASS: all five post-fix SHA-256 values and physical line counts in t0023-n1-js-ratchet-fix.md recomputed exactly — JS 13a5e558… (268), new module 2e8ea0c5… (58), test fa9b0892… (178/18), CSS febf9f64… (2059), t0023 evidence 2917aec5… (115). The three 'before' hashes (10bfd47b…/269, 108579f…/300, d2922eef…/163-16) reproduce from git blobs at 3d2d0cd and 066317e. Documented gates match the re-runs below."
  - "Check 5 PASS (re-run by this reviewer, 2026-11-25): targeted vitest 1 file / 18 tests PASS exit 0; pnpm test 147 files / 975 tests PASS exit 0; pnpm typecheck exit 0; pnpm build exit 0 with no tracked product diff; pnpm check exit 0 (version/layout/granularity/src-layout/shared navigation/role-contracts all OK); scoped git diff --check 3d2d0cd..HEAD on the task files exit 0."
  - "Check 6 PASS: pnpm check reports 'src-layout OK: 24 debt WARN' — unchanged from the prior review's 24, no new WARN row. The G3 line 'src/desktop/renderer/shell/content 直接源码 8 > 软上限 6' is present, i.e. the disclosed 7→8 bump caused by the new scoped module (evidence line 61 explicitly discloses it). The (G3:7 G6:4 G7:1 / 登记 12) figures in the summary line are the used registered-debt breakdown, not the WARN total; 24 is the total and is unchanged. Gate remains green."
evidence_refs:
  - ".chorus/reviews/REV-T-0023-dev-reviewer.md (N1 origin)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0023-n1-js-ratchet-fix.md"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/content/history-hover-detail.js"
  - "src/desktop/renderer/shell/shell.css"
  - "src/desktop/renderer/ui/tokens.css"
  - "tests/unit/t0023-history-hover-detail.test.ts"
  - "scripts/check-src-layout.mjs / scripts/granularity-baseline.json"
status_effect: "N1 (JS ratchet deviation 269→300) is resolved by commit 9cc5fbf without rebaseline. This verdict does NOT mark T-0023 complete, does NOT resolve annotation ann-mwvzqi4i-3fc3ec2c, and does NOT substitute for 验收 L5 (real DSH GUI) / 验收 L6 (user point-check) or the design-lead/visual-designer verdicts."
---

# REV-T-0023 — dev-reviewer narrow JS-ratchet recheck (N1)

> Scope: read-only recheck of fix commit `9cc5fbf` against the six requested items. No product code, test, task status, decision, annotation or other agent's file was modified; this verdict file is the only write.

## Verdict

**approve — N1 resolved.** All six checks pass, zero blockers. The split removed the L12 deviation without a rebaseline: `agent-detail-content.js` is back to **268** lines (one under the ratified 269), the new `history-hover-detail.js` is **58** lines, D-220 behavior and D-204..D-219 are unchanged, and all gates pass. The fix is static-only, so **L5/L6 remain and T-0023 must NOT be marked complete.**

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Line counts + no rebaseline | **pass** | 268 ≤ 269 (−1); new module 58 ≤ 300; 5-file commit; granularity-baseline.json blob identical at 3d2d0cd/HEAD; no real rebaseline commit |
| 2 | D-220 behavior unchanged | **pass** | 8 fields/未记录/no fabrication; opaque read-only tooltip; separate detailPortal; no click interception; all hide triggers; 18/18 focused tests |
| 3 | D-204..D-219 untouched | **pass** | diff 3d2d0cd..9cc5fbf = 8 integration edits only; CSS hash/2059 lines unchanged |
| 4 | Evidence hashes/counts/gates | **pass** | all 5 post-fix + 3 before-fix SHA-256 and line counts recomputed exactly |
| 5 | Lead gates | **pass** | targeted 18/18; pnpm test 147/975; typecheck/build/check all exit 0 |
| 6 | G3 7→8 disclosed; WARN total unchanged | **pass** | evidence line 61 discloses it; check shows content row = 8; total 24 WARN, no new row |

## Gate transcript (re-run by this reviewer, 2026-11-25)

| Gate | Observed | Evidence claim |
|---|---|---|
| `pnpm exec vitest run tests/unit/t0023-history-hover-detail.test.ts` | 1 file / 18 tests PASS, exit 0 | matches (line 50) |
| `pnpm test` | 147 files / 975 tests PASS, exit 0 | matches (line 51) |
| `pnpm typecheck` | exit 0, no diagnostics | matches (line 52) |
| `pnpm build` | exit 0; no tracked product-file diff | matches (line 53) |
| `pnpm check` | exit 0; 24 debt WARN (content G3 row now 8); all sub-gates OK | matches (line 54) |
| `git diff --check 3d2d0cd..HEAD` (task files) | exit 0, no output | matches (line 55) |

## Residual / hand-off

1. **N1 is resolved** — do not treat this verdict as a rebaseline; the binding 269 baseline is intact and the file is now below it.
2. **L5/L6 are still the real gates** — recheck the real GUI: hover shows immediately; every hide trigger fires; popover is opaque, non-interactive and placement-clamped. Static pins cannot prove this.
3. **Do not mark complete** — T-0023 and annotation `ann-mwvzqi4i-3fc3ec2c` stay open pending design-lead/visual-designer verdicts and Lead closure after 验收 L5 + 验收 L6.
