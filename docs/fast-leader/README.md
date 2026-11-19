# docs/fast-leader/ — 快 leader 指针记忆（warm cache）

> **状态**：提议（2026-11-19，slow-leader 起草；**待 Lead 批准后启用**，P0 人工维护）。目录内容当前为骨架，未经 Lead 确认不得作为事实源。
> **用途**：给快 leader（Lead）一个**索引级缓存**：记住“某个主题的权威源在哪里、最近状态标签、最后核验时间、何时该复核”，以便上下文被压缩/遗忘时**一次读取定位权威源**，而不是每次从零搜全部档案，也不是凭印象回答。
> **目标读者**：Lead（写者/主要使用者）、slow-leader（月度审计）、其他成员（只读；不要引用本目录当事实）。
> **关联**：[`../design/0020-layered-memory-and-slow-leader-guidance.md`](../design/0020-layered-memory-and-slow-leader-guidance.md)（四层兜底与慢 leader 指引协议，本目录的设计依据）、[`pointer-index.md`](pointer-index.md)（指针索引）、[`../architecture/overview.md`](../architecture/overview.md)（L3 事实摘要）、[`../chronicle/README.md`](../chronicle/README.md)（原话唯一源）、[`../requirements/context-recovery.md`](../requirements/context-recovery.md)（遗忘回答协议）、[`../../todo/decisions.md`](../../todo/decisions.md)、[`../../team/module-owners.md`](../../team/module-owners.md)。

## 职责

1. 维护**指针索引**（[`pointer-index.md`](pointer-index.md)）：主题 → 权威源路径/检索入口 → 状态标签 → 最后核验时间 → TTL；
2. 在上下文遗忘/切换时作为**第一查询层**（L2）：命中则直接去权威源取证；未命中再走慢 leader 指引（L3）或直接检索（L4）；
3. 记录**不确定/缺口标记**（已知未归档事项、待确认问题、owner），防止“查不到就假装知道”；
4. 把“缓存 miss → 慢 leader 指引 → 找到源”的结果写回索引（一次学习，下次命中）。

## 边界

- **不是事实源**：本目录只存**指针与元数据**；事实以被指向的权威源为准（chronicle/decisions/task board/代码/overview）；
- **不存内容**：不复制用户原话、不复制完整设计/决策/评审正文、不复制代码/命令输出；
- **不写密钥/个人信息/绝对本机路径**；
- **不替代** overview（L3 事实摘要）、chronicle（L4 原文）、decisions（L4 决策）、任务板（L4 状态）、代码（L4 实现）；
- **不新增 agent/服务/向量检索**；本目录是 Lead 的文件，不是运行时系统（P2 才考虑接入 Chorus）；
- 其他成员不写本目录；发现指针过期/错误，报告 Lead（或写进任务/评审）。

## 依赖

| 输入 | 用途 | 权限 |
|---|---|---|
| `docs/design/0020-*.md` | 四层兜底/字段/TTL/指引协议 | 只读 |
| `docs/architecture/overview.md` | L3 事实摘要（状态标签/最后核验的交叉来源） | 只读 |
| `docs/chronicle/`、`todo/decisions.md`、`todo/plan.md`、任务板 | L4 权威源（被指向对象） | 只读 |
| `.chorus/workspace.json`、`team/module-owners.md` | 人名/写域权威源（只存指针，不复制成员表） | 只读 |
| `docs/requirements/context-recovery.md` | 遗忘时如何查/答（与本目录配合） | 只读 |

**输出消费者**：Lead（查询/更新）；slow-leader（月度审计）；后续 Chorus 启动注入（P2）。

## 设计取舍

1. **为什么是索引级而不是内容级**：内容级缓存必然与源漂移（双源），而索引级只保存“去哪找”，冲突时以源为准；这回答了“记忆库是否冗余”——**索引冗余必要，内容双源禁止**。
2. **为什么 ≤20 条/≤8 KiB**：只收高频、高价值、易忘的主题；不追求全覆盖（覆盖靠 L4 检索）。膨胀就把低频项移回 L3/检索。
3. **为什么每条带 `last_verified_at` + TTL**：没有核验时间的指针等于记忆；TTL 触发复核，过期标 `stale` 而不是删除。
4. **为什么只存“状态标签”不存结论**：标签（未开始/在做/已完成/待裁决）用于快速路由；完整结论去源读，避免摘要漂移。
5. **为什么不用语义检索/向量库**：当前条目 ≤20、消息量小，文件 + 关键词足够；引入服务需要另立 ADR 与维护成本。
6. **为什么 Lead 写、slow-leader 审计**：写者必须是使用者和事实责任人；外部审计防止“越写越像第二事实源”。

## 约束（必须执行）

1. **条目字段**（见 0020 §3.2）：`topic / pointer / source_type / status_label / last_verified_at / ttl_days / verified_by / next_review / notes(≤1 行)`；
2. **TTL**：状态/人/任务类 30 天；模块地图 90 天；约定类 180 天；过期标 `stale`，复核后更新；
3. **容量**：≤20 条、≤1 页（约 8 KiB）；超出先合并低频项；
4. **更新触发**：新决策/设计文档、阶段里程碑、成员/写域变化、任务状态重大变化、用户纠正、月度审计、缓存 miss 后找到新源；
5. **冲突处理**：指针/标签与源冲突 → 改索引并记录变更，不改源；重大漂移同步到 overview §已知漂移；
6. **审计**：slow-leader 每月抽样 ≥5 条核对（指针可打开、未复制内容、时间未过期）；结果写本 README 变更记录/任务板；
7. **安全**：不含 key/个人信息/本机绝对路径；引用一律 workspace 相对路径；
8. **启用条件**：Lead 在决策记录/任务板确认本目录可用后，才作为 L2 正式使用（此前仅骨架）。

## 索引

| 文件 | 内容 | 状态 |
|---|---|---|
| [`pointer-index.md`](pointer-index.md) | 主题→权威源指针 + 状态标签 + 最后核验 + TTL | 骨架（待 Lead 确认） |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-19 | 初始化目录与五段语料、字段/TTL/容量/审计规则（slow-leader，task-51，待 Lead 批准）。 |
