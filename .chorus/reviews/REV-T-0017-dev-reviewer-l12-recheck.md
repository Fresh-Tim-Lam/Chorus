---
reviewer: "dev-reviewer"
task: "T-0017"
review_task: "Narrow recheck of the L12 CSS ratchet deviation flagged in REV-T-0017 (N1): fix commits 227ca2e (fold shell.css to 2061) and a13338c (evidence). Read-only; this verdict file is the only write."
review_type: "targeted_recheck"
verdict: approve
checklist:
  css_2061_and_no_rebaseline: pass
  combined_hidden_selector: pass
  d204_and_d205_d209_invariants: pass
  js_semantics_unchanged: pass
  evidence_appended_hash_gates: pass
  lead_gates: pass
residual:
  - "L5/L6 remain: real-DSH GUI point-check and user point-check are not substituted by this static recheck (carried forward from REV-T-0017 N2/N3 and both design/visual verdicts)."
status_effect: "Does NOT mark T-0017 complete. Annotation ann-mwvud58z-288d417a remains open. Lead performs closure only after L5/L6."
---

# REV-T-0017 — dev-reviewer L12 recheck verdict

> Scope: narrow, read-only recheck of the two fix commits `227ca2e` + `a13338c` against the six requested points. No product code, test, evidence, decision, task status, annotation, docs or other agent file was modified; no rebaseline was performed. All commands were re-run by this reviewer; the only tracked write is this file.

## Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | `shell.css` exactly 2061 lines; no rebaseline commit | **pass** | `@(Get-Content).Count` = **2061** (LF-only, trailing newline). Consistent history using the same method: `b41ab1c`=2061 → `72f76c4`=2064 → `033797a`=2064 → `227ca2e`=**2061** → `a13338c`=**2061**. `git log --all --grep=rebaseline -i` returns only the two fix commits themselves, both stating "no rebaseline"; `git log 72f76c4..HEAD -- scripts/granularity-baseline.json todo/decisions.md docs` is empty; `shell.css` is not a key in the ratchet baseline registry. 2061 is the pre-existing T-0011 baseline (independently confirmed in `REV-T-0011-dev-reviewer.md` and `REV-T-0017-dev-reviewer.md`), not a newly set value. |
| 2 | Combined hidden selector preserves hidden semantics | **pass** | Current `shell.css:1207` = `.agent-command-history-menu[hidden], .agent-command-result[hidden] { display: none; }`. The result-band `[hidden]` declaration survives unchanged on the shared selector line; the history-menu `[hidden]` rule also survives (verified `git show 227ca2e` diff: 2 insertions / 5 deletions in CSS, net −3). Three unit-test exact-string pins updated to the combined form (`t0017`, `t0008`, `ui38`) and all pass. |
| 3 | D-204 bar rule and D-205/206/207/208/209 invariants intact | **pass** | `shell.css:1683` `.agent-detail-history-bar[hidden] { display: none; }` untouched. D-205 portal/overlay: `agent-command-history-portal { display: contents; }` and `.agent-command-history-menu { position: fixed; z-index: 40; … }` intact; JS overlay lifecycle/Escape/outside-close and rect anchoring are in the unchanged JS. D-207 `--radius-md` rounded button, D-208 opaque `var(--color-bg-raised)` dropdown, D-206/D-209 flat no-wrapper detail (comment + `commandDetailNodes()` flat emission) all present. The fix touched only two CSS comments and the `[hidden]` selector line; none of these rules changed. |
| 4 | JS semantics unchanged | **pass** | `git diff 033797a HEAD -- src/desktop/renderer/shell/content/agent-detail-content.js` is empty; SHA-256 `10bfd47b6efaead08fbc6fd5f2be08eb4d84a98b2321819ae78938a773e1a1b7` (269 lines) matches pre-fix evidence exactly. Current source still contains `const historyAllowed = () => isSessionDetail(activeDetail())` (L99), `node.hidden = !historyAllowed()` with `let anchor = historyBar … anchor.after(node)` (L106), `if (resultBand) resultBand.hidden = !isSessionDetail(kind)` in `setDetail` (L235), `commandResultMarkup()` returning `''` for no result and `replaceResultNode('')` removal on error and no-html (L57/106/138), and `renderMarkdownInto(node, node.textContent)` across the pane (L120). Base `.agent-command-result` keeps `max-height: 160px` + `overflow: auto` (L1172-1186) with `.is-markdown` overrides intact. |
| 5 | Evidence appended with correct hashes and gates | **pass** | `git show a13338c` appends one "补充记录" section to `evidence/AGENT-UI-ANNOTATIONS-001/t0017-result-band-pane-level.md`; section is present on disk. Independently recomputed CSS hashes: blob@`72f76c4` = `42e3ec88a1a1b7d19bfbbf713be3ac78c1c1f6796bc08cb243a2af4dab622191` (old), blob@`a13338c` = working-tree = `3ddce8fd7ece0803f0cc328a08798b5b73bc8368b1be1ab87293887776328f8d` (new) — both match the record. Gate table (test 145/951, typecheck, build, check) matches re-run results below. Scope claim holds: the two commits touch exactly 5 files (shell.css, 3 tests, 1 evidence file); no `docs/`, `todo/decisions.md`, JS, task status or review file changed. |
| 6 | Lead gates re-run | **pass** | `pnpm test` → **145 files / 951 tests passed**, exit 0. `pnpm typecheck` → exit 0. `pnpm build` → exit 0. `pnpm check` → exit 0 with the same 24 pre-existing WARN (G3:7 / G6:4 / G7:1), no new WARN. `git status --porcelain -- src tests` empty after all gates; shell.css/JS hashes and 2061-line count unchanged. |

## Verdict

The L12 deviation flagged as N1 in `REV-T-0017-dev-reviewer.md` is **resolved**: `shell.css` is back at the T-0011 2061-line ratchet baseline, achieved by semantic-preserving compaction (comment fold + shared `[hidden]` selector) rather than by re-baselining. No behavior, JS, decision baseline, task status or L5/L6 evidence was altered. This recheck **approves the fix**.

## Not closed by this recheck

1. **T-0017 stays open**; `ann-mwvud58z-288d417a` stays open; Lead performs closure.
2. **验收 L5 (real DSH GUI) and 验收 L6 (user point-check) remain** — pane direct-child/order in a real DOM, tab visibility, long-result scroll, Markdown, polling/archive sync, no-result absence, opaque dropdown. Static pins cannot substitute; this narrow recheck adds no GUI evidence.
3. The original design-lead / visual-designer verdicts and the earlier dev verdict stand; this document only closes the L12 ratchet follow-up.
