# D-301：v0.7 R1–R3 裁决

## 用户裁决

```text
R1 执行 owner：
  team-architect 兼任。
  负责派发、门禁、收口、审计。
  Lead 只做人-agent 沟通。

R2 架构 leader 通知落点：
  Chorus 通知/拍板模块。

R3 comment 路由：
  ownerAgentId 必填；
  缺失标 UNROUTED_ATTENTION；
  拖拽锚点使用 start / end / quote。
```

## 结论

```text
产品规格层面无阻塞，可进入设计/实现拆分。
control 通信仍 BLOCKED。
meta channel 仍只 message / 文本。
```

## AGENTS.md 边界

```text
AGENTS.md 是人的写域。
Lead 不自行改角色契约。
需要用户确认变更文本后，再由用户写入或明确授权。
```

## 下一个规格版本

```text
T-0096：v0.8 把 R1–R3 写入规格，并将“执行 owner = team-architect”作为当前开发契约事实，
        同时保留“AGENTS.md 未改”的边界说明。
```
