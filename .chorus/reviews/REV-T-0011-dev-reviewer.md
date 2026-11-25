---
reviewer: "dev-reviewer"
task: "T-0011"
review_scope: "D-209 / commits 8bde2c4 + 60b738e; diff 1fd1f16..HEAD; evidence/AGENT-UI-ANNOTATIONS-001/t0011-command-inner-content-same-level.md; D-204..D-208 regression"
verdict: approve
checklist:
  flat_dom: pass
  replace_detail_nodes: pass
  hooks_and_identity: pass
  d204_d208_constraints: pass
  tests_pin_structure: pass
  evidence_hashes_and_gates: pass
  bare_error_div_disclosed: pass
nits:
  - "N1 (non-blocking, documentation): evidence:90 cites `git show --pretty=format: --name-only HEAD` for the 11-file scope; current HEAD is 60b738e (identity commit, 1 file). The 11-file list is correct for the named implementation commit 8bde2c4 (evidence:87). Recommend an append-only clarification replacing `HEAD` with `8bde2c4`; no product/test change needed."
  - "N2 (observation): the error path inserts `div.agent-session-error` without `data-testid=\"agent-command-detail\"`/`data-command-id`; the bare-error-div styling residual is disclosed at evidence:72, but the dropped identity hook is not spelled out. Low risk; no command exists to identify on error."
risk_level: "R1 (UI interaction/visual change) — dev verdict only; 验收 L5 and 验收 L6, plus fresh design-lead / visual-designer verdicts, still stand."
status_effect: "Does NOT mark T-0011 complete. Annotation ann-mwvt2cwk-2caa718c remains open (verified in .chorus/dev-annotations.jsonl, status=open). Lead performs closure."
---

# REV-T-0011 — dev-reviewer verdict

> Read-only review: this verdict file is the only write. No product code, tests, evidence, decisions, task status, or other agent file was modified.
> Verdict: **approve** on the implementation and its evidence, with two non-blocking nits. This is **not** a task-closure approval.

## Seven requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | `article.agent-command` wrapper removed; five visible detail nodes are direct siblings of `form.lead-composer` under `section.agent-session` | **pass** | `commandDetailNodes()` (`agent-detail-content.js:52-55`) emits a flat `<header class="agent-command-head" … data-agent-command-part>` + `<div class="agent-command-text|result|process|meta" data-agent-command-part>` chain with no article/shell/list; `data-testid="agent-command-detail"` and `data-command-id` moved onto the head. `sessionMarkup()` (`...:77-81`) mounts `emptyDetailMarkup()` (now a flat `div.agent-session-empty`) immediately before `<form class="lead-composer">` inside `<section class="agent-session">`. No `<article` remains anywhere in this module (grep: only unrelated `panels.js`/`file-content.js`). |
| 2 | `replaceDetailNodes()` uses `template` + `form.before`; no wrapper reintroduced on poll / history / error | **pass** | `...:102-107`: removes every `[data-agent-command-part]` in `element`, parses `html` into `<template>`, sets `data-agent-command-part` on each `template.content.children` node and inserts with `form.before(node)` → parent is `section.agent-session`, so nodes are always composer siblings. Call sites: `renderCommands()` (poll + history via `selectArchive` → `renderCommands`, `...:108-123,160`) and the `catch` error path (`...:137-139`) all go through it; `detail.outerHTML` no longer exists in source. Error/empty markup are bare nodes. |
| 3 | Markdown/process hooks + one-command identity preserved | **pass** | `renderMarkdownInto(node, node.textContent)` and `renderCommandProcess(process, api, current.id)` retained (`...:120-122`); `data-command-id` on head with `data-testid="agent-command-detail"` is the single-command anchor (`...:54`); `commandDetailMarkup(null)` still yields `div.agent-session-empty`. No fake process text introduced (“过程读取中…” is pre-existing placeholder and is replaced by the real renderer). |
| 4 | D-204..D-208 constraints preserved | **pass** | D-204: `historyAllowed()` + `historyBar.hidden` gating and click/keydown guards untouched (`...:97,161-176,235-237`). D-205: portal-to-body, `getBoundingClientRect` anchoring, `portal.replaceChildren(menu)`, outside-click/Escape close, resize/scroll reposition untouched (`...:92-100,117,175-185`). D-206: same-level requirement is strengthened, not weakened. D-207: `--radius-md` rounded button intact (`shell.css:1201`) and pinned. D-208: opaque `background: var(--color-bg-raised)` on `.agent-command-history-menu` intact (`shell.css:1206`) and pinned. `.agent-detail-history-bar[hidden] { display: none; }` intact (`shell.css:1683`); `.agent-command-result` keeps `max-height:160px; overflow:auto` + markdown rules (`shell.css:1172-1189`). |
| 5 | Tests genuinely pin flat DOM / wiring / no wrapper | **pass** (with disclosed L5 limit) | New `t0011-...test.ts` (79 lines) pins: exact five-node class order, adjacency regexes (`</header><div…`, `</div><div…`), no `<article`/shell/list, `sessionMarkup` node→composer adjacency + `</form></section>`, `template.content.children`, `form.before(node)`, no `detail.outerHTML`, one-command identity, markdown/process hooks, and CSS constraints. Six existing tests were updated only where D-209 explicitly superseded D-206 assertions (article→flat, card→result scroll, `detail.outerHTML`→`replaceDetailNodes`); no tests deleted. Limitation: these are exported-markup + source-string pins, not a real DOM harness — `parentElement` identity is not measured; evidence:70-71 discloses this and defers to 验收 L5. |
| 6 | Evidence hashes / gates honest | **pass** (N1 below) | Independently recomputed all nine SHA-256 pins: `agent-detail-content.js` `de470980…`, `shell.css` `237415cf…`, `t0011` `ac0329d4…`, `t0006` `4c210c34…`, `t0007` `82d0575d…`, `t0008` `30033842…`, `t0009` `e6395a53…`, `t0010` `8cdf4a84…`, `ui38` `431647d4…` — **all match**, with matching line counts (270 / 2061 / 79 / 88 / 113 / 116 / 148 / 103 / 115). Commit ids match (`8bde2c4ad01a2f5aaf43a83c2f874490cddda96b`, `60b738e89b45a9e955786d431d7512aeac384fe2`); both commits carry `Decision:`/`Why:`. Reviewer re-ran gates: `pnpm typecheck` exit 0; `pnpm test` **144 files / 944 tests passed**, exit 0; `pnpm check` exit 0 with the same 24 pre-existing WARN (G3/G6/G7); `pnpm build` exit 0; `git status --porcelain -- src tests` empty. |
| 7 | Bare error div residual disclosed | **pass** | Evidence:72 explicitly states the read-failure path inserts a bare `div.agent-session-error` with no old `agent-command--error` card styling, keeps the error text, and defers any card look to a new decision. Confirmed in source (`...:138`). See N2 for the additional, lower-risk identity-hook observation. |

## Scope / integrity

- `git diff --name-status 1fd1f16..HEAD` = 11 files: 1 new focused test, 6 updated existing tests, 2 product files, plus the T-0011 evidence and its README index line. Both commits are in-scope; `60b738e` is evidence-only (16 insertions to one file) and does not mark T-0011 complete.
- Product JS 271 → 270 lines and CSS 2070 → 2061 lines honour the ratchet; new test 79 ≤ 400 lines; no new design token. `pnpm build` produced no tracked product diff.
- Source annotation `ann-mwvt2cwk-2caa718c` is still `status=open`; no annotation/task-status write occurred in either commit.

## Nits (non-blocking)

- **N1** — evidence:90 uses ``git show --pretty=format: --name-only HEAD`` for the 11-file scope. Current HEAD is the identity commit `60b738e` (1 file); the 11-file list belongs to `8bde2c4`, which the same table names at line 87. Correct at draft time, stale after the identity commit. Recommend append-only clarification (`HEAD` → `8bde2c4`). No code/test impact, no reopening of any implementation finding.
- **N2** — error node drops `data-testid="agent-command-detail"` / `data-command-id` as well as the card look. The styling residual is disclosed (evidence:72); the hook loss is not. Low risk, no command to identify on error; disclosure improvement only.

## Not closed by this review

1. T-0011 stays open; annotation `ann-mwvt2cwk-2caa718c` stays open.
2. 验收 L5 (real DSH GUI point-check: five-node visual same-level, card border gone, long-result scroll, opaque dropdown without shifting detail, history-row switching, overlay dismissal on tab switch) and 验收 L6 (user point-check) remain — source-string pins do not substitute for DOM/GUI evidence.
3. Fresh design-lead and visual-designer verdicts stand separately; dev approval does not substitute.
4. Lead performs final closure. **This review did not mark the task complete.**
