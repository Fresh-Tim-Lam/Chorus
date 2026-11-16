# .chorus/traces/ — 痕迹（stigmergy 介质）

> **用途**：M3 痕迹机制的共享介质。协调信息落在仓库文件里，不靠点对点转述；一条一主题、追加不改写。
> **目标读者**：痕迹管理员、Lead、所有写入痕迹的成员。
> **关联文档**：[`trace-entry.schema.json`](trace-entry.schema.json)（条目 schema）、[`../../AGENTS.md`](../../AGENTS.md) §7.5、[`../metrics.yaml`](../metrics.yaml) 的 G12–G14。

## 文件

- `YYYY-MM.jsonl`：按月一个文件，一行一个 trace entry（JSON），追加式；
- [`trace-entry.schema.json`](trace-entry.schema.json)：条目 schema，字段与枚举以其为准；
- 当前为空：M3 状态 `off`，尚未产生痕迹。

## 纪律

1. 一条一主题；必须署名（`author`）、给 `scope` 与（可选）`evidence`；无证据的高置信 `observation` 无效；
2. 追加不改写；纠错用新条目 + `supersedes`，旧条目保留；
3. `visibility` 取值 `public` / `team` / `lead`；`lead` 级需在 `meta.reason` 说明理由；
4. 默认 TTL 30 天；`constraint` 不衰减，只能被新 `constraint` 取代；
5. 注入按 score 排序，单任务 ≤ 8 条且 ≤ 4096 字节，并记录被注入条目 id；
6. 不得写入密钥、个人信息或原始长日志。
