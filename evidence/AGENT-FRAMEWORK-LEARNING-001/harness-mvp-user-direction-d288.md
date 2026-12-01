# D-288：从单 agent harness 往上堆设计

## 用户设计与原话

```text
用户设计稿：C:\Users\Lam Tim\Downloads\harness状态机MVP.html
标题：最小 Harness MVP v2 — 状态机与事件调度

用户判断：
  应该从万物起源、单 agent 框架开始往上堆 + 设计。
  这是用户思考一下午的设计。

已收录副本：
  evidence/AGENT-FRAMEWORK-LEARNING-001/harness-state-machine-mvp-user-draft.html
  sha256: 70856AA125ADD83F080A4CF80B0D04339AE9A01A1FE7385D063925892F711F51
```

## 设计稿核心语义

```text
五状态：
  PENDING（待命终态）
  REQUEST（发送相 1）
  WAIT（等待相 2）
  CALL（执行工具）
  PROCESS（处理返回）
  → 回 PENDING

事件队列：
  高优分区：TCRR（工具结果）/ ERR（异常）push 队首
  CI 分区：正文输入，来源不限用户，FIFO 保序

调度：
  节律器驱动“发送下一个事件”
  状态探针可从内核回探队列，任意运行态可打断
  REQUEST 打断重发时丢弃旧 request 记录（幂等）
  watcher bark 超时快通道直回 REQUEST，不产 TCRR

外围：
  Model Server / ToolsRouter / Context Manager / 前端展示 / 观测 trace
  都不在状态机内核内，只被调用
```

## Lead 初步判断

```text
方向正确：
  这是单 agent 的 turn-level harness 内核，
  可以作为“万物起源”的最底层。

必须区分：
  HTML 五状态机 = 一次 turn 的事件/响应循环
  D-284 Workflow FSM = agent 个人框架中“怎么完成一项工作”的业务流程
  两者不是同一个 FSM，不能合并。

与 v0.4 的衔接：
  CI / TCRR / ERR 是 harness-level 事件；
  D-286 的 TaskItem / ApplyRequestItem / CommunicationItem 是 agent-level 队列项；
  两者需要分层，不混流。
```

## 下游任务

```text
T-0089：常驻 agent-framework-mentor 做正式映射与缺口分析。
不实现、不改产品代码。
```
