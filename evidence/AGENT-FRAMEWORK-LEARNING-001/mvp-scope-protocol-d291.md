# D-291：Definition/State 澄清与 Protocol/Channel 入 MVP

## 用户追问与 Lead 解释

### Q1 Definition 的含义

用户问：

```text
definition 是啥意思，就是可以编辑工作流怎么流但是不能定义状态吗？
如果架构 agent 发现可以改一下设计，需要用到新的状态呢？
还是说你的意思是不可以修改这种状态机框架？
最底层的生命壳不需要改了吗？我的设计是完备的？
```

Lead 解释：

```text
WorkflowDefinition 可以定义：
  工作流状态
  转换
  守卫
  异常
  权限
  验收

不可手改的是：
  TurnState 实例
  WorkflowRunState 实例
  运行中的 QueueItem 状态

Harness 五状态内核：
  MVP 程序固定，不开放给 agent 日常编辑；
  不表示永远完备；
  如果架构 agent 发现需要新状态，走 ADR + 代码升级，不走 editagent。
```

### Q2 MVP 可编辑范围

```text
用户接受：
  MVP 不开放 Harness Contract / Turn scheduling rules 编辑；
  开放 WorkflowDefinition / PersonalFrameworkDefinition。
```

### Q3 Protocol/Channel 进入 MVP

用户原话：

```text
MVP 得做到协议那一层，不然都没法通信在 chorus 根本没法自迭代开发。
```

Lead 裁决：

```text
Protocol/Channel 进入 MVP。
MVP 只做 message 通信。
control 通信仍 BLOCKED。
RoleSpec / TeamDefinition 仍可后续 ADR，但 ProtocolDefinition / Channel 不能再推迟。
```

## v0.6 规格必须修订

```text
1. 明确“状态定义可编辑 vs 运行态不可编辑”的边界
2. Harness Contract 固定但不宣称完备，升级路径为 ADR + 代码
3. Protocol/Channel 作为 MVP 必做层
4. Protocol MVP 只 message；control BLOCKED
5. 把 Channel/CommunicationEvent/Architecture Edge 串起来
6. 若 v0.4 把 Protocol/Channel 放后续，显式 supersede/改为当前事实
```
