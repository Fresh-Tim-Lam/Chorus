# docs/conventions/ — 契约性规范

> **用途**：人机都必须遵守的契约规则索引：目录、文档、命名、版本、日志、评审。
> **目标读者**：所有 Agent 与维护者；动手前按场景选读。
> **关联文档**：[`../README.md`](../README.md)（docs 总索引）、[`../../AGENTS.md`](../../AGENTS.md)（团队契约）。

## 文档

| 文档 | 用途 |
|---|---|
| [`lexicon.md`](lexicon.md) | 极简项目术语：开发团队 / 任务团队 / Chorus / 运行 / 三类记录 |
| [`api-provider-identity.md`](api-provider-identity.md) | API 服务商可见身份边界：账号身份、提示词文本身份、结构化身份的区分与表述约束 |
| [`directory-organization.md`](directory-organization.md) | 目录契约：顶层目录职责、根目录白名单、临时文件铁律、文件夹 README 五段语料 |
| [`docs-management.md`](docs-management.md) | 文档管理：子目录职责、头部三要素、单一事实源、索引维护、目录登记表 |
| [`meta-rules.md`](meta-rules.md) | 规范元规则：结论落盘、状态标记、违规分级、协作规则 |
| [`version.md`](version.md) | 版本唯一事实源、同步与校验、发布纪律 |
| [`logging.md`](logging.md) | 日志与临时产物：logs/、artifacts/、命名与清理 |
| [`naming.md`](naming.md) | 命名规则：文件、标识符、任务类、指标与机制 ID |
| [`review-protocol.md`](review-protocol.md) | 评审协议：payload、盲评、检查单、verdict、quorum、分歧与反共谋 |

## 纪律

- 本目录只放**可判定的契约**；无法判定的内容放 `guides/` 或 `reference/`，不得伪装成规范；
- 与 `AGENTS.md` 冲突时以 `AGENTS.md` 为准（团队契约优先级更高）；
- 修改本目录任一文件需同步检查引用点（`docs/README.md`、`AGENT.md`、相关模块 README）。
