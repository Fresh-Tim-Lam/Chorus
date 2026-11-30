---
reviewer: "dev-reviewer"
generation: "dev-reviewer v10 generation（deepseek-flash）；本轮唯一写入 = 本 verdict 文件"
task: "T-0081 — dev-reviewer 对 2170261（T-0080 / D-274 全局 hover 门控）的针对性评审。write scope: .chorus/reviews/REV-T-0080-dev-reviewer.md only。"
review_task: "Read-only review of 2170261 (6 files, +612/−6) against D-274 and the T-0080 acceptance: (1) isDragging() derived from the whole registry (no parallel state), hoverBlocked covers armHoverClose arming + timer callback + ctx.onPointerEnter + open() hover early-return before dedupe/preview recycling; (2) agent-tools-ui onPointerOver/onPointerOut also gated, two-layer gate does not break normal hover; (3) dragged window never closed / never implicitly pinned, per-window suppressedUntil preserved after drag end, D-265 pinned-only / D-244 / D-247 / z map / rAF unchanged; (4) t0080 14 cases + 4 mutations non-vacuous, 250-line test + five-section fixture README, t0044 independent fixture honestly recorded; (5) L5 real drag×hover not claimed, commit boundary within write_scopes."
risk: "R1（交互状态机 + 多窗一致性；Lead 保留 L5/L6 与门禁所有权）"
verdict: "approve_with_conditions"
scope_finding:
  severity: medium
  note: "T-0080 的 write_scopes 是 `src/desktop/renderer/shell/content/popover`、`tests/unit`、`evidence/AGENT-UI-ANNOTATIONS-001`（board seq 193）。本提交有两个改动文件落在**未声明**的路径：① `src/desktop/renderer/shell/content/agent-tools-ui.js`（`content/` 下，不是 `content/popover/`）；② `tests/fixtures/popover-dom/`（不是 `tests/unit`）。两者都不是隐蔽越权（提交边界清晰、路径合理、D-274 理由直接支撑），但按 review-protocol §4 第 3 项『是否越界（写域/任务范围）』，这两条**必须由 Lead 显式追认或补声明**，不能由评审默认放行。另：任务 acceptance 写『update window-node/manager/interactions as needed』，实际只改了 manager.js，UI 层门控落到了 popover 之外的文件——范围不匹配本身正是这条要补声明的理由。"
conditions:
  - "C1（scope，须 Lead 追认）：上表两处未声明路径。若 Lead 判定属于 D-274 范围内的合理扩展，请在 dispatch 记录或任务 write_scopes 补声明（含 `tests/fixtures/`），并在 evidence 里写入『为什么 UI 层门控不能只放 popover/』；若判定属越界，则本提交须回退这两处或改由补声明后的新任务承接。评审不代替这个裁决。"
  - "C2（行为空档，不阻塞但必须进 L5 清单）：门控只看 `state.dragging`，而该标志在**越过 3px 阈值并提交一帧**之后才置真（interactions.js commitDrag:45-49）。因此『按住 A 但还没移动』与『拖拽刚结束的 260ms 抑制窗口』（SUPPRESS_MS=260）里，另一窗的 pointerenter 仍会走正常 hover 流程。这正是用户报的 120ms/260ms 级抖动窗口的邻近区段，L5 必须专门覆盖：① 按下未移动即移入 B；② A 拖拽结束后 260ms 内移入 B。若这两段被用户判定为『仍在拖拽』，则 D-274 需要第二决策（例如以 pointer capture 或 `drag!=null` 作为门控源），不能在实现里顺手扩大。"
  - "C3（测试卫生，非行为）：t0080 的『2 个变异』清单里 M1/M2/M3/M4 与我一手核对一致（注入点真实存在、源码断言会红），但清单**缺少 UI 层变异**（去掉 agent-tools-ui 的 `isDragging()` 短路），而 UI 层恰恰是本轮新增的第二道门。补一条 UI 层变异并记录命中用例名，否则 UI 门控只有源码字符串断言、无行为判别力。"
non_blocking:
  - "N1：t0080 第二组用例『a second window entering mid-drag adds no timer and changes no state』只断言 `timers()` 长度不变与 A 仍 dragging/持 capture——它**不能**区分『门控生效』与『B 本来就没有 timer 可加』（B 是 click 开的持久窗，进入本就不会 arm）。命中的判别力来自同组第一个用例（transient 窗 + 正负对照），该用例成立，所以不阻塞；但这条应改名为 smoke 或补一步『B 先变 transient』。"
  - "N2：evidence §3.1 只列 4 条变异，但 manager.js 有 4 个独立门控点 + UI 层 1 处 = 5 个可独立失效面；覆盖不是 1:1（见 C3）。"
  - "N3：`isDragging()` 每次全量扫 registry（≤10），evidence 风险 1 已登记；CAPACITY 上调时需重评，同意其判断。"
  - "N4：evidence §3.2 对 t0044 的处理如实（未改 t0044、共享件属新增、记为后续收敛项），与实测一致（t0044 仍自带一份 fake DOM）。"
  - "N5：`tests/fixtures/popover-dom/fake-dom.ts` 的 `innerHTML` 解析用正则、`closest('.class')` 只认 `attrs.class` 而 innerHTML 解析器不写 class 属性；当前 t0080 不依赖 class 选择器，可用，但 README『拒绝比真实 DOM 更宽松』的约束在 class 选择器这一项上**不成立**，属 fixture 已知弱点。"
checklist:
  acceptance_gate_is_manager_wide: pass
  acceptance_hoverBlocked_covers_arm_and_timer: pass
  acceptance_open_early_return_before_dedupe: pass
  acceptance_ui_layer_short_circuit: pass
  acceptance_dragged_window_not_closed_not_pinned: pass
  acceptance_per_window_suppressedUntil_preserved: pass
  acceptance_d265_d244_d247_zmap_raf_unchanged: pass
  evidence: pass
  tests_14_cases_non_vacuous: pass_with_condition_c3
  mutation_evidence_credible: pass_with_condition_c3
  budget_manager_271_test_250_css_1988: pass
  scope: fail
  gate: pass
  regression: pass_with_condition_c2
  l5_l6_not_falsely_claimed: pass
reasons:
  - "门控确实落在正确的轴上：isDragging() 由 registry 全量派对派生（manager.js:34），没有新增并行状态；hoverBlocked = isDragging() || suppressed() 同时覆盖 armHoverClose 的『arm 前』与『timer 回调里』两处（:43 / :47），open() 的早退（:127）位于 no-tool/no-such-id 校验之后、dedupe(:130) 与预览回收(:154-165) 之前，因此拖拽期『不创建预览/不回收旧预览/不替换』成立——这是我上一轮最担心的顺序问题，实测位置正确。"
  - "UI 层同源短路（agent-tools-ui.js:128 / :133）与既有 D-244 isPersistent 双层写法一致；`scheduleHoverClose` 的 manager 侧也经 armHoverClose 走同一门控，所以即使 UI 层被绕过也不会漏。两层都不影响空闲 hover：t0080 第 9/10 例实测预览创建、HOVER_CLOSE_MS=120 计时、预览回收均正常。"
  - "被拖窗不被关闭/不隐式 pin：门控只影响 hover 路径，A 的 lifecycle 保持 unpinned、isCloseable=true（D-265 语义未被触碰）；拖拽结束仍写 suppressedUntil（interactions.js:88，未改）且 t0080 实测落在 (now, now+SUPPRESS_MS+50]。z map（geometry.js）、rAF（frame.js）、multi-window（registry.js）、tokens/icons 全部零改动；shell.css 1988 未动。"
  - "t0080 14 例结构上是真非空转：每处『不得发生』都有正负对照，M3 由**行为用例**独立打红（不是只靠源码字符串），我复核的 M1–M4 注入点与源码断言均成立。"
  - "但范围与两条行为/测试空档必须处理：agent-tools-ui.js 与 tests/fixtures/popover-dom/ 不在 write_scopes；门控只覆盖『已越阈值并提交一帧』的 dragging，按下未移动与 260ms 抑制窗口不在内；UI 层缺变异证据。三条都不推翻实现方向，故 approve_with_conditions，不判 request-changes。"
evidence_refs:
  - "git diff 8cb9813 2170261 --stat = 6 files +612/−6（manager.js +20/−6、agent-tools-ui.js +7/−2 行内、t0080 新增 250、fake-dom.ts 新增 183、fixture README 新增 30、evidence 新增 128）；commit message 带 Decision: / Why:"
  - "write_scopes（.chorus/tasks/board.jsonl T-0080 seq 193）= [src/desktop/renderer/shell/content/popover, tests/unit, evidence/AGENT-UI-ANNOTATIONS-001]；6 个变更路径中 2 个不在其内：src/desktop/renderer/shell/content/agent-tools-ui.js、tests/fixtures/popover-dom/{README.md,fake-dom.ts}"
  - "manager.js（271 行 ≤300）:34 isDragging registry 全量派生；:35 hoverBlocked；:43 armHoverClose arm 前；:47 timer 回调内复检；:114 onPointerEnter 期间不 cancelClose；:127 open() hover 早退（在 :130 dedupe 之前）；:207/:208 click/hover 分支的 armHoverClose 也经 hoverBlocked；:260 facade 暴露 isDragging"
  - "agent-tools-ui.js（148 行）:128 onPointerOver 短路 `popover.isPersistent() || popover.isDragging()`；:133 onPointerOut 同门控；仅此一处调用 scheduleHoverClose，故 manager 侧无遗漏入口"
  - "interactions.js（未改动）:45-49 `commitDrag` 仅在 `result.moved` 后置 `state.dragging = true`；WINDOW.SUPPRESS_MS=260（geometry.js:35）⇒ 门控生效区间自『越过阈值并提交一帧』起、到 `endDrag` 置 false 止（C2 的行为空档来源）"
  - "无回归文件集（git diff --name-only 8cb9813 2170261）为空：window-node.js / interactions.js / registry.js / state.js / geometry.js / frame.js / controller.js / ids.js / shell.css / tokens.css / icons.js / ADR / todo"
  - "测试实测：`node node_modules/vitest/vitest.mjs run` = 164 files / 1222 tests，exit 0；t0080 单跑 14/14；同轮 t0040/t0041/t0052 与滑窗测试全绿；t0080 A=250 行 ≤400，fake-dom 183、manager 271、agent-tools-ui 148；shell.css LF=1988 / A=1988 未动"
  - "变异复算（虚拟注入，不写盘）：M1 删 open() 早退、M2 hoverBlocked 退回只看 suppressed、M3 onPointerEnter 无条件 cancelClose、M4 isDragging 恒 false —— 四个注入点均真实存在、源码断言均会红；另确认 UI 层 `isDragging()` 短路存在，但证据里没有对应变异（C3）"
  - "fixture README 五段齐全（职责/边界/依赖/设计取舍/约束）；t0044 实测仍自带独立 fake DOM（未迁移），与 evidence §3.2『目前是两份独立实现，属后续收敛项』一致"
  - "参照：todo/decisions.md D-274、evidence/AGENT-UI-ANNOTATIONS-001/t0080-drag-hover-gate.md、docs/conventions/review-protocol.md §4 检查单"
---

# REV-T-0080 — dev-reviewer verdict（2170261 / D-274 全局 hover 门控）

> Scope：只读复核 `2170261`（6 文件 +612/−6）、D-274 与 T-0080 acceptance，以及现行 `manager.js` / `agent-tools-ui.js` / `interactions.js` / `window-node.js` / `registry.js` / `t0080` / `popover-dom` fixture / evidence。**除本 verdict 文件外未修改任何文件；未标记任何任务完成。** 未运行 `pnpm typecheck` / `pnpm build` / `pnpm check`（R1 门禁归 Lead）；`pnpm test` 我以直接调用 vitest 独立复跑。

> Verdict：**`approve_with_conditions`**。门控**落在正确的轴上**：manager 级、由 registry 全量派生、无并行状态，四处接入点（arm 前 / timer 回调 / pointerenter / open 早退）与顺序全部正确，UI 层同源短路也不破坏正常 hover。**但 scope 有两条未声明路径**（`agent-tools-ui.js`、`tests/fixtures/popover-dom/`），必须由 Lead 追认；另有两条会直接影响用户完整感受的空档（阈值/阈值前、260ms 抑制窗口）和一条 UI 层缺变异证据，须闭合或写进 L5。**L5 真实拖拽 × hover 未做，不计入本 verdict。**

## 1. 逐项结论

### 1.1 门控是否『manager 级 + registry 派生 + 无并行状态』

| 检查 | 结论 | 依据 |
|---|---|---|
| isDragging 由 registry 全量派生 | **pass** | `manager.js:34` `registry.list().some(r => !!r.state.dragging)`；无新增 `dragState` / `let dragging` 一类并行字段（我 grep 确认 manager 内只有这一处派生源） |
| 不新增并行状态 | **pass** | 唯一新增状态载体仍是既有 `record.state.dragging`（interactions.js 写，manager 只读）；`hoverBlocked` 是纯函数组合 |
| hoverBlocked 覆盖 armHoverClose | **pass** | `:43` arm 前判 `hoverBlocked`；`:47` timer 回调内**再判一次**（拖拽期间到点的 timer 不会关窗） |
| 覆盖 onPointerEnter | **pass** | `:114` `if (!isDragging()) cancelClose(record)`；`window-node.js:46` 是 pointerenter 的唯一消费者，故无遗漏入口 |
| 覆盖 open() hover 早退 | **pass** | `:127` 早退，位于 `no-tool`(:121) / `no-such-id`(:123) 校验之后、dedupe(:130) / 预览回收(:154-165) / 容量回收(:174-183) 之前 |

### 1.2 open() 早退是否真在 dedupe / 预览回收之前

**pass**，且这是我上一轮最关心的顺序点，实测位置正确：

```
:121 no-tool → :123 no-such-id → :127 hover && isDragging() 早退
:130 dedupe（会 rerender + focusHead + activate 抬 z）
:154-165 hover 分支（persistent-owned 拒绝 / 同 tool 激活 / 回收唯一 transient 预览）
:168 replaceId → :174 capacity 回收 → :185 以后才创建
```

因此拖拽期间：**不创建预览**（到不了 :185）、**不回收旧预览**（到不了 :163）、**不替换**（到不了 :168）。`intent === 'hover'` 限定意味着 click 意图不受影响（click 仍可打开/激活，这是正确的——拖拽时点按钮依旧应该生效）。t0080 第 2 例用 `ctrl.ids()`/`size()` 前后相同 + `reason === 'dragging'` 钉住，并配了『拖拽结束后同一调用成功』的正向对照。

### 1.3 UI 层两层门控是否都不破坏正常 hover

| 检查 | 结论 | 依据 |
|---|---|---|
| onPointerOver 短路 | **pass** | `agent-tools-ui.js:128` 在 `isPersistent()` 之后追加 `isDragging()`；与 D-244 双层写法同形 |
| onPointerOut 短路 | **pass** | `:133` 同门控；此处是 `scheduleHoverClose` 的唯一 UI 调用点，manager 侧 `armHoverClose` 还有第二道，故即使 UI 层被绕过也不漏 |
| 不破坏正常 hover | **pass** | t0080 第 9 例：空闲 hover 建预览 + `HOVER_CLOSE_MS`=120 计时 + 到点关闭；第 10 例：预览存活时 hover 另一 tool 仍回收旧预览。门控仅在『有窗 dragging』时短路，其余路径原样 |
| 被拖窗自身 | **pass** | 门控只关 hover 路径；A 的 pointerenter 在拖拽期间不 cancelClose（不影响 A 自己的 timer 逻辑），A 不被关闭、不被 pin |

### 1.4 红线：不关闭 / 不隐式 pin / suppressedUntil / D-265 / D-244 / D-247 / z / rAF

| 项 | 结论 | 依据 |
|---|---|---|
| 被拖窗不关闭 | pass | t0080 第 3 例；且 manager 的 close 路径未改 |
| 不隐式 pin | pass | `state.lifecycle` 保持 `unpinned`，pin 只走 `onAction` |
| 拖拽结束逐窗 suppressedUntil 保留 | pass | `interactions.js` 未改，`:88` 仍写 `suppressedUntil`；`WINDOW.SUPPRESS_MS=260` 未变；t0080 第 8 例断言落在 `(now, now+SUPPRESS_MS+50]` |
| D-265 pinned-only 外部点击 | pass | `state.js`（`isCloseable`）/ `controller.js` 零改动；t0080 第 3 例直接断言 `isCloseable(unpinned) === true` |
| D-244 / D-247 | pass | 第 11 例 10 窗共存、仅 1 窗 dragging；第 12 例拖拽结束后 persistent 仍赢 hover |
| z map / rAF | pass | `geometry.js` / `frame.js` 未改；shell.css 未动（LF 1988 / A 1988 实测） |

### 1.5 t0080 14 例与 4 类变异是否非空转

**14 例成立**（我数 `it(` = 14，8 个 describe，A=250 行 ≤400）。结构上每处『不得发生』都有正负对照；M3 由**行为用例**独立打红这一点很重要——它证明门控在运行时真生效，而不是『写了注释』。

我虚拟复算 4 条变异（不写盘）：M1 删 `open()` 早退、M2 `hoverBlocked` 退回只看 `suppressed`、M3 `onPointerEnter` 无条件 `cancelClose`、M4 `isDragging` 恒 false——**四个注入点均真实存在，且证据声称的源码断言都会红**。

两条保留（见 N1/C3）：

- **M3 之外缺 UI 层变异**：本轮新增的第二道门（agent-tools-ui 的 `isDragging()` 短路）只有源码字符串断言，没有『去掉它 → 某个行为用例红』的证据。这在当时无法体现，是因为 manager 层门控会兜住——也就是说 UI 层短路目前**无法被单独证伪**，属冗余层，可接受，但应显式说明或补一条『只禁用 UI 层、保留 manager 层』的变异并记录仍是绿的（证明冗余而非双保险失效）。
- **第 5 例判别力偏弱**（N1）：『a second window entering mid-drag adds no timer and changes no state』里 B 是 click 开的持久窗，进入本就不会 arm timer，故『timers 长度不变』不能区分门控生效与本来无事可做。同组第 4 例（transient 窗 + 正负对照）是有效的判别源。

### 1.6 fixture、t0044 与 L5

- `tests/fixtures/popover-dom/README.md` 五段齐全（职责 / 边界 / 依赖 / 设计取舍 / 约束），`fake-dom.ts` 183 行、t0080 250 行，均在预算内。
- t0044 的处置**如实**：未改 t0044，共享件是新增，evidence §3.2 明写『目前是两份独立实现，属后续收敛项，本轮不做』，并给了理由（写域外重构 + 扩大 diff）。我实测 t0044 仍自带一份 fake DOM，与该描述一致。
- L5：evidence §5『未做』明确写了『需真实指针拖拽 A 窗、同时把指针移入 B 窗，确认 B 不出现悬停预览/替换/关闭；mock ≠ 真实会话』，**未虚报**。但缺 C2 提到的两个区段。

### 1.7 提交边界（scope）

**未通过**。T-0080 的 write_scopes = `src/desktop/renderer/shell/content/popover`、`tests/unit`、`evidence/AGENT-UI-ANNOTATIONS-001`，而本提交有 2 个路径不在其内：

| 路径 | 是否在 write_scopes | 说明 |
|---|---|---|
| `src/desktop/renderer/shell/content/agent-tools-ui.js` | **否**（`content/` 不是 `content/popover/`） | UI 层门控的唯一落点，D-274 理由直接支撑，但未声明 |
| `tests/fixtures/popover-dom/{README.md,fake-dom.ts}` | **否**（不是 `tests/unit`） | 共享 fixture，为守住 400 行预算而抽取 |
| `src/desktop/renderer/shell/content/popover/manager.js` | 是 | 主改动 |
| `tests/unit/t0080-…test.ts` | 是 | |
| `evidence/AGENT-UI-ANNOTATIONS-001/t0080-drag-hover-gate.md` | 是 | |

这两处**不是隐蔽越权**（提交范围清楚、改动方向被 D-274 直接支撑、无未声明删除），但按 `docs/conventions/review-protocol.md` §4 第 3 项，越界必须显式处理；同时任务 acceptance 写的是『update window-node/manager/interactions as needed』，实际把 UI 门控放到了 `popover/` 之外——**范围不匹配本身就是要补声明的理由**。评审不代替 Lead 的裁决。

## 2. 条件与观察

### C1（scope，须 Lead 追认）

见 §1.7。二选一：① 认定属 D-274 合理扩展 → 在 dispatch 或任务 write_scopes 补声明（含 `tests/fixtures/`），并在 evidence 补『为什么 UI 层门控不能只放 popover/』；② 认定越界 → 回退这两处，或由补声明后的新任务承接。

### C2（行为空档，必须进 L5 清单）

门控只看 `state.dragging`，而该标志在**越过 3px 阈值并提交一帧**后才置真（`interactions.js:45-49`），`endDrag` 时立刻清；拖拽结束后另有 260px 级 `SUPPRESS_MS` 抑制（只对**被拖窗自己**的 hover-close 生效，不阻止其他窗 hover）。因此两段空档：

1. **按住 A 但未移动**（尚未越过阈值）→ 移入 B：B 仍会走正常 hover 流程（建预览 / 回收 / 替换）。
2. **A 拖拽结束后 260ms 内** → 移入 B：同样不受全局门控（只有 A 自己被 suppressed）。

我不主张在当前实现里顺手扩大门控（那会改 D-274 的语义边界，属新决策）；但 L5 必须把这两段写成核对项，并由 Lead 据用户真实操作判定是否属于『仍在拖拽』。若要覆盖 (1)，自然候选是以 pointer capture 或 `drag != null` 作为门控源；若要覆盖 (2)，则需要重新定义 `SUPPRESS_MS` 的作用域——两者都属新决策。

### C3（测试卫生）

见 §1.5 的两条保留：补 UI 层变异（或显式声明其为冗余层），并把第 5 例改名/补前置步骤。

### 非阻塞观察

- **N2**：manager 有 4 个独立门控点 + UI 1 处 = 5 个可独立失效面，证据 4 条变异不是 1:1 覆盖。
- **N3**：`isDragging()` 每次 O(n≤10)；evidence 已登记 CAPACITY 上调需重评，同意。
- **N5**：`fake-dom.ts` 的 `innerHTML` 解析器不写 `class` 属性，而 `closest('.class')` 只读 `attrs.class`——README『拒绝比真实 DOM 更宽松』在这项上不成立；当前用例不依赖 class 选择器，属已知弱点。

## 3. 边界与未做

- 未跑 `pnpm typecheck` / `pnpm build` / `pnpm check`；`pnpm test` 我直接调 vitest，得到 **164 files / 1222 tests，exit 0**，与 Lead 交接一致。
- **未做 L5 真实 DSH/Electron 拖拽 × hover**、未做 L6 用户点检；真实指针下 A 拖拽同时移入 B 的行为、以及 C2 两段空档的真实感受，均**未验证**，只能由 L5/L6 判定。
- 未改任何产品代码 / 测试 / fixture / evidence；未标记 T-0080 / T-0081 完成。

## 4. Bottom line

**`approve_with_conditions`**。实现选对了轴：manager 级、registry 派生、四处接入点 + UI 同源短路，顺序（早退在 dedupe/预览回收之前）与红线（不关闭、不隐式 pin、D-265 / D-244 / D-247 / z / rAF 不变）全部成立，14 例与 4 条变异经我复核可信。**放行的前提是 C1 被 Lead 追认**（两条未声明路径），**C2 两段行为空档必须进 L5**，C3 是测试卫生。L0–L6 仍由 Lead 亲跑，L5/L6 不可由 Agent 代替。
