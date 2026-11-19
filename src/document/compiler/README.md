# compiler —— 文档编译编排

## 职责

- `compileDocument(source, options)` / `compileMarkdown(source, options)`：校验输入与格式，串起 Markdown 解析、安全 HTML、source map；
- 统一返回 `CompileResult`（format/AST/html/sourceMap/stats）。

## 边界

- 不实现具体 Markdown 语法（在 `formats/markdown/`），不直接拼 HTML（在 `render/`），不实现映射算法（在 `source-map/`）；
- 不做文件 I/O、缓存、watch、编辑回写。

## 依赖

- `formats/markdown`、`render/html`、`source-map`、`../types`；
- 浏览器与 Node 均可运行。

## 设计取舍

- 格式无关壳 + 适配器入口，未来新增格式只注册新目录，不改调用方；
- 输入类型/大小/格式错误抛 `DocumentCompileError`；空字符串是合法空文档；
- 默认上限 256 KiB，可用 `maxBytes` 覆盖。

## 约束

- 不 import Node 内置；不复制 Markdown 解析逻辑；
- 新增格式需同步 `DOCUMENT_FORMATS`、README 与测试。
