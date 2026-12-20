# docs/architecture/team/ — 开发团队组织与协作模型（team-architect 工作区）

> **状态**：提议 v0（2026-11-20，待 Lead/用户裁决；不是现行契约）。
> **用途**：回答“谁负责团队拓扑、角色与写域、契约 owner、通信与派发、上下文治理、成员→用户通道”，给出一份可执行、可审计、可回滚的**开发团队组织模型**；不改写 `AGENTS.md`、产品代码、品牌设计文档。
> **目标读者**：用户、Lead、所有常驻成员、后续接任 team-architect 的维护者。
> **关联**：[`../overview.md`](../overview.md)（慢 leader 维护的运行态 overview）、[`../../../AGENTS.md`](../../../AGENTS.md)（团队强制契约，唯一权威）、[`../../../team/module-owners.md`](../../../team/module-owners.md)（片区 owner）、[`../../../todo/plan.md`](../../../todo/plan.md)、[`../../design/0018-fast-slow-leadership-and-requirement-triage.md`](../../design/0018-fast-slow-leadership-and-requirement-triage.md)、[`../../design/0019-human-facing-communication-skill.md`](../../design/0019-human-facing-communication-skill.md)、[`../../design/0021-dialectical-review-and-feedback.md`](../../design/0021-dialectical-review-and-feedback.md)、[`../../../AGENTS.md`](../../../AGENTS.md) §0.5（不变量 L1–L12）。

## 职责

- 维护**团队组织语义**：角色拓扑、职责边界、写域划分、契约 owner 登记、并行/上下文预算、退出与交接、冲突升级、成员→用户通道的当前规则与规划。
- 对每份结论标注**状态**：`现状` / `当前可执行（人工/Lead 执行）` / `Chorus 规划（未实现）`，并给证据路径。
- 在用户/Lead 裁决前只做提议；裁决后把结论同步到本目录，并**交给 Lead** 去改权威文件（`AGENTS.md`、`.chorus/workspace.json`、`team/module-owners.md` 均不在本角色写域）。
- 审计：发现角色错配、写域冲突、roster 三源漂移、上下文撑爆风险、幽灵 owner，登记并上报，不自行“顺手改”。

## 边界

- **不写** `AGENTS.md`、`AGENT.md`、`.chorus/**`、`team/`（派发日志/记忆卡/module-owners）、`todo/**`、`docs/design/**`（含 brand）、`docs/chronicle/**`、`src/**`、`tests/**`、`arch/**`；本角色写域只有 `docs/architecture/team/`。
- **不接管** design-lead 的前端设计/UI/控件/布局/状态机，也不接管 slow-leader 的 `docs/architecture/overview.md`、`docs/design/**`、`docs/requirements/**`、`docs/slow-leader/**`；本目录与它们是**兄弟**关系。
- **不替 design-lead / slow-leader 表态**；他们的立场由本人产出（如 pending 的 task-137 是 design-lead 的辩证分析任务）。
- **不是** Chorus 运行时任务团队的契约（`mission contract` 另立）；本目录只约束 DSH 过渡开发团队。
- **不是** roster 的运行时事实源：运行时事实以 `list_agents` / `team_task_*` 为准，权威契约以 `AGENTS.md` + `.chorus/workspace.json` 为准。

## 依赖

- 事实输入：`list_agents`、`team_task_list` / `team_snapshot`、`team/dispatch-log.jsonl`、`docs/architecture/overview.md`、`team/module-owners.md`、`todo/plan.md`、`todo/decisions.md`、`docs/chronicle/`、`.chorus/workspace.json`；
- 设计输入：0018（快/慢 leader 与通道）、0019（人话输出）、0020（多层记忆）、0021（辩证与下游挑战）、`docs/requirements/`（分类/路由/评测）；
- 契约输入：`AGENTS.md` §0.5 不变量 L1–L12、§3 派发记录、§6 记忆机制；Agent Teams plugin contract（`team_contract`，当前 v10，项目已声明 33 项 reviewedChanges）；
- 输出消费者：Lead（派单/验收/改权威文件）、用户（拍板）、所有成员（角色与写域预期）、后续 Chorus 团队组织能力实现。

## 设计取舍

1. **为什么单独建 `docs/architecture/team/` 而不是塞进 `overview.md`**：overview 是**运行态事实**、由 slow-leader 维护、高频更新；团队组织模型是**低频、规范性、可裁决**的语义契约，生命周期不同。混放会让“事实”和“提议”互相污染，也会把 team-architect 的写域叠加到 slow-leader 上。
2. **为什么 team-architect 是“管家/导航者”而不是“组织决策者”**：用户批评 Lead 替 design-lead/团队组织表态，正确修法是**把组织语义的所有权与产出权交给专门角色**，但**派单、验收、发布、kill switch 仍归 Lead**。team-architect 出模型、登记、审计、上报；Lead 执行；用户拍板。
3. **为什么先写“当前可执行 vs Chorus 规划”的二分**：用户硬需求（成员回复直通用户、不经 Lead 转述）在当前 DSH 中**没有传输层能力**，只能由 Lead 原样转发并标注；把它写成“已实现”会是事实错误。本目录把两类严格分开，避免规划冒充现状。
4. **为什么以“契约文件”而非聊天记录为事实源**：聊天会压缩、会失真、会丢限定词（0018 §1.3）。契约 owner 的裁决必须落到文件（设计文档 / README / 决策索引 / 协议注册表），否则等于没做（不变量 L10）。
5. **为什么允许“设计-lead 有异议、slow-leader 有第二意见”**：组织模型不是 Lead 一言堂。本目录记录分歧（见审计 §“辩证判断”与各文件“待裁决”），但不替他们写立场。

## 约束

- 只写本目录；不改权威契约与产品代码；不 git commit（由 Lead 决定）。
- 每条结论必须能指到证据（路径/命令/任务 id/时间）或显式标 `提案`/`未验证`。
- 不复制用户原话全文（唯一档案在 `docs/chronicle/`）；本目录只做摘要 + 指针，硬需求条目注明“原话待 chronicle 归档”。
- 不写密钥、个人信息、绝对本机路径。
- **同步义务**：本目录新增/改名/删除文件后，创建者必须把 `docs/architecture/README.md` 索引与 `docs/README.md` 登记同步**交给 Lead/slow-leader 执行**（两处均不在本角色写域）；未登记前视为未完成。
- 每次实质修订更新下方变更记录；被推翻的结论保留并标 `superseded`，不静默删除。

## 索引

| 文件 | 内容 | 状态 |
|---|---|---|
| [`team-organization-audit.md`](team-organization-audit.md) | 2026-11-20 团队结构审计：roster 三源漂移、角色错配（design-lead / slow-leader / Lead）、契约 owner 缺位、并行与上下文风险、机器强制缺口、辩证判断 | 审计（提议） |
| [`operating-model.md`](operating-model.md) | 团队协作与组织模型 v0：职责拓扑、角色/写域、动态契约 owner、1–2 并行上限、fresh context、契约文件为事实源、生命周期、通信、冲突升级、上下文治理、当前可执行 vs Chorus 规划 | 提议 v0 |
| [`contract-owners.md`](contract-owners.md) | 契约 owner 登记表（语义 owner / 写者 / 评审者 / 状态）与动态指派、交接、1–2 上限规则 | 提议 v0（临时登记） |
| [`direct-user-channel.md`](direct-user-channel.md) | 用户硬需求：成员回复直通用户、不经 Lead 转述；当前 DSH 只能原样转发+标注（不得改写）；Chorus 规划：身份/权限/审计/预算/离线处理；与 0018/0019/0021 的冲突与调和 | 硬需求 + 规划 |
| [`role-lifecycle.md`](role-lifecycle.md) | 角色生命周期与自适应招募流程草案：缺口触发、提案模板、四路审查、用户拍板边界、试用/退役与残留影响、记录审计、现状 vs 平台支持 | 流程草案 v0（待裁决） |
| [`README.md`](README.md) | 本目录规则与索引 | 生效（本目录） |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-20 | 首版（team-architect，task-138）：团队结构审计、组织模型 v0、契约 owner 登记、用户直通通道硬需求与 Chorus 规划；只写本目录，未 commit，未改权威契约。 |
| 2026-12-21 | 追加 `role-lifecycle.md` 角色生命周期与自适应招募流程草案 v0（team-architect）；只写本目录与索引，未创建 Agent、未改 roster 与代码。 |
