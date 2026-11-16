# src/traces/ — 痕迹存取（骨架）

> **用途**：M3 痕迹的写入、检索、TTL/衰减、注入预算与命中记录。
> **目标读者**：痕迹管理员、Lead、所有写痕迹的成员。
> **状态**：骨架，未实现。规则见 [`../../AGENTS.md`](../../AGENTS.md) §7.5。

## 职责

- 按 schema（`.chorus/traces/trace-entry.schema.json`）校验并追加条目到 `YYYY-MM.jsonl`；
- 检索：按 scope / tag / priority / 时间过滤，按 score 排序；
- 注入：单任务 ≤ 8 条、≤ 4096 字节，记录被注入条目 id（供 G12/G14）；
- TTL：默认 30 天；`constraint` 不衰减，只能被新 `constraint` 取代；
- 纠错：新条目 + `supersedes`，旧条目保留。

## 边界

- 不做评审或验收决策；
- 不把记忆卡当痕迹（记忆卡在 `team/memory/`）；
- 不自动改写旧条目（append-only）；
- 不注入无证据的高置信结论。

## 依赖

- 上游：任务/团队事件（生成痕迹）；
- 下游：`src/team/`（注入到任务上下文）、`src/metrics/`（G12–G14）。

## 设计取舍

- 文件型 JSONL：可 diff、可回滚、对 Agent 友好；
- 检索先用简单过滤，P2 再评估是否接 XERJ；
- 注入预算保守：宁可少注入，避免上下文污染。

## 约束

- 一条一主题、必须署名、给 scope；
- 不写密钥、个人信息或原始长日志；
- 痕迹质量由评审抽检，不用条数冲 G13。
