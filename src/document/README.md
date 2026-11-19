# document —— 文档编译 / 预览 / 位置映射能力

> P0：Markdown AST 内核（参考 Memoria v0.4.18 设计思想，clean-room 重写；来源见 [`UPSTREAM.md`](UPSTREAM.md)）。

## 职责

- **AST 为唯一事实源**：源码 → lexer → parser → AST（每个 block + 每个 inline 节点带 `range`）→ 安全 HTML / 源码映射 / 位置映射；
- 支撑「双向同步编辑 + 预览」的基础设施：P0 提供 source ↔ AST ↔ rendered 三坐标映射与 HTML 锚点，**不做**编辑回写（P1）；
- 保持既有 `compileDocument` 契约（桌面 `/document/index.js` 直接消费 `html` / `sourceMap`），新增只读 API（`parseDocument` / `indexDocument`）为 additive。

## 边界

- **不是** Markdown 全实现：能力三档见 [`formats/markdown/capabilities/`](formats/markdown/capabilities/README.md)（supported / degraded / unsupported）；未支持语法按原文文本降级，不静默丢内容；
- **不做** raw HTML 执行、图片/表格/嵌套列表/公式/Mermaid 渲染、编辑回写；
- 不碰 daemon/工作区持久化/桌面 DOM；不 import Node 内置与 DOM API（浏览器安全，纯字符串/纯数据）；
- 不按语言建顶层目录；未来代码语言解析属于 `src/code-intel/languages/<lang>/`。

## 依赖

- 仅本目录内纯 TS；无第三方解析器；renderer 通过构建产物 `/document/index.js` 使用（dev-server 只读静态路由）；
- 上游参考：Memoria 编译器子集（见 [`UPSTREAM.md`](UPSTREAM.md)）。

## 设计取舍

- **文件夹承载语义，文件承载单一职责**：`contract/`（跨格式契约）→ `ast/`（节点与遍历）→ `formats/markdown/{lexer,parser/{block,inline},source-gen,capabilities}` → `position/` / `render/` / `source-map/` → `compiler/`；索引维护在文件级，查询按文件夹层次。
- **range 放在节点上**（而非 Memoria 式按类型推导前缀长度）：映射退化为查找，节点类型增减不再影响位置公式。
- **空行不建 block**：用 `gapBefore` + `trailingNewlines` 表达，保持既有 `blocks.length`/block id 契约，同时支持 `generate(parse(src)) === src`。
- **能力三档**而非「支持/不支持」二档：`degraded` 显式表达「内容不丢但形式受限」，防「文档说支持、实现没做」的假通过。
- 所有 HTML 由转义字符串生成；链接协议白名单；宁可少渲染也不放开 raw HTML；大小上限默认 256 KiB（UTF-8 字节）。

## 约束

- 新源码 ≤300 行 / 测试 ≤400 行（L12）；旧文件只减不增（本目录旧入口已 shim 化，逐文件 `git diff` 可证）；
- 每个子文件夹必须有五段 README（职责/边界/依赖/设计取舍/约束）；
- 能力矩阵是唯一声明源：新增 supported 语法必须补 parser + source-gen round-trip 测试；degraded 必须补「内容不丢」测试；
- 移植/借鉴 Memoria 代码必须保留 [`UPSTREAM.md`](UPSTREAM.md) 的来源与 AGPL-3.0 许可说明。
