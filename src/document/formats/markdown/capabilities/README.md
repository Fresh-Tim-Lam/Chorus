# capabilities —— Markdown 语法能力矩阵

## 职责

- 声明 Chorus 对 Markdown 语法的**三档能力**：`supported`（解析+渲染+逐字节回写）/ `degraded`（可用但形式受限，内容不丢）/ `unsupported`（不识别，按原文文本保留）；
- 导出 `MARKDOWN_CAPABILITIES`（新矩阵，供 UI/测试/文档引用）与 `LEGACY_MARKDOWN_SYNTAX`（旧 `MARKDOWN_SYNTAX` 形状兼容视图）。

## 边界

- **不**实现解析/生成/渲染；只是声明 + 兼容视图；
- 不承诺完整 CommonMark：矩阵之外的行为一律视为未定义（测试不据此判绿）。

## 依赖

- 上游：无（纯数据/类型）；
- 下游：`formats/markdown/index.ts`（facade 再导出）、测试（矩阵 ↔ 实现一致性断言）、README/UI 提示。

## 设计取舍

- 把矩阵从 43 行的旧 `formats/markdown/index.ts` 移出（L12 棘轮）：旧文件只做 facade，矩阵独立演进。
- 三档而不是二档：`degraded` 显式表达「能用但会规范化/降级」，避免把「内容保留但语义简化」误报成 supported（防假通过）。
- **supported 口径** = 解析 + 渲染 + `generate(parse(src)) === src`（LF / 统一 CRLF，含空行与仅空白字符空行、opener→closing 围栏原文、thematic 整行空白）；条目行为描述必须写清保真边界（见 `index.ts` 的 `behavior`）。
- `LEGACY_MARKDOWN_SYNTAX` 把 degraded 并入 supported 列表：旧语义是「内容不会丢」，与三档的 supported 不同。

## 约束

- 文件 ≤300 行（L12），本目录单文件目标 ≤120 行；
- 每个 `supported` 条目必须同时有 parser/source-gen round-trip 测试（含至少一个边界：CRLF/空行/围栏变体/分隔线空白）；每个 `degraded` 条目必须有「内容不丢」测试；
- 新增/变更能力必须同步 `formats/markdown/README.md`、`src/document/README.md` 与测试断言；不支持项不得静默丢弃。
