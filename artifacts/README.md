# artifacts/ — 全仓唯一临时区

> **用途**：一次性脚本、截图、诊断输出、复现材料、临时 HTML 等的唯一落位；本目录内容被 gitignore，不提交。
> **目标读者**：所有需要临时产物的 Agent。
> **关联文档**：[`../docs/conventions/directory-organization.md`](../docs/conventions/directory-organization.md)（临时文件铁律）、[`../docs/conventions/logging.md`](../docs/conventions/logging.md)。

## 规则

- 名字带 `tmp` / `debug` / `diag` / `repro` / `test`（非正式测试） / `_` 前缀且非正式产物的一次性文件 → 放这里；
- 禁止把临时产物留在仓库根、`src/`、`scripts/`、`docs/`、`arch/`；
- 需要长期保留的证据放正式产物目录并在任务板登记 evidence，不依赖本目录；
- 本目录可随时清空；清空前确认没有未登记的重要产物。
