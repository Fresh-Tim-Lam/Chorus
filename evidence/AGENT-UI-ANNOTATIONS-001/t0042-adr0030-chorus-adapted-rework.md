# T-0042 — ADR-0030 §15（D-241 二次 L6 否决后的视觉与拖拽重做）写入证据

> schema: chorus/evidence-note/v1
> task: T-0042（design-only；**不是**任务关闭、D-239 关闭、验收 L5/L6 或评审通过）
> basis: `todo/decisions.md` D-241（用户点检 2026-11-27）；`evidence/AGENT-UI-ANNOTATIONS-001/popover-l6-rework-d241.md`（否决留痕）；`docs/design/0030-popover-covenant-style.md` §1–§14（历史原文，逐字保留）；`todo/decisions.md` D-237 / D-239 / D-240
> date: 2026-11-27
> status: design-written-self-checked-not-implemented-gates-not-run-not-accepted
> 读者：Lead、用户（L6 点检）、dev-implementer、dev-reviewer、design-lead、todo-curator
> 关联：[`../../docs/design/0030-popover-covenant-style.md`](../../docs/design/0030-popover-covenant-style.md) §15；[`popover-l6-rework-d241.md`](popover-l6-rework-d241.md)；[`t0041-focus-color-scroll-fixes.md`](t0041-focus-color-scroll-fixes.md)（保留项）；[`t0038-adr0030-d240-preconditions.md`](t0038-adr0030-d240-preconditions.md)（保留项）

## 1. 只读核对的事实（锚点）

| 事实 | 锚点 |
|---|---|
| D-241 原话与四条决定：只作参考不照抄 / 连线不要 / 拖拽卡顿必须修 / 先改 ADR 再实现；T-0040、T-0041 不作通过基线 | `todo/decisions.md:235`；`popover-l6-rework-d241.md:4,11-16,32` |
| 卡顿源：`pointermove` 同步 `dragPosition()` → `place()` → `updateGuides()` | `src/desktop/renderer/shell/content/popover/controller.js:166-175`；`popover-l6-rework-d241.md:18-28` |
| `place()` 每次写 left/top/width/height/zIndex 并调 `updateGuides()` | 同上 `:69-83` |
| `updateGuides()` 调 `guideGeometry()` + `getBoundingClientRect()` + SVG `setAttribute` | 同上 `:59-67`；`geometry.js` `guideGeometry` |
| guide SVG 由 markup 生成并注入 portal；`Z_INDEX.GUIDES:49` 仍在 | `markup.js:45-47`（`guidesMarkup()`）；`controller.js:22`；`geometry.js:4-9` |
| T-0041 三项修复在源码中成立（焦点所有权 / 同色头栏渐变 / `.cvn-body` 滚动排除） | `t0041-focus-color-scroll-fixes.md` §1；`controller.js:44-48,252-256` |
| D-240 文件计划与 z 映射已生效；guide 曾是 49 | `todo/decisions.md:234`；ADR §14.1/§14.3/§14.5 |
| ADR §1–§14 为历史原文 + §13/§14 的 append-only 覆盖层，已有「历史保留 + SUPERSEDES」体例 | `docs/design/0030-popover-covenant-style.md:1-333` |

结论：卡顿与用户否决的根因分别在**每事件同步 place + guide 计算**与**把 Covenant 逐项当模板**；两者都必须在 ADR 层先改口径，再派发实现。

## 2. 本轮写入（仅两处）

1. `docs/design/0030-popover-covenant-style.md`：**追加 §15**，原 §1–§14 共 333 行逐字保留，`git diff --numstat` 为 **109 增 / 0 删**，新增内容全部位于原文末尾之后；无删除、无行内改写。§15 含：
   - §15.0 SUPERSEDES 索引 S1–S5，并显式列出「不覆盖」的强制项（§14.1/§14.2/§13.1/T-0041/§4 第 2/3/4/6 项/Q1–Q6/Q2）；
   - §15.1 **Chorus 自适应视觉语言**：保留窗口外壳 / 可读头部 / 稳定焦点 / 逐窗同色身份为灵感；列出不得逐项照搬的色板、字阶、`360px/38px/10px/2px` 等测量、阴影与「与原文一致」验收措辞；要求从 Chorus 令牌与面板上下文推导、由令牌 owner 定稿，评审改为「一眼可辨为 Chorus 浮层」；
   - §15.2 **引导线/连线整体删除**：无 guide SVG、无 `updateGuides()` / `guideGeometry()`、无锚点 overlay；**z=49 退役不用**；同色链缩减为边框 = 头栏；标记 §2.6 仅为 Covenant 来源事实；
   - §15.3 **流畅拖拽**：pointermove 只写一次性坐标槽 + rAF 合帧；帧边界提交 `state.left/top` 与 `state.dragging`；每帧至多一次 transform / 直接定位写入；宽高/zIndex 不进每帧；末帧 flush；3px 阈值、指针捕获、视口钳制 8px、键盘回退保留；缩放同管线；
   - §15.4 保留项（D-240 文件计划与 CSS 棘轮、z map 除 49 外全保留、T-0041 三修复、五态与 §13 系列）；
   - §15.5 非目标；§15.6 L5/L6 清单（含显式性能门槛：p95 帧间隔 ≤16.7ms、>50ms long task=0、连续丢帧 ≤2 帧、位置偏差 ≤1 帧，参考环境由 Lead 固定并预注册）；§15.7 开放问题 Q8–Q10；§15.8 `Decision:` / `Why:`（L10）。
2. 本证据文件（新建，append-only）：`evidence/AGENT-UI-ANNOTATIONS-001/t0042-adr0030-chorus-adapted-rework.md`。

## 3. 未改（边界自查）

- 未改产品代码：`src/**` 零改动；`content/popover/`、`shell.css`、`geometry.js` 仅被**只读引用**，guide 与 rAF 改动留给实现任务。
- 未改 CSS / 测试：`shell.css`、`tests/**` 零改动；未跑门禁（design-only，无实现可跑）。
- 未改决策 / 任务状态 / 索引：`todo/decisions.md`、`.chorus/tasks/board.jsonl`、`team/dispatch-log.jsonl`、任何 index/AOCI 文件零改动。
- 未改既有证据：`evidence/AGENT-UI-ANNOTATIONS-001/` 下其他文件（含 `popover-l6-rework-d241.md`、`t0041-focus-color-scroll-fixes.md`、`t0038-adr0030-d240-preconditions.md`）零改动；证据目录 README 未改。
- 未关闭 D-239 / T-0042；未认定 T-0040 / T-0041 为通过基线；L5 / L6 仍由 Lead / 用户执行。

## 4. 复核方法

```text
git show --stat HEAD                # 应只含 ADR 与本证据两个文件
git diff HEAD~1 --numstat -- docs/design/0030-popover-covenant-style.md   # 应为 109 0（或仅增、0 删）
grep -n "^## 15" docs/design/0030-popover-covenant-style.md
grep -n "SUPERSEDES" docs/design/0030-popover-covenant-style.md  # §13 / §14 / §15 标记并存
git status --short -- docs/design/0030-popover-covenant-style.md evidence/AGENT-UI-ANNOTATIONS-001/t0042-adr0030-chorus-adapted-rework.md
```

## 5. 未决 / 开放问题

- Q8（Chorus-native 令牌与几何的定稿 owner）、Q9（L5 性能门槛参考环境与基线）、Q10（「拖拽流畅」主观判定归 L6）均 OPEN，见 ADR §15.7。
- Q2（跨进程位置/尺寸持久化）保持 OPEN；Q7 维持 RESOLVED by D-240，唯 `guides=49` 退役；Q1/Q3/Q4/Q5/Q6 默认态等 L6 复核，本轮未改。
- 实现派发前仍需 Lead 按验收 L0 / L1 / `pnpm check` / L4 亲跑并贴输出；M4 评审不替代验收阶梯，Agent 不代替用户 L6 点检。
