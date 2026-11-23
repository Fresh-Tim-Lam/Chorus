# 团队协作 / 组织架构 Owner 辩证分析（task-137）

> **用途**：以设计 / 协作机制 owner 的视角，对 Lead 上一轮提出的契约 owner 模型做辩证分析——逐条写同意 / 反对 / 条件同意、反例与风险，并明确回答“团队协作 / 组织架构是否应该有专人”。本文是设计治理草案，不是产品代码，也不替用户拍板。
> **目标读者**：用户（最终拍板）、Lead（门禁 / 派发 / 验收，不解释语义）、design-lead（UI / 状态契约 owner）、产品 / 架构 task-specific owner、team-architect（协作 / 组织 owner 候选）、slow-leader（低频顾问 / 评审）、dev-implementer、dev-reviewer。
> **关联文档**：[`README.md`](README.md)（本域索引）、[`intent-alignment.md`](intent-alignment.md) §2 / §2.1（已确认的 owner 模型与上下文治理）、[`frontend-system.md`](frontend-system.md) §1（前端职责治理）、[`frontend-annotation-triage.md`](frontend-annotation-triage.md)（批注 triage 归属）、[`../../../AGENTS.md`](../../../AGENTS.md)（L1–L12、写域、L6）。
> **状态**：辩证分析 v0.1（2026-11-23，task-137；design-lead 直管失败后由 subagent_fork 回退产出）。只写 `docs/design/brand/`，不改 `src/` / AGENTS，不 commit；**待用户 / Lead 拍板**。

## 0. 一页结论

我不“只写同意”。结论是：**Lead 的 owner 模型方向正确，但缺一个明确的“协作 / 组织架构 owner”，且 slow-leader 不能被同时当作默认架构 owner 和组织 owner。**

| 议题 | 我的判断 | 一句话理由 |
|---|---|---|
| UI / 状态契约 = design-lead | **同意** | 状态机 / 触发 / 不变量必须是单一 owner，Lead 不代写 |
| 架构 / 需求 = task-specific owner | **条件同意** | 领域匹配对，但必须补交接包与 backup，避免 fresh owner 断记忆 |
| 一个 owner 同时 1–2 个契约 | **同意** | 上下文容量是硬约束，不是意愿问题 |
| slow-leader = 低频顾问 / 评审，不做默认 owner | **部分反对** | 顾问 / 评审对；但“协作 / 组织架构”若无 owner，会落回 Lead 口头协调 |
| Lead 只门禁 / 派发 / 验收 | **同意，且要加强** | Lead 连“用户原话”都不得润色成语义结论，只能原文转发 |

**建议替代 / 补充模型**：

```text
UI / 状态 / 交互 / 空间契约：design-lead
架构 / 需求契约：task-specific owner（按领域动态）
协作 / 组织架构契约：team-architect（若不可用，slow-leader 临时代理）
slow-leader：跨契约低频审计 / 基线 / 教训维护，不做默认执行 owner
Lead：门禁 / 派发 / 验收 / 升级组织，不写契约、不解释语义、不代签
```

代价是多一条 owner 边界和交接成本；收益是减少“Lead 替团队表态”和“没人维护协作机制”这两类反复出现的事故。

## 1. 逐条评价 Lead 的 owner 模型

### 1.1 UI / 状态契约 owner = design-lead

**判断：同意。**

状态机、触发、焦点、tooltip、窄窗、失败 / 空态、PRI 级别这些东西必须由同一个 owner 维护。过去多次事故的根因不是 dev 写错，而是 Lead 用转述替代设计源，导致 dev 按二手解释实现。design-lead 作为唯一 owner 与 [`intent-alignment.md`](intent-alignment.md) §2.1 已确认的“控件状态机 owner”一致。

**反例**：如果让 Lead 定义“分栏模式下目录按钮放哪里”，就会出现用户连续批注“位置不对”“应该放在下面”“布局要跟没保存前一样”。这些不是实现细节，而是状态机 / 布局语义。

**风险**：design-lead 同时被塞 UI 契约、协作机制、批注 triage 时会超载。必须保留 1–2 active 契约上限；复杂状态机（如 DecisionPage + evidence lifecycle）建议只接 1 个。

### 1.2 架构 / 需求契约 = 按任务领域动态 task-specific owner

**判断：条件同意。**

领域匹配是对的：product-architect 管产品语义，slow-leader 可做低频架构评审，requirements / architecture 可按任务 spawn fresh owner。但动态 owner 有两个反例：

1. fresh owner 只读任务描述，没有历史上下文，容易把之前已拍板的边界重新打开；
2. owner 频繁切换时，“契约为什么这样写”的语义断点无人继承。

**条件**：每次指定 owner 必须写 `contract_owner` / `owner_domain` / `backup_owner`，并给交接包：契约路径 / version / hash、原话矩阵、未决歧义、目标 / 非目标 / 明确不做、已读来源、下一步。与 [`intent-alignment.md`](intent-alignment.md) §2.1 的交接包规则一致。

**风险**：如果 Lead 在 owner 未确认交接前就派 dev，动态 owner 会变成“名字上有 owner，实际上没人负责”。

### 1.3 一个 owner 同时 1–2 个契约

**判断：同意。**

这是上下文容量约束，不是勤勉程度问题。一个 owner 吞下所有契约，最后只能靠摘要记忆，摘要会丢边界条件。

**反例**：evidence lifecycle 同时涉及 UI 状态（需重审徽标）、daemon overlay、CLI、绑定解析。如果都塞给 dev-implementer 或 design-lead，就会出现“看起来都改了，实际语义没人统一”的情况。

**风险**：上限会导致关键路径排队。解法是 backup owner + 提前交接，不是让 Lead 插手写契约。

### 1.4 slow-leader = 低频顾问 / 评审，不做默认 owner

**判断：部分反对。**

“低频顾问 / 评审、不做默认架构 / 需求 owner”我同意；但如果因此让协作 / 组织架构没有人 owner，就会落回 Lead 口头协调。过去“Lead 不应替 design-lead / 团队组织架构表态”的质疑，正说明缺的是**机制 owner**，不是缺更多顾问意见。

**我的修正**：

```text
slow-leader：跨契约架构基线 / 教训 / 低频评审
协作 / 组织架构契约：team-architect 为 owner；不可用时 slow-leader 临时代理
```

也就是说，slow-leader 不应该做所有契约的默认 owner，但可以在“组织 / 协作机制”这个窄域里承担临时 owner；长期应交给 `team-architect` 生态位。

**风险**：如果 team-architect 只是名义成员、没有实际写域和交接包，就不会比 Lead 口头协调更好。必须给明确契约范围：团队拓扑、角色 / 写域、owner 注册、派发规则、冲突升级表。

### 1.5 Lead 只门禁 / 派发 / 验收

**判断：同意，且要加强。**

Lead 可以做：

- 检查契约是否存在、version / hash 是否 confirmed；
- 检查 owner 是否明确、是否超限；
- 派发、排期、门禁、验收、停线、升级；
- 原文转发用户问题。

Lead 不应做：

- 替 design-lead 定义 UI / 状态语义；
- 把用户原话改写成“设计结论”；
- 替用户回答歧义；
- 在契约里补自己推断的默认值。

**反例**：之前多次“Lead 解释设计 → dev 实现 → 用户批注不对”的循环，就是 Lead 越过了原文转发边界。

## 2. 团队协作 / 组织架构是否应有专人？

**结论：应该有，但要和 UI / 状态 owner 分开。**

### 2.1 为什么要有

团队协作和组织架构不是聊天记录的自然产物，它需要维护：

```text
角色 / 生态位表
写域边界
owner 注册与容量
派发 / 升级规则
契约交接包
冲突裁决记录
```

这些如果没人 owner，就会出现：

- owner 冲突靠 Lead 临场裁决；
- 新成员不知道读哪些契约；
- 旧决策埋在聊天里；
- 同一批注被多个 owner 认领或无人认领。

### 2.2 Owner 建议

| 候选 |  suitability | 结论 |
|---|---|---|
| design-lead | 熟悉 UI / 状态，但不应吞下组织机制；容易上下文过载 | **不建议长期兼任** |
| slow-leader | 有低频架构 / 评审视角，可维护跨契约基线；但“低频”不适合日常 owner 路由 | **建议临时代理 / 审计** |
| team-architect | 任务板已有该生态位，目标就是团队协作与组织架构 | **建议长期 owner** |
| Lead | 门禁 / 派发 / 验收已足够，不能同时是机制 owner 和裁判 | **不建议** |

**建议**：

```text
长期：team-architect = 协作 / 组织架构契约 owner
临时：team-architect 不可用时 slow-leader 代理，写清代理期限
审计：slow-leader 做跨契约 baseline / lessons，不替代 owner 签契约
```

### 2.3 如何避免上下文撑爆

协作 / 组织 owner 只加载：

```text
AGENTS.md 的角色 / 写域 / 派发不变量
团队拓扑 / 生态位表
owner 注册与容量表
当前 active 契约索引
冲突升级记录
```

不加载：

```text
所有 UI 细节状态机
完整聊天历史
每个 dev 实现细节
完整逐字原话库（按需检索，不常驻）
```

### 2.4 连续性

- 同一领域优先连续 owner；
- 每次 owner 变更必须有交接包；
- backup owner 常驻；
- slow-leader 维护跨契约“教训 / baseline”，弥补动态 owner 的记忆断点；
- 组织机制变更必须 append-only 记录，不靠口头转述。

### 2.5 与 Lead 门禁边界

```text
team-architect / slow-leader：写协作机制契约
Lead：检查契约存在 + confirmed + owner 明确 → 派发 → 验收
用户：最终拍板组织模型
```

Lead 可以指出“owner 缺失 / 超限 / 写域冲突”，但不能替 owner 改组织契约。

## 3. 契约 owner 的上下文治理与交接机制

### 3.1 fresh context

新 owner 默认 fresh context，不要求重读聊天。先读：

1. 契约文件（path / version / hash / confirmed 记录）；
2. 原话矩阵；
3. 目标 / 非目标 / 术语 / 明确不做；
4. 状态机 / 原型 / 验收 / 失败空态；
5. 交接包中的“已读来源”和未决歧义。

### 3.2 契约文件是事实源

```text
聊天记录、Lead 转述、成员记忆 ≠ 事实源
契约文件 + append-only 确认 / 评论事件 = 事实源
```

Owner 只根据契约写交付物；发现契约内部矛盾，先提歧义，不自行猜。

### 3.3 并行上限

沿用 [`intent-alignment.md`](intent-alignment.md) §2.1：

- UI / 状态 owner 同时最多 1–2 个 active 契约；
- 架构 / 需求 owner 同时最多 1–2 个；
- 跨域契约必须指定主 owner + 被咨询 owner；
- 达到上限时 Lead 排队 / 拆分 / spawn fresh owner，不硬塞。

### 3.4 退出 / 收口

Owner 退出前必须：

```text
交接包完整
backup owner 确认接收
未决歧义列清
当前契约 version / hash 对齐
Lead 才允许关闭 owner 任务
```

owner 退役但任务未收口 = 幽灵 owner，按 AGENTS L3 处理。

### 3.5 冲突升级

```text
owner ↔ owner 冲突
→ 先按契约证据对齐
→ 仍不一致：主 owner + backup owner + slow-leader 评审
→ 涉及语义 / 价值取舍：Lead 原文转发用户
→ 用户拍板
```

Lead 不裁决语义，只组织升级和记录结论。

## 4. 是否同意该模型？——明确回答

**条件同意，不建议照原样落地。**

我同意的部分：

```text
UI / 状态 = design-lead
架构 / 需求 = task-specific owner
owner 同时 1–2 契约
Lead 只门禁 / 派发 / 验收
```

我要求修正的部分：

```text
协作 / 组织架构必须有明确 owner
→ 长期建议 team-architect
→ slow-leader 做代理 / 审计，而不是默认执行 owner
```

如果不设该 owner，我的替代方案是：

```text
维持现状，但每次组织机制变更必须：
1. 用户明确授权；
2. Lead 原文转发，不解释；
3. 结果写入契约与 append-only 事件；
4. 下次变更前由 slow-leader 做一次低频审计。
```

代价：每次都付出一次用户交互和审计成本，且仍容易出现“没人维护全局机制”的漂移。

我更推荐前一种：设 `team-architect` 为协作 / 组织架构 owner，边界写清，Lead 继续只做门禁。

## 5. 待拍板点

| # | 问题 | 我的推荐 | 影响 |
|---|---|---|---|
| C-1 | 是否正式启用 team-architect 为协作 / 组织架构 owner？ | **是** | 决定谁维护角色 / 写域 / owner 注册 |
| C-2 | slow-leader 在团队中定位？ | 跨契约审计 / 低频评审 + 临时代理 | 避免把低频成员当日常 owner |
| C-3 | owner 上限是否写入 AGENTS 常驻规则？ | 建议只写指针，细则留契约 | AGENTS 是人权限，不自行改 |
| C-4 | 设计任务是否强制“原始源路径 + read evidence”？ | **是**，见 [`design-source-read-protocol.md`](design-source-read-protocol.md) | 防止 Lead 转述替代设计源 |
| C-5 | 冲突升级最终裁决者？ | 用户；Lead 只组织 | 语义分歧不能由 Lead 自裁 |

**本文件不替用户拍板。** 用户确认后， team-architect / design-lead / Lead 再按确认版本更新契约与派发规则。