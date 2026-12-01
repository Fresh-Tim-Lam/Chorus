# D-299 / D-300：治理裁决

## 用户裁决

```text
Lead：
  不论 Chorus 运行时还是当前开发，Lead 只做人-agent 沟通。

执行 owner：
  另设（具体是谁仍需确认）。

架构 leader：
  team-architect 为架构 leader。
  当前阶段 team-architect 提需求，当前宿主 Team Lead 代 spawn（宿主限制）。
  Chorus 产品 MVP 目标：agent 可以自由招募，不必经过 Lead。

agent name：
  display name 可热改；
  稳定 agentId 不变；
  历史按 agentId 追溯。
```

## 当前宿主限制

```text
Agent Teams 当前只允许 Team Lead 调 spawn_teammate。
因此“当前 Lead 代 spawn”是宿主限制下的过渡执行，
不代表 Lead 重新获得派发/审批/收口职责。
```

## 待确认

```text
执行 owner 是谁？
  - 派发
  - 门禁
  - 任务收口
  - 审计落盘

这些职责从 Lead 移出后，必须指定明确 owner 并同步改 AGENTS.md / 任务流程。
```

## 不改的事

```text
本轮不改 AGENTS.md
不改角色表
不写产品代码
不实际转移 host 权限
```
