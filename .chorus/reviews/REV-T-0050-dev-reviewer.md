---
reviewer: "dev-reviewer"
task: "T-0050 / D-250 — narrow recheck of commit d72ecb80 (docs(design): ADR-0031 §18 append-only SUPERSEDES + D-250 evidence append), ADR-0031 (docs/design/0031-popover-multiwindow.md), evidence multiwindow-adr-request-changes-d250.md, against prior REV-T-0048-dev-reviewer.md M1–M6/R1–R5 and REV-T-0048-design-lead.md N1–N5; read-only, this verdict file is the sole write"
review_task: "Verify every prior blocker is actually resolved in the current AUTHORITATIVE ADR text (§18, which SUPERSEDES §1–§17): M1 API-only forceNew/replaceId + executable L5 seam/step; M2 ownerId threaded into open/scheduleHoverClose + stop() closeByOwner; M3 explicit test migration table preserving coverage/non-vacuity; M4 visible ordinal + unique titleId/aria-labelledby + no hardcoded cvn-title; M5 cascade fixed at both function (%10) and call site (windowOrdinal / smallest-free-slot 1..10) with tests; M6 single portal-level aria-live, no per-window spans; named-module allocation <=300 + controller <=180 net decrease + shell.css no growth; N1 conditional 10-persistent bound + explicit 10-click test; N2–N5 resolved; L5/L6 honest; commit append-only with no product code."
risk: R1
verdict: approve   # narrow recheck: all prior blockers resolved in authoritative ADR §18; design-rework dispatch-readiness only — NOT 验收 L0-L6, NOT implementation authorization, NOT T-0048/D-247/D-250 closure
checklist:
  acceptance: pass    # 11/11 recheck items confirmed resolved in §18 text; remaining items are honest boundary carve-outs (L5 Lead-run, L6 user, dev-reviewer N3 L5-observation, design-lead N6/N7 governance), not unresolved blockers
  evidence: pass      # commit d72ecb80 independently measured (201+/0-, 2 files); §18 SUPERSEDES loci and source baselines re-verified against live source (controller 295, geometry 140, state 60, markup 41, agent-tools-ui 167, shell.css 1991, content direct .js 10, tools 13)
  scope: pass         # commit touches only docs/design/0031 + evidence/.../d250; this review writes only this verdict file; no product code changed
  gate: unclear       # not run / not claimed: design-only rework; L0/L1/L4/pnpm check and L5 were not run here and are not substituted by this verdict
  regression: unclear # real 10-window concurrency, hover trajectories, drag p95, focus and L6 usability remain for a future implementation's 验收 L5/L6
reasons:
  - "Commit d72ecb80 is exactly the authorized rework shape: `git show --stat` = 2 files, 201 insertions, 0 deletions (pure append), no src/CSS/test/board/decisions/index/prior-evidence; both files carry the L10 Decision:/Why: trace. ADR §18 is appended (line count 269→403, +134) and evidence gains one section (+67); §1–§17 and the earlier evidence verbatim are preserved as history."
  - "M1: §18.1-M1 (:279-287) fixes API-only scope with the exact open({toolId,tool,trigger,intent,ownerId,forceNew?,replaceId?}) signature, installs ONE read-only test seam window.__CHORUS_POPOVER__ = () => controller (chorusTest=1 only, zero business logic, no second manager), and rewrites the §13.2 L5 step into two concrete CDP Runtime.evaluate calls (forceNew then replaceId) with non-vacuous assertions (size N→N+1, both #1/#2 present; replace removes #1, size unchanged, live text '已替换'; unknown replaceId → {ok:false,reason:'no-such-id'} with size/DOM unchanged). §18.4 (:379) restates the executable bridge in L5. Resolved."
  - "M2: §18.1-M2 (:289-297) generates a process-monotonic ownerId per mount, threads it into agent-tools-ui.js:144 (click open), :150 (hover open), :153 (scheduleHoverClose(ownerId)), changes stop() (:160-166) from popover.hide() to closeByOwner(ownerId) after listener unregister, demotes hide() to manager-internal with a negative 'no global hide()' assertion, deletes the show(tool,trigger,boolean) compat signature (L13), and budgets 167→<=300. §18.3-6 and §18.4 add owner/dual-mount tests. Resolved."
  - "M3: §18.1-M3 (:299-312) supplies a per-file migration table for t0034/t0040/t0041/t0044/t0045 with current line numbers, required rewrites, preserved behavioral coverage and non-vacuity columns; mandates same-commit rewrite, landing assertions on the new owning modules, REV-T-0044/45 non-vacuity, L13 singleton-field negative assertions, and ≤400-line split rule. §18.3-8 restates it. Resolved."
  - "M4: §18.1-M4 (:314-322) adds titleId/windowOrdinal/createSeq to the record, fixes visible title = shown(tool.name)+' #'+ordinal for EVERY window, titleId = 'cvn-title-'+slug(windowId)+'-'+createSeq with root aria-labelledby pointing to that record's own title node, forbids hardcoded id/aria-labelledby='cvn-title', and requires 10 unique titleIds with per-window self-match. §18.3-4 adds a11y tests. Resolved."
  - "M5: §18.1-M5 (:324-332) fixes BOTH the function (geometry cascadeOffset mod 10 → 1..10 = 0,18,...,162) and the call site (controller.js:280 occupied.size≤3 → record.windowOrdinal via ids.js smallest-free-slot 1..10, lifecycle-invariant), discards the old 'persistent count + 1', confines occupied to color with a negative assertion, and requires cascadeOffset(1..10), openPosition 10 distinct coords, and 10 windows/10 slots. §18.3-3 restates. Resolved."
  - "M6: §18.1-M6 (:334-341) creates exactly one portal-level .cvn-live node, deletes markup.js:39 per-window span (popoverMarkup emits no aria-live/cvn-live), routes every announcement through manager.announce() with a negative per-window-querySelector assertion, and asserts portal live count=1 / per-window=0. §18.3-5 restates. Resolved."
  - "Budgets: §18.2 (:343-362) names ids.js/registry.js/window-node.js/interactions.js/manager.js each ≤300 with single responsibility, allocates ~250 lines mainly to window-node.js(≈150)+interactions.js(≈110), sets controller.js 295→≤180 (net ≥115 under L12 ratchet), markup.js/agent-tools-ui.js ≤300, shell.css 1991 no growth, content/ direct .js 10/10, no G3 debt/re-baseline, README G2 update deferred to implementation, plus negative assertions. Resolved."
  - "N1: §18.5 (:391) SUPERSEDES §5.1 to the conditional 'iff a unique transient preview exists, persistent ≤9; 10 explicit clicks yield 10 persistent windows', fixed by §18.3-2 (:367). N2 closed by M4 (:392). N3 (:393) redefines activeId as topmost/last-activated (Esc/outside-click target), focus follows native click + per-record returnFocus. N4 (:394) restores minimized target to `previous` on dedup-activate (state.js:45-48 verified to store previous). N5 (:395) closed by §18.4 (:381) listing all four D-243 metrics verbatim incl. position deviation ≤1 frame. All resolved; OQ-2收口 API-only (:390)."
  - "L5/L6 honesty: §18 preamble (:273) and §18.4/§18.5/§18.6 explicitly say design-only, no implementation, no T-0048/D-247/D-250 closure, L0–L6 not substituted; L5 is Lead-run real Electron (mock≠real, bridge executable, D-243 four metrics, gates Lead-pasted); L6 is user point-check, Agent must not substitute; dev-reviewer N3 retained as an L5 boundary observation (:396), not silently dropped."
evidence_refs:
  - "git show --stat --format=fuller d72ecb80; git show --name-status --format='%H%n%s%n%b' d72ecb80 (M docs/design/0031-popover-multiwindow.md, M evidence/.../multiwindow-adr-request-changes-d250.md; 2 files, 201 insertions, 0 deletions; Decision:/Why: present)"
  - "docs/design/0031-popover-multiwindow.md §18 :271-403 (preamble :273-275; 18.1 M1 :279-287 / M2 :289-297 / M3 :299-312 / M4 :314-322 / M5 :324-332 / M6 :334-341; 18.2 budget :343-362; 18.3 tests :364-374; 18.4 L5/L6 :376-386; 18.5 OQ/N1-N5 :388-396; 18.6 L10 :398-403); §1-§17 :1-269 preserved as history"
  - "evidence/AGENT-UI-ANNOTATIONS-001/multiwindow-adr-request-changes-d250.md :61-126 (D-250 返工落地 append + 逐条闭合 tables + boundary/L10)"
  - ".chorus/reviews/REV-T-0048-dev-reviewer.md (verdict=request-changes, M1–M6 :62-69, R1–R5 :71-77, L5/L6 §5); .chorus/reviews/REV-T-0048-design-lead.md (approve, N1–N5 :21-26 / :78-82)"
  - "Live source re-check (d72ecb80 working tree, unchanged product code): controller.js :22-29 singleton fields, :37 announce, :73 activate, :271 show(tool,trigger,transient), :280 openPosition(...,occupied.size) [=295 lines]; geometry.js :16-19 PALETTE(3), :121-123 cascadeOffset %8, :126 openPosition [=140]; state.js :45-48 minimize stores previous [=60]; markup.js :25/27/32/39 hardcoded cvn-title + per-window span [=41]; agent-tools-ui.js :99-105 app singleton, :144/:150/:153/:165 [=167]; shell.css =1991; content/ direct .js =10; team/tools.json =13 tools"
  - "docs/conventions/review-protocol.md §4-§6 (checklist/verdict/quorum); AGENTS.md §0.5 L2/L10/L12/L13, §4 验收 L0-L6"
notes:
  - "Narrow recheck only: this verdict confirms blocker RESOLUTION in authoritative ADR text; it does not re-approve architecture (that stands from REV-T-0048) and does not validate runtime behavior."
  - "Non-blocking carry-forward for the implementation task: (a) §18.1-M1 does not enumerate the exact facade members the CDP harness reads (e.g. a read-only registry.size / ids / live-text view) — the seam must expose these for the stated assertions; (b) design-lead N6/N7 remain Lead-owned governance/gate items (T-0048 board self-completion ≠ acceptance; Lead runs L0/L1/L4/pnpm check and organizes L5/L6); (c) dev-reviewer N3 (post-drag DOM ordering if another window is activated mid-drag) is explicitly retained as an L5 boundary observation per §18.5, not a new rule."
  - "No gate was run and no task was marked complete. Review pass ≠ acceptance; 验收 L5 (Lead real session + bridge + D-243) and L6 (user point-check) remain outstanding. Nothing was modified except this verdict file."
---

# REV-T-0050 — dev-reviewer verdict (narrow blocker-resolution recheck)

> Scope: read-only recheck of commit `d72ecb80`, ADR-0031 §18, evidence `multiwindow-adr-request-changes-d250.md`, against prior REV-T-0048-dev-reviewer M1–M6/R1–R5 and REV-T-0048-design-lead N1–N5. **Nothing was modified except this verdict file.**
> Verdict: **approve** — every prior blocker is resolved in the current authoritative ADR text (§18 append-only SUPERSEDES over §1–§17). This approves **design-rework dispatch-readiness only**. It is **not** 验收 L0–L6, **not** implementation authorization, and does **not** close T-0048 / D-247 / D-250. No task was marked complete.

## 1. Commit identity, append-only, no product code

| Check | Result | Evidence |
|---|---|---|
| Commit shape | pass | `d72ecb80` = 2 files, **201 insertions / 0 deletions** (pure append), `Decision:`/`Why:` present (L10) |
| Files touched | pass | `M docs/design/0031-popover-multiwindow.md` (+134), `M evidence/.../multiwindow-adr-request-changes-d250.md` (+67) — no `src/`, CSS, tests, board, decisions, dispatch-log, index or prior evidence |
| ADR append-only | pass | §1–§17 (`:1-269`) preserved verbatim as history; §18 (`:271-403`) appended with explicit SUPERSEDES/authority rule at `:273` |
| Evidence append-only | pass | `:61-126` appended; prior 必修 M1–M6 / N1–N5 / 行数风险 / 边界 text unchanged; `:65` states this |
| No product code | pass | working-tree product files unchanged; verified against live source below |

## 2. M1–M6 resolution in authoritative §18

| # | Prior blocker | §18 locus | Resolution in text | Verdict |
|---|---|---|---|---|
| M1 | forceNew/replaceId no caller; L5 step unexecutable | §18.1-M1 `:279-287`; §18.4 `:379` | API-only + fixed `open({...})` signature; one read-only seam `window.__CHORUS_POPOVER__ = () => controller` (chorusTest=1, zero logic, no 2nd manager); two concrete CDP `Runtime.evaluate` calls; non-vacuous result/size/id/live assertions incl. `no-such-id` | resolved |
| M2 | ownerId not threaded; stop() calls hide() | §18.1-M2 `:289-297`; §18.3-6 `:371`; §18.4 `:379` | per-mount monotonic ownerId; threads `:144/:150/:153` into open/open/scheduleHoverClose; stop() → closeByOwner(ownerId); hide() demoted + no-global-hide negative assertion; show(tool,trigger,bool) deleted (L13) | resolved |
| M3 | singleton tests unscoped | §18.1-M3 `:299-312`; §18.3-8 `:373` | per-file table t0034/t0040/t0041/t0044/t0045 (lines / rewrites / preserved coverage / non-vacuity); same-commit rewrite, assertions land on new modules, REV-T-0044/45 standard, L13 negative assertions, ≤400 split | resolved |
| M4 | per-window title/id/a11y unspecified | §18.1-M4 `:314-322`; §18.3-4 `:369` | record gains titleId/windowOrdinal/createSeq; visible `tool.name + ' #' + ordinal` every window; `titleId=cvn-title-'+slug(windowId)+'-'+createSeq`; root aria-labelledby=self title node; forbid hardcoded cvn-title; 10 unique ids | resolved |
| M5 | cascade only function, call site unfixed | §18.1-M5 `:324-332`; §18.3-3 `:368` | function mod 10 (1..10→0..162) **and** call site `occupied.size`→`record.windowOrdinal` (ids.js smallest-free-slot 1..10, lifecycle-invariant); drop 'count+1'; occupied color-only + negative assertion; test 1..10 | resolved |
| M6 | manager aria-live under-specified | §18.1-M6 `:334-341`; §18.3-5 `:370` | exactly one portal-level live node; delete markup.js:39 per-window span; announce only on manager + negative per-window selector; portal=1 / per-window=0; zero CSS growth | resolved |

## 3. Budget / allocation, N1–N5, L5/L6 honesty

- **Budgets (§18.2 :343-362)** — pass: ids.js/registry.js/window-node.js/interactions.js/manager.js all ≤300 and single-responsibility; ~250 lines mainly to window-node.js(≈150)+interactions.js(≈110); controller.js 295→≤180 (net ≥115, L12 ratchet); shell.css 1991 (0 growth); content/ direct .js 10/10; README G2 update deferred to implementation task (ADR unchanged). Negative assertions: controller<295, shell.css≤1991, content .js=10.
- **N1 (§18.5 :391; §18.3-2 :367)** — pass: §5.1 rephrased to the conditional bound and an explicit 10-click→10-persistent test case exists.
- **N2 (:392)** — pass: closed by M4 visible per-window ordinal + unique titleId.
- **N3 (:393)** — pass: activeId defined as topmost/last-activated (Esc/outside-click target); keyboard focus follows native click + per-record returnFocus; pointerdown only raises.
- **N4 (:394)** — pass: dedup-activate of minimized target restores `previous` (state.js:45-48 verified to store `previous`) before raise/refresh/focus; §18.3-2 test case added.
- **N5 (:395; §18.4 :381)** — pass: all four D-243 L5 metrics listed verbatim, including "位置偏差 ≤1 帧".
- **L5/L6 honesty (:273, :376-386, :388-396, :398-403)** — pass: design-only; L5 Lead-run real Electron (mock≠real, bridge executable, D-243 metrics, gates Lead-pasted); L6 user point-check, Agent must not substitute; OQ-2收口 API-only; OQ-1/4/7 honestly retained; dev-reviewer N3 retained as L5 boundary observation (not silently dropped); no T-0048/D-247/D-250 closure.

## 4. Independent source-baseline re-verification (d72ecb80 working tree)

`controller.js` 295 (singleton fields :22-29, announce :37, show :271, openPosition(...,occupied.size) :280); `geometry.js` 140 (PALETTE 3 :16-19, cascadeOffset %8 :121-123); `state.js` 60 (minimize stores `previous` :45-48); `markup.js` 41 (hardcoded `cvn-title` :25/27/32, per-window live span :39); `agent-tools-ui.js` 167 (app singleton :99-105, show callers :144/:150/:153, stop() hide :165); `shell.css` 1991; content/ direct `.js` = 10; `team/tools.json` = 13 tools. All §18 baselines and prior-review facts hold; the rework changes no product code.

## 5. Non-blocking carry-forward (not blockers)

1. §18.1-M1 names the seam but does not enumerate which read-only members the CDP harness reads (e.g. a `registry.size` / ids / live-text view); the implementation seam must expose these for the stated assertions to be executable.
2. design-lead N6/N7 remain Lead-owned: T-0048's board self-completion ≠ acceptance; Lead runs L0/L1/L4 + `pnpm check` and organizes L5/L6. §18 restates the boundary but does not (and should not) close these.
3. dev-reviewer N3 (post-drag DOM ordering if another window is activated mid-drag) is retained as an L5 boundary observation per §18.5.

## 6. Boundary

This R1 narrow recheck confirms the authoritative ADR text (§18) resolves all prior blockers and that the commit is append-only with no product code. It re-approves **design-rework dispatch-readiness only**; it does not run or accept 验收 L0–L6, does not validate real multi-window behavior, does not authorize implementation, and does not close T-0048 / D-247 / D-250. **No task was marked complete; nothing was modified except this verdict file.**
