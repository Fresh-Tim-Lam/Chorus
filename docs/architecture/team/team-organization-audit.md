# 团队组织与协作结构审计（2026-11-20）

> **状态**：审计 + 提议（team-architect，task-138）；历史证据，不改权威文件。2026-12-20 注：其中 roster 四源漂移已按 [`AGENTS.md`](../../../AGENTS.md) §2.1 统一为 12 人唯一名册并同步 manifest/workspace/module-owners；本文件保留 2026-11-20 快照，不作为现行角色表。
> **用途**：用可复核证据回答“当前团队到底谁是谁、写域在哪、哪里角色错配、契约 owner 缺什么、上下文/并行风险在哪、哪些规则只有口头没有机器检查”，作为 [`operating-model.md`](operating-model.md) 的输入。
> **目标读者**：用户、Lead、design-lead、slow-leader、所有常驻成员。
> **关联**：[`operating-model.md`](operating-model.md)、[`contract-owners.md`](contract-owners.md)、[`../../../AGENTS.md`](../../../AGENTS.md)、[`../../../team/module-owners.md`](../../../team/module-owners.md)、[`../overview.md`](../overview.md)、[`../../design/0018-fast-slow-leadership-and-requirement-triage.md`](../../design/0018-fast-slow-leadership-and-requirement-triage.md)。

## 1. 核验方法与证据

| 项 | 值 |
|---|---|
| 核验时间 | `2026-11-20T14:16+08:00`（Asia/Shanghai） |
| 代码状态 | `git rev-parse --short HEAD` = `a150337`；工作区有未提交改动（design-lead/visual-designer 正在做前端任务，不影响本审计事实） |
| 运行时 roster | `list_agents`：Lead + 9 名 teammate = 10 个 target |
| 任务板 | `team_snapshot`（`team-board-snapshot/v3`，`exportedAt=2026-11-20T06:15:40Z`）：**138 个任务**，completed 132 / pending 5 / in_progress 1 |
| 派发流水 | `team/dispatch-log.jsonl`：**432 行**，phase = message 286 / done 136 / spawn 9 / contract 1 |
| 契约工具 | 历史快照：插件 v9，项目未声明（`team/plugin-contract.json` 缺失，26 项 change 未登记）；2026-11-28 补记 v9 声明通过；2026-11-29 补记：插件 v10，契约已升 v10（33 项 reviewedChanges）并再次通过 `team_contract` 复验；`team_protocol_list` 仍未配置 registry |
| 文档 | `AGENTS.md`、`.chorus/workspace.json`、`team/module-owners.md`、`docs/architecture/**`、`docs/design/0018–0021`、`todo/plan.md`、`todo/decisions.md`、`team/memory/*.md` |

> 本审计只写可复核事实；对“角色应不应该这样”的判断放在 §7（辩证判断），与事实分节。

## 2. 当前团队事实（运行时）

| target | 运行时 description（节选） | domain | 任务数 | 备注 |
|---|---|---|---|---|
| `lead` | Lead | coordination | —（不占任务 owner） | 唯一首屏/用户通道；派发/验收/发布 |
| `docs-curator` | 文档辅助 | docs | 4 | 写域 `docs/working/` |
| `dev-implementer` | 实现 | core | **65** | 写域 `src/`、`tests/`、`artifacts/` |
| `dev-reviewer` | 独立评审 | review | 14 | 写域 `.chorus/reviews/`、`artifacts/` |
| `design-lead` | **前端设计组组长**：控件/组件工厂、布局系统、Decisions 交互规范、品牌与设计评审 | design | **24** | 写域 `docs/design/brand/`、`artifacts/design/`（实际任务含前端实现协作） |
| `visual-designer` | 美术/视觉：品牌视觉、图标、插画、决策卡视觉/动效 | design | 11 | 写域 `artifacts/brand/` |
| `todo-curator` | 规划与待办治理；需求落成工作流与设计提案 | requirements | 6 | 写域 `todo/`、`docs/chronicle/`、`docs/working/` |
| `slow-leader` | 慢 leader：低频深思考、overview、需求场景分类与评测 | architecture | 8 | 写域 `docs/design/`、`docs/architecture/`、`docs/slow-leader/`、`docs/requirements/` |
| `markdown-porter` | Memoria Markdown AST 内核移植 | core | 4 | group=`memoria-port`；临时专项小组 |
| `team-architect` | 团队协作与组织架构 owner（本角色） | organization | 1（本任务） | 写域 `docs/architecture/team/` |

**未完成任务（2026-11-20 快照）**：`task-29`、`task-84`、`task-85`（dev-implementer）；`task-136`（design-lead）；`task-137`（**无 owner**）；`task-138`（team-architect，in_progress）。

## 3. 事实源不一致：roster 至少四份说法

| 事实 | `AGENTS.md` 头部/§2 | `.chorus/workspace.json` | `list_agents`（运行时） | `team/module-owners.md` |
|---|---|---|---|---|
| 成员总数 | 用户 + Lead + 7 名成员 | Lead + 7 名 developmentTeam | Lead + 9 名 teammate | 按片区列 owner |
| `team-architect` | **未登记** | **未登记** | 有（domain=organization） | **未登记** |
| `markdown-porter` | **未登记** | **未登记** | 有（group=memoria-port） | **未登记** |
| design-lead 角色 | 品牌 / Art Director | role=`Art Director`，domain=`brand` | **前端设计组组长**，domain=`design` | `docs/design/brand/` owner，视觉规范 |
| visual-designer 角色 | 视觉 / 图标 | domain=`visual` | domain=`design` | `artifacts/brand/` owner |
| `docs/architecture/` owner | Lead 写域含 `docs/`（`docs/working/` 除外） | — | — | slow-leader |
| `docs/design/`（非 brand）owner | Lead 写域 | — | — | Lead（slow-leader 实际也在写 0018–0021） |

> 结论：**没有单一 roster 事实源**。任一份文档单独看都会漏人/错角色；这会让新成员按错的写域工作，也让“幽灵 owner”（不变量 L3）无从机器发现。修法是 Lead 在**同一轮**同步三处 + 追加 `lead-spawn` 行，并指定唯一语义登记表（见 [`contract-owners.md`](contract-owners.md) §5）。

## 4. 角色错配：用户指出的三个点，证据在哪

### 4.1 design-lead 被当成“团队组织/契约 owner 的兜底人”

- 用户原话（task-137 描述转述）：“Lead 不应替 design-lead/团队组织架构表态；需要看到 design-lead 本人的同意或辩证分析回复。同时指出‘团队协作和组织架构应该有专人负责’。”
- task-137 当前 **pending 且无 owner**，写域 `docs/design/brand`，要求 design-lead 做“契约 owner 与团队协作组织”的辩证分析——这本身是**组织模型问题**，却落在 design 的写域里；说明组织语义没有 owner，只能借 design 的文件夹落地。
- design-lead 的真实产出是前端设计：其记忆卡记录 task-115/121/123/127/128/135 均为控件状态机、双区域/分区、页签、主页面状态机、Intent 协议；task-136（pending）是“设计 v1.1：Intent 协议拍板 + Chorus 确认交互”。decision D-095 也明确 design-lead 的职责是批注 triage/严重度/verdict/target，不是团队组织。
- **判断**：design-lead 是**前端设计组组长**，可以且应该对“设计契约/UI 状态机契约”做 owner、对组织模型给**消费方异议**；但不应默认成为团队拓扑/写域/通信/契约 owner 的兜底。用户质疑成立。

### 4.2 slow-leader 被默认承担“所有架构契约”

- slow-leader 实际产出：0018（快/慢 leader+需求分类）、0019（人话输出）、0020（多层记忆）、0021（辩证机制）四份大设计，`docs/architecture/overview.md`、`multi-workspace.md`、`src-module-layout-audit.md`，以及 `docs/requirements/` 路由/评测 v0。
- 其设计定位是**低频副手/第二意见**（0018 §2.3：触发白名单、上下文不跟用户消息更新）；但实际拿到的都是**高上下文、长周期、需要持续维护**的架构/设计契约。
- **判断**：slow-leader 适合做“事实 overview + 架构/需求分析 + 反题”，不适合做“所有架构契约的默认 owner”。它的成立前提是**低频**；当 4 份设计文档 + overview 维护都压在它身上时，“低频”名存实亡，且 `docs/architecture/` 的 owner 与 Lead 的 `docs/` 写域冲突。用户说的“不应默认承担所有架构契约”成立；但这不等于否定 slow-leader 的架构分析价值，而是要把**契约 owner 指派**从“默认谁写谁有”改成“按契约逐条指派 + 1–2 上限”。

### 4.3 Lead 的组织决策越界与瓶颈

- 派发流水 message 目标分布：`lead` **131** 条、`dev-implementer` 71、`design-lead` 28、`visual-designer` 16、`dev-reviewer` 14、`slow-leader` 8、`markdown-porter` 8、`todo-curator` 7、`docs-curator` 3。
- 所有协调默认经 Lead（AGENTS §7.7 M6=off，hub 行为）；用户对组织的任何质疑最终都落到 Lead 头上，Lead 既要派单/验收/发布，又要当组织语义的默认裁决者——这正是用户说的“Lead 负荷爆炸、扼杀智能”（0018 §1.1 原话摘要）。
- D-095 记录用户已批评 Lead 越界做前端设计判断；组织语义是同类问题的第二次出现。
- **判断**：不是 Lead 能力问题，是**责任田缺位**：没有人被授权维护组织语义，于是默认回到 Lead。新设 team-architect 是对的方向，但必须同时把“组织语义的产出权”和“派单/验收权”分开（见 operating-model §2）。

## 5. 契约 owner：现状是“没有登记，靠默认”

- 全仓没有“契约 owner 登记表”；`team/module-owners.md` 只列**片区 owner**，不区分“谁写代码 / 谁批准语义变更 / 谁评审”。
- 同一片区多 owner 说法：`docs/design/`（非 brand）在 module-owners 是 Lead，但 0018–0021 由 slow-leader 写；`docs/architecture/` 在 module-owners 是 slow-leader，而 Lead 写域包含 `docs/`（除 working）——**两份契约对同一目录给出不同 owner**。
- 契约变更没有“owner 签字”动作：没有要求任务卡写 `Contract owner:` / `contract file:`；评审只审实现，不审“语义变更是否经过 owner”。
- 动态语义不存在：只有“谁写这个文件夹”，没有“这个契约这周归谁、并行几个、何时交接”。
- **判断**：契约 owner 缺位是角色错配的上游原因。补法是登记表 + 按任务动态指派 + 1–2 并发上限 + 交接规则，见 [`contract-owners.md`](contract-owners.md)。

## 6. 并行、上下文与机器强制缺口

### 6.1 并行与写域冲突（当前事实）

- dev-implementer 同时有 3 个 pending：`task-29`（scope `src/desktop/renderer`、`tests`、`artifacts/s2-ui`）、`task-84`（`src/desktop/renderer`、`tests/unit`）、`task-85`（`src/desktop`、`tests/unit`）。**84 与 85 的 scope 重叠**（`src/desktop` ∩ `tests/unit`），同 owner 可串行，但任务板只给 advisory warning，不会拒绝并行认领。
- design-lead 同时有 `task-136`（pending）+ `task-137`（pending，无 owner）；`task-137` 的写域 `docs/design/brand` 与 design-lead 正在做的设计任务同域。
- 没有“每个 owner 在飞 ≤1–2”的机器约束；`team_snapshot` 的 writeScopeWarnings 只是提示，不阻塞（DSH 插件契约如此设计，本项目的治理只能另做）。

### 6.2 上下文风险（没有度量，只有症状）

- 一次任务可能被要求读全 `AGENTS.md` + 多份设计文档 + 历史记忆卡；没有单任务读预算/上下文预算字段。
- 记忆卡是有界蒸馏（≤8 KiB），但**不是事实**；overview 有 `last_verified_at`；0018/0020 已设计 L1–L4 兜底——但这些是**给快/慢 leader 的检索协议**，没有变成“每个任务 owner 的上下文预算”。
- 上下文撑爆的直接症状：成员复述旧结论、把提案当现状、重复读同一批文档；目前靠 Lead 口头纠偏。

### 6.3 机器强制缺口（AGENTS §5 A1–A3 当前会 FAIL）

- `spawn` 行 **9/9 缺 `mode` 与 `task`**（宿主插件只写 `ts/actor/phase/target/desc`）；**没有任何 `lead-spawn` / `lead-verdict` 行**。按 AGENTS §3 兜底规则，应有 Lead 追加行；当前没有。→ 不变量 L1/L9 无法从“自报”变“机器可证”。
- 历史快照：`team/plugin-contract.json` 缺失（`team_contract` notice=missing，26 项 change 未登记）；`team/protocols.json` 缺失。2026-11-28 补记：契约已声明 v9 且 `team_contract` 复验通过；registry 仍缺失并保持 v8 行为。团队协作协议注册本身仍未机器化。
- dispatch-log 有 1 行 `phase=contract`、`target=9`（历史格式异常），说明流水本身也缺少 schema 校验。
- 结论：团队组织规则**目前全是人工约定**；本目录的模型必须区分“现在靠人执行”和“将来靠 Chorus/脚本执行”，不能把人工约定写成已具备的机器能力。

## 7. 辩证判断（不预设同意）

### 7.1 同意什么

1. **组织语义必须有专人负责**：证据链（§4.3 Lead 131 条 message、§5 契约 owner 缺位、§3 roster 四源不一致）支持这个结论；没有 owner 时默认回到 Lead 是结构性必然。
2. **design-lead 不应默认承担团队组织**：其 24 个任务与记忆卡都指向前端设计；task-137 是错位任务。
3. **slow-leader 不应默认承担所有架构契约**：低频定位与 4 份长周期设计 + overview 维护冲突。
4. **当前 DSH 缺成员→用户直连传输层**：只能由 Lead 原样转发 + 标注，不能写成已实现（见 [`direct-user-channel.md`](direct-user-channel.md)）。

### 7.2 不同意/必须加限定

1. **“多一个角色就解决”不成立**：新增 team-architect 会多一个角色，若没有写域/权限/检查/交接，它会退化成“第三个写组织文档的人”，组织事实反而更碎。**成立条件**：Lead 明确授权它维护组织语义登记表；组织结论必须落到文件并进 `todo/decisions.md`；Lead 在派单/验收时引用它；否则不设。
2. **“1–2 并行上限”不能一刀切**：10 名成员、每 owner ≤2 会闲置产能；dev-implementer 当前 3 个 pending 若强制 2 会阻塞。**折中**：每 owner **同时写 ≤2 个契约**、**同文件夹单写者**；全局在飞任务 ≤4；需要 burst 时 Lead 显式批准并在任务卡记录原因与时限。
3. **fresh context 不是免费的**：fresh spawn 会丢“为什么这么定”；必须靠契约文件 + 决策 `Decision:/Why:` + overview 指针补连续性，并接受“需要重读源”的成本。不能为了省上下文把成员变成无记忆执行器。
4. **direct user channel 与 0019“唯一人面通道”直接冲突**：0019/0021 的 P0 设计是“Lead 统一对外、下游不直接发用户”；用户新硬需求要求成员回复直通用户、不经 Lead 转述。两者不能同时按字面成立。**调和方案**（见 direct-user-channel.md §4）：直通指“不改写、不替代原文”，不等于“无路由、无审计、无预算”；0019 的翻译责任转移到成员的用户面输出 + Lead 的显式标注，而不是 Lead 重写。
5. **审计结论的时效性**：本审计基于 2026-11-20 06:15Z 的任务板快照与当时的 list_agents；task-137 仍 pending，**design-lead 的立场未知**，本文不代表 design-lead 同意或反对。

### 7.3 被否掉的替代方案

| 替代方案 | 为什么否掉 |
|---|---|
| Lead 继续兼组织 owner，只加检查清单 | 用户已两次批评 Lead 越界（前端 D-095、组织 task-137）；Lead 上下文本就最紧，清单不改变责任田 |
| 让 slow-leader 兼组织 owner | slow-leader 已扛 4 份设计 + overview，再加组织会把“低频顾问”变成第二 Lead；且它与 design-lead/Lead 的写域会更深重叠 |
| 让 design-lead 兼组织 owner | 用户明确质疑，且其真实职责是前端设计组；让设计角色裁决团队拓扑是用错专业能力 |
| 轮值 owner（每窗口换人） | 组织语义需要连续性；轮值会重复交学费，且没有交接载体时比固定 owner 更差 |
| 先上机器强制（scripts/audit）再谈模型 | AGENTS §5 的 audit 未实现；没有模型先写脚本会固化错误规则（不变量 L10：发现不能直接变检查） |

## 8. 审计结论（给 Lead 的 5 条）

1. **角色错配成立**：design-lead 管前端设计、slow-leader 做低频顾问，二者都不应默认承担团队组织/架构契约；当前组织语义无人负责，默认落回 Lead。
2. **roster 无单一事实源**：AGENTS / workspace.json / list_agents / module-owners 四份说法不一致（team-architect、markdown-porter、design-lead 角色/域、docs 目录 owner），必须由 Lead 同轮同步。
3. **契约 owner 缺位**：只有片区 owner，没有“语义 owner/写者/评审者”区分与动态指派，建议采用 [`contract-owners.md`](contract-owners.md) 的登记 + 1–2 上限 + 交接规则。
4. **机器强制缺位**：spawn 行缺 mode/task、无 lead-spawn/lead-verdict、无 plugin-contract/protocols，A1–A3 现在会 FAIL；组织规则当前只能人工执行，Chorus 规划见 operating-model §8。
5. **用户直通通道是硬需求但当前未实现**：DSH 只能 Lead 原样转发+标注；Chorus 需要身份/权限/审计/预算/离线处理，依赖 6 角色迁入（D28），不得写成现状。

> 待用户/Lead 拍板的点集中在 [`operating-model.md`](operating-model.md) §9 与 [`direct-user-channel.md`](direct-user-channel.md) §7。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-20 | 首版审计（team-architect，task-138）：roster 四源漂移、design-lead/slow-leader/Lead 角色错配证据、契约 owner 缺位、并行/上下文/机器强制缺口、辩证判断与 5 条结论。 |
