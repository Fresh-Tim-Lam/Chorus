# chorus-dev 2026-11-24 迁移 roster

> **用途**：记录用户 D-182 决定的 12 人迁移范围；不覆盖 D28 六人冻结档。
> **目标读者**：Lead、chorus-dev 运行时、评审员。
> **关联文档**：[`../../../../todo/decisions.md`](../../../../todo/decisions.md) D-182、[`roster.json`](roster.json)、[`../../../migration/dsh-transition-2026-11-18/roster.json`](../dsh-transition-2026-11-18/roster.json)。
> **状态**：migration-approved；未切 active。

## 职责

- 定义当前 chorus-dev 要迁移的 12 名成员；
- 作为 onboarding、记忆矩阵与角色规范补齐的范围源。

## 边界

不表示 active，不表示已迁移，不新增用户可见 UI。

## 依赖

`list_agents` 当前 runtime、用户 D-182、12 张记忆卡。

## 设计取舍

保留 D28 六人冻结档作为历史证据；新增 12 人 roster 表达用户最新决定。

## 约束

append-only；改动范围必须带新决策；不得把历史六人档改写成十二人。
