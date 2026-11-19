# UPSTREAM —— Memoria 参考/移植来源说明

## 来源

- 项目：**Memoria**（用户自有项目，决策 D-068 授权复用/移植 MVP 子集）。
- 版本：`v0.4.18`，commit `bcb5df957e6ca63ad938e12de4647d165dc12680`（2026-11-15）。
- 参考克隆：`.refs/memoria/`（只读，gitignore，不作为构建依赖）。
- 许可：**AGPL-3.0-only**（见 `.refs/memoria/LICENSE` 与 `pyproject.toml`）。

## 参考文件

源码：
- `src/memoria/ui/static/app/js/ast.js`
- `src/memoria/ui/static/app/js/lexer.js`
- `src/memoria/ui/static/app/js/parser.js`
- `src/memoria/ui/static/app/js/source-gen.js`
- `src/memoria/ui/static/app/js/mapper.js`
- `src/memoria/ui/static/app/js/markdown-preview.js`

设计文档（P0 架构与映射思想的主要依据）：
- `docs/design/edit-syntax-and-mapping.md`（三坐标系、前缀/后缀长度表、边界处理）
- `docs/design/preview-sync-refactor-plan.md`（AST→Lexer→Parser→SourceGen→Mapper→Renderer 分层与每阶段验证）
- `docs/design/render-fidelity-contract.md`（投影 A/B、unsupported≠退化、缺字段必须失败）
- `docs/design/preview-render-pipeline.md`、`preview-render-refactor.md`（渲染管线分档与增量策略，P1 参考）

## 本目录使用方式（clean-room 边界）

- **clean-room 重写为 Chorus TS/ESM 模块，未复制 Memoria 原文件**；移植的是**设计思想与不变量**，不是源码行：
  - 保留：AST 为核心、每节点源码范围、source↔AST↔rendered 三坐标映射的目标、安全预览、round-trip 需保真空白/前缀；
  - 改进：range 直接存在节点上（替代 Memoria mapper 的「按节点类型推导前缀/后缀长度」1628 行方案）；空行用 `gapBefore`/`gapText`/`trailingText` 而非 blankLine block；能力矩阵三档显式化；CRLF 与围栏原文由 lexer 保真（task-88 修复项）；
  - 明确不移植：图谱/FSRS/wikilink/highlight/font_* 语法、表格/公式/Mermaid/MathJax、edit-handler 回写、markdown-preview.js 的整应用逻辑。
- 目录对应关系：
  - `formats/markdown/lexer/` ← Memoria `lexer.js`（块级+行内 token 思想；CRLF/围栏原文保真为 Chorus 自有实现）
  - `formats/markdown/parser/{block,inline}/` ← `parser.js`（按职责重拆）
  - `formats/markdown/source-gen/` ← `source-gen.js`（保真字段 + canonical 策略）
  - `position/` ← `mapper.js`（重写为 range 查找 + 纯文本 rendered 口径，无 DOM 依赖；越界/结构非法返回 undefined）
  - `validate/` ← 无直接上游（借鉴 `render-fidelity-contract.md` 的「缺字段必须失败」原则，Chorus 自有 range/源码一致性校验）
  - `render/` ← 安全 HTML 子集（替代 `markdown-preview.js` 的渲染部分）
- 未直接复制/未 vendored 任何 Memoria 文件；若未来需要直接 vendored 原文件，必须另建 `tool/memoria-upstream/UPSTREAM.md`，按 L12 登记行数例外/不可修改范围，不得静默塞入普通源码。

## 合规备注

- Chorus 自身许可证尚未确定；用户已确认 Memoria 版权/AGPL 风险由用户承担（D-068）。
- 本文件与 `src/document/README.md` 是后续发布/分发时的来源与许可审计入口。
