# D-290：State 是否可编辑与专业术语

## 用户问题

```text
Q1：接受 TurnState / WorkflowRunState。

Q2：啥意思，你的意思是：
    turnstate 层不可以编辑，workflow 可以编辑？

Q3：生命躯壳 / 框架封装用于我这边解释，
    并且我想要知道你们内部或者专业的术语。
```

## Lead 先给出的准确解释

```text
不是：
  TurnState 不可编辑，WorkflowState 可编辑。

准确说法：
  TurnState / WorkflowRunState 都是运行态状态，只观察、不直接编辑。
  可编辑的是“定义层”对象：
    Harness Contract / Turn 调度规则（多为程序固定，MVP 不一定开放）
    WorkflowDefinition
    PersonalFrameworkDefinition
    RoleSpec
    ProtocolDefinition（MVP 只做 message）
    Channel 设定
  不可编辑的是“运行态实例”：
    TurnState
    WorkflowRunState
    Session
    QueueItem 当前状态
```

## 为什么 State 不直接编辑

```text
State 是某个运行实例当前所处阶段。
直接编辑 state = 跳过转换守卫、绕过审计、破坏回放。
正确做法：
  编辑定义 → apply → 新 generation / 新 run / 新 channel；
  或通过显式命令触发合法状态转换。
```

## 用户隐喻与专业术语映射

```text
生命躯壳：
  专业内部：Harness Runtime / Turn Loop / Event Queue / Scheduler / Probe / Watcher
  简名：harness runtime 或 runtime shell

框架封装：
  专业内部：PersonalFrameworkDefinition / RoleSpec / Agent Profile / WorkflowDefinition
  简名：personal framework

智能表现：
  专业内部：model behavior / trace / evidence / projection
  不是 schema 对象

通信：
  专业内部：ProtocolDefinition / Channel / CommunicationEvent

团队：
  专业内部：TeamDefinition / Member / Role / Task / Channel

UI：
  专业内部：Projection / View / Inspector
```

## 下游任务

```text
T-0091：产出正式术语表 + 可编辑性矩阵，给用户用于解释和后续 ADR。
```
