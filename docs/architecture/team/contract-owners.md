# 契约 owner 登记表（临时 v0）

> **状态**：临时登记（team-architect，task-138，2026-11-20）；**历史提案**。2026-12-20 注：owner/写域现行唯一口径见 [`AGENTS.md`](../../../AGENTS.md) §2.1；本表 C-02/C-04 等旧 owner 行（Lead 写 team/todo/docs）已被取代，保留作历史索引，不得作为派发依据。
> **用途**：把“谁对哪份契约的语义负责、谁写、谁评审”从口头默认变成可查登记；支撑动态契约 owner、1–2 并发上限、交接与退出检查。
> **目标读者**：Lead、所有成员、后续组织 owner。
> **关联**：[`operating-model.md`](operating-model.md) §3、[`team-organization-audit.md`](team-organization-audit.md) §5、[`../../../AGENTS.md`](../../../AGENTS.md) §1（单一事实源）。

## 1. 字段与规则

- **契约**：会被多方依赖、变更需要语义一致性的规则/接口/规范/资产约定；
- **事实源**：该契约唯一权威文件（冲突以它为准）；
- **语义 owner**：批准语义变更、对一致性负责的人；**不一定是写者**；
- **写者**：实际落笔的人（必须在其写域内）；
- **评审者**：独立核验变更的人（不得是同一人自审；R1+ 按 `docs/conventions/review-protocol.md`）；
- **状态**：`生效` / `提议` / `缺失` / `漂移` / `临时`；
- 每次建任务时，Lead 在任务卡写 `Contract owner:`、`Contract file:`、`Contract change:`（none/additive/breaking）、`Reviewer:`；未写 = 契约变更未授权。

## 2. 登记（v0，2026-11-20）

| # | 契约 | 事实源 | 语义 owner（提议） | 写者 | 评审者 | 状态 |
|---|---|---|---|---|---|---|
| C-01 | 开发团队强制契约 / 不变量 L1–L12 / 验收阶梯 | `AGENTS.md`、`AGENT.md` | **用户**（Agent 只读） | Lead（Ask First） | 用户 + Lead | 生效 |
| C-02 | 团队 roster / 生态位 / 成员写域 | `AGENTS.md` §2 + `.chorus/workspace.json` + `team/module-owners.md` | **Lead** | Lead | team-architect（审计） | **漂移**（见 §4） |
| C-03 | 团队组织模型 / 角色拓扑 / 契约登记 / 直通通道规则 | `docs/architecture/team/**` | **team-architect** | team-architect | Lead；design-lead 异议（task-137 pending） | 提议 v0 |
| C-04 | 片区 / 模块 owner 与维护责任 | `team/module-owners.md` | **Lead** | Lead | team-architect | 漂移（缺 team-architect/markdown-porter/team 子目录） |
| C-05 | 项目运行态 overview（事实/提案分离） | `docs/architecture/overview.md` | **slow-leader** | slow-leader | Lead | 生效（2026-11-19 首版） |
| C-06 | 需求分类 / 路由 / 评测方法 | `docs/requirements/**` | **slow-leader**（Lead 批准） | slow-leader | Lead | 提议 |
| C-07 | 前端设计体系 / 控件 / 布局 / 状态机 / Decisions 交互 | `docs/design/brand/**` | **design-lead** | design-lead | dev-implementer（可实现性）+ Lead；用户 L6 | 生效 |
| C-08 | 视觉资产规范（图标/插画/卡板） | `artifacts/brand/**` | **visual-designer** | visual-designer | design-lead | 生效 |
| C-09 | 计划 / 决策 / 开放问题 | `todo/plan.md`、`todo/decisions.md`、`todo/requests.md` | **todo-curator**（起草）；**Lead**（定稿） | todo-curator / Lead | Lead | 生效 |
| C-10 | 用户原话时间戳档案（append-only） | `docs/chronicle/**` | **todo-curator** | todo-curator | Lead | 生效 |
| C-11 | 工作笔记 / 想法规范化 | `docs/working/**` | **docs-curator** | docs-curator | Lead | 生效 |
| C-12 | 产品实现、模块边界、模块 README | `src/**`、`src/*/README.md` | **dev-implementer**（按片区） | dev-implementer | dev-reviewer | 生效 |
| C-13 | 独立评审协议 / verdict / 反例探针 | `.chorus/reviews/**`、`docs/conventions/review-protocol.md` | **dev-reviewer**（评审协调员角色，Ask First） | dev-reviewer | Lead | 生效 |
| C-14 | 指标定义与机制开关 | `.chorus/metrics.yaml` | **指标官**（当前空缺，**Lead 代**） | Lead | Lead（改口径需批准 + `metrics_version` +1） | 生效（owner 空缺） |
| C-15 | 架构图示契约（C4/流程） | `arch/*.cvn.yaml`、`arch/README.md` | **Lead**（module-owners 登记） | Lead | slow-leader | 生效 |
| C-16 | Agent Teams 插件契约 / 协议注册表 | `team/plugin-contract.json`、`team/protocols.json` | **Lead** | Lead | team-architect | 契约已升 v10（33 项 reviewedChanges，team_contract 接受）；registry 仍未配置（保持 v8 行为） |
| C-17 | 版本号 / 发布 | `src/version.ts`、`package.json` | **用户**（人权限） | Lead（仅在授权后） | 用户 | 生效 |
| C-18 | 团队直通用户通道（当前转发规则 / Chorus 规划） | [`direct-user-channel.md`](direct-user-channel.md) | **Lead**（当前规则）；team-architect 设计 Chorus 能力 | Lead（转发）；Chorus 实现待定 | 用户 + dev-reviewer | 硬需求 + 规划 |
| C-19 | 组织模型 carve-out：`docs/architecture/team/` | 本目录 | **team-architect** | team-architect | Lead + slow-leader | 提议（需登记进 module-owners） |

## 3. 动态指派规则

1. **按领域指派**（见 operating-model §3），不按“谁有空”；
2. **1–2 并发上限**：同一 owner 同时“正在变更”的契约 ≤2；超出排队或转交；
3. **语义 owner ≠ 实现者**：owner 批准语义；实现可由他人完成；breaking change 必须有独立 reviewer；
4. **无登记不授权**：新契约先在本表加一行（team-architect 维护，Lead 确认），再建任务；
5. **交接**：owner 转域/退役前改本表并写 `Contract handoff`，否则不得退役；
6. **审计节奏**：每阶段/每 10 个任务核对一次“登记 vs 实际任务卡 vs roster”；发现幽灵 owner 报 Lead。

## 4. 当前偏差（必须由 Lead 处理，team-architect 不自行改）

| # | 偏差 | 证据 | 建议 |
|---|---|---|---|
| D-1 | roster 四源不一致（AGENTS/workspace.json/list_agents/module-owners） | 见 audit §3 | Lead 同轮同步，指定 AGENTS 为语义源、workspace.json 为运行时投影 |
| D-2 | `docs/design/`（非 brand）owner 说法冲突：module-owners=Lead，实际 slow-leader 写 0018–0021 | module-owners §2；slow-leader 记忆卡 task-46/49/51/53 | Lead 明确：设计文档分“brand 设计契约（design-lead）/系统设计提案（slow-leader，Lead 批准）” |
| D-3 | `docs/architecture/` 未切出 `team/`；team-architect 写域未登记 | module-owners §2 | Lead 在 module-owners 加 carve-out 行（C-19） |
| D-4 | `team-architect`、`markdown-porter` 未进 AGENTS/workspace.json/module-owners | audit §3 | Lead 同步；markdown-porter 标专项/临时 |
| D-5 | `team/plugin-contract.json`、`team/protocols.json` 缺失 | 历史：notice=missing；当前：契约 v10 已声明并通过 team_contract 复验，registry 仍 configured=false | 契约部分已关闭；protocols registry 暂不创建，缺失时保持 v8 行为 |
| D-6 | 指标官生态位空缺，C-14 owner 由 Lead 代 | AGENTS §7.3 生态位表 | 明确“当前 Lead 代”，或排期指定 owner |
| D-7 | task-137（组织辩证分析）无 owner、写在 design 写域 | team 快照 | Lead 指派 design-lead；其结论作为 C-03 的异议输入 |
| D-8 | 同 owner 多 pending 且写域重叠（task-84/85） | team 快照 | Lead 按 operating-model §4 重排 |

## 5. 登记表自身的维护

- 维护者：team-architect（本表）；Lead 确认语义 owner；
- 变更方式：编辑本文件 + 在变更记录写日期/原因；不删除历史行，改状态为 `superseded` 并保留；
- 升级为运行时注册表属于 Chorus 规划（operating-model §8.2），当前仍是文件登记。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-20 | 首版临时登记（team-architect，task-138）：C-01…C-19 与 D-1…D-8 偏差；待 Lead 确认。 |
