---
reviewer: "dev-reviewer"
task: "T-0040 — Covenant 风格悬浮小窗实现（commit fa40f30）独立只读评审；除本 verdict 外未修改任何文件"
review_task: "Read-only dev review of commit fa40f30 and evidence evidence/AGENT-UI-ANNOTATIONS-001/t0040-covenant-popover-implementation.md against ADR-0030 §13–§14, todo/decisions.md D-237/D-239/D-240, and prior REV-T-0038-dev-reviewer.md. Verify 8 checks: (1) new content/popover modules + five-section README, no new direct content .js, no new G3 debt; (2) old .agent-tool-detail visual rule deleted, no compat shim (D-237/L13); (3) canonical z map exactly 20/40/41/42/49/50/60/100/300/301 with no unbounded formula; (4) drag semantics (setPointerCapture, strict >3px Manhattan, click-vs-drag, 260ms suppression, 8px viewport clamp, Alt/Shift+Alt 16/64px, aria-live); (5) resize 280x200 min / viewport-16 max / top-left anchor + five states; (6) t0031/t0034 rewrites preserve prior behavioral assertions; (7) new tests genuinely pin drag/resize/clamp/keyboard/z/budgets; (8) evidence honesty incl. G8 one-line README edit and openPosition divergence."
risk: R1
verdict: approve   # narrow dev review of the implementation commit; NOT implementation re-approval, NOT task closure, NOT 验收 L0–L6 acceptance
checklist:
  acceptance: pass        # 8/8 checks pass; see §1–§8
  evidence: pass          # evidence note reopened and cross-checked against actual bytes/diffs; no overclaim found
  scope: pass             # only G8-mandated +1 line in content/README.md disclosed; no task board/status/index/decision changes
  gate: pass              # independently re-ran pnpm typecheck (0), pnpm check (0), pnpm test (154 files/1071 tests, 0 fail); build is Lead R1 gate, not re-run here
  regression: pass        # T-0034 behavioral assertions preserved; carry-forwards are L5/L6, not code blockers
reasons:
  - "Check 1 PASS: four new modules under content/popover/ — geometry.js 156, state.js 62, markup.js 47, controller.js 267 (all ≤300, G4/L12); README.md 40 lines with all five sections (职责/边界/依赖/设计取舍/约束); content/ direct .js stays exactly 10 (G3 hard limit, verified via filesystem + t0040 test); pnpm check still reports the same existing 24 G3/G6/G7 WARN and no new debt entry or re-baseline."
  - "Check 2 PASS: shell.css old `.agent-tool-detail` / `.agent-tool-detail-portal` visual rules (z-index:42, resize:both, var(--color-*), --radius-md, --shadow-2, 1px border) are deleted; CSS class is now `.cvn-portal`/`.cvn-*`, no compat shim, no dual visual semantics (D-237/L13). Retained `data-testid` strings are test-contract identifiers, not visual rules."
  - "Check 3 PASS: Z_INDEX is Object.frozen with exactly the ten D-240 values; CSS uses .cvn-win=50, [data-dragging=true]=60, .cvn-guides=49; `git grep` finds no `zSeq` / `20+(++zSeq%1000)` formula in source (only a 'do-not-do' mention in README); file-citation-button=80 left untouched per §14.3 范围."
  - "Check 4 PASS: controller setPointerCapture on pointerdown and releases on pointerup/pointercancel/lostpointercapture; crossedThreshold uses strict `> 3` Manhattan; sub-threshold press yields drag.moved=false (click, not move); endDrag/endResize/keyboard set suppressedUntil=now+260ms; clampPosition uses 8px margin with lower bound priority and compresses oversized windows to viewport-16; keyboardDelta gives Alt=16/Shift+Alt=64 with edge no-op; popoverMarkup carries tabindex=0, aria-live=polite and announce() writes 窗口已移动."
  - "Check 5 PASS: resizeSize enforces 280x200 floor and viewport-16 ceiling, anchors top-left by passing {left,top} as anchor and re-clamps; state.js implements hover/unpinned/pinned lifecycle (exclusive) + resizable capability + minimized masking that preserves prior lifecycle; transition() is pure."
  - "Check 6 PASS: t0034 keeps all prior fake-DOM behavioral assertions (clamp top 592/left 8 and 268, pin→minimize→restore→unpin coordinate preservation, 120ms hover close, cancel/re-arm, re-hover, pin protection, single lifecycle/budgets); only selector adapted from ctrl.portal.firstElementChild to ctrl.node. t0031's stale old-visual assertions were correctly rewritten to `.cvn-*` per §14.2 while read-only/single-portal/no-storage assertions were kept and strengthened."
  - "Check 7 PASS: t0040-popover.test.ts's 20 tests pin exact frozen z-map equality, CSS band regexes + absence of old rule/formula, strict threshold, four-direction clamp, oversized compression, keyboard 16/64 + edge no-op, resize floor/ceiling/anchor, guide geometry, palette, path redaction, five-state model, and L12 file budgets — substantive, not tautological. Minor note: 260ms suppression and the real pointer-capture sequence are pinned only by constant/source, not by a behavioral fake-clock assertion (covered by 验收 L5)."
  - "Check 8 PASS: evidence §4 discloses the single G8 out-of-scope edit (content/README.md +1 line, reason stated) and the openPosition divergence (keeps right+8 flip vs ADR §3.2 at+(16,12), deferring to L6); §3 flags gates as self-reported and requiring Lead re-run; §4–§5 keep L5/L6 not-done, Q1/Q3–Q6 default-pending-L6, Q2 OPEN, Q7 RESOLVED, T-0035 L6 failed, D-239/T-0040 not closed."
evidence_refs:
  - "fa40f30fdb51d73c81605fa6cde6fc2f150d217a (git show --stat/--format=fuller + full diffs; Decision:/Why: present)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0040-covenant-popover-implementation.md (§1–§5, 62 lines)"
  - "docs/design/0030-popover-covenant-style.md §3 :80–124, §13 :222–256, §14 :258–333 (§3.2 :97 at+(16,12); §14.3 :279–304 z map)"
  - "todo/decisions.md D-237 :231, D-239 :233, D-240 :234"
  - ".chorus/reviews/REV-T-0038-dev-reviewer.md (B1/B2/B3 :47–74; carry-forwards :89–92)"
  - "src/desktop/renderer/shell/content/popover/{geometry.js:4–34,44–49,72–108,141–149; state.js:4–57; markup.js:20–46; controller.js:9–15,42–49,97–113,136–228,247–259; README.md:5–40}"
  - "src/desktop/renderer/shell/content/agent-tools-ui.js :1–10 (exports preserved), :99–105 (popoverApp singleton)"
  - "src/desktop/renderer/shell/shell.css :953–982 (old rule removed, .cvn-* added), canonical anchors :1132/:1138/:1480/:1526/:1545/:1565/:1908/:1955, ui/tokens.css :82/:85"
  - "tests/unit/t0040-popover.test.ts :24–227; tests/unit/t0031-agent-tools-ui.test.ts :179–263; tests/unit/t0034-popover-anchor-hover.test.ts :112–264"
  - "docs/conventions/review-protocol.md :38–68; AGENTS.md §0.5 L10/L12/L13, §4 验收 L0–L6"
notes:
  - "Gate re-run detail (this review): pnpm typecheck exit 0; pnpm check exit 0 (version/layout/granularity/src-layout/shared-navigation/role-contracts OK; 24 pre-existing G3/G6/G7 WARN, content 10 direct .js is existing debt at hard limit); pnpm test 154 files/1071 tests passed in 6.44s. shell.css independently recounted 1995 → 1993 (net −2); agent-tools-ui.js 243 → 166; popover modules 156/62/47/267; content direct .js =10; t0040/t0031/t0034 =228/260/264."
  - "Carry-forward 1 (disclosed, L6): openPosition uses right+8 horizontal offset (T-0034 N1 existing behavior) rather than ADR §3.2's at+(16,12) literal; evidence discloses it and defers a 16px change to a new decision/L6 confirmation. Not a code defect."
  - "Carry-forward 2 (L5): real Electron setPointerCapture/lostpointercapture sequence, 260ms suppression against real pointerenter/click, prefers-reduced-motion/forced-colors rendering, and live same-color guide following are not unit-verifiable and remain 验收 L5."
  - "Carry-forward 3 (disclosed, L6): minimized outer height is 42px (38px head + 2x2px border), not a 38px outer box; evidence §5 discloses it. 核验/复制 are local visual toggles with optional clipboard; not runtime verification."
  - "Observation (non-blocking): the −2 line offset is achieved partly by collapsing six unrelated CSS rule blocks (.detail-fields*, .content-note, .agent-session*, .detail-subhead, .agent-session-state) to single lines. Verified declaration-equivalent; sanctioned by §14.2's same-commit offset requirement; touches non-popover rules but adds no semantic change."
  - "Boundary: this R1 dev review does not approve implementation anew, does not run or accept 验收 L0–L6 (L5 real DSH GUI / L6 user point-check are Lead/user-run), does not close T-0040 or D-239, and marks no task complete. T-0035 L6 stays failed until the rework is re-reviewed and user-accepted."
---

# REV-T-0040 — dev-reviewer verdict

> Scope: read-only review of commit `fa40f30` and its evidence note against ADR-0030 §13–§14, D-237/D-239/D-240 and the prior REV-T-0038 narrow recheck. **Nothing was modified except this verdict file.**
> Verdict: **approve** for the implementation commit as a dev review. This is **not** implementation re-approval, **not** a task-closure approval, and **not** 验收 L0–L6 acceptance.

## 1. File plan / budgets (check 1) — pass

| Item | Measured | Limit |
|---|---|---|
| geometry.js | 156 | ≤300 |
| state.js | 62 | ≤300 |
| markup.js | 47 | ≤300 |
| controller.js | 267 | ≤300 |
| popover/README.md | 40, five sections | G2/G5 |
| content/ direct `.js` | 10 | 10 (G3 hard) |
| shell.css | 1993 (was 1995) | ≤1995, net −2 |
| agent-tools-ui.js | 166 (was 243) | ≤300 |
| t0040 / t0031 / t0034 | 228 / 260 / 264 | ≤400 |

`pnpm check` still reports the same 24 pre-existing G3/G6/G7 WARN; no new G3 debt, no re-baseline, no `ui/` escape.

## 2. Revolutionary replacement (check 2) — pass

The old `.agent-tool-detail` / `.agent-tool-detail-portal` visual baseline is deleted from `shell.css` (only a provenance comment remains). No `resize: both`, no `z-index:42`, no `var(--color-*)`/token-based popover visuals, no compat shim, no dual semantic (D-237 + L13). `t0040` and `t0031` both assert `css` no longer matches `.agent-tool-detail {` or contains `resize: both`.

## 3. Canonical z map (check 3) — pass

`Z_INDEX` is frozen with exactly `20 / 40 / 41 / 42 / 49 / 50 / 60 / 100 / 300 / 301`. CSS: `.cvn-win` 50, `[data-dragging="true"]` 60, `.cvn-guides` 49. No `zSeq` or unbounded formula in source. `file-citation-button`=80 untouched per §14.3 范围. The `z=5` `.arch-popover` is an unrelated pre-existing component.

## 4. Drag semantics (check 4) — pass

`setPointerCapture` on `pointerdown`; unified release on `pointerup`/`pointercancel`/`lostpointercapture`. Strict `> 3` Manhattan threshold (`crossedThreshold`), sub-threshold press is a click/no-move, 260ms `suppressedUntil` seal after drag/resize/keyboard, 8px clamp with lower-bound priority and viewport-16 compression for oversized windows, `Alt`/`Shift+Alt` 16/64px with edge no-op, `aria-live="polite"` announcement. §13.1's mandatory keyboard fallback is implemented.

## 5. Resize + five states (check 5) — pass

`resizeSize` / `resizeByKeyboard`: 280×200 floor, viewport-16 ceiling, top-left anchor, re-clamp. `state.js`: three exclusive lifecycle words + `resizable` capability + `minimized` masking that preserves the underlying lifecycle and pin protection. `minimized/resizable` are honestly labelled Chorus extensions.

## 6. Prior test rewrites (check 6) — pass

All 11 T-0034 fake-DOM behavioral assertions survive the selector adaptation (`ctrl.portal.firstElementChild` → `ctrl.node`). T-0031's stale old-visual assertions are migrated to `.cvn-*` exactly as §14.2 ordered; read-only / single-portal / no-storage assertions are preserved and strengthened.

## 7. New test rigor (check 7) — pass

The 20 T-0040 tests pin real behavior with exact expected values (e.g. clamp 912/592, threshold boundary 3→4, 16/64 steps, 280×200/1264×784 bounds, frozen z equality, CSS regexes, budget counts). One narrow gap: the 260ms suppression's *effect* and the real pointer-capture event sequence are pinned by constant/source, not a fake-clock behavior test — assigned to 验收 L5, not a code blocker.

## 8. Evidence honesty (check 8) — pass

The single G8-triggered out-of-scope edit (`content/README.md` +1 line) is disclosed with its cause. The `openPosition` divergence from ADR §3.2 is disclosed in evidence §4 and deferred to L6/new decision rather than silently changed. Gates are labelled self-reported; L5/L6 not done; Q1/Q3–Q6 default-pending-L6, Q2 OPEN, Q7 RESOLVED, T-0035 L6 failed, D-239/T-0040 not closed. No acceptance overclaim.

## 9. Boundary of this verdict

Per `docs/conventions/review-protocol.md` and AGENTS.md, this R1 dev review approves the implementation **as reviewed** only. It does not accept 验收 L0–L6 (L5 real DSH GUI and L6 user point-check remain Lead/user-run), does not close T-0040 or D-239, and marks no task complete. Carry-forwards are listed in frontmatter `notes` and are L5/L6 items, not code defects.
