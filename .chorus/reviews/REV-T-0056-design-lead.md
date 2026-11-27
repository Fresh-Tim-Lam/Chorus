---
reviewer: "design-lead"
task: "T-0056 / D-254 — design-lead narrow recheck of the IMPLEMENTATION commit; this verdict file is the sole write"
review_task: "Read-only design-compliance recheck of commit 630b0c3 ('feat(popover): T-0056/D-254 vector button group with tracked icon authority') against REV-T-0047 C1-C5, ADR-0030 §18-§19 (S19-S23), D-254, REV-T-0055, evidence/AGENT-UI-ANNOTATIONS-001/{implementation-t0056-d254.md,button-art-conditions-d254.md}. Verify tracked POPOVER_ICONS authority with 8 exact SVG strings + §18.3 anchors + source SHA-256, no runtime artifacts reads; C2 aria/role/tabindex/data hooks; C3 10% close hover with no 18%/candidate token; C4 seven 16px optical variants + copy@16 reuse + resize small-viewBox + native grip; C5 hit targets/CSS residue removal/forced-colors/reduced-motion. Also verify glyph removal without shim, 10-window manager / five-field detail / rAF / Q11 unchanged, tests non-vacuous, evidence honest, budgets ok, Q12 conditional status."
risk: "R1 (design authority + accessibility + brand conformance)"
verdict: "approve   # narrow design compliance of the IMPLEMENTATION in commit 630b0c3 only; NOT gate result, NOT task closure, NOT L5/L6, NOT a substitute for Lead/user"
checklist:
  c1_tracked_authority: pass
  c2_stable_aria_hooks: pass
  c3_close_hover_10pct: pass
  c4_16px_optics: pass_with_note_n1
  c5_hit_targets_css_cleanup: pass
  glyph_removal_no_shim: pass
  unchanged_scope_10win_fivefield_raf_q11: pass
  tests_non_vacuous: pass
  evidence_honest: pass
  budgets: pass
  lead_gates: reported_not_rerun   # dev-implementer self-report; Lead-owned L0/L1/L2/L4
  scope_read_only_save_verdict: pass
  task_not_complete: pass
blockers: []
non_blocking_notes:
  - "N1 — C4 'independent 16px optical drawing' is satisfied at the §19.4 numeric gate (viewBox 16; strokes pin 1.3 / close 1.5 / minimize 1.5+1.1@.55 / pin-on clamp 1.65 / restore 1.3 / resize 1.3). The 16px coordinates are, however, 2/3-scaled from the 24-grid masters with optically corrected stroke weights, not re-plotted from a fresh 16 grid. The evidence phrase '7 个 16px 独立绘制' is slightly generous. This is gate-conformant (stroke weight is the design-defined optical criterion) and non-blocking; L6 remains the legibility point-check."
  - "N2 — Gates (161/1158 tests exit 0; typecheck/build/check exit 0; WARN 25 unchanged, no re-baseline) are DEV-IMPLEMENTER self-report in implementation-t0056-d254.md §3. Design-lead did NOT re-run them (L2 Lead-owned). Budgets were independently recomputed here (shell.css 1989 / icons.js 57 / markup.js 98 / test 244) and match. Lead must still paste own L0/L1/L2/L4 output."
  - "N3 — Q12: the DESIGN-COMPLIANCE conditions C1-C5 attached by REV-T-0047 are now landed and verified by this recheck; the design-side conditionality is discharged. This does NOT make Q12 an unconditional approval or close T-0047/T-0055/T-0056 / D-239/D-246: Lead 验收 L5 (gate paste, real session) and user 验收 L6 point-check remain owed and cannot be substituted by an agent."
  - "N4 — Working tree carries unrelated uncommitted bookkeeping (jsonl/memory/trajectory); none of the four reviewed implementation files or the evidence are modified. Verdict is scoped strictly to tracked state at commit 630b0c3."
reasons:
  - "C1 tracked authority (PASS): icons.js:2 + :50-57 add a separate exported POPOVER_ICONS with exactly 8 keys (grip/pin/pin-on/minimize/restore/close/resize/copy), each carrying anchor §18.3.1-.6 and sha256. All 8 SHA values match implementation-t0056-d254.md §2 and button-art-conditions-d254.md §2; I independently recomputed Get-FileHash SHA-256 from the 8 on-disk SVGs + manifest.json — 9/9 match byte-for-byte. The embedded 24-grid master element strings are byte-exact inner elements of those SVGs (verified against raw SVG bytes); e.g. pin '<circle cx=15.6 cy=8.4 r=2.6/><path d=M13.7 10.3 8.4 15.6/><path d=m11.6 10.4 2 2>', close 'M7 7 17 17 / M17 7 7 17' at 1.75, minimize 1.75/1.25@.55. POPOVER_ICONS is NOT in ICONS: iconNames() stays 44, existing snapshot path data untouched. markup.js:6 imports only getPopoverIcon from tracked ui/icons.js; no fetch/readFileSync/require/import(/artifacts read in markup.js or icons.js (verified by regex scan); the only artifacts/brand string is the icons.js:1 provenance comment. Fresh clone renders all 6 controls from tracked strings alone (test asserts svgCount=6)."
  - "C2 accessible names + hooks (PASS): markup.js:86-96 preserves all six shipped names verbatim (窗口抓手：按住拖动，Alt 加方向键移动 / 钉住 / 复制详情 / 最小化·还原 / 关闭 / 缩放手柄：按住拖动，Alt 加方向键调整尺寸) with no long-name rename; role=toolbar+tabindex=0 on .cvn-head, role=button+tabindex=0 on .cvn-resize, aria-pressed / aria-expanded / aria-hidden=true on SVGs / data-popover-action / data-testid / class / title all intact; pin-on and restore are per-state symbol swaps, not renames."
  - "C3 close hover (PASS): shell.css:965 '.cvn-close:hover, .cvn-close:focus-visible { background: color-mix(in srgb, var(--color-danger) 10%, transparent); color: var(--color-danger); }'. Repo-wide scan of shell.css: no '18%', no '--color-control-close-hover', no other close-tint token. --color-danger=#e06c75, --color-bg-raised=#1b2e2a (tokens.css:10/21) — the 10% composite/≈3.96:1 non-text claim in §19.3 is unchanged and not re-claimed as text 4.5:1."
  - "C4 16px optics (PASS, N1): 7 non-grip controls each carry a 16px variant (viewBox 16, display [16,16]); strokes match §19.4 mandate (pin 1.3; close 1.5; minimize 1.5 main / 1.1@.55 short; pin-on clamp 1.65; restore 1.3; resize 1.3). copy@16 reuses the exact ICONS['copy']['16'].elements array reference (identity, not a copy). resize adds purpose-drawn 8px small viewBox (M2.5 5.5 5.5 2.5 + m4.5 5.5 1-1) distinct from the 24 master, plus 16 and 24; grip has only native 6x16. Tests assert all of this (T-0056 test :169-201) and that 16px elements != master elements."
  - "C5 hit targets + CSS cleanup (PASS): shell.css:963 .cvn-btn/.cvn-pin and :965 .cvn-close get min-width/min-height var(--btn-height-md)=32px; :972 .cvn-resize hit var(--btn-height-sm)=24px with 10px visual on .cvn-resize .cvn-icon (--space-5=10px, identity border relocated there). Diff confirms deletion of .cvn-grip font-size, .cvn-pin{opacity:.6}, .cvn-pin.is-on{transform:rotate(-30deg);opacity:1}, .cvn-pin.is-on::after; no residue left in popover CSS. :978 forced-colors outline-color:Highlight extended to .cvn-btn/.cvn-pin; :977 reduced-motion transition:0ms extended to .cvn-btn/.cvn-pin/.cvn-icon; :959 focus ring 2px --color-focus-ring + 2px offset on head/buttons/handle unchanged. t0041 :288 moves one structural identity-border assertion from .cvn-resize to .cvn-resize .cvn-icon — honest, D-241 semantics intact."
  - "Glyph removal / no shim / unchanged scope (PASS): markup diff removes all six text glyphs (⋮ 📌 复制 — ▢ ×) with no ::before/@font-face/character fallback (popover scan clean; test :143-153). Commit touches only 6 files (evidence + markup.js + shell.css + icons.js + 2 tests); manager.js / state.js / geometry.js / frame.js untouched → 10-window manager and five-field DECLARED_FIELDS unchanged; rAF coalescing lives in frame.js:1/3 unchanged; Q11 12% identity tint at shell.css:957 unchanged; no z-index:49, no cvn-guide, no new global token."
  - "Budgets / tests / evidence (PASS): shell.css 1989 (≤1991, net -2), icons.js 57 (≤59), markup.js 98 (≤300), t0056 test 244 (≤400); content/ and content/popover/ each still 10 direct .js. The 14 new tests are non-vacuous — they assert 8 exact anchors/SHAs/master element strings, glyph absence, 10% rule with no 18%, every residue deletion, all a11y hooks and all budgets, and would fail on regression. implementation-t0056-d254.md §1-§6 is accurate and honestly framed (implementation record, not acceptance / not design-lead recheck / Q12 conditional / tasks open / L5-L6 not substituted); commit message carries Decision:/Why: (L10)."
evidence_refs:
  - "git show --stat/--format=%B 630b0c3 (6 files; Decision:/Why: present); git log (HEAD d6f7989 dispatch recheck; 630b0c3 directly below); git status --short (no reviewed file modified)"
  - "src/desktop/renderer/ui/icons.js:1-2, :48-57 (getIcon/iconNames unchanged 44; POPOVER_ICONS 8 entries, getPopoverIcon)"
  - "src/desktop/renderer/shell/content/popover/markup.js:6, :8-14, :85-97 (vectorIcon; 6 aria-labels; roles/hooks; glyph→SVG diff)"
  - "src/desktop/renderer/shell/shell.css:957, :959-965, :972-973, :977-978 (hit sizes, 10% tint, residues deleted, a11y extensions, Q11 tint)"
  - "src/desktop/renderer/ui/tokens.css:10/21/39/41/44/89/90 (--color-bg-raised, --color-danger, --space-3/5/8, --btn-height-sm/md)"
  - "git show --format= 630b0c3 -- markup.js/shell.css/t0041 (exact diff; t0041 single assertion relocated)"
  - "tests/unit/t0056-popover-vector-icons.test.ts:1-244 (14 tests, non-vacuous); t0041 test :285-290"
  - "Get-FileHash SHA-256 on artifacts/brand/ui/popover-controls/svg/*.svg (8) + manifest.json → 9/9 match evidence + icons.js; raw SVG bytes vs embedded 24-grid master strings byte-compared"
  - "evidence/AGENT-UI-ANNOTATIONS-001/implementation-t0056-d254.md:1-60; button-art-conditions-d254.md:1-131 (source SHAs, C1-C5 gate, T-0055 map)"
  - "docs/design/0030-popover-covenant-style.md §18 (:618-793), §19 (:795-927; §19.1 C1 :814-823, §19.2 C2 :825-836, §19.3 C3 :838-850, §19.4 C4 :852-861, §19.5 C5 :863-871, §19.7/§19.8 :881-920)"
  - "REV-T-0047-design-lead.md frontmatter C1-C5 (:20-25), Q12/Q13/Q14 (:89-95); REV-T-0055-design-lead.md (:1-75); D-254 (todo/decisions.md:248)"
  - "AGENTS.md §0.5 L2/L10/L12/L13 + §4 验收 L0-L6; docs/conventions/review-protocol.md (review ≠ acceptance)"
---

# REV-T-0056 — design-lead verdict (narrow recheck of the T-0056 implementation)

> Scope: read-only design-compliance recheck of commit `630b0c3` against ADR-0030 §18–§19, D-254, `REV-T-0047` conditions C1–C5, `REV-T-0055`, and the D-254 evidence. **Nothing was modified except this verdict file.**

> Verdict: **approve** for the narrow design compliance of the implementation in `630b0c3`. Zero blockers; four non-blocking notes N1–N4. This is **not** a gate result, **not** task closure, **not** L5/L6, and does **not** by itself make Q12 unconditional. It does not close T-0047 / T-0055 / T-0056 or D-239 / D-246, and does not substitute for 验收 L0–L6 (L5 real session and L6 user point-check remain Lead/user-only).

## 1. Requested checks

| # | Check | Result | Decisive basis |
|---|---|---|---|
| C1 | Tracked `POPOVER_ICONS`, 8 exact SVG strings, anchors + SHA-256, no runtime artifact read | pass | `icons.js:50-57`: 8 entries, anchors §18.3.1–.6, 8 SHA matching evidence; 9/9 hashes recomputed from disk; 24-grid masters byte-exact to source SVGs; `markup.js` imports only tracked `getPopoverIcon`; `iconNames()` still 44 |
| C2 | Stable aria labels + role/tabindex/ARIA/data hooks | pass | `markup.js:86-96` six names verbatim; all roles/tabindex/aria-pressed/expanded/data-*/testids preserved; no rename |
| C3 | Close hover 10%, no 18% / candidate token | pass | `shell.css:965` 10% danger `color-mix`; repo-wide scan clean of `18%` / `--color-control-close-hover` |
| C4 | 7× 16px optics, `copy@16` reuse, resize small-viewBox, native grip | pass (N1) | 7 variants with §19.4 stroke budget; copy@16 array-identity reuse; resize purpose-drawn 8px; grip native 6×16 only |
| C5 | ≥32×32 / resize 24 / residue deletion / forced-colors / reduced-motion | pass | `shell.css:963/965/972/977/978`; four residues deleted in diff; identity border relocated to `.cvn-resize .cvn-icon` |
| — | Glyphs removed, no shim; manager/five-field/rAF/Q11 unchanged | pass | popover scan clean; commit touches 6 files only; `frame.js` rAF intact; Q11 12% tint at `:957` intact |
| — | Tests non-vacuous; evidence honest; budgets ok | pass | 14 asserting tests; evidence §1-§6 accurate and bounded; 1989/57/98/244 all within budget |

## 2. Assessment

`630b0c3` is a faithful implementation of the §19 gate. The two conditions most likely to be waved through are handled with real evidence:

- **Authority (C1):** the 8 SVGs are embedded as tracked, diffable strings in a *separate* `POPOVER_ICONS` export (leaving the 44-icon snapshot untouched), each bound to its §18.3 anchor and source SHA-256. I did not take the evidence's word for the hashes: all 9 (8 SVG + manifest) recompute from the on-disk gitignored sources byte-for-byte, and the embedded 24-grid master strings are the exact inner elements of those SVGs. `markup.js` reads only the tracked module — no `fetch` / `readFileSync` / dynamic `import` / artifacts path. A fresh clone renders all six controls from tracked strings.
- **Contrast / optics (C3/C4):** the close hover is exactly 10% with no 18% or candidate token anywhere; the 16px variants carry the mandated stroke weights, `copy@16` is reused by array reference, and resize gets a purpose-drawn small viewBox while grip stays native. The geometry of the 16px variants is derived by scaling the 24 masters with corrected stroke weights (N1) — conformant to the written gate, whose optical criterion is stroke weight, but L6 must still judge legibility.

The accessibility contract (C2) and the mechanical cleanup (C5) are complete: all six stable names and every role/tabindex/aria/data hook survived the glyph→SVG swap, all four forbidden CSS residues are gone, hit targets and the forced-colors/reduced-motion extensions are in place, and the one `t0041` assertion move is honest and semantics-preserving. Glyphs are gone with no shim (L13), and the 10-window manager, five-field detail, rAF coalescing and Q11 tint are untouched.

## 3. Boundary of this verdict

Per `docs/conventions/review-protocol.md` and `AGENTS.md` §0.5 L2/L10/L12/L13 + §4 验收 L0–L6, this approves **only the narrow design compliance of the implementation in commit `630b0c3`**. The design-compliance conditions C1–C5 previously attached to Q12 are now landed and verified here, so the design-side conditionality is discharged. It does not re-run any gate (the recorded 161/1158 tests, typecheck/build/check and WARN 25 remain Lead-owned L0/L1/L2/L4 self-report until Lead pastes output), does not convert Q12 into an unconditional approval, and does not close tasks or substitute for 验收 L5 (Lead, real session) and 验收 L6 (user point-check). 

**No task was marked complete, and nothing was modified except this verdict file.**
