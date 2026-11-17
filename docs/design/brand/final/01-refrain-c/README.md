# 01 回环 C / Refrain C — 最终图标资产（D6）

> **状态**：**用户选定方向 01 的最终候选资产**（2026-11-17，**v1.2：外环平滑度修复版**；含 v1.1 的 F1–F4 修复）；已按 brief/concepts 规则矢量重绘并出全尺寸资产，**待 design-lead 复审（task-20）与用户 L6 点检**，不是发布态。
> **来源**：用户从 D4/D5 API 概念中选定 **`artifacts/brand/api/01-v1.png`**（首轮 API 变体，回环 C：厚笔画 / 大开口 / 厚短钩 / 朱砂大点 + 琥珀小点）作为程序主图标方向；本目录是**矢量精修成品**，AI 位图仅作构图参考，未直接使用。
> **边界**：只含品牌资产；不含产品代码/Electron 接入。**本目录不含任何 DSH（DeepSeek Harness）商标位图**；DSH 并排对照图只放 `artifacts/brand/final/01-refrain-c-dsh-compare.png`（gitignored 临时区，不进 docs 交付），删除/替换步骤见 §6.5。
> **关联**：[`../../../brief.md`](../../../brief.md)（品牌简报 §3-C/§4/§5/§8）、[`../../concepts/concepts.md`](../../concepts/concepts.md)（方向 01 概念）、[`../../concepts/shortlist.md`](../../concepts/shortlist.md)（用户选择记录）、[`../../../0010-mvp-shell-and-resident-workspace.md`](../../../0010-mvp-shell-and-resident-workspace.md) §6（品牌硬性验收）。

## 0. v1.1 修复摘要（design-lead verdict = request-changes）

| # | 问题 | 修复 |
|---|---|---|
| **F1** | full 几何收笔是「12px 极细长须」（钩到 −338°），48/64px 厚短钩识别点消失、与 32/40px reduced 不连续、细须侵入开口 | 收笔改回 v1 **厚短钩**：**钩尾宽 43（原 12）**、**钩弧缩短到 −300°→−318°（原到 −338°）**，仍保持 158→118→43 渐细、端部平切；16/20/24px 光学版与 32/40px reduced **未改**；48+ 与 ICO 48/64/128/256 重出，32/40/48/64/128 钩区连续（见 `preview/preview-sizes-dark.png`） |
| **F2** | 总览把 mark-dark 贴在米白背景上几乎不可见 | `preview.png` 改为 **mark-dark 配深松墨面板、mark-light 配纸白面板**（正确配对），并补 mark-light 展示 |
| **F3** | brief §5.1 要 PNG 20px，exports 缺 20px | 补齐 `dark-20` / `light-20` / `mark-dark-20` / `mark-light-20` / `mono-white-20` / `mono-black-20`（共 6 张）；ICO 20 帧保持同一渲染路径 |
| **F4** | docs 交付目录含 DSH 商标位图（`preview-dsh-compare.png`、`preview.png` 中的 DSH 行） | 含 DSH 位图的对照图整体移出 docs → `artifacts/brand/final/01-refrain-c-dsh-compare.png`（gitignored）；`preview.png` 与 `preview/` 只保留**五维文字对照表**；docs 目录已扫描无 DSH 资产 |

### v1.2 平滑度修复（用户反馈：「外环棱角顿挫，不够圆润」）

- **诊断**：v1.1 的 C 由 `ellipse_arc()`/`ribbon()` 折线采样（260 段）+ Pillow `polygon`/SVG `L` 折线生成，1024 下单段弧长 ≈5.6px，外轮廓可见多边形折面；钩部与主弧的宽度剖面线性分段，在 −300° 处有曲率突变（折点感）。
- **修复**：
  1. **解析轮廓**：中心线用解析切线/法线求外/内轮廓（不再用相邻点差分），采样 1600 段（≈0.17°/段）；
  2. **C1 宽度剖面**：起笔→收笔宽度用 smoothstep 平滑过渡（158→118、118→43 两段均零斜率衔接），消除钩部连接处的曲率突变；
  3. **SVG 用真正的曲线**：外轮廓 Catmull-Rom → 三次 Bézier，路径为 `M … C … L（平切端） C … Z`（320 条 C 命令、1 条 L，无折线多边形）；
  4. **Pillow 高倍超采样**：1024/512 用 4×、256 用 8×、64 用 12×、≤24 用 24×，再 LANCZOS 缩到目标尺寸；
  5. 16px 光学版几何参数不变（仍单独绘制），仅渲染路径同步平滑化。
- **证据**：`preview/preview-smoothness-before-after.png`（1024 外轮廓/钩部 2× 放大 + 512/256/128 同区域前后对比 + 折点检查：修复前 260 段/0.17° 对比说明）；1024/512/256/128 外轮廓已无可见折角。
- **平切端保留**：按 spec 未改圆头；若复审认为平切端也需要更柔和，可加 1–2px 端部圆角后快速重出（改 `spiral_stroke_outline` 的端部即可）。

## 1. 交付物

```text
01-refrain-c/
├── README.md                     ← 本文件（设计说明/几何/尺寸表/差异/未做项）
├── icon-master.svg               ← 1024 矢量母版（深松墨满版 tile + 透明圆角外角）
├── icon-master-1024.png          ← 母版 1024 PNG（RGBA，圆角外透明）
├── master/                       ← SVG 母版组
│   ├── icon-master.svg            深色 tile（主）
│   ├── icon-master-light.svg      亮底 tile（深松墨图形 + 朱砂）
│   ├── icon-mark-dark.svg         透明 mark（暗底用：米白 + 朱砂 + 琥珀）
│   ├── icon-mark-light.svg        透明 mark（亮底用：深松墨 + 朱砂 + 墨绿灰）
│   ├── icon-mono-white.svg        单色白（透明底，暗色任务栏/水印用）
│   ├── icon-mono-black.svg        单色黑（透明底，浅色任务栏/印刷用）
│   └── icon-16-optical.svg        16px 光学版矢量（单独绘制，viewBox 16）
├── exports/                      ← 全尺寸 PNG + Windows ICO
│   ├── 01-refrain-c-dark-{1024,512,256,128,64,48,32,24,20,16}.png      深色 tile
│   ├── 01-refrain-c-light-{1024,512,256,128,64,48,32,24,20,16}.png     亮底 tile
│   ├── 01-refrain-c-mark-dark-{512,256,128,64,48,32,24,20,16}.png      透明 mark（暗底）
│   ├── 01-refrain-c-mark-light-{512,256,128,64,48,32,24,20,16}.png     透明 mark（亮底）
│   ├── 01-refrain-c-mono-{white,black}-{256,128,64,48,32,24,20,16}.png 单色
│   ├── 01-refrain-c-app.ico        Windows 应用图标（16/20/24/32/40/48/64/128/256 独立渲染）
│   └── 01-refrain-c-tray.ico       Windows 托盘图标（16/20/24/32 独立渲染）
├── preview/
│   ├── preview-overview.png       总览（同根 preview.png；不含 DSH 位图）
│   ├── preview-sizes-dark.png     真实像素 16–128（深色任务栏；含 20px）
│   ├── preview-sizes-light.png    真实像素 16–128（浅色任务栏；含 20px）
│   └── preview-smoothness-before-after.png  v1.2 平滑度修复前后对比（1024 2× + 512/256/128）
├── preview.png                   ← 总预览（mark 明暗配对 + 全尺寸 + 五维文字表；不含 DSH 位图）
└── tools/render_assets.py        ← 资产生成工具（自绘矢量几何；非产品代码，可复现）
```

> DSH 并排对照图（含本机 DSH 图标）在 **`artifacts/brand/final/01-refrain-c-dsh-compare.png`**，属于 gitignored 临时区，**不属于本交付目录**。文档表格见 §4。

## 2. 设计说明

**隐喻**：一条连续的「回环 C」——像指挥棒轨迹/声带振动：起笔厚、扫出大开口，收笔渐细并内卷成**厚短钩**（副歌/复盘的回环），断口留给下一个声音；开口内朱砂大点 = 主声部/决定，琥珀小点 = 次声部/依据。C 同时是 Chorus 的 C 与「副歌（refrain）」的循环。

**几何参数（1024 画布；v1.1 / F1 修复后）**

| 项 | 值 |
|---|---|
| 画布 / tile | 1024×1024；**满版深松墨 tile**，圆角 **230（22.5%）**，圆角外**透明** |
| C 中线 | 螺旋：中心 (500,510)；半径 **300 → 252**（起笔大、收笔收紧，接近 01-v1 构图） |
| 主弧角度 | **−42° → −300°**（主弧约 258°）；**钩弧 −300° → −318°**（厚短钩）；开口朝右约 64° |
| 笔画宽度 | **158（起笔）→ 118（−300°）→ 43（钩尾，F1 修复）**，端部平面径向（平切，不做圆头） |
| 轮廓生成（v1.2） | 解析切线/法线偏移 + **C1 平滑宽度剖面（smoothstep）**；SVG 用三次 Bézier（C）；Pillow 高倍超采样（4–24×）+ LANCZOS；无折线多边形 |
| 朱砂大点 | 中心 (622,446)，半径 74 |
| 琥珀小点 | 中心 (546,610)，半径 46 |
| 安全边距 | 主体最外约 13–14% 画布（> brief 8–12% 下限，视觉更稳） |
| 颜色 | 深松墨 `#10201D` / 暖米白 `#F6EDE1` / 朱砂 `#E4572E` / 琥珀 `#F2A93B`（全部来自 brief §4.1，无新增色） |

**钩区连续性（F1 验收点）**：32/40px 用 reduced（钩尾宽 64、去琥珀点），48px+ 用 full（钩尾宽 43、双点）；钩的**角度范围一致（−300°→−318°）**，因此 32/40/48/64/128 在任务栏上钩区连续、厚短，不再出现细须。16/20/24px 光学版仍删除钩尾（保极简厚端）。

**16px 光学版（单独绘制，不是等比缩小）**

- 定义在 16 单位网格（×64 映射）：tile 圆角 3.6（22.5%）；C 中线半径 4.3/4.4，**笔画 2.4px**；主弧 −60°→−300°（开口约 120°，更大）；朱砂点 (10.2,6.9) r=1.5；
- **删**：琥珀次点、收笔短钩（改等宽厚端）——保证 16px 主笔画 ≥2.4px、断口清晰；
- 20/24px 继续使用光学版；32–47px 用「reduced」几何（C + 朱砂点，钩尾 64）；≥48px 用完整几何（双点 + 厚短钩 43）。

**尺寸与几何级别**

| 尺寸 | 几何级别 | 说明 |
|---|---|---|
| 16 / 20 / 24 | optical | 单独光学版：粗等宽 C + 单点（PNG + ICO） |
| 32 / 40 | reduced | 完整 C 形状、钩尾 64、去琥珀点 |
| 48 / 64 / 128 / 256 / 512 / 1024 | full | 完整图形（双点 + 厚短钩 43） |

**亮底适配（brief §4.1 规则 3）**

- 亮底版：暖米白 tile (#F6EDE1) + 深松墨 C + 朱砂点；**琥珀色不用于亮底图形**（次点改为墨绿灰 `#1B2E2A`）；不使用反色/CSS invert 生成。

**单色版**：纯白 / 纯黑单色导出（透明底，16/20/24/32/48/64/128/256），用于水印、印刷、高对比场景；断口与轮廓在单色下仍成立。

## 3. 与 01-v1 的差异（为什么不是照抄 AI 图）

| 项 | 01-v1（API） | 本资产 | 原因 |
|---|---|---|---|
| tile | 白卡边（AI 输出习惯），圆角约 15% | **满版 tile、圆角 22.5%、圆角外透明** | brief §4.2/§5.1；AI 白边不可用 |
| C 端部 | 圆头 + 斜切/有机形 | **平面径向端（平切）** | task-15 要求；去掉 AI 斜切/立体感 |
| 笔画 | 基本等宽 | **起笔 158 → 收笔 118 → 钩尾 43（渐细，但不做细须）** | brief §3-C「起笔厚、收笔渐细」；F1 修复 |
| 钩尾 | 圆润逗号钩 | **厚短钩**（钩弧 −300°→−318°，端部平切） | v1 识别点；F1 修复 |
| C 形 | 略呈蛋形/螺旋 | 螺旋中线（R 300→252） | 保留「上臂长、下臂收紧」的构图特征 |
| 双点 | 位置/大小固定 | 位置/大小按 v1 实测保留（(622,446) r74 / (546,610) r46） | 用户选定的构图识别点 |
| 渐变/噪声 | 轻微 AI 渐变/颗粒 | **纯平色，无渐变/噪声/阴影** | brief §4.2 |

> 保留：厚笔画、大开口、右下厚短钩、朱砂大点 + 琥珀小点的相对位置关系、深松墨底。

## 4. 与 DSH 的区分（brief §2.2 五维）

| 维度 | DSH（实测） | 本图标 | 判定 |
|---|---|---|---|
| 主体 | 鲸类动物剪影 | 几何字母/轨迹 + 声部点 | ✔ 不同 |
| 明度 | 近白底 + 深色主体 | 深松墨底 + 亮色主体（反向） | ✔ 不同 |
| 轮廓/负空间 | 单一闭合团块 | 大开口 + 断口 + 厚短钩 | ✔ 不同 |
| 色彩 | 近单色 | 深底 + 米白 + 朱砂 + 琥珀（≤3 主色） | ✔ 不同 |
| 名称 | DeepSeek Harness | Chorus | ✔ 不同 |

> **F4**：docs 交付内不写 DSH 位图；本表为文字对照。需要位图并排时，用 gitignored 的 `artifacts/brand/final/01-refrain-c-dsh-compare.png`（16/32/48/64 深/浅任务栏模拟），不要拷贝回 docs。

## 5. 验收映射（brief §5.5）

| # | 项 | 状态 |
|---|---|---|
| 1 | 16px 可辨 + 与 DSH 并排 ≥3 维 | ✔（16px 光学版；五维文字表见 §4；位图对照仅本地 artifacts） |
| 2 | 32px 深/浅任务栏清楚 | ✔（reduced 几何；见 preview-size 图） |
| 3 | 单色版轮廓不散、断口不闭合 | ✔（mono-white/black 16–256；断口清晰） |
| 4 | 亮/暗底各一套、圆角外透明无白边 | ✔（RGBA 检查：四角 alpha=0） |
| 5 | 颜色 ≤3 主色、与 brief 一致、偏差记录 | ✔（4 色为 brief 色板；亮底不用琥珀，按 §4.1 规则） |
| 6 | 无文字/渐变/阴影/3D | ✔（纯矢量纯平色） |
| 7 | tile 半径 22.5%、透明 mark 无 tile | ✔（SVG rx=230；mark SVG 无 tile） |
| 8 | `.ico` 每档独立导出、无位图放大 | ✔（ICO 各帧由矢量独立渲染：16/20/24/32/40/48/64/128/256） |
| 9 | **20px PNG 齐全（F3）** | ✔（dark/light/mark-dark/mark-light/mono-white/mono-black 各 20px；ICO 20 帧同路径） |
| 10 | **docs 内无 DSH 商标资产（F4）** | ✔（目录扫描无 dsh 文件；对照图在 artifacts，gitignored） |
| 11 | **外环平滑度（v1.2，用户反馈）** | ✔（1024/512/256/128 目视无折角；`preview/preview-smoothness-before-after.png` + 折点检查说明；SVG 320×C + 1×L 无折线） |
| 11–18 | 实机 Windows 任务栏/Alt-Tab、高对比、安装包、用户点检 | **未做**（需桌面壳接入后由用户 L6 点检，Agent 不替代） |

## 6. 未做项与剩余风险

1. **实机验收未做**：Windows 10/11 真实任务栏、Alt-Tab、高对比主题、安装包图标需 S1 桌面壳接入后验证（本目录只到资产层）。
2. **商标近似检索**：单字母 C 形状可能有商标近似风险，需用户/Lead 在正式商用前处理（brief §7.5）。
3. **ICO 测试为格式层**：已用 Pillow/自写 ICO 组合校验可打开与帧尺寸（含 20 帧）；未在 Windows 资源管理器中逐档目视。
4. **16px 光学版为主观绘制**：建议 design-lead 复审时用真实任务栏再核一次（可微调笔画/开口）。
5. **DSH 对照图的删除/替换（F4）**：现位于 `artifacts/brand/final/01-refrain-c-dsh-compare.png`（gitignore 覆盖，不进提交）。
   - 删除：`Remove-Item artifacts/brand/final/01-refrain-c-dsh-compare.png`（或直接删 `artifacts/brand/final/` 目录）；
   - 替换：若需保留对照，用中性占位图替换 DSH 图标（改 `tools/render_assets.py` 的 `DSH_ICON`/绘制段后重跑），不要把 DSH 位图拷回 `docs/`；
   - 检查：`Get-ChildItem -Recurse docs/design/brand/final -File | Where-Object Name -match "dsh"` 必须为空。
6. **字标/关于页**：本目录只含图标；字标/启动页/关于页视觉在后续品牌资产任务中出。
7. **平切端审美**：v1.2 保留了 spec 要求的平切径向端；若复审/用户认为端部也有「顿挫」感，可加 1–2px 端部圆角（仍非全圆头）后重出，不影响构图。

## 7. 生成方式（可复现）

```text
python docs/design/brand/final/01-refrain-c/tools/render_assets.py
```

- 脚本自绘矢量几何（Pillow 栅格化 + 手写 SVG），**不调用 AI 生图 API、不依赖网络、不含密钥**；
- v1.2 起：C 的外/内轮廓由解析切线/法线 + C1 宽度剖面生成；SVG 输出三次 Bézier（C 命令），Pillow 端高倍超采样后 LANCZOS 缩小；
- 每档尺寸独立渲染（≤24px 用光学几何、32–47 用 reduced、≥48 用 full），不是位图缩放；
- 脚本只把**含 DSH 位图的对照图写到 `artifacts/brand/final/`**（gitignored）；docs 内 preview 由纯矢量与文字表组成；
- 若 `artifacts/brand/final/` 被清空，重跑脚本会按 F4 规则重新生成该对照图（仍不进 docs）。

## 8. 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-17 | v1.0 | 初版：按用户选定的 01-v1 构图矢量重绘；1024 母版 + 全尺寸 PNG + ICO + 亮底/透明/单色 + 16px 光学版 + 预览 | visual-designer |
| 2026-11-17 | v1.1 | 按 design-lead verdict（request-changes）修复 F1–F4：F1 厚短钩（钩尾 12→43、钩弧到 −318°）并重出 48+/ICO；F2 mark 明暗配对展示；F3 补 20px PNG（6 张）；F4 DSH 位图移出 docs 到 artifacts/brand、preview 只留五维文字表 | visual-designer |
| 2026-11-17 | v1.2 | 按用户反馈修复外环棱角：解析法线轮廓（1600 段）+ C1 平滑宽度 + SVG 三次 Bézier + 高倍超采样；全部 SVG/PNG/ICO/preview 重出；新增平滑度前后对比图与折点检查 | visual-designer |
