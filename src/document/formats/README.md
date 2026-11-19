# formats —— 文档格式适配器

## 职责

- 放置各文档格式的适配器；首版只有 `markdown/`（AST 内核：`lexer/` + `parser/{block,inline}/` + `source-gen/` + `capabilities/`）；
- 每个适配器输出 `DocumentAst`（带源码范围），由 `compiler/` 统一渲染/映射。

## 边界

- 不按编程语言建目录；未来代码解析放 `src/code-intel/languages/<lang>/`；
- 适配器不做 HTML/UI、不做持久化、不做位置索引（`position/` 的职责）。

## 依赖

- 每个 adapter 只依赖 `../contract/`、`../ast/` 与自身实现；Markdown adapter 见 `markdown/`；
- 能力声明以 `markdown/capabilities/`（三档矩阵）为唯一事实源，`markdown/index.ts` 只是兼容 facade。

## 设计取舍

- 格式目录是能力扩展点；新增格式不改 compiler 调用方（注册入口）；
- MVP 只保留 Markdown，避免过度抽象；Markdown 内部再按职责分文件夹，而不是塞进一个 parser 大文件。

## 约束

- 每个格式目录必须有 README 五段与测试；
- 不支持/降级语法必须在 `capabilities/` 矩阵与 adapter README 明确列出，且测试断言矩阵与实现一致。
