# docs/architecture/concepts/ — Chorus 概念模型（Concept Model v0）

> **状态**：提议 v0（2026-11-20，team-architect，task-140）；**不是机器强制契约**。本目录给“Chorus 的概念体系”一个可执行、可审计、可迭代的权威定义；与现有文档/代码冲突时先按 [`concept-audit.md`](concept-audit.md) 登记，再由 Lead/owner 裁决。
> **用途**：回答“Chorus 的 Event / Log / Audit、Protocol / Contract / Spec、Pipeline / Workflow / Trigger、Skill / Tool / Agent / Capability、Task / Run / Session / Work Item、Intent Contract / Decision / Design Doc 到底各是什么、边界在哪、现在到哪一步”。**当前项目没有单一概念权威源**（见审计）；本目录是第一份成体系的定义，替代“散落定义 + 同词异义”。
> **目标读者**：用户、Lead、所有成员、UI/运行时实现者、后续接任概念 owner 的维护者。
> **关联**：[`concept-audit.md`](concept-audit.md)（现状审计与冲突清单）、[`concept-registry.md`](concept-registry.md)（注册/准入/机器化）、[`../team/operating-model.md`](../team/operating-model.md)（组织模型）、[`../overview.md`](../overview.md)（运行态 overview）、[`../reference/glossary.md`](../../reference/glossary.md)（缩写与旧术语表）、[`../../AGENTS.md`](../../../AGENTS.md)（团队契约）、[`../../todo/decisions.md`](../../../todo/decisions.md)（裁决索引）。

## 0. 一页结论

1. **现状**：这些词散落在 5 类载体（契约文档、设计文档、运行时代码、`.chorus/` 数据文件、UI 设计），至少存在 **9 处同词异义、5 处异词同义**；没有任何一份文件给出完整定义 → **没有单一概念权威源**（证据见 [`concept-audit.md`](concept-audit.md) §2–§4）。
2. **本目录的定位**：概念**定义**的唯一权威（semantic authority）；事实源仍归各自文件（如 Event 的事实源是 `.chorus/metrics/events.jsonl`，不是本目录）。概念定义与事实源的关系是“地图 vs 领土”。
3. **六个概念组**：每组一个文件，给“是什么/不是什么/生命周期/输入输出/owner/存储与审计/关系/状态与证据”8 项。
4. **三层划分**：`产品运行时层`（用户可见的 Chorus 行为）、`开发治理层`（造 Chorus 的过程）、`UI 呈现层`（窗口里的可见物）；同一个中文词在不同层可能是不同对象（典型：Task、Decision、Session、Trigger）。
5. **硬规则**：**未在本目录登记的概念不得成为新的“正式名词”**；新增概念走 [`concept-registry.md`](concept-registry.md) 的准入；同词异义必须加限定词（如 `Trigger（UI 交互）` / `Trigger（治理触发）` / `Trigger（自动调度）`）。
6. **诚实边界**：本目录区分 `已实现` / `仅文档约定` / `规划中`，每项给证据；**不得**把规划写成现状。Chorus 概念注册表、概念 lint、运行时执行语义仍是**规划**。

## 1. 分层与关系

### 1.1 三层

| 层 | 范围 | 典型概念 | 事实源 |
|---|---|---|---|
| **L-R 产品运行时层** | Chorus 产品跑起来后用户/agent 看到的行为：命令、执行、事件、决策、会话 | Command、Run、Session（DSH）、Event、Runtime Decision、Trigger（自动）、Pipeline/Workflow（规划） | `src/**`、`.chorus/*.jsonl`、`src/daemon/README.md` |
| **L-G 开发治理层** | 造 Chorus 的过程：任务、契约、决策、审计、人员 | Work Item、Task、Run（基准）、Governance Decision、Contract、Protocol、Spec、Audit、Skill、Agent/Member | `AGENTS.md`、`todo/`、`team/`、`.chorus/metrics/`、`docs/**` |
| **L-U UI 呈现层** | Electron 壳里的可见物：屏/页/卡/触发 | Screen（Sessions/Decisions/Team）、UI Trigger、Page、Tab | `src/desktop/renderer/**`、`docs/design/brand/**` |

> **读法**：遇到一个词先问“哪一层”。`Task` 在 L-G 是任务板对象，在 L-R 是 `.chorus/tasks/board.jsonl` 的产品任务，在 L-U 是 Tasks 屏的一行——三者共享“工作单元”抽象，但不是同一个存储。

### 1.2 关系图（概念级，不是数据流）

```mermaid
flowchart TB
  subgraph GOV[L-G 开发治理层]
    WI[Work Item 工作项 D-xxx] -->|实例化为| T[Task 任务 task-NNN]
    T -->|指派/执行产生| RUN[Run 运行实例]
    RUN -->|使用| SES[Session DSH 会话]
    RUN -->|产生| EV[Event 事件]
    T -->|依据| CON[Contract 契约]
    CON --- PROTO[Protocol 协议]
    CON --- SPEC[Spec 规范]
    INTENT[Intent Contract 意图契约] -->|约束| T
    DD[Design Doc 设计文档] -->|论证/依据| CON
    DD -->|细化| INTENT
    DECG[Governance Decision 治理决策 D-xxx] -->|裁决| CON
    EV -->|被核对| AUD[Audit 审计]
    AUD -->|产出 finding| DECG
    SKILL[Skill 技能] -->|指导| T
    TOOL[Tool 工具] -->|被调用| RUN
    AGENT[Agent 执行者] -->|执行| RUN
    CAP[Capability 能力] -->|由 RUN/实现提供| USER[用户]
  end
  subgraph RT[L-R 产品运行时层]
    CMD[Command 用户命令] --> RUN2[Run 执行实例]
    RUN2 --> SES2[Session DSH 会话]
    RUN2 --> EVT[Event 事件]
    TRIGP[Trigger 自动调度/条件] --> PIPE[Pipeline 管道]
    TRIGP --> WF[Workflow 工作流]
    PIPE --> RUN2
    WF --> RUN2
    PROTO2[Protocol 传输/协作协议] -->|约束| CMD
    EVT --> LOGR[Log 诊断日志]
    EVT --> AUDR[Audit 审计]
    DECR[Runtime Decision 运行时决策请求] -->|由用户拍板| CMD
  end
  subgraph UI[L-U UI 呈现层]
    UIT[UI Trigger 交互触发] --> PAGE[Page/Tab]
    SCREEN[Sessions/Decisions 屏] --> RUN2
  end
```

> 关系语义：`实例化为` / `产生` / `依据` / `约束` / `核对` / `被调用` / `呈现`。图中 Policy/Mechanism 不在本版范围（已有 `.chorus/metrics.yaml` 权威）。

## 2. 概念总表（本目录权威定义）

| 概念（中/英） | 层 | 一组 | 状态 | 权威定义文件 | 事实源（不是本目录） |
|---|---|---|---|---|---|
| 事件 Event | L-R/L-G | 事实 | 已实现（最小） | [`event-log-audit.md`](event-log-audit.md) | `.chorus/metrics/events.jsonl`、`.chorus/runtime/slice-events.jsonl` |
| 日志 Log | L-R/L-G | 事实 | 部分实现 | [`event-log-audit.md`](event-log-audit.md) | `logs/`、`.chorus/daemon/chorusd.log`、`artifacts/**/*.log` |
| 审计 Audit | L-G | 事实 | 部分实现 | [`event-log-audit.md`](event-log-audit.md) | `scripts/export-dsh-transition.mjs --check`、评审抽样记录 |
| 协议 Protocol | L-R/L-G | 约束 | 分散实现 | [`protocol-contract-spec.md`](protocol-contract-spec.md) | `team/protocols.json`（缺）、`docs/conventions/review-protocol.md`、HTTP API |
| 契约 Contract | L-G/L-R | 约束 | 已实现（多实例） | [`protocol-contract-spec.md`](protocol-contract-spec.md) | `AGENTS.md`、`arch/*.cvn.yaml`、`src/contracts/` |
| 规范 Spec | L-G | 约束 | 已实现（文档级） | [`protocol-contract-spec.md`](protocol-contract-spec.md) | `docs/conventions/`、`docs/design/brand/frontend-system.md` |
| 管道 Pipeline | L-R（规划） | 机制 | 规划中 | [`pipeline-workflow-trigger.md`](pipeline-workflow-trigger.md) | 无产品对象；仅设计/外部引用 |
| 工作流 Workflow | L-R（规划） | 机制 | 规划中 | [`pipeline-workflow-trigger.md`](pipeline-workflow-trigger.md) | 无产品对象；DSH workflow 工具是宿主能力 |
| 触发器 Trigger | L-U/L-R/L-G | 机制 | 部分实现 | [`pipeline-workflow-trigger.md`](pipeline-workflow-trigger.md) | `src/desktop/renderer/shell/state/`（UI）、0018/0021 触发表（治理） |
| 技能 Skill | L-G | 主体/能力 | 规划中 | [`skill-tool-agent-capability.md`](skill-tool-agent-capability.md) | `docs/design/0013-*.md`（提议） |
| 工具 Tool | L-R | 主体/能力 | 已实现 | [`skill-tool-agent-capability.md`](skill-tool-agent-capability.md) | DSH SDK 工具、`send_message` 等 |
| Agent / 成员 Agent/Member | L-G/L-R | 主体/能力 | 已实现 | [`skill-tool-agent-capability.md`](skill-tool-agent-capability.md) | `list_agents`、`.chorus/workspace.json`、`src/runtime/` |
| 能力 Capability | L-R | 主体/能力 | 部分实现 | [`skill-tool-agent-capability.md`](skill-tool-agent-capability.md) | `docs/design/0003-capability-spike.md`、S1–S3 |
| 任务 Task | L-G/L-R | 工作单元 | 已实现（双模型） | [`task-run-session-workitem.md`](task-run-session-workitem.md) | 共享任务板、`.chorus/tasks/board.jsonl` |
| 运行 Run | L-G/L-R | 工作单元 | 已实现（多义） | [`task-run-session-workitem.md`](task-run-session-workitem.md) | `benchmarks/n1/results/`、`command-results.jsonl` |
| 会话 Session | L-R | 工作单元 | 已实现（多义） | [`task-run-session-workitem.md`](task-run-session-workitem.md) | `.chorus/runtime/*-session.json`、DSH `sessionId` |
| 工作项 Work Item | L-G | 工作单元 | 仅文档约定 | [`task-run-session-workitem.md`](task-run-session-workitem.md) | `todo/plan.md` 的 D 编号行 |
| 意图契约 Intent Contract | L-G | 约束 | 仅文档约定（门禁规划） | [`intent-decision-design.md`](intent-decision-design.md) | `docs/design/brand/intent-alignment.md` |
| 决策 Decision | L-G/L-R | 约束 | 已实现（两套） | [`intent-decision-design.md`](intent-decision-design.md) | `todo/decisions.md`、`.chorus/decisions.jsonl` |
| 设计文档 Design Doc | L-G | 约束 | 已实现 | [`intent-decision-design.md`](intent-decision-design.md) | `docs/design/00NN-*.md`、`docs/design/brand/**` |
| 定义存储 Definition Store | L-G/L-R | 约束 | **规划中**（提案 v0，T-0097/D-302） | [`definition-store-and-authority-migration.md`](definition-store-and-authority-migration.md) | 无（规划：`team/agent-framework/definitions.json`；现行分散于 workspace.json / manifest / agent-bindings / 角色规范） |

## 3. 命名规则（中英、禁用同义词）

1. **中文单义**：一个中文词只能对应本目录一个概念；需要细分时加括号限定（`协议（协作）`、`协议（传输）`、`协议（流程）`），不靠上下文猜。
2. **英文稳定**：概念名用单数、专名大写（Event/Log/Audit/Protocol/Contract/Spec/Pipeline/Workflow/Trigger/Skill/Tool/Agent/Capability/Task/Run/Session/Work Item/Intent Contract/Decision/Design Doc）；代码/文件/schema 用 kebab-case 或既有大小写约定（`events.jsonl`、`DecisionRecord`）。
3. **禁用/慎用同义词**（发现即按 §4 处理）：

| 不要这样说 | 应说 | 理由 |
|---|---|---|
| 事件日志 | **事件流**（Event Stream） | “日志”会与诊断日志混淆；事件是事实，不叫 log |
| 运行日志 | 诊断日志 / daemon 日志 | 同上；正式“运行日志”在 `docs/conventions/logging.md` 仍标注待实现 |
| 任务（无限定） | 开发任务 / 运行时任务 / 任务团队 | Task 跨三层，必须限定 |
| 运行 / run（无限定） | 基准运行 / 任务团队运行 / 一次命令执行（Command Run） | 现有 3 种含义（见审计） |
| session / 会话（无限定） | DSH 会话 / Sessions 屏 / UI 会话项 | UI 设计把 commandId 当 session，必须限定 |
| 决策（无限定） | 治理决策（D-xxx）/ 运行时决策请求 | 两套对象生命周期不同 |
| 协议（无限定） | 协作协议 / 传输协议 / 流程协议 | 4 种协议含义 |
| 契约 owner / 组织模型 | 见 `docs/architecture/team/` | 组织术语由 team 目录维护，本目录只引用 |

4. **禁用裸词**：`产物`（已由 lexicon 禁用，分别说开发成果/运行记录/研究成果）；`pipeline` 作动词/泛称（应说具体管道名）；`trigger` 单独出现（必须限定层级）。

## 4. 状态标记（每项必须标）

| 标记 | 含义 | 证据要求 |
|---|---|---|
| **已实现** | 产品/仓库里有代码/数据/真实运行证据 | 代码路径 + 测试或真实产物；不接受“设计文档说已做” |
| **仅文档约定** | 只有规范/提案/设计，无机器强制、无真实运行对象 | 文档路径 + 明确“未实现” |
| **规划中** | 有提案/任务，但对象不存在 | 提案路径 + 计划编号 |
| **能力在宿主** | DSH/宿主提供，Chorus 不拥有 | 外部依赖说明，不得算 Chorus 能力 |

> 铁律：同一条目状态变化必须更新证据；`已实现` 必须有至少一个 workspace 相对路径或真实运行输出。

## 5. 概念注册与治理（摘要）

- 新概念准入、schema、owner、版本、同词冲突处理、机器化路线见 [`concept-registry.md`](concept-registry.md)；
- 注册表仍是**文件登记**（`concept-registry.md` 的表格），Chorus 后续做 `concepts.jsonl` + `chorus concept lint` 属于规划；
- 概念定义与 `docs/reference/glossary.md` 的关系：glossary 保留“缩写/编号/旧词”速查；**完整定义以本目录为准**，glossary 不再扩写概念定义（避免双源）。

## 6. 与其他权威文件的关系

| 文件 | 关系 |
|---|---|
| `AGENTS.md` | 团队契约/不变量：本目录不得改写；概念只引用编号（不变量 Lx / 验收 Lx） |
| `docs/conventions/lexicon.md` | 项目层极简术语（开发团队/任务团队/运行/成果）：**与本文冲突时以 lexicon 的既有裁决为准**，本目录只补充概念定义 |
| `docs/reference/glossary.md` | 缩写/机制/编号速查；完整概念定义改为指向本目录 |
| `docs/architecture/team/` | 组织语义（角色/写域/契约 owner）；本目录不重复组织模型 |
| `.chorus/metrics.yaml` | 指标/机制开关唯一事实源；本目录不定义指标 |
| `todo/decisions.md` | 概念相关裁决（D-xxx）的索引；本目录不复制裁决正文 |

## 7. 索引

| 文件 | 内容 | 状态 |
|---|---|---|
| [`concept-audit.md`](concept-audit.md) | 现状审计：散落位置、同词异义/异词同义、无单一权威源、冲突清单 | 审计（提议） |
| [`event-log-audit.md`](event-log-audit.md) | Event / Log / Audit | 定义 v0 |
| [`protocol-contract-spec.md`](protocol-contract-spec.md) | Protocol / Contract / Spec | 定义 v0 |
| [`pipeline-workflow-trigger.md`](pipeline-workflow-trigger.md) | Pipeline / Workflow / Trigger | 定义 v0（多规划） |
| [`skill-tool-agent-capability.md`](skill-tool-agent-capability.md) | Skill / Tool / Agent / Capability | 定义 v0 |
| [`task-run-session-workitem.md`](task-run-session-workitem.md) | Task / Run / Session / Work Item | 定义 v0 |
| [`intent-decision-design.md`](intent-decision-design.md) | Intent Contract / Decision / Design Doc | 定义 v0 |
| [`definition-store-and-authority-migration.md`](definition-store-and-authority-migration.md) | Definition Store（定义存储）/ 唯一 declared 权威 / 迁移三段式 / `migratedFields` 白名单 / `approvalRef ≠ Decision` | 提案 v0（规划中） |
| [`concept-registry.md`](concept-registry.md) | 概念注册表 schema、准入、冲突、索引、机器化 | 机制 v0 |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-20 | 首版（team-architect，task-140）：分层/关系图/总表/命名规则/状态标记/注册摘要；六组概念分文件；审计独立成文。 |
| 2026-12-01 | 新增概念「定义存储 Definition Store」（team-architect，T-0097 / D-302 包 1）：总表与索引各增一行，状态标**规划中**；新增 `definition-store-and-authority-migration.md`（权威迁移三段式、`migratedFields` 白名单、`POLICY_DENIED`、四类状态、`approvalRef ≠ Decision`）。未改既有六组定义与命名规则；未改 `AGENTS.md`、产品代码或任何存储文件。 |
