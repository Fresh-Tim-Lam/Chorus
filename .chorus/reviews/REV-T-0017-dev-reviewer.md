---
reviewer: "dev-reviewer"
task: "T-0017"
review_scope: "D-210 + D-214 / commits 72f76c4 + 033797a; diff b41ab1c..HEAD; evidence/AGENT-UI-ANNOTATIONS-001/t0017-result-band-pane-level.md; docs/design/0025-agent-result-layer.md (ADR-0025); D-204..D-209 regression"
verdict: approve
checklist:
  pane_level_placement: pass
  session_only_no_result_order: pass
  scoped_cleanup_isolation: pass
  invariants_d204_d209: pass
  focused_tests: pass_with_disclosed_l5_limit
  evidence_hashes_and_gates: pass
  css_ratchet_disclosure: pass_with_real_normative_deviation
nits:
  - "N1 (non-blocking, needs Lead/design ruling): shell.css grows 2061 -> 2064 (+3). Disclosure is accurate and the machine gate is honestly green (check-granularity/G4 cover only .ts/.js), but AGENTS.md L12 has no CSS exemption and T-0011 explicitly recorded 2061 as the CSS ratchet baseline, so this is a real normative ratchet deviation. Recommend folding the comment continuation and the [hidden] rule back to 2061 lines, or an explicit Lead re-baseline; behavior is unaffected either way."
  - "N2 (non-blocking, L5 carry-forward): the focused tests genuinely pin exported markup, identity, no-result behavior and CSS constraints, but pane placement / tab visibility / replacement wiring are asserted with source-string and indexOf pins, not a DOM harness; parentElement identity and live hidden toggling are not measured. Same disclosed limitation as REV-T-0011-dev-reviewer.md; L5 real-GUI point-check must cover it."
  - "N3 (observation): the 9-file / 41-test focused vitest subset claimed in the evidence was not separately reproduced; the full re-run (145 files / 951 tests) subsumes it and matches exactly."
risk_level: "R1 (UI structure/interaction change) — dev verdict only. Fresh design-lead and visual-designer verdicts, 验收 L5 (real DSH GUI) and 验收 L6 (user point-check) still stand."
status_effect: "Does NOT mark T-0017 complete. Annotation ann-mwvud58z-288d417a remains status=open in .chorus/dev-annotations.jsonl. Lead performs closure."
---

# REV-T-0017 — dev-reviewer verdict

> Read-only review: this verdict file is the only write. No product code, test, evidence, decision, task status, annotation, or other agent file was modified.
> Verdict: **approve** on the implementation and its evidence, with three non-blocking observations. This is **not** a task-closure approval.

## Seven requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Result node is a direct child of `section.content-pane.agent-detail-content[data-testid=agent-detail]`, after tabs + history bar and before panels | **pass** | `commandResultMarkup()` emits one bare `div.agent-command-result[data-testid=agent-command-result][data-agent-command-part][data-command-id]`. `replaceResultNode()` uses `let anchor = historyBar; … anchor.after(node)`; `historyBar` is a pane direct child because `detailHeaderMarkup()` (tabs + history bar) is the first token of `element.innerHTML`, with the overview/session/files panels following. No wrapper/slot is created; no CSS fake hierarchy. ADR-0025's exact target container and position are honoured. |
| 2 | Session-only visibility, no-result removal, correct order | **pass** | Insertion sets `node.hidden = !historyAllowed()` where `historyAllowed()` reads `activeDetail()`; `setDetail()` sets `resultBand.hidden = !isSessionDetail(kind)`; `shell.css` adds `.agent-command-result[hidden] { display: none; }` as an explicit fallback. `commandResultMarkup()` returns `''` for no result, `null` and `undefined`; `replaceResultNode('')` removes any stale band; the read-failure catch path calls `replaceResultNode('')` before showing the error. Runtime order is `replaceDetailNodes` -> `replaceResultNode` -> `renderMarkdownInto` inside `renderCommands()`, used by both polling and history-row switching. |
| 3 | `replaceResultNode()` via `historyBar.after` and scoped detail cleanup cannot remove/reset the pane result | **pass** | `replaceDetailNodes()` now sweeps `session.querySelectorAll('[data-agent-command-part]')` instead of `element.querySelectorAll(...)`; a repo-wide grep confirms no other `[data-agent-command-part]` sweep remains. The pane result is managed solely by `replaceResultNode()`, which removes `[data-testid=agent-command-result]` within `element` and re-inserts after the stable `historyBar` anchor; only `historyBar.innerHTML` is replaced on refresh, never the bar itself. `setDetail()` toggles panels by `[data-agent-detail-panel]`, which the result band does not carry, so it is only ever reset by the explicit result-band hook. |
| 4 | `data-command-id`, Markdown, bounded scroll, one-screen-one-command, D-204..D-209 preserved | **pass** | Result band and `agent-command-head` both derive `data-command-id` from the same `command.id` inside `renderCommands()`; `renderMarkdownInto(node, node.textContent)` adds `.is-markdown` with plain-text fallback (shared D-194 renderer); `.agent-command-result` keeps `max-height:160px; overflow:anywhere/auto` and the markdown rules; `sessionMarkup()` still owns head/text/process/meta and `form.lead-composer`; D-204 history bar gating and click/keydown guards, D-205 portal lifecycle and rect anchoring, D-207 rounded button, D-208 opaque `--color-bg-raised` dropdown are untouched and pinned by tests. |
| 5 | Focused tests genuinely pin DOM placement and behavior | **pass, with the disclosed L5 limit (N2)** | New 128-line `tests/unit/t0017-result-band-pane-level.test.ts` genuinely pins exported markup shape, `data-command-id` parity, no-result/`null`/`undefined` behavior, `sessionMarkup()` composition and CSS constraints (bounded scroll, markdown, hidden bar, portal, opaque menu). Placement, insertion anchor, replacement order and tab visibility are pinned by source-string/`indexOf` assertions rather than a real DOM harness — `parentElement` identity and live `hidden` toggling are not measured. Same limitation accepted in `REV-T-0011-dev-reviewer.md` (check 5) and disclosed at evidence:67-68. `t0011` was updated only where D-210 explicitly superseded the old result-node assertion; no test was deleted. |
| 6 | Evidence hashes / gates honest | **pass** (N3) | Independently recomputed all four SHA-256 pins — `agent-detail-content.js` `10bfd47b…`, `shell.css` `42e3ec88…`, `t0011` `ef90f41d…`, `t0017` `2466a33f…` — **all match**, with line counts 269 / 2064 / 79 / 128; baseline at `b41ab1c` confirmed as 270 / 2061. Commit ids, `Decision:`/`Why:` bodies and the 6-file scope of `72f76c4` (1-file evidence-only `033797a`) match. Reviewer re-ran gates: `pnpm test` **145 files / 951 tests passed**, exit 0; `pnpm typecheck` exit 0; `pnpm build` exit 0 with no tracked product diff; `pnpm check` exit 0 with the same 24 pre-existing WARN (G3/G6/G7). Annotation remains `open`. |
| 7 | CSS line growth 2061 -> 2064 disclosed; ratchet impact honestly judged | **pass on disclosure; real normative deviation flagged (N1)** | Evidence:16 and :69 state the +3 lines (1 comment continuation + 1 comment + 1 `[hidden]` rule) precisely; no machine gate conceals it. `check-granularity.mjs` and `src-layout-core.mjs` G4 enumerate only `.ts`/`.js`, so `pnpm check` passing is honest. However, AGENTS.md L12 states existing files may only decrease ("存量文件…只许减不许增"), with no CSS exemption, and T-0011's evidence explicitly recorded `shell.css` 2061 as a ratchet baseline. The growth is therefore a **real but minor L12 deviation**, not a machine failure. Recommend compaction back to 2061 or an explicit Lead re-baseline; no behavior depends on the three added lines. |

## Scope / integrity

- `git diff --name-status b41ab1c..HEAD` = 6 files: 2 product files, 1 new focused test, 1 updated existing test, plus the T-0017 evidence and its README index line. Both commits are in scope; `033797a` is evidence-only and does not mark T-0017 complete.
- Product JS 270 -> 269 lines honours the ratchet for the machine-gated file type; new test 128 <= 400 lines; no new design token. `pnpm build` produced no tracked product diff.
- No write occurred to `docs/`, `todo/`, `.chorus/` (other than this verdict), annotations, or task status.

## Not closed by this review

1. T-0017 stays open; `ann-mwvud58z-288d417a` stays `open`; Lead performs closure.
2. 验收 L5 (real GUI: direct-child/order in actual DOM, tab switching, long-result scroll, Markdown, history/terminal polling sync, no-result absence, opaque dropdown) and 验收 L6 (user point-check) remain — source/markup pins do not substitute for GUI evidence.
3. Fresh design-lead and visual-designer verdicts stand separately; dev approval does not substitute.
4. N1 needs a Lead/design ruling on the CSS ratchet; N2 is carried into L5. **This review did not mark the task complete.**
