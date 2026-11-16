# team/ — 团队运行痕迹

> **用途**：团队运行期的两类落盘产物：派发日志（append-only）与成员记忆卡；跨会话交接的事实来源之一。
> **目标读者**：Lead、所有成员、需要审计派发的维护者。
> **关联文档**：[`../AGENTS.md`](../AGENTS.md) §3（派发记录契约）、§6（记忆机制）、[`../.chorus/metrics/README.md`](../.chorus/metrics/README.md)（事件日志）。

## 文件与目录

| 路径 | 内容 | 写纪律 |
|---|---|---|
| [`dispatch-log.jsonl`](dispatch-log.jsonl) | spawn / message / retire / done / lead-spawn / lead-verdict 流水 | 只追加，不改写 |
| [`memory/`](memory/README.md) | 每个成员一张有界记忆卡 `<member>.md` | 任务完成 / 退役时追加；注入带「先验证再采信」 |

## 纪律

1. 派发日志字段：`ts` / `actor` / `phase` / `target` / `desc` 必填；spawn 带 `task` + `mode`，done 带 `evidence` + `verdict`；
2. 宿主插件写入可能缺字段，Lead 必须追加 `lead-spawn` / `lead-verdict` 行；
3. 记忆卡不是客观事实；不得写入密钥与个人敏感信息；
4. 当前尚无成员：日志为空文件，表示「没有派发」，不是「派发全部成功」。
