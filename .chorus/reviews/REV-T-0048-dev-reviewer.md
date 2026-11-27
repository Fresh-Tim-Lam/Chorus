---
reviewer: "dev-reviewer"
task: "T-0048 / D-247 — design-feasibility review of commit f2b5c05 (design only, 2 files, +344/-0), ADR-0031 (docs/design/0031-popover-multiwindow.md), evidence t0048, D-247/D-240/D-241/D-244 and current popover source; read-only, this verdict file is the sole write"
review_task: "Read-only dev review of design feasibility under D-240 budgets and D-237/L13 revolutionary replacement. Check: keyed registry/order/activeId, CAPACITY=10, per-window state/frame/timer/gesture, single portal retained, cascadeOffset %8 bug flagged, z DOM-order policy, focus ownership, D-244 generalized, cleanup/stop, no silent close of pinned, no queue/LRU unless explicitly designed, no CSS growth. Identify implementation blockers, line-budget risks and test requirements."
risk: R1
verdict: request-changes   # design-only review — NOT 验收 L0-L6 acceptance, NOT a task/D-247 closure; no task marked complete
checklist:
  acceptance: unclear    # 12/12 requested dimensions are ADDRESSED in the ADR, but 6 dispatch-blocking gaps (M1-M6) remain
  evidence: pass         # t0048 line counts and source facts match independent measurement; commit is design-only
  scope: pass            # f2b5c05 touches only docs/design/0031 + evidence t0048; this review writes only this file
  gate: pass             # not applicable to a design-only deliverable; no code gates claimed or substituted
  regression: unclear    # existing singleton-assuming tests will break and are not scoped for rewrite (M3); L5/L6 Lead/user-owned, undone
reasons:
  - "Core architecture is feasible: a single portal + Map<windowId,WindowRecord> + order[] + activeId with per-window state/node/frame/timer/gesture/trigger/color is a genuine L13 revolutionary replacement, not a constant change; it structurally fixes state cross-wiring, focus mis-return and the cascade %8 overlap."
  - "D-240 budgets hold on paper: new pure modules stay in content/popover/ (<=300 lines each), content direct .js remains 10/10, shell.css needs no new lines (z=50/60 and .cvn-portal display:contents already exist; geometry is inline style), z map unchanged and 49 retired. Verified against live source: controller 295, geometry 140, state 60, frame 42, markup 41, agent-tools-ui 167, shell.css 1991; content direct .js = 10."
  - "However M1-M6 below prevent a clean one-shot implementation dispatch: the full-cap/replace/forceNew paths have no UI caller, ownerId is not threaded through the mount point, existing tests are not scoped for rewrite, per-window title/id/aria-live are under-specified, the cascade call site is not named, and focus ownership is internally inconsistent."
evidence_refs:
  - "git show --stat --format=fuller f2b5c05 (2 files +344/-0, Decision:/Why: present); git ls-files for design/evidence/D-doc/source paths"
  - "docs/design/0031-popover-multiwindow.md (:3-7 scope/status, :18-31 singleton audit, :33-43 decisions, :45-90 identity/registry, :92-120 cap policy, :122-133 geometry/z, :145-170 focus/D-244, :172-202 interactions/cleanup, :203-209 budgets, :210-231 tests/L5/L6, :244-254 OQ, :266-268 Decision/Why)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0048-multiwindow-design.md (:18-28 source facts, :30-44 landing, :46-51 prerequisites, :53-58 boundary)"
  - "todo/decisions.md D-240 (:234), D-241 (:235), D-244 (:238), D-247 (:241); docs/design/0030-popover-covenant-style.md §14-§17; docs/conventions/review-protocol.md §4-§6"
  - "src/desktop/renderer/shell/content/popover/{controller.js:1-295, geometry.js:1-140, state.js:1-60, frame.js:1-42, markup.js:1-41, README.md:1-42}; src/desktop/renderer/shell/content/agent-tools-ui.js:1-167"
  - "src/desktop/renderer/shell/shell.css:954-980 (.cvn-portal display:contents, .cvn-win z=50, [data-dragging] z=60, .cvn-live, no new CSS needed); .chorus/reviews/REV-T-0044-dev-reviewer.md, REV-T-0045-dev-reviewer.md (prior non-vacuity standard)"
notes:
  - "M1-M6 are request-changes, not block: none violates a contract fatally; all are fixable in the ADR before dispatch. N1-N4 are non-blocking clarifications."
  - "This review does not run gates for a design-only deliverable and does not accept 验收 L0-L6. No task was marked complete."
---

# REV-T-0048 — dev-reviewer verdict (design feasibility)

> Scope: read-only review of commit `f2b5c05`, ADR-0031, evidence `t0048`, D-247/D-240/D-241/D-244 and the live popover source. **Nothing was modified except this verdict file.**
> Verdict: **request-changes** for design dispatch-readiness. The multi-window architecture is feasible and D-240-compatible, but six concrete gaps must be resolved before handing this to dev-implementer. This is **not** 验收 L0–L6 acceptance, **not** a task/D-247 closure, and **no task is marked complete**.

## 1. Commit identity and budget baseline (independent measurement)

| Item | Design claim / evidence | Measured | Result |
|---|---|---|---|
| `f2b5c05` | design only, 2 files, +344/−0 | `docs/design/0031-popover-multiwindow.md` (269) + `evidence/.../t0048-multiwindow-design.md` (75) | pass |
| controller.js | 295 (ratchet ceiling 300) | 295 | pass, **zero headroom** |
| geometry.js / state.js / frame.js / markup.js | 140 / 60 / 42 / 41 | 140 / 60 / 42 / 41 | pass |
| agent-tools-ui.js | 167 | 167 | pass (headroom to 300; t0034 pane ≤267) |
| shell.css | 1991, no growth | 1991 | pass |
| content direct `.js` | 10/10 | 10/10 | pass |

## 2. Requested dimensions — all addressed in the ADR

| Dimension | ADR locus | Verdict |
|---|---|---|
| Keyed registry / order / activeId | §3.1, §4.2 (`Map<windowId,Record>`, `order[]`, `activeId`, `touchSeq`, `nextOrdinal`) | addressed |
| CAPACITY=10 (incl. minimized) | §3.2, §5.1–5.2 | addressed |
| Per-window state/frame/timer/gesture | §4.2 record table; §6, §10.1–10.3 | addressed |
| Single portal retained | §3.1, §11 (`portal` process-unique, factory `if (app) return app` kept) | addressed |
| `cascadeOffset %8` bug flagged | §2 row 8, §6 (must become `%10`); t0048 §4 prerequisite 1 | addressed **at function level**; call site not named — see M5 |
| z DOM-order policy | §7: all normal windows 50, dragging 60, `appendChild` to end, no 49/no unbounded formula; verified `shell.css:955–956` already provides it | addressed |
| Focus ownership | §8 (single `activeId`, own-trigger return) | addressed but internally inconsistent — see N1 |
| D-244 generalized | §9: `isPersistent(record)` + `hasPersistent()`, hover touches no persistent window, ≤1 transient | addressed |
| Cleanup / stop | §10.4, §11 (idempotent close, `ownerId`-scoped `stop()`, no cross-process persistence) | addressed but mount wiring missing — see M2 |
| No silent close of pinned | §5.2 (5a transient-only, 5c explicit `replaceId`), §10.4 (Esc/outside-click no-op on pinned) | addressed |
| No queue / LRU | §5.3 explicit rejection table, §14, §17 | addressed (explicitly designed out) |
| No CSS growth | §7, §12; verified feasible with existing rules + inline styles | addressed; foreseeable L6 follow-up in N4 |

## 3. Dispatch blockers (must fix in ADR before implementation)

- **M1 — `forceNew` / `replaceId` have no caller.** ADR §4.1 makes dedupe the default and `forceNew:true` the only way to open a second instance of the same tool; §5.2 5c makes `replaceId` the only explicit replacement. Both are API-only. The sole `show()` caller is `agent-tools-ui.js:144` (`show(tool, button, false)`), which passes neither, and OQ-2 defers the UI trigger to "后续交互设计". Consequences: (a) same-tool duplicate windows — explicitly required by D-247's `toolId#ordinal` model — are unreachable from the UI; (b) §13.2's L5 step "显式替换一窗成功" has no UI path, so the script cannot run as written. **Decide**: either accept API-only scope and rewrite the L5 step to drive the manager API directly, or define the trigger/control before dispatch. (13 tools exist in `team/tools.json`, so the bare 10-window cap is reachable with distinct tools.)
- **M2 — `ownerId` not threaded through the mount point.** §4.2 stores `ownerId` and §10.4/§11 require `stop()` to close only that mount's windows, but §12's implementation placement lists only new modules under `content/popover/` plus controller slimming. It never scopes the edit to `agent-tools-ui.js`, which currently calls `popover.hide()` in `stop()` (`:165`) and has no owner id. Without this, panel unmount either mis-closes or leaks windows. Add an explicit dispatch item: generate an owner id per mount, pass it into `open()`, and replace `hide()` with a manager `closeByOwner(ownerId)` call (budget is fine: 167/300).
- **M3 — existing tests will break and are not scoped.** §16 admits "重写相关单测" but §13.1 lists only new tests. Concrete casualties: `t0034:239–241` expects `windowNode.addEventListener('pointerleave', scheduleHoverClose)` and `render()` to contain `windowNode = fromMarkup(popoverMarkup(state))`; `t0034:251–255` asserts source-regex counts (`document.body.appendChild(portal)` = 1, `if (app) return app;` = 1, `app = createPopoverController();` = 1, and `controller.js` `window.setTimeout` = 1). Moving the timer into a manager module makes the last count 0 → FAIL; renaming `windowNode`/`state` breaks the render regex. `t0040/t0041/t0044/t0045` carry further source-level assertions. **Require** an explicit rewrite/migration scope that preserves prior coverage and the non-vacuity standard from REV-T-0044/0045.
- **M4 — per-window title and DOM id not specified.** `markup.js:25` renders the title from `tool.name` only and `:32` hardcodes `id="cvn-title"`. With 10 windows: (a) OQ-3's promised "标题 + ordinal 消歧" cannot work (two `bash` windows both render `bash`); (b) ten identical `id="cvn-title"` elements plus `aria-labelledby="cvn-title"` (`:27`) give every dialog the same (first-match) accessible name — an a11y defect. **Require** per-window unique id (e.g. derived from `data-window-id`) and visible `#ordinal` in the title.
- **M5 — cascade fix must include the call site.** §6 correctly demands `cascadeOffset = CASCADE × ((index−1) % 10)` with `index = persistent count + 1`, but the live call `controller.js:280` passes `occupied.size`, which is ≤3 because only three identity tokens exist (`geometry.js:16–19`). Changing the modulus alone leaves cascades repeating every 3 windows; the symptom is masked, not fixed. **Require** both the function and the call site change, plus a unit test asserting distinct indices 1..10 reach `openPosition`.
- **M6 — manager-level aria-live under-specified.** §3.1 mandates one manager-level live region, but `markup.js:39` emits a `.cvn-live` span per window and `controller.js:37` `announce()` writes to `portal.querySelector('[data-testid="cvn-live"]')` — i.e. the first window's region, unrelated to the acted-on window. **Require** removal of the per-window span and creation of one portal-level live node (reuses existing `.cvn-live` CSS at `shell.css:976`, so still zero CSS growth), and state it in §12.

## 4. Line-budget risks

- **R1 (high)** — `controller.js` is 295/300 with an L12 ratchet (existing files only decrease). The ADR says it will "瘦身" into event orchestration but never says where the per-window DOM wiring, drag/resize gestures and focus logic move. The pure modules (`ids/registry/zorder`) absorb only the small decision logic; the bulk of controller (~250 lines) must be re-parameterised per record and can easily stay at or exceed 300. **Require** an explicit line allocation (which per-window handlers move to a new `window-node.js`/`interactions.js`, or proof controller decreases).
- **R2 (medium)** — three new modules are proposed (`ids.js`, `registry.js`, `zorder.js`, last optionally merged), each ≤300 lines and one named responsibility each (L12). Ensure the manager (lifecycle/focus/cleanup orchestration) has a named home; "registry" holding open/activate/close/cap decisions is acceptable, but a grab-bag "manager.js" would blur L12.
- **R3 (medium)** — §13.1's new-test list plus the M3 rewrite will need several files at ≤400 lines each; budget them.
- **R4 (low)** — `shell.css` 1991 must not grow; confirmed feasible for current scope. The design explicitly declines inter-window visual separation and defers it to a CSS-ratchet-offset + design review (§12) — expect that as a likely L6 follow-up (N4).
- **R5 (info)** — `agent-tools-ui.js` has headroom (167/300, pane test ≤267), so M2's wiring is budget-safe.

## 5. Test requirements

1. **Unit (验收 L1, new)** — exactly as §13.1: id format/parse, per-tool ordinal monotonic and non-reuse, dedupe activation; cap=10 and 11th `reason:'cap'`; transient-recycle priority; pinned survives hover/Esc/outside-click/cap; explicit `replaceId` closes target only; isolation (drag/minimize/close A leaves B untouched); DOM order == `order`, all normal z=50/dragging 60, no `49`/unbounded formula; focus return to own trigger and skip detached trigger; idempotent `close()` releases timer/frame/capture/node/registry; `stop()` scoped by `ownerId`. **Add** explicit coverage for M4 (unique ids/ordinal titles) and M5 (indices 1..10). Keep tests non-vacuous (assert concrete values, counts, `reason` strings).
2. **Unit (migration)** — rewrite `t0034` source-regex and render/pointer wiring assertions, `t0040/t0041/t0044/t0045` singleton/source assertions (M3); preserve their original behavioral coverage; add negative assertions that no singleton fields (`state`, `windowNode`, single `timer`, `occupied`, `lastTrigger`, `returnFocus`) remain in controller (L13).
3. **验收 L5 (Lead-owned, real Electron)** — §13.2's 10-window script; D-243 compositor-frame perf at 10 windows (p95 ≤16.7ms, >50ms long tasks = 0, ≤2 dropped frames, ≥120 moves/s, fixed environment, no cross-device compare). The rAF unit tests are not a frame-rate proof. M1's replace step must be made executable.
4. **验收 L6 (user point-check)** — "max 10 simultaneous", no D-244 regression, independent drag/minimize/close, no z/focus jumps, comprehensible cap message; confirm OQ-1 (minimized occupies slot), OQ-3 (3-color repeats + ordinal disambiguation), OQ-5 (click = activate), OQ-6 (external intent acts only on active window), OQ-7 (perf). OQ-2 remains unresolved. Review approval ≠ acceptance.

## 6. Non-blocking clarifications

- **N1** — §8 calls `activeId` both "topmost" and "owns keyboard focus", yet bullet 3 changes `activeId` on pointerdown without moving focus. After that, `activeId` no longer points at the actually-focused window; Esc/outside-click still target it, which may surprise L6. Recommend defining `activeId` as "topmost/activation target" and tracking focus separately.
- **N2** — §4.2 gives each window its own frame scheduler, so the global "≤1 pending rAF" bound in §11 only holds under the single-pointer rule in §10.1, not from the data model. State that explicitly.
- **N3** — §7 claims a dragged window "stays at DOM end after dropping to z=50"; if another window is activated during that drag (§10.1 allows it), it is appended after the dragged node, so the dragged window ends up below on release. Define post-drag DOM ordering or accept as an edge case in L5.
- **N4** — with 10 windows at the same z=50 and heavy overlap (cascade 18px steps), users may struggle to distinguish windows; the design deliberately budgets no CSS for separation (§12). Flag to design-lead/Lead as a likely post-L6 follow-up requiring an ADR decision + CSS ratchet offset, not a silent addition.

## 7. Boundary

This R1 design-feasibility review finds the proposed WindowManager **architecturally feasible and D-240/L13-conformant in its stated budgets**, but returns **request-changes** on M1–M6 so it is dispatch-ready. It does not run or accept 验收 L0–L6, does not close T-0048/D-247, and marks no task complete. Nothing was modified except this verdict file.
