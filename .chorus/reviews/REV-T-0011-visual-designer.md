---
reviewer: "visual-designer"
task: "T-0011"
review_task: "D-209 — command detail INNER content at the same level as the composer, no wrapper: remove the article/card box, read the five detail nodes as one coherent flat block beside form.lead-composer, keep spacing/margins legible, keep Markdown result scroll bounded, keep the process timeline legible, and show no regression to the tab-styled history bar / opaque dropdown / session-only scope. Explicit assessment of the bare .agent-session-error residual."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
  card_box_removed: pass
  five_nodes_flat_block: pass
  spacing_margins_legible: pass
  markdown_result_scroll_bounded: pass
  process_timeline_legible: pass
  no_regression_history_bar_dropdown_scope: pass
  bare_error_div: "non-blocking residual — flat bare .agent-session-error is a faithful consequence of removing the card; muted tertiary/xs text only, no error colour or icon; secondary danger-coloured cue remains in composer status; L6 point-check (see §1)"
reasons:
  - "Card box removed: the entire .agent-command rule (margin 0 0 14px, padding 8px 10px, max-height min(360px,42vh), overflow-y:auto, 1px border, --radius-sm, --color-bg-raised background) is deleted from shell.css; the <article class=\"agent-command\"> wrapper is deleted from markup. No orphan .agent-command--error rule remains (it never existed in the baseline either — git grep 1fd1f16)."
  - "Five nodes flat: commandDetailNodes() emits header / text / result / process / meta as adjacent flat siblings, each carrying data-agent-command-part; data-testid=agent-command-detail and data-command-id moved onto the head as the single-command identity anchor. sessionMarkup() places the detail directly before <form class=\"lead-composer\">; replaceDetailNodes() uses template.content.children + form.before(node), so refresh/history switching cannot regenerate a wrapper. No article/shell/list token remains in the detail path."
  - "Spacing legible: margin-top:10px moved from the card to .agent-command-head; text 6px, result 8px 0 0, process 10px, meta 6px are retained. Each node carries its own top margin, so removing the card does not collapse the block or merge it into .agent-session-state."
  - "Markdown scroll bounded: .agent-command-result keeps max-height:160px + overflow:auto plus .is-markdown typography; .agent-detail-content keeps overflow:auto. Long rendered results remain double-bounded. renderMarkdownInto call chain unchanged."
  - "Process timeline legible: .agent-command-process keeps margin/padding/1px border/--radius-sm/--fs-xs and the .command-process-head/list/name/meta children; renderCommandProcess call chain unchanged."
  - "No regression: .agent-detail-history-bar (tab-strip parity, [hidden]{display:none}, session-only hidden), .agent-command-history-menu (opaque --color-bg-raised, fixed portal, z-index:40, max-height min(320px,50vh)), historyAllowed()=isSessionDetail(activeDetail()), --radius-md rounded trigger and placeMenu() anchoring are all untouched by the diff — only a comment changed in shell.css around those blocks."
  - "Boundary/gates: 11-file diff stays inside the declared write scope; product JS 271→270 lines and CSS 2070→2061 lines (ratchet only down); no new token; implementer's pnpm test / typecheck / build / check all PASS. Visual approval is at source/CSS/markup level only — no DOM harness or pixel capture (L5/L6 still required)."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0011-command-inner-content-same-level.md (:4-9,11-17,23-30,50-73,83-95)"
  - "docs/design/0024-agent-session-detail.md (D-205 :75-80, D-206 :82-86, D-207 :87-90, D-208 :92-95, D-209 :97-101)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js (:51-56,62-81,85-123,124-140)"
  - "src/desktop/renderer/shell/shell.css (:1107-1115,1117-1132,1134-1215,1251-1260,1669-1691)"
  - "src/desktop/renderer/ui/tokens.css (existing token palette; no new token in diff)"
  - "git diff 1fd1f16..HEAD (read-only) for shell.css and agent-detail-content.js; HEAD inspected = 60b738e, product change in 8bde2c4"
  - "git grep agent-command--error 1fd1f16 -- src/desktop/renderer/shell/ (no CSS rule in baseline)"
  - "tests/unit/t0011-command-inner-content-same-level.test.ts (:1-79, evidence-reported 4 focused tests)"
---

# REV-T-0011 — visual-designer verdict

> Scope: visual/style compliance only. **Nothing was modified** — no source, CSS, test, annotation, design doc, task status or evidence file was touched; only this review file was written.
> Inputs: `evidence/AGENT-UI-ANNOTATIONS-001/t0011-command-inner-content-same-level.md`, the D-209 addendum in `docs/design/0024-agent-session-detail.md:97-101`, and the read-only `git diff 1fd1f16..HEAD` for `src/desktop/renderer/shell/shell.css` and `src/desktop/renderer/shell/content/agent-detail-content.js`. HEAD inspected = `60b738e`; the visual change lives in implementation commit `8bde2c4` (the later `60b738e` is evidence-only).
> Verdict: **approve** at source / CSS / markup level. This does **not** mark T-0011 complete, does **not** close the annotation, and does **not** substitute 验收 L5 (real GUI) or L6 (user 点检). No DOM harness or screenshot was produced by the implementer — appearance is inferred from exported markup and static CSS, not pixels. Per `docs/conventions/review-protocol.md`, 评审通过 ≠ 验收通过.

## Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Card box removed | **pass** | `.agent-command` rule deleted wholesale from `shell.css` (border / radius / background / padding / margin / max-height / overflow-y); `<article class="agent-command">` deleted; no wrapper token in detail path |
| 2 | Five detail nodes read as coherent flat block next to composer | **pass** | `agent-detail-content.js:52-56` emits head / text / result / process / meta as adjacent `data-agent-command-part` siblings; `:77-81` places them directly before `<form class="lead-composer">`; `:101-107` `template.content.children` + `form.before(node)` re-mounts flat |
| 3 | Spacing / margins still legible | **pass** | `margin-top:10px` transferred to `.agent-command-head` (`shell.css:1134-1141`); text 6px, result 8px, process 10px, meta 6px retained — block stays separated without the card |
| 4 | Markdown result scroll bounded | **pass** | `.agent-command-result{max-height:160px; overflow:auto}` (`shell.css:1172-1186`) + `.is-markdown` typography (`:1187-1189`); `.agent-detail-content{overflow:auto}` (`:1113-1115`) |
| 5 | Process timeline legible | **pass** | `.agent-command-process` + `.command-process-*` rules intact (`shell.css:1190-1195`); `renderCommandProcess` call chain intact (`agent-detail-content.js:121-122`) |
| 6 | No regression — tab-styled history bar | **pass** | `.agent-detail-history-bar` parity rules and `[hidden]{display:none}` unchanged (`shell.css:1669-1691`); only the D-209 comment changed above the block |
| 7 | No regression — opaque dropdown | **pass** | `.agent-command-history-menu{background:var(--color-bg-raised)}` unchanged (`shell.css:1206`) — opaque hex token, no `--color-bg-panel` fallback |
| 8 | No regression — session-only scope | **pass** | `historyAllowed() = isSessionDetail(activeDetail())` (`agent-detail-content.js:97`) and session-tab `hidden` handling unchanged |
| 9 | Bare error div explicitly assessed | **non-blocking residual** | see §1 |

## 1. Explicit assessment — bare `.agent-session-error` residual

On read failure the catch branch now calls `replaceDetailNodes('<div class="agent-session-error" data-testid="agent-session-error">…</div>')` (`agent-detail-content.js:137-139`). Previously it added `.agent-command--error` to the `<article>` and wrote the same inner div into that card. The result is a **single bare flat div** with no box, no icon and no error colour: `.agent-session-error` shares only `color: var(--color-text-tertiary); font-size: var(--fs-xs)` with `.agent-session-empty` (`shell.css:1107-1111`).

**Assessment: acceptable, non-blocking — a deliberate consequence of D-209, not a regression introduced by it.**

- (a) The containment it lost *was the card box*: `.agent-command` supplied the border/padding/background. D-209 explicitly orders that box removed ("article 包装本身取消", ADR-0024:97-101). Keeping a card only for errors would reintroduce the rejected wrapper on the very state the user sees when things go wrong.
- (b) `.agent-command--error` had **no CSS rule even in the baseline** (`git grep agent-command--error 1fd1f16` finds only the JS line). So the only visual delta is loss of the shared card container; the error text styling itself is byte-identical.
- (c) A secondary cue survives: `setStatus('命令记录读取失败', 'error')` sets `.lead-composer-status[data-kind="error"]{color:var(--color-danger)}` (`shell.css:1259`). The failure is not wholly silent.
- (d) Recovery is sound: `replaceDetailNodes()` stamps `data-agent-command-part` on the error node, so the next successful refresh removes it and re-inserts the five normal nodes — no stale error card and no duplicate detail. The implementer's residual note (`t0011-…md:72-73`) matches this reading.

**L6 point-check:** confirm in the real GUI that the muted error line is noticeable enough against the "正在读取…" / "暂无 Lead 命令记录" empty states, which use the same tertiary/xs styling and differ only by text. If the user wants failures to carry a danger colour, icon or box, that is a **new decision** (card-only styling would conflict with D-209) and must come from design-lead / the user — do not patch the error node alone.

## 2. Other residuals / limits of this review

1. **Source/diff/token-only — no DOM or pixel verification.** Whether the five nodes actually *paint* as one block, whether the removed card leaves adequate separation from `.agent-session-state`, and whether long Markdown results scroll as intended require 验收 L5 and the user's 点检 验收 L6. The four T-0011 focused tests and the six updated legacy tests are static pins, not screenshots.
2. **Completeness of the "five-node" set is data-dependent.** `result` renders only when a result string exists and `process` only in detail mode (`agent-detail-content.js:54`); a command without a result shows four nodes. This is pre-existing conditional rendering, not introduced by D-209, but worth confirming at L6 that the block still reads coherently in that case.
3. **JSON-template DOM equivalence is asserted in source, not observed.** `template.content.children` + `form.before(node)` guarantees composer siblings in a browser, but `parentElement` identity was not checked in a real browser (implementer's own L5 residual at `t0011-…md:71`).
4. **Inherited residuals unchanged** — fixed 240px edge clamp in `placeMenu()`, no vertical flip, right/bottom overflow of long command IDs, `portal.replaceChildren(menu)` still the guard against stale menus. D-209 did not touch them.
5. This closes only the **visual-designer** portion of the T-0011 gate. The dev-reviewer and design-lead gates and 验收 L0–L6 (especially L5 real-GUI interaction and L6 user 点检) remain outstanding. T-0011 is **not** marked complete and no earlier approval is reused as a pass basis.
