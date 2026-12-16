# 需求：Covenant Design View / CDV — 人-agent 交流底座

> 文件状态：临时需求草稿，供用户转发给 Covenant / Chorus 开发团队。
> 产品定位：长期交流底座，不是临时工具，不是 MVP，不是可选增强。
> 目标读者：Covenant 开发团队 / Chorus 开发团队 / Lead / 执行 owner。
> 说明：本工具不是 Chorus 产品内嵌功能，也不是 Covenant 新版本；它是基于 Covenant 能力建设的独立开发期交流底座。

## 1. 定位

建设一个人-agent 交流底座：

```text
Covenant Design View / CDV
```

目的：

```text
1. 用户不读源码也能完整看清底层实现；
2. 用户能按“生命壳往上”逐层审阅设计；
3. 用户设计意图与当前实现必须可并列对照；
4. 用户能在视图上直接批注；
5. 批注必须进入 Chorus 开发闭环，变成任务、决策或证据请求；
6. agent 必须基于源码、测试、ADR、evidence 持续维护实现投影。
```

这是交流底座，不容忍过渡式、演示式、部分能力缺失的实现。

## 2. 与现有 Covenant 的关系

现有 Covenant：

```text
agent 写架构，人批注。
```

CDV 必须补足反向能力：

```text
人写设计意图，agent 提供实现事实并持续对齐。
```

关系：

```text
Covenant：agent-authored architecture alignment
CDV：human-authored design intent + source-bound implementation projection
```

CDV 基于 Covenant 能力建设，不修改 Covenant 内核，不替换 Covenant。

## 3. 核心用户

```text
主用户：用户 / 项目负责人
辅助用户：Lead / 架构 agent / 开发 agent / 评审 agent
```

用户职责：

```text
写设计意图
看视图
批注
拍板
```

agent 职责：

```text
从源码 / 测试 / ADR / evidence 生成事实投影
回应批注
更新实现对齐状态
给出证据
```

## 4. 强制原则

### P1：人是设计意图作者

```text
设计视图的第一作者是人，不是 agent。
```

用户写的设计稿、HTML、文字说明，是 design intent 的输入。

agent 不得擅自改用户设计语义，只能：

```text
补充实现事实
指出差异
请求确认
```

### P2：实现事实必须源绑定

每个可见节点、边、状态、事件都必须能追问到：

```text
source_refs
test_refs
evidence_refs
decision_refs
```

没有证据的内容必须标为：

```text
inferred / unknown / planned
```

不得标为 implemented。

### P3：设计意图与实现事实必须分离

视图必须同时显示：

```text
Design Intent：人写的目标设计
Implementation Projection：源码 / 测试中的当前事实
```

对比结果必须是：

```text
aligned
drifted
unimplemented
planned
conflict
unknown
```

### P4：批注必须进入开发闭环

用户 comment 是 Typed Annotation Event：

```text
annotation.created
annotation.resolved
annotation.rejected
annotation.superseded
```

必须能转换为：

```text
Chorus task
decision request
evidence request
```

### P5：不是 Chorus 产品功能

CDV 是开发期交流底座：

```text
不嵌入 Chorus runtime
不改 Chorus renderer
不作为产品 UI 发布
不进入 L6 用户点检
```

## 5. 视图结构

CDV 必须按“生命壳往上”组织：

```text
L0       Harness Runtime / 生命壳
L0.5     Event / Queue Taxonomy
L1       Personal Framework
L2       Protocol / Channel
L3       Team
L4       Attention / Decision / Projection
```

### L0 生命壳视图

必须显示：

```text
PENDING / REQUEST / WAIT / CALL / PROCESS
CI / TCRR / ERR 队列
Scheduler
State Probe
Watcher
Model / ToolsRouter / Context / Frontend / Observability 外边界
```

点击状态必须显示：

```text
进入条件
退出条件
允许事件
禁止事件
测试证据
```

### L0.5 事件/队列视图

必须显示：

```text
Event envelope
TaskItem
ApplyRequestItem
CommunicationItem
category / stream / scope / type / source
```

必须明确区分：

```text
Event = 事实
Queue item = 待处理对象
```

### L1 个人框架视图

必须显示：

```text
Identity
Tools
Required Context
WorkflowDefinition / WorkflowRun
MemoryCard
```

必须明确区分：

```text
WorkflowDefinition 可编辑
WorkflowRunState 不可直接编辑
```

### L2 Protocol / Channel

必须显示：

```text
ProtocolDefinition
Channel
CommunicationEvent
Architecture Edge
```

L2 只注册 message。

```text
control 必须被拒绝并显示为 BLOCKED。
control 不得出现为可选协议类型。
```

### L3 Team

必须显示：

```text
Member
RoleSpec
Task
Protocol
Channel
Communication edge
```

一个 agent 成员 = 一个节点。

边 = agent 间通信。

通信边必须支持：

```text
permanent
ephemeral
until-closed
```

通信关闭后边必须按真实状态消失。

不得设置人工保留窗口。

### L4 Attention / Decision

必须显示：

```text
Notice
DecisionRequest
Comment
CommentBatchEvent
ownerAgentId
UNROUTED_ATTENTION
```

必须明确区分：

```text
产品内 DecisionRequest
运行时 chorus/decision/v1
```

## 6. 每个节点必须显示的字段

点击任意节点，固定显示以下 17 字段：

1. 名称 / ID
2. 一句话定义
3. 它不是什么
4. 所属层
5. 输入
6. 输出
7. 状态集合
8. 合法转换
9. 设计意图
10. 当前实现
11. 对齐状态
12. source_refs
13. test_refs
14. evidence_refs
15. decision_refs
16. 未决问题
17. 批注入口

## 7. 批注能力

必须支持三种批注：

1. 节点批注；
2. 边批注；
3. 文本选区批注。

文本选区批注字段：

```json
{
  "anchor": {
    "start": 12,
    "end": 25,
    "quote": "..."
  }
}
```

每个批注必须带：

```text
annotation_id
target_kind
target_id
author
created_at
body_text
status
ownerAgentId
event_ref
```

缺失 owner 时必须：

```text
UNROUTED_ATTENTION
不得猜 owner
```

## 8. 批注到 Chorus 闭环

CDV 必须提供桥接命令或接口：

```text
annotation → chorus task
annotation → decision request
annotation → evidence request
```

必须满足：

1. 批注可生成任务候选；
2. 任务候选不得自动执行；
3. 用户确认或执行 owner 批准后任务才进入执行链；
4. 任务完成后必须回写 annotation.resolved；
5. 所有状态变化必须 append-only；
6. 批注、任务、证据之间必须双向可追溯。

## 9. 输入输出

### 输入

```text
源码
测试
ADR
todo/decisions.md
evidence/
用户手写设计稿
用户 HTML 草图
批注
```

用户 HTML 草图：

```text
作为 design intent 附件保留；
可执行脚本不作为事实；
只抽取 / 链接节点与语义。
```

### 输出

```text
静态 HTML 设计视图
Claim Ledger
Annotation JSONL
Alignment Report
Task candidates
Evidence index
```

## 10. 准确性契约

CDV 必须输出独立的准确性信息：

```text
claim coverage
evidence coverage
source-bound count
unresolved count
conflict count
planned count
unknown count
```

不得给一个模糊的“系统理解度”。

若 claim 无源码锚点：

```text
不得标 observed
```

若设计意图与实现冲突：

```text
必须显示 conflict
不得自动合并
```

## 11. 范围：全部必做

以下能力全部必做，不分层交付，不设可选：

1. Claim Ledger schema；
2. L0-L4 视图生成；
3. 节点卡片；
4. 边卡片；
5. 设计意图 / 实现事实并列；
6. aligned / drifted / unimplemented / planned / conflict / unknown 状态；
7. 节点 / 边 / 文本选区批注；
8. Annotation JSONL；
9. annotation → task candidate 桥接；
10. annotation → decision request 桥接；
11. annotation → evidence request 桥接；
12. 静态 HTML 输出；
13. verifier：检查 claim 是否有 source/test/evidence；
14. stale / conflict / unknown 标记；
15. supersede 链；
16. control BLOCKED 硬约束；
17. 所有 observed claim 必须有源码锚点。

## 12. 禁止项

```text
不得写成 MVP
不得写成可选增强
不得写成“以后再做”
不得嵌入 Chorus runtime
不得改 Chorus renderer
不得做教学系统
不得做考试系统
不得做自动架构设计
不得做源码 IDE
不得替代测试
不得替代 L5/L6
不得实现产品功能
不得把 planned 显示为 implemented
不得把 inferred 显示为 observed
不得隐藏 unknown / conflict
```

## 13. 验收标准

AC1：用户打开 CDV 后，不读源码能逐层看到 L0-L4 结构。

AC2：点击任意节点显示固定 17 字段。

AC3：observed claim 必须绑定 source_refs。

AC4：planned 不得显示为 implemented。

AC5：设计意图与实现事实必须并列显示。

AC6：conflict 必须可见且不可自动合并。

AC7：control 在 L2 显示为 BLOCKED。

AC8：Team 图一个 member 一个节点，边表示通信，临时边按真实状态消失。

AC9：用户可对节点 / 边 / 文本选区批注。

AC10：批注可生成 Chorus task candidate，但不自动执行。

AC11：annotation.resolved 必须回写并带 evidence。

AC12：verifier 能拒绝无证据 claim。

AC13：stale / conflict / unknown 必须在视图中可见。

AC14：supersede 链必须可追溯。

AC15：Annotation JSONL 与 task / decision / evidence 双向可追溯。

## 14. 交付物

独立工具目录：

```text
tools/cdv/
  README.md
  schema.md
  claims.jsonl
  annotations.jsonl
  views/
    L0-harness.html
    L0.5-event-queue.html
    L1-personal-framework.html
    L2-protocol-channel.html
    L3-team.html
    L4-attention-decision.html
  verifier/
  bridge/
  evidence/
```

不得进入 Chorus 产品 runtime。

## 15. 给开发团队的一句话

```text
请基于当前 Covenant 的“agent 写架构、人批注”能力，建设面向人的 Covenant Design View。
它不是 Chorus 产品功能，不是 Covenant 新版本，也不是 MVP 或可选增强。
它是长期交流底座：以人的设计意图为骨架，以源码 / 测试 / evidence 为事实投影，
让用户在生命壳往上逐层查看设计是否正确、实现是否对齐，
并把用户批注闭环成 Chorus 任务、决策或证据请求。
```
