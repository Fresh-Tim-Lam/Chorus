# 软件工程概论 · 课程参考资料档案

> **用途**：把 `D:\AAA_Courses\软件工程概论` 的教材正文、作业与教材 PDF 归档，供软件工程知识团队（0014）和负责基准/实验的成员在内部研究中使用。
> **来源**：`D:\AAA_Courses\软件工程概论`（外部课程资料，2026-11-19 归档）
> **目标读者**：case curator、SE methodologist、research/benchmark/experiment owner、Lead。
> **关联**：[`../README.md`](../README.md)、[`../../../docs/design/0014-software-engineering-knowledge-team.md`](../../../docs/design/0014-software-engineering-knowledge-team.md)、[`MANIFEST.json`](MANIFEST.json)。

## 职责

- 提供课程教材全文（16 章 markdown）、本周作业、教材 PDF；
- 作为 SE 知识团队的**原始参考材料**，用于提炼案例分析方法、术语与教学模型；
- 通过清单记录每个文件的来源、大小与哈希，便于复核。

## 边界

- **不是** Chorus 的产品文档，也不代表项目采用教材中的全部观点；
- `.memoria/`（私人记忆/图片）、`教材_pipeline_old/`（旧 pipeline 产物）、`mapping-debug.log`、`undo-debug.log` 未归档，原因见 `MANIFEST.json.excluded`；
- PDF 仅在本地档案保留（已被 `.gitignore` 排除），markdown/作业进入版本库；
- 不复制课程中的个人作答/隐私内容；`assignments/weekly-homework.md` 只保留作业说明与题目。

## 依赖

- 课程来源目录（只读）：`D:\AAA_Courses\软件工程概论`；
- 教材 markdown 共 16 个文件；作业 1 个；PDF 1 个；清单见 `MANIFEST.json`；
- 使用前先读 [`../README.md`](../README.md) 的版权与引用约束。

## 设计取舍

- **保留教材 markdown**：可直接 grep/引用章节，体积约 1.2MB；
- **保留 PDF 但不入库**：89MB 二进制入库会污染仓库；本机保留供人工核对版式；
- **作业只收题目说明**：不收集个人答案/评分；
- **排除 `.memoria`**：私人记忆与图片，不属于课程参考资料；
- **排除旧 pipeline**：已被现行教材替代，保留来源路径备查。

## 约束

- 仅限内部学习/研究，不对外分发；引用时注明“课程资料”及章节；
- 不得把教材全文批量复制进 `team/knowledge/` 案例库；案例库只存引用、摘要与编码；
- 若课程资料更新，重新归档并更新 `MANIFEST.json`（含日期与哈希），不覆盖历史记录。

## 目录

| 路径 | 内容 |
|---|---|
| `教材/` | 16 章课程教材 markdown（第 1–15 章 + 前言） |
| `assignments/weekly-homework.md` | 第 1–3 章作业说明与题目 |
| `软件工程概论.pdf` | 教材 PDF（本地保留，gitignored） |
| `MANIFEST.json` | 文件清单、哈希、来源、排除项与使用限制 |
