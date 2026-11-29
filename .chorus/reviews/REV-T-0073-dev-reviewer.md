---
reviewer: "dev-reviewer"
generation: "dev-reviewer generation N（v10 re-spawn，deepseek-flash）；本轮唯一写入 = 本 verdict 文件"
task: "T-0074 — dev-reviewer 独立评审 commit 16cbd67（feat(ui): implement v10 popover header three-part composition, T-0073）。write scope: .chorus/reviews/REV-T-0073-dev-reviewer.md only。"
review_task: "Read-only independent dev review of 16cbd67 against ADR-0030 §20+§21 / REV-T-0067 C1–C5 / D-272 / D-244/D-247/D-248/D-265: (1) C1–C5 实现侧闭合（tracked src 权威、零 artifacts 读取、无新 icon asset 且显式声明、rail 真实元素、titleId→aria-labelledby 链路、close 无 pressed、Q11 不染色、Q16 无分隔线、shell.css 净 0 且两口径实测）；(2) 三段式 DOM / ordinal=record.ordinal / 去盒化只用于既有 token / copy 几何未动；(3) t0040/t0041/t0051 旧断言删除或改写、无双语义，t0073 27 例与 6 类变异证据可信；(4) D-244/D-247/D-248/D-265、z map、rAF、五字段详情、六处稳定可及名无回归；(5) L5/L6 未虚报、提交边界在 4 个 write_scopes 内。"
risk: "R1（运行时视觉 + a11y + 冻结预算；Lead 保留 L5/L6 与门禁所有权）"
verdict: "approve_with_conditions"
conditions:
  post_approvement_must_do:
    - "P1（a11y 行为与 ADR / 派发单事实不符，须在关闭前显式裁决）：ordinal 元素带 `aria-hidden=\"true\"`，因此 shipped 对话框可及名是 `task.create`，**不含** `#9`。这与 §21.5 第 4 条 / §21.7 C2-(c)（『把序号纳入 aria-labelledby 容器文本是 DOM 变更，须写进派发单』，读法为『已纳入』）、D-272『#9 视觉次级实例序号』的语境、以及 T-0073 派发单 acceptance『#9 remains nextOrdinal/record.ordinal secondary instance number』（未声明 visual-only）互相矛盾；evidence §7.3 自称『符合 §21.5 第 4 条既有期望』不成立。两个出口二选一并在下一个提交留痕：(a) 去掉 `aria-hidden`，可及名恢复为 `task.create #9`（与 §21.5 原意一致），或 (b) 保留 visual-only 并在 ADR 走 append-only 明确『序号不进可及名』。不得维持『代码 visual-only、文档说已纳入』的双语义。"
    - "P2（前置声明不适用于 16px 渲染；须把判别力缺口变成可见失败）：`vectorIcon`（markup.js:9-14）始终输出 `width/height=` 的**具体像素**并省略 `shape-rendering`；`icons.js` 里 §19.4 的 16px『光学呈现』只体现为 `strokeWidth: 1.3` 的数值缩放（另有 `display:[16,16]`），没有任何 `shape-rendering`/`vector-effect`/`crispEdges` 提示（全仓 `scripts/ src/ tests/unit/` 零命中）。因此提交信息『copy icon geometry stays byte-identical to ss18.3.6 / §19.4』只能支持『路径字节与图标表条目未变』，**不能**支持『16px 光学呈现已在运行时生效』；这与 §21.2 C5-1『icons.js 的 16px 光学版（§19.4 C4）已交付』共享同一隐含前提。当前无 L5，不能判定运行时观感，故不阻塞本提交，但必须在 L5 包内作为显式核对项（关闭截图 + 1× DPR 下 copy/close/minimize 描边是否均匀），并在证据里撤回『geometry byte-identical = 光学版已生效』的强表述。"
    - "P3（测试卫生，非行为）：tests/unit/t0073-popover-header-three-part.test.ts:281 把 `describe(...)` 与首个 `it(...)` 压在同一物理行（其余 7 个 describe 均分行）。解析与 27 例运行均正常（我复跑 27/27 通过），但 grep/覆盖归因会失真；后续测试提交拆行。与 REV-T-0073-design-lead C1 同一事实，不重复计为新缺陷。"
    - "P4（变异证据的容器与不可重放）：evidence §3.1 的 6 类变异表只有『注入的缺陷 → 失败用例数』，没有容器信息；按当前断言结构，`body { border-left: … }` / `body, .cvn-actions { border-left: … }` / `body { background: color-mix(in srgb, var(--popover-identity) …) }` 三种注入都不会被 t0073 抓到（T1/T5/Mx 的正则都钉在 `\\.cvn-head` / `\\.cvn-actions` / `\\.cvn-title-group` 的**独立块**上），而 CSS 是级联的，body 级 divider 与仅覆盖 `.cvn-head { background }` 的 tint 注入都属于真实可落地缺陷。我用虚拟变异（不写盘）验证：`.cvn-head {…border-left}`、`.cvn-close:active`、`.cvn-head {…background: color-mix(...12%)}` 三类**会被抓到**（检测器有判别力），但 6 条里没有一条记录注入位置/完整 CSS 片段与命中用例名，所以『6 类变异均被抓到』不可重放。建议把变异清单升级为『注入片段 + 命中 test 名』并存档，或在测试里对 `body`/分组选择器补负向对照。"
    - "P5（条件性 L5 项，与视觉观察者可能重叠）：`.cvn-title` 由块级 `text-overflow: ellipsis` 改为 `display:flex; align-items:baseline; overflow:hidden`，省略改由 `.cvn-title-label { min-width:0; overflow:hidden; text-overflow:ellipsis }` 承担。正文 flex item 的 `text-overflow` 生效依赖其自身为块级/匿名块；本仓不在单测范围内可证，须在 L5 用 320px 默认宽 + 长 tool 名实测省略点与序号可见性；若 `.cvn-title-label` 需补 `display:block`，属实现修正而非新决策。"
  non_blocking:
    - "N1：`.cvn-head` 现为 `flex` + `gap: var(--space-4)`，尾部 `.cvn-resize` 又是 `.cvn-win` 的**子**节点，故 40px 头栏与缩放手柄之间会多出 8px；最小化窗高 `calc(--btn-height-md + --space-4 + 2px)` 依赖 §16.3 原式，若头栏实际占位随 flex 溢出而变，须按 §16.3 原式保持 42px（REV-T-0067 N7 的同类项），L5 逐项量。"
    - "N2：evidence §3.2 对 t0041 旧断言的描述使用 `\\.cvn-head{…background: color-mix(…12%…)}` 缩写，与 git 实测的 `toMatch(/.../)` 正则不同（结论方向一致）。属文档表述，可顺手更正。"
    - "N3：`git show 16cbd67:tests/unit/t0073-...test.ts` 取出为 CRLF+UTF-8（blob 319 LF / 17037 字符），worktree 为 LF / 16718 字符；`git diff HEAD` 为空、CRLF 归一后逐字相等，且 `.gitattributes` 为 `* text=auto eol=lf` + `core.autocrlf=true` → 版本库内容一致，非缺陷，仅提示其余证会看到 sha256 差异（evidence §4 的 shell.css 两个 sha256 同理：blob 与 worktree 因 CRLF 不同而不同，但行数/内容一致）。"
    - "N4：t0073 第 12 个『负向对照』（`:295` `expect(lineCount(CSS) - 1).toBeLessThan(after)`）对任何 ≥2 行的输入恒真，不能证明『计数器是活的』；真正有判别力的是 `after <= 1988` + 提交前后实测（我已独立实测 1988→1988）。建议下次改为注入 1 行临时字符串再测，或直接删掉这行伪对照。"
    - "N5：commit message『Q15 RULED → #9 is record.ordinal（ids.js nextOrdinal window instance number）, not createSeq』与 §21.5 RULED 一致（manager.js:172 `ids.nextOrdinal(toolId)` → :185 写入 record）；但 §21.5 标题写『createSeq 链的窗口实例序号』易被读成 createSeq，建议后续 append-only 顺手更正为 nextOrdinal，避免第三次歧义。"
    - "N6：`.cvn-actions` 内首按钮仍保留 `padding: 0 var(--space-4)`（32×32 命中下限由 min-width 保证），三段间距在 40px 内实测值为 12 / 4 / 4 / 8（padding-left 让 rail + identity gap + head gap），与 §20.2 表『头栏水平内边距 8px』的字面值不同但语义等价（8 + 4 让位）；L5 量测时按 12/4/4/8 记录，不要当成缺陷。"
checklist:
  c1_tracked_src_authority: pass
  c1_zero_artifacts_runtime_reads: pass
  c1_no_new_icon_asset_declared: pass
  c1_rail_is_real_element_no_pseudo: pass
  c1_titleId_to_aria_labelledby_chain: pass
  c2_rail_4px_is_existing_token: pass
  c3_close_no_pressed: pass
  c4_shell_css_net_zero_both_conventions: pass
  c5_deboxing_is_the_real_change: pass
  q11_no_tint: pass
  q16_no_divider: pass
  three_part_dom_order: pass
  ordinal_is_record_ordinal: pass
  copy_icon_geometry_untouched: pass
  de_box_only_existing_tokens: pass
  stale_t0040_t0041_t0051_migrated_no_dual_semantics: pass
  t0073_27_cases_non_vacuous: pass_with_condition_p4
  mutation_evidence_reproducible: pass_with_condition_p4
  ordinal_in_accessible_name_consistent_with_adr: fail
  d244_d247_d248_d265_no_regression: pass
  zmap_raf_five_field_ui_regression: pass
  six_stable_accessible_names: pass
  l5_l6_not_falsely_claimed: pass
  commit_boundary_four_write_scopes: pass
  task_not_complete: pass
evidence_refs:
  - "commit 16cbd67（父 c7feb74）= 7 files +516/−24：markup.js、shell.css、t0040、t0041、t0051、t0073（新增 319 行）、evidence t0073-...md（新增 152 行）；带 Decision: / Why:（L10）；`git diff HEAD` 对这些路径为空（worktree 与提交一致，仅换行归一差异）"
  - "write_scopes 核对（.chorus/tasks/board.jsonl seq 172/173，T-0073）= [src/.../popover/markup.js, src/.../shell.css, tests/unit, evidence/AGENT-UI-ANNOTATIONS-001]；7 个变更路径逐一落在 4 个 scope 内，无越界"
  - "shell.css 行数实测（同一会话）：父版本 git cat-file blob 68009 B / 1988 LF；当前 67029 B / 1988 LF；仓库 lineCount()（去末尾换行后 split）父 1988 / 现 1988；split('\n') 保留尾残段 父 1989 / 现 1989 ⇒ 两口径净 0。当前 blob sha256 = 75E76CE087BD1A5AF227B945E699BE6B4F781D7FA6CD59F10544654832BE936B（与 evidence §4 一致）；父版本按 git blob 取出的 sha256 = 52554B2C…（evidence 记的是 0FA021FC…，属 CRLF/存储形态差异，行数与内容核对一致）"
  - "markup.js 110 行：`.cvn-head` 子节点顺序 rail → .cvn-identity(grip/pin/dot) → .cvn-title-group(.cvn-title#titleId > label + ordinal) → .cvn-actions(copy/minimize/close)，与 §19.6 顺序一致；ordinal 无值时不渲染整个元素；`escapeHtml` 覆盖 label 与 ordinal"
  - "shell.css:955–964：`.cvn-head` 去 12% 浅染、`gap: --space-4`、`padding: 0 --space-4 0 calc(--space-4 + --space-2)`；`.cvn-rail{position:absolute;width:var(--space-2);background:var(--popover-identity)}`；`.cvn-btn,.cvn-pin{border:0;background:transparent;color:var(--color-text-secondary)}`；`.cvn-close` 无 `:active`、`color-mix(...--color-danger 10%...)` 未变；全文件无 `18%`；无 `.cvn-rail::` / `.cvn-head::`"
  - "命令实测：`node node_modules/vitest/vitest.mjs run` t0073/t0040/t0041/t0051/t0052 = 5 files / 91 tests 全绿；t0073 单跑 27/27；tokens.css 中 `--popover-identity` 零出现（仍是 §16.1 组件局部变量）；`Object.keys(POPOVER_ICONS).length === 8`，popover-copy sha256 = c812d71c… 与测试断言一致"
  - "虚拟变异（只改内存不写盘）：`.cvn-head {…border-left:1px…}`、`.cvn-head {…background: color-mix(in srgb, var(--popover-identity) 12%, …)}`、`.cvn-close:active` 三类均被 t0073 的正则检测到；但 `body{…}` / 分组选择器注入不在覆盖范围内（P4）"
  - "全量测试的独立观察：`vitest run` = 163 files / 1199 passed + 1 failed（tests/unit/context-packet.test.ts）。根因非本提交：该测试断言 dev-reviewer 记忆卡含 task-89，而 worktree 的 `team/memory/dev-reviewer.md` 被 DSH 重写后丢失该串；我用 `dist/runtime/session/context-packet.js` 对 HEAD 快照（git archive）与 worktree 分别求值：HEAD=true / worktree=false。16cbd67 不触及该文件"
  - "D-265：`controller.js` / `state.js(isCloseable)` / `manager.js` 未在提交集；D-244：`agent-tools-ui.js` / `controller.js` 未动；D-247：`registry.js`/`manager.js` CAPACITY=10 未动；D-248：`DECLARED_FIELDS` 五字段与 `toolDetailMarkup` 未动；rAF `frame.js`、z map `geometry.js` 未动，shell.css 无 `z-index: 49`"
  - "ADR-0030 §20（:929–1082）/ §21（:1084–1192）、REV-T-0067-design-lead、todo/decisions.md D-272 (:266，唯一)/D-244 :238/D-247 :241/D-248 :242/D-265 :259、evidence/AGENT-UI-ANNOTATIONS-001/t0073-popover-header-three-part-implementation.md"
---

# REV-T-0073 — dev-reviewer verdict（16cbd67 顶栏三段式实现的开发侧独立评审）

> Scope：只读复核 `16cbd67`（7 文件 +516/−24）、ADR-0030 §20+§21、REV-T-0067、D-272、T-0073 证据，以及 `markup.js` / `shell.css` / `icons.js` / `tokens.css` / 被迁移的三个旧测试与新增 `t0073` 的现行内容。**除本 verdict 文件外未修改任何文件；未标记任何任务完成；未关闭 D-239/D-266/D-269/D-272。** 未运行 `pnpm typecheck` / `pnpm build` / `pnpm check`（R1 门禁由 Lead 亲跑）；`pnpm test` 我以直接调用 vitest 的方式做了独立复跑以取得自己的基线。

> Verdict：**`approve_with_conditions`**。实现方向与 ADR §20+§21 一致：**三段式 DOM、真实 4px rail、`titleId` 链路保持、close 无 pressed、Q11 不染色、Q16 无分隔线、`shell.css` 两口径净 0、旧断言真正迁走且不留双语义、提交边界完全落在 4 个 write_scopes 内** —— 这些都是我在源码与测量上逐条复核成立的。阻塞项只有 **P1**（`aria-hidden` 让序号**不进**可及名，与 §21.5 / 派发单事实不符），它不推翻实现形态，只要求在不改结构的前提下两选一并留痕；因此不判 `request-changes`。**L5 真实会话与 L6 用户点检未做，不计入本 verdict；本 verdict 不代替验收 L0–L6。**

## 1. 逐项结论（按 Lead 给的 5 组检查）

### 1.1 C1–C5 实现侧闭合

| 前置 | 结论 | 证据 |
|---|---|---|
| C1 tracked src 权威 | **pass** | 结构与类名全部由 tracked `markup.js` / `shell.css` 产出；`git diff HEAD` 对这两路径为空 ⇒ 运行时形态 = 提交形态，不依赖 gitignored 设计目录 |
| 零 `artifacts/` 读取 | **pass** | 两个被改文件里唯一 `artifacts` 字样是 markup.js:8 的**注释**（原文已存在）；无 `fetch(`/`require(`/`readFileSync(`。t0073 的检测器有负向自证 |
| 无新 icon asset 且声明 | **pass** | `POPOVER_ICONS` 仍 8 项、锚点 `§18.3.x`、sha256 齐全，`icons.js` 未在提交集；commit message 显式写 `no new icon asset … no new source SHA-256 is required`（§21.7 C1-3 要求的『显式声明』已兑现） |
| 真实 rail、非伪元素 | **pass** | `<span class="cvn-rail" aria-hidden="true">` 是 `.cvn-head` 首子元素；全文件无 `.cvn-rail::` / `.cvn-head::`；t0073 第 90–96 行含阳性对照 |
| `titleId`→`aria-labelledby` | **pass** | `aria-labelledby="${titleId}"` 指向 `.cvn-win`，`id="${titleId}"` 仍在 `.cvn-title` 容器；序号是容器内子叶，未夺 id（t0073 :120–148 对 10 窗唯一性做了实测） |
| C3 close 无 pressed | **pass** | `.cvn-close` 无 `:active`；`--state-active-bg` 仍在 `.cvn-btn:active` / `.cvn-pin:active`；10% danger 未变，全文件无 `18%` |
| Q11 不染色 | **pass** | `.cvn-head` 无 `background`；全文件无 `color-mix(in srgb, var(--popover-identity)`；身份只剩 rail + dot 两个载体，且两者都 `aria-hidden`（与 REV-T-0067 N6 一致） |
| Q16 无分隔线 | **pass** | `.cvn-actions` / `.cvn-title-group` / `.cvn-head` 均无 `border-left/right`（含 `border-inline-*`），只用 `--space-4` 拉开 |
| C4 净 0 且两口径实测 | **pass** | 父 1988 LF / 现 1988 LF；`split('\n')` 保留尾残段 1989 → 1989。**两种口径净 0**，与 evidence §4 数字一致 |

### 1.2 三段式 DOM / ordinal / 去盒化 / copy 几何

- **三段式**：`rail`（chrome）→ `.cvn-identity`（grip→pin→dot）→ `.cvn-title-group`（`.cvn-title#titleId` → `.cvn-title-label` + `.cvn-title-ordinal`）→ `.cvn-actions`（copy→minimize→close），与 §19.6 顺序、§20.1 构图逐项一致；`.cvn-title-group` 吃剩余宽度（`flex:1; min-width:0`），`.cvn-actions` `flex:none` 靠右。
- **ordinal = `record.ordinal`**：`manager.js:172 ids.nextOrdinal(toolId)` → `:185` 写入 record，markup 直接渲染 `record.ordinal`；`createSeq` 只用于 `titleId`。t0073 用『`>#12</span>` 必须不出现』钉死 createSeq 不泄漏。**pass**。
- **去盒化只用既有 token**：`border:0` / `background:transparent` / `color: var(--color-text-secondary)` / `border-radius: var(--radius-sm)` / 32×32 仍由 `--btn-height-md` 提供；未引入 `--popover-header-rail-width`、`--popover-title-ordinal-color`、`--color-control-close-hover`（t0073 :104–108 与 :307–318 双向校验，`tokens.css` 亦零命中）。**pass**。
- **copy 几何未动**：`vectorIcon('popover-copy', 16)` 与提交前路径完全一致（markup.js 未改 copy 按钮图标调用）；`popover-copy` sha256 与 §18.3.6 一致。**pass（但见 P2：『字节未变』≠『16px 光学版已在运行时生效』）**。

### 1.3 旧断言迁移与 t0073 可信度

- **t0040**：`decision.create #2` / `` `task #${ordinal}` `` 两条扁平串断言已换成结构化 `cvn-title-label` + `cvn-title-ordinal`；没有保留『扁平串仍应出现』的第二套语义。全仓再搜 `task #` / `decision.create #` 只命中 `t0052-window-manager.test.ts:188` 的 `manager.snapshot().titles`（manager.js:231 的 `name #ordinal`，属窗口列表可读名，不是标题 DOM）⇒ **无遗漏的旧语义**。
- **t0041 / t0051**：12% 浅染的正向断言改为 `not.toContain` + rail/dot 正向断言 + head padding 断言；两处同时断言 `.cvn-rail{width:var(--space-2); background:var(--popover-identity)}`，与 CSS 实测吻合。`describe` 标题改成『superseded by §21.4』，没有把旧规则改成『仍然有效』。
- **t0073 27 例**：我复跑 27/27 通过；结构上有负向对照（顺序单调性、旧扁平串 must-not、`.cvn-btn:active` 必须存在作 matcher 自证、伪元素检测器自证、artifacts 检测器自证）。**但『6 类变异证据』不可重放**（P4）：清单没有注入片段与命中用例名，且 `body` / 分组选择器注入不在覆盖范围。我用虚拟变异独立验证了 3 类（divider、close:active、12% tint 回到 `.cvn-head`）确实会被抓到 —— 检测器有判别力，这点成立；不成立的是『清单本身可复核』。

### 1.4 D-244/D-247/D-248/D-265、z map、rAF、五字段、稳定可及名

| 项 | 结论 | 依据 |
|---|---|---|
| D-244 非 hover 窗口不被无关 hover 关闭 | pass | `agent-tools-ui.js` / `controller.js` 均不在提交集；`window-node.js:49` 仍 `closest('[data-popover-action]')`（三段式只加包装，未改事件定位） |
| D-247 最多 10 窗 | pass | `registry.js` / `manager.js` 未动，`CAPACITY=10` 不变；`windowIdFor` / `nextOrdinal`（ids.js）未动 |
| D-248 五字段声明详情 | pass | `DECLARED_FIELDS` 与 `toolDetailMarkup` 逐字未改（markup.js:65-68 在 diff 之外） |
| D-265 外部点击语义 | pass | `isCloseable` 所在 `state.js` / `controller.js` / `manager.js` 不在提交集 |
| z map / rAF | pass | `geometry.js`、`frame.js` 未动；shell.css 无 `z-index: 49`，`.cvn-win` 仍是 50/60 带 |
| 六处稳定可及名 | pass | t0073 :150–160 断言 `aria-label` 序列**逐字等于**§19.2 C2 的六项（头栏抓手 / 钉住 / 复制详情 / 最小化 / 关闭 / 缩放手柄），且顺序与 §19.6 一致 |
| 最小化 42px | 未回归 | `.cvn-win[data-popover-state="minimized"] { height: calc(var(--btn-height-md) + var(--space-4) + 2px) !important }` 未改（§16.3 原式；但见 N1） |

### 1.5 L5/L6 与提交边界

- **L5/L6 未虚报**：commit message『L5 real-session and L6 user point-check are not performed here』、evidence §5『本代理自跑，Lead 仍需亲跑 R1』、§6『L5 / L6 未做』三处一致；没有把单测写成真实会话。
- **提交边界**：7 个变更路径全部落在 T-0073 的 4 个 write_scopes（`markup.js` / `shell.css` / `tests/unit` / `evidence/AGENT-UI-ANNOTATIONS-001`）内，**无越界**；未改 ADR / registry / todo / 任务状态 / 索引 / `tokens.css` / `icons.js`；`git show --check` 干净。

## 2. 必须处理项（approve 后仍需闭合，按优先级）

### P1（唯一实质项，a11y 事实一致性）— 序号不在可及名里，与 §21.5 / 派发单不符

`markup.js:100` 的 ordinal 叶带 `aria-hidden="true"`，`aria-labelledby` 指向的 `.cvn-title` 文本因此只有主标签，**对话框可及名 = `task.create`，不含 `#9`**。

- §21.5 第 4 条、§21.7 C2-(c) 与 REV-T-0067 C2-(c) 都把『把序号纳入 `aria-labelledby` 容器文本』当作**会发生的 DOM 变更**并要求写进派发单；
- T-0073 派发单（board seq 172）acceptance 写的是『#9 remains `nextOrdinal`/`record.ordinal` **secondary instance number**』，未写 visual-only；
- evidence §7.3 自称『这符合 §21.5 第 4 条的既有期望』——**不成立**：现状是 visual-only。

后果不是视觉 bug，而是：读屏用户在多窗共存时听到的都是 `task.create`，实例区分只剩 `manager.js` 的窗口列表文本。这是**可观察的 a11y 行为变化**，且没有任何裁决留痕。两个出口都能接受，但必须选一个并留痕：（a）去掉 `aria-hidden`（回到 §21.5 原意），或（b）保留 visual-only 并 append-only 更正 ADR。**不得**让『代码 visual-only、文档说已纳入』并存（L13 / L10）。

### P2（须在 L5 包里显式核对，并从证据撤回强表述）— 『16px 光学呈现』没有运行时判别力

`vectorIcon` 输出的是**具体像素尺寸的 SVG**（`width="16" height="16" viewBox="0 0 16 16"`，markup.js:13），并且不带任何 `shape-rendering` / `vector-effect`；`icons.js` 里 §19.4 的 16px 光学版只体现为 `strokeWidth: 1.3`（`display:[16,16]`）。全仓 `scripts/ src/ tests/unit/` 搜 `shape-rendering|vector-effect|non-scaling-stroke|crispEdges` 零命中。

所以：
1. 提交信息『copy icon geometry stays byte-identical to ss18.3.6 / §19.4』在**字节意义**上成立（我没发现任何路径/描边改动），但**不能**推出『16px 光学呈现已生效』；
2. §21.2 C5-1 与 evidence §1『icons.js 的 16px 光学版（§19.4 C4）已交付』共享同一个隐含前提 —— 交付的是**图标表条目**，不是**渲染提示**。

我没有 L5，不能判定运行时观感，**因此不阻塞**；但 L5 包必须写死一项：1× DPR 下 close/minimize/copy 三个 16px 图标的描边是否均匀、与 §20.2『16px 视觉』截图一致；并在证据里把『byte-identical』与『光学版已生效』分开写。

### P3（测试卫生）— t0073:281 `describe`/`it` 同行

非行为问题（27 例正常跑），后续测试提交拆行；与 REV-T-0073-design-lead C1 同一事实。

### P4（变异证据不可重放 + 检测范围缺口）

见 §1.3。建议把 6 条变异升级成『注入片段 + 命中用例名 + 容器』并存档；同时补 `body` / 分组选择器级的负向对照（当前 `body{…border-left}` 或 `body{…background: color-mix(...identity)}` 不会被抓）。

### P5（L5 项）— 标题省略的实现风险

`.cvn-title` 从块级 ellipsis 改为 `display:flex` 后，省略落到 `.cvn-title-label`。flex item 上的 `text-overflow` 需要其自身形成块级/匿名块才生效；这在本仓单测里不可证。L5 必须用 320px 默认宽 + 长 tool 名确认省略点出现且序号仍可见；若需补 `display:block`，属实现修正，不是新决策。

## 3. 非阻塞观察

- **N1**（布局）：`.cvn-head` 改 flex + `gap: --space-4` 后，尾部 `.cvn-resize` 作为 `.cvn-win` 子节点会额外吃 8px 间隙；最小化窗高依赖 §16.3 原式，L5 按原式量 42px。
- **N2**（文档）：evidence §3.2 对 t0041 旧断言的描述是缩写，与 git 里的正则不完全一致，结论方向相同。
- **N3**（换行）：`git show 16cbd67:…t0073…ts` 取出为 CRLF（319 LF / 17037 chars），worktree 为 LF（16718 chars）；`git diff HEAD` 为空、CRLF 归一后逐字相等，`.gitattributes` `* text=auto eol=lf` + `core.autocrlf=true` ⇒ 库内内容一致。evidence §4 的两个 shell.css sha256 同理（blob vs worktree）。**不是缺陷**，但其余证会看到 sha 差异。
- **N4**（伪负向对照）：t0073 :295 `expect(lineCount(CSS) - 1).toBeLessThan(after)` 对任何 ≥2 行输入恒真，不能证明『计数器是活的』。真正有判别力的是 `after <= 1988`。
- **N5**（措辞）：§21.5 标题『`#9` 是 createSeq 链的窗口实例序号』易被读成 createSeq；实际是 `nextOrdinal`。建议 append-only 更正，避免第三次歧义。
- **N6**（L5 口径）：三段实测间距是 12 / 4 / 4 / 8（8px padding + 4px rail 让位 + identity gap + head gap），与 §20.2 表『水平内边距 8px』字面不同但语义等价，L5 别把它记成缺陷。

## 4. 关于 Lead 交接的『163 files / 1200 tests 全绿』

我独立复跑得到 **1199 passed + 1 failed**：`tests/unit/context-packet.test.ts` → `D-179 role context packet > injects the DSH memory card with verify-first disclaimer`，断言 dev-reviewer 记忆卡含 `task-89`。

根因**不在 16cbd67**（该提交不触及 `team/memory/**` 或 `context-packet`）：worktree 的 `team/memory/dev-reviewer.md` 已被 DSH 内存卡写入器重写（8 KiB 有界、丢弃最旧小节），`task-89` 随之消失；我用编译产物 `dist/runtime/session/context-packet.js` 对 **HEAD 快照（git archive）** 与 worktree 分别求值：HEAD → `true`，worktree → `false`。

因此：**(a)** 本次 `pnpm test` 红是工作区共享记忆卡被并发重写造成的假红，不是 T-0073 的缺陷；**(b)** 但它说明『`pnpm test` 全绿』会被**非提交内容**推翻 —— 建议 Lead 收口时在**提交内容**上重跑（stash 记忆卡或对 HEAD 快照跑），否则『全绿』不可复现。这是 L6 意义上『让失败可见』的一项，不是本 verdict 对提交本身的扣分。

## 5. 边界与未做

- 未运行 `pnpm typecheck` / `pnpm build` / `pnpm check`（R1 门禁归 Lead）；我只跑了 vitest 子集与全量以获取自己的基线。
- **未做 L5 真实 DSH 会话、未做 L6 用户点检**；没有 Electron 截图，因此 rail 圆角叠合、forced-colors 压平、1× DPR 图标描边、320px 极限宽度均**未验证**，不得由本 verdict 代替。
- 未改任何产品代码 / CSS / 测试；未标记 T-0073 / T-0074 完成；未关闭任何 D-#。

## 6. Bottom line

**`approve_with_conditions`**。实现是可信的：C1–C5 逐条闭合、两口径 `shell.css` 净 0、真实 rail、`titleId` 链路、close 无 pressed、Q11/Q16 按未决默认、旧语义真删、边界干净。唯一实质项是 **P1**：`aria-hidden` 让序号**不进**可及名，与 §21.5 / 派发单的事实不符 —— 二选一留痕即可，不推翻结构。**P2** 提醒：『字节未变』不等于『16px 光学版已生效』，必须在 L5 用真实渲染证明，否则 §21.2 C5-1 的前提也一并悬空。L0–L6 仍由 Lead 亲跑，L5/L6 不可由 Agent 代替。
