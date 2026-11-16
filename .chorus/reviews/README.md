# .chorus/reviews/ — 评审 verdict 落盘

> **用途**：M4 共识与互评开启后，评审员 verdict 与检查单的落盘目录；也是评审审计抽样的数据源。
> **目标读者**：评审协调员、评审员、Lead。
> **关联文档**：[`../../docs/conventions/review-protocol.md`](../../docs/conventions/review-protocol.md)（评审协议）、[`../../AGENTS.md`](../../AGENTS.md) §7.6、[`../metrics.yaml`](../metrics.yaml) 的 G09/G10/G20/G21。

## 文件

- `REV-<task-id>-<reviewer>.md`：一个评审员的 verdict（YAML front matter 或 fenced yaml 块，格式见评审协议 §5）；
- 当前为空：M4 状态 `off`，尚未启用评审。

## 纪律

1. 评审是先写后揭：verdict 落盘后不得改写，只能追加补充说明；
2. payload 必须去作者署名与身份线索；
3. 同一评审员 / 同一 agent 只计 1 票；
4. 审计抽样 10% 人工复审，结果只用于流程改进，不用于个人排名。
