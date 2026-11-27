# T-0041：T-0040 request-changes 源码级修复（D-239）

> schema: chorus/evidence-note/v1
> task: T-0041（实现派发；**不是**任务关闭、D-239 / T-0040 关闭、验收 L5/L6 或评审通过）
> basis: `evidence/AGENT-UI-ANNOTATIONS-001/t0040-request-changes-d239.md` 必修 1–4；`.chorus/reviews/REV-T-0040-design-lead.md` N1/N2；`.chorus/reviews/REV-T-0040-visual-designer.md` N1/N2/N4；`docs/design/0030-popover-covenant-style.md` §2.2/§2.3/§7.2/§13.4；`todo/decisions.md` D-239/D-240
> date: 2026-11-27
> status: implementation-written-gates-green-self-reported-re-review-pending-not-accepted

## 1. 实际实现了什么（逐项，仅源码/fake DOM 层）

1. **焦点所有权（ADR §7.2）** — `popover/controller.js`：
   - 新增 `lastTrigger` / `returnFocus` 与 `focusHead()`；`show(tool, trigger, false)`（点击打开，`agent-tools-ui.js` 的 `onClick` 路径）在 `render()` 后对 `[data-testid="cvn-head"]` 调用 `.focus()`；`show(..., true)`（hover 打开）**不**调用 `.focus()`，不抢焦点；
   - `hide()` 在移除节点前保存 `returnFocus ? lastTrigger : null`，移除后仅当仍有焦点归还标记（且触发元素仍连通、提供 `focus()`）时调用 `restore.focus()`；hover 打开/关闭不带该标记，故不会把焦点拽回触发元素；
   - `onActionClick` 的 pin/minimize 会 `render()` 替换节点，替换后若 `returnFocus` 为真则重新聚焦头栏，避免焦点掉到 body（T-0045 按 D-244 删除了原第三个本地视觉开关，见 `t0045-popover-hover-persistence.md`）。
   - 测试：`tests/unit/t0041-popover-focus-color-scroll.test.ts` 用假 DOM 的 `focus()` 写入并记录 `document.activeElement`，覆盖点击打开聚焦头栏、hover 打开不抢焦点、关闭按钮与显式 `hide()` 归还触发元素、hover 关闭不移动焦点、pin 重渲染后焦点留在头栏（5 个行为断言）。
2. **同色头栏渐变（ADR §2.2/§2.3/§13.4，Covenant `paintWin()`）** — `popover/geometry.js` 新增纯函数 `headGradient(color)`：把 `#RRGGBB` 解析为 `rgba(r,g,b,.16)` 并返回 `linear-gradient(90deg, rgba(r,g,b,.16), #f8fafc 62%)`，非合法颜色返回 `null`。`popover/markup.js` 在 `.cvn-win` 内联 `--cvn-head-bg:<派生渐变>`；`shell.css` 的 `.cvn-head` 改为 `background: var(--cvn-head-bg, #f8fafc)`，**删除硬编码 `rgba(37,99,235,.16)`**。边框、头栏下边框、inset 色条、色点、引导线均取 `--cvn-accent`，头栏渐染同源，符合「边框=头栏=锚点=引导线同色」。回退色 `#f8fafc` 为中性 slate-50，非蓝色。
   - 测试：`headGradient` 的蓝/红/绿精确值、非法输入回退、markup 注入 `--cvn-head-bg`、CSS 消费该变量且不含硬编码蓝、边框/色点/z=49 同色锚点。
3. **`.cvn-body` 内部滚动不再误关**（visual-designer N2）— `controller.js` 的 `onViewport(event)` 在 `event.type === 'scroll'`、`event.target instanceof Element` 且 `target.closest('.cvn-body')` 命中时直接返回；文档级滚动与 `resize` 仍按 `isCloseable()` 关闭。
   - 测试：捕获期 `scroll` 事件 target 为 `.cvn-body` 或其子节点时不关闭；target 为 document 或 `resize` 时仍关闭。
4. **证据诚实** — `t0040-covenant-popover-implementation.md` §1 表中 `controller.js` 的「焦点/播报」更正为「aria-live 播报（焦点转移未实现；T-0040 评审 N1 指出，T-0041 补齐）」；`popover/README.md` 职责/设计取舍两节改为精确描述焦点与渐变来源。本证据 §2 明确只实现单窗焦点、单窗同色渐变与 body 滚动排除。

## 2. 明确「未实现 / 未声称」

- **多窗口并存 / 级联偏移 / 400ms 同色记忆均未实现**：controller 仍只有单个 `state` / `windowNode`，`show()` 替换旧节点，`hide()` 即释放 `occupied` 颜色；`cascadeOffset()` / `pickColor()` 只作用于单个窗。调色板、级联偏移函数、400ms memo 不是本轮产物，**不声称已验证或已生效**。
- **未做**：真实 Electron 焦点序列、`setPointerCapture` 时序、真实颜色渲染、L5 会话剧本、L6 用户点检；fake DOM 与源码断言不等于真实浏览器行为。
- **未改**：`agent-tools-ui.js`（点击/hover 的 `transient` 传参已是 `false`/`true`，无需改动）、`todo/`、`docs/`、任务板、dispatch-log、索引、其它证据目录、写域外文件；工作区里其他 agent 的未提交改动未被暂存或提交。

## 3. D-240 约束核验

| 项 | 结果 |
|---|---|
| 新模块位于 `content/popover/`，未新增 `content/` 直接 `.js` | 是；直接 `.js` 仍为 10/10 |
| 模块 ≤300 行 | geometry 168 / state 62 / markup 48 / controller 285 |
| `popover/README.md` 五段语料 | 保持（职责/边界/依赖/设计取舍/约束） |
| `shell.css` ≤1995 | 1993（本次为单行等价替换，行数未增） |
| z 映射固定 | `Z_INDEX` 冻结值未改；CSS 仍 50/60/49；无带外取值 |

## 4. 门禁（执行者自报，须 Lead 复跑；自报不算验收）

| 命令 | 结果 |
|---|---|
| `pnpm test` | PASS — 155 files / 1079 tests，0 fail（新增 8 个 T-0041 测试） |
| `pnpm typecheck` | PASS（exit 0） |
| `pnpm build` | PASS（exit 0） |
| `pnpm check` | PASS（exit 0；24 项既有 G3/G6/G7 WARN，未新增违规或未 re-baseline） |

## 5. 剩余风险与边界

- 真实 Electron 中 `aria-live` 播报与焦点归还的时序、forced-colors/reduced-motion 外观、拖拽引导线实时跟随均需 L5 实机确认；本轮仅证明源码与 fake DOM 语义。
- ADR §2.2/§2.3 的 2px 边框、38px 头栏、10px 圆角等既有数值偏差（visual-designer N3）与本轮无关，未借机改动。
- **未关闭 T-0040 / T-0041 / D-239，未标记任何任务 complete**；评审通过 ≠ 验收通过，L5/L6 仍由 Lead/用户执行。
