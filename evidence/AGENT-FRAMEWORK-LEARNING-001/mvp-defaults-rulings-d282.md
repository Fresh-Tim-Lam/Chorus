# D-282：v0.3 三个默认值问题裁决

## 用户裁决

```text
Q1 临时通信边：
  按真实状态显示。
  取决于 agent 之间的行为；它们想通信时就会注册出来；
  有通信用户就会看到；通信关闭即按真实状态消失。
  MVP 版本预计还不会出现临时通信，不为它造语义。
  覆盖 v0.3 “关闭边保留 5 分钟”的默认。

Q2 control 通信语义：
  阻塞。
  必须先完成 agent 框架 MVP 设计，用户理解后再决定。
  按规范给 todo agent 维护任务前置项或阻塞项。

Q3 实时：
  事件驱动 + 断线重同步。
  不承诺固定毫秒。
```

## 规范动作

```text
创建 T-0085，交给常驻 todo-curator：
  只写 todo/plan.md、todo/requests.md（如需原话）
  维护“Agent 框架 MVP 设计”为前置任务
  维护“control 通信语义”为被阻塞项
  不改产品代码、不改 decisions（Lead 已写 D-282）
```

## 规格后续

```text
docs/research/agent-framework/editable-mvp-spec.md 后续需 v0.4：
  删除/覆盖 5 分钟人工保留默认
  control 语义标 BLOCKED_BY agent framework MVP design
  实时口径写事件驱动 + seq/gap 重同步
```
