# contract —— 文档能力跨格式共享契约

## 职责

- 存放**与格式无关**的最小契约：错误类型、UTF-8 字节上限与字节计数、源码范围（`SourceRange`）语义与纯工具函数、文档格式注册表与编译选项/统计类型。
- 是 `ast/`、`formats/*`、`compiler/` 的共同上游；被 `src/document/index.ts` 聚合导出。

## 边界

- **不**含 AST 节点、不含 Markdown 语法、不含渲染/映射逻辑；
- **不**依赖本模块之外的任何 `src/document/**`（保持 DAG 最底层，避免循环依赖）；
- 不 import Node 内置 / DOM API（浏览器安全）。

## 依赖

- 仅 TypeScript 类型与纯函数；无第三方依赖。
- 下游：`ast/`、`formats/`、`render/`、`position/`、`compiler/`。

## 设计取舍

- 把 `SourceRange` 的语义集中在一处：**行号 1-based、offset 为 UTF-16 code unit 的 0-based 绝对偏移**；所有子模块只引用、不各自定义，避免 Memoria 早期「每层各自推导列位置」的漂移问题。
- 错误用 `class DocumentCompileError extends Error` 而不是 `{ok:false}`：编译失败必须显式抛出，不把空/损坏输入伪装成成功文档。
- `CompileOptions`/`DocumentStats` 放本层（无 AST 依赖），`CompileResult` 放 `compiler/result.ts`（它依赖 AST 与 source map），保持依赖方向单向。

## 约束

- 新文件 ≤300 行（L12）；本目录文件均应 ≤80 行；
- 状态码/错误码只增不改名（`DocumentErrorCode` 是外部可断言契约）；
- 语义变更必须同步 `src/document/README.md` 与本 README。
