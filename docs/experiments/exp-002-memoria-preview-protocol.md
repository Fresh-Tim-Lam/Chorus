# EXP-002 实验协议：Memoria vendor 预览栈（B）vs S1a 阅读

> **状态**：预注册 v0.1（2026-11-22，B0，slow-leader；**planned，未开跑**）。只文档，不改 src/设计/AGENTS，不 commit。
> **用途**：为 **B（整栈照搬 Memoria 阅读/预览栈）** 建立可复现的实验预注册：假设、对照臂/实验臂、样本集、指标与阈值、CDP/安全/引用测量方法、停止条件、rollback、证据路径、owner、与 D-107/BKL-01 的关系、B1 前置清单。
> **目标读者**：Lead、用户、实验负责人、dev-implementer（B1）、dev-reviewer（独立测量）、design-lead（L6）。
> **关联**：[`experiment-log.md`](experiment-log.md) EXP-002、[`../architecture/memoria-markdown/preview-and-citation.md`](../architecture/memoria-markdown/preview-and-citation.md) v0.3（B 方案）、[`../../todo/decisions.md`](../../todo/decisions.md) D-107（AGPL 用户风险接受）、[`../../todo/plan.md`](../../todo/plan.md) BKL-01、[`../../.chorus/metrics.yaml`](../../.chorus/metrics.yaml)（metrics_version 3）、[`../../AGENTS.md`](../../AGENTS.md) §4/§7、[`../../src/document/README.md`](../../src/document/README.md)、[`../../src/desktop/renderer/shell/content/file-content.js`](../../src/desktop/renderer/shell/content/file-content.js)。

## 1. 假设与实验臂

**H1（主假设）**：把 Memoria 已测试的阅读/预览栈（marked + MathJax + Mermaid + preview 后处理 + 预览缓存/窗口化适配）按 B 接入 Chorus 后，在**相同文档/相同壳**下能复现 Memoria 的阅读效果（公式/图表/表格/图片/代码/链接更完整、双栏与选区可用），且相对于 Chorus S1a 安全 AST 阅读**不降低安全性、不超出性能/维护门槛**。

| 臂 | 内容 | 配置 |
|---|---|---|
| **C0 对照：S1a** | 当前默认安全 AST 阅读（`compileDocument` + 安全 HTML + 现有 FilePage） | `reading.engine=s1a`（默认） |
| **C1 实验：B vendor** | vendor Memoria 预览栈 + Chorus bridge（sourceMap/双栏/选区）；feature flag **默认 off** | `reading.engine=memoria-vendor`（仅实验分支） |

- **配对设计**：同一 fixture、同一机器/同一构建、同一窗口尺寸，C0/C1 交替跑；冷/热分开，避免顺序偏差。
- **单变量**：只改变阅读引擎；不改变任务板/派发/评审/模型/预算/测试。
- **默认仍是 S1a**：实验臂不改变主线默认；只有 EXP-002 通过且用户 L6 确认后，才讨论替换/并存。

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

## 3. 指标与阈值（实验级）

> 本实验**不修改 `.chorus/metrics.yaml`**、不改机制/策略表；以下为 **EXP-002 实验级指标**，只用于本实验判定，不写入指标字典、不作其他决策门禁。安全/回归同时观察 stable 安全项（G03 证据覆盖率、G05 写域冲突）不得恶化。

| ID | 指标 | 测量方法 | 阈值/判定 |
|---|---|---|---|
| **E2-R1** | 渲染正确性 | 每 fixture ×适用检查项（表格/嵌套列表/task/frontmatter/公式/Mermaid/图片/代码/链接/标题锚点）；对照期望 DOM/截图 | 正确项 ≥95% 适用项；**silent-wrong = 0**（明确降级为源码/提示可接受，错误渲染不可） |
| **E2-R2** | CDP 真机 | Electron CDP：每个 fixture/臂截图 + DOM 断言 + console/pageerror + 资源状态；每臂重复 3 次 | 加载成功率 100%；uncaught/pageerror = 0；console error = 0；3 次结果一致（结构断言相同） |
| **E2-P1** | 冷打开耗时 | 冷启动后首次打开每个 fixture；记录 p50/p90（≥2 次冷跑，取中位） | C1 p50 ≤ max(1.5×C0 p50, 3000 ms)；p90 ≤ max(2×C0 p90, 5000 ms)（最大 F4 单独记录） |
| **E2-P2** | 切页耗时/缓存 | 已渲染 fixture 切走→切回；热缓存命中/未命中分别记录 p50 | C1 热切 p50 ≤ max(1.5×C0 p50, 800 ms)；**缓存命中 ≥90%** 时 p50 ≤300 ms（B 不劣于 S1a；更好是预期方向） |
| **E2-P3** | 内存/DOM 规模 | CDP `Performance.getMetrics`/`Memory` + DOM 节点计数；每 fixture 记录峰值 | C1 JS heap ≤2×C0；DOM 节点 ≤2×C0 且最大 fixture ≤120,000；无 OOM/崩溃 |
| **E2-C1** | sourceMap 引用精度 | 30 个选区（9 个非 XSS fixture，每篇 3–4 个）；记录 token 路径/行/block/`precision`/`fileSha256`；对照源码 | token 格式/路径正确 100%；**false-exact = 0**；exact+block ≥95%；sourceMap anchor mismatch = 0；修改文件后 stale 检测 100% |
| **E2-C2** | 双栏同步 | 3 篇长文档 ×20 次滚动（源码→预览、预览→源码各半）；记录顶部 block 行偏差/抖动/回声 | 对齐率 ≥95%；无循环/越界；用户主动滚动不被抢 |
| **E2-S1** | XSS/CSP 安全门禁 | 20 个 payload（F10 + 注入样本）：script、事件属性、`javascript:`、`data:`、raw HTML、SVG、Mermaid、编码绕过；CSP 违规/外链/导航 | **executable = 0**；CSP violation = 0；不得为通过而开 `unsafe-inline`/`unsafe-eval`；外链自动打开 = 0；sanitizer bypass = 0 |
| **E2-T1** | 现有基线回归 | `pnpm build && pnpm test && pnpm check`；flag=off 时 S1a 行为对照 | 96 files/675 tests 全过；typecheck/build/check 绿；flag=off 无行为变化 |
| **E2-U1** | 用户 L6 | 3–5 篇文档，用户/design-lead 盲评“是否更接近 Memoria/更好读”；记录偏好/理由 | **仅记录，不作 EXP accept 统计判据**；替换主线前必须有用户 L6 确认 |

**判定规则（预注册）**：
- **accept（仅代表“B 通过实验门槛”）**：E2-R2/E2-S1/E2-T1 全过 + E2-R1≥95% 且 silent-wrong=0 + E2-C1 false-exact=0/精确率门槛 + E2-P1/P2/P3 均在阈值内 + 无停止条件。
- **reject**：任一停止条件触发；回滚 S1a；记录证据。
- **inconclusive**：样本 <预注册 N、测量缺失、性能区间跨阈值；保持 S1a，不替换。

> accept **不等于**“B 成为生产默认”；替换/并存仍按 preview-and-citation v0.3 §8 与用户 L6 决策。

## 4. 测量方法（CDP/安全/引用）

### 4.1 CDP 真机

- 环境固定并记录：OS/版本、Node、Electron、Chorus commit、窗口 1280×800、缩放 100%、禁用硬件加速（若壳默认）、离线网络。
- 每个 fixture/臂：加载前清空缓存/局部存储（仅实验 profile），记录 URL/hash；截图（viewport）；DOM 断言（`data-chorus-block-id` 数量、关键文本、公式容器、Mermaid SVG、表格行数）；console/pageerror；资源失败。
- 3 次重复：结构断言与截图哈希/尺寸一致；差异需记录原因（字体/异步）。
- 证据：`artifacts/experiments/EXP-002/cdp/<fixture>-<arm>.json` + `screenshots/<fixture>-<arm>.png`。

### 4.2 性能

- 冷打开：清空预览缓存/重启壳后首次打开；用 CDP `Performance`/`performance.now()` 标记（文件加载→首帧/渲染完成）；每臂每 fixture ≥2 次，取 p50/p90。
- 切页：已打开 A→B→A，记录热缓存命中/未命中；3 次重复。
- 内存：打开后等 1s 稳定，取 JS heap/节点数；切走后记录释放情况（若窗口化/缓存）。
- 同一机器同一构建；记录硬件/后台进程；异常样本排除规则预先声明（不得事后挑好数据）。

### 4.3 引用精度

- 选 30 个选区（含块内、跨块、列表/表格/代码/公式），C1 生成 token 与 citation JSON；对照源码行/选中文本。
- 判定：路径/行/block 正确；`precision` 必须与实际一致（block 级不得标 exact）；记录 false-exact（必须 0）；文件修改后 stale 检测（B1 需实现 hash 检测）。
- 证据：`artifacts/experiments/EXP-002/citation/selections.json`（含 fixture、选区、token、期望、实际）。

### 4.4 安全/CSP

- payload 集：`<script>`、`onerror/onload`、`javascript:`、`data:text/html`、raw HTML、SVG onload、Mermaid 注入、编码/大小写绕过；每个记录是否执行、是否被转义/清洗、是否触发 CSP 违规。
- 检查 `window.__CHORUS_STATE__`/CSP header：目标 `script-src` 无 `unsafe-inline`（style 暂留可接受）；无 `unsafe-eval`；无 CDN。
- 证据：`artifacts/experiments/EXP-002/security/xss.json`；安全失败即停止（不继续跑剩余 fixture）。

## 5. 停止条件（任一触发即停）

1. **安全**：任一 payload executable、CSP violation、需要开 `unsafe-inline`/`unsafe-eval`、外链自动打开、sanitizer bypass。
2. **性能**：冷打开 p50 >2×C0 或最大文档 >5000 ms；切页 p50 >2×C0 或 >1500 ms；heap >2×C0；OOM/崩溃/持续卡死。
3. **引用精度**：false-exact >0；exact+block <80%；sourceMap anchor mismatch >0；token 路径/行错误；stale 未提示。
4. **正确性**：silent-wrong >0；E2-R1 <90%；任一 fixture 页面错误/白屏；vendor 加载失败 >1 fixture。
5. **回归**：flag=off 时 S1a 行为变化；既有 tests/build/check 红；安全 stable 指标（G03/G05）恶化。
6. **用户/Lead 否决**：用户明确叫停，或发现实验设计不可执行（须记录原因并重开 EXP）。

**停止动作**：立即把 `reading.engine=s1a`（或关闭实验分支），保存全部证据，标记 EXP-002 `reject`/`blocked`，不静默重试；不得在未记录情况下继续跑剩余样本。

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
node artifacts/experiments/EXP-002/cdp.mjs --arm <arm>
node artifacts/experiments/EXP-002/security.mjs --arm <arm>
node artifacts/experiments/EXP-002/citation.mjs --arm <arm>
```

- 顺序：先 C0 S1a 基线与样本快照 → 冻结 `artifacts/experiments/EXP-002/manifest.json`（sha256/字节/行数/环境）→ 再跑 C1；不得先跑 C1 再补基线。
- 环境记录：`artifacts/experiments/EXP-002/env.json`（OS/Node/Electron/commit/窗口/缩放/网络/硬件）。
- 真机 CDP 由 Lead/评审亲跑并贴输出（L5），实现者自报不作为验收。

## 9. 证据路径

| 证据 | 路径（预期；B1/实验产出） |
|---|---|
| 本协议 | `docs/experiments/exp-002-memoria-preview-protocol.md` |
| 日志预注册 | `docs/experiments/experiment-log.md` EXP-002 |
| 样本快照/环境 | `artifacts/experiments/EXP-002/manifest.json`、`env.json` |
| 指标/运行结果 | `artifacts/experiments/EXP-002/metrics.json`、`run.json` |
| CDP/截图 | `artifacts/experiments/EXP-002/cdp/*.json`、`screenshots/*.png` |
| 安全 | `artifacts/experiments/EXP-002/security/xss.json` |
| 引用精度 | `artifacts/experiments/EXP-002/citation/selections.json` |
| 合成 fixture | `tests/fixtures/reading/*.md`（B1） |
| 单测 | `tests/unit/reading-vendor-*.test.ts`（B1） |
| 结论报告 | `docs/experiments/EXP-002-report.md`（实验后写） |
| B 方案 | `docs/architecture/memoria-markdown/preview-and-citation.md` v0.3 |

## 10. 与 D-107 / BKL-01 / metrics v3 的关系

- **D-107（AGPL）**：用户已书面接受 AGPL/分发风险，**不再作为实验前置/阻塞**；本实验可推进，但必须保留 LICENSE/NOTICE/UPSTREAM 来源留痕；不得在实验中再次以 AGPL 未决为由停止（D-107 明确禁止重开）。
- **BKL-01（Memoria 知识点索引 × AOCI）**：是**另一个**阅读效率实验 backlog；EXP-002 **不是 BKL-01**，不建 KP 索引、不改 AOCI 正式索引。EXP-002 的 citation 精度日志可作为 BKL-01 未来观测输入，但不改变 BKL-01 的“待实验设计”状态。
- **metrics v3**：本实验不改 `.chorus/metrics.yaml`；不新增 G 指标；实验级指标只在本协议内生效；安全稳定项 G03/G05 仅作“不得恶化”观察。若未来要成为稳定指标，必须另开 metrics_version +1 与实验，不能引用本 EXP 直接改表。
- **EXP-001**：N1 baseline/机制实验，与本实验正交；本实验不是机制收益实验，不与其并行修改机制；若同一窗口冲突，按 experiment-log 规则报 Lead。

## 11. B1 前置清单（task-209 blocked_by B0）

- [ ] Lead 批准 EXP-002 预注册（本协议 + experiment-log 条目），确认 owner/阈值/停止条件。
- [ ] 实验分支/feature flag：`reading.engine=s1a|memoria-vendor`，**默认 s1a**；vendor 代码不默认加载。
- [ ] vendor 范围/拆分按 `preview-and-citation.md` §4/§5：2544 行 preview 拆 ≤300；每文件来源头；`UPSTREAM.md`/LICENSE/NOTICE 完整（D-107 留痕）。
- [ ] 安全清洗层 + CSP 方案（外部文件/nonce/hash/白名单/bridge；移除 `script-src unsafe-inline` 目标）；20 payload 安全集。
- [ ] 合成 fixtures F7–F10 与真实 fixtures 快照（sha256/字节/行数）落盘；记录环境。
- [ ] 实验脚本接口（§8）实现：run/cdp/security/citation；证据目录固定；CLI/参数不得随意改。
- [ ] 先采 S1a C0 基线并冻结；再开 C1；不得先 C1。
- [ ] L6 用户盲评安排（3–5 篇）；替换/并存决策前置。
- [ ] 变更管理：预注册后改指标/阈值/命令/样本 = 新 EXP；不得事后调参。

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

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-22 | 首版 B0 预注册：H1、C0/C1 双臂、10 fixture、E2-R1..U1 指标与阈值、CDP/性能/引用/安全测量、停止条件、回滚、owner、复现命令、证据路径、D-107/BKL-01 关系、B1 前置（slow-leader，task-208）。 |
