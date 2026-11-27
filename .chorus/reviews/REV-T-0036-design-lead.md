---
reviewer: "design-lead"
task: "T-0036 / D-239 — design-lead review only; nothing modified except this verdict"
review_task: "Independent read-only design review of commit f4be885 ('design(ui): Covenant-style draggable popover ADR and evidence'), docs/design/0030-popover-covenant-style.md, evidence/AGENT-UI-ANNOTATIONS-001/t0036-covenant-popover-design-evidence.md and evidence/AGENT-UI-ANNOTATIONS-001/popover-redesign-d239.md, against tool/covenant/viewer/covenant.html (source anchors), todo/decisions.md D-229/D-236/D-237/D-239, prior popover reviews REV-T-0030 / REV-T-0034 / REV-T-0035, docs/conventions/review-protocol.md and AGENTS.md L10/L13. Verify: (1) Covenant visual language specified with exact tokens/measurements; (2) revolutionary replacement not patch tuning (L13); (3) drag-to-move mandatory with grab handle, setPointerCapture, 3px threshold, click-vs-drag, post-drag guard, viewport clamping, keyboard fallback; (4) resize/minimize/pin/unpin state semantics honest; (5) content and a11y rules coherent; (6) open questions Q1-Q7 listed; (7) no product code touched."
risk: R1 (design baseline replacement for a user-rejected interaction; Lead must run gates and L5/L6 herself)
verdict: approve
checklist:
  covenant_visual_language_exact_tokens_and_measurements: pass
  revolutionary_replacement_not_patch_l13: pass
  drag_mandatory_handle_capture_threshold_click_vs_drag_guard_clamp_keyboard: pass
  resize_minimize_pin_unpin_state_semantics_honest: pass
  content_and_a11y_rules_coherent: pass_with_notes
  open_questions_q1_q7_listed: pass
  no_product_code_touched: pass
  decision_why_commit_l10: pass
  scope: pass
  evidence: pass
  task_not_complete: pass
blockers: []
non_blocking_notes:
  - "N1 — keyboard fallback is tagged '(if feasible)' in ADR §4.6 yet the same bullet calls it '可访问性必需的等价路径，不是可选装饰' and §10 lists it as a required acceptance checkbox. Delete the '(if feasible)' qualifier before implementation so it cannot be read as optional (the user checklist treats keyboard fallback as mandatory)."
  - "N2 — content/a11y coherence residue: ADR §6 lists '回收桶（有删除项时才出现）' while §8 declares '详情窗只读 / 不新增写回', and §7.5 cites aria-expanded for '折叠表单/整条边' although '整条边' exists only in Covenant's edge-annotation UI and is absent from the Chorus content layout (§6). Clarify the trash as a read-only view of already-deleted records with no restore/write action, and drop the '整条边' clause from Chorus a11y wording."
  - "N3 — decision-trace gap: ADR §关联 (line 7) lists D-215/D-218/D-220/D-229/D-236/D-239 but omits D-237, the user ruling '我们不做兼容，一律革命式' that backs the L13 revolutionary replacement. Substance is present (§1/§8/§9/§12 cite L13 and 革命式替换); add D-237 to the trace for L10 machine-checkability."
  - "N4 — process observation: board.jsonl line 77 already records T-0036 as status=completed by the executor (visual-designer) before the review gates. Per L2 self-report is not acceptance; this verdict does not change task status and Lead must keep T-0036 open until the sibling gates and 验收 L5/L6 are done."
  - "N5 — source-variant pinning: ADR §2.2 correctly takes the 2px border from the multi-window class .cvn-win (covenant.html:123), whereas the single primary #inspector (covenant.html:38) uses 1px. This is the right variant for a D-236 program-level multi-window popover, but state it explicitly so implementation does not mix the two."
  - "N6 — gates/acceptance: commit contains design + evidence only; no implementation is claimed and L5 real GUI / L6 user point-check remain outstanding. Review ≠ acceptance; this verdict does not substitute for 验收 L0–L6, the R1 gate, or the visual-designer/dev-reviewer verdicts."
reasons:
  - "Check 1 (Covenant visual language, PASS): ADR §2.1–§2.7 specifies tokens (--bg #f8fafc, --panel #fff, --ink #0f172a, --muted #64748b, --line #cbd5e1, --accent #2563eb, --danger #dc2626), font stack 14px/1.5 -apple-system..., window chrome 360px / max-width calc(100vw-24px) / max-height calc(100%-24px) / border 2px solid / radius 10px / box-shadow 0 14px 36px rgba(15,23,42,.2), header 38px with linear-gradient(#f8fafc,#f1f5f9) overwritten per-window to linear-gradient(90deg, rgba(color,.16), #f8fafc 62%) plus inset 4px 0 0 0 color bar, .grip 14x16 radial-gradient(#94a3b8 1px,transparent 1.3px)/5px 5px/opacity .75, 9px win-dot, 8-color palette, guide stroke 1.5/dash 5 4/opacity .85 at z-index 15, node.hl stroke-width 2.5!important, z-index 20+(++zSeq%1000). I independently read covenant.html at the cited anchors (:9, :12, :38, :40–51, :74–93, :123–131, :152–169, :288–306, :522–537, :617–627, :659–670, :1187–1218) and every cited value matches the source byte-for-byte."
  - "Check 2 (L13 revolutionary replacement, PASS): ADR §1 states T-0035's current popover cannot be a visual baseline and forbids 加一点阴影/换个颜色 patching; §8 non-goals forbid tweaking T-0035 and copying whole CSS/JS; §9/§12 align with D-237 and L13. Evidence §38 restates the patch ban. This answers the user's '样式不好' as a design rework with a single re-checkable source, not cosmetic tuning."
  - "Check 3 (drag-to-move, PASS with N1): ADR §4 makes drag hard-required with (1) header-minus-controls grab handle + .grip dots + grab/grabbing cursor; (2) setPointerCapture(pointerId) released on pointerup/pointercancel/lostpointercapture; (3) 3px Manhattan threshold |dx|+|dy|>3; (4) click-vs-drag: sub-threshold pointerup = activate/raise only, no move and no header click action; (5) 260ms pointer seal covering post-release pointerenter/click; (6) viewport clamping with explicit left∈[8,W-viewW-8], top∈[8,H-viewH-8], shrink-to-viewport-16 for oversized windows, lower bound first; (7) keyboard Alt+arrows 16px / Shift+Alt+arrows 64px with aria-live. All map to Covenant source (:1187–1218 threshold 3, draggingWin, SUPPRESS_AFTER_DRAG_MS=260) except the deliberate clamping difference, which is disclosed in Q1. N1: '(if feasible)' should be removed."
  - "Check 4 (state semantics honesty, PASS): ADR §3 keeps the five D-229/D-236 states, splits lifecycle (mutually exclusive) from capability (stackable), and explicitly marks hover/unpinned/pinned as directly present in Covenant while minimized/resizable are Chorus extensions (Covenant only has nav-collapsed and textarea{resize:vertical}); §5 repeats that resize is new, not borrowed. Evidence §36 repeats the honest labelling. D-236 program-level-infrastructure ownership (D-236 R20) is preserved in §3.4, and Q22/persistence is left open per D-236. No borrowed claim is overstated."
  - "Check 5 (content/a11y coherence, PASS with N2): ADR §6 restricts fields to provable records, requires '未记录' for gaps, forbids model-thought/tool-process fabrication and desensitizes evidence paths; §7 gives role=dialog + aria-modal=false, focus-in on click / no focus steal on hover / focus return on close, 4.8:1 AA body contrast, 2px accent focus ring, aria-pressed/expanded/hidden, Esc on unpinned only, prefers-reduced-motion and forced-colors. Internally coherent except the two residue items in N2."
  - "Check 6 (Q1–Q7, PASS): ADR §11 enumerates Q1 clamp-vs-Covenant, Q2 persistence (D-236 Q22), Q3 280x200 min size, Q4 minimize shape, Q5 handle visibility, Q6 control set, Q7 z-index band, each with a proposed answer and impact; evidence §44–46 restates all seven. None is silently answered as fact."
  - "Check 7 (no product code, PASS): git show --stat f4be885 = exactly docs/design/0030-popover-covenant-style.md (+220) and evidence/AGENT-UI-ANNOTATIONS-001/t0036-covenant-popover-design-evidence.md (+50); no src/, tests/, CSS, todo, decisions, task status, index or prior evidence. The docs/design/README.md index line for 0030 was added in a separate later commit c5d3f79d, so the evidence's '未改 README' claim is accurate for f4be885 itself. Commit message carries Decision:/Why: (L10), verified in git show."
  - "Prior reviews consulted: REV-T-0030 (D-237 no-compat revolutionary replacement), REV-T-0034 visual-designer/dev-reviewer (N1 anchor retention, N2 single 120ms hover-close timer; L13 single lifecycle; L5/L6 residuals), REV-T-0035 design-lead (authority/audit verdict, no closure). The new ADR does not contradict those source-level findings; it replaces the rejected visual baseline rather than layering on it, and keeps the 120ms hover/3px/260ms vocabulary consistent."
evidence_refs:
  - "f4be88589468b31af069fd1ed8c2ca2cf8ebe7ea (git show --stat/--format=fuller; 2 files, Decision:/Why: present)"
  - "docs/design/0030-popover-covenant-style.md (§1 L13 :11; §2 :15–78; §3 states :80–99; §4 drag :101–113; §5 resize :115–124; §6 content :126–144; §7 a11y :146–154; §8 non-goals :156–164; §10 checklist :172–201; §11 Q1–Q7 :203–213; §12 Decision/Why :215–220)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0036-covenant-popover-design-evidence.md (:12 anchors, :19–30 extracted facts, :32–38 tradeoffs, :40–42 untouched boundary, :44–46 Q1–Q7, :48–50 boundary statement)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/popover-redesign-d239.md (:9–19 L6 failure + five requirements, :23–25 not a patch, drag mandatory)"
  - "tool/covenant/viewer/covenant.html (independent source verification: :9 tokens, :12 font, :38 #inspector 1px vs :123 .cvn-win 2px, :40–51 header/grip/pin, :74–93 typography, :127 win-dot, :128–131 guides/highlight, :288 palette, :290 HOVER_CLOSE_MS=120, :298 SUPPRESS_AFTER_DRAG_MS=260, :304–306 hoverColorMemo 400ms, :522–537 positionWin clamp, :617–627 paintWin, :659–670 activateWin z-index, :1187–1218 drag with :1209 no-clamp comment)"
  - "todo/decisions.md (D-229 :223, D-236 :230, D-237 :231, D-239 :233)"
  - ".chorus/reviews/REV-T-0030-design-lead.md, REV-T-0034-visual-designer.md, REV-T-0034-dev-reviewer.md, REV-T-0035-design-lead.md"
  - ".chorus/tasks/board.jsonl (:75–77 T-0036 created/claimed/completed — executor self-report, see N4)"
  - "docs/design/README.md (:40 0030 entry added by c5d3f79d, after f4be885)"
  - "docs/conventions/review-protocol.md (:48–68 verdict format, :82 review ≠ acceptance); AGENTS.md §0.5 L10/L13, §4 验收 L5/L6"
---

# REV-T-0036 — design-lead verdict (design compliance only)

> Scope: read-only review of commit `f4be885`, ADR-0030, the T-0036 design evidence and the D-239 rejection note, independently source-checked against `tool/covenant/viewer/covenant.html`, against D-229/D-236/D-237/D-239 and prior popover reviews. **Nothing was modified except this verdict file.**
> Verdict: **approve** for design compliance. Zero blockers; all seven requested checks pass. Six non-blocking notes N1–N6; watch **N1** (remove "(if feasible)" from keyboard fallback), **N2** (read-only trash / stale "整条边" a11y clause), **N3** (add D-237 to the decision trace) and **N4** (board already self-reports completed). This verdict does **not** mark T-0036 complete, close D-239, resolve any annotation, or substitute for 验收 L0–L6 — especially L5 real GUI and L6 user point-check.

## 1. Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Covenant visual language with exact tokens/measurements | pass | ADR §2.1–2.7; every cited value independently verified against covenant.html :9/:12/:40–51/:74–93/:123–131/:288/:617–627/:666 (details in reasons). |
| 2 | Revolutionary replacement, not patch tuning (L13) | pass | ADR §1/§8/§9/§12 + evidence §38: T-0035 baseline explicitly rejected, no recolor/shadow patch, no whole CSS/JS copy. |
| 3 | Drag mandatory: handle, capture, 3px, click-vs-drag, guard, clamp, keyboard | pass (N1) | ADR §4.1–§4.7; Covenant :1187–1218 confirms threshold 3 + 260ms seal; clamping is a disclosed deliberate difference (Q1). |
| 4 | Resize/minimize/pin/unpin semantics honest | pass | ADR §3 (borrowed vs extension explicitly separated) + §5 (resize = new, not borrowed) + evidence §36; D-236 program-level ownership retained, Q22 open. |
| 5 | Content and a11y rules coherent | pass (N2) | ADR §6 field discipline + §7 focus/aria/contrast/motion rules cohere, except the two residue items in N2. |
| 6 | Q1–Q7 listed | pass | ADR §11 table with proposal + impact; evidence §44–46 restates all seven; no silent pre-answer. |
| 7 | No product code touched | pass | `git show --stat f4be885` = exactly 2 files (ADR + evidence); no src/tests/CSS/todo/index; Decision:/Why: present (L10). |

## 2. Independent source verification (check 1)

I read the referenced `covenant.html` ranges directly rather than trusting the ADR's transcription. All values match: `:9` seven tokens; `:12` font stack; `:40` 38px header, `linear-gradient(#f8fafc,#f1f5f9)`, `padding:0 10px`, `gap:6px`, `cursor:grab`, `user-select:none`; `:44` 14×16px `.grip` with `radial-gradient(#94a3b8 1px,transparent 1.3px)` / `5px 5px` / `opacity:.75`; `:48–51` pin states incl. `rotate(-30deg)` + `box-shadow:0 0 0 2px #bfdbfe` + `::after` dot; `:123` `.cvn-win` 360px / 2px border / 10px radius / `0 14px 36px rgba(15,23,42,.2)`; `:127` 9px win-dot; `:128–131` guide z-index 15 / `pointer-events:none` / `stroke-width:1.5` / `stroke-dasharray:5 4` / `stroke-opacity:.85` / `stroke-width:2.5!important` highlight; `:288` eight-color palette; `:290` `HOVER_CLOSE_MS=120`; `:298` `SUPPRESS_AFTER_DRAG_MS=260`; `:304–306` 400ms hover-color memo; `:617–627` `paintWin()` border/header/inset-bar/same-color gradient; `:666` `20 + (++zSeq % 1000)`; `:1187–1218` left-button-only drag with `preventDefault+stopPropagation`, `sx/sy/l/t/moved`, `|dx|+|dy|>3`, `draggingWin`, 260ms seal, and `:1209` explicit no-clamp comment. Variant note N5 applies.

## 3. Design blockers

None. The design baseline is concretely and verifiably anchored to Covenant; L13 replacement is explicit; drag-to-move is fully specified including all seven named sub-mechanisms; state semantics are honest about borrowed vs extended; content/a11y rules are coherent apart from the two disclosed residue items; Q1–Q7 are open with proposals; no product code was touched.

## 4. Non-blocking notes (Lead to action before implementation / at closure)

- **N1** — In §4.6 delete "(if feasible)"; the same bullet already calls keyboard fallback mandatory and §10 pins it as an acceptance item. Leaving the qualifier invites an implementer to drop it.
- **N2** — In §6 clarify the "回收桶" as a read-only display of already-deleted records with no restore/write action (consistent with §8 "详情窗只读"), and in §7.5 remove "整条边" — that is a Covenant edge-annotation control, not part of the Chorus detail layout in §6.
- **N3** — Add D-237 to ADR §关联/§1/§12 decision trace; L13 is cited, but the user's explicit "不做兼容，一律革命式" ruling should be machine-checkable in the commit's basis.
- **N4** — `board.jsonl:77` records T-0036 as `completed` by the executor before review. Keep the task open until this design-lead gate, the visual-designer/dev-reviewer gates and 验收 L5/L6 are done; self-report is not acceptance (L2).
- **N5** — Pin the 2px border variant to `.cvn-win` (`:123`) and note that primary `#inspector` (`:38`) is 1px; implementation must not mix them. The ADR already cites :123–126, so this is an explicitness improvement only.
- **N6** — Re-run 验收 L0–L4 yourself if/when implementation lands; L5 real DSH GUI and L6 user point-check remain owed and Agent self-report cannot substitute. Collect sibling verdicts; do not mark T-0036 complete on this approval alone.

## 5. Boundary of this verdict

Per `docs/conventions/review-protocol.md` and AGENTS.md, this approves **design compliance only**. It does not replace 验收 L0–L6 — especially 验收 L5 (real DSH GUI) and 验收 L6 (user point-check) — nor the R1 gate. No implementation, runtime behavior, drag feel, clamping in a real viewport, or accessibility equivalence is proven by this review. D-239 stays open and T-0035 L6 stays failed until the rework is re-reviewed and accepted by the user. **T-0036 was not marked complete by this review.**
