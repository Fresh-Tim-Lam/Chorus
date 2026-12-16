---
reviewer: "visual-designer"
task: "T-0017"
review_task: "D-210 + D-214 — result band visually at pane level after the history bar and before the detail panels; session-tab-only visibility; no empty band when no result; Markdown result legible with bounded scroll; spacing/margins not cramped; no regression to the history bar / opaque dropdown / session scope / D-204..D-209. Explicit assessment of the CSS +3 lines and of error-state disclosure."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
  pane_level_placement: pass
  session_only_visibility: pass
  no_empty_band_when_no_result: pass
  markdown_legible_bounded_scroll: pass
  spacing_margins_not_cramped: pass
  no_regression_history_bar_dropdown_scope_d204_d209: pass
  css_plus3_lines: "accepted — non-blocking residual, see §1"
  error_state_disclosure: "accepted with residual — see §2"
reasons:
  - "Pane-level placement: commandResultMarkup() emits one bare div.agent-command-result; replaceResultNode() uses anchor = historyBar; anchor.after(node), so the node becomes a direct child of section.content-pane.agent-detail-content immediately after the history bar and before the overview/session/files panels — no wrapper, no sticky/absolute fake lift (agent-detail-content.js:56-57,105-106,119)."
  - "Session-only visibility (D-214①): insertion sets node.hidden = !historyAllowed(); setDetail() sets resultBand.hidden = !isSessionDetail(kind); CSS adds .agent-command-result[hidden]{display:none} as explicit fallback, matching the existing history-bar/menu [hidden] pattern (agent-detail-content.js:106,235; shell.css:1188-1189,1685-1686,1210)."
  - "No empty band (D-214③): commandResultMarkup() returns '' when resultOf() is empty and for null/undefined command; replaceResultNode('') removes every prior [data-testid=agent-command-result] and returns before insertion; the catch branch also calls replaceResultNode('') to clear a stale answer (agent-detail-content.js:44-49,57,106,138)."
  - "Markdown legible + bounded: .agent-command-result keeps max-height:160px; overflow:auto, and .is-markdown switches to sans / --fs-sm / white-space:normal with p and ul/ol margins; renderMarkdownInto() still runs over every result node and .agent-detail-content keeps overflow:auto (shell.css:1173-1192,1113-1115; agent-detail-content.js:120). Double-bound retained."
  - "Spacing: band margin 8px 0 0 + padding 8px sits 8px below the history bar's bottom border; the following overview panel has 12px 14px padding and the session panel has a 14px inset plus 12px top padding and a top border — visible separation, no collapse into the history bar or panels (shell.css:1175-1176,1675-1684,943-950,1042-1046)."
  - "No regression: D-204 history-bar session-only hidden, D-205 document.body portal + getBoundingClientRect anchoring, D-206/D-209 flat no-wrapper detail nodes before the composer (cleanup sweep merely scoped from element to session), D-207 --radius-md rounded trigger, D-208 opaque --color-bg-raised dropdown, D-194 renderMarkdownInto and D-195 process chain are all untouched or provably equivalent in the diff (agent-detail-content.js:88-106,113-122,229-236; shell.css:1199-1212,1647-1694)."
  - "CSS +3: diff is 1 reworded/added structural comment line plus 1 D-214 comment + 1 [hidden] rule — no existing rule semantics changed; accepted (§1). Error state is honestly disclosed: stale band cleared, inline error + danger-coloured composer status, no fabricated answer; data-command-id absence on the error node is the inherited T-0011 N2 residual (§2)."
  - "Boundary/gates: implementation commit 72f76c4 touches exactly the 6 declared files; JS 270→269 and CSS 2061→2064 (net +3, see §1); no new design token. Implementer's pnpm test / typecheck / build / check all PASS per evidence. Visual approval is source/CSS/markup only — no DOM harness or pixels (L5/L6 still required)."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0017-result-band-pane-level.md (:4-8,12-16,24-31,56-70,75-89)"
  - "docs/design/0025-agent-result-layer.md (:25-43,45-64,66-71,73-81,100-117)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js (:44-57,60-73,88-123,124-140,203-243)"
  - "src/desktop/renderer/shell/shell.css (:636-642,943-994,1042-1046,1107-1119,1173-1192,1199-1212,1254-1263,1647-1694)"
  - "git diff b41ab1c..HEAD (read-only) for shell.css and agent-detail-content.js; HEAD inspected = 033797a, product change in 72f76c4"
  - "git show --pretty=format: --name-only 72f76c4 (6-file scope)"
  - "docs/conventions/review-protocol.md (:38-45,46-68,82)"
  - ".chorus/reviews/REV-T-0011-visual-designer.md (D-209 baseline ruling)"
---

# REV-T-0017 — visual-designer verdict

> Scope: visual/style compliance only. **Nothing was modified** — no product JS, CSS, test, annotation, design doc, task status or evidence file was touched; only this review file was written.
> Inputs: `evidence/AGENT-UI-ANNOTATIONS-001/t0017-result-band-pane-level.md`, `docs/design/0025-agent-result-layer.md`, and the read-only `git diff b41ab1c..HEAD` for `src/desktop/renderer/shell/shell.css` and `src/desktop/renderer/shell/content/agent-detail-content.js`. HEAD inspected = `033797a`; the product change lives in `72f76c4` (the later `033797a` is evidence-only).
> Verdict: **approve** at source / CSS / markup level. This does **not** mark T-0017 complete, does **not** close the annotation, and does **not** substitute 验收 L5 (real GUI) or L6 (user 点检). No DOM harness or screenshot was produced — appearance is inferred from exported markup and static CSS, not pixels. Per `docs/conventions/review-protocol.md`: 评审通过 ≠ 验收通过.

## Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Result band visually at pane level, after history bar, before panels | **pass** | `commandResultMarkup()` emits a single bare `div.agent-command-result` (`agent-detail-content.js:57`); `replaceResultNode()` sets `anchor = historyBar; anchor.after(node)` (`:105-106`), so the node is a direct child of the pane root between the history bar and the overview/session/files panels. No wrapper, no `sticky`/`absolute` fake lift |
| 2 | Session-only visibility (D-214①) | **pass** | `node.hidden = !historyAllowed()` at insert (`:106`), `resultBand.hidden = !isSessionDetail(kind)` in `setDetail()` (`:235`), CSS `.agent-command-result[hidden]{display:none}` (`shell.css:1188-1189`). Same scope as D-204's history bar; on overview/files the band does not paint and takes no space |
| 3 | No empty band when no result (D-214③) | **pass** | `resultOf()` returns `''` for absent `result.result/error` (`:44-49`); `commandResultMarkup()` returns `''` for empty result and `null`/`undefined` command (`:57`); `replaceResultNode('')` removes all prior bands and returns before insertion (`:106`). No "暂无结果" band is synthesised |
| 4 | Markdown result legible | **pass** | `.is-markdown` sets `white-space:normal`, `font-family:var(--font-sans)`, `font-size:var(--fs-sm)`, plus `p{margin:0 0 8px}` and `ul/ol{margin:4px 0 8px; padding-left:20px}` (`shell.css:1190-1192`); `renderMarkdownInto()` still applied over every result node (`agent-detail-content.js:120`) |
| 5 | Bounded scroll | **pass** | `.agent-command-result{max-height:160px; overflow:auto}` unchanged (`shell.css:1173-1187`); pane root `.agent-detail-content{overflow:auto}` unchanged (`:1113-1115`). Long answers cannot push the composer out of view |
| 6 | Spacing / margins not cramped | **pass** | Band `margin:8px 0 0; padding:8px` (`:1175-1176`) gives an 8px gap under the history bar's bottom border (`:1682`); following overview panel has `12px 14px` padding (`:948`) and the session panel has `0 14px 24px` margin, `12px` top padding and a top border (`:1042-1046`). Separation is visible in both tab states |
| 7 | No regression — history bar / opaque dropdown / session scope / D-204..D-209 | **pass** | D-204 `historyBar.hidden = !isSessionDetail(kind)` intact (`:234`); D-205 portal + `placeMenu()` untouched (`:94-101`); D-206/D-209 flat detail nodes still before composer — only the cleanup sweep was scoped from `element` to `session` (`:103-104`); D-207 `--radius-md` trigger and D-208 `--color-bg-raised` opaque menu CSS unchanged (`shell.css:1203-1210,1647-1694`); D-194/D-195 chains intact (`:120-122`) |
| 8 | CSS +3 lines explicitly assessed | **accepted (non-blocking)** | See §1 |
| 9 | Error-state disclosure explicitly assessed | **accepted with residual** | See §2 |

## 1. Explicit assessment — CSS +3 lines

`shell.css` moves 2061 → 2064 lines (net **+3**). The diff is:

- 1 structural comment line added: `D-210/D-214: the result band is a direct pane child after the history bar, session-tab only.` (`shell.css:1119`);
- 1 comment line + 1 rule: `/* D-214: result band belongs to the Session tab only… */` and `.agent-command-result[hidden] { display: none; }` (`shell.css:1188-1189`).

No existing rule was modified in substance — the only changed existing text is the closing of the D-209 comment. The new `[hidden]` rule follows the **exact pattern already used** by `.agent-detail-history-bar[hidden]` (`:1686`) and `.agent-command-history-menu[hidden]` (`:1210`), so it is consistent rather than novel. It is mildly defensive (the base `.agent-command-result` rule sets no `display`, so the UA `[hidden]` rule would already hide it), but that defence is cheap and future-proof against a later `display:flex` on the band.

**Ruling: accept, no change requested.** The +3 is the minimum needed to document the new pane-level ownership and to pin session-only hiding; merging the comments into existing lines would hurt readability for no functional gain. The direction reverses the T-0011 ratchet (2061 → 2064), but CSS is outside the `check-granularity` machine gate per the implementer's evidence, and no new design token was introduced. If Lead later enforces a strict CSS-only-down ratchet, the two comment lines are the only compressible items; the `[hidden]` rule should be kept.

## 2. Explicit assessment — error-state disclosure

On `api.getCommands()` failure the catch branch now runs `replaceResultNode('')` **before** inserting the error node (`agent-detail-content.js:138`). This clears any stale answer so the reader cannot be misled by an old result under a failed refresh — an improvement in honesty, and a direct fit with the "让失败可见" rule. The visible failure cues are:

- inline bare `div.agent-session-error` with the "Lead 命令记录读取失败；稍后重试，不伪造记录。" text inside `section.agent-session`;
- `.lead-composer-status[data-kind="error"]{color:var(--color-danger)}` (`shell.css:1262`) set via `setStatus('命令记录读取失败', 'error')`.

**Ruling: acceptable, non-blocking — the disclosure is intact and the result band is correctly absent in the error state.** The inherited residual from D-209/T-0011 N2 remains: the error node carries no `data-command-id` because there is no command object on a read failure. T-0017 deliberately does not widen scope to fabricate an identity, and the implementer discloses this at `t0017-result-band-pane-level.md:70`. Two notes for L6:

1. `.agent-session-error` shares only `color:var(--color-text-tertiary); font-size:var(--fs-xs)` with `.agent-session-empty` (`shell.css:1107-1111`) — no danger colour, icon or box. This is the same ruling as `REV-T-0011-visual-designer.md §1`: confirm the line is noticeable enough against the "正在读取…" / "暂无 Lead 命令记录" states.
2. If the failure occurs while the overview/files tab is active, both the inline error and the composer status live inside the session panel, which D-204 hides on those tabs — so the error is not visible until the user returns to 会话. This is **pre-existing D-204 scope behaviour**, not a regression introduced by T-0017; flag only if the user wants cross-tab error disclosure as a new decision.

## 3. Other residuals / limits of this review

1. **Source / diff / CSS only — no DOM or pixel verification.** Whether `historyBar.after(node)` actually paints the band as a direct pane child, whether it visually reads as sitting "after the history bar and before the panels", and whether switching tabs removes/restores it require 验收 L5 and the user's 点检 验收 L6. The seven T-0017 focused tests are static pins, not screenshots.
2. **D-214 settled the two ADR open questions differently from the ADR's recommendation.** `docs/design/0025-agent-result-layer.md:75-76` recommended a cross-tab常驻 band; D-214① overrides this to session-tab-only, and D-214②/③ settle ordering and the empty state. The implementation follows D-214 (the user/ Lead ruling), which outranks the design recommendation — not a defect. Confirm at L6 that the band disappearing on 概览/文件 matches user intent.
3. **Full-width vs inset alignment.** The band spans the pane content width (no horizontal margin), aligning with the tab strip and history bar above, while `section.agent-session` below is inset 14px. This is a natural consequence of "pane-level" ownership and reads as pane chrome; however the band's bottom border and the session panel's top border can stack as two adjacent 1px rules with a slight horizontal step. Non-blocking; worth an L6 look, but do not add a wrapper or spacing hack to "fix" it without a design decision.
4. **Failed commands still show a band.** `resultOf()` falls back to `result.error`, so a command with an error string produces a band with the error text. That is honest content (D-194 same source), not the "no result" case D-214③ removes; verify at L6 that this is acceptable.
5. **Inherited residuals unchanged** — 240px `placeMenu()` clamp, no vertical flip, portaled menu isolation, `t0011` N2 identity note. T-0017 did not touch them.
6. This closes only the **visual-designer** portion of the T-0017 gate. The design-lead and dev-reviewer gates and 验收 L0–L6 (especially L5 real-GUI interaction and L6 user 点检) remain outstanding. T-0017 is **not** marked complete; no earlier approval is reused as a pass basis.
