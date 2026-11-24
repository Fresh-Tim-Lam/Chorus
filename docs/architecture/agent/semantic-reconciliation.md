# 语义对账协议（Lead 理解偏差兜底）

> **用途**：防止“用户原话 → Lead 理解 → 团队执行”过程中发生语义漂移；解决用户不主动检查就没人发现理解错的问题。
> **目标读者**：用户、Lead、owner、dev-implementer、dev-reviewer。
> **关联文档**：[`README.md`](README.md)、[`../../../AGENTS.md`](../../../AGENTS.md) §0.5 L7/L10、[`design/brand/design-source-read-protocol.md`](../../design/brand/design-source-read-protocol.md)、[`design/brand/team-collaboration-owner-analysis.md`](../../design/brand/team-collaboration-owner-analysis.md)、[`conventions/review-protocol.md`](../../conventions/review-protocol.md)。
> **状态**：协议初版（2026-11-24）；待接入任务板字段与自动门禁。

## 0. 一页结论

用户原话是事实源；Lead 的理解是**假设**，不是事实。

对歧义、高影响、跨模块、不可逆或用户反复纠正的要求，必须先做：

```text
原话 → 理解 → 备选理解 → 确认主体 → 执行 → 回链
```

不能由 Lead 单独解释后直接派发。

## 1. 职责

- 保留用户原话逐字记录；
- 明写 Lead 的理解与不确定处；
- 列出至少一个备选理解；
- 指定确认人（用户 / owner / 双人复核）；
- 执行后把结果回链到原话与决策。

## 2. 触发条件

满足任一条件必须走本协议：

```text
用户要求跨多个模块
用户用了泛指词（所有 / 整个程序 / 规范 / 以后）
用户连续纠正同一类问题 ≥2 次
Lead 发现自己在替别人解释需求
存在不可逆或高成本返工
表述可产生两种合理实现
```

不满足时可正常执行，但仍要保留原话指针。

## 3. 流程

### S1 原话锁定

```text
写入 todo/requests.md 或 dev-annotations.jsonl
保留 selector / 时间 / 原文 / 来源
不改写、不润色
```

### S2 理解声明

Lead 必须用三段式写：

```text
我认为用户说的是：...
我据此不做什么：...
我不确定的是：...
```

### S3 备选理解

至少给一个替代：

```text
另一种理解可能是：...
若按另一种理解，产物差异是：...
```

### S4 确认主体

按风险选择：

```text
低风险：owner 读源后确认
中风险：owner + dev-reviewer 双读
高风险 / 泛指 / 不可逆：用户明确确认
```

不能用“Lead 觉得应该是”替代确认。

### S5 执行与回链

```text
任务描述引用原话 id
决策记录引用原话 id 与确认结果
验收证据引用原话 id 与最终产物路径
```

## 4. Chorus 已有积木与缺口

已有：

```text
Pre-Read Gate：源字节权威，tokens 仅 P1
设计源阅读协议：设计任务必须给原始源，owner 必须写 read evidence
Decision Board：拍板落盘，可追溯
dev annotations：用户批注原文留痕
辩证评审 / team-architect owner 分析：第二意见
Acceptance Decision Loop：结果回链到用户审批
```

缺口：

```text
用户原话 → Lead 理解 这一步没有结构化门禁
Lead 误解后，若用户不主动检查，团队没有自动发现机制
批注/SDB/语义偏差没有统一分类与升级规则
```

本协议补齐该缺口。

## 5. 不靠记忆的三层兜底

| 层 | 机制 | 防什么 |
|---|---|---|
| 规范层 | 本协议 + 源阅读协议 + owner 模型 | Lead 单人解释 |
| 机器层 | SDB 台账 + NAV1/NAV2 + 任务字段（待接） | 同类行为散写、绕过入口 |
| 人员层 | dev-reviewer 第二意见 / owner 直读源 / 用户批注回灌 | 理解偏差与规范漂移 |

结论：

```text
不能靠底层开发记忆约束；
必须有 owner、台账、机器检查和第二意见。
```

## 6. 约束

- 用户说“所有 / 整个程序 / 规范”时，Lead 不得缩小解释；
- 不确定就写不确定，不得猜成既定事实；
- 用户纠正后，先判断是否语义偏差，再决定是否新增机器门禁；
- 同类语义偏差 ≥2 次，必须升级为协议检查项。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-24 | 初版：定义语义对账流程、已有积木与缺口、三层兜底。 |
