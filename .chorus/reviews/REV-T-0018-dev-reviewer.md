---
reviewer: "dev-reviewer"
task: "T-0018"
review_task: "D-216 — independent dev review of commit 88f12ca (diff 3db9251..HEAD). Verify: (1) div.detail-edges removed from overview and dead CSS removed; (2) declared edge data / edgeRows / buildAgentDetail API preserved (display-only hiding, not 'no relations'); (3) no placeholder/label/invented relations/new data source; (4) D-204..D-220 and natural reply flow preserved; (5) test genuinely pins absence, no no-relations claim, declared illustration preserved, line ratchets; (6) evidence hashes/gates honest; (7) JS 267<=268 and CSS 1998<=2059 shrink-only."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
  detail_edges_removed: pass
  dead_css_removed: pass
  declared_edge_api_preserved: pass
  no_placeholder_or_invented_relations: pass
  decisions_d204_d220_and_reply_flow_preserved: pass
  test_pins_absence: pass
  hashes_honest: pass
  ratchets_shrink_only: pass
reasons:
  - "Diff 3db9251..HEAD = commit 88f12ca, exactly 5 files (2 product, 1 test, 2 evidence). Unrelated members' uncommitted files are not staged. Commit message carries Decision:/Why: per L10. Nothing outside the declared write scopes was committed."
  - "Overview: buildAgentDetail still returns incoming/outgoing (agent-detail-content.js:24-37); mountAgentDetailContent destructures only { node } (:213) and the single <div class=detail-edges>...入边/出边...</div> template line is gone (:216-224). The one call site of buildAgentDetail (:208) no longer renders edge arrays. Grep: zero detail-edges container/testids in src; zero .detail-edge* selectors in shell.css."
  - "CSS: the deleted 61-line block is the only .detail-edge* CSS; zero added lines. Precise count is 8 selector blocks across 6 class families (.detail-edges, .detail-edges h2, .detail-edges ul, .detail-edge, .detail-edge-type, .detail-edge-label, .detail-edge-other, .detail-edge--empty) — evidence/visual review say 'six rules' by class family; wording imprecision only, no functional impact. The residual detail-edge* class strings inside edgeRows() (:21) are inert data, not mounted DOM, and must not be removed (they are the proof of 'display-only hiding')."
  - "No new UI copy, tab, API, import, data source, placeholder, label or invented relation: all product-file changes are deletions plus the destructuring narrowing. No '没有关系/无关系/无入边/无出边/no relations' claim was added; the '无' empty-state and 入边/出边 headings were removed, not replaced. architecture-catalog.js still self-identifies as '示意，未接真实注册表' and ADR-0028's declared/illustrative status is untouched."
  - "D-204..D-220 all present and unchanged in todo/decisions.md; history bar, pane-level result band, D-220 hover-detail module, composer, D-219 whole-pane scroll CSS are outside the diff and pinned by the test. Natural reply flow preserved."
  - "Test tests/unit/t0018-detail-edges-hidden.test.ts (4 tests) pins: overview intact + no container/testids/empty-state/入边出边 (:16-27); CSS dead rules gone + .agent-session/.lead-composer retained (:30-34); declared data still returns command/delegate + no no-relations claims + catalog self-identifies as declared (:36-49); L12 ratchets and evidence decision trail (:51-62). The earlier over-broad 'placeholder' assertion failure is disclosed at evidence:50 and the final test no longer targets the composer textarea's own placeholder — honest, and the hiding assertion itself was not weakened."
  - "Hashes/line counts independently recomputed: agent-detail-content.js 267 lines / 2fe2e43b...edf613d4; shell.css 1998 lines / 419a7b92...ab85e8; test 63 lines / 9d4da9f2...c6abe — all exactly match evidence:19-25. Ratchets hold (267<=268, 1998<=2059, 63<=400); no rebaseline."
  - "Gates independently re-run by this reviewer: pnpm test = 148 files / 979 tests passed, exit 0; pnpm typecheck exit 0, no diagnostics; pnpm check exit 0 with the same 24 pre-existing WARN (G3:7 G6:4 G7:1 + 12 registered), NAV1-NAV11 clean, role contracts OK; git diff --check 3db9251..HEAD exit 0. pnpm build was NOT independently re-run (it writes gitignored dist/, outside the reviewer's no-modification scope); the evidence's build PASS is consistent with the passing typecheck but is implementer-reported."
  - "Board check: .chorus/tasks/board.jsonl has T-0018 created/ready at revision 0 and no completed event. T-0018 is NOT marked complete; D-212 annotation, L5 real-GUI and L6 user check remain open. Review approval does not substitute acceptance L0-L6 (review-protocol §6)."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0018-hide-declared-edges.md (:9-15,17-25,27-37,39-50,52-56)"
  - "docs/design/0028-agent-detail-edges-semantics.md (:9-19,27-43,45-68)"
  - "todo/decisions.md (:198-214 — D-204..D-220; D-216 at :210)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js (:17-37,53,64-69,75-79,96,103,204-224,227-241)"
  - "src/desktop/renderer/shell/shell.css (deleted 61-line .detail-edge* block before .content-note)"
  - "tests/unit/t0018-detail-edges-hidden.test.ts (:1-63)"
  - "tests/unit/desktop-content.test.ts (:37-46 — pre-existing declared-edge assertions still pass)"
  - "git show -s 88f12ca; git diff --stat/diff 3db9251..HEAD; git diff --check 3db9251..HEAD"
  - ".chorus/tasks/board.jsonl (T-0018 ready/revision 0, no completed event)"
  - "docs/conventions/review-protocol.md (verdict vocabulary; 评审通过 ≠ 验收通过)"
---

# REV-T-0018 — dev-reviewer verdict

> Scope: independent dev review of `88f12ca` / `3db9251..HEAD` against D-216, ADR-0028 and the implementation evidence. **Nothing was modified** — no product JS/CSS, test, evidence, decision, task status or peer review file was touched; only this verdict was written.
> HEAD reviewed = `88f12ca` (parent `3db9251`). Verdict: **approve** on all seven requested checks; **T-0018 is not marked complete**, D-212 stays open, and 验收 L5 real-GUI / L6 user 点检 remain outstanding (the design-lead and visual-designer reviews are separately on disk, both approve).

## Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | `div.detail-edges` removed from overview; dead CSS removed | **pass** | Only JS product change in the overview is dropping the destructure `const { node, incoming, outgoing } = detail` → `const { node } = detail` (`agent-detail-content.js:213`) and deleting the single `<div class="detail-edges">…入边/出边…</div>` template line (`:216-224`). CSS diff is **61 deletions, 0 additions** — the whole `.detail-edge*` block between `.detail-fields` and `.content-note`. Grep: no `detail-edges` container/testids in `src`, no `.detail-edge*` selector in `shell.css`. |
| 2 | Declared data / `edgeRows` / `buildAgentDetail` API preserved; display-only hiding, not "no relations" | **pass** | `edgeRows()` (`:17-23`) and `buildAgentDetail()` (`:24-37`) are byte-identical; `buildAgentDetail` still returns `incoming`/`outgoing`, and the pre-existing `desktop-content.test.ts:37-46` still asserts `command`/`delegate`. The declared illustration is provably still queryable data; hiding is a rendering decision. No empty-state was substituted. |
| 3 | No placeholder / label / invented relations / new data source | **pass** | All product-file edits are deletions plus the destructuring narrowing. Zero added UI strings, tabs, imports, APIs or nodes. No `没有关系 / 无关系 / 无入边 / 无出边 / no relations` claim added. `architecture-catalog.js` and `architecture-page.js` are outside the diff; catalog still says `示意，未接真实注册表` (test pins this at `:46-47`). |
| 4 | D-204..D-220 and natural reply flow preserved | **pass** | `todo/decisions.md:198-214` intact (D-216 at `:210`, unchanged by diff). History bar (`:64-69,232`), pane-level result band (`:53,103,233`), D-220 hover detail (`history-hover-detail.js` untouched), composer (`:78`), D-219 whole-pane scroll CSS are all outside the diff and re-pinned by test `:30-34`. |
| 5 | Test genuinely pins absence / no no-relations claim / declared illustration / line ratchets | **pass** | Four tests read the actual files and assert source-level absence (container, both testids, empty-state, `入边|出边`), CSS absence (`\.detail-edges\b`, `\.detail-edge\b`) with `.agent-session`/`.lead-composer` retained, data preservation + forbidden claim list + catalog self-description, and `lineCount <= 268 / <= 2059` plus evidence `D-216`/`示意`/`未标记 complete`. The earlier over-broad `placeholder` assertion and its narrowing are disclosed at evidence `:50`; the final test does not weaken the hiding pin. |
| 6 | Evidence hashes / gates honest | **pass** | Recomputed line counts and SHA-256 of all three files match evidence `:19-25` exactly. Gates re-run by this reviewer: `pnpm test` **148/979 PASS** (exit 0), `pnpm typecheck` PASS (exit 0), `pnpm check` PASS (exit 0; same 24 pre-existing WARN, NAV1-NAV11 clean, role contracts OK), `git diff --check` exit 0. `pnpm build` claim is implementer-reported only — not re-run here because it writes `dist/`; consistent with passing typecheck, no contradiction found. |
| 7 | JS 267<=268, CSS 1998<=2059, shrink-only | **pass** | Working tree measured 267 / 1998; baseline 268 / 2059 (`git show 3db9251`); net −1 / −61, CSS has zero added lines. Test file 63<=400. No rebaseline; reversible by revert. |

## Integrity and residuals

1. **Scope.** `git diff --stat 3db9251..HEAD` = 5 files: `agent-detail-content.js`, `shell.css`, `t0018-detail-edges-hidden.test.ts`, evidence file + evidence README index. Other members' uncommitted files in `git status` are not in the commit. Commit message records `Decision:`/`Why:` (L10).
2. **CSS rule count nuance (non-blocking).** The deleted block is 8 selector blocks over 6 class families; evidence and the visual review call it "six rules" by family. Precise but immaterial — every removed selector is dead, no live rule remains.
3. **Inert `detail-edge*` strings in `edgeRows()` (`:21`) are intentional.** They are returned as data and never mounted; removing them would change the model and weaken the "display-only" proof. Do not fold into T-0018.
4. **Stale session copy (non-blocking, unchanged by diff).** `sessionMarkup()` (`:77`) still reads 「该 Agent 的实时 session P1 未接入；仅展示 declared 关系与 workspace 文件引用。」 although declared relations are no longer shown in the overview. Changing it would add UI copy beyond T-0018's "no new UI 文案" boundary; flag to Lead/design-lead as a possible follow-up copy task.
5. **Cannot verify real GUI.** No DOM/pixel/screenshot check was performed; static source pins do not prove paint behavior. That is 验收 L5 + L6, explicitly not substituted by this review (review-protocol §6).
6. **Future-source discipline.** Per ADR-0028 `:19`, if a real source (`source`/`generatedAt`/`evidenceRef`) appears, reviving the block requires a new ADR and review — not a local tweak. This verdict certifies only the current hidden state.
7. **Not a completion signal.** `.chorus/tasks/board.jsonl` shows T-0018 `ready`, revision 0, no completed event. The design-lead and visual-designer reviews are on disk (`REV-T-0018-design-lead.md`, `REV-T-0018-visual-designer.md`, both approve); the D-212 annotation and 验收 L5/L6 remain open, and closure power stays with Lead. The design-lead review independently raises the same CSS-rule-count wording nuance (its N3), which corroborates residual #2 above.
