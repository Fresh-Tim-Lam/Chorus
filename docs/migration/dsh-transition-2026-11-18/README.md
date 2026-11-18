# dsh-transition-2026-11-18 — DSH 过渡团队冻结包（S3-1）

> **用途**：冻结 2026-11-18 时点的 DSH 过渡团队资产，作为 S3-2 用 DSH SDK 重建角色 session 的输入；迁移了什么/没迁移什么以本包与 `parity-report.md` 为准。
> **目标读者**：Lead、S3-2 实现者、审计者。
> **关联文档**：[`../../AGENTS.md`](../../../AGENTS.md)、[`../../.chorus/workspace.json`](../../../.chorus/workspace.json)、[`../../scripts/export-dsh-transition.mjs`](../../../scripts/export-dsh-transition.mjs)、[`../README.md`](../README.md)。

## 职责

本目录是本冻结点（2026-11-18）的完整文件清单：

| 文件 | 生成方式 | 内容 |
|---|---|---|
| [`manifest.json`](manifest.json) | 脚本生成 | 源 HEAD/时间、6 人 sourceTeam、roster sha256、memoryCards 路径+sha256、taskBoard 行数+sha256、dispatchLog 行数+sha256、outputs/documents 哈希、knownGaps |
| [`roster.json`](roster.json) | 脚本生成 | 冻结的 6 人（id/name/role/domain/writeScopes/status=migrating/记忆卡引用/来源） |
| [`memory-summary.json`](memory-summary.json) | 脚本生成 | `team/memory/*.md` 的路径/行数/sha256（5 张 active + 2 张 archive；只存摘要不复制全文） |
| [`task-board.json`](task-board.json) | 脚本生成 | 仓库 B0-1 任务板快照（任务列表+源哈希）；**不含 DSH 任务板全量历史** |
| [`dispatch-summary.json`](dispatch-summary.json) | 脚本生成 | 派发日志行数、phase/actor 计数、首尾时间戳 |
| [`parity-report.md`](parity-report.md) | 手写（脚本登记哈希） | 已迁移 vs 明确未迁移/延后、复核方式、风险 |
| [`session-rebuild-plan.md`](session-rebuild-plan.md) | 手写（脚本登记哈希） | S3-2 重建步骤、命令路由、失败/回滚/验收点（不执行） |

## 边界

- 本包是**冻结点快照**，不是活的事实源；roster 真相仍是 `.chorus/workspace.json`；
- 不包含 DSH task board 全量历史、active sessions、工具权限/审批配置、记忆注入实现；
- 不含密钥、token、完整聊天记录；不启动/重建任何 DSH session；
- `README.md`、`parity-report.md`、`session-rebuild-plan.md` 为手写文档，脚本不覆盖；其余 5 个 JSON 由脚本生成，不要手改。

## 依赖

- 生成器：[`scripts/export-dsh-transition.mjs`](../../../scripts/export-dsh-transition.mjs)；
- 源：`.chorus/workspace.json#developmentTeam`、`team/memory/*.md`、`team/dispatch-log.jsonl`、`.chorus/tasks/board.jsonl`、git HEAD；
- 下游：S3-2 session 重建（按 `session-rebuild-plan.md`）、Team 屏 `chorus-dev` taskTeam 状态切换。

## 设计取舍

- 机器可读 JSON + 哈希绑定：任何源文件变化都能被 `--check` 发现（漂移是信息，不是错误）；
- 手写文档只登记哈希：叙述与证据分离，审计以 manifest 哈希为准；
- 冻结点按日期目录隔离，后续迁移阶段另建目录，不覆盖历史。

## 约束

- 重新冻结：`node scripts/export-dsh-transition.mjs --force`（会重写 5 个 JSON 并更新 manifest，手写文档保留）；
- 漂移审计：`node scripts/export-dsh-transition.mjs --check`（退出码 0=与当前源一致）；
- 冻结后若记忆卡/任务板/派发日志继续更新，manifest 哈希漂移属预期；
- 迁移状态（`chorus-dev`）只存在于 `.chorus/workspace.json`，本包不修改它。
