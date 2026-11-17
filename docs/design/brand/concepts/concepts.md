# D3 概念说明与生图提示词（4 方向）

> **用途**：记录每个图标概念的方向依据、几何构成、色值、16px 处理、风险与**概念阶段生图提示词**；供设计小组/design-lead 评审，以及用户理解「为什么长这样」。
> **依据**：`docs/design/brand/brief.md` v0.1 §3（方向 C/B/D/A/E）、§4（视觉语言）、§5（尺寸约束）、§6（生图纪律）；视觉参考见 `artifacts/brand/refs/visual-references.md`。
> **纪律**：概念板全部为**自绘矢量几何**（Pillow + 手写 SVG），**不是 AI 生图**；下列提示词只用于「若用户提供生图 API，做气质/构图发散」，任何 AI 输出都必须由视觉设计师矢量重绘，**不得直接当最终图标**（brief §6.3）。

## 1. 共同设计规则（4 版一致）

| 项 | 规则 |
|---|---|
| 色板 | 全部取 brief §4.1：深松墨 `#10201D`、暖米白 `#F6EDE1`、朱砂 `#E4572E`、琥珀金 `#F2A93B`、湖水青 `#46C2B0`、灰绿 `#8FA39D`、暖纸白 `#F7F4EE`；**不新增品牌色** |
| 深底版（主图标） | 深松墨 tile + 暖米白主结构 + ≤1 强调色（朱砂或湖水青） |
| 亮底版 | 暖米白 / 暖纸白 tile + 深松墨主结构 + 朱砂强调；**琥珀/湖水青不用于亮底图形**（brief §4.1 规则 3） |
| 几何 | 圆/弧/超椭圆/等宽带；平面纯色；无渐变/阴影/3D/纹理；至少一处断口/开口 |
| tile | 1024 画布，圆角半径 230px（22.5%），四角透明；内容留白约 10% |
| 尺寸 | 母版 1024 矢量；导出 1024/512/256/128/64/48/32/24/16 PNG + `.ico`（成品阶段）；透明 mark 512/256/128/64/32 |
| 16px 光学简化 | **低于 32px 切换到简化几何**（删次要点/细线/内环/卷回/弧），主笔画加粗 ≥2px、断口加大；32px 起逐项恢复。本次概念板已按此规则渲染（16/24 用简化几何，32+ 用完整几何并逐级丢弃细节） |
| 与 DSH 的差异 | 每版均按 brief §2.2 五维自检，≥3 维不同；并排证据见 `artifacts/brand/concepts/dsh-comparison/`（DSH 图标仅本地对照，不交付） |

## 2. 方向 01｜回环 C / Refrain Loop（brief §3-C，排序 1/4）

- **隐喻**：一条像指挥轨迹的粗开口 C：起笔厚、收笔卷回，断口留给下一个声音；C 同时是 Chorus 的 C + 副歌 refrain + 复盘循环。
- **几何构成**：主弧 = 半径 320 的圆弧，扫过约 284°，开口约 76° 朝右下；笔画宽度从 112 渐细到 26；收笔向内卷成短钩（16px 版删除）；开口内侧 1 个朱砂点（主声部）+ 1 个琥珀小点（次声部）。
- **色值（深底版）**：底 `#10201D`；主结构 `#F6EDE1`；主声部 `#E4572E`；次声部 `#F2A93B`。
- **16px 处理**：只留主弧（加粗到 ~2px）+ 朱砂点；删除卷回与小点；开口角度加大，保证断口在 16px 不糊合。
- **与 DSH 的差异（4 维）**：几何字母/轨迹 vs 动物剪影；深底亮形 vs 白底黑主体；断口+双色 vs 闭合单色；名称 Chorus vs DeepSeek Harness。
- **风险**：单字母 C 商标近似较多（正式商用前需用户/Lead 做名称与图形商标检索）；需靠不对称断口与双色避免读成刷新/设置/版权。
- **适用**：主图标首选；任务栏 / Alt-Tab / 关于页。
- **生图提示词（概念气质参考，非成品）**：

```text
A flat vector app icon on a deep pine-ink (#10201D) rounded-square tile. One bold
continuous open shape like an abstract letter C, drawn as a single confident
conductor's-baton trail: thick at the start, tapering toward the end, opening toward
the lower right, the end curling back inward into a short hook with a small gap.
Inside the opening sit one solid vermillion (#E4572E) voice dot and one small amber
(#F2A93B) dot. Cream (#F6EDE1) main stroke, asymmetric, minimal, thick strokes, high
contrast, flat solid colors, no text, no font letterform, no gradients, no shadows,
centered, generous margins, 1024x1024.
```

## 3. 方向 02｜缺口环 / Chorus Ring（brief §3-B，排序 2/4）

- **隐喻**：2–3 段同心开口环围住一个偏心脉冲：不封闭、不排他，新声音可以进入；同心 = 可靠基座与秩序。
- **几何构成**：外环半径 322、粗 86、开口 70° 朝右上；内环半径 212、粗 42、开口 120° 朝左下；中心暖米白脉冲（略偏心）；缺口外 3 个不同色声部点（朱砂/琥珀/湖水青）。
- **色值（深底版）**：底 `#10201D`；外环 `#F6EDE1`；内环与次点 `#F2A93B`；主点 `#E4572E`；第三声部 `#46C2B0`。
- **16px 处理**：只留外环（加粗）+ 中心脉冲；删除内环与 3 个小点；开口加大。
- **与 DSH 的差异（4 维）**：同心环 + 脉冲 vs 生物剪影；深底亮形 vs 白底黑主体；多断口 vs 闭合团块；名称。
- **风险**：环形标志常见（唱片/靶心/雷达/loading）；做主图标时 16px 区分度低于 C。
- **适用**：辅助 mark / 启动动效（环段阶梯式 90° 前进）/ 托盘变体；主图标备选。
- **生图提示词**：

```text
A flat vector app icon on a deep pine-ink (#10201D) rounded-square tile. Two or three
concentric open rings with different gap angles: outer ring thick cream (#F6EDE1) with a
70-degree gap at upper right; inner ring thinner amber (#F2A93B) with a 120-degree gap at
lower left. Three small solid voice dots in vermillion (#E4572E), amber (#F2A93B), and
lake-teal (#46C2B0) sit near the gaps. A solid cream pulse dot sits slightly off-center
inside. Concentric, ordered, asymmetric gaps, flat solid colors, thick strokes, high
contrast, minimal, no text, no letters, no gradients, no glow, centered, 1024x1024.
```

## 4. 方向 03｜基座舞台 / Ensemble Stage（brief §3-D，排序 3/4）

- **隐喻**：厚底杠 = L0 可靠基座；三条不等高声部立柱 = 多声部；顶部细弧把它们连成「合鸣」，细弧回落形成反馈回路。
- **几何构成**：底杠 664×84、圆角 42；三条立柱 62 宽、高 300/352/336（中间朱砂）；顶部细弧（粗 22）连接两侧立柱，右端向下延伸一小段并在基座前留断口。
- **色值（深底版）**：底 `#10201D`；结构 `#F6EDE1`；主声部 `#E4572E`；反馈细节 `#8FA39D`（暗底）/`#1B2E2A`（亮底）。
- **16px 处理**：只留底杠 + 三根短柱（加粗），删顶部细弧与反馈断口；16px 仍会读成柱状图 → 因此不作主图标。
- **与 DSH 的差异（3 维）**：抽象柱/基座 vs 动物；深底亮形 vs 白底黑主体；结构秩序 vs 剪影；名称。
- **风险**：易读成柱状图/均衡器；只适合品牌大图。
- **适用**：关于页插图 / 启动页 / 研究线或 benchmark 辅助标识。
- **生图提示词**：

```text
A flat vector brand illustration on a deep pine-ink (#10201D) rounded-square tile. A thick
horizontal cream (#F6EDE1) base bar with three short vertical voice bars of different
heights standing on it, the middle bar vermillion (#E4572E); one thin cream arc joins the
tops of the outer bars and drops back down toward the base, ending with a small gap.
Stable base, ordered rhythm, flat solid colors, minimal, high contrast, no text, no
letters, no gradients, no shadows, centered, 1024x1024.
```

## 5. 方向 04｜三声归一 / Three-into-One（brief §3-A，排序 4/4）

- **隐喻**：三条不同来源的声部从不同方向进入，汇成一条主干，末端分出一段短「回声」——多个依据 → 一个决定；组织者是**汇合点**而不是金字塔顶点。
- **几何构成**：左朱砂带、中暖米白带、右琥珀带从三个方向（左上/上/右上）弯入，在下方汇合；汇合点下接一条粗主干；主干末端向右上分出一段短回声（渐细），终点断口。
- **色值（深底版）**：底 `#10201D`；主干 `#F6EDE1`；左声部 `#E4572E`；右声部 `#F2A93B`。
- **16px 处理**：三条粗短线汇入一条粗主干；删除回声（16px 仍会读成 Y/分叉）→ 不作主图标。
- **与 DSH 的差异（3 维）**：三线汇合 vs 动物；深底亮形 vs 白底黑主体；非对称汇聚 vs 闭合剪影；名称。
- **风险**：16px 易读成 Git merge / 分叉 / Wi-Fi；适合大图与启动动效（三线依次汇入），不作主图标。
- **适用**：品牌大图 / 启动动效 / 关于页插图。
- **生图提示词**：

```text
A flat vector brand illustration on a deep pine-ink (#10201D) rounded-square tile. Three
distinct thick ribbons enter from different directions — vermillion (#E4572E) from upper
left, cream (#F6EDE1) from top, amber (#F2A93B) from upper right — and merge into one bold
cream vertical stem below, which splits into a short tapering echo tail at the bottom
ending with a small gap. Converging, not a pyramid, flat solid colors, minimal, thick
strokes, high contrast, no text, no letters, no gradients, no shadows, centered,
1024x1024.
```

## 6. 方向 E（呼应）为何本轮未出概念板

- brief §3-E 的方向是「左右两道相对的粗声波弧 + 中心脉冲 + 底部反馈弧」；自绘验证时，两道相向弧 + 中心点在小尺寸下会读成**眼睛**或**括号/聊天**（brief §3-E 已预警「可能像聊天/引号/表情符号」）。
- 本轮判断：E 的 16px 风险与「主图标低优先」结论一致，先不出概念板以免污染用户选择；若用户想看可后续补一版（几何代码保留在 `artifacts/brand/concepts/render_concepts.py` 的 `shapes_call()`，带说明）。
- 对内核表达的补充：E 的「一问一答」语义可由方向 04（三声归一）的「汇合」与方向 02（缺口环）的「开口」覆盖，MVP 不需要第五个主图标选项。

## 7. 通用 negative prompt（所有方向共用，来自 brief §6.1）

```text
text, letters, numbers, typography, logo, watermark, signature,
whale, orca, fish, animal, mascot, face, human, brain, robot, cyborg,
neural network, nodes, mesh, circuit board, chip, server, cloud,
infinity symbol, loading spinner, target, radar, wifi signal, volume bars,
photorealistic, 3D render, glossy, bevel, drop shadow, gradient, gradient mesh,
glow, particles, noisy texture, complex detail, tiny elements, thin lines,
DSH logo, DeepSeek logo, blue-purple corporate gradient, purple, blue,
low contrast, cluttered, busy background
```

## 8. 交付资产位置与验收映射

- 概念板（本目录 `boards/`）：4 张方向板 PNG + 总览 + 4 个矢量母版 SVG（深底版）。
- 工作资产（`artifacts/brand/concepts/`）：全尺寸导出（1024/512/256/128/64/48/32/24/16 × 深/亮底 tile、透明 mark 512–32）、`svg/` 全部 SVG、`dsh-comparison/` 并排检查图与 `metrics.json`、`CHECKLIST.md`（brief §5.5 前 8 项 + constraints 检查记录）、`render_concepts.py`（可复现生成器）。
- 生图提示词仅用于发散；**最终资产必须由矢量母版重绘**（brief §6.3/§8.4）。
