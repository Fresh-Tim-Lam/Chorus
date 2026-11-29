---
reviewer: "design-lead"
generation: "design-lead generation 3（v10 model-routing re-spawn，deepseek-flash）；本 verdict 为唯一写入"
task: "T-0076 — design-lead independent design-compliance review of commit 16cbd67 (feat(ui): implement v10 popover header three-part composition, T-0073). Write scope: .chorus/reviews/REV-T-0073-design-lead.md only."
review_task: "Read-only design review of 16cbd67 (7 files, +516/-24) against ADR-0030 §20+§21 and REV-T-0067 C1-C5 / Q11 / Q15 / Q16, D-272, and evidence t0073-popover-header-three-part-implementation.md. Verify: (1) implementation-side closure of C1-C5 (tracked src authority, zero artifacts reads, no new icon asset declared, real rail element, titleId→aria-labelledby intact, close no pressed, Q11 no tint, Q16 no divider, shell.css 1988→1988 net zero); (2) three-group identity→title→actions composition, ordinal = record.ordinal/nextOrdinal, de-boxing with existing tokens only, copy icon geometry untouched; (3) stale t0040/t0041/t0051 assertions deleted/rewritten with no dual semantics, t0073 + mutation evidence credible; (4) D-244/D-247/D-248/D-265, z map, rAF, five-field detail, six stable accessible names not regressed; (5) L5/L6 not falsely claimed; commit boundary within the 4 declared write scopes."
risk: "R1 (design authority + a11y + brand conformance + L13/L12; Lead keeps L5/L6 and gate ownership)"
verdict: "approve_with_conditions"
conditions:
  - "C1 — T-0073's own new test is not structurally clean: tests/unit/t0073-popover-header-three-part.test.ts line 281 joins a `describe(...)` and its first `it(...)` on one physical line (`describe('T-0073 §21.7 C1-1/C4 — …', () => {  it('reads no artifacts path …', () => {`), unlike the other 7 describes in the same file. It parses and still runs 27 cases (verified by count), but it is a formatting regression in a brand-new file and will confuse grep/coverage attribution. Fix in the follow-up test commit (split into two lines). Non-behavioural; does not invalidate the 27 assertions."
  - "C2 — the report's `shell.css` ratchet evidence mixes two conventions in one row: evidence §4 records the repo `lineCount()` (drop one trailing newline then split) as 1988→1988 AND LF-character count as 1988, then labels the 'split('\\n') keeping the empty tail' convention as 1989. Independent measurement this round: LF count before = 1988, LF count after = 1988, repo `lineCount()` after = 1988; the only way to get 1989 is to append an extra empty element. Net change is 0 under every convention, so C4 is satisfied, but the evidence must state one convention per column instead of implying 1989 is an LF count. Correct the evidence wording (evidence file only), no code change."
  - "C3 — §20.4's forced-colors row names `CanvasText` for the frame/outline and §19.5 C5 / §21 did not change it, but the de-boxed controls now lose their 1px `--color-border-strong` outline entirely (`border: 0`). In `forced-colors: active` the three action buttons (and pin) therefore have no resting border — only their 16px `currentColor` glyph identifies them, and `.cvn-head` only carries `border-color: CanvasText`. This is acceptable per §20.4 point 5 (state must not rely on background), but it is a visible reduction of affordance that must be an explicit L5 checklist item: 'forced-colors 下 de-boxed 按钮靠 16px 字形 + 焦点 Highlight 可辨'. Record it in the L5 packet; do not add a border back without a decision."
  - "C4 — the ordinal is now `aria-hidden=\"true\"` inside the `aria-labelledby` container, which means the ACCNAME of the dialog keeps `task.create` but silently drops `#9`, contradicting §21.5 point 4's framing ('把序号纳入容器文本…须写进派发单') and REV-T-0067 C2-c's intent that the instance number remains part of the title's accessible text. Two outcomes are legal — (a) keep `aria-hidden` and amend §21.5 append-only to say the number is VISUAL-ONLY (accessible name = tool name only), or (b) drop `aria-hidden` so the accessible name is `task.create #9`. Pick one explicitly in the follow-up; leaving it unstated means the shipped a11y behaviour (visual-only) differs from the ADR prose and nobody recorded it."
non_blocking_notes:
  - "N1（低，视觉/L5）：rail 用 `border-radius: var(--panel-radius) 0 0 0` 贴合左上圆角，但 `.cvn-win` 已 `overflow: hidden` 且 `.cvn-head` 自身也 `border-radius`；实测最终矩形应由 L5 目视（rail 与 1px 外框在左上角是否出现双弧）。"
  - "N2（低，L6）：去盒化后 40px 头栏内 4/8/4 px 三段间隙的实际计算值随 padding+gap+分组决定（`padding-left: calc(--space-4 + --space-2)`、`gap: --space-4`、组内 `--space-2`）；rail 是 absolute 绝对定位，不占流，故 +4 是视觉让位而非布局宽度。L5 须逐段量 12 / 4 / 4 / 8，并用 §20.2 表逐项核对。"
  - "N3（低，L5 回归面）：`.cvn-close` 不再带 `border: 1px --color-border-strong`（此前独立规则里本来就是 `border:0`），本轮只改 `.cvn-btn/.cvn-pin`；仍建议 L5 对四个按钮 × normal/hover/focus/pressed × 两套主题各截图一次，确认去向盒化没有让「复制/最小化」在默认态显得不可点。"
  - "N4（低，文档）：evidence §3.2 把 t0041 的旧断言描述为「`\\.cvn-head{…background: color-mix(… 12% …)}`」，实测旧断言是 `toMatch(/\.cvn-head\\s*\\{[^}]*background:\\s*color-mix\\(in srgb, var\\(--popover-identity\\) 12%, var\\(--color-bg-raised\\)\\)/)`，描述正确但行内代码块里的 `{…}` 缩写容易被误读为字面量；不影响结论。"
  - "N5（低，测试卫生）：t0073 已把 `.cvn-title` 规则用于主标签断言（`expect(label).toContain('font-size: var(--fs-h2)')` 等）而不是 `.cvn-title-label`；两者都正确（title-label 继承），但断言信息量偏低。后续若拆主/次，建议主断言落到 `.cvn-title-label`（ellipsis/overflow 承担者），否则「主标签被改小字号」不一定被抓到。"
  - "N6（低，范围证明）：14 个 popover 模块中仅 `markup.js` 被改；`manager.js` / `registry.js` / `state.js` / `window-node.js` / `frame.js` / `geometry.js` / `controller.js` / `interactions.js` / `ids.js` / `frame.js` 零改动，`isCloseable`（D-265）、rAF 合帧（§15.3）、z map（§14.3，`guides=49` 仍退役）、`DECLARED_FIELDS` 五字段、六个稳定可及名均可从文件集 + 既有测试链确认未回归。"
  - "N7（低，a11y，与 C4 配套）：序号加 `aria-hidden` 后，`role=dialog` 的 `aria-labelledby` 可及名不再随实例变化；十个窗同 tool 时读屏全部读作 `task.create`，靠窗口列表里的 `titles`（manager.js `name #ordinal`）区分。L5 须验证「多窗口并存时读屏是否仍能区分实例」——若不能，C4 应选 (b) 去掉 `aria-hidden`。"
  - "N8（范围/门禁）：HEAD 为 f29626a（T-0073 review dispatch）；16cbd67 触及 7 个文件，全部落在 T-0073 声明的 4 个 write_scopes（markup.js / shell.css / tests/unit / evidence/AGENT-UI-ANNOTATIONS-001）；`git show --check` 干净；commit 带 Decision:/Why:。本 verdict 不标记 T-0073 完成、不替代门禁与 L5/L6。"
checklist:
  c1_tracked_src_authority_zero_artifacts_reads: pass
  c1_real_rail_element_no_pseudo: pass
  c1_titleId_aria_labelledby_chain: pass_with_condition_c4
  c1_no_new_icon_asset_declared: pass
  c2_four_px_rail_is_s16_3_geometry_not_new_value: pass
  c2_q11_no_tint: pass
  c2_q15_ordinal_is_record_ordinal_nextOrdinal: pass
  c3_close_has_no_pressed: pass
  c4_deboxing_with_existing_tokens_only: pass
  c4_copy_geometry_byte_identical: pass
  q16_no_divider: pass
  shell_css_net_zero_1988: pass_with_condition_c2
  three_group_order_identity_title_actions: pass
  nineteen_six_focus_order_preserved: pass
  six_stable_accessible_names_verbatim: pass
  stale_assertions_migrated_no_dual_semantics: pass
  t0073_non_vacuous_with_negative_controls: pass_with_condition_c1
  d244_d247_d248_d265_zmap_raf_five_field_no_regression: pass
  l5_l6_not_falsely_claimed: pass
  commit_boundary_within_four_write_scopes: pass
  task_not_complete: pass
evidence_refs:
  - "git show --stat 16cbd67：7 files +516/-24（markup.js +31/-12、shell.css +16/-11、t0040 +6/-2、t0041 +11/-6、t0051 +5/-2、t0073 新增 319、evidence 新增 152）；`git show --check` 无输出；Decision:/Why: 齐备"
  - "src/desktop/renderer/shell/content/popover/markup.js（111 行）：三段 `data-testid=cvn-identity / cvn-title-group / cvn-actions`；`<span class=\"cvn-rail\" aria-hidden=\"true\"></span>` 为 head 首子节点；`.cvn-title` 保留 `id=${titleId}`；ordinal 为 `.cvn-title-ordinal aria-hidden=\"true\"` 子叶"
  - "src/desktop/renderer/shell/shell.css（1988 LF）：:956–:964 为重写区；`.cvn-head` 无 background、`gap: --space-4`；`.cvn-rail` width `var(--space-2)` + `background: var(--popover-identity)` + absolute；`.cvn-btn,.cvn-pin` `border:0`/`background:transparent`/color secondary；`.cvn-close` 未改（10% danger hover/focus、无 :active）；全文件不含 '18%'"
  - "行数实测（同一会话）：shell.css LF 前 1988 / 后 1988，repo `lineCount()` 后 1988，净 0；markup.js 111≤300、icons.js 58≤59、t0073 320≤400、t0040 300≤400、t0041 322≤400、t0051 239≤400；content/ 与 popover/ 各 10 个 .js"
  - "tests/unit/t0073-popover-header-three-part.test.ts：8 个顶层 describe + 27 个 it；负向对照齐备（扁平串不出现、`.cvn-btn:active` 必须存在、伪元素检测器自证、ratchet 计数器自证、artifacts 读取检测器自证）；第 281 行 describe/it 同行（C1）"
  - "tests/unit/t0040（扁平 `decision.create #2`、`task #${ordinal}` → 结构化 label/ordinal 断言）、t0041（12% tint 正向断言 → not 含 + rail/dot 正向 + head padding）、t0051（`color-mix(...popover-identity` 正向 → not 含 + rail 正向）"
  - "D-265 未回归：`state.js:26 isCloseable`、`registry.js:70`、`manager.js:207/247` 均不在 16cbd67 文件集；rAF：`frame.js` 未改；z map：`geometry.js` 未改且 `shell.css` 无 `z-index: 49`；五字段：`markup.js DECLARED_FIELDS` 未改"
  - "docs/design/0030-popover-covenant-style.md §20（:929–1082）+ §21（:1084–1192）；REV-T-0067-design-lead.md（C1–C5 / Q11 / Q15 / Q16）；D-272（todo/decisions.md:266）"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0073-popover-header-three-part-implementation.md（152 行；§1 前置映射、§2 实现、§3 测试与变异表、§4 预算、§5 门禁自报、§6 仍 OPEN、§7 风险）"
---

# REV-T-0073 — design-lead verdict（顶栏三段式实现的**设计合规**）

> Scope：只读复核 `16cbd67`、ADR-0030 §20+§21、REV-T-0067、D-272、T-0073 证据，以及 `markup.js` / `shell.css` / `tokens.css` / `icons.js` / 被迁移的三个旧测试与新增 `t0073` 的现行内容。**除本 verdict 文件外未修改任何文件。**

> Verdict：**`approve_with_conditions`**。实现把 REV-T-0067 的 C1–C5 **逐条兑现**，三段式、真实 rail、`titleId` 链、Q11 不染色、Q16 无分隔线、close 无 pressed、去盒化只用既有令牌、copy 几何未动、`shell.css` 净 0 —— 设计侧全部成立。四条条件都**不否定实现方向**：C1 是新测试文件的格式回归、C2 是证据口径表述、C3 是 forced-colors 下需登记的可见性减弱、C4 是序号 `aria-hidden` 与 §21.5 措辞的可及名分歧需择一明确。本 verdict **不**标记 T-0073 / T-0045 完成、**不**关 D-239 / D-266 / D-269 / D-272、**不**替代验收 L0–L6，**不**替代 Lead 亲跑门禁。

## 1. 五项请求检查

| # | 检查 | 结论 | 决定性依据 |
|---|---|---|---|
| 1 | C1–C5 实现侧闭合（tracked src / 零 artifacts / no new icon asset 且声明 / 真实 rail / titleId 链 / close 无 pressed / Q11 不染色 / Q16 无分隔线 / shell.css 净 0） | **pass（C1、C2、C4 有附注）** | `markup.js` / `shell.css` 均为 tracked；两文件零 `artifacts/brand` 串、零 `fetch(`；`POPOVER_ICONS` 计数仍 8 且 commit 显式声明「no new icon asset，不需要新的 source SHA-256」；rail 为真实 `<span>`、CSS 无 `::before/::after`；`aria-labelledby` 与 `id=titleId` 仍同指 `.cvn-title`；`.cvn-close` 无 `:active`；全文件无 `color-mix(...popover-identity`、无 `18%`；`.cvn-actions/.cvn-title-group/.cvn-head` 无分隔线；`shell.css` 前 1988 / 后 1988 |
| 2 | 三段式、ordinal 语义、去盒化用现有 token、copy 几何未动 | **pass** | 三个分组 testid 在 head 内按 identity→title→actions 顺序出现，组内顺序对齐 §19.6；ordinal 取 `record.ordinal`（`ids.js nextOrdinal(toolId)` → `manager.js:172`）而非 createSeq（`titleId` 用 createSeq 且不上屏）；去盒化全部落在 `transparent` / `--state-hover-bg` / `--state-active-bg` / `--color-text-secondary` 等既有令牌；`POPOVER_ICONS['popover-copy']` 未被改，渲染串仍来自 §18.3.6 `copy@16` |
| 3 | 旧 t0040/t0041/t0051 断言删除改写、无双语义；t0073 与变异证据可信 | **pass（C1）** | 三处旧正向断言都在原位置被替换为结构化/负向断言，源码里扁平 `name #n` 拼接已彻底删除（无 shim）；t0073 的 27 条带负向对照，变异表与「变异后已还原」的 sha 与我实测的 `75e76ce0…be936b` 一致 |
| 4 | D-244/D-247/D-248/D-265、z map、rAF、五字段、六稳定名无回归 | **pass** | 文件集只有 `markup.js` 一个 popover 模块；`state.js` / `registry.js` / `manager.js` / `frame.js` / `geometry.js` 全未动；`shell.css` 无 `z-index: 49`；`DECLARED_FIELDS` 原样；六个 `aria-label` 在 t0073 被整数组断言为原文 |
| 5 | L5/L6 未虚报；提交边界仅在 4 个 write_scopes | **pass** | evidence §6 明列 L5 未做（Lead 组织）、L6 未做（用户 only）、真实 Electron 视觉未做、D-239 未关闭前 T-0035 L6 仍记失败；commit 7 个文件全部落在 `markup.js` / `shell.css` / `tests/unit` / `evidence/AGENT-UI-ANNOTATIONS-001` 四个 scope 内 |

## 2. C1–C5 逐条闭合（实现侧）

| 条件（REV-T-0067） | 实现落点 | 判定 |
|---|---|---|
| **C1** 运行时权威落 tracked src | `markup.js` 产出三段结构 + rail + ordinal；`shell.css` 承载构图；两文件均 tracked | **pass** |
| **C1** 零 `artifacts/` 读取 | 两文件无 `artifacts/brand` 串、无 `fetch(` / `readFileSync(` / `require(`；t0073 自证检测器有判别力 | **pass** |
| **C1** §20/§21 不新增图标资产须显式声明 | commit body 明写「no new icon asset … no new source SHA-256 is required」；`Object.keys(POPOVER_ICONS).length === 8` 有测试钉 | **pass** |
| **C1-4** rail 用真实元素、禁伪元素 | `<span class="cvn-rail" aria-hidden="true"></span>`；CSS/markup 无 `.cvn-rail::` / `.cvn-head::` | **pass** |
| **C1-5** `titleId`→`aria-labelledby` 不变 | `.cvn-title` 仍持 `id=${titleId}`，序号是其子叶，不夺 id；十窗 id 不冲突有断言 | **pass（C4 见 §3）** |
| **C2-a** 4px 身份条是 §16.3 既定几何 | `width: var(--space-2)`，未引入 `--popover-header-rail-width`；head padding 让位 | **pass** |
| **C2-b** Q11 未决 → 暂不染色 | `.cvn-head` 已无 background，12% 浅染整处删除（非并存）；身份只走 rail + dot | **pass** |
| **C2-c** `#9` = 窗口实例序号 | `record.ordinal`（`nextOrdinal`），非 createSeq；次级 12px mono secondary | **pass** |
| **C3** close 无 pressed | `.cvn-close` 未加 `:active`；10% danger 仅 hover/focus；`--state-active-bg` 只挂 `.cvn-btn/.cvn-pin` | **pass** |
| **C4** 冻结预算净减或持平 | `shell.css` LF 1988→1988，repo `lineCount()` 1988；两口径净 0；就地合并既有单行规则，未新增规则块 | **pass（C2 为证据表述）** |
| **C5** 16px 非本批、去盒化才是真变更 | 16px 视觉未动；`.cvn-btn/.cvn-pin` 由 1px 边框 + 不透明底改为 `border:0` + `transparent` | **pass** |

## 3. 需要跟进但不否定方向的四项

- **C1（测试格式）** `tests/unit/t0073-popover-header-three-part.test.ts:281` 把 `describe(...)` 与首个 `it(...)` 挤在同一物理行，与同文件其余 7 个 `describe` 不一致。能跑、27 例齐全（我按 `^describe` / `\bit\(` 独立计数），但新文件首版就带格式回归，会干扰 grep 与覆盖率归属。随下一个测试提交拆成两行即可。
- **C2（证据口径）** evidence §4 同一行里「1988 / 1988 / 1989」混用了三种口径：repo `lineCount()`（1988）、LF 字符数（1988）、以及「split 保留末尾空残段」（1989，只有人为多给一个空元素才会出现）。净变化在每种口径下都是 0，C4 成立；但表格应一列一口径，避免后来的读者把 1989 当成 LF 计数从而怀疑「其实涨了 1」。只改证据文件，不动代码。
- **C3（forced-colors 可见性减弱）** 去盒化删掉了 `.cvn-btn/.cvn-pin` 的 1px 轮廓；在 `forced-colors: active` 下这两类按钮**静止态没有任何边框**，只能靠 16px `currentColor` 字形与焦点 `Highlight` 识别。§20.4 第 5 条要求「状态不靠底色区分」，本轮满足；但这是**比之前更弱的静止态可辨识度**，必须显式进入 L5 清单：「forced-colors 下 de-boxed 按钮靠字形 + 焦点 Highlight 可辨」。不得为了补边框而私自加回 `border`（那会再次变成可见盒子）。
- **C4（序号可及名分歧）** 序号现在是 `aria-hidden="true"`，所以 `aria-labelledby` 容器文本只贡献 `task.create`，**实例号已不在可及名里**；这与 §21.5 第 4 条「把序号纳入容器文本会进 aria-labelledby，须写进派发单」及 REV-T-0067 C2-c 的意图出现分歧。两种都合法：(a) 保留 `aria-hidden`，append-only 更正 §21.5 为「序号仅视觉、可及名只含 tool 名」；(b) 去掉 `aria-hidden`，让可及名为 `task.create #9`。**必须择一写明**，否则 shipped 行为（仅视觉）与 ADR 正文不一致且无人记录。N7 提示：若十个同 tool 窗并存，选 (a) 时读屏只看名字无法区分实例，L5 要专门验一次。

## 4. 逐项设计合规复核（`§20` / `§21` 对照）

| §20/§21 要求 | 实现 | 结论 |
|---|---|---|
| §20.1 三段式：身份区 → 标题区 → 动作簇；层级由左到右递减 | `.cvn-identity` / `.cvn-title-group`(`flex:1;min-width:0`) / `.cvn-actions`(`flex:none`) | 命中 |
| §19.6 顺序：抓手 → 钉住 → ●点 → 标题 → 复制 → 最小化/还原 → 关闭 | DOM 顺序逐项对齐，t0073 用 `indexOf` 单调性断言 | 命中 |
| §20.1 标题 `flex:1;min-width:0`，动作簇 `flex:none` 靠右 | 同上 | 命中 |
| §20.1 / §20.2 1px 中性容器框（`--color-border-strong`，来自 `.cvn-win`），头栏无整圈身份框 | `.cvn-win` 1px 未改；`.cvn-head` 无 background；`.cvn-rail` 为唯一身份边框载体 | 命中 |
| §20.1 / §16.3 4px 左轨全头栏高、装饰、`aria-hidden` | `position:absolute; top:0;bottom:0;left:0; width:var(--space-2)`；`pointer-events:none`；`aria-hidden` | 命中 |
| §20.1 / §20.2 8px 身份点紧贴标题左、与左轨同色同批轮换 | `.cvn-dot` 8px + `var(--popover-identity)` 未改 | 命中 |
| §20.1 主标签 `--fs-h2`/600/primary + ellipsis；次级 `--fs-xs` mono secondary + tabular-nums + `--space-2` | `.cvn-title-label` 承担 ellipsis；`.cvn-title-ordinal` 逐项命中 | 命中 |
| §20.1 / §20.2 动作簇透明底、16px 矢量、32×32 命中、簇内 4px | `border:0` + `transparent`；`min-width/min-height: var(--btn-height-md)`；`.cvn-actions{gap:var(--space-2)}` | 命中 |
| §19.3 C3 / §21.1 close 10% danger hover/focus，无 pressed | 未改的 `.cvn-close` 规则；无 `:active` | 命中 |
| §19.2 C2 六处稳定可及名逐字不变 | 整数组断言 `toEqual([...])` | 命中 |
| §20.4 forced-colors / reduced-motion / 焦点环恒 `--color-focus-ring` | 焦点环 `2px --color-focus-ring + 2px offset` 仍在 `.cvn-btn/.cvn-pin:focus-visible` 与 `.cvn-head/.cvn-resize`；`prefers-reduced-motion` 0ms 与 forced-colors `Highlight` 均未改 | 命中（C3 附注） |
| §20.2 / §16.1 不新增全局令牌 | `tokens.css` 未改；三个候选串在 css/markup/tokens 中均不存在 | 命中 |
| §21.7 C1「fresh clone 可渲染」 | 结构 + 图标字符串全在 tracked 模块；`POPOVER_ICONS` 携带 §18.3 锚点与源哈希 | 命中 |

## 5. 测试与证据可信度

- **t0073（27 例 / 320 行 ≤400）**：断言是真结构断言（DOM 顺序、分组归属、`ruleOf()` 取声明块、`POPOVER_ICONS` 内容比对），**不是** `toContain` 全文匹配那种弱断言；负向对照覆盖了「旧形态必须消失」与「检测器本身有判别力」两面。
- **变异表可信**：evidence 报告「变异后已还原，`shell.css` sha256 回到 `75e76ce0…be936b`」，我独立计算实现后 `shell.css` = `75e76ce087bd1a5af227b945e699be6b4f781d7fa6cd59f10544654832be936b`，**逐字节一致**；实现前 `0fa021fc…ddbb68f` 亦与 evidence 记录一致。这两点让「变异-还原」不是自述。
- **迁移的旧断言无双语义**：扁平 `name #n` 拼接在 `markup.js` 里已不存在（不是保留两套输出再择一），t0040 改为结构化断言；t0041/t0051 把 12% tint 的正向断言改为负向 + rail/dot 正向，与 §21.4 的「待迁移实现态已删除而非并存」一致。
- **门禁**：evidence §5 自报 `pnpm test 163 files / 1200 tests`、`typecheck` / `build` / `check` 均 exit 0。**这些是执行者自报**，本 verdict 未复跑；R1 门禁由 Lead 亲跑并贴输出（L2）。

## 6. 边界与未做（诚实声明）

- 未运行任何 `pnpm` 命令、未起 Electron、未做真实会话截图；`L5` 计算样式 / `L6` 用户点检均未做，evidence 也如此声明，无虚报。
- 未做视觉像素比对；rail 与左上圆角的叠合（N1）、320px 宽度下标题被压缩的观感（evidence §7.4 自述）都留给 L5/L6。
- 只写本 verdict；不标记 T-0073 完成、不关任何决策、不改实现、不改 ADR（C4 的 §21.5 更正应在后续 append-only 任务里做）。

## 7. Bottom line

**实现按 §20+§21 落地准确，C1–C5 的实现侧条件全部闭合，范围纪律干净（7 文件全在 4 个 write_scope 内），旧语义删除彻底、未留双语义，测试非空转且变异-还原可被哈希证伪。** 四条条件都是「写清/择一/登记」级别，不是返工：C1 拆一行测试、C2 统一证据口径、C3 把 forced-colors 弱化写进 L5 清单、C4 明确序号是否进可及名。清掉后可直接进入 L5；验收 L0–L6 与 R1 门禁仍由 Lead 亲跑，L6 由用户点检。
