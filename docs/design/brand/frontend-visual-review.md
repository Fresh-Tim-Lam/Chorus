# 前端视觉资产评审 v0.2（task-66）：图标 / 插画 / 决策卡状态 / 布局 chrome

> **用途**：对 visual-designer 的 task-61 首交（`artifacts/brand/ui/**`，v0.2，92 个文件）做独立视觉评审，判定能否交给 dev 落地；给出必改/可选/不阻塞项与 v0.3 要求。
> **目标读者**：visual-designer（修正执行）、Lead（排期/验收）、dev-implementer（集成边界）、design-lead（复审）。
> **关联文档**：[`frontend-visual-handoff.md`](frontend-visual-handoff.md)（v0.2 清单/§4 验收）、[`frontend-system.md`](frontend-system.md)（§3 token、§7 Decisions 交互）、[`frontend-inventory.md`](frontend-inventory.md)（控件/状态契约）、[`../brand/README.md`](README.md)、[`../../../AGENTS.md`](../../../AGENTS.md)（L2/L6/评审纪律）。
> **状态**：**v0.2 首交评审，verdict = request-changes（可修，不阻塞整体方向）**，2026-11-19；评审人 design-lead；**本评审未改任何资产/src，未 commit**。

```yaml
reviewer: "design-lead"
task: "task-66"
verdict: request-changes
checklist:
  acceptance: fail   # M1 主按钮颜色、M2 状态色语义、M3 history 文案、M4 动效宽度、M5 自查证据
  evidence: pass     # 36/42/3 文件、manifest 一致、SVG 属性与禁用标签、预览图均已独立核验
  scope: pass        # 仅 artifacts/brand/ui/**；未改 src/CSS/JS、无新依赖、无 commit
  gate: pass         # 机器校验：XML 解析、manifest 元素逐项比对、currentColor/禁用标签/第三方扫描
  regression: pass   # 未触 src；图标/插画可先交给 dev 集成（见 §0/§6）
reasons:
  - "M1 决策卡主行动按钮用琥珀，frontend-system §3.1 规定主行动=朱砂、琥珀=信息/焦点；dev 会按板子实现错色"
  - "M2 rejected/error 用朱砂，而 system danger=#E06C75 且朱砂限主行动/不可逆/阻塞；需明确运行时代理关系"
  - "M3 板/README 写“写入 history”，现有 API 无 history，备注实际写 resolution.note"
  - "M4 README 面板折叠写 opacity/宽度，与 system/handoff 的 opacity/translate、不做 height 动画冲突"
  - "M5 README §9 自查引用 §10“校验记录”，但 §10 是评审记录且无校验证据"
evidence_refs:
  - "artifacts/brand/ui/README.md"
  - "artifacts/brand/ui/manifest/icons.json"
  - "artifacts/brand/ui/preview/icons-sheet.png"
  - "artifacts/brand/ui/preview/card-states-2x.png"
  - "artifacts/brand/ui/preview/illustrations.png"
  - "artifacts/brand/ui/decisions/card-states.svg"
```

## 0. 结论（TL;DR）

**request-changes（可修，不推翻方向）**：图标与插画**质量可用、覆盖完整、边界干净**，可以先给 dev 做 UI-1..UI-4 的图标/空态集成；但**决策卡状态参考板与 README 有 5 处必须修正**（4 处文档/参考板语义、1 处主按钮颜色），否则 dev 照板子实现会与 `frontend-system.md` 的 token/API 不一致，尤其影响 UI-6 Decisions 屏。

- **通过面**：36 图标（导航 6 / 动作 4 / 状态 10 / 风险 4 / 不可逆 1 / 证据 5 / 布局 3 / 通用 3）+ 42 个 16/20 光学版；3 张 96/160 插画；manifest 与文件逐项一致；SVG 无文字/滤镜/位图/外部引用；`currentColor`/24 网格/光学描边正确；决策卡 9 状态、4 个用户动作、不可逆/阻塞/推荐/选项选中/备注/只读态覆盖到位；布局/动效数值大体可直接落 CSS。
- **必改面**：M1 主按钮颜色（琥珀 → 朱砂 + 深松墨文字）、M2 rejected/error 的状态色语义、M3 “history” 文案、M4 面板折叠动效、M5 自查证据引用。
- **给 dev 的并行建议**：P0-A 图标 + P0-B 插画可立即集成；P0-C 决策卡参考板与 README 待 v0.3 修正后再作为 UI-6 视觉依据；P0-D 布局 chrome 的数值可用，但 README §7 需先按 M4 修正，或 dev 直接以 `frontend-system.md` §6/§3.3 为准。
- **不需要**视觉方向重做、不需要扩大图标集、不需要改品牌 logo；v0.3 是**定点修正**。

## 1. 评审对象与方法（独立核验）

- **对象**：`artifacts/brand/ui/**` 92 个文件（36 主图标 + 42 光学版 + 3 插画 + 1 决策卡参考板 + 3 预览 + manifest + README + 5 个 `_tools` 生成脚本）。
- **方法**（不采信 README §9 自述）：
  1. 逐文件 XML 解析、root 属性、viewBox、stroke-width、`currentColor`、禁用标签（`text/image/filter/style/linearGradient/radialGradient/foreignObject/pattern`）、外部引用（`href`/`url(`）；
  2. manifest `chorus-ui-icons/v1` 36 项逐项与磁盘文件比对（主源 elements vs 文件内元素；optical 16/20 vs `icons/optical/*`），并核对 sizes/optical 覆盖；
  3. 图标属性扫描：图标文件只允许 `fill:none|currentColor`、`stroke:none|currentColor`；不含美术品牌色硬编码；无 `#E06C75`；
  4. 决策卡参考板：解析全部 `<text>` 文案，核对 9 状态、4 用户动作、无用户 cancel、不可逆/阻塞/只读；核对颜色集合与 `#E06C75` 是否出现；
  5. 插画：viewBox/尺寸、颜色集合是否 ⊆ brief 品牌色、无红叉/红色；
  6. 三张预览图目视（`icons-sheet.png`、`card-states-2x.png`、`illustrations.png`），尺寸与 2× 声明核对；
  7. 对照 `frontend-system.md` §3/§7、`frontend-inventory.md`、handoff §3.3/§4/§6，找矛盾。
- **未做**：真实 Electron 渲染、L6 用户点检、Windows 高对比/缩放；这些属后续验收，不替代本评审。
- **未改**：资产、src、CSS/HTML/JS、依赖、commit。

## 2. 通过项（v0.2 已达标）

| 检查 | 结果 |
|---|---|
| 覆盖 | 36 主图标：导航 6 / 动作 4 / 状态 10 / 风险 4 / 不可逆 1 / 证据 5 / 布局 3 / 通用 3；42 光学版；3 插画；1 决策卡参考板；3 预览 |
| 动作 | 只有 approve / reject / choose / request_changes 四个用户动作；**无 action-cancel**；`cancelled` 明确为 agent 取消、只读 |
| 状态 | 10 个状态图标：pending / blocked / resolved / approved / rejected / chosen / changes / expired / cancelled / error；README §3 映射与现有 API 的 `status` + `resolution.action` 一致 |
| 决策卡 | 折叠 9 例（pending、blocking、resolved×4、expired、cancelled、error）+ 展开态 + 操作区状态；不可逆=`risk.reversible===false`；expired/cancelled 只读无按钮；推荐 `recommendation.optionId`、选项选中态、`request_changes` 备注必填均在板上体现 |
| 图标规范 | 24×24 主源、1.5 描边、圆头端点/连接、`currentColor`、无文字/滤镜/位图/渐变/外部引用；16/20 为独立光学文件（1.3/1.4 描边，manifest 一致） |
| manifest | `chorus-ui-icons/v1`，36 项名称与文件一一对应；主源 elements 与文件内元素逐项一致；optical 16/20 与磁盘逐项一致；sizes/optical 覆盖无缺项/多项 |
| 插画 | `empty-decisions` / `empty-history` / `error`，viewBox 160（96/160 可用），品牌色（米白/灰绿/至多一个琥珀），无红叉/红色；目视安静、不抢正文 |
| 预览 | icons-sheet 1260×1488、card-states-2x 2480×1872、illustrations 660×300；目视一致、无渲染事故 |
| 布局/动效 | README §6 的 resizer 默认/hover/拖拽/focus、8px 命中、折叠/拖拽手柄与键盘 2%/Shift 5% 可直接落 CSS；§7 时长/reduced-motion/禁止项基本完整（M4 一处除外） |
| 边界 | 只新增 `artifacts/brand/ui/**`；未改 src/CSS/JS；无新依赖；图标/插画无 DSH/第三方/外链（SVG xmlns 除外）；不覆盖既有品牌资产（`docs/design/brand/final/01-refrain-c/**` 未动） |
| 与 system/inventory 的 testid/API | 视觉资产不定义 testid/API，不与 inventory 的控件契约冲突；决策状态/动作与 `frontend-system.md` §7 的 `status`/`resolution.action`/4 动作一致（除 M1–M3 的文档/颜色表述） |

**README 重点章节判定（task 指定）**：
- **§6 布局 chrome**：**可直接落 CSS**（resizer 的四态、1px/8px 命中、琥珀 hover/朱砂 dragging、2px focus ring、折叠/手柄的 16px 图标与键盘 2%/Shift 5% 都是具体值），无需补资产；图标本身（layout-*）已通过。
- **§7 动效规范**：**除 M4 一处外可直接落 CSS**（120/160/180ms、reduced-motion 0ms、禁止项明确）；M4 的「面板折叠 opacity/宽度」需改掉，否则与 system §3.3/handoff §3.4 冲突。
- **§9 验收自查**：**覆盖完整（7 项对应 handoff §4）但证据不闭合**（M5：引用 §10 但 §10 无校验记录；v0.3 需补机器校验摘要/本次评审证据）；其余行 1/3/4/5/6/7 与本次独立核验一致。
- **与 testid/API 的关系**：无矛盾（资产不产出 testid/API；决策卡文案与 4 动作/status 枚举已对齐；M3 的 history 是唯一 API 语义错误）。

## 3. 必改（v0.3，按优先级）

| ID | 文件/位置 | 状态 | 原因 | 建议 |
|---|---|---|---|---|
| **M1** | `decisions/card-states.svg`（操作区「可用·批准」、展开态主要 CTA）、`preview/card-states-2x.png`、`README.md` §5 | 必改 | 参考板把**主行动按钮**画成**琥珀实底 + 深松墨文字**；但 `frontend-system.md` §3.1 规定 **朱砂=主行动/强调/不可逆**，**琥珀=信息/等待/焦点**；`--color-on-action` 虽同时列了朱砂/琥珀，但主按钮 token 语义仍是朱砂。dev 若照板实现会把 primary 做成琥珀，与 token/其他屏按钮不一致 | 主 CTA（批准/选择确认）改为 **朱砂 `#E4572E` 实底 + 深松墨 `#10201D` 文字**；琥珀保留给待处理/阻塞/等待/焦点等状态强调；更新 README §5「操作区状态」示例，重出 `card-states-2x-v2.png`。不要用 #E06C75 替代 |
| **M2** | `decisions/card-states.svg`（图例/状态强调）、`README.md` §5 | 必改 | 参考板用**朱砂**表示 rejected/error/高风险；而 `frontend-system.md` §3.1 规定 **danger=#E06C75（UI 扩展色）**，且「朱砂只用于主行动/不可逆/阻塞」。README §5 仅说明「美术资产只用品牌色，#E06C75 仅前端 token」，未说明**运行时** rejected/error 用 danger token、朱砂只是品牌色代理；dev 可能照板把 danger 写成朱砂 | 在板头/图例与 README §5 明确：**本板为品牌色近似预览；运行时 rejected/error 使用 `--color-danger #E06C75`，朱砂仅用于主行动/不可逆/阻塞；dev 不得把板色值硬编码为 token**。可选：若希望参考板更准确，用灰绿描边 + 文案标注 danger（不改品牌色约束） |
| **M3** | `decisions/card-states.svg`（备注标签）、`README.md` §3 | 必改 | 板写「备注 *（request_changes 必填；写入 history）」，README §3 写「备注必填已入 history」；现有 `.chorus/decisions.jsonl`/API **没有 history 字段**，备注实际写入 `resolution.note`。与 `frontend-system.md` §7.2、`frontend-inventory.md` 矛盾 | 改为「备注 *（request_changes 必填；写入 `resolution.note`）」；README §3 同步为「只读（备注记录在 `resolution.note`）」；不要引入不存在的 history 概念 |
| **M4** | `README.md` §7（动效表） | 必改 | 表中「面板折叠/展开 160ms ease-out，opacity/宽度」与 handoff §3.4 / system §3.3「面板折叠用 opacity/translate，**不做 height 动画**」冲突；宽度动画会造成布局抖动，dev 若照做会违背系统约束 | 改为「opacity/translate 160ms ease-out；不做 height/width 动画；侧栏折叠可即时或 ≤160ms 宽度过渡，但不得引起内容抖动/重排」。与 system §3.3 一致 |
| **M5** | `README.md` §9（自查表）、§10 | 必改 | §9 第 2 行写「脚本校验（§10 校验记录）」，但 §10 是评审记录，没有校验记录/证据；自查声称 ✅ 但不可复核（L6「让失败可见」/评审协议 evidence 要求） | §9 增加**机器校验摘要**（36/42/3 文件、manifest 36/42 一致、无禁用标签/无外部引用、名称覆盖）；或把校验记录单列 §10 并在 §9 引用；本次评审的独立校验见本文 §2/§7，可作为 v0.3 自查的对照。v0.3 后在 §10 填入本次 verdict/日期 |

## 4. 可选改进（不阻塞 v0.3；可 P1）

- **O1｜status-resolved vs status-approved 16px 区分度**：两者都是「圆+对勾」，resolved 仅多一个右上小点；16px 下接近。建议 v0.3 若顺手可加强差异（如 resolved 用不带圆的对勾，approved 用圆+对勾；或 documented 使用场景），不强制。
- **O2｜action-request-changes 与 status-changes 图形完全相同**：动作按钮与「已决·需修改」状态使用同一曲线气泡；语义相关但同屏可能弱区分。可接受（同概念复用），若要区分可加一笔区别；不强制。
- **O3｜README §4「约 2px@160」不准确**：插画实际 stroke 为 16/14 units（viewBox 160），并非 2px；视觉比例与图标接近、预览观感可接受。建议改正描述为「stroke 16/14 units @160（与图标同比例）」，或明确插画有意加粗；不影响资产使用。
- **O4｜external-link 未交付**：handoff §2 目录列了 `external-link`，但 Lead task 清单是「通用 3」（refresh/more/copy），README §11 已说明未交付。建议下轮更新 handoff §2 标注「external-link P1/不交付」，避免后人再核；不阻塞。
- **O5｜README §2.2「后 4 个为 resolution.action 细分」表述歧义**：文档顺序中「后 4 个」易被读成冷/末四项；建议明确「approved/rejected/chosen/changes 这 4 个是 resolved 的展示细分」。
- **O6｜动效 easing**：README §7 用 `ease-out`，system §3.3 token 是 `--ease-standard`；作为视觉建议可接受，但 dev 直接落 token 时会有差异，建议加一句「以系统 token 为准」。
- **O7｜术语一致性**：板/README 用「已决·通过 / 需修改」，system §7.6 用「已决·批准 / 要求修改」；建议统一（非功能问题）。

## 5. 明确不阻塞（可接受）

1. 92 个文件包含 `_tools/` 5 个生成脚本与 3 张预览 PNG；它们**不是前端运行时资产**，README §12 已说明可复现生成、dev 不需要；不算范围膨胀。
2. `empty-tasks.svg`、`empty-events.svg` 未交付：handoff/task 允许 P0 复用统一空态，不阻塞。
3. README §10 评审记录当前「待评审/待转交」：属交付时的正常占位；v0.3 后由 visual-designer 填入本次 verdict/日期。
4. manifest 的 `viewBox` 为数字、`sizes` 为字符串：dev 生成 `ui/icons.js` 时自行归一化即可，不要求改 manifest。
5. 图标/插画无 DSH/第三方资产；SVG 里的 `xmlns="http://www.w3.org/2000/svg"` 是命名空间，不是外部请求，合规。
6. 本评审只做设计/资产层；不替代用户 L6（真实窗口视觉点检）与 dev 的渲染/集成验收。

## 6. v0.3 交付要求（给 visual-designer）

**原则**：不覆盖已交付的 v0.2 文件；新增 `-v2`，README 升 v0.3 并保留 v0.2 记录；只写 `artifacts/brand/ui/**`，不改 src/CSS/JS、不加依赖、不 commit。

1. **M1**：`decisions/card-states-v2.svg` + `preview/card-states-2x-v2.png`：主 CTA（批准/选择确认）改为朱砂实底 + 深松墨文字；琥珀只用于状态强调；README §5 操作区示例同步。
2. **M2**：在 `card-states-v2.svg` 图例和 README §5 明确「品牌色近似预览；运行时 rejected/error 用 `--color-danger` #E06C75；朱砂仅主行动/不可逆/阻塞；dev 不得硬编码板色」；若选择重画状态色，保持品牌色限制即可。
3. **M3**：板与 README §3 的 history 文案改为 `resolution.note`。
4. **M4**：README §7 面板折叠改为 opacity/translate、不做 height/width 动画（侧栏宽度过渡需无内容抖动）。
5. **M5**：README §9 加机器校验摘要（或单列 §10 校验记录）；v0.3 后在 §10 填本次 verdict/日期与 v0.3 自查。
6. **可选**：O1/O2（状态/动作图形区分）若做，新增 `-v2` 图标 + manifest 条目；不做不影响通过。
7. **不改**：36 图标/42 光学版/3 插画（除非 O1/O2 可选修改，且用 `-v2` 新文件）；不覆盖旧资产；不引入新依赖。
8. **重交后**：design-lead 复审 diff + 重跑本评审的机器校验（见 §7），通过后才把决策卡参考板作为 UI-6 视觉依据；图标/插画可先并行集成（见 §0）。

## 7. 证据（独立核验）

**关键文件 sha256（v0.2 评审快照）**：

| 文件 | sha256 |
|---|---|
| `artifacts/brand/ui/README.md` | `8a11e9fd13523cbe5f2811edfd1e0f4734efc0ed23034758933d87a56e214fea` |
| `artifacts/brand/ui/manifest/icons.json` | `e2cf1703c668a90f0e9bd7a8b250abb57f9cb2b409080131a567af7b5216cb2a` |
| `artifacts/brand/ui/decisions/card-states.svg` | `9e545a5bb529e3000706ae0a88748efa0d68f9bf34df8f775e1185f8bb9184b9` |
| `artifacts/brand/ui/preview/icons-sheet.png` | `47438aa643282454a62a3add9f9543adaa74b4c24cacf35505dbb0c92df1ac3d` |
| `artifacts/brand/ui/preview/card-states-2x.png` | `afe10c7dff2b8f52f03f96f54431d0385b5457dd583a20094c810ddd8d602202` |
| `artifacts/brand/ui/preview/illustrations.png` | `0626ba57b63fb1266c02eba94aeb22e09c2b10490a620f6fb1adc68e2b6c4607` |
| `artifacts/brand/ui/illustrations/empty-decisions.svg` | `b5a3bc19d6274c93c50e2328016b9f916d00901793b9c1405dc1290183c94cd3` |
| `artifacts/brand/ui/illustrations/empty-history.svg` | `91e215295906e348f29315561da8cac4f5b2fceec65d72ce42c69f5a11cbc2d5` |
| `artifacts/brand/ui/illustrations/error.svg` | `87087c6944abd63e0a3b587d4577135c13b1016b1393d330e1527c4386286364` |

**机器校验摘要**：36 主图标 / 42 光学版 / 3 插画；manifest 36 项与主源逐项一致、42 光学版逐项一致；图标文件无 `text/image/filter/gradient/style/foreignObject/pattern`、无 `href/url(`、无非 currentColor/none 的 fill/stroke、无 `#E06C75`；图标根均 `fill="none" stroke="currentColor"`；36 图标 24 网格、光学 16/20 独立 viewBox/描边；预览尺寸 1260×1488 / 2480×1872 / 660×300；插画颜色 ⊆ 品牌色且无红色。

**限制**：未在真实 Electron 渲染/高对比/缩放下逐图标点检；未做 L6 用户视觉确认；未验证 dev 集成后的 `ui/icons.js` 渲染效果。

## 8. 复审与后续

- 本 verdict 为 **request-changes**；收到 v0.3 后 design-lead 只复审 M1–M5 + 可选 O1/O2，并重跑 §7 校验；通过后再将决策卡参考板作为 UI-6 视觉依据。
- 图标/插画可在 v0.3 前先供 dev 集成（P0-A/B）；UI-6 的卡视觉不要照 v0.2 板的 M1/M2/M3 实现。
- 本评审不替代 Lead 验收与用户 L6；用户最终视觉确认仍需真实窗口。
