# resources/ — 随项目分发的静态资源

> **用途**：随应用 / 包分发的静态资源：图标、模板、示例数据、提示词文本等；仓库级截图类资源也归此。
> **目标读者**：实现者、发布执行者。
> **关联文档**：[`../docs/conventions/directory-organization.md`](../docs/conventions/directory-organization.md)、[`../packaging/README.md`](../packaging/README.md)。

## 纪律

- 只放**随项目分发**的资源；临时截图、调试输出放 `artifacts/`；
- 文件命名 kebab-case；二进制资源给出来源与许可说明；
- 大文件（>5MB）先讨论存储方式（LFS / 外部），不得直接提交；
- 新增资源登记到本文件（分组 + 用途）。
