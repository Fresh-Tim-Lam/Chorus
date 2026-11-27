---
reviewer: "design-lead"
task: "T-0038 / D-240 — narrow recheck only; nothing modified except this verdict"
review_task: "Independent read-only recheck of commits d2518ba ('docs(design): append D-240 implementation preconditions to ADR-0030') and c417cb8 ('decision(design): set ADR-0030 file plan and z map'), of docs/design/0030-popover-covenant-style.md §13/§14, of evidence/AGENT-UI-ANNOTATIONS-001/t0037-adr0030-precision-corrections.md and t0038-adr0030-d240-preconditions.md (plus popover-file-plan-zmap-d240.md), and of prior REV-T-0036-design-lead.md N1/N2/N3/N5 and REV-T-0036-dev-reviewer.md B1/B2/B3. Verify every prior note is resolved by an EXPLICIT SUPERSEDES section: keyboard fallback mandatory, recycle-bin read-only + stale '整条边' wording removed, D-237 added, 2px border pinned to .cvn-win, file plan and z-index map recorded, Q7 resolved; and verify no product code changed."
risk: R1
verdict: approve   # narrow recheck of SUPERSEDES resolution only; NOT approval of implementation
checklist:
  n1_keyboard_fallback_mandatory: pass       # §13.1 SUPERSEDES §4.6 "(if feasible)"
  n2_recyclebin_readonly_stale_edge_removed: pass  # §13.2 SUPERSEDES(a)/(b) §6 / §7.5
  n3_d237_added: pass                         # §13.3 SUPERSEDES §关联 decision list
  n5_2px_border_pinned_cvn_win: pass          # §13.4 SUPERSEDES §2.2 variant ambiguity
  file_plan_recorded_b1_b2: pass              # §14.1 + §14.2; D-240 in todo/decisions.md:234
  z_index_map_recorded_b3: pass               # §14.3 canonical map + SUPERSEDES(a)-(d)
  q7_resolved: pass                           # §14.3(d) + §14.4 "RESOLVED by D-240"
  prior_body_preserved_verbatim: pass         # §1-§12 (T-0037) and §1-§13 (T-0038) untouched; append-only
  no_product_code_changed: pass               # neither commit touches src/** / tests/** / *.css
  decision_why_commit_l10: pass               # both commits carry Decision:/Why:
  scope: pass
  evidence: pass
  gate: unclear                               # no implementation to gate; L0-L4 not run (N/A)
  regression: unclear                         # z-map correctness verified against source; runtime layering not exercised
reasons:
  - "All six requested resolutions exist as explicit, addressable SUPERSEDES entries (or, for the file plan, an authoritative recorded section): §13.1 (N1), §13.2(a/b) (N2), §13.3 (N3), §13.4 (N5), §14.1+§14.2 (B1/B2 file plan + CSS ratchet), §14.3(a/b/c/d)+§14.4 (B3 + Q7). No prior note is left as prose-only or silently answered."
  - "No product code changed: d2518ba stat = docs/design/0030-popover-covenant-style.md (+77) and evidence/.../t0038-adr0030-d240-preconditions.md (+53) only; c417cb8 stat = .chorus/reviews/REV-T-0036-dev-reviewer.md (+99), .chorus/tasks/board.jsonl (+2), evidence/.../popover-file-plan-zmap-d240.md (+44), team/dispatch-log.jsonl (+3), todo/decisions.md (+1) only. Zero src/**, tests/**, or CSS hunks in either commit."
  - "Append-only discipline holds: the d2518ba diff begins only after the last line of §13 and adds §14; §14's own header states §1-§13 preserved verbatim and §13 N1-N5 still effective. The bb7dae1 (T-0037) diff likewise added only §13 after §12 (0 deleted lines)."
  - "§14.3 canonical z map independently re-verified against current source: shell.css 954=tool-detail 42, 1134=history-menu 40, 1140=history-detail 41, 1482/1567=tab-context-menu 20, 1528=tooltip calc(--z-toast+1)=301, 1547=toast --z-toast=300, 1957=file-toc var(--z-popover,40); ui/tokens.css:82 --z-popover=100, :85 --z-toast=300. content/ direct .js count = 10/10, shell.css = 1995 lines, agent-tools-ui.js = 243 lines — all figures in §14.1-§14.3 are accurate."
  - "B1/B2/B3 satisfied: D-240 (todo/decisions.md:234) records the Lead decision (content/popover/ subfolder + five-section README + ≤300 lines + no new direct content .js + no new G3 debt; delete/replace .agent-tool-detail CSS with shell.css net non-increase; canonical z map), and §14 writes it into the ADR as implementation-precondition authority. B3's demand to enumerate 20/40/41/42/100/300/301 against Covenant 15/20/50 is met (and extended with 49 guides / 60 dragging)."
evidence_refs:
  - "d2518ba18109516b446e5281f3d9e807b58253c8 (git show --stat/--format=fuller + full diff; Decision:/Why: present)"
  - "c417cb845f14d734d5149127da3ba59e9316aeca (git show --stat/--format=fuller + full diff)"
  - "bb7dae1bb576222ffd483d82134d32d71ac3a854 (T-0037 §13 addition; 2 files, +71, 0 deleted ADR lines)"
  - "docs/design/0030-popover-covenant-style.md (§13 :222-256; §14 :258-333; §4.6 :112; §6 :140; §7.5 :152; §2.2 :31-43; §2.6 :69-74; §2.7 :76-78; §11 Q7 :213; §关联 :7)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0037-adr0030-precision-corrections.md (:8-16 correction matrix, :29-35 boundary)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0038-adr0030-d240-preconditions.md (:1-5 status, :8-22 boundary self-check, :24-27 recheck method)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/popover-file-plan-zmap-d240.md (:18-40 decision)"
  - ".chorus/reviews/REV-T-0036-design-lead.md (N1 :21/76, N2 :22/77, N3 :23/78, N5 :25/80; N4 :24/79, N6 :26/81)"
  - ".chorus/reviews/REV-T-0036-dev-reviewer.md (B1 :16/56-57, B2 :17/58-59, B3 :18/87; Q1-Q7 :79-89; 放行条件 :91-95)"
  - "todo/decisions.md D-237 (:231), D-239 (:233), D-240 (:234)"
  - "source spot-check: src/desktop/renderer/shell/shell.css (:954,:1134,:1140,:1482,:1528,:1547,:1567,:1957; 1995 lines); src/desktop/renderer/ui/tokens.css (:82,:85); src/desktop/renderer/shell/content (10 direct .js); agent-tools-ui.js (243 lines)"
  - "docs/conventions/review-protocol.md (:46-68 verdict/checklist/format, :82 review != acceptance); AGENTS.md §0.5 L10/L13, §4 验收 L0-L6"
notes:
  - "Narrow scope: this recheck confirms SUPERSEDES resolution and scope hygiene only. It does NOT approve implementation, does not run/accept gates, and does not close D-239/T-0038 or mark any task complete."
  - "Carry-forward (recorded in §14.2/§14.5, not defects of these design-only commits): tests/unit/t0031-agent-tools-ui.test.ts:238-240 still assert the old .agent-tool-detail visuals (pointer-events/resize:both/z-index:42/--color-bg-raised); the implementation task must rewrite those assertions. N4 (executor self-report completed) and N6 (gates/L5/L6) remain Lead actions."
  - "Open-question honesty preserved: §14.4 marks Q7 RESOLVED by D-240, Q2 OPEN (D-236 Q22), Q1/Q3/Q4/Q5/Q6 default-pending-L6. The verdict does not convert any default into a user-confirmed value."
  - "§14.1/§14.2 are recorded authoritative preconditions rather than SUPERSEDES of specific old wording (they add a new落点 and a CSS ratchet); §14.3/§14.4 use explicit SUPERSEDES. This distinction is intentional and matches B1/B2 (which asked for a plan, not an overwrite) vs B3/Q7 (which asked to replace conflicted z bands)."
---

# REV-T-0038 — design-lead narrow recheck verdict

> Scope: read-only recheck of commits `d2518ba` and `c417cb8`, ADR-0030 §13/§14, T-0037/T-0038 evidence, and the prior design-lead (N1/N2/N3/N5) and dev-reviewer (B1/B2/B3) notes. **Nothing was modified except this verdict file.**
> Verdict: **approve** for the narrow scope (all prior notes resolved by explicit SUPERSEDES sections; no product code changed). This is **not** implementation approval and **does not** mark T-0038 complete, close D-239, or substitute for 验收 L0–L6.

## 1. Resolution check — every prior note is explicitly superseded

| Prior note | Required resolution | Where resolved | Marker | Result |
|---|---|---|---|---|
| design-lead **N1** | keyboard fallback mandatory | ADR §13.1 | `⚠ SUPERSEDES` §4.6 "(if feasible)" | pass |
| design-lead **N2** | recycle-bin read-only + stale "整条边" removed | ADR §13.2(a)/(b) | `⚠ SUPERSEDES` §6 row / §7.5 clause | pass |
| design-lead **N3** | D-237 added to decision trace | ADR §13.3 | `⚠ SUPERSEDES` §关联 list | pass |
| design-lead **N5** | 2px border pinned to `.cvn-win` | ADR §13.4 | `⚠ SUPERSEDES` §2.2 variant ambiguity | pass |
| dev-reviewer **B1/B2** | file plan recorded (落点, README, ≤300, no new direct .js, CSS ratchet) | ADR §14.1 + §14.2; D-240 `todo/decisions.md:234` | recorded authoritative section | pass |
| dev-reviewer **B3** | canonical z-index map recorded | ADR §14.3 | `⚠ SUPERSEDES(a)-(d)` §2.6/§2.7/§11 Q7 | pass |
| dev-reviewer **B3 / Q7** | Q7 resolved | ADR §14.3(d) + §14.4 | `⚠ SUPERSEDES(d)` + "RESOLVED by D-240" | pass |

N4 (board self-report `completed`) and N6 (gates / 验收 L5/L6) were explicitly out of scope for T-0037 and remain Lead actions; they are not design-defect blockers of this recheck.

## 2. No product code changed

- `d2518ba`: `docs/design/0030-popover-covenant-style.md` (+77), `evidence/.../t0038-adr0030-d240-preconditions.md` (+53).
- `c417cb8`: `.chorus/reviews/REV-T-0036-dev-reviewer.md` (+99), `.chorus/tasks/board.jsonl` (+2), `evidence/.../popover-file-plan-zmap-d240.md` (+44), `team/dispatch-log.jsonl` (+3), `todo/decisions.md` (+1).

Neither commit contains a `src/**`, `tests/**`, or CSS hunk. Both carry `Decision:` / `Why:` (L10). Append-only discipline holds: §1–§12 (T-0037) and §1–§13 (T-0038) were preserved verbatim; each new section was added after the existing body.

## 3. Source-grounding of §14 (spot-check)

All numeric anchors in §14.1–§14.3 match current source: `shell.css` z values 42/40/41/20/301/300/100 at the cited lines, `ui/tokens.css:82/85` = 100/300, `content/` = 10 direct `.js`, `shell.css` = 1995 lines, `agent-tools-ui.js` = 243 lines. The canonical map is a correct, authoritative replacement for the conflicted Covenant 5/15/20+/50 bands and the unbounded `20+(++zSeq%1000)` formula.

## 4. Design-lead assessment

The ADR now carries a single re-checkable authority layer for every previously flagged item. Intentional distinctions are preserved: the file plan / CSS ratchet are recorded as new preconditions (B1/B2 asked for a plan, not an overwrite), while the z map and Q7 status use explicit `SUPERSEDES` (B3 asked to replace conflicted bands). Open questions remain honestly classified (§14.4): Q7 RESOLVED, Q2 OPEN, Q1/Q3/Q4/Q5/Q6 default-pending-L6. The recorded follow-up that `tests/unit/t0031-agent-tools-ui.test.ts:238–240` still asserts old visuals is a correct carry-forward for the implementation task, not a defect of these design-only commits.

No design blockers.

## 5. Boundary of this verdict

Per `docs/conventions/review-protocol.md` and AGENTS.md, this approves **the narrow SUPERSEDES-resolution recheck only**. It does not approve implementation, does not replace 验收 L0–L6 (especially 验收 L5 real DSH GUI and 验收 L6 user point-check), and does not substitute for the sibling dev-reviewer gate. D-239 stays open and T-0035 L6 stays failed until the rework is re-reviewed and accepted by the user. **No task was marked complete by this verdict.**
