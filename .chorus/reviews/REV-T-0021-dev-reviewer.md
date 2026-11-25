---
reviewer: "dev-reviewer"
task: "T-0021"
review_task: "D-219 dev review of implementation commit abe04da (fix(ui): flow agent reply in pane without result scroll) and evidence commit cbb961c, read against D-219 in todo/decisions.md, evidence/AGENT-UI-ANNOTATIONS-001/t0021-whole-pane-scroll.md, ADR-0025, and diff 61799ff..HEAD. Six requested checks: (1) internal result max-height/overflow:auto removed; (2) flex:0 0 auto + pane overflow as the single vertical scroll container; (3) JS untouched and pane-level direct child / session-only / data-command-id / Markdown / history-poll sync preserved; (4) tests genuinely pin no internal scroll, natural flow, whole-pane scroll, L12 <= 2061; (5) evidence hashes and gate outputs honest; (6) whole-repo git diff --check failures from other agents' memory archives are out of scope and disclosed. ADR sync T-0022 is a separate task/commit (2d8b727, evidence t0022-adr0025-d219-sync.md) and is not scored in this verdict."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
blockers: []
non_blocking_notes:
  - "N1 — L5/L6 still outstanding: all findings are static (CSS/JS source pins, exported markup, hashes, command output), not a rendered DOM, screenshot, or user point-check. flex:0 0 auto + pane overflow:auto is CSS-semantic inference; browser scrollHeight > clientHeight was not measured. Evidence discloses this explicitly (t0021 lines 64-65). This verdict does not close T-0021/T-0017, does not resolve the annotation, and does not substitute for 验收 L5/L6 or the design-lead/visual-designer reviews."
  - "N2 — ADR-0025 is now synced by T-0022 (separate commit 2d8b727, append-only D-219 appendix at docs/design/0025-agent-result-layer.md:121-151, separate evidence t0022-adr0025-d219-sync.md, separate board closure seq 45). T-0021's own evidence (line 66) listed the ADR drift as a residual; that residual is resolved by T-0022, not by this implementation. No T-0022 change is evaluated here."
  - "N3 — HEAD moved during review from 43cb528 to 9ded26d due to concurrent agent commits (840cee9 evidence index, 9ded26d T-0022 closure). The verdict covers the current diff 61799ff..9ded26d; the additional commits are evidence-index/task-board only and add no product-code change."
  - "N4 — error-state identity hook (inherited, not introduced): failed /api/commands read still yields .agent-session-error without data-command-id (D-209/T-0011 N2). Evidence line 67 discloses it; unchanged in this diff, out of T-0021 scope."
  - "N5 — working tree contains other agents' uncommitted memory/archive changes; this review was strictly read-only apart from this verdict file. Re-running pnpm build wrote only gitignored dist/ + idempotent contract copy; git status shows no src/tests/docs/evidence modification attributable to this review."
reasons:
  - "Check 1 PASS: shell.css .agent-command-result rule (verified at line 1172) contains flex:0 0 auto, margin:8px 0 0, padding:8px, border, background, font, line-height, white-space:pre-wrap, overflow-wrap:anywhere — no max-height, no overflow, no overflow-y/x, no line-clamp/text-overflow. git show abe04da -- shell.css shows exactly the two deletions (max-height:160px, overflow:auto) and one addition (flex:0 0 auto), plus one comment line."
  - "Check 2 PASS: same element carries both .content-pane and .agent-detail-content (agent-detail-content.js:204 className = 'content-pane agent-detail-content'), so the two overflow:auto rules are one scroll container, not two. .content-pane rule is display:flex; height:100%; min-height:0; flex-direction:column; overflow:auto. Result band is flex item with flex:0 0 auto (no shrink) and no position:absolute/fixed/sticky. No new wrapper or nested scroll node in JS; other overflow:auto rules in shell.css belong to unrelated surfaces (sidebar, history menu portal, file view, task list)."
  - "Check 3 PASS: git diff 61799ff..HEAD -- src/desktop/renderer/shell/content/agent-detail-content.js is empty; SHA-256 10bfd47b6efaead08fbc6fd5f2be08eb4d84a98b2321819ae78938a773e1a1b7 (269 lines) matches T-0017 record and evidence line 31. Preserved in source and pinned by tests: bare div with data-testid/data-agent-command-part/data-command-id (line 57), historyBar.after(node) anchor + node.hidden = !historyAllowed() (line 106), resultBand.hidden = !isSessionDetail(kind) (line 235), renderMarkdownInto(node, node.textContent) (line 120), replaceDetailNodes -> replaceResultNode -> renderMarkdownInto same cycle, no scrollTop / wrapper class names."
  - "Check 4 PASS: new tests/unit/t0021-whole-pane-scroll.test.ts (91 lines, <=400) has 6 tests that pin the result block with regex (no max-height/overflow/overflow-x-y, no clamp, explicit allowance for overflow-wrap:anywhere), flex:0 0 auto, no fake positioning, .agent-detail-content + .content-pane overflow:auto with flex-column/height/min-height config, shell.css line count <=2061, bare-node/session-only/data-command-id/Markdown/sync invariants, and same-cycle ordering. Five existing tests had only the superseded bounded-scroll assertions replaced in place (no test deleted, no unrelated assertion loosened). Targeted run = 6 files / 29 tests PASS; full run = 146 files / 957 tests PASS."
  - "Check 5 PASS: all 8 declared SHA-256 hashes and line counts recomputed from the working tree match evidence exactly — shell.css e05a05f9... (2060), JS 10bfd47b... (269), t0021 7a98a929... (91), t0006 1b81d968... (90), t0007 1e535f65... (115), t0011 0ef942dd... (82), t0017 5ed90dfc... (132), ui38 fe80357d... (118). Commit IDs match: baseline 61799ff50595980aca7fe06388a3f7edb46fa84d, impl abe04dabe03866ceaea534210606d7d934f28aa4, evidence cbb961cc793db525347dbb66a61caf886c963558. Gates re-run honestly: targeted vitest 6/29 exit 0; pnpm test 146/957 exit 0; pnpm typecheck exit 0; pnpm build exit 0; pnpm check exit 0 with 24 pre-existing WARN (G3:19 G6:4 G7:1); scoped git diff --check exit 0."
  - "Check 6 PASS: whole-repo git diff --check reproduced exit 2 with exactly two findings — team/memory/design-lead.archive.md:1028 and team/memory/dev-implementer.archive.md:2049 ('new blank line at EOF'). Both are other agents' uncommitted memory archives, outside T-0021's write scopes (src/, tests/, evidence/AGENT-UI-ANNOTATIONS-001), absent from commits abe04da/cbb961c, and explicitly disclosed in t0021-whole-pane-scroll.md line 51 with '未代为修改'. No T-0021 file is implicated."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0021-whole-pane-scroll.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/annotation-page-scroll-natural-reply-d219.md"
  - "todo/decisions.md (D-219, line 213)"
  - "docs/design/0025-agent-result-layer.md (ADR-0025 body + D-219 appendix, lines 121-151)"
  - "docs/conventions/review-protocol.md"
  - "src/desktop/renderer/shell/shell.css"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "tests/unit/t0021-whole-pane-scroll.test.ts"
  - "tests/unit/t0006-history-topbar.test.ts"
  - "tests/unit/t0007-history-bar-below-tabs.test.ts"
  - "tests/unit/t0011-command-inner-content-same-level.test.ts"
  - "tests/unit/t0017-result-band-pane-level.test.ts"
  - "tests/unit/ui38-agent-session.test.ts"
---

# REV-T-0021 — dev-reviewer verdict (D-219 implementation)

> Scope: read-only review of commits `abe04da` (implementation) and `cbb961c` (evidence), `evidence/AGENT-UI-ANNOTATIONS-001/t0021-whole-pane-scroll.md`, D-219 in `todo/decisions.md`, ADR-0025, and `git diff 61799ff..HEAD` (current HEAD `9ded26d`). **ADR sync T-0022 is a separate task, separate commit `2d8b727`, and separate evidence `t0022-adr0025-d219-sync.md`; it is not scored here.** No product code, task status, or other agent's file was modified; this verdict file is the only write.
> Verdict: **approve** on the dev-review checklist. Zero blockers. Five non-blocking notes; **N1 (L5 real-GUI / L6 user point-check) remains the outstanding acceptance gate**. This verdict does **not** close T-0021 or T-0017, does not resolve the annotation, and does not substitute for 验收 L5/L6 or the design-lead/visual-designer reviews.

## Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Internal result `max-height` / `overflow:auto` removed | **pass** | `shell.css:1172` result block has `flex:0 0 auto` and no `max-height` / `overflow` / `overflow-y` / clamp; `git show abe04da` confirms exactly those two declarations deleted. `overflow-wrap:anywhere` remains as a wrapping hint only. |
| 2 | `flex:0 0 auto` + pane overflow = single vertical scroll container | **pass** | Result is a non-shrinking flex item; `agent-detail-content.js:204` puts `content-pane agent-detail-content` on one element, so the two `overflow:auto` rules are one container. `.content-pane` is `display:flex; flex-direction:column; height:100%; min-height:0`. No wrapper, no `position:absolute/fixed/sticky`, no new nested scroll. |
| 3 | JS unchanged; pane-level direct child / session-only / `data-command-id` / Markdown / history-poll sync preserved | **pass** | JS diff empty; hash `10bfd47b…` (269 lines) identical to T-0017 record. `historyBar.after(node)`, `node.hidden = !historyAllowed()`, `resultBand.hidden = !isSessionDetail(kind)`, bare `data-*` div, `renderMarkdownInto()`, and same-cycle `replaceDetailNodes → replaceResultNode → renderMarkdownInto` all present and pinned; no `scrollTop`/wrapper names. |
| 4 | Tests genuinely pin no internal scroll, natural flow, whole-pane scroll, L12 ≤ 2061 | **pass** | New `t0021` file: 6 focused tests (91 lines). Regexes are non-vacuous — restoring `max-height`/`overflow` would fail them; `overflow-wrap` is explicitly exempted. Five older tests updated in place (superseded pins replaced, none deleted). Targeted 6 files / 29 tests PASS; `shell.css` 2060 ≤ 2061. |
| 5 | Evidence hashes / gates honest | **pass** | All 8 file hashes + line counts recomputed and match evidence exactly; 3 commit IDs match; every claimed gate re-run with matching output (targeted 6/29, `pnpm test` 146/957, `typecheck`, `build`, `check` all exit 0; `check` 24 WARN G3:19/G6:4/G7:1). |
| 6 | Whole-repo `git diff --check` failures out of scope and disclosed | **pass** | Reproduced exit 2 from exactly `team/memory/design-lead.archive.md:1028` and `dev-implementer.archive.md:2049` (blank line at EOF). Both are other agents' uncommitted memory archives, outside T-0021 write scopes and commits, and disclosed in evidence line 51. Scoped `git diff --check` over the 7 in-scope files exits 0. |

## Gate transcript (re-run by this reviewer, 2026-11-25)

| Gate | Observed | Evidence claim |
|---|---|---|
| `pnpm exec vitest run` (6 agent-session files) | 6 files / 29 tests PASS, exit 0 | matches (t0021 line 44) |
| `pnpm test` | 146 files / 957 tests PASS, exit 0 | matches (line 45) |
| `pnpm typecheck` | exit 0, no diagnostics | matches (line 46) |
| `pnpm build` | exit 0, no tracked product-file diff | matches (line 47) |
| `pnpm check` | exit 0; 24 WARN (G3:19 G6:4 G7:1) | matches (line 48) |
| `git diff --check` scoped to 7 files | exit 0, no output | matches (line 49) |
| `git diff --check` whole repo | exit 2, 2 memory-archive EOF findings | matches disclosure (line 51) |

## Residual / hand-off

- **L5/L6 are the real gates** (N1): no rendered-DOM proof that a long reply actually expands `scrollHeight` of the pane and that the scrollbar is on the pane, not the result box. Point-check per evidence line 64 (long reply, scrollbar location, Markdown, tab switching, history/poll sync, no-result command, opaque dropdown).
- **ADR drift resolved elsewhere** (N2): T-0022's append-only D-219 appendix supersedes ADR-0025's old "保留有界滚动" clause; verify that separately if the Lead requires the design gate.
- **Do not mark complete**: T-0021 remains unreviewed by design/visual roles and unaccepted by the user; this verdict is one dev-review vote only.
