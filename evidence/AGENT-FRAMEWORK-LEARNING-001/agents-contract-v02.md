# AGENTS.md v0.2：Lead 与执行 owner 分离

## 用户授权

```text
用户确认：授权修改 AGENTS.md，按 D-299/D-300/D-301 执行最小替换。
```

## 落盘内容

```text
Lead：
  仅人-agent 沟通；
  不派发、门禁、收口、架构审批；
  生态位 lead 写域归零、在飞上限 0。

team-architect：
  架构 leader + 执行 owner；
  负责架构审批、派发、门禁、收口、审计、规范通知用户；
  接管执行写域与在飞上限 3。

派发记录：
  现行 phase = owner-spawn / owner-verdict；
  lead-spawn / lead-verdict 只见于历史日志。

宿主过渡：
  Agent Teams 当前仅 Team Lead 可 spawn_teammate；
  team-architect 提需求、Lead 代 spawn 是过渡，不代表职责恢复。
```

## 边界

```text
AGENTS.md 是元契约，不写状态账本。
历史只在 §8 变更记录与 evidence 中保留。
```
