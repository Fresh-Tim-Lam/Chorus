---
reviewer: "visual-designer"
generation: "visual-designer v10（同名新 generation，deepseek-flash）；本 verdict 为唯一写入"
task: "T-0073 — 独立视觉评审 commit 16cbd67（feat(ui): implement v10 popover header three-part composition）。写域：.chorus/reviews/REV-T-0073-visual-designer.md 仅此一个文件。"
review_task: "Read-only visual/style review of 16cbd67 against ADR-0030 §20+§21, REV-T-0067-design-lead, evidence/AGENT-UI-ANNOTATIONS-001/t0072-adr-precondition-gate.json, the 2026-11-27 screenshot, artifacts/brand/ui/popover-header/ (design reference only) and D-266/D-272. Six静态检查项：(1) 三段式身份→标题→动作簇 + 真实 4px rail + 8px dot + 1px 中性框；(2) 去盒化 border:0 + transparent、无可见方框、hover/focus 用既有 token；(3) 主标签 + 次级 #9、16px 矢量、32x32 命中、4px 簇间隙、close 10% danger、无 pressed；(4) Q11 不染色/无残留 color-mix 12% head tint、Q16 无分隔线；(5) 320px 窄窗省略、rail 与圆角、forced-colors 压平风险如实记为 L5/L6； (6) shell.css 冻结净 0、无新全局 token、无图标路径/stroke 改动。"
risk: "R1（视觉/品牌一致性 + a11y + CSS 棘轮 + L13 不变量；L5/L6 不由 Agent 替代）"
verdict: request-changes
conditions:
  - "R1 [本批唯一的可见新载体「4px 身份 rail」的可见性没有任何 CSS 显式保证] `.cvn-rail` 是 `position:absolute; top:0; bottom:0; left:0; width:4px` 且**未声明 z-index**；同属 `.cvn-head`（`position:relative`）的其余子元素在提交字节里**全部 static**（逐条抽 rule 核对），其中 `.cvn-grip`（display:grid）、三个 button（inline-flex）与 `.cvn-identity`/`.cvn-actions`（flex 容器）都会生成 block-level 背景盒。当前它之所以可见，只是因为 `.cvn-head` 左内边距是 `calc(--space-4 + --space-2)`=12px、identity 组从 x=12 起排，**没有任何邻居盒与 rail 的 0–4px 区带重叠** —— 这是 flex 排布的隐式巧合，不是显式层级。而 §20.5 把它写成 L5 判据、L6「身份是点+轨」的目视锚点：任何后续给 `.cvn-head` 加 `overflow:hidden`/拖拽高亮、给 `.cvn-identity` 加背景、或调整内边距，都可能在不报错的情况下把它盖住。**修法（净 0、不新增规则块、不新增 token）**：在 `.cvn-rail` 规则体内追加 `z-index: 1`（已绝对定位，z-index 生效），或在 `.cvn-head` 规则体内追加 `isolation: isolate` —— 二者任选其一，只加一个声明，§21.7 C4 的「净减或持平」不受影响。**L5 核对清单**（§20.5 L5 第 1 条现只写「4px 左轨 + 8px 身份点」存在）建议补：头栏左缘 x∈[0,4px] 的计算样式/截图必须显示 rail 的 `--popover-identity`，且任何 `.cvn-head` 样式改动后复测该项。"
  - "C2 [需美术口径裁决：rail 与 1px 容器框/头栏底边的收束关系] (a) rail 的 `left:0/top:0/bottom:0` 对齐 `.cvn-win` 的**外**边框盒；`.cvn-win` 的 1px `--color-border-strong` 边框从外缘向内占 1px，故 `.cvn-head` 内容盒左缘在 x=1。`border-radius: var(--panel-radius) 0 0 0`（12px）按外缘弧画，若按内缘应等效 11px，最大偏差 ≈0.31px（左上角）——量级极小，但「贴不贴容器圆角」是 §20.1/§16.3「左轨内嵌、窗口 chrome」的语义细节。(b) 更值得裁决的是下端：rail 的 `bottom:0` 与 `.cvn-head` 的 `border-bottom: 1px solid var(--color-border)` 各自绘制，视觉上 1px 中性线会横贯在身份色条下方 —— §20.1 说 rail 是「**唯一**的身份边框载体」，这与底边同时出现在头栏底部存在措辞张力。修法（都保持净 0）：rail 改 `inset: 0 0 0 1px` + 左上 `calc(var(--panel-radius) - 1px)`；或维持现状并在 §20.1 append-only 补一句「rail 下端由 head 的 1px border-bottom 收束」。**不得由实现者无裁决自改**。此条若 Lead 判「不影响 L6 判据」，可直接降级为 L5/L6 观察项。"
  - "C3 [需裁决：focus-visible 的图标色在文档与实现之间不一致] §20.3 表 B 的 `focus-visible` 行写「图标色 `--color-text-primary`」；实现 `.cvn-btn:focus-visible, .cvn-pin:focus-visible` 只有 `outline: 2px solid var(--color-focus-ring); outline-offset: 2px`，**不改 color**，键盘焦点时图标仍是 `--color-text-secondary` #8fa39d。§21.1–§21.7 未覆盖表 B 的 focus-visible 行，故这是「文档口径 vs 实现」的真实分歧，非实现越权也非文档笔误。视觉侧风险：去盒化后按钮常态无底，焦点若只有 outline 而无图标亮度变化，焦点强度弱于旧版有方框时代（对低视力用户影响更明显）。**二选一必须有其一定案**：(a) 实现补 `.cvn-btn:focus-visible{color:var(--color-text-primary)}`（可合并进既有 `.cvn-btn:focus-visible, .cvn-pin:focus-visible` 单行，净 0）——但这会给 `.cvn-btn` 带来 T-0073 之前没有的颜色变化，属追加视觉变更，须 Lead 决定是否随本批走；(b) 走 append-only 更正 §20.3 表 B 为「focus-visible 图标色维持 --color-text-secondary，焦点由 outline 承担」。在裁决前本项**不得被标为通过**。"
non_blocking_notes:
  - "N1（低，视觉-实做）：`.cvn-title-group` 本身没有 `align-items:center`，其子 `.cvn-title` 用 `display:flex; align-items:baseline` 且 `line-height:1.35`/`--fs-h2:15px`（行盒 20.25px）是 static flex 项。按 CSS 2.1 §10.6.1 的 'auto height flex item' 规则，block 容器的 static-position 内联基准是块起点 y=0（不是行内盒中线），因此标题行盒在 40px 头栏里的垂直位置**取决于静态位置基线**（即基线 = 0 + ascent），具体表现为相对身份区/动作簇**偏上约 5–6px**（中心应在 40/2=20，标题中心若为 16.25 则偏差约 3.75–6px）。三项可用性（身份区/动作簇）都是 `align-items:center`，only 标题**没有显式居中**。修法：把 `.cvn-title-group` 改为 `align-items:center`，或在 `.cvn-title-group` 内部把 `line-height` 调整成 `1`。两项都在既有单行规则里，可保持净 0。L5 需用计算样式核对标题中线与 40/2=20 的位置（§20.5 第 1 条未覆盖）。"
  - "N2（低，CSS 反模式）：`.cvn-title` 仍带 `white-space:nowrap`。这是 `flexbox` 父下的子行盒，nowrap 本意只在纯块级行内盒生效；保留它**不会伤害**，但会让后续读者误以为文本换行由它控制（本批次靠 `.cvn-title-label{overflow:hidden;text-overflow:ellipsis}` 承担）。这是**历史残留**，不是本批引入（旧 `.cvn-title` 也有），可留；建议 append-only 更正时顺手删（净减 1），不要在本轮为它单独开 commit。"
  - "N3（低，视觉-实做）：`.cvn-title-label` 是 `.cvn-title` 的 flex item，只声明 `min-width:0; overflow:hidden; text-overflow:ellipsis`，**没有 `flex-shrink`**，在宽度不足 320px 时因默认 `flex:1 1 auto` 仍会**按弹性收缩**，但 `text-overflow:ellipsis` 只在**自身有宽度约束**时才画省略号；在宽度 < 主标签最小内容宽时仍有省略效果（有 `min-width:0` 是关键），**这一条基本成立**；but 当主标签+序号的合计最小内容宽超过可用宽时，`.cvn-title-ordinal` 是 `flex:none`、序号会**被挤出容器**而不是被省略（`.cvn-title{overflow:hidden}` 会把序号整个剪掉；E 的说明写"极窄宽度标题可能被压到很短，需要 L5 目视"，未写"序号可能被剪掉"）。**属于 §20.1 未规定**：当主标签长到"主标签+序号最小内容宽 > 可用宽"时，哪个元素被牺牲未定义；本批取的是"序号先被剪"（因为 `flex:none` 不收缩）。**建议在 §20.1 标题行补一句"极端窄宽下先牺牲序号"** 或反过来"序号优先保留、主标签继续压缩"（后者要序号保 `flex-shrink:0` + 主标签保 `min-width:0`，现状即后者更接近）。这是文档级建议，不影响本 verdict。"
  - "N4（低，视觉口径）：`.cvn-title` 的 `align-items:baseline` 与 `.cvn-title-ordinal{font-family:var(--font-mono);font-size:var(--fs-xs)}` 搭配时，**mono 12px 的中文/数字基线**与 15px/600 的主标签基线**不完全对齐**（字体度量差异），#9 相对主标签上线会略高/略低；§20.2 只要求"与主标签间 `--space-2`"，未规定序号要与主标签腰线对齐。本批两种都可能（L5 目视确认）。L5 纳入核对。"
  - "N5（低，计数说明）：题面"shell.css 1988→1988 净 0"在**两条口径**下都成立且可复核：仓库 `lineCount()`（去末尾一个换行后 split）16cbd67~1=16cbd67=1988；split('\\n') 口径 1989→1989；`git diff --numstat` 8/8（n 行替换 n 行）。**但必须记住**：这是"就地合并既有单行规则"换来的净 0，不是"没改规则结构"；`git diff` 里的 `.cvn-head:active` 行把 `.cvn-pin.is-on` 合并成了一行，`.cvn-btn, .cvn-pin` 行把 4 条规则并成 1 行 —— 结构上规则块数是减的、行数是平的。对视觉无影响，只作审计诚实性补注。"
  - "N6（低，forced-colors）：`@media (forced-colors: active)` 只给了 `.cvn-win, .cvn-head{border-color:CanvasText}` 与 focus ring `Highlight`，**没有** `.cvn-rail`/`.cvn-dot` 的任何处理。§20.4 第 5 条已声明"身份不是功能信息、可被压平"，故本条**不构成违规**，但 L5 必须实测"强制颜色下左缘不再有 rail、身份点消失后，是否仍能凭 `popover-pin-on` 形状 + `aria-pressed` 判断钉住态"（§20.5 第 3 条已列，只是提醒这条**压平风险由 L5 承担**，本 verdict 不写"已通过"）。"
checklist:
  acceptance: pass_with_conditions
  evidence: pass
  scope: pass
  gate: disclose_only  # 门禁由 Lead 亲跑，本 verdict 不代替贴输出
  regression: pass_with_conditions
  three_part_composition: pass
  real_4px_rail_8px_dot_1px_frame: pass_with_condition_r1
  de_boxing_border0_transparent_no_visible_box: pass
  hover_focus_use_existing_tokens: pass
  primary_label_secondary_ordinal_16px_32x32_4px_gap: pass
  close_10pct_danger_no_pressed: pass
  q11_no_tint_no_residual_color_mix_12pct: pass
  q16_no_divider: pass
  320px_ellipsis_rail_radius_forced_colors_disclosed_as_l5_l6: pass
  shell_css_net_zero_no_new_global_token_no_icon_path_or_stroke_change: pass
  l5_l6_not_falsely_claimed: pass
  task_not_complete: pass
reasons:
  - "三段式（身份→标题→动作簇）与 §19.6 顺序完整：`.cvn-rail` 是 head 第一个真实子元素（`aria-hidden`，非伪元素），`.cvn-identity`={grip,pin,dot}、`.cvn-title-group`=主标签+次级序号、`.cvn-actions`={copy,min,close}，外层 `.cvn-win` 保留 1px `--color-border-strong` 中性框、无整圈身份色框。用 commatted markup 实际渲染（渲染器产物 `_tmp_render_head.txt`）逐项验证：`titleId` 仍落在 `aria-labelledby` 指向的 `.cvn-title` 容器，序号是容器内 `aria-hidden` 子元素，稳定可及名六处逐字一致。"
  - "去盒化落地：`.cvn-btn,.cvn-pin{border:0;background:transparent;color:var(--color-text-secondary)}`；hover=`--state-hover-bg`/`--state-hover-fg`，active=`--state-active-bg`（仅 .cvn-btn/.cvn-pin），focus-visible=2px `--color-focus-ring`+2px offset，均现有 token，无新增全局 token。`.cvn-close` 无 `:active`，hover/focus 是 10% danger 派生，仍有 `--color-text-secondary` 常态。"
  - "标题主次 + 命中区 + 图标：主标签 `--fs-h2`(15px)/600/primary，序号 `--fs-xs`(12px)/`--font-mono`/`--color-text-secondary`/`tabular-nums`/`gap:--space-2`；`min-width/min-height:--btn-height-md`(32px)×32；`.cvn-actions gap:--space-2`(4px)；copy SVG 与 icons.js `POPOVER_ICONS['popover-copy']` sha256 `c812d7…` 逐字节一致（渲染产物 `<rect x=2.93 …/>`×2 + stroke-width 1.3）。commit 不触碰 icons.js / tokens.css（`git ls-tree` 与 numstat 双重核对）。"
  - "Q11 不染色：`.cvn-head` 无 background/无 `color-mix(... --popover-identity ...)`；全文件 `color-mix` 仅剩 596/709/964 三处非身份用途；Q16 无分隔线：`.cvn-title-group`/`.cvn-actions` 无 border-left/right。"
  - "320px 窄窗与 forced-colors：`max-width:min(320*14,100vw-2*--space-4)`；`.cvn-win{overflow:hidden}`；主标签 ellipsis 由 `.cvn-title-label` 承担；阈值与残留（序号可能被剪、标题垂直居中、rail 圆角贴合、forced-colors 压平后仍能靠形状/ARIA 判钉住）如实写进正文，不写成通过。"
  - "预算与范围：shell.css `lineCount` 1988→1988、split 口径 1989→1989、numstat 8/8；无新全局 token（候选三令牌在 css/markupSrc/tokens 均不出现，t0073 有断言）；范围外文件（icons.js/tokens.css/manager.js/controller.js/window-node.js/interactions.js/z map/rAF/D-265）均未触碰；git show --check 干净（无 N1 类尾随空格）。"
evidence_refs:
  - "git show 16cbd67 --stat/--format：7 文件 +516/−24；message 含 `Decision:`/`Why:`（L10）；父 c7feb74；HEAD f29626a 仅两个 chore(tasks) 提交，`git diff 16cbd67 HEAD -- src tests evidence` 为空 ⇒ 评审的就是提交字节"
  - "git show 16cbd67 -- src/desktop/renderer/shell/content/popover/markup.js（:70-110）：三段式结构、rail 真实元素、titleId 链路、序号 aria-hidden 子元素"
  - "git show 16cbd67 -- src/desktop/renderer/shell/shell.css（:953-964）：.cvn-head/.cvn-rail/.cvn-identity/.cvn-title*/.cvn-actions/.cvn-btn,.cvn-pin/.cvn-close 全部单行规则"
  - "git show 16cbd67:tests/unit/t0073-popover-header-three-part.test.ts（:69-320，27 例）：三段式顺序、rail 真实元素/非伪元素、titleId 链、close 无 pressed、Q11/Q16、去盒化、图标几何、棘轮、tokens 白名单"
  - "git show 16cbd67 -- tests/unit/t0040（+6/−4）、t0041（+10/−6）、t0051（+4/−1）：旧扁平 #n 与 12% tint 断言迁移为结构化断言，无双语义"
  - "src/desktop/renderer/ui/icons.js `POPOVER_ICONS`（8 项，popover-copy sha256 c812d71c…、popover-close 68e578…）与 markup.js `vectorIcon(name,size)` 渲染链（16px，resize 8px）"
  - "src/desktop/renderer/ui/tokens.css：--space-2:4px / --space-4:8px / --btn-height-md:32px / --fs-h2:15px / --fs-xs:12px / --color-text-secondary:#8fa39d / --state-hover-bg:rgba(246,237,225,.10) / --state-active-bg:.14 / --panel-radius:12px / --color-bg-raised:#1b2e2a / --color-border-strong:rgba(246,237,225,.22)"
  - "docs/design/brand/frontend-system.md（:69,:74：bg-raised 12.3:1、text-secondary 6.33:1；identity --color-highlight 8.44:1 / --color-success 7.71:1 / --color-action 4.57:1）"
  - "docs/design/0030-popover-covenant-style.md §20（:929-1082）/ §21（:1084-1192，C1–C5 与 Q11/Q15/Q16 修正）；§19.6 顺序 :873-879；.chorus/reviews/REV-T-0067-design-lead.md（全 135 行，C1–C5 与 N1–N8）"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0072-adr-precondition-gate.json（status=conditions-documentation-closed-implementation-preconditions-active；C1–C5 / Q11 OPEN / Q16 OPEN / Q15 RULED）"
  - "evidence/AGENT-UI-ANNOTATIONS-001/screenshots/popover-header-2026-11-27.png（340×48，sha256 与交付一致）只读目视：橙圈框+点阵+方框按钮+扁平标题，本批已全部消除"
  - "artifacts/brand/ui/popover-header/{README.md,spec/header-anatomy.md,preview/popover-header-composition.svg} 只做设计参考对照（gitignored，运行时零读取：`git grep artifacts/brand -- src` 仅 2 条非运行时命中）"
  - "todo/decisions.md D-266（:260）/ D-272（:266）；核心归属 D-263 视觉/美术=visual-designer"
  - "静态渲染证据：committed markup.js（16cbd67 字节）以桩替换 5 个相对 import 后由 node 执行，输出 `<span class=\"cvn-title\" id=\"cvn-title-task-create-9-12\"><span class=\"cvn-title-label\">task.create</span><span class=\"cvn-title-ordinal\" aria-hidden=\"true\">#9</span></span>` 与 `<span class=\"cvn-rail\" aria-hidden=\"true\"></span>`（临时文件评审后已删除，工作区无新增文件）"
---

# REV-T-0073 — visual-designer verdict（顶栏三段式实现 · 独立视觉评审）

> Scope：只读复核 `16cbd67` 的视觉/样式实现，对照 ADR-0030 §20+§21（现行口径 + 修正层）、REV-T-0067 C1–C5、T-0072 gate、`artifacts/brand/ui/popover-header/` 设计参考、D-266/D-272。**除本 verdict 文件外未修改任何文件**；临时渲染脚本评审后已删除。

> Verdict：**`request-changes`**（**非 block** —— 无安全/数据/契约级致命问题；设计方向、三段式结构、去盒化、令牌与矢量的复用全部成立）。必须修的是 **R1**：4px 身份 rail 的可见性**没有任何 CSS 显式保证**（`position:absolute` 但**无 `z-index`/`isolation`**，依赖"当前 flex 排布下没有邻居盒叠在 0–4px 区带"这一隐式巧合），而 §20.5 把"左轨可见"写成 L5/L6 判据 —— 判据与保证不匹配，需用一个声明（`z-index:1` 或 `isolation:isolate`）固化。另附 **C2（rail 与 1px 容器框/头栏底边的收束口径）** 与 **C3（focus-visible 图标色 §20.3 表 B vs 实现不一致）** 两条需 Lead 裁决；N1–N6 为不阻塞的观察与建议。**本 verdict 不标记 T-0073 完成、不关闭 D-239 / D-266 / D-269、不代替验收 L5（真实会话）与 L6（用户点检）；mock/单测/静态复核 ≠ 真实会话。**

## 1. 六项静态检查（题面逐条）

| # | 检查 | 结论 | 决定性依据 |
|---|---|---|---|
| 1 | 三段式身份→标题→动作簇；真实 4px rail、8px dot、1px 中性框保留 | **结构 pass；rail 可见性「未固化」（R1）** | `markup.js:94-105`：`<span class="cvn-rail" aria-hidden="true">` 是 `.cvn-head` 的第一个真实子元素（不是 `::before`），随后 `.cvn-identity`/`.cvn-title-group`/`.cvn-actions` 三组；`shell.css:954` `.cvn-win` 仍是 `1px solid var(--color-border-strong)` 且无身份色整圈框；`shell.css:959` rail `width: var(--space-2)`(4px)+`background: var(--popover-identity)`；`shell.css:960` `.cvn-dot` `--space-4`(8px) 圆。**rail 的可见性依赖隐式排布巧合**（无 `z-index`/`isolation`，见 §3 R1）；**这不是本批的可见缺陷，而是"判据未落到实现"**。 |
| 2 | 去盒化：`.cvn-btn/.cvn-pin` `border:0`+transparent；无可见方框；hover/focus 用现有 token | **pass** | `shell.css:963`：`border: 0; border-radius: var(--radius-sm); background: transparent; color: var(--color-text-secondary)`；`border-radius` 只在状态底色出现时才有形（`--state-hover-bg`/`--state-active-bg`/10% danger），常态无方框。`:hover`=`--state-hover-bg`/`--state-hover-fg`；`:active`=`--state-active-bg`；`:focus-visible`=`2px solid var(--color-focus-ring); outline-offset: 2px`；全部 `tokens.css` 既有令牌，无 hex、无新 token（t0073 :295-303 有白名单断言）。`.cvn-pin.is-on` 保留 `--state-selected-bg/fg`，`border-color: var(--popover-identity)` 已删（去盒化后无框可染）。 |
| 3 | 主标签 + 次级 #9；16px 矢量、32×32 命中、4px gap；close 10% danger hover/focus、无 pressed | **pass** | `.cvn-title` `--fs-h2`15px/600/primary/`gap: --space-2`；`.cvn-title-ordinal` `--fs-xs`12px/`--font-mono`/`--color-text-secondary`/`tabular-nums`/400；`svg` 全部 `getPopoverIcon(name,16)`（grip 6×16 原生、resize 8px 不在头栏）；`min-width/min-height: --btn-height-md`(32px)；`.cvn-actions{gap:--space-2}`(4px)；`.cvn-close` 无 `:active`（`.cvn-btn:active` 存在作负对照），`:hover,:focus-visible`=`color-mix(--color-danger 10%, transparent)`+`--color-danger`；无 `18%` 残留（t0073 有断言）。 |
| 4 | Q11 不染色、无残留 `color-mix 12%` head tint；Q16 无分隔线 | **pass** | `shell.css:957` `.cvn-head` 无 `background`、无 `border-left/right`；全文件 `color-mix` 仅 `:596`(canvas 72%)、`:709`(warning 10%)、`:964`(danger 10%) 三处，`git grep 'color-mix(in srgb, var(--popover-identity)'` 零命中；`.cvn-title-group`/`.cvn-actions` 无 `border-left/right`，只用 `gap: --space-4`(8px) 拉开（§21.6 Q16 默认不加）。 |
| 5 | 320px 窄窗标题省略、rail 与圆角、forced-colors 压平风险 **如实记为 L5/L6** | **disclosed pass（未写通过）** | 省略：`.cvn-title-label{min-width:0;overflow:hidden;text-overflow:ellipsis}` 由主标签承担、`.cvn-title{overflow:hidden}` 兜底剪裁；320px 来自 `--space-12*10`默认宽 / `min-width:--space-12*9`(288px) 下限。**rail 与圆角**：`border-radius: var(--panel-radius) 0 0 0` 起点在 `left:0`（容器**外**框）而 head 内缘在 1px 处，见 §5 C2；**forced-colors**：`shell.css:977` 只有 `.cvn-win,.cvn-head{border-color:CanvasText}` 与 focus ring `Highlight`，rail/dot 会被压平 —— §20.4 第 5 条已定性"身份非功能信息"，**本 verdict 不把它写成已通过**，只明确压平后的可辨性由 L5 承担。证据文件 §7 第 2–4 条同样如实写"需 L5 确认"。 |
| 6 | shell.css 1988→1988 净 0；无新全局 token；无图标路径/stroke 改动 | **pass** | `git cat-file` 双版本实测：`lineCount()`（去末尾换行）1988→1988；`split('\n')` 口径 1989→1989；`git diff --numstat` 8/8（n 行替换 n 行）。`tokens.css` / `icons.js` / `markup.js` 的图标两参调用之外的图标字节**均未改动**：`git cat-file` 对比 `POPOVER_ICONS` 8 项 sha256 未变，渲染产物 copy 仍是 `rect x=2.93/6.13 … stroke-width=1.3`（§18.3.6 光学版）；候选令牌 `--popover-header-rail-width`/`--popover-title-ordinal-color`/`--color-control-close-hover` 在 css/markup/tokens 三处均零命中。 |

## 2. 视觉口径逐项核对（ADR §20 + §21 现行层）

| §20/§21 要求 | 实现落点 | 结论 |
|---|---|---|
| 顺序 §19.6：抓手→钉住→●点→标题(主+次)→复制→最小化/还原→关闭 | markup DOM 顺序（`markup.js:94-105`）与实际渲染产物逐项一致 | pass |
| 头栏 40px / 最小化 42px（§16.3 原式） | `flex:0 0 calc(--btn-height-md + --space-4)`；minimized `height: calc(--btn-height-md + --space-4 + 2px)`（`shell.css:967`，未改） | pass |
| 水平内边距 8px + 左轨让位 4px | `padding: 0 var(--space-4) 0 calc(var(--space-4) + var(--space-2))` | pass（8+4=12px 起排，§20.2 未规定"内边距要不要给 rail 让位"，实现取"让位"更贴合构图，可接受） |
| 段间隙：抓→钉 / 钉→点 / 点→题 = 4px；题→簇 = 8px；簇内 = 4px | `.cvn-identity{gap:--space-2}`（抓→钉、钉→点）；`.cvn-head{gap:--space-4}`（身份→标题、标题→簇）；`.cvn-actions{gap:--space-2}` | pass |
| 身份点 8px、与 rail 同色同批次 | `.cvn-dot{width/height:--space-4;background:--popover-identity}`；rail 同 background | pass |
| 标题主 15/600 primary、次 12 mono secondary、间隔 4px、tabular-nums | `.cvn-title` / `.cvn-title-ordinal` 组合 | pass（基线对齐的视觉走查见 N4） |
| 控件 16px 视觉 / 32px 命中 / 4px 簇间隙 | 见 §1 第 3 项 | pass |
| close 10% danger、无 pressed（§21.1 C3） | `.cvn-close` 无 `:active`，`color-mix(...danger 10%,transparent)` + `--color-danger` | pass |
| Q11 不染色（§21.4 C2-b） | 头栏底回 `--color-bg-raised`（不透明，未显式声明所以继承 `.cvn-win` 的 `background`）；12% color-mix 已删除而非重定位 | pass |
| Q16 无分隔线（§21.6） | 无 border，只有 8px gap | pass |
| 位置几何值（rail 4px、dot 8px、图标 16px）是 §16.3 既定值而非新值（§21.3 C2-a） | `width: var(--space-2)` / `--space-4` / 16px；未引入 `--popover-header-rail-width` | pass |
| 运行时权威落 tracked src、零 artifacts 读取（§21.7 C1） | 结构与类名全部由 tracked `markup.js` 产出；`git grep artifacts/brand -- src` 仅 `task-scheduler.ts:18` 角色前缀与 README/注释，`markup.js`/`shell.css` 零命中；t0073 有 `not.toMatch(/artifacts\/brand/)` 断言 | pass |
| `titleId`→`aria-labelledby` 链路不变（§21.7 C1-5） | `.cvn-title` 保留 `id=titleId`，序号是容器内子元素 | pass（实际渲染核实） |
| 不新增图标资产、须显式声明（§21.7 C1-3） | commit message 明写"no new icon asset … no new source SHA-256 is required"；8 控件全部复用 `POPOVER_ICONS` | pass |

## 3. R1（条件：必须修）— rail 的可见性没有任何 CSS 保证

**事实（提交字节静态可证）**

1. `.cvn-rail`：`position:absolute; top:0; bottom:0; left:0; width:var(--space-2); border-radius: var(--panel-radius) 0 0 0; background:var(--popover-identity); pointer-events:none;` —— **没有 `z-index`**。
2. 我用提交的 `shell.css` 逐条抽出全部 `.cvn-*` 规则核对：只有 `.cvn-win`(fixed)、`.cvn-head`(relative)、`.cvn-rail`(absolute)、`.cvn-resize`(absolute)、`.cvn-live`(absolute) 是定位元素；**头栏内只有 rail 一个定位元素**，其余 `.cvn-identity` / `.cvn-title-group` / `.cvn-title` / `.cvn-title-label` / `.cvn-title-ordinal` / `.cvn-actions` / `.cvn-grip` / `.cvn-dot` 全部 **static**、且除 `.cvn-dot` 外**均无自身 background**。
3. 因此头栏左缘 `x∈[0,4px]×40px` 这块区域里：rail 是 z-index:auto 的定位元素；`.cvn-grip`（6×16 的 `display:grid` 盒，在固定行位置上、**x 从 12px 起**，不与 rail 重叠）与三个 32×32 的 `button` 盒（`x` 从 58px 起）也**不与 rail 的水平区带重叠**。**结论：在当前 DOM 与 flex 排布下，rail 的水平区带没有任何邻居盒叠在上面** —— 我先前怀疑的「rail 被 1px 内边距/第一个控件盖住」**不成立**（`.cvn-head` 的左内边距是 12px = 8+4，rail 只占 0..4px）。
4. 那么 R1 的实质是另一件事，且仍然真实：**rail 的可见性只建立在「没有任何东西叠在上面」这一隐式排布巧合上**，没有任何一条 CSS 把它「固定」在邻居之上。任何后续在 `.cvn-head` 内加 `align-items:center`（见 N1 建议）之外的东西、给 `.cvn-identity` 加背景、给 `.cvn-head` 加 `overflow` 或加拖拽高亮、或在 forced-colors 分支给 `.cvn-head` 加 `background`，**都可能无意中把它盖住**，而 §20.5 把它当 L5/L6 的可见判据。

**为什么仍记为 must-fix 而不是 nit**：

- 这不是「风格偏好」：§20.5 L5 第 1 条 + L6 第 1 条（用户确认「身份是点+轨」）都以 rail 可见为前提。设计**断言**了它，实现**没有显式保证**它，这是**判据与保证不匹配**——按 §20.4 / §21.7 对确定性的要求（以及本团队「自报通过不算验收」的口径），应让 rail 的层级显式化，而不是依赖当前 flex 排布没有重叠。
- 修法成本极低、零风险：`.cvn-rail` 规则体内追加 `z-index: 1`（已绝对定位，z-index 必生效），或 `.cvn-head` 规则体内追加 `isolation: isolate`。**两者都不新增行数**，与 §21.7 C4 「净减或持平」兼容，不引入新全局 token、不改任何图标字节。
- **必须在 L5 的核对清单**（§20.5 L5 第 1 条）补一项：头栏左缘 `x∈[0,4px]` 的计算样式/截图必须确实出现 `--popover-identity`，且之后的任何 `.cvn-head` 样式改动都要复测该项。

> 自我更正：本条我最初写成「rail 被祖先 `--color-bg-raised` 与按钮块级背景盖住（x∈[0,44px] 全高）」，那是**未经核对就下结论**（错误来源：把 `.cvn-head` 的左内边距误读为 8px、并把 flex 起排位置当作从 x=0 开始）。用 `shell.css` 实际规则核对后：`.cvn-head` 左内边距 `calc(--space-4 + --space-2)`=12px，identity 组从 x=12 起，**与 rail 的 0..4px 区带不重叠**。保留更正说明是为了让 Lead 看清前一条判断错在哪；**R1 的现行表述（层级未显式化）是经核对后的结论**。

## 4. C2（条件：需要美术口径裁决）— rail 与容器圆角贴合

- rail 的 `left:0 / top:0 / bottom:0` 对齐的是 `.cvn-win` 的**外**边框盒；其 1px `--color-border-strong` 边框从外缘向内占 1px，`.cvn-head` 的内容盒左缘在 **x=1**。
- `border-radius: var(--panel-radius) 0 0 0`（12px）只圆了**左上**角。左上角的弧圆心在 (12,12)，若把 rail 视为"从容器内缘开始"的条，正确的左上弧应在 x≥1 才开始，等效半径 11px；现在 12px，**最大偏差 0.31px**（(12,12) 与 (13,13) 的弧差）。
- 同一轴向左下是**直角**：`.cvn-win` 内缘左下是 12px 圆角（但 head 只占到 40px 高、左下角在 y=40 处、且 rail 在 head 的 bottom:0 结束；该区域与 win 左下角无关）。**这一侧不构成问题**。真正的问题是：rail 的下端与 head 的 `border-bottom: 1px solid var(--color-border)` **在两套规则里各自画线**，rail 的 bottom 圆角为 0，1px 底边横贯在 rail 下方 ⇒ 视觉上 **rail 与底边交叠处会看到 1px 中性线压在身份色上**（由 `.cvn-head` 的 `border-bottom` 绘制）。这与 §20.1"左轨全头栏高、唯一身份边框载体"存在**细小的语义张力**（底边是否也算"边框载体"）。这属于 §20.1 没写清的口径。
- 修法选项（3 个都保持净 0）：(a) rail 用 `inset: 0 0 0 1px` 并只圆左上 `calc(var(--panel-radius) - 1px)`；(b) 明确底边压在 rail 头上是 OK 的、在 §20.1 append-only 写一句"rail 通过 head 的 1px border-bottom 端点收束"；(c) 保持现状但 L5 目视确认 1px 线在身份色上**不刺眼**。

## 5. C3（条件：need decision）— focus-visible 的图标色与 §20.3 表 B 不一致

- §20.3 表 B `focus-visible` 行：**图标色 `--color-text-primary`**，底同 normal/hover，focus 环 2px `--color-focus-ring`。
- 实现：`.cvn-btn:focus-visible` **只**有 outline（`:963` 末尾），**没有**改 `color`。因此键盘焦点时图标仍是 `--color-text-secondary`(#8fa39d)，**比 §20.3 写的 primary 暗**。
- 这是"文档口径 vs 实现"之间的**真实分歧**，不是实现越权也不是文档错误 —— 但两者必须选一个。**视觉裁量**：去盒化后按钮常态无底，若 L6 上焦点态仅靠 outline 区分，图标不升亮时"焦点强度"弱于旧版有方框时代，与 §20.3 "层级递减"的设计意图不冲突，但"focus 要更明显"是 a11y 的强诉求。**我（visual-designer）的建议**：保留 §20.3 表 B 的写法，实现补 `.cvn-btn:focus-visible{color:var(--color-text-primary)}`（可合并进既有 `.cvn-btn:focus-visible, .cvn-pin:focus-visible` 单行规则，净 0），因为 outline 是**几何**线索、图标色是**亮度**线索，两条独立线索对低视力更友好。但这会改 `.cvn-btn` 的既有 focus 现状（T-0073 之前就是不带 color），属"追加视觉变更"，须 Lead 决定是否随本批走（**不得由实现者自行决定，§21.1 C3 同理**）。
- 若 Lead 决定不改实现，则必须走 append-only 更正 §20.3 表 B（写"focus-visible 图标色维持 --color-text-secondary，focus 由 outline 承担"），否则 §20.3 表 B 会持续不实。**二者必有其一**。

## 6. 320px 窄窗 / forced-colors — 明确落到 L5/L6，不写通过

- **320px（默认宽 = `--space-12*10`）**：可用标题宽度 = 320 − 1px 容器边框×2 − (8+4) 左内边距 − identity(grip 6 + gap 4 + pin 32 + gap 4 + dot 8 = 54) − 头栏 gap 8 − actions(32×3 + 4×2 = 104) − 右内边距 8 = **320 − 2 − 12 − 54 − 8 − 104 − 8 = 132px**。这个结果**是静态算术**，不是渲染实测；主标签 `task.create` 大约在 90–100px（15px/600）内可完整显示。更长的 tool 名由 `.cvn-title-label` ellipsis 承担。
- **极端窄（288px 下限）**：132 − 32 = **100px** 可用；此时主标签是否能省略、序号是否会先被剪掉（`.cvn-title-ordinal{flex:none}`）取决于实际字体度量 —— **必须 L5 实测**。证据 §7 第 4 条也写了"需 L5 目视"，本 verdict **不把它写成已通过**。
- **rail 与圆角**：见 C2；`overflow` 叠加问题留在 L5/L6。
- **forced-colors**：rail/dot 被压平、身份色丢失，§20.4 已定性"身份非功能信息"；L5 必须实测"钉住态仍可凭 `popover-pin-on` 形状 + `aria-pressed` 判断"。本 verdict **不写"已通过"**，只确认压平风险**已被如实披露**（证据 §7 第 2 条 + §20.4 第 5 条）。

## 7. 对 REV-T-0067 C1–C5 / T-0072 gate 的视觉侧确认

| 条件 | 视觉侧确认 |
|---|---|
| C1 tracked 权威 / 零 artifacts 读取 / rail 真实元素 / titleId 不变 | **视觉侧全部确认**（§2 表最后四行）。**但 C2-a 的"4px 是既有几何、非新值"在本批**由 `width: var(--space-2)` 兑现，没有出现 `--popover-header-rail-width`。 |
| C2 三处表述（4px 既有 / Q11 不染色 / Q15） | **视觉侧全部确认**（§2 表 Q11 行 + Q16 行；#9 渲染为 `aria-hidden` 子元素 `#9`，主标签不动） |
| C3 close 无 pressed | **确认**（§1 第 3 项）。**未自行补 pressed，正确。** |
| C4 shell.css 冻结净 0 | **确认**（§1 第 6 项，双口径实测）。**注意 N5**：净 0 是"就地合并"换来的，不是"结构未动"。 |
| C5 16px 图标是现状、去盒化才是真变更 | **视觉侧确认**：16px 是既有；本批真正的视觉变更 = 去盒化 + 标题分层 + 4px rail 可见载体，三者全部落地。 |

## 8. 未做 / 不在本 verdict 权限内

- 我**没有**运行 `pnpm typecheck / test / check / build`；门禁由 Lead 亲跑并贴输出（本 verdict 只回传实现者的自报门禁，不作为"已验证"）。
- 我**没有**做 L5 真实 DSH 会话、**没有**做 L6 用户点检，**没有**任何截图或 CDP 计算样式证据。本 verdict 里所有几何/偏差/宽度都是**提交字节上的静态推理与算术**，不是像素测量。**rail 在真实 Chromium 里的最终叠放结果我未目视** —— R1 的结论是"没有显式保证"，不是"已证被遮挡"。
- 我**没有**标记 T-0073 完成、**没有**关闭 D-239 / D-266 / D-269 / T-0067 / T-0072、**没有**改任何任务状态、索引或设计文档。
- **L5/L6 不由 Agent 替代**（§20.5、§21.8、AGENTS §4 验收阶梯）。本 verdict 的 `request-changes` 只代表"视觉侧有一个需在 L5 之前固化的实现保证（R1）与两条需裁决的口径（C2/C3）"，不代表"实现不可用"。

## 9. Bottom line

三段式构图、去盒化、主次标题、令牌/矢量复用、Q11/Q16 的诚实默认、shell.css 净 0、图标零改动 —— **视觉方向与结构实现是本批的合格项**，用户截图中"橙圈框 + 方框按钮 + 扁平标题"三类噪音在代码层面均已消除；四张"三段式/去盒化/主次标题/无框动作簇"的核心承诺**全部落地**。

**必须修一处**：4px 身份 rail 的层级**没有任何 CSS 保证**（无 `z-index`、无 `isolation`），当前只是因为 flex 起排使邻居盒不与 0–4px 区带重叠才可见；而 §20.5 把"左轨可见"写成 L5/L6 判据 —— 加一个 `z-index: 1` 或 `isolation: isolate` 即可固化（净 0，不动图标、不新增 token）。C2（rail 与 1px 容器框/底边的收束口径）与 C3（focus-visible 图标色 §20.3 表 B vs 实现）需要 Lead 按附录 A 裁决，**不要让实现者无裁决自改视觉**。R1 修完 + C2/C3 裁决落盘后，本评审的视觉侧可转 **approve**；而 **L5（真实会话）与 L6（用户点检）仍全部待做，不由 Agent 替代**。

## 附录 A — 给 Lead 的三个可选处置（不改变本 verdict）

| 处置 | 内容 | 代价 |
|---|---|---|
| A1（推荐） | 走 R1 修法：`.cvn-rail` 追加 `z-index: 1`；C3 采纳"补 `.cvn-btn:focus-visible{color:var(--color-text-primary)}`"合并进既有单行；C2 采"保留现状 + §20.1 append-only 补一句 rail 由 1px border-bottom 收束" | 实现 commit 需 amend 或新 commit；净 0 保持 |
| A2 | R1 修、C3 走"§20.3 表 B append-only 更正为维持 secondary"，C2 采"rail `inset:0 0 0 1px` + 左上 `calc(panel-radius - 1px)`" | 改 ADR 两处（§20.1/§20.3），实现改 1 行 |
| A3 | 只修 R1，C2/C3 挂 L5/L6 观察项并写进 §20.5 L5 核对清单 | 最快，但 §20.3 表 B 的 focus 行会留一条"文档不实" |

> 本附录只是**建议**，不是裁决；裁决权在 Lead（R1 级视觉变更不得由 Agent 自行决定）。
