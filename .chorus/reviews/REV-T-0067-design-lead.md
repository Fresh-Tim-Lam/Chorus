---
reviewer: "design-lead"
generation: "design-lead generation 3（v10 model-routing re-spawn，deepseek-flash）；本 verdict 为唯一写入"
task: "T-0067 — design-lead review of commit b6bf778 (design(ui): redesign popover header composition per D-266/D-269). Write scope: .chorus/reviews/REV-T-0067-design-lead.md only."
review_task: "Read-only design-compliance review of b6bf778 (2 files, +255) against D-261/D-265/D-266/D-269/D-271 and the D-267 evidence: (1) ADR-0030 §20 append-only and accurately records the three-part header (identity → title → action cluster), 1px neutral frame + 4px identity rail + 8px identity dot, title task.create + #9, transparent action cluster / 16px vector / 32x32 hit / 10% danger close hover; (2) scope = header only: tools list, detail body, multi-window manager, D-265 external-click semantics, product code/CSS/tests, ADR §16/§18/§19 and the z map untouched; (3) every token traceable to ui/tokens.css, no new global token, no character-glyph fallback, stable accessible names unchanged; (4) a11y/focus/forced-colors/reduced-motion and the lifecycle×header + interaction×control matrices complete; (5) Q11/Q15/Q16 honestly recorded, no false L5/L6 claims; (6) give the C1 runtime-authority precondition for landing this in src."
risk: "R1 (design authority + a11y + brand conformance + L13/L12 persistence constraints; Lead keeps implementation dispatch gated and runs gates/L5/L6 herself)"
verdict: "approve_with_conditions"
conditions:
  - "C1 — runtime authority (MUST): gitignored artifacts/brand/ui/popover-header/** (README / spec / preview) is design reference ONLY. The implementation commit must land a TRACKED module (extend the existing src/desktop/renderer/ui/icons.js POPOVER_ICONS precedent, which already carries §18.3 anchors + source SHA-256 for the 8 controls) carrying (a) the per-icon markers wrapper markup, (b) the 4px rail as a real element (pseudo-element alternatives collide with C3), and (c) the title structure with a wrapper that keeps the stable titleId for aria-labelledby. ADR §20's prose is a design spec, not shipped truth; runtime must never read an artifacts/ path; a fresh clone must render the whole header from tracked code alone. No asset bytes are added by §20 itself (all 7/8 controls reuse §18.3/§19.4 POPOVER_ICONS), so no new source SHA-256 is required — but the submitter must state that explicitly."
  - "C2 — three prep notes must land in the dispatch order / implementation commit and be recorded append-only: (a) §16.3 already fixes '身份条 = 左侧内嵌 var(--space-2) 4px' — §20 must say it is implementing that geometry, so no reader treats the 4px rail as a new geometry value; (b) the drop of the header tint is NOT this batch's ruling — in code the rail will be the ONLY identity carrier because Q11 is unresolved, so the dispatch note must mark 'Q11 未决 → 暂不染色' and hold the L6 point-check for it; (c) Q15's `#{ordinal}` in the title has exactly one meaning in shipped code (`createSeq`, markup.js:78–84, "窗口实例序号") — Q15 must be closed at design level as 次级实例序号 (visual treatment unchanged) rather than left as '语义超出范围', and adding it to the aria-labelledby target is a DOM change that must be part of the dispatch packet."
  - "C3 — state-matrix falsity must be corrected before dispatch: ADR §20.3 row 'pressed → --state-active-bg' is currently false for the close button (`.cvn-close` has no `:active` rule, only a 10% danger `:hover/:focus-visible`). Either the implementation adds the close pressed rule (a delta, which must be written in the dispatch order) or the matrix says 'close 无 pressed 态'. Deferred is not allowed, because §20 claims current口径."
  - "C4 — frozen-budget accounting must be explicit in the dispatch order: `.cvn-*` lives in shell.css, which is frozen at 1989 lines with 存量只许减不许增 (L12). 去盒化 (delete the 1px border on .cvn-btn/.cvn-pin, transparent background) must be a NET-NEUTRAL-OR-DECREASING in-place rewrite, and the implementation may not grow shell.css. Measured baseline this round: shell.css 1754 lines by PowerShell Measure-Object（非空行口径）/ 1989 by the repo's pinned convention; the implementer must re-measure with the pinned tool before and after and report both numbers."
  - "C5 — §17 'not done / not implemented' must also list '顶栏层控件图标一律 16px 视觉'（§20.1 / §20.2）: the grid is genuine today (markup.js calls getPopoverIcon(...,16) for head controls, 8 for resize), but it is NOT a no-op versus the shipped implementation, because the target look also turns the head buttons boxless and transparent, and changing the clipboard look/geometry of copy alongside it must be re-checked at L5. Say so explicitly instead of implying the whole §20 is documentation-only."
non_blocking_notes:
  - "N1（低，文档卫生）：`git show --check b6bf778` 报 ADR:956 trailing whitespace（§20.1 ASCII 构图图 '4px 左轨(identity)' 行末 3 空格）。不阻塞；后续任何 §20 更正提交顺手清除。"
  - "N2（低，时点）：裁决文本把 Q11 写成 '待 design-lead 签核'。本轮 REVIEW 对 Q11 的处置是 **Q11 维持 OPEN（设计侧给推荐：不透明底 + 左轨 + 点，不采用 12% 浅染）；默认态不染色、染色须另行批准**，这不等于 '签核完成'，也不改 §16.4 / §16.7 的既有状态；Q11 的用户侧收口仍在 L6（见 Q11 裁决）。"
  - "N3（低，计数一致性）：报告体不列 'MUST RULE' 汇总块，MUST RULE 一律用单独小节标题（§3 Q11 / Q15 / Q16 裁决、§4 C1 运行时权威），避免 '规则在哪' 的检索成本。"
  - "N4（低，N1 的后续）：条文读取顺序仍应先 §19.6（顺序/计数）再 §20（构图）；§20 已显式承接 §19.6，无缺口，仅提示后续更正时保持该指针。"
  - "N5（低，L5 项）：§20.2 '横向内边距 8px' 与当前 shell.css:956 的 `gap: var(--space-2); padding: 0 var(--space-4)` 一致；但由于 '抓手 → 钉住' 间隙现在是 DOM gap 4px、而 '点 → 标题 → 动作簇' 之间未显式控制，实现须把三段间隙落成显式 margin/gap（题面已给令牌表达式），并在 L5 用计算样式逐项核对 4/4/4/8，不能靠默认 gap 蒙混。"
  - "N6（低，forced-colors）：forced-colors 下 4px 左轨与 8px 身份点会被压平，§20.4 已声明 '身份非功能信息'；补充一条：实现不得因此把左轨/点写进可及名或 adding any ARIA that claims identity as state。"
  - "N7（低，L5 项）：minimized 42px 依赖 §16.3 `calc(40px + 2 * 1px)`；§20.3 的 '仅头栏 42px' 与现有 `.cvn-win[data-popover-state=\"minimized\"]` 一致，但若实现改成 rail/padding 导致总高变化，必须按 §16.3 原式保持 42px，不得写成 '按比例'。"
  - "N8（低，范围/门禁）：HEAD = 7c144dbb（docs(team): record T-0067 design review dispatch 一类的 dispatch/索引提交）；b6bf778 的父为 10fad953。本轮只写本 verdict，不标记 T-0067 完成、不关 D-239 / D-266 / D-269、不是实现批准、不代替验收 L0–L6；L5 真实会话与 L6 用户点检仍 Lead / 用户 only。"
checklist:
  adr_s20_append_only: pass
  adr_s20_records_3part_header_rail_dot_title_cluster_10pct: pass_with_conditions_c1_c2_c3
  scope_header_only: pass
  no_edit_tools_body_multiwindow_d265_product_css_tests_s16_s18_s19_zmap: pass
  tokens_all_from_ui_tokens_css_no_new_global_token: pass
  no_character_glyph_fallback: pass
  stable_accessible_names_unchanged: pass
  a11y_focus_forced_colors_reduced_motion: pass
  lifecycle_and_control_state_matrices: pass_with_condition_c3
  q11_q15_q16_honestly_recorded: pass
  l5_l6_not_falsely_claimed: pass
  c1_runtime_authority_precondition_given: pass
  l12_budget_awareness: pass_with_condition_c4
  task_not_complete: pass
evidence_refs:
  - "git show --stat/--format b6bf778：2 files +255/-0（ADR §20 +155 行、D-267 证据 +100 行），message 带 Decision:/Why:（L10）；--check exit≠0 仅一条 trailing whitespace（N1）；父 10fad953；HEAD 7c144dbb"
  - "append-only 字节实测：b6bf778~1 版 ADR 73059 字符（UTF-8 119324 B）为现版 84250 字符（sha256 b5d90d58…06da）的严格前缀，增量为从 '## 20.' 开始到文件尾；§1–§19 零行改写"
  - "D-267 证据 append-only：旧版（b6bf778~1）620 字符为新版 3634 字符前缀，'## T-0067 执行留痕' 整段为追加（现版 149 行 / 行尾无换行 / sha256 a0ffdbfd…ca32）"
  - "docs/design/0030-popover-covenant-style.md §20（:929–1082：§20.0 S24–S26 :937–945；§20.1 :947–969；§20.2 :971–1005；§20.3 :1007–1031；§20.4 :1033–1042；§20.5 :1044–1063；§20.6 :1065–1075；§20.7 :1077–1082）；承接 §19.6（:873–879）、§19.1 C1（:814–823）、§16.3（:498–512）、§16.7 Q11（:559）"
  - "evidence/AGENT-UI-ANNOTATIONS-001/popover-header-redesign-reassign-d267.md §T-0067（:53–149）；截图 popover-header-2026-11-27.png（sha256 独立复算 = 08c3acc11f5dcdff1f2ec9c9a2593781b6179b994772491425bc486986ca2cde，与交付一致，5016 B）"
  - "artifacts/brand/ui/popover-header/{README.md, spec/header-anatomy.md, preview/popover-header-composition.svg}（gitignored 设计参考）：SVG 1080×560 XML 可解析，36 个 <text> 皆标注用，0 渐变 / 0 filter / 0 <image> / 0 <script> / 0 @font-face / 0 href；hex 仅 tokens.css 解析值（#10201d #1b2e2a #2f3432 #46c2b0 #8fa39d #e06c75 #e4572e #f2a93b #f6ede1），无 emoji/字符 glyph 图标（唯一 '×' 为 '6×16' 标注）"
  - "todo/decisions.md：D-261（:255）/ D-262（:256）/ D-265（:259）/ D-266（:260）/ D-267（:261）/ D-269（:263）/ D-271（:265）"
  - "src/desktop/renderer/ui/tokens.css（全量核对）：§20 引用的 37 个全局令牌全部存在；未定义的仅 --popover-identity（§16.1 组件内本地变量，由 markup.js:85 注入）、--popover-header-rail-width / --popover-title-ordinal-color / --color-control-close-hover（三者均被 §20 标为未批准候选，须 Lead R1）"
  - "src/desktop/renderer/shell/content/popover/markup.js（99 行，只读）：.cvn-head 顺序 :87–94 = grip → pin → dot → title → copy → minimize → close；稳定名 :87/:89/:92/:93/:94/:97 与 §19.2 C2 逐字一致；16px 图标（resize 8px）"
  - "src/desktop/renderer/shell/shell.css（只读）：.cvn-head 纵向 gap 4px、水平 padding 8px、无左轨元素（:956）；.cvn-btn/.cvn-pin 受 1px --color-border-strong 框（:962）；.cvn-close 无 :active（:964）；.cvn-pin.is-on 用 border-color: --popover-identity（:963）；CVN 块 :952–977 共 26 行；文件 1754 行（非空行口径）/ 仓库 pin 1989"
  - "src/desktop/renderer/ui/icons.js（57 行，只读）：POPOVER_ICONS 已含 8 控件 §18.3 锚点 + source SHA-256 + 16px 光学版（copy@16 复用 ICONS.copy['16']），即 §19.1 C1 的 tracked 权威先例"
  - "docs/design/brand/frontend-system.md §3.1 用色规则（:84）：③ 状态不得只靠颜色、⑤ 禁渐变/发光"
  - "行数：ADR 1082 行（本轮 +155，属文档非源码，L12 的 ≤300 行不适用于 ADR）；ADR §20 单节 155 行 / 证据 149 行，未产生新源码文件"
---

# REV-T-0067 — design-lead verdict（顶栏设计交付，设计合规）

> Scope：只读复核 `b6bf778`（ADR-0030 §20 + D-267 证据 T-0067 段）、截图、gitignored 设计目录、`tokens.css` / `markup.js` / `shell.css` / `icons.js` 现行实现（只读）、D-261/D-265/D-266/D-269/D-271。**除本 verdict 文件外未修改任何文件。**

> Verdict：**`approve_with_conditions`**。设计本身可用：三段式顶栏、1px 中性框 + 4px 左轨 + 8px 身份点、主标签 + 次级序号、透明动作簇 + 16px 矢量 + 32×32 命中 + 10% danger close hover，全部落在既有令牌与已签核矢量体系内，ADR §20 为严格 append-only，范围严格限定在顶栏。**五条条件 C1–C5** 与 8 条非阻塞项 N1–N8；其中 **C1（运行时权威落 tracked src）是派实现的硬前置**，C3（pressed 态与现行实现不符）须在派发单落地前更正。本 verdict **不**标记 T-0067 完成、**不**关闭 D-239 / D-266 / D-269、**不**是实现批准、**不**代替验收 L0–L6（L5 真实会话与 L6 用户点检仍 Lead / 用户 only）。

## 1. 八项评审要点

| # | 要点 | 结论 | 决定性依据 |
|---|---|---|---|
| 1 | ADR §20 append-only，且准确记录三段式构图 / 1px 中性框 + 4px 左轨 + 8px 点 / `task.create` + `#9` / 透明动作簇 + 16px 矢量 + 32×32 命中 / 10% danger close hover | **pass（C1/C2/C3）** | 字节级实测：旧版为现版严格前缀，增量恰从 `## 20.` 开始，§1–§19 零行改写；S24/S25/S26 三标记齐备且每行 '被覆盖读法 → 现行口径 → 详见'；六项特征在 §20.0/§20.1/§20.2 与证据 §设计要点 中一一可对照（细节见 §2） |
| 2 | 只改顶栏；未改 tools 列表 / 详情正文 / 多窗口管理器 / D-265 外部点击 / 产品代码 / CSS / 测试 / §16/§18/§19 / z map | **pass** | `git show --stat` = 2 文件、+255/−0；`markup.js` :96 正文、`manager.js`、`shell.css`、tests、`tokens.css`、`team/*`、todo、任务状态、索引均不在提交集；§20.0 '明确不覆盖' 逐条列出 tools 列表、正文、多窗管理器、D-265、§16 全部令牌几何、§18 全部图标、§19 C1–C5、§14.3 z map；z 仅在 §20.3 引用 60（dragging）且与 §14.3 现行一致 |
| 3 | 令牌全部来自 `ui/tokens.css`；无新全局 token；不用字符 glyph fallback；稳定可及名不改 | **pass** | §20 引用的 37 个全局令牌逐一在 `tokens.css` 命中；未定义的 4 个中 `--popover-identity` 是 §16.1 已存在的组件内本地变量（`markup.js:85` 注入），另 3 个均被 §20 显式标为 '未批准候选 + 不新增全局令牌 + 实现不得自造'；§20.2 全部尺寸由 §16.3 几何 + 间距令牌推导（40/42/8/4/4/16/32/6×16 无一新常量）；§20.4 第 8 条明令禁用 `⋮/📌/—/▢/×/复制` 文本与 `@font-face`；§20.4 第 1 条逐字保留 §19.2 C2 六处稳定名 |
| 4 | a11y / focus / forced-colors / reduced-motion 与双状态矩阵完整 | **pass（C3）** | 生命周期 × 顶栏 6 行（hover / unpinned / pinned / minimized / dragging / resizable 叠加）× 5 列，交互 × 控件 6 行（normal / hover / focus-visible / pressed / close hover-focus / pin on）× 5 列，逐行可对照现行实现；`aria-pressed` / `aria-expanded` / `aria-labelledby` 指向标题容器 / 6 焦点位顺序 / `aria-hidden` 非 tab stop / 焦点环恒 `--color-focus-ring` / forced-colors 靠形状 + ARIA / reduced-motion 0ms 直切 / 无 `outline:none` 豁免 均有条文。**唯一事实性缺陷**：pressed 行在 close 按钮上不成立（C3） |
| 5 | Q11 / Q15 / Q16 诚实记录；L5 / L6 未虚报 | **pass（C2）** | §20.6 三问均 OPEN/NEW；Q11 明示 '签核前不得据此改代码'；Q15 明示语义超出本任务；Q16 明示默认不加；§20.5 把设计门禁 / L5 / L6 分三级且每条写清执行者，§20 头部与证据末段两处声明 '不是评审通过 / 不是验收结果'、'D-239 未关闭前 T-0035 L6 仍记失败'、'未做门禁：design-lead 评审、L0/L1/check/L4 均由后续 Lead 组织'；提交未标记任务完成 |
| 6 | C1 类运行时权威落 `src` 的实现前置 | **pass（已给出，见 §4）** | `artifacts/brand/ui/popover-header/**` 被 `.gitignore` 的 `artifacts/*` 覆盖（§19.1 C1 已裁定同类问题），本仓既有先例 `icons.js` 的 `POPOVER_ICONS` 即为 tracked 权威：8 控件锚点 + source SHA-256 + 16px 光学版已就位，§20 自身不新增资产字节 |

## 2. 要点 1 的逐项核对（ADR §20 是否说准了它承诺的东西）

| 承诺特征 | ADR §20 落点 | 与截图 / 现行实现对照 |
|---|---|---|
| 三段式：身份区 → 标题区 → 动作簇 | §20.1 构图图 + 分区表 + '层级规则' 段 | 顺序固定为 §19.6 的 抓手 → 钉住 → ●点 → 标题 → 复制 → 最小化/还原 → 关闭，与 `markup.js:87–94` 的 DOM 顺序逐项一致 |
| 1px 中性容器框（替代橙色整圈 2px） | §20.0 S24 + §20.2 '容器边框 `--color-border-strong`' | `tokens.css:13` = `rgba(246,237,225,.22)`；`shell.css:954` 已是 1px `--color-border-strong`，§20 不改窗框，只撤销 '整圈身份色框' 读法 |
| 4px 身份左轨 | §20.1 chrome 行 + §20.2 '左轨宽 `--space-2`' | 由 §16.1 本地变量 `--popover-identity` 承载，值域三语义令牌（§16.4 未改）；**现行 DOM 无 rail 元素**（C1 要求实现补） |
| 8px 身份点 | §20.1 + §20.2 '身份点直径 `--space-4`' | `shell.css:960` `.cvn-dot` 即 8px 圆、`background: var(--popover-identity)`，现状已命中；§20 只把它的**分工**定义为 '唯一身份载体之一（点 + 轨）' |
| 标题 `task.create` + `#9` 主次分层 | §20.0 S25 + §20.1 标题区两行 + §20.2 字号/字重/`--font-mono`/`tabular-nums`/`--space-2` | `shell.css:961` 现行 `.cvn-title` 已是 `--fs-h2` + 600 + primary + ellipsis，但 `#9` 与主标签**同层同色** → §20 新增的是 '次级 12px mono secondary + 4px 间隔'（C1 要求实现出独立 ordinal 元素） |
| 动作簇透明底 / 无方框 | §20.0 S26 + §20.1 动作簇行 + §20.3 交互矩阵 normal 行 `transparent` | `shell.css:962` 现行 `.cvn-btn/.cvn-pin` 带 `1px --color-border-strong` 框 + `--color-bg-raised` 底 → 本批**确实是视觉变更**（C4 要求净减或持平） |
| 16px 矢量图标 | §20.1 '16px currentColor' + §20.2 '图标视觉 / 命中 16 / 32px' | `markup.js` 已 `getPopoverIcon(...,16)`；`icons.js` 的 16px 光学版（§19.4 C4）已交付 → 网格本身不虚构（C5 要求补 '非纯文档变更' 的说明） |
| 32×32 命中 | §20.1 + §20.2 '`--btn-height-md`' + §20.4 第 2 条 6 焦点位 | `shell.css:962` `min-width/min-height: var(--btn-height-md)` 已为 32×32；§20 保持不改 |
| 10% danger close hover | §20.2 颜色表 close 行 + §20.3 交互矩阵 close hover/focus 行 | `shell.css:964` 已是 `color-mix(... --color-danger 10% ...)` → §20 与 §19.3 C3 裁决一致，**未复活 18%** |
| S24/S25/S26 三标记 | §20.0 表 | 三条均给出被覆盖读法、现行口径、详见；'明确不覆盖' 段把 §13.1/§13.2/§15.2/§15.3/§16/§17/§18/§19/§14/§14.3/§3/D-265/tools/正文/多窗管理器 逐项列明 |

**结论**：§20 没有把 '现行已满足' 冒充 '本轮变更'，也没有把 '本轮变更' 写成 '已实现'——除 C3 的 pressed 行外，逐项与截图、与现行 `markup.js` / `shell.css` / `tokens.css` 对得上。

## 3. MUST RULE 类裁决（Q11 / Q15 / Q16）

### Q11（头栏身份表现形式）— **维持 OPEN；设计侧推荐：不染色**

- 现行实现 `shell.css:956` 头栏已是 `color-mix(in srgb, var(--popover-identity) 12%, var(--color-bg-raised))`，即 §16.4 推荐的 '纯色浅染' 已经落地并生效。
- §20.2 把默认口径写成 '底为不透明 `--color-bg-raised`；身份色只由左轨 + 点承担；若采用浅染…签核前不得据此改代码（Q11 仍 OPEN）'。**这与 §16.4 / §16.7 的现状读法冲突**：§16.4 的浅染是已生效实现，§20 的 '不透明底' 是未落地目标态。§20.0 '明确不覆盖 §16 全部令牌/几何（… Q8–Q11 状态）' 已声明 Q11 未改，因此**文内无越权**，但读者可能误读为 'Q11 已按不透明底定案'（记 N2，C2 要求派发单显式写 'Q11 未决 → 暂不染色'）。
- **裁决**：Q11 保持 OPEN，不改 §16.4 / §16.7 的状态。design-lead 的设计意见是：**最终形态采用不透明头栏底 + 4px 左轨 + 8px 点**（身份只走 rail/dot，头栏底回到 `--color-bg-raised`），理由是与 §20.1 '一条安静的窗口栏' 的层级意图一致，也避免 '头栏染色 = 身份 = 焦点色' 三色叠在同一 40px 带里；浅染只有在用户 L6 明确要求 '更暖/更醒目' 时再回到 `--color-popover-identity` 12% 方案。**这不是签核完成**：实际改代码/改默认态仍须 Lead 在派发单里写明，并经受 L6。

### Q15（`#9` 语义）— **设计层关闭为 '次级实例序号'，视觉处理不变**

- 现行实现已经把 `#9` 写成 `#{ordinal}`：`markup.js:78` `ordinal = record?.ordinal`，`:84` `title = name + (ordinal ? ' #' + ordinal : '')`，`:80` 的 `titleId` 由 `record.id` + `record.createSeq` 派生——即 `ordinal` 是**多窗口共存的窗口实例序号**（T-0052 一个 record 一个窗），不是任务/工具 ID。
- 因此 '语义超出本任务范围、需产品确认' 的说法在**纯字号/颜色/间距层面**成立（视觉上按次级序号处理即可，不需要产品回答）；但 '语义' 本身在 shipped 代码里已有唯一答案。**裁决**：Q15 在 design-lead 层收敛为 '次级实例序号（`createSeq` 派生）'，视觉按 §20.1 处理；**建议在实现提交或 §20 下一轮 append-only 更正里把 Q15 标为 RULED（design-lead）**，而不是永久 OPEN——否则同一个 `#9` 会在后续 L5 里被当成未定义字段反复质询（C2-c）。
- 另附边界：把 `#9` 纳入 `aria-labelledby` 容器文本会把 '序号' 读进对话框名，这是 **DOM 变更**（新增 ordinal 元素），必须进派发单，不得当作 '只是样式'。

### Q16（标题区与动作簇间的 1px 细分隔线）— **维持 OPEN，默认不加**

- 现行 `shell.css:956` 头栏只有 `gap: var(--space-2)`（4px）与水平 padding 8px，没有分隔线；§20 '默认不加、仅 `--space-4` 8px 拉开' 与现状方向一致（略微加大间距，属视觉微调）。
- **裁决**：Q16 保持 OPEN，默认不加；L6 若认为 '标题与动作簇贴太近'，走追加 1px `--color-border` 的 append-only 更正，不在实现里就地加。

## 4. C1 类：运行时权威落 `src` 的实现前置（本 verdict 的硬规则）

**裁定：`artifacts/brand/ui/popover-header/**`（README / spec / preview）一律只是设计参考与评审源，不是运行时权威。**

依据（本轮独立复核，不采信 §19.1 的既有结论）：

1. `.gitignore` 的 `artifacts/*` 覆盖整个 `artifacts/brand/ui/`；`b6bf778` 只提交 ADR + 证据两个文件，**零设计资产进 git**。fresh clone 里没有 README / spec / preview，dev 无法 diff，也无法用它们证明 shipped 形态。
2. 运行时的实现先例已经存在且必须沿用：`src/desktop/renderer/ui/icons.js` 的 `POPOVER_ICONS` 是 **tracked 模块**，每个控件带 §18.3 锚点 + `source` SHA-256，且已含 16px 光学版（`copy@16` 复用 `ICONS.copy['16']`、`resize` 专用小 viewBox、`grip` 原生 6×16）。这正是 §19.1 C1 的 (a) 方案，也是 §20 唯一可依赖的矢量权威。
3. **§20 自身没有新增任何资产字节**：头栏复用的 8 个控件（pin / pin-on / minimize / restore / copy / close / resize / grip）全部已在 `POPOVER_ICONS` 内，§20 只重排它们的构图关系。因此本轮**不需要新的 source SHA-256**；实现提交必须**显式声明这一点**（'§20 未新增图标资产，沿用 §19.1 (a) 的 tracked 权威'），不要留下 '为何 §20 没有哈希' 的审计空洞。

**实现前置（派发单必须逐条写成可勾选项）**：

- [ ] **P1 构图载体在 tracked 模块内**：三段式包装（身份区 / 标题区 `.cvn-title-group` 或等价命名 + 独立 ordinal 元素 / 动作簇）、4px 左轨、8px 身份点的结构与类名，必须由 tracked 源码（`markup.js` 或同目录新模块）产出；运行时零 `artifacts/brand/...` 读取（不得 `fetch` / `require` / 字符串拼接该路径）。
- [ ] **P2 左轨用真实元素而非伪元素**：`::before`/`::after` 已有一处在用（`.cvn-pin.is-on` 曾被 §19.5 C5 命令删除），复用伪元素会与 C3 的 pressed 底色和 forced-colors 轮廓打架；rail 用独立元素（或被 `.cvn-head` 的 padding 让位），并显式 `aria-hidden`。
- [ ] **P3 标题可及名链路不变**：`titleId` 必须继续落在 `aria-labelledby` 指向的容器上（现 `markup.js:86/91`）；把 `#9` 纳入该容器是 DOM 变更，须在派发单写明并在 L5 逐字核对 §19.2 C2 六处稳定名一字不变。
- [ ] **P4 令牌来源**：所有尺寸/颜色只能引用 `ui/tokens.css` 既有令牌与 §16.1 的 `--popover-identity`；`--popover-header-rail-width` / `--popover-title-ordinal-color` / `--color-control-close-hover` 三者**未获 Lead R1，实现不得定义、不得就地硬编码色值**（§18.7 + §16.1 的同一规则）。
- [ ] **P5 预算**：`.cvn-*` 全部在 `shell.css`（冻结 1989 行、只许减不许增）。'去盒化' 必须是对 `.cvn-btn/.cvn-pin` 既有规则的就地等价或净减改写（删 1px 边框 + 不透明底、加 `background: transparent`），**任何净增都要先 Lead 裁决**；实现前后用仓库 pin 工具重测并回报两次数（C4）。
- [ ] **P6 不回退清单**：§15.2 无 guide / `z=49` 退役、§15.3 rAF 拖拽、§16 几何 320/40/42/12/1px/`--shadow-2`/288×160、§17 无 verify、§18 一态一符号、§19 C1–C5、D-265 外部点击语义（仅 pinned 不关）。派发单必须引用 §19.1 / §19.3 / §19.4 / §19.5 / §19.6 与 §20，而不是只引用 §18 或只引用 §20。

## 5. 边界与未做（本 verdict 的诚实声明）

- 本轮**没有**运行 `pnpm typecheck` / `pnpm test` / `pnpm check` / `pnpm build`：T-0067 是设计与文档交付，`b6bf778` 不含产品代码/CSS/测试；这些门禁在实现轮由 Lead 亲跑并贴输出。
- 本轮**没有**做 L5 真实会话、**没有**做 L6 用户点检，也**没有**把 'gitignored 设计目录存在' 当作任何运行时证据。
- 本轮**没有**标记 T-0067 完成、**没有**改任何任务的 write_scopes 之外的文件、**没有**关闭 D-239 / D-266 / D-269；`b6bf778` 的作者自述 '待 design-lead 评审、任务未标记完成' 与本 verdict 的结论一致。
- 截图只做**只读目视 + 哈希核对**（sha256 与交付一致），未做 OCR / 像素测量；§20.2 的解析值以 `tokens.css` 为准。

## 6. Bottom line

设计方向成立、范围纪律干净、append-only 严格、令牌与矢量全程复用既有权威、开放问题与验收时点诚实。**要做的是三件工程化前置而不是改设计**：把运行时权威落到 tracked `src`（C1/P1–P6）、把三处会误导实现者的表述写进派发单（C2：§16.3 已是 4px 身份条、Q11 未决、Q15 已在 shipped 代码里有唯一含义）、把 `shell.css` 冻结行数与 close 按钮 pressed 态的真/假写清（C4、C3）。C1–C5 满足后，本设计可进入实现派发；验收 L0–L6 仍由 Lead 亲跑、L5/L6 不可由 Agent 代替。
