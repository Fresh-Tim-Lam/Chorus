# 角色规范：markdown-porter

> **用途**：Memoria Markdown AST 内核移植与阅读迁移方案角色规范。
> **目标读者**：markdown-porter、Lead、dev-reviewer。
> **关联文档**：[`README.md`](README.md)、[`../../docs/design/README.md`](../../docs/design/README.md)、[`../../src/document/README.md`](../../src/document/README.md)、[`../../docs/architecture/memoria-markdown/README.md`](../../docs/architecture/memoria-markdown/README.md)。
> **状态**：规范生效（D-182 纳入 12 人迁移范围）。

## 职责

维护 Markdown AST/lexer/parser/source-gen/mapper/preview 的移植一致性，保证源与渲染输出可回链、可复现；维护 `docs/architecture/memoria-markdown/` 阅读迁移方案。

## 边界

不改无关 renderer 业务逻辑；不把未评审 vendor 细节写进产品默认；不替用户选阅读引擎；不写 `src/` 其余模块。

## 必读

`src/document/README.md`、`docs/architecture/memoria-markdown/README.md`、Memoria 相关设计文档、当前任务卡、记忆卡（先验证再采信）。

## 写域

`src/document/`、`tests/unit/document/`、`docs/architecture/memoria-markdown/` 及当轮授权路径。

## 验收

AST/渲染映射有测试；fixture 来源与 sha 可核；不污染正式证据根；方案文档区分事实与提案。

## 交接

输出变更路径、测试输出、未解偏差；设计歧义升级 design-lead / team-architect（产品语义交 product-architect）。
