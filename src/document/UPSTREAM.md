# UPSTREAM —— Memoria 参考/移植来源说明

## 来源

- 项目：**Memoria**（用户自有项目，决策 D-068 授权复用/移植 MVP 子集）。
- 版本：`v0.4.18`，commit `bcb5df957e6ca63ad938e12de4647d165dc12680`（2026-11-15）。
- 参考克隆：`.refs/memoria/`（只读，gitignore，不作为构建依赖）。
- 许可：**AGPL-3.0-only**（见 `.refs/memoria/LICENSE` 与 `pyproject.toml`）。

## 参考文件

- `src/memoria/ui/static/app/js/ast.js`
- `src/memoria/ui/static/app/js/lexer.js`
- `src/memoria/ui/static/app/js/parser.js`
- `src/memoria/ui/static/app/js/source-gen.js`
- `src/memoria/ui/static/app/js/mapper.js`
- `src/memoria/ui/static/app/js/markdown-preview.js`

## 本目录使用方式

- **clean-room 精简重写为 Chorus TS/ESM 模块**，未复制 Memoria 原文件；保留其“源码范围 → AST → DOM → 源码映射”的设计思想、字段命名语义（block id、1-based 行、offset）与安全预览目标。
- 仅覆盖 MVP 所需子集：块级 Markdown + 基础 inline + block source map；未移植图谱/FSRS/mapper/edit-handler/公式/Mermaid/整应用。
- 若未来需要直接 vendored Memoria 原文件，必须另建 `tool/memoria-upstream/UPSTREAM.md` 并按 L12 登记行数例外/不可修改范围；不得静默塞入普通源码。

## 合规备注

- Chorus 自身许可证尚未确定；用户已确认 Memoria 版权/AGPL 风险由用户承担（D-068）。
- 本文件与 `src/document/README.md` 是后续发布/分发时的来源与许可审计入口。
