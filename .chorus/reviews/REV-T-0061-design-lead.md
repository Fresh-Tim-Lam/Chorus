---
reviewer: "design-lead"
task: "T-0061 — design-lead review of commit bd4c1e6 (feat(ui): T-0061 single-container accordion + group-level capability label). This verdict file is the sole write."
review_task: "Read-only design-compliance review of bd4c1e6 against evidence AGENT-UI-ANNOTATIONS-001/t0061-accordion-and-group-capability-implementation.md, ADR-0027 SUPERSEDE S1–S8, ADR-0029 SUPERSEDE R30–R38, D-255/D-256/D-258 (plus preserved D-234/D-244/D-247/D-248), the two original user annotations (tools-accordion-and-capability-group-d255-d256.md), and prior design verdicts (REV-T-0057-design-lead, REV-T-0060-dev-reviewer). Check exact accordion request: no two-column; group/tool buttons in one container; group badge = bound count; click group expands internal tools in the same container; clicking another/same group collapses; capability category shows group-level evidence/primitive/decision/task, never evidence.read; tool click still opens detail; focus and aria semantics; preserved invariants; no vector-button/Q11 visual regression; frozen budgets and evidence honesty."
risk: "R1 (design authority + a11y + L13 semantics + frozen L12 budget)"
verdict: "approve   # implementation-layer design compliance of bd4c1e6 only; NOT acceptance, NOT gate, NOT task/decision closure, NOT 验收 L5/L6"
checklist:
  no_two_column_l13_no_shim: pass
  single_container_group_and_tool_buttons: pass
  group_badge_equals_bound_leaf_count: pass
  click_group_expands_inline_same_container: pass
  other_and_same_group_collapse: pass
  capability_group_level_never_fine_string: pass
  tool_click_opens_detail: pass
  focus_and_aria_semantics: pass
  d234_d244_d247_d248_preserved: pass
  vector_buttons_q11_no_regression: pass
  frozen_budgets_182_1989_and_g3: pass
  legacy_test_assertions_rewritten_no_supplement_only: pass
  derivation_path_popover_open_precompute: pass
  evidence_honesty_and_no_closure: pass
  prior_obq_registry_sync: discharged_at_field_level   # REV-T-0057 OQ-B; R1 gate ownership stays Lead
non_blocking:
  - "D1（低）：aria-controls 受控区 id 为 agent-tools-region-${index}（容器内序号）。单容器内唯一、满足 R31 字面；若同页并存多份 agent 详情面板，跨面板可能重复。L5/L6 顺带确认（与 dev-reviewer N1 同点）。"
  - "D2（低）：expanded 状态对象由 mountAgentTools 持有，而 agentToolsUiMarkup 每次以 createAccordionState() 新对象渲染。当前唯一重绘入口 load() 在 paint() 前重置 expanded，二者一致、用户不可见；若后续新增重绘路径，须把同一状态传入渲染函数，避免视觉折叠与状态脱节（与 dev-reviewer N2 同点）。"
  - "D3（低，L6）：角标因 .agent-tool-name{display:block} 落在按钮内第二行而非行尾 pill；计数与 aria-label 均正确、令牌一致，非回归，视觉位置交 L6 点检（visual-designer V1）。"
  - "D4（低，L6）：新 .agent-tool-item 未显式声明 :focus-visible 焦点环，沿用 UA 默认；程序化焦点保真符合 R31，且改前同样无显式规则，不构成回归（visual-designer V2）。"
  - "D5（低，L6）：forced-colors 下角标/受控区边框令牌可能被系统调色板压平；展开为瞬时 hidden 切换、无动画，prefers-reduced-motion 不适用（visual-designer V3）。"
reasons:
  - "Commit boundary：git show bd4c1e6 = 17 files +478/-117，含 Decision:/Why:（L10）；写域仅 src/desktop/renderer/shell/content/{agent-tools-ui.js,popover/*}、shell.css、tests/unit/*、evidence/t0061；team/tools.json、todo/、任务状态、索引、AOCI 未改。"
  - "Exact accordion request（用户原话 ann-mwyvth1g / D-256）：无双栏——agent-tools-ui.js 删除 agent-tools-columns/-left/-right/-groups markup、data-testid 与右栏 innerHTML 写入路径，shell.css 删除双栏 grid/:empty 规则，src/tests 仅剩负向断言与注释，无隐藏 wrapper/别名/双渲染路径/shim；单容器——shell() 一个 section[data-testid=agent-tools] 内 .agent-tool-buttons 同时容纳组按钮与顶层 atomic tool 按钮；角标——accordion.js:57 badge=group.leaves.length，按 D-234 叶子口径（expandsTo 全计、id 去重、selection-independent），顶层 tool 按钮无角标；同容器展开——groupItemsMarkup 细项按钮置于同容器 .agent-tool-region 内，紧跟组按钮；切组/收起——toggleGroup 单 expandedGroupId，同组再点置 null、点另一组互斥切换。"
  - "Capability category（用户原话 ann-mwyvoiyy / D-255 / R30 / R37）：capability.js 精确 id 索引解析 operation→parent 组条目 name、group→自身 name、atomic→primitive、未解析/悬空/无 name→未记录；实测 registry 组 name 为裸 evidence/decision/task，故渲染为组级词而非 evidence.read；无 tags.capability 回退、无 replace(/^chorus/split('.')/startsWith/includes 前缀伪造；派生值经 openDetail 在 onClick(intent:click) 与 onPointerOver(intent:hover) 两处 popover.open 边界预计算→manager.open WindowRecord→popoverMarkup→toolDetailMarkup(tool, derived) 透传，dedupe 激活刷新；markup.js 能力类别 reader 只读 derived、缺省未记录，不访问 registry、不读细项能力串。"
  - "Tool click / focus / aria：点 tool（顶层 atomic 或展开区内细项）仅经 openDetail 开详情、不改 expandedGroupId；组按钮为原生 <button type=button> + aria-expanded/aria-controls/aria-label='<name>，<n> 项'，角标 aria-hidden，受控区 role=group + 唯一 id + hidden（id 保留在 DOM）；toggleGroup 为 surgical DOM 更新、被点按钮节点不变、焦点在被折叠区内时先 focus() 再 hidden；整段重绘经 focusSnapshot/restoreFocus 按 data-tool-group/data-tool-id 恢复，缺失回落 tabindex=-1 容器（不新增 tab stop）；计数标签留 header、非 aria-live。"
  - "Preserved：D-234 计数由 countTools(view.leafIds) 与角标 group.leaves 双路径保持、展开不改 Tools.<组数>.<项数>；D-244 onPointerOver 仍以 isPersistent() 守卫，无关 hover 不降级/关闭已固定窗；D-247 CAPACITY=10/ownerId/dedupe→显式拒绝不变、展开组不创建/关闭窗（t0045 10 窗与第 11 次拒绝、D-244 持久 hover 原测试保留全绿）；D-248 五字段中仅能力类别换源，其余四项与 readOnly/noExecutionClaim/noAgentBindingsSource/未记录 不变（t0051 保留覆盖）。"
  - "Vector/Q11：shell.css diff 仅 tools 段，cvn-*、Q11 color-mix 12% 浅染、D-240 z 带 50/60、无 z-index:49/guide line、rAF 拖拽规则字节未动；markup.js 仍用 vectorIcon()；t0056/t0041/t0044/t0052 仅改预算字面量、无语义改动。"
  - "Budgets：机器实测 agent-tools-ui.js 147/182、shell.css 1988/1989（净 -1）、accordion.js 99、capability.js 36、markup.js 99、t0031 387、t0051 235；新模块置 content/popover/tools/ 子目录，popover 直接 .js 10/10、content 直接 .js 10/10（G3 硬上限未破），README 五段语料齐；t0031/t0024/t0034/t0040/t0041/t0045/t0056/t0051 同步 pin 182/1989，全量扫描 tests/unit 无 1995/1991 与 agent-tools-ui.js 旧 300 预算字面量。"
  - "Legacy tests（S6/R36/B3）：t0031 原 :29/:75/:79/:81-85/:147/:250/:252-253 与 t0051 原 :63/:197 的双栏/tags.capability.join 正向断言已就地删除或翻转为无双栏/组级派生/细项串负向，无 supplement-only 共存；t0051 新增 operation/group/primitive/未记录 四分支与三条禁令源守卫。"
  - "Evidence honesty：t0061 第 3/58/61 行明示 L5（CDP 阻断，l5-cdp-probe-blocked.md 存在）、L6 未做，T-0061/D-255/D-256 不标完成、关闭权不在执行者。"
  - "Prior design verdicts：REV-T-0057-design-lead 的 OQ-B（D-257 注册表同步）字段级已清偿——team/tools.json layout.type=single-container-accordion、capabilityCategory.sourcePath=组级派生且 notSource 排除 tags.capability；R1 门禁归属仍 Lead，本评审不复核门禁输出。REV-T-0060-dev-reviewer 的 B3/B4/B5 设计前置在本提交逐项有实现落点。"
evidence_refs:
  - "git show --stat/--format=fuller/--check bd4c1e6（17 files +478/-117，HEAD 63e02ee，diff --check exit=0）；git log --oneline -3"
  - "证据 evidence/AGENT-UI-ANNOTATIONS-001/t0061-accordion-and-group-capability-implementation.md:1-66；原话 tools-accordion-and-capability-group-d255-d256.md:8-47"
  - "docs/design/0027-agent-tools-display.md:185-225（S1–S5）与 :236-291（S6–S8）；docs/design/0029-tool-registry.md:620-702（R30–R35）与 :732-800（R36–R38）"
  - "todo/decisions.md:238/241/242（D-244/247/248）、:249-252（D-255/256/257/258）"
  - ".chorus/reviews/REV-T-0057-design-lead.md（OQ-A..OQ-D）、REV-T-0060-dev-reviewer.md（B3/B4/B5）、REV-T-0061-dev-reviewer.md / REV-T-0061-visual-designer.md（同任务同侪，交叉核对非依赖）"
  - "源码 src/desktop/renderer/shell/content/agent-tools-ui.js:27-60/86-133；popover/tools/{accordion,capability}.js；popover/{manager,markup}.js:55-68/109-136/185-188；shell.css:943-951"
  - "测试 tests/unit/t0031-agent-tools-ui.test.ts、t0051-declared-detail-fields.test.ts 及 t0024/t0034/t0040/t0041/t0045/t0056 预算改写；t0045 持久 hover/十窗、t0051 D-248 覆盖"
  - "team/tools.json（组 name=evidence/decision/task 裸值；layout.type=single-container-accordion；capabilityCategory derivation + notSource）"
  - "行数机器实测：147/182、1988/1989、99、36、99、387、235；AGENTS.md §0.5 L10/L12/L13 + §4 验收 L0–L6；docs/conventions/review-protocol.md §4–§6"
---

# REV-T-0061 — design-lead verdict

> Scope: read-only design-compliance review of commit `bd4c1e6`. Nothing was modified except this verdict file. No task, decision, gate, or acceptance was marked complete.

> Verdict: **approve** for the implementation-layer design compliance of `bd4c1e6`. This approves only that the implementation matches the user's exact accordion request and the ADR-0027 S1–S8 / ADR-0029 R30–R38 contract. It is **not** acceptance, **not** a gate result, **not** task/decision closure, and **not** 验收 L5/L6.

## 1. Requested checks

| # | Check | Result | Decisive basis |
|---|---|---|---|
| 1 | No two-column; no shim | pass | L13: `agent-tools-ui.js` removes columns/left/right markup, testids and right-column write path; `shell.css` removes grid/`:empty`; src/tests retain only negative assertions/comments |
| 2 | Group/tool buttons in one container | pass | one `section[data-testid="agent-tools"]` → one `.agent-tool-buttons`; group buttons + independent top-level atomic tool buttons |
| 3 | Group badge = bound count | pass | `accordion.js:57` badge = `group.leaves.length` (D-234 leaf formula); top-level tool button has no badge |
| 4 | Click group expands internals in same container | pass | `toggleGroup` toggles `hidden` on `.agent-tool-region` inside the same `.agent-tool-buttons`; fine buttons rendered by `groupItemsMarkup` |
| 5 | Other/same group collapses | pass | single `expandedGroupId`; same→`null`, other→switch |
| 6 | Capability = group level, never `evidence.read` | pass | `capability.js` exact parent→group name / own name / `primitive` / `未记录`; no tag fallback, no prefix forging; negative-pinned in t0051 |
| 7 | Tool click still opens detail | pass | `openDetail` on `[data-tool-id]`, `intent:'click'|'hover'`, does not touch `expandedGroupId` |
| 8 | Focus and aria semantics | pass | native `button`, `aria-expanded`/`aria-controls`/`aria-label`, `role=group`+`hidden`, `aria-hidden` badge, surgical toggle + `focusSnapshot`/`restoreFocus`, container `tabindex=-1` |
| 9 | D-234 / D-244 / D-247 / D-248 preserved | pass | count unchanged; persistent hover guard; 10-window manager; only capability renderer changed |
| 10 | Vector buttons / Q11 no regression | pass | `.cvn-*` / Q11 tint / z band / rAF untouched; `vectorIcon()` intact; other tests budget-only edits |
| 11 | Frozen budgets + G3 | pass | 147/182, 1988/1989, tools/ submodules 99/36, 10/10 G3, pins 182/1989, no stale literals |
| 12 | Legacy assertions rewritten (B3) | pass | t0031/t0051 old positive assertions deleted/flipped in place; no supplement-only retention |
| 13 | Derivation path (B4) | pass | precomputed at both `popover.open` boundaries, passed through WindowRecord→markup; no registry in `markup.js` |
| 14 | Evidence honesty / no closure | pass | L5 CDP-blocked, L6 not done explicitly stated; T-0061/D-255/D-256 not closed |

## 2. Design-lead assessment

The two user annotations are honored exactly. `ann-mwyvth1g` ("不要双栏… 点击组或者 tool 按钮 … 角标显示该组绑定数量 … 内部的显示在这个容器 … 点击别的组按钮/再次点击这个 tool 组按钮就收起") maps one-to-one to the single-container `.agent-tool-buttons`, the D-234 leaf-count badge, inline `.agent-tool-region` expansion, and the single-`expandedGroupId` toggle. `ann-mwyvoiyy` ("能力类别组是 evidence 不是 evidence.read") maps to a deterministic group-identity derivation that cannot emit a fine id and fails honest (`未记录`) on any unresolved parent/group/name. This is a clean L13 revolutionary replacement: no hidden wrapper, alias attribute, dual render path, or "old reader" shim remains.

The derivation path chosen (design-default path (a) of S7/R37) is the right one: the label is computed at the two `popover.open` boundaries (click and hover), travels as a renderer-only field through `manager.open` → `WindowRecord` → `popoverMarkup` → `toolDetailMarkup(tool, derived)`, and is never read from `tags.capability` or derived by string slicing. `markup.js` stays registry-free, so the 24 direct `toolDetailMarkup` call sites need no injection. The dedupe-refresh branch is a correct safeguard for stale labels on reactivation.

Preserved-invariants review is clean: D-234 counting still uses the resolver's deduped `leafIds` and the badge uses the same leaf set; D-244's `isPersistent()` guard still suppresses unrelated hover; D-247's 10-window decision ladder and ownerId scoping are unchanged (expansion never opens or closes a window); D-248's remaining four fields and read-only contract are intact — only the capability renderer changed. The CSS diff is confined to the tools block; `.cvn-*`, the Q11 light tint, the D-240 z band, vector icons and rAF drag rules are byte-unchanged, so no vector/Q11 visual regression is introduced.

Budgets are honest and machine-verified (147/182, 1988/1989, new modules 99/36 under ≤300, G3 10/10), and the pinned tests ban the old 300/1995/1991 literals. The implementer's evidence explicitly withholds acceptance and closure, in line with the review protocol. The prior design verdict's blocking OQ-B (D-257 registry sync) is discharged at the field level: `team/tools.json` now declares `single-container-accordion` and a group-derivation capability source with `notSource` excluding `tags.capability`; the R1 gate remains Lead-owned and was not re-run here.

## 3. Non-blocking notes (L6 follow-ups, not T-0061 blockers)

D1–D5 in the frontmatter are L5/L6 confirmation items or latent maintenance couplings, all non-blocking: cross-panel uniqueness of the index-based `aria-controls` id; the `expanded` state object not being passed into the render function; badge line placement; UA default focus ring; and forced-colors flattening. None introduces a regression against a pre-change guarantee, and none changes the design verdict.

## 4. Boundary

Per `docs/conventions/review-protocol.md` §4–§6 and `AGENTS.md` §0.5 L10/L12/L13 + §4 验收 L0–L6, this approves **only** the implementation-layer design compliance of `bd4c1e6`. It does not run or substitute for any gate (R1 stays Lead-owned), does not validate a rendered accordion or real popover trajectories, does not close D-255/D-256/D-258 or T-0061, and does not substitute for 验收 L5 (Lead, real session — currently CDP-blocked) or 验收 L6 (user point-check). **No task was marked complete, and nothing was modified except this verdict file.**
