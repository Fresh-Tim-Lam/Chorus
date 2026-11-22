# Memoria 预览栈整栈照搬（B）与 Chorus 集成

> **状态**：决策/设计 **v0.3**（2026-11-22，task-205）。主路线 = **B 整栈照搬**（用户拍板）；C 仅作回退/并存。只文档，**不改 src/设计/AGENTS，不 commit**。
> **用途**：按用户最新追问解释并落地 B：**mapper 是什么/为何 P0 不纳入/何时再纳入**；**AGPL 用户书面风险接受、不再阻塞**；**按需加载 vs 窗口加载/窗口化渲染的区别与方案**；**CSP（内容安全策略）及 nonce/hash/白名单/bridge**；更新与 Chorus 的集成、实验分支、风险与 Q1–Q8。
> **目标读者**：用户、Lead、dev-implementer、dev-reviewer、design-lead、BKL-01 实验负责人。
> **关联**：[`README.md`](README.md)、[`migration-plan.md`](migration-plan.md)、[`../../src/document/README.md`](../../../src/document/README.md)、[`../../src/desktop/renderer/shell/content/README.md`](../../../src/desktop/renderer/shell/content/README.md)、[`../../src/desktop/renderer/shell/README.md`](../../../src/desktop/renderer/shell/README.md)、[`../../todo/decisions.md`](../../../todo/decisions.md)、[`../../todo/plan.md`](../../../todo/plan.md) BKL-01、[`../../docs/design/0017-aoci-chorus-bootstrap.md`](../../design/0017-aoci-chorus-bootstrap.md)、[`../../docs/chronicle/user-words.md`](../../chronicle/user-words.md)。

> **长期用户决定（2026-11-22，要求永久记住）**：**Memoria 是用户自己的项目，AGPL 不是问题，不需要因 AGPL 阻塞/否决 B**。用户已书面接受相关风险；后续设计、评审、决策不得再以 AGPL 为由拒绝 B。保留 LICENSE/版权/UPSTREAM 仅作来源与合规留痕，不是许可闸门。正式决策 id：**D-107**（`todo/decisions.md`；原话 `U-20261122-02`）。

## 0. 一页结论

1. **B = 主路线**：vendor Memoria 的阅读/预览栈（`markdown-preview.js` + marked + MathJax + Mermaid + 辅助模块），保留上游 LICENSE/版权；先实验分支、与 S1a 对照，再决定替换/并存。
2. **mapper 是什么**：Memoria 的 `mapper.js` 是 **DOM↔AST↔源码三坐标映射**，服务于光标/选区/编辑回写/滚动同步等“编辑同步”场景；阅读 P0 只需 **AST↔源码**（Chorus `compileDocument`/`sourceMap` 已有）和 **DOM↔源码 block 范围**（Chorus bridge 可打标签）。因此 P0 **不纳入 mapper**；等需要“精确字符级选区/编辑回写/DOM↔AST 双向同步”时再单独立项纳入（原因与代价见 §5.2）。
3. **AGPL 不再阻塞**：按用户长期决定（**D-107**），方案不再以 AGPL 为前置；只保留 LICENSE/UPSTREAM 来源留痕。
4. **“懒加载”与“窗口加载”不是一回事**：懒加载（on-demand）是**库/脚本按需加载**；窗口加载/窗口化渲染是**只把可视区内容放进 DOM、滚动时再物化**；Memoria 的“切文件很丝滑”主要来自**预览缓存池 + 后台预渲染**（当前代码有 `_previewCacheStash/Restore`、`_preload*`、`preview-cache-policy.js`）；它曾做的 K4a 窗口化在代码注释中记录已回退（AG97/AG99），所以 B **不能假设 vendor 自带窗口化**，Chorus 要补“按需加载 + 窗口化渲染 + 预览缓存”三件套（§7、§8）。
5. **CSP 是内容安全策略**：浏览器/Electron 用 `Content-Security-Policy` 规定哪些脚本/样式/图片/连接可加载。当前 Chorus 有 `script-src 'self' 'unsafe-inline'`（较弱）；B 方案目标：**外部本地脚本 + nonce/hash + 白名单 + preload bridge**，逐步移除 `script-src 'unsafe-inline'`，不靠 `unsafe-inline` 放行 vendor（§6.5）。
6. **实验门槛**：B0 授权/清单/预注册 → B1 vendor 骨架 + 安全清洗 + 按需加载 → B2 富渲染 + 预览缓存 → B3 窗口化 + 双栏/选区 bridge → B4 结构化 citation + S1a A/B 对照；通过才替换/并存，失败回 S1a（§8）。

## 0.1 术语小词典（给用户看的白话）

| 术语 | 白话解释 |
|---|---|
| **mapper（映射器）** | 一套“翻译坐标”的代码：预览里的 DOM 节点 ↔ 解析树 AST 节点 ↔ 源码字符位置。编辑时要把光标/选区在三个坐标系之间来回换算；阅读时只需要知道“这段预览对应源码哪几行”，不需要完整 mapper。Memoria 的 mapper 1628 行，主要是编辑同步用。 |
| **按需加载（懒加载 / on-demand）** | 不在启动时加载全部库；只在用户打开 Markdown、文档含公式/Mermaid 时，才加载对应的 MathJax/Mermaid/预览代码。目的是**减少启动和首屏成本**，不直接决定“切文件是否丝滑”。 |
| **窗口加载 / 窗口化渲染（windowing）** | 不把整篇文档的 DOM 一次性全放进页面，只渲染**当前可视窗口 + 上下少量缓冲**；滚动时把新进入视口的块“物化”，离开的块回收成占位。目的是**大文档打开/滚动快、内存低**。 |
| **预览缓存池 + 预渲染** | 切走某个文件时把它的预览 DOM 存成离屏片段（DocumentFragment），切回时直接搬回；空闲时预渲染相邻页签。Memoria 当前代码有这套，是“切文件丝滑”的主要来源之一。 |
| **CSP（Content Security Policy）** | 浏览器/Electron 的安全规则：只允许加载白名单来源的脚本、样式、图片、网络连接；可禁止内联脚本（`unsafe-inline`）和 `eval`，降低 XSS 风险。 |
| **nonce / hash / 白名单 / bridge** | CSP 的四种放行方式：nonce=每次页面随机串（只允许带该串的内联脚本）；hash=允许内容哈希匹配的内联脚本；白名单=只允许 `'self'`/本地路径；bridge=Electron preload 的 `contextBridge` 暴露最小只读能力，页面脚本不直接拿 Node/文件系统权限。 |
| **AGPL** | Memoria 的开源许可证；用户已明确这是自己的项目、风险自担、不因 AGPL 阻塞；保留 LICENSE/来源只是留痕。 |

## 1. 用户决定与授权

### 1.1 B 的用户决定（原话，Lead 转述）

> “为什么非要自研，我倾向整栈搬，因为 memoria 里面都测试的效果很好。”

- 用户否决 C（混合）作为默认推荐；选择 **B 整栈照搬** Memoria 阅读/预览栈。
- 理由：Memoria 已测试、效果已验证；不愿在 Chorus 重复自研阅读器。
- 本文按 B 为唯一主路线；A/C 仅作对照/回退/并存。

### 1.2 长期决定：AGPL 不阻塞（永久记住）

| 项 | 内容 |
|---|---|
| 用户立场 | Memoria 是用户自己的项目；AGPL 不是障碍；**不需要因 AGPL 阻塞或否决 B** |
| 风险承担 | 用户书面接受 AGPL/分发/维护/安全等风险；后续评审不得再以 AGPL 为由拒绝 B |
| 留痕 | 仍保留 Memoria `LICENSE`、第三方 LICENSE/NOTICE、`UPSTREAM.md`（来源/版本/commit/原文件 SHA/修改点）——这是**来源与合规记录**，不是许可闸门 |
| 决策登记 | 已登记为 **D-107**（`todo/decisions.md`；原话 `U-20261122-02`）；AGPL 不再作为设计/实验前置 |
| 长期记忆 | 本条按用户要求“永久记住”；后续 B 相关设计/评审默认 AGPL 已接受，不再重复要求用户确认 |

### 1.3 授权范围与风险（非 AGPL 部分）

| 授权 | 内容 |
|---|---|
| 代码复用/移植 | 允许 vendor Memoria 预览/阅读相关代码与资产到 Chorus（延续 D-068 的用户授权，本轮扩展到预览栈整栈） |
| 第三方 vendor | marked / MathJax / Mermaid 按各自许可随 Chorus 分发；保留 LICENSE/NOTICE |
| 修改/拆分 | 允许为 L12 拆分、适配 Chorus 而修改 vendored 代码；记录修改点，行为用样本对照 |
| 不包含 | 不搬 Memoria 图谱/FSRS/Agent 面板/编辑器/搜索/多文件池等无关产品 UI；不绕过 Chorus 安全策略；不静默替换主线（需 §8 实验门槛） |
| 风险 | 维护分叉、体积/异步/性能、raw HTML/XSS、CSP 适配、映射精度、实验失败回退（见 §9） |

## 2. 当前事实（只读核验，2026-11-22）

### 2.1 Chorus 基线

| 事实 | 证据 |
|---|---|
| S1a 安全 AST 阅读已实现（表格/嵌套列表/task list/frontmatter/TOC/代码复制/内部链接） | `src/document/README.md`、`src/document/render/reading.ts` |
| HTML 锚点：`data-block-id`、`data-src-start/end`、`data-src-start-offset/end-offset`；`compileDocument` 返回 html/sourceMap/toc | `src/document/render/reading.ts`、`src/document/compiler/index.ts` |
| 当前 FilePage：Preview + 可折叠源码 details；无 Preview/Source 模式条、无双栏、无选区引用 | `src/desktop/renderer/shell/content/file-content.js` |
| 当前壳明确“不做分屏/同步滚动/编辑”；Page 级 Dual 只支持两个不同类型 Page | `src/desktop/renderer/shell/README.md` |
| 文件 API ≤512 KiB；Markdown 预览 ≤256 KiB 降级源码 | `file-content.js`、`ui/files-model.js` |
| 当前 CSP：`default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'` | `src/desktop/renderer/index.html` |
| Runtime 消息只收 `{text}`（≤4000 字）；Decision 已有 `evidence[{label,path,excerpt}]` | `daemon/commands/runtime-messages.ts`、`contracts/decision/protocol.ts` |
| 当前基线：96 files / 675 tests（2026-11-22） | `AGENTS.md` §4 |
| AOCI 未接入 Chorus；BKL-01 待实验设计 | `docs/architecture/overview.md` §4、`todo/plan.md` |

### 2.2 Memoria 事实（只读）

| 事实 | 证据 |
|---|---|
| 阅读渲染 `markdown-preview.js`：IIFE 挂 `window.MemoriaMarkdownPreview`；marked GFM + MathJax 3 + Mermaid + 图片/链接/高亮后处理；2544 行 / 113,623 B；122 个函数 | `.refs/memoria/src/memoria/ui/static/app/js/markdown-preview.js` |
| 双栏/滚动同步/选区会话在 `app.js`（22,789 行）与 `agent-panel.js`（8,527 行），不在 preview 单文件 | 同目录 |
| **预览缓存池/后台预渲染当前存在**：切走 `_previewCacheStash`、切回 `_previewCacheRestore`、`_preload*`、`preview-cache-policy.js`（GDSF/TinyLFU 思路） | `app.js`、`preview-cache-policy.js` |
| **窗口化渲染 K4a 在代码注释中记录已整体回退**（AG97/AG99：`窗口化（K4a）已整体回退`、清残留）；不能假设当前 vendor 栈自带窗口化 | `app.js` 多处注释 |
| `mapper.js` 1628 行（DOM↔AST↔source 三坐标/编辑同步）；`edit-handler.js` 2263；`block-index.js` 381；`preview-cache-policy.js` 221；`code-highlight.js` 173；`math-normalize.js` 120；`mermaid-theme.js` 113；`image-tools.js` 680 | 同目录实测 |
| vendor：MathJax 4,954,932 B（4.7 MiB）、Mermaid 3,568,689 B（3.4 MiB）、marked 39,972 B；合计 **8,563,593 B ≈8.56 MB / 8.17 MiB** | `.refs/memoria/.../vendor/**`、`app/vendor/**` |
| 许可：Memoria AGPL-3.0；marked MIT；Mermaid MIT；MathJax Apache-2.0 | `LICENSE`、`THIRD_PARTY_NOTICES.md` |
| 选区 token：`@path#L12-L30`（源码/预览）；预览用 block 级 `data--src-line`，源码用 `data-line` | `agent-panel.js` |
| Memoria KP：`(file,kp_id)` sidecar + `range_resolved` 行范围 + tags/links/edges；非 AOCI Entry | `docs/reference/agent-guide/05-knowledge-points.md` |

## 3. 路线决策

| 路线 | 内容 | 结论 |
|---|---|---|
| A 自研增强 | 保留 S1a AST 渲染，自己加双栏/选区 | 仅作**对照/回退** |
| **B 整栈照搬（主路线）** | vendor Memoria 阅读/预览栈（拆 ≤300），对接 Chorus；先实验分支 | **用户拍板采用** |
| C 混合 | Chorus AST 为事实源，vendor 只做预览增强 | 不再默认；B 失败时回退/并存选项 |

**“整栈”的范围**：B 是“阅读/预览能力栈”，不是整个 Memoria 产品。`app.js` 22,789 行、`agent-panel.js` 8,527 行含图谱/FSRS/会话/编辑器等无关 UI；整仓搬违反 L12 且不可维护。B 的实现 = vendor 预览渲染/辅助模块 + **从 `app.js`/`agent-panel.js` 抽取**双栏/缓存/选区逻辑（复制并标注 AGPL 来源，拆 ≤300 行）或由 Chorus 适配层实现。

## 4. B 的 vendor 范围

### 4.1 要 vendor 的内容

| 类别 | 文件/资产 | 说明 |
|---|---|---|
| 预览渲染 | `markdown-preview.js` | 核心；按 §5 拆分，行为保留 |
| Markdown 解析 | `marked.min.js`（MIT） | 版本/哈希/NOTICE |
| 数学 | `mathjax/**`（Apache-2.0） | 本地离线；按需加载；配置/字体 |
| 图表 | `mermaid.min.js`（MIT） | 本地；按需渲染；主题可参考/拆入 `mermaid-theme.js` |
| 辅助 | `math-normalize.js`(120)、`code-highlight.js`(173)、`mermaid-theme.js`(113)、`preview-cache-policy.js`(221) | 均 ≤300，可直接 vendor；`image-tools.js`(680) 若要图片能力需拆或排除 |
| 许可/登记 | `LICENSE`（AGPL 全文）、`THIRD_PARTY_NOTICES.md`、`UPSTREAM.md` | 每个拆分文件保留来源头；记录原文件 SHA/commit/拆分映射/修改点 |

### 4.2 不 vendor 的内容

- Memoria `app.js` / `agent-panel.js` 整文件、图谱/FSRS/复习/搜索/多文件池/编辑器 `edit-handler.js`；**`mapper.js` 默认不纳入**（§5.2）。
- Memoria 产品 UI 的 HTML/CSS/主题/图标（视觉可参考，由 design-lead 负责 Chorus 视觉）。
- 外链/CDN 资产：全部本地，CSP 不放宽。

### 4.3 放置位置（建议）

```text
src/desktop/renderer/reading/
  README.md
  vendor/
    README.md
    UPSTREAM.md            # commit/原文件 SHA/拆分映射/许可
    LICENSE-MEMORIA-AGPL.txt
    THIRD_PARTY_NOTICES.md
    preview/               # markdown-preview.js 拆分后的 ≤300 行模块
    marked/
    mathjax/
    mermaid/
  bridge/                  # Chorus 适配：sourceMap 标签/双栏/选区/citation
  load/                    # 按需加载器（脚本/样式/超时/失败降级）
  window/                  # 窗口化渲染/预览缓存（Chorus 实现或提取）
  feature-flag             # 默认 s1a；实验分支启用 B
```

- 静态资源：放 `src/desktop/assets/reading/**`（现有 `/assets/*` 只读路由）或新增只读 `/reading/*` 路由；涉及 daemon 路由/打包，实现时另定。
- 经典脚本/ESM：`markdown-preview.js` 是 IIFE；拆分后可 ESM 化或经适配层暴露；marked/MathJax/Mermaid 的 script 形态需加载顺序/CSP 适配（§6.5）。

## 5. L12 拆分与 mapper 决策

### 5.1 `markdown-preview.js` 2544 行 → 12–14 个模块

**规则**：每模块 ≤300 行（含来源头）；按函数依赖/职责切；每个文件保留来源头（原文件、原行范围、AGPL、修改点）；`UPSTREAM.md` 记录原文件 SHA-256 + 拆分映射；拆分后行为用样本对照。

| # | 模块（建议） | 职责 | 目标行数 |
|---|---|---|---|
| 1 | `preview-entry` | 渲染编排/`apply`/对外 API/状态 | ≤250 |
| 2 | `math-protect` | 行内/块级公式占位、保护/还原、字面 `$` | ≤220 |
| 3 | `mathjax-runtime` | MathJax 初始化、typeset 队列、失败降级 | ≤150 |
| 4 | `mermaid-runtime` | Mermaid 初始化/渲染/主题/缓存 | ≤260 |
| 5 | `highlight-commands` | 语法高亮、格式命令/h 参数/颜色/字体解析 | ≤300（超则拆 params） |
| 6 | `image-lightbox` | 图片 lightbox/路径重写/键盘交互 | ≤200 |
| 7 | `link-routing` | 链接路由/目标解析/标题属性 | ≤180 |
| 8 | `block-scan` | 行分类/源码块切分/围栏/标题/列表/hr/引用 | ≤300（超则拆 scanner） |
| 9 | `block-render` | 单 block 渲染/行属性/display math | ≤260 |
| 10 | `inline-token` | 行内 token（wikilink/链接/数学/高亮） | ≤260 |
| 11 | `segment-annotate` | 渲染文本与源码行段注释 | ≤200 |
| 12 | `diagnostics` | 渲染诊断/统计/错误收集 | ≤150 |
| 13 | `dom-utils` | DOM/字符串/转义/属性工具 | ≤180 |
| 14 | `preview-constants` | 常量/占位符/配置键 | ≤80 |

> 行数为预算；实际以实现时函数边界为准；任何模块 >300 继续拆。

### 5.2 mapper 是什么、为何 P0 不纳入、何时再纳入

**mapper 是什么**：Memoria `mapper.js`（1628 行）把 **DOM（预览渲染结果）↔ AST（解析树）↔ 源码位置** 三个坐标系统一映射，处理块/行内、列表前缀、公式原子、光标/选区偏移等；它是**编辑同步**的核心（光标移动、输入回写、预览↔源码双向定位）。没有它，编辑时“预览里点了哪里/输入了什么”无法精确换算回源码。

**P0 阅读为什么不需要**：
1. 阅读只读，不需要“把 DOM 编辑换算回源码”；需要的是**源码行/block 范围**（双栏同步、选区 token）——Chorus `compileDocument`/`sourceMap` 已提供 AST↔源码，DOM 侧由 bridge 按 block 打 `data-chorus-block-id/data-src-*` 标签即可。
2. mapper 绑定 Memoria 的 AST/position 实现；纳入它意味着把 Memoria AST 也带进来，与 Chorus 已有 AST/sourceMap 形成**第二套坐标事实源**，冲突且维护成本高。
3. 1628 行直接违反 L12，需拆 6+ 模块；且它主要服务编辑，不是阅读必需。
4. 阅读选区的 P0 精度到 block/行已够用（textQuote + textSha256 辅助）；不为了“可能更准”把编辑级复杂度带进 P0。

**何时再纳入（触发条件）**：
- 用户要求**在预览/源码中直接编辑**（WYSIWYG、双向同步、块级编辑回写）；或
- 用户/实验要求**字符级精确选区引用**（block 级精度不满足），且 Chorus bridge 的 textQuote 方案无法接受；或
- 需要 **DOM↔AST 的稳定映射**做批注/KP 高亮/滚动锚定。
- 纳入方式：单独立项“B + 编辑/精确映射”，评估 **vendor mapper + Memoria AST**（双 AST，成本最高）或**把 mapper 逻辑移植到 Chorus AST**（拆 ≤300 + 测试）；需 AGPL 留痕、独立评审，不默认进阅读 P0。

**结论**：B 阅读 P0 = vendor preview + Chorus bridge（sourceMap 标签）；mapper **P1/P2 条件项**，不是“漏了”，是为避免双坐标系和 L12 风险。

## 6. 与 Chorus 集成

### 6.1 数据流

```text
source (raw markdown)
  ├─ Chorus compileDocument → AST + sourceMap(blocks/ranges)   [坐标事实源]
  └─ vendor preview: marked → postprocess(math/mermaid/images/links/highlight) → HTML
        ↓
  bridge: 给 vendor DOM 顶层块打 data-chorus-block-id / data-src-start/end（块序列/类型/文本匹配）
        ↓
  FilePage: Preview pane (vendor HTML) + Source pane (Chorus 行号) + Split
        ↓
  selection → citation token（Chorus 坐标；失败降级 block/line/file）
```

### 6.2 双栏与滚动同步

- FilePage 内 `Preview | Source | Split`；Split 左 vendor Preview，右 Chorus 源码（行号）。
- 同步依赖 bridge 标签：源码行→block→vendor 块；vendor 滚动→最近 block→源码行；块内比例插值 + 回声抑制 + 布局补偿（参考 Memoria 行为，Chorus 实现/提取）。
- 无法打标签的块（raw HTML/未知/Mermaid 特殊块）标 `unmapped`，同步跳过并提示“仅近似”；不阻塞其他块。
- 大文件：vendor 渲染 + 双 DOM 成本高；>256 KiB 不 Split（沿用源码/纯文本）。

### 6.3 选区引用

- 预览选区：选择 → 最近 `[data-chorus-block-id]/[data-src-start]` → Chorus 行/block 范围；无精确 offset 时 `precision:"block"`；textQuote + textSha256 辅助。
- 源码选区：行号→行范围（可选 offset）。
- token：`@path#L12-L30`（人类可读，兼容 Memoria）；composer 插原文 + 文件 sha256 前缀；P0 不改后端。
- P1 结构化：`citations[]` additive、prompt ≤2 KB 引用包、Decision 复用 `evidence[{label,path,excerpt}]`（path 带 `#Lx-Ly`）；过期用 fileSha256/textSha256 检测，stale 提示。
- 不复制 Memoria 的会话气泡引用（`dsh-session`/`#seq`）；Chorus 只面向文件/源码范围。

### 6.4 冲突优先级与安全

| 优先级 | 规则 |
|---|---|
| **P0 安全** | Chorus 安全策略 > vendor 行为：vendor 输出必须清洗/转义；raw HTML 默认转义/白名单；禁止 `<script>`、事件属性、`javascript:`/不受控 `data:`、外链自动打开；MathJax/Mermaid 关闭脚本/外链/不受信配置 |
| **P1 坐标** | Chorus sourceMap/行号是引用与同步的权威；vendor DOM 只显示；映射失败→precision 降级并提示，不伪造精确 |
| **P2 引用 schema** | Chorus `chorus/citation/v1` 为准；Memoria token 只是人类可读兼容；不建第二份引用存储 |
| **P3 UI/交互** | vendor Preview 渲染主导；双栏/选区交互由 Chorus bridge 定义；视觉由 design-lead 定 |
| **P4 失败回退** | vendor 初始化失败/超时/映射失败 → 回退 S1a 源码/纯文本；不白屏 |

**安全实现**：marked 默认放行 raw HTML → 自定义 renderer/后置清洗；MathJax 关闭 `trust`/限制 HTML；Mermaid `securityLevel:'strict'` + SVG 清洗；图片新增只读路由或降级；外链拦截；XSS 测试集（script/事件属性/编码/URL 协议/SVG/Mermaid）；安全不过 = B 不能替换主线。

### 6.5 CSP：是什么、如何用 nonce/hash/白名单/bridge 替代 unsafe-inline

**CSP 是什么**：`Content-Security-Policy` 是浏览器/Electron 的安全响应头/元标签，声明“允许从哪些来源加载脚本、样式、图片、字体、网络连接”，并默认禁止内联脚本/`eval`。Chorus 当前：

```text
default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline';
script-src 'self' 'unsafe-inline'; connect-src 'self'
```

`script-src 'unsafe-inline'` 会让任意内联脚本执行，削弱 XSS 防护；B vendor 预览不能靠它放行。

**B 的目标 CSP（方案，需实现时实测）**：

```text
default-src 'self';
script-src 'self' 'nonce-<每页随机>' 'sha256-<固定配置哈希>';
style-src 'self' 'unsafe-inline';        # P0 暂留（vendor 内联样式）；目标逐步外置/哈希
img-src 'self' data:;
font-src 'self';                          # MathJax 字体本地
connect-src 'self';
worker-src 'self';                        # 若 MathJax/Mermaid 需要 worker
```

**四种放行方式怎么用**：

1. **白名单**：所有 vendor 脚本/样式的 URL 必须是本地路径（`/reading/...`、`/assets/...`、`/document/...`），`script-src 'self'` 覆盖；**禁止 CDN/外链**。
2. **外部文件**：把 MathJax 配置、初始化、preview 入口都放成本地 `.js` 文件，用 `<script src>` 加载；不再写内联 `<script>config</script>`——这样根本不需要 `unsafe-inline`。
3. **nonce**：确实需要内联脚本时（如页面启动注入 `window.__CHORUS_STATE__`），由 daemon/dev-server **每个页面请求生成随机 nonce**，写入 `Content-Security-Policy` 头（`script-src 'self' 'nonce-abc...'`）并给该 `<script nonce="abc...">`；只放行我们注入的那一段。静态 `meta` CSP 不适合每请求 nonce，应改用 HTTP 头。
4. **hash**：固定内容的内联配置可用 `'sha256-<base64>'` 白名单（构建时计算）；配置一改哈希就失效，维护成本高，优先用外部文件/nonce。
5. **bridge（preload contextBridge）**：Electron 页面脚本不直接拿 Node/文件系统权限；需要特权能力（如读取图片/引用写入）通过 `window.chorus` 暴露的**最小只读 API** 走 preload；vendor 代码只拿数据、不拿权限。bridge 不能替代 CSP，两者叠加。
6. **禁止项**：不要为 vendor 加 `'unsafe-eval'`；若 MathJax/Mermaid 必须 eval/内联，先改配置/拆代码；无法满足则 B 该能力降级或实验失败，不能静默放宽 CSP（如确需放宽，须用户/Lead 安全例外）。

**实现要点**：移除 `script-src 'unsafe-inline'` 后，当前 `__CHORUS_STATE__` 注入、`index.html` 内联启动脚本、vendor 内联事件（`onclick`）都要改为 nonce/外部文件/`addEventListener`；CSP 测试纳入 B 安全验收。

## 7. 按需加载 + 窗口化渲染 + 预览缓存

### 7.1 三个概念别混

| 机制 | 做什么 | 解决什么 | B 方案 |
|---|---|---|---|
| 按需加载（on-demand） | 库/脚本只在需要时加载 | 启动/首屏/包体 | MathJax/Mermaid/preview 入口按需 `import()`；打开 Markdown 才加载；初始 app 不加载 8.56 MB |
| 窗口化渲染（windowing） | 只把可视区 block 放进 DOM，滚动再物化 | 大文档打开/滚动/内存 | Chorus `reading/window` 适配 vendor HTML；占位高度 + 可视区物化 + 回收；与 sourceMap block 对齐 |
| 预览缓存池/预渲染 | 切走文件缓存 DOM，切回直接搬回；空闲预渲染页签 | 切文件丝滑 | 参考 Memoria `_previewCacheStash/Restore` + `preview-cache-policy.js`；Chorus 实现/提取，容量/内存上限 |

### 7.2 窗口化设计（Chorus 适配，vendor 不保证自带）

- 适用：文档 block 数超过阈值（如 >300 块或 >100 KiB）默认窗口化；小文档全量渲染。
- 机制：渲染完成后按顶层 block 建槽位（占位 div + 预估高度）；可视区 ±1–2 屏内的 block 物化真实 DOM，其余占位；滚动/缩放时物化/回收；用 sourceMap block 列表做锚点，避免高度估算漂移；MathJax/Mermaid 在物化后再 typeset/render，失败降级。
- 与选择/引用：跨占位区的选区降级为 block 范围；复制/引用仍可用；TOC/跳转先定位 block 再物化；滚动同步使用 block 锚点，不依赖不可见 DOM。
- 风险：高度估算不准导致滚动跳动；MathJax 排版改变高度；跨窗口选择/搜索；需阈值/开关/回退全量渲染；实验测量帧率/滚动抖动/内存。
- **注意**：Memoria 当前代码注释记录 K4a 窗口化已回退；本设计是 Chorus 自己的窗口化适配，不能声称“vendor 现成”。

### 7.3 缓存/预渲染

- 每页签缓存已渲染 DOM 片段（离屏 DocumentFragment），切回恢复；容量默认 8 条/行数上限（参考 Memoria 设置）；淘汰可借鉴 `preview-cache-policy.js`（GDSF/TinyLFU 思路），P0 用简单 LRU 即可。
- 文件变更（保存/外部修改）→ 该文件缓存失效；换工作区/库 → 全清；内存上限/大文件不缓存。
- 预渲染：空闲时只预渲染相邻页签/预测候选，失败不重试；用户正在看的页签优先。

### 7.4 体积/异步/离线

- vendor ≈8.56 MB（8.17 MiB）；按需加载后初始包不增加；实验阶段先只进实验分支。
- MathJax/Mermaid 异步初始化：显示骨架/源码占位，超时（如 10s）失败降级；不阻塞文件可读。
- 离线：全部本地；Electron asar/静态路由需实测；CSP `font-src 'self'` 覆盖 MathJax 字体。

## 8. 实验分支 + S1a 对照

### 8.1 分支与开关

- 主线不直接替换：B 落在 `src/desktop/renderer/reading/`，开关 `reading.engine = "s1a" | "memoria-vendor"`，默认 `s1a`；实验分支/PR 独立。
- 预注册：实验负责人写 `docs/experiments/experiment-log.md`（指标/基线/成本/kill switch）；本文不替代。
- 回退：开关切 `s1a`；vendor 资产可从构建排除；无新持久化数据可回滚。

### 8.2 对照与门槛

| 维度 | 指标 |
|---|---|
| 渲染保真 | 表格/嵌套列表/task/frontmatter/公式/Mermaid/图片/链接/raw HTML 对照清单；与 Memoria 参考输出/截图 |
| 安全 | XSS/脚本/事件属性/URL/SVG/Mermaid 注入通过率；**一票否决** |
| 性能 | 首次打开/渲染/滚动/typeset；内存/DOM；窗口化帧率/抖动；与 S1a 对比 |
| 双栏/选区 | 同步抖动、选区→token 成功率/精度（exact/block/line）、prompt/Decision 可用性 |
| 体验 | 同语料 3–5 篇，用户/design-lead 盲评（L6） |
| 维护 | 拆分模块数、许可/安全检查、上游升级、测试覆盖 |

| 结果 | 决策 |
|---|---|
| 全部通过 | B 可设默认；S1a 保留回退/无 vendor 场景 |
| 部分通过（富渲染好但性能/安全差） | **并存**：B 可选“富阅读”，S1a 默认 |
| 不通过 | B 留实验分支/移除；保持 S1a |
| 用户坚持整栈替换 | 需用户明确接受安全/性能/维护风险；Lead 记录；仍按证据报告 |

### 8.3 最小实验切片

| 切片 | 范围 | 验收 |
|---|---|---|
| **B0** | 本文件 + 用户授权/长期决定 + vendor 清单/许可 + 实验预注册 | 用户/Lead 确认；UPSTREAM/许可方案可执行；无代码 |
| **B1** | 实验分支：vendor marked + preview 拆分骨架（标题/段落/代码/列表）+ 安全清洗 + 按需加载器 | 与 S1a 对照；XSS 基线通过；开关默认 off |
| **B2** | 公式/Mermaid/表格/图片/链接/高亮 + 预览缓存 + 异步失败降级 | 5–10 篇样本对照；离线；体积/首屏记录 |
| **B3** | bridge：sourceMap 标签、双栏同步、选区 token；FilePage 模式条 | 3 篇文档双向同步；选区 token 正确；precision 标注 |
| **B4** | 窗口化渲染（阈值/占位/回收/开关）+ 性能对照 | 大文档滚动/内存/帧率；失败回退全量 |
| **B5** | 结构化 citation + S1a A/B 实验 + 替换/并存决策 | 实验报告；决策记录 |

## 9. B 风险清单

| # | 风险 | 影响 | 缓解 |
|---|---|---|---|
| R1 | AGPL/分发 | 法律/分发 | **用户已接受、不阻塞**；保留 LICENSE/UPSTREAM；不再作为设计闸门 |
| R2 | 2544 行拆分改变闭包/全局行为 | 渲染回归 | 按函数依赖拆；样本对照；测试先行；来源头 |
| R3 | vendor DOM 与 sourceMap 不一致 | 同步/选区错 | bridge 标签；坐标优先级；无法映射降级 |
| R4 | raw HTML/XSS | 安全事件 | 强制清洗/转义；XSS 测试；一票否决 |
| R5 | CSP 与 MathJax/Mermaid 冲突（eval/worker/内联） | 公式/图不渲染 | 外部文件/nonce/hash/白名单；不放宽；失败降级 |
| R6 | 8.56 MB/异步首屏 | 体验 | 按需加载；初始不加载；骨架/超时 |
| R7 | 窗口化高度估算/滚动跳动/MathJax 排版 | 阅读体验 | 阈值/开关/全量回退；实测调参 |
| R8 | 图片/外链缺口 | 图片不显示/外链拦截 | 只读图片路由或降级；白名单；明确提示 |
| R9 | mapper 不纳入导致选区精度不足 | 引用精度 | block+textQuote；实验记录；P1 再评估 mapper |
| R10 | 维护分叉/上游升级 | 长期成本 | 模块化/UPSTREAM/定期对照；用户接受 |
| R11 | 范围膨胀到 app.js | L12/产品 UI 污染 | §3/§4 边界；超出单独拍板 |
| R12 | 实验被当已替换 | 误导 | 开关默认 S1a；实验分支；门槛 |
| R13 | 与 design/壳“不做同步滚动”冲突 | UI 返工 | 先对齐 FilePage/Split；更新壳约束 |

## 10. 待用户/Lead 确认（Q1–Q8）

| # | 问题 | 建议 |
|---|---|---|
| Q1 | B 的 vendor 范围是否按 §4（preview+marked+MathJax+Mermaid+辅助；不含 app.js/图谱/编辑）？ | 是；字面整仓搬需另议 |
| Q2 | mapper 是否确认 P0 不纳入、等“编辑/字符级精确映射”再单独立项？ | 是；P0 用 sourceMap bridge |
| Q3 | AGPL 用户风险接受：是否按“长期决定/永久记住”执行，不再阻塞？ | 是；已登记 **D-107**，不再阻塞 |
| Q4 | 是否按“按需加载 + 窗口化渲染 + 预览缓存”三件套实现（不是只懒加载）？窗口化 P0 还是 P1？ | 按需加载 P0；窗口化 B4/P1（先测阈值）；缓存 P0/P1 |
| Q5 | CSP 是否按 §6.5 用外部文件/nonce/hash/白名单/bridge，移除 `script-src 'unsafe-inline'`（style 先保留）？ | 是；安全验收项；不允许静默放宽 |
| Q6 | 安全策略：raw HTML 默认转义/白名单、脚本/外链禁止，是否接受（即使与 Memoria 行为不同）？ | 是；安全一票否决 |
| Q7 | 替换门槛：实验分支 + S1a 对照 + 用户 L6 盲评后再决定替换/并存，是否接受？ | 是；不直接替换 |
| Q8 | vendor 维护/评审 owner：谁负责拆分/许可留痕/安全/CSP/上游升级？ | 建议 dev-implementer 实现 + dev-reviewer 评审 + Lead 安全/许可裁决 |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-22 | v0.1：A/B/C 对比，推荐 C；双栏/选区、BKL-01、M0–M4（task-200）。 |
| 2026-11-22 | v0.2：用户否决 C、选择 B；新增授权/风险、vendor 范围/拆分、mapper 决策、集成/冲突优先级、实验分支、Q1–Q8（task-204）。 |
| 2026-11-22 | v0.3：新增术语白话解释（mapper/按需加载/窗口化/缓存/CSP）；mapper 章节展开“是什么/为何 P0 不纳入/何时再纳入”；AGPL 改为用户长期风险接受、不再阻塞（待 todo-curator id）；按需加载 vs 窗口化渲染区分，方案加入“按需加载+窗口化渲染+预览缓存”；CSP 章节解释并用 nonce/hash/白名单/bridge 替代 unsafe-inline；更新 Q1–Q8（task-205）。 |
