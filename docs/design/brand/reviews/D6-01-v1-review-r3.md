# D6 复审（r3）：01-v1 外环平滑度修复

> **状态**：轻复审（2026-11-17，v1.2 平滑度修复后），**verdict = approve（通过）**；资产层可交用户 L6 点检，**不是发布态**。
> **评审人**：design-lead（设计小组 Art Director）。
> **前序**：[`D6-01-v1-review.md`](D6-01-v1-review.md)（r1，request-changes F1–F4）、[`D6-01-v1-review-r2.md`](D6-01-v1-review-r2.md)（r2，approve）。
> **评审对象**：task-19 修复后的 [`../final/01-refrain-c/`](../final/01-refrain-c/README.md)（v1.2）。
> **触发**：用户反馈「外环棱角顿挫，不够圆润」；本评审只审平滑度 + 回归，不重画资产。
> **依据**：[`../brief.md`](../brief.md) §2.2/§4/§5/§8；r2 通过的资产基线；0010 §6。
> **独立性**：不采用 visual-designer 的 README/前后对比图自述；以下用 SVG 路径解析、解析几何曲率、自有 4×/8× 放大与像素统计独立复测。
> **不做**：不改资产/代码/契约、不打印 key、不 git commit；临时对比图在 `reviews/_tmp/`，审后删除。

```yaml
reviewer: "design-lead"
task: "task-20"
verdict: approve
checklist:
  acceptance: pass   # 平滑度修复成立；几何/16px/尺寸/ICO/preview 回归通过
  evidence: pass     # SVG 路径可解析、PNG/ICO 可复核、前后对比图存在
  scope: pass        # 只动 brand/final 资产与 tools；未改代码/契约
  gate: pass         # 全尺寸/ICO/preview 已重出；20px 六组仍齐
  regression: pass   # 几何参数、色值、透明角、ICO 帧一致性、docs 无 DSH 均复测
```

## 0. 结论（TL;DR）

**approve**：v1.2 的平滑度修复**成立**，1024/512/256/128 外轮廓无可见折点/多边形棱面；SVG 主母版已改为**真正的三次 Bézier 曲线**（320×C + 1×L，无折线多边形）；几何/构图/16px 光学版/全尺寸/ICO/preview 回归通过。

- **通过**：SVG `M … C…`（320 C + 1 L）与 16px 光学 SVG（180 C + 1 L）；解析法线轮廓 + C1 宽度剖面；1024 起 4×（小尺寸 8–24×）超采样后 LANCZOS；自有 4×/8× 放大确认外弧平滑；`preview/preview-smoothness-before-after.png` 作为前后对比证据存在且可信。
- **保留**：01-v1 的厚 C（起笔 158）、大开口（实测 83–84°，与 r2 相同）、厚短钩（宽 43，钩弧 −300°→−318°）、双点（位置/半径精确不变）、平切端（未改圆头）、16px 光学版（参数不变、仍清晰）。
- **无必须修项**；可后续见 §7（README 两处旧数字/措辞同步、brief 例外记录、可选端部微圆角、可选严格 C2 曲率）。

**结论：可以交用户 L6 实机点检**（四场景仍属 L6，需 S1 接入后由用户完成）。

## 1. 评审范围与方法

- **对象**：v1.2 全目录（README、根 SVG/PNG、`master/` 7 SVG、`exports/` 54 PNG + 2 ICO、`preview/` 4 图 + 根 `preview.png`、`tools/render_assets.py`）。
- **方法**：解析 SVG path 命令（M/C/L/Z/A 计数）；读取 `render_assets.py` 的几何/超采样/Bezier 转换实现；用解析轮廓计算曲率与宽度剖面连续性；自有 4×/8× NEAREST 放大检查 1024/512/256/128 外弧与钩部；与 01-v1 并排；全尺寸/ICO/20px/色值/透明角/预览回归；docs DSH 扫描；grep 无 key。
- **未做**：Windows 实机四场景/高对比/安装包（用户 L6，S1 后）；商标检索（用户/Lead）。

## 2. 平滑度修复验证（核心）

| 检查项 | 结果 | 证据 |
|---|---|---|
| SVG 是否真曲线（不是 L 折线） | ✔ | `icon-master.svg` path：**M×1 / C×320 / L×1 / Z×1 / A×0**；16px 光学 SVG：M×1 / **C×180** / L×1 |
| 轮廓生成方式 | ✔ | `spiral_stroke_outline()` 用**解析切线/法线**偏移（不再相邻点差分），1600 段（≈0.17°/段） |
| 宽度剖面连续性 | ✔ | `smoothstep` 两段（158→118、118→43）在 −300° 衔接处两侧导数→0（数值验证：w=118.0000 连续，dw/dt 两侧均趋于 0） |
| 渲染抗锯齿 | ✔ | v1.2 超采样：≤24px 24×、≤64px 12×、≤256px 8×、>256px 4×，再 LANCZOS（v1.1 在 1024 为 1×，是折面主因） |
| 1024 外弧 4× 放大 | ✔ 无可见折点/多边形棱面 | 自有 `r3-1024-left-4x.png`（左侧外弧）；`preview-smoothness-before-after.png` 行 A 前后对比 |
| 512/256/128 外弧 8× 放大 | ✔ 平滑（仅正常像素级 AA/量化） | 自有 `r3-arcs-512-256-128-8x.png`；前后对比图行 C |
| 钩部连接 | ✔ 切线连续、4× 目视无折点 | 自有 `r3-1024-hook-4x.png`；曲率计算见下 |
| 前后对比证据 | ✔ 存在且为自有资产 | `preview/preview-smoothness-before-after.png`（sha256 `43a252b8…`，1500×2000，含 1024 2×、512/256/128 同区域、折点说明） |

**曲率连续性的如实说明（非缺陷）**：
- 轮廓**切线（G1）连续**，视觉上无折角；标签可写「平滑」。
- 严格 **C2 不成立**：宽度剖面 C1 但非 C2，在 −300° 钩部起点外轮廓曲率有约 0.008→0.018（1/px）的快速过渡（约 4px 内），但对切线角的影响约 1°，4× 目视不可见，不构成「顿挫」。README 自述也只声称 C1（未过度声明），可接受。
- 若未来要求数学意义上的严格 C2（非必要），可用全段单一平滑宽度函数或匹配二阶导；列为可选（§7），不影响本次通过。

## 3. 与 01-v1 的忠实度 / 构图保持（回归）

| 特征 | v1 / r2 基线 | v1.2 r3 | 判定 |
|---|---|---|---|
| 厚 C 起笔宽度 | 158 | 158（t=0 精确） | ✔ 不变 |
| 大开口 | r2 实测 83–84° | 实测 **83–84°**（射线法，跨越 0° 修正） | ✔ 不变（v1 约 67–70°，r2 已接受） |
| 厚短钩 | 钩尾 43、钩弧 −300°→−318° | 同参数；−310° 处径向厚约 72px@1024 | ✔ 不变 |
| 双点 | 朱砂 (622,446) r74；琥珀 (546,610) r46 | 完全一致（脚本常量未改） | ✔ 不变 |
| 平切端 | 平面径向端 | 保留：路径为 1×L + 1×Z 两条直切边，**未改圆头** | ✔ 符合 task-20 第 3 条 |
| 整体比例 | C 外径/位置 | 中线中心 (500,510)、半径 300→252 未变 | ✔ 不变 |
| 与 v1 并排 | — | 厚 C + 双点 + 深底 + 右下厚短钩同图腾（`r3-v1-vs-final` 并排） | ✔ 未走样 |

> 平滑化使主弧中段宽度有约 2–3px 的剖面微调（线性→smoothstep 所致，例：−180° 约 136px，线性约 137–140px），不改变视觉重量，可接受。

## 4. 16px 光学版（检查 #2）

- 几何参数未改（16 单位网格、C 半径 4.3/4.4、笔画 2.4px、开口 120°、单点、无钩尾）；v1.2 仅同步了平滑渲染路径。
- 16px 真实像素 ×24 放大：C 形、断口、红点清晰；无新的糊边/缺口；20/24px 同光学几何（ICO 20 帧 == PNG 20，像素级一致）。
- 与 r2 相比 16px 文件 hash 变化（平滑渲染所致），但可读性判定仍通过。

## 5. 全尺寸 / ICO / preview / F4 回归

| 项 | 结果 |
|---|---|
| PNG 全尺寸 | ✔ 54 张；dark/light 各 10 档（1024/512/256/128/64/48/32/24/20/16），mark 各 9、mono 各 8；20px 六组齐全（dark/light/mark-dark/mark-light/mono-white/mono-black） |
| `.ico` | ✔ app 9 帧（16/20/24/32/40/48/64/128/256）、tray 4 帧（16/20/24/32）；**每帧与对应 dark PNG 像素级相同**（16/20/24/32/48/64/128/256 全 True） |
| 满版 tile / 圆角外透明 | ✔ 四角 alpha=0（16/20/32/48/64/128/256；24px=3 为圆角 AA，已知）；边中 alpha=255；tile rx=230 |
| 纯平色 / 色值 | ✔ 不透明像素仍仅 4 个品牌 hex（`#10201D/#F6EDE1/#E4572E/#F2A93B`）；亮底次点 `#1B2E2A`；无渐变/文字 |
| 透明 mark / 单色 | ✔ mark 透明无 tile；mono 纯白/纯黑、透明底、断口不闭合 |
| preview 重出 | ✔ `preview.png` = `preview/preview-overview.png`（同一 hash `e8f03720…`）；mark 明暗配对、全尺寸含 20px、五维文字表保留；新增平滑度前后对比图（在 `preview/`，属自有资产） |
| docs 无 DSH 位图（F4） | ✔ `docs/design/brand/final/` 递归文件名扫描 dsh/deepseek 为空；位图对照图仍在 gitignored 的 `artifacts/brand/final/01-refrain-c-dsh-compare.png` |
| 无 key / 无网络 | ✔ 脚本 grep 无 `sk-*` 密钥模式/`api_key`/`Authorization`/`Bearer`/API URL；渲染不联网、不读 `.env` |
| root 副本一致 | ✔ 根 `icon-master.svg` == `master/icon-master.svg`；根 `icon-master-1024.png` == `exports/01-refrain-c-dark-1024.png` |

## 6. 结论

- **verdict：approve**。用户反馈的「外环棱角顿挫」在资产层已被修复：几何上是解析轮廓 + 真 Bézier + 高倍超采样；视觉上 1024/512/256/128 的外弧无可见折面（自有放大检查 + 前后对比图），且没有为了圆润而改动厚 C/大开口/厚短钩/双点/平切端/16px 光学版。
- **无必须修项**。以下为可后续优化（非阻塞）。

## 7. 可后续（C 级，不阻塞）

- **C1（README 文档同步，建议顺手修）**：README §2「开口朝右约 64°」仍是旧数字，v1.2 实测 **83–84°**（预览图文字已更新，README 未同步）；README §0/v1.2「修复前 260 段/0.17°」把「修复前段数」与「修复后每段角度」混写，应为「修复前 260 段（≈1.06°/段）→ 修复后 1600 段（≈0.17°/段）」。
- **C2（brief 例外记录，沿用）**：brief §4.1「图标最多 3 色」vs 成品 4 色、§4.2「主笔画 96–128px」vs 起笔 158——属用户选定 v1 优先，应在 brief 记例外，不改资产。
- **C3（可选审美）**：平切端的两个尖角在 1024 4× 下可见（属平切规格，非外环折面）；若用户 L6 认为端部也「顿挫」，可加 1–2px 端部圆角（仍非全圆头）后快速重出——属用户选择，不阻塞。
- **C4（可选数学）**：如需严格 C2 曲率（当前不需要），可把两段 smoothstep 换为全段单一二阶连续宽度函数；当前 G1 已足够、无可见问题。
- **C5（沿用）**：S1 稳定别名、实机四场景/高对比/安装包 + 16px 实机 + 用户 L6 点检；单字母 C 商标近似检索（用户/Lead）。

## 8. 是否可交用户 L6

**可以。** 资产层平滑度修复成立、回归通过；但仍只确认到**资产文件层**——任务栏/Alt-Tab/窗口标题/关于页四场景 + 高对比主题 + 安装包图标需 S1 桌面壳接入后由**用户**点检（验收 L6，Agent 不替代）。交付时建议提醒用户重点看：① 任务栏 32/48px 的 C 外弧是否已圆润；② 48/64px 厚短钩观感；③ 若对平切端尖角有意见，可选用 1–2px 端部圆角（C3）。

## 9. 证据

**r3 关键 sha256**

| 资产 | sha256 |
|---|---|
| `master/icon-master.svg`（= 根副本；320×C + 1×L） | `647880f239d030086cd0c6bf02649a9abad5d5c14045216595c969f45018b318` |
| `exports/01-refrain-c-dark-1024.png` | `82726a6e2a5cda04ecb49a90490992777012bed1b8d1b27c7fdca246b790cad4` |
| `exports/01-refrain-c-dark-512.png` | `8bbce88219fc3acfdae5bebcef130dde15a7f15b6f2811984bfc05b11991bf46` |
| `exports/01-refrain-c-dark-256.png` | `c7b62d3a497d86d902aee5a37d434446835bd0f3cfcca844c4065292b204f44b` |
| `exports/01-refrain-c-dark-128.png` | `fe43a716e00d1d0b1ba3c7f98a4c7d66bbb1ed5468ec6637cad14394fc83d2a2` |
| `exports/01-refrain-c-dark-16.png` | `92ef1eb1842d2d9cdc1febb29c1974ae34559201498f57d310f33eb9035b0aed` |
| `exports/01-refrain-c-dark-20.png` | `72cca068214bbb90dea3f042ab1cc4e99a5b29fddc16f02c460365f87b983cd4` |
| `exports/01-refrain-c-app.ico` | `107af362b5182d32e6bef79e208d6b9a4bafdded40d73860a1e9e0c8f72b52cd` |
| `exports/01-refrain-c-tray.ico` | `9fcb253c0d1fd916bc18fdd65d56bc7e611d88f2ff8cfa0875258b3de9d52e0c` |
| `preview/preview-overview.png`（= 根 `preview.png`） | `e8f037205b5a9b677111dd23df2f1612426288c6739287b1bfb891ea070064d6` |
| `preview/preview-smoothness-before-after.png` | `43a252b87c32e084ee4def847d600e62d130205a1c556e9ead4b9ef2abedbd23` |

**复测方法**：解析 SVG path 命令；读取渲染脚本实现（解析法线、smoothstep、Catmull-Rom→Bézier、4–24× 超采样）；解析轮廓数值曲率/宽度连续性；Pillow/NumPy 像素统计（四角 alpha、颜色直方图、开口射线法、钩部径向宽）；ICO 逐帧解析并与 PNG 比对；自有 4×/8× NEAREST 放大图（评审后删除）；docs 文件名递归扫描；grep key/网络标记。

**未验证（如实披露）**：Windows 实机四场景/高对比/安装包、资源管理器逐档 .ico 目视（仅格式层 + 像素比对）、商标、用户审美。

## 10. 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-17 | v1.0 | 初版：v1.2 外环平滑度修复复审；verdict approve；平滑度/曲率/回归/16px 通过；C1–C5 可后续 | design-lead |
