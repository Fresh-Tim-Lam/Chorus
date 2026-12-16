# Covenant 新需求：CDV 人-agent 交流底座

> 临时需求草稿，供转发。
> 本需求基于 Covenant Kit 0.4.0 现有产品能力，不写愿景式需求。
> 本需求所有条目均为交付范围。

> **v1.1 修订（2026-12-07，Covenant 0.5.0 B1 落地时回写）**
> 与 Chorus 正式任务 schema `chorus/task-record/v1`（`src/tasks/task-store.ts`）核对后，`chorus/annotation-task/v1` 字段按 Chorus 为准适配：
> - `task_candidate.acceptance`：Chorus 为**字符串**（非数组）→ bridge 输出 `acceptance` 字符串（多条以 `\n` 连接），另保留 `acceptance_items: string[]` 原数组。
> - `ownerAgentId` → **`ownerId`**（Chorus 字段名）；为空时 `routing=UNROUTED_ATTENTION` 且省略 `ownerId`。
> - `writeScopes` 输出空数组（Chorus 创建任务时补）；不输出任务 `id`（Chorus 自生成）。
> - 已落地（B1）：`covenant align`、`covenant bridge chorus`、`annotation.type=conflict`、`annotation.target.region.quote`、`check --strict` 附 alignment。

## 1. 已核实的 Covenant 现状

Covenant Kit 0.4.0 已经是：

```text
.cvn.yaml 语义契约 + 确定性 CLI + 自包含 HTML viewer。
```

### 1.1 内核已有字段

`kernel.schema.json` 已支持：

```text
document: covenant / id / profile / meta / imports / elements / relations / frames / views / annotations / links / constraints
element:  id / kind / name / summary / tech / props / constraints / links / impl_status / evidence / parent / ports / x-*
relation: id / kind / from / to / summary / props / constraints / routing / impl_status / evidence / waypoints / x-*
annotation: id / target / type / severity / title / body / status / author / created / updated / links / ai_hint / thread / resolution
```

已有实现状态：

```text
implemented / partial / planned / not_connected / unknown
```

已有 evidence：

```text
{ kind: doc|code, path, lines? }
```

已有 link kinds：

```text
code / adr / issue / doc / url / metric
```

已有批注目标：

```text
element / relation / view / region / document
relation.segment
```

已有 x-* 扩展位。

### 1.2 已有 CLI 命令

当前 kit 的 CLI 命令集合：

```text
check / render / build / bundle / apply / apply-bundle / patch-check / diff / index / adr / edit / doctor / serve / ai
```

### 1.3 已有 viewer 能力

Covenant viewer 已具备：

```text
打开自包含 HTML
多视图切换与搜索
缩放 / 平移 / 适应窗口
节点 / 边 inspector
多窗口 hover / click / pin
结构复制
批注列表 / 新增 / 本地暂存
编辑态 export / writeback（serve --edit）
impl_status 视觉区分
evidence 列表展示
```

### 1.4 既有边界

Covenant 的定位是：

```text
语义 ≠ 画面
剖面锁定 kind
校验优先于渲染
批注一等公民
AI 只能提交可校验补丁
确定性渲染
x-* 扩展
```

## 2. 本次新增需求

在现有 Covenant 上新增：

```text
CDV：人-agent 交流底座
```

它使用 `.cvn.yaml` 作为唯一语义源，使用 viewer 作为投影，使用 CLI 做校验与桥接。

CDV 解决一件事：

```text
把人写的设计意图与源码 / 测试 / evidence 形成的实现投影并列显示。
```

## 3. 数据表达

### 3.1 设计意图

使用既有字段表达：

```text
meta.purpose          文档级设计意图
meta.non_goals        文档级边界
element.summary       节点职责
relation.summary      关系职责
element.props         节点设计属性
relation.props        关系设计属性
element.constraints   节点不变量
relation.constraints  关系不变量
annotation(author:human)  人的批注与 ai_hint
links.kind=doc        指向用户设计稿 / ADR / 说明文档
```

新增一种 annotation type：

```text
conflict
```

用于表达：

```text
同一对象上人的设计意图与实现投影冲突。
```

### 3.2 实现投影

使用既有字段表达：

```text
impl_status           implemented / partial / planned / not_connected / unknown
evidence[]            code/doc 证据路径与行号
links.kind=code       代码锚点
L5 code check         代码锚点可解析检查
```

### 3.3 对齐结果

新增 CLI 计算结果：

```text
alignment:
  aligned        设计与实现一致
  drifted        有 open conflict / defect / decision 批注
  planned        impl_status=planned
  not_connected  impl_status=not_connected
  unknown        impl_status=unknown 或缺少实现证据
```

alignment 不写回 `.cvn.yaml`，由 `covenant align` 计算并在 viewer 中投影。

## 4. 新增 profile pack

在 Covenant 中注册以下剖面。剖面只扩展词表与关系矩阵，不改内核。

### 4.1 `life-shell@1`

```text
element kinds:
  state / event / queue / scheduler / probe / watcher / adapter

relation kinds:
  transitions / emits / consumes / calls / guards
```

用于表达 L0 生命壳。

### 4.2 `agent-framework@1`

```text
element kinds:
  identity / tool / context / workflow / run / memory

relation kinds:
  binds / requires / defines / runs / seeds
```

用于表达 L1 个人框架。

### 4.3 `protocol-channel@1`

```text
element kinds:
  protocol / channel / message / edge

relation kinds:
  registers / injects / routes / closes
```

channel 必填 props：

```text
transport: text
duration: permanent | ephemeral | until-closed
```

关闭时写入：

```text
closeReason
```

### 4.4 `team-org@1`

```text
element kinds:
  member / role / task / channel / protocol

relation kinds:
  communicates / owns / binds / assigns
```

### 4.5 `attention@1`

```text
element kinds:
  attention / notice / decision / comment / batch

relation kinds:
  contains / comments / routes / resolves
```

### 4.6 层级表达

L0–L4 使用既有 `frames.kind=swimlane` 表达。

每一层一个 `view`。

## 5. Viewer 新能力

### 5.1 层级切换

viewer 顶部增加层级切换：

```text
L0 Harness Runtime
L0.5 Event / Queue
L1 Personal Framework
L2 Protocol / Channel
L3 Team
L4 Attention / Decision
```

每个层级对应一个 `.cvn.yaml` view。

### 5.2 Inspector 双区

inspector 增加两区：

```text
Design Intent
Implementation Projection
```

Design Intent 显示：

```text
summary
props
constraints
human annotations
links.kind=doc
```

Implementation Projection 显示：

```text
impl_status
evidence[]
links.kind=code
L5 check 结果
alignment
```

### 5.3 Alignment 徽章

节点和边显示 alignment 徽章：

```text
aligned
drifted
planned
not_connected
unknown
```

### 5.4 批注增强

扩展 `annotation.target`：

```text
region.quote
```

用于保存文本选区内容。

批注列表按以下字段过滤：

```text
status
severity
type
alignment
```

### 5.5 临时通信边

`protocol-channel@1` 的边按 `duration` 显示：

```text
solid        permanent
dashed       ephemeral
dotted       until-closed
```

带有 `closeReason` 的关闭边从当前视图消失，保留在历史视图。

## 6. CLI 新能力

### 6.1 `covenant align <dir> --json`

输出：

```json
{
  "schema": "covenant/alignment/v1",
  "project": "...",
  "counts": {
    "aligned": 0,
    "drifted": 0,
    "planned": 0,
    "not_connected": 0,
    "unknown": 0
  },
  "items": [
    {
      "id": "e.xxx",
      "alignment": "drifted",
      "reasons": ["open annotation a.xxx", "missing code link"],
      "intent_refs": [],
      "implementation_refs": []
    }
  ]
}
```

`covenant check --strict` 将 alignment 结果纳入输出。

### 6.2 `covenant bridge chorus <dir> --out <file>`

输出 JSONL：

```json
{
  "schema": "chorus/annotation-task/v1",
  "annotation_id": "a.xxx",
  "target": { "kind": "element", "id": "e.xxx" },
  "title": "...",
  "body": "...",
  "ai_hint": "...",
  "ownerAgentId": "",
  "routing": "UNROUTED_ATTENTION",
  "task_candidate": {
    "title": "...",
    "acceptance": ["..."]
  }
}
```

`ownerAgentId` 来自 `annotation.links` 或显式字段；没有值时输出 `UNROUTED_ATTENTION`。

### 6.3 `covenant build`

build 结果 HTML 内嵌：

```text
alignment 数据
profile pack 版本
project root 相对路径
```

viewer 离线打开后可直接显示 alignment。

## 7. 工作流

```text
1. 用户写设计稿（Markdown / HTML / 文本）
2. 用户或 agent 将设计意图写入 .cvn.yaml 既有字段
3. agent 将源码 / 测试 / evidence 写入 impl_status / evidence / links.kind=code
4. covenant check 校验结构与代码锚点
5. covenant align 计算对齐状态
6. covenant build 生成 viewer
7. 用户在 viewer 上批注
8. covenant bridge chorus 将批注转成 Chorus 任务候选
9. 任务完成后回写 annotation.status=resolved 与 resolution.ref
```

## 8. 交付判定

```text
D1  covenant check <dir> --strict 通过
D2  covenant align <dir> --json 输出 covenant/alignment/v1
D3  covenant build <dir> -o out.html 生成的 viewer 含层级切换
D4  inspector 含 Design Intent 与 Implementation Projection 两区
D5  viewer 显示 alignment 徽章
D6  annotation.type 支持 conflict
D7  annotation.target.region 支持 quote
D8  protocol-channel@1 支持 duration 与 closeReason
D9  covenant bridge chorus 输出 chorus/annotation-task/v1 JSONL
D10 所有六层视图可用
D11 当前 CLI 命令集合保持可运行
D12 测试包含 golden viewer、CLI 输出、annotation bridge、alignment 计算
```

## 9. 范围

本需求全部交付。

```text
profile pack
viewer 双区 inspector
alignment 徽章
层级切换
conflict annotation
region.quote
protocol-channel duration / closeReason
covenant align
covenant bridge chorus
```

## 10. 交付物

```text
schema/kernel.schema.json
schema/profile pack
docs/format-spec.md
docs/cdv-guide.md
bin/covenant.mjs
viewer/covenant.html
tests/
examples/
```

## 11. 一句话

```text
在 Covenant 现有 .cvn.yaml、剖面、批注、viewer、CLI 的基础上，
增加“人的设计意图”与“源码实现投影”的并列表达、对齐计算、分层视图和 Chorus 批注桥接。
```
