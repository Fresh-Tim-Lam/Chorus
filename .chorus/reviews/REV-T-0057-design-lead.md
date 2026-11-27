---
reviewer: "design-lead"
task: "T-0057 — design-lead review of commit 0d01af3 (docs(design): D-255/D-256 supersede tools display and registry ADRs). This verdict file is the sole write."
review_task: "Read-only design-compliance review of 0d01af3 against D-255/D-256/D-257, the two user annotations, evidence/AGENT-UI-ANNOTATIONS-001/tools-accordion-and-capability-group-d255-d256.md, ADR-0027 SUPERSEDE S1-S5 and ADR-0029 R30-R35. Check group-level capability label (evidence, not evidence.read); single-container accordion with group/tool buttons, badge = bound leaf count, one expanded group max, toggle/collapse, aria/keyboard; L13 two-column deletion with no shim; D-234 count, D-244 persistent hover, D-247 multiwindow, D-248 declared detail preserved; tests/L5/L6 acceptance; no product code. Rule OQ-A/OQ-C/OQ-D; flag OQ-B registry sync."
risk: "R1 (design authority + accessibility + L13 semantics)"
verdict: "approve   # design-only commit 0d01af3 is design-compliant; NOT acceptance, NOT gate, NOT task closure, NOT L5/L6. OQ-B (D-257 registry sync) is a BLOCKING prerequisite for any implementation."
checklist:
  capability_category_group_level: pass
  single_container_accordion: pass
  badge_bound_leaf_count: pass
  one_expanded_group_toggle_collapse: pass
  aria_keyboard: pass
  l13_two_column_removed_no_shim: pass
  d234_count_preserved: pass
  d244_persistent_hover_preserved: pass
  d247_multiwindow_preserved: pass
  d248_declared_detail_preserved: pass
  tests_l5_l6_defined: pass
  no_product_code: pass
  decision_why_l10: pass
  scope_read_only_save_verdict: pass
  task_not_complete: pass
  gate: "not_rerun   # no gates claimed by this design-only commit; implementation gates Lead-owned"
  implementation_blockers:
    - "OQ-B / D-257: team/tools.json sync to the accordion contract must be committed and pass Lead's R1 gate before any UI implementation starts"
non_blocking_notes:
  - "N1 — T-0057 is already marked 'completed' on the board (board.jsonl seq 128) by product-architect; this review is post-hoc. This verdict neither reopens nor re-closes it; no task status was changed."
  - "N2 — Live workspace observation: at verdict time team/tools.json had an uncommitted full rewrite (git status ' M', 54+/30-) implementing the D-257 sync (layout.type=single-container-accordion, honestStates replacing honestStatesTwoColumn, capabilityCategory group derivation). T-0058 board record is still status=ready with no evidence file and no committed R1 gate output. OQ-B is therefore not discharged."
  - "N3 — R30 derivation wording in the in-flight registry draft says take the group's name with the 'chorus.' prefix stripped, but the current group name values are already bare (evidence/decision/task); only the ids carry 'chorus.'. Both readings yield the correct label today, but team-architect should state the selector unambiguously (id vs name) in T-0058."
  - "N4 — All behavioral guarantees (accordion, badge, aria, D-244/D-247) remain DESIGN CONTRACT only at this commit; they must be proven by a later implementation, 验收 L5 (Lead real session) and 验收 L6 (user point-check)."
reasons:
  - "Commit boundary (PASS): git show --stat 0d01af3 = 3 files, +177/-0 — docs/design/0027-agent-tools-display.md (+43), docs/design/0029-tool-registry.md (+85), evidence/AGENT-UI-ANNOTATIONS-001/tools-accordion-and-capability-group-d255-d256.md (+49). No src/, tests/, CSS, team/tools.json, todo/, board, agent-bindings, manifest, index or AOCI write. Commit message carries Decision:/Why: (L10)."
  - "Group-level capability label (PASS): 0029 R30 (docs/design/0029-tool-registry.md:626-636) and 0027 S4 (:210-214) derive '能力类别' from group identity: operation→parent→group name (strip chorus.), group→own name, primitive→'primitive'; unresolved→'未记录' with no fallback to tags.capability; fine string 'evidence.read' explicitly illegal; tags.capability retained for binding/filtering only. SUPERSEDES R27 direct rendering."
  - "Single-container accordion (PASS): 0029 R31 (:638-655) / 0027 S1-S2 (:191-203) specify one data-testid='agent-tools' container listing group buttons + top-level tool buttons, expanded fine items inline after the group button; expandedGroupId: string|null initial null, per mount; clicking same group collapses, clicking another switches, clicking a tool only opens detail with intent:'click'."
  - "Badge / count (PASS): 0029 R32 (:657-670) / 0027 S2 (:202) define badge = D-234 bound-leaf count (expandsTo all + directly bound operations, id-dedup, selection-independent); top-level tool button has no badge; Tools.<组数>.<项数> unchanged by expand/collapse; derived example Tools.3.4 with badges evidence=2/task=1."
  - "aria/keyboard (PASS): 0029 R31 (:649-654) / 0027 S2 (:203): native button type=button with aria-expanded/aria-controls, badge aria-hidden, accessible name includes group + '<n> 项'; controlled region role=group with unique id and hidden (kept in DOM); tool name as accessible name; Enter/Space native, Tab=DOM order; focus retained on group button or moved back before hiding; no new arrow-key nav."
  - "L13 no-shim (PASS at design level): 0029 R33 (:672-677) / 0027 S3 (:205-208) delete .agent-tools-columns/-left/-right markup, data-testids, shell.css grid and :empty rules and right-column write path; explicitly forbid hidden wrappers, alias attributes, dual render paths, single-column grid left in DOM, and 'old reader' reasoning; history only in ADR/evidence/supersede."
  - "Preserved invariants (PASS): 0029 R34 (:679-685) / 0027 S4 (:210-214) keep D-234 count, D-244 no close/replace/downgrade/reorder of unpinned/pinned/minimized windows on unrelated hover (hover preview only when no persistent window), D-247 CAPACITY=10/per-window record/windowId=toolId#ordinal/intent:'hover'|'click'/dedupe→recycle transient→explicit reject/never silent-close pinned, and D-248 read-only declared facts with '未记录' and no execution claim; R30 replaces only the capabilityCategory renderer."
  - "Tests/L5/L6 defined (PASS): 0029 R35 (:687-702) / 0027 S5 (:216-225) specify unit tests (state machine, badge/count, group label + negative assertion, L13 negative, aria/focus, D-244/D-247 regression), a Lead-run L5 script, and user-only L6 point-check; explicitly state design pass != acceptance and no agent substitution."
  - "OQ-B registry sync (BLOCKING for implementation, not a defect in this commit): D-257 (todo/decisions.md:251) requires team-architect to sync team/tools.json (capabilityCategory source, layout.type, honestStatesTwoColumn) under R1 with Lead gate; D-249 keeps schema v2 but still requires the gate. 0029 R30/R31/R33 and the evidence note line 85 say implementation must follow the SUPERSEDE contract and must not treat old fields as a second authority until the registry is rewritten. Observed sync is uncommitted and ungated (N2), so an implementation starting now would face dual authority and violate L13/D-257."
evidence_refs:
  - "git show --stat/--format=fuller 0d01af3 (3 files, +177/-0, Decision:/Why: present); git status --short (team/tools.json ' M'); git log --oneline -3 (HEAD 41e1cfb)"
  - "docs/design/0027-agent-tools-display.md:185-225 (SUPERSEDE S1-S5) and :227-233 (change log)"
  - "docs/design/0029-tool-registry.md:620-703 (SUPERSEDE R30-R35) and :704-714 (change log)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/tools-accordion-and-capability-group-d255-d256.md:6-17 (annotations), :19-47 (D-255/D-256), :53-100 (note additions including OQ-A..OQ-D)"
  - "todo/decisions.md:249-251 (D-255 / D-256 / D-257); .chorus/tasks/board.jsonl:126-129 (T-0057 completed by product-architect; T-0058 created, status=ready)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/multiwindow-and-tool-details-d247-d248.md (D-247/D-248); evidence/AGENT-UI-ANNOTATIONS-001/popover-hover-state-bug-d244.md (D-244)"
  - "team/tools.json (working tree at verdict time: layout.type=single-container-accordion at :245, honestStates at :200, capabilityCategory derivation at :371-381; uncommitted, no T-0058 evidence file)"
  - "AGENTS.md §0.5 L10/L12/L13 + §4 验收 L0-L6; docs/conventions/review-protocol.md §4-§6 (review != acceptance)"
---

# REV-T-0057 — design-lead verdict

> Scope: read-only design-compliance review of commit `0d01af3`. Nothing was modified except this verdict file. No task was marked complete.

> Verdict: **approve** for the design-only commit `0d01af3`. All requested design checks pass at document level. This is **not** implementation acceptance, **not** a gate result, **not** task closure, and **not** 验收 L5/L6. **OQ-B (D-257 registry sync) is a blocking prerequisite for implementation.**

## 1. Requested checks

| # | Check | Result | Decisive basis |
|---|---|---|---|
| 1 | Capability label = group level (`evidence`, not `evidence.read`) | pass | 0029 R30 / 0027 S4; `operation→parent→name`, `primitive→primitive`, unresolved→`未记录`; fine string illegal; `tags.capability` untouched |
| 2 | Single-container accordion, group + top-level tool buttons | pass | 0029 R31 / 0027 S1–S2; one `data-testid="agent-tools"`, inline expansion, `expandedGroupId` per mount |
| 3 | Badge = bound leaf count | pass | 0029 R32 / 0027 S2; D-234 formula, id-dedup, selection-independent; top-level tool button no badge |
| 4 | One expanded group max; toggle / switch / collapse | pass | 0029 R31 / 0027 S2; same group→`null`, other group→switch, tool click→detail only |
| 5 | aria / keyboard | pass | 0029 R31 / 0027 S2; native `button`, `aria-expanded`/`aria-controls`, `role=group` + `hidden`, accessible names, Enter/Space/Tab, focus return |
| 6 | L13: two-column deleted, no shim | pass (design) | 0029 R33 / 0027 S3; markup/CSS/write path removed; hidden wrapper/alias/dual path/old-reader reasons forbidden |
| 7 | D-234 / D-244 / D-247 / D-248 preserved | pass | 0029 R34 / 0027 S4; count, persistent hover, 10-window manager, declared-only detail intact; R30 changes one renderer |
| 8 | Tests / L5 / L6 acceptance defined | pass | 0029 R35 / 0027 S5; unit tests + Lead L5 script + user-only L6; no agent substitution |
| 9 | No product code | pass | `0d01af3` = 3 doc/evidence files, +177/-0; no `src/`, tests, CSS, registry, todo, board, index |

## 2. Open-question rulings

- **OQ-A — primitive label: `primitive`.** Confirm the design default. D-255 asks for the *group-level* category, and primitive has no `chorus.*` parent; the declared family label is `primitive`. Do not render `read`/`grep` in the capability field — those stay in tool id/name/description/usage. 0029 R30 step 3 and 0027 S4 already encode this. Non-blocking; L6 confirms wording.
- **OQ-C — expansion memory: do not add it.** `expandedGroupId` stays component-local, initial `null`, reset on agent switch/remount (0029 R31, 0027 S2). Persisting a last-open group would add a new state authority and is not in the user annotation; if wanted, it needs a new decision and must be reconciled with the popover restart-persistence question (Q22). Non-blocking.
- **OQ-D — fine child bound, parent unbound: show the parent group button with badge = its bound leaf count.** Per 0029 R32 and 0027 S1, a parent with a bound operation child is a group button; badge includes that directly bound child, id-deduped, consistent with D-234. This is the V3 default that R18/R32 explicitly leave to L6 review; keep it as the tested default. Non-blocking.
- **OQ-B — registry sync: BLOCKING for implementation.** D-257 assigns the sync to team-architect under an R1 gate with schema kept at v2 (D-249 precedent). The ADRs state that until `team/tools.json` is rewritten, implementation may only follow the SUPERSEDE contract and must not treat old fields as a second authority. At verdict time the sync exists only as an uncommitted working-tree edit; T-0058 is still `ready` with no evidence file and no Lead R1 gate output. **Do not start UI implementation until T-0058 is committed, its three stale fields are gone, and Lead pastes the R1 gate output.**

## 3. Assessment

`0d01af3` is a clean, append-only design supersession. It adds explicit `SUPERSEDES` sections to both ADRs and leaves all prior text verbatim, exactly as L13/D-237 require for history. The two user annotations are represented faithfully: D-255 maps to a deterministic group-identity derivation with a hard negative rule for fine ids, and D-256 maps to a single accordion whose state model, badge formula, keyboard/aria contract and preserved popover invariants are specified tightly enough to implement and test without re-deriving intent. The unit/L5/L6 split is honest — the document repeatedly states that design approval is not acceptance and that L5/L6 belong to Lead and the user.

The one real risk is not in this commit but adjacent to it: the authoritative registry lagged the ADRs. D-257/T-0058 addresses that, and the working tree shows the rewrite in progress, but until it is committed and gated there are two written authorities. That is why OQ-B is called out as blocking even though this design commit is approved.

## 4. Boundary

Per `docs/conventions/review-protocol.md` §4–§6 and `AGENTS.md` §0.5 L10/L12/L13 + §4 验收 L0–L6, this approves **only** the design compliance of commit `0d01af3`. It does not run any gate, does not validate a rendered accordion, aria behaviour or popover trajectories, does not close D-255/D-256/D-257 or T-0057/T-0058, and does not substitute for 验收 L5 (Lead, real session) or 验收 L6 (user point-check). **No task was marked complete, and nothing was modified except this verdict file.**
