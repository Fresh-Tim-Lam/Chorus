# REV-T-0054 — dev-reviewer verdict（narrow recheck：D-252 / D-253）

```yaml
reviewer: "dev-reviewer"
task: "T-0054 narrow recheck（D-252 / D-253）"
commit: "84821e82cc05bfc618e9afb4a84dd31dd2a23d2c"
also_reviewed:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0052-request-changes-d252-d253.md"
  - "src/desktop/renderer/shell/content/popover/manager.js (251 行)"
  - "tests/unit/t0052-window-manager.test.ts (396 行)"
  - ".chorus/reviews/REV-T-0052-dev-reviewer.md (N1 → D-252)"
  - ".chorus/reviews/REV-T-0052-visual-designer.md (N1 → D-253)"
risk: R1
verdict: approve   # 窄复审 7/7 通过；仅评审通过 ≠ 验收通过，不关任务、不动门禁、不替代 L5/L6
checklist:
  acceptance: pass   # (1)-(7) 逐条满足，详见 §2；无阻塞项
  evidence: pass     # REQUEST-CHANGES 证据与 commit/源码/测试自述一致；非空洞性证明已独立复现
  scope: pass        # commit 仅 3 文件（manager.js / 测试 / 证据）；写域仅本 verdict
  gate: pass         # 定向复跑 t0052-window-manager 11/11；全量门禁为 Lead 自报（L2 由 Lead 亲跑贴输出）
  regression: pass   # 10 窗 / 五字段 / D-240/241/242/244 与 G3 WARN 均未回归
non_blocking_observations:
  - "O1: 'activate 是唯一 DOM 顺序写入者'作为不变量成立（DOM order == registry.order 且末节点 == activeId 已被测试证明），但字面不精确：rerender() 也 appendChild。当前两个 rerender 调用点都与 activate 配对（onAction 先 activate、dedup 后 activate）；未来若新增未配对的 rerender 调用点可悄悄重新引入 D-253。建议后续加守卫测试或注释，非本轮阻塞。"
  - "O2: '正文可见'是属性级证明（data-popover-state 去 minimized + body 节点存在且无 hidden），FakeNode 不计算 CSS；真实 42px 折叠/正文显隐仍属验收 L5/L6。"
  - "O3: 全量门禁（160 files/1144 tests、typecheck/build/check、WARN 25）为 Lead/实现者自报；本评审仅独立复跑定向 11 项并重测行数/文件范围。Lead 须按不变量 L2 亲跑全量门禁并贴输出。"
  - "O4: 工作树存在未跟踪的旧草稿 t0052-request-changes-d252.md（仅 D-252）；已提交的 d252-d253 版本为权威证据，草稿仅为遗留，非阻塞。"
blocking_findings: []
reasons:
  - "D-252：manager.js:124-129 dedup 分支在 transition(...,'minimize') 之后调用 rerender()，再 activate()，click 意图保留 focusHead()；测试在 DOM 层断言 data-popover-state 去 minimized、body 无 hidden、resize handle 无 hidden、焦点落在新 head。隔离工作树把 manager.js 还原到 84821e8^ 后 11 项中恰好 3 项失败（与证据一致），证明断言非空。"
  - "D-253：manager.js:90 在 pin/minimize 分支于 transition/rerender 之前 activate()；activate() 经 registry.activate 推进 order/activeId 并经 raise() 置顶 DOM，rerender 的 append 落在同一末位。三个新测试覆盖 DOM order == ids、末节点 == activeId、背景控件点击后 activeId 更新与 Esc/outside-click 命中新 active。"
  - "预算/范围：manager 251/300、test 396/400、shell.css 1991（未改）、content 直接 .js 10/10 均独立重测；commit 未动 markup/geometry/interactions/controller/agent-tools-ui/shell.css；五字段与 D-240/241/242/244 行为区零改动；未新增 WARN、未 re-baseline。"
evidence_refs:
  - "git show --stat/--name-only/--format=fuller 84821e8（3 文件 +157/-6；Decision:/Why: 齐备）；git log 84821e8..HEAD -- reviewed paths 为空；git status reviewed paths 干净"
  - "定向复跑：vitest run tests/unit/t0052-window-manager.test.ts → 11 passed (11)"
  - "独立变异证明：临时隔离副本中 manager.js 还原 84821e8^ → 3 failed / 8 passed（D-252 DOM 断言 :244；D-253 背景控件点击 :362；Esc/outside-click 作用域 :379）；首条 D-253 守卫测试在旧代码下通过（与证据的非空洞性披露一致）；临时副本已清除，仓库未改"
  - "行数独立复核：manager.js 251 / t0052 test 396 / shell.css 1991 / content 直接 .js 10 / popover 11 文件（10 .js + README）"
  - "controller.js:12-19, manager.js:198-203（closeActiveIfCloseable 读 registry.activeId）；interactions.js:9,24-26（isControl 短路 beginPointer）；window-node.js:76-86（raise/rerender）；state.js:31-55（transition）；registry.js:29-39（activate 重排）"
```

## Verdict summary

**`approve`** — T-0054 是针对 D-252 / D-253 的窄复审；7 项指定验证全部通过，零阻塞项。D-252 的「状态恢复但 DOM 未恢复」与 D-253 的「背景窗控件点击绕过 activate 致 activeId 与 DOM 顺序漂移」两处阻塞均已在 `manager.js` 单一 authority 内修复，并由 DOM 级 / 顺序级测试锁定；我独立执行了还原源码的非空洞性证明，结果与证据逐字吻合。

这是**评审通过**，不是验收通过：它不重跑也不替代 Lead 门禁（不变量 L2）、不开验收 L0–L6，尤其 **验收 L5（Lead 真实 Electron 会话 + chorusTest=1 桥 + D-243 四指标）** 与 **验收 L6（用户点检）** 仍欠；**不关闭 T-0052 / D-247 / D-250，不标记任何任务 complete**。除本 verdict 文件外未修改任何文件；隔离变异验证在临时目录进行并已清除。

## 1. Commit identity / scope

| 项 | 结果 | 依据 |
|---|---|---|
| Commit 形状 | pass | `84821e8` = 3 文件，+157/−6；`Decision:`/`Why:` 齐备（L10）；commit message 自述预算/门禁与「T-0052/D-247 未关闭、L5/L6 仍欠」 |
| Reviewed paths 提交后未变 | pass | `git log 84821e8..HEAD -- <popover/, t0052-window-manager.test.ts, d252-d253 evidence>` 为空；`git status` 对上述路径干净（HEAD = `3afdb0c` T-0054 派单） |
| 写域 | pass | 产品/测试/证据改动仅为 `manager.js`、`t0052-window-manager.test.ts`、`t0052-request-changes-d252-d253.md`；本评审只写本 verdict |

## 2. 逐条验证（任务指定 (1)–(7)）

| # | 指定验证 | 结果 | 独立依据 |
|---|---|---|---|
| 1 | dedup-activate minimized：rerender 在 state transition 之后、activate/focusHead 之前 | **pass** | `manager.js:124-129`：`transition(...,'minimize')`→`existing.view?.rerender()`→`activate(existing.id)`→(click)`focusHead()`。顺序与证据 §D-252 完全一致；测试 :226-258 通过，旧代码下 :244 失败 |
| 2 | DOM 断言证明 minimized 标记消失、body 可见、resize handle 恢复 | **pass** | FakeNode 解析器新增 `data-popover-state`/`hidden`（测试 :64-73）；断言 :232/:233（shrunk 带 minimized 且 handle hidden）、:245-246（去 minimized、== unpinned）、:248-250（body 存在无 hidden）、:251-253（handle 无 hidden）、:255-257（新 head 焦点）。"可见"为属性级（见 O2）；变异证明 :244 首个失败 |
| 3 | onAction pin/minimize 先 activate 后 rerender；activate 仍为 DOM 顺序权威 | **pass** | `manager.js:85-95`：`activate(record.id)` 在 :90，transition :91，rerender :92，focusHead :93；`activate()`(:69-73) 走 `registry.activate`（order 重排 + activeId）+ `raise()`（DOM 置顶）。两个 rerender 调用点（:92/:126）都与 activate 配对，invariant 由测试证明（见 O1 字面精度说明） |
| 4 | DOM order == registry.order、末节点 == activeId、背景控件点击后 Esc/outside-click 命中 active | **pass** | 新测试 :335-351（三窗 + head pointerdown：ids/domIds 同序、末节点==activeId，含 beginPointer activate）、:353-372（背景 pin/minimize 后 activeId 变、domIds==ids、末节点==active）、:374-395（背景 minimize 后 outside-click 关 a 不关 b；背景 minimize 后 Esc 关 b 不关 c）。`controller.js:12-19` 与 `manager.js:198-203` 确认 closeActiveIfCloseable 读 `registry.activeId`。 |
| 5 | 3 个新测试非空且有还原源码证明 | **pass** | 独立复现：隔离副本 `manager.js` 还原为 `84821e8^` → 11 项中 3 项失败：D-252 DOM 断言（:244）、D-253 背景控件点击（:362 expected tool0#1 got tool1#1）、Esc/outside-click 作用域（:379 同上）。证据 §非空洞性验证的自述准确；证据也诚实披露首条 D-253「末节点==activeId」在旧代码下通过（守卫非探针），我的复现证实该守卫确实 8/11 中通过 |
| 6 | 10 窗管理、五字段 detail、D-240/241/242/244 未变 | **pass** | 10 窗测试 :171-205/196-205/207-224 原样保留且 11/11 通过（10 持久窗、11th cap 拒绝、forceNew/replaceId）。commit 未含 `markup.js`/`geometry.js`/`interactions.js`/`controller.js`/`agent-tools-ui.js`/`shell.css`：五字段 `toolDetailMarkup`/`DECLARED_FIELDS`(markup.js:47-58) 零改动；D-240（z 50/60、文件结构、shell.css 1991）、D-241（无 guide、rAF 拖拽）、D-242（令牌由设计角色定）、D-244（hover 不降级持久窗）相关源码区零改动 |
| 7 | 预算/证据诚实 | **pass** | 独立重测：manager 251/300、test 396/400、shell.css 1991/1991（未改）、content 直接 .js 10/10、popover 目录 11 文件（10 .js + README）；证据 §预算/门禁表与实测一致，声称「较上轮 +3 项」与 1141→1144 自洽；25 WARN = 24 存量 + 1 ADR 计划 G3，无新增 debt/re-baseline；证据明确「未关闭任务 / L5、L6 仍欠 / 门禁 Lead 亲跑」，未伪造验收 |

## 3. 非空洞性证明（独立执行）

我在**仓库外的临时目录**复制 `src/`/`tests/`/配置并以 junction 复用 `node_modules`，把 `manager.js` 还原为 `84821e8^`（修复前的 240 行版本），再跑同一测试文件：

```
Test Files  1 failed (1)
Tests       3 failed | 8 passed (11)
× dedup activation restores a minimized window in state AND in the DOM  (t0052-window-manager.test.ts:244)
× a pin/minimize control click on a background window activates it       (:362 activeId got tool1#1, expected tool0#1)
× Esc and outside-click target the active window after a background control click (:379 同上)
```

与证据 §非空洞性验证「11 项中 3 项失败」逐项对应；首条 D-253 守卫测试在旧代码下通过，证实证据的守卫/探针区分诚实。临时副本已删除，仓库 `manager.js` 仍为 251 行、reviewed paths `git status` 干净、`node_modules` 完好。

## 4. 非阻塞观察（不重开、不阻塞）

1. **O1 — "sole DOM-order writer" 的字面精度**：`rerender()`（window-node.js:80-81 `remove()+appendChild`）确实也写 DOM 顺序；不变量成立依赖「每个 rerender 调用点都与 activate 配对」这一当前事实（onAction 先 activate、dedup 后 activate，均已核对全仓仅此两处）。建议未来为 rerender 增加守卫测试或显式注释以防回归；当前代码与测试已证明 DOM order == registry.order 且末节点 == activeId，不构成阻塞。
2. **O2 — DOM "body 可见" 为属性级证明**：FakeNode 不计算 CSS；`data-popover-state != "minimized"` + body 节点存在无 hidden 是 shell.css:969-970 不隐藏正文的充分源码条件，但真实 42px 折叠/正文显隐须在验收 L5（真实 Electron）与 L6 点检确认。
3. **O3 — 门禁归属**：全量 160/1144、typecheck/build/check、WARN 25 均为 Lead/实现者自报；本评审仅定向复跑 11 项并重测静态量。依不变量 L2，Lead 须亲跑并贴全量门禁输出；我不宣称已代跑。
4. **O4 — 遗留草稿证据**：工作树存在未跟踪 `t0052-request-changes-d252.md`（仅 D-252，34 行）；已提交的 `d252-d253` 版本覆盖两块且为权威，草稿仅遗留清理项。
5. **沿用未重开项**：visual-designer N2–N9（ordinal 窄宽省略、clamp 重叠、4px strip/120ms 退出、10 色、长标签密度、G3 WARN 措辞）与 dev-reviewer N3（拖拽中 activate 的 DOM 顺序）仍为 L5/L6 边界观察，T-0054 未触及、不在本轮重开。

## 5. 边界

本 R1 窄复审独立核对 `84821e8` 对 D-252 / D-253 的修复、T-0052 两份前序评审的 N1、证据非空洞性声明与预算自述，并定向复跑测试与还原源码变异证明。它 **approve 的是修复与测试的源码正确性**，不运行也不替代验收 L0–L6，不认证真实 10 窗渲染/指针/焦点/帧时序，不关闭 T-0052 / D-247 / D-250，**不标记任何任务 complete**。验收 L5（Lead 真实会话 + 桥 + D-243 四指标）与 L6（用户点检）仍欠。除本 verdict 外 **未修改任何文件**。
