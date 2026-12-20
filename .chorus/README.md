# .chorus/ — 指标、开关、事件、痕迹、评审

> **用途**：Chorus 涌现层（L1）的唯一事实源目录：指标与机制开关、事件日志、痕迹、评审记录。所有机制状态与指标口径只从这里读，不在别处复制。
> **目标读者**：Lead、指标官、痕迹管理员、评审协调员、拓扑官、所有执行成员。
> **关联文档**：[`../AGENTS.md`](../AGENTS.md) §7（涌现层规则）、[`../docs/experiments/experiment-log.md`](../docs/experiments/experiment-log.md)（实验预注册）、[`../docs/conventions/review-protocol.md`](../docs/conventions/review-protocol.md)（评审协议）。

## 内容

| 路径 | 内容 | 写纪律 |
|---|---|---|
| [`metrics.yaml`](metrics.yaml) | 指标字典 + 基线 + 机制开关 + 策略表（唯一事实源） | 改口径需 team-architect 批且 `metrics_version` +1（当前由 team-architect 代管） |
| [`runtime.json`](runtime.json) | N1 资源预算与实验档位（reasoning effort / 输出上限 / 并发 / 预算） | 改档位必须同步实验协议与预注册 |
| [`metrics/README.md`](metrics/README.md) | 事件日志格式说明；[`metrics/events.jsonl`](metrics/events.jsonl) 为一手事件流 | append-only，不改写 |
| [`tasks/README.md`](tasks/README.md) | B0-1 持久任务板：`tasks/board.jsonl` 快照日志、CLI 路径与字段 | append-only 快照；跨进程重建 |
| [`workspace.json`](workspace.json) | 常驻工作区 seed：工作区元数据 + chorus-dev 12 人 developmentTeam + taskTeams | 由 team-architect 同轮同步（与 `AGENTS.md` §2.1、`team/roles/manifest.json`、`team/module-owners.md` 一致），不存密钥 |
| [`commands.jsonl`](commands.jsonl) | 用户命令 append-only 日志（S2；待 S3 调度执行） | append-only；首次 POST 自动创建 |
| [`traces/README.md`](traces/README.md) | 痕迹纪律；`traces/YYYY-MM.jsonl`；[`traces/trace-entry.schema.json`](traces/trace-entry.schema.json) | append-only，纠错用 `supersedes` |
| [`reviews/README.md`](reviews/README.md) | 评审 verdict 落盘目录（M4 开启后使用） | 一份 verdict 一个文件，不覆盖 |

## 纪律

1. 机制状态只允许 `off → measure → shadow → active → frozen`（及回退）；kill switch 一律 `mechanisms.<id>.state: off`；
2. 只有 `stable` 指标可做门禁；`experimental` 只能观测；`unsupported` 只能人工抽样；
3. 事件 / 痕迹 / 评审记录都不改写；纠错走新条目；
4. 基线未采集前，`metrics.yaml` 的 `baseline` 保持 `null`，不得填估计值；
5. 角色与写域现行口径见 [`../AGENTS.md`](../AGENTS.md) §2.1；本目录仅 `workspace.json` 与 `metrics.yaml` 归 team-architect 代管，`.chorus/reviews/` 归 dev-reviewer，其余运行数据按 owner/任务授权维护。
