# research/archive/ — 外部参考资料档案

> **用途**：保存不进入产品代码、但需要长期可查的外部参考资料副本（教材、课程作业、标准、案例包），供被指定的团队/成员在内部研究中直接使用；档案只读，不参与 `pnpm build`。
> **目标读者**：软件工程知识团队（0014）、研究团队、Lead、负责基准/实验的成员。
> **关联**：[`../README.md`](../README.md)、[`../sources/`](../sources/README.md)、[`se-intro/README.md`](se-intro/README.md)、[`../../docs/design/0014-software-engineering-knowledge-team.md`](../../docs/design/0014-software-engineering-knowledge-team.md)。

## 职责

- 保存外部参考资料的可追溯副本或清单（来源、版本、哈希、边界）；
- 为案例分析与方法研讨提供原始材料，不替代案例库/编码手册；
- 标明版权与内部使用限制，避免误把外部资料当项目产出。

## 边界

- 不复制与当前研究无关的私人数据、调试日志、旧 pipeline 产物；
- 不把档案内容当作客观事实；引用必须给出来源与位置；
- 档案中的 PDF/大文件只保存在本机档案目录并按 `.gitignore` 排除，不进入提交；
- 不修改原始外部目录（`D:\AAA_Courses\...` 保持只读）。

## 依赖

- 来源目录与清单见 [`se-intro/MANIFEST.json`](se-intro/MANIFEST.json)；
- 档案使用方：0014 的 case curator / SE methodologist；研究团队（计划中）。

## 设计取舍

- **教材 markdown 入库、PDF 本地保存**：markdown 便于检索与索引（约 1.2MB），PDF 约 89MB 入库会污染仓库；
- **只收课程正文与作业**：`.memoria`、旧 pipeline、debug 日志属于个人/过程数据，不入档案；
- **清单优先于复制**：每个文件记录 size/sha256，来源与排除原因可复核；后续需要新增副本时按清单追加。

## 约束

- 版权归原作者/出版社，档案仅限内部学习研究，不对外分发；
- 不得把档案原文大量粘贴进案例报告；案例库只存引用 + 摘要 + 编码（对齐 0014 §5）；
- 新增/替换档案必须更新清单并记录日期与原因。
