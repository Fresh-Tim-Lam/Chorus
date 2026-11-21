# Memoria Markdown 阅读迁移计划（migration-plan）

> 状态：方案 v0.1（2026-11-22，markdown-porter，task-175）；未实现、未 commit、待拍板。
> 事实核验：`verified_at=2026-11-22`；参考 `.refs/memoria` v0.4.18（commit `bcb5df95`，只读）；Chorus 工作树 HEAD `f840674`。
> 关联：[`README.md`](README.md)、[`../../../src/document/README.md`](../../../src/document/README.md)、[`../../../src/document/UPSTREAM.md`](../../../src/document/UPSTREAM.md)、[`../../../AGENTS.md`](../../../AGENTS.md)。

## 0. 给 Lead 的一页结论

1. **内核已移植，不要重做**：Memoria AST 内核的 Chorus 移植已于 2026-11-19 完成并通过 R3 复审（D-097/D-098/D-102）；当前 `src/document` 有 8 个文件夹、57 个 TS 文件/3569 行、17 个 README，`compileDocument` 已被桌面文件阅读器使用；document 测试 9 files/147 tests。
2. **当前阅读器是“能读”不是“好读”**：能力矩阵 13 supported / 10 degraded / 3 unsupported；表格、嵌套列表、图片、数学、Mermaid、raw HTML、frontmatter、任务列表都在 degraded/unsupported，阅读课程资料会出现管道符原文、`$...$`、代码围栏里的 Mermaid、缺图、列表层级丢失。
3. **真实需求证据（仓库语料）**：仓库内 Markdown 340 files/4.2 MB（单文件最大 173 KB）；课程归档 18 files/1.29 MB 中，表格分隔线 81 处/表格行 872 行、图片引用 322 处（全部指向已从归档排除的 `.memoria/images/**`）、Mermaid 围栏 233 处、数学 `$` 573 处、嵌套列表行 350 行、raw HTML 标签 564 处、代码围栏 554 处；样本确认表格/公式/Mermaid 均为真实内容，不是误报。
4. **性能不是内核瓶颈**：实测 1.29 MB/18 篇课程文档 parse+render+sourceMap 共 72.1 ms（17.5 MB/s），最大 173 KB 单篇 8.0 ms；但 HTML 体积为源码约 2×，小 block 压力用例（256 KB、22k blocks）HTML 达 5 MB（约 20×），大文档 DOM/渲染预算需要单独治理。
5. **Memoria 阅读栈 ≠ 它的 AST 内核**：Memoria 阅读实际用 `marked`（GFM）+ MathJax 3 + Mermaid 后处理（`markdown-preview.js` 2544 行）；AST/lexer/parser/source-gen/mapper 是编辑同步资产。可借鉴设计/算法，**不应整文件搬**（L12 粒度 + AGPL 风险）。
6. **推荐路线**：保留并扩展 Chorus 自有内核与安全渲染器（选项 A/C），按切片推进：
   - **S1a 阅读骨架（零新增运行时依赖）**：GFM 表格、嵌套列表层级、任务列表、frontmatter 处理、标题锚点/TOC、代码语言标识与复制、内部相对链接跳转；图片能力取决于“图片资产 + 只读路由”决策。
   - **S1b 富阅读（需第三方资产/许可决策）**：数学（MathJax vs KaTeX）、Mermaid、语法高亮；均需本地打包与异步/缓存策略。
   - **S2 性能/规模**：大文件渐进渲染/上限降级/预览缓存（按 S1 实测触线再启动）。
   - **S3 编辑同步（P1，明确本轮不做）**：mapper/edit-handler/block-index/scroll sync。
7. **最小切片建议**：先做 **S1a**，让 Chorus 自己的项目文档“无需切 Source 即可读”；S1b 等用户拍板 MathJax/Mermaid/图片/许可证后再开。实现任务另立，用户批准前不动 src。
8. **需要用户/Lead 拍板 8 项**：见 §9（任务口径、阅读目标、数学/Mermaid/高亮、图片资产、许可证、大文件策略、阅读 UX 范围、测试/验收预算）。

## 1. 阅读目标与场景（现状证据）

### 1.1 用户诉求

- task-175 转述：“在 Chorus 阅读 Markdown；不要照搬 Memoria 产品 UI；专门的人负责；然后搬家到 Chorus。”
- 本方案把“阅读”定义为：在 Chorus 桌面 Files 阅读器中打开 Markdown，**不切 Source 也能理解结构（标题层级/列表/表格/图/公式/代码/链接）**，且安全（不执行脚本）、失败可见（降级为明确提示/原文，不假装成功）。
- “搬家到 Chorus”存在歧义：可理解为“把 Memoria 的 Markdown 阅读能力搬到 Chorus”，也可理解为“把 Memoria 的知识库文档搬进 Chorus 工作区阅读”。本方案按前一种理解规划能力；第二种只需工作区/文件树支持，不涉及内核。

### 1.2 阅读语料（证据）

| 语料 | 规模 | 说明 |
|---|---|---|
| Chorus 仓库 Markdown | 340 files / 4.2 MB；最大单文件 173 KB | 统计排除 `.refs/`、`node_modules/`、`.git/`、`dist/`、`artifacts/`；包含 docs/todo/team 等，以散文/表格/列表/代码为主 |
| 课程资料归档 `research/archive/se-intro/` | 18 files / 1.29 MB；最大 173 KB | 用户课程教材/作业；图片全部指向 `.memoria/images/**`，该目录被归档排除，当前磁盘图片数为 0 |

课程语料语法分布（正则统计，属上界；已抽样确认表格/公式/Mermaid 为真实内容）：

| 语法 | 计数 | 当前 Chorus 行为 |
|---|---|---|
| 表格 | 81 处分隔线 / 872 行 | degraded：按段落原文显示，`|` 不可读 |
| 数学 `$` | 573 处（含公式样本 `$R_{2}$`、`$S_{1} \sim S_{4}$`） | unsupported：原文 `$...$` |
| 图片引用 | 322 处（全部 `.memoria/images/**`，资产缺失） | degraded：原文文本；无 `<img>` |
| Mermaid 围栏 | 233 处（单章最高 44） | degraded：按代码块显示源码文本 |
| 嵌套列表行 | 350 行 | degraded：扁平化，层级语义丢失 |
| raw HTML 标签 | 564 处 | degraded：一律转义为文本（安全策略） |
| 代码围栏 | 554 处 | supported（代码块渲染，无语法高亮） |

Chorus 文档侧另有大量表格/嵌套列表/内部链接，属于 S1a 直接受益范围。

## 2. Memoria v0.4.18 现状（只读参考）

### 2.1 资产盘点（源码行数/字节）

| 模块 | 行数 / 字节 | 作用 | 对“阅读”的相关性 | 结论 |
|---|---|---|---|---|
| `ast.js` | 481 / 15.6 KB | 14 类 block + 20 类 inline 节点（含 table/image/math_inline/math_block/mermaid/frontmatter/highlight/font_*/wiki_link）；节点仅带 block 级 `srcLine/srcLineEnd`，无 UTF-16 range | 高（节点契约参考） | 只借鉴节点类型与语义；Chorus 已有 14 节点子集与更细的 SourceRange |
| `lexer.js` | 501 / 19.0 KB | 块级/行内 token 化（含 math/image） | 中 | 参考 token 类型；Chorus lexer 已覆盖 supported 子集 |
| `parser.js` | 720 / 27.9 KB | block+inline 解析（表格、math_block/math_inline、image、mermaid、frontmatter 等） | 高 | 参考解析规则；不搬源码 |
| `source-gen.js` | 350 / 15.0 KB | AST → Markdown 源码（编辑回写） | 低（阅读不需要） | Chorus 已有 round-trip；不移植 |
| `mapper.js` | 1628 / 69.4 KB | DOM↔AST↔source 三坐标、数学 atom、引用/列表前缀；编辑同步核心 | 低（阅读 P0 不需要） | S3/P1 再评估 |
| `markdown-preview.js` | 2544 / 113.6 KB | **Memoria 阅读渲染器**：marked GFM + MathJax 3 + Mermaid + 图片 lightbox/路径重写 + Memoria 链接路由 + 语法高亮后处理 | 高（阅读主参考） | 只借鉴设计/算法，禁止整文件搬 |
| `block-index.js` | 381 / 19.2 KB | 内容哈希块 id（跨编辑稳定） | 低（阅读可无） | P1 增量/编辑再评估 |
| `preview-cache-policy.js` | 221 / 10.8 KB | 多文件预览缓存/淘汰策略（GDSF/TinyLFU 思路） | 中低（多文件/大文件） | S2 可选借鉴 |
| `code-highlight.js` | 173 / 7.3 KB | 代码高亮 | 中 | S1b 参考/替换 |
| `math-normalize.js` | 120 / 5.1 KB | 数学定界符归一 | 中 | S1b 参考 |
| `mermaid-theme.js` | 113 / 4.7 KB | Mermaid 主题 | 低 | S1b 参考 |
| `image-tools.js` | 680 / 30.2 KB | 图片工具（缩放/压缩等） | 低 | 不移植 |

第三方 vendor 资产（Memoria 本地打包，离线可用）：

| 资产 | 体积 | 许可（需复核） | 用途 |
|---|---|---|---|
| `marked.min.js` | 约 40 KB | MIT | Markdown→HTML（GFM） |
| `mermaid.min.js` | 约 3.57 MB | MIT | Mermaid 图表渲染 |
| `mathjax` 目录 | 约 4.95 MB（`tex-svg.js` 约 2.1 MB） | Apache-2.0 | TeX 公式排版（SVG 输出） |

### 2.2 关键事实

- **Memoria 阅读不走自己的 AST**：`markdown-preview.js` 直接 `marked.parse(text, {gfm:true, breaks:true})`，再做数学/Mermaid/图片/链接/高亮后处理；AST 内核用于编辑同步（光标/源码映射）。
- **Memoria 的阅读依赖较重且异步**：MathJax/Mermaid 初始化、异步 typeset/render、图片 lightbox、链接路由；这些会直接影响 Chorus 的 CSP、离线打包、启动/滚动性能与测试策略。
- **Memoria 的设计资产可借鉴**：三坐标映射（`preview-sync-refactor-plan.md`）、渲染保真契约 A/B 投影（`render-fidelity-contract.md`）、预览缓存/增量（`preview-render-pipeline.md`）、块身份（`block-identity-design.md`）。
- 许可：Memoria 为 AGPL-3.0；D-067 曾禁止直接复制，D-068 经用户确认允许复用/移植（风险由用户承担）；Chorus 自身许可证仍未定。

## 3. Chorus `src/document` 基线（已实现）

### 3.1 模块与契约

| 文件夹 | 职责 | 与阅读的关系 |
|---|---|---|
| `contract/` | 跨格式契约（format/range/limits/errors） | 基础 |
| `ast/` | 节点类型、工厂、遍历、文本/转义换算；每个 block+inline 带 SourceRange | 扩展新节点的地方 |
| `formats/markdown/` | lexer / parser(block+inline) / source-gen / capabilities | 表格/嵌套列表/图片等解析入口 |
| `position/` | source↔AST↔rendered 三坐标（纯数据） | 阅读滚动/源码跳转基础；P1 编辑再用 |
| `render/` | 安全 AST→HTML（转义、URL 白名单、block/item 锚点） | 阅读渲染器主体（当前约 5 个文件） |
| `source-map/` | block↔源码行列范围（阅读器范围面板契约） | 阅读器已消费 |
| `validate/` | AST 与源码一致性校验（纯校验 API） | 编辑保存前自检；阅读可选 |
| `compiler/` | `compileDocument` 编排（校验→解析→HTML→sourceMap） | 阅读器唯一入口 |

### 3.2 阅读器集成现状

- 文件阅读器 `src/desktop/renderer/ui/files-viewer.js` 通过浏览器 ESM `/document/index.js` 调用 `compileDocument(data.content,{format:'markdown'})`，渲染 `html` 并展示 `sourceMap.blocks` 范围面板；支持 Preview/Source 切换。
- 上限：Markdown 预览 256 KiB（超限降级纯文本）；文件 API 512 KiB；CSP 为 `default-src 'self'; img-src 'self' data:; script-src 'self' 'unsafe-inline'; connect-src 'self'`；当前无第三方运行时依赖。
- daemon 只服务构建产物 `/document/*.js`（不服务 `src/`、不动态编译）；`/assets/*` 仅服务 `src/desktop/assets` 品牌资产；没有二进制/图片读取路由（`/api/workspace/file` 遇二进制只返回 `encoding:'binary'`，无内容）。

### 3.3 能力矩阵现状（唯一声明源）

- **supported（13）**：heading、paragraph、bold/italic/bold-italic、strikethrough、inline-code、link、code-block、blockquote（单层）、list（扁平）、thematic-break、escape。
- **degraded（10）**：image、nested-list、indented-code、setext-heading、table、reference-link、raw-html、frontmatter、task-list、mermaid。
- **unsupported（3）**：math、wiki-link、edit-write-back。
- 阅读体验结论：Chorus 文档可读；课程资料的关键结构（表格/图/公式/图片/嵌套列表）目前不可读或降级为原文。

### 3.4 测试与门禁基线（2026-11-22 实测）

| 命令 | 结果 |
|---|---|
| `pnpm typecheck` | 0 error |
| `pnpm build` | 成功（`dist/document` 已更新） |
| `pnpm test` | **89 files / 649 tests 全通过**；其中 document 9 files / 147 tests |
| `pnpm check` | version OK / layout OK / granularity OK；另有 3 条与本文无关的 G3 软上限 WARN（src/benchmarks、src/daemon/http、src/daemon/lifecycle） |

### 3.5 性能实测（`dist/document`，Node 24，2026-11-22）

课程归档 18 篇 Markdown（合计 1.29 MB）：

| 指标 | 结果 |
|---|---|
| parse+render+sourceMap 总耗时 | 72.1 ms（约 17.5 MB/s） |
| 最大单篇（173 KB） | 8.0 ms |
| 合计 HTML 体积 | 2.48 MB（约源码 2.0×） |
| 合计 block 数 | 6798 |

合成压力用例（重复小 block 模板，`maxBytes` 提到 2 MB 以测 1 MB；仅说明极端分布）：

| 源码 | 耗时 | block 数 | HTML 体积 | HTML/源码 |
|---|---|---|---|---|
| 64 KB | 16.5 ms | 5578 | 1.22 MB | 19.6× |
| 256 KB | 62.4 ms | 22312 | 5.00 MB | 20.0× |
| 1024 KB | 246.8 ms | 89242 | 20.23 MB | 20.2× |

结论：内核解析速度足够；风险在 HTML/DOM 规模与第三方渲染（MathJax/Mermaid）开销；默认 256 KiB 上限可挡住最大风险，但“大文档阅读”仍需 S2 策略。

## 4. 差距矩阵（阅读视角）

| 能力 | Memoria 阅读栈 | Chorus 现状 | 阅读影响（证据） | 计划切片 |
|---|---|---|---|---|
| GFM 表格 | `marked` 渲染 | degraded：段落原文 | 课程 81 处分隔线/872 行；Chorus 文档表格多 | **S1a** |
| 嵌套列表 | `marked`/内核结构化 | degraded：扁平化 | 课程 350 行嵌套列表；项目文档大量层级列表 | **S1a** |
| 任务列表 | `marked` GFM checkbox | degraded：普通列表+原文 `[ ]` | 项目 todo/作业清单 | **S1a** |
| frontmatter | 内核 `frontmatter` 节点；阅读可隐藏 | degraded：水平线+段落原文 | 课程/项目文档元数据污染正文 | **S1a**（隐藏或元数据区，需 UX 决定） |
| 标题锚点/TOC | 未见明确 TOC 证据；`marked` 输出标题 | 无 id/无目录 | 长文档（173 KB/340 文档）导航差 | **S1a** |
| 代码语言/复制 | 语法高亮 + 复制 | 代码块有语言 class；无高亮/复制按钮 | 554 处代码围栏 | **S1a**（复制/语言标识）/ S1b（高亮） |
| 内部相对链接 | Memoria 链接路由（打开文件） | 外链拦截；内部链接不导航 | 项目文档交叉链接多 | **S1a** |
| 图片 | lightbox/路径重写/`image-tools` | degraded：原文；资产缺失；无图片路由 | 课程 322 处图片，资产被归档排除 | **待决策**（资产+路由 → S1a 或推迟） |
| 数学 | MathJax 3（约 5 MB vendor） | unsupported：原文 | 课程 573 处 `$`；项目文档少量 | **S1b**（MathJax/KaTeX 决策） |
| Mermaid | Mermaid（约 3.57 MB vendor） | degraded：代码块源码 | 课程 233 处（单章 44） | **S1b**（体积/按需加载决策） |
| 语法高亮 | `code-highlight.js` | 无 | 代码密度文档阅读体验 | **S1b**（可轻量自研或第三方） |
| raw HTML | `marked` 可能直出 HTML | 一律转义（安全策略） | 课程 564 处标签（可能为嵌入表格/图） | **不改**（安全优先）；如需图片/图表通过受控节点支持 |
| 大文件/多文件 | 预览缓存/增量/虚拟化设计 | 256 KiB 上限 + 全文重编译 | 合成 256 KB→5 MB HTML；多 tabs 重复编译 | **S2** |
| 编辑/滚动同步 | mapper/edit-handler/block-index | 无（P0 只读） | 用户当前只要求“阅读” | **S3（P1）** |

## 5. 最小移植范围与方案选项

### 5.1 选项对比

| 方案 | 做法 | 优点 | 缺点 | 结论 |
|---|---|---|---|---|
| **A. 扩展 Chorus 内核 + 自有渲染器** | 在现有 lexer/parser/source-gen/render 上增补阅读所需节点/渲染模块；数学/Mermaid 作为可插拔渲染层 | 保留 sourceMap/ranges/安全模型/测试资产；L12 可控；不碰 AGPL 源码 | 阅读功能要自己实现；数学排版复杂 | **推荐（S1a 必选，S1b 骨架）** |
| **B. 引入 marked + 后处理（Memoria 阅读路径）** | 阅读预览用 marked 生成 HTML，再套 MathJax/Mermaid/图片/链接处理 | 功能成熟、GFM 覆盖快；与 Memoria 阅读行为接近 | 第二套解析/渲染；丢失 Chorus sourceMap/ranges；raw HTML 安全需重做；移植 2544 行后处理不符合 L12；AGPL 风险 | **不推荐作为主线**；可作为 S1b 局部算法参考 |
| **C. 混合（推荐终态）** | A 为主；从 Memoria 借“数学保护/归一、Mermaid 主题、图片 lightbox、链接路由、缓存策略”的设计，第三方库本地打包 | 兼顾安全/契约与功能覆盖 | 需要明确模块边界与依赖决策 | **推荐终态** |

### 5.2 推荐范围（“最小移植内核”）

**移植/实现（S1a，零新增运行时依赖）**

1. GFM 表格：AST 新 block 节点（table/tableRow/tableCell 或等价表示）+ 行内解析 + source-gen round-trip + 安全渲染（含对齐）。
2. 嵌套列表：把当前扁平 list 升级为结构化嵌套（item 子块/子列表），保留 marker/indent/number/range；渲染 `<ul>/<ol>` 嵌套。
3. 任务列表：list item checkbox 字段 + 渲染 disabled checkbox；保留原文 round-trip。
4. frontmatter：识别 YAML frontmatter 为块；阅读默认隐藏或元数据区（UX 决定），不影响 sourceMap。
5. 标题锚点/TOC：heading id（稳定 slug）+ 阅读器 TOC 面板（阅读 UX；可后置到 S1a 尾部）。
6. 代码语言标识与复制按钮：语言 class 已有；增加复制交互（纯前端，不改内核）；语法高亮放 S1b。
7. 内部相对链接路由：链接到工作区文件时在阅读器内打开对应 tab（需要 files-viewer 与文件树/工作台协作；外部链接保持拦截策略）。
8. 图片能力（**条件项**）：若用户批准资产/路由：新增只读图片资产路由（路径安全/大小上限/CSP 不变）+ 相对路径解析规则（相对当前文件/工作区根、禁止穿越）+ `<img>` 渲染与 alt/size 属性；否则保持原文降级并显示明确提示。

**S1b（需第三方资产/许可决策）**

9. 数学：比较 MathJax 3（与 Memoria 一致，约 5 MB vendor）与 KaTeX（更轻、覆盖略窄）；本地打包、异步 typeset、缓存与失败降级（显示原文）。
10. Mermaid：本地打包约 3.57 MB；按需/懒渲染（仅含 mermaid 的代码块）；失败显示源码 + 错误提示；安全（Mermaid 配置限制）。
11. 语法高亮：轻量自研（语言子集）或第三方（highlight.js/Shiki）；影响包体与启动。

**明确不移植（本轮）**

- `mapper.js`（DOM↔AST 三坐标编辑映射）、`edit-handler` 编辑回写、`block-index` 稳定块 id、`preview-cache-policy` 多文件缓存、滚动同步、Memoria 产品 UI/图谱/FSRS/Agent 面板/搜索。
- 理由：用户当前目标是“阅读”；这些资产服务于编辑同步，需要独立设计与验收。

## 6. 模块/文件夹粒度计划（实现预告，不在本任务实施）

原则：文件夹承载阅读语义，文件单职责；新文件夹五段 README；新源码 ≤300、测试 ≤400；旧入口文件不增长。

| 目标位置（建议） | 内容 | 备注 |
|---|---|---|
| `src/document/formats/markdown/parser/block/table.ts` | 表格块扫描/解析 | 新增文件；若超 300 行拆 `table/` 文件夹 |
| `src/document/formats/markdown/parser/block/list.ts` | 嵌套列表结构 | 现有文件演进，注意 L12 若变旧文件需裁决 |
| `src/document/formats/markdown/parser/inline/`（新增文件） | task checkbox/image/frontmatter 行内或块级解析 | 按现有 folder 约定 |
| `src/document/render/table/`、`render/image/`、`render/math/`、`render/mermaid/`、`render/toc/` | 阅读渲染模块（各自 README 五段） | 小模块也可用单文件；以单职责为准 |
| `src/document/formats/markdown/source-gen/` | 新节点 round-trip | 必须与 parser 同步 |
| `src/document/formats/markdown/capabilities/index.ts` | 能力矩阵更新（supported/degraded 迁移） | 唯一声明源 |
| `src/daemon/http/`（只读路由） | 图片/第三方静态资产路由（如批准） | 越界/只读/大小上限/扩展名白名单 |
| `src/desktop/renderer/ui/files-viewer.js` | Preview/TOC/复制/内部链接/图片容器 | 阅读器集成；若增长超 L12 需拆分模块 |
| `src/desktop/assets/vendor/` 或构建产物目录 | MathJax/Mermaid/highlight 本地资产 | 需许可证/NOTICE/打包决策 |
| `tests/unit/document-*.test.ts` + 新测试文件 | 新能力/安全/round-trip | 新测试文件 ≤400 行 |

## 7. 许可证与合规

- **Memoria**：AGPL-3.0（v0.4.18）。D-067 原禁止直接复制；D-068 经用户确认允许复用/移植（风险用户承担）；Chorus 许可证未定。
  - 建议：**延续既有“clean-room 参考设计”路径**（内核先例）——借鉴节点语义/契约/算法，不整文件复制 AGPL 源码；若确需复制，必须先有用户/Lead 的显式许可决策并登记（`src/document/UPSTREAM.md` + decisions）。
  - `.refs/memoria` 保持只读参考，不入库/不构建。
- **第三方**（若 S1b 采用）：marked MIT、Mermaid MIT、MathJax Apache-2.0、highlight.js BSD-3-Clause、KaTeX MIT——均为宽松许可，可随 Chorus 分发，但必须保留版权/NOTICE、记录版本/来源/哈希；打包后体积（MathJax ~5 MB、Mermaid ~3.6 MB）需用户接受。
- **安全**：不引入 `<script>`/raw HTML 直出；第三方渲染必须关闭外链/脚本能力（MathJax/Mermaid 配置最小化）；图片路由防穿越、限大小、白名单扩展名、CSP 保持 `'self'`。
- 建议在实现时新增 `src/document/formats/markdown/THIRD-PARTY.md` 或在 `UPSTREAM.md` 记录资产来源/许可（具体位置实现时定）。

## 8. 测试 / 性能 / 兼容性 / 集成点

### 8.1 测试基线

- 当前：86 files / 625 tests；document 9 files / 147 tests；typecheck/build/check 绿。
- 新增验收（建议）：
  - 每项新能力：parser→source-gen round-trip + 渲染 HTML 断言 + 边界（空表/转义/CRLF/嵌套深度上限）。
  - 阅读 golden：Chorus docs 选 3 篇 + 课程资料选 2 篇（小型、可归属/可脱敏切片）做稳定 HTML 签名；测试不读网络、不读 `.refs`。
  - 安全：raw HTML 保持转义；URL 白名单；图片路径穿越/超大/非图片扩展名；MathJax/Mermaid 不执行脚本/外链。
  - sourceMap：新节点必须带 range 并进入 `sourceMap.blocks`；现有 supported 文档 block 数/ranges 不回归。
  - 阅读器：Preview/Source/TOC/复制/内部链接/图片 fallback；256 KiB 上限降级仍有效。
- 评审级别：建议 R1（1 名独立评审 + 检查单）；涉及第三方资产/许可/安全时升级 R2（Lead 裁决）。

### 8.2 性能与容量

- 已测基线见 §3.5。建议预算（需用户确认）：173 KB 单篇 parse+render p50 ≤ 25 ms（当前 8 ms）；HTML 体积增幅不超过源码 3×（常规文档当前 2×）；DOM block 上限（如 ≤5000）触发渐进/降级；S1b 数学/Mermaid 单独异步预算（首屏不阻塞，单篇超时可降级）。
- 大文件策略候选：保持 256 KiB 上限 + Source 降级（现状）；或分块/渐进渲染/虚拟化（S2，成本高）；或多文件预览缓存（借鉴 `preview-cache-policy` 思路）。
- 兼容性：保持 `compileDocument` 签名与 `sourceMap.blocks` 契约；新增节点 additive；浏览器 ESM 路径 `/document/index.js` 不变；NodeNext/TS 严格模式；无 DOM/Node 内置依赖（内核仍可在浏览器/Node 运行）；混合 EOL 仍为已知降级。

### 8.3 集成点

| 集成点 | 现状 | 计划 |
|---|---|---|
| `src/desktop/renderer/ui/files-viewer.js` | 调 `compileDocument`，渲染 html + 范围面板；Preview/Source；外链拦截 | TOC/复制/内部链接/图片容器；可能拆分模块以守 L12 |
| `/document/*.js` 静态路由 | 只服务 `dist/document/*.js` | 若第三方资产走此路由需扩展扩展名/目录规则（只读） |
| `/assets/*` 静态路由 | 只服务 `src/desktop/assets` | 第三方 vendor 资产的候选位置（需打包/许可决策） |
| `/api/workspace/file` | 文本 ≤512 KiB；二进制只回 encoding | 图片/二进制只读路由（新模块；安全规则） |
| CSP | `default-src 'self'`；`img-src 'self' data:`；`script-src 'self' 'unsafe-inline'` | 保持；第三方脚本本地化；不放开外链 |
| 打包（Electron） | 无第三方运行时资产 | 需确认 vendor 资产进入 app 包/更新策略；离线可用 |
| 测试 | document/renderer 单测 + Electron smoke | golden/阅读场景 + 截图/日志（L5） |

## 9. 风险与待拍板

### 9.1 风险

| 风险 | 影响 | 缓解 |
|---|---|---|
| 任务口径冲突（内核已移植 vs 再移植） | 重复实现、浪费评审/预算 | 本方案明确“内核已完成”；Lead/用户确认按阅读迁移执行 |
| 阅读期望差距（表格/图/公式/图片不可读） | 用户认为“没做” | 先做 S1a 可感知提升；S1b 明确依赖/体积取舍 |
| 第三方资产体积（MathJax/Mermaid ≈ 8.5 MB） | 包体/启动/内存/离线更新 | 懒加载/仅按需；或 KaTeX/简化图；用户拍板 |
| 图片资产缺失（322 引用指向被排除目录） | 图片无法显示 | 重新归档原始图片或提供工作区根路径规则；明确“缺图可见”而非假装成功 |
| AGPL/许可 | 分发合规风险 | 不整文件复制 Memoria；第三方宽松许可 + NOTICE；用户/Lead 决策 |
| L12 粒度 | 无法整文件搬 2544/1628 行 | 按文件夹/单职责切分；每文件 ≤300；README 五段 |
| raw HTML 安全 | XSS/脚本执行 | 保持一律转义；第三方渲染关闭脚本/外链；安全测试 |
| 大文档 DOM/性能 | 卡顿/内存 | 256 KiB 上限 + 降级；S2 渐进/虚拟化；预算门禁 |
| sourceMap/锚点契约回归 | 范围面板/未来同步失效 | 新节点必须带 range；golden 校验 |
| 跨模块协作（render vs desktop） | 接口扯皮/重复 | 先定模块边界与契约（render API、files-viewer 接口）再实现 |

### 9.2 待拍板（用户/Lead）

| # | 问题 | 选项 | 推荐 |
|---|---|---|---|
| D1 | task-175 口径 | (A) 按“内核已完成 + 阅读迁移”更新任务范围；(B) 重新移植内核 | **A**（避免重复；内核已 D-102 验收） |
| D2 | 阅读目标语料 | (A) Chorus 项目文档；(B) 课程资料；(C) 两者 | **先 A（S1a），B 需 S1b 依赖决策** |
| D3 | 数学 | (A) MathJax 本地打包（约 5 MB，质量最高）；(B) KaTeX（更轻，覆盖略窄）；(C) 不做/降级原文 | 需用户按质量/体积选择；不默认 C |
| D4 | Mermaid | (A) 本地打包（约 3.6 MB）按需渲染；(B) 降级为代码文本；(C) 仅展示源码+复制 | 若课程资料为主 → A；否则 C |
| D5 | 图片 | (A) 重新归档图片资产 + 新增只读图片路由；(B) 维持降级文本/占位；(C) 仅支持工作区内相对图片 | 需用户确认图片来源与安全策略 |
| D6 | 许可证/分发 | (A) 保持 clean-room + 宽松第三方；(B) 允许直接复制 AGPL Memoria 代码 | **A**；若 B 需用户明确书面决策 |
| D7 | 大文件策略 | (A) 保持 256 KiB + Source 降级；(B) S2 渐进/虚拟化/缓存 | 先 A，S1 实测触线再 B |
| D8 | 阅读 UX 范围 | TOC/锚点/复制/内部链接/图片 lightbox 哪些进 MVP；是否需 design-lead 参与 | 建议 TOC/复制/内部链接进 S1a；lightbox 后置 |

## 10. 最小切片计划

| 切片 | 范围 | 主要改动 | 验收 | 依赖/前置 | 预估 |
|---|---|---|---|---|---|
| **S0** | 方案与基线（本任务） | 本目录文档 + 索引 | 方案评审通过；证据可复核 | 无 | 已完成（task-175） |
| **S1a** | 阅读骨架（零新增运行时依赖） | 表格、嵌套列表、任务列表、frontmatter、标题锚点/TOC、代码复制、内部链接；图片（若 D5 批准） | Chorus docs 3 篇 + 课程 2 篇无 Source 可读；round-trip/安全/golden；性能不回归 | D1/D2/D5/D8；API/文件路由设计 | M（最大 slice，建议拆 3–5 个实现任务） |
| **S1b** | 富阅读（需资产/许可） | 数学、Mermaid、语法高亮；本地 vendor、懒渲染、失败降级 | 课程样本公式/图正确渲染；离线；超时/失败降级；包体记录 | D3/D4/D6；安全评审 | L（依赖决策后拆） |
| **S2** | 规模/性能 | 大文件渐进/虚拟化/缓存；多文件预览缓存 | 预算门禁；173 KB/1 MB 场景；内存/DOM 指标 | S1 实测；D7 | M–L |
| **S3** | 编辑同步（P1，明确不做） | mapper/edit-handler/block-index/scroll sync/稳定块 id | 单独设计/验收 | 用户提出编辑需求 | L（不在本轮） |

**最小可行切片建议**：S1a 中的“表格 + 嵌套列表 + 任务列表 + frontmatter + 标题锚点/TOC + 代码复制”作为第一批（不含图片/内部链接也可先交付）；图片与内部链接紧随；S1b 在用户批准第三方资产后启动。

## 11. 验证与证据

- 基线命令（2026-11-22 实测）：`pnpm typecheck`（0 error）、`pnpm build`（成功）、`pnpm test`（89 files/649 tests）、`pnpm check`（version/layout/granularity OK；3 条无关 G3 WARN）。
- 性能测试方法：用构建产物 `dist/document` 的 `compileDocument` 对 `research/archive/se-intro` 全部 Markdown 逐篇计时（read-only，不写产物）；合成压力用例重复小 block 模板。数字见 §3.5；复测时需记录 Node 版本/机器/构建 SHA。
- Memoria 事实：`.refs/memoria` v0.4.18/commit `bcb5df95`；阅读路径 `marked` 证据见 `markdown-preview.js` 文件头与 `app/index.html` 的 vendor script 标签；资产体积来自 vendor 目录实测。
- 语料统计：正则计数（上界）+ 抽样人工确认；图片引用全部指向 `.memoria/images/**`，课程归档 `MANIFEST.json` 明确排除该目录，磁盘图片数为 0。
- 本方案不产生代码/资产变更；实现前需 Lead 批准并另立任务，实现后按 `AGENTS.md` 验收 L0–L6 与 L12 检查。

## 12. 与既有决策的关系

| 决策 | 关系 |
|---|---|
| D-067 | Memoria 只读参考 + AGPL 边界；本方案 §7 延续 |
| D-068 | 用户授权复用/移植；本方案建议优先 clean-room，复制需显式记录 |
| D-097/D-098 | 内核移植启动/完成；本方案承认其为基线，不重做 |
| D-100/D-101 | L12 旧入口/测试行数例外；本方案新增文件遵循同口径（新文件 ≤300/400） |
| D-102 | 内核 R3 复审通过；本方案以 `src/document` 现状为起点 |
