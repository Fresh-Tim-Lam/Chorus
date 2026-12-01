# D-292：Harness Contract 所在层与 R1 门禁解释

## 用户问题

```text
Harness Contract是哪一层的，R1门禁是什么，你得给我讲清楚
```

## Harness Contract 是哪一层

```text
Harness Contract = L0 运行时躯壳层（Harness Runtime）的正式契约。

它规定：
  TurnState 五状态：PENDING / REQUEST / WAIT / CALL / PROCESS
  事件队列：CI / TCRR / ERR 分区
  调度：CI FIFO、TCRR/ERR 高优
  节律器：发送下一个事件
  状态探针：probe
  watcher：工具超时快通道
  Adapter：Model / ToolsRouter / Context / Frontend / Observability

它不是：
  L1 PersonalFrameworkDefinition
  L1 WorkflowDefinition
  L2 ProtocolDefinition / Channel
  L3 TeamDefinition
  L4 UI 投影

它是“躯壳”的运行规则。
```

## R1 门禁是什么

```text
R1 有两个不同概念，必须消歧：

1. 验收 L1（AGENTS.md §4）
   = pnpm test
   = 任何代码改动都要跑的单元测试门禁。

2. 风险等级 R1（AGENTS.md §7.6）
   = 低风险改动的独立评审级别，
     最少 1 个独立评审 + 检查单全项。

我此前写“Lead 跑 R1 门禁”不严谨。
更准确应写：
  改 schema / 运行时契约属于风险 R1 或更高；
  Lead 必须亲跑相关验收门禁（至少 typecheck/test/build/check，按改动加 L3/L5）；
  并按风险等级安排独立评审。
```

## Harness Contract 变更流程

```text
架构 agent / architect 提 ADR
  → 说明为什么需要新状态/新队列/新调度规则
  → Lead 跑对应验收门禁
  → 产品/架构 owner 批准
  → 代码升级运行时
  → 不走 editagent，不热改

MVP：Harness Contract 程序固定，不开放编辑。
```

## 对用户的直接回答

```text
Harness Contract 是最底层“生命躯壳”的契约，不是个人框架层。
R1 门禁不是某一句口头审批；我之前的说法需要改成：
  schema/运行时契约变更 → 风险 R1 + Lead 亲跑验收门禁 + 独立评审。
```
