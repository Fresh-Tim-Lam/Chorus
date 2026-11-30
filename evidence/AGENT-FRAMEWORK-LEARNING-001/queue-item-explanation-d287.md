# D-287：什么是“带类型队列项”，为什么不是所有事件

## 用户问题

```text
你说的 agent 类型队列项是什么意思，为什么？
等等。
```

## 大白话解释

### Event 是什么

```text
Event = 已经发生的事实记录。
它是 append-only 的历史，不可“处理中/完成/失败”。

例：
  另一个 agent 发来了一条消息
  某个任务的 status 从 ready 变成 done
  editagent 的 apply 被批准了

这些都是“已经发生的事”。
```

### Queue item 是什么

```text
Queue item = agent 待处理的工作项。
它有状态：
  queued → ready → processing → done / failed / cancelled

它不是事实本身，而是“接下来要处理什么”。
```

### “带类型”是什么意思

```text
队列项要带 itemKind，说明它是什么种类：
  TaskItem            团队任务，交给 agent 执行
  ApplyRequestItem    editagent 的变更申请，需要 idle + 审批/apply worker
  CommunicationItem   通信消息/控制请求，交给 agent 会话或协议处理器

UI 可以合并显示为“这个 agent 的待办”，
但底层不能混成同一种东西。
```

## 为什么要分开

```text
1. 处理方式不同
   Task 由 agent/workflow 执行；
   Apply 由 apply worker 在 idle 时应用；
   Communication 由协议/会话处理器消费。

2. 权限不同
   Task 不需要 approvalRef；
   高风险 Apply 需要 approvalRef；
   Communication 需要协议授权/通道状态。

3. 状态机不同
   Task 的 done 表示任务完成；
   Apply 的 applied 表示定义变更生效；
   Communication 的 closed 表示通信结束。
   混成一个 Event/状态会让“完成”失去含义。

4. 历史与运行态不同
   Event 是历史事实；
   Queue item 是当前运行态；
   UI/运行态应从事件重建，而不是把队列行当权威历史。
```

## 与用户草案的关系

```text
用户说“通信对 agent 来说是事件”是对的：
  通信发生后产生 CommunicationEvent；
  agent 收件箱里可以放一个 CommunicationItem 指向这个事件。

但“所有队列项都是 Event”不准确：
  Task / Apply / Communication 是不同对象；
  Event 是它们生命周期产生的事实记录。
```

## 当前状态

```text
Q3 正式化顺序：用户同意
Q1：只是要求解释，本文件解释后仍待用户确认
Q2：用户说“等等”，暂缓
正式 ADR 未开始写
```
