# D-295–D-298：治理与通知/comment 澄清

## 用户回答原文（来自本轮选项）

```text
Q1 Lead 指谁：
  不论是chorus运行时还是当前开发

Q2 架构团队 leader：
  team-architect上下文允许的话，他单独做lead，他自己看情况招募人，
  不允许的话，现在就得招人，他做lead，
  另外我要提醒就是chorus里面agent name 需要可以热更改

Q3 Lead 权限：
  开发契约不变（推荐）

Q4 comment 事件化：
  MVP 暂时只在通知和拍板开发comment，
  一个通知/拍板内的comment整合、注册成一个事件分发给对应owner(暂时这么设计）

Q5 通知/拍板：
  同一个父类对象的不同子类，只是界面有各自的设计，是复用的
```

## Lead 指出的冲突与限制

```text
冲突：
  Q1 = Lead 只做沟通适用于运行时和当前开发；
  Q3 = 开发契约不变，Lead 仍派发/门禁/收口。
  二者不能同时成立。

宿主限制：
  Agent Teams 的 spawn_teammate 只有 Team Lead 能调用。
  成员不能自行招募。
  “架构 leader 自己看情况招募人”目前需要改为：
    架构 leader 提出需求 → 当前 Team Lead 代 spawn；
    或修改宿主/契约后才允许成员自行招募。
```

## 已记录的裁决/方向

```text
D-295：Lead 职责冲突待裁决。
D-296：架构 leader 方向 = team-architect；招募权限待裁决。
D-297：通知/拍板是同一父类对象不同子类；comment 聚合注册成一个事件，分发给 owner；MVP 仅通知/拍板。
D-298：agent name 需热更改；name 语义待定义。
```

## 不由 Lead 自行决定的事

```text
不改 AGENTS.md
不改角色表
不招募新成员
不写产品代码
不把冲突选项中的一种偷偷当默认
```
