---
reviewer: "visual-designer"
task: "T-0040 / D-239 / D-240 — visual-fidelity review only; nothing modified except this verdict"
review_task: "Read-only review of commit fa40f30 ('feat(popover): implement Covenant-style tool detail popover (T-0040/D-239/D-240)'), evidence/AGENT-UI-ANNOTATIONS-001/t0040-covenant-popover-implementation.md, docs/design/0030-popover-covenant-style.md §13–§14 (with §2/§3/§4/§5/§6/§7/§10 as the borrowed visual basis), todo/decisions.md D-239/D-240, and tool/covenant/viewer/covenant.html (read-only). Check: 360px; 2px .cvn-win border; 10px radius; shadow; 38px header + 4px inset bar; dot grip; 9px dot; rotated pin; 8-color palette; dashed guides; z map; no old Chorus token styling for this window; readable content; focus/forced-color/reduced-motion handling stated; minimized 42px outer-frame disclosure honest. List L5/L6 residuals for real-browser drag/resize/guides."
risk: R1 (user-rejected visual baseline replacement; Lead must run gates and L5/L6)
verdict: approve
verdict_qualifier: "visual fidelity of the requested checklist passes at source level; six non-blocking notes N1–N6; verdict is not acceptance and does not close T-0040/D-239"
checklist:
  width_360px: pass
  border_2px_cvn_win: pass
  radius_10px: pass_with_notes
  shadow_0_14px_36px: pass
  header_38px_plus_4px_inset_bar: pass
  dot_grip: pass
  dot_9px: pass
  rotated_pin_plus_aria_pressed: pass
  palette_8_colors: pass_with_notes
  dashed_guides_1_5_5_4: pass
  z_map_d240: pass
  no_old_chorus_token_styling_for_this_window: pass
  readable_content: pass_with_notes
  focus_forced_color_reduced_motion_stated: pass_with_notes
  minimized_42px_disclosure_honest: pass
  l5_l6_residuals_listed: pass
blockers: []
non_blocking_notes:
  - "N1 — Header tint is not per-window color. ADR §2.3 / Covenant paintWin (covenant.html:617–627) require the head background to be linear-gradient(90deg, rgba(<window color>,.16), #f8fafc 62%), making border/head/inset/dot/guides the same color (ADR §2.2 calls this '核心识别特征，必须借用'). shell.css:957 hard-codes rgba(37,99,235,.16) (blue) and markup.js:26 only injects --cvn-accent; no code overrides head background. Consequence: for any non-blue window color the head stays blue while border/dot/inset/guides take the window color. Currently masked because the controller keeps a single window and `occupied` is empty on every show(), so pickColor() always returns PALETTE[0] = #2563eb. Fix before L6 or explicitly accept as a deferred fidelity gap."
  - "N2 — Readability risk: `window.addEventListener('scroll', onViewport, true)` (controller.js:245) catches scroll events from any descendant in capture phase, including the independently scrolling `.cvn-body` (shell.css:970). For hover/unpinned/minimized windows `isCloseable()` is true, so scrolling the detail body to read it can hide the whole popover (ADR §2.5/§6 require '正文独立滚动、头栏固定'). Inherited from T-0031 but now meets the Covenant body; verify at L5 and, if reproduced, exclude `.cvn-body` scroll from onViewport."
  - "N3 — Literal measurement deltas vs Covenant/ADR: `.cvn-win` max-width/max-height use calc(100vw/vh − 16px) (shell.css:955) vs ADR §2.2 / covenant.html:123 calc(100vw − 24px)/calc(100% − 24px); `.cvn-head` radius 8px 8px 0 0 (shell.css:957) vs ADR §2.3 10px 10px 0 0. The 8px inner radius is arguably the correct concentric value under a 2px border, and 16px is stricter clamping, but both are text deviations from the cited baseline — confirm at L6 or record as accepted."
  - "N4 — 8-color palette is present but inert in current architecture: PALETTE (geometry.js:17–21) matches covenant.html:288 byte-for-byte, but the controller holds exactly one `state`/`windowNode` and remove-and-delete color on hide, so `occupied` never exceeds one entry and every popover renders blue. Multi-window coexist / cascade offset (ADR §3.2) and 400ms hoverColorMemo (covenant.html:304–306) are not realized. Not a failed checklist item (the palette constant and allocation function exist), but L5/L6 must not claim per-window color variety is proven."
  - "N5 — a11y media declarations are present but partially inert: `@media (prefers-reduced-motion: reduce)` (shell.css:981) disables transitions on `.cvn-win/.cvn-btn/.cvn-pin`, yet no `.cvn-*` rule defines any `transition`, so it is a no-op guard (harmless). `@media (forced-colors: active)` (shell.css:982) sets CanvasText borders and Highlight outline only for `.cvn-head:focus-visible, .cvn-resize:focus-visible`; `.cvn-btn:focus-visible/.cvn-pin:focus-visible` keep the author #2563eb outline declaration (user-agent forced-color override usually still supplies a visible ring, but coverage is not symmetric)."
  - "N6 — Scope/gates: this verdict reviews source of commit fa40f30 only. L0 typecheck / L1 test / pnpm check / L4 build are executor self-reported in evidence §3 and must be re-run by Lead (L2); no real-browser drag/resize/guide behavior, forced-colors/reduced-motion rendering, or user acceptance is proven. T-0040/D-239 stay open; T-0035 L6 stays failed until user point-check."
reasons:
  - "All fifteen requested visual checks were verified against the actual diff of fa40f30, not against the evidence prose: shell.css:954–982 for every `.cvn-*` rule, geometry.js:4–34/132–135 for the frozen z map and palette, markup.js:20–47 for markup/aria, controller.js:51–75/136–228 for pointer/keyboard/guides, state.js:1–62 for the five-state model. Numbers are quoted in the body table."
  - "Revolutionary replacement (D-237/L13) verified mechanically: `git show fa40f30 -- shell.css` deletes every `.agent-tool-detail*` rule; `grep '^\\.agent-tool-detail' shell.css` = 0; `grep '^\\.cvn-.*var\\(--color-' shell.css` = 0; no `--radius-md`/`--shadow-2`/`resize:both`/`z-index:42` in any `.cvn-*` rule; shell.css = 1993 lines (net −2 from 1995). The old host agent-tools-ui.js (243→166) now delegates to content/popover/ and re-exports the old API, so no compat shim remains in visual styling."
  - "z map verified: geometry.js Z_INDEX = 20/40/41/42/49/50/60/100/300/301 exactly; markup.js:26 uses Z_INDEX.POPOVER/DRAGGING; `.cvn-win` = 50, `[data-dragging=true]` = 60, `.cvn-guides` = 49; no `20+(++zSeq%1000)` and no 5/15/20+/50 bands; `.arch-popover` z=5 untouched and disclosed in evidence §5.4 and ADR §14.3 范围."
evidence_refs:
  - "fa40f30fdb51d73c81605fa6cde6fc2f150d217a (git show --stat/--format=fuller; 12 files, Decision:/Why: present; CSS and JS diffs read in full)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0040-covenant-popover-implementation.md (:9–25 budgets, :27–36 requirement mapping, :38–47 gates, :49–62 disclosure/risks incl. :60 42px disclosure)"
  - "docs/design/0030-popover-covenant-style.md (§2.1–2.7 :15–78; §3 :80–99; §4 :101–113; §5 :115–124; §6 :126–144; §7 :146–154; §10 :172–201; §13 :222–256; §14 :258–333)"
  - "todo/decisions.md D-239 :233, D-240 :234"
  - "tool/covenant/viewer/covenant.html (:9 tokens, :12 font, :38 #inspector 1px, :40–51 head/grip/pin, :123 .cvn-win 2px/360px/24px/10px/shadow, :126 head border-bottom 2px, :127 9px win-dot, :128–131 guides 1.5/5 4/.85, :288 palette, :290 120ms, :298 260ms, :304–306 hoverColorMemo, :617–627 paintWin same-color head/inset)"
  - "src/desktop/renderer/shell/shell.css:954–982; .../content/popover/geometry.js:4–34,132–155; state.js:1–62; markup.js:20–47; controller.js:17–267; agent-tools-ui.js diff"
  - ".chorus/reviews/REV-T-0036-design-lead.md, REV-T-0038-dev-reviewer.md, .chorus/reviews/README.md; AGENTS.md §0.5 L10/L13, §4 验收 L5/L6"
---

# REV-T-0040 — visual-designer verdict (visual fidelity only)

> Scope: read-only visual-fidelity review of commit `fa40f30`, the T-0040 implementation evidence, ADR-0030 §13–§14 (with §2–§7/§10 as the borrowed visual basis), D-239/D-240, `covenant.html` (read-only), and the CSS/source diff. **Nothing was modified except this verdict file.**
> Verdict: **approve for visual fidelity** — all requested measurements and handling declarations are present in the shipped source. Zero blockers; six non-blocking notes N1–N6. This verdict does **not** close T-0040 or D-239, mark any task complete, or substitute for 验收 L0–L6 (especially L5 real GUI and L6 user point-check).

## 1. Requested visual-fidelity checklist

| # | Check | Result | Decisive source evidence |
|---|---|---|---|
| 1 | 360px | pass | `shell.css:955` `.cvn-win{width:360px}`; `geometry.js:25` `WINDOW.WIDTH=360`; `markup.js:26` inlines `width:360px`. |
| 2 | 2px `.cvn-win` border | pass | `shell.css:955` `border:2px solid var(--cvn-accent,#cbd5e1)`; `.cvn-head` bottom `2px` (`:957`). Correct `.cvn-win` variant per §13.4/C4 — not `#inspector`'s 1px (`covenant.html:38` vs `:123`). |
| 3 | 10px radius | pass (N3) | `shell.css:955` `border-radius:10px`. Head uses `8px 8px 0 0` (`:957`) vs ADR §2.3 literal 10px — see N3. |
| 4 | shadow | pass | `shell.css:955` `box-shadow:0 14px 36px rgba(15,23,42,.2), inset 4px 0 0 0 var(--cvn-accent,#2563eb)` — byte-equal outer shadow to `covenant.html:123`; inset bar folded into the same declaration. |
| 5 | 38px header + 4px inset bar | pass | `shell.css:957` `box-sizing:border-box; flex:0 0 38px` (global `* { box-sizing:border-box }` in `styles.css:5`); inset 4px left color bar in `:955`. Note: Covenant paints the inset on the head (`:623`) vs here on the window — visually equivalent. |
| 6 | dot grip | pass | `shell.css:960` `14×16px; radial-gradient(#94a3b8 1px,transparent 1.3px) 0 0/5px 5px; opacity:.75`; `markup.js:29` `aria-hidden`. |
| 7 | 9px dot | pass | `shell.css:961` `9×9px; border-radius:50%; box-shadow:0 0 0 2px #fff,0 0 0 3px rgba(15,23,42,.12)`; matches `covenant.html:127`. |
| 8 | rotated pin | pass | `shell.css:964–966` — `opacity:.55; filter:grayscale(1)` → `.is-on` `background:#dbeafe; border-color:#2563eb; transform:rotate(-30deg); box-shadow:0 0 0 2px #bfdbfe` + `::after` dot; `markup.js:30` `aria-pressed`. |
| 9 | 8-color palette | pass (N4) | `geometry.js:17–21` = `#2563eb,#dc2626,#059669,#d97706,#7c3aed,#db2777,#0891b2,#65a30d` — byte-equal `covenant.html:288`; `pickColor()` at `:132–135`. Inert in single-window controller — see N4. |
| 10 | dashed guides | pass | `shell.css:978–979` `.cvn-guides{position:fixed;inset:0;z-index:49;pointer-events:none}` + `.cvn-guide-line{stroke-width:1.5;stroke-dasharray:5 4;stroke-opacity:.85;stroke-linecap:round}`; `markup.js:45–47` SVG+line `aria-hidden`; `controller.js:51–59` sets `stroke = state.color` and live geometry. |
| 11 | z map | pass | `geometry.js:4–15` frozen 20/40/41/42/49/50/60/100/300/301; popover 50 / dragging 60 / guides 49 used in `markup.js:26`, `shell.css:955–956,978`; no unbounded `20+(++zSeq%1000)`, no old 5/15/20+/50 band. |
| 12 | no old Chorus token styling for this window | pass | `git show fa40f30 -- shell.css` deletes all `.agent-tool-detail*` visual rules; `grep '^\\.agent-tool-detail' shell.css` = 0; `grep '^\\.cvn-.*var\\(--color-\\|--radius-md\\|--shadow-2\\|resize:both\\|z-index:42'` = 0; `.cvn-*` uses literal slate hex + `--cvn-accent`. shell.css 1993 ≤ 1995 (net −2). |
| 13 | readable content | pass (N2) | `markup.js:9–16` only id/名称/类别/粒度/风险/验证/证据出处; missing → 「未记录」; `declared` → 「声明，非运行验证」; `redactEvidencePath()` (`geometry.js:151–156`) strips host paths; `shell.css:962,970,973–975` 15px title / 12.5px KV / `overflow:auto` / `scrollbar-width:thin`; `#0f172a` on `#fff`, `#64748b` muted ≈4.8:1 AA. Scroll-closes-window risk in N2. |
| 14 | focus / forced-color / reduced-motion stated | pass (N5) | `shell.css:959` `:focus-visible` 2px `#2563eb` + 2px offset on head/resize/btn/pin; `:981` reduced-motion `transition:none`; `:982` forced-colors `CanvasText` borders + `Highlight` outline; `aria-pressed/expanded/hidden/live` in `markup.js:27–40`. Coverage asymmetry in N5. |
| 15 | minimized 42px outer-frame disclosure honest | pass | `shell.css:972` `height:42px !important` (= 38px head + 2×2px border); evidence §4 :60 explicitly says 「而非 38px 外框；L6 若要求外框精确 38px 需调整」; ADR §3/§10 "仅头栏 38px" ambiguity is disclosed, not hidden. Body hidden at `:971`; resize handle hidden at `markup.js:39` with flag preserved in `state.js`. |

## 2. Source cross-check and deviations

- **Exactly borrowed**: token values (`#f8fafc/#fff/#0f172a/#64748b/#cbd5e1/#2563eb/#dc2626`), font stack, 360px/2px/10px/shadow, 38px head, 14×16 grip, 9px dot, pin `rotate(-30deg)`, 8 colors, guide `1.5/5 4/.85`, `HOVER_CLOSE_MS=120`, `SUPPRESS_MS=260`, 3px Manhattan threshold, `setPointerCapture` released on `pointerup/pointercancel/lostpointercapture`, viewport clamp with 8px margin/lower-bound-first, Alt+arrow 16px/Shift+Alt 64px with `aria-live`. All verified against `covenant.html` anchors and `ADR-0030 §2–§5 / §13.1`.
- **Deliberate Chorus differences, disclosed**: whole-window viewport clamping (ADR §4.4/Q1), pointer capture over window listeners (§4.2), `minimized`/`resizable` labelled as extensions (§3/§5), open anchor `right+8` retained instead of ADR §3.2 literal `at+(16,12)` (evidence §4 :52), z band replaced by D-240 (§14.3).
- **Text deviations not previously flagged**: N3 (16px vs 24px max inset, head radius 8px vs 10px) and N1 (head tint not per-window color).

## 3. Non-blocking notes

See frontmatter N1–N6. Priority for the parent: **N1** (same-color head baseline), **N2** (body-scroll may close the read window), **N4** (palette inert / no multi-window color proof). N3/N5 are minor; N6 is the standard gate boundary.

## 4. L5 residuals — real browser / Electron GUI (Lead-run)

1. `setPointerCapture` → `pointermove` → `pointerup`/`pointercancel`/`lostpointercapture` ordering in real Electron/Chromium, including possible double `endDrag` when `lostpointercapture` follows `pointerup`; `hasPointerCapture` guard should be confirmed visually.
2. 3px Manhattan threshold and 260ms seal under real pointer timing: light header click only raises (`activate()` DOM move to end) without moving; no post-release hover/click on the underlying tool.
3. Viewport clamp with `window.innerWidth/innerHeight`: 8px margin on all four edges, grip and 12×12 resize handle always reachable; oversized-window shrink path (`clampPosition` compresses width/height to viewport−16) is untested in unit tests.
4. Guides: `guideGeometry()` using `getBoundingClientRect()` of the real window + trigger `state.rect`; confirm the dashed line is actually visible, in the window color, follows continuously during pointermove, and `visibility:hidden` fallback works when no anchor; confirm `pointer-events:none` does not intercept underlying clicks.
5. Layer stack in a real viewport: popover 50 / dragging 60 / guides 49 vs file-toc 100 / toast 300 / tooltip 301; confirm no flash-under during drag and no guide line over modal/toast.
6. Resize: 12×12 hit target, `nwse-resize` cursor, top-left anchor, 280×200 min, viewport−16 max, handle hidden but flag preserved when minimized; keyboard Alt/Shift+Alt on head and handle with `aria-live` announcements.
7. **N2 reproduction**: scrolling `.cvn-body` must not close an unpinned/hover popover.
8. `navigator.clipboard` availability/failure in the Electron file origin (silent catch today); 核验 button is only a local `aria-pressed` toggle, not a runtime verification.
9. Actual `forced-colors` and `prefers-reduced-motion` rendering with OS settings; emoji 📌 pin + `::after` dot across platform fonts.

## 5. L6 residuals — user point-check (Agent cannot substitute)

- Re-answer the original "样式不好" rejection against the real window; confirm 360px/2px/10px/shadow/38px head/dot grip/9px dot/rotated pin look right to the user.
- **Q1**: confirm whole-window viewport clamp with 8px margin (intentional difference from Covenant's no-clamp).
- **Q2**: cross-process position/size persistence remains **OPEN** (D-236 Q22) — must be disclosed, not claimed solved.
- **Q3/Q4/Q5/Q6**: confirm 280×200 min; minimize shape and the **42px outer frame** (N3-adjacent — if the user demands a literal 38px outer frame, CSS must change); always-visible resize handle; kept 核验/复制 and removed 连线.
- **N1/N4**: accept or reject the always-blue header / single-color behavior; do not claim per-window color variety is proven.
- **N3**: accept 16px clamp inset and 8px head radius, or require literal 24px/10px.
- Content readability/read-through with real registry data; 证据路径脱敏 and 「未记录」 rendering; no fabricated tool/session content.

## 6. Boundary of this verdict

This is a source-level visual-fidelity approval only. It does not run 验收 L0–L4 (self-reported in evidence §3; Lead re-runs per L2), does not prove any real-browser drag/resize/guide behavior (验收 L5), and does not replace 验收 L6 user point-check. Review ≠ acceptance; T-0040 and D-239 were **not** marked complete, D-239 was **not** closed, and T-0035 L6 remains failed.
