# team/ — 开发团队运行痕迹

> **用途**：**开发团队**运行期的两类落盘产物：派发日志（append-only）与成员记忆卡；跨会话交接的事实来源之一。**不是** Chorus 运行时里任务团队的运行记录（那在 run 目录里）。
> **目标读者**：Lead、所有开发团队成员、需要审计派发的维护者。
> **关联文档**：[`../AGENTS.md`](../AGENTS.md) §3（派发记录契约）、§6（记忆机制）、[`../docs/conventions/lexicon.md`](../docs/conventions/lexicon.md)（术语）。

## 文件与目录

| 路径 | 内容 | 写纪律 |
|---|---|---|
| [`dispatch-log.jsonl`](dispatch-log.jsonl) | spawn / message / retire / done / lead-spawn / lead-verdict 流水 | 只追加，不改写 |
| [`memory/`](memory/README.md) | 每个成员一张有界记忆卡 `<member>.md` | 任务完成 / 退役时追加；注入带「先验证再采信」 |
| [`roles/`](roles/README.md) | 开发团队各角色专属规范与接入包；`roles/manifest.json` 是机器目录 | 角色 owner 维护；AGENTS 不替代角色规范 |
| [`../scripts/role-onboarding.mjs`](../scripts/role-onboarding.mjs) | 派发前生成角色接入包（共同契约 + 角色规范 + 当前任务 + 记忆卡提示） | Lead 派发前执行，禁止只发 AGENTS |
| [`mission-contract.md`](mission-contract.md) | Chorus 运行时任务团队契约草稿；不适用开发团队 | 用户拍板前不作为 active 授权 |

## 纪律

1. 派发日志字段：`ts` / `actor` / `phase` / `target` / `desc` 必填；spawn 带 `task` + `mode`，done 带 `evidence` + `verdict`；
2. 宿主插件写入可能缺字段，Lead 必须追加 `lead-spawn` / `lead-verdict` 行；
3. 记忆卡不是客观事实；不得写入密钥与个人敏感信息；
4. **已有成员**：`docs-curator`（DSH 过渡文档辅助，domain=docs，写域 `docs/working/`）；task-1 已完成并记录在 `dispatch-log.jsonl`；其余为计划成员。日志中的 spawn/done 行是事实来源。
