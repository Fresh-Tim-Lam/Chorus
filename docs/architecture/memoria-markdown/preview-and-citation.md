# Memoria 预览栈整栈照搬（B）与 Chorus 集成

> **状态**：决策/设计 v0.2（2026-11-22，task-204）。**用户已否决 C（混合）默认推荐，选择 B（整栈照搬）**；本文把 B 作为主路线，C 仅保留为实验失败后的回退/并存选项。只文档，**不改 src/设计/AGENTS，不 commit**。
> **用途**：按用户“为什么非要自研，我倾向整栈搬，因为 memoria 里面都测试的效果很好”的决定，给出 **B 的 vendor 范围、用户授权与风险承担、L12 拆分（2544 行 preview 如何拆 ≤300）、与 Chorus sourceMap/双栏/选区引用的对接与冲突优先级、AGPL/8.56MB/异步/CSP/安全边界、实验分支 + S1a 对照、替换/并存门槛**。
> **目标读者**：用户、Lead、dev-implementer、dev-reviewer、design-lead（FilePage/Split 视觉）、BKL-01 实验负责人。
> **关联**：[`README.md`](README.md)、[`migration-plan.md`](migration-plan.md)（S1a 阅读骨架/差距/许可）、[`../../src/document/README.md`](../../../src/document/README.md)、[`../../src/desktop/renderer/shell/content/README.md`](../../../src/desktop/renderer/shell/content/README.md)、[`../../src/desktop/renderer/shell/README.md`](../../../src/desktop/renderer/shell/README.md)、[`../../todo/decisions.md`](../../../todo/decisions.md)（D-067/D-068/D-098/D-102）、[`../../todo/plan.md`](../../../todo/plan.md) BKL-01、[`../../docs/design/0017-aoci-chorus-bootstrap.md`](../../design/0017-aoci-chorus-bootstrap.md)、[`../../docs/chronicle/user-words.md`](../../chronicle/user-words.md)。

## 0. 一页结论

1. **主路线 = B（整栈照搬 Memoria 的阅读/预览栈）**：vendor `markdown-preview.js`（marked GFM + MathJax 3 + Mermaid + 后处理）、`marked`、MathJax、Mermaid、相关辅助模块；**保留上游 LICENSE/版权**；用户授权照搬，风险由用户承担（§1）。
2. **“整栈”指阅读/预览能力栈，不是整个 Memoria 产品**：Memoria `app.js` 22,789 行、`agent-panel.js` 8,527 行，含图谱/FSRS/会话/编辑器等无关 UI；整仓搬入既违反 L12 又会把产品 UI 带进 Chorus。本文范围 = 预览渲染 + 双栏/选区所需的**已测试行为**与辅助模块（§4）。
3. **L12 必须做**：`markdown-preview.js` 2544 行要拆成 **12–14 个 ≤300 行模块**（§5.1），保留行为测试；`mapper.js`（1628 行）**默认不纳入**（编辑/DOM↔AST 映射，见 §5.2），若用户坚持纳入需单独授权 + 拆 6+ 模块 + 适配 Chorus AST，属独立阶段。
4. **与 Chorus 集成**：vendor 负责“渲染”，Chorus 负责“坐标/安全/双栏/引用”。冲突优先级固定为 **安全策略 > Chorus sourceMap/行号 > 引用 schema > vendor DOM/交互**；任何映射失败明确降级，不伪造精确（§6）。
5. **许可/体积/性能**：Memoria AGPL-3.0，第三方 marked MIT / Mermaid MIT / MathJax Apache-2.0；vendor ≈ **8.56 MB（十进制；8.17 MiB）**；MathJax/Mermaid 懒加载、本地打包、离线可用、异步失败降级、CSP 不放宽（§7）。
6. **不直接替换主线**：先做**主线外实验分支 + S1a 对照**（同一语料、同一 UI 验收），证明“效果好”在 Chorus 复现；通过门槛才替换或与 S1a 并存，失败可一键回退（§8）。
7. **仍需用户/Lead 确认的例外**：vendor 范围、mapper 是否纳入、AGPL 分发合规、MathJax/Mermaid 体积/懒加载、raw HTML 安全策略、替换门槛、vendor 维护 owner（§10）。

## 1. 用户授权与风险承担（单列）

### 1.1 用户决定（原话，Lead 转述）

> “为什么非要自研，我倾向整栈搬，因为 memoria 里面都测试的效果很好。”

- 这是**用户拍板**：否决 C（混合）作为默认推荐，选择 B（整栈照搬 Memoria 阅读/预览栈）。
- 理由：Memoria 已测试、效果已验证；用户不愿在 Chorus 重复实现一套阅读器。
- 本文件不再以“自研更省/更安全”作为默认结论；A/C 仅作为对照/回退/并存选项保留。

### 1.2 授权范围

| 授权 | 内容 |
|---|---|
| 代码复用/移植 | 允许把 Memoria 预览/阅读相关代码与 vendor 资产复制进 Chorus（延续 D-068“用户确认 Memoria 为本人项目、允许复用/移植”的授权；本轮扩展到**预览栈整栈**） |
| vendor 第三方 | marked、MathJax、Mermaid 按各自许可随 Chorus 分发；保留 LICENSE/NOTICE/版本/来源/哈希 |
| 修改/拆分 | 允许为 L12 拆分、适配 Chorus 而修改 vendored 代码；修改点需记录，行为测试须与上游对照 |
| 不包含 | 不授权把 Memoria 图谱/FSRS/Agent 面板/编辑器/搜索/多文件预览池等无关产品 UI 整体搬入；不授权绕过 Chorus 安全策略/CSP；不授权静默替换主线（需实验门槛） |

### 1.3 风险承担（用户已知并接受）

1. **AGPL-3.0 合规**：Memoria 代码为 AGPL；Chorus 许可证未定。用户承担分发/合规风险；仍必须保留 LICENSE、版权声明、来源/修改说明；若 Chorus 将来分发，需评估 AGPL 对整体分发的影响（本文件不提供法律意见，只记录风险）。
2. **维护成本**：vendored 代码与上游分叉后，Chorus 要自己维护拆分、修复、安全检查、升级；上游行为变化不会自动同步。
3. **安全风险**：Memoria 面向本地可信知识库，其 preview 可能允许 raw HTML/图片/外链；Chorus 读任意工作区文件，必须叠加安全策略（§6.4）；用户接受“先实验、后按安全检查收敛”。
4. **体积/性能**：≈8.56 MB vendor、MathJax/Mermaid 异步初始化；用户接受首屏/离线/内存成本（需实测）。
5. **实验失败**：若 B 在 Chorus 中无法复现“效果好”，按 §8 回退 S1a/A 或并存，不把失败包装成成功。

> **决策记录**：本文件是方案记录；正式决策应由 Lead/用户写入 `todo/decisions.md`（新增一条“B 整栈 vendor 预览栈 + 用户风险承担”），并在 `src/document/UPSTREAM.md` / vendor `UPSTREAM.md` 登记来源、版本、许可、修改范围。

## 2. 当前事实（只读核验，2026-11-22）

### 2.1 Chorus 基线

| 事实 | 证据 |
|---|---|
| S1a 安全 AST 阅读已实现（表格/嵌套列表/task list/frontmatter/TOC/代码复制/内部链接）；`compileDocument` 返回 html/sourceMap/toc | `src/document/README.md`、`src/document/render/reading.ts` |
| HTML 有 block/行/offset 锚点：`data-block-id`、`data-src-start/end`、`data-src-start-offset/end-offset` | `src/document/render/reading.ts` |
| 当前 FilePage 为“Preview + 可折叠源码 details”，无 Preview/Source 模式条、无双栏、无选区引用 | `src/desktop/renderer/shell/content/file-content.js` |
| 当前壳约束明确“不做分屏/同步滚动/编辑”；Page 级 Dual 只支持两个不同类型 Page | `src/desktop/renderer/shell/README.md` |
| 文件 API ≤512 KiB；Markdown 预览 ≤256 KiB 降级源码 | `file-content.js`、`ui/files-model.js` |
| CSP：`default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'` | `src/desktop/renderer/index.html` |
| Runtime 消息当前只收 `{text}`（≤4000 字）；Decision 已有 `evidence[{label,path,excerpt}]` | `daemon/commands/runtime-messages.ts`、`contracts/decision/protocol.ts` |
| 当前测试基线：96 files / 675 tests（2026-11-22 团队契约） | `AGENTS.md` §4 |
| AOCI 未接入 Chorus；BKL-01 仍“待实验设计” | `docs/architecture/overview.md` §4、`todo/plan.md` |

### 2.2 Memoria 预览栈事实

| 事实 | 证据 |
|---|---|
| 阅读渲染入口 `markdown-preview.js`（IIFE 挂 `window.MemoriaMarkdownPreview`）：marked GFM + MathJax 3 + Mermaid + 图片/链接/高亮后处理；2544 行 / 113,623 B；122 个函数 | `.refs/memoria/src/memoria/ui/static/app/js/markdown-preview.js` |
| 预览/源码双栏、双向滚动同步、回声抑制、选区“加入对话”在 `app.js`（22,789 行）与 `agent-panel.js`（8,527 行），不是 preview 单文件 | `.refs/memoria/.../app.js`、`agent-panel.js` |
| `mapper.js` 1628 行（DOM↔AST↔source 三坐标，编辑同步）；`edit-handler.js` 2263 行；`block-index.js` 381 行；`preview-cache-policy.js` 221 行；`code-highlight.js` 173；`math-normalize.js` 120；`mermaid-theme.js` 113；`image-tools.js` 680 | 同目录实测 |
| vendor：`mathjax` 4,954,932 B（4.7 MiB）、`mermaid.min.js` 3,568,689 B（3.4 MiB）、`marked.min.js` 39,972 B；合计 **8,563,593 B ≈8.56 MB / 8.17 MiB** | `.refs/memoria/.../vendor/**`、`app/vendor/**` |
| 许可：Memoria AGPL-3.0；marked MIT；Mermaid MIT；MathJax Apache-2.0 | `LICENSE`、`THIRD_PARTY_NOTICES.md` |
| 选区 token：源码/预览 → `@path#L12-L30`（块级近似或真实行）；气泡 → `@[label](dsh-session:…#seq:n)` | `agent-panel.js`（`formatRangeMention`/`selectionLocation`） |
| Memoria 知识点 KP：`(file, kp_id)` sidecar + `range_resolved` 行范围 + tags/links/edges；非 AOCI Entry | `docs/reference/agent-guide/05-knowledge-points.md` |

## 3. 路线决策

| 路线 | 内容 | 结论 |
|---|---|---|
| **A 自研增强** | 保留 S1a AST 渲染，自己加双栏/选区 | 仅作为 **对照/回退**；用户已否决其作为默认 |
| **B 整栈照搬（主路线）** | vendor Memoria preview 栈（拆 ≤300），对接 Chorus；先实验分支 | **用户拍板采用**；本文主体 |
| **C 混合** | Chorus AST 为事实源，vendor 只做预览增强 | **不再默认推荐**；B 失败时作为回退/并存选项（保留章节） |

**为什么不能字面“整仓照搬”**：Memoria 前端 62 个 JS 文件、≈2.6 MB，`app.js` 单文件 22,789 行；其中图谱/FSRS/Agent 面板/编辑器/搜索/多文件池与阅读双栏无关，且 `app.js` 本身违反 L12。B 的正确口径是：**照搬“阅读/预览栈”的代码与行为，拆成合规模块；双栏/选区从 `app.js`/`agent-panel.js` 中抽取相关逻辑（复制并标注 AGPL 来源）或由 Chorus 适配层实现**。若用户坚持连整个 `app.js` 一起 vendor，需要单独拍板并接受不可维护/L12 例外，本文不默认。

## 4. B 的 vendor 范围

### 4.1 要 vendor 的内容

| 类别 | 文件/资产 | 说明 |
|---|---|---|
| 预览渲染 | `markdown-preview.js` | 核心；按 §5 拆分，保留行为 |
| Markdown 解析 | `marked.min.js`（MIT） | 上游版本/哈希/NOTICE |
| 数学 | `mathjax/**`（Apache-2.0） | TeX SVG/CHTML？按上游配置；本地离线；懒加载 |
| 图表 | `mermaid.min.js`（MIT） | 本地；按需渲染；主题可用上游 `mermaid-theme.js` 参考/拆入 |
| 辅助模块 | `math-normalize.js`（120）、`code-highlight.js`（173）、`mermaid-theme.js`（113）、`preview-cache-policy.js`（221） | 均 ≤300，可直接 vendor；`image-tools.js` 680 行若要图片能力需拆或排除 |
| 许可/登记 | `LICENSE`（AGPL 全文）、`THIRD_PARTY_NOTICES.md`、`UPSTREAM.md` | 每个拆分文件保留来源头；记录原文件 SHA-256、版本/commit、拆分映射、修改点 |

### 4.2 不 vendor 的内容（明确边界）

- Memoria `app.js` 整文件、`agent-panel.js` 整文件、图谱/FSRS/复习/搜索/多文件预览池/编辑器 `edit-handler.js`/`mapper.js`/`block-index.js`（默认）。
- Memoria 产品 UI 的 HTML/CSS/主题/图标（可参考视觉，但不整仓搬；Chorus 视觉由 design-lead 负责）。
- 外链/CDN 资产：一律本地打包，CSP 不放宽。

### 4.3 放置位置（建议）

```text
src/desktop/renderer/reading/
  README.md                    # 五段：职责/边界/依赖/设计取舍/约束
  vendor/
    README.md                  # vendored 说明（只读来源、修改规则）
    UPSTREAM.md                # Memoria commit、文件哈希、拆分映射、许可
    LICENSE-MEMORIA-AGPL.txt
    THIRD_PARTY_NOTICES.md
    preview/                   # markdown-preview.js 拆分后的 ≤300 行模块
    marked/                    # marked.min.js + 许可
    mathjax/                   # 离线资产
    mermaid/                   # mermaid.min.js + 主题
  bridge/                      # Chorus 适配层：sourceMap/锚点/双栏/选区（Chorus 自有）
    README.md
    source-anchor.js           # vendor DOM ↔ Chorus sourceMap/block 锚点
    split-sync.js              # 双栏滚动同步（可参考 Memoria 行为）
    selection.js               # 选区→citation token
  B 特性开关                   # 默认 off；实验分支启用
```

- 静态服务：vendor 需要可被 renderer 加载；优先放 `src/desktop/assets/reading/**`（现有 `/assets/*` 只读路由）或新增只读 `/reading/*` 路由；涉及 daemon 路由/打包，需实现任务另定（不在本方案写代码）。
- 经典脚本/ESM：Memoria `markdown-preview.js` 是 IIFE（挂 window），vendor 拆分时可改成 ESM 模块（保留行为）或通过适配层暴露；`marked/MathJax/Mermaid` 的 script 形态需 CSP/加载顺序适配（§7）。

## 5. L12 拆分方案

### 5.1 `markdown-preview.js` 2544 行 → 12–14 个模块

**规则**：每个模块 ≤300 行（含注释/来源头）；按职责切，不按行数硬切；每个文件保留来源头（原文件、原行范围、AGPL、修改点）；拆分后行为与上游测试/样本对照；`UPSTREAM.md` 记录“原文件 SHA-256 + 拆分映射”。

| # | 模块（建议） | 职责 | 原文件大致区间（按函数组） | 目标行数 |
|---|---|---|---|---|
| 1 | `preview-entry` | 入口/渲染编排/`apply`/状态、对外 API | 头部 + `apply` + 尾部返回 | ≤250 |
| 2 | `math-protect` | 行内/块级公式占位、保护、还原、字面 `$` | `normalizeBody`/`protect*`/`restore*` | ≤220 |
| 3 | `mathjax-runtime` | MathJax 初始化、typeset 队列、失败降级 | `initMathJax` + 排版辅助 | ≤150 |
| 4 | `mermaid-runtime` | Mermaid 初始化、渲染、主题、缓存/重渲染 | `initMermaid`/`renderMermaidBlocks`/`_restamp*` | ≤260 |
| 5 | `highlight-commands` | 语法高亮后处理、格式命令/h 参数/颜色/字体解析 | `renderHighlightSyntax` + `tryParseFormatCmd` 等 | ≤300（超则拆 command-params） |
| 6 | `image-lightbox` | 图片 lightbox、路径重写、键盘/滚轮交互 | `openLightbox`/`attachImageLightbox`/`rewriteLocalImagePaths` | ≤200 |
| 7 | `link-routing` | Memoria 链接路由、目标解析、标题/属性 | `postProcessMemoriaLinks` + routeTargets 系列 | ≤180 |
| 8 | `block-scan` | 行分类/源码块切分/围栏/标题/列表/hr/引用识别 | `is*Line`/`splitSourceBlocks` | ≤300（超则拆 scanner） |
| 9 | `block-render` | 单 block 渲染、行属性、display math 块 | `attachLineAttrs`/`renderDisplayMathBlock`/`renderMarkdownBlock` | ≤260 |
| 10 | `inline-token` | 行内 token 解析（wikilink/链接/数学/高亮） | `splitByWikilinks`/`parseInlineTokens` | ≤260 |
| 11 | `segment-annotate` | 渲染文本与源码行的段注释/诊断区间 | `annotateSegments` | ≤200 |
| 12 | `diagnostics` | 渲染诊断/统计/错误收集 | `diagnose`/`countExpectedMathBlocks` | ≤150 |
| 13 | `dom-utils` | DOM/字符串/转义/属性工具 | `escAttr` 等通用函数 | ≤180 |
| 14 | `preview-constants` | 常量/占位符/配置键 | 头常量 | ≤80 |

> 行数为预算；实际拆分以实现时的函数依赖为准，**任何模块不得超过 300 行**；若某职责超限继续拆（如 highlight 拆 params/render，block-scan 拆 scanner/blocks）。

**测试与行为对照**：
- 移植/新增 `tests/unit/reading-vendor-*.test.ts`：对 fixture 文档比较 vendor 输出与上游样本（HTML 结构/公式/Mermaid/表格/链接）；不能只看“能渲染”。
- 安全测试：raw HTML/脚本/事件属性/javascript: URL/data: URL/XSS payload；输出必须被 Chorus 安全层处理（§6.4）。
- 不建议直接跑 Memoria 的 Python/JS 测试套件（依赖其 app 环境）；用**样本对照 + 行为清单**替代，并记录未覆盖项。

### 5.2 `mapper.js`（1628 行）是否纳入

| 选项 | 内容 | 结论 |
|---|---|---|
| 纳入 mapper | 1628 行需拆 6+ 模块；它依赖 Memoria AST/position 与 DOM 结构；与 Chorus AST/sourceMap 是第二套坐标系，需要适配/双写 | **默认不纳入**；成本高、直接冲突 |
| 不纳入（推荐） | 用 Chorus `compileDocument` 的 sourceMap + bridge 给 vendor DOM 打 `data-chorus-block-id/start/end` 标签；选区先 block 级，textQuote 辅助；精确 inline 留 P1 | **P0 采用**；满足阅读/选区，不需编辑映射 |
| 将来需要编辑/精确 DOM↔source | 单独立项“B + 编辑”：评估 vendor mapper + Memoria AST 或移植 mapper 逻辑到 Chorus AST；需 AGPL 记录、L12 拆分、独立评审 | 不在本轮 |

**原因**：mapper 是编辑同步资产（Memoria AST↔DOM↔源码），阅读 P0 不需要；强行纳入会把“第二套 AST”带进 B，抵消“整栈照搬”的收益，并违反 §6 的坐标优先级。

## 6. 与 Chorus 集成

### 6.1 数据流

```text
source (raw markdown)
  ├─ Chorus compileDocument → AST + sourceMap(blocks/ranges)   [坐标事实源]
  └─ vendor preview: marked → postprocess (math/mermaid/images/links/highlight) → HTML
        ↓
  bridge: 给 vendor DOM 顶层块打 data-chorus-block-id / data-src-start/end（按块序列/类型/文本匹配）
        ↓
  FilePage: Preview pane (vendor HTML) + Source pane (Chorus 行号) + Split 模式
        ↓
  selection → citation token（Chorus 坐标；失败降级 block/line/file）
```

- **vendor 负责**：Markdown→HTML、公式、Mermaid、图片/link/高亮后处理、双栏预览侧渲染。
- **Chorus 负责**：sourceMap/行号/block 坐标、bridge 标注、双栏同步、选区 citation、安全清洗、prompt/Decision 接入。
- **不引入 Memoria 的 AST 作为第二事实源**；vendor 的 marked 结果只作为显示。

### 6.2 双栏与滚动同步（B 形态）

- FilePage 内部 `Preview | Source | Split`；Split 左侧 vendor Preview，右侧 Chorus 源码（带行号）。
- 同步依赖 bridge 的 `[data-src-start]` 标签：源码行→block→vendor block 元素；vendor 预览滚动→最近 block→源码行；块内比例插值 + 回声抑制 + 布局补偿（参照 Memoria 行为，Chorus 实现/抽取）。
- 若 bridge 无法给某块打标签（raw HTML/未知结构/Mermaid 特殊块）：该块标记 `unmapped`，滚动同步跳过并提示“该区域仅近似”；不阻塞其他块。
- 大文件：vendor 渲染 + 双 DOM 的成本高于 S1a；>256 KiB 不进入 Split（沿用源码/纯文本降级），需实测。

### 6.3 选区引用（B 形态）

- **预览选区**：`window.getSelection()` → 最近 `[data-chorus-block-id]` / `[data-src-start]` → Chorus 行/block 范围；块内精确 offset 若无，标 `precision: "block"`；用 textQuote（exact/prefix/suffix）+ textSha256 辅助定位。
- **源码选区**：行号 → 行范围；可计算 offset。
- **token**：`@path#L12-L30`（人类可读，兼容 Memoria）；composer 插入选中原文 + 文件 sha256 前缀；P0 不改后端。
- **P1 结构化**：`citations[]` additive（runtime messages/command record）、prompt 注入 ≤2 KB、Decision 复用 `evidence[{label,path,excerpt}]`（path 带 `#Lx-Ly`）；过期/hash 规则同前（fileSha256/textSha256、stale 提示）。
- **不复制 Memoria 的会话气泡引用**（`dsh-session`/`#seq`）；Chorus 的引用只面向文件/源码范围；若将来要引用会话，另立设计。

### 6.4 冲突优先级与安全边界

| 优先级 | 规则 |
|---|---|
| **P0 安全** | Chorus 安全策略 > vendor 行为：vendor 输出必须经过 Chorus 清洗/转义；raw HTML 默认转义/白名单；禁止 `<script>`、事件属性、`javascript:`/不受控 `data:`、外链自动打开；MathJax/Mermaid 关闭脚本/外链/不受信配置；CSP 保持 `'self'`，不放宽到 CDN/unsafe-eval |
| **P1 坐标** | Chorus sourceMap/行号是引用与同步的权威；vendor DOM 只显示；bridge 映射冲突时以 Chorus 坐标为准；无法映射→precision 降级并提示 |
| **P2 引用 schema** | Chorus `chorus/citation/v1` 为准；Memoria token 仅作为人类可读兼容格式；不建第二份引用存储 |
| **P3 UI/交互** | vendor Preview 渲染主导；双栏/选区交互由 Chorus adapter 定义；视觉由 design-lead 定 |
| **P4 失败回退** | vendor 初始化失败/超时/映射失败 → 该文档回退 S1a 源码或纯文本；不白屏、不假装渲染成功 |

**安全实现要点**（必须在实验分支验证）：
1. vendor `marked` 默认会放行 raw HTML → 必须用自定义 renderer/后置清洗把 raw HTML 转义或白名单；不能直接 `innerHTML = vendorHtml` 完事。
2. MathJax：关闭 `trust`、限制 `html`/URL；SVG 输出需清洗（避免 `onload`/`href` 注入）；本地字体/资源；CSP 下 MathJax 是否使用 eval/worker 需实测。
3. Mermaid：`securityLevel:'strict'`；SVG 清洗；禁外链/点击回调；主题本地。
4. 图片：当前无二进制/图片读取路由；B 要显示图片需新增只读图片路由或降级；路径防穿越、大小/扩展名白名单、CSP `img-src 'self' data:`。
5. 外链：vendor 链接路由需拦截/白名单，不允许直接 window.open 外部。
6. XSS 测试集：script/事件属性/编码绕过/URL 协议/SVG/Mermaid 注入；安全验收不过 → B 不替换主线。

## 7. 许可 / 体积 / 性能 / 异步 / 离线

### 7.1 许可登记

| 资产 | 许可 | 必须做 |
|---|---|---|
| Memoria 代码 | AGPL-3.0 | 保留 LICENSE 全文；每个拆分文件来源头；`UPSTREAM.md` 记录 commit/原文件 SHA/修改点；分发合规评估（用户承担） |
| marked | MIT | LICENSE/NOTICE、版本/来源/哈希 |
| Mermaid | MIT | 同上 |
| MathJax | Apache-2.0 | LICENSE/NOTICE、版本/来源/哈希；字体/资源归属 |

### 7.2 体积与性能

- vendor 合计 **8.56 MB 十进制（8.17 MiB）**；Electron 包体/安装体积/更新成本增加；实验阶段先只加入实验分支，验证后再决定是否进主线包。
- 懒加载：只有打开 Markdown 且启用 B 时才加载 preview/marked/MathJax/Mermaid；MathJax/Mermaid 按需（仅文档含公式/Mermaid 时）；初始 app 不加载。
- 渲染预算：大文件不 Split；vendor 渲染 + MathJax/Mermaid 异步；需要首屏骨架/超时（如 10s）/失败显示源码；记录 parse/render/typeset 时间、HTML/DOM 大小、内存；与 S1a 对照（§8）。

### 7.3 异步与 CSP

- vendor 为经典脚本/全局变量；拆分后可 ESM 化；MathJax/Mermaid 初始化异步，需队列/超时/失败回退。
- CSP 保持 `default-src 'self'`；MathJax/Mermaid 是否触发 `unsafe-eval`/worker/内联样式需实测；若必须放宽 CSP，属于**安全例外**，需用户/Lead 拍板，不能静默改。
- 离线：所有资产本地；不依赖 CDN；Electron asar 路径/静态路由需实测。

### 7.4 上游行为对照

- 选 5–10 篇真实文档（Chorus docs 3 + 课程资料 2 + 含公式/Mermaid/表格样本）做 vendor 输出快照；与 Memoria 参考行为对照（不是逐字节，因为清洗/主题不同）。
- 记录差异清单（raw HTML、图片、外链、主题、字体、MathJax 输出形态）；差异必须显式，不把降级说成等价。

## 8. 实验分支 + S1a 对照（替换/并存门槛）

### 8.1 分支与开关

- **主线不直接替换**：在 `src/desktop/renderer/reading/` 落 B 实现，用特性开关（如 `reading.engine = "s1a" | "memoria-vendor"`，默认 `s1a`）控制；实验分支/PR 独立，便于回退/删除。
- **实验预注册**：正式实验前由实验负责人写 `docs/experiments/experiment-log.md`（指标/基线/成本/反作弊/kill switch）；本文件不替代预注册。
- **回退**：开关切回 `s1a`；vendor 资产/代码可从构建排除；不删用户数据（无新持久化）。

### 8.2 对照设计

| 维度 | 指标/证据 |
|---|---|
| 渲染保真 | 表格/嵌套列表/task/frontmatter/公式/Mermaid/图片/链接/raw HTML 的对照清单；与 Memoria 参考截图/输出 |
| 安全 | XSS/脚本/事件属性/URL/SVG/Mermaid 注入测试通过率；**一票否决** |
| 性能 | 首次打开/渲染/滚动/typeset 时间；内存/DOM 节点；与 S1a 对比；大文件降级 |
| 双栏/选区 | 同步抖动、选区→token 成功率/精度（exact/block/line）、引用进 prompt/Decision 可用性 |
| 用户体验 | 同一语料 3–5 篇，用户/design-lead 盲评（L6）；“效果好”的可复现定义 |
| 维护成本 | 拆分模块数、许可/安全检查、上游升级方式、测试覆盖 |

### 8.3 门槛与决策

| 结果 | 决策 |
|---|---|
| 全部通过（含安全/性能/体验） | 可将 B 设为默认阅读引擎；S1a 保留为回退/无 vendor 场景 |
| 部分通过（如数学/Mermaid 好，但性能/安全差） | **并存**：B 作为“富阅读模式”可选，S1a 默认；按场景切换 |
| 不通过（安全/无法映射/体验差） | B 留在实验分支或移除；不回主线；保持 S1a |
| 用户坚持“整栈替换” | 需用户明确接受安全/性能/许可风险；Lead 记录决策；仍按实验证据报告，不伪造成功 |

### 8.4 最小实验切片（B）

| 切片 | 范围 | 验收 |
|---|---|---|
| **B0** | 本文件 + 用户授权记录 + vendor 清单/许可 + 实验预注册 | 用户/Lead 确认；UPSTREAM/许可方案可执行；无代码 |
| **B1** | 实验分支：vendor `marked`+`markdown-preview` 拆分骨架（先只支持标题/段落/代码/列表）+ 安全清洗层 | 与 S1a 行为对照；XSS 基线通过；开关默认 off |
| **B2** | 公式/Mermaid/表格/图片/链接/高亮（按上游辅助模块）；懒加载/超时/降级 | 5–10 篇样本对照；异步失败回退；体积记录 |
| **B3** | bridge：sourceMap 标签、双栏同步、选区 token；FilePage 模式条 | 3 篇文档双向同步；选区 token 正确；precision 标注 |
| **B4** | 结构化 citation（P1，可选）+ S1a A/B 对照实验 + 决策 | 实验报告；替换/并存/回退决定 |

## 9. B 风险清单与未验证项

| # | 风险/未验证 | 影响 | 缓解/验证 |
|---|---|---|---|
| R1 | AGPL 分发合规（Chorus 许可证未定） | 法律/分发阻塞 | 用户风险承担 + LICENSE/UPSTREAM；正式分发前法务/Lead 决策 |
| R2 | vendor 拆 2544 行改变行为（闭包/全局依赖） | 渲染回归 | 按函数依赖拆；样本对照；不跨文件改语义；测试先行 |
| R3 | vendor DOM 与 Chorus sourceMap 不一致 | 选区/同步错误 | bridge 标注 + 坐标优先级；无法映射降级；验收覆盖 |
| R4 | raw HTML/XSS | 安全事件 | 强制清洗/转义；XSS 测试；一票否决 |
| R5 | CSP 与 MathJax/Mermaid 冲突（eval/worker/内联） | 公式/图不渲染 | 实测；配置最小化；不放宽 CSP，除非用户/Lead 安全例外 |
| R6 | 体积/异步导致启动/首屏变慢 | 体验 | 懒加载/按需；初始不加载；性能对照 |
| R7 | 图片/外链缺口（无二进制路由/外链策略） | 图片不显示/外链被拦 | 新增只读图片路由或降级；链接白名单；显式提示 |
| R8 | mapper 不纳入导致选区精度不足 | 引用精度 | block 级 + textQuote；实验记录精度；P1 再评估 mapper |
| R9 | 维护分叉/上游升级 | 长期成本 | 模块化 + UPSTREAM 记录 + 定期对照；用户接受 |
| R10 | “整栈”范围膨胀到 app.js | L12/产品 UI 污染 | 本文范围边界；超出需单独拍板 |
| R11 | 实验被当成已替换 | 误导 | 开关默认 S1a；实验分支；决策门槛 |
| R12 | 与 design-lead 视觉/壳边界冲突（当前壳不做分屏/同步） | UI 返工 | 先对齐 FilePage/Split 设计；更新壳约束 |

## 10. 待用户/Lead 确认的例外与问题

| # | 问题 | 建议 |
|---|---|---|
| Q1 | B 的 vendor 范围：是否按 §4（preview+marked+MathJax+Mermaid+辅助；不含 app.js/图谱/编辑）？ | 是；字面整仓搬需另议 |
| Q2 | `mapper.js` 是否纳入？ | **P0 不纳入**（用 Chorus sourceMap bridge）；如需精确编辑再单独立项 |
| Q3 | AGPL 风险/分发合规由用户承担，是否书面确认？ | 是；Lead 记 decisions；保留 LICENSE/UPSTREAM |
| Q4 | MathJax/Mermaid ≈8.56 MB 是否接受？是否允许懒加载/仅实验分支？ | 先实验分支；按需懒加载；主线包体决策后置 |
| Q5 | 安全策略：raw HTML 默认转义/白名单、CSP 不放宽，是否接受（即使与 Memoria 行为不同）？ | 是；安全一票否决 |
| Q6 | 替换门槛：是否接受“实验分支 + S1a 对照 + 用户 L6 盲评”后再决定替换/并存？ | 是；不直接替换 |
| Q7 | 若 B 实验失败，是否保留 C/A 回退？ | 是；开关回 S1a；vendor 可移除 |
| Q8 | vendor 维护 owner/评审：谁负责拆分/许可/安全检查/升级？ | 建议 dev-implementer 实现 + dev-reviewer 独立评审 + Lead 许可/安全裁决 |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-22 | v0.1：对比 A/B/C，推荐 C；双栏/选区设计、BKL-01 关系、M0–M4（slow-leader，task-200）。 |
| 2026-11-22 | v0.2（task-204）：用户否决 C、选择 B 整栈照搬；主路线改为 B；新增用户授权/风险承担、vendor 范围/放置、2544 行拆分表、mapper 决策、sourceMap/双栏/选区对接与冲突优先级、AGPL/8.56MB/异步/CSP/安全、实验分支 + S1a 对照 + 替换/并存门槛、B 风险与 Q1–Q8。 |
