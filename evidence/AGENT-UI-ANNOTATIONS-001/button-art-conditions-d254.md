# D-254：按钮矢量实现的 C1–C5 前置条件

> **评审**：[`../../.chorus/reviews/REV-T-0047-design-lead.md`](../../.chorus/reviews/REV-T-0047-design-lead.md)。
> **裁决**：approve_with_conditions；Q12 有条件签核，C1–C5 未满足则签核失效。

## C1 tracked authority

```text
artifacts/* 被 gitignore
磁盘 SVG 不能当运行时权威

实现必须：
  把精确 SVG element strings 写入 tracked src module
  （extend ui/icons.js 或 content/popover icon factory）
  并带 §18.3 anchor + source SHA-256
或：
  把 8 个 SVG + manifest force-add 入库

禁止运行时读取 artifacts 路径
```

## C2 aria

```text
保持现有稳定 aria-label：钉住 / 关闭 等
§18.3 的长名称只是描述，不强制改名
```

## C3 close hover

```text
18% danger tint 太强（约 3.55:1）
实现 10%
ADR §18.4 补组合对比度行
更强 tint 需要 Lead R1
```

## C4 16px optical variants

```text
L6 前必须有 7 个 16px 独立光学版
copy@16 复用 tracked 版本
resize 用小 viewBox 专门绘制
grip 原生 6×16 不缩放
```

## C5 CSS 清理

```text
命中 >=32x32
resize 命中 24px
删除 .cvn-grip font-size
删除 .cvn-pin.is-on::after
删除 rotate(-30deg)
删除 opacity:.6
forced-colors / reduced-motion 扩到按钮
```

## 边界

设计概念通过，但当前 markup 仍是字符 glyph。C1–C5 写入 ADR 并复审后才能派实现。

## T-0055 落地记录（append-only，2026-11-27）

> **任务**：T-0055 / D-254（board acceptance：把 C1–C5 写入 ADR-0030 §18、带显式 SUPERSEDE 标记，并更正非阻塞头栏顺序/计数与清单措辞）。
> **写域**：仅 `docs/design/0030-popover-covenant-style.md`（追加 §19「§18 实现门禁」）与本文件；**未改产品代码 / CSS / 测试 / todo / decisions / 任务状态 / dispatch-log / 索引 / 既有证据**。§1–§18 逐字保留，未做行内改写。
> **权威口径**：[`../../docs/design/0030-popover-covenant-style.md`](../../docs/design/0030-popover-covenant-style.md) §19（S19–S23）；本文件只记录映射、只读核对与门禁状态，不替代 ADR。

### 1. C1–C5 → ADR §19 逐条映射

| 条件 | 评审依据 | ADR 标记 | 现行口径（落地条目） | 状态 |
|---|---|---|---|---|
| C1 | REV-T-0047 §2 MUST RULE / §4 C1 | **S19** → §19.1 | artifacts/* 非运行时权威；8 个精确 SVG 元素字符串进 tracked src 模块（§18.3 锚点 + source SHA-256）或 SVG + manifest force-add；运行时禁读 artifacts 路径 | ADR 侧已写入；实现提交侧待核 |
| C2 | §4 C2 / N2 | **S20** → §19.2 | 逐字保留 6 处稳定 aria-label；§18.3 长名称仅描述，改名须另立决策 | ADR 侧已写入；实现提交侧待核 |
| C3 | §3 Q13 / N4 / §4 C3 | **S21** → §19.3 | 18% → 10% danger；§18.4 追加组合对比度行（非文本 3:1，≈3.96:1 PASS，不声称 4.5:1）；更强须 Lead R1 | ADR 侧已写入；L5 核对、L6 收口 |
| C4 | §3 Q14 / N3 / §4 C4 | **S22** → §19.4 | L6 前完成 7 图标的 16px 呈现；`copy@16` 复用、`resize` 小 viewBox 专绘、grip 原生；评审板措辞更正 | ADR 侧已写入；实现交付前保持 OPEN |
| C5 | §4 C5 / N5 / N1 / N6 / N7 | **S23** → §19.5 / §19.6 | ≥32×32、resize 24；删 `.cvn-grip` font-size / `.cvn-pin.is-on::after` / `rotate(-30deg)` / `opacity:.6`；forced-colors Highlight 与 reduced-motion 0ms 扩到按钮；并更正顺序/计数/勾选/时点 | ADR 侧已写入；派发单必含 |

### 2. 本轮只读核对（首次实测；不产生新权威）

| 核对 | 事实 |
|---|---|
| `git check-ignore -v artifacts/brand/ui/popover-controls/svg/popover-close.svg` | `.gitignore:15:artifacts/*` 命中；manifest 同样命中 ⇒ gitignored SVG 不能当 shipped truth |
| `git show --stat a9d78d4` | 2 files（ADR + T-0047 证据），零 SVG / manifest；`icons/copy.svg` 与 `manifest/icons.json` 亦不在 git |
| `src/desktop/renderer/ui/icons.js` | tracked；第 2 行声明 generated from `artifacts/brand/ui/manifest/icons.json`；第 42 行有 `copy@16/20/24` ⇒ C4 的 `copy@16` 可复用属实 |
| `markup.js:77–87` | 稳定名称：head=`窗口抓手：按住拖动，Alt 加方向键移动`、pin=`钉住`、copy=`复制详情`、minimize/restore=`最小化`/`还原`、close=`关闭`、resize=`缩放手柄：按住拖动，Alt 加方向键调整尺寸`（6 处） |
| `markup.js:79–84` DOM 顺序 | 抓手 → 钉住 → ●色点 → 标题 → 复制 → 最小化/还原 → 关闭（与 §19.6 顺序一致） |
| §18.8 原文 | 「头栏 5 控件 + 抓手 + 缩放手柄」双重计数；设计门禁含「若引入…已有 Lead R1 记录」；L6 把 Q12/Q13/Q14 并列 ⇒ 已由 S23 更正 |
| §18.4 / §18.7 原文 | close hover 为 18%；§18.4 无组合对比度行 ⇒ 已由 S21 更正 |
| `todo/decisions.md` D-254 | 已生效（Lead 接受 conditional approval）；本轮只读引用，未改 |

**source SHA-256（本轮实测；供实现提交原样引用，SVG 字节变更须重算；权威仍由 tracked 模块承担）**

| 源文件 | SHA-256 |
|---|---|
| `popover-grip.svg` | `973b0fad7b908e41dbea356361ce5a991ac51c2d0990d2cdadaf5d6e72ff4307` |
| `popover-pin.svg` | `70b770390178f1b2961f1ef1f36bafe03a8a0e641d52cb44c423f585b9f95b77` |
| `popover-pin-on.svg` | `61412f5373a4d866c8bc65d54bc33c19ae1750cc4b4e573758909e03bd25aec1` |
| `popover-minimize.svg` | `3408e2aa306eef1846fbd488abe9785adc57ddc2c01f7153cc702a65a1ecfc4a` |
| `popover-restore.svg` | `9085bfa5bb17ee86edc6139af362b2e1c42af187d9f921eeb83777d2e14ab09f` |
| `popover-close.svg` | `68e5780a5cbdcd79e8beba00a14520276decd23fbf452393253e96eb9683b701` |
| `popover-resize.svg` | `4bcfdbda628c52ceaa4e4913898a19c2272731680b6289e8695dd92b050f4eb2` |
| `popover-copy.svg` | `c812d71c54be0fed88dcbb0e540190a357036fc8e4dff6e9e5782adae8648ec9` |
| `manifest.json` | `a82fa4166be9d7394b44fcebf85d5b0084fabca5d435649bdf2d4525c6dcaf07` |

### 3. 非阻塞更正处置（N1–N8）

| note | 处置 | ADR 落点 |
|---|---|---|
| N1 头栏顺序缺 minimize、L5 双重计数抓手 | 已更正：顺序补 最小化/还原；计数改为 4 按钮 + 头栏抓手 + resize = 6 焦点位 | §19.6 第 1–2 项（S23） |
| N2 aria 标签漂移 | 由 C2 收敛：保留 shipped 名称，长名称仅描述 | §19.2（S20） |
| N3 评审板「8 icons + 16px 实机」不实 | 措辞更正为「仅 grip 为实机 16px；其余放大图；16px 为 L6 前待交付」；评审板重绘留后续美术写域 | §19.4 第 5 项（S22） |
| N4 close hover 对比未核 | 由 C3 补组合对比度行，显式 3:1 阈值 | §19.3 第 2–3 项（S21） |
| N5 CSS 残留（rotate / ::after / font-size / outline / motion） | 由 C5 进派发单与实现提交，标为实现增量非设计缺陷 | §19.5（S23） |
| N6 R1 勾选不可满足 | 改为「未引入；任何引入须先有 Lead R1 记录」 | §19.6 第 3 项（S23） |
| N7 Q12 时点与 L6 混写 | Q12 现时（派发前）；Q13/Q14 L6 前；L5/L6 仍 Lead / 用户-only | §19.6 第 4 项、§19.8（S23） |
| N8 范围 / 门禁说明 | 无需更正；本轮同样只写两处路径、不关任务 | §19 头部 |

### 4. 门禁状态与未决

- **Q12**：design-lead `approve_with_conditions`，**conditionally granted**；C1–C5 未满足则签核失效。本轮只满足 ADR 侧；实现提交侧与 design-lead 窄复审仍待完成。
- **Q13 / Q14**：已裁定（10% / L6 前必须），但均为**设计口径**；L5 核对、L6 用户收口；不得写成已交付。
- **未关闭**：T-0047 / T-0055 未 complete；D-239 / D-246 未关闭；T-0035 L6 仍记失败。
- **不由 Agent 代替**：验收 L0–L6（尤其 L5 真实会话、L6 用户点检）由 Lead / 用户执行；本轮未跑门禁、未改产品代码。

### 5. 决策留痕（L10）

```
Decision: T-0055 / D-254 由 visual-designer 以 append-only 方式把 REV-T-0047 的 C1–C5 写入 ADR-0030 §19（§18 实现门禁，SUPERSEDE S19–S23），并把 N1 头栏顺序/计数、N6 R1 勾选措辞、N7 Q12/Q13/Q14 时点等非阻塞更正同时落地；本证据记录逐条映射、首次只读核对、8 个 SVG + manifest 的 source SHA-256 与门禁状态。§1–§18 逐字保留，只写 ADR 与本证据两处。
Why: design-lead 仅给有条件签核，C1–C5 是派发与实现提交的硬前置；不写入 ADR 则实现者只会引用 §18 的 18% / 长 aria-label / 磁盘 SVG，重演两次 L6 否决和 shim 残留。按 D-237/L13 不留兼容层、按 D-242 不新增全局令牌、按 L10 在提交内留 Decision/Why；本轮为文档门禁而非实现，按验收阶梯 L5/L6 不由 Agent 代替，D-239 未关闭前 T-0035 L6 仍记失败。
```
