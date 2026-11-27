---
reviewer: "visual-designer"
task: "T-0041 narrow recheck / D-239 / D-240 — visual-fidelity recheck only; nothing modified except this verdict"
review_task: "Read-only recheck of commit fa57462 ('fix(popover): restore focus, same-color head, body-scroll exclusion (T-0041/D-239)'), evidence/AGENT-UI-ANNOTATIONS-001/t0041-focus-color-scroll-fixes.md, tests/unit/t0041-popover-focus-color-scroll.test.ts, and .chorus/reviews/REV-T-0040-visual-designer.md N1/N2 (with N4 as scope guard). Verify: (1) head gradient uses window accent color, no hard-coded blue; (2) border/head/dot/guides share one color; (3) .cvn-body internal scroll no longer closes the popover; (4) evidence does not claim multi-window palette/cascade/400ms memo; (5) visual fidelity and D-240 budget/z map unaffected."
risk: R1 (user-rejected visual baseline replacement; Lead must run gates and L5/L6)
verdict: approve
verdict_qualifier: "All five requested recheck points pass at source/fake-DOM level. Verdict is not acceptance: does not close T-0040/T-0041/D-239, mark any task complete, or substitute for 验收 L0–L6 (especially L5 real GUI and L6 user point-check)."
checks:
  head_gradient_window_accent_no_hardcoded_blue: pass
  one_color_border_head_dot_guides: pass
  cvn_body_scroll_no_close: pass
  evidence_no_overclaim_multwindow_cascade_400ms_memo: pass
  visual_fidelity_and_d240_budget_zmap_unaffected: pass
blockers: []
non_blocking_notes:
  - "N1' — fixed `#2563eb` still appears in shell.css at :959 (`:focus-visible` outline), :965–966 (`.cvn-pin.is-on` background/dot), and as inert accent *fallbacks* at :955/:957/:961/:976. None is the head tint; `rgba(37,99,235,.16)` is gone and the fallbacks are inert because markup always injects `--cvn-accent`. Pre-existing (REV-T-0040 N5), out of N1 scope. If L6 demands 'all accents follow the window color', flag these separately."
  - "N2' — the N2 guard relies on `event.target instanceof Element` and `closest('.cvn-body')` under capture-phase `window` scroll. In real Chromium/Electron the `.cvn-body` scroll target is an Element and document scroll target is Document, so the branch should discriminate correctly — but this remains fake-DOM/source proof only; L5 must reproduce real scrolling of the detail body."
  - "N4' — t0040 implementation evidence §1 table still lists geometry.js as 156 lines (now 168). Stale but harmless (both ≤300); docs hygiene only, not a visual/budget issue."
  - "N5' — N3 (head radius 8px vs 10px, 16px vs 24px clamp) and N5 (focus-ring coverage asymmetry) from REV-T-0040 are unchanged and explicitly declared out of scope by evidence §5; not re-adjudicated here."
evidence_refs:
  - "fa5746205a91c9bfaa1f69586e0a0b56107218bb (git show --stat/--format=fuller + full diff read; 9 files, Decision:/Why: present; head-gradient, scroll-guard and test diffs read in full)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0041-focus-color-scroll-fixes.md (:9–20 implementation, :22–26 not-implemented/not-claimed, :28–36 D-240, :38–45 gates, :47–51 residuals)"
  - "tests/unit/t0041-popover-focus-color-scroll.test.ts (272 lines; 8 tests; executed `pnpm exec vitest run` → 1 file / 8 tests passed)"
  - ".chorus/reviews/REV-T-0040-visual-designer.md (N1 :27, N2 :28, N4 :30)"
  - "src/desktop/renderer/shell/shell.css:954–982; .../content/popover/geometry.js:4–34,134–146,168 lines; state.js 62; markup.js:16,24–28,45–47; controller.js:59–67,252–260,262–277,285 lines"
  - "AGENTS.md §0.5 L10/L13, §4 验收 L5/L6; docs/conventions/review-protocol.md"
---

# REV-T-0041 — visual-designer narrow recheck verdict

> Scope: read-only source/evidence recheck of commit `fa57462` against the five requested points. Nothing was modified except this verdict file. Verified against the actual diff and current source — not against the evidence prose.

## 1. Point-by-point verification

| # | Requested check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Head gradient uses window accent color; no hard-coded blue remains | **pass** | `geometry.js:138–146` new pure `headGradient(color)` parses `#RRGGBB` → `linear-gradient(90deg, rgba(r,g,b,.16), #f8fafc 62%)`, returns `null` for invalid input; `markup.js:25,27` injects `--cvn-head-bg` inline beside `--cvn-accent`; `shell.css:957` `.cvn-head` is now `background: var(--cvn-head-bg, #f8fafc)`; grep confirms `rgba(37,99,235,.16)` no longer exists in shell.css. Neutral fallback `#f8fafc` (slate-50) matches the Covenant gradient end. Residual fixed `#2563eb` is focus-ring/pin-on/inert accent fallback only — see N1'. |
| 2 | Border / head / dot / guides share one color | **pass** | `shell.css:955` `.cvn-win` border and inset bar `var(--cvn-accent,…)`; `:957` head border-bottom `var(--cvn-accent,…)` + head background derived from the same injected color; `:961` `.cvn-dot` background `var(--cvn-accent,…)`; `controller.js:66` `guide.style.stroke = state.color`. `markup.js:27` injects one `--cvn-accent` value consumed by all. Test asserts border/dot/z=49 anchor (test:253–255). This resolves REV-T-0040 N1. |
| 3 | `.cvn-body` internal scroll no longer closes the popover | **pass** | `controller.js:252–255` `onViewport(event)` returns early when `event.type === 'scroll' && event.target instanceof Element && event.target.closest('.cvn-body')`; capture-phase `window` scroll listener retained at `:260`, so document scroll and `resize` still close. `markup.js:16` confirms the `agent-tool-detail-body` testid element actually carries class `cvn-body`, so the fake-DOM test (test:214–235) exercises the real guard: body scroll and nested child scroll do not close; document scroll and resize still close. This resolves REV-T-0040 N2 at source level. |
| 4 | Evidence does not claim multi-window palette / cascade / 400ms memo | **pass** | `t0041-...md:22–26` explicitly states 多窗口并存/级联偏移/400ms 同色记忆均未实现 and “不声称已验证或已生效”; `popover/README.md` 边界 repeats the denial; `t0040-request-changes-d239.md:25` likewise. A repo-wide grep found the only affirmative mentions of 400ms memo / 调色板 in older *design/reference* evidence (t0036 describing covenant.html, t0037 D-239 decision, d228-d232 Covenant reference) — none is a T-0041 implementation claim. `t0040-covenant-popover-implementation.md:52` mentions 级联偏移 only as the pre-existing `openPosition` anchor convention, not as a verified feature. |
| 5 | Visual fidelity and D-240 budget / z map unaffected | **pass** | Only one CSS declaration changed in the whole commit (`.cvn-head` background, `shell.css:957`); 360px/2px/10px/shadow/38px head/dot/pin/guides/minimized-42px untouched — no regression to the REV-T-0040 checklist. Budgets re-measured on current files: geometry 168 / state 62 / markup 48 / controller 285 (≤300); `content/*.js` direct = 10; shell.css 1993 ≤1995; test 272 ≤400; README five sections intact. z map frozen (`Z_INDEX` 20/40/41/42/49/50/60/100/300/301; CSS 50/60/49), no out-of-band values. Targeted test executed: 1 file / 8 tests passed. |

## 2. Notes and residual boundaries

- Non-blocking notes N1′–N5′ are in the frontmatter. N1′ and N4′ are the only new observations; N2′/N5′ restate known L5/L6 boundaries.
- Gates in evidence §4 remain executor self-reported; this recheck ran only the targeted T-0041 test file (pass). `pnpm test` / typecheck / build / check full runs remain Lead's L2 responsibility.
- Real-browser color rendering, focus sequence, and actual body-scroll behavior are still L5 items; user sign-off on N1/N4 behavior is an L6 item and is explicitly deferred by the evidence.

## 3. Boundary of this verdict

This is a narrow visual-fidelity recheck of `fa57462`. It does **not** run 验收 L0–L4, prove real-browser drag/resize/guide/color behavior (验收 L5), or replace 验收 L6 user point-check. Review ≠ acceptance: **T-0040, T-0041 and D-239 were not closed and no task was marked complete.**
