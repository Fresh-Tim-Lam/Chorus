# 日志规范（logging）

> **用途**：规定调试日志、正式运行日志与临时产物的落位、命名与清理方式。
> **目标读者**：所有写日志 / 调试输出的 Agent 与维护者。
> **关联文档**：[`directory-organization.md`](directory-organization.md)（临时区铁律）、[`../../AGENTS.md`](../../AGENTS.md) §5（让失败可见）。

## 1. 调试日志 → `logs/`

- 统一写入 [`../../logs/`](../../logs/README.md)，gitignore；
- 命名：`<日期>-<场景>-<序号>.log`，例如 `2026-11-16-init-01.log`；日期用 `YYYY-MM-DD`；
- 一轮任务一个文件，避免不断追加到同一个巨型日志；
- 日志里不得出现密钥、token、个人敏感信息；必要上下文用脱敏占位。

## 2. 一次性产物 → `artifacts/`

- 诊断 JSON、截图、复现脚本、临时 HTML 等 → [`../../artifacts/`](../../artifacts/README.md)，gitignore；
- 禁止留在仓库根、`src/`、`scripts/`、`docs/`、`arch/`；
- 需要长期保留的证据：放入正式产物目录并在任务板上登记 evidence，不依赖 artifacts 留档。

## 3. 正式运行日志

- 产品运行日志格式与落位由运行时模块（`src/runtime/`）定义，待实现；
- 在实现前，任何「正式日志」需求按调试日志处理并标注临时性。

## 4. 可见性纪律

- 「看起来成功其实没做」的路径，修法是让失败可见（不变量 L6）：日志必须包含退出码、关键输入摘要与失败原因；
- 报告引用日志时给 workspace 相对路径；不得只写「日志显示正常」。

## 5. 清理

- `logs/` 与 `artifacts/` 可随时清理，不影响仓库；正式证据必须已在任务板登记；
- 不提交日志与临时产物；若发现被跟踪，按 `directory-organization.md` §5 迁移并修正 `.gitignore`。
