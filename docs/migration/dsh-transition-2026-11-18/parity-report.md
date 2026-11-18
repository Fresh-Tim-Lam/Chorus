# parity report：DSH 过渡团队 → Chorus（冻结点 2026-11-18）

> **用途**：回答「迁移了什么 / 没迁移什么 / 怎么复核」；机器可复核数据以 [`manifest.json`](manifest.json) 为准，本文是叙述与边界说明。
> **目标读者**：Lead、S3-2 实现者、审计者。
> **关联文档**：[`README.md`](README.md)、[`roster.json`](roster.json)、[`session-rebuild-plan.md`](session-rebuild-plan.md)、[`../README.md`](../README.md)。

> **状态**：生效中（冻结于 2026-11-18，HEAD `026c001b5545e86175b6237904aaf2c32fe32750`）。冻结后源文件继续更新会造成哈希漂移，属预期。

## 1. 已迁移（冻结快照）

| 资产 | 内容 | 证据 |
|---|---|---|
| 团队 roster | 6 人：lead / dev-implementer / dev-reviewer / docs-curator / design-lead / visual-designer；role/domain/writeScopes/status=migrating | `roster.json`，manifest.sourceTeam.count=6 |
| 成员记忆卡摘要 | 5 张 active（design-lead 86 行、dev-implementer 87 行、dev-reviewer 72 行、docs-curator 58 行、visual-designer 58 行）+ 2 张 archive（visual-designer.archive 82 行、dev-implementer.archive 15 行）；只冻结路径/行数/sha256 | `memory-summary.json` |
| 仓库任务板快照 | B0-1 本地任务板 6 行、1 个任务（T-0001 completed）；只读快照，不重建 DSH 历史 | `task-board.json` |
| 派发日志计数摘要 | 96 行；phase：spawn 5 / done 31 / message 60；actor：lead 33、visual-designer 18、dev-implementer 15、design-lead 12、dev-reviewer 10、docs-curator 8（首尾时间戳以 dispatch-summary.json 为准） | `dispatch-summary.json` |

## 2. 明确未迁移 / 延后（事实，不假装）

1. **DSH Agent Teams 的 task board 全量历史**：插件宿主内部状态，没有文件化导出；仓库里的 `.chorus/tasks/board.jsonl` 只是 B0-1 本地任务板，**不是** DSH 任务板历史。
2. **active sessions 与对话原文**：由 DSH 运行时持有；仓库内只有 `team/trajectory/*.jsonl` 的事件元数据（约 36 个文件），未复制进冻结包。
3. **工具权限 / 审批流 / sandbox 策略**：DSH 宿主配置，不在仓库文件内，无法随团队冻结迁移；S3-2 需要重新申请/确认。
4. **记忆注入语义**：只冻结记忆卡文本与哈希；下次会话如何注入、预算、去重仍由 DSH 运行时决定。
5. **任务/轨迹全量归档**：`team/trajectory/` 保留原位置，未复制进本冻结点，仅 roster/memory 引用。
6. **Lead 没有独立记忆卡**：Lead 上下文本地由 task board / dispatch log / todo 承担（事实，不是缺陷；原成员记忆卡集中即无 lead.md）。

## 3. 复核方式

```powershell
node scripts/export-dsh-transition.mjs --check   # 退出码 0 = 冻结包与当前源一致；1 = 有漂移（列出字段）
node scripts/export-dsh-transition.mjs --force   # 需要新冻结点时重新生成（手写文档不覆盖）
```

- 哈希为 sha256 小写十六进制；行数按非空行统计；
- 检查范围：roster sha、memoryCards 全量、taskBoard sha/行数、dispatchLog sha/行数、sourceTeam ids。

## 4. S3-2 需要什么（摘要）

- 用 DSH SDK 重建 6 个角色 session（roster.json 为输入），逐张读取记忆卡（memory-summary.json 的路径）；
- 命令路由：`.chorus/commands.jsonl` 的 pending 命令由 Lead 消费派发；Chorus UI 只记录不执行；
- 迁移完成后再把 `.chorus/workspace.json` 的 `chorus-dev` taskTeam 从 `migrating` 切到 `active`（Lead 裁决）；
- 详见 [`session-rebuild-plan.md`](session-rebuild-plan.md)。

## 5. 风险与边界

- 冻结包只覆盖**文件化可导出**的团队资产；DSH 宿主内部状态必须由 S3-2 的 SDK 方案补；
- 记忆卡可能含过期结论（记忆不是客观事实），注入时须带「先验证再采信」；
- 本包不含密钥、token 或完整聊天记录；任何权限/审批信息需要 S3-2 单独确认。
