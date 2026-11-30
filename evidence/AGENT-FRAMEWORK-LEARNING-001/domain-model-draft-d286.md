# D-286：用户自迭代 MVP 领域模型草案

## 用户原话

```text
我想我应该能够把mvp的设计想出来了，
我的理解大概是这样，
首先有tools、
事件/任务（在agent的队列里面排队等待处理）、
agent自身”角色规范“、
构成agent后，
agent再通过通信协议注册的通信管道组织成为team架构，
通信对于agent来说是事件，
通信有不同类型，
通信协议规定了agent怎样建立、进行、结束通信，
封装好的程序，
也有对应的协议文档进行说明。
```

## Lead 初步解读（非最终）

```text
领域对象候选：
  Tool             能力砖块
  Event / Task     agent 队列中的工作项/事实
  RoleSpec         agent 自身定义或角色规范
  Agent            由定义、tools、上下文、workflow FSM 构成
  Protocol         规定通信建立/进行/结束
  Channel          由协议注册出的通信管道
  Team             由 agent + channel 构成的组织结构

关键语义：
  通信对 agent 是事件；
  通信有类型；
  协议有程序实现和文档说明；
  team 架构是通信管道注册后的结果，不是手动画的图。
```

## 待知识 agent 校验

```text
1. 与 v0.4 规格的 tools / editagent / apply queue / Workflow FSM / architecture graph 是否一致
2. RoleSpec 与个人框架五类单元是否同一层
3. Event/Task 与 WorkflowRun、任务队列、apply queue 的关系
4. Protocol/Channel/Event 与 message/control 通信边如何对应
5. 哪些需要正式化为 ADR，哪些仍 BLOCKED（特别 control 语义）
```
