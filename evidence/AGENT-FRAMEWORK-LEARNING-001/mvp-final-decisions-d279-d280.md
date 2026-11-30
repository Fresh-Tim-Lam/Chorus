# D-279 / D-280：MVP 最终拍板与 Q1 歧义

## D-279：Q2–Q5

```text
Q2 非 idle：
  作为事件进入目标 agent 的任务队列，不直接拒绝

Q3 记忆连续性：
  同一身份 + 新 generation
  回滚采用前向回滚

Q4 审批粒度：
  高风险字段需要 approvalRef
  记忆卡暂不强制，可审计但不阻塞

Q5 工具命名：
  editagent
  属于 architecture 组
  替代 D-278 的候选 chorus.framework
```

## D-280：Q1 用户澄清原话

```text
chorus现在的所有agent，
架构不是硬编码显示，
不是一种可选的表示，
而是chorus内按照设计创建好agent之后，
语义上就存在的。
你理解我的意思吗，有歧义要提出。
```

## Lead 当前理解

```text
团队架构不是 UI 里可切换的一种“视图模式”，
而是 Chorus 中创建 agent 后天然存在的语义关系：
  agent 的身份
  role / domain / write scope
  与工具/协议/任务的绑定
  agent 之间的关系
  设计态与运行态的对应

UI 只是把这个已经存在的语义结构投影出来。
```

## 已提出的歧义

```text
1. “当前所有 agent”是否包括：
   a. 活体 roster
   b. inactive 常驻成员
   c. retired / 历史 generation
   d. 运行时临时 task team 的 agent

2. “按照设计创建好 agent”中的“设计”以哪个为权威：
   a. team/roles/manifest.json
   b. team/agent-bindings.json
   c. runtime roster / list_agents
   d. task/team snapshot
   e. 多个共同构成，按 declare/runtime/history 分层

3. 架构节点粒度：
   a. role 模板
   b. member 实例
   c. generation
   d. session/run
```

## 边界

```text
本文件不替用户选择答案。
D-281/后续规格修订必须等用户确认歧义后再落。
```
