---
reviewer: "dev-reviewer"
generation: "dev-reviewer v10 generation（deepseek-flash）；本轮唯一写入 = 本 verdict 文件"
task: "T-0079 — dev-reviewer 对 122db61（T-0077 / D-273）的针对性 dev 复核。只读 16cbd67 → 122db61 增量，对照 REV-T-0073-dev-reviewer.md 的 P1–P5 与 D-273。write scope: .chorus/reviews/REV-T-0077-dev-recheck.md only。"
review_task: "Targeted recheck of 122db61 against my own REV-T-0073 verdict: (1) P1 ordinal aria-hidden removed, accessible name task.create #9, six button labels unchanged; (2) P2 evidence separates 'path bytes unchanged' from '1x-DPR optical variant pending L5'; (3) P3 t0073 describe/it split, zero same-line occurrences; (4) P4 six mutation injections + hit test names credible, red-test fixture fix is a root-cause fix (live memory drift no longer matters); (5) P5 320px ellipsis written into L5; (6) D-244/D-247/D-248/D-265/z map/rAF/five fields no regression, commit boundary within write_scopes."
risk: "R1（运行时视觉 + a11y + 测试输入权威；Lead 保留 L5/L6 与门禁所有权）"
verdict: "approve"
open_observations:
  - "O-1（P2 仅部分闭合，按 D-273 范围不阻塞）：evidence §3.1 / §8.4 L5-2 已把 rail 4px 与图标描边写进「真实 Electron DPR=1 取整」核对项，方向正确；但我 REV-T-0073 P2 的原始判断仍成立——`vectorIcon` 输出固定 `width/height` 的 SVG、全仓无 `shape-rendering`/`vector-effect`，所以『1× DPR 光学版已生效』在运行时仍无判别力。D-273 与 T-0077 acceptance 都没有把『L5 显式声明「路径字节未变 ≠ 光学版已生效」并替换提交信息措辞』列为必做，故我按批准放行，但保留此条：L5-2 通过之前，§21.2 C5-1『16px 光学版已交付』只能读作『图标表条目已交付』。"
  - "O-2（§21.5 的『append-only 更正』没有发生）：D-273 选了出口 (a)（去掉 aria-hidden），ADR 正文无需改即可自洽（§21.5 第 4 条原文本来就假设序号进入容器文本），所以本提交『no ADR edits』是对的。记录一笔：ADR 未新增 §22，后续若他人重读 §21.5 第 4 条不会看到 D-273 的裁决，只能从 decisions.md:267 和本提交找到。"
  - "O-3（旧变异表仍留在证据里）：§3.1 现在同时列出 T-0073 轮旧 6 类（伪元素 rail / 扁平标题 / 按钮恢复盒子 / 分隔线 / 12% tint / close pressed）与 T-0077 轮 M1–M6，并明说『两类集合命中用例名不同，不互相替代』。我实测：旧『.cvn-actions 加 border-left』类注入**已经不会被当前 t0073 打红**（P4 第二节里的分组选择器盲区，至今未补）。旧表按历史留痕可以保留，但读者若把它当成现行防线会高估覆盖。"
  - "O-4（伪负向对照仍在）：t0073 :362 的 `expect(lineCount(CSS) - 1).toBeLessThan(after)` 对任何 ≥2 行输入恒真（我 REV-T-0073 N4 已指出），本轮未改。真正有判别力的是 `after <= 1988` 与我独立实测的三种口径。"
  - "O-5（P4 第二半的遗留缺口）：`body{…border-left}` / `body{…background: color-mix(...--popover-identity)}` 这类级联注入仍不被 t0073 抓到（正则钉在独立选择器块上）。CSS 是级联的，这属**真实可落地缺陷**未被覆盖。D-273 只要求『变异重放信息补足』，故不阻塞；下一代若再收 CSS 断言，建议统一改用「按选择器 + 属性级」的解析，而不是正则块匹配。"
  - "O-6（新断言的一处小弱点）：t0073『yields the dialog accessible name』用 `filter(c => !c.startsWith('cvn-'))` 剔掉 class 片段——这个是**为当前 markup 形状量身写**的启发式，不是真正的 accname 计算；若日后 title 容器内出现非文本节点或其它 class 形态，该过滤器会误剔。当下 markup 形状固定，27→33 例仍能打红 M2，可用。"
checklist:
  p1_ordinal_aria_hidden_removed: pass
  p1_accessible_name_task_create_hash9: pass
  p1_six_stable_button_labels_unchanged: pass
  p2_evidence_separates_bytes_from_optical_variant: pass_with_observation_o1
  p3_t0073_describe_it_split_zero_same_line: pass
  p4_six_mutations_with_injections_and_hit_names: pass
  p4_red_test_fixture_fixes_root_cause: pass
  p5_320px_ellipsis_in_l5: pass
  d273_rail_z_index_no_border: pass
  d273_focus_visible_primary_no_pressed: pass
  d244_d247_d248_d265_no_regression: pass
  zmap_raf_five_field_no_regression: pass
  q11_no_tint_q16_no_divider_still_open: pass
  shell_css_net_zero_three_conventions: pass
  commit_boundary_within_write_scopes: pass
  l5_l6_not_falsely_claimed: pass
  task_not_marked_complete: pass
evidence_refs:
  - "git diff 16cbd67 122db61 --stat = 11 files（markup.js +6/−2、shell.css +4/−4 行内、t0040 +7/−4、t0073 +73/−2、context-packet.test.ts +30/−9、evidence +136、tests/fixtures/context-packet/{README,team/memory/dev-reviewer.md,team/roles/manifest.json,todo/decisions.md,todo/plan.md} 共 5 文件新增）；commit message 带 Decision: / Why:"
  - "write_scopes（board.jsonl T-0077 seq 180）= [markup.js, shell.css, tests/unit, tests/fixtures/context-packet, evidence/AGENT-UI-ANNOTATIONS-001]；11 个变更路径逐一落在其中，无越界；未触 ADR / registry / todo 主体 / 任务状态 / 索引。注：`todo/decisions.md` 里的 D-273 行是 Lead 在 51d501f 加的，不是本提交"
  - "markup.js 现行：`<span class=\"cvn-title-ordinal\">#${escapeHtml(ordinal)}</span>`（L101）无 aria-hidden；全文件 aria-hidden 仅剩 rail / grip / dot 三处装饰者 + 注释 + svg 属性"
  - "shell.css `.cvn-rail` 行内新增 `z-index: 1`（rail 规则：`position: absolute; z-index: 1; top…`，无 border）；`.cvn-btn:focus-visible, .cvn-pin:focus-visible` 行内新增 `color: var(--color-text-primary)`；`.cvn-close` 仍无 `:active`、仍 10% danger"
  - "shell.css 三口径实测（本会话）：A 仓库 lineCount 1988 / B LF 1988 / C split('\\n') 1989，16cbd67 与 122db61 同值；122db61 worktree sha256 = DFCEB50DC80A06AE924615954D5FD966ECA06BF3564B7E6811CD314E615F05C4（evidence §4 一致）"
  - "测试实测：`node node_modules/vitest/vitest.mjs run` = 163 files / 1208 tests 全绿（与 Lead 交接一致）；t0073 单跑 33/33；t0040 23/23；context-packet 4/4；t0073 文件 386 行 ≤400、`it(` 计数 33、同一行同时出现 describe 与 it 的行数 = 0"
  - "变异复算（虚拟注入，不写盘）：M1 删 `z-index` → 检测到；M3 删 focus `color` → 检测到（outline 保留）；M4 前缀 `border-left` → 检测到；M6 `background: color-mix(in srgb, var(--popover-identity) 12%, …)` 注入 `.cvn-head` → 被 t0073 的 `.cvn-head{…background:\\s*color-mix` 正则在**规则层**命中（注意全局 not-contains 不命中，见 O-4/O-5）"
  - "context-packet 修复实测：worktree 真实 `team/memory/dev-reviewer.md` 当前**不含** `task-89`（sha256 前 8 位 69122E95，与 evidence §8.2 还原值一致），而测试仍 4/4 绿 ⇒ 测试已不依赖真实卡正文；`inferMemoryCard(repoRoot,'dev-reviewer')` 仍断言真实 manifest 映射（context-packet.ts:87–91 只读 manifest，不读正文）"
  - "无回归文件集（git diff --name-only 16cbd67 122db61）全部为空：manager.js / registry.js / state.js / geometry.js / frame.js / controller.js / ids.js / interactions.js / agent-tools-ui.js / tokens.css / icons.js / team/roles/manifest.json；ADR 与 todo 正文未改（decisions.md 差异只来自 51d501f）"
  - "参照：.chorus/reviews/REV-T-0073-dev-reviewer.md（P1–P5）、todo/decisions.md:267（D-273）、.chorus/tasks/board.jsonl T-0077 定义、evidence/AGENT-UI-ANNOTATIONS-001/t0073-popover-header-three-part-implementation.md §3.1/§4/§8"
---

# REV-T-0077 — dev-reviewer 针对性复核（122db61 相对 16cbd67）

> Scope：只读 `git diff 16cbd67 122db61`（11 文件）、现行 `markup.js` / `shell.css` / `t0073` / `t0040` / `context-packet.test.ts` / `tests/fixtures/context-packet/` / evidence，对照我自己在 `REV-T-0073-dev-reviewer.md` 给出的 P1–P5 与 D-273。**除本 verdict 文件外未修改任何文件；未标记任何任务完成；未关闭 D-239/D-266/D-269/D-272/D-273。** 未运行 `pnpm typecheck` / `pnpm build` / `pnpm check`（R1 门禁归 Lead）；`pnpm test` 我以直接调用 vitest 独立复跑。

> Verdict：**`approve`**。P1 / P3 / P4 / P5 已闭合；P2 **按 D-273 的范围**部分闭合，我保留一条不阻塞的观察（O-1）。rail 的 `z-index: 1` 与 focus-visible 图标色两项 D-273 追加要求也正确落地且**未破坏**去盒化 / Q11 / Q16 / close 无 pressed。**L5 / L6 仍未做，本 verdict 不代替验收 L0–L6。**

## 1. 逐项闭合（按 Lead 的 6 个核对项）

### 1.1 P1 — 序号去掉 `aria-hidden`，可及名含 `#9`

| 检查 | 结论 | 依据 |
|---|---|---|
| `.cvn-title-ordinal` 无 `aria-hidden` | **pass** | markup.js L101：`<span class="cvn-title-ordinal">#${escapeHtml(ordinal)}</span>`；全文件 `aria-hidden` 只剩 rail / grip / dot（装饰者）与 svg 属性 |
| 可及名 = `task.create #9` | **pass** | t0073 新增用例按 AT 方式解析 `aria-labelledby → container → textContent` 得到 `task.create#9`；`ordinal` 仍走 `escapeHtml`，注入面未扩大 |
| 六处稳定按钮 `aria-label` 不变 | **pass** | t0073 :150–160 仍逐字断言 §19.2 C2 的六项且顺序不变；本提交 markup 除 ordinal 外未改 armature |
| 序号缺失时整叶不渲染 | **pass** | `ordinal ? … : ''` 仍在，t0073『no-ordinal』用例仍绿 |
| 连带同步 t0040 | **pass** | 两处 `aria-hidden="true"` 字面断言改为无 `aria-hidden` 形态，并各加一条 `not.toMatch(/cvn-title-ordinal[^>]*aria-hidden/)` 负向断言；没有留下第二套语义 |

我另外注意到一处**有意义的行为改善**：此前 `manager.snapshot().titles`（manager.js:231 `name #ordinal`）是唯一能区分同 tool 十窗的文本；现在对话框自身的 accname 也带 `#9`，读屏用户不再需要靠窗口列表。这与 D-273 的理由一致。

### 1.2 P2 — evidence 是否把「路径字节未变」与「1× DPR 光学版」分开

- evidence §8.4 L5-2 已经把「rail 4px / 图标描边 1.3·1.5 在 DPR=1 下的取整抖动」写成**必查的真实会话项**，并给了判定方式（截图量 rail 像素宽 = 4、描边不发虚、与 2× 对照）。方向正确。
- **但**我 P2 的原始判断没被处理：`vectorIcon` 仍输出固定像素 SVG、全仓仍无 `shape-rendering`/`vector-effect`，所以「§19.4 16px 光学版已生效」在运行时依旧无法自证；提交信息里那句『geometry stays byte-identical to ss18.3.6 / §19.4』也仍然停在『字节』层面没有说明。
- D-273 与 T-0077 acceptance **都没有**把这条列为必做，所以我不据此扣分，只保留 **O-1**：L5-2 通过之前，§21.2 C5-1 只能读作『图标表条目已交付』，不能读作『光学呈现已生效』。

### 1.3 P3 — `describe`/`it` 同行

**pass**。同一物理行同时出现 `describe(` 与 `it(` 的行数 = **0**；`it(` 计数 33（27 + 6 新增），文件 386 行 ≤ 400（t0073 自身预算断言仍绿）。

### 1.4 P4 — 变异证据与红测试修复

**变异表**：现在每条都有「注入片段 + 失败数 + 命中用例名」，并且注明「在临时副本上重放、每条之间完全还原、还原后 sha256 相等」。我虚拟复算了 4 条，检测关系全部自洽：

| 变异 | 我复算的结果 |
|---|---|
| M1 删 `.cvn-rail` 的 `z-index: 1` | 规则层不再含 `z-index: 1` ⇒ `declares z-index: 1…` 必红 |
| M3 删 focus-visible 的 `color` | focus 规则不再含 primary、outline 仍在 ⇒ 只有该用例红 |
| M4 给 `.cvn-rail` 前缀加 `border-left` | rail 规则命中 `(^|;|\s)border…:` ⇒ `does not restore a border…` 必红 |
| M6 给 `.cvn-head` 注入 12% tint | 命中 `.cvn-head\s*\{[^}]*background:\s*color-mix` ⇒ `paints no identity tint…` 必红 |

M2（回填 `aria-hidden` 打红 2 条）与 M5（close 加 `:active` 打红 3 条）的结构也成立：两条独立断言（结构 + accname）分别钉住可见性与可及名，不属重复计数；`.cvn-close[^{}]*:active` 与 close 的 10% 断言确实会被同一条变异打红。

两点保留（O-3 / O-5，不阻塞）：旧的 6 类变异表与新的 M1–M6 并存，命名说明了两者不互相替代，但旧表里的『`.cvn-actions` 加 border-left』那类注入**已经不会被当前 t0073 打红**；`body{…}` 级联注入也仍不在覆盖范围内。

**红测试修复**（这是本轮最实的一段）：

- `buildRoleContextPacket` 的输入改指 `tests/fixtures/context-packet/`（固定 `task-89` + `T-MEM-1` + `FIXTURE-PLAN-01`/`FIXTURE-DEC-01`），不再读真实 `team/memory/` 与 `todo/`；
- `inferMemoryCard` 对**真实** `repoRoot` 的断言保留，但只断言 manifest→路径映射（查实现：`context-packet.ts:87–91` 只读 manifest，不读卡正文）⇒ 不随记忆漂移；
- **我用自己的证据交叉验证**：当前 worktree 的真实 `team/memory/dev-reviewer.md` 已经**不含** `task-89`（旧测试在这一刻仍会红），而修复后的测试 4/4 绿 ⇒ 测试确实不再依赖真实卡正文，修的是根因而不是把断言改软；
- fixture 的 README 是标准五段（职责 / 边界 / 依赖 / 设计取舍 / 约束）。

### 1.5 P5 — 320px 省略写进 L5

**pass**。evidence §8.4 L5-1 明确要求真实 Electron 320px 宽下用计算样式 + 截图核对：`.cvn-title-label` 出现 ellipsis、标题不撑破 `.cvn-head`、`#9` 仍可见不被裁；并说明了为什么 CSS 断言不能替代（视觉省略 ≠ 溢出/压缩变形）。§7.4 的风险条目也改成了指向 L5-1 的指针。

### 1.6 无回归与提交边界

| 项 | 结论 | 依据 |
|---|---|---|
| D-244 / D-247 | pass | `agent-tools-ui.js` / `controller.js` / `registry.js` / `manager.js` 在本提交中零改动 |
| D-248 五字段 | pass | `DECLARED_FIELDS` / `toolDetailMarkup` 未动 |
| D-265 外部点击 | pass | `state.js`（`isCloseable`）/ `controller.js` 未动 |
| z map / rAF | pass | `geometry.js` / `frame.js` 未动；无 `z-index: 49` |
| Q11 / Q16 仍 OPEN | pass | 无 `color-mix(...--popover-identity)`、`.cvn-head` 无 background、无分隔线；`.cvn-rail` 仍以 `background: var(--popover-identity)` 承担身份 |
| D-273 rail `z-index: 1` | pass | 行内追加，**未加回 border**，`.cvn-rail` 规则内无 `border-*`；`pointer-events: none` 保留 |
| D-273 focus-visible 图标色 | pass | `.cvn-btn/.cvn-pin:focus-visible` 追加 `color: var(--color-text-primary)`，与 §20.3 focus-visible 行一致；**close 仍无 pressed**（`--state-active-bg` 仍只在 `.cvn-btn/.cvn-pin:active`） |
| 三口径 shell.css | pass | A/B/C = 1988/1988/1989，16cbd67 与 122db61 同值；两处改动都是**行内追加声明**，不新增行（我实测 blob LF 均 1988） |
| 提交边界 | pass | 11 个路径全部落在 5 个 write_scopes 内；ADR / registry / 任务状态 / 索引未改（`todo/decisions.md` 的 D-273 行来自 51d501f，非本提交） |
| L5 / L6 | pass | 未做即写未做；evidence §8.4/§8.5 明确交 Lead / 用户 |

## 2. 观察（均为不阻塞，供下一代接手）

- **O-1（P2 残留）**：『字节未变』与『16px 光学版已生效』仍未在文字层分开；L5-2 通过前，§21.2 C5-1 只能读作图标表条目已交付。
- **O-2**：D-273 选了出口 (a)，ADR 正文无需改即可自洽；记录一笔 —— ADR 没有新增 §22，后续读者只能从 `todo/decisions.md:267` 与本提交找到 D-273。
- **O-3**：证据里旧 6 类变异表与新 M1–M6 并存，旧集合里『actions 加 border-left』一类已经打不红当前测试；按历史留痕保留可以，但别当成现行防线。
- **O-4**：t0073:362 的 `lineCount(CSS) - 1 < after` 仍是恒真伪对照（REV-T-0073 N4），本轮未改；判别力来自 `after <= 1988` 与实测。
- **O-5**：`body{…}` 级联注入仍不覆盖；建议下次收 CSS 断言改用「选择器 + 属性级」解析而非正则块匹配。
- **O-6**：accname 断言里 `filter(c => !c.startsWith('cvn-'))` 是为当前 markup 形状量身写的启发式，不是真正的 accname 计算；当下可用，形状一变要重写。

## 3. 边界与未做

- 未跑 `pnpm typecheck` / `pnpm build` / `pnpm check`；`pnpm test` 我直接调 vitest，得到 **163 files / 1208 tests 全绿**，与 Lead 交接一致。
- **未做 L5 真实 DSH 会话、未做 L6 用户点检**；rail 在 1× DPR 的实际像素宽、forced-colors 下压平后的可辨性、320px 极限宽度的省略点均**未验证**，只能由 L5 判定。
- 未改任何产品代码 / CSS / 测试 / evidence；未标记 T-0073 / T-0074 / T-0077 完成；未关闭任何 D-#。

## 4. Bottom line

**`approve`**。我 REV-T-0073 的 P1（序号可及名）、P3（describe/it 同行）、P4（变异证据可重放 + 红测试根因修复）、P5（320px 进 L5）**全部闭合且有可复核证据**；P2 按 D-273 范围**部分闭合**，我保留 O-1 作为 L5 输入。D-273 的两项追加（rail `z-index: 1` 不加边框、focus-visible 图标色）落地正确，去盒化 / Q11 / Q16 / close 无 pressed / 三口径净 0 / 提交边界均无回归。L0–L6 仍由 Lead 亲跑，L5/L6 不可由 Agent 代替。
