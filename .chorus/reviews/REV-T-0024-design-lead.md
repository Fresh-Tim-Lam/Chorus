---
reviewer: "design-lead"
task: "T-0024"
review_task: "D-217 + D-218 design/information-architecture compliance only: tools first and protocol architecture later; tools rendered as a list in the Overview panel only; honest unknown when no authoritative source exists; [] strictly distinct from unknown; no fabricated tools or protocols; click on a real tool opens a read-only floating detail window; no new tab/API/protocol architecture; D-204..D-220 preserved; line budgets JS 267 unchanged, shell.css 1995<=1998, new module 133<=300. G3 soft-limit WARN and collapse-threshold deferral assessed as non-blocking."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
  blockers: []
non_blocking_notes:
  - "N1 — G3 content-directory soft-limit WARN: pnpm check exits 0 with 24 registered debt WARNs (G3:7 G6:4 G7:1), including `src/desktop/renderer/shell/content 直接源码 9 > 软上限 6` caused by adding agent-tools.js as a 9th JS file. Soft limit, not hard; non-blocking for D-217/D-218 as written."
  - "N2 — Collapse-threshold deferral (D-218 / ADR-0027 Q3): N0 and default expanded/collapsed state deliberately left to visual design + L6; ADR's N0=8 is a historical candidate, not a ruling. Implementation renders every tool expanded with no fold control. Accept the deferral; validate at 验收 L6 once Q1 lands and a realistic tool count paints. Not a blocker for the current unknown-only build."
  - "N3 — Q1 authoritative tools source still open: no type/registry/tools field/api endpoint exists, so every agent resolves to UNKNOWN (`未声明（unknown）`). Do not claim 'displays all tools' until a source is decided; the tools detail window is unreachable today. Non-blocking but the main residual value limitation."
  - "N4 — GUI-less verification: findings come from the read-only diff, exported markup, source text and CSS rules; 18 focused + 997 full unit tests are static consistency pins, not DOM/runtime proofs. 验收 L5 (real DSH GUI) and L6 (user point-check) remain mandatory and decide the interaction behavior."
  - "N5 — Design-gate sequencing: this verdict closes only the design-lead half. visual-designer is already on file (approve); dev-reviewer gate and 验收 L0–L6 remain outstanding. Reviewer approval is not task acceptance."
  - "N6 — ADR wording vs live DOM: ADR-0027 §3 places tools before `.detail-edges`, but the current overview panel has no edges section (D-216 hidden); the implementation places the section after `.detail-fields` and before the session panel, exactly as the evidence states. Accurate to live DOM, not a deviation."
  - "N7 — Build gate not re-run by this reviewer: typecheck, full test and check were re-run locally; `pnpm build` emits generated `dist/**` (gitignored) and was left to the evidence's implementer report (PASS, exit 0) to honor the 'modify nothing' boundary. No generated contract was hand-edited in the diff."
reasons:
  - "Tools-first scope honored: the section renders only declared call-capable tools, never protocols, protocol types, team-architecture graphs, communication topology, invocation process or in/out parameters. No protocol/minimal-architecture content appears anywhere in the diff, not even as placeholder, hidden panel or comment fake data — P2 stays in its own future ADR (ADR-0027 §边界 / §分阶段后续). The user's '有点乱' constraint is respected by one header line in every non-present state."
  - "Overview-only placement: `${agentToolsMarkup(node.tools)}` is inserted once, inside `<div data-agent-detail-panel=\"overview\">`, immediately after `.detail-fields` and before `${sessionMarkup(isLead)}`. `setDetail()` still gates every `[data-agent-detail-panel]` via `hidden`, so tools cannot surface in the Session or Files tabs; no fourth tab is added (DETAIL_TABS unchanged) and there is no cross-tab duplicate."
  - "Honest four-state model (D-217): `resolveToolsView()` maps undefined/null/non-array to UNKNOWN `未声明（unknown）`, `[]` to EXPLICIT_NONE `未声明可调用 tools`, non-empty to PRESENT `Tools · N`, and loading/failed to FAILED `读取中…` / `读取失败，稍后重试；不伪造工具。`. States are mutually exclusive with a stable `data-tools-state` hook; a test asserts `new Set(states).size === 4` and `unknown !== none`. With no source today the default is UNKNOWN — never an empty list, never a fabricated chip."
  - "[] distinct from unknown: the two '未声明…' strings differ textually and by state attribute; explicit-none renders no `data-tool-id`/`agent-tool-item`, and the test asserts `not.toContain('unknown')` on the [] branch while the unknown branch asserts `not.toContain('未声明可调用 tools')`. failure is independently negative-controlled against silent downgrade to empty/unknown."
  - "No fabrication: `normalizeTool()` only copies real `id`/`name`/`description`/`source`/`evidenceRef` from the declared entry; a missing name degrades to the stable id (never an invented alias), `source` is only 'declared'|'registry' and never inferred from events, and absent detail fields uniformly render `未记录`. All label/value/id text is `escapeHtml`-ed; tests reject thinking/plan/mcp:/absolute-path tokens and injected `<script>`/`<img>` markup."
  - "Click opens read-only detail (D-218): `mountToolDetail()` ports a `position:fixed` `[role=dialog][aria-label=\"工具详情\"]` window to `document.body`, populated only by `toolDetailFields()`'s five evidence-only fields; it has no button/input/textarea/contenteditable/inline handler/invoke-or-dispatch control, and CSS `pointer-events:none` keeps it non-interactive. Only PRESENT-state tool buttons carry `data-tool-id`; the three non-present states emit no clickable fake item. Placement is viewport-clamped, Escape/outside-click/resize/scroll all hide, and `destroy()` calls `stopToolDetail?.()` after detaching every listener and removing the portal."
  - "No new tab/API/protocol architecture: agent-tools.js imports only `escapeHtml`; it contains no `fetch(`, `api.`, `/api/tools`, `CustomEvent`, `MCP` or `mcp:` (pinned by test). No data source is wired, no backend contract is introduced, and the tools type is defined in the new module rather than the generated contracts directory (T-0019's invalidation respected)."
  - "D-204..D-220 preserved: the diff is surgical — one appended import, one markup insertion, one mount call, one destroy call, plus 9 new CSS rules after two declaration-identical `.detail-fields` rules collapsed to single lines. `setDetail()`'s `[hidden]` gating, session-only history bar/result band, natural reply flow with no inner result scroll, hidden placeholder edges, portaled history dropdown and hover detail re-export are untouched. All 17 decision IDs D-204..D-220 remain registered in `todo/decisions.md`, and tests pin the no-`detail-edges`/session-only/no-inner-scroll/no-fourth-tab invariants."
  - "Line budgets verified against git objects (not self-report): agent-tools.js 133 (<=300); agent-detail-content.js 267 at both 1fd02d8 and HEAD (unchanged); shell.css 1998 -> 1995 (<=1998, net -3); test 218 (<=400). The two collapsed CSS rules are declaration-identical to the originals."
  - "Gates re-run locally where non-mutating: focused `vitest run tests/unit/t0024-agent-tools-display.test.ts` 18/18 pass; full `pnpm test` 149 files / 997 tests pass (exit 0); `pnpm typecheck` exit 0; `pnpm check` exit 0 with the 24-WARN debt summary above. These confirm the evidence's gate table; they do not replace 验收 L5/L6."
  - "Integrity/scope: reviewed range `1fd02d8..HEAD` contains exactly two commits — product `e243c75` and evidence-only `1fe178e` — and six files (two evidence, one new module, one surgical content edit, one CSS edit, one new test). This review modified no product code, CSS, test, evidence, design doc, task status or other agent's review; this verdict file is the only write."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0024-agent-tools-display.md (four-state table :13-23, fields :25-38, boundaries :40-44, gates/residuals :46-64)"
  - "docs/design/0027-agent-tools-display.md (D-217/D-218 landing :10-42, boundaries :59-67, four states :82-93, placement :95-106, rejected alternatives :116-125, deferral :158-168, acceptance :171-183)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/d215-d218-rulings-applied.md (:13-18, :20-24)"
  - "todo/decisions.md (D-204..D-220, esp. D-217/D-218 :211-212)"
  - "src/desktop/renderer/shell/content/agent-tools.js (:16-22, :28-38, :48-65, :68-80, :83-133)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js (:216-224, :227-241, :262-267)"
  - "src/desktop/renderer/shell/shell.css (:940-956)"
  - "tests/unit/t0024-agent-tools-display.test.ts (:22-87, :89-115, :117-177, :179-218)"
  - "git diff 1fd02d8..HEAD (read-only)"
  - ".chorus/reviews/REV-T-0024-visual-designer.md (sibling design-gate half; house format)"
  - "docs/conventions/review-protocol.md (:38-45, :46-68, :82)"
---

# REV-T-0024 — design-lead verdict (design/information-architecture compliance only)

> Scope: read-only review of the T-0024 evidence annotation, ADR-0027 (`docs/design/0027-agent-tools-display.md`), the D-217/D-218 rulings in `todo/decisions.md`, and the diff `1fd02d8..HEAD` (plus current source and the focused test for context). **Nothing was modified** — no product JS, CSS, test, evidence, design doc, task status or other agent's review; only this verdict file was written.
> Verdict: **approve** for design compliance. Zero design blockers. Non-blocking notes N1–N7; **N3 (Q1 source unresolved), N4 (real GUI / user point-check) and N5 (remaining reviewer + 验收 L5/L6 gates) are the outstanding items.** This verdict does **not** mark T-0024 complete, close the annotation, or substitute for 验收 L0–L6.

## 1. Requested checks — all pass

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Tools in Overview only | pass | One `${agentToolsMarkup(node.tools)}` insertion inside `[data-agent-detail-panel=overview]`, after `.detail-fields` and before the session panel; `setDetail()` hides all non-active panels; DETAIL_TABS unchanged; test `:159-164` pins single placement. |
| 2 | Honest unknown when no source exists | pass | No type/registry/tools field/api endpoint; `resolveToolsView()` maps undefined/null/non-array → `未声明（unknown）` with zero tools; default path today is UNKNOWN, pinned by tests `:48-61`. |
| 3 | `[]` distinct from unknown | pass | `[]` → EXPLICIT_NONE `未声明可调用 tools`, `data-tools-state="explicit-none"`, no `data-tool-id`; unknown → `未声明（unknown）`; four states mutually exclusive with negative controls (tests `:36-46, :77-86`). |
| 4 | No fabricated tools/protocols | pass | `normalizeTool()` copies only real fields, missing name degrades to id, `source` restricted to declared/registry, absent details → `未记录`; all text escaped; no protocol/architecture content anywhere in diff; tests `:89-115`. |
| 5 | Click opens read-only detail | pass | Portaled `position:fixed` `[role=dialog]`, five evidence-only fields, no controls, `pointer-events:none`, viewport-clamped, full hide/teardown; only real PRESENT buttons carry `data-tool-id` (tests `:117-177`). |
| 6 | No new tab/API/protocol architecture | pass | No `fetch(`/`api.`/`/api/tools`/`CustomEvent`/`MCP`/`mcp:` in module (test `:195-201`); type defined in new module, not generated contracts; P2 remains a future ADR. |
| 7 | D-204..D-220 preserved | pass | Surgical diff leaves `[hidden]` gating, history bar, result band, composer, hidden edges and hover detail untouched; all 17 IDs present in `todo/decisions.md`; tests `:179-201` pin invariants. |
| 8 | Line budgets | pass | `agent-tools.js` 133 (≤300); `agent-detail-content.js` 267→267 (unchanged); `shell.css` 1998→1995 (≤1998); test 218 (≤400) — measured from git objects, not self-report. |
| 9 | G3 soft-limit + collapse deferral | non-blocking | `pnpm check` exit 0 with the G3 `content 9 > 软上限 6` WARN; D-218/ADR Q3 deferral honored with no fold control (see §2). |

## 2. Non-blocking assessments

| Item | Assessment | Why acceptable / what to watch |
|---|---|---|
| G3 soft-limit WARN (content 9 > 6) | Accept | `pnpm check` still exits 0; the WARN is registered debt (24 total), not a hard-cap failure. One new module caused it. Do not add a 10th JS file here without a split. |
| Collapse threshold N0 / default state | Accept, defer to L6 | D-218 and ADR Q3 explicitly leave this to visual + user point-check; `N0=8` is historical, not a ruling. Unverifiable now since Q1 is open and no real list paints. |
| Q1 authoritative source open | Accept with limitation | Everything is UNKNOWN today; the feature is scaffolding, not a populated view. Do not advertise "all tools displayed" until a source is decided (N3). |
| GUI-less verification | Accept with gate | Source-string tests and static CSS are consistency guards, not runtime proof; L5/L6 decide click behavior, placement and readability (N4). |
| ADR "before `.detail-edges`" wording | Accept | D-216 hid edges, so no edges section exists; placement after `.detail-fields` and before the session panel matches the live DOM and evidence (N6). |

None of these contradicts D-217/D-218 as written; they are hygiene, deferral and gating items, not structural defects.

## 3. Design blockers

None. All nine requested checks pass at the markup / CSS / source / line-count level.

## 4. Non-blocking notes (Lead to action before/at closure)

- **N1 — G3 soft-limit WARN.** Content directory is at 9 JS files (soft 6); registered, exit 0. Split before any further same-directory module.
- **N2 — Collapse-threshold deferral.** Keep the no-fold behavior for this change; at 验收 L6 (after Q1) point-check with a realistic 8–15 tool list and confirm the default state does not reintroduce "有点乱".
- **N3 — Q1 unresolved.** All agents show `未声明（unknown）`; no real tool, detail window or count can be validated yet. A source decision is the precondition for any "displays all tools" claim.
- **N4 — GUI-less verification.** Confirm on a real DSH page: unknown/none/failed each one line with no fake chips; click opens and Escape/outside/resize/scroll/destroy hides; viewport placement; `未记录` fields. 验收 L5 and L6 remain mandatory.
- **N5 — Gate sequencing.** visual-designer approval is on file; dev-reviewer gate and 验收 L0–L6 are still outstanding. Approval is not acceptance.
- **N6 — ADR wording.** Confirm the placement interpretation (no edges section post-D-216) is acceptable when the ADR is next revised; no code change needed now.
- **N7 — Build gate.** Not re-run here to honor "modify nothing" (emits gitignored `dist/**`); rely on the evidence's PASS report and confirm no generated contract was hand-edited (diff shows none).

## 5. Boundary of this verdict

Per `docs/conventions/review-protocol.md`, this approves **design compliance only** and does not replace 验收 L0–L6 — especially 验收 L5 (real DSH GUI interaction) and 验收 L6 (user point-check, including N2's threshold decision). Tools-first / protocol-architecture-later is preserved and P2 stays in its own future ADR. **T-0024 was not marked complete by this review; the annotation stays open until Lead closes it after all three reviews and L5/L6.**
