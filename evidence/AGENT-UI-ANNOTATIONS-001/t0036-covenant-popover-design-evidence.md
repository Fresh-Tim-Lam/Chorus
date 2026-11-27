# T-0036 / D-239：Covenant 风格悬浮小窗设计证据

> **用途**：记录 visual-designer 对 Covenant viewer 的**只读**核对结果、提取的视觉/交互事实，以及 ADR-0030 的设计取舍与未改边界。
> **用户原话**：悬浮小窗设计不好；前端样式不好；参考 Covenant 前端样式；小窗要可以拖拽移动。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-239；设计正文 [`../../docs/design/0030-popover-covenant-style.md`](../../docs/design/0030-popover-covenant-style.md)。
> **状态**：设计证据（created 2026-11-27）；非验收证据。L5 真实 GUI 与 L6 用户点检未做，本文件不关闭 D-239 / T-0036。

## 只读核对来源

| 文件 | 用途 | 行锚点 |
|---|---|---|
| `tool/covenant/viewer/covenant.html` | 主参考（样式/脚本内联） | `:9` 令牌；`:12` 字体；`:37–38` z 带；`:40–51` 头栏/抓手/钉住；`:74–93,152–169` 排版；`:123–131` 窗口外壳/色点/引导线；`:288–306` 调色板/阈值/封印/色忆；`:467–474` hover 关闭；`:522–537` 开窗钳制；`:617–627` 逐窗着色；`:638–670` 事件一次性绑定/置顶；`:702–737` 开窗/悬停关闭；`:1109–1114` 头栏 markup；`:1147–1162` 钉住；`:1187–1218` 拖拽；`:1589–1592` 点空白关闭；`:1748–1779` 画布指针捕获 |
| `tool/covenant/viewer/chorus.html` | 交叉核对（同款样式语言） | `:9,12,38,40–51,123–131,383–410,626–639` |

核对方式：只读 `read`，未复制整段 CSS/JS，未修改两个 HTML。Covenant viewer 无外部 CSS/JS 文件。

## 提取的可复查事实

| 事实 | 原文值 |
|---|---|
| 令牌 | `--bg:#f8fafc; --panel:#fff; --ink:#0f172a; --muted:#64748b; --line:#cbd5e1; --accent:#2563eb; --danger:#dc2626` |
| 窗口 | `width:360px; border:2px solid var(--line); border-radius:10px; box-shadow:0 14px 36px rgba(15,23,42,.2); max-height:calc(100% - 24px)` |
| 头栏 | 高 38px；`linear-gradient(#f8fafc,#f1f5f9)`；逐窗覆写为 `linear-gradient(90deg, rgba(color,.16), #f8fafc 62%)`；`inset 4px 0 0 0 color` 色条 |
| 抓手 | `.grip` 14×16px 点阵；实际可拖区 = 头栏除 `button`；`cursor:grab/grabbing` |
| 钉住 | 常态 `opacity:.55;filter:grayscale(1)`；`on` = `#dbeafe` 底 + `rotate(-30deg)` + `0 0 0 2px #bfdbfe`；`aria-pressed` 同步 |
| 调色板 | 8 色：`#2563eb/#dc2626/#059669/#d97706/#7c3aed/#db2777/#0891b2/#65a30d` |
| 引导线 | `stroke-width:1.5; stroke-dasharray:5 4; stroke-opacity:.85; z-index:15; pointer-events:none` |
| z-order | 提示 5 < 引导线 15 < 窗 20+（`20 + (++zSeq % 1000)`）< toast 50 |
| 拖拽 | 左键；`preventDefault+stopPropagation`；`pointerdown` 记 `sx,sy,l,t`；`window` 级 move/up；阈值 `|dx|+|dy|>3`；`draggingWin` + `SUPPRESS_AFTER_DRAG_MS=260`；**开窗钳制、拖拽不钳制** |
| 悬停 | `HOVER_CLOSE_MS=120`；同目标 400ms 内复用同色，防闪色 |

## 本轮设计取舍（与 Covenant 的关系）

- **借用**：令牌/字体/窗口外壳/头栏/控件/排版/引导线/锚点高亮/z-order/8 色/120ms/3px 阈值/260ms 封印/开窗级联偏移。
- **有意差异**：拖拽时整窗钳制在视口内（Covenant 原文不钳制，靠缩放平移找回；Chorus 详情窗无该恢复手势）。已在 ADR 开放问题 Q1 列出，待 L6 确认。
- **Chorus 扩展（非 borrowed）**：`minimized`（折叠为 38px 头栏）、`resizable`（右下 12×12 手柄、最小 280×200、左上锚定）；Covenant viewer 无同名小窗状态，ADR 已显式标注，未谎称参考现成实现。
- **键盘等价**：头栏/手柄 `tabindex`，`Alt+方向`16px、`Shift+Alt+方向`64px、`aria-live` 播报——Covenant 无此语义，属 Chorus 无障碍补充。
- **补丁禁令**：按不变量 L13，当前 T-0035 小窗不作视觉基线；未做局部调色或加阴影式修补。

## 未改边界（本轮核对）

未改：`src/**`、`tests/**`、`shell.css`、任何产品代码、`todo/**`（含 decisions/requests/任务状态）、`docs/design/README.md` 与其它索引、既有证据文件、`tool/covenant/viewer/*.html`。仅新增本证据文件与 ADR-0030；两文件同批提交，提交带 `Decision:` / `Why:`（不变量 L10）；commit 以 `git log --grep T-0036` 为准。

## 开放问题

Q1 拖拽钳制是否合用户预期；Q2 位置/尺寸跨进程持久化（D-236 Q22）；Q3 最小尺寸 280×200；Q4 minimize 折叠形态；Q5 手柄常显/聚焦显；Q6 头栏控件集合；Q7 z-index 带与 Chorus 其它浮层统一。详见 ADR §11。

## 边界声明

本文为设计与只读核对证据，**不是实现证据、不是 L5/L6 通过证明**。任何「样式已符合 Covenant」「拖拽已可用」的结论必须由后续真实 GUI 截图/日志与用户点检支撑；Agent 自报不算验收。
