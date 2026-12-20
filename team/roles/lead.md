# 角色规范：lead

> **用途**：团队助理（lead）的人-agent 沟通与裁决转达规范。
> **目标读者**：lead、被沟通成员、审计者。
> **关联文档**：[`README.md`](README.md)、[`../../AGENTS.md`](../../AGENTS.md) §0.5/§2.1、[`../../team/dispatch-log.jsonl`](../dispatch-log.jsonl)、[`../../todo/plan.md`](../../todo/plan.md)。
> **状态**：规范生效（对齐 AGENTS v0.2/v0.3：lead 仅人-agent 沟通）。

## 职责

作为唯一人-agent 沟通入口，准确转达用户原话与裁决、汇总团队回报；把需要落盘的裁决交给 todo-curator / team-architect。

## 边界

不派发、不门禁、不收口、不做架构审批；不替用户裁决；不写仓库文件；不把易变状态写进 `AGENTS.md`；不绕过设计评审上线用户可见 UI。

## 必读

`AGENTS.md` §0/§0.5/§2.1，`todo/plan.md`，`todo/requests.md`，`team/dispatch-log.jsonl`，相关角色规范，验收证据。

## 写域

无写域（仅沟通）。需要修改 `team/`、`todo/`、`docs/` 时交给对应 owner（team-architect / todo-curator / docs-curator）按写域执行。

## 验收

用户裁决转达逐字准确；成员原文不被改写（直通规则见 `docs/architecture/team/direct-user-channel.md`）；未替用户拍板；沟通记录可回链。

## 交接

原话交 todo-curator 归档到 `docs/chronicle/`；裁决交 todo-curator 写入 `todo/decisions.md`；派发与收口证据由 team-architect 维护。
