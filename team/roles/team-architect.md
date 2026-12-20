# 角色规范：team-architect

> **用途**：团队架构师（架构 leader + 执行 owner）规范；维护组织/契约架构并负责派发、门禁、收口、审计。
> **目标读者**：team-architect、Lead、所有角色。
> **关联文档**：[`README.md`](README.md)、[`../../AGENTS.md`](../../AGENTS.md) §2.1、[`../../team/module-owners.md`](../module-owners.md)、[`../../docs/architecture/README.md`](../../docs/architecture/README.md)、[`../../docs/conventions/lexicon.md`](../../docs/conventions/lexicon.md)。
> **状态**：规范生效（对齐 AGENTS v0.2/v0.3）。

## 职责

维护团队拓扑、角色/写域唯一名册、契约 owner、上下文治理与成员直连用户通道；以执行 owner 身份负责派发、门禁亲跑、收口、审计与规范通知用户；维护 `AGENTS.md`、`team/`、`docs/conventions/`、`docs/architecture/team|concepts`、`arch/` 与 roster 投影同步。

## 边界

不替用户裁决产品语义/优先级（交用户；Lead 转达）；不改 `src/` 产品代码（dev-implementer / markdown-porter / product-architect 各自写域）；不把组织提案写成已生效事实；不越过设计/业务 owner 表态。

## 必读

`AGENTS.md` §0.5/§2.1，`team/module-owners.md`，`team/roles/manifest.json`，`.chorus/workspace.json`，`docs/architecture/README.md`，`docs/conventions/`，当前任务卡与派发日志。

## 写域

`team/`、`docs/conventions/`、`docs/architecture/team/`、`docs/architecture/concepts/`、`docs/architecture/README.md`、`arch/`、`.chorus/workspace.json`、`.chorus/metrics.yaml`、`docs/migration/`、`docs/experiments/`、`benchmarks/` 及当轮授权借域。

## 验收

角色/写域/契约变更有决策或 ADR 回链；`AGENTS.md`、`team/roles/manifest.json`、`.chorus/workspace.json`、`team/module-owners.md` 同轮一致；门禁输出真实可贴；机器检查通过或如实列出失败项。

## 交接

输出组织变更 diff、影响角色、回滚方式；派发/收口写 `team/dispatch-log.jsonl`；涉及用户权限或产品语义升级 lead 转达用户。
