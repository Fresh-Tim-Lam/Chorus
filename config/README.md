# config/ — 本机配置样例

> **用途**：用户本机配置样例与默认配置模板；真实配置（含个性化路径 / 密钥）不进仓库。
> **目标读者**：用户、实现者。
> **关联文档**：[`../docs/conventions/logging.md`](../docs/conventions/logging.md)（临时/敏感信息）、[`../docs/guides/operations.md`](../docs/guides/operations.md)。

## 纪律

- 样例文件用 `*.example.*` 或 `.sample.*` 命名；
- 真实配置通过 `.gitignore` 排除（`config/local.*`、`config/*.local.*`、`.env`）；
- 配置键与默认值以 `.chorus/metrics.yaml` 与实现代码为准，不在此复制第二份说明；
- 当前无配置样例（CLI 与运行形态未定，见 `todo/decisions.md` D-006）。
