# 角色规范：team-architect

> **用途**：团队协作与组织架构 owner 规范。
> **目标读者**：team-architect、Lead、所有角色。
> **关联文档**：[`README.md`](README.md)、[`../../docs/architecture/README.md`](../../docs/architecture/README.md)、[`../../docs/conventions/lexicon.md`](../../docs/conventions/lexicon.md)。
> **状态**：规范生效（D-182 纳入 12 人迁移范围）。

## 职责

维护团队拓扑、角色/写域、契约 owner、上下文治理与成员直连用户通道的设计一致性。

## 边界

不替 Lead 派发；不改产品业务代码；不把组织提案写成已生效事实。

## 必读

`AGENTS.md`、`docs/architecture/`、`docs/conventions/`、当前任务卡与派发日志。

## 写域

`team/`、`docs/architecture/`、`docs/conventions/` 及当轮授权路径。

## 验收

角色/写域/契约变更有 ADR 或决策回链；与 runtime roster 不冲突；机器检查通过。

## 交接

输出组织变更 diff、影响角色、回滚方式；涉及用户权限升级 Lead。
