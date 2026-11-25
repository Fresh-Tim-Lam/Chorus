---
reviewer: "visual-designer"
task: "T-0018"
review_task: "D-216 — hide the declared in/out detail-edges block from the Agent detail overview. Verify the edge block is visually gone; no orphan labels/margins/borders from the removed CSS; overview spacing still coherent; no new placeholder or fake data; history bar / result band / D-220 hover detail / composer / natural reply flow unaffected; shell.css 2059→1998 with no new token."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  regression: pass
  edge_block_gone_from_overview: pass
  no_orphan_labels_margins_borders: pass
  overview_spacing_coherent: pass
  no_new_placeholder_or_fake_data: pass
  history_bar_result_band_hover_composer_flow_unaffected: pass
  css_2059_to_1998: pass
  no_new_css_token: pass
  js_css_line_counts_and_hashes_match_evidence: pass
  gates: "not independently re-run — implementer-reported PASS per evidence; visual review is source/CSS/markup only"
  l5_l6: "outstanding — not substituted by this review"
reasons:
  - "Edge block gone: mountAgentDetailContent destructures only { node } (agent-detail-content.js:213) and the overview template is now tabs + <div data-agent-detail-panel=overview><div class=detail-fields>…</div></div> (216-224). The single <div class=detail-edges>…入边/出边…</div> line was removed by the diff; grep finds zero detail-edges container/testids in src. No other module renders the edge arrays (buildAgentDetail has one call site, :208)."
  - "No orphan CSS: the diff deletes exactly 61 lines — all six rules .detail-edges / .detail-edge / .detail-edge-type / .detail-edge-label / .detail-edge-other / .detail-edge--empty that sat between .detail-fields and .content-note. shell.css has zero added lines and grep finds no .detail-edge* selector; the remaining class-name strings live only in inert edgeRows() data (:17-23), never inserted into DOM. No dangling margin, border, radius or h2 label survives."
  - "Overview spacing coherent: .detail-fields keeps padding 12px 14px with a symmetric gap:1px grid and a bottom border (shell.css:943-974), so the shorter overview terminates cleanly; its own padding died with the removed block, so there is no leftover 24px gap. Panels are hidden via panel.hidden (JS:231) and carry their own borders/margins (.agent-session 981-985); the extra whitespace below the 6-field grid is the expected result of hiding content, not a layout hole."
  - "No placeholder/fake data: the only added JS line is the destructuring simplification; no new UI string, tab, API or edge claim. The '无' empty-state rows and the 入边/出边 headings were removed, not replaced with '没有关系'/'无关系'/'无入边'/'无出边'/'no relations'. The declared model (edgeRows/buildAgentDetail incoming/outgoing, :24-37) is preserved as data — hiding is provably a display decision, not a denial — and catalog still self-identifies as '示意，未接真实注册表'."
  - "No regression: diff scope is limited to those two product files (plus test/evidence). History bar (JS:64-69,232; CSS:1609-1620), pane-level result band (JS:53,103,233; CSS:1104,1138), D-220 hover detail (history-hover-detail.js imported :9, overlay :96 — untouched file), composer (JS:78; CSS:1154+), and D-219 whole-pane scroll (CSS:636-642,1052-1054) are all unchanged context with intact selectors."
  - "CSS 2059→1998 (−61) and JS 268→267 (−1) verified against 3db9251; SHA-256 of both working-tree files matches the implementation evidence (css 419a7b92…d85e8, js 2fe2e43b…3d4); git diff --check exit 0; L12 ratchets hold (CSS 1998≤2059, JS 267≤268). CSS has no added lines, hence no new design token; removed rules used only pre-existing tokens."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0018-hide-declared-edges.md (:9-15,17-25,27-37,39-56)"
  - "docs/design/0028-agent-detail-edges-semantics.md (:9-19,27-41,45-60,62-68)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js (:17-37,53,64-69,75-81,96,103,208-224,231-233)"
  - "src/desktop/renderer/shell/shell.css (:636-642,943-985,1046-1056,1104,1138,1154-1210,1606-1627)"
  - "tests/unit/t0018-detail-edges-hidden.test.ts (:15-63)"
  - "git diff 3db9251..HEAD (read-only) for shell.css and agent-detail-content.js; HEAD inspected = 88f12ca; product change in 88f12ca"
  - "git diff --name-status 3db9251..HEAD (5-file scope: 2 product, 1 test, 2 evidence)"
  - "docs/conventions/review-protocol.md (verdict vocabulary approve/request-changes/block; 评审通过 ≠ 验收通过)"
---

# REV-T-0018 — visual-designer verdict

> Scope: visual/style compliance only. **Nothing was modified** — no product JS, CSS, test, annotation, design doc, task status or evidence file was touched; only this review file was written.
> Inputs: `evidence/AGENT-UI-ANNOTATIONS-001/t0018-hide-declared-edges.md`, `docs/design/0028-agent-detail-edges-semantics.md` (ADR-0028), and the read-only `git diff 3db9251..HEAD` for `src/desktop/renderer/shell/shell.css` and `src/desktop/renderer/shell/content/agent-detail-content.js`. HEAD inspected = `88f12ca`.
> Verdict: **approve** at source / CSS / markup level. This does **not** mark T-0018 complete, does **not** close the D-212 annotation, and does **not** substitute 验收 L5 (real GUI/CDP/DOM/pixels) or L6 (user 点检). No DOM harness or screenshot was produced — appearance is inferred from exported markup and static CSS. Per `docs/conventions/review-protocol.md`: 评审通过 ≠ 验收通过.

## Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Edge block visually gone from overview | **pass** | `const { node } = detail` (`agent-detail-content.js:213`) drops the `incoming`/`outgoing` destructure; the only `<div class="detail-edges">…入边/出边…</div>` template line is deleted. Overview now ends after `.detail-fields` (`:216-224`). Grep: zero `detail-edges` container/testids in `src`; the one `buildAgentDetail` call site is `:208` |
| 2 | No orphan labels / margins / borders from removed CSS | **pass** | Diff deletes exactly six rules — `.detail-edges`, `.detail-edge`, `.detail-edge-type`, `.detail-edge-label`, `.detail-edge-other`, `.detail-edge--empty` (61 lines between `.detail-fields` and `.content-note`). `shell.css` has **zero added lines**; grep finds no `.detail-edge*` selector anywhere. The lone remaining `detail-edge` match is an inert `<li>` string in `edgeRows()` (`:17-23`) that is never inserted into DOM |
| 3 | Overview spacing still coherent | **pass** | `.detail-fields` retains `padding:12px 14px`, `gap:1px` grid and `border-bottom` (`shell.css:943-974`) — a clean terminator for the shorter panel; the removed block's `padding:12px 14px 24px` died with it, so no 24px ghost gap remains. Panels are hidden via `panel.hidden` (`:231`) and own their borders/margins (`:981-985`). Empty space below the 6-field grid is the expected result of hiding, not a layout defect |
| 4 | No new placeholder or fake data | **pass** | No added UI string, tab, API or edge claim; only JS addition is the destructuring simplification. The `无` empty-state rows and `入边/出边` headings were removed, not replaced with 「没有关系 / 无关系 / 无入边 / 无出边 / no relations」. Declared model still returns `incoming`/`outgoing` (`:24-37`) — hiding is display-only; catalog still says `示意，未接真实注册表` |
| 5 | History bar / result band / hover detail / composer / natural flow unaffected | **pass** | History bar `historyBarMarkup` + `hidden` scope (`:64-69,232`; CSS `:1609-1620`), pane-level result band (`:53,103,233`; CSS `:1104,1138`), D-220 hover detail (separate `history-hover-detail.js`, imported `:9`, overlay `:96` — file untouched by diff), composer (`:78`; CSS `:1154-1210`), and D-219 whole-pane scroll (CSS `:636-642,1052-1054`) are unchanged context with intact selectors |
| 6 | CSS shrank 2059→1998, no new token | **pass** | Verified `git show 3db9251:shell.css` = 2059 lines, working tree = 1998 (−61); JS 268→267 (−1). CSS added lines = **0** ⇒ no new design token; removed rules referenced only pre-existing tokens (`--color-border`, `--radius-sm`, `--color-highlight`, `--color-text-*`, `--font-mono`) |

## 1. Diff scope and integrity

`git diff --name-status 3db9251..HEAD` = 5 files: the two product files under review, `tests/unit/t0018-detail-edges-hidden.test.ts`, and two evidence files (annotation + README index). No unrelated product file is touched — in particular `history-hover-detail.js`, `architecture-catalog.js`, `architecture-page.js` and `markdown-result.js` are outside the diff, so the D-220 hover detail, declared catalog and result-layer dependencies are provably unchanged.

`git diff --check` on both product files exited 0. Working-tree hashes match the implementation evidence exactly: `shell.css` = `419a7b9281ba042e2aabb1a83af9c76b750f0dfd8c8245b9d589201433ab85e8`, `agent-detail-content.js` = `2fe2e43b1b584b5e22680c3fb71263126327da3b003d9a8e4c94da06edf613d4`. Both files remain below their ratified L12 ceilings (1998≤2059, 267≤268); no rebaseline was performed.

## 2. Residuals / limits of this review

1. **Source / diff / CSS only — no DOM or pixel verification.** Whether the overview actually paints without the edge block, whether the shorter panel reads as coherent at real viewport sizes, and whether tab switching still removes/restores panels require 验收 L5 and the user's L6 点检. The four focused tests are static pins, not screenshots.
2. **Inert `detail-edge*` class strings remain in `edgeRows()` (`:17-23`).** This is intentional and consistent with D-216's "保留数据模型使隐藏可被证明为展示决策而非 Agent 没有关系": the markup strings are returned as data but never mounted. It is **not** an orphan CSS problem — all six matching rules were deleted and the test at `tests/unit/t0018-detail-edges-hidden.test.ts:32-33` pins CSS clean. Do not "clean up" these strings inside T-0018; that would change the data model and weaken the honesty argument.
3. **Pre-existing non-Lead session copy is now mildly stale.** `sessionMarkup()` still says 「该 Agent 的实时 session P1 未接入；仅展示 declared 关系与 workspace 文件引用。」 (`:77`) although declared relations are no longer shown in the detail overview. This line is **unchanged by the diff** and adjusting it would add UI copy outside T-0018's "no new UI 文案" boundary. Non-blocking L6 note only — flag to Lead/design-lead as a possible follow-up copy task, not a change requested here.
4. **Overview is intentionally shorter.** With `flex:1` gone from the removed `.detail-edges`, the overview no longer stretches to fill the pane; content sits at the top with natural whitespace below. Coherent, not a regression; do not add spacers to "restore" the old height (that would reintroduce empty chrome).
5. **Gates not independently re-run by this reviewer.** `pnpm test` / `typecheck` / `build` / `check` PASS are implementer-reported in `t0018-hide-declared-edges.md:39-48`; this visual review did not execute them and does not claim to. The earlier `placeholder`-assertion failure and its narrowing (`:50`) are disclosed there and the final test file no longer asserts on the pre-existing composer `placeholder=` attribute — consistent with "no new placeholder".
6. **D-216 discipline holds for future work.** Per ADR-0028 `:19`, a real source appearing later must be handled by a new ADR with `source` / `generatedAt` / `evidenceRef` binding — the hidden block must not be revived by a revert-adjacent tweak. This review only certifies the current hidden state.
7. This closes only the **visual-designer** portion of the T-0018 gate. The design-lead and dev-reviewer gates and 验收 L0–L6 (especially L5 real-GUI and L6 user 点检) remain outstanding. T-0018 is **not** marked complete; no earlier approval is reused as a pass basis.
