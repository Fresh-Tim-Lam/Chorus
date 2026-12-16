---
reviewer: "design-lead"
task: "T-0031 / T-0032 / T-0033 (M2 tools UI) — design review only; no task completion, nothing modified except this verdict"
review_task: "Independent design-lead review of commits f5b8939 (feat t0031: resolver-backed two-column Tools UI + app-wide popover), e07838b (evidence t0032: coverage-migration ledger) and f2c8878 (fix t0033: stale lineage comment rewrite). Sources: team/tools.json v2, team/agent-bindings.json, src/desktop/renderer/shell/content/agent-tools-ui.js, agent-bindings.js, agent-detail-content.js, shell.css, the T-0031/T-0033 evidence notes, ADR-0029 D-229/R10, D-230/R11, D-234/R18, D-236/R20, R21.1–R21.3, D-237/R25 and the T-0028/T-0029/T-0030 design-lead verdicts. Verify the user's hierarchical tools model: Tools.<groups>.<items> count, two-column groups/fine items, four honest states with six closed reason codes, binding-time approval derivation, app-wide independent popover with declared states, no approval writer / runtime-verified claim, no compatibility residue after legacy module deletion and lineage comment rewrite. Remaining visual/spec ambiguities are classified as L6 residuals."
risk: "R1-design-review only — state semantics backed by the authoritative bindings store; no schema bump, no approval writer, no execution gate change (Lead to record whether any R1 gate entry is needed)"
verdict: approve
checklist:
  tools_group_item_count: pass
  two_column_groups_fine_items: pass
  four_honest_states_six_closed_reason_codes: pass
  binding_time_approval_derivation: pass
  app_wide_popover_declared_states: pass
  no_approval_writer_or_runtime_verified_claim: pass
  no_compat_residue_after_legacy_deletion_and_comment_rewrite: pass
  scope_and_evidence: pass
  gate: pass
  acceptance_status: pass
  tasks_not_marked_complete: pass
blockers: []
non_blocking_notes:
  - "N1 — carried from REV-T-0029 N3: the resolver's approval predicate gates on `riskLevel === 'high' && autoAuthorize !== true` and does not read `escalation: user-approval-at-binding-time`. All current high-risk children (`chorus.decision.create`, `chorus.task.create`, `chorus.task.claim`) set both fields, so behaviour matches R21.3; ignoring `escalation` is fail-closed (more approval, never a silent pass). Confirm omission semantics only in the approval-flow task."
  - "N2 — carried open parameters: Q22 (process-restart popover persistence) is honestly not promised (no storage API in the module), Q23 (approver vs programmatic writer) and Q20/Q21 (bounded-retention numbers) remain OPEN. No question was pre-answered as implemented."
  - "N3 — role-template fallback / source transparency: `team/tools.json` `bindingModel.resolutionOrder` step 2 and `sourceTransparency` still declare role-template fallback and `source=role-template` marking, while the M1 resolver (deliberately, per evidence `t0029-m1-bindings-resolver.md:47`) and this UI never consult templates — an unbound agent routes to `unknown + BINDING_ABSENT`, and `bindingSource` is only set on present/explicit-none. This is an accepted, documented deferral, not a T-0031 defect; do not advertise source transparency as a rendered feature."
  - "N4 — gate evidence is executor-reported, not re-run by this reviewer: f5b8939/e07838b/f2c8878 report `pnpm test` 151 files/1026 tests, typecheck, build and `pnpm check` PASS (G3 content back to 10, no new debt). Lead must re-run L0–L4 and attach output (验收 L2); this read-only review changed no generated artifacts."
  - "N5 — coverage migration disclosed, not fully equivalent: e07838b §9 reports 13 removed t0024 cases retargeted/retired and names four literal strings not verbatim ported (`未声明可调用 tools`, thinking/计划 forbidden words, `<script>` escape string, `Overview panel only` ordering). The disclosure is honest and wide同类 assertions exist; confirm the literal messages on a real GUI at L5/L6 rather than claiming parity."
  - "N6 — gate sequencing: design-lead half only. visual-designer and dev-reviewer reviews and 验收 L0–L6 (especially L5 real GUI and L6 user point-check) are separate; reviewer approval is not task acceptance."
  - "N7 — `agent-bindings.js` lineage rewrite is a comment-only change (203 lines before/after, one line at :15); no export, value or resolver behaviour changed. Git history and evidence (not current config) are the only remaining home of the old `mirrors agent-tools.js TOOL_STATE` wording, which is exactly what L13 permits."
reasons:
  - "Tools group/item count (pass): `countTools` returns `{groups: groupModel(view, registry).length, items: new Set(view.leafIds ?? []).size}` for PRESENT, `{0,0}` for EXPLICIT_NONE and `null` for unknown/failed; `countLabel` emits `Tools.<groups>.<items>` / `Tools.0.0` / `Tools.unknown · <reason>` / `工具读取失败`. `groupModel` puts coarse groups and atomic primitives in the left column, parks fine-only bindings under their `parent`, and expands `expandsTo` children with id dedupe; `view.leafIds` comes from the resolver's `seen` Set, so the item count is independent of which group is clicked. Tests pin `Tools.3.4` from the D-234 derived example, the `chorus.evidence`+`chorus.evidence.read` dedupe case (`Tools.1.2`), and selection independence. ADR R18 / tools.json `uiModel.counting.selectionIndependent / coarseBindsAllChildren / dedupeByToolId` are honoured."
  - "Two-column groups/fine items (pass): `agentToolsUiMarkup` emits `agent-tools-left` / `agent-tools-right` inside `agent-tools-columns`; PRESENT paints only `[data-tool-group]` buttons and leaves the right column initially empty; `mountAgentTools`' click handler fills it via `groupItemsMarkup`, which emits `[data-tool-id]` fine-item buttons only for a clicked group. Non-present states emit no clickable item. CSS uses a two-equal-column grid with `.agent-tools-right:empty { display: none }`. Matches R10 / R21.1 / `uiModel.layout.rightInitial`."
  - "Four honest states + six closed reason codes (pass): `BINDING_STATE` = [present, explicit-none, unknown, failed] (four, mutually exclusive, no fifth); `REASON_CODE` = six codes with five unknown + `READ_FAILED` failed; `REASON_STATE` and `REASON_DISPLAY` match tools.json `unresolvedToolId.reasonCodes` fixed strings, including `BINDING_NOT_APPROVED='绑定未获批准'` and `BINDING_REVOKED='绑定已撤销'` with no 「未解析」. `agentToolsUiMarkup` puts the reason in the right column for unknown, a retry message in the left for failed, `Tools.0.0` only for explicit-none, and no numeric count otherwise. Tests reach all six codes and assert state exclusivity plus one `data-tools-state` per render. `clicked` folds into `unpinned` and is not a tool-data state."
  - "Binding-time approval derivation (pass): `resolveAgentBindings` expands coarse groups to de-duplicated leaves, then derives approval per resolved fine item from the authoritative store (state=approved requires a non-empty `decisionRef`; revoked wins over pending); unapproved → `BINDING_NOT_APPROVED`, revoked → `BINDING_REVOKED`, never a silent pass. T-0031 consumes that result unchanged; the UI adds no approval, dispatch or write path. Tests pin bare `chorus.decision` unapproved then PRESENT with both `*.create`/`*.wait` leaves after approving `*.create`; `chorus.task.create`/`chorus.task.claim` carry `escalation: user-approval-at-binding-time / autoAuthorize: false` in the registry. Enforcement stays `declared-policy-only-not-an-implementation-gate` (R11 / R21.3). See N1."
  - "App-wide independent popover with declared states (pass): `popoverApp()` is a module-level singleton that appends one portal to `document.body`; pane `stop()` removes only pane listeners and hides the popover, never the portal, giving in-process cross-navigation persistence. `POPOVER_STATE` declares exactly hover/unpinned/pinned/minimized/resizable; `HOVER_CLOSE_MS=120`; `data-popover-state` carries hover/unpinned/pinned/minimized, `minimized` hides the detail body via CSS, and `resizable` is an honest capability flag (`data-popover-resizable="true"` + `resize: both`) rather than a sixth tool-data state. No `localStorage`/`sessionStorage`/`indexedDB`, so process-restart persistence is not promised (Q22). Matches D-236 / R20 and `popoverInfrastructure`."
  - "No approval writer / runtime-verified claim (pass): `toolDetailMarkup` surfaces only id/name/kind/granularity/risk/verification/evidenceRef, with verification rendered as `declared（声明，非运行验证）`; tests forbid buttons, inputs, textarea, contenteditable, inline handlers, `批准`/`调用`/`派发`, `approve(`, `dispatch(`, `writeFile(` and storage APIs. The resolver's present projection copies `verification: declared` only and never asserts runtime verification; the store remains `agents={}` / zero approvals. All 13 registry entries stay `declared`."
  - "No compatibility residue after legacy deletion + comment rewrite (pass): `git show f5b8939` deletes `content/agent-tools.js` outright (no shim); repo grep finds no import of it in `src/`, only regression assertions in `tests/unit/t0024-agent-tools-display.test.ts` and history in `team/dispatch-log.jsonl`. `shell.css` removes the D-218 `pointer-events: none` / `.agent-tools-popover` override and writes current-state rules directly. f2c8878 rewrites `agent-bindings.js:15` from `mirrors agent-tools.js TOOL_STATE …` to a locally-authoritative, ADR/tools.json/agent-tools-ui.js-aligned statement; exports, values and resolver behaviour are byte-unchanged. Historical wording survives only in ADR/evidence/supersede traces — the L13-allowed location. G3 content count returns to 10 with no debt registration."
  - "Scope / evidence (pass): the three commits touch only the declared UI/pane/CSS/tests/evidence plus the one-line comment; no `team/*`, ADR body, todo, task status, index or prior evidence rewritten except append-only sections. Each commit carries `Decision:` + `Why:` (L10). The T-0031 note preserves the original G3 FAIL append-only and records the Lead scope-expansion, coverage ledger, four-green re-run and its own stale-count correction (§8/§9); the T-0033 note records the before/after comment and read-only fact checks."
  - "Acceptance status (pass): every evidence note and commit message states no task completion, no approval/binding write, no verification promotion, and L5/L6 outstanding. This verdict is the only file written by this review."
evidence_refs:
  - "f5b893948fb65ba63f6401d7d289b658aadf93d6 (7 files; +596/−320; agent-tools-ui.js +226, agent-tools.js −133; Decision:/Why:)"
  - "e07838b5de82aa5a9cb6c47e37f7e84906a1a2cf (evidence append-only +10, §9 coverage ledger)"
  - "f2c8878b5e3c040a6c59d1c9bc16e77d4310f5d5 (agent-bindings.js :15 one-line rewrite + 41-line evidence note)"
  - "src/desktop/renderer/shell/content/agent-tools-ui.js (:6-10 popover vocabulary, :29-63 counting, :67-97 two-column/placeholder, :99-104 read-only detail, :106-165 singleton popover, :167-226 wiring)"
  - "src/desktop/renderer/shell/content/agent-bindings.js (:15-21 states, :23-51 six codes/strings, :121-203 resolver precedence and derivation)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js (:7 import, :218 placeholder, :241 mount, :265 destroy)"
  - "src/desktop/renderer/shell/shell.css (:943-956 two-column + popover rules)"
  - "tests/unit/t0031-agent-tools-ui.test.ts (:26-71 counting, :73-114 two-column, :116-178 six codes/derivation, :180-222 popover/read-only, :224-249 wiring/budgets)"
  - "team/tools.json (v2 :2-9; reasonCodes :58-110; approvalModel/groupToChildDerivation :122-139; bindingModel :141-169; honestStatesTwoColumn :198-234; layout/detailPopover :235-291; popoverInfrastructure :310-325; tools[] :381-595)"
  - "team/agent-bindings.json (:2-10 schema/status, :29-41 perAgentEntrySchema, :62-69 verification/agents={})"
  - "docs/design/0029-tool-registry.md (R10 :348-367, R11 :369-374, R18 :455-461, R20 :475-483, R21.1–R21.3 :489-520, R25/R26 :560-579)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0031-tools-ui-m2.md (:23-31 checks, :33-46 original G3 FAIL, :62-95 append-only corrections)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0033-stale-lineage-comment-rewrite-d237.md (:7-15 rewrite, :17-35 facts/gates)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/tool-registry-rulings-d233-d236.md (:9-15 user rulings)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0029-m1-bindings-resolver.md (:47 intentional no role-template fallback)"
  - ".chorus/reviews/REV-T-0028-design-lead.md, REV-T-0029-design-lead.md, REV-T-0030-design-lead.md (carried notes)"
---

# REV-T-0031 — design-lead verdict (hierarchical tools UI; design/state semantics only)

> Scope: read-only review of `f5b8939`, `e07838b`, `f2c8878` against ADR-0029 D-229/R10, D-230/R11, D-234/R18, D-236/R20, R21.1–R21.3, D-237/R25, `team/tools.json` v2, `team/agent-bindings.json`, the two evidence notes, the UI/resolver/pane/CSS and the new tests, cross-checked with the T-0028/T-0029/T-0030 design-lead verdicts. **Nothing was modified** — no product code, CSS, tests, evidence, design doc, task status, `team/*`, prior review or index; this verdict file is the only write.
> Verdict: **approve** for design compliance. Zero design blockers; all eleven requested checks pass. Non-blocking notes N1–N7; the visual/spec ambiguities that remain are explicitly classified as **验收 L6 residuals** (§3). This verdict does **not** mark T-0031 / T-0032 / T-0033 complete, close any annotation, or substitute for 验收 L0–L6.

## 1. Requested checks

| # | Check (user's hierarchical tools model) | Result | Decisive evidence |
|---|---|---|---|
| 1 | `Tools.<组数>.<项数>` group/item count | pass | `countTools` = left `groupModel` count + deduped `view.leafIds` Set size; selection-independent; coarse groups contribute all `expandsTo` children; exact-none `Tools.0.0`, unknown `Tools.unknown · reason`, failed no number. Tests pin the D-234 `Tools.3.4` example and `Tools.1.2` dedupe. ADR R18 / `uiModel.counting`. |
| 2 | Two-column groups / fine items | pass | `agentToolsUiMarkup` emits left `[data-tool-group]` and initially empty right; click fills `[data-tool-id]` via `groupItemsMarkup`; non-present states emit no fake item; CSS two-column grid + `:empty` hide. R10 / R21.1 / `uiModel.layout`. |
| 3 | Four honest states + six closed reason codes | pass | `BINDING_STATE` four mutually exclusive values; `REASON_CODE` six (five unknown + `READ_FAILED` failed); fixed strings match tools.json; unapproved/revoked never say 「未解析」; no fifth state; `clicked` folded into `unpinned`. R21.1/R21.2. |
| 4 | Binding-time approval derivation | pass | Resolver expands coarse groups, derives approval per resolved fine item with reviewable `decisionRef`, revoked wins over pending, unapproved→`BINDING_NOT_APPROVED` / revoked→`BINDING_REVOKED`, no silent pass; UI consumes it unchanged and writes nothing. R11 / R21.3. See N1. |
| 5 | App-wide independent popover with declared states | pass | Singleton process-level portal appended to `document.body`, survives pane teardown; five-word `POPOVER_STATE` with `HOVER_CLOSE_MS=120`, `data-popover-state` + capability `data-popover-resizable="true"`; no storage API ⇒ no restart-persistence promise. D-236 / R20. |
| 6 | No approval writer / runtime-verified claim | pass | Detail body is read-only declared fields only (`declared（声明，非运行验证）`); tests forbid approval/invoke/dispatch controls and storage; resolver projects `verification: declared` only; store `agents={}` zero approvals; all 13 tools stay `declared`. |
| 7 | No compat residue after legacy deletion + comment rewrite | pass | Legacy `agent-tools.js` deleted, no source/test import; CSS legacy override removed; `agent-bindings.js:15` rewritten to current fact with values/behaviour byte-identical; old wording only in ADR/evidence/supersede traces; G3 content back to 10 with no debt. D-237 / L13. |
| 8 | Scope / evidence | pass | Three commits within declared write scopes; `Decision:` + `Why:` present; append-only correction sections preserve original FAIL/ledger facts; no `team/*`, ADR body, todo, status or index rewriting. |
| 9 | Gate evidence | pass (executor-reported) | f5b8939/e07838b/f2c8878 report test 151 files/1026 tests, typecheck, build, check all PASS (G3 hard ERROR cleared). Lead must re-run L0–L4 (验收 L2); this review did not re-run build or emit `dist/**`. See N4. |
| 10 | Acceptance status / no closure | pass | All notes and messages state no task completion, L5/L6 outstanding, T-0024 closure still void per D-222; this verdict writes only itself. |
| 11 | No false "implemented/verified" claim | pass | No binding or approval written, no `verification` promotion, no approval writer or execution gate; open Q20–Q23 untouched. |

## 2. Non-blocking assessments

| Item | Assessment | Why acceptable / what to watch |
|---|---|---|
| N1 `escalation` not read | Accept — fail-closed | Resolver gates on `riskLevel=high && autoAuthorize!==true`; current high-risk children set both fields, and omission only requires more approval. Confirm semantics in the approval-flow task (carried REV-T-0029 N3). |
| N2 open parameters | Accept | Q22 restart persistence honestly unpromised (no storage API), Q20/Q21/Q23 remain OPEN; nothing pre-answered as implemented. |
| N3 role-template fallback | Accept — documented deferral | tools.json still declares fallback + `source=role-template`, but M1 evidence :47 intentionally omits it to avoid a fake "bound" impression; UI sets `bindingSource='agent'` only on present/explicit-none. Do not advertise source transparency as rendered. |
| N4 gates self-reported | Accept with Lead re-run | L0/L1/L4/check PASS is executor evidence; 验收 L2 requires Lead to run and attach output. |
| N5 coverage migration | Accept with disclosure | 13 t0024 cases retargeted/retired with an explicit ledger; four literal strings not verbatim ported — verify on real GUI at L5/L6. |
| N6 gate sequencing | Accept | Sibling reviews and 验收 L0–L6 separate; approval ≠ acceptance; no closure. |
| N7 comment-only lineage fix | Accept | One line, 203→203 lines, no export/value/behaviour change; history in evidence/ADR is L13-allowed. |

## 3. 验收 L6 residuals (visual / spec ambiguities for user point-check)

These are not design blockers: all are explicitly left open by D-229/D-234/D-236 or are only source/test-verified. An agent cannot substitute for 验收 L6.

| # | Residual | Spec basis / observed implementation | What L6 must confirm |
|---|---|---|---|
| L6-1 | Count-label visual treatment | R18/D-234 fix the *semantics* but leave 文案/字号 to L6; implementation renders `Tools.3.4`, `Tools.0.0`, `Tools.unknown · <reason>` and `工具读取失败` in `.content-note`. | Whether the label's wording, separator and visual weight distinguish numbers from `unknown`/`failed` at a glance, and whether literal `Tools.0.0` reads correctly to the user. |
| L6-2 | Right column emptiness and fine-only grouping | `uiModel.layout.rightInitial = empty` + `.agent-tools-right:empty { display: none }`; a fine-only binding is parked under its parent group (V3 default, L6-reviewable) so clicking `chorus.task` for a `task.create`-only binding shows just that one leaf, not all `expandsTo` children. | Whether the user expects a visible empty pane before selection and whether a display group should show its full child set or only the bound fine items. |
| L6-3 | Popover five-state vocabulary vs capability | `minimized`/`resizable` are Chorus design extensions (no Covenant equivalent); `resizable` is an always-on capability flag, not a toggled state; hover 120 ms, pin/minimize toggles, viewport clamping and cross-navigation persistence are verified only in source and node-environment assertions. | Real-GUI hover→pinned/minimized behaviour, resize/minimize visuals, delay feel and placement; whether "resizable as capability" satisfies the declared state vocabulary; future content types/trigger points remain OPEN (current triggers only from tool items). |
| L6-4 | Real-data reachability | Authoritative store `agents={}` ⇒ every real agent resolves `unknown + BINDING_ABSENT`; present / explicit-none / fine-item popover paths cannot paint without seeding a binding (an authoritative write, out of scope and R1). | User must decide whether to seed a point-check fixture under a gated task; until then L6 can only confirm the honest `unknown` view, not the populated hierarchy. |
| L6-5 | Honest-copy presentation | Loading placeholder uses `data-tools-state="failed"` with `工具读取中…`; failed label `工具读取失败`; UNKNOWN reason appears both in the header (`Tools.unknown · …`) and the right column. | That the copy reads clearly, loading/failure/unknown are visually separable, and the duplicated reason string is not confusing. |
| L6-6 | Source transparency not rendered | tools.json `sourceTransparency` declares `agent` vs `role-template` marking; N3 documents its intentional deferral and the UI never renders a source badge. | Whether the absence of a source badge is acceptable while templates are non-authoritative/unimplemented, or whether L6 requires an explicit "from agent" marker when bindings are later seeded. |

## 4. Design blockers

None. All eleven checks pass at the markup / state-semantics / source level, and the D-237/L13 no-compat requirement is satisfied by both the outright legacy deletion and the current-state comment rewrite. N1–N7 are hygiene, deferral and gating items; §3 residuals are 验收 L6 obligations, not defects.

## 5. Notes for Lead (before/at closure)

- **N1** — In the approval-flow task, decide whether a missing `autoAuthorize` means "requires approval" or read `escalation` explicitly; current fail-closed behaviour is acceptable.
- **N2/N3** — Keep Q20–Q23 open; do not present role-template fallback or source badges as implemented features.
- **N4** — Re-run 验收 L0/L1/L4 and `pnpm check` personally and attach output; collect the visual-designer and dev-reviewer verdicts.
- **N5** — At L5/L6, point-check the four literal strings disclosed as not verbatim ported in e07838b §9.
- **§3** — Carry L6-1…L6-6 into the user point-check; seed a gated fixture only if the user wants the populated states reviewed. Keep T-0024's voided closure and do not reuse it.
- **No closure** — This verdict does not mark T-0031 / T-0032 / T-0033 complete; Lead closes only after all required reviews, gates and 验收 L0–L6.

## 6. Boundary of this verdict

Per `docs/conventions/review-protocol.md` and AGENTS.md, this approves **design / information-architecture / state-semantics compliance only** and does not replace 验收 L0–L6 — especially 验收 L5 (real DSH GUI) and 验收 L6 (user point-check, §3). No tool is proven callable or rendered, no binding is proven approved, no `verification` is promoted to `runtime-verified`, and the approval/write lifecycle remains a declared design rather than implemented behaviour. **T-0031, T-0032 and T-0033 were not marked complete by this review.**
