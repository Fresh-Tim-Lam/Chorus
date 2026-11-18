# docs/migration/ — 团队迁移与冻结包

> **用途**：存放「从 DSH 过渡团队迁移到 Chorus 任务团队」的冻结快照、parity（迁移了什么/没迁移什么）与 S3-2 session 重建计划；迁移决策的输入证据都从这里取，不靠聊天记录。
> **目标读者**：Lead、S3-2 实现者、审计者、后续维护者。
> **关联文档**：[`../AGENTS.md`](../../AGENTS.md)（团队契约）、[`../.chorus/workspace.json`](../../.chorus/workspace.json)（团队/任务团队唯一事实源）、[`../scripts/export-dsh-transition.mjs`](../../scripts/export-dsh-transition.mjs)（冻结生成器）、[`dsh-transition-2026-11-18/README.md`](dsh-transition-2026-11-18/README.md)（当前冻结点入口）。

## 职责

- 冻结 DSH 过渡团队**可文件化导出**的资产：roster、成员记忆卡摘要、仓库任务板快照、派发日志计数；
- 用 parity-report 明确「迁移了什么 / 没迁移什么 / 为什么 / 怎么复核」，不假装迁移了宿主内部状态；
- 为 S3-2（DSH SDK 重建角色 session）提供输入清单与失败/回滚/验收计划。

## 边界

- 不启动、不重建、不查询 DSH live session（S3-1 只冻结仓库内文件）；
- 不迁移也无法迁移的：DSH task board 全量历史、active sessions 与原文、工具权限/审批流、记忆注入语义（见 parity-report §未迁移）；
- 冻结包是**快照**，不是新的单一事实源：roster 真相仍是 `.chorus/workspace.json`，团队协作事实仍是 task board + dispatch log + 证据；
- 不写密钥、token 或完整聊天记录。

## 依赖

- 输入：`.chorus/workspace.json`、`team/memory/*.md`、`team/dispatch-log.jsonl`、`.chorus/tasks/board.jsonl`、git HEAD；
- 生成器：[`scripts/export-dsh-transition.mjs`](../../scripts/export-dsh-transition.mjs)（`--force` 重新冻结、`--check` 漂移审计）；
- 测试：[`tests/unit/dsh-transition-export.test.ts`](../../tests/unit/dsh-transition-export.test.ts)；
- 下游：S3-2 session 重建、Team 屏 taskTeam 状态切换（`chorus-dev`）。

## 设计取舍

- 生成器 + 冻结快照，而非手写清点：哈希与行数可机器复核，`--check` 能发现漂移；
- 记忆卡只冻结**摘要**（路径/行数/sha256），不复制全文到 docs（避免第二事实源；S3-2 按路径读取）；
- 手写文档（README/parity/session-rebuild-plan）不覆盖，只由脚本计算哈希登记进 manifest；
- 冻结点目录按日期命名；后续迁移阶段另建新冻结点，不覆盖历史。

## 约束

- 冻结后源文件继续更新会造成 manifest 哈希漂移，属预期：审计跑 `--check`，需要新冻结点跑 `--force`；
- 迁移中的 `chorus-dev` taskTeam 在 `.chorus/workspace.json` 维护（status=migrating），切 active 需 Lead 裁决；
- **待登记**：`docs/README.md` 子目录表与 `docs/conventions/docs-management.md` 目录登记表尚未加入 `migration/`（不在 S3-1 写域，需 docs-curator 补）。
