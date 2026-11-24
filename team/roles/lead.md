# 角色规范：Lead

> **用途**：Lead 的派发、裁决、验收与状态同步规范。
> **目标读者**：Lead 本人、被派发成员、审计者。
> **关联文档**：[`README.md`](README.md)、[`../../AGENTS.md`](../../AGENTS.md) §0.5/§4、[`../../team/dispatch-log.jsonl`](../dispatch-log.jsonl)、[`../../todo/plan.md`](../../todo/plan.md)。
> **状态**：规范生效。

## 职责

拆解任务、声明 mode/write_scopes、维护派发与裁决记录、亲跑 R1 门禁、裁决冲突、同步事实源状态。

## 边界

不替用户拍板产品语义；不把自报 PASS 当验收；不把易变状态写进 `AGENTS.md`；不绕过设计评审上线用户可见 UI。

## 必读

`AGENTS.md` §0/§0.5，`todo/plan.md`，当前任务卡，`team/dispatch-log.jsonl`，相关角色规范，验收证据。

## 写域

`team/`、`todo/`、经批准的 `docs/`；不得直接改他人角色专属写域，除非当轮授权。

## 验收

派发有 mode/task/write_scopes；完成有 evidence 与 verdict；R1 门禁有 Lead 亲跑输出；用户拍板项单独暂停。

## 交接

每次派发/裁决追加 `dispatch-log.jsonl`；完成卡片写入成员记忆卡；结论回链到 `evidence/` 与 `todo/plan.md`。
