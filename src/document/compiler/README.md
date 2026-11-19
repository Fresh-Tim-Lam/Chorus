# compiler —— 文档编译编排（格式无关壳）

## 职责

- `index.ts`：`compileDocument` / `compileMarkdown` 编排（校验 → 解析 → HTML → source map）；
- `options.ts`：格式与 `maxBytes` 校验（非法入参显式抛 `DocumentCompileError`）；
- `readonly.ts`：只读 AST/位置 API（`parseDocument` / `indexDocument`），供编辑器与双向同步层使用，不渲染 HTML；
- `result.ts`：`CompileResult` 契约。

## 边界

- 不实现解析/渲染/映射细节（分别是 `formats/`、`render/`、`position/` 的职责），只编排与校验；
- 不做文件 I/O、不读磁盘、不感知工作区（桌面层负责读写文件）。

## 依赖

- 上游：`contract/`、`formats/markdown/`、`render/`、`source-map/`、`position/`；
- 下游：`src/document/index.ts`（公共入口）、桌面 renderer 的 `/document/index.js`、测试。

## 设计取舍

- 保持 `compileDocument(source, {format, maxBytes})` 签名与失败语义不变（旧 UI/测试直接消费 `html`/`sourceMap`）；
- 新增能力走 `readonly.ts`（additive）：解析结果与位置索引分离返回，避免为了映射强行渲染 HTML；
- 错误用 `DocumentCompileError` + code，不返回「成功但空」的结果。

## 约束

- 文件 ≤300 行（L12），本目录每文件目标 ≤80 行；
- 编译失败路径必须抛错并被测试覆盖（非字符串/未知格式/超限）；
- 不引入 DOM/Node 内置；不改变既有导出名。
