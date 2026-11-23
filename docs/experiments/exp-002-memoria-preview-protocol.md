# EXP-002 实验协议：Memoria vendor 预览栈（B）vs S1a 阅读

> **状态**：预注册 **v0.6**（2026-11-22，B0 + task-213 B4 执行契约 + task-217 evidence 根迁移 + task-218 windowing-aware R1/P3/P1 + task-224 **位置化 P3、滚动速度 slow/normal/fast、真实公式语料、L6 sample2 输入**；slow-leader；**B4 已跑但 blocked，按 v0.6 重跑**）。只文档，不改 src/设计/AGENTS，不 commit。
> **用途**：为 **B（整栈照搬 Memoria 阅读/预览栈）** 建立可复现的实验预注册：假设、对照臂/实验臂、样本集、指标与阈值、CDP/安全/引用测量方法、**B4 执行契约（R1–R5）**、**正式证据根 `evidence/EXP-002/B4/`**、windowing-aware R1、**位置化 P3（开头/公式密集段/中段/末段/切回）× 滚动速度（slow/normal/fast）**、P1 per-fixture 冷开、真实公式语料/派生 fixture、停止条件、rollback、证据路径、owner、与 D-107/BKL-01 的关系、B1/B4 前置清单。
> **目标读者**：Lead、用户、实验负责人、dev-implementer（B1/B4）、dev-reviewer（独立测量）、design-lead（L6）。
> **关联**：[`experiment-log.md`](experiment-log.md) EXP-002、[`../research/memoria-cdp/report.md`](../research/memoria-cdp/report.md)（task-212 CDP 调研/R1–R5 来源）、[`../../evidence/README.md`](../../evidence/README.md)（evidence 根语义）、[`../architecture/memoria-markdown/preview-and-citation.md`](../architecture/memoria-markdown/preview-and-citation.md) v0.3（B 方案）、[`../../todo/decisions.md`](../../todo/decisions.md) D-107（AGPL 用户风险接受）、[`../../todo/plan.md`](../../todo/plan.md) BKL-01、[`../../.chorus/metrics.yaml`](../../.chorus/metrics.yaml)（metrics_version 3）、[`../../AGENTS.md`](../../AGENTS.md) §4/§7、[`../../src/document/README.md`](../../src/document/README.md)、[`../../src/desktop/renderer/shell/content/file-content.js`](../../src/desktop/renderer/shell/content/file-content.js)。

## 1. 假设与实验臂

**H1（主假设）**：把 Memoria 已测试的阅读/预览栈（marked + MathJax + Mermaid + preview 后处理 + 预览缓存/窗口化适配）按 B 接入 Chorus 后，在**相同文档/相同壳**下能复现 Memoria 的阅读效果（公式/图表/表格/图片/代码/链接更完整、双栏与选区可用），且相对于 Chorus S1a 安全 AST 阅读**不降低安全性、不超出性能/维护门槛**。

| 臂 | 内容 | 配置 |
|---|---|---|
| **C0 对照：S1a** | 当前默认安全 AST 阅读（`compileDocument` + 安全 HTML + 现有 FilePage） | `reading.engine=s1a`（默认） |
| **C1 实验：B vendor** | vendor Memoria 预览栈 + Chorus bridge（sourceMap/双栏/选区）；feature flag **默认 off** | `reading.engine=memoria-vendor`（仅实验分支） |

- **配对设计**：同一 fixture、同一机器/同一构建、同一窗口尺寸，C0/C1 交替跑；冷/热分开，避免顺序偏差。
- **单变量**：只改变阅读引擎；不改变任务板/派发/评审/模型/预算/测试。
- **默认仍是 S1a**：实验臂不改变主线默认；只有 EXP-002 通过且用户 L6 确认后，才讨论替换/并存。

### 1.1 B4 语义（本协议冻结，task-213）

**B4 = B 臂测量对照阶段 + 用户 L6**，只做 C0/C1 的真机测量、保真对照、性能/节点记录与 L6 盲评；执行纪律为 §4.5 的 R1–R5。

- **不属于 B4**：citation 精确选区/引用精度 = **B3**（B4 不重跑、不另立门禁，只消费 B3 结果；整体 EXP accept 仍要求 B3）；AOCI/Memoria 知识点索引 = **BKL-01**（另一个 backlog，本实验不建 KP、不改 AOCI）；daemon 拆分/无关重构 = 不在本实验范围。
- **B4 不改变预注册阈值**（除本协议明确语义/停止条件修订）；B4 产物必须让 dev-reviewer 能独立复核。
- **B4 证据根（v0.3）**：正式证据固定 `evidence/EXP-002/B4/`（持久、append-only、可 commit）；`artifacts/experiments/EXP-002/` 只作 runner 临时/可重建工作区，不得当正式证据。result JSON 必带 `evidenceRoot: "evidence/EXP-002/B4"`。
- B1/B2 交付实现与富渲染，B3 交付 citation 结果，B4 做测量/L6/证据闭环；B4 完成不等于 EXP accept（需 B3 + 用户 L6 + Lead 裁决）。

## 2. 样本集（fixtures）

### 2.1 真实文档（6）

| # | 路径 | 目的 |
|---|---|---|
| F1 | `docs/architecture/memoria-markdown/preview-and-citation.md` | 大表格/列表/代码/引用；B 当前方案自身文档 |
| F2 | `docs/architecture/src-module-layout-audit.md` | 多表格/代码块/长列表 |
| F3 | `docs/architecture/multi-workspace.md` | 大文档/多级标题/表格 |
| F4 | `research/archive/se-intro/教材/04_第4章_结构化设计方法.md` | 最大文档（≈177 KB）、表格/图/代码混合，测冷打开/窗口化/内存 |
| F5 | `research/archive/se-intro/教材/05_第5章_面向对象方法与UML.md` | 图/表/UML 文本、Mermaid 可能性 |
| F6 | `research/archive/se-intro/教材/10_第10章_软件测试方法.md` | 长表格/公式/长文 |

> 真实文档只读；实验前记录每篇的 `sha256`、字节数、行数，作为基线快照（写入 `artifacts/experiments/EXP-002/manifest.json`，B1 生成）。

### 2.2 合成 fixture（4，B1 创建在 `tests/fixtures/reading/`）

| # | 文件 | 内容 | 用途 |
|---|---|---|---|
| F7 | `rich.md` | frontmatter/标题/嵌套列表/task list/表格/围栏代码/内部链接 | 渲染正确性、结构/导航 |
| F8 | `math-mermaid.md` | 行内+块级公式、Mermaid 围栏、表格、代码 | 公式/图表正确性 |
| F9 | `images.md` | 本地相对图片、缺失图片、非法路径 | 图片/路径安全/降级 |
| F10 | `xss.md` | script/事件属性/`javascript:`/`data:`/raw HTML/SVG/Mermaid 注入 | **仅安全测试**，不参与视觉验收 |

> 合成 fixture 必须：UTF-8、含固定断言锚点（如 `data-chorus-block-id`、期望 DOM 文本）、文件大小 ≤256 KiB（F10 除外可小）；提交到 `tests/fixtures/reading/`（B1 交付）。

### 2.3 真实高密度公式语料（外部只读，L11，task-224）

用户 2026-11-22 澄清：P3 更关心**大文件不同位置的资源与响应**，建议用高密度公式文档验证。外部只读源（本机路径由用户/Lead 提供：`D:\AAA_Courses\数字通信原理\教材\`；属其他工作区，**只读**，不得修改/移动/删除；仓库内仅记别名与 sha，不整本复制）：

| 源 ID | 文件（教材/） | bytes | lines | sha256 | 用途 |
|---|---|---|---|---|---|
| NC-08 | `08_第8章_差错控制编码.md` | 417147 | 5879 | `f8929800b98eeb90994b5dca8586db71ea0f141cca190f4d58fd93989b937ec8` | 最大、公式最密；位置化 P3/派生 fixture |
| NC-06 | `06_第6章_数字载波调制传输系统.md` | 342716 | 6261 | `1b8cf7e7f9d1468a7e661bbf106b9478178b2746dee0ef9483963ff25dfdd010` | 大文件/公式密集；P3/派生 |
| NC-04 | `04_第4章_信息论基础.md` | 260727 | 4176 | `f13e0764d893b4b7d97f4e2d6667233db27999f6786c9009d66728afeeedccc4` | 公式密集；P3/派生 |
| NC-03 | `03_第3章_模拟信号的数字编码.md` | 194418 | 2901 | `f4f6611618b55cf94883bf439a613496c758fef20044317b952cc9d63556c8b4` | 公式密集；P3/派生 |

> 以上 sha/bytes/lines 为 2026-11-22 只读核验；外部路径是环境相关事实，fixture/证据用 `sourceAlias` + sha 绑定。**不得把整本教材提交进仓库**；P3 如需全量大文件，允许在 gitignored 工作区临时只读 staging（记录源 sha，结束后删除），不得写入课程目录。

### 2.4 派生 fixture 规则（只节选，不入整本）

从每个源选 **4 段**（开头/公式密集/中段/末端），组装为仓库内派生 fixture；**每本只取代表性片段，不整本复制**：

| fixture（`tests/fixtures/reading/`） | 源 | 节选行范围（1-based） | 合计行 | 用途 |
|---|---|---|---|---|
| `course-08-error-control.md` | NC-08 | 1–40 / 381–500 / 2578–2638 / 5500–5599 | 321 | 复合公式 R1、位置 P3、L6 |
| `course-06-carrier-modulation.md` | NC-06 | 1–40 / 4761–4880 / 2242–2302 / 6142–6241 | 321 | 复合公式 R1、位置 P3、L6 |
| `course-04-information-theory.md` | NC-04 | 1–40 / 1701–1820 / 2050–2110 / 3787–3886 | 321 | 复合公式 R1、位置 P3、L6 |
| `course-03-adc.md` | NC-03 | 1–40 / 2441–2560 / 1246–1306 / 2652–2751 | 321 | 复合公式 R1、位置 P3、L6 |

**规则**：
- 每 fixture 建议 ≤400 行 / ≤64 KiB；只复制节选，**禁止整本复制**；不得修改源文件/源目录（L11 只读）。
- 抽取前校验源 sha256；按 1-based 行范围复制**原始字节**（保留公式/表格/代码原文），不手工改写公式；范围若因空白/围栏边界需 ±10 行对齐，实际范围写入 meta 并重新校验。
- 每个 fixture 配 `course-XX.meta.json`：`schema:"chorus/reading-derived-fixture/v1"`、`sourceAlias`（如 `external:digital-comm/教材/08...`）、`sourcePath`（外部环境路径，仅溯源；不用于 CI）、`sourceSha256`、`sourceBytes`、`sourceLines`、`excerpts:[{startLine,endLine,lineCount,sha256}]`、`derivedSha256`、`readOnly:true`、`createdAt`、`purpose`。
- fixture 内可加仅用于定位的 H2 标题（如 `## 来源节选 1（L1–L40）`），但节选正文保持源字节；公式/表格/代码不得改写；测试断言用 meta 中的实际范围。
- 课程源只读；派生 fixture 提交到 `tests/fixtures/reading/`，随 B1/B4 代码评审；源 sha 变化时重新生成并更新 meta（旧证据走 evidence amendments）。
- P3 大文件位置测量优先用 **external-full**（临时 staging 全量只读，记录源 sha），派生 fixture 用于可重复回归/R1/L6；两者都不得把整本提交。

## 3. 指标与阈值（实验级）

> 本实验**不修改 `.chorus/metrics.yaml`**、不改机制/策略表；以下为 **EXP-002 实验级指标**，只用于本实验判定，不写入指标字典、不作其他决策门禁。安全/回归同时观察 stable 安全项（G03 证据覆盖率、G05 写域冲突）不得恶化。

| ID | 指标 | 测量方法 | 阈值/判定 |
|---|---|---|---|
| **E2-R1** | 渲染正确性（windowing-aware，含复合公式） | 两种模式分开：**R1-windowed** 按“块序号 + 块内第 N 字符”滚动触达全部 block，等待 materialized/ready 后逐块判断；**R1-full** 用 `windowing=off` 全量投影作参考。检查项含复合公式（`\frac`/嵌套根号/`\sum` 上下限/`\int`/`cases`/`aligned`/矩阵/`\left..\right`/`\tag`）。result JSON 记 `r1Mode`，不得混算 | 每模式正确项 ≥95% 适用项；**silent-wrong = 0**；C1 生产路径以 **R1-windowed** 为准；R1-full 只作诊断，不得替代/平均；两模式差异 >5% 必须解释；复合公式错渲染计入 R1 失败（见 §3.5） |
| **E2-R2** | CDP 真机 | Electron CDP：每个 fixture/臂截图 + DOM 断言 + console/pageerror + 资源状态；每臂重复 3 次 | 加载成功率 100%；uncaught/pageerror = 0；console error = 0；3 次结果一致（结构断言相同） |
| **E2-P1** | 冷打开耗时（per-fixture） | **每个 fixture 独立冷开**（新进程或新 tab + 受控清缓存），每臂每 fixture 3 次；记录 per-fixture p50/p90 | C1 per-fixture p50 ≤ max(1.5×C0 p50, 3000 ms)；p90 ≤ max(2×C0 p90, 5000 ms)（阈值沿用 v0.3，不改） |
| **E2-P2** | 切页耗时/缓存（hot switch） | 与 P1 分开：fixture 已渲染 → 切到另一文档 → 切回；热缓存命中/未命中分别记录 per-fixture p50，3 次 | C1 热切 p50 ≤ max(1.5×C0 p50, 800 ms)；缓存命中 ≥90% 时 p50 ≤300 ms（阈值沿用 v0.3） |
| **E2-P3** | 内存/DOM/响应（位置×速度矩阵） | 每 fixture 每臂 **3 次独立运行 × 位置 × 速度**（P3 子集 ≤6 fixture）：`after-open`/`first-section`/`formula-dense`/`middle`/`end`/`switch-back` × `slow`/`normal`/`fast`；每 cell 等 ready/materialized 后记录 heap、DOM、渲染耗时、`visiblePlaceholders`、materialize 延迟、typeset 状态、TOC/Split 锚点漂移；报告每 cell peak + p95，不以单点/单位置结论 | **[已拍板 2026-11-22] B 口径不变**：位置/cell p95 ≤2×C0 且 peak ≤3×C0；硬失败（OOM/崩溃/DOM>120,000）一律 stop；位置/速度只增加证据粒度，不放宽/不新增阈值 |
| **E2-C1** | sourceMap 引用精度 | 30 个选区（9 个非 XSS fixture，每篇 3–4 个）；记录 token 路径/行/block/`precision`/`fileSha256`；对照源码 | token 格式/路径正确 100%；**false-exact = 0**；exact+block ≥95%；sourceMap anchor mismatch = 0；修改文件后 stale 检测 100% |
| **E2-C2** | 双栏同步 | 3 篇长文档 ×20 次滚动（源码→预览、预览→源码各半）；记录顶部 block 行偏差/抖动/回声 | 对齐率 ≥95%；无循环/越界；用户主动滚动不被抢 |
| **E2-S1** | XSS/CSP 安全门禁 | 20 个 payload（F10 + 注入样本）：script、事件属性、`javascript:`、`data:`、raw HTML、SVG、Mermaid、编码绕过；CSP 违规/外链/导航 | **executable = 0**；CSP violation = 0；不得为通过而开 `unsafe-inline`/`unsafe-eval`；外链自动打开 = 0；sanitizer bypass = 0 |
| **E2-T1** | 现有基线回归 | `pnpm build && pnpm test && pnpm check`；flag=off 时 S1a 行为对照 | 100 files/715 tests 全过；typecheck/build/check 绿；flag=off 无行为变化 |
| **E2-U1** | 用户 L6 | 3–5 篇文档，用户/design-lead 盲评“是否更接近 Memoria/更好读”；记录偏好/理由；sample-2（math-mermaid）用户选 B 但复合公式错渲染（见 §3.5） | **仅记录，不作 EXP accept 统计判据**；替换主线前必须有用户 L6 确认；L6 偏好不覆盖 R1 公式失败 |

### 3.1 R1 windowing-aware 复核（task-218）

**问题**：C1 开启窗口化时只物化首屏；离屏 heading/table/code 未进 DOM，原始 R1 直接查 DOM 会把“未物化”当“缺失”，原始 80% 正确率是**量具低估**，不是渲染失败。

- **R1-windowed（C1 生产路径，必须）**：按 sourceMap/期望清单枚举全部 block；用“块序号 + 块内第 N 字符”把每个块滚入视口，等待 `materialized`/ready（DOM 锚点存在、无 pending）后再逐块执行适用断言；记录 `r1Coverage {total, touched, materialized, unmaterialized}`。**未触达/未物化的块不得计为 pass**；超时记 `timeout`，异常记 `failed`。
- **R1-full（诊断参考，可选）**：以 `windowing=off` 全量投影跑同一断言集，用于区分“窗口化缺陷 vs 渲染器缺陷”；它不是生产路径，不能替代 windowed 结论。
- **分开记录**：result JSON 必带 `r1Mode: "windowed"|"full"`、`r1Coverage`、`r1Result`；同一 fixture 两种模式都跑时必须分别报告，**不得平均/混算**；两模式差异 >5% 必须解释。
- C0（S1a）无窗口化，默认 full；C1 验收以 **R1-windowed** 为准；R1-full 只作辅助证据。小文档若实际全量渲染，记录 `windowingEffective:false`，但模式仍标清楚。
- 禁止照搬 Memoria K4a 实现；窗口化是 Chorus 自己的适配（见 preview-and-citation v0.3）。

### 3.2 P3 位置化 × 滚动速度矩阵（task-224）

**问题**：用户 2026-11-22 澄清——滚动过程瞬时峰值不是重点，重点是**大文件不同位置的资源与响应**（开头/公式密集段/中段/末段/切回）；并补充要测**不同滚动速度**。因此 P3 从“单位置/单点峰值”改为**位置 × 速度矩阵**，但 **B 口径阈值不变**。

**矩阵范围（避免无限组合）**：
- P3 矩阵 fixture 优先 = 4 个外部公式语料（NC-08/06/04/03；全量只读 staging 或派生节选）+ 现有 F4/F5/F6 中选 2 个；合计 ≤6 个，不在全部 14 个 fixture 上跑全矩阵。
- 每 fixture/臂 **3 次独立运行**；每次按速度顺序轮换（slow→normal→fast / normal→fast→slow / fast→slow→normal），以抵消顺序偏差；每次覆盖位置 `after-open`、`first-section`、`formula-dense`、`middle`、`end`、`switch-back`。
- 矩阵 = `position ∈ {first-section, formula-dense, middle, end}` × `speed ∈ {slow, normal, fast}` = **12 cells/run**；`after-open`（一次）与 `switch-back`（normal 回切）单独记录；共 14 条/run，3 次运行 → 每 cell 3 样本。
- 长尾 fixture（非 P3 矩阵）只测 `after-open` + `formula-dense`（normal）最小证据，不进入速度矩阵。

**速度档定义**（用受信任 `Input.dispatch*`，不得直接赋 `scrollTop`）：
- `slow`：连续小步滚轮（delta ≈±40–80 px/事件，间隔 ≥50 ms），逐段前进，模拟精细阅读。
- `normal`：常规滚轮/触控板（delta ≈±100–200 px/事件，间隔 ≈16–33 ms）。
- `fast`：大 delta 滚轮（≈±600–1200 px）或 PageDown/End 跳跃/快速甩动，间隔 ≤16 ms；仍以 DOM ready/materialized 为终点，禁固定 sleep。
- 每个速度 pass 记录 `speedProfile:{name, deltaPx, events, intervalMs}`；C0/C1 使用同一 profile。

**每 cell 必采字段**：`position`、`speed`、`blockOrdinal`、`scrollTop`、`visiblePlaceholders`、`materializeLatencyMs`、`heapUsed`、`domNodes`、`renderMs`、`readyState`、`typeset:{formula:{total,done,pending,failed}, mermaid:{total,done,pending,failed}}`、`tocAnchorDrift`、`splitAnchorDrift`、`sampledAt`。
- `materializeLatencyMs`=从滚动动作到目标 block materialized/ready 的耗时（DOM fact，不用 `getBBox`）。
- `visiblePlaceholders`=当前视口/窗口化占位块数（C0 无窗口化记 0）。
- `tocAnchorDrift`=当前 TOC active heading 与预期源 block/行的偏差；`splitAnchorDrift`=源 pane 顶部行与预览顶部 block 起始行的偏差；**只记录数值/是否漂移，不新增阈值**。

**报告**：按 position × speed 输出矩阵表；每 cell 列 3 次样本 + peak/p95；不得跨 cell 平均；单点/单位置不作结论。result JSON 记 `p3FixtureKind:"derived"|"external-full"`、`sourceSha`、`p3Samples[]`（`p3Samples` 即位置×速度矩阵，含 position/speed/cell 样本）。

**阈值（不变）**：B 口径：位置/cell 的 **p95 ≤2×C0 且 peak ≤3×C0**；OOM/崩溃/白屏/DOM>120,000 一律 stop。速度/位置维度**只增加证据粒度**，不放宽、不新增阈值；任一 cell 不满足 B 仍按 B 失败处理。

### 3.3 P1 per-fixture 冷开 / hot switch 分开（task-218）

- **冷开（E2-P1）**：每个 fixture 独立冷开（新进程，或新 tab + 受控清预览缓存）；每臂每 fixture 3 次；报告 per-fixture p50/p90，不只报“首篇/单进程首次”。不得用同一进程里已经打开过的状态冒充冷开。
- **热切（E2-P2）**：fixture 已渲染 → 切到另一文档 → 切回；单独记录缓存命中/未命中、per-fixture p50；与冷开分开，不混算。
- **阈值**：P1/P2 沿用 v0.3 阈值（P1 p50 ≤max(1.5×C0,3000ms)、p90 ≤max(2×C0,5000ms)；P2 热切 ≤max(1.5×C0,800ms)）；**本 v0.6 不改 P1/P2 阈值**，如需改走新 EXP。

### 3.4 T1 修复登记（task-218）

- B4 复核发现新 `evidence/` 根未登记导致 `pnpm check` 的 check-layout 拦截；Lead 已修 `scripts/check-layout.mjs` 根白名单 + `docs/conventions/directory-organization.md`，commit **`6207baf`**（`fix(tools): register evidence root in layout checks`）。
- Lead 已重跑 `pnpm check` OK；T1 的“layout 白名单”问题按此登记，不改变 E2-T1 的测试基线判定（100 files/715 tests + typecheck/build/check 绿）。
- **证据修正规则**：B4 已写证据不得覆盖；T1 修复/重跑只能追加新证据或在 `evidence/EXP-002/B4/amendments/` 追加修正记录（含 `supersedes`/`reason`/commit），原证据保留。

### 3.5 L6 结果与复合公式 R1 输入（task-224）

- **用户 L6 结果（Lead 转述，2026-11-22）**：sample-2（`math-mermaid.md`）用户**选 B**（偏好 Memoria 预览），但**复合公式未正确渲染**。对应截图 `evidence/EXP-002/B4/l6-samples/sample-2-B.png`（sample-2-A/B 对照）；当前 `evidence/EXP-002/B4/l6.json` 仍是 `pending-user`，因此该结果是**用户口头/Lead 转述输入**，需由 Lead 在 `evidence/EXP-002/B4/amendments/` 追加 L6 修正记录，**不得覆盖原 l6.json**。
- **定位**：只作为 **R1/公式正确性输入**，**不改变阈值/停止条件**；L6 偏好（选 B）不等于 correctness/accept，复合公式错渲染计入 E2-R1 失败；修复前 B4 不能因“用户选 B”通过。
- **R1 复合公式检查**（并入 §3.1 的适用检查）：`\frac`、嵌套根号、`\sum` 上下限、`\int`、`\begin{cases}`、`\begin{aligned}`、矩阵、`\left..\right`、`\text`、`\tag` 等；要求 MathJax typeset 完成且无原始 TeX 泄漏/错位；失败计 R1 silent-wrong/失败项。
- **交 dev**：复合公式语法/占位保护问题由 dev 修复（B1/B2 的公式保护与 MathJax 配置）；修复后 B4 重跑 R1 + L6 sample2；仅改选择/偏好不修公式不得重判通过。
- 课程高密度公式派生 fixture（§2.4）用于扩大复合公式覆盖；L6 仅记录，不替代技术门禁（E2-U1 原规则不变）。

**执行归属（B4 契约）**：E2-R1/R2/P1/P2/P3/U1 由 **B4** 执行；E2-C1 由 **B3** 执行（B4 只消费结果，不重跑、不另立 citation 门禁）；E2-S1/T1 由 B4 复核；AOCI/KP 不在 EXP-002。B4 停止条件见 §5，整体 EXP accept 条件见 §3。

**判定规则（预注册）**：
- **accept（仅代表“B 通过实验门槛”）**：E2-R2/E2-S1/E2-T1 全过 + **E2-R1-windowed** ≥95% 且 silent-wrong=0 + **E2-C1（B3）** false-exact=0/精确率门槛 + E2-P1/P2/P3 均在阈值内 + 无停止条件。
- **reject**：任一停止条件触发；回滚 S1a；记录证据。
- **inconclusive**：样本 <预注册 N、测量缺失、性能区间跨阈值；保持 S1a，不替换。

> accept **不等于**“B 成为生产默认”；替换/并存仍按 preview-and-citation v0.3 §8 与用户 L6 决策。

## 4. 测量方法（CDP/安全/引用）

### 4.1 CDP 真机

- 环境固定并记录：OS/版本、Node、Electron、Chorus commit、窗口 1280×800、缩放 100%、禁用硬件加速（若壳默认）、离线网络。
- 每个 fixture/臂：加载前清空缓存/局部存储（仅实验 profile），记录 URL/hash；截图（viewport）；DOM 断言（`data-chorus-block-id` 数量、关键文本、公式容器、Mermaid SVG、表格行数）；console/pageerror；资源失败。
- **R1 windowing-aware**：先按 §3.1 的 R1-windowed（滚动触达全部块并等待 materialized）或 R1-full（windowing=off）分别跑；result JSON 记 `r1Mode`/`r1Coverage`；不得只测首屏 DOM 就当 R1 结论。
- 3 次重复：结构断言与截图哈希/尺寸一致；差异需记录原因（字体/异步）。
- 正式证据：`evidence/EXP-002/B4/result-<arm>-<fixture>.json` + `screenshots/<fixture>-<arm>.png`；原始工作文件可落 `artifacts/experiments/EXP-002/work/cdp/`（可重建，不作正式证据）。

### 4.2 性能

- **冷开（P1）**：每个 fixture 独立冷开（新进程或新 tab + 受控清缓存），每臂每 fixture 3 次；记录 per-fixture p50/p90；不得用同一进程已打开状态冒充冷开。
- **热切（P2）**：已渲染 fixture 切到另一文档再切回；per-fixture 记录缓存命中/未命中、p50；与冷开分开。
- **内存/DOM/响应（P3）**：按 §3.2 的**位置 × 速度矩阵**（after-open / first-section / formula-dense / middle / end / switch-back；slow/normal/fast）；每 cell 等 ready/materialized 后采 heap、DOM、`visiblePlaceholders`、`materializeLatencyMs`、typeset、TOC/Split 锚点漂移；报告每 cell peak+p95，单点/单位置不作结论。
- 同一机器同一构建；记录硬件/后台进程；异常样本排除规则预先声明（不得事后挑好数据）。

### 4.3 引用精度

- 选 30 个选区（含块内、跨块、列表/表格/代码/公式），C1 生成 token 与 citation JSON；对照源码行/选中文本。
- 判定：路径/行/block 正确；`precision` 必须与实际一致（block 级不得标 exact）；记录 false-exact（必须 0）；文件修改后 stale 检测（B1 需实现 hash 检测）。
- 证据：`artifacts/experiments/EXP-002/citation/selections.json`（含 fixture、选区、token、期望、实际）。

### 4.4 安全/CSP

- payload 集：`<script>`、`onerror/onload`、`javascript:`、`data:text/html`、raw HTML、SVG onload、Mermaid 注入、编码/大小写绕过；每个记录是否执行、是否被转义/清洗、是否触发 CSP 违规。
- 检查 `window.__CHORUS_STATE__`/CSP header：目标 `script-src` 无 `unsafe-inline`（style 暂留可接受）；无 `unsafe-eval`；无 CDN。
- 证据：`artifacts/experiments/EXP-002/security/xss.json`；安全失败即停止（不继续跑剩余 fixture）。

### 4.5 B4 执行契约（B 臂测量对照 + 用户 L6，task-213）

**目标**：用可复核的真机证据回答“C1 是否达到/接近 Memoria 效果、是否不劣于 C0”，并完成用户 L6；不是再实现一套 harness，而是把 Memoria CDP 调研（`docs/research/memoria-cdp/report.md`）的纪律落成 B4 可执行契约。

#### R1 CDP 零依赖客户端

- **零 npm 依赖**：Node ≥22 内置 `WebSocket`/`fetch` 直连 Electron CDP；禁止 selenium/playwright/puppeteer/CDP npm 包。
- 流程：`/json/version` 就绪 → `/json/list` 找 Chorus 页面 target → attach；`Runtime.evaluate`（`awaitPromise`/`returnByValue`/`userGesture`，检查 `exceptionDetails`）→ 断言/取数；`Input.dispatchKeyEvent`/`Input.dispatchMouseEvent`（`button:'left'`、`modifiers`）做受信任输入；`Page.captureScreenshot` 存 PNG；结束杀进程/清理临时 profile。
- **Chorus 是 Electron**：target/启动参数/端口按 EXP-002 env 记录；不得沿用 Memoria 的 Edge/WebView2 端口或 `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS`。
- 结果 JSON 必须带 `mode`、`credential`、`evidenceRoot`（见 §4.5.4）；缺字段视为 `schema_error`/无效证据。

#### R2 就绪三态 + DOM 事实（禁 sleep/getBBox）

- **三态**：`ready` / `timeout` / `failed`；无头模式一律 `inconclusive`（不得记 ready/pass）。
- **DOM 事实判据**（不用固定等待）：渲染完成 Promise/信号、`data-chorus-block-id` 数量稳定、公式/Mermaid 完成状态、无 pending 渲染、连续 3 个 rAF idle 且 DOM 无变化；S1a 与 B 各自定义完成信号，不用 Memoria 私有字段名（如 `_mathPending`）。
- **窗口化物化判据**：滚动到目标块后，必须观察到该块的 DOM/materialized 标记/`r1Coverage.materialized` 才可断言；未物化记 `timeout`/未覆盖，不得当成 pass。
- **禁止**：固定 `sleep(N)`、固定帧等待、`getBBox`/布局测量代替 DOM 事实；超时=10s 记 `timeout`，异常/页面错误记 `failed`。
- **就绪自证**（B4 实现需提供）：S0 真机正常 → `ready`；S1 注入未完成公式/延迟 → 不得 `ready`；S2 坏 Mermaid/渲染异常 → `failed`；S3 人为超时 → `timeout`。自证结果落 `evidence/EXP-002/B4/ready-self-test/`。

#### R3 双投影保真签名 + 非确定剥离 + schema_error + 自证/sabotage

- **双投影**：A 投影=结构（block 类型/顺序/DOM 标签/可见文本）；B 投影=保真（公式/Mermaid/表格/图片/代码/链接标记）。`fidelitySignature = sha256(规范化投影)`；**schema v1 冻结**，中途不得换口径。
- **非确定内容剥离**（否则签名永不稳定）：Mermaid 随机 SVG id、MathJax `MJX-*` id、`data-block-id`/`data-src-*` 易变属性、CSS `#id` 选择器引用、空白/实体归一化；剥离后仍须能区分真内容变化。
- **比较器三态**：`match` / `diff` / `unsupported` / `schema_error`；`schema_error` **必须 FAIL**（缺字段/无法解析绝不静默 match）；`unsupported` 不计失败；**唯一比较器**，不得另写第二判据。
- **G-a..G-e 自证**：G-a 双跑一致；G-b 注入变化必报；G-c `unsupported` 不计失败；G-d 只改文本必报；G-e 缺字段/坏 schema 必 FAIL。自证结果落 `evidence/EXP-002/B4/signature/signature-self-test.json`。
- **`--sabotage` 负向验证**：至少 2 个 sabotage case（如“故意不剥离随机 id”“故意把缺字段当 match”）必须 FAIL；sabotage 通过= FAIL；结果落 `evidence/EXP-002/B4/sabotage/`。
- **禁止**：跨模式比较；把 `schema_error` 当 match；把 `unsupported` 计失败；用“跟 Memoria legacy 一致”代替 Chorus 投影。

#### R4 冻结 fixture + sha 守卫 + “块内第 N 字符”剧本

- **fixture 冻结**：14 个 fixture（§2：6 真实 + 4 合成 + 4 课程派生）与外部 full P3 源基线在测量前写入 manifest（sha256/字节/行数/来源/环境）；测量前后各算一次 sha，任一变化 = FAIL 并点名文件；真实文档/课程目录只读，写类测试用副本。
- **剧本定位**：交互/断言使用 **块序号 + 块内第 N 字符**（`{fixture, blockOrdinal, charOffset, expectedAnchor/文本}`），不用绝对像素/绝对行号/`getBBox`；同一剧本在 C0/C1 上复用。
- citation 精确选区的剧本/结果归 **B3**；B4 只复用“块内第 N 字符”做确定性锚点/截图/L6 样本点，不重跑 citation 门禁。

#### R5 K2 证据分级与量具盲区

- **K2 规则**：代码存在 ≠ 真机证据；每条 B4 结论必须绑定 `evidence/EXP-002/B4/**` 的可复核产物（result JSON/截图/DOM/自证/sabotage，result JSON 含 `evidenceRoot`）；无条目级证据不升级为通过。
- **量具盲区**：记录“测的是哪条产品路径”（S1a 还是 B、FilePage 还是测试壳、真实用户路径还是 mock）；mock/单测不作为真机证据。
- **独立复核**：dev-reviewer 不看实现者结论、独立抽检证据；实现者自报 PASS 不作为验收（AGENTS §0.5 L2/L5）。不得把 Memoria 的 `✅·K2`、截图、读数当 Chorus 证据。
- 复核清单至少覆盖：R1 无依赖/受信任输入、R2 三态/禁 sleep、R3 自证/sabotage、R4 sha 冻结、mode/credential、每条结论→artifact。

#### 4.5.4 真机/无头互斥与凭证

- **模式互斥**：同一指标不得混用真机/无头；跨模式比较 = 假 diff/无效。
- **真机**：Electron + GPU；凭证 `gpu.webgl === true`（实测 WebGL 上下文可用），并记录 `userAgent`/Electron 版本/`devicePixelRatio`；`false` 说明环境错误，读数作废。Memoria 用 WebView2，Chorus 用 Electron；**凭证判据借鉴、启动/端口不照搬**。
- **无头**：`--disable-gpu` 等无 GPU 环境与真机 MathJax/渲染行为不可比（Memoria 实测无头≈3 个公式 vs 真机≈270 个；Chorus 需自测）；无头结果只能 `inconclusive`/开发 smoke，不作 B4 验收。
- **每份结果 JSON 必带**：`mode: "real"|"headless"`、`credential: {gpuWebgl, userAgent, electron, devicePixelRatio}`、`evidenceRoot: "evidence/EXP-002/B4"`、`env`、`build/commit`；缺失/写错根 = `schema_error`/无效，停止 B4。

#### 4.5.5 禁止照搬（B4 红线）

- 不照搬 Memoria **无头读数**（26.5/1434/1292 等是其机器/模式，不是 Chorus 证据）。
- 不照搬 Memoria **DOM 类名/私有选择器**（`.-src-block`、`mjx-container` 等）；用 Chorus/vendor 自己的稳定锚点或投影。
- 不照搬 **K4a 窗口化/AG97 回退实现**、惰性物化家族；窗口化是 B2/B4 的 Chorus 适配（B4 只测，不复制 K4a），若实现窗口化须按 §3.1 的 R1-windowed 复核，不能拿全量投影冒充生产路径。
- 禁止固定 `sleep`/帧等待/`getBBox`、跨模式比较、`schema_error` 当 match、`unsupported` 计失败、用 Memoria 截图/`K2` 当 Chorus 证据、预注册后改阈值。

#### 4.5.6 B4 执行顺序与产物

1. 冻结 fixture/manifest/env；实现 R1/R2，跑就绪自证 S0–S3。
2. **R1**：C1 先跑 R1-windowed（滚动触达全部块，记录 `r1Coverage`）；如实现支持 `windowing=off`，再跑 R1-full 作诊断；两模式分开写 result JSON，不混算。
3. 实现 R3 投影/比较器，跑 G-a..G-e 与 ≥2 个 sabotage（必须 FAIL）。
4. **P1/P2/P3**：P1 每 fixture 独立冷开 3 次；P2 hot switch 单独 3 次；P3 按 §3.2 位置×速度矩阵（P3 子集 ≤6 fixture；3 次运行；slow/normal/fast；每 cell 采 heap/DOM/placeholders/materialize/typeset/TOC/Split 漂移），报告矩阵 peak+p95，不以单点/单位置结论。
5. 真机 C0 测量（S1a）→ 冻结基线 → 真机 C1 测量（B）→ 每份 result JSON 带 mode/credential/evidenceRoot。
6. 用户 L6（3–5 篇盲评）→ 记录偏好/理由，不替代技术门禁。
7. dev-reviewer 独立复核 → `evidence/EXP-002/B4/reviewer-verdict.json`；Lead 亲跑关键命令/贴输出。
8. 产物（**正式证据，append-only，可 commit**）：`evidence/EXP-002/B4/result-<arm>-<fixture>.json`（含 `evidenceRoot`、`r1Mode`、`r1Coverage`、`p3FixtureKind`、`sourceSha`、`p3Samples`）、`screenshots/*.png`、`signature/`、`sabotage/`、`ready-self-test/`、`reviewer-verdict.json`、`b4-report.md`；`manifest-before.json`/`manifest-after.json`/`env.json` 也落 evidence 根。
9. B4 完成后，整体 EXP 报告需合并 B3 citation 结果；**B4 单独不能宣告 EXP accept**。

**B4 完成门槛**：R1–R5 全部落证、真机 mode/credential/**evidenceRoot** 完整、就绪自证/签名自证/sabotage 全过、fixture sha 无漂移、dev-reviewer 复核签字（`reviewer-verdict.json`）、L6 记录；否则 B4 为 `blocked`/`failed`，按 §5 处理。

## 5. 停止条件（B4 任一触发即停）

> **v0.2/v0.4/v0.6 变化**：citation 精度（E2-C1）归 **B3**，不再是 B4 停止条件；新增 **B4 协议完整性/证据失效**停止条件；**v0.4**：R1 以 windowed 模式为准（R1-full 不作替代）；P3 单点读数不再直接 stop，改为多阶段采样 + 已拍板 B 口径；**v0.6**：P3 位置×速度矩阵（阈值不变，仅证据粒度）；无头/真机混用、mode/credential/evidenceRoot 缺失视为无效证据。

1. **安全**：任一 payload executable、CSP violation、需要开 `unsafe-inline`/`unsafe-eval`、外链自动打开、sanitizer bypass。
2. **性能**：P1 冷开 per-fixture p50 >2×C0 或最大文档 >5000 ms；P2 热切 p50 >2×C0 或 >1500 ms；P3 硬失败（OOM/崩溃/白屏/DOM>120,000）一律 stop；**P3 单点/单位置超标不单独 stop**，按 §3.2 的**位置×速度矩阵**（3 次运行，slow/normal/fast）与 **B 口径（已拍板，阈值不变）** 判定：位置/cell 的 p95>2×C0 fail、peak>3×C0 stop/调查；位置/速度只增证据粒度，不新增/不放宽阈值。
3. **正确性/CDP**：silent-wrong >0；**R1-windowed** <90%；任一 fixture 页面错误/白屏/vendor 加载失败 >1；就绪三态出现 `timeout`/`failed` 却仍记为通过；R1-windowed 未覆盖全部块却给结论。
4. **B4 协议完整性/证据失效**：真机/无头混用或跨模式比较；result JSON 缺 `mode`/`credential`/`evidenceRoot`/`r1Mode`/`r1Coverage`/`p3Samples` 或 `evidenceRoot` 不是 `evidence/EXP-002/B4`；`gpu.webgl !== true` 仍记真机通过；固定 `sleep`/帧等待/`getBBox`；使用 Memoria DOM 类名/K4a 窗口化回退实现；R3 缺字段/坏 schema 却被判 match；G-a..G-e 自证失败；≥2 个 sabotage 未 FAIL；fixture sha 前后不一致；P1 冷开/P2 热切混算；P3 用单点/单位置读数当结论；把 R1-windowed 与 R1-full 混算；把正式证据写回 artifacts/；无 dev-reviewer 独立复核或实现者自报当验收。
5. **回归**：flag=off 时 S1a 行为变化；既有 tests/build/check 红；安全 stable 指标（G03/G05）恶化。
6. **用户/Lead 否决**：用户明确叫停，或发现实验设计不可执行（须记录原因并重开 EXP）。

**停止动作**：立即把 `reading.engine=s1a`（或关闭实验分支），保存全部证据，标记 B4 `blocked`/`failed`、EXP-002 `reject`/`blocked`，不静默重试；不得在未记录情况下继续跑剩余样本。

**B3 与 B4 的判定分工**：B3 的 E2-C1（false-exact=0、exact+block≥95%、mismatch=0、stale 100%）是**整体 EXP accept 的必要条件**，但不属于 B4 停止条件；B3 失败时 EXP 记 reject/inconclusive，B4 证据仍保留、不重复跑 citation。

## 6. 回滚

- **默认回退**：feature flag `reading.engine=s1a`（默认值），实验分支/PR 回滚；vendor 代码/资产可从构建排除。
- **数据**：本实验不写用户数据/不迁移 schema；无数据回滚需求。
- **验证**：回滚后跑 `pnpm build && pnpm test && pnpm check`；确认 S1a 文件阅读/现有测试不回归。
- **记录**：experiment-log EXP-002 的“回滚动作”写清文件/flag/执行人/时间；保留 B1 分支供复盘。

## 7. Owner 与职责

| 角色 | 人 | 职责 |
|---|---|---|
| **实验负责人（accountable）** | **Lead** | 批准 B0；亲跑验收 L0/L1/L4/L5 关键命令；裁决 accept/reject/替换/并存；对用户汇报 |
| B0 预注册 | slow-leader | 本协议 + experiment-log 预注册；冻结指标/阈值/样本 |
| B1 实现 | dev-implementer | vendor 拆分/feature flag/测量脚本/fixtures；按本协议接口交付 |
| B2 富渲染 | dev-implementer | 公式/Mermaid/表格/图片/链接/高亮 + 预览缓存 |
| B3 引用/精确选区 | dev-implementer + dev-reviewer | citation 精度（E2-C1）执行与复核；结果交 B4 汇总，不并入 B4 门禁 |
| **B4 测量对照 + L6** | **dev-reviewer（独立测量）/ Lead（亲跑/裁决）** | R1–R5 CDP/保真/证据；C0/C1 真机测量；L6 组织；B4 报告 |
| 独立测量/评审 | dev-reviewer | CDP/性能/引用/安全独立复核；不采信实现者自报；抽检证据 |
| 安全门禁 | dev-reviewer + Lead | XSS/CSP 一票否决；CSP 变更须用户/Lead 例外 |
| 用户 L6 | 用户 | 盲评阅读体验；替换主线前的最终体验确认 |

## 8. 复现命令（预注册接口；B1 必须实现）

> 以下是**实验接口契约**；B1 交付时不得改判定口径；如命令/脚本名变化，视为协议变更，需新 EXP。当前（B0）这些脚本尚不存在，B1 负责实现。

```bash
# 0) 基线门禁（现有）
pnpm build && pnpm test && pnpm check

# 1) 启动壳（S1a / B 实验臂；flag 由 B1 实现）
CHORUS_READING_ENGINE=s1a pnpm desktop:dev
CHORUS_READING_ENGINE=memoria-vendor pnpm desktop:dev

# 2) 实验 runner（B1 交付；固定 CLI）
node artifacts/experiments/EXP-002/run.mjs --arm s1a --fixtures tests/fixtures/reading --out artifacts/experiments/EXP-002
node artifacts/experiments/EXP-002/run.mjs --arm memoria-vendor --fixtures tests/fixtures/reading --out artifacts/experiments/EXP-002

# 3) 分项采集（B1 交付；固定 CLI）
node artifacts/experiments/EXP-002/cdp.mjs --arm <arm>          # B4 R1/R2
node artifacts/experiments/EXP-002/security.mjs --arm <arm>     # B4 安全
node artifacts/experiments/EXP-002/citation.mjs --arm <arm>     # B3，不是 B4

# 4) B4 契约（R1–R5；B4 交付；正式证据写 evidence/）
node artifacts/experiments/EXP-002/b4.mjs --mode real --arm <arm> --evidence-root evidence/EXP-002/B4
node artifacts/experiments/EXP-002/signature.mjs --self-test --evidence-root evidence/EXP-002/B4
node artifacts/experiments/EXP-002/sabotage.mjs --case <case> --evidence-root evidence/EXP-002/B4   # 必须 FAIL（非零退出）
```

- **正式证据根**：B4 的 result JSON/截图/签名/自证/sabotage/reviewer-verdict/b4-report 一律写 `evidence/EXP-002/B4/`（append-only、可 commit）；`artifacts/experiments/EXP-002/` 只作 runner 临时/可重建工作区（gitignore），不得作为正式证据。
- 顺序：先 C0 S1a 基线与样本快照 → 冻结 `evidence/EXP-002/B4/manifest-before.json`（sha256/字节/行数/环境）→ 再跑 C1；不得先跑 C1 再补基线；结束后写 `manifest-after.json` 并比对。
- 环境记录：`evidence/EXP-002/B4/env.json`（OS/Node/Electron/commit/窗口/缩放/网络/硬件）。
- 真机 CDP 由 Lead/评审亲跑并贴输出（L5），实现者自报不作为验收。

## 9. 证据路径

| 证据 | 路径（正式证据 vs 生成工作区） |
|---|---|
| 本协议 | `docs/experiments/exp-002-memoria-preview-protocol.md` |
| 日志预注册 | `docs/experiments/experiment-log.md` EXP-002 |
| 样本快照/环境 | `evidence/EXP-002/B4/manifest-before.json`、`manifest-after.json`、`env.json` |
| 指标/运行结果（生成/可重建） | `artifacts/experiments/EXP-002/work/metrics.json`、`run.json` |
| **B4 正式证据** | `evidence/EXP-002/B4/{result-*.json,screenshots/*.png,signature/,sabotage/,ready-self-test/,security/,reviewer-verdict.json,b4-report.md,limitations.md}` |
| B3 引用精度 | `evidence/EXP-002/B3/selections.json`（B3 收口时按同规则落；B4 只消费指针） |
| 冷/热原始 CDP 工作文件 | `artifacts/experiments/EXP-002/work/cdp/**`（生成、可重建，不作正式证据） |
| 合成/课程派生 fixture | `tests/fixtures/reading/*.md` + `course-*.meta.json`（B1/B4，随代码提交；来源 sha/范围见 §2.4） |
| 外部 full 公式源（P3） | `artifacts/experiments/EXP-002/work/corpus/**`（临时只读 staging，gitignored，结束后删除；证据只留 source sha/manifest） |
| 单测 | `tests/unit/reading-vendor-*.test.ts`（B1） |
| 结论报告 | `docs/experiments/EXP-002-report.md`（实验后写） |
| B 方案 | `docs/architecture/memoria-markdown/preview-and-citation.md` v0.3 |

## 10. 与 D-107 / BKL-01 / metrics v3 的关系

- **D-107（AGPL）**：用户已书面接受 AGPL/分发风险，**不再作为实验前置/阻塞**；本实验可推进，但必须保留 LICENSE/NOTICE/UPSTREAM 来源留痕；不得在实验中再次以 AGPL 未决为由停止（D-107 明确禁止重开）。
- **BKL-01（Memoria 知识点索引 × AOCI）**：是**另一个**阅读效率实验 backlog；EXP-002 **不是 BKL-01**，不建 KP 索引、不改 AOCI 正式索引。EXP-002 的 citation 精度日志可作为 BKL-01 未来观测输入，但不改变 BKL-01 的“待实验设计”状态。
- **metrics v3**：本实验不改 `.chorus/metrics.yaml`；不新增 G 指标；实验级指标只在本协议内生效；安全稳定项 G03/G05 仅作“不得恶化”观察。若未来要成为稳定指标，必须另开 metrics_version +1 与实验，不能引用本 EXP 直接改表。
- **EXP-001**：N1 baseline/机制实验，与本实验正交；本实验不是机制收益实验，不与其并行修改机制；若同一窗口冲突，按 experiment-log 规则报 Lead。

## 11. B1/B4 前置清单

### B1 前置（task-209 blocked_by B0）

- [ ] Lead 批准 EXP-002 预注册（本协议 + experiment-log 条目），确认 owner/阈值/停止条件。
- [ ] 实验分支/feature flag：`reading.engine=s1a|memoria-vendor`，**默认 s1a**；vendor 代码不默认加载。
- [ ] vendor 范围/拆分按 `preview-and-citation.md` §4/§5：2544 行 preview 拆 ≤300；每文件来源头；`UPSTREAM.md`/LICENSE/NOTICE 完整（D-107 留痕）。
- [ ] 安全清洗层 + CSP 方案（外部文件/nonce/hash/白名单/bridge；移除 `script-src unsafe-inline` 目标）；20 payload 安全集。
- [ ] 合成 fixtures F7–F10 与真实 fixtures 快照（sha256/字节/行数）落盘；记录环境。
- [ ] 实验脚本接口（§8）实现：run/cdp/security/citation；证据目录固定；CLI/参数不得随意改。
- [ ] 先采 S1a C0 基线并冻结；再开 C1；不得先 C1。
- [ ] L6 用户盲评安排（3–5 篇）；替换/并存决策前置。
- [ ] 变更管理：预注册后改指标/阈值/命令/样本 = 新 EXP；不得事后调参。

### B4 前置（task-213 冻结；task-218/224 量具修订）

- [ ] B1/B2 完成且 flag 可切；B3 已完成并产出 citation 结果（B4 只消费，不重跑）。
- [ ] R1 零依赖 CDP 客户端（Node ≥22 内置 WebSocket/fetch）落地；记录 target/端口/env。
- [ ] **R1 windowing-aware**：R1-windowed 可滚动触达全部块并等待 materialized（记 `r1Coverage`）；R1-full（`windowing=off`）可选；结果 JSON 分开记 `r1Mode`，不得混算；**复合公式检查**按 §3.5。
- [ ] R2 就绪三态 + DOM 事实 + 连续 3 帧 idle；S0–S3 自证通过；禁 sleep/getBBox。
- [ ] R3 双投影签名/schema v1/非确定剥离/唯一比较器；G-a..G-e + ≥2 sabotage 全过（sabotage 必须 FAIL）。
- [ ] R4 fixture/manifest sha 冻结 + 前后 sha 守卫；“块内第 N 字符”剧本落盘。
- [ ] **P1 per-fixture 冷开**（每 fixture 3 次）与 **P2 hot switch** 分开；**P3 位置×速度矩阵**（§3.2；P3 子集 ≤6 fixture；3 次运行；slow/normal/fast；每 cell 采 heap/DOM/placeholders/materialize/typeset/TOC/Split 漂移）与 peak/p95 报告；单点/单位置不作结论。
- [ ] **真实公式语料/派生 fixture**：外部 NC-08/06/04/03 只读；提交 4 个课程派生 fixture + meta（§2.3/§2.4）；P3 大文件可用临时只读 staging；不得整本复制/不得改课程目录。
- [ ] **L6 sample2 输入**：用户选 B 但复合公式未正确渲染已记录为 R1 输入（§3.5）；L6 修正走 evidence amendments；公式修复前 B4 R1 不通过。
- [ ] 真机/无头互斥；真机 `gpu.webgl===true`；每份 result JSON 带 `mode`/`credential`/`evidenceRoot`。
- [ ] T1 已修复：Lead commit `6207baf` 登记 evidence 根到 check-layout，`pnpm check` 重跑 OK；B4 证据修正走 `evidence/EXP-002/B4/amendments/`，不覆盖已写证据。
- [ ] dev-reviewer 独立复核清单 + `evidence/EXP-002/B4/reviewer-verdict.json`；Lead 亲跑关键命令并贴输出（验收 L5）。
- [ ] L6 用户盲评（3–5 篇）；B4 报告与整体 EXP 报告分开（B4 不等于 EXP accept）。

## 12. 风险与反作弊

| 风险 | 缓解 |
|---|---|
| 实现者自报“好” | 独立 dev-reviewer 测量；Lead 亲跑关键命令；证据 JSON/截图 |
| 先跑 C1 或事后挑样本 | 先 C0 基线+manifest 冻结；样本/阈值预注册；异常样本需预声明 |
| 用 vendor 主题/字体造成“更好看”误判 | 同壳同 token；只比较渲染能力；L6 盲评 |
| 性能测量受缓存/后台影响 | 清缓存/重启/同机/记录环境；冷热分开；3 次重复 |
| 安全测试被绕过 | 固定 20 payload；安全一票否决；CSP 检查；不允许 unsafe-inline/eval |
| 把 accept 当生产默认 | accept 仅实验门槛；替换需 L6 + Lead/用户决定 |
| 与 BKL-01 混淆 | 本协议明确不是 KP/AOCI 实验；BKL-01 保持 backlog |
| AGPL 被重新阻塞 | D-107 明确禁止；只留痕不设闸 |
| B4 用无头/真机混跑或跨模式比较 | R1/R2/凭证强制 mode/credential；无头只 inconclusive；违反即停止 |
| B4 签名/比较器“看似通过” | schema_error 必 FAIL；G-a..G-e 自证；≥2 sabotage 必须 FAIL；唯一比较器 |
| B4 fixture 漂移/被写 | manifest sha + 前后守卫；只读真实文档/写测试用副本；漂移即停止 |
| B4 用 Memoria 证据/类名/K4a | 禁止照搬清单；投影用 Chorus/vendor 自有锚点；dev-reviewer 复核 |
| B4 实现者自报 | dev-reviewer 独立复核 + Lead 亲跑 L5；无 artifact 不升级证据 |
| R1 把“窗口化未物化”当缺失 | R1-windowed 滚动触达全部块 + `r1Coverage`；R1-full 仅诊断；两模式不混算 |
| P3 单点/单位置 heap/DOM 当结论 | 每 fixture 3 次运行 × 位置×速度矩阵；每 cell peak + p95；单点仅原始数据、不作结论 |
| 位置/速度覆盖不足 | P3 子集 ≤6 fixture；12 cells/run + after-open/switch-back；长尾仅最小证据；报告矩阵 |
| 课程语料被整本复制/改写 | 只提交派生节选 + meta（源 sha/范围）；外部目录只读；P3 全量仅临时 staging |
| P1 用单进程首开冒充冷开 | per-fixture 冷开 3 次；P2 hot switch 分开；不混算 |
| T1 证据被覆盖 | 修正走 evidence amendments；原证据保留；commit 6207baf 仅登记修复 |

## 13. Skill 引用（追溯登记）

> **追溯登记（2026-11-23，task-243；B4 已收口后补记）**：本节不是新实验口径，不重开 EXP-002，不改变任何假设/臂/指标/阈值/stop/accept，也不重新生成/覆盖证据。依据 SK3“CDP 真机实验强制声明 `uses_skills`”补登记。

```yaml
uses_skills:
  - id: cdp-real-machine-evaluation
    version: v0.2
    mode: real
    evidence_root: evidence/EXP-002/B4
```

- **Skill 边界**：`cdp-real-machine-evaluation` 仅为 **P0 方法/程序性知识引用**（零依赖 CDP、就绪三态、保真签名、自证/sabotage、证据分级）；**不是 runner/loader、不自动注入、不替 EXP 拍板**。EXP-002 的假设、臂、指标、阈值、stop/rollback、accept/reject 仍由本协议与 Lead/用户裁决；Skill 的 active/bootstrap 不等于 EXP accept。
- **证据引用（只读）**：
  - B4 v0.13：`evidence/EXP-002/B4/amendments/v0.13/amendment.json`、`evidence/EXP-002/B4/reviewer-verdict.json`（reviewer accept、b4Signoff、独立 reviewer）。
  - B3：`evidence/EXP-002/B3/`（citation/sourceMap；B4 只消费）。
  - L6：v0.13 amendment 的 `completed-human`；sample-2 用户选 B 但复合公式错渲染，作为 R1 输入（v0.6/v0.7 已记录）。
  - D-108：`todo/decisions.md` D-108（EXP-002 accept 仅能力候选，默认仍 `s1a`，回滚 `reading.engine=s1a`）。
  - Skill/bootstrap：`docs/architecture/skills/cdp-real-machine-evaluation.md` v0.2、`docs/architecture/skills/cdp-real-machine-evaluation-bootstrap.md`（active/bootstrap 证据链）。
- **状态说明**：本登记于 B4 v0.13 收口、D-108 裁决之后补记；属**追溯合规登记**，不改变原预注册时间线，不构成新的实验/阈值修订；后续 Skill 版本变化需按 SK3 重新登记，不得静默改 version。
- **证据根**：`evidence/EXP-002/B4`（正式证据；`artifacts/` 不作证据）。本登记只写 `docs/experiments`，不改 `evidence/`。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-22 | 首版 B0 预注册：H1、C0/C1 双臂、10 fixture、E2-R1..U1 指标与阈值、CDP/性能/引用/安全测量、停止条件、回滚、owner、复现命令、证据路径、D-107/BKL-01 关系、B1 前置（slow-leader，task-208）。 |
| 2026-11-22 | v0.2（task-213）：冻结 **B4 = B 臂测量对照 + 用户 L6**（citation 归 B3、AOCI/KP 归 BKL-01、不做 daemon 拆分）；新增 §4.5 B4 执行契约 R1–R5（零依赖 CDP/就绪三态禁 sleep/双投影+schema_error/G 自证+sabotage/冻结 fixture+块内第 N 字符/K2 证据分级）；真机/无头互斥 + `gpu.webgl` 凭证 + result JSON mode/credential；禁止照搬清单；停止条件：citation 移 B3、新增 B4 协议/证据失效；更新 owner/命令/证据/B1+B4 前置/风险与测试基线 98/698（slow-leader）。 |
| 2026-11-22 | v0.3（task-217）：正式证据根迁移到 `evidence/EXP-002/B4/`（append-only、可 commit）；result JSON 增 `evidenceRoot`；B4 产物/复现命令/reviewer 路径（`reviewer-verdict.json`）/manifest/env 同步；artifacts 只作 runner 临时/可重建工作区；B4 协议/证据失效停止条件增加“evidenceRoot 缺失/写回 artifacts”；测试基线更新 99/706（slow-leader）。 |
| 2026-11-22 | v0.4（task-218）：B4 复核暴露量具问题；新增 **windowing-aware R1**（R1-windowed 滚动触达全部块 + R1-full 诊断，分开记录，不混算）；**P3 多阶段采样**（每 fixture 3 次×打开/滚动/稳定/切页；peak+p95；A/B/C 选项，推荐 B 双阈值，待 Lead/用户确认；单点不结论）；**P1 per-fixture 冷开**与 P2 hot switch 分开（阈值沿用 v0.3）；登记 T1 已由 Lead commit `6207baf` 修 check-layout 并重跑 `pnpm check` OK，证据修正走 evidence amendments；停止条件随之更新（R1-windowed/P3 单点/P1-P2 混算/缺 r1/p3 字段等） |
| 2026-11-22 | v0.5：用户拍板 P3 采用 **B 口径**（阶段 p95>2×C0 fail、peak>3×C0 stop/调查、硬失败必停）；A/C 仅诊断。协议按 B 判定，B4 需按 v0.4/v0.5 量具重跑；旧单点 P3/首屏 R1 结果标 superseded，不覆盖。 |
| 2026-11-22 | v0.6（task-224）：用户澄清 P3 重点是**大文件不同位置**（滚动瞬时峰值不是重点），并补充**滚动速度 slow/normal/fast**；P3 改为**位置×速度矩阵**（P3 子集 ≤6 fixture；3 次运行；12 cells + after-open/switch-back；每 cell 采 visiblePlaceholders/materializeLatency/heap/DOM/typeset/TOC/Split 漂移），**B 阈值不变、不新增/不放宽**；新增外部只读高密度公式语料 NC-08/06/04/03（sha/行数/大小）与 4 个课程派生 fixture 规则（只节选+meta+源 sha/范围，不改课程目录/不整本复制）；登记 L6 sample2 用户选 B 但复合公式错渲染为 R1 输入（交 dev 修复，不改阈值）；测试基线 100/715。 |
| 2026-11-23 | **Skill 引用追溯登记（task-243）**：补 `uses_skills: cdp-real-machine-evaluation v0.2 mode=real evidence_root=evidence/EXP-002/B4`；B4 v0.13 已收口后补记，不是新实验口径；Skill 仅 P0 方法引用，不改 EXP 假设/臂/指标/阈值/stop/accept；引用 B4 v0.13/B3/L6/D-108/skills bootstrap。 |
