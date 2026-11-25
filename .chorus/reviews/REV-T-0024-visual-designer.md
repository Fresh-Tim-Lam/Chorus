---
reviewer: "visual-designer"
task: "T-0024"
review_task: "D-217 + D-218 — four honest tools states legible and distinct; tools buttons/rows do not clutter the overview; click detail popover opaque, read-only, z-index above content, portaled to avoid clipping, existing tokens only, escape/outside lifecycle; no regression to hidden edges / history bar / result band / composer / hover detail; shell.css 1995<=1998 and no new token. Explicit L6 assessment of collapse-threshold deferral and short-window placement."
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
  four_states_legible_distinct: pass
  no_overview_clutter: pass
  popover_opaque_readonly_above_content: pass
  portal_avoids_clipping: pass
  escape_outside_lifecycle: pass
  existing_tokens_only: pass
  css_1995_le_1998: pass
  collapse_threshold_deferral: "accepted — explicit L6 item, see §1"
  short_window_placement: "accepted with residual — explicit L6 item, see §2"
reasons:
  - "Four states are mutually exclusive and textually distinct: present='Tools · N' + real buttons; explicit-none='未声明可调用 tools'; unknown='未声明（unknown）'; failed='读取失败，稍后重试；不伪造工具。'/'读取中…'. Only PRESENT emits data-tool-id buttons; data-tools-state gives a stable hook. All use the established .detail-subhead/.content-note treatment — no new visual language (agent-tools.js:16-22,48-64)."
  - "Clutter contained: non-PRESENT states emit a single header line and no list; PRESENT uses a flex-wrap chip row, max-width 220px + ellipsis + title tooltip. Placement is inside [data-agent-detail-panel=overview] immediately after .detail-fields and before the session panel; no new tab and no fetch/polling. With no authoritative source (Q1 open) every agent currently renders one unknown line (agent-tools.js:58-65; agent-detail-content.js:216-224)."
  - "Popover is opaque (--color-bg-raised + border + --shadow-2), strictly read-only (five text fields, no controls, pointer-events:none), and z-index 42 sits above all content layers (<=20) and above the D-205 history overlays (40/41), consistent with that overlay family. Portal is appended to document.body with display:contents and a position:fixed child, so ancestor overflow cannot clip it (agent-tools.js:78-102; shell.css:947-955)."
  - "Lifecycle is complete: Escape hides; outside document click hides; resize and capture-phase scroll hide; stop() detaches every listener and removes the portal; destroy() calls stopToolDetail?.(). The getter closure reads the stable const node.tools of this mount, so no stale-agent lookup (agent-tools.js:83-133; agent-detail-content.js:213,241,265)."
  - "No regression: the diff is surgical — one appended import, one ${agentToolsMarkup(node.tools)} insertion, one mountToolDetail call, one stopToolDetail in destroy(). [hidden] handling, historyBar/resultBand gating, session composer, and the history hover-detail re-export are untouched; the two collapsed .detail-fields rules are declaration-identical (agent-detail-content.js:225-241,262-267; shell.css:942-946)."
  - "Ratchet/tokens: shell.css 1998 -> 1995 (<=1998, net -3); agent-detail-content.js 267 -> 267 (unchanged); agent-tools.js 133 (<=300). Every var() used (--color-border, --radius-md, --color-bg-raised, --color-text-primary, --fs-xs, --shadow-2, --color-text-disabled) is pre-existing in ui/tokens.css or shell.css; no new token or new design language."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0024-agent-tools-display.md (:9-12,13-23,25-38,40-44,60-64)"
  - "docs/design/0027-agent-tools-display.md (:14-42,82-93,95-114,158-166,171-183)"
  - "src/desktop/renderer/shell/content/agent-tools.js (:16-22,28-38,48-65,68-80,83-133)"
  - "src/desktop/renderer/shell/content/agent-detail-content.js (:202-267)"
  - "src/desktop/renderer/shell/shell.css (:942-955,1134,1140,1910,1957)"
  - "src/desktop/renderer/ui/tokens.css (:76,82,85)"
  - "git diff 1fd02d8..HEAD (read-only) for the three declared files; single product commit e243c75; HEAD inspected = 1fe178e"
  - "docs/conventions/review-protocol.md (:38-45,46-68,82)"
  - ".chorus/reviews/REV-T-0017-visual-designer.md (house format / L5-L6 boundary ruling)"
---

# REV-T-0024 — visual-designer verdict

> Scope: visual/style compliance only. **Nothing was modified** — no product JS, CSS, test, evidence, design doc, task status or earlier review was touched; only this review file was written.
> Inputs: `evidence/AGENT-UI-ANNOTATIONS-001/t0024-agent-tools-display.md`, `docs/design/0027-agent-tools-display.md` (ADR-0027), and the read-only `git diff 1fd02d8..HEAD` for `agent-tools.js`, `agent-detail-content.js`, `shell.css`. The range contains exactly one product commit (`e243c75`); HEAD inspected = `1fe178e`.
> Verdict: **approve** at source / CSS / markup level. This does **not** mark T-0024 complete, does **not** close the annotation, and does **not** substitute 验收 L5 (real GUI) or L6 (user 点检). Gates are taken from the evidence's implementer report (test / typecheck / build / check all PASS); I did not re-run them, and produced no DOM harness or screenshot — appearance is inferred from exported markup and static CSS, not pixels. Per `docs/conventions/review-protocol.md`: 评审通过 ≠ 验收通过.

## Requested checks

| # | Check | Result | Decisive evidence |
|---|---|---|---|
| 1 | Unknown / none states legible and distinct | **pass** | `resolveToolsView()` yields four non-equivalent messages and a `data-tools-state` hook; only PRESENT builds buttons, so no fake tool is clickable in the three non-present states (`agent-tools.js:48-65`). Both "未声明…" variants share the muted `.content-note` style by ADR design (no new colour/icon language) — distinct by text, flagged for L6 perception in §3 |
| 2 | Tools buttons / rows do not clutter overview | **pass** | Empty/failed/unknown emit header only (`list = ''`); PRESENT is one flex-wrap row with 220px max + ellipsis + `title` (`agent-tools.js:59-65`; `shell.css:947-950`). Section sits after `.detail-fields` inside the overview panel only; no fourth tab, no API/polling (`agent-detail-content.js:216-224,231-233`) |
| 3 | Popover opaque, read-only, above content, portaled | **pass** | `background:var(--color-bg-raised)` + border + `--shadow-2`; five text fields only, no edit/invoke control, `pointer-events:none`; `z-index:42` > content (2/3/4/5/20) and > history overlays (40/41); portal on `document.body`, `display:contents`, child `position:fixed` (`agent-tools.js:78-102`; `shell.css:951-955`) |
| 4 | Escape / outside lifecycle | **pass** | `onKeydown` Escape, `onDocumentClick` outside, `onViewport` on resize + capture scroll, `stop()` removes all five listeners and the portal, `destroy()` calls `stopToolDetail?.()` (`agent-tools.js:103-133`; `agent-detail-content.js:265`) |
| 5 | No regression — hidden edges / history bar / result band / composer / hover detail | **pass** | Diff touches only the import, one markup insertion, one mount call and one destroy call. `setDetail()` still gates `[data-agent-detail-panel]`, `historyBar` and result band via `hidden`; `historyDetailFields`/`historyDetailMarkup` re-export and history overlay import unchanged; the collapsed `.detail-fields` rules are declaration-identical (`agent-detail-content.js:225-241,262-267`; `shell.css:942-946`) |
| 6 | CSS 1995 ≤ 1998 and no new token | **pass** | Authoritative counts: `shell.css` 1998→1995, `agent-detail-content.js` 267→267, `agent-tools.js` 133. All seven `var()` names already exist in `ui/tokens.css` / `shell.css`; no new custom property. The literal `z-index:42` mirrors the existing 40/41 literal overlays, not a token addition |
| 7 | Collapse-threshold deferral explicitly assessed | **accepted — L6 item** | See §1 |
| 8 | Short-window placement explicitly assessed | **accepted with residual — L6 item** | See §2 |

## 1. Explicit L6 assessment — collapse-threshold deferral

D-218 / ADR-0027 Q3 deliberately leaves the fold threshold `N0` and the default expanded/collapsed state to visual design + 用户点检; the ADR's `N0=8` is explicitly a **historical candidate, not a ruling**, and the evidence likewise records "本期工具列表全展开，不做阈值折叠" (`t0024-agent-tools-display.md:63`; ADR `:41,166`). The implementation honours that deferral: `agentToolsMarkup()` renders every normalized tool button with no fold/collapse control (`agent-tools.js:59-65`), and the empty/failed states stay one line.

**Ruling: accept the deferral; do not introduce a threshold in this change.** It cannot be validated now anyway: Q1 (authoritative tools source) is still open, so every agent resolves to UNKNOWN and no real tool list ever paints. Recommend it stay an explicit **验收 L6** checkpoint: once Q1 lands, point-check with a realistic count (e.g. 8–15 tools) to decide whether/when to fold, confirm the default state, and re-confirm that the collapsed form does not reintroduce the user's "有点乱" complaint. Not a blocker for the current unknown-only build.

## 2. Explicit L6 assessment — short-window placement

Placement logic is viewport-bounded but only on two sides: `left` tries `rect.right + 8` and falls back to `rect.left - width - 8` clamped at `>=8` (`agent-tools.js:99`); `top` is clamped to `[8, innerHeight - height - 8]` (`:100`). The CSS sets `min-width:220px; max-width:320px` with no `max-width:calc(100vw - 16px)`, and no `max-height`/`overflow` on the five-field body (`shell.css:952`).

Consequences to check at **验收 L6**: in a short viewport (`innerHeight < height + 16`) `top` pins to 8 and the lower fields run below the fold; in a narrow viewport (`innerWidth < 220 + 16`) the popover overflows the right edge. The established sibling `.agent-command-history-detail` already uses `width:280px; max-width:calc(100vw - 16px)` (`shell.css:1140`), so this new popover is slightly weaker than the house pattern.

**Ruling: accept for this change, leave as a non-blocking L6 item.** The popover is unreachable today (no PRESENT data), so there is no live defect to fix. If L6 observes clipping in a short/narrow window, the minimal fix is to add `max-width:calc(100vw - 16px)` and a bounded `max-height` + `overflow-y:auto` to `.agent-tool-detail`, matching the history-detail pattern — no new token, no layout change elsewhere. Do not harden speculatively without the user's window-size case.

## 3. Other residuals / limits of this review

1. **Source / diff / CSS only — no DOM or pixel verification.** Tooltip truncation, real chip density, the two "未声明…" strings' perceptual distinctness, and Escape/outside behaviour in a live pane require 验收 L5 and the user's L6 点检. The focused unit tests are static pins, not screenshots.
2. **`pointer-events:none` makes the in-popover click guard unreachable.** `event.target.closest('[data-testid="agent-tool-detail"]')` (`agent-tools.js:107,112`) can never match because the popover is transparent to pointer events; clicking over it dismisses (or activates a control behind it). Given the window is strictly read-only with no destructive control in the overview panel, this is acceptable — but confirm at L6 that click-through over the popover feels intentional.
3. **Z-index convention note (not a defect).** `42` is one above the D-205 history overlay pair (40/41) and below `--z-popover:100`, `--z-toast:300` and `.file-citation-button:80` (`ui/tokens.css:82,85`; `shell.css:1910`). It is above content as required and consistent with the literal-numbered overlay family; only note it if a future toast/file popover must always outrank the tool detail.
4. **ADR wording vs actual DOM.** ADR-0027 §3 places the tools section before `.detail-edges`; the current overview panel has no edges section, so the implementation places it after `.detail-fields` and before the session panel, exactly as the evidence states (`:42`). This is accurate to the live DOM, not a deviation.
5. **Boundaries unchanged from D-216/D-204/D-205/D-219/D-220** — hidden edges stay hidden, history bar stays session-only, result band and composer untouched, hover detail re-export intact. No protocol/team-architecture content or API was introduced (ADR scope preserved).
6. This closes only the **visual-designer** portion of the T-0024 gate. The design-lead / dev-reviewer gates and 验收 L0–L6 (especially L5 real-GUI interaction and L6 user 点检, including §1 and §2) remain outstanding. T-0024 is **not** marked complete; no earlier approval is reused as a pass basis.
