# logs/ — 调试日志

> **用途**：开发调试日志的唯一落位（gitignore）；正式运行日志格式待运行时模块定义。
> **目标读者**：所有调试的 Agent。
> **关联文档**：[`../docs/conventions/logging.md`](../docs/conventions/logging.md)（命名与清理）、[`../docs/conventions/directory-organization.md`](../docs/conventions/directory-organization.md)。

## 规则

- 命名：`<YYYY-MM-DD>-<场景>-<序号>.log`，如 `2026-11-16-init-01.log`；
- 一轮任务一个文件；不写密钥 / token / 个人敏感信息；
- 本目录可随时清空；报告引用日志时给 workspace 相对路径；
- 需要长期留档的输出放正式产物目录并登记 evidence，不放这里。
