# 0011：Chorus 图标概念与生图提示词

> **状态**：**撤回（withdrawn，2026-11-17）**。这是 Lead 自己做的临时几何草图，按用户要求**不再由 Lead 做美术设计**；正式品牌/图标由设计小组在 [`brand/README.md`](brand/README.md) 下产出。本文件仅保留作边界反例，不作为设计输入或验收依据。
> **用途**：给 Chorus 桌面壳与应用图标出 4 个方向的概念板、设计理由和可直接提交给生图 API 的提示词；避免“先随便找个图标再改”。
> **目标读者**：用户、Lead、后续桌面壳/品牌负责人。
> **关联**：[`0010-mvp-shell-and-resident-workspace.md`](0010-mvp-shell-and-resident-workspace.md) §6（品牌硬性验收）、[`../conventions/lexicon.md`](../conventions/lexicon.md)（Chorus 内核）。

## 1. 内核思想 → 图形语言

Chorus 的内核不是“AI 网络”这种泛隐喻，而是：

1. **多声部**：多个 agent 有不同角色/依据，不是同质节点；
2. **合鸣**：从分散声音收敛成一个可执行的整体；
3. **指挥/组织**：Lead 做调度与裁决，但不是唯一声音；
4. **循环**：研发过程被记录 → 复盘 → 自迭代；
5. **可靠性基座 + 涌现**：底层稳定，上层允许自组织。

因此图标优先表达 **“多声部 → 一个脉冲/和弦”** 或 **“一条连续线 + 反馈回路”**，而不是普通节点网络、大脑、机器人头像。

**色彩**（避开 DSH 蓝，建立独立识别）：

| 角色 | 色值 |
|---|---|
| 墨蓝底 | `#0F1B2D` |
| 珊瑚（声部/行动） | `#FF6B5A` |
| 金（Lead/脉冲） | `#F2C14E` |
| 薄荷（协作/信任） | `#7BD3C8` |
| 米白（结构/谱线） | `#F7F1E8` |

## 2. 四版概念

> 概念图是**手绘几何草图**，用于选方向；最终图标需要矢量重绘/精修，不能直接把 AI 位图缩到 16px。

### A. Chorus Ring — 多声部围绕一个脉冲

- **构图**：6 个不同色/大小的声部标记围成环，中心是金色脉冲与弧线；其中 1 个金色节点略大 = Lead。
- **表达**：多 agent 围绕共享任务/节拍协作；组织不是金字塔，而是环。
- **优点**：小尺寸仍可读；颜色可区分角色；扩展性好（可做 loading 动效）。
- **风险**：有点像通用“网络/社区”图标，需要靠“中心脉冲 + 声部形状”拉开差异。
- **适合**：主应用图标。

### B. Conductor Loop — 一笔指挥 + 反馈回路

- **构图**：一条粗米白开放 C 线（像指挥棒轨迹/声波），金色指挥棒穿过开口，右下薄荷反馈箭头。
- **表达**：Lead 调度 + 自迭代循环；C 同时是 Chorus 首字母。
- **优点**：品牌字母强、轮廓独特、16px 仍可辨；最适合“桌面程序图标”。
- **风险**：可能被看成 G/C 字母标；需要精修开口与箭头比例。
- **适合**：主应用图标（我的首选）。

### C. Woven C — 多股声部编织成 C

- **构图**：珊瑚/金/薄荷三条波形带交织，外圈米白 C 形收束，交汇点为节点。
- **表达**：不同依据/角色交织成一个决定；比环更“动态”。
- **优点**：最能表达“多声部合鸣”；适合做启动页/品牌大图。
- **风险**：细节多，16px 会糊；不适合直接做任务栏小图标。
- **适合**：品牌主视觉/关于页/启动画面，图标可简化版。

### D. Flock Lattice — 群智晶格

- **构图**：节点沿 C 形轨道排成 V/鸟群队形，稀疏连线，内部有涌现小簇与金色反馈弧。
- **表达**：群体智能/自组织/拓扑；研究线气质强。
- **优点**：与“群体智能”研究线呼应；可做研究/benchmark 图标。
- **风险**：最像“节点网络”，小尺寸辨识度最低；容易和别的 AI 图标混。
- **适合**：研究任务团队/机制实验的辅助标识，不做主图标。

## 3. 生图提示词（可直接提交）

**通用要求**：1024×1024，正方形，app icon，flat vector / geometric，深墨蓝圆角方形底，无文字、无字母（B/C 除外）、无 watermark、无 3D、无照片质感、无复杂渐变；主体居中，留 8–12% 边距；最终用于 16–256px，所以形状要少而粗。

**Negative prompt（通用）**：

```text
text, letters, words, watermark, signature, photorealistic, 3D render, glossy, bevel, drop shadow, gradient mesh, noisy texture, complex detail, tiny elements, human face, robot, brain, generic network mesh, DSH logo, DeepSeek logo, purple-blue corporate gradient, low contrast
```

### Prompt A — Chorus Ring

```text
A flat vector app icon on a deep ink-navy (#0F1B2D) rounded square background. Six distinct stylized voice marks arranged in a loose ring around a single warm-gold pulse at the center. Each voice mark is a simple geometric capsule/dot in coral (#FF6B5A), mint (#7BD3C8), cream (#F7F1E8), or gold (#F2C14E); one gold voice is slightly larger, suggesting a lead voice. Three thin cream arcs radiate from the center like sound waves. Asymmetric, balanced, bold shapes, high contrast, minimal detail, generous margins, crisp vector edges, no text, no letters, no gradients, no shadows. Centered composition, 1024x1024.
```

### Prompt B — Conductor Loop

```text
A flat vector app icon on a deep ink-navy (#0F1B2D) rounded square background. One bold continuous cream (#F7F1E8) brushstroke forms an open letter C, like a conductor's baton trail; a warm-gold (#F2C14E) baton stroke crosses the opening diagonally. At the lower right, a mint (#7BD3C8) circular feedback arrow loops back into the C. Three small coral/mint/gold dots sit inside the open space as voices. Minimal, iconic, thick strokes, high contrast, no text, no extra letters, no gradients, no shadows, crisp vector edges, centered, 1024x1024.
```

### Prompt C — Woven C

```text
A flat vector brand illustration on a deep ink-navy (#0F1B2D) rounded square background. Three thick woven ribbons in coral (#FF6B5A), gold (#F2C14E), and mint (#7BD3C8) flow from left to right, braiding into one chord; a bold cream (#F7F1E8) open C shape wraps and gathers the ribbons at the right, ending in a single cream node. Dynamic but simple, bold ribbon widths, minimal detail, high contrast, no text, no letters except the abstract C, no gradients, no shadows, centered, 1024x1024.
```

### Prompt D — Flock Lattice

```text
A flat vector app icon on a deep ink-navy (#0F1B2D) rounded square background. A sparse flock of small circular agents in coral, gold, mint, and cream follows a curved C-shaped flight path, with thin cream connection lines and one slightly larger gold lead node. Inside the curve, a small emergent cluster of three dots forms; a gold feedback arc returns from the cluster to the flock. Minimal, airy, high contrast, bold dots, thin clean lines, no text, no letters, no gradients, no shadows, centered, 1024x1024.
```

## 4. 选择建议

| 用途 | 推荐 |
|---|---|
| 主应用图标（任务栏/窗口/Alt-Tab） | **B Conductor Loop**（16px 最稳）或 A Chorus Ring |
| 品牌主视觉/启动页 | **C Woven C** |
| 研究线/benchmark 辅助标识 | D Flock Lattice |
| 最终制作 | AI 出概念 → 选一版 → **矢量重绘** → 导出 `.ico`/`.png`（16/32/48/64/128/256/512） |

## 5. 如果提供生图 API

请提供：提供商（OpenAI / Stability / Flux / 其他）、base URL、模型名、API key（放 `.env`，gitignored，例如 `IMAGE_API_KEY`、`IMAGE_API_BASE`、`IMAGE_MODEL`）。我会：
1. 每个方向生成 3–4 张变体；
2. 做小尺寸（16/32/64）可读性筛选；
3. 选 2 版做矢量重绘；
4. 按 `0010` §6 把名称/图标接进 Electron dev shell，并在窗口/任务栏/关于页验收。

## 6. 待用户选择

- 方向：A / B / C / D（可组合，例如“B 主图标 + C 启动页”）；
- 是否需要我先用矢量草图把某一版精修到可直接用（不依赖生图 API）；
- 生图 API 提供商与 key 的提供方式。
