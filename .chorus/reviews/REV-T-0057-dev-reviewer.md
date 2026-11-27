# REV-T-0057 — dev-reviewer 设计可行性评审（只读）

```yaml
reviewer: "dev-reviewer"
task: "T-0057 — dev feasibility review of commit 0d01af3 (D-255/D-256 SUPERSEDE) and current implementation/registry/test state"
risk: "R1 (design authority, accessibility, L13, R1 gate)"
verdict: request-changes
checklist:
  acceptance: pass       # 设计文档逐条覆盖用户点名的要素（见 §1）
  evidence: pass         # 0d01af3/ec3a217/41e1cfb/933a7cd/86bf57b 与证据短注真实、可打开、口径自洽
  scope: pass            # 0d01af3 仅 3 个白名单文档，+177/-0，无产品代码/CSS/测试/registry/todo/任务状态
  gate: unclear          # D-257 的 R1 仅执行 JSON 断言 + pnpm test；Lead 的 typecheck/build/check 未见证据
  regression: fail       # 现存测试 pin 双栏与 tags.capability；registry 仍有陈旧 schemaChange 现行声明
reasons:
  - "设计本身可实施：计数模型、hover/多窗委托、registry 层级字段均已具备实现基础（§1）。"
  - "但实现入口未清：B1 陈旧 schemaChange 现行声明（T-0059 尚未落文件）、B2 R1 门禁未由 Lead 跑完、B3 现存测试正向 pin 被删语义、B4 组级派生的数据通路未在设计中定案、B5 行数棘轮与焦点保持有具体风险、B6 L5 当前被 CDP 阻断（§2）。"
  - "verdict=approve（design-lead，REV-T-0057-design-lead.md）只证明文档级设计合规；本评审不采信其为实现可行性结论，独立给出实现前置条件（§5）。"
evidence_refs:
  - "git show --stat/--format=fuller 0d01af3, ec3a217, 41e1cfb, 933a7cd, 86bf57b；git log --oneline（评审期 HEAD 由 41e1cfb 推进到 86bf57b）"
  - "docs/design/0027-agent-tools-display.md:185-233（SUPERSEDE S1-S5）"
  - "docs/design/0029-tool-registry.md:620-714（SUPERSEDE R30-R35）及文末附录：D-257 同步记录"
  - "evidence/AGENT-UI-ANNOTATIONS-001/tools-accordion-and-capability-group-d255-d256.md:53-100（note additions + OQ-A..D）"
  - "evidence/AGENT-UI-ANNOTATIONS-001/tools-registry-current-state-d257.md:36-120（机器核验与 R1 边界声明）"
  - "todo/decisions.md:228/238/241/242（D-234/D-244/D-247/D-248）、:249-251（D-255/D-256/D-257）"
  - "team/tools.json:350-360（schemaChange 陈旧块）、:370-385（capabilityCategory 派生）、:200-255（honestStates/layout）"
  - "src/desktop/renderer/shell/content/agent-tools-ui.js（182 行，现状仍双栏 + 右栏写入）"
  - "src/desktop/renderer/shell/content/popover/markup.js:56-67（能力类别仍 list(tool.tags.capability)）"
  - "src/desktop/renderer/shell/shell.css:948-950（双栏 grid / :empty 规则）"
  - "tests/unit/t0031-agent-tools-ui.test.ts:75-115,250-268；tests/unit/t0051-declared-detail-fields.test.ts:57-69"
  - "evidence/AGENT-UI-ANNOTATIONS-001/l5-cdp-probe-blocked.md（L5 阻断）"
  - ".chorus/tasks/board.jsonl:126-130（T-0057 completed / T-0058、T-0059 ready）"
  - "AGENTS.md §0.5 L2/L10/L12/L13 + §4 验收 L0-L6；docs/conventions/review-protocol.md §4-§6"
```

> 范围：只读评审 commit `0d01af3`、ADR-0027/0029 的 SUPERSEDE、D-255/D-256/D-257、当前 `agent-tools-ui.js`、`popover/markup.js`、`team/tools.json`、相关 CSS 与测试。**除本 verdict 文件外未修改任何文件；未关闭/未标记任何任务完成。** 评审期间工作区由其他在飞任务继续推进（HEAD 41e1cfb → 933a7cd → 86bf57b），下述结论以各条标明的观察时点为准。

## 1. 用户点名要素的可行性逐条结论

| # | 要素 | 可行性 | 依据 / 落地抓手 |
|---|---|---|---|
| 1 | 删除 `agent-tools-columns/left/right` 与右栏写入路径 | **可行，L13 写法已定** | 0029 R33 / 0027 S3 明确删除 markup、`data-testid`、CSS grid/`:empty` 与 `onClick` 的 `querySelector('[data-testid="agent-tools-right"]').innerHTML` 写入（当前代码 agent-tools-ui.js:82/96/147–149；shell.css:948–950）。无 shim 的历史留痕要求与 L13 一致。 |
| 2 | 组/顶层 tool 按钮模型 | **可行，且已有现成计数底座** | `groupModel`（agent-tools-ui.js:30–47）已把粗组/原子/细项归父分组，`countTools` 的 `groups = groupModel.length` 与 R32「顶层按钮数」等价；顶层 atomic 无角标的区分只需在 markup 层增加分支。 |
| 3 | 角标 = 绑定叶子数（D-234 语义） | **可行** | `groupModel().leaves` 已实现 `expandsTo` 全计 + 直接绑定子项 + id 去重；`view.leafIds`（agent-bindings.js:152–169）已是全部去重叶子，selection-independent。角标可直接复用 `leaves.length`，无需第二套计数；展开/收起不影响 `Tools.<组数>.<项数>` 亦天然成立。 |
| 4 | 单一 `expandedGroupId`、toggle/切换/收起、a11y | **可行但实现需显式处理焦点（B5）** | 状态模型在 0029 R31 / 0027 S2 与 tools.json `uiModel.honestStates.stateModel` 三处一致（public 契约无冲突）。当前 `setHostInner` 整体替换 innerHTML（agent-tools-ui.js:123–130）会丢失被点按钮焦点；必须显式恢复焦点或改为局部更新，才能满足 R31「焦点留在组按钮/折叠区内先移回」。 |
| 5 | 组级能力派生，不回退 `tags.capability` | **数据充分，但通路未定案（B4）** | registry 已具备 `operation.parent → group.name`、`group.name`、`kind=primitive`、`parent` 可精确解析（tools.json:569–630 等）；但 `toolDetailMarkup(tool)`（markup.js:64）只收到单个 tool，无法做 parent→group 精确解析；设计只给算法、未给传参/预计算口径。 |
| 6 | 保留 D-244/D-247/D-248 | **可行** | 现有 hover/click 委托挂在 host 上（agent-tools-ui.js:142–171），展开细项仍在同容器内，`isPersistent()` 守卫与 `closeByOwner(ownerId)` 不需要改动；popover 管理器（CAPACITY=10、逐窗 record、显式拒绝）保持原样即可。R34/S4 的保留口径与代码结构不冲突。 |
| 7 | 测试计划与 L5/L6 | **计划完整，但现存测试为反向债（B3）+ L5 环境阻断（B6）** | R35/S5 覆盖状态机、角标、能力标签负向断言、L13 负向、aria/focus、D-244/D-247 回归与 Lead L5 脚本、用户 L6；但现有两个测试文件正向 pin 旧语义，必须先改写。 |

## 2. 实现前置阻塞项（按严重度）

| ID | 阻塞 | 严重度 | 证据 | 清除动作 / owner |
|---|---|---|---|---|
| **B1** | `team/tools.json` 的 `declaredDetailFields.schemaChange` 仍是**现行**陈述：`supersedes`=「无：未替换或删除任何既有字段」、`changes` 只列 T-0049 additive、`bumpRationale` 仍称纯 additive（:350–359）。但 933a7cd 已删除 `uiModel.honestStatesTwoColumn` 并重写 capabilityCategory/layout 值——陈述与事实相反，构成 L13 双权威/虚假来源。T-0059 已建但 86bf57b 只追加 board/dispatch 记录，**未改文件**。 | **Blocker** | tools.json:358；git show 86bf57b（仅 2 行 board/dispatch） | team-architect 落 T-0059 实际改写（现行块点名 D-255/D-256/D-257 supersede，T-0049 additive 历史移到 ADR/证据），随后 Lead 重跑 R1；在落盘前不得把该文件当实现单一权威。 |
| **B2** | D-257 的 R1 门禁未由 Lead 跑完。证据 §3 自报仅 JSON 语义断言、不可变六元组、`git diff --check`、`pnpm test`（1158 pass）；`typecheck`/`build`/`check` 明确声明未代跑。不变量 L2 要求 R1 级 Lead 亲跑并贴输出。 | **Blocker（门禁）** | tools-registry-current-state-d257.md:36–118 | Lead 对 933a7cd（及随后的 T-0059 修正）亲跑 `pnpm test`/`typecheck`/`build`/`check` 并贴输出；执行者自报不算。 |
| **B3** | 现存测试**正向 pin 被删语义**：t0031:75–115 assert `agent-tools-columns/left/right/groups` 与「右栏初始为空」；t0031:250–255 assert CSS `.agent-tools-columns{display:grid}` 与 `.agent-tools-right:empty{display:none}`；t0051:63 assert 能力类别 = `tool.tags.capability.join(' / ')`。D-256/D-255 实现后这些断言必须**删除并改写**（革命式，不是补新测试并存）。R35/S5 只说「后续任务编写」，未点名这笔测试债。 | **High** | tests/unit/t0031-agent-tools-ui.test.ts、tests/unit/t0051-declared-detail-fields.test.ts:63 | 实现任务写域内显式列出这两处测试改写 + t0031 L13 负向断言从「有双栏」翻转为「无双栏」；D-257 证据 §4 已登记此债。 |
| **B4** | 组级派生的**数据通路未定案**：`toolDetailMarkup(tool)` 当前签名无 registry/byId，无法按 R30「parent 精确解析到粗组条目 → 取该组 name」实现；若走 parent id 字符串去 `chorus.` 前缀的捷径，会在 parent 悬空时仍产出标签，违反「无法解析 ⇒ 未记录、不臆造组名」。两条可行路径：(a) 给 markup 注入 byId（波及 `popoverMarkup`/`window-node`/约 24 处测试调用）；(b) 在 agent-tools-ui.js 的 `popover.open` 边界预计算派生展示值（改动面小，但需声明为渲染派生、非新权威）。设计须择一写明。另：group `name` 现已是裸 `evidence/decision/task`，前缀实际在 id 上（design-lead N3 同点），选择器应写清 id 还是 name。 | **Medium-High** | markup.js:56–67；agent-tools-ui.js:151–155,160–164；tools.json:569–630 | 实现前在设计或实现任务说明中定案「精确解析」的入参来源与去前缀对象；无论哪条路径都必须带 R35 第 3 项负向断言（细项串不得出现在该字段）。 |
| **B5** | 行数棘轮 / 焦点风险（详见 §3）。L12 冻结值 182（JS）/1989（CSS），测试 pin 的上限却是 300/1995，机器检查比 L12 宽松；R33 只说「不放宽棘轮、CSS 不新增行」，未给超额时的拆分方案。整体 innerHTML 重绘会丢焦点，与 R31 焦点保持直接冲突。 | **Medium-High** | 实测行数；agent-tools-ui.js:123–130,142–150；0029 R33 / 0027 S3 | 实现任务先给出行数预算分配；若 182 行内放不下，按 L12 新建同目录模块（≤300 行）而非抬高旧文件上限；CSS 必须净减/持平且 ≤1989；明确焦点恢复或局部更新策略并纳入 R35 第 5 项测试。 |
| **B6** | 验收 L5 当前被环境阻断：运行中 Chorus 会话无可用 CDP 目标，`l5-cdp-probe-blocked.md` 记「L5 未执行；不是通过」。R35/S5 的 Lead 真实 GUI 脚本在拿到带 CDP 的启动方式/端口前无法执行；L6 用户点检亦未做。 | **Medium（验收级）** | evidence/AGENT-UI-ANNOTATIONS-001/l5-cdp-probe-blocked.md | 由用户/运行环境提供 CDP 入口，或用户真机完成后反馈；Lead 不得私自替换运行中 app。设计通过 ≠ 验收通过。 |
| **B7**（非阻塞观察） | T-0058/T-0059 在 board 仍为 `status: ready` 且无 evidence，但对应提交已落（933a7cd/86bf57b）；T-0057 已由 product-architect 标 completed（本评审为事后评审）。 | Low | board.jsonl:128–130 | Lead 按 L3 补齐 done/evidence/verdict 记录；本评审不改任务状态。 |

## 3. 行数预算核算（L12 + 测试 pin）

| 文件 | 当前冻结值 | 测试 pin 上限 | 结论 |
|---|---|---|---|
| `agent-tools-ui.js` | **182**（原评审记录为 226，已净减） | ≤300 | 严格 L12「只许减不许增」⇒ 上限 **182**；accordion 状态、aria、角标、焦点恢复要塞进 182 行很紧。测试只抓 >300，**不证明 L12 合规**，不可据「测试全绿」宣称无风险。 |
| `shell.css` | **1989**（原为 1995） | ≤1995 | 删除 948–950 的双栏规则可腾出 3 行；新增折叠区/角标样式必须净减或持平并保持 ≤1989。 |
| `popover/markup.js` | 98 | （新文件上限 300） | 空间充足；真正的约束是 B4 的入参通路，不是行数。 |
| `t0031` 测试 | 268 | ≤400 | 需删除双栏块并新增 accordion/aria/L13 断言，空间够。 |
| `t0051` 测试 | 202 | ≤400 | 需改写能力类别断言（B3），空间够。 |

**结论**：line-budget 风险为真实但可控——前提是实现任务显式声明按冻结值（182/1989）而非测试上限施工，并在必要时新建模块。设计 R33 的「不新增 CSS 行数」与之相容，但缺「JS 超额时的拆分出口」，应在派发实现时补齐。

## 4. 不变量 L13 与保留项核验

- **L13 革命式替换**：0029 R31/R33 与 0027 S1/S3 的删除清单（markup + `data-testid` + CSS grid/`:empty` + 右栏写入路径）与「禁止隐藏 wrapper / 别名属性 / 双渲染路径 / 单列 grid 留 DOM / 旧 reader 理由」的禁令完整；当前代码确有四处分身（agent-tools-ui.js:1 注释、:82、:96、:147；shell.css:948–950），均属应删范围。设计层面 PASS。
- **registry 侧 L13 仍未闭环**：B1 的陈旧 `schemaChange` 是现行文件内的假陈述；933a7cd 的字段替换已在事实层完成，但文字层未同步，违反 L13「旧字段/旧标记必须删除或显式改写为现行事实」。这是本评审给出 `request-changes` 的主要原因。
- **保留项**：D-234 计数语义、D-244 持久 hover、D-247 十窗与逐窗隔离、D-248 只读声明，在 R34/S4 中与现有一致；`tags.capability` 保留但仅服务绑定/筛选，不进能力类别字段——设计未制造第二权威（B1 属另一类陈旧陈述，不是 tags.capability 二次使用）。

## 5. 清除条件（建议作为实现派发前置清单）

1. team-architect 落 T-0059：改写 `declaredDetailFields.schemaChange` 现行块并保留 additive 历史于 ADR/证据；
2. Lead 对 933a7cd + T-0059 修正亲跑 R1（`test`/`typecheck`/`build`/`check`）并贴输出；
3. 实现任务定义 B4 派生通路并写明「parent 精确解析、未解析=未记录、细项串负向断言」；
4. 实现任务列出 B3 两处测试改写与 t0031 L13 断言翻转，并声明按 182/1989 冻结值施工（超额走新模块）；
5. 焦点保持策略（局部更新或重绘后恢复）进入 R35 第 5 项测试；
6. B6 的 L5 CDP 入口由用户/环境解决；L6 由用户点检，Agent 不得替代。

## 6. 评审边界

本 verdict 只评**设计可行性与实现就绪度**，不替代验收 L0–L6、不替代 R1 门禁亲跑、不关闭 T-0057/T-0058/T-0059 或任何 D-decision。T-0057 在 board 已为 completed（seq 128），本评审既不重开也不复核关闭权；design-lead 的 `approve` 仅覆盖文档级设计合规，与本评审的实现前置条件不冲突。评审期工作区持续变化（HEAD 推进至 86bf57b）；B1/B2 的状态若已由其他成员在后续提交中清除，以最新提交与 Lead 门禁证据为准，本 verdict 不自动改写（协议：先写后揭、追加不改写）。

**结论：request-changes** — 设计本身可实施，但上述 B1–B5 为进入实现前必须清除的前置项，B6 为验收前置；清除后可望给出 approve（实现派发层面）。
