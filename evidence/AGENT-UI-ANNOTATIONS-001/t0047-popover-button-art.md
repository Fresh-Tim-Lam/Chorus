# T-0047 / D-246：悬浮窗按钮组美术设计交付证据

> **用途**：记录 visual-designer 对用户 D-246「不要用字符替代，我们有美工团队，做好这几个按钮」的**设计交付**（矢量按钮组 + ADR 口径），供 design-lead 评审、Lead 派发实现与 L5 / L6 点检对照。
> **用户原话**：不要用字符替代，我们有美工团队，做好这几个按钮。（D-246 另记 minimize 按钮「—」批注：「这个外包框好丑，得像'x'一样重新设计」）
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-246（2026-11-27 用户拍板）；既有否定留痕 [`popover-buttons-art-team-d246.md`](popover-buttons-art-team-d246.md)。
> **权威口径**：[`../../docs/design/0030-popover-covenant-style.md`](../../docs/design/0030-popover-covenant-style.md) §18（本轮 append-only 新增，SUPERSEDE S15–S18；§1–§17 逐字保留）。
> **状态**：设计交付（visual-designer，T-0047，2026-11-27）；**待 design-lead 评审**（必要时 Lead 守 R1）。不是评审通过、不是实现批准、不是验收 L0–L6 结果，不关闭 D-239 / T-0047。

## 1. 只读核对（本轮未改）

| 对象 | 核对事实 |
|---|---|
| `src/desktop/renderer/ui/tokens.css` | 唯一令牌源；语义色 `--color-text-secondary #8fa39d`、`--color-text-primary #f6ede1`、`--color-highlight #f2a93b`、`--color-danger #e06c75`、`--color-focus-ring #f2a93b`、`--color-bg-raised #1b2e2a`、`--state-*`、`--btn-height-md 32px`、`--radius-md 8px`、`--dur-fast/base`、`--z-*` 全部既有 |
| `src/desktop/renderer/shell/content/popover/markup.js:77–87` | `popoverMarkup()` 现存临时控件：`.cvn-grip`=`⋮`、`.cvn-pin`=`📌`、`copy`=`复制`、`minimize`=`—/▢`、`.cvn-close`=`×`；`data-popover-action` / `aria-*` / `data-testid` / `role` / `tabindex` 为行为契约 |
| ADR-0030 §2.4 / §6 / §16.3 / §17 | 控件表与头栏草图含字符/emoji 描述；§17 已整项删除核验，剩余详情控件仅「复制」；§16.3 定稿 320px/40px/12px/1px 边框/288×160 |
| `docs/design/brand/frontend-system.md` §3 | 对比度 ≥4.5:1、状态不只靠颜色、禁渐变/发光、`:focus-visible` 2px `--color-focus-ring` + 2px offset |
| `artifacts/brand/ui/README.md` / `icons/copy.svg` | 24 网格 / 1.5 描边 / `currentColor` 体系；`copy` 几何已 approve，复用不重画 |
| `tests/unit/*popover*` | 断言以 `data-popover-action` / `cvn-pin.is-on` / `data-popover-state` 为主，未断言 glyph 文本；迁移不需改行为断言 |
| git 状态 | 工作区已有大量他人在途改动；本轮仅新增自己的三处目标，不 add 他人文件 |

## 2. 交付物

| 路径 | 内容 |
|---|---|
| `docs/design/0030-popover-covenant-style.md` | 新增 §18：矢量概念、状态表、命中区/焦点环/减弱动效/强制颜色、迁移说明、令牌判定、L5/L6 清单、开放问题、Decision/Why |
| `artifacts/brand/ui/popover-controls/README.md` | 五段语料（职责 / 边界 / 依赖 / 设计取舍 / 约束）+ 资产清单 + 复现校验（gitignore 工作区，不随仓库分发） |
| `artifacts/brand/ui/popover-controls/svg/*.svg` | 8 个矢量源：`popover-grip` / `popover-pin` / `popover-pin-on` / `popover-minimize` / `popover-restore` / `popover-close` / `popover-resize` / `popover-copy` |
| `artifacts/brand/ui/popover-controls/preview/popover-controls-sheet.svg` | 暗底 8 图标评审板（放大图 + 16px 实机尺寸） |
| `artifacts/brand/ui/popover-controls/manifest.json` | `chorus-popover-controls/v1`：名称 / 视口 / 状态 / 令牌绑定 |
| 本文件 | 交付证据与门禁状态 |

## 3. 设计摘要（详见 §18）

| 控件 | 矢量 | 视觉 | 关键状态 |
|---|---|---|---|
| 抓手 | `popover-grip` | 6×16，3×2px 实心点，`aria-hidden` | 父头栏可抓；非 tab stop |
| 钉住 / 取消钉住 | `popover-pin` / `popover-pin-on` | 24 网格描边推钉 / 实心头+卡箍+针尖点 | `aria-pressed`，符号整体替换、**无 CSS rotate** |
| 最小化 / 还原 | `popover-minimize` / `popover-restore` | 主线+短折线（无外框）/ 双层叠方 | `aria-expanded`，两独立符号 |
| 关闭 | `popover-close` | 圆头交叉双线 1.75 | hover 走 `--color-danger` 派生底 |
| 缩放手柄 | `popover-resize` | 双斜线，手柄 10px / 命中 24px | 色取 `--popover-identity`；`minimized` 时 `hidden` |
| 复制详情 | `popover-copy` | 复用已 approve 的 copy 几何 | 核验删除后唯一详情控件 |

- **令牌**：全部来自 `ui/tokens.css`；状态走 `--state-hover-bg` / `--state-active-bg` / `--state-selected-bg` / `--state-selected-fg` / `--color-danger`；焦点环恒 `--color-focus-ring` 2px + 2px offset；**不新增全局令牌**（候选 `--color-control-close-hover` 须 Lead R1）。
- **尺寸**：按钮命中 ≥32×32px，图标视觉 16px，头栏 40px、按钮间隙 4px。
- **可及性**：`prefers-reduced-motion` 0ms 符号直切；`forced-colors` 用系统色 + 形状/ARIA 区分状态，不靠底色。
- **迁移**：保留 class / `data-popover-action` / `aria-*` / `role` / `tabindex`；删除字符文本节点与 glyph 样式，不留 fallback / shim（L13）。

## 4. 机器自检（本轮已跑）

| 检查 | 结果 |
|---|---|
| 8 个图标 SVG + 评审板 XML 解析 | 全部通过（9/9） |
| `manifest.json` JSON 解析 | 通过 |
| 图标内禁用标签（`<text>/<image>/<filter>/<style>`/渐变/`href`/`url(`/`data:`） | 8 个图标源均无；评审板含 `<text>` 仅为非运行时预览 |
| 图标 `fill`/`stroke` 取值 | 仅 `none` / `currentColor`（抓手为 `currentColor` 实心） |
| 写域 | 仅 ADR + 本证据 + `artifacts/brand/ui/popover-controls/` 新文件 |

## 5. 门禁与开放问题

- **design-lead 评审（Q12，派发前必决）**：未做；若 Lead 判 R1 则须亲跑门禁。未签核不得派实现。
- **Q13** 关闭 hover 色强度、**Q14** 16px 独立光学版：待 design-lead / L6 收敛。
- **验收 L5**：Lead 组织真实 DSH 会话，逐项点检 §18.8（计算样式 / 命中区 / 状态切换 / 键盘 / reduced-motion / forced-colors / 不回退），mock ≠ 真实会话，自报不算。
- **验收 L6**：用户点检「不再是字符/emoji 按钮」「无丑外框」「一眼是 Chorus 浮层」，Agent 不得代替。
- **不变量**：D-239 未关闭前 T-0035 L6 仍记失败；§17 核验删除、去 guide / rAF 拖拽、Chorus-native 令牌几何、z map、五态全部不变。

## 6. 决策留痕（L10）

```
Decision: D-246 / T-0047 由 visual-designer 交付悬浮窗按钮组 8 个专业矢量概念，取代 markup 中的 ⋮ / 📌 / — / ▢ / × / 复制 字符与 emoji；一态一符号、24 网格/1.5 描边/currentColor、命中 ≥32×32、状态走既有令牌、焦点环恒 --color-focus-ring、不新增全局令牌；在 ADR-0030 §18 以 SUPERSEDE S15–S18 固化，§1–§17 逐字保留。本轮只写 ADR、本证据与 artifacts/brand 新文件。
Why: 用户明确拒绝字符替代并要求美工团队；patch 式 glyph 改动会重演 D-239/D-241 两次 L6 否决，按 D-237/L13 须革命式替换、不留 shim。按 D-242 令牌只取 ui/tokens.css、新增全局令牌须 Lead R1；按品牌 §3 状态不只靠颜色。本轮为设计而非实现，按 D-246 经 design-lead 评审后再派实现，按验收阶梯 L5/L6 不由 Agent 代替，D-239 未关闭前 T-0035 L6 仍记失败。
```
