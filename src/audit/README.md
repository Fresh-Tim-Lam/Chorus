# src/audit/ — P0-9 漂移审计库

> **用途**：把 AGENTS.md §0.5 / §5 的派发与漂移不变量实现为机器可读检查；本目录只提供纯函数，不读文件、不执行命令、不写任何运行数据。
> **目标读者**：Lead、审计脚本作者、评审员、后续维护者。
> **关联文档**：[`../../../AGENTS.md`](../../../AGENTS.md) §0.5 / §5、[`../../scripts/audit-drift.mjs`](../../scripts/audit-drift.mjs)（仓库采集脚本）、[`../../todo/decisions.md`](../../todo/decisions.md) D-146。
> **状态**：D-146 实现（2026-11-23）。A1/A2/A3/A6/A7/A8 已实现；A4/A5 明确 skipped，不伪装通过。`src/cli` 不在本片写域，CLI 接入待后续任务。

## 职责

- [`drift.ts`](drift.ts)：`auditDrift(input)` 与 `parseJsonl(text,label)`；输入可注入，输出 `{schema, findings, summary}`。
- findings 形态：`{id, rule, status, details, evidence}`；status 为 `pass | fail | skipped | error`。
- A1：spawn 行必须有 `mode`；A2：spawn 行必须有 `task`；A3：done 行必须有 `evidence` 与 `verdict`。
- A6：触及 `src/` 或 `contracts/` 的提交必须在 subject/body 含 `Decision:`；A7：任务板 owner 必须能在派发日志身份中出现；A8：版本源与 package.json 一致。

## 边界

- 本库不判断规则是否“应该存在”，只判断给定事实是否违反已登记规则；
- A4 tag 远端一致与 A5 plan freshness 未实现，输出 skipped，不计 pass；
- 坏 JSONL 由 `parseJsonl` 抛错，调用方必须 fail closed；
- evidence 只引用路径/行标识，不复制正文，不记录密钥。

## 数据流

```text
仓库文件 / git log
→ scripts/audit-drift.mjs 采集并解析
→ auditDrift(input)
→ JSON findings + summary
→ Lead / 评审 / 后续 CLI
```

脚本 `--selftest` 注入假违规并断言每条已实现规则都有判别力；缺判别力则非零退出。

## 约束

- 文件 ≤300 行；不引入依赖；不写 `team/dispatch-log.jsonl`、正式 evidence 或真实 decisions；
- 不通过“没有输入”伪造 pass：缺输入时相关规则 skipped 或 error；
- 测试必须覆盖正常输入、每个违规注入、坏 JSON fail closed、skipped 状态。
