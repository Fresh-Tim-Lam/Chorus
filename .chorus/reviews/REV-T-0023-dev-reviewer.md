---
reviewer: "dev-reviewer"
task: "T-0023"
review_task: "D-220 dev review of implementation commit 066317e and evidence commit 709dbb9, read against D-220 in todo/decisions.md, evidence/AGENT-UI-ANNOTATIONS-001/t0023-history-hover-detail.md, the merged CommandRecord/CommandResult shapes (src/contracts/daemon-api.ts, src/runtime/dispatch/command-results.ts, src/daemon/http/api.ts:194-202), and git diff 3d2d0cd..HEAD (HEAD 709dbb9). Eight requested checks: (1) exactly 8 approved evidence-only fields sourced from the merged CommandRecord/CommandResult, absent → 未记录; (2) no fabricated thinking/tool/unknown fields; (3) hover/focus popover read-only, opaque, separately portaled, no duplication with the menu portal, hides on mouseout/focusout/close/select/poll/resize/scroll/destroy; (4) hover never selects a command or touches the composer; (5) D-204..D-219 invariants preserved; (6) focused tests genuinely pin field mapping and hover lifecycle; (7) evidence hashes/gates honest; (8) line budget JS exactly 300 at cap / CSS 2059, disclose lack of headroom. Read-only review: this verdict file is the only write."
risk_level: "R1 (UI interaction/structure) — dev-review verdict only."
verdict: approve
checklist:
  field_mapping: pass
  no_fabrication: pass
  popover_lifecycle_and_portal: pass
  hover_read_only: pass
  invariants_d204_d219: pass
  focused_tests: pass_with_disclosed_static_pin_limit
  evidence_hashes_and_gates: pass
  line_budget: pass_with_real_normative_deviation
blockers: []
non_blocking_notes:
  - "N1 (needs Lead ruling before ANY further src JS addition): L12 ratchet deviation, not a machine failure. agent-detail-content.js grew from 269 physical lines / SHA 10bfd47b… at parent 3d2d0cd (identical to the T-0021/T-0017 ratified baseline) to exactly 300 lines / SHA 108579f… — +31 lines, consuming 100% of the remaining L12 headroom. check-granularity enforces only the ≤300 ceiling (scripts/check-granularity.mjs:16-19,42-52) and the file is not a key in scripts/granularity-baseline.json, so pnpm check is honestly green. AGENTS.md L12 nevertheless says existing files may only shrink ('只许减不许增'), and prior reviews (REV-T-0011/0017/0021) treated 269 as the binding JS baseline; the T-0017 CSS +3 case was flagged as a real normative deviation and later compacted back. Evidence line 76/109 discloses '300 行…无余量' but does not disclose the +31 delta from the 269 baseline. Approve is not a rebaseline; either compact, split a responsibility into a subfolder, or obtain an explicit Lead re-baseline. CSS is opposite and clean: 2060 → 2059 (−1)."
  - "N2 (L5/L6 still outstanding): every finding is static — exported function outputs, exported markup strings, JS/CSS source pins, hashes and command output. No rendered DOM, screenshot, pixel measurement or user point-check. Evidence line 107 discloses this. This verdict does not close T-0023, does not resolve annotation ann-mwvzqi4i-3fc3ec2c, and does not substitute for 验收 L5 (real DSH GUI) / 验收 L6 (user point-check) or the fresh design-lead and visual-designer reviews."
  - "N3 (test-method limitation): the 8-field mapping and the read-only markup are pinned by genuine function-level assertions, but mouseover/focusout/close/select/poll/resize/scroll/destroy lifecycle is pinned by source-string containment and indexOf slices (t0023 test lines 99-133), plus CSS rule extraction — not by a DOM harness. They are non-vacuous (removing a listener or a hide() call fails them) and match repo convention, but live event delivery, popover placement (right/left fallback, viewport clamp via getBoundingClientRect/offsetWidth) and pointer-events behavior remain unverified at runtime; evidence lines 107-108 disclose this. Carry into L5."
  - "N4 (out-of-scope whitespace noise): scoped 'git diff --check 3d2d0cd..HEAD' is clean (exit 0). Whole working tree 'git diff --check' reproduces exit 2 from team/memory/design-lead.archive.md:1028 and team/memory/dev-implementer.archive.md:2049 ('new blank line at EOF') — other agents' uncommitted memory archives, absent from both reviewed commits and outside dev-implementer's write scopes. Not attributable to T-0023; not repaired here."
  - "N5 (scope/status): git show 066317e confirms exactly 5 files (JS, CSS, new test, evidence + evidence README index); 709dbb9 is evidence-only (53 appended lines). No task board, decision, annotation or other agent's file is in the diff, and no task/annotation was marked complete by either commit."
reasons:
  - "Check 1 PASS: historyDetailFields (agent-detail-content.js:55-59) emits exactly 8 rows in the documented order: id, status, 时间, actor, 命令摘要, 结果摘要, 错误类别, 耗时. Sources come from the single merged object produced at src/daemon/http/api.ts:194-202 ({...CommandRecord, result: results.get(command.id) ?? null}); the shapes in src/contracts/daemon-api.ts:57-65 and src/runtime/dispatch/command-results.ts:15-44 match evidence lines 17-18. Absent handling is uniform via recorded() (undefined/null/'' → 未记录); status uses result?.status ?? command?.status with no 'pending' default (statusOf() is deliberately not reused); time normalizes '—' to 未记录; durationMs is shown for any number including 0. Test asserts all 8 labels/values, result.status precedence, error.category + 0 ms on a failed command, and that no result yields 未记录 for status."
  - "Check 2 PASS: no thinking/thought/tool/toolCall/计划/推测/unknown/— field is produced; the mapping reads only the 8 whitelisted paths. resultText uses string result.result → object .message → error.message and never JSON.stringify (the pre-existing resultOf() at line 44-49 is not used by the hover path); object result does not leak extra keys. t0023 test lines 54-62 pin all-未记录 on {} and assert the serialized field list contains none of the fabricated tokens."
  - "Check 3 PASS: detailPortal is a separate document.body node (class/data-testid agent-command-history-detail-portal, display:contents) appended alongside, not into, the menu portal; portal.replaceChildren(menu) (line 139) cannot duplicate or remove it. Markup is one role=tooltip div with no button/input/data-archive-command and CSS pointer-events:none. Background var(--color-bg-raised) resolves to opaque #1b2e2a (src/desktop/renderer/ui/tokens.css:10); z-index 41 > menu 40, both opaque (D-208). Hides: mouseout/focusout via onHistoryHoverOut with row.contains(relatedTarget) guard (lines 203,211); close via closeHistory (line 125); select via selectArchive → closeHistory (line 183); poll/re-render via renderCommands → hideDetail (line 138); resize + capture scroll via onViewport (lines 206,214-215); destroy via stop() → detailPortal.remove() and listener removal (lines 221-229). Tab switch reaches hideDetail through setDetail → closeSessionHistory?.()."
  - "Check 4 PASS: onHistoryHover/onHistoryHoverOut (lines 198-203) only call placeDetail/hideDetail; no selectArchive, startPolling, pollCommandId or input.value anywhere in the hover branches. The test slices the hover block and asserts absence of those three tokens while confirming selection still lives in the click/key path."
  - "Check 5 PASS: diff 3d2d0cd..HEAD touches no line of the D-204..D-219 mechanisms. Preserved and pinned: history bar session-only (historyAllowed + hidden, test line 156-157), menu portaled to body and opaque (test 154-155), flat detail nodes before composer with no wrapper (replaceDetailNodes unchanged), pane-level result band via historyBar anchor + no empty band (replaceResultNode unchanged), data-command-id binding, Markdown render and same-cycle sync, one-screen-one-command selectArchive, and .agent-command-result still free of max-height/overflow (test 159-161, D-219). D-211..D-218 design-only decisions are untouched by this diff."
  - "Check 6 PASS (static pins): new tests/unit/t0023-history-hover-detail.test.ts is 163 lines / 16 tests (≤400) and genuinely calls historyDetailFields/historyDetailMarkup for mapping, absence, truncation, no-JSON.stringify, escaping and read-only markup; lifecycle/CSS assertions are source-text pins that would fail if a listener, hide call, portal, z-index, background or line cap were removed. See N3 for the DOM-harness limit."
  - "Check 7 PASS: all four working-tree SHA-256 hashes recomputed and match evidence exactly — JS 108579f9… (300), CSS febf9f64… (2059), test d2922eef… (163/16), evidence-after-append 2917aec5…. The pre-append evidence blob at 066317e also reproduces 3eed712c… (62 lines) as claimed. Commit IDs match (baseline 3d2d0cd, impl 066317e, evidence 709dbb9). Every claimed gate was re-run with matching output (see transcript)."
  - "Check 8 PASS with N1: CSS 2059 physical lines (parent 2060, net −1) is within the 2060/2061 ratchet and the t0023 test's ≤2060 pin; the CSS diff offsets 7 added lines with 7 blank-line removals. JS is exactly 300 = the L12 ceiling with zero headroom, disclosed as '无余量' at evidence line 109. The undisclosed 269→300 delta and its ratchet implication are recorded as N1."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0023-history-hover-detail.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/annotation-history-hover-detail-d220.md"
  - "todo/decisions.md (D-204..D-220, lines 200-214)"
  - "docs/conventions/review-protocol.md"
  - "AGENTS.md (L12, §4 验收阶梯)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/shell.css"
  - "src/desktop/renderer/ui/tokens.css"
  - "src/contracts/daemon-api.ts"
  - "src/runtime/dispatch/command-results.ts"
  - "src/daemon/http/api.ts"
  - "tests/unit/t0023-history-hover-detail.test.ts"
  - "scripts/check-granularity.mjs / scripts/granularity-baseline.json"
status_effect: "Does NOT mark T-0023 complete. Annotation ann-mwvzqi4i-3fc3ec2c remains open. Lead closes after design/visual verdicts and 验收 L5/L6."
---

# REV-T-0023 — dev-reviewer verdict (D-220 history hover detail)

> Scope: read-only review of `066317e` (implementation) and `709dbb9` (evidence), `evidence/AGENT-UI-ANNOTATIONS-001/t0023-history-hover-detail.md`, D-220 in `todo/decisions.md`, the merged data contract (`src/contracts/daemon-api.ts`, `src/runtime/dispatch/command-results.ts`, `src/daemon/http/api.ts:194-202`), and `git diff 3d2d0cd..HEAD` (current HEAD `709dbb9`). No product code, task status, decision, annotation, or other agent's file was modified; this verdict file is the only write.
> Verdict: **approve** on the dev-review checklist. Zero blockers. Five non-blocking notes; **N1 (L12 JS ratchet: 269 → 300, zero headroom, needs Lead ruling) and N2 (L5 real-GUI / L6 user point-check)** are the items the Lead must carry. This verdict does **not** close T-0023, does not resolve the annotation, and does not substitute for 验收 L5/L6 or the design-lead/visual-designer reviews.

## Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Exactly 8 evidence-only fields, merged record sources, absent → 未记录 | **pass** | `historyDetailFields` (JS:55-59) returns the 8 rows in documented order; every path is from the object merged at `api.ts:197-201`. `recorded()` maps undefined/null/'' → 未记录; no `pending` fallback; `durationMs` includes `0`. Test asserts order, precedence, failed-command mapping and empty-record absence. |
| 2 | No fabricated thinking/tool/unknown fields | **pass** | Only the 8 whitelisted paths are read; `resultText` never `JSON.stringify`s an object. Test lines 54-62 pin all-未记录 on `{}` and forbid the fabricated tokens in the serialized result. |
| 3 | Read-only, opaque, separately portaled popover; full hide lifecycle | **pass** | Separate `detailPortal` + `display:contents`; `pointer-events:none`; `#1b2e2a` opaque token; z-index 41 > menu 40. Hides on mouseout/focusout, closeHistory, selectArchive, re-render/poll, resize, capture scroll and destroy (JS:114-125,138,183,203-206,211,214-215,221-229). |
| 4 | Hover never selects or touches composer | **pass** | `onHistoryHover*` only calls `placeDetail`/`hideDetail`; source-slice test asserts no `selectArchive(`, `startPolling(` or `input.value` in the hover branch. |
| 5 | D-204..D-219 invariants preserved | **pass** | No prior mechanism line changed. Session-only history bar, portaled opaque menu, flat same-level detail nodes, pane-level result band with no inner scroll, `data-command-id`, Markdown/sync and one-screen-one-command all preserved and pinned (test 153-162). |
| 6 | Focused tests genuinely pin mapping and lifecycle | **pass (static pins)** | 163-line / 16-test file; real function assertions for mapping/markup, non-vacuous source-string pins for every hide trigger and portal/CSS invariant. DOM-harness limit disclosed — see N3. |
| 7 | Evidence hashes / gates honest | **pass** | 4 working-tree hashes + line counts match; pre-append blob hash matches; commit IDs match; all gates re-run below. |
| 8 | JS exactly 300 at cap, CSS 2059, disclose no headroom | **pass with N1** | CSS 2060 → 2059 (net −1); JS 269 → 300 (exact ceiling, `无余量` disclosed). Machine gate green; the +31 ratchet delta is a real normative deviation recorded as N1. |

## Gate transcript (re-run by this reviewer, 2026-11-25)

| Gate | Observed | Evidence claim |
|---|---|---|
| `pnpm exec vitest run tests/unit/t0023-history-hover-detail.test.ts` | 1 file / 16 tests PASS, exit 0 | matches (evidence line 89) |
| `pnpm test` | 147 files / 973 tests PASS, exit 0 | matches (line 90) |
| `pnpm typecheck` | exit 0, no diagnostics | matches (line 91) |
| `pnpm build` | exit 0 | matches (line 92) |
| `pnpm check` | exit 0; 24 WARN (G3:19 G6:4 G7:1); version/layout/granularity/src-layout/shared-nav/role-contracts OK | matches (line 93) |
| `git diff --check 3d2d0cd..HEAD` | exit 0, no output | matches (line 94) |
| `git diff --check` whole tree | exit 2, 2 other-agent memory-archive EOF blanks | disclosed as N4; out of scope |

Product files remained clean in `git status` after the re-run; `pnpm build` produced no tracked product-file diff.

## Residual / hand-off

1. **N1 — rule on the JS ratchet before any further `agent-detail-content.js` change.** 269 → 300 consumed all headroom; the evidence discloses the ceiling but not the delta. Compact, split a responsibility into a subfolder, or record an explicit Lead re-baseline. Do not treat this approve as a re-baseline.
2. **N2 — L5/L6 are the real gates.** Point-check in a real GUI: hover shows immediately; mouseout/focusout/Escape/close/tab-switch/row-select/poll/scroll/resize hide immediately; popover neither covers a row nor intercepts clicks (long text, 120-char `…`, no-result `未记录`, narrow/multi-screen placement).
3. **N3 — lifecycle is source-pinned, not DOM-proven.** Add a DOM harness in a later task if the team wants runtime event proof rather than convention-consistent string pins.
4. **Do not mark complete.** T-0023 awaits design-lead and visual-designer verdicts plus Lead closure after 验收 L5 and 验收 L6.
