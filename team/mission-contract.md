# Chorus 运行时任务团队 Mission Contract（active）

> **用途**：约束 **Chorus 运行时任务团队**，不约束造 Chorus 的开发团队；后者仍看 `AGENTS.md` 与 `team/roles/`。
> **目标读者**：Chorus 运行时 Lead、任务团队成员、用户。
> **关联文档**：[`README.md`](README.md)、[`roles/README.md`](roles/README.md)、[`../../AGENTS.md`](../../AGENTS.md)（仅说明不适用运行时团队）、[`../../docs/conventions/lexicon.md`](../../docs/conventions/lexicon.md)。
> **状态**：active（用户 D-183 授权）；`chorus-dev` 12 人迁移范围见 `docs/migration/chorus-dev-2026-11-24/roster.json`；服务商身份与自主接单边界仍未授权。

## 职责

运行时任务团队负责在 Chorus 内执行具体 mission：任务拆解、角色池执行、证据落盘、验收回链、上下文交接。

## 边界

不把开发团队的 `AGENTS.md` 当运行时团队契约；不在没有 mission 上下文时自举；不把“会话能建”写成“团队已 active”。

## 必读

冻结 roster/manifest、当前 mission 卡、任务板、证据根、runtime 配置；每个成员还读自己对应的角色规范或运行时角色说明。

## 写域

运行时 `.chorus/`、mission evidence、被授权的工作区路径；不得改开发团队元规范或用户决策事实源。

## 验收

六角色真实会话、显式/并发任务执行、证据可复核、失败可见、User checkpoint 单独列出；active 前需用户确认。

## 交接

每次任务完成写 evidence 与 handoff packet；成员状态走 runtime session 文件；语义歧义升级用户而不是自行解释。

## 已授权与未授权

```text
已授权：chorus-dev 从 migrating 切 active（D-183）
已授权：12 人迁移范围（D-182）
已授权：运行时代理自主接单（D-184；仍受写域不重叠、证据落盘、用户拍板项不自动处理约束）
已授权：新增用户可见 UI（D-184；仍必须经过 design-lead / visual-designer 评审）
非目标：让服务商识别 chorus-dev 团队；目标是本地 Chorus context 管理 agent 记忆
```

本文件作为 chorus-dev 运行时任务团队的 active 契约；未授权项不得自行启用。
