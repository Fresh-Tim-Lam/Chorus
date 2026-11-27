# REV-T-0060 — dev-reviewer 窄复核（窄 recheck，只读）

```yaml
reviewer: "dev-reviewer"
task: "T-0060 narrow recheck — commit dd33191 (D-258 SUPERSEDE), ADR-0027 S6-S8, ADR-0029 R36-R38, evidence tools-accordion-implementation-blockers-d258.md, D-258，对照 REV-T-0057 B3-B5 与当前源码（只读）"
risk: "R1 (设计权威、L13、L12、验收口径)"
verdict: approve   # 仅设计/实现前置层通过；不覆盖实现与验收 L0–L6
scope_verdict:
  design_authority: pass      # B3/B4/B5 已在两份 ADR 写成显式 SUPERSEDE，逐条点名、口径自洽
  implementation: out-of-scope # 本轮只设计不实现；未改产品代码/CSS/测试/registry/todo/任务状态/索引
  acceptance: not-claimed     # L5 受 CDP 阻断、L6 未做；设计通过 ≠ 验收通过
checklist:
  B3: pass         # t0031/t0051 旧正向断言逐条点名，要求就地删除/翻转，明确禁 supplement-only 留存
  B4: pass         # 派生通路可执行（首选 popover.open 双边界预计算 / 备选安全 byId），精确 parent→组 name，未解析=未记录，无 tags.capability 回退、无前缀派生、renderer-only
  B5: pass         # 冻结 182/1989（非 300/1995），模块归属 + surgical DOM/focus restore，测试 pin 冻结值并禁 300/1995/1991
  append_only: pass        # dd33191 仅 3 个文档 +148/-0，追加于文件末尾/变更记录表尾，无既有行改写
  b1_b2_b6: pass           # 三处均显式声明未清除/未通过，无虚假认领
  no_product_code: pass    # commit 未触及 src/、CSS、tests/、team/tools.json、todo/、任务状态、索引
reasons:
  - "B3 权威清单（0029 R36）逐条列出 t0031:29/75/79/81-85/147/250/252-253/262-267 与 t0051:63/197 的旧断言，经当前源码逐行核对行号与内容全部吻合；明确「新增 accordion/组级测试 + 保留旧断言」= 未清除，L13 从「有双栏」翻转为「无双栏」。"
  - "B4 给出可执行落点：首选在 agent-tools-ui.js 的 onClick（现 :154，intent:'click'）与 onPointerOver（现 :163，intent:'hover'）两处 popover.open 前，复用现有 indexTools（Object.create(null) 纯 id 索引）精确解析 parent→组条目 name；去前缀对象写死为已解析组 name（实测裸 evidence/decision/task），禁对 id 做前缀截取；未解析/悬空/无 name⇒未记录；无 tags.capability 回退；派生值为渲染派生、非新权威。备选 byId 为调用点注入、只读、无全局单例。"
  - "B5 冻结值 182（agent-tools-ui.js，实测 182）/1989（shell.css，实测 1989），明确 state/aria/badge/focus 归属、surgical DOM 更新（不走 setHostInner 整体 innerHTML，实测 :123-129）与整段重绘的 focus restore；测试改 pin 182/1989 并断言 300/1995/1991 不再作为预算字面量；182 行超额走同目录 ≤300 新模块而非放宽旧上限。"
  - "B1/B2/B6 在两份 ADR 前言与证据中均以「未在写域内/未清除/不写成通过」保留；无产品代码改动；未关闭或标记任何任务完成。"
evidence_refs:
  - "git show --stat/--format=fuller --no-color dd33191（3 files, +148/-0；HEAD 2a87a4a）"
  - "docs/design/0027-agent-tools-display.md S6/S7/S8 与变更记录尾行"
  - "docs/design/0029-tool-registry.md R36/R37/R38 与变更记录尾行（:716）"
  - "evidence/AGENT-UI-ANNOTATIONS-001/tools-accordion-implementation-blockers-d258.md:59-76（B3–B5 映射追加节）"
  - "todo/decisions.md:252（D-258，生效，Lead 接受 request-changes 2026-11-27）"
  - "REV-T-0057-dev-reviewer.md §2 B3/B4/B5、§3、§5"
  - "src/desktop/renderer/shell/content/agent-tools-ui.js（182 行；:1/:82/:96 双栏、:123-129 setHostInner、:147-148 右栏写入、:154/:163 两处 popover.open、:22-27 indexTools 纯 id 索引）"
  - "src/desktop/renderer/shell/content/popover/markup.js（98 行；:58 tags.capability reader、:64 toolDetailMarkup(tool)、:95 调用点）"
  - "src/desktop/renderer/shell/shell.css（1989 行；:948-950 双栏 grid/:empty 规则）"
  - "tests/unit/t0031-agent-tools-ui.test.ts（268 行；:29/:75/:79-85/:147/:250/:252-253/:262-267）"
  - "tests/unit/t0051-declared-detail-fields.test.ts（202 行；:63/:197）"
  - "team/tools.json（组 name=evidence/decision/task 裸值；operation.parent 指向 chorus.* 组 id）"
```

> 范围：只读复核 commit `dd33191` 及其在两份 ADR 与证据中的追加内容，对照 REV-T-0057 的 B3–B5 与当前工作树源码。**除本 verdict 文件外未修改任何文件；未关闭/未标记任何任务完成。** 本 verdict 是窄 recheck，只回答「设计文档是否已把 B3/B4/B5 写成可执行、自洽、非虚假认领的实现前置」，不替代实现、验收 L0–L6 或 R1 门禁亲跑。

## 1. B3 — 旧断言逐条点名 + 禁 supplement-only（PASS）

0029 R36 给出权威清单，0027 S6 与证据映射表同源。逐行核对当前源码，**行号与字面全部吻合**：

| 位置 | ADR 点名内容 | 当前源码核对 |
|---|---|---|
| `t0031:29` | "3 left groups" 措辞改「3 顶层按钮」 | ✓ 原文 `derives Tools.3.4 ... (3 left groups, 4 deduped leaves)` |
| `t0031:75` | `describe('T-0031 / D-229 two-column behavior')` 整块改写 | ✓ |
| `t0031:79` | "renders left groups and an initially empty right column" | ✓ |
| `t0031:81-85` | `agent-tools-columns/-left/-groups`、`right:empty`、`not.toMatch(right…data-tool-id)` | ✓ 逐条存在 |
| `t0031:147` | "right column" 原因区措辞 | ✓ |
| `t0031:250` | "pins the two-column CSS…" | ✓ |
| `t0031:252-253` | `.agent-tools-columns{display:grid}` / `.agent-tools-right:empty{display:none}` 正则 | ✓ 与 shell.css:948-949 对应 |
| `t0031:262-267` | 预算块 `:263 ≤300`、`:265 ≤1995` | ✓ |
| `t0051:63` | `expect(detail[1].value).toBe(tool.tags.capability.join(' / '))` | ✓ |
| `t0051:197` | `lineCount(CSS) ≤1991` | ✓ |

- **就地删除/翻转、禁 supplement-only**：R36 明确「新增 accordion/组级测试而把旧断言留在文件里 = 双语义并存，判为 B3 未清除」；S6「不得『新增 … + 保留旧断言并存』」；证据「旧正向断言就地删除/翻转；禁『新增 … + 保留旧断言』」。口径一致且无歧义。
- **L13 翻转**：从「有双栏标记/grid/:empty」翻转为「无 `-columns/-left/-right`、无双栏 grid/:empty、无 shim」，并禁止 `tags.capability.join(' / ')` 继续作为能力类别期望值。符合不变量 L13。
- 明确「本 ADR 不写测试文件；上述为实现任务写域内显式待办，不是本轮已完成的改动」——未虚假认领实现。

## 2. B4 — 派生通路可执行且无伪造（PASS）

- **可执行落点（首选 a）**：`agent-tools-ui.js` 的 `onClick`（现 :154，`intent:'click'`）与 `onPointerOver`（现 :163，`intent:'hover'`）**两处** `popover.open` 前预计算 `capabilityCategoryDisplay`。两处调用点在源码中均存在；`indexTools`（:22-27）已返回 `Object.create(null)` 纯 id 索引，可直接复用做精确解析——通路有现成抓手，非空中楼阁。
- **精确 parent/group name**：唯一算法写死为「registry.tools 纯 id 精确解析（禁名称/前缀模糊、禁 includes/startsWith）→ operation 取 `parent` 精确解析到组条目后取该组 `name`；group 取自身 `name`；atomic 取 `primitive`」。实测 `groupModel`（:36-40）正是 `def.parent → byId[groupId] → groupDef.name`；tools.json 组 `name` 为裸 `evidence/decision/task`、前缀只在 id（`chorus.evidence` 等），与 ADR「去前缀对象=已解析组条目自身 name」一致。
- **未解析 ⇒ 未记录**：`group` 条目缺失 / `parent` 悬空 / 无 `name` 一律 `未记录`，且要求正/负向断言。
- **无 tags.capability 回退**：明确禁 `derived ?? tool.tags.capability` 及任何细项串兜底；`tags.capability` 仅服务绑定/筛选（现状 markup.js:58 正是待改点）。
- **无字符串前缀派生**：明确禁 `replace(/^chorus\./,'')`、`split('.')[0]`、去 `.read/.create` 后缀等，避免 parent 悬空时臆造组名。
- **renderer-only**：派生值声明为「渲染派生、非新权威，不写回 tools.json、不持久化、不构成 runtime-verified、不改 tags.capability 语义」。
- **备选 b** 约束完整：调用点注入、精确 id、只读、无全局单例，复用同一算法与三条禁令。
- 实现注记（非阻断）：当前 `manager.open()`（:110-111）只解构 `{tool, trigger, intent, ownerId, forceNew, replaceId}`，派生值要真正到达 `toolDetailMarkup(tool, derived)` 需实现任务把它随 `open()` 带进 WindowRecord 再透传到 `popoverMarkup`（现 :95 调 `toolDetailMarkup(state.tool)`）。这属于后续实现写域内的接线工作，ADR 已声明「只设计不实现」，不构成本轮设计缺陷。

## 3. B5 — 冻结预算 / 模块 / focus / 测试 pin（PASS）

- **冻结值正确**：`agent-tools-ui.js` **182/300**（实测 182）、`shell.css` **1989/1995**（实测 1989）、`markup.js` 98/300、t0031 268/≤400、t0051 202/≤400。ADR 以 182/1989 为施工基线，**非**测试当前的通用 300/1995；并明确 t0051 的 1991 同属陈旧值。
- **模块归属**：`agent-tools-ui.js` 持有 `expandedGroupId`/markup/aria/badge/角标/事件委托/派生预计算/焦点恢复；`markup.js` 只读派生值、不访问 registry、不读 tags.capability；CSS 删 :948-950 双栏规则并净减/持平且 ≤1989。182 行超额走同目录 ≤300 新模块，**不放宽旧上限**。
- **surgical DOM + focus restore**：toggle/切组/收起不走 `setHostInner`（源码 :123-129 整体 innerHTML 替换会丢焦点，与 R31 冲突），只局部改 `aria-expanded`/`hidden` 且保持被点按钮 DOM 节点不变；必须整段重绘路径记录并恢复 `data-tool-group`/`data-tool-id` 焦点，目标不存在时落到 `data-testid="agent-tools"` 容器。
- **测试 pin 与禁旧值**：`:263 ≤300→≤182`、`:265 ≤1995→≤1989`、t0051:197 `≤1991→≤1989`，并断言源码不再以 300/1995/1991 作为预算字面量；明确「测试全绿不得写成 L12 合规证明，除非 pin 182/1989」。

## 4. 范围 / append-only / B1-B2-B6 / 产品代码（PASS）

- **append-only**：dd33191 仅改 `docs/design/0027*`、`docs/design/0029*`、`evidence/.../tools-accordion-implementation-blockers-d258.md`，`+148/-0`，无既有行删除或改写；新增内容为变更记录表尾一行 + 文件末尾 SUPERSEDE/映射节。两份 ADR 前言均声明上文/历史「逐字保留为历史，冲突以本节为准」（D-237 / L13，不做兼容补丁）。
- **B1/B2/B6 无虚假认领**：两 ADR 前言与证据「未随本轮清除」段均逐字保留 B1（`schemaChange` 现行块由 team-architect T-0059 改写）、B2（Lead 亲跑 R1）、B6（L5 CDP 阻断、L6 未做），明确「不在写域内/不写成已通过/执行者自报不算验收」。
- **无产品代码**：commit 未触及 `src/`、CSS、`tests/`、`team/tools.json`、`todo/`、任务状态或索引；本 verdict 也未修改任何文件、未关闭任何任务。
- **D-258 已生效**：`todo/decisions.md:252` 记录 D-258 生效（Lead 接受 REV-T-0057 request-changes 2026-11-27），来源一致。

## 5. 结论

**approve（设计/实现前置层）**：commit dd33191 已把 REV-T-0057 的 B3/B4/B5 写成两份 ADR 的显式 SUPERSEDE，逐条点名、口径自洽、可机器核验，且未虚假认领 B1/B2/B6 或实现/验收。B3–B5 的**设计侧**清除完成；**实现侧**（真实删除/重写测试、落地派生通路与焦点策略、pin 冻结值）仍待后续独立任务，本轮不宣称已实现、不宣称验收通过。L5/L6 由 Lead/用户按验收阶梯执行（设计通过 ≠ 验收通过）。不标记任何任务完成。
