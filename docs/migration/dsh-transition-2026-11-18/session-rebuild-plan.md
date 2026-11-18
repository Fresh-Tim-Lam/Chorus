# S3-2 session 重建计划（冻结包 dsh-transition-2026-11-18）

> **用途**：以本冻结包为输入，规划如何用 DSH SDK 重建 6 个角色 session；**S3-1 不执行本计划**（不启动/不重建 DSH session）。
> **目标读者**：S3-2 实现者、Lead、审计者。
> **关联文档**：[`manifest.json`](manifest.json)、[`roster.json`](roster.json)、[`parity-report.md`](parity-report.md)、[`../../AGENTS.md`](../../../AGENTS.md)（团队契约）。

> **状态**：计划（未执行）。执行前提：Lead 在 S3-2 明确派单 + DSH SDK spike 结论可用。

## 1. 目标与非目标

- **目标**：重建 6 个角色 session（lead + 5 成员），恢复 roster/writeScopes/记忆卡，命令可路由到 Lead；
- **非目标**：不重建 DSH 任务板历史、不迁移 active sessions、不改 Chorus UI 的「只记录」语义（S3-3 才接真实调度）。

## 2. 输入（全部来自本冻结包）

| 输入 | 用途 |
|---|---|
| `roster.json` | 6 人 id/name/role/domain/writeScopes/status=migrating |
| `memory-summary.json` | 每张记忆卡的路径/sha256/行数；按路径读取原文后注入 |
| `task-board.json` | 迁移前任务快照（只读参考，不重建 DSH 历史） |
| `dispatch-summary.json` | 迁移前协作计数（只读参考） |
| `manifest.json` | 源 HEAD、全部输出哈希、knownGaps（未迁移清单） |

## 3. 前置检查（不对则停止）

1. `node scripts/export-dsh-transition.mjs --check` 无漂移，或已确认并接受新快照；
2. Lead 确认 DSH SDK 版本/插件契约（见 `docs/reference/architecture.md`、`docs/design/0004`/`0005`）；
3. 环境检查通过（不读取、不打印任何 key；日志中不出现 token）；
4. 用户授权 S3-2 执行（R1 级操作，Lead 亲跑门禁）。

## 4. 步骤（建议顺序）

1. **dry-run**：只读校验输入与哈希；生成「将创建的 6 个 session」清单，不实际创建；
2. **逐角色创建 session**：每个 roster 成员一个 session，写入 role/domain/writeScopes 与记忆卡内容；Lead session 最后创建（依赖其他 session id）；
3. **命令路由**：Lead 消费 `.chorus/commands.jsonl` 中 `status=pending` 的命令并派发；Chorus UI 仍只记录，不执行；
4. **parity 校验**：6/6 session 建立、记忆卡 sha256 与 `manifest.json` 一致、pending 命令不丢；
5. **状态切换**：Lead 裁决后，把 `.chorus/workspace.json` 的 `chorus-dev` taskTeam `status: migrating → active`，并更新 notes；
6. **旧会话退役**：旧 DSH 会话保留只读观察一段时间，确认新 session 可接管后再退役（退役走 Lead 流程，不能静默）。

## 5. 失败与回滚

- 单 session 创建失败：停止整体，保留旧会话；修正输入后整体重试，**不部分切换**；
- 记忆卡注入失败：该成员回退「无记忆卡启动」，Lead 记录并人工补齐；
- 路由失败/命令丢失：命令保持在 `.chorus/commands.jsonl` pending，Chorus 不伪造执行；
- 回滚：`chorus-dev` status 改回 `migrating`，旧 DSH 会话恢复主路径；不删除冻结包；
- 任何回滚都写进 `team/dispatch-log.jsonl` 与记忆卡。

## 6. 验收点（S3-2 完成前逐项确认）

- [ ] 6/6 session 建立并有可验证 session id（Lead 记录）；
- [ ] 每张记忆卡 sha256 与 `manifest.json` 一致；
- [ ] Team 屏显示 `chorus-dev`（6 members），状态可切到 active；
- [ ] `.chorus/commands.jsonl` pending 命令能路由到 Lead 且不丢；
- [ ] 日志/仓库无任何密钥；冻结包 hash 仍可 `--check`；
- [ ] 用户 L6 点检通过后才宣布迁移完成（Agent 不得替代）。

## 7. 不做的事（范围边界）

- 不读取/复制 DSH live session 的内部数据（S3-2 通过 SDK 重新建立，不迁移原文）；
- 不修改本冻结包（需要新快照就新建冻结点目录）；
- 不在 S3-1 期间执行以上任何步骤。
