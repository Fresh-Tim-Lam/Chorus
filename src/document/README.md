# document —— 文档编译 / 预览 / 位置映射能力

> P0：Markdown AST 内核（参考 Memoria v0.4.18 设计思想，clean-room 重写；来源见 [`UPSTREAM.md`](UPSTREAM.md)）。

## 职责

- **AST 为唯一事实源**：源码 → lexer → parser → AST（每个 block + 每个 inline 节点带 `range`）→ 安全 HTML / 源码映射 / 位置映射；
- 支撑「双向同步编辑 + 预览」的基础设施：P0 提供 source ↔ AST ↔ rendered 三坐标映射、HTML 锚点与 **AST/源码一致性校验**，**不做**编辑回写（P1）；
- 保持既有 `compileDocument` 契约（桌面 `/document/index.js` 直接消费 `html` / `sourceMap`），新增只读 API（`parseDocument` / `indexDocument` / `validateDocumentRanges`）为 additive。

## 边界

- **不是** Markdown 全实现：能力三档见 [`formats/markdown/capabilities/`](formats/markdown/capabilities/README.md)（supported / degraded / unsupported）；未支持语法按原文文本降级，不静默丢内容；
- **不做** raw HTML 执行、图片/表格/嵌套列表/公式/Mermaid 渲染、编辑回写；
- 不碰 daemon/工作区持久化/桌面 DOM；不 import Node 内置与 DOM API（浏览器安全，纯字符串/纯数据）；
- 不按语言建顶层目录；未来代码语言解析属于 `src/code-intel/languages/<lang>/`。

## 依赖

- 仅本目录内纯 TS；无第三方解析器；renderer 通过构建产物 `/document/index.js` 使用（dev-server 只读静态路由）；
- 上游参考：Memoria 编译器子集（见 [`UPSTREAM.md`](UPSTREAM.md)）。

## 设计取舍

- **文件夹承载语义，文件承载单一职责**：`contract/`（跨格式契约）→ `ast/`（节点与遍历）→ `formats/markdown/{lexer,parser/{block,inline},source-gen,capabilities}` → `position/` / `render/` / `source-map/` → `validate/` → `compiler/`；索引维护在文件级，查询按文件夹层次。
- **range 放在节点上**（而非 Memoria 式按类型推导前缀长度）：映射退化为查找，节点类型增减不再影响位置公式。
- **空行不建 block**：`gapBefore`/`gapText`/`trailingText` 承载空行与文件尾原始字节（含仅空白字符空行），保持既有 `blocks.length`/block id 契约，同时支持 `generate(parse(src)) === src`（LF / 统一 CRLF）。
- **保真 + canonical 双路径**：parser 填保真字段时逐字节还原；字段缺失（编辑后 AST）时按规范形式生成，并保证「重解析语义等价」（code fence 按内容选足够长围栏）。
- **越界/结构非法一律 `undefined`**：位置映射不 clamp、不伪造；「AST 与源码字节是否一致」由 `validateDocumentRanges(ast, source)` 显式报告（不声称无源码的映射能凭空检测篡改）。
- **能力三档**而非二档：`degraded` 显式表达「内容不丢但形式受限」，防「文档说支持、实现没做」的假通过。
- 所有 HTML 由转义字符串生成；链接协议白名单；宁可少渲染也不放开 raw HTML；大小上限默认 256 KiB（UTF-8 字节）。

## 约束

- 新源码 ≤300 行 / 测试 ≤400 行（L12）；
- **L12 代码棘轮例外（Lead 裁决 D-100，2026-11-19，仅限本 Markdown 内核移植任务，不扩成通用先例）**：
  - **task-86 之前的旧入口文件仍只减不增**：`formats/markdown/{lexer,parser}.ts`、`types.ts`、`index.ts`、`render/html.ts`、`source-map/index.ts`、`compiler/index.ts`、`formats/markdown/index.ts`（逐文件 `git diff` 可证）；
  - task-86 起新建的 Markdown 内核文件（ast/lexer/parser/source-gen/position/validate 等）允许在 task-88/90 的 review-driven 修复中增长，但每个文件仍 ≤300 行；
  - 该例外只解决「内核修复必须加代码」与「旧文件冻结」的冲突，不得借它让任何旧入口/非内核模块增长；
- **L12 既有测试增长例外（Lead 裁决 D-101，仅限本次 review-driven 修复）**：`tests/unit/document-position.test.ts`、`tests/unit/document-ast.test.ts` 可因 M4-R1/R2/R3 回归用例增长，但仍 ≤400 行；其他存量测试不得无理由增长（新增用例优先放独立新测试文件）。该例外不扩成通用先例。
- **文档例外（Lead 裁决）**：文件夹 README / `UPSTREAM.md` 是索引锚点，允许内容增长；不得借文档增长掩盖代码行数；
- 每个子文件夹必须有五段 README（职责/边界/依赖/设计取舍/约束）；
- 能力矩阵是唯一声明源：新增 supported 语法必须补 parser + source-gen round-trip 边界测试；degraded 必须补「内容不丢」测试；
- 移植/借鉴 Memoria 代码必须保留 [`UPSTREAM.md`](UPSTREAM.md) 的来源与 AGPL-3.0 许可说明。

## S1a 阅读骨架（task-196，2026-11-22）
- Markdown 阅读新增 GFM 表格、嵌套列表、task list、frontmatter、标题锚点/TOC、代码复制按钮、内部相对链接标记；`compileDocument` 返回 additive `toc`，HTML 结构增加 heading id / `data-doc-link` / `data-copy-code`。
- FilePage 对 Markdown 默认走阅读渲染；`sourcePath` 用于相对链接解析；>256 KiB 只显示降级提示 + 完整源码，不阻塞打开（D7 默认）。
- S1b（数学/Mermaid/图片/高亮）与 S3 编辑同步未做，等待拍板。
- 子文件夹索引：[`reading/README.md`](reading/README.md)。

- [`vendor/README.md`](vendor/README.md)：第三方/上游来源留痕与 B1 vendor 预览骨架。
