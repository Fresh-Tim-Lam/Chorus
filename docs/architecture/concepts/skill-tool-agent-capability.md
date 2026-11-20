# Skill / Tool / Agent / Capability（主体与能力四概念）

> **状态**：定义 v0（2026-11-20，team-architect，task-140）；逐项标 `已实现/仅文档/规划`。
> **用途**：把“谁在做（Agent/成员）”“用什么做（Tool）”“凭什么做得更好（Skill）”“系统能对外保证什么（Capability）”分开；消除 `tool/` 目录与 Tool、DSH 宿主 skill 与 Chorus 团队 skill、产品能力与内部服务层的混用。
> **目标读者**：Lead、所有成员、运行时/daemon/UI 实现者、skill/能力规划者。
> **关联**：[`README.md`](README.md)、[`concept-audit.md`](concept-audit.md) §2.4、[`../../design/0013-agent-skill-and-worklog.md`](../../design/0013-agent-skill-and-worklog.md)、[`../../design/0003-capability-spike.md`](../../design/0003-capability-spike.md)、[`../team/operating-model.md`](../team/operating-model.md)、[`../../../.chorus/workspace.json`](../../../.chorus/workspace.json)。

## 0. 一句话区分

- **Agent（执行者）**：有身份、角色、会话、工具权限、上下文的**执行实例**。
- **Tool（工具）**：运行时暴露的**原子可调用接口**（有 schema、权限、副作用）。
- **Skill（技能）**：可复用的**程序性知识**（触发条件 + 步骤 + 验证 + 失败模式），通常以文档/卡存在，**不是可执行代码**。
- **Capability（能力）**：系统对外的**可观察、可验收的承诺**（“能做什么”），由 Agent/Tool/Run 共同交付，但不是其中任何一个。

> 关系：`Capability` 由 `Agent` 使用 `Tool`、按 `Skill` 执行、通过 `Run` 交付；`Skill` 教 Agent 怎么用 Tool；`Tool` 不承诺结果，`Capability` 承诺结果。

## 1. Agent（执行者）/ Member（成员）/ Role（角色）

### 1.1 定义

> Agent = 一个具备**独立会话与工具权限**的 LLM 执行实例；它可以是常驻成员、临时 worker、子 agent 或任务团队角色。**Agent 是实例，不是职责定义。**

**是什么**：
- **DSH Agent**：由 DSH runtime 起的 session（`src/runtime/README.md` 的 `DshRuntime`、`sessionId`）；
- **开发团队成员 Member**：常驻 agent + 角色 persona + 写域 + 记忆卡（`list_agents`、`.chorus/workspace.json`、`team/memory/`）；
- **任务 worker**：S3-3c 单 worker 切片（`src/runtime/slice/`，**已实现单 worker；6 角色未做**）；
- **subagent**：主 agent 派生的一次性执行者（宿主能力）；
- **Role**：职责/权限/写域定义（文档/契约），**不是实例**；`fast leader`/`slow leader` 是角色，当前以 Lead/slow-leader session 实现。

**不是什么**：不是人（人类用户不是 agent）；不是角色定义（Role 是文档）；不是“一个模型”（model 只是 agent 的运行时参数）；不是 team（团队是成员集合 + 契约）。

### 1.2 生命周期

```text
创建/spawn（带 role/domain/write_scopes/mode/契约 owner） → active（执行任务） → inactive（等待） → 退役/交接（任务收口、记忆卡、契约交接）
```

- **身份**：member id + session id + role；不允许自称别的主体（直通通道规划见 team/direct-user-channel）；
- **存储/审计**：roster（`list_agents`/`.chorus/workspace.json`）、派发（`team/dispatch-log.jsonl`）、记忆卡（`team/memory/`）、轨迹（`team/trajectory/`）；
- **owner**：Lead（roster/派发）+ 成员本人（自己的记忆卡结论）+ team-architect（组织语义审计）。

### 1.3 现状

| 实例 | 状态 | 证据 |
|---|---|---|
| DSH agent（runtime session） | **已实现** | `src/runtime/README.md`（`DshRuntime`/`sessionId`/`resumeSession`） |
| 开发团队常驻成员（9 名） | **已实现** | `list_agents`；`.chorus/workspace.json`（部分成员未登记）；`team/memory/` |
| 任务团队 worker（单 worker） | **部分实现** | S3-3c 单 worker（`src/runtime/slice/`） |
| 6 角色任务团队 | **规划中** | S3-3b-3b/D28 未开始（`docs/architecture/overview.md` §3） |
| subagent | **能力在宿主** | 宿主 subagent 工具；非 Chorus 资产 |

## 2. Tool（工具）

### 2.1 定义

> Tool = 运行时注册的**原子可调用能力接口**：有名字、输入 schema、权限范围、副作用声明、错误语义；agent 通过调用它改变世界或读取信息。

**是什么**：DSH 工具（`read`/`write`/`send_message`/`team_task_*`/`workflow`…）；未来 Chorus worker 可用的工具集（受 `tool_filter`/权限策略约束）；`runtime/` 的“工具桥”（规划）。
**不是什么**：不是 Skill（Skill 是知识，Tool 是可执行接口）；不是 Capability（Tool 是原子接口，Capability 是组合后的承诺）；不是 `tool/` 目录（那是 vendored 外部套件，见 §2.4）。

### 2.2 生命周期与字段

```text
注册（name/version/schema/permissions） → 可用（按 session/角色授权） → 调用（记 Event/轨迹） → 废弃（保留兼容或移除）
```

关键字段：`name`、`input schema`、`permissions`（读写/网络/进程）、`side effects`（是否写文件/发消息/起进程）、`idempotent?`、`owner`、`version`。
**存储/审计**：工具调用记录在轨迹（`team/trajectory/`）、事件（如 `slice.worker.completed`）、任务 evidence；不要求工具本身写日志。

### 2.3 现状

| 实例 | 状态 | 证据 |
|---|---|---|
| DSH 工具集 | **能力在宿主** | 本会话工具面；`@deepseek-ai/dsh`（`package.json`） |
| 工具权限过滤（`tool_filter`） | **能力在宿主** | `spawn_teammate` 参数；宿主插件契约 |
| Chorus worker 工具桥/权限策略 | **规划中** | `src/runtime/README.md` 边界（只读沙箱、无审批）；`docs/reference/architecture.md` §5 |
| `tool/` 目录（vendored kit） | **已存在（外部套件）** | `tool/covenant/`（MIT 上游副本）；`arch/README.md` |

### 2.4 同形异义警告

`tool/`（仓库目录，vendored Covenant kit）**不是** Tool（agent 工具）。引用时必须写 `tool/（外部套件目录）`，禁止用“tool”指 agent 工具。

## 3. Skill（技能）

### 3.1 定义

> Skill = 可复用的**程序性知识卡**：触发条件 + 前置条件 + 步骤 + 验证方式 + 失败模式 + 证据；它指导 Agent 如何完成任务，**本身不执行**。

**是什么**：
- **Chorus 团队 Skill（规划）**：`team/skills/<member>/` 技能卡；生命周期 candidate→draft→review→active→deprecated；晋升门槛（≥2 次成功/1 次失败复盘 + 证据）见 `docs/design/0013`（**提议，未实现**）；
- **DSH 宿主技能（能力在宿主）**：宿主 skill 库（如本会话可加载的 skill 目录），属宿主能力，不是 Chorus 开发成果/仓库资产；
- **Skill 卡**：如 0019 的 `human-facing-translation` skill 卡（文档形态，非运行时代码）。

**不是什么**：不是 Tool（不可执行）；不是 memory card（记忆卡是事实/坑，不是步骤）；不是 worklog（叙事）；不是 Capability（能力承诺）。

### 3.2 生命周期（0013 提议，未实现）

```text
candidate（候选，至少 1 次实践） → draft（草稿卡） → review（非作者评审） → active（可被任务 brief 引用） → deprecated（保留，标原因）
晋升门槛：≥2 次成功 + ≥1 次失败复盘 + 证据路径；Skill 不得自动注入（active 后才可被显式引用）
```

**存储/审计**：`team/skills/`（**规划，当前目录不存在**）；Owner=作者+团队 owner；引用 Skill 的任务要在任务卡记录 skill id。

### 3.3 现状

| 实例 | 状态 | 证据 |
|---|---|---|
| Chorus 团队 skill 目录/生命周期 | **规划中** | `docs/design/0013`（提议）；`todo/plan.md` D20–D27（未启动）；仓库无 `team/skills/` |
| worklog（配套） | **规划中** | `docs/design/0013`（`team/worklog/` 提议） |
| DSH 宿主 skill 库 | **能力在宿主** | 宿主 skill 目录/加载器；不是仓库资产 |
| 0019 人话翻译 skill 卡 | **仅文档** | `docs/design/0019` §4（提案） |

## 4. Capability（能力）

### 4.1 定义

> Capability = Chorus **对外承诺、可观察、可验收**的能力（“用户/系统能做什么”）；必须有验收标准、状态、证据；可由多个 Agent/Tool/Skill/Run 组合交付。

**是什么**：
- **产品能力**：S1 壳、S2 五屏、S3-3a 单 Lead 命令派发、S3-3b-1 独立 daemon、S3-3b-2 drain+resume、S3-3b-3a supervisor、S3-3c 工作区简报（`docs/architecture/overview.md` §3，均有真实证据）；
- **must-have 能力清单**：`docs/design/0003` C1–C10（spike 判定项，部分已由后续切片实现）；
- **能力规划**：6 角色团队（S3-3b-3b/D28）、组织可视化（0016）、AOCI 接入（0017）等。

**不是什么**：不是 Tool（原子接口）；不是 Skill（知识）；不是“内部服务层”（D58 的 IndexService/ArchitectureService/RetrievalService 是**实现结构**，不是对外能力本身）；不是个人能力（`docs/design/0007` 的 Leader 能力矩阵是组织能力，不是产品 Capability）。

### 4.2 生命周期

```text
planned（提案/路线图） → in-progress（实现中） → implemented（有代码+测试） → verified（L5/L6 真实证据） → retired（下线）
```

- **验收标准必须可观察**（真实命令/界面/API 证据）；mock/单测 ≠ 真实能力（AGENTS §4 铁律）；
- **owner**：能力 owner = 该切片的实现/验收负责人（通常 Lead + dev-implementer + reviewer）；
- **存储/审计**：能力清单在 `docs/architecture/overview.md` + `todo/plan.md`；证据在 `artifacts/`（任务 evidence）；**没有正式 Capability 注册表**（规划）。

### 4.3 现状

| 能力 | 状态 | 证据 |
|---|---|---|
| S1 Electron 壳 + 品牌资产 | **已实现（L6 待用户）** | `docs/architecture/overview.md` §3；`src/desktop/` |
| S2 五屏 MVP | **已实现（L6 待用户）** | 同上；`src/desktop/renderer/` |
| S3-3a 单 Lead 只读命令派发 | **已实现（真实证据）** | `artifacts/s3-lead/`；`src/runtime/README.md` |
| S3-3b-1 独立 daemon / 3b-2 drain+resume / 3b-3a supervisor / 3c 简报 | **已实现（真实证据）** | `artifacts/s3-daemon/`、`artifacts/s3b2/`、`artifacts/s3-supervisor/`、`artifacts/s3c/` |
| 6 角色任务团队 | **规划中** | D28 未开始 |
| Capability 注册表/机器化 | **规划中** | 无文件；本目录只给定义 |

## 5. 四者关系（判定表）

| 问题 | Agent | Tool | Skill | Capability |
|---|---|---|---|---|
| 能不能执行 | 是（会话） | 是（接口） | 否（知识） | 否（承诺/结果） |
| 有没有上下文 | 有 | 无 | 无 | 无（由 Run 承载） |
| 是否有身份 | 有 | 无（权限） | 无（作者） | 有 owner |
| 谁的粒度 | 执行实例 | 原子调用 | 步骤卡 | 可验收能力 |
| 典型载体 | session/roster | 工具注册表 | skill 文件（规划） | 能力清单/证据 |
| 失败会怎样 | 任务失败/退役 | 调用错误 | 指导失效（不报错） | 验收失败/回滚 |

**避免混用**：
- 说“agent 能力”时，明确是 **Agent 可用工具集** 还是 **Capability**；
- 说“工具”时，不要指 `tool/` 目录；
- 说“skill”时，明确是 **DSH 宿主技能** 还是 **Chorus 团队技能卡（规划）**；
- 说“内部能力层”（D58）时，写 **Internal Service Layer**，不要叫 Capability。

## 6. 争议/待裁决

| # | 问题 | 建议 |
|---|---|---|
| Q1 | `team/skills/` 是否当前就建目录？ | 等 0013 P0 批准（D20）；先不建空目录 |
| Q2 | DSH 宿主 skill 是否算 Chorus 能力？ | 不算；在汇报中写“宿主能力” |
| Q3 | Capability 是否需要注册表？ | 建议 P1 建（能力名/owner/状态/验收/证据），先人工维护 |
| Q4 | 任务 worker 是否也叫 Agent？ | 是（Agent 是实例），但要限定 `Task Worker` |
| Q5 | “能力层”（D58）是否改名？ | 建议改 **内部服务层（Internal Service Layer）**，避免与 Capability 冲突 |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-20 | 首版（task-140）：Agent/Member/Role、Tool、Skill、Capability 定义、生命周期、现状与四者判定表；`tool/` 同形异义警告。 |
