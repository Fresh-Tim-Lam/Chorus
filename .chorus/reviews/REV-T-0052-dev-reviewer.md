# REV-T-0052 — dev-reviewer verdict

```yaml
reviewer: "dev-reviewer"
task: "T-0052 / D-247 / D-250"
commit: "50864a6058bd2646462825fa6ff0ee69ff31fcbd"
also_reviewed:
  - "46a32c1 (evidence(qa): correct T-0052 gate warning count; HEAD)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0052-multiwindow-implementation.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0052-gate-warn-correction.md"
  - "docs/design/0031-popover-multiwindow.md §18 (ADR-0031)"
  - "todo/decisions.md D-247 / D-250"
  - ".chorus/reviews/REV-T-0050-dev-reviewer.md, REV-T-0051-dev-reviewer.md, REV-T-0053-dev-reviewer.md"
risk: R1
verdict: request-changes
checklist:
  1_keyed_registry_windowid_capacity10: pass
  2_full_cap_ladder_no_silent_close_pinned: fail   # N1: dedup-restore of a minimized window updates state only, never re-renders DOM
  3_apionly_forceNew_replaceId_seam_snapshot: pass
  4_ownerId_threading_closeByOwner: pass
  5_per_window_ordinal_titleid_arialabelledby: pass
  6_cascade_mod10_callsite_smallestfreeslot_coloronly: pass
  7_single_portal_level_aria_live: pass
  8_per_window_isolation_cleanup_focus_raf: pass
  9_old_show_global_hide_removed_no_shim: pass
  10_test_migrations_new_tests_nonvacuous: pass   # but minimized-restore test checks state only (see N1)
  11_five_field_detail_and_d240_241_242_244_preserved: pass
  12_source_budgets_and_honest_warn_correction: pass
  13_l5_l6_not_falsely_claimed: pass
blocking_findings:
  - "N1: manager.js dedup-activate of a minimized window restores `state` via `transition(...,'minimize')` but never calls `record.view.rerender()`; the `.cvn-win` node keeps `data-popover-state=\"minimized\"`, so shell.css:969-970 still forces a 42px collapsed header and hides the body. This is precisely what ADR §18.5 design-lead N4 forbids ('不得只留下 42px 折叠头栏') and §5.2 step 2 requires ('刷新正文'). The evidence claims N4 landed. Must re-render and add a DOM-level non-vacuous test."
reasons:
  - "Checks 1, 3-13 are implemented as claimed and independently verified in source; line counts, module allocation, budgets, WARN correction, L5/L6 honesty and T-0051/T-0053 five-field/guard preservation all hold."
  - "The only defect is the N4 restoration gap: state-level restoration is correct, visual/DOM restoration is absent, and the dedicated test (t0052-window-manager.test.ts:206-217) asserts only state, so the ADR-claimed N4 landing is not actually proven."
evidence_refs:
  - "git show --stat --format=fuller 50864a6 (20 files, +1662/-640); git log --oneline 50864a6..HEAD -- reviewed paths (empty); HEAD=46a32c1"
  - "src/desktop/renderer/shell/content/popover/{ids,registry,manager,window-node,interactions,markup,geometry,state,frame,controller}.js; agent-tools-ui.js; shell.css"
  - "tests/unit/t0052-{window-registry,window-manager}.test.ts; t0034/t0040/t0041/t0044/t0045/t0051/t0031 migrations"
  - "docs/design/0031-popover-multiwindow.md §5.2 :100-111, §18.1/§18.2/§18.3/§18.4/§18.5 :271-403"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0052-{multiwindow-implementation,gate-warn-correction}.md; todo/decisions.md D-247 :241 / D-250 :244"
```

## Verdict summary

**`request-changes`** — twelve of the thirteen requested checks pass and are backed by source-level evidence. One blocking finding (N1): the dedup-activate restoration of a minimized window is **state-only**, leaving the window visually collapsed, which contradicts ADR-0031 §18.5 design-lead N4 and the implementation evidence's own claim that N4 landed.

This is a review verdict only. It does **not** close T-0052 / D-247 / D-250, does not mark any task complete, and does not replace R1 gate re-running by Lead (不变量 L2) or 验收 L0–L6. **No file other than this verdict was modified.**

## 1. Commit identity / scope

| Check | Result | Evidence |
|---|---|---|
| Commit shape | pass | `50864a6` = 20 files, +1662/−640; `Decision:`/`Why:` present (L10); `shell.css` absent from the diff (0 lines) |
| Reviewed paths unchanged after commit | pass | `git log --oneline 50864a6..HEAD -- <popover/, agent-tools-ui.js, shell.css, tests/unit>` empty; `git status` clean for all reviewed source/test paths (HEAD = `46a32c1`, the Lead WARN-correction evidence commit) |
| Write scope | pass | Product/test changes confined to `content/popover/`, `content/agent-tools-ui.js`, `tests/unit`, one evidence file; this review writes only this verdict |

## 2. Check-by-check findings

| # | Check | Verdict | Independent basis |
|---|---|---|---|
| 1 | Keyed registry, `windowId=toolId#ordinal`, CAPACITY=10, 10 persistent | pass | `registry.js:13-49` `Map` keyed by `record.id`, `order[]`, single `activeId`; `ids.js:7,21-36` `windowIdFor`/monotonic per-tool ordinal never reused; `CAPACITY=10` (`registry.js:5`); `t0052-window-manager.test.ts:151-174` 10 distinct toolIds → 10 persistent windows, 10 ids/10 slots 1..10/10 titleIds. |
| 2 | Full-cap ladder, no silent pinned close | **fail (N1)** | Ladder itself correct (`manager.js:105-154`: `no-tool` → dedup/N4 → `persistent-owned` → transient-only recycle → `reason:'cap'` with exact live text; `replaceId` explicit + announced; `closeActiveIfCloseable` respects `isCloseable` → `state.js:26-28` pinned resists Esc/outside click). **Exception:** §5.2 step 2 / §18.5 N4 not fully landed — see §3 below. |
| 3 | API-only `forceNew`/`replaceId`, chorusTest seam, enumerable snapshot | pass | `open({...forceNew?,replaceId?})` only in `manager.js:106-160`; no UI call site (grep). Seam only in `agent-tools-ui.js:115-117`, guarded by `chorusTest=1` + `!window.__CHORUS_POPOVER__`, returns the single facade, zero business logic. `snapshot()` (`:205-217`) exposes size/cap/ids/activeId/ordinals/titleIds/titles/liveText; unknown `replaceId` → `{ok:false,reason:'no-such-id'}` with no mutation (`:109`, test `:201-203`). |
| 4 | `ownerId` threading / `closeByOwner` | pass | `agent-tools-ui.js:119` monotonic owner, threaded into click open `:154`, hover open `:163`, `scheduleHoverClose(ownerId)` `:167`, `stop()→closeByOwner(ownerId)` `:174-181`; `manager.js:62-67,182-185` scoping by ownerId. No global `hide()`. |
| 5 | Per-window ordinal / titleId / `aria-labelledby` | pass | `markup.js:66-88`: visible `name + ' #'+ordinal`, `titleIdFor` self-matched title span, root `aria-labelledby=titleId`, no hardcoded `cvn-title`; t0040 `:225-274` 10 unique ids/self-match assertions; t0052 manager `:162-169`. |
| 6 | Cascade `%10` + call-site `windowOrdinal`/smallest free slot, `occupied` color-only | pass | `geometry.js:121-123` `%10` → 0,18,…,162; `manager.js:160,164` `smallestFreeSlot(registry.usedSlots(), CAPACITY)` → `openPosition(...,windowOrdinal)`; `ids.js:42-46` smallest free 1..10 (freed middle slot reused); `pickColor` `occupied` local to color only; negative source assertions `t0052-window-registry.test.ts:117-123`, `t0040:105-118`. |
| 7 | Single portal-level `aria-live` | pass | `manager.js:14-22` creates exactly 1 `.cvn-live` portal child; `markup.js` emits no `aria-live`/`cvn-live` (diff deletes old per-window span); grep across `src/` finds popover live only in manager.js/css/README; t0034 `:268` one live node, t0052 manager `:167,170-171`, t0040 `:241-242`. |
| 8 | Per-window isolation, cleanup, focus, rAF gestures | pass | `window-node.js` per-record node/listeners/frame; `interactions.js:24-38` pointerdown snapshot, no layout read in commit path, writes only own node; `frame.js` one-shot rAF coalescing; `manager.js:49-60` idempotent `close` cancels timer/frame/node/focus; `teardown :198-202`; t0052 manager `:221-254`, t0041 `:225-240` (close A ≠ B trigger focus, detached trigger skipped). |
| 9 | Old `show`/global `hide` removed, no shim | pass | grep `\.show\(|\.hide\(` over `content/` empty; `controller.js` 43 lines, no singleton fields; `agent-tools-ui.js` no `popover.show/hide`; t0045 `:346` asserts no `popover.hide()`; t0051 L13 negative assertions. |
| 10 | Test migrations + new tests non-vacuous | pass (see N1 test gap) | All migrated files ≤400 (t0034 278 / t0040 297 / t0041 314 / t0044 336 / t0045 381 / t0051 202 / t0031 268); specific counts/strings/coords, source-oracle assertions (`t0034:261-269`, `t0040:225-296`, `t0052-*`). Minimized-restore test asserts state only — folded into N1. |
| 11 | Five-field detail + D-240/241/242/244 preserved | pass | `git diff 50864a6^..50864a6 -- markup.js` shows `DECLARED_FIELDS`/`toolDetailMarkup` region byte-identical to T-0053-reviewed commit; `FORBIDDEN_CLAIM` literal count 1, D-245 guard match 0 after strip (markup/controller/state); `t0045:346-366` strengthened, `t0051:135-136,186` deep-equal + z=49 ban intact; `geometry.js:4-14` z=50/60, 49 retired. |
| 12 | Source budgets + honest WARN correction | pass | Measured lines: controller 43 / ids 46 / registry 77 / window-node 94 / interactions 162 / manager 240 / markup 89 / geometry 140 / agent-tools-ui 182 / shell.css 1991; all ≤300, controller ≤180 and <295, content direct `.js`=10/10, popover dir 11 files. `t0052-gate-warn-correction.md` explicitly corrects "24 pre-existing" → 25 total with **1 new ADR-planned G3 soft-cap WARN**, no new debt/re-baseline. |
| 13 | L5/L6 not falsely claimed | pass | Evidence status `implemented-gates-run-not-accepted`; §6 explicitly "未关闭 T-0052 / D-247 / D-250；验收 L5 未做 / L6 未做", mock≠real, L5 bridge + D-243 four metrics Lead-run, L6 user point-check; no task state changed. |

## 3. Blocking finding N1 — minimized dedup-activate restores state, not DOM

**Facts (source-verified):**

- `manager.js:112-121`: on dedup-activate of an existing window with `state.minimized`, it does `existing.state = transition(existing.state, 'minimize')` (restores `previous` via `state.js:45-48`), then `activate()` → `record.view?.raise()` (DOM move-to-end only) and `focusHead()`. **There is no `rerender()` call.** The only `rerender()` call site in `manager.js` is `:87`, in the pin/minimize action handler.
- `markup.js:70-76`: `data-popover-state="${effectiveMode(state)}"`; with `minimized:true` this renders `minimized`, and `aria-expanded="false"`, hidden resize handle (`:83,87`).
- `window-node.js:71-92`: `rerender()` is the only path that rebuilds the node from current record state; `place()` (`:22-35`) only writes geometry/`data-dragging`; `raise()` (`:76`) only re-appends.
- `shell.css:969-970`: `.cvn-win[data-popover-state="minimized"] { display body:none; height:42px !important; }`.
- Therefore after dedup-restore the record's state says `unpinned` but the DOM node still carries `data-popover-state="minimized"`, and the window stays a 42px collapsed header with hidden body — exactly the failure mode §18.5 N4 forbids ("不得只留下 42px 折叠头栏") and §5.2 step 2 requires be refreshed ("刷新正文").
- `t0052-window-manager.test.ts:206-217` asserts only `state.minimized === false` and `state.lifecycle === 'unpinned'`; it never inspects the rendered markup/attributes, so it cannot catch this. Its `FakeNode.innerHTML` parser (`:48-73`) also does not parse `data-popover-state`, so the test harness must be extended for a DOM-level assertion.

**Required remediation (no file was modified by this review):**

1. In `manager.js` dedup-activate branch, after the `transition(...,'minimize')` restore, call `existing.view?.rerender()` (then re-apply `focusHead()` for `intent:'click'` as already done), so the rebuilt node reflects the restored lifecycle (`data-popover-state`, `aria-expanded`, visible body, resize handle). Consider also satisfying §5.2 step 2's "刷新正文" for the general dedup case.
2. Extend the minimized-restore test to assert rendered output, e.g. `ctrl.nodeOf(id).markup` no longer contains `data-popover-state="minimized"` and contains the detail body, so the test fails under the current state-only implementation.
3. Keep all budgets intact (manager.js 240/300; no new module, no CSS growth).

## 4. Non-blocking observations (carry forward, not blockers)

1. **WARN wording in the implementation evidence**: `t0052-multiwindow-implementation.md:58` calls the 25 WARN "既有 debt WARN" while including the newly added G3 soft-cap WARN. The dedicated correction evidence (`t0052-gate-warn-correction.md:18-25`) is accurate and authoritative; recommend aligning §5 wording to "25 total = 24 pre-existing + 1 new ADR-planned G3 soft-cap WARN" to avoid the exact "无任何新增 WARN" misstatement the correction warns against.
2. **Minimized-hover treated as persistent** (`registry.isPersistent` via `effectiveMode`, locked in by migrated `t0045` "a minimized hover-lifecycle window is still persistent"): consistent with D-244's "持久窗 owns screen" reading, but means a minimized hover preview never auto-closes; leave as L5 behavior observation.
3. **dev-reviewer N3** (post-drag DOM order if another window is activated mid-drag) remains the explicitly retained L5 boundary observation per ADR §18.5; not a new rule and not re-opened here.
4. **Full single-source `riskMeaning` propagation** remains deferred from T-0053 (deep-equal tripwire, not runtime authority); honestly disclosed in `markup.js:25-30` and REV-T-0053 — unchanged by T-0052, not re-opened.
5. Gates (`pnpm test` 160/1141, typecheck/build/check, WARN=25) are **Lead-reported** and were not re-run by this reviewer (不变量 L2); line counts/module/source assertions were independently re-measured from the working tree at `50864a6`.

## 5. Boundary

This R1 review independently verified commit `50864a6` against ADR-0031 §18, D-247/D-250, the two T-0052 evidence notes, and prior REV-T-0050/0051/0053. It issues **request-changes** solely for finding N1. It does not run or accept 验收 L0–L6, does not certify real multi-window behavior, does not close T-0052 / D-247 / D-250, and marks **no task complete**. Review pass/fail ≠ acceptance; 验收 L5 (Lead real Electron session + bridge + D-243 four metrics) and L6 (user point-check) remain outstanding. **Nothing was modified except this verdict file.**
