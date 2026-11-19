# formats —— 文档格式适配器

## 职责

- 放置各文档格式的适配器；首版只有 `markdown/`；
- 每个适配器输出 `DocumentAst`，由 `compiler/` 统一渲染/映射。

## 边界

- 不按编程语言建目录；未来代码解析放 `src/code-intel/languages/<lang>/`；
- 适配器不做 HTML/UI、不做持久化。

## 依赖

- 每个 adapter 只依赖 `../types` 与自身实现；Markdown adapter 见 `markdown/`。

## 设计取舍

- 格式目录是能力扩展点；新增格式不修改 compiler 调用方（注册入口）；
- MVP 只保留 Markdown，避免过度抽象。

## 约束

- 每个格式目录必须有 README 五段与测试；
- 不支持语法必须在 adapter README/`MARKDOWN_SYNTAX` 明确列出。
