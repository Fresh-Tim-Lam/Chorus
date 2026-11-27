# T-0044：Chorus-native 流畅悬浮小窗实现（D-241/D-242/D-243 落地）

> schema: chorus/evidence-note/v1
> task: T-0044（实现派发；**不是**任务关闭、D-239 关闭、验收 L5/L6 或评审通过）
> design basis: `docs/design/0030-popover-covenant-style.md` §15–§16（S1–S8、Q8/Q11、§15.2 去引导线、§15.3 rAF、§16.2/§16.3 令牌与几何）；`todo/decisions.md` D-237/D-240/D-241/D-242/D-243；`evidence/AGENT-UI-ANNOTATIONS-001/t0043-review-gate.json`（reviews-complete-ready-for-implementation）；`.chorus/reviews/REV-T-0043-design-lead.md`（approve，Q11=light solid tint）与 `REV-T-0043-dev-reviewer.md`（approve，design feasibility only）
> date: 2026-11-27
> commit: `462a1ecba955ec3530e2d409c381b978466ad684` (`feat(popover): T-0044 Chorus-native smooth popover (no guides, rAF drag)`，含 Decision:/Why:)
> status: implementation-written-gates-green-re-review-pending-not-accepted

## 1. 实际写入与行预算

| 文件 | 变更 | 行数 |
|---|---|---|
| `src/desktop/renderer/shell/content/popover/frame.js`（新增） | 一次性坐标槽 + rAF 合帧器：`schedule()` 覆盖式、`flush()` 末帧同步、`cancel()`；无 DOM/布局 | 42 ≤300 |
| `.../popover/geometry.js` | 删 `GUIDES:49` / `guideGeometry()` / `headGradient()` / Covenant 8 色；改为 3 个既有语义令牌 + §16.3 Chorus-native 几何（320/288/448/40/42/160），缩放上限 448 | 140 ≤300 |
| `.../popover/markup.js` | 删 `guidesMarkup()` / 渐变注入 / 内联 z；改为局部 `--popover-identity`，头栏浅染由 CSS 完成 | 42 ≤300 |
| `.../popover/controller.js` | `pointermove` 只写坐标槽；rAF 帧边界一次 `left/top` 写；末帧 `flush()` 后再释放捕获；缩放同样合帧；删全部 guide 路径 | 295 ≤300 |
| `.../popover/state.js` | 未改（五态语义保留） | 62 ≤300 |
| `.../popover/README.md` | 五段语料改写为 T-0044 口径（frame.js、去 guide、rAF、Q11、D-243 边界） | 42 |
| `src/desktop/renderer/shell/content/agent-tools-ui.js` | **未改**（仍 166 ≤300，无 shim、无第二控制器） | 166 ≤300 |
| `src/desktop/renderer/shell/shell.css`（1993 → **1992**） | 30 行 Covenant 字面视觉替换为 29 行 Chorus 令牌视觉；删 `.cvn-guides` / `.cvn-guide-line` 与 z=49；无 re-baseline | 1992 ≤1993，净 −1 |
| `tests/unit/t0044-popover-smooth-drag.test.ts`（新增） | rAF stub、合帧/单写/末帧 flush/零布局读、3px 阈值、键盘同步回退、缩放合帧 | 341 ≤400 |
| `tests/unit/t0040-popover.test.ts` | z 映射去 49、几何断言改 Chorus 值、guide/渐变断言改写为负向证明、身份令牌断言 | 256 ≤400 |
| `tests/unit/t0041-popover-focus-color-scroll.test.ts` | T-0041 焦点/滚动断言保留；渐变断言改为 Q11 `color-mix` 与令牌断言 | 280 ≤400 |
| `tests/unit/t0031-agent-tools-ui.test.ts` / `t0034-popover-anchor-hover.test.ts` | 旧 `border:2px/10px`、`.cvn-guides z49` 断言改写；锚点期望随 320×160 更新为 top=632 | 261 / 264 ≤400 |

未改：`agent-detail-content.js`、`ui/tokens.css`、`todo/decisions.md`、ADR、任务板、dispatch-log、AOCI/索引、既有证据、`scripts/*`（含 `layout-debt.json` / `granularity-baseline.json`）。`content/popover/` 直接 `.js` 为 5（软上限 6），`content/` 直接 `.js` 仍为 **10/10**（G3 硬上限）；`src/desktop/renderer/shell/` 仍 8/10。无新 G3 debt、无 re-baseline。

## 2. 需求逐条落地

- **去引导线（D-241/§15.2、D-237/L13）**：`guidesMarkup()`、`updateGuides()`、`guideGeometry()`、`headGradient()`、`Z_INDEX.GUIDES:49`、`.cvn-guides` / `.cvn-guide-line` CSS、`data-testid=cvn-guides` 全部删除；无 shim、无兼容开关、无「暂时隐藏」。同色识别链缩减为边框 = 头栏 = 身份点 = 缩放手柄（均取 `--popover-identity`）。`t0040` 对五个源模块与 CSS 做标识符级负向断言。
- **流畅拖拽（§15.3）**：`pointermove` 只执行 `frame.schedule({kind,point})`（覆盖式槽位，不排队）；rAF 回调用 `dragPosition()` + `clampPosition()` 求位后只写 `left/top`（一次直接定位提交），提交 `state.left/top/dragging`；`pointerdown` 时快照 viewport，帧路径零 `getBoundingClientRect()` / `offset*` / `scroll*`；无 `render()` / `innerHTML` / 节点增删；宽高 / zIndex 不在拖拽帧路径（z 由 CSS `[data-dragging]` 给出）。`pointerup` / `pointercancel` / `lostpointercapture` 统一先 `frame.flush()` 末帧再释放捕获、清 `dragging`、置 260ms 封印并 `aria-live` 播报。指针捕获、严格 3px 曼哈顿阈值、8px 钳制、键盘 `Alt/Shift+Alt` 16/64px 与播报全部保留。`t0044` 用手动 rAF stub 证明 N 次 move → 1 次提交、最后一次坐标胜出、仅 left/top 写入、末帧同步 flush、零布局读、键盘即时提交。
- **Chorus-native 令牌与几何（§16）**：不透明 `--color-bg-raised`、1px `--color-border-strong`、`--panel-radius`(12px)、`--shadow-2`、`--color-focus-ring` 2px+2px；默认 320px = `calc(var(--space-12)*10)`、范围 288–448、头栏 40px = `--btn-height-md+--space-4`、最小化 42px、正文 12/16/16、缩放下限 288×160；动效 `opacity`/`transform` only，160ms 入场 + 120ms opacity transition，`prefers-reduced-motion` 归零，拖拽位置无 transition。所有硬上限（448/16px）写成 `calc()`，无新全局令牌；`--popover-identity` 仅取 `--color-highlight` / `--color-success` / `--color-action`，`--color-danger` 留给严重度。
- **Q11（design-lead 签核）**：头栏为**纯色浅染** `color-mix(in srgb, var(--popover-identity) 12%, var(--color-bg-raised))`，无渐变、无 Covenant `.16/62%` 停靠点、无硬编码蓝；T-0041「同色头栏无硬编码蓝」语义保留，仅形式由渐变改为浅染。
- **T-0041 三项保留**：点击聚焦头栏 / hover 不抢焦点 / 关闭归还触发元素；同色身份（现由 `--popover-identity` 派生）；`.cvn-body` 内滚动不触发视口关闭。`t0041` 四项焦点测试与滚动排除测试逐条保留并通过。
- **测试改写**：`t0031` 旧 2px/10px/`.cvn-guides z49` 断言、`t0041` 渐变与 z49 断言、`t0040` guide 几何与 Covenant 色板断言全部重写；行为覆盖（阈值/钳制/键盘/缩放/五态/焦点/滚动/预算）未删减。

## 3. 门禁（执行者自报，须 Lead 复跑；自报不算验收）

| 命令 | 结果 |
|---|---|
| `pnpm test` | PASS — 156 files / 1089 tests，0 failed（新增 9 个 T-0044 行为测试） |
| `pnpm typecheck` | PASS（exit 0） |
| `pnpm build` | PASS（exit 0；renderer contracts 复制完成） |
| `pnpm check` | PASS（exit 0；version / layout / granularity / src-layout / shared-navigation / role-contracts 全 OK；24 项既有 G3/G6/G7 WARN 均为存量登记债务，未新增违规） |

Electron 类型本轮健康，未出现 shim，未执行 `pnpm install --offline --frozen-lockfile --ignore-scripts`。`content/` 直接 `.js` 实测 10/10，`shell.css` 实测 1992，controller 实测 295。

## 4. 披露与边界

- **未关闭 T-0044 / D-239**；未改任务板、dispatch-log、task status；评审通过 ≠ 验收通过。
- D-243 的 L5 性能口径（compositor 帧源、≥120 moves/s、p95 ≤16.7ms、>50ms long task=0、≤2 丢帧、≤1 帧偏差）需 Lead 提供性能 harness 并在真实 Electron 窗口预注册；本轮的 rAF stub 单测只证明**合帧语义与帧路径无布局读**，不是帧率证据。
- 验收 L5（真实 DSH 会话 trace）与 L6（用户点检「一眼 Chorus / 无连线 / 拖拽流畅」）未做；Agent 不代替用户判定手感。Q1/Q3/Q4/Q5/Q6 仍是 ADR 默认待 L6；Q2 保持 OPEN；Q7 RESOLVED by D-240；Q9/Q10 未关闭。T-0035 L6 在 D-239 关闭前仍记失败。
- 多窗并存、级联偏移与 400ms 同色记忆仍未实现（当前为单窗），不得据此声称多窗行为通过。

## 5. 剩余风险

- 真实 Electron 下 `setPointerCapture` / `lostpointercapture` 序列、compositor 帧间隔与 8px 边距手感需 L5 实机确认；fake DOM 不能替代真实指针轨迹。
- 开窗入场动画置于 `.cvn-win > *`（opacity + translateY），避免与拖拽 `left/top` 写竞争；关窗为即时移除，未做 120ms 退场动画，L6 若要求退场过渡需另立决策。
- 身份轮换当前按占用顺序（稳定但非按对象 kind/id 哈希）；§16.4 建议按稳定键分配，若 L6 要求同对象跨会话恒色需补键映射。
- `.arch-popover` 既有 `z-index:5` 与本次 popover 带无关，未重排；全仓 z 统一须另立决策（D-240 §14.3 范围）。
- 头栏原有本地视觉开关已在 T-0045 按 D-244 删除，见 `t0045-popover-hover-persistence.md`；`复制` 依赖可选 `navigator.clipboard` 且失败静默。
