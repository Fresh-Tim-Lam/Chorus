# Markdown 适配器（AST 内核，P0）

## 职责

- 把 Markdown 源码解析为带源码范围的 AST（`parser/`，block/inline 分文件夹）；
- 提供词法层（`lexer/`，块扫描 + 行内 token，保留原始切片与绝对 offset）；
- 提供 AST → Markdown 生成（`source-gen/`，round-trip）；
- 声明语法能力矩阵（`capabilities/`，supported / degraded / unsupported 三档）；
- `index.ts` 是兼容 facade（旧 `MARKDOWN_FORMAT` / `MARKDOWN_EXTENSIONS` / `MARKDOWN_SYNTAX` / `parseMarkdownDocument`）。

## 边界

- 不做渲染（`../../render/`）、不做位置映射（`../../position/`）、不做编译编排（`../../compiler/`）；
- 不是完整 CommonMark：矩阵之外行为未定义（不据此判绿）；
- 不引入第三方 Markdown 解析器/不 import Node 内置。

## 依赖

- 上游：`../../contract/`（range/格式）、`../../ast/`（节点工厂与文本转义）；
- 下游：`../../compiler/`、`../../position/`、`../../source-map/`、测试。

## 设计取舍

- **lexer 保留原始切片**（`RawSegment{text,line,startOffset,endOffset}`）：parser 无需二次找位置，inline 节点 range 精确；引用/列表前缀作为保真字段回传。
- **parser 拆 block/inline 两层文件夹**：block 按类型一文件、inline 按职责（emphasis/text/link）一文件，新增语法只加文件不改大文件。
- **source-gen 双路径**：保真字段存在时逐字节还原，缺省时输出规范形式；两条路径都测试，防「raw 回显」假 round-trip。
- **能力矩阵独立文件夹**：旧 `index.ts` 只有 43 行（棘轮只减不增），矩阵迁出后可持续演进。

## 约束

- 文件 ≤300 行（L12），本目录源码文件目标 ≤160 行；
- 新语法必须四件套：lexer 识别 + parser 建节点 + source-gen 生成 + capabilities/测试登记；
- 不支持语法必须降级为 text（内容不丢），不得静默丢弃。

## 阅读增强（task-196 S1a）
- supported 新增：GFM table、嵌套列表、task list、YAML frontmatter；对应 AST 节点/字段为 `table`、`frontmatter`、listItem `task`。
- 渲染层新增标题锚点/TOC、代码复制按钮、内部相对链接标记；阅读入口见 `src/desktop/renderer/shell/content/file-content.js`。
- 仍不支持（S1b 待拍板）：数学、Mermaid、图片、语法高亮、raw HTML 执行。
