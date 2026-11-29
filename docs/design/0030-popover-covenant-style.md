# 0030 — Covenant 风格悬浮小窗：视觉基线重做 + 拖拽移动 + 五态模型

> **用途**：响应 T-0035 L6 否决与 [D-239](../../todo/decisions.md)（用户原话：「悬浮小窗设计不好，首先式前端样式不好，你可以参考covenant的前端样式设计，其次式这个小窗要可以拖拽移动啊」），把悬浮详情窗的**视觉基线**改为 `tool/covenant/viewer/covenant.html` 现有前端样式语言，并把**拖拽移动**升为硬要求。本文**只设计、不实现**。
> **状态**：设计完成（visual-designer，2026-11-27，T-0036 / D-239）；**proposal**——待 design-lead / dev-reviewer 评审与 Lead 采纳；未授权改实现。T-0035 L6 **失败**，其当前小窗不得作为视觉基线继续微调。L5（真实 GUI）与 L6（用户点检）未做，本文不关闭任何批注或任务。
> **日期**：2026-11-27
> **读者**：用户（L6 点检）、Lead（派发/门禁/裁决）、dev-implementer（后续实现）、design-lead、dev-reviewer、visual-designer、todo-curator（原话留痕）。
> **关联**：[`../../todo/decisions.md`](../../todo/decisions.md) D-215 / D-218 / D-220 / D-229 / D-236 / D-239；[`0026-agent-workflow-tab.md`](0026-agent-workflow-tab.md)、[`0027-agent-tools-display.md`](0027-agent-tools-display.md)、[`0029-tool-registry.md`](0029-tool-registry.md) R10 / R20（五态词汇与程序级基础设施归属）；[`../../evidence/AGENT-UI-ANNOTATIONS-001/popover-redesign-d239.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/popover-redesign-d239.md)（否决留痕）；[`../../evidence/AGENT-UI-ANNOTATIONS-001/t0036-covenant-popover-design-evidence.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/t0036-covenant-popover-design-evidence.md)（本轮只读核对证据）；`tool/covenant/viewer/covenant.html`、`tool/covenant/viewer/chorus.html`（只读参考，原文未改）。

## 1. 背景与约束

T-0035 的评审与门禁只证明数据层与当前实现可运行，不能替代用户点检。用户明确否定当前小窗的**前端样式**，并要求**参考 Covenant** 与**可拖拽移动**。按不变量 L13，这是**革命式替换**：旧小窗的配色、圆角、阴影、控件排布不得作为基线保留，也不得用「加一点阴影 / 换个颜色」的补丁方式交付。

本轮**只读**核对 Covenant viewer 的两个 HTML（样式内联在 `<style>`，逻辑内联在 `<script>`，无外部 CSS/JS 文件）。下文所有数值均来自该文件原文并标出行号；**不复制整段 CSS/JS**，只提取可复用的视觉语言与交互语义。

## 2. 视觉语言（从 Covenant 逐项借用）

### 2.1 设计令牌（`covenant.html:9`，与 `chorus.html:9` 同）

| 令牌 | 值 | 语义 |
|---|---|---|
| `--bg` | `#f8fafc` | 画布/页面底（slate-50） |
| `--panel` | `#fff` | 面板/窗口底 |
| `--ink` | `#0f172a` | 主文字（slate-900） |
| `--muted` | `#64748b` | 次级文字（slate-500） |
| `--line` | `#cbd5e1` | 边框（slate-300） |
| `--accent` | `#2563eb` | 主操作/选中（blue-600） |
| `--danger` | `#dc2626` | 删除/高风险（red-600） |

字体栈借用 `covenant.html:12`：`14px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`。Chorus 详情窗正文用 12–13px，窗口标题用 15px 同族字重 650。

### 2.2 窗口外壳（`covenant.html:123–126`）

```
position:absolute; left:16px; top:16px;
width:360px; max-width:calc(100vw - 24px); max-height:calc(100% - 24px);
display:flex; flex-direction:column; overflow:hidden;
background:var(--panel); border:2px solid var(--line); border-radius:10px;
box-shadow:0 14px 36px rgba(15,23,42,.2)
```

- 借用：固定 360px 默认宽、`max-width` 留 24px 边距、`flex` 纵向「固定头 + 可滚体」、10px 圆角、**2px 实线边框**、`0 14px 36px rgba(15,23,42,.2)` 大扩散柔和阴影。
- 逐窗着色：`paintWin()`（`covenant.html:617–627`）把 `borderColor` 覆写为该窗颜色，头栏下边框同色，并加 `inset 4px 0 0 0 <色>` 左侧色条——**边框 = 头栏 = 锚点 = 引导线同色**是 Covenant 的核心识别特征，必须借用。
- 8 色确定性调色板（`covenant.html:288`）：`#2563eb, #dc2626, #059669, #d97706, #7c3aed, #db2777, #0891b2, #65a30d`；按占用优先分配，占满循环。

### 2.3 头栏 / 抓手 / 色点（`covenant.html:40–51, 126–127, 1109–1114`）

- 头栏：高 **38px**，`flex:0 0 38px`，`padding:0 10px`，`gap:6px`，`border-radius:10px 10px 0 0`，`cursor:grab`（按下 `grabbing`），`user-select:none`。底色在 Covenant 为 `linear-gradient(#f8fafc,#f1f5f9)`；逐窗时由 `paintWin()` 覆写为 `linear-gradient(90deg, rgba(<色>,0.16), #f8fafc 62%)`——**浅色渐染而非深色标题条**，必须借用。
- 抓手：`.grip` 为 `14×16px` 的点阵（`radial-gradient(#94a3b8 1px,transparent 1.3px)`，`background-size:5px 5px`，`opacity:.75`），`aria-hidden="true"`，`title="按住拖动窗口"`；实际可拖区域是**整个头栏除控件外**（`covenant.html:1188–1193` 过滤 `button`）。
- 色点：`.win-dot` `9×9px` 圆，`box-shadow:0 0 0 2px #fff,0 0 0 3px rgba(15,23,42,.12)`，与边框同色。
- 头栏内容顺序：抓手 → 钉住 → 色点 → 省略号标题（`flex:1;min-width:0;text-overflow:ellipsis;white-space:nowrap;color:#475569`）→ 右侧操作组。

### 2.4 控件（`covenant.html:45–51, 109–112, 181–182, 1113`）

| 控件 | Covenant 原文 | 借用后的 Chorus 口径 |
|---|---|---|
| 钉住 `📌` | `.pin-btn`：1px `--line` 边、6px 圆角、`font-size:13px`、`padding:2px 7px`、常态 `opacity:.55;filter:grayscale(1)`；`on`：`background:#dbeafe;border-color:var(--accent);opacity:1;transform:rotate(-30deg);box-shadow:0 0 0 2px #bfdbfe`，并带 `::after` 小圆点；`aria-pressed` 同步（`covenant.html:1147–1162`） | 原样借用视觉与 `aria-pressed`；`on` 态必须肉眼可辨 |
| 关闭 `×` | `.insp-close`：无边框透明底、`font-size:17px`、muted 色，`hover` 变 `--ink` | 原样借用 |
| 复制 / 核验 | `.copy-btn`、`.verify-top-btn`：12px 边、6px 圆角、白底；核验 `on` 为绿底 `#16a34a` | 原样借用；只读语义不变 |
| 连线 `⇒` | `.connect-top-btn`：1px `--line` 边白底 | Chorus 详情窗**不提供写操作**，该控件不借用（见非目标） |
| 按钮通用 | `font:inherit;font-size:11.5–12px;padding:2–7px;border-radius:6px;border:1px solid var(--line)` | 沿用同一控件尺度 |

### 2.5 排版与间距（`covenant.html:74–93, 41, 152–169`）

- 标题 `h3` 13px、`margin:0 0 8px`；`.meta` 12px muted、`margin-bottom:10px`；`.kv` 12.5px 且 `b` 为 `min-width:52px` 的 muted 标签；`.hint` 12px muted。
- 批注卡：1px `--line` 边 + 8px 圆角 + `padding:9px 10px` + `margin-bottom:8px`；严重度 chip 11px 圆胶囊（`low #94a3b8 / medium #d97706 / high #dc2626 / blocker #7f1d1d`）；`.ann-hint` 为左边框 3px `--accent` + `#dbeafe` 底 + 4px 右下圆角。
- 表单：label 12px muted；输入/文本域 12.5px、1px `--line` 边、6px 圆角、`padding:6px 8px`；文本域 `min-height:52px;resize:vertical`；提交按钮 6px 圆角、`--accent` 底。
- 滚动体：`.insp-body{flex:1;min-height:0;overflow:auto;padding:10px 14px 14px}`——**头部永不滚动，正文独立滚动**。

### 2.6 引导线与锚点高亮（`covenant.html:128–131, 548–610`）

- `#insp-guides` 为覆盖 `main` 的 SVG，`z-index:15`，`pointer-events:none`；线为 `stroke-width:1.5;stroke-dasharray:5 4;stroke-opacity:.85;stroke-linecap:round`，颜色取该窗色。
- 几何：从**离锚点最近的窗口边中点**连到锚点（元素中心 / 关系整边中点 / 多段边中点）；平移缩放时实时跟随（`updateGuides()` 在 `applyTransform()` 中调用）。
- 锚点高亮：`.node.hl / .edge.hl` 用 `--hl` 覆写 `stroke` 且 `stroke-width:2.5!important`。
- 悬停同目标在 400ms 内重开复用同色（`hoverColorMemo`，`covenant.html:304–306, 712–714`），防「窗口盖住元素 → 闪色」。

### 2.7 z-order（`covenant.html:37–38, 128, 113, 659–670`）

固定分层带：画布/图 `< 提示条 5 < 引导线 15 < 悬浮窗 20+ < toast 50`。激活窗口时把 DOM 节点移到父容器末尾并置 `z-index = 20 + (++zSeq % 1000)`（`covenant.html:666`），保证「最后接触的窗在最上」，且钉住不会静默沉底。

## 3. 状态模型

五态沿用 [D-229 / 0029 R10](0029-tool-registry.md)。**诚实标注**：`hover / unpinned / pinned` 在 Covenant 有直接对应实现；`minimized / resizable` 是 **Chorus 设计扩展**，Covenant viewer 没有同名小窗状态（只有侧栏 `nav-collapsed` 与 `textarea{resize:vertical}`），不得写成「参考了现成实现」。

状态拆成两个正交维度：**生命周期态**（互斥）与**能力标志**（可叠加）。

| 状态 | 触发 | 视觉 / 行为 | 退出 |
|---|---|---|---|
| `hover` | 指针进入可详情对象 | 瞬态预览；120ms 后关闭（`HOVER_CLOSE_MS=120`，`scheduleHoverClose()`）；指针移入窗口或回到锚对象则取消关闭 | 延时关闭 / 点击升 `unpinned` / 钉住升 `pinned` |
| `unpinned` | 点击对象（`clicked` 是 `hover→clicked` 过渡，**归入本态**） | 保留显示；点空白画布、点窗口/侧栏/工具条以外区域或 `Esc` 时 `closeUnpinned()` | 关闭 / 钉住 |
| `pinned` | 点 `📌`，`pinned=true`，清 `closeTimer`，`state` 转 `clicked` | 点别处不关；`aria-pressed=true`；再点取消回 `unpinned` | 显式取消 / 关闭按钮 |
| `minimized` | 头栏最小化控件（扩展） | 折叠为**仅头栏 38px**，保留位置、宽度、内容、表单状态与颜色；正文 `hidden`，引导线保留但端点连到头栏 | 再点展开回原生命周期态 |
| `resizable` | 右下角缩放手柄（扩展，能力标志） | 可与前四态叠加；`minimized` 时手柄隐藏；尺寸变更实时更新引导线 | 关闭手柄或窗口关闭 |

补充纪律：

1. 同 `(kind,id,segment)` 只保留一个窗；再次命中只激活置顶并重绘（`findWin()` / `openWindow()`）。
2. 多窗并存采用级联偏移 `18 × ((n-1) % 8)`，开窗位置 `at + (16,12)`，`openWindow` 时按父容器边界钳制（`positionWin()`，`covenant.html:522–537`）。
3. 切文档/切页签时 `closeAll()` 清掉全部瞬态（含钉住与内联编辑残留），防止「回来自动复现」。
4. 状态归属遵循 [D-236 / 0029 R20](0029-tool-registry.md)：悬浮窗是程序级基础设施，状态在 MainState，DOM 不自管权威副本。

## 4. 拖拽移动语义（硬要求）

Covenant 原文（`covenant.html:1187–1218`）：抓手 = 头栏（排除 `button`）；`pointerdown` 仅左键、`preventDefault + stopPropagation`（防画布平移）；记录 `sx,sy,l,t,moved`；`window` 级 `pointermove/pointerup`；**阈值 `|dx|+|dy| > 3`** 才置 `moved` 并移动；`draggingWin` 标志 + `pointerSuppressedUntil = now + 260ms` 封印释放瞬间的残余 hover/click。注意：Covenant **开窗时钳制、拖拽时不钳制**（注释明说允许拖出边界，靠缩放/平移找回）。

Chorus 决策（借用 + 一处有意差异）：

1. **抓手**：头栏除控件外区域；`.grip` 点阵作为视觉提示；`cursor:grab/grabbing`。按钮、输入框内按下不发起拖拽。
2. **指针捕获**：`pointerdown` 后 `setPointerCapture(pointerId)`，在 `pointerup / pointercancel / lostpointercapture` 统一释放（比 Covenant 的全局监听更稳，Electron 下指针移出窗口仍连续）。`stopPropagation` 保留，避免触发画布平移。
3. **点击 vs 拖拽阈值**：沿用 **3px 曼哈顿距离**。未达阈值即 `pointerup` ⇒ 视为「仅激活/置顶」，**不移动、不触发头栏点击动作**；达阈值后才首次写 `left/top`。每次拖拽结束设置 260ms 指针封印，覆盖释放瞬间落到别的对象上的 `pointerenter/click`。
4. **视口钳制（有意差异）**：Covenant 不钳制是因为画布可缩放平移找回；Chorus 详情窗无此恢复手势，拖出视口将不可达。故拖拽时**整窗必须留在视口内并留 8px 边距**：`left ∈ [8, W-viewW-8]`、`top ∈ [8, H-viewH-8]`；当窗大于视口时先把 `width/height` 压到 `视口-16` 再钳制。下界优先于上界（`max(8, min(...))`），保证抓手与缩放手柄始终可达。
5. **层级与跟随**：按下先 `activateWin()`（置顶 + DOM 移末）；每次 `move` 调 `updateGuides()` 让同色引导线跟随。
6. **键盘回退（if feasible）**：头栏 `tabindex="0"`；聚焦后 `Alt+←/↑/→/↓` 每次移动 16px，`Shift+Alt+方向` 每次 64px；到边界无动作（不回绕）；`aria-live="polite"` 播报「窗口已移动」。这是可访问性必需的等价路径，不是可选装饰。
7. **多窗不互锁**：拖拽任一窗不影响其他窗的位置、颜色与钉住态。

## 5. 缩放语义（Chorus 扩展，非 Covenant 借用）

Covenant `.cvn-win` 固定 360px、没有窗口缩放手柄，只有 `textarea{resize:vertical}` 与浏览器 `resize` 事件。因此本节为**新增设计**，不得声称 borrowed。

1. 仅 `resizable` 能力标志开启时，在右下角显示 12×12px 手柄：视觉沿用 `--line` 1px 边、白底、6px 圆角与两点斜线，颜色取该窗色 `accent`。
2. 指针捕获 + 3px 曼哈顿阈值 + 260ms 封印，与拖拽一致；缩放锚定**左上角不变**，宽高独立调整。
3. 约束：最小 **280×200px**；最大 `视口宽/高 - 16px`；缩放后重新执行 §4.4 钳制并 `updateGuides()`。
4. 键盘等价：手柄 `tabindex="0"`，`Alt+方向` 每次 16px、`Shift+Alt+方向` 每次 64px；`aria-live` 播报尺寸。
5. `minimized` 时隐藏手柄且禁止缩放；恢复后维持原尺寸。
6. 不做 maximize / 吸附 / 平铺 / 多窗自动避让（见非目标）。

## 6. 内容布局

沿用 `.insp-head + .insp-body` 骨架：

```
┌ 38px 头栏 ────────────────────────────────────┐
│ 抓手  钉住  ●色点  标题(省略)   核验 复制 关闭 │
└──────────────────────────────────────────────┘
│ 标题 h3 / meta（id · kind）                    │
│ KV 行：职责 / 技术 / 语义（可证字段）          │
│ 实现状态 chip（implemented/partial/...）       │
│ 证据列表（kind 标签 + 路径 + 复制）            │
│ 批注列表（严重度/类型 chip、标题、正文、AI 指令）│
│ 折叠式「新增批注」（默认收起）                  │
│ 回收桶（有删除项时才出现）                     │
└ 正文独立滚动 ─────────────────────────────────┘
```

字段纪律：只呈现来自现有可证记录（如 `CommandRecord` / `CommandResult` / 注册表条目）的字段；缺失显示「未记录」，**不生成模型思考链、工具调用过程或猜测的 session 内容**。`evidence` 路径需脱敏，不出现绝对本机路径。正文滚动条使用 `scrollbar-width:thin`，滚动不带动页面。

## 7. 无障碍与焦点

1. 窗口 `role="dialog"` + `aria-modal="false"` + `aria-labelledby` 指向头栏标题；非模态，不强制焦点陷阱。
2. **hover 打开不抢焦点**；点击打开时把焦点移入头栏抓手；关闭后焦点回到触发对象。
3. 对比度：正文用 `--muted #64748b`（白底约 4.8:1，AA 可用）；`#94a3b8` 只用于抓手点阵与分组标题等装饰，不承载正文信息。
4. 焦点环：2px `--accent` 实线 + 2px offset；按钮/抓手/手柄/表单控件均可见。
5. `aria-pressed`（钉住）、`aria-expanded`（折叠表单/整条边）、`aria-hidden="true"`（抓手点阵、`#insp-guides`）、`title` 提示沿用 Covenant。
6. `Esc` 关闭未钉住窗；钉住窗需显式关闭。拖拽/缩放键盘路径见 §4.6 / §5.4。
7. `prefers-reduced-motion` 下去掉 `transition`；`forced-colors` 下边框与焦点环仍可见。

## 8. 非目标

- 不实现；不改产品代码、CSS、测试、todo/decisions、任务状态、任何索引或既有证据。
- 不复制整段 CSS/JS，不修改 `tool/covenant/viewer/*`。
- 不以当前 T-0035 小窗为基线做局部调色/补阴影。
- 不新增写回、派单、连线或任何运行时副作用；详情窗只读。
- 不做多窗吸附/平铺/自动避让、窗口最大化、移动端专属手势、主题覆盖。
- 不定义跨进程重启的位置/尺寸持久化（D-236 Q22 仍开放）。
- 不关闭 D-239 / T-0036；L5 真实 GUI 与 L6 用户点检由 Lead 组织，Agent 不得替代。

## 9. 后果

**正**：视觉有可复查的唯一参考源（Covenant viewer），「样式不好」的返工有明确验收基准；拖拽/缩放/键盘路径让小窗真正可用；五态语义与 D-229/D-236 对齐。

**负**：拖拽钳制与 Covenant 原文不同，需在 L6 向用户说明并确认；`minimized/resizable` 为新增设计，需额外评审与测试；多窗 z-index 带需与 Chorus 其他浮层协调。

## 10. 验收清单（供后续 L5 / L6 逐项点检）

**来源与视觉保真**

- [ ] 头栏 38px、360px 默认宽、10px 圆角、2px 逐窗色边框、`0 14px 36px rgba(15,23,42,.2)` 阴影与 Covenant 原文一致；浅色渐染头栏、左侧 4px 色条、9px 色点齐备。
- [ ] 8 色调色板、同色边框/头栏/引导线/锚点高亮、`1.5px/5 4` 虚线引导线可肉眼辨认。
- [ ] 控件尺度与态样（尤其钉住 `rotate(-30deg)` + `aria-pressed`）与 Covenant 一致；无深色标题条、无 New York 式补丁残留。

**拖拽**

- [ ] 头栏可拖、控件内按下不拖；`grab/grabbing` 光标正确。
- [ ] 3px 阈值：轻点头栏只置顶不移动；拖后 260ms 内不会误触下方元素。
- [ ] 四方向拖动均钳制在视口内、8px 边距；抓手始终可达；引导线实时跟随；层级置顶。
- [ ] 键盘 `Alt+方向` / `Shift+Alt+方向` 可等价移动并有 `aria-live` 播报。

**状态与缩放**

- [ ] hover 120ms 关闭、移入窗体取消关闭；点击保留；钉住后点空白不关；`Esc` 只关未钉住。
- [ ] minimize 仅剩 38px 头栏且可恢复原内容与位置；resizable 手柄最小 280×200、左上锚定、缩放后仍钳制。
- [ ] 同目标不重复开窗；切页签/切文档清空全部窗。

**内容/无障碍**

- [ ] 只显示可证字段；缺失「未记录」；无模型思考链或伪造工具；证据路径无绝对本机路径。
- [ ] 正文独立滚动、头栏固定；焦点环可见；hover 不抢焦点；对比度达标。

**门禁纪律**

- [ ] 本文与证据只写两处路径；未改产品代码/CSS/测试/todo/状态/索引。
- [ ] L5 真实 DSH 会话逐步断言 + 截图/日志（mock ≠ 真实会话）；L6 用户点检由 Lead 组织；自报 PASS 不算验收；D-239 未关闭前 T-0035 L6 仍记为失败。

## 11. 开放问题

| # | 问题 | 本 ADR 建议 | 影响 |
|---|---|---|---|
| Q1 | 拖拽钳制改为「整窗留视口」是否符合用户预期（Covenant 原文不钳制）？ | 先按本文钳制，L6 直接向用户确认 | 决定拖拽实现边界 |
| Q2 | 位置/尺寸是否跨进程重启持久化？（D-236 Q22） | 本轮不做；仅进程内导航保持 | 决定状态存储与审批 |
| Q3 | 最小尺寸 280×200 是否合适？ | 先按此值，L6 复核 | 决定缩放下限 |
| Q4 | minimize 折叠到「仅头栏」还是「停驻色点/角标」？ | 先按仅头栏 | 决定折叠态视觉 |
| Q5 | 缩放手柄常显还是 hover/聚焦才显？ | 先按常显（`resizable` 开启时） | 决定视觉密度 |
| Q6 | Chorus 详情窗是否保留 Covenant 的核验/复制控件，连线控件是否永久去掉？ | 保留核验/复制；连线属写操作，去掉 | 决定头栏控件集合 |
| Q7 | 悬浮窗 z-index 带与 Chorus 现有浮层（下拉、toast、模态）如何统一？ | 约定 15/20+/50 三段，集成时核对冲突 | 决定层叠回归测试 |

## 12. 决策留痕

```
Decision: D-239 悬浮小窗以 tool/covenant/viewer/covenant.html 的现有前端样式语言作为唯一视觉基线重做（窗口外壳/头栏/边框/阴影/排版/控件/同色引导线/z-order 逐项借用），并把拖拽移动升为硬要求；保留 hover/unpinned/pinned/minimized/resizable 五态，其中 minimized/resizable 诚实标为 Chorus 扩展。本轮只产出 ADR 与证据，不实现。
Why: 用户明确否决 T-0035 L6 的当前样式并要求参考 Covenant、可拖拽；按不变量 L13 必须革命式替换而非补丁式调色，按 L10 在提交内留 Decision/Why，按验收阶梯 L5/L6 不由 Agent 代替用户点检。
```

## 13. 更正（append-only）：design-lead 评审 N1 / N2 / N3 / N5（T-0037，2026-11-27）

> **状态**：现行口径。**§1–§12 全文逐字保留为历史原文，未删改**；本节只以显式 `SUPERSEDES` 覆盖下列四处冲突点，未列出的内容一律不变（承接本 ADR 既有的「历史保留 + 覆盖标记」体例）。
> **来源**：[`.chorus/reviews/REV-T-0036-design-lead.md`](../../.chorus/reviews/REV-T-0036-design-lead.md) 的 `non_blocking_notes` N1 / N2 / N3 / N5（verdict=approve、零 blocker；正文 §4 :76–80）；Lead 派发 T-0037（mode=mechanical）。评审意见本身不改本文，本节由 visual-designer 落地。
> **证据**：[`../../evidence/AGENT-UI-ANNOTATIONS-001/t0037-adr0030-precision-corrections.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/t0037-adr0030-precision-corrections.md)。本轮只写本 ADR 与该证据；未改产品代码/CSS/测试/todo/decisions/任务状态/任何索引/既有证据。N4（T-0036 自报 completed）与 N6（门禁/L5/L6）属 Lead 动作，不在本任务范围。

| 评审 note | 被覆盖的历史点 | 现行口径 | 详见 |
|---|---|---|---|
| N1 | §4 第 6 项「键盘回退（if feasible）」 | 键盘回退强制，限定语作废 | §13.1 |
| N2 | §6 回收桶行 / §7.5「整条边」从句 | 回收桶只读；「整条边」删除 | §13.2 |
| N3 | §关联 决策列表缺 D-237 | 补全 D-237 并指向 L13 依据 | §13.3 |
| N5 | §2.2 的 2px 边框未钉变体 | 2px 属 `.cvn-win`，非 `#inspector` | §13.4 |

### 13.1 C1（N1）— 键盘回退为强制要求（SUPERSEDES §4 第 6 项的 "(if feasible)"）

- **⚠ SUPERSEDES**：§4 第 6 项标题「键盘回退（if feasible）」中的 **"(if feasible)"** 限定语。该短语仅作历史留痕，**不再构成现行口径**，不得被实现者读作可选项。
- **现行（superseding sentence）**：**键盘回退是强制要求（mandatory），不是可选装饰，也不得因可行性理由省略。** 头栏 `tabindex="0"`、`Alt+←/↑/→/↓` 每次 16px、`Shift+Alt+方向` 每次 64px、到边界无动作（不回绕）、`aria-live="polite"` 播报「窗口已移动」，全部按 §4 第 6 项原文实现；缩放手柄的键盘等价（§5.4）同样强制。§10「拖拽」验收清单的键盘复选框保持为必检项。
- 依据：§4 原文已写明「这是可访问性必需的等价路径，不是可选装饰」，§10 已将其列为验收项；本节只消除限定语歧义，不改变设计内容。

### 13.2 C2（N2）— 回收桶只读化 + 删除「整条边」措辞（SUPERSEDES §6 / §7.5）

- **⚠ SUPERSEDES（a）**：§6 内容布局图「回收桶（有删除项时才出现）」中仅表示出现条件的原文。
- **现行（a）**：回收桶是**对已删除记录的只读展示区**，仅在存在已删除记录时出现；**不提供恢复、还原、撤销删除或任何写回动作**，与 §8「详情窗只读 / 不新增写回」一致。它不得被实现为可操作的删除/恢复控件，仍受 §6 字段纪律约束（只显示可证字段、缺失「未记录」、证据路径脱敏）。
- **⚠ SUPERSEDES（b）**：§7.5 的 `aria-expanded`（折叠表单/**整条边**）中的「整条边」从句。
- **现行（b）**：Chorus 无障碍口径中 `aria-expanded` 只用于**本布局内实际存在的折叠区块**（折叠式「新增批注」，以及只读回收桶区块若采用折叠呈现）。「整条边」是 Covenant 的边批注 UI 控件，§6 的 Chorus 内容布局**不含**该对象；该词从 Chorus a11y 措辞中删除，不得写入实现或验收。§2.6 中涉及「关系整边中点」的描述仅为 Covenant 来源事实的只读核对，不是 Chorus 内容对象。

### 13.3 C3（N3）— D-237 进入决策追溯（SUPERSEDES §关联 决策列表）

- **⚠ SUPERSEDES**：§关联（第 7 行）决策追溯列表 `D-215 / D-218 / D-220 / D-229 / D-236 / D-239` —— 该列表**遗漏 D-237**。
- **现行**：决策追溯补全为 **D-215 / D-218 / D-220 / D-229 / D-236 / D-237 / D-239**。其中 **D-237**（2026-11-27，用户原话「我们不做兼容，一律革命式」）是 §1 / §8 / §9 / §12 所引 **L13 革命式替换**的**用户裁决依据**；本 ADR 以 D-237 + L13 共同构成 D-239 视觉基线重做的决策基础，实现不得保留旧小窗的兼容 shim 或双语义。§1/§8/§9/§12 原文对 L13 的引用无需改写，其**依据现显式指向 D-237**，满足 L10 机器可核对。

### 13.4 C4（N5）— 2px 边框钉在 `.cvn-win`，不是 `#inspector`（SUPERSEDES §2.2 变体歧义）

- **⚠ SUPERSEDES**：§2.2「窗口外壳」中把 `border:2px solid var(--line)` 不作变体区分地借用的读法。§2.2 原文已引用 `covenant.html:123–126`（正确变体），本节补一句显式钉定，消除实现时混用两种变体的风险。
- **现行**：`2px` 边框值来自**多小窗类 `.cvn-win`**（`covenant.html:123`：`border:2px solid var(--line)`；`covenant.html:126`：`border-bottom-width:2px`）。**主检查器 `#inspector`（`covenant.html:38`）是 `border:1px solid var(--line)`，不是本文基线。** D-236 把悬浮窗定位为程序级多窗基础设施，故 Chorus 取 `.cvn-win` 变体；实现不得把 `#inspector` 的 1px 外边框或 1px 头栏下边框混入本文口径。§2.2 的「2px 实线边框」、§10 的「2px 逐窗色边框」验收项均指 `.cvn-win`。

## 14. 实现前置条件（append-only）：D-240 文件计划与统一 z-index 映射（T-0038，2026-11-27）

> **状态**：现行口径（z 相关措辞的最新覆盖层）。**§1–§13 全文逐字保留为历史原文，未删改**；§13 的 N1–N5 修正继续有效。本节只以显式 `SUPERSEDES` 覆盖 §2.6 / §2.7 / §11 Q7 中与 D-240 冲突的 z 值措辞与 Q7 状态，其余一律不变（承接 §13 的「历史保留 + 覆盖标记」体例）。
> **来源**：[`../../todo/decisions.md`](../../todo/decisions.md) D-240（Lead 拍板 2026-11-27）；[`.chorus/reviews/REV-T-0036-dev-reviewer.md`](../../.chorus/reviews/REV-T-0036-dev-reviewer.md) B1/B2/B3（verdict `request-changes`：按现状 NO-GO）；既有 [`../../evidence/AGENT-UI-ANNOTATIONS-001/popover-file-plan-zmap-d240.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/popover-file-plan-zmap-d240.md)。
> **证据**：[`../../evidence/AGENT-UI-ANNOTATIONS-001/t0038-adr0030-d240-preconditions.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/t0038-adr0030-d240-preconditions.md)。本轮只写本 ADR 与该证据；未改产品代码/CSS/测试/todo/decisions/任务状态/任何索引/既有证据。
> **定位**：D-240 是 D-239 的**实现前置**，不是实现批准。本节写入 ADR 只解除「文件落点未定 / z 值未定」两项派发阻塞；验收 L0–L6、L5 真实 GUI 与 L6 用户点检仍由 Lead 组织，D-239 关闭前 T-0035 L6 仍记失败。

### 14.1 文件计划（D-240 ①；落实 B1/B2）

- **新落点**：拖拽、缩放、引导线、键盘回退、逐窗配色与相应 markup/aria 等净新增职责，放进新建子文件夹 `src/desktop/renderer/shell/content/popover/`。该文件夹必须自带 **五段 README**（职责 / 边界 / 依赖 / 设计取舍 / 约束，验收 L12），新模块**每个 ≤300 行**（测试文件 ≤400 行）。
- **禁止直接扩写**：**不得在 `content/` 下新增直接 `.js`** —— 该目录当前**恰为 10/10**，命中 `scripts/src-layout-core.mjs` 的 G3 `DIRECT_HARD_LIMIT`（软 6 / 硬 10）；`ui/` 亦为 16/16 债务登记，同样不得塞入新模块。
- **旧宿主预算**：`agent-tools-ui.js` 243/300（余 57 行）、`shell.css` 1995/1995（余 0 行）均无法容纳 §3–§7 的净新增量（评审估算 JS ≈150–240 行、CSS ≈60–120 行），故拆出子文件夹是**唯一不破棘轮的落点**；`agent-tools-ui.js` 后续仍不得越过 300。
- **不登记债务**：本路径**不得**以「G3 债务重登记 / 豁免」替代拆分；无新 debt、无新 rebaseline，除非另有 Lead 决策并写入决策索引。

### 14.2 旧视觉基线删除与 CSS 棘轮（D-240 ②）

- **⚠ 革命式替换**：`shell.css:953–955` 现有 `.agent-tool-detail-portal` / `.agent-tool-detail` 规则（`z-index:42`、原生 `resize:both`、`var(--color-*)` 令牌、`--radius-md`、`--shadow-2`、1px 边框）必须**删除/替换为 §2 的 Covenant 基线**，不得保留兼容 shim、双语义或「旧 reader 还需要」的残留（D-237 + L13）。
- **行数棘轮**：实现提交后 `shell.css` 必须**净减或至少不增**（基线 1995 行；T-0031 已 ratify 1995）。新增的 Covenant 规则行数必须由同提交内删除的旧行数抵消；不得悄悄 re-baseline（REV-T-0017 N1 判例）。
- **无新 G3 debt**：见 §14.1 末项。
- **后续实现的连锁项（本轮不改）**：`tests/unit/t0031-agent-tools-ui.test.ts:238–240` 仍断言旧 `.agent-tool-detail` 的 `pointer-events:auto` / `resize:both` / `z-index:42` / `var(--color-bg-raised)`；派发实现时须同步改写这些断言，不得把测试留作旧视觉基线的权威。

### 14.3 统一 z-index 映射（D-240 ③；SUPERSEDES §2.6 / §2.7 / §11 Q7）

**canonical map（唯一权威，实现逐项照抄）：**

| 用途 | z-index | 现行锚点 / 说明 |
|---|---|---|
| tab-context-menu | **20** | `shell.css:1482` / `:1567` |
| history-menu | **40** | `shell.css:1134` |
| history-detail | **41** | `shell.css:1140` |
| tool-detail | **42** | `shell.css:954`（旧视觉基线；实现时由 popover 替代，不新增 42 的用途） |
| guides（拖拽/锚点对齐辅助线） | **49** | 高于普通浮层、低于 popover |
| popover（Covenant 风格小窗） | **50** | 新窗基值 |
| dragging popover | **60** | 拖拽中临时值，仍低于 file-toc / toast / tooltip |
| file-toc | **100** | `--z-popover:100`（`ui/tokens.css:82`）；`shell.css:1957` 的 `var(--z-popover, 40)` 回退值不是权威，实现不得依赖它 |
| toast | **300** | `--z-toast:300`（`ui/tokens.css:85`、`shell.css:1547`） |
| tooltip | **301** | `shell.css:1528`（`calc(var(--z-toast) + 1)`） |

- **⚠ SUPERSEDES（a）**：§2.7 的固定分层带「画布/图 < 提示条 5 < 引导线 15 < 悬浮窗 20+ < toast 50」。
- **现行（a）**：以本表为唯一权威；Covenant viewer 的 5 / 15 / 20+ / 50 仅作来源事实留痕，**不得作为 Chorus 实现值**。对应替换：引导线 15 → **49**，悬浮窗 20+ → **50**（拖拽 60），toast 50 → **300**。
- **⚠ SUPERSEDES（b）**：§2.7 的激活公式「把 DOM 节点移到父容器末尾并置 `z-index = 20 + (++zSeq % 1000)`」。
- **现行（b）**：无界公式作废（会撞进 40/41/42/49/100/300/301）。「DOM 移到父容器末尾」的置顶动作保留；若激活仍需 z 差异，只允许在小窗带内取值（`50 ≤ z < 60`，拖拽中的窗临时取 60），不得占用表中任一预留值。
- **⚠ SUPERSEDES（c）**：§2.6「`#insp-guides` … `z-index:15`」中的引导线值（与 (a) 同一冲突点）。
- **现行（c）**：Chorus 实现的引导线 z 固定为 **49**；§2.6 原文作为 Covenant 来源事实逐字保留。
- **⚠ SUPERSEDES（d）**：§11 Q7 行「约定 15/20+/50 三段，集成时核对冲突」及其待集成核对的开放状态。
- **现行（d）**：Q7 由 D-240 解析，见本表与 §14.4；「集成时核对冲突」作废，改为**实现前按本表逐项核对**，Q7 不再阻塞派发。
- **范围**：本表是 D-240 的完备映射；未列出的其他 z 值（如 `file-citation-button` 的 80）保持现状，本次不重排，变更须另立决策。

### 14.4 开放问题状态（D-240 后）

| # | 状态 | 口径 |
|---|---|---|
| Q1 | **默认，待 L6** | 整窗留视口 + 8px 钳制维持 ADR 默认；L6 向用户明示与 Covenant 不钳制的有意差异 |
| Q2 | **OPEN（未解决）** | 本轮不做跨进程持久化；D-236 Q22 仍开放。**不得写成已解决或已关闭** |
| Q3 | **默认，待 L6** | 最小 280×200 不变 |
| Q4 | **默认，待 L6** | minimize 折叠为仅头栏不变 |
| Q5 | **默认，待 L6** | 缩放手柄常显不变 |
| Q6 | **默认，待 L6** | 保留核验/复制、去掉连线控件不变 |
| Q7 | **RESOLVED by D-240** | 统一 z 映射见 §14.3；不再是 B3 阻塞项 |

> 即：**只有 Q7 被 D-240 解析**；Q1/Q3/Q4/Q5/Q6 仍是 ADR 默认值、等 L6 复核，Q2 保持 OPEN。

### 14.5 §14 验收清单（供派发前与实现后核对）

- [ ] `content/popover/` 已建、五段 README 齐备、每个模块 ≤300 行；`content/` 直接 `.js` 仍为 10、无新 G3 debt/rebaseline。
- [ ] 旧 `.agent-tool-detail` 视觉规则已删除/替换、无兼容 shim；`shell.css` 行数 ≤1995 且净减或持平；相关单测断言已同步（由实现任务完成）。
- [ ] z 值逐项等于 20/40/41/42/49/50/60/100/300/301；无 `20+(++zSeq%1000)`，无 5/15/20+/50 旧带残留；多窗激活不越带。
- [ ] Q7 记为 RESOLVED by D-240；Q2 仍 OPEN；Q1/Q3/Q4/Q5/Q6 默认态未被误标为已确认。
- [ ] 门禁：L0 typecheck、L1 test、`pnpm check`（G3）、L4 build 由 Lead 亲跑并贴输出；L5 真实会话 / L6 用户点检由 Lead 组织，Agent 不代替；D-239 未关闭前 T-0035 L6 仍失败。

### 14.6 决策留痕（L10）

```
Decision: D-240 作为 D-239 的实现前置条件写入 ADR-0030 §14——净新增职责落 src/desktop/renderer/shell/content/popover/（五段 README、模块 ≤300 行、不在 content/ 新增直接 .js，仍 10/10）；旧 .agent-tool-detail CSS 删除/替换，shell.css 净减或至少不增，不登记新 G3 debt；统一 z 映射为 tab-context-menu=20、history-menu=40、history-detail=41、tool-detail=42、guides=49、popover=50、dragging=60、file-toc=100、toast=300、tooltip=301。Q7 由 D-240 解析；Q2 保持 OPEN；Q1/Q3/Q4/Q5/Q6 维持 ADR 默认待 L6。§1–§13 逐字保留，仅对 §2.6 / §2.7 / §11 Q7 加显式 SUPERSEDES 标记。
Why: dev-reviewer B1/B2/B3 证明按现状直接实现必然违反 L12 行数棘轮与 G3 硬上限，且 Covenant 15/20+/50 z 带与 Chorus 实际浮层冲突；先把文件落点、行预算与 z 值固化为权威口径才能派发实现而不返工。按 D-237/L13 不做兼容 shim，按 L10 在提交内留 Decision/Why，按验收阶梯 L5/L6 不由 Agent 代替用户点检。
```

## 15. L6 二次否决后的重做（append-only）：Chorus 自适应视觉语言 + 去引导线 + 流畅拖拽（T-0042 / D-241，2026-11-27）

> **状态**：现行口径（视觉与拖拽的最新覆盖层）。**§1–§14 全文逐字保留为历史原文，未删改**；§13 / §14 的既有标记继续有效。本节只以显式 `SUPERSEDES` 覆盖下列冲突点，未列出的内容一律不变（承接本 ADR 既有的「历史保留 + 覆盖标记」体例）。
> **来源**：用户 L6 点检（D-241 原话：「没让你完全照抄 covenant 的样式，还有就是 covenant 的那个连线你不用搬过来，还有就是拖拽卡顿」）；[`../../todo/decisions.md`](../../todo/decisions.md) D-241（用户点检 2026-11-27）；既有否决留痕 [`../../evidence/AGENT-UI-ANNOTATIONS-001/popover-l6-rework-d241.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/popover-l6-rework-d241.md)。
> **证据**：[`../../evidence/AGENT-UI-ANNOTATIONS-001/t0042-adr0030-chorus-adapted-rework.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/t0042-adr0030-chorus-adapted-rework.md)（本轮只读核对与写入清单）。本轮只写本 ADR 与该证据；未改产品代码/CSS/测试/todo/decisions/任务状态/任何索引/既有证据。
> **定位**：本节是**设计修订**，不是实现批准，也不是 T-0040 / T-0041 的通过认定；D-239 未关闭前 T-0035 L6 仍记失败。验收 L0–L6、L5 真实会话与 L6 用户点检仍由 Lead 组织，Agent 不代替用户。

### 15.0 SUPERSEDES 索引（本节覆盖点）

| 标记 | 被覆盖的历史点 | 现行口径 | 详见 |
|---|---|---|---|
| S1 | §2.1–§2.5、§10「来源与视觉保真」、§13.4 中「逐项借用 / 实现逐项照抄 / 与 Covenant 原文一致」的读法 | Covenant 降为参考源，逐项照抄作废 | §15.1 |
| S2 | §2.6 引导线/锚点 overlay、§3 minimized 行「引导线保留」、§7.5 `#insp-guides` 措辞、§10 引导线三项断言 | 引导线视觉与计算整体删除 | §15.2 |
| S3 | §4 第 5 项「每次 move 调 `updateGuides()`」、§5 第 3 项「缩放后 … `updateGuides()`」 | move / resize 路径零 guide 更新 | §15.2 / §15.3 |
| S4 | §14.3 canonical map 的 `guides=49` 行、§14.5 中把 49 列为必检值 | guide=49 退役、不再使用；其余 z 值不变 | §15.2 / §15.4 |
| S5 | §4 中「每次 pointermove 同步 `place()`（clamp + 写 left/top/width/height/zIndex + `updateGuides()`）」的执行方式 | rAF 合帧 + 帧边界提交 | §15.3 |

**明确不覆盖（继续强制）**：§14.1 文件计划、§14.2 CSS 棘轮、§13.1 键盘强制、T-0041 三项修复、§4 第 2/3/4/6 项（指针捕获 / 3px 阈值 / 视口钳制 / 键盘回退）、§11 Q1–Q6 默认态与 Q2 OPEN。

### 15.1 Chorus 自适应视觉语言（SUPERSEDES S1）

- **⚠ SUPERSEDES**：§2.1–§2.5、§10「来源与视觉保真」、§13.4 中把 Covenant 的测量值/色值当作「逐项借用」「实现逐项照抄」「与 Covenant 原文一致」的读法。该读法仅作历史留痕，**不再是现行口径**；任何 L5 / L6 断言不得以「数值等于 Covenant」为通过条件。
- **现行**：Covenant viewer 是**参考源而非模板**。保留的是**语义级灵感**：
  1. 窗口外壳语义：一个可识别的浮层窗口，含固定头栏 + 可滚正文；头栏滚动时保持可达（stable hit target）；
  2. 可读头部：标题可读、超长省略、对比度达标、有明确拖拽抓手；不是深色标题条的复制；
  3. 稳定焦点：点击打开聚焦头栏、hover 不抢焦点、关闭归还焦点、焦点环可见（T-0041 已实现，见 §15.4）；
  4. 逐窗色彩身份：每窗一色，边框与头栏渐染同源（同色身份保留，§15.2 缩减掉 guide / 锚点成员）；
  5. 非模态、只读、键盘等价，以及 `prefers-reduced-motion` / `forced-colors` 兜底（§7 保留）。
- **不得逐项照搬（literal，须 Chorus 自定）**：Covenant 的 slate/blue 令牌（`#f8fafc` / `#0f172a` / `#64748b` / `#cbd5e1` / `#2563eb` / `#dc2626`）与 8 色板（`§2.2` 所列）；字体栈与 12 / 13 / 15px 字阶；`360px` 默认宽、`38px` 头栏、`10px` 圆角、`2px` 边框、`9px` 色点、`14×16` 抓手点阵、`18px` 级联、`280×200` 最小尺寸；`0 14px 36px rgba(15,23,42,.2)` 阴影与 `.16 → 62%` 头栏渐变停靠点；以及「与 Covenant 原文一致」的验收措辞。
- **Chorus-native 要求**：上述尺寸、颜色、阴影、字阶必须由 Chorus 现行 `ui/tokens.css` / `shell.css` 约定与本窗所在面板上下文推导；若需新令牌，走既有令牌 owner / Lead 流程，**不得从 `covenant.html` 复制**。数值偶然与 Covenant 相同，只能是独立选择的结果，不得作为「照抄正确」的证据。评审判据从「逐项相等」改为「一眼可辨为 Chorus 浮层，不是 Covenant iframe / 移植面板」。
- 保留的前置约束：§14.1 文件计划、§14.2 `shell.css` 行数棘轮（≤1995、净减或持平）、D-240「无新 G3 debt」不因本节放松。

### 15.2 引导线/连线整体删除（SUPERSEDES S2 / S3 / S4）

- **⚠ SUPERSEDES**：§2.6 的 `#insp-guides` SVG overlay、`guideGeometry()` 几何、`updateGuides()` 跟随与锚点连线；§3 minimized 行「引导线保留但端点连到头栏」；§5 第 3 项「缩放后重新执行钳制并 `updateGuides()`」；§7.5 对 `#insp-guides` 的 `aria-hidden` 措辞；§10 中「`1.5px/5 4` 虚线引导线可肉眼辨认」「同色边框/头栏/引导线/锚点高亮」「引导线实时跟随」三项断言；§14.3 的 `guides=49` 行与 §14.5 中把 49 列为必检值。**§2.6 原文保留为 Covenant 来源事实，不作为 Chorus 实现项。**
- **现行**：
  1. Chorus 详情窗**不绘制任何连接线 / 引导线 / 锚点 overlay**；窗口与画布对象之间没有视觉连线，也没有对应几何计算。
  2. markup 中**不得存在** `#insp-guides` / guide SVG 节点（现状 `markup.js:45–47` 的 `guidesMarkup()` 与 `controller.js:22` 的注入须由实现任务删除）；controller 中**不得存在** `updateGuides()` / `guideGeometry()` 的调用或残留；`pointermove` / `resize` / `place()` 路径零 guide 更新。
  3. **z=49 退役（retired / not used）**：§14.3 canonical map 中 `guides=49` 用途作废；实现不得占用 49，也不得留「预留给 guide」的常量或注释（`geometry.js:9` 的 `Z_INDEX.GUIDES:49` 由实现任务移除）。其余 z 值见 §15.4。
  4. 「边框 = 头栏 = 锚点 = 引导线同色」的识别链缩减为**边框 = 头栏同色**（T-0041 同色头栏渐变保留）；不再有锚点 / 引导线成员。
  5. §15.3 的拖拽路径因此不再有 SVG 属性写入与 `getBoundingClientRect()` 引导几何读取——这既是用户明确要求，也是卡顿源之一。

### 15.3 流畅拖拽策略（SUPERSEDES S5）

- **⚠ SUPERSEDES**：§4 中「每次 `move` 调 `place()`（同步 clamp + 写 left/top/width/height/zIndex + `updateGuides()`）」的每事件执行方式，以及 §10 拖拽清单中依赖该方式的措辞。§4 第 2/3/4/6 项（指针捕获 / 3px 阈值 / 视口钳制 / 键盘回退）**不被覆盖，继续强制**。
- **现行拖拽管线**：
  1. `pointerdown`（头栏除控件外）：保留 `preventDefault + stopPropagation`、`setPointerCapture(pointerId)`、记录 `sx,sy,origin,moved`；未达 **3px 曼哈顿阈值**不移动、不触发头栏动作；释放统一在 `pointerup / pointercancel / lostpointercapture`，继续 260ms 指针封印。
  2. `pointermove`：**只把最新指针坐标写入一次性槽位**（覆盖式，不排队、不累积），若当前无待执行帧则 `requestAnimationFrame` 调度一帧；回调内**不写 DOM、不改 state、不读布局、不做 guide 计算**。
  3. rAF 回调（帧边界）：用最新坐标经 `dragPosition()` + `clampPosition()` 求位置；**每帧至多一次**位置写入，使用 `transform: translate3d()` 或等价的直接 `left/top` 定位，写在一个稳定节点上；同一帧内提交 `state.left/top` 与 `state.dragging`。宽高 / zIndex 仅在 resize / 激活时写，**不进每帧路径**。
  4. 末帧一致性：`pointerup / pointercancel` 时若有未执行的 rAF，先同步 flush 最后一帧再释放捕获、清 `dragging`、置 260ms 封印、`aria-live` 播报「窗口已移动」，避免「松手位置 ≠ 显示位置」。
  5. 缩放同理套用 rAF 合帧 + 帧边界提交；钳制与 280×200 下限保留（该值仍待 L6 复核，非本轮改动）；`minimized` 时手柄隐藏。
  6. 键盘路径（`Alt+方向` 16px / `Shift+Alt+方向` 64px、到边界无动作、`aria-live` 播报）为强制等价路径，按 §13.1 保留；它可按事件即时提交，不强制走 rAF。
  7. 多窗不互锁、激活置顶（DOM 移末 + z 在 50–60 带内）保持不变。

### 15.4 保留项（明确不 SUPERSEDE）

- **D-240**：§14.1 文件计划（`content/popover/` 子文件夹、五段 README、模块 ≤300 行、`content/` 直接 `.js` 仍 10/10、无新 G3 debt）与 §14.2 CSS 棘轮（删/换旧 `.agent-tool-detail`、净减或持平 ≤1995）全部保留。
- **z map**：§14.3 canonical map 除 `guides=49` 退役外逐项保留——tab-context-menu=20、history-menu=40、history-detail=41、tool-detail=42（旧视觉基线，实现时由 popover 替代）、popover=50、dragging=60、file-toc=100、toast=300、tooltip=301。未列出的值（如 `file-citation-button` 的 80）保持现状。Q7 仍为 RESOLVED by D-240。
- **T-0041 修复**：焦点所有权（点击聚焦头栏 / hover 不抢焦点 / 关闭归还）、同色头栏渐变（由窗色派生、无硬编码蓝）、`.cvn-body` 内部滚动不误关——三项继续有效，**不因本节「不照抄 Covenant」而回退**；它们正是「稳定焦点 / 可读头部」灵感的 Chorus 落点。
- **状态模型**：§3 五态、§13.1 键盘强制、§13.2 回收桶只读、§13.3 D-237 追溯、§13.4 `.cvn-win` 变体来源事实保留为历史/来源口径；其中与 §15.1 / §15.2 冲突的部分按对应 SUPERSEDES 执行。

### 15.5 非目标（本轮与后续实现均适用）

- 本轮只写 ADR 与证据；不改产品代码/CSS/测试/todo/decisions/任务状态/dispatch-log/索引，不关闭 D-239 / T-0042，不认定 T-0040 / T-0041 为通过基线。
- 不做「Covenant 像素级复刻」，不把 `covenant.html` / `chorus.html` 的 CSS/JS 整段搬入 Chorus。
- 不保留任何引导线/连线的兼容开关、常量或「暂时隐藏」实现（L13：不留 shim、不双语义）。
- 不实现写回、派单、吸附/平铺/自动避让、最大化、跨进程位置/尺寸持久化（Q2 仍 OPEN）。
- 不用 mock / fake DOM 结果替代 L5 真实会话或 L6 用户点检；Agent 不代替用户判定「拖拽流畅」。

### 15.6 L5 / L6 验收清单（含性能验收）

**设计门禁（派发前）**

- [ ] 本文与证据只写两处路径；§1–§14 逐字保留；SUPERSEDES S1–S5 齐全；无产品代码/CSS/测试/todo/状态/索引改动。
- [ ] 实现派发单明确引用 §15.2（去 guide / 49 退役）与 §15.3（rAF 合帧），不得再引用 §2.6 / §4 的旧同步拖拽口径。

**L5（真实 DSH 会话，Lead 组织；mock ≠ 真实会话，自报不算验收）**

- [ ] markup 无 guide SVG；controller 无 `updateGuides()` / `guideGeometry()` 调用；z 值无 49（其余 20/40/41/42/50/60/100/300/301 不变）。
- [ ] 拖拽路径零 `getBoundingClientRect()` / `offset*` / `scroll*` 读取；DevTools Performance trace 中 pointermove 与 paint 之间无 Layout / Recalc Style 事件。
- [ ] `pointermove` 不触发 `render()` / `innerHTML` / 节点增删；每渲染帧至多一次位置写入；宽高 / zIndex 不进每帧路径。
- [ ] 性能门槛（参考环境由 Lead 在 L5 前固定并记录：设备 / OS / 浏览器版本 / 分辨率 / DPR / 帧率基线；不同口径不混比）：连续 2s、≥60 个 pointermove 的**真实会话脚本化拖拽**中，p95 帧间隔 ≤ 16.7ms（60Hz），>50ms long task = 0，可见连续丢帧 ≤ 2 帧，视觉位置与指针偏差 ≤ 1 帧；trace + 帧统计落盘证据，路径写入当轮报告。
- [ ] 功能不回退：3px 阈值、pointer capture 释放、四方向钳制 + 8px 边距、键盘 `Alt/Shift+Alt` 移动与 `aria-live` 播报、T-0041 焦点/头色/body 滚动修复全部通过。
- [ ] 门禁 L0 typecheck、L1 test、`pnpm check`（G3）、L4 build 由 Lead 亲跑并贴输出；本文为设计，不代替任何门禁。

**L6（用户点检，Agent 不得代替）**

- [ ] 用户确认「一眼是 Chorus 浮层，不是 Covenant 照抄」；确认画布上**没有连线 / 引导线**；确认**拖拽流畅、无卡顿**。
- [ ] 用户确认窗口外壳仍可读、头栏可抓、焦点与键盘行为符合预期；Q1 / Q3 / Q4 / Q5 / Q6 默认态由 L6 复核（本轮未改）；Q2 保持 OPEN。
- [ ] 否决/确认只写 `evidence/` 与 `todo/plan.md`；D-239 未关闭前 T-0035 L6 仍记失败。

### 15.7 开放问题（承接 §11 / §14.4）

| # | 状态 | 口径 |
|---|---|---|
| Q8 | OPEN | Chorus-native 令牌与几何的具体来源/取值由谁定稿？本轮只定「不得逐项照抄」，不造新数值；需 Lead / design-lead 确认令牌 owner 与落点。 |
| Q9 | OPEN（待 L5 前） | 性能门槛的参考环境（设备 / 浏览器 / DPR / 帧率基线）由 Lead 固定并写入预注册；无基线不得跨口径比较。 |
| Q10 | OPEN（待 L6） | 「拖拽流畅」含主观手感，L6 由用户判定；Agent 只提供 trace 与帧统计，不代替结论。 |
| Q1 / Q3 / Q4 / Q5 / Q6 | 默认，待 L6 | 维持 §14.4，本轮未改。 |
| Q2 | OPEN | 跨进程持久化仍不做（D-236 Q22）。 |
| Q7 | RESOLVED by D-240 | z map 保留，唯 `guides=49` 退役（§15.2）。 |

### 15.8 决策留痕（L10）

```
Decision: D-241 二次 L6 否决后修订 ADR-0030 §15——Covenant 降为参考源而非模板，Chorus 浮层必须形成自适应视觉语言：窗口外壳 / 可读头部 / 稳定焦点 / 逐窗同色身份作为灵感保留，Covenant 的逐项测量、色板、字阶、阴影与「与原文一致」验收措辞不得照搬；整体删除引导线 / 连线视觉与计算（无 guide SVG、无 updateGuides / guideGeometry、z=49 退役不用）；拖拽改为 pointermove 只记录最新坐标 + requestAnimationFrame 合帧、帧边界提交 state、每帧至多一次 transform / 直接定位写入，指针捕获 / 3px 阈值 / 视口钳制 / 键盘回退保留，T-0041 焦点 / 头色 / body 滚动修复保留，D-240 文件计划与 z map 除 guide=49 外保留。新增 §15.6 性能验收门槛交由 L5 真机核对。
Why: 用户 L6 明确否决照抄、连线和卡顿；T-0040 / T-0041 不作为通过基线，继续补丁式调色或保留 guide 会重复错误。按 D-237 / L13 做革命式替换、不留 shim；卡顿根因是 pointermove 同步 place + SVG guide 更新（含 getBoundingClientRect 强制布局），必须先删 guide 再合帧。按 D-240 保持文件落点与 z 权威，按 L10 在提交内留 Decision/Why，按验收阶梯 L5 / L6 不由 Agent 代替用户点检。

## 16. Q8 定稿：Chorus-native 浮层令牌与几何（append-only：T-0043 / D-242，2026-11-27）

> **状态**：Q8 的**设计提案**（visual-designer，T-0043 / D-242）；按 D-242 须经 **design-lead 评审**，必要时 **Lead 守 R1** 后方可进入实现；`dev-implementer` 不得自行发明新 token 或几何数值。本节**不是**实现批准、评审通过、验收 L0–L6 结果或任务/D-239 关闭。
> **来源**：[`../../todo/decisions.md`](../../todo/decisions.md) D-242（Q8 归属拍板）；[`../../evidence/AGENT-UI-ANNOTATIONS-001/popover-q8-q9-rulings-d242.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/popover-q8-q9-rulings-d242.md)；ADR §15.7 Q8（OPEN）；`.chorus/reviews/REV-T-0042-design-lead.md` N3（Q8 必须在实现前定稿）。
> **证据**：[`../../evidence/AGENT-UI-ANNOTATIONS-001/t0043-adr0030-q8-chorus-native-tokens.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/t0043-adr0030-q8-chorus-native-tokens.md)。本轮只写本 ADR 与该证据；未改产品代码 / CSS / 测试 / todo / decisions / 任务状态 / dispatch-log / 索引 / 既有证据。
> **令牌唯一来源**：本文 `ui/tokens.css` 指 `src/desktop/renderer/ui/tokens.css`（Chorus 设计令牌唯一来源）；`shell.css` 指 `src/desktop/renderer/shell/shell.css`。Covenant viewer 仅作语义参考，**不提供任何数值**。

### 16.0 SUPERSEDE 边界与开放问题状态

| 标记 | 被覆盖点 | 现行口径 | 详见 |
|---|---|---|---|
| S6 | §15.1 不得照搬清单中的「`280×200` 最小尺寸」占位 | Q8 给出 Chorus 令牌推导的**具体**尺寸下限，不再是占位 | §16.3 |
| S7 | §15.3 第 5 项「钳制与 280×200 下限保留」中的下限数值 | 下限改为 §16.3 的 Chorus-native 值；钳制规则本身不变 | §16.3 / §16.5 |
| S8 | §15.7 Q8 行「OPEN，需 Lead / design-lead 确认令牌 owner 与落点」 | Q8 → **RESOLVED by T-0043**（design proposal，落地前 still pending design-lead / Lead R1） | §16.7 |

**明确不覆盖（继续强制）**：§15.2 去引导线 / 连线（无 guide SVG、无 `updateGuides()` / `guideGeometry()`、z=49 退役）；§15.3 rAF 合帧 + 帧边界提交 + 每帧至多一次位置写入；§14.1 文件计划（`content/popover/`、五段 README、模块 ≤300 行、无新 G3 debt）与 §14.2 CSS 棘轮；§14.3 z map 除 49 外逐项保留；§13.1 键盘强制；T-0041 三修复的**语义**；Q1 / Q3 / Q4 / Q5 / Q6 默认待 L6；Q2 OPEN；Q7 RESOLVED by D-240；Q9 / Q10 状态不变。

### 16.1 令牌来源优先级（Q8 的直接答案）

1. **既有 Chorus 设计令牌**：`src/desktop/renderer/ui/tokens.css` 的语义色、字号、间距、圆角、阴影、动效、焦点令牌——本节所有数值必须由它推导；
2. **既有 shell 浮层先例**：`shell.css` 的 history-menu / history-detail / file-toc 已用 `--color-bg-raised` + 1px `--color-border-strong` + `--shadow-2` 做浮层，新窗沿用同一视觉族，不另起体系；
3. **品牌规范**：`docs/design/brand/frontend-system.md` §3（不透明底、对比度、语义用色、禁渐变/发光、动效白名单）；
4. **Covenant viewer**：只保留「窗口外壳 / 可读头部 / 稳定焦点 / 逐窗同色身份」的语义灵感，**不取任何色值、字号、尺寸、阴影或停靠点**。

**新令牌判定**：本节**不新增全局设计令牌**。唯一新增的是组件内逐窗本地 CSS 自定义属性 `--popover-identity`，它的值只能取既有语义令牌（`--color-highlight` / `--color-success` / `--color-action`），不是新色板。若实现要把任何本地变量提升为 `ui/tokens.css` 全局令牌，或引入本节未列出的几何/颜色常量，**必须先获 Lead R1 批准**（D-242），不得由实现者自造。

### 16.2 令牌映射（角色 → 唯一来源）

| 角色 | Chorus 令牌（唯一来源） | 解析值 | 备注 |
|---|---|---|---|
| 窗口底 | `--color-bg-raised` | `#1b2e2a` | **不透明**，满足 D-208；不得用半透明 `--color-bg-panel` |
| 外边框 | `--color-border-strong` | `rgba(246,237,225,.22)` | 1px，非 2px |
| 内分隔线 | `--color-border` | `rgba(246,237,225,.1)` | 1px |
| 标题 | `--color-text-primary` + `--fs-h2` | `#f6ede1` / 15px / 600 | 语义令牌映射，非 Covenant 15px/650 |
| 正文 / KV 值 | `--color-text-primary` + `--fs-sm` | `#f6ede1` / 13px | ID / 路径用 `--font-mono` + `overflow-wrap:anywhere` |
| 次级 / 元信息 | `--color-text-secondary` + `--fs-xs` | `#8fa39d` / 12px | `--color-text-tertiary` 仅装饰，不承载正文 |
| 微标 / chip | `--fs-2xs` | 11px | 严重度仍用 `--color-danger` 等语义色 + 文字，不只靠颜色 |
| 悬浮 / 选中 | `--state-hover-bg` / `--state-selected-bg` / `--state-selected-fg` | — | 不引入新状态色 |
| 焦点环 | `--color-focus-ring` | `#f2a93b` | 2px 实线 + 2px offset，`:focus-visible`；**全局色，不随逐窗身份变色** |
| 阴影 | `--shadow-2` | `0 8px 24px rgba(0,0,0,.35)` | 只用该令牌；L6 若嫌弱须回报设计组，禁止就地改数值 |
| 圆角 | `--panel-radius`（=`--radius-xl`） / `--radius-md` / `--radius-pill` | 12px / 8px / 999px | 外壳 12px，内部卡片 8px，chip pill |
| 字体 | `--font-ui` / `--font-mono` | — | 行高沿用体系：正文 1.6、标题 1.35 |
| 间距 | `--space-1..12` | 2/4/6/8/10/12/14/16/18/22/28/32px | 见 §16.3 |
| 动效 | `--dur-fast` / `--dur-base` / `--ease-standard` | 120ms / 160ms / cubic-bezier(.2,.8,.2,1) | 见 §16.6 |
| 层级 | §14.3 canonical map | popover=50、dragging=60 | **不取** `--z-popover:100`（那是 file-toc） |

> 字号数值与 Covenant 个别重合（如 12/13/15px）纯属 Chorus 令牌表独立取值，**不得**作为「照抄正确」的证明；权威是令牌身份，不是像素相等。

### 16.3 几何定稿（Chorus-native，Covenant 参考但不照搬）

| 项 | 取值（令牌推导） | 计算值 | 与 Covenant 的区别 |
|---|---|---|---|
| 默认宽 | `calc(var(--space-12) * 10)` | **320px** | 非 360px |
| 宽度范围 | `calc(var(--space-12) * 9)` … `calc(var(--space-12) * 14)` | **288–448px** | 区间由 32px 节奏推导 |
| 宽度硬上限 | `min(448px, 100vw - 2 * var(--space-4))` | `min(448px, 100vw-16px)` | 保留 8px 边距钳制 |
| 头栏高 | `calc(var(--btn-height-md) + var(--space-4))` | **40px** | 非 38px；≥32px 命中区 |
| 头栏内边距 / 间隙 | `var(--space-4)` / `var(--space-2)` | 8px / 4px | 非 10px / 6px |
| 抓手 | `var(--space-3) × var(--space-8)`，三点 `--space-1` | 6×16px | 非 14×16 点阵；`aria-hidden` |
| 逐窗身份点 | `var(--space-4)` 圆点 | 8px | 非 9px |
| 最小化高 | `calc(40px + 2 * 1px)` | **42px**（仅头栏 + 上下 1px 边框） | 由头栏推导，非 38px+2px |
| 正文内边距 | `var(--space-6) var(--space-8) var(--space-8)` | 12 / 16 / 16px | 非 10/14/14 |
| 行距 / 段落距 | `var(--space-4)` / `var(--space-6)` | 8px / 12px | 取自间距令牌 |
| 外壳圆角 | `var(--panel-radius)` | **12px** | 非 10px；头栏上两角继承 |
| 边框 | `1px solid var(--color-border-strong)` | 1px + 1px 头栏分隔 | **非 2px** |
| 身份条 | 左侧内嵌 `var(--space-2)` | 4px，窗口 chrome | **不是**锚点/连线（§16.5） |
| 阴影 | `var(--shadow-2)` | `0 8px 24px rgba(0,0,0,.35)` | 非 `0 14px 36px rgba(15,23,42,.2)` |
| 缩放手柄 | `var(--space-5)` 方块 + `--radius-sm` | 10px / 6px | 非 12px |
| 缩放下限 | 宽 `288px` × 高 `calc(var(--space-12)*5)` | **288×160px**（SUPERSEDES S6/S7） | 非 280×200 |
| 缩放上限 | `min(448px,100vw-16px)` × `100vh-16px` | 视口留 8px 边距 | 与 §4.4 钳制一致 |
| 默认高度 | 内容驱动 + `max-height:100vh-16px` | 正文独立滚动 | 头栏固定不滚 |

### 16.4 逐窗色彩身份与「一眼可辨为 Chorus」

- **身份色源**：只用三个**既有语义令牌**做确定性轮换：`--color-highlight` → `--color-success` → `--color-action`，按稳定键（对象 kind/id）分配、同会话内稳定；`--color-danger` **保留**给错误/阻塞语义，不当作中性身份色；不使用 Covenant 的 8 个十六进制色。
- **本地变量**：`--popover-identity` 仅持上述三令牌之一；边框、身份点、头栏染色、缩放手柄从它派生（§15.4 的「头栏由窗色派生、无硬编码蓝」语义保留）。焦点环始终 `--color-focus-ring`，不随身份色变化。
- **头栏表现形式（需 design-lead 签核）**：优先采用**纯色浅染** `color-mix(in srgb, var(--popover-identity) 12%, var(--color-bg-raised))`，以符合品牌规范 §3.1⑤「禁渐变/发光」，也彻底避开 Covenant 的 `.16 → 62%` 停靠点；若 design-lead 决定保留 T-0041 既有同色渐变，则停靠点须按本节令牌重新推导，不得回退到 Covenant 数值或硬编码蓝。此项作为 **Q11** 单列（§16.7），签核前不得据此改代码。
- **为何仍像窗口**：不透明 `--color-bg-raised` 实底 + 1px `--color-border-strong` 闭合轮廓 + `--shadow-2` 抬升 + 固定可抓头栏 + 独立滚动正文 + 50/60 层级与置顶动作——这些是「窗口」的结构信号；而配色、圆角、阴影、字号、间距、动效全部来自 Chorus 令牌，因此读起来是 Chorus 的浮层，不是浅色 slate/blue 的嵌入面板或 Covenant iframe。

### 16.5 与 D-241 的兼容（不得回退）

- **无引导线**：本节全部令牌与几何都只作用于窗口自身；**不绘制**任何连接线/引导线/锚点 overlay，不设 `#insp-guides`、不引入 guide 几何或 `z=49`，不留兼容开关。§16.3 的身份条是窗框装饰，不与画布对象建立任何视觉或计算连接。
- **流畅拖拽不变**：§15.3 的 rAF 合帧、一次性坐标槽、帧边界提交、每帧至多一次 `transform`/直接定位写入、零每帧 DOM/布局读取、宽高/zIndex 不进每帧路径，全部继续强制；§16.6 的动效只用于开/关与 hover/焦点，**禁止**给拖拽位置加 CSS `transition`（会与 rAF 竞争并制造拖影/迟滞）。
- **几何只做静态约束**：`min/max/clamp/40px/42px` 都是帧边界计算所需的常量，实现不得因此在 `pointermove` 中读 `getBoundingClientRect()` / `offset*` / `scroll*`（§15.6 L5 负向检查）。

### 16.6 动效与验收清单

**动效**：开窗 `opacity 0→1` + `translateY(var(--space-1))→0`，`--dur-base`（160ms）；关窗反相 `--dur-fast`（120ms）；缓动 `--ease-standard`。hover 预览关闭延时 `--dur-fast`（120ms，与 §3 一致）。仅动 `opacity`/`transform`，不做 height/宽度动画。`prefers-reduced-motion: reduce` 下全部降为 0ms。拖拽/缩放位置**无** CSS 过渡。

**design-lead 评审（R1 若 Lead 介入）**

- [ ] Q8 已解析：§16.2/§16.3 每个值可追溯到 `ui/tokens.css` / `shell.css` / 品牌 §3；无 Covenant 色板、360/38/10/2px、阴影值、字阶、`280×200` 残留。
- [ ] `--popover-identity` 仅为本地变量、值域限于三个既有语义令牌；无新全局令牌；任何新增常量已获 Lead R1 批准。
- [ ] `--color-danger` 只用于严重度；身份轮换确定性；正文/次要在实底上对比度 ≥4.5:1；状态不只靠颜色。
- [ ] 头栏表现形式（Q11）已签核：纯色浅染或经令牌重推导的渐变；无硬编码蓝、无 Covenant `.16/62%` 停靠点。
- [ ] §15.2 去 guide 与 §15.3 rAF 拖拽未被本节改写；z=49 仍退役；§1–§15 逐字保留、只写两处路径、提交带 `Decision:` / `Why:`。

**验收 L5（Lead 组织；mock ≠ 真实会话，自报不算）**

- [ ] 计算样式逐项命中 §16.3：默认 320px、范围 288–448px、头栏 40px、最小化 42px、外壳圆角 12px、1px 边框、`--shadow-2`、不透明底、缩放下限 288×160。
- [ ] 焦点环为 `--color-focus-ring` 2px + 2px offset；`--font-mono` 用于 ID/路径；正文独立滚动、头栏固定。
- [ ] §15.6 性能契约仍成立：无 guide SVG / `z=49`，pointermove 不读布局、不重渲染、每帧至多一次写入，p95 帧间隔 ≤16.7ms（参考环境由 Lead 预注册，Q9）。
- [ ] 门禁 L0 typecheck、L1 test、`pnpm check`（G3）、L4 build 由 Lead 亲跑并贴输出；本节为设计，不代替任何门禁。

**验收 L6（用户点检，Agent 不得代替）**

- [ ] 用户确认「一眼是 Chorus 浮层」、正文可读、头栏可抓、拖拽流畅无卡顿、画布上无连线/引导线。
- [ ] Q1 / Q3 / Q4 / Q5 / Q6 默认态由 L6 复核（本轮未改）；Q2 保持 OPEN；Q10 拖拽手感仍由用户判定。
- [ ] 否决/确认只写 `evidence/` 与 `todo/plan.md`；D-239 未关闭前 T-0035 L6 仍记失败。

### 16.7 开放问题状态（承接 §14.4 / §15.7）

| # | 状态 | 口径 |
|---|---|---|
| Q8 | **RESOLVED by T-0043** | Chorus-native 令牌与几何见 §16.2/§16.3；属 design proposal，实现前须 design-lead 评审、必要时 Lead 守 R1；dev-implementer 不得自造数值 |
| Q9 | OPEN（待 L5 前） | 性能参考环境与帧基线由 Lead 固定并预注册（D-242），无基线不跨环境比较 |
| Q10 | OPEN（待 L6） | 拖拽主观手感由用户判定；Agent 只提供 trace / 帧统计 |
| Q11 | **NEW / OPEN** | 头栏身份表现形式：纯色浅染（合品牌 §3.1⑤）vs 保留 T-0041 同色渐变（§15.4）——design-lead 签核；两案都不得用 Covenant 数值/硬编码蓝 |
| Q1 / Q3 / Q4 / Q5 / Q6 | 默认，待 L6 | 维持 §14.4；Q3 的 280×200 仅为历史占位，现行下限见 §16.3 |
| Q2 | OPEN | 跨进程位置/尺寸持久化仍不做（D-236 Q22） |
| Q7 | RESOLVED by D-240 | z map 保留，唯 `guides=49` 退役 |

### 16.8 决策留痕（L10）

```
Decision: D-242 归属下由 visual-designer 在 ADR-0030 §16 定稿 Q8——Chorus-native 浮层令牌与几何全部取自 src/desktop/renderer/ui/tokens.css / shell.css 既有令牌与品牌 §3：不透明 --color-bg-raised 底、1px --color-border-strong 边框、--panel-radius 12px、--shadow-2、--color-focus-ring 2px+2px、320px 默认宽（288–448px 范围）、40px 头栏（最小化 42px）、12/16/16px 正文内边距、288×160px 缩放下限、120/160ms 开关动效；逐窗身份由 --color-highlight/--color-success/--color-action 三令牌轮换的本地 --popover-identity 派生，danger 保留给严重度，不新增全局令牌（若需新增必须 Lead R1）。Covenant 仅参考，不取其色板/360/38/10/2/阴影/字阶/280×200。SUPERSEDE S6/S7/S8：§15.1/§15.3 的 280×200 占位由具体值替代、Q8 由 RESOLVED 替代 OPEN。§15.2 去引导线与 §15.3 rAF 流畅拖拽不变，z=49 仍退役。§1–§15 逐字保留。
Why: 用户已两次 L6 否决照抄与卡顿，§15.1 只给「不得照抄」而未给数值，实现者若自造数值会变成第二次乱调；D-242 把 Q8 交给设计角色提案、design-lead 评审、Lead 守 R1，故本节只定稿令牌/几何并显式标注签核前置，不实现、不代替验收。按 D-237/L13 不做兼容 shim，按 L10 在提交内留 Decision/Why，按验收阶梯 L5/L6 不由 Agent 代替用户点检。
```
```

## 17. 核验控件删除的 ADR 同步（append-only）：D-245 / T-0046，2026-11-27

> **状态**：现行口径（头栏控件集合的最新覆盖层）。**§1–§16 全文逐字保留为历史原文，未删改、无行内改写**；§13 N1–N5、§14 D-240、§15 D-241、§16 D-242 的既有标记继续有效。本节只以显式 `SUPERSEDES` 覆盖下列与「头栏保留核验按钮」冲突的历史点，未列出的内容一律不变（承接本 ADR 既有的「历史保留 + 覆盖标记」体例）。
> **来源**：[`../../todo/decisions.md`](../../todo/decisions.md) D-245（用户拍板 2026-11-27，原话「这玩意干嘛用的」）；[`../../evidence/AGENT-UI-ANNOTATIONS-001/verify-control-removal-d245.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/verify-control-removal-d245.md)（用户否定与「剩余同步任务」）；[`../../evidence/AGENT-UI-ANNOTATIONS-001/t0045-popover-hover-persistence.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/t0045-popover-hover-persistence.md) §2（T-0045 shipped fact，实现提交 `64c91eb2b2c0a613d01528e5b4ccc5e31d0b29a3`）；Lead 派发 T-0046（mode=mechanical）。
> **证据**：[`../../evidence/AGENT-UI-ANNOTATIONS-001/t0046-adr0030-verify-control-supersede.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/t0046-adr0030-verify-control-supersede.md)。本轮只写本 ADR 与该证据；未改产品代码 / CSS / 测试 / todo / decisions / 任务状态 / dispatch-log / 索引 / 既有证据。
> **定位**：本节是**文档口径同步**，不是实现批准，不是 T-0045 / T-0046 关闭，不是评审通过或验收 L0–L6 结果。D-239 未关闭前 T-0035 L6 仍记失败；L5 真实会话与 L6 用户点检仍由 Lead / 用户执行，Agent 不代替。

### 17.0 坐标更正与 shipped fact

- **坐标更正（只记录，不改历史原文）**：D-245 与 `verify-control-removal-d245.md` 称核验控件记在「§2.2」，但 `.verify-top-btn` 的实际历史位置是 **§2.4 控件表「复制 / 核验」行（第 58 行）**；§2.2「窗口外壳」不含该控件名。本节按**实际坐标**覆盖 §2.4 该行，D-245 的原始措辞保留为历史留痕，不回写历史段落。
- **shipped fact（T-0045 后，只读核对）**：核验 / `verify` 控件已从 `markup.js` 节点、`controller.js` action 分支、`state.js` 的 `verified` 标志与 reducer 分支、`shell.css` 的 `.cvn-btn.is-on`、相关单测与证据现行措辞中**整项删除**；`src/desktop/renderer/shell/content/popover/` 全目录无 `verify` / `核验` 残留，`tests/unit/t0045-popover-hover-persistence.test.ts:291–300` 仅存**负向断言**（`not.toMatch(/verify|核验|verified/)` 与无-op reducer），无任何保留声明。
- **禁止重命名 / 迁移**：`核验` 不得改名（含「验证」「校验」「确认」等同义替代），不得迁移到正文、折叠区或其他入口，不得以隐藏 / shim / 双语义形式保留（D-237 / L13）。本节只记录删除，不设计替代控件。

### 17.1 SUPERSEDE 索引（本节覆盖点）

| 标记 | 被覆盖的历史点（坐标） | 现行口径 | 详见 |
|---|---|---|---|
| S9 | §2.4 控件表「复制 / 核验」行（第 58 行）：`.verify-top-btn`、核验 `on` 绿底 `#16a34a`、「原样借用；只读语义不变」（D-245 所称「§2.2」） | 核验整项删除；该行仅保留「复制」控件；不得改名或迁移 | §17.2 |
| S10 | §6 头栏草图（第 132 行）中的「核验」 | 草图头栏控件集合改为「抓手 / 钉住 / ●色点 / 标题(省略) / 复制 / 关闭」，无核验 | §17.2 |
| S11 | §11 Q6（第 212 行）「保留核验/复制；连线属写操作，去掉」 | 复制保留；核验删除；连线仍属写操作、永久去掉；Q6 由开放问题改为 RESOLVED by D-245 / T-0045 | §17.3 |
| S12 | §14.4 Q6 行（第 315 行）「保留核验/复制、去掉连线控件不变」及其后摘要「只有 Q7 被 D-240 解析；Q1/Q3/Q4/Q5/Q6 仍是 ADR 默认值」 | Q6 已由 D-245 解析、不再是「默认待 L6」；Q1/Q3/Q4/Q5 仍默认待 L6，Q2 仍 OPEN，Q7 仍 RESOLVED by D-240 | §17.3 |
| S13 | §15.6 L6 清单与 §15.7 开放问题表中 Q6「默认，待 L6 / 维持 §14.4」 | Q6 改为 RESOLVED by D-245 / T-0045；§15 其余覆盖与保留项不变 | §17.3 |
| S14 | §16.6 L6 清单与 §16.7 开放问题表中 Q6「默认，待 L6 / 维持 §14.4」 | 同上；§16 令牌 / 几何与 Q8/Q9/Q10/Q11 状态不变 | §17.3 |

**明确不覆盖（继续强制）**：§14.1 文件计划、§14.2 CSS 棘轮与行数、§14.3 z map（`guides=49` 退役见 §15.2）、§13.1 键盘强制、§13.2 回收桶只读、§13.3 D-237 追溯、§13.4 `.cvn-win` 来源事实、§15.1 Chorus 自适应视觉语言、§15.2 去引导线、§15.3 rAF 合帧拖拽、§15.4 保留项、§16 全部令牌 / 几何 / 身份色 / Q11、T-0041 三修复语义；Q1/Q3/Q4/Q5 默认态、Q2 OPEN、Q7 RESOLVED by D-240 均不变；**复制按钮与关闭 / 钉住 / 最小化 / 抓手继续保留**，本轮只删核验一项。

### 17.2 控件集合与头栏草图（SUPERSEDES S9 / S10）

- **⚠ SUPERSEDES（S9）**：§2.4 控件表「复制 / 核验」行中对 `.verify-top-btn` 的「原样借用；只读语义不变」读法，以及核验 `on` 绿底 `#16a34a` 的态样描述。该行仅作历史留痕，**不再是现行口径**。
- **现行（S9）**：头栏**只有复制控件**从该行借用到 Chorus；核验按钮**不存在于 markup / action / state / CSS / tests / 证据现行措辞**，不得重命名、迁移或以任何兼容形态恢复。`.copy-btn` 的视觉与只读语义按该行复制部分保留。
- **⚠ SUPERSEDES（S10）**：§6 头栏草图第 132 行 `│ 抓手  钉住  ●色点  标题(省略)   核验 复制 关闭 │` 中的「核验」一项。
- **现行（S10）**：头栏草图现行控件顺序为 `抓手 → 钉住 → ●色点 → 标题(省略) → 复制 → 关闭`。本轮**只删核验**，**不重排其余控件、不新增字形或按钮、不改最小化控件的独立设计**（最小化按钮的视觉重设计属 D-246 美术任务，不在本 ADR 本轮范围）。

### 17.3 Q6 状态收敛（SUPERSEDES S11 / S12 / S13 / S14）

- **⚠ SUPERSEDES（S11–S14）**：§11 Q6 的「保留核验/复制」建议、§14.4 Q6 的「保留核验/复制、去掉连线控件不变」及其摘要中「Q1/Q3/Q4/Q5/Q6 仍是 ADR 默认值、只有 Q7 被 D-240 解析」对 Q6 的归类、§15.6 / §15.7 与 §16.6 / §16.7 中 Q6「默认，待 L6 / 维持 §14.4」的状态标记。
- **现行（Q6）**：**RESOLVED by D-245 / T-0045**——复制控件保留；核验控件删除（不改名）；连线控件属写操作，永久去掉。Q6 不再是开放问题，也不再等待 L6 复核其控件集合；L6 仅确认现行集合「复制 / 关闭 / 钉住 / 最小化 / 抓手」可见可用，不再核对核验。
- **不受影响**：Q1 / Q3 / Q4 / Q5 仍为默认待 L6；Q2 仍 OPEN；Q7 仍 RESOLVED by D-240；Q8 RESOLVED by T-0043（design proposal）；Q9 / Q10 / Q11 状态不变。

### 17.4 决策留痕（L10）

```
Decision: D-245 用户拍板删除悬浮窗核验/verify 按钮，T-0045 已把它从 markup 节点、controller action、state.verified/reducer、shell.css .cvn-btn.is-on、单测与证据现行措辞整项删除（不改名、不迁移、不留 shim）。本轮由 visual-designer 在 ADR-0030 追加 §17 做文档口径同步：§1–§16 逐字保留，仅以 SUPERSEDE S9/S10/S11/S12/S13/S14 覆盖 §2.4 控件表「复制 / 核验」行（D-245 所称「§2.2」的实际坐标）、§6 头栏草图的「核验」、§11 Q6、§14.4 Q6 及摘要、§15.6/§15.7 与 §16.6/§16.7 的 Q6 默认态；Q6 收敛为 RESOLVED by D-245 / T-0045（复制保留、核验删除、连线仍去掉），其余问题状态、§13–§16 全部覆盖与保留项、去 guide / rAF 拖拽 / Chorus-native 令牌几何 / T-0041 三修复均不变。
Why: 核验按钮只是本地 aria-pressed 视觉 toggle、不具真实验证语义，用户明确否定并要求删除；shipped UI 已删而 ADR 仍写「保留核验/复制」，后续实现与评审会按错误口径误判，故必须在 ADR 内以显式 SUPERSEDE 收敛，不能只靠 dispatch-log / task acceptance 留痕。按 D-237/L13 不留兼容 shim、不双语义，不重命名、不迁移；按 L10 在提交内留 Decision/Why；本轮只写 ADR 与本证据两处，按验收阶梯 L5 真实会话与 L6 用户点检不由 Agent 代替，D-239 未关闭前 T-0035 L6 仍记失败。
```

## 18. 悬浮窗按钮组美术设计（append-only）：D-246 / T-0047，2026-11-27

> **状态**：现行口径（头栏与手柄控件**视觉**的最新覆盖层）。**§1–§17 全文逐字保留为历史原文，未删改、无行内改写**；§13 N1–N5、§14 D-240、§15 D-241、§16 D-242、§17 D-245 的既有标记继续有效。本节只以显式 `SUPERSEDES` 覆盖「字符/emoji 临时控件」的历史描述，未列出的内容一律不变（承接本 ADR 既有的「历史保留 + 覆盖标记」体例）。
> **来源**：用户 D-246 原话「**不要用字符替代，我们有美工团队，做好这几个按钮**」（[`../../todo/decisions.md`](../../todo/decisions.md) D-246，2026-11-27 用户拍板）；既有留痕 [`../../evidence/AGENT-UI-ANNOTATIONS-001/popover-buttons-art-team-d246.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/popover-buttons-art-team-d246.md)；Lead 派发 T-0047（D-246 独立美术线，见 `evidence(ui): approve T-0054 and dispatch button art design` 提交）。
> **证据**：[`../../evidence/AGENT-UI-ANNOTATIONS-001/t0047-popover-button-art.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/t0047-popover-button-art.md)；矢量源与评审板在 `artifacts/brand/ui/popover-controls/`（gitignore 工作区，不随仓库分发）。本轮只写本 ADR、该证据与 `artifacts/brand/` 下新文件；未改产品代码 / CSS / 测试 / todo / decisions / 任务状态 / dispatch-log / 索引 / 既有证据。
> **定位**：**设计交付，不是实现批准、不是评审通过、不是验收 L0–L6 结果**。按 D-246 须经 design-lead 评审（必要时 Lead 守 R1）后才可派实现；dev-implementer 不得自造图标或回退字符。D-239 未关闭前 T-0035 L6 仍记失败；L5 真实会话与 L6 用户点检仍由 Lead / 用户执行。

### 18.0 SUPERSEDE 索引（本节覆盖点）

| 标记 | 被覆盖的历史点 | 现行口径 | 详见 |
|---|---|---|---|
| S15 | §2.4 控件表把 `📌` / `×` / 点阵抓手 / 「两点斜线」缩放手柄当作控件视觉的读法 | 全部改为**矢量符号**；字符/emoji 仅作历史留痕，不得实现 | §18.3 |
| S16 | §6 头栏草图第 132 行控件排布中的字形 | **顺序不变**（抓手→钉住→●色点→标题→复制→关闭），符号改为矢量名；核验已由 §17 删除 | §18.3 |
| S17 | §16.3「抓手 6×16 三点 / 缩放手柄 10px 两点斜线」的视觉措辞 | 几何与色源不变，视觉换为 `popover-grip` / `popover-resize` 矢量 | §18.3 |
| S18 | §16.6 / §16.7 未设按钮美术评审门槛 | 新增 Q12（design-lead 签核，必要时 Lead R1）；其余令牌 / 几何 / 开放问题状态不变 | §18.9 |

**明确不覆盖（继续强制）**：§17 核验整项删除（不改名、不迁移、不留 shim）；§16 全部令牌映射、几何定稿、`--popover-identity` 三令牌轮换、Q8–Q11 状态；§15.2 去引导线 / 连线（无 guide SVG、无 `updateGuides()` / `guideGeometry()`、`z=49` 退役）；§15.3 rAF 合帧 + 帧边界提交 + 每帧至多一次位置写入；§14.1 文件计划、§14.2 CSS 棘轮、§14.3 z map（除 49 外）；§13.1 键盘强制；§13.2 回收桶只读；T-0041 三修复语义；§3 五态模型；**复制 / 关闭 / 钉住 / 最小化 / 抓手 / 缩放手柄继续保留**，本轮只改它们的视觉载体。

### 18.1 令牌来源与总原则

1. **唯一令牌源**：`src/desktop/renderer/ui/tokens.css`。本节所有颜色、尺寸、圆角、动效、焦点值必须由它推导；不得从 Covenant viewer 取任何色值 / 字号 / 尺寸 / 阴影。
2. **品牌约束**：`docs/design/brand/frontend-system.md` §3——正文对比度 ≥4.5:1；状态不得只靠颜色区分（必须同时有形状 / 文字 / ARIA）；禁渐变 / 3D / 发光；`:focus-visible` 为 `2px solid var(--color-focus-ring)` + `outline-offset:2px`，禁止无替代地 `outline:none`。
3. **一态一符号**：钉住/取消钉住、最小化/还原用**两个独立矢量符号**切换；**不做字符替换、不做 CSS `rotate()` 态变**（D-246 明确否定 patch 式 glyph 改动）。
4. **语义色只做状态**：控件色随交互态走 `--state-*` / `--color-danger`；**逐窗身份色 `--popover-identity` 只进缩放手柄与窗框**，不进按钮图标；焦点环恒为 `--color-focus-ring`，不随身份色变化。
5. **图标是装饰、按钮是语义**：每个 `<svg>` 带 `aria-hidden="true" focusable="false"`；可及名称、ARIA 状态与 `data-popover-action` 挂在**按钮元素**上，不挂在 SVG 上。

### 18.2 图标系统规范

- **主源**：24×24 viewBox，`fill="none"`，`stroke="currentColor"`，`stroke-width="1.5"`，`stroke-linecap="round"`，`stroke-linejoin="round"`，`aria-hidden="true"`，`focusable="false"`；路径坐标保留 2 位小数；透明背景；留白 ≥2px。
- **有意的例外**：`popover-grip` 为 6×16 viewBox、3 个 `r=1` 实心圆点（`fill="currentColor"`）；`popover-minimize` 主线 1.75、短线 1.25@opacity .55；`popover-close` 1.75；`popover-pin-on` 头部 / 卡箍 / 针尖为实心。其余一律 1.5 描边。
- **颜色入口**：所有图标内 `fill` / `stroke` 只能为 `none` 或 `currentColor`；**不得硬编码十六进制**（评审板 SVG 是暗底预览，不是运行时资产）。
- **禁用内容**：图标 SVG 内不得出现 `<text>` / `<image>` / `<filter>` / `<style>` / 渐变 / `href` / `url(` / `data:` / emoji / 文字字形。
- **尺寸档**：按钮内图标视觉 **16px**（24 网格主源的 16px 呈现）；抓手 6×16px；缩放手柄内图形 8px，手柄视觉 10px（`--space-5`）、命中区 24px。按品牌体系 16px 应独立光学绘制；本批提供 24 网格主源与评审板缩略，是否补 16px 独立光学文件列 **Q14**。
- **文件落点**：`artifacts/brand/ui/popover-controls/svg/popover-<name>.svg`；清单 `manifest.json`（`chorus-popover-controls/v1`）；评审板 `preview/popover-controls-sheet.svg`。dev 按 §18.3 内联到图标工厂，**不 fetch artifacts 路径**。

### 18.3 控件清单与精确矢量概念

> 核验 / `verify` 已在 §17 整项删除；连线属写操作从未借用。因此**核验删除后剩余的详情控件只有「复制」**（+ 窗口管理控件：抓手、钉住、最小化/还原、关闭、缩放手柄）。下表即当前完整集合。

| 控件 | 矢量名 | 视口 / 视觉 | ARIA 名称 | 状态 | 令牌 |
|---|---|---|---|---|---|
| 拖拽抓手 | `popover-grip` | 6×16 / 6×16 | 装饰，父头栏 `aria-label` | normal | `--color-text-tertiary`（仅装饰） |
| 钉住 | `popover-pin` | 24 / 16 | `钉住窗口` + `aria-pressed=false` | normal/hover/focus/pressed | `--color-text-secondary` |
| 取消钉住 | `popover-pin-on` | 24 / 16 | 同按钮名 + `aria-pressed=true` | pinned | `--state-selected-fg` |
| 最小化 | `popover-minimize` | 24 / 16 | `最小化窗口` + `aria-expanded=true` | normal/hover/focus/pressed | `--color-text-secondary` |
| 还原 | `popover-restore` | 24 / 16 | `还原窗口` + `aria-expanded=false` | minimized | `--color-text-secondary` |
| 关闭 | `popover-close` | 24 / 16 | `关闭窗口` | normal/hover/focus/pressed | 常态 secondary / hover `--color-danger` |
| 缩放手柄 | `popover-resize` | 24 / 8（手柄 10px） | `缩放手柄：按住拖动，Alt 加方向键调整尺寸` | normal/hover/focus/disabled | `--popover-identity` |
| 复制详情 | `popover-copy` | 24 / 16 | `复制详情` | normal/hover/focus/pressed | `--color-text-secondary` |

#### 18.3.1 抓手 `popover-grip`（S15）
- 源：`artifacts/brand/ui/popover-controls/svg/popover-grip.svg`；几何：`<svg viewBox="0 0 6 16" fill="currentColor"><circle cx="3" cy="3" r="1"/><circle cx="3" cy="8" r="1"/><circle cx="3" cy="13" r="1"/></svg>`。三点间距 5px，纵向居中于 16px。
- 语义：`aria-hidden="true"`，**不是 tab stop**；实际抓手是 `.cvn-head`（`role="toolbar"`、`tabindex="0"`、`aria-label="窗口抓手：按住拖动，Alt 加方向键移动"`、`title="按住拖动窗口"`），与 §4 指针捕获 / 3px 阈值 / 钳制 / 键盘回退完全一致。
- 视觉：色取 `--color-text-tertiary`（装饰，不承载信息）；`cursor:grab`，拖拽中 `grabbing`。**不是字符 `⋮`**。

#### 18.3.2 钉住 / 取消钉住 `popover-pin` / `popover-pin-on`（S15）
- 未钉源几何(`popover-pin.svg`)：`circle(cx=15.6, cy=8.4, r=2.6)` 描边圆头 + `path "M13.7 10.3 8.4 15.6"` 斜杆 + `path "m11.6 10.4 2 2"` 卡箍（垂直于杆，交于 12.6,11.4）。
- 已钉源几何(`popover-pin-on.svg`)：同几何，头部改为 `fill="currentColor" stroke="none"`、卡箍加粗至 1.9、针尖加 `r=1` 实心点。**符号整体替换**，不做 `transform: rotate(-30deg)`（那是 Covenant 的视觉度量，D-241 已禁照搬）。
- 可及：按钮 `aria-label="钉住窗口"`（**稳定名称**）+ `aria-pressed`（false/true）；`title` 在已钉时写「取消钉住」。状态同时由**形状（实心）+ ARIA + 选中底色**三路表达，不只靠颜色（品牌 §3.1③）。
- 令牌：已钉底 `--state-selected-bg`、图标 `--state-selected-fg`（`--color-highlight`）；`--color-danger` 不参与钉住态。

#### 18.3.3 最小化 / 还原 `popover-minimize` / `popover-restore`（S15）
- 最小化源几何：`path "M6.5 11.5h11"`（1.75 圆头主线）+ `path "M9.5 15.5h5"`（1.25、opacity .55 短折线，表达「折到头栏」）。**这是一个有结构的矢量图标，不是字符 `—`，也没有外框**（对应用户「这个外包框好丑」的批注）。
- 还原源几何：`path "M9.5 4.5h8a2 2 0 0 1 2 2v8"`（后层方仅画上边+右边）+ `rect(x=4.5,y=9,w=11,h=11,rx=2)`（前层方）→ 双层叠方，透明底即可读出层次。与最小化**互为独立符号**，不用 `▢` 字符。
- 可及：同一按钮按 `aria-expanded` 切换——展开时图标 `popover-minimize`、`aria-label="最小化窗口"`、`aria-expanded="true"`；最小化时图标 `popover-restore`、`aria-label="还原窗口"`、`aria-expanded="false"`。`title` 同步。
- 语义不变：`data-popover-action="minimize"` 保持（state/reducer 不改）；最小化仅剩头栏、位置 / 宽度 / 内容 / 表单状态保留，缩放手柄隐藏（§3 / §16.3）。

#### 18.3.4 关闭 `popover-close`（S15）
- 源几何：`path "M7 7 17 17"` + `path "M17 7 7 17"`，1.75 圆头交叉双线，端点留白 7px。干净、对称，是专业窗口关闭形；**不是字符 `×`**，无 emoji、无边框盒。
- 可及：`aria-label="关闭窗口"`、`title="关闭窗口"`；`data-popover-action="close"` 不变。
- 令牌：常态图标 `--color-text-secondary`；hover / focus 底 `color-mix(in srgb, var(--color-danger) 18%, transparent)`、图标 `--color-danger`（既有语义令牌，关闭=不可逆的离散动作）；pressed 底 `--state-active-bg`。**不新增令牌**（见 §18.7）。
- 纪律：只关闭本窗；钉住窗也可显式关闭；`Esc` 仅关未钉住窗（§7.6 不变）。

#### 18.3.5 缩放手柄 `popover-resize`（S17）
- 源几何：`path "M13.5 19.5 19.5 13.5"` + `path "m17.5 19.5 2-2"`，两条平行斜线（右下角抓握语义），1.5 圆头。
- 视觉：手柄本体 10×10px（`--space-5`，`--radius-sm`=6px），图形 8px 置中；`minimized` 或 `resizable=false` 时 `hidden`（§5 / §16.3）。
- 可及：`tabindex="0"`、`role="button"`、`aria-label="缩放手柄：按住拖动，Alt 加方向键调整尺寸"`、`title="拖动缩放"`——**沿用现行契约**，不擅自改 `role="slider"`（那属语义变更，需 Lead 决策）。
- 令牌：图标色 `--popover-identity`（三令牌轮换之一）；hover 底 `--state-hover-bg`；focus 环仍 `--color-focus-ring`（**不随身份色**）；disabled 走 `--state-disabled-opacity`。
- 交互不变：指针捕获 + 3px 阈值 + rAF 合帧 + 288×160px 下限（§16.3）+ 视口钳制 + 键盘 `Alt/Shift+Alt` 方向键。

#### 18.3.6 复制详情 `popover-copy`（核验删除后唯一保留的详情控件）
- 源几何：`rect(4.4,7.6,10.4,10.4,rx=2.2)` + `rect(9.2,4.4,10.4,10.4,rx=2.2)`——与已 approve 的 `artifacts/brand/ui/icons/copy.svg` **同几何**，只迁移不新造（避免同一概念两套形）。
- 可及：`aria-label="复制详情"`、`title="复制详情"`、`data-popover-action="copy"` 不变；只做剪贴板写，不改窗状态 / 不产生连线。
- 令牌：同普通按钮（§18.4）。**不得改名、不得迁移**核验按钮到此处（§17.1）。

### 18.4 状态 × 颜色 / 填充 / 描边规则

> 下表是**按钮元素**的计算样式；图标 SVG 自身只提供 `currentColor` 形状。所有值来自 `ui/tokens.css`；解析值仅为核对用，不是新常量。

| 状态 | 按钮底 | 图标色 | 图标填充/描边 | ARIA | 触发 |
|---|---|---|---|---|---|
| normal | `transparent` | `--color-text-secondary` (#8fa39d) | 描边（pin-on / resize 例外为实心） | `aria-pressed=false` / `aria-expanded=true` | 默认 |
| hover | `--state-hover-bg` (rgba(246,237,225,.10)) | `--state-hover-fg` = `--color-text-primary` (#f6ede1) | 同上 | 不变 | 指针进入 |
| focus-visible | 底同 normal 或 hover | `--color-text-primary` | 同上 | 不变 | 键盘聚焦；**2px `--color-focus-ring` + 2px offset** |
| pressed / active | `--state-active-bg` (rgba(246,237,225,.14)) | `--color-text-primary` | 同上 | 不变 | 按下未释放 |
| pinned（仅钉住按钮） | `--state-selected-bg` (rgba(242,169,59,.14)) | `--state-selected-fg` = `--color-highlight` (#f2a93b) | `popover-pin-on` 实心头+卡箍 | `aria-pressed=true` | 钉住 |
| minimized（仅最小化按钮） | `transparent` | `--color-text-secondary` | 换 `popover-restore` 符号 | `aria-expanded=false` | 已折叠 |
| disabled（仅 resize，`minimized`时） | `transparent` | `--color-text-disabled` | 手柄 `hidden` | `hidden`（非 `aria-disabled` 双语义） | 最小化 / `resizable=false` |
| close hover / focus | `color-mix(in srgb, var(--color-danger) 18%, transparent)` | `--color-danger` (#e06c75) | 1.75 描边 | 不变 | 指针进入 / 键盘聚焦关闭按钮 |

- **对比度核对**：#f6ede1 on `#1b2e2a` ≫ 4.5:1；#8fa39d on `#1b2e2a` ≈ 5.7:1（AA 可用）；#f2a93b 为焦点环色（8.44:1，见品牌 §3 表）。`--color-text-disabled` 只用于 disabled，**不用来传达常态状态**。
- **状态不只靠颜色**：钉住有形状变化 + `aria-pressed`；最小化有符号变化 + `aria-expanded`；关闭 hover 叠加底色 + 图标色 + `title`；焦点有 outline。符合品牌 §3.1③。
- **禁止**：Covenant 的 `filter:grayscale(1)` / `opacity:.55` 常态弱化、`rotate(-30deg)` 钉住态、`#dbeafe`/`#bfdbfe` 蓝底、`.verify-top-btn` 绿底——这些是 D-241 已否的照搬度量，不因本轮按钮重做而复活。

### 18.5 命中区 / 焦点环 / 减弱动效 / 强制颜色

1. **命中区**：每个头栏按钮 **≥32×32px**（`--btn-height-md`），图标视觉 16px、四周 8px padding；头栏 40px 高（§16.3），水平内边距 8px、垂直内边距 4px，使 32px 按钮容于头栏且按钮之间留 `var(--space-2)`=4px 间隙。抓手为 `.cvn-head` 除控件外的整块区域（≥32px 高），`popover-grip` 仅视觉提示。缩放手柄视觉 10px 但命中区扩到 24px（透明 padding，不常驻粗条）。
2. **焦点环**：`:focus-visible { outline: 2px solid var(--color-focus-ring); outline-offset: 2px; border-radius: inherit; }` 覆盖头栏、全部按钮、缩放手柄；**恒为 `--color-focus-ring`，不取 --popover-identity**；`outline:none` 只允许在同步提供等价可见环时使用。焦点顺序：抓手 → 钉住 → 复制 → 最小化/还原 → 关闭 → 缩放手柄（`hidden` 时跳过）。
3. **减弱动效**：`prefers-reduced-motion: reduce` 下按钮 / 图标 / 叠方的 `transition` 全降为 0ms，状态即时切换；钉住、最小化/还原为**符号直切**，不做旋转 / 缩放 / 位移过渡；拖拽位置**无** CSS `transition`（§15.3 / §16.5）。`--dur-fast`(120ms) / `--dur-base`(160ms) + `--ease-standard` 只用于常态 hover / focus 与开窗 / 关窗。
4. **强制颜色** `forced-colors: active`：
   - 图标用 `currentColor`（映射系统 `CanvasText` / `Highlight`），`forced-color-adjust: auto`，**不得**设 `none`；
   - 焦点环 `outline-color: Highlight`（系统色），2px + 2px offset 保留；
   - 钉住 / 最小化 / 关闭态不得靠底色区分：靠**符号形状 + `aria-pressed` / `aria-expanded` + `title`**表达；边框 / outline 用 `CanvasText` 保留可见轮廓；
   - disabled 手柄 `hidden`，不靠 0.45 透明度（透明在强制颜色下会被压平）。
5. **hover 不抢焦点**（§7.2 / T-0041）：指针 hover 只改视觉态，不移动 DOM 焦点；点击打开聚焦头栏；关闭归还焦点给触发对象。

### 18.6 迁移说明（glyph / markup → 矢量，L13 革命式替换）

1. **`markup.js` 现状（只读核对）**：`popoverMarkup()` 中 `cvn-grip` 文本为 `⋮`、`cvn-pin` 文本为 `📌`、`cvn-btn[data-popover-action="copy"]` 文本为 `复制`、`minimize` 文本为 `—/▢`、`cvn-close` 文本为 `×`。**全部是字符 / emoji 临时替代**，正是 D-246 否定的对象。
2. **替换动作（由实现任务执行，本轮不改）**：上述文本节点改为图标工厂返回的 `<svg>`（§18.3 精确几何）；**保留** `class="cvn-grip|cvn-pin|cvn-btn|cvn-close|cvn-resize"`、`data-popover-action`、`data-testid`、`aria-label`、`aria-pressed`、`aria-expanded`、`title`、`role`、`tabindex`——它们是语义与行为契约，不是 glyph。
3. **删除不保留**：不得新增「字符 fallback」、 `@font-face` 字形补丁、`::before` 内容字符串、`.pin-btn` 的 grayscale/rotate、任何 `verify` / 核验残留（§17）。按 L13 **不留兼容 shim、不双语义**。
4. **测试影响（本轮不改测试）**：现有单测以 `data-popover-action` / `cvn-pin.is-on` / `data-popover-state` 断言（如 `tests/unit/t0040-popover.test.ts:249`、`t0052-window-manager.test.ts`），未断言 glyph 文本；实现时只需补「SVG 存在 + `aria-hidden` + `aria-pressed/expanded` 正确」的正向断言，不得把字符文本写回测试作权威。
5. **状态与行为零变更**：本轮只换视觉载体；五态、拖拽 / 缩放 / 键盘 / 焦点 / z 映射 / 去 guide 全部沿用 §3–§17。

### 18.7 新全局令牌判定

- **本批不新增全局设计令牌**。§18.4 全部值都来自 `ui/tokens.css` 既有令牌；关闭 hover 用 `color-mix(in srgb, var(--color-danger) 18%, transparent)` 由既有 `--color-danger` 派生，不是新色板；`--popover-identity` 仍是 §16.1 定义的**组件内本地变量**，值域限三个既有语义令牌。
- **条件性候选（若 design-lead / Lead 要求把关闭 hover 独立成令牌）**：命名为 `--color-control-close-hover`，取值由 `--color-danger` 派生并用 `color-mix`，用于统一「离散破坏性动作 hover 底」。**必须经 design-lead 评审 + Lead 守 R1 批准后方可加入 `ui/tokens.css`**（D-242 / §16.1）；未批准前实现不得自行定义该全局变量，也不得就地硬编码色值。
- 任何本节未列出的几何 / 颜色常量同理：先 Lead R1，后落 `tokens.css`，不得由 dev-implementer 自造。

### 18.8 L5 / L6 验收清单（具体可点检）

**设计门禁（派发前，design-lead 评审；必要时 Lead R1）**

- [ ] §18 的 8 个矢量源可单独 XML 解析；图标内无 `<text>/<image>/<filter>/<style>`/渐变/`href`/`url(`/`data:`；`fill`/`stroke` 仅 `none` 或 `currentColor`；无 emoji / 字符 / 硬编码色值。
- [ ] 一态一符号：钉住/取消钉住、最小化/还原为两组独立 SVG；无 CSS `rotate()` 态变、无字符 fallback；S15–S18 标记齐全、§1–§17 逐字保留。
- [ ] 每个可及名称与 ARIA（`aria-pressed` / `aria-expanded` / `aria-label` / `aria-hidden` / `tabindex`）在 §18.3 表逐项可对照；`data-popover-action` / `class` / `data-testid` 保持不变。
- [ ] 无新全局令牌；关闭 hover 由 `--color-danger` 派生；若引入 `--color-control-close-hover` 已有 Lead R1 记录。
- [ ] 只写 ADR + 证据 + `artifacts/brand/` 新文件；未改产品代码 / CSS / 测试 / todo / decisions / 状态 / 索引 / 既有证据；提交带 `Decision:` / `Why:`。

**验收 L5（Lead 组织真实 DSH 会话；mock ≠ 真实会话，自报不算）**

- [ ] 头栏 5 控件 + 抓手 + 缩放手柄在真实会话中全部渲染为 SVG；计算样式命中 §18.4：常态 secondary、hover `--state-hover-bg`、focus 环 2px `--color-focus-ring` + 2px offset、钉住 `--state-selected-bg`/`--state-selected-fg`、关闭 hover `--color-danger` 派生底。
- [ ] 命中区实测 ≥32×32px；头栏 40px、按钮间 4px、抓手可达；缩放手柄视觉 10px / 命中 24px，最小化时 `hidden`。
- [ ] 点击钉住 → `aria-pressed=true` 且图标切 `popover-pin-on`；最小化 → `aria-expanded=false` 且图标切 `popover-restore`、仅剩头栏、手柄隐藏；还原恢复原位置/尺寸/内容；关闭只关本窗。
- [ ] 键盘全路径：抓手 / 按钮 / 手柄均可 `:focus-visible` 到达，焦点环可见；`Alt+方向` / `Shift+Alt+方向` 移动与缩放、`aria-live` 播报、关闭归还焦点全部通过（§13.1 / T-0041）。
- [ ] `prefers-reduced-motion: reduce` 下所有按钮过渡 0ms、符号直切；`forced-colors: active` 下图标 / 焦点环 / 状态轮廓可见，钉住与最小化靠形状 + ARIA 区分。
- [ ] 不回退：§15.2 无 guide SVG / `z=49`；§15.3 pointermove 不读布局、每帧至多一次位置写入；§16 几何 320px/40px/12px/1px/`--shadow-2`/288×160；§17 无 verify 残留；`pnpm typecheck` / `pnpm test` / `pnpm check`(G3) / `pnpm build` 由 Lead 亲跑贴输出。

**验收 L6（用户点检，Agent 不得代替）**

- [ ] 用户确认「不再是字符/emoji 按钮」，钉住 / 最小化 / 还原 / 关闭 / 抓手 / 缩放手柄 / 复制 一眼可辨且互不相同；确认关闭按钮不再有「丑外框」。
- [ ] 用户确认按钮视觉与 Chorus 浮层一体（不是 Covenant 移植面板）、hover / 焦点 / 按下 / 钉住 / 最小化态肉眼可辨；焦点环不随窗色乱变。
- [ ] 用户确认键盘可达、拖拽与缩放手感不回退、画布无连线；Q12 设计签核、Q13 关闭 hover 色、Q14 16px 光学版由 L6 / design-lead 收敛。
- [ ] 否决 / 确认只写 `evidence/` 与 `todo/plan.md`；D-239 未关闭前 T-0035 L6 仍记失败。

### 18.9 开放问题状态（承接 §14.4 / §15.7 / §16.7）

| # | 状态 | 口径 |
|---|---|---|
| Q12 | **NEW / OPEN（派发前必决）** | §18 按钮组矢量概念须 design-lead 评审；若 Lead 判定 R1 则亲跑门禁。未签核不得派实现、不得由 dev 自造图标。 |
| Q13 | OPEN（待 L6） | 关闭 hover 采用 `--color-danger` 18% 派生底；若用户嫌弱走 §18.7 候选令牌（Lead R1），不得就地改数值。 |
| Q14 | OPEN（待 design-lead） | 16px 是否补独立光学版（品牌体系要求）；本批交 24 网格主源 + 评审板缩略。 |
| Q8 / Q11 | 见 §16.7 | Q8 RESOLVED by T-0043（design proposal）；Q11 头栏表现形式仍待 design-lead 签核。 |
| Q9 / Q10 | 见 §16.7 | Q9 性能参考环境待 Lead 预注册；Q10 拖拽手感待 L6 用户判定。 |
| Q1 / Q3 / Q4 / Q5 | 默认，待 L6 | 维持 §14.4；本轮未改。 |
| Q2 | OPEN | 跨进程位置/尺寸持久化仍不做（D-236 Q22）。 |
| Q7 | RESOLVED by D-240 | z map 保留，唯 `guides=49` 退役。 |
| Q6 | RESOLVED by D-245 / T-0045 | 复制保留、核验删除、连线永久去掉；L6 只确认现行集合可见可用。 |

### 18.10 决策留痕（L10）

```
Decision: D-246 由 visual-designer 在 ADR-0030 追加 §18 定稿悬浮窗按钮组美术方案——以 8 个专业矢量符号取代 markup 中的 ⋮ / 📌 / — / ▢ / × / 复制 字符与 emoji：抓手(6×16 三点)、钉住/取消钉住(一态一符号，无 CSS rotate)、最小化(主线+短折线，无外框)/还原(双层叠方)、关闭(圆头交叉双线)、缩放手柄(双斜线)、复制(复用已 approve 几何，为核验删除后唯一保留的详情控件)；24 网格 / 1.5 描边 / currentColor / 透明底；图标视觉 16px、按钮命中 ≥32×32、手柄 10px/24px；状态走既有 --state-*/--color-danger/--color-highlight 令牌，焦点环恒为 --color-focus-ring，reduced-motion 直切、forced-colors 靠形状+ARIA；不新增全局令牌（候选 --color-control-close-hover 须 Lead R1）。SUPERSEDE S15–S18；§1–§17 逐字保留；核验删除、去 guide / rAF 拖拽、Chorus-native 令牌几何、z map 与五态全部不变。
Why: 用户明确拒绝字符替代并要求美工团队做按钮，patch 式改单个 glyph 会重演 D-239/D-241 两次 L6 否决；按 D-237/L13 做革命式替换、不留字符 fallback 或兼容 shim。按 D-242 令牌/几何只取 ui/tokens.css、新增全局令牌须 Lead R1；按品牌 §3 状态不只靠颜色、焦点环可见、禁渐变发光。本轮只写 ADR + 证据 + artifacts/brand 新文件，按 L10 在提交内留 Decision/Why，按 D-246 经 design-lead 评审后再实现，按验收阶梯 L5 真实会话与 L6 用户点检不由 Agent 代替，D-239 未关闭前 T-0035 L6 仍记失败。
```

## 19. §18 实现门禁（append-only）：REV-T-0047 C1–C5 / T-0055 / D-254，2026-11-27

> **状态**：现行口径（§18 的**实现门禁**覆盖层）。**§1–§18 全文逐字保留为历史原文，未删改、无行内改写**；§13–§18 的既有 SUPERSEDE 标记继续有效。本节只以显式 `SUPERSEDES` 覆盖 §18 中下列冲突读法与措辞，未列出的内容一律不变（承接本 ADR 既有的「历史保留 + 覆盖标记」体例）。
> **来源**：[`.chorus/reviews/REV-T-0047-design-lead.md`](../../.chorus/reviews/REV-T-0047-design-lead.md)（`verdict=approve_with_conditions`；Q12 有条件签核；§4 条件 C1–C5；§5 非阻塞 N1–N8；§2 / §3 MUST RULE）；[`../../todo/decisions.md`](../../todo/decisions.md) D-254（Lead 接受 design-lead conditional approval，C1–C5 为硬前置）；Lead 派发 T-0055（writeScopes 仅本 ADR 与该证据）。
> **证据**：[`../../evidence/AGENT-UI-ANNOTATIONS-001/button-art-conditions-d254.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/button-art-conditions-d254.md)（本轮 append-only 落地记录：条件映射、只读核对、source SHA-256、门禁状态）。
> **定位**：本节是**文档门禁记录**，不是实现批准、不是评审通过、不是 T-0047 / T-0055 关闭、不是验收 L0–L6 结果。Q12 的 **ADR 侧**条件由本节满足；**实现提交侧条件（C1 的可入库权威、C3 / C4 / C5 的落地）与 design-lead 窄复审仍须在派发 / 实现时逐项满足**。D-239 未关闭前 T-0035 L6 仍记失败；L5 真实会话与 L6 用户点检由 Lead / 用户执行，Agent 不代替。

### 19.0 SUPERSEDE 索引（C1–C5 + 非阻塞更正）

| 标记 | 来源 | 被覆盖的历史读法 / 措辞 | 现行口径 | 详见 |
|---|---|---|---|---|
| S19 | C1（评审 §2） | §18.2「文件落点…dev 按 §18.3 内联到图标工厂，不 fetch artifacts 路径」与 §18 头部「矢量源…gitignore 工作区」中把磁盘 SVG / §18.3 几何当作**运行时权威**的读法 | gitignored artifacts 仅为设计参考；权威必须是 tracked src 模块的精确 SVG 元素字符串（带 §18.3 锚点 + source SHA-256）或 force-add 的 8 SVG + manifest；运行时禁读 artifacts 路径 | §19.1 |
| S20 | C2 / N2 | §18.3 表「ARIA 名称」列、§18.3.2 `钉住窗口`、§18.3.4 `关闭窗口` 等长名称作为**强制改名指令**的读法 | 逐字保留 shipped 稳定名称（`钉住` / `关闭` / `最小化`·`还原` / `复制详情` / `窗口抓手…` / `缩放手柄…`）；长名称仅描述；改名须另立决策 | §19.2 |
| S21 | C3 / N4 | §18.3.4「hover / focus 底 `color-mix(... 18%, transparent)`」、§18.4 `close hover / focus` 行、§18.7 与 §18.9 Q13 的 **18%** 强度 | 改为 **10%** `--color-danger`；§18.4 追加组合对比度行（显式阈值声明）；更强 tint 须 Lead R1，不得就地改 | §19.3 |
| S22 | C4 / N3 / Q14 | §18.2 尺寸档「是否补 16px 独立光学文件列 Q14」的开放措辞、§18.9 Q14「OPEN（待 design-lead）…本批交 24 网格主源 + 评审板缩略」 | Q14 裁定为 **L6 前必须**：7 图标的 16px 呈现（`copy@16` 复用、`resize` 小 viewBox 专绘、grip 原生）；评审板「8 icons + 16px 实机」措辞更正 | §19.4 |
| S23 | C5 / N1 / N5 / N6 / N7 | §18.0 S16 与 §17.2 S10 的「…→ 复制 → 关闭」缺最小化/还原的顺序；§18.8 L5「头栏 5 控件 + 抓手 + 缩放手柄」计数；§18.8 设计门禁 R1 勾选措辞；§18.8 L6 / §18.9 Q12 的时点混写；以及把 §18.5 / §18.6 目标态当作现状已满足的读法 | 顺序补齐最小化/还原；计数改为「头栏 4 按钮 + 头栏自身抓手 + 右下缩放手柄 = 6 焦点位」；R1 勾选取消；Q12 现时、Q13/Q14 在 L6 前、L5/L6 仍 Lead / 用户-only；CSS 迁移清单进派发单 | §19.5–§19.6 |

**明确不覆盖（继续强制）**：§15.2 去引导线、§15.3 rAF 合帧拖拽、§16 令牌 / 几何 / Q8–Q11、§17 核验整项删除、§18.1 一态一符号 / 禁 CSS `rotate()`、§18.2 的 24 网格 / 1.5 描边 / `currentColor` / 透明底 / 禁用内容、§18.3 精确几何（**作为设计规格**，不再是运行时权威）、§18.5 命中区 / 焦点环 / reduced-motion / forced-colors 目标态、§18.6 glyph 删除与无 shim、§18.7 不新增全局令牌、§18.10 Decision/Why；§14 文件计划与 CSS 棘轮；§13.1 键盘强制；§3 五态与 z map（`guides=49` 退役）。

### 19.1 C1 — tracked 实现权威（SUPERSEDES S19）

- **⚠ SUPERSEDES**：§18.2「文件落点：`artifacts/brand/ui/popover-controls/svg/popover-<name>.svg`…dev 按 §18.3 内联到图标工厂，不 fetch artifacts 路径」中把磁盘 SVG 与 §18.3 散文当作 shipped truth 的读法；§18 头部「矢量源与评审板在 `artifacts/brand/ui/popover-controls/`（gitignore 工作区，不随仓库分发）」不改变权威归属。
- **现行（C1，硬前置）**：
  1. `artifacts/brand/ui/popover-controls/**`（8 SVG、评审板、`manifest.json`、README）被 `.gitignore:15` `artifacts/*` 覆盖；本轮 `git check-ignore -v` 已独立复核。它只能是**设计参考 / 评审源**，**不是运行时权威**；§18.3 的几何散文是 design spec，不能替代可入库、可 diff 的 shipped 资产。
  2. 实现提交必须二选一：
     - **(a)（推荐）**保持 artifacts gitignored，把 **8 个精确 SVG 元素字符串**写入 **tracked src 模块**——扩展 `src/desktop/renderer/ui/icons.js`（既有 generated-icons 先例，已含 `copy@16/20/24`），或在 `content/popover/` 下新增 icon factory；每条带 **§18.3 锚点**（如 `§18.3.2 popover-pin`）与 **source SHA-256**（对应 `artifacts/.../svg/popover-<name>.svg` 的字节哈希）。
     - **(b)**取消忽略 / `git add -f`，把 8 SVG + `manifest.json` 入库，使其可 diff、可复核。
  3. **运行时不得读取 artifacts 路径**（不得 fetch / require / 拼接 `artifacts/brand/...`）；fresh clone 必须仅凭 tracked 模块即可渲染全部 8 个控件。
  4. 本轮**不写 src 模块、不 force-add**（超出写域）；本节只固化门禁。证据文件记录本轮实测的 8 个 source SHA-256 与 manifest SHA-256，供实现提交原样引用；若 SVG 字节变更须重算并同步更新。

### 19.2 C2 — 稳定可及名称（SUPERSEDES S20）

- **⚠ SUPERSEDES**：§18.3 表「ARIA 名称」列与 §18.3.2 / §18.3.4 的 `钉住窗口` / `关闭窗口` 等长名称被当作**强制改名指令**的读法；§18.6 第 2 项「保留 `aria-label` 是行为契约」与长名称并列时的冲突读法。
- **现行（C2）**：实现必须**逐字保留 `markup.js:77–87` 现行稳定名称**（共 6 处可及名称，minimize / restore 为同一按钮的两个值）：
  - `.cvn-head` = `窗口抓手：按住拖动，Alt 加方向键移动`；
  - pin = `钉住`（`title=钉住`，状态由 `aria-pressed` 表达）；
  - copy = `复制详情`；
  - minimize / restore = `最小化` / `还原`（状态由 `aria-expanded` 表达）；
  - close = `关闭`；
  - resize = `缩放手柄：按住拖动，Alt 加方向键调整尺寸`。
  §18.3 的长名称（钉住窗口 / 关闭窗口 / 最小化窗口 / 还原窗口）只是**描述性说明**，不构成改名要求；**任何改名须另立显式决策**并同步测试。N2 的 spec 自相矛盾按本条 append-only 收敛。
- 不变：`aria-pressed` / `aria-expanded` / `aria-hidden` / `role` / `tabindex` / `data-popover-action` / `class` / `data-testid` 全部保持（§18.6 第 2 项）。

### 19.3 C3 — 关闭 hover 10% + 组合对比度行（SUPERSEDES S21）

- **⚠ SUPERSEDES**：§18.3.4「hover / focus 底 `color-mix(in srgb, var(--color-danger) 18%, transparent)`」、§18.4 `close hover / focus` 行、§18.7「关闭 hover 用 18% 派生」、§18.9 Q13 的 18% 强度与「待 L6」表述。
- **现行（C3）**：
  1. 关闭 hover / focus 底改为 `color-mix(in srgb, var(--color-danger) 10%, transparent)`；图标 `--color-danger` 不变；pressed 仍 `--state-active-bg`。**18% 不得实现**。
  2. **§18.4 追加行（append-only 更正，不改写原表）**：

| 状态（追加行） | 按钮底 | 图标色 | 合成底（近似） | 图标对合成底 | 适用阈值 | 判定 |
|---|---|---|---|---|---|---|
| close hover / focus（10%，C3） | `color-mix(in srgb, var(--color-danger) 10%, transparent)` on `--color-bg-raised #1b2e2a` | `--color-danger #e06c75` | ≈`#2f3432` | ≈**3.96:1** | **非文本图形 ≥3:1（WCAG 1.4.11）** | **PASS（图形）；不声称文本 4.5:1** |

  3. **阈值声明**：图标是**非文本图形**，适用 3:1；3.96:1 < 4.5:1，**不得**把该行写成「文本 AA 通过」。关闭按钮无可见文字标签，其余文字仍按 §18.1 的 ≥4.5:1。品牌表 5.27:1 测于 `#10201d` 而非本浮层 `#1b2e2a`，不得引用为本表面的通过依据。18% 合成 ≈`#3e3938` / ≈3.55:1（图形仍过 3:1 但余量更小、且低于文本 4.5:1）——这是降到 10% 的理由。
  4. 若 L6 要求更强 tint：走 §18.7 候选 `--color-control-close-hover` + **design-lead 评审 + Lead R1**，**不得就地改百分比**（D-254 / Q13）。

### 19.4 C4 — 16px 光学呈现（SUPERSEDES S22）

- **⚠ SUPERSEDES**：§18.2 尺寸档末句「按品牌体系 16px 应独立光学绘制…是否补 16px 独立光学文件列 Q14」的开放措辞；§18.9 Q14「OPEN（待 design-lead）…本批交 24 网格主源 + 评审板缩略」。
- **现行（C4，Q14 裁定）**：
  1. **L6 前必须**完成 **7 个图标的 16px 呈现**（8 个控件中除 grip 外全部）：`popover-pin` / `popover-pin-on` / `popover-minimize` / `popover-restore` / `popover-close` / `popover-resize` / `popover-copy`。光学取值：viewBox 16、主描边 ≈1.3；minimize 主 ≈1.5 / 短 ≈1.1@.55；close ≈1.5；pin-on 卡箍 ≈1.65。24 网格主源缩放到 16px 只能作**显式标注 `non-final` 的临时稿**。
  2. `popover-copy`：**复用 tracked `src/desktop/renderer/ui/icons.js` 的 `copy@16`**（本轮已核对存在），**禁止重画第二套形**。
  3. `popover-resize`：**小 viewBox 专门绘制**（24 主源在 8px 呈现 ≈0.5px 描边，不可用）。
  4. `popover-grip` 原生 6×16，**不生成缩放变体**。
  5. **N3 措辞更正**：评审板 / README 声称「8 icons + 16px 实机尺寸」与事实不符（实测仅 grip 为 `scale(1)`，其余 7 为 `scale(2)` 放大）。本轮不写 `artifacts/brand/`，故在证据中把现行措辞更正为「**8 图标评审板；仅 grip 为 16px 实机实例，其余为放大图；16px 光学版为 L6 前待交付项**」；评审板重绘由后续美术写域任务完成，不由本节声称已交付。
  6. Q14 状态改为 **RULED by REV-T-0047（design-lead）；实现交付前保持 OPEN**，不得写成已交付。

### 19.5 C5 — 实现派发单必含的 CSS / 命中区增量（SUPERSEDES S23 部分）

- **⚠ SUPERSEDES**：把 §18.5 / §18.6 的目标态描述当作**现状已满足**的读法（N5：当前 `markup.js:78–87` 仍是字符 glyph，`shell.css:955–980` 仍是迁移前 CSS；评审已实测这些 CSS 残留仍在生效）。
- **现行（C5，派发单与实现提交逐项必写）**：
  1. 所有头栏按钮命中区 **≥32×32px**（`--btn-height-md`）；缩放手柄命中区 **24px**（视觉 10px）。
  2. **删除** `.cvn-grip { font-size:… }`（字符字形样式）、`.cvn-pin.is-on::after`（补丁圆点）、`transform: rotate(-30deg)`、`opacity:.6`（Covenant 残留）；一态一符号由 §18.3 矢量切换承担，**不留 fallback**（L13）。
  3. `forced-colors: active` 的 `outline-color: Highlight` 从 `.cvn-head` / `.cvn-resize` **扩展到 `.cvn-btn` / `.cvn-pin`**（含关闭按钮）。
  4. `prefers-reduced-motion: reduce` 的 `transition: 0ms` 从 `.cvn-win` **扩展到按钮 / 图标**（符号直切）。
  5. C5 是**实现增量**，不是设计缺陷；本节不写 CSS、不改测试（写域限制），派发单与实现提交须逐项回报。

### 19.6 非阻塞更正：头栏顺序 / 计数 / 勾选措辞 / 时点（SUPERSEDES S23 其余）

1. **顺序（N1）**：现行头栏顺序固定为 **抓手 → 钉住 → ●色点 → 标题(省略) → 复制 → 最小化/还原 → 关闭**。⚠ SUPERSEDES §18.0 S16 与 §17.2 S10 中「…→ 复制 → 关闭」缺最小化/还原的顺序读法（§17.2 的 D-245「只删核验」语义不变，历史原文逐字保留，顺序表述按本条补齐）。这与 `markup.js:79–84` 的实际 DOM 顺序一致。
2. **计数（N1）**：⚠ SUPERSEDES §18.8 L5「头栏 5 控件 + 抓手 + 缩放手柄」——抓手**不是**独立控件（§18.3.1：`aria-hidden`、非 tab stop；真实抓手是 `.cvn-head`）。现行计数：**头栏 4 个按钮（钉住 / 复制 / 最小化·还原 / 关闭）+ 头栏自身抓手（`.cvn-head`）+ 右下缩放手柄 = 6 个焦点位**，与 §18.5 焦点顺序一致。
3. **R1 勾选（N6）**：⚠ SUPERSEDES §18.8 设计门禁「若引入 `--color-control-close-hover` 已有 Lead R1 记录」。现行措辞：**未引入；任何引入须先有 Lead R1 记录**（配合 §18.7 / C3）。
4. **时点（N7）**：⚠ SUPERSEDES §18.8 L6「Q12 设计签核、Q13 关闭 hover 色、Q14 16px 光学版由 L6 / design-lead 收敛」的混写。**Q12 是派发前 design-lead 门禁（现时，见 §19.8）；Q13 / Q14 在 L6 前完成；L5 真实会话与 L6 用户点检仍 Lead / 用户-only**。
5. **N4 / N5**：分别由 §19.3 组合对比度行、§19.5 迁移增量处理；**N8** 仅为评审范围 / 门禁说明，无需更正。

### 19.7 实现门禁清单（派发前 / 实现提交 / L5 / L6）

**派发前（design-lead 窄复审，本轮之后）**

- [ ] 本 ADR §19 与 D-254 证据已落地，C1–C5 逐条可对照；§1–§18 逐字保留、无行内改写；只写两处路径、提交带 `Decision:` / `Why:`。
- [ ] design-lead 对 §19 的窄复审通过（REV-T-0047 的 ADR 侧条件）；Q12 保持 conditional，不等于无条件放行。
- [ ] 派发单显式引用 §19.1（C1）/ §19.3（C3）/ §19.4（C4）/ §19.5（C5）与 §19.6 顺序计数，不只引用 §18。

**实现提交（dev-implementer）**

- [ ] C1：8 个精确 SVG 元素字符串在 tracked src 模块（§18.3 锚点 + source SHA-256）或 SVG + manifest 已 force-add；运行时零 artifacts 路径读取。
- [ ] C2：6 处稳定 aria-label 逐字不变；`aria-pressed` / `aria-expanded` / role / tabindex / data-* 不变。
- [ ] C3：10% danger tint、无 18% 残留；无 `--color-control-close-hover` 除非 Lead R1 记录。
- [ ] C4：7 图标的 16px 呈现（`copy@16` 复用、`resize` 小 viewBox 专绘、grip 原生）；临时稿显式 `non-final`；评审板措辞已更正。
- [ ] C5：≥32×32 / resize 24；`.cvn-grip` font-size、`.cvn-pin.is-on::after`、`rotate(-30deg)`、`opacity:.6` 全删；forced-colors `Highlight` 与 reduced-motion 0ms 扩到按钮 / 图标；无字符 fallback / shim（L13）。
- [ ] 不回退：§15.2 去 guide、§15.3 rAF 拖拽、§16 令牌几何、§17 核验删除、§18.1 一态一符号、§14 CSS 棘轮（≤1995、净减或持平）、§14.1 无新 G3 debt。

**L5（Lead 组织真实会话；mock ≠ 真实会话，自报不算）**

- [ ] 计算样式 / 命中区 / 状态切换 / 键盘 / reduced-motion / forced-colors 逐项对照 §18.4–§18.5 + §19.3–§19.5；关闭 hover 组合对比度按非文本 3:1 阈值核对。
- [ ] 门禁 L0 typecheck、L1 test、`pnpm check`（G3）、L4 build 由 Lead 亲跑并贴输出。

**L6（用户点检，Agent 不得代替）**

- [ ] 用户确认按钮不再是字符 / emoji、无丑外框、一眼 Chorus、关闭 hover 不过强、16px 图标不糊；Q13 / Q14 由 L6 收口但结论由用户给出。
- [ ] 否决 / 确认只写 `evidence/` 与 `todo/plan.md`；D-239 未关闭前 T-0035 L6 仍记失败。

### 19.8 开放问题状态（承接 §18.9）

| # | 状态（现行） | 口径 |
|---|---|---|
| Q12 | **CONDITIONALLY GRANTED by REV-T-0047（design-lead）** | 派发前门禁已给条件签核；C1–C5 未满足则签核失效；ADR 侧由 §19 满足，实现提交侧仍待核；R1 由 Lead 守。不是无条件通过、不是任务关闭。 |
| Q13 | **RULED by design-lead：10%** | §19.3 组合对比度行已补；更强须 §18.7 候选 + Lead R1；L5 核对、L6 用户收口。 |
| Q14 | **RULED by design-lead：L6 前必须** | §19.4 七图标 16px 呈现 + `copy@16` 复用 + `resize` 专绘 + grip 原生；实现交付前保持 OPEN，不得写成已交付。 |
| Q8 / Q11 | 见 §16.7 | 不变。 |
| Q9 / Q10 | 见 §16.7 | 不变。 |
| Q1 / Q3 / Q4 / Q5 | 默认，待 L6 | 不变。 |
| Q2 | OPEN | 跨进程位置 / 尺寸持久化仍不做（D-236 Q22）。 |
| Q7 | RESOLVED by D-240 | z map 保留，唯 `guides=49` 退役。 |
| Q6 | RESOLVED by D-245 / T-0045 | 复制保留、核验删除、连线永久去掉。 |

### 19.9 决策留痕（L10）

```
Decision: D-254 / T-0055 由 visual-designer 在 ADR-0030 追加 §19 作为 §18 的显式实现门禁（append-only，§1–§18 逐字保留），以 SUPERSEDE S19–S23 固化 design-lead REV-T-0047 的 C1–C5：C1 gitignored artifacts 不是运行时权威，8 个精确 SVG 元素字符串须进 tracked src 模块（§18.3 锚点 + source SHA-256）或 SVG + manifest force-add，运行时禁读 artifacts 路径；C2 保留 shipped 稳定 aria-label，长名称仅描述、改名须另立决策；C3 关闭 hover 由 18% 降为 10% danger 并在 §18.4 追加组合对比度行（非文本图形 3:1，≈3.96:1 PASS，不声称文本 4.5:1），更强须 Lead R1；C4 L6 前完成 7 图标的 16px 呈现（copy@16 复用、resize 小 viewBox 专绘、grip 原生）；C5 派发单含 ≥32×32 / resize 24、删除 .cvn-grip font-size / .cvn-pin.is-on::after / rotate(-30deg) / opacity:.6、forced-colors Highlight 与 reduced-motion 0ms 扩到按钮。并以 S23 更正头栏顺序（…复制→最小化/还原→关闭）、计数（4 按钮 + 头栏抓手 + resize = 6 焦点位）、R1 勾选措辞（未引入；引入须先 Lead R1）与 Q12 / Q13 / Q14 时点。Q12 记为 conditionally granted、Q13 记为 10% ruled、Q14 记为 L6 前必须。
Why: design-lead 对 T-0047 判 approve_with_conditions 且 Q12 仅为有条件签核；gitignored SVG 在 fresh clone 不存在、不可 diff，不能当 shipped truth；18% 关闭 hover 对比余量不足、16px 缩放描边失真、字符 / CSS rotate 残留会形成 shim 并重演 D-239 / D-241 两次 L6 否决。按 D-237 / L13 不留兼容层，按 D-242 不新增全局令牌、强度升级须 Lead R1，按 L10 在提交内留 Decision/Why；本轮只写本 ADR 与 D-254 证据，按验收阶梯 L5 真实会话与 L6 用户点检不由 Agent 代替，D-239 未关闭前 T-0035 L6 仍记失败。
```

## 20. 顶栏视觉层级重做（append-only）：D-266 / D-269 / T-0067，2026-11-28

> **状态**：现行口径（顶栏**构图与层级**的最新覆盖层）。**§1–§19 全文逐字保留为历史原文，未删改、无行内改写**；§13–§19 的既有 SUPERSEDE 标记继续有效。本节只重做悬浮小窗**顶部 header** 的构图、分组、视觉权重、间距与顶栏级状态；**不重定义 §18 单个矢量图标、不改 §16 令牌/几何值、不改 §19 门禁**。
> **来源**：D-265 / D-266 用户原话与截图（[`../../evidence/AGENT-UI-ANNOTATIONS-001/popover-header-redesign-d265-d266.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/popover-header-redesign-d265-d266.md)）；D-269「不管了直接重新招募」用户授权（[`../../evidence/AGENT-UI-ANNOTATIONS-001/fresh-recruit-authorization-d269.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/fresh-recruit-authorization-d269.md)）；改派留痕（[`../../evidence/AGENT-UI-ANNOTATIONS-001/popover-header-redesign-reassign-d267.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/popover-header-redesign-reassign-d267.md)）。T-0065（visual-designer）与 T-0066（design-lead）两次运行时失败、无写域改动，**不复用其路径**。
> **截图依据**：[`../../evidence/AGENT-UI-ANNOTATIONS-001/screenshots/popover-header-2026-11-27.png`](../../evidence/AGENT-UI-ANNOTATIONS-001/screenshots/popover-header-2026-11-27.png)（340×48，sha256 `08c3acc11f5dcdff1f2ec9c9a2593781b6179b994772491425bc486986ca2cde`，只读目视）：橙色整圈 2px 边框、点阵抓手、方框小图标、橙点、`task.create #9` 扁平标题、复制/最小化/关闭三个方框按钮。
> **设计资产/规范**：`artifacts/brand/ui/popover-header/`（gitignore 工作区，仅设计参考/评审，不是运行时权威；权威口径在本文与 §16/§18/§19）。证据：[`../../evidence/AGENT-UI-ANNOTATIONS-001/popover-header-redesign-reassign-d267.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/popover-header-redesign-reassign-d267.md) §T-0067（授权/截图/边界/未做）。
> **定位**：**设计交付，不是实现批准、不是评审通过、不是验收 L0–L6 结果**。按 D-246 / 设计组规则，须经 design-lead 评审（必要时 Lead 守 R1）后才可派实现；Q11 头栏染色仍待签核。D-239 未关闭前 T-0035 L6 仍记失败；L5 真实会话与 L6 用户点检由 Lead / 用户执行，Agent 不代替。

### 20.0 SUPERSEDE 索引（本节覆盖点）

| 标记 | 被覆盖的历史读法 | 现行口径 | 详见 |
|---|---|---|---|
| S24 | 截图中的橙色整圈 2px 身份边框，或把 §2.2 的 2px 逐窗色边框当作**顶栏**身份载体的读法（§2.2 已被 §13.4 / §16.3 钉为 `.cvn-win` 来源事实、1px 中性边框为现行） | 顶栏**不得**用整圈身份色框；身份只经 **4px 左轨 + 8px 身份点 + 1px 中性容器边框**表达 | §20.1 / §20.2 |
| S25 | §6 头栏草图的扁平单项「标题(省略)」 | 标题拆**两层**：主标签（`task.create`）+ 次级实例序号（`#9`），主次权重分离 | §20.1 / §20.3 |
| S26 | 截图中每个控件各自套一个可见方框（点阵抓手/方框小图标/三个方框按钮） | 顶栏控件一律**无可见方框**：透明底命中区 + 16px 矢量图标，只靠状态底色区分 | §20.1 / §20.2 |

**明确不覆盖（继续强制）**：§13.1 键盘强制；§13.2 回收桶只读；§15.2 去引导线/连线（无 guide、`z=49` 退役）；§15.3 rAF 合帧流畅拖拽；§16 全部令牌/几何（40px 头栏、最小化 42px、320px 默认宽、288×160 下限、`--popover-identity` 三令牌轮换、Q8–Q11 状态）；§17 核验整项删除；§18 全部矢量图标定义、一态一符号、禁字符/CSS rotate、命名与精确几何、稳定可及名（§19.2 C2）；§19 C1–C5 门禁（tracked 权威、10% 关闭 hover、16px 光学版、命中区/焦点/强制颜色增量）；§14 文件计划与 CSS 棘轮；§14.3 z map（除 49 外）；§3 五态模型；**D-265 外部点击语义（只有 pinned 不被外部点击关闭）不改**；tools 列表、详情正文、多窗口管理器逻辑不改。

### 20.1 顶栏视觉方案（构图与层级）

设计母题：**一条安静的窗口栏，身份是点不是框，控件是图标不是盒子**。把截图里「整圈橙框 + 四个方框 + 扁平标题」拆成三段式层级：

```
 40px ┌──────────────────────────────────────────────────────────┐
      │▏ grip  pin   ●   task.create   #9        copy  min  close │
      └──────────────────────────────────────────────────────────┘
       ↑    ← 身份区 →   ←── 标题区 ──→   ←── 动作簇 ──→
      4px 左轨(identity)                 
```

| 分区 | 元素（沿用 §18 命名） | 视觉处理 | 可及性 |
|---|---|---|---|
| 窗口 chrome | 4px 左轨（`--popover-identity`） | 左边缘内嵌 4px 竖条，全头栏高；**唯一**的身份边框载体；装饰 | `aria-hidden` |
| 身份区 | `popover-grip`（6×16 三点） | `--color-text-tertiary`，`cursor:grab/grabbing`；`aria-hidden`，真实抓手是 `.cvn-head` | 抓手 `tabindex=0`，稳定名 §19.2 |
| 身份区 | `popover-pin` / `popover-pin-on`（16px） | 常态无底无框；钉住态换 `popover-pin-on` + `--state-selected-bg` | `aria-pressed`，稳定名「钉住」 |
| 身份区 | 身份点（8px 圆） | `--popover-identity` 实心点，紧贴标题左侧；与左轨同色、同批次轮换 | `aria-hidden` |
| 标题区 | 主标签 `task.create` | `--fs-h2` 15px/600 `--color-text-primary`；超长 `ellipsis` | 对话框 `aria-labelledby` 指向标题容器 |
| 标题区 | 次级序号 `#9` | `--fs-xs` 12px `--font-mono` `--color-text-secondary`，`tabular-nums`；与主标签间 `--space-2` | 在 DOM 文本内，计入可及名 |
| 动作簇 | `popover-copy` / `popover-minimize`·`popover-restore` / `popover-close` | 透明底、无方框、16px currentColor；32×32 命中；簇内 4px 间隙 | 6 焦点位顺序见 §20.4 |

**层级规则**：身份（左轨/抓手/钉住/点）→ 标题（主/次）→ 动作（复制/最小化·还原/关闭）三段由左到右权重递减；标题 `flex:1; min-width:0` 吸收剩余宽度并保证超长省略，动作簇 `flex:none` 靠右不被挤压。**动作簇内不设分隔线**，仅以 `--space-4` 与标题区拉开（避免新增视觉噪音；可选细分隔线列 Q17）。顺序固定为 §19.6：`抓手 → 钉住 → ●色点 → 标题(主+次) → 复制 → 最小化/还原 → 关闭`。

### 20.2 尺寸 / 间距 / 颜色 token（全部来自 `ui/tokens.css`）

**尺寸与间距**（计算值由 §16.3 几何 + 令牌推导，不新增几何常量）：

| 项 | 令牌表达式 | 计算值 |
|---|---|---|
| 头栏高 | `calc(var(--btn-height-md) + var(--space-4))` | 40px（最小化 42px，§16.3） |
| 头栏水平内边距 | `var(--space-4)` | 8px |
| 左轨宽 | `var(--space-2)` | 4px（左内嵌，装饰） |
| 抓手 → 钉住 / 钉住 → 点 / 点 → 标题 | `var(--space-2)` | 各 4px |
| 标题 → 动作簇 | `var(--space-4)` | 8px（最小） |
| 动作簇内间隙 | `var(--space-2)` | 4px |
| 身份点直径 | `var(--space-4)` | 8px |
| 图标视觉 / 命中 | 16px / `var(--btn-height-md)` | 16 / 32px |
| 抓手图形 | `var(--space-3) × var(--space-8)` | 6×16px |

**颜色**（解析值仅核对用；权威是令牌身份）：

| 角色 | 令牌 | 解析值 |
|---|---|---|
| 头栏底 | `--color-bg-raised`（不透明） | `#1b2e2a` |
| 容器边框 | `--color-border-strong`（1px，中性） | `rgba(246,237,225,.22)` |
| 左轨 / 身份点 | `--popover-identity` ∈ {`--color-highlight`,`--color-success`,`--color-action`} | `#f2a93b` / `#46c2b0` / `#e4572e` |
| 标题主标签 | `--color-text-primary` + `--fs-h2` | `#f6ede1` / 15px·600 |
| 次级序号 | `--color-text-secondary` + `--fs-xs` + `--font-mono` | `#8fa39d` / 12px |
| 抓手 | `--color-text-tertiary`（仅装饰） | `rgba(246,237,225,.62)` |
| 控件图标常态 | `--color-text-secondary` | `#8fa39d` |
| 控件图标 hover/focus | `--state-hover-fg`（=`--color-text-primary`） | `#f6ede1` |
| 钉住 on | `--state-selected-bg` / `--state-selected-fg` | — / `#f2a93b` |
| 关闭 hover/focus | `color-mix(in srgb, var(--color-danger) 10%, transparent)` + `--color-danger`（§19.3 C3） | ≈`#2f3432` / `#e06c75` |
| 焦点环 | `--color-focus-ring`（2px + 2px offset，全局色不随身份变） | `#f2a93b` |

**头栏染色**：底为不透明 `--color-bg-raised`；身份色**只**由左轨 + 点承担。若采用浅染，走 §16.4 / Q11 推荐的 `color-mix(in srgb, var(--popover-identity) 12%, var(--color-bg-raised))`（合品牌 §3.1⑤ 禁渐变），**签核前不得据此改代码**（Q11 仍 OPEN）。

**新全局令牌**：本节**不新增全局令牌**，全部可从上表令牌推导。条件性候选（仅设计建议、**Lead R1** 后方可入 `ui/tokens.css`，实现不得自造）：`--popover-header-rail-width`（若要把 4px 左轨统一成全局值）、`--popover-title-ordinal-color`（若要固定序号色）；未批准前用本节令牌表达式。

### 20.3 状态矩阵

**A. 生命周期 × 顶栏**（生命周期语义沿用 §3，不改）：

| 顶栏状态 | 头栏底/边框 | 左轨·身份点 | 标题 | 控件 | 备注 |
|---|---|---|---|---|---|
| `hover`（瞬态） | 不透明底 + 1px 中性边框 | 身份色常显 | 主/次全显 | 常态图标，不抢焦点 | 120ms 关闭延时（§3） |
| `unpinned` | 同上 | 同上 | 同上 | 同上 | **外部点击关闭**（D-265 语义不改） |
| `pinned` | 同上 | 同上 | 同上 | `popover-pin-on` + `--state-selected-bg/fg` | `aria-pressed=true` |
| `minimized` | 同上，仅头栏 42px | 左轨·点·标题保留 | 主/次保留 | 换 `popover-restore`；缩放手柄隐藏 | `aria-expanded=false` |
| `dragging` | 同上 | 同上 | 同上 | 指针捕获期不响应点击 | `cursor:grabbing`、z=60（§14.3） |
| `resizable` 叠加 | 同上 | 同上 | 同上 | 右下缩放手柄另有态（§18.3.5） | 不改变顶栏控件 |

**B. 交互 × 控件**（顶栏层精简版，逐图标细则以 §18.4 为准）：

| 交互态 | 按钮底 | 图标色 | 焦点环 | ARIA |
|---|---|---|---|---|
| normal | `transparent` | `--color-text-secondary` | 无 | 稳定名 §19.2；`aria-pressed=false`/`aria-expanded=true` |
| hover | `--state-hover-bg` | `--state-hover-fg` | 无 | 不变 |
| focus-visible | 同 normal/hover | `--color-text-primary` | `2px --color-focus-ring` + 2px | 不变 |
| pressed | `--state-active-bg` | `--color-text-primary` | 无 | 不变 |
| close hover/focus | 10% danger 派生底（C3） | `--color-danger` | 同上 | 不变 |
| pin on | `--state-selected-bg` | `--state-selected-fg` + `popover-pin-on` | 同上 | `aria-pressed=true` |

**状态不只靠颜色**：钉住靠 `popover-pin-on` 实心形状 + `aria-pressed`；最小化靠 `popover-restore` 双叠方 + `aria-expanded`；关闭 hover 叠加底色 + 图标色 + `title`；焦点有 outline。符合品牌 §3.1③。

### 20.4 a11y / focus / forced-colors / reduced-motion

1. **可及名稳定**：逐字保留 §19.2 C2 的六处稳定名（`.cvn-head`=「窗口抓手：按住拖动，Alt 加方向键移动」、pin=「钉住」、copy=「复制详情」、minimize/restore=「最小化」/「还原」、close=「关闭」、resize=「缩放手柄：按住拖动，Alt 加方向键调整尺寸」）；本节**不改名、不新增按钮**。
2. **焦点顺序**（6 焦点位，§19.6）：`.cvn-head`（抓手，`tabindex=0`）→ 钉住 → 复制 → 最小化/还原 → 关闭 → 右下缩放手柄（`hidden` 时跳过）。抓手三点、身份点、左轨均 `aria-hidden`、非 tab stop。
3. **对话框语义**：`role="dialog"` + `aria-modal="false"` + `aria-labelledby` 指向**标题容器**；标题容器文本含主标签与序号（如 `task.create #9`）。点击打开聚焦头栏、hover 不抢焦点、关闭归还焦点（§7.2 / T-0041）。
4. **焦点环**：`:focus-visible` → `2px solid var(--color-focus-ring)` + `outline-offset:2px`，覆盖头栏与全部按钮；恒为全局焦点色，**不随 `--popover-identity`**；禁止无替代地 `outline:none`。
5. **forced-colors: active**：图标 `currentColor` + `forced-color-adjust:auto`；焦点环 `outline-color:Highlight`；左轨/身份点的身份色在强制颜色下会被压平——**身份不是功能信息**，靠 `popover-pin-on` 形状 + `aria-pressed` 承担可辨状态；边框/outline 用 `CanvasText` 保留轮廓；不得靠底色区分状态（§18.5 / §19 C5）。
6. **prefers-reduced-motion: reduce**：头栏与按钮一切 `transition` 降为 0ms；钉住/最小化走**符号直切**（无 rotate/scale/位移）；拖拽位置**无** CSS 过渡（§16.5 / §15.3）。
7. **对比度**：标题 `#f6ede1` on `#1b2e2a` ≫4.5:1；序号 `#8fa39d` ≈5.7:1（AA）；抓手三级色仅装饰；关闭 hover 图标 ≈3.96:1 按**非文本图形 ≥3:1**（§19.3 C3）判定，不声称文本 4.5:1。任何可见文本不低于 4.5:1。
8. **无字符 fallback**：抓手/钉住/复制/最小化/还原/关闭全部走 §18 矢量；不得回退 `⋮`/`📌`/`—`/`▢`/`×`/`复制` 文本或 `@font-face` 字形补丁（D-246 / L13）。

### 20.5 L5 / L6 验收清单（顶栏专项）

**设计门禁（派发前，design-lead 评审；必要时 Lead R1）**

- [ ] 本节与证据只写三处写域内路径；§1–§19 逐字保留、无行内改写；S24–S26 齐全；无产品代码/CSS/测试/todo/任务状态/索引改动；提交带 `Decision:` / `Why:`。
- [ ] 不新增全局令牌（候选仅设计建议 + Lead R1）；身份色值域限三语义令牌；焦点环恒 `--color-focus-ring`。
- [ ] §18 矢量图标、§19 C1–C5、D-265 外部点击语义均未被本节改写；Q11 仍待签核。

**验收 L5（Lead 组织真实 DSH 会话；mock ≠ 真实会话，自报不算）**

- [ ] 计算样式命中 §20.2：头栏 40px（最小化 42px）、1px 中性 `--color-border-strong` 边框、**无橙色整圈 2px 框**、4px 左轨 + 8px 身份点、标题主 15px/600 + 次 12px mono、动作簇 16px 图标/32px 命中/4px 间隙。
- [ ] 六焦点位顺序、稳定可及名、`aria-pressed`/`aria-expanded`、`aria-labelledby` 指向标题容器全部通过；无字符 glyph。
- [ ] 关闭 hover 10% danger 派生底 + 非文本 3:1；`prefers-reduced-motion` 0ms 符号直切；`forced-colors` 下轮廓/形状可辨、身份丢失不造成信息损失。
- [ ] 不回退：D-265 外部点击（仅 pinned 不关）、§15.2 无 guide / `z=49`、§15.3 rAF 拖拽、§16 几何、§17 无 verify、§18 矢量、§19 C1–C5；门禁 L0–L4 由 Lead 亲跑贴输出。

**验收 L6（用户点检，Agent 不得代替）**

- [ ] 用户确认「橙色整圈框/方框图标/扁平标题」已去掉：顶栏是一条安静的栏，身份是点+轨，控件是图标不是盒子；标题主次一眼可辨。
- [ ] 用户确认钉住/最小化/还原/关闭/复制/抓手可辨、hover/焦点/按下/钉住态清楚；拖拽流畅、画布无连线；外部点击行为符合 D-265（仅 pinned 不关）。
- [ ] Q11 头栏染色、Q15 序号语义、Q16 可选分隔线由 L6 / design-lead 收敛；否决/确认只写 `evidence/` 与 `todo/plan.md`；D-239 未关闭前 T-0035 L6 仍记失败。

### 20.6 开放问题（承接 §19.8）

| # | 状态 | 口径 |
|---|---|---|
| Q11 | OPEN（见 §16.7） | 头栏身份表现形式：纯色浅染（§16.4 推荐）vs T-0041 同色渐变；本节默认不透明底 + 左轨 + 点，染色待 design-lead 签核 |
| Q15 | **NEW / OPEN** | `#9` 的语义（窗口实例序号？ID？）——视觉上按次级序号处理；确切来源语义超出本任务范围，需产品确认 |
| Q16 | **NEW / OPEN** | 标题区与动作簇之间是否加 1px `--color-border` 细分隔线——默认**不加**（仅 `--space-4` 间距），L6 可复核 |
| Q1 / Q3 / Q4 / Q5 | 默认，待 L6 | 维持 §14.4 / §19.8，本节未改 |
| Q2 | OPEN | 跨进程位置/尺寸持久化仍不做（D-236 Q22） |
| Q7 | RESOLVED by D-240 | z map 保留，唯 `guides=49` 退役 |
| Q6 | RESOLVED by D-245 / T-0045 | 复制保留、核验删除、连线永久去掉 |

### 20.7 决策留痕（L10）

```
Decision: D-269 授权下由常驻成员 header-art-designer（T-0067）在 ADR-0030 追加 §20——只重做悬浮小窗顶栏构图/层级：以 1px 中性 --color-border-strong 容器边框 + 4px --popover-identity 左轨 + 8px 身份点替代截图橙色整圈 2px 框；抓手/钉住/身份点/标题/复制/最小化·还原/关闭按「身份区→标题区→动作簇」三段分组并固定 §19.6 顺序；标题拆主标签(task.create)+次级序号(#9)两层；动作簇改无可见方框的扁平 32×32 命中 + 16px §18 矢量图标（关闭 hover 沿用 §19.3 10% danger）。给出顶栏尺寸/间距/颜色令牌（全部来自 ui/tokens.css、不新增全局令牌）、生命周期×顶栏与交互×控件双状态矩阵、6 焦点位顺序/稳定可及名/forced-colors/reduced-motion/对比度规则与 L5/L6 清单。SUPERSEDE S24/S25/S26；§1–§19 逐字保留；不改 tools 列表/详情正文/多窗管理器/D-265 外部点击语义。
Why: 用户 D-266 明确只要求重做顶栏 UI，D-269 授权重新招募；截图中的橙色整圈框、点阵抓手、方框图标与方框按钮视觉噪音大、层级不清，是两次 L6 否决后仍未解决的顶栏问题。按 D-237/L13 对顶栏做革命式重构而不在旧框上补色；按 §16/§18/§19 复用既有令牌与已签核矢量，避免重演「照抄/字符 glyph/新令牌」错误；按 D-246 不用字符 fallback；按验收阶梯 L5 真实会话与 L6 用户点检不由 Agent 代替，D-239 未关闭前 T-0035 L6 仍记失败。
```

## 21. §20 的评审前置修正（append-only）：REV-T-0067 C1–C5 / Q11·Q15·Q16 收敛 / T-0072，2026-11-29

> **状态**：现行口径（§20 的**评审前置修正层**）。**§1–§20 全文逐字保留为历史原文，未删改、无行内改写**；§20 的 S24/S25/S26 与 §13–§19 的既有 SUPERSEDE 标记继续有效。本节只以显式 `SUPERSEDES` 覆盖 §20 中下列**事实性错误**与**会误导实现的表述**，未列出的内容一律不变。
> **来源**：[`.chorus/reviews/REV-T-0067-design-lead.md`](../../.chorus/reviews/REV-T-0067-design-lead.md)（`verdict=approve_with_conditions`；条件 C1–C5；非阻塞 N1–N8；MUST RULE：Q11 / Q15 / Q16）；Lead 派发 T-0072（writeScopes 仅本 ADR 与该证据）。
> **证据**：[`../../evidence/AGENT-UI-ANNOTATIONS-001/popover-header-redesign-reassign-d267.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/popover-header-redesign-reassign-d267.md) §T-0072（修改依据、C1–C5 逐条闭合、仍 OPEN 项、L5/L6）。
> **定位**：本节是**文档修正记录**，不是实现批准、不是 L5/L6 结果、不关闭 T-0067 / D-239 / D-266 / D-269。C3 / C4 / C5 的**实现侧**要求与 C1 / C2 的全部内容仍须在派发单与实现提交逐项满足；L5 真实会话与 L6 用户点检仍由 Lead / 用户执行，Agent 不代替。

### 21.0 SUPERSEDE 索引（本节覆盖点）

| 标记 | 来源 | 被覆盖的读法 / 表述 | 现行口径 | 详见 |
|---|---|---|---|---|
| S27 | C3 / N-§20.3 | §20.3 表 B 的 `pressed` 行「按钮底 `--state-active-bg`」被读成**含关闭按钮**的现行矩阵（`.cvn-close` 无 `:active`，仅 10% danger 的 `:hover/:focus-visible`） | 关闭按钮**没有** pressed 底色；`--state-active-bg` 只适用于 `.cvn-btn`/`.cvn-pin`；若要给关闭按钮加 pressed，属**新决策**，不得由实现自行补 | §21.1 |
| S28 | C5 / N-§20.5 | §20.5「未做清单」把 §20 读成整体纯文档变更 | 顶栏 **16px 图标网格**不是本批变更（`markup.js` 现行即 16px 视觉），**去盒化（透明底 + 无可见方框）才是真正的运行时视觉变更**，并连带 `popover-copy` 的观感/几何复核 | §21.2 |
| S29 | C2-a | §20.1 / §20.2 的 4px 左轨被读成**新几何值** | 4px 身份条在 **§16.3 早已定稿**（`左侧内嵌 var(--space-2)`）；§20/§21 只是把它落成可见载体，不是新值 | §21.3 |
| S30 | C2-b | §20.2「头栏底为不透明 `--color-bg-raised`」被读成**已批准的不透明底口径** | Q11 **仍 OPEN**；现行 `shell.css` 的 12% 浅染是**待迁移实现态**，既不是已批准的最终态，也不得被读成 '§20 已改为不透明底' | §21.4 |
| S31 | C2-c / Q15 | §20.6 Q15「`#9` 的语义…超出本任务范围，需产品确认」 | Q15 **RULED by design-lead**：`#9` 是 `createSeq` 链产生的**窗口实例序号**；视觉保持次级序号，主标签不动 | §21.5 |

**明确不覆盖（继续强制）**：§19.6 顺序与计数（6 焦点位）；§19.2 C2 六处稳定可及名；§19.3 C3 关闭 hover 10% danger；§19.4 C4 16px 光学版；§19.5 C5 迁移增量；§19.1 C1 tracked 运行时权威；§18 全部矢量定义与一态一符号；§16 全部令牌/几何与 Q8–Q11 状态；§15.2 无 guide / `z=49` 退役；§15.3 rAF 拖拽；§17 核验整项删除；§14 文件计划与 CSS 棘轮（`shell.css` 冻结实测 1988 行 / `\n` 计数，只许减不许增）；§14.3 z map；§3 五态；**D-265 外部点击语义（只有 pinned 不被外部点击关闭）**；tools 列表、详情正文、多窗口管理器逻辑。

### 21.1 C3 — 关闭按钮没有 pressed 态（SUPERSEDES S27）

- **⚠ SUPERSEDES**：§20.3 表 B 的 `pressed` 行在**关闭按钮**上被当作现行矩阵的读法。表 B 其余各行（normal / hover / focus-visible / close hover·focus / pin on）与 `.cvn-close` 现状一致，**不改**。
- **现行（C3）**：
  1. `.cvn-btn` / `.cvn-pin` 的按下态是 `--state-active-bg`（现行 `shell.css` 已有 `:active` 规则）；**关闭按钮没有 `:active` 规则**，只有 `:hover` / `:focus-visible` 的 `color-mix(in srgb, var(--color-danger) 10%, transparent)` 底 + `--color-danger` 图标色。
  2. 因此 §20.3 表 B `pressed` 行现行口径为：**「pressed — 仅 `.cvn-btn`/`.cvn-pin`（含复制、钉住、最小化/还原）；关闭按钮无 pressed 底色」**。
  3. **若实现要给关闭按钮补 pressed 态，属新决策**：须写明底色（只能是既有状态令牌或 §19.3 已批准的 10% danger 派生，不得升级百分比）、写进派发单、并在 L5 与 L6 逐项点检；未立项前实现**不得**自行补规则。
  4. 本节只更正文档，**不改 CSS**（写域限制）；实现提交须回报该行是「补规则」还是「维持无 pressed」。
- **与本条无关的回退检查**：`--state-active-bg` 仍用于 `.cvn-btn`/`.cvn-pin`；§18.4 的 pressed 行不受影响。

### 21.2 C5 — 「未做事项」补充：16px 视觉不是本批变更，去盒化才是（SUPERSEDES S28）

- **⚠ SUPERSEDES**：§20.5 与证据 §T-0067「未做事项」给人「§20 整体为纯文档变更」的读法。
- **现行（C5）**：
  1. **不是本批变更**：顶栏控件 **16px 图标视觉**——`markup.js` 现行即用 `getPopoverIcon(name, 16)`（缩放手柄 8px），`icons.js` 的 16px 光学版（§19.4 C4）已交付。故「16px 矢量/命中 32×32」网格本身是**现状**，§20 只是把它写成规范。
  2. **是本批真正的运行时视觉变更**：**去盒化**——把 `.cvn-btn`/`.cvn-pin` 的 `1px var(--color-border-strong)` 边与不透明底改为无可见方框的透明底，只靠状态底色区分（§20.0 S26 / §20.1 动作簇行 / §20.3 表 B normal 行 `transparent`）；**标题拆主次两层**（`#9` 由与主标签同层同色改为次级 12px mono secondary + `--space-2` 间隔，§20.0 S25）；**4px 左轨**落成可见载体（§20.1 chrome 行）。
  3. 连带项：`popover-copy` 在去盒化后与其余按钮同观感，其**几何**仍须逐字复用 §18.3.6 / §19.4 的已签核 16px 光学版（禁止重画第二套形）；去盒化**不得**顺带改动图标路径或描边。
  4. 本批新增的**派生令牌表达式**不得超过既有令牌 + §16.1 局部变量 + §19.3 已批准的 10% danger 派生；任何新全局令牌仍须 Lead R1。

### 21.3 C2-a — 4px 身份条不是新几何值（SUPERSEDES S29）

- **⚠ SUPERSEDES**：把 §20.1「4px 左轨」读成 §20 新引入几何常量的读法。
- **现行（C2-a）**：**§16.3 早已定稿「身份条 = 左侧内嵌 `var(--space-2)` = 4px，窗口 chrome」**；§16.4 亦已把「边框、身份点、头栏染色、缩放手柄从 `--popover-identity` 派生」列为令牌映射。§20/§21 的 4px 左轨是**落实该几何**，不是新值，也不是新令牌；实现不得为它引入 `--popover-header-rail-width`（该候选仍在 §20.2 中未被批准，须 Lead R1）。全头栏高、`aria-hidden`、不承载功能信息，均同 §16.3 / §20.1。

### 21.4 C2-b — Q11 仍 OPEN；12% 浅染是待迁移实现态（SUPERSEDES S30）

- **⚠ SUPERSEDES**：把 §20.2「头栏底为不透明 `--color-bg-raised`」读成 Q11 已定案、或把现行 12% 浅染读成已批准最终态的两种读法。
- **现行（C2-b）**：
  1. **Q11 保持 OPEN**（§16.7 状态不变）。§16.4 的「优先纯色浅染 `color-mix(in srgb, var(--popover-identity) 12%, var(--color-bg-raised))`」是**§16 当时的推荐**；它现在体现在 `shell.css` 的 `.cvn-head` 背景上，属**待迁移的现行实现态**——既不是本轮批准的新口径，也不能被写成「Q11 已按不透明底签核」。
  2. **design-lead 的设计意见（推荐，非批准）**：最终态采用**不透明头栏底 + 4px 左轨 + 8px 身份点**，即身份只由 rail/dot 承担，头栏底回 `--color-bg-raised`。理由：与 §20.1「一条安静的窗口栏、身份是点不是框」的层级意图一致，避免「头栏染色 = 身份色 = 焦点色」三种身份信号挤在同一个 40px 带内。
  3. **在 Q11 真正裁决前**：实现按 §20.2 的默认（不透明底 + 左轨 + 点）落地时，须在派发单显式写明「Q11 未决 → 暂不染色」，并把「是否保留 12% 浅染」作为 L5 计算样式核对项与 L6 用户点检项；**决策权在 Lead + 用户，不在实现者**。
  4. 若 L6 最终选择保留浅染，则须走 append-only 更正并重新核对 `--popover-identity` 12% 与身份点/左轨同色是否造成层级重复；不得就地改百分比。

### 21.5 Q15 RULED — `#9` 是 `createSeq` 链的窗口实例序号（SUPERSEDES S31）

- **⚠ SUPERSEDES**：§20.6 Q15「`#9` 的语义…确切来源语义超出本任务范围，需产品确认」。
- **现行（Q15 = RULED by design-lead）**：
  1. **来源已成文**：标题由 `markup.js` 用 `record.ordinal` 渲染为 `名称 #<ordinal>`（`const ordinal = record?.ordinal;` / `` title = … + (ordinal ? ` #${ordinal}` : '') ``）。该 `ordinal` 是 `manager.js` 在开窗时经 `ids.js` **`nextOrdinal(toolId)`** 每 tool 单调递增分配、并与 `nextCreateSeq()` 一起写入 `record` 的**窗口实例序号**——同一 tool 的多个窗口依次为 `#1`、`#2`……关窗不回退、进程内不复用。
  2. **`#9` 不是任务 ID、不是 createSeq**：`createSeq` 是进程级单调计数，只用于生成 `titleId`（`cvn-title-<slug>-<createSeq>`，供 `aria-labelledby` 配对的唯一 DOM id），**不直接显示**。视觉上 `#9` 只能读作「该 tool 的第 9 个实例窗口」。
  3. **视觉处理不变**：`#9` 保持 §20.1 的**次级实例序号**（`--fs-xs` 12px / `--font-mono` / `--color-text-secondary` / `tabular-nums` / 与主标签间隔 `--space-2`）；**主标签（tool 名）不动**。
  4. **可及性边界**：把序号纳入标题容器文本（进而进 `aria-labelledby` 的对话框名）是 **DOM 变更**，必须写进派发单；无论纳入与否，§19.2 C2 六处稳定可及名一字不变。
  5. **不改语义**：本节只裁定 `#9` 的**含义与视觉归属**，不改窗口 id 规则（`windowIdFor(toolId, ordinal)`）、不改 `smallestFreeSlot` 的摆放序号（`windowOrdinal`，管理器内部用，**不上 UI**）、不改多窗口管理器逻辑。

### 21.6 Q16 OPEN — 默认不加分隔线

- **现行（Q16）**：**维持 OPEN**。标题区与动作簇之间默认**不加** 1px `--color-border` 分隔线，仅以 `--space-4`（8px）拉开间距（§20.1 / §20.2）。若 L6 认为过近，走 append-only 更正加线，**不得在实现里就地加**。

### 21.7 C1 / C2 实现派发前置（原样保留，硬前置）

> 本节把 REV-T-0067 的 C1 / C2 原样固化进 ADR，供派发单逐项引用；**不是**实现批准。

**C1 — 运行时权威落 tracked `src`（MUST）**

1. `artifacts/brand/ui/popover-header/**`（README / spec / preview）被 `.gitignore` 的 `artifacts/*` 覆盖，在 fresh clone 不存在、不可 diff，只能是**设计参考 / 评审源**，**不是运行时权威**。
2. 实现提交必须把顶栏构图的**结构与类名**落在 tracked 模块（沿用 §19.1 C1 (a) 的先例 `src/desktop/renderer/ui/icons.js` 的 `POPOVER_ICONS`：§18.3 锚点 + source SHA-256）——三段式包装、4px 左轨、8px 身份点、独立序号元素、动作簇容器；**运行时零 `artifacts/` 路径读取**。
3. **§20 / §21 不新增任何图标资产**：头栏 8 个控件（grip / pin / pin-on / minimize / restore / copy / close / resize）全部已在 `POPOVER_ICONS`，因此**不需要新的 source SHA-256**；实现提交必须**显式声明**这一点，不得留审计空洞。
4. **4px 左轨用真实元素**（或被 `.cvn-head` padding 让位），**不用 `::before`/`::after`**：伪元素与 §19.5 C5 已命令删除的 `.cvn-pin.is-on::after` 同类，且会与 forced-colors 轮廓、pressed 底色互相打架。
5. **`titleId` → `aria-labelledby` 链路不变**：`titleId` 必须继续落在 `aria-labelledby` 指向的容器上（现 `markup.js` 的 `id="${titleId}"` 与 `aria-labelledby="${titleId}"` 配对）；标题容器内新增序号元素不得拿走该 id。

**C2 — 派发单必须写明的三处表述**（已由 §21.3 / §21.4 / §21.5 落进本 ADR，派发单仍须逐条引用）

- (a) 4px 身份条是 §16.3 既定几何的落实，**不是新值**；
- (b) Q11 未决 → 实现**暂不染色**（现行 12% 浅染为待迁移状态，不是已批准口径）；
- (c) `#9` = 窗口实例序号（Q15 RULED）；把序号纳入 `aria-labelledby` 属 DOM 变更，须进派发单。

**C4 — 冻结预算（`.cvn-*` 在 `shell.css`）**

- `shell.css` 为冻结文件（只许减不许增，L12）；去盒化须是**净减或持平**的就地改写（删 1px 边框与不透明底、`background: transparent`），不得借机新增规则块；实现前后用仓库 pin 工具各测一次并回报两个测量值（同一工具、同一口径）。
- 口径提示（本轮实测，**不是** pin 工具的权威值）：`shell.css` 的 `\n` 行数为 **1988**；仓库文档中 1989 / 1995 / 1991 等字面量并存，实现者须先确认 API 承认的行数口径（`split('\n')` 末尾残段计法等）再记录数字，不得用任一口径的 '看起来没变' 代替实际测量。

### 21.8 仍 OPEN / 仍未做

| 项 | 状态 | 口径 |
|---|---|---|
| Q11 头栏染色 | **OPEN** | 见 §21.4：设计侧推荐不染色；现行 12% 浅染为待迁移状态；决策权 Lead + 用户（L6） |
| Q16 分隔线 | **OPEN** | 见 §21.6：默认不加，L6 可复核 |
| C1 运行时权威 | **派发前置（未落地）** | 见 §21.7；实现提交逐项回报 |
| C2 三处表述 | **ADR 侧已落（§21.3/§21.4/§21.5）** | 派发单仍须逐条引用 |
| C3 关闭 pressed | **ADR 侧已更正（§21.1）** | 实现侧须回报「补规则（新决策）」或「维持无 pressed」 |
| C4 预算 | **ADR 侧已写（§21.7）** | 实现前后实测并回报 |
| C5 变更性质 | **ADR 侧已更正（§21.2）** | 证据 §T-0067 未做清单由 §T-0072 补齐 |
| L5 真实会话 | **未做** | Lead 组织；mock ≠ 真实会话，自报不算 |
| L6 用户点检 | **未做** | 用户 only；D-239 未关闭前 T-0035 L6 仍记失败 |

### 21.9 决策留痕（L10）

```
Decision: T-0072 / REV-T-0067 C1–C5 在 ADR-0030 追加 §21 作为 §20 的评审前置修正层（append-only，§1–§20 逐字保留）：S27 更正 §20.3 pressed 行——关闭按钮无 pressed 底色（.cvn-close 无 :active），--state-active-bg 仅适用于 .cvn-btn/.cvn-pin，补 pressed 属新决策、须进派发单与 L5/L6；S28 更正 §20.5 未做清单——16px 图标视觉不是本批变更（markup.js 现行即 16px），去盒化（透明底/无可见方框 + 标题主次分层 + 4px 左轨落成可见载体）才是真正的运行时视觉变更，并连带复核 popover-copy 观感而几何仍复用 §18.3.6/§19.4 已签核光学版；S29 声明 4px 身份条是 §16.3 既定几何（左侧内嵌 var(--space-2)）的落实而非新值；S30 维持 Q11 OPEN 并写明 design-lead 推荐不染色（不透明底 + 轨 + 点）、现行 shell.css 12% 浅染是待迁移实现态而非已批准口径、染色决策权在 Lead + 用户；S31 裁定 Q15 RULED——#9 是 ids.js nextOrdinal(toolId) 产生并被 manager.js 写入 record 的窗口实例序号（非任务 ID、非 createSeq；createSeq 只生成 titleId），视觉保持次级实例序号、主标签不动、纳入 aria-labelledby 属 DOM 变更须进派发单；Q16 维持 OPEN 默认不加分隔线；C1/C2 原样固化为派发硬前置（运行时权威落 tracked src 沿用 POPOVER_ICONS 先例、§20/§21 不新增图标资产须显式声明、零 artifacts 读取、4px 左轨用真实元素不用伪元素、titleId→aria-labelledby 链路不变）。§1–§20 逐字保留；不改产品代码/CSS/测试/todo/任务状态/索引；不改 tools 列表/详情正文/多窗管理器/D-265 外部点击语义；不新增全局令牌。
Why: REV-T-0067 判 approve_with_conditions 并明确要求 C1–C5 与 Q11/Q15/Q16 在派发前收敛；§20.3 的 pressed 行对关闭按钮不成立属事实性错误，若不更正会让实现者或 L5 把 '矩阵写错' 当成 '实现 bug'，或反过来就地补规则绕过决策；§20.5 的未做清单若维持原样会让评审误判 '§20 整体只是文档'，而真实风险集中在去盒化这一处可见变更；Q11 若被读成已定案，会在无人批准的情况下把现行 12% 浅染迁到不透明底；Q15 的 '#9 语义未知' 与 ids.js/manager.js 的既有实现矛盾，继续 OPEN 只会让同一字段在 L5 反复被质询；C1 若不落 tracked src，gitignored 设计目录会在 fresh clone 中消失，重演 §19.1 C1 已裁定的权威缺口。按 D-237/L13 不做兼容层，按 D-242/§16.1 不新增全局令牌、升级须 Lead R1，按 L10 在提交内留 Decision/Why，按验收阶梯 L5 真实会话与 L6 用户点检不由 Agent 代替，D-239 未关闭前 T-0035 L6 仍记失败。
```
