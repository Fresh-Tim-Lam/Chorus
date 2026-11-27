# REV-T-0061 — dev-reviewer 实现层评审（只读）

```yaml
reviewer: "dev-reviewer"
task: "T-0061 dev-review — commit bd4c1e6 (feat(ui): single-container accordion + group-level capability label), evidence t0061-accordion-and-group-capability-implementation.md, ADR-0027 S1–S8, ADR-0029 R30–R38, D-255/D-256/D-258, REV-T-0060-dev-reviewer，当前源码（只读）"
risk: "R1（L13 革命式删除、L12 冻结预算、能力类别单一权威、验收口径）"
verdict: approve   # 仅实现层通过；不覆盖验收 L0–L6、R1 门禁归属与任务/决策关闭
scope_verdict:
  implementation: pass       # 七项检查全部在源码/测试中找到可机器核验的落点
  gates_rechecked: pass      # 评审复跑与 Lead 播报一致（161/1164、typecheck/build/check、WARN 25、147/182、1988/1989）
  acceptance: not-claimed    # 验收 L5 受 CDP 阻断、L6 未做；实现通过 ≠ 验收通过
  closure: not-claimed       # T-0061 / D-255 / D-256 未标记完成，关闭权不在执行者/本评审
checklist:
  C1_two_column_removal: pass      # markup/CSS/右栏写入路径全删，src/tests 仅剩负向断言与注释，无 shim
  C2_accordion: pass               # 单容器、组+顶层 tool 按钮、D-234 角标、单 expandedGroupId、切组/收起、原生 aria、surgical toggle+焦点保留
  C3_capability: pass              # click/hover 两处 open 边界预计算；精确 parent→组 name；未解析=未记录；无 tags.capability 回退、无前缀伪造；全链路透传
  C4_legacy_tests: pass            # t0031/t0051 旧正向断言就地删除/翻转，无 supplement-only；pin 182/1989；禁 1995/1991/旧 300
  C5_preserved: pass               # D-244/D-247/D-248、vector、五字段、Q11、10 窗、rAF 未回归
  C6_modules: pass                 # tools/ 两新模块 + 五段 README；popover 直接 .js 10/10（G3 硬上限）、content 直接 .js 10/10
  C7_evidence_honesty: pass        # 明示 L5 CDP 阻断、L6 未做、不关闭任务/决策
non_blocking:
  - "N1（低）：aria-controls 受控区 id 采用 agent-tools-region-${index}（容器内序号），单容器内唯一；若同页并存多份 agent 详情面板，跨面板 id 可能重复，L5/L6 需顺带确认。"
  - "N2（低）：mountAgentTools 持有 expanded，但 agentToolsUiMarkup 每次用 createAccordionState() 新对象渲染；当前 load 后无二次整段重绘，用户不可见，但若未来在同一 mount 内增加重绘路径，应把 expanded 传入渲染函数以免视觉折叠与状态脱节。"
reasons:
  - "C1：git show bd4c1e6 显示 agent-tools-ui.js 删除 left/right 写入路径与 agent-tools-columns markup，shell.css 删除 :948-950 双栏 grid/:empty 规则（净 -1 行）；全仓 grep 中两栏字面只出现在 t0031 负向断言与 README/源码注释，无隐藏 wrapper/别名属性/兼容 shim（L13）。"
  - "C2：accordion.js createAccordionState() 初始 null、toggleGroup 同组收起/切组互斥；groupModel 按 D-234 叶子口径（粗组 expandsTo 全计、id 去重）产出角标；组按钮原生 button + aria-expanded/aria-controls/aria-label、受控区 role=group + 唯一 id + hidden、角标 aria-hidden；toggleGroup 只改 aria-expanded/hidden 且被点按钮节点不变，折叠区内焦点先移回，整段重绘经 focusSnapshot/restoreFocus 并回落 tabindex=-1 容器。"
  - "C3：openDetail 在 click(:118-124) 与 hover(:126-130) 两处 popover.open 前调用 deriveCapabilityCategoryDisplay；capability.js 仅用 indexTools 纯 id 索引精确解析 parent→组条目 name，group→自身 name，atomic→primitive，未解析/悬空/无 name→未记录，无 tags.capability 读取与任何字符串截取；manager.open 写入 WindowRecord(:188) 并在去重激活时刷新(:128-132)，window-node.rerender 用 record 重建，popoverMarkup(:96)→toolDetailMarkup(tool, derived) 只读该值。"
  - "C4：t0031 原 :29/:75/:79/:81-85/:147/:250/:252-253 与 t0051 原 :63/:197 正向断言已就地翻转（no-retention/无双栏/细项串负向），t0031 :373-385 pin 182/1989 并全量扫描 tests/unit 禁 1995/1991 与旧 300 预算；t0024/t0034/t0040/t0041/t0045/t0056 仅改预算字面量，无语义改动。"
  - "C5：本轮 CSS diff 未触碰 cvn-* / Q11 color-mix / z 带；t0044/t0045/t0052/t0056 等原测试全绿，覆盖 10 窗上限、第 11 次拒绝、D-244 持久 hover、vector 图标、rAF 合帧与五字段详情。"
  - "C6：tools/ 下 capability.js(36) / accordion.js(99) 均 ≤300 且单一职责，README 五段语料（职责/边界/依赖/设计取舍/约束）齐全；popover 直接 .js=10（G3 硬上限 10）、content 直接 .js=10，pnpm check WARN 仍为 25 未增长。"
  - "C7：证据第 3/58/61 行明示 L5 CDP 阻断、L6 未做、不关闭任务/决策；l5-cdp-probe-blocked.md 存在且写明 L5 未执行、不是通过。"
evidence_refs:
  - "git show --stat/--check/--format=fuller bd4c1e6（17 files, +478/-117；Decision/Why 齐备；HEAD 63e02ee）"
  - "评审复跑：pnpm test 161 files/1164 tests pass；pnpm typecheck exit=0；pnpm build exit=0；pnpm check exit=0（25 debt WARN，G3:7/G6:4/G7:1，登记 12 项）"
  - "行数实测：agent-tools-ui.js 147/182、shell.css 1988/1989、accordion.js 99、capability.js 36、markup.js 99、t0031 387、t0051 235；popover 直接 .js 10/10、content 直接 .js 10/10"
  - "docs/design/0027-agent-tools-display.md S1–S8；docs/design/0029-tool-registry.md R30–R38；todo/decisions.md D-234/D-244/D-247/D-248/D-255/D-256/D-257/D-258"
  - ".chorus/reviews/REV-T-0060-dev-reviewer.md（B3/B4/B5 设计前置 approve）"
  - "src/desktop/renderer/shell/content/agent-tools-ui.js、popover/tools/{accordion,capability}.js、popover/{manager,markup,window-node}.js、shell.css:943-950"
  - "tests/unit/t0031-agent-tools-ui.test.ts、t0051-declared-detail-fields.test.ts 及其余 6 个被改测试；tests/unit/t0045/t0052 等保留项覆盖"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0061-accordion-and-group-capability-implementation.md、l5-cdp-probe-blocked.md"
```

> 范围：只读评审 commit `bd4c1e6` 与当前工作树对应源码。**除本 verdict 文件外未修改任何文件；未关闭/未标记任何任务、决策或验收通过。** R1 门禁归属仍为 Lead（不变量 L2），本评审复跑只为核对 Lead 播报，不替代 Lead 亲跑；验收 L5（CDP 阻断）/L6（用户点检）由 Lead 与用户执行（验收阶梯 §4）。

## 1. C1 — 双栏革命式删除，无兼容 shim（PASS）

- `git show bd4c1e6 -- src/.../agent-tools-ui.js`：删除 `agent-tools-columns/-left/-right/-groups` markup、`data-testid`、右栏 `innerHTML` 写入路径与 `agent-tools-list`；`agentToolsPlaceholderMarkup` 也改为单容器 `shell()`。
- `git show ... -- shell.css`：删除 `:948-950` 双栏 `grid` 与 `:empty` 规则，新增 `.agent-tool-buttons` / `.agent-tool-badge` / `.agent-tool-region[hidden]`，净 -1 行（1989→1988，低于冻结上限）。
- 全仓 `grep`：`agent-tools-columns/-left/-right/-groups` 在 `src/**` 仅存于 `tools/README.md`、`accordion.js` 注释与 shell.css 说明行；在 `tests/**` 仅存于 t0031 的负向断言。无隐藏 wrapper、别名属性、双渲染路径或兼容 shim。符合 L13 / 0029 R33 / 0027 S3。

## 2. C2 — 单容器 accordion 状态、角标、aria 与焦点（PASS）

- `createAccordionState()`：`{ expandedGroupId: null }`，每 mount 一份、`load()` 重置；`toggleGroup` 同组再点→`null`、点另一组→互斥切换（`accordion.js:11,64-79`）。
- 顶层元素：`groupModel` 把被绑定的粗组 / 有 operation 子项的 parent 归入组按钮，atomic primitive 独立为顶层 tool 按钮（`accordion.js:14-34`）；`accordionMarkup` 对 atomic 走无角标按钮分支（`:51-53`），组按钮角标 `group.leaves.length`（D-234 叶子口径，粗组 `expandsTo` 全计、id 去重）。
- `aria`：组按钮原生 `<button type="button">` + `aria-expanded` / `aria-controls` / `aria-label="<name>，<n> 项"`；受控区 `role="group"` + 唯一 id + `hidden`（折叠时 id 仍在 DOM）；角标 `aria-hidden="true"`；`tabindex="agent-tools"` 容器 `tabindex="-1"`（`agent-tools-ui.js:44`）。
- 焦点：`toggleGroup` 仅 `setAttribute('aria-expanded')` 与 `region.hidden`，不调 `setHostInner`；被点按钮节点不变；若焦点在被折叠区内先 `button.focus()` 再置 `hidden`；整段重绘由 `focusSnapshot`/`restoreFocus` 按 `data-tool-group`/`data-tool-id` 恢复，缺失回落容器（`accordion.js:63-99`、`agent-tools-ui.js:87-95`）。t0031:250-348 以 fake DOM 验证切组/收起/焦点与 surgical 源码守卫。

## 3. C3 — 组级能力派生通路（PASS）

- 两处 `popover.open` 边界：`onClick`（`agent-tools-ui.js:118-124`，`intent:'click'`）与 `onPointerOver`（`:126-130`，`intent:'hover'`）统一经 `openDetail`（`:109-117`）预计算 `capabilityCategoryDisplay`，满足 R37/S7「click+hover 两处都要」。
- 算法（`capability.js:22-36`）：`indexTools` 为 `Object.create(null)` 纯 id 索引；operation→`parent` 精确解析到 `granularity==='group'` 的组条目后取该组 `name`；group→自身 `name`；atomic→`primitive`；parent 悬空 / 组缺失 / 组无 name / def 缺失→`未记录`。源码与 t0051:92-102 双向守卫确认无 `tags.capability` 回退、无 `replace(/^chorus`/`split('.')`/`startsWith`/`includes(` 前缀派生。
- 透传：`manager.open` 解构并写入 WindowRecord（`manager.js:111,188`），去重激活时派生值变化则刷新（`manager.js:128-132`），`window-node.rerender()` 用 `popoverMarkup(record)` 重建（`window-node.js:64,79`），`popoverMarkup` 把 `record.capabilityCategoryDisplay` 传给 `toolDetailMarkup(state.tool, derived)`（`markup.js:96`），「能力类别」字段只读 `derived`、缺省 `未记录`（`markup.js:56-68`）。`markup.js` 不访问 registry、不读细项能力串。
- 注册表核对：13 条工具中组 name 为裸 `evidence`/`decision`/`task`，atomic 均 `kind=primitive`；`chorus.evidence.read→evidence`、`chorus.task.create→task`、`primitive.read→primitive` 由 t0051:77-90 逐条锁定。

## 4. C4 — 遗留断言清除与冻结 pin（PASS）

- `git show bd4c1e6 -- tests/unit/t0031... t0051...` 与当前源码对照：R36/S6 点名的 t0031 `:29/'3 left groups'`、`:75 two-column describe`、`:79 empty right column`、`:81-85` 正向标记、`:147 right column 原因区`、`:250/:252/:253` 双栏 CSS 断言，以及 t0051 `:63 tags.capability.join(' / ')`、`:197 ≤1991` 均已就地删除或翻转；现为 `not.toContain` / 单容器 / 组级派生断言。未发现「新增 accordion/组级测试 + 保留旧正向断言」的 supplement-only 留存。
- 冻结 pin：t0031:373-385 `≤182`/`≤1989`/pane `≤267`/本文件 `≤400`；t0024、t0034、t0040、t0041、t0045、t0056、t0051 同步改 182/1989。t0031 扫描全部 `tests/unit/*.test.ts` 禁 `1995`/`1991` 与 agent-tools-ui.js 的旧 `300` 预算字面量（用拼接避免自身命中）；实测全仓无 `1995`/`1991` 字面量。

## 5. C5 — 保留项无回归（PASS）

- 本轮 `shell.css` diff 仅动 tools 段；Q11 `color-mix(in srgb, var(--popover-identity)`、`z-index:50/60`、无 `z-index:49`/`cvn-guide`/`resize: both` 由 t0031:365-370、t0041、t0056 继续锁定。
- vector 按钮（`getPopoverIcon`）、五字段顺序与「未记录」回退、D-244 持久 hover、D-247 十窗与第 11 次拒绝、rAF 合帧与逐窗 record 由 t0056/t0045/t0052/t0044 覆盖且本轮全绿。
- 详情能力类别是唯一被替换字段；其余四项（工具作用/agent 用法/风险含义/证据出处）与 `readOnly`/`noExecutionClaim`/`noAgentBindingsSource` 不变（`markup.js:56-63`）。

## 6. C6 — 模块落点与 G3（PASS）

- `content/popover/tools/`：`capability.js`(36)、`accordion.js`(99) 均 ≤300、单一职责；README 五段语料齐全，职责/边界/依赖/设计取舍/约束与 FAT 预算写入一致。
- `pnpm check` 实测 popover 直接 `.js`=10/10（G3 硬上限 10）、content 直接 `.js`=10/10；25 debt WARN 与 Lead 播报一致、未新增 G3 debt、未 re-baseline。新模块置于子目录而非父目录正是为避免触发 G3 硬上限，与 D-258 B5 出口一致。

## 7. C7 — 证据诚实（PASS）

- 证据第 3 行即声明「不是验收通过证明：验收 L5（真实会话，当前 CDP 阻断）与 L6（用户点检）未做；T-0061/D-255/D-256 未标记完成，关闭权不在本执行者」；第 58/61 行复述边界；`l5-cdp-probe-blocked.md` 存在且写「L5 未执行；不是通过」。
- 提交内 `Decision:` / `Why:` 齐备（不变量 L10），并显式写明 L5/L6 未做、不宣称完成。

## 8. 门禁复跑（与 Lead 播报一致）

| 项 | Lead gate | 本次复跑 |
|---|---|---|
| `pnpm test` | 161 files / 1164 pass | 161 passed / 1164 passed，exit=0 |
| `pnpm typecheck` | pass | exit=0 |
| `pnpm build` | pass | exit=0 |
| `pnpm check` | pass，WARN 25 unchanged | exit=0，25 debt WARN（G3:7 G6:4 G7:1，登记 12 项） |
| `agent-tools-ui.js` | 147 / 182 | 147 |
| `shell.css` | 1988 / 1989 | 1988 |

`git show --check bd4c1e6` exit=0；`git status --short -- src tests evidence/AGENT-UI-ANNOTATIONS-001` 仅见与本提交无关的历史未跟踪文件，T-0061 写域干净。

## 9. 结论

**approve（实现层）**：commit `bd4c1e6` 在源码、CSS、测试与证据中逐项落地 D-255/D-256/D-258 与 ADR-0027 S1–S8 / ADR-0029 R30–R38 的实现前置；C1–C7 七项全部可机器核验，Lead 门禁复跑一致，冻结预算与 G3 未被突破，双栏与细项能力串旧语义按 L13 清除，派生通路无回退/伪造。两项低优先级观察（N1 受控区 id 跨面板唯一性、N2 `expanded` 未参与渲染入参）为非阻断，建议 L5/L6 与后续维护留意。

**范围声明**：本 approve 只覆盖实现层与前置门禁核对，**不是验收通过**：验收 L5 仍受 CDP 阻断、L6 未做，R1 门禁由 Lead 亲跑（不变量 L2），关闭权在 Lead/用户；T-0061 / D-255 / D-256 不因本评审标记完成。
