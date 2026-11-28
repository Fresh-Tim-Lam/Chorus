# T-0068：团队插件契约 v9 声明

> **用户授权**：用户提供精确 `team/plugin-contract.json` 内容并要求写 v9；明确不要写 10，因为 v10 未发布。

## 已读文档

```text
D:\deepseek-harness\docs\guides\team-plugin-migration.md
  v9 (line 61)
  v8 (line 74)
  v7 (line 82)
  v6 (line 90)
  v5 (line 99)
  v4 (line 108)
  v3 (line 115)
  v2 (line 121)
```

26 项 `reviewedChanges` 与插件 `missingChanges` 一一对应。

## 写入文件

```text
team/plugin-contract.json
```

内容：

```json
{
  "schema": "team-plugin-contract/v1",
  "contractVersion": 9,
  "reviewedChanges": [
    "protocol-registry",
    "member-group-membership",
    "peer-message-governance",
    "peer-budget-visibility",
    "member-limit-removed",
    "group-quota-primary",
    "optional-active-cap",
    "member-group-scope",
    "group-scoped-seminar-preflight",
    "group-quota-visibility",
    "group-disband",
    "cross-domain-borrow-approval",
    "work-kind-seminar-obligation",
    "task-decline-and-domain-fit",
    "borrow-return-notes",
    "member-model-roster-sync",
    "spawn-resume-session",
    "pro-model-forbidden-by-default",
    "plan-ref-required",
    "retire-fail-closed",
    "retire-lead-ruling-required",
    "same-name-generation-resolution",
    "new-tools-team-preflight-team-trajectory",
    "memory-card-attribution-and-scope",
    "completed-task-owner-correction",
    "per-task-trajectory-storage"
  ]
}
```

## 复验

调用 `team_contract` 后返回：

```text
declaration.contractVersion = 9
declaration.reviewedChanges = 26 项
未返回 notice
未返回 missingChanges
```

按插件返回形状解读：契约已被接受，不再有 missing/ahead 声明债务。没有把“未返回 notice”误写成“notice.status=ok 字面量”。

## 边界

```text
这是声明/审阅确认，不是修复运行时唤醒失败。
不创建 team/protocols.json；缺失保持 v8 registry 行为。
不写 contractVersion 10；v10 未发布。
```
