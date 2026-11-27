---
reviewer: "design-lead"
task: "T-0047 / D-246 — design-lead review only; nothing modified except this verdict"
review_task: "Read-only design review of commit a9d78d4 ('design(popover): T-0047 button-group vector art spec (D-246)'), ADR-0030 §18, evidence/AGENT-UI-ANNOTATIONS-001/t0047-popover-button-art.md, D-246/D-245 in todo/decisions.md, docs/design/brand/frontend-system.md §3 and artifacts/brand/ui/README.md, the current popover markup.js/shell.css read-only, and the on-disk gitignored assets under artifacts/brand/ui/popover-controls/. Verify: (1) eight vector concepts genuinely replace character glyphs with no shim; (2) 24-grid/1.5-stroke/currentColor/transparent background and state/color rules conform to Chorus tokens; (3) hit targets >=32x32, grip sizing, focus ring, reduced-motion/forced-colors, ARIA and role/tabindex continuity; (4) no new global token unless R1-marked; (5) copy-only detail control after verify deletion; (6) ADR §18 SUPERSEDES S15-S18 and migration/L5/L6 checklist coherent. MUST RULE: gitignored artifacts/* implementation authority; Q12 sign-off; Q13 close-hover tint strength; Q14 16px optical variants."
risk: "R1 (design authority + accessibility + brand conformance; Lead must keep the implementation dispatch gated and run gates/L5/L6 herself)"
verdict: "approve_with_conditions"
q12_signoff: "GRANTED conditionally — design concepts approved; NOT an unqualified sign-off. Conditions C1-C5 in §4 are mandatory before dispatch / in the implementation commit; if unmet, Q12 is void."
checklist:
  eight_vectors_no_shim_design_level: pass
  eight_vectors_no_shim_implementation_level: not_verified_pending_implementation
  grid_stroke_currentColor_transparent_state_tokens: pass_with_note_n4_close_hover_contrast
  hit_targets_grip_focus_reduced_motion_forced_colors_aria_role_tabindex: pass_with_notes_n2_n3_n5
  no_new_global_token_unless_r1_marked: pass
  copy_only_detail_after_verify_deletion: pass
  adr_s18_supersedes_s15_s18_and_checklists_coherent: pass_with_note_n1_header_order
  gitignored_assets_ruling: not_authoritative_see_2
  q12_q13_q14_ruled: pass
  scope_read_only_save_verdict: pass
  task_not_complete: pass
conditions_pre_dispatch:
  - "C1 — gitignored SVG is NOT implementation authority. The implementation commit must embed the exact SVG element strings in a TRACKED src module (preferred: extend ui/icons.js with the 8 popover entries, or add a popover icon factory under content/popover/, following the established generated-icons.js precedent), with an ADR §18.3 reference and source SHA-256; alternatively force-add/negate-ignore the 8 SVG + manifest into git. ADR prose geometry alone is a design spec, not a runtime authority."
  - "C2 — Keep the CURRENT stable accessible names from markup.js (钉住 / 关闭 / 最小化·还原 / 复制详情 / 窗口抓手… / 缩放手柄…) unless an explicit rename decision lands. §18.3's longer names (钉住窗口/关闭窗口) are descriptive, not a mandated rename."
  - "C3 — Close-hover tint: implement 10% --color-danger (see Q13), not 18%; add the combined-contrast row to ADR §18.4 via an append-only correction."
  - "C4 — Q14: add independent 16px optical variants before L6 (copy@16 already exists in tracked icons.js and must be reused); resize needs a purpose-drawn small-viewBox variant (a 24-grid master shown at 8px yields ~0.5px stroke)."
  - "C5 — Implementation checklist deltas must be in the dispatch order: min 32x32 button hit targets; resize hit area 24px; remove .cvn-grip font-size and .cvn-pin.is-on::after + rotate(-30deg) + opacity:.6; extend forced-colors outline-color:Highlight to .cvn-btn/.cvn-pin; extend reduced-motion 0ms to buttons/icons."
blockers: []
non_blocking_notes:
  - "N1 — Header control order is inconsistent inside the current ADR: §17.2 and §18.0 S16 state '抓手→钉住→●色点→标题→复制→关闭' (no minimize), while §18.3/§18.5 include 最小化/还原 and current markup.js:83 places it between copy and close. §18.8 L5's '头栏 5 控件 + 抓手' also double-counts the grip. Land a correction with the order 抓手→钉住→●色点→标题→复制→最小化/还原→关闭."
  - "N2 — ARIA label drift: §18.3 table says aria-label 钉住窗口/关闭窗口 while shipped markup uses 钉住/关闭; §18.6 point 2 says preserve aria-label as a behaviour contract. Tests do not assert aria-label text, so this is a spec contradiction rather than a test break — resolved by C2; record it append-only."
  - "N3 — The preview sheet does not deliver what its README/evidence claim: only popover-grip has a real-size (scale(1)) instance; the other 7 are scale(2) enlargements. Evidence §2 and popover-controls/README.md say '8 icons + 16px real-size'. Fix the preview or amend the wording."
  - "N4 — Close-hover contrast is not checked in §18.4. Composited #e06c75 over an 18% danger tint on #1b2e2a is ~3.55:1 (passes 3:1 non-text, fails 4.5:1 text); even untinted it is ~4.47:1 on --color-bg-raised (brand table's 5.27:1 is on #10201d). See Q13."
  - "N5 — Existing CSS residues that the design correctly forbids are still live: .cvn-pin.is-on{transform:rotate(-30deg)} + ::after dot + opacity:.6, .cvn-grip font-size (glyph styling), forced-colors outline override limited to .cvn-head/.cvn-resize, reduced-motion limited to .cvn-win. These are implementation deltas (C5), not defects in the design."
  - "N6 — §18.8 design-gate checkbox '若引入 --color-control-close-hover 已有 Lead R1 记录' cannot currently be satisfied: no R1 record exists and the token is a candidate only. Reword to '未引入；任何引入须先有 Lead R1 记录'."
  - "N7 — Q12 is a pre-dispatch design-lead gate, but §18.8 L6 lists it alongside Q13/Q14 as '由 L6 / design-lead 收敛'. Keep the timing distinction: Q12 now; Q13/Q14 before L6; L5/L6 still Lead/user-only."
  - "N8 — Scope/gates: HEAD is 92e0ec0 (index/dispatch only); a9d78d4 touches exactly ADR-0030 + the T-0047 evidence (2 files, Decision:/Why: present). No product code/CSS/tests/todo/status changed by this task. This verdict does not mark T-0047 complete, close D-239/D-246, or substitute for 验收 L0-L6."
reasons:
  - "Check 1 (8 vectors, no shim, PASS at design level): Independently parsed all 8 SVG files + the preview sheet (9/9 XML OK) and the manifest (JSON OK, schema chorus-popover-controls/v1, 8 items). Every icon is a real vector path/circle/rect; no <text>/<image>/<filter>/<style>/gradient/href/url(/data:/emoji in the 8 runtime sources (preview sheet's <text> is declared non-runtime). Pin/unpin and minimize/restore are FOUR independent symbols; §18.3.2/§18.3.3 explicitly forbid CSS rotate() and glyph fallback; §18.6 mandates deleting the ⋮/📌/复制/—/▢/× text nodes with no @font-face/::before fallback (L13). Current markup.js:78-84 still contains all glyphs — implementation pending, not verified here."
  - "Check 2 (grid/stroke/color/state tokens, PASS with N4): 7 of 8 icons use viewBox 24 24 / fill=none|currentColor / stroke=currentColor / stroke-width 1.5 with declared exceptions (grip 6x16 solid r=1 dots; minimize 1.75 + 1.25@.55; close 1.75; pin-on clamp 1.9 + solid head/tip). All fill/stroke values are none or currentColor; transparent backgrounds. §18.4 states map to existing ui/tokens.css tokens, all independently confirmed present in tokens.css (:11-23, :58-64, :75-80, :90). No Covenant slate/blue, rotate(-30deg), grayscale(.55), #dbeafe/#bfdbfe or verify-green is reintroduced. Contrast claims are correct for the pairs checked; the close-hover pair is missing (N4/Q13)."
  - "Check 3 (a11y/hit targets, PASS with notes): §18.5 specifies >=32x32 buttons (--btn-height-md), 4px gap in a 40px head, grip = .cvn-head minus controls (>=32px), resize visual 10px / hit 24px, :focus-visible 2px --color-focus-ring + 2px offset on head/buttons/handle, 0ms reduced-motion, forced-colors currentColor + Highlight outline + shape/ARIA/title state (no color-only), hidden instead of aria-disabled. role=toolbar/tabindex=0 on .cvn-head, role=button/tabindex=0 on .cvn-resize, aria-pressed/aria-expanded/data-popover-action preserved. Current CSS is a pre-migration state with the deltas in C5/N5. ARIA label drift resolved by C2/N2."
  - "Check 4 (no new global token, PASS): §18.7 explicitly states no new global token; close hover is color-mix() derived from existing --color-danger; --popover-identity remains the §16.1 component-local variable with a 3-token value domain; the only candidate token --color-control-close-hover is gated behind design-lead + Lead R1 and implementation is forbidden to define/hardcode it early."
  - "Check 5 (copy-only detail control, PASS): §17 deleted verify/核验整项 (no rename/migration/shim); §18.3.6/§18.6 keep 复制 as the only detail control and forbid migrating verify into copy. Independent grep of content/popover/ finds only the D-251 single named sanitization guard 'runtime-verified' in markup.js:13, which never reaches DOM — not a control. Current markup.js has the copy button and no verify control."
  - "Check 6 (§18 coherence, PASS with N1/N6/N7): §18.0 carries all four markers S15-S18 with每行 '被覆盖历史点 → 现行口径 → 详见'; §18.3.1/.3.2/.3.3/.3.5 annotate S15/S15/S15/S17; §18.9 carries Q12/Q13/Q14 and all inherited Q states; §18.8 has design-gate/L5/L6 tiers; §18.10 has Decision:/Why:. §1-§17 preserved; no inline edits. Header-order omission (N1) and two checklist wordings (N6/N7) need append-only corrections."
  - "Gitignored assets ruling (MUST RULE): git check-ignore -v shows .gitignore:15 'artifacts/*' covers ALL 8 SVG sources, the preview sheet, popover-controls/manifest.json AND popover-controls/README.md; git ls-files artifacts returns only .gitkeep and artifacts/README.md; git show --stat a9d78d4 = 2 files (ADR + evidence), zero SVG/manifest. Even the earlier 'approved' artifacts/brand/ui/icons/copy.svg and manifest/icons.json are NOT in git. The established precedent is that the gitignored source is a review artifact while the RUNTIME authority is a tracked generated module: src/desktop/renderer/ui/icons.js is tracked and embeds exact SVG element strings (its header says 'generated from artifacts/brand/ui/manifest/icons.json; do not hand-edit path data'), and includes copy at 16/20/24. Therefore on-disk SVG CANNOT be implementation authority: a fresh clone has none of it, and a dev cannot diff or verify what is shipped against an invisible file. It is acceptable as design reference/source for review; authority must be (a) ADR §18.3 (tracked, exact path data) AND (b) tracked inline SVG element strings in an implementation module, committed in the same change; or explicitly force-add/negate-ignore the 8 SVG + manifest into git. See C1."
  - "Q12 ruling: CONDITIONAL SIGN-OFF GRANTED. The eight concepts and the §18 spec are approvable; conditions C1-C5 are mandatory. No task closure, no D-239/D-246 closure, no implementation approval beyond the stated conditions."
  - "Q13 ruling (close-hover tint strength): 18% is TOO STRONG. Computed sRGB composite of #e06c75 at 18% over --color-bg-raised #1b2e2a is ~#3e3938; icon-on-fill contrast ~3.55:1 (non-text >=3:1 pass, body-text 4.5:1 fail). At 10% the fill is ~#2f3432 and contrast ~3.96:1; untinted on #1b2e2a it is ~4.47:1 (the brand table's 5.27:1 is measured on #10201d, not the popover surface). Ruling: implement 10%, and add the combined-contrast row to §18.4 with an explicit declaration of the applicable threshold. If L6 wants a stronger tint, escalate through the §18.7 --color-control-close-hover candidate + Lead R1; do not bump in place."
  - "Q14 ruling (16px optical variants): REQUIRED, as a tracked follow-up before L6. Brand system (artifacts/brand/ui/README.md §2.1) mandates independent 16/20 optical files, not scaled 24 masters (16px stroke ~1.3). The batch ships only 24 masters + a preview that does not actually show 16px instances for 7 of 8 icons (N3). Ruling: produce 16px optical variants for the 7 icons needing them (viewBox 16, stroke ~1.3; minimize main ~1.5/short ~1.1@.55; close ~1.5; pin-on clamp ~1.65); reuse the already-tracked icons.js copy@16 for popover-copy; purpose-draw resize in a small viewBox (a 24 master at 8px gives ~0.5px stroke). Grip is native 6x16 and needs no rescale. Interim scaled masters are allowed only if explicitly marked non-final; L6 cannot certify brand conformance without this."
evidence_refs:
  - "a9d78d4 (git show --stat/--format=%B: 2 files, Decision:/Why: present; HEAD 92e0ec0 adds index/dispatch only)"
  - "docs/design/0030-popover-covenant-style.md §16 (:443-569), §17 (:572-616), §18 (:618-793: §18.0 S15-S18 :625-634; §18.1-§18.2 :636-651; §18.3 :653-701; §18.4 :703-720; §18.5 :722-732; §18.6 :734-740; §18.7 :742-746; §18.8 :748-772; §18.9 :774-786; §18.10 :788-793)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0047-popover-button-art.md (:9-19 read-only check, :21-30 deliverables, :32-46 summary, :48-56 machine self-check, :58-64 gates/Q12-Q14, :66-71 Decision/Why)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/popover-buttons-art-team-d246.md (:4 user quote, :9-23 scope, :26-27 design-lead gate)"
  - "todo/decisions.md D-245, D-246 (2026-11-27 user rulings)"
  - "artifacts/brand/ui/popover-controls/{README.md,manifest.json,svg/*.svg,preview/popover-controls-sheet.svg} (independent XML/JSON parse: 9/9 SVG OK, manifest OK; forbidden-tag scan clean for the 8 runtime sources)"
  - "docs/design/brand/frontend-system.md §3.1 (:61-84) and §3.3 (:93-102); artifacts/brand/ui/README.md §2.1 (:76-80), §8 (:173-180), §10.2 (:204-216)"
  - "src/desktop/renderer/ui/tokens.css (:11-23, :58-64, :75-80, :90) and src/desktop/renderer/ui/icons.js (:1-5, copy@16/20/24)"
  - "src/desktop/renderer/shell/content/popover/markup.js (:13, :66-89) and src/desktop/renderer/shell/shell.css (:955-980) — read-only, pre-migration state"
  - ".gitignore:15 (artifacts/*) + git check-ignore -v + git ls-files artifacts (authority ruling)"
  - "AGENTS.md §0.5 L10/L13, §4 验收 L5/L6; docs/conventions/review-protocol.md (verdict/evidence discipline)"
---

# REV-T-0047 — design-lead verdict (design compliance only)

> Scope: read-only review of commit `a9d78d4`, ADR-0030 §18, the T-0047 evidence, D-245/D-246, brand system §3, current popover markup/CSS, and the on-disk gitignored assets. **Nothing was modified except this verdict file.**

> Verdict: **`approve_with_conditions`** — Q12 sign-off **conditionally granted** for the eight vector concepts and §18 spec. Zero concept blockers; five mandatory conditions **C1–C5** and eight non-blocking notes **N1–N8**. This verdict does **not** mark T-0047 complete, close D-239/D-246, approve implementation unconditionally, or substitute for 验收 L0–L6 (L5 real session and L6 user point-check remain Lead/user-only).

## 1. The six requested checks

| # | Check | Result | Decisive basis |
|---|---|---|---|
| 1 | Eight vector concepts genuinely replace glyphs, no shim | **pass at design level; implementation not verified** | 8 real SVG files independently parsed; 4 independent state symbols; §18.6 deletes text nodes with no `::before`/font fallback (L13). `markup.js:78–84` still has `⋮ / 📌 / 复制 / — / ▢ / ×` — migration is a separate implementation task. |
| 2 | 24-grid / 1.5 / `currentColor` / transparent + state/color rules | **pass (N4)** | 7× `viewBox 24 24`, declared exceptions; only `none`/`currentColor`; §18.4 states map to existing `ui/tokens.css` tokens (all confirmed present). Close-hover pair lacks a contrast row (N4, Q13). |
| 3 | Hit targets ≥32×32, grip, focus ring, reduced-motion/forced-colors, ARIA/role/tabindex | **pass (N2/N3/N5)** | §18.5 specifies all; roles/tabindex/ARIA preserved. Shipped CSS is pre-migration (C5); label drift N2; preview 16px claim N3. |
| 4 | No new global token unless R1-marked | **pass** | §18.7: no new global token; close hover `color-mix()`-derived; `--color-control-close-hover` gated behind design-lead + Lead R1. |
| 5 | Copy-only detail control after verify deletion | **pass** | §17 deleted verify with no rename/migration; §18.3.6 keeps copy as only detail control; repo grep finds only the D-251 sanitization guard, not a control. |
| 6 | §18 SUPERSEDES S15–S18; migration/L5/L6 coherent | **pass (N1/N6/N7)** | All four markers, §18.3 annotations, §18.8 three tiers, §18.9 Q states, §18.10 Decision/Why present; §1–§17 untouched. Header order and two checklist wordings need corrections. |

## 2. MUST RULE — gitignored `artifacts/*`

**Ruling: NO. The on-disk SVG source cannot be implementation authority.** It is acceptable as *design reference / review source*; authority for what ships must be tracked.

Evidence (independently verified):
- `.gitignore:15` `artifacts/*` (only `artifacts/README.md` and `.gitkeep` excepted) covers all 8 SVGs, the preview, `popover-controls/manifest.json` **and** its README. `git ls-files artifacts` returns only `.gitkeep` and `artifacts/README.md`.
- `git show --stat a9d78d4` = **2 files** (ADR + evidence), zero SVG/manifest. Even the previously approved `icons/copy.svg` and `manifest/icons.json` are not in git.
- Established precedent: `src/desktop/renderer/ui/icons.js` **is tracked** and embeds the exact SVG element strings (header: *generated from artifacts/brand/ui/manifest/icons.json … do not hand-edit path data*), including `copy@16/20/24`.

**What must be committed/embedded (C1):** either (a) keep artifacts gitignored but commit, in the same implementation change, a tracked module containing the **exact SVG element strings** for all 8 icons (preferred: extend `icons.js`, or add a popover icon factory under `content/popover/`), annotated with the §18.3 anchor and a source SHA-256; or (b) un-ignore / `git add -f` the 8 SVG sources + manifest into git so they are durable and diffable. ADR §18.3's prose geometry is a sufficient **design spec** (I verified every path is reconstructable from it) but is **not** the runtime authority and cannot substitute for a tracked shipped artifact. Dev must not fetch artifacts paths at runtime.

## 3. MUST RULE — Q12 / Q13 / Q14

- **Q12 — sign-off:** **conditionally granted**. Concepts and §18 approved; C1–C5 mandatory before dispatch / in the implementation commit. If unmet, Q12 is void. Lead still owns R1 if invoked and all gates.

- **Q13 — close-hover tint strength:** **18% is too strong; implement 10%.** Composited `#e06c75` at 18% over `--color-bg-raised #1b2e2a` ≈ `#3e3938`, icon contrast ≈ **3.55:1** (≥3:1 non-text pass, <4.5:1 text). At 10% ≈ `#2f3432` / **3.96:1**; untinted ≈ 4.47:1 (brand's 5.27:1 is on `#10201d`, not the popover surface). Add the combined-contrast row to §18.4 with the applicable threshold explicitly declared. If L6 wants stronger, use the §18.7 candidate token + Lead R1 — never bump in place.

- **Q14 — 16px optical variants:** **required before L6** (brand §2.1 mandates independent optical files, not scaled 24 masters). Produce variants for the 7 icons that need them (16 viewBox, stroke ~1.3; minimize ~1.5/1.1@.55; close ~1.5; pin-on clamp ~1.65); **reuse tracked `copy@16`**; purpose-draw **resize** in a small viewBox (24 master at 8px ≈ 0.5px stroke); grip is native 6×16, no variant. Fix the preview to actually render 16px instances (N3). Interim scaled masters are allowed only if explicitly marked non-final.

## 4. Mandatory conditions

- **C1** — tracked implementation authority for the 8 SVGs (§2 above).
- **C2** — keep the current stable accessible names (`钉住`, `关闭`, etc.); §18.3's longer names are descriptive, not a mandated rename; any rename needs its own decision.
- **C3** — close hover at 10% danger + §18.4 contrast row (Q13).
- **C4** — 16px optical variants planned/delivered before L6; reuse `copy@16`; dedicated resize variant (Q14).
- **C5** — implementation dispatch must include: ≥32×32 hit targets; resize hit 24px; remove `.cvn-grip` font-size and `.cvn-pin.is-on::after` + `rotate(-30deg)` + `opacity:.6`; extend `forced-colors` `outline-color:Highlight` to `.cvn-btn`/`.cvn-pin`; extend `reduced-motion` 0ms to buttons/icons.

## 5. Non-blocking notes

N1 header order/count inconsistency; N2 ARIA label drift; N3 preview 16px claim false for 7/8; N4 missing close-hover contrast check; N5 live CSS residues the design forbids; N6 uncheckable R1 checkbox wording; N7 Q12 timing conflated with L6; N8 scope/gates (HEAD 92e0ec0; review-only; no closure). Full text in frontmatter.

## 6. Bottom line

The art direction is sound and clearly answers D-246: real vectors, one symbol per state, brand-token states, no shim in the spec, copy-only detail control, coherent append-only supersede. The two things that must not be waved through are **authority durability** (gitignored SVG is not shipped truth) and **close-hover contrast / 16px optics** (Q13/Q14). With C1–C5 recorded in the dispatch order, the design is cleared for implementation; tasks and annotations stay open.
