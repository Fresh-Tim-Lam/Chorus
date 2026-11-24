# DSH-CONTEXT-IMPORT-001 — DSH 上下文原样移植

> **用途**：记录按用户要求把 DSH 上下文原样复制进 Chorus，而不是重写摘要。
> **目标读者**：用户、Lead、评审员。
> **关联文档**：[`../../todo/decisions.md`](../../todo/decisions.md) D-193、[`../../.chorus/context/imports/dsh-2026-11-24/manifest.json`](../../.chorus/context/imports/dsh-2026-11-24/manifest.json)。
> **状态**：正式证据，created 2026-11-24。

## 职责

- `result.json`：导入范围、哈希、复测与边界；
- 本 README：索引。

## 边界

导入区是原文字节；context packet 在预算受限时使用 EXACT-EXCERPT:tail，不重写语义。记忆/session 仍是线索，不等于已验证事实。

## 依赖

`scripts/import-dsh-context.mjs`、team/memory、.chorus/runtime session、dispatch log、todo decisions/plan/requests、team/roles。

## 设计取舍

完整复制 73 个文件并附 sha256 清单到 `.chorus/context/imports/dsh-2026-11-24/`；运行时从导入区读取 VERBATIM 原文。

## 约束

append-only；源 DSH 文件不修改；不记录 API key；不把单次复测写成全量记忆等价。
