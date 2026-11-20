# 概念现状审计（2026-11-20）

> **状态**：审计（team-architect，task-140）；只读，不改任何权威文件。
> **用途**：在给定义之前，先证明“这些概念现在散落、同词异义、没有单一权威源”，并把冲突编号化，供 [`README.md`](README.md) 与 [`concept-registry.md`](concept-registry.md) 处置。
> **目标读者**：用户、Lead、所有成员、后续概念 owner。
> **关联**：[`README.md`](README.md)、[`concept-registry.md`](concept-registry.md)、[`../team/operating-model.md`](../team/operating-model.md)、[`../../reference/glossary.md`](../../reference/glossary.md)、[`../../conventions/lexicon.md`](../../conventions/lexicon.md)。

## 1. 审计方法

| 项 | 值 |
|---|---|
| 时间 | `2026-11-20T14:25+08:00` |
| 代码状态 | `git rev-parse --short HEAD` = `a150337`（工作区有未提交的前端改动，不影响本次审计） |
| 范围 | `AGENTS.md`、`docs/**`、`todo/**`、`team/**`、`.chorus/**`、`src/**`、`package.json`、`benchmarks/**` |
| 方法 | 按 6 组关键词全文检索 + 读取权威 README/schema/数据文件；只做词义审计，不评价实现质量 |
| 局限 | 检索是抽样式而非全量语义分析；`dist/`、`node_modules/`、`.refs/` 不计入（生成/外部）；`research/archive/` 只记“外部旧词”，不作现状 |

## 2. 每个词的散落位置（证据）

### 2.1 Event / Log / Audit

| 词 | 出现位置（节选） | 实际含义 |
|---|---|---|
| Event 事件 | `.chorus/metrics/README.md`（`events.jsonl`，`task.created`…）；`src/metrics/README.md`（event-log 已实现）；`.chorus/runtime/slice-events.jsonl`（`slice.started`…，`src/runtime/README.md`）；`.chorus/daemon/daemon-events.jsonl`（`src/daemon/README.md`）；`team/trajectory/*.jsonl`（工具级事件，0013 §2）；`docs/design/0006`（“研发过程写成事件”）；`docs/design/brand/frontend-sessions.md`（把 UI 卡也叫“结构化事件”） | **5 种**：任务事件、切片事件、守护进程事件、轨迹事件、UI 展示卡 |
| Log 日志 | `docs/conventions/logging.md`（`logs/`、正式运行日志待实现）；`team/dispatch-log.jsonl`（派发“日志”）；`.chorus/daemon/chorusd.log`；`artifacts/**/gate-*.log`；`docs/design/0013` 的 **worklog**（叙事日志）；`.chorus/metrics/events.jsonl` 在 metrics README 被称“事件日志”；`docs/working/` 工作笔记 | **4 种**：诊断日志、派发流水、叙事 worklog、事件流的误称 |
| Audit 审计 | `AGENTS.md` §5 `chorus audit`（A1–A8，规划）；`docs/conventions/review-protocol.md` §9（10% 抽样审计）；`docs/fast-leader/README.md`（slow-leader 月度审计）；`scripts/export-dsh-transition.mjs --check`（漂移审计，已实现）；`team_protocol_list` 的 `protocol_result:"audit"`；`docs/architecture/src-module-layout-audit.md`、`team-organization-audit.md` | **4 种**：对账检查（过程）、审计报告（文档）、抽样复核（评审）、插件审计事件 |

### 2.2 Protocol / Contract / Spec

| 词 | 出现位置（节选） | 实际含义 |
|---|---|---|
| Protocol 协议 | `team/protocols.json`（插件 v9 协议注册表，**当前缺失**）；`docs/conventions/review-protocol.md`（评审流程协议）；`src/daemon/README.md` 的 HTTP API（传输协议）；`docs/design/0018` C0–C4（消息通道规则）；`src/runtime/README.md` 错误分类 `protocol`（解析/协商错误） | **5 种**：协作协议、流程协议、传输协议、通道协议、错误类别 |
| Contract 契约 | `AGENTS.md`（团队契约）；`docs/design/0018` §2.1 提到的 `mission contract`（计划）；`docs/design/brand/intent-alignment.md`（Intent Contract）；`arch/README.md` + `arch/*.cvn.yaml`（图示契约）；`src/contracts/`（DTO/协议形状）；`docs/architecture/team/contract-owners.md`（契约 owner） | **6 种**：团队契约、任务团队契约（规划）、意图契约、架构图示契约、模块 DTO、owner 责任 |
| Spec 规范 | `AGENTS.md` §1（“涌现层规则”）、`docs/conventions/*`（规范性规范）、`docs/design/brand/frontend-system.md`（设计规范）、`docs/requirements/*`（需求规则） | 至少 **2 种**：强制契约型规范、描述型设计规范；仓库里没有以 “Spec” 为正式对象名的文件 |

### 2.3 Pipeline / Workflow / Trigger

| 词 | 出现位置（节选） | 实际含义 |
|---|---|---|
| Pipeline 管道 | `docs/working/2026-11-19-user-note-skill-research-team.md`（“工作 pipeline”）；`docs/design/0017`（AOCI “governed pipeline”）；`docs/design/0012`/`src/document/UPSTREAM.md`（Memoria “render pipeline”）；`research/archive` 的“旧 pipeline 产物”（外部） | **3 种**：用户设想的研发管道、AOCI 索引管道、渲染管道；**Chorus 产品没有 Pipeline 对象** |
| Workflow 工作流 | `package.json`/`pnpm-lock.yaml` 的 `@deepseek-ai/dsh-workflow`、`dsh-tool-workflow`（**宿主能力**）；`docs/design/0014`（SE 知识团队分析“开发协作流程”）；`docs/working/...user-note`（工作 pipeline/workflow 的泛称）；`docs/guides/collaboration.md`（协作流程） | **3 种**：DSH workflow 工具、SE 分析对象（流程）、用户对研发流程的泛称；Chorus 产品无 Workflow 对象 |
| Trigger 触发器 | `docs/design/brand/frontend-main-state.md`（`type Trigger = {`，UI 有向触发，**已实现**）；`docs/design/0018` §2.3/§3.2（快/慢 leader 白名单触发，P0 人工）；`docs/design/0021` §4.2/§5.1（辩证触发表）；`docs/design/0013`（skill 的 `trigger:` 条件）；`docs/slow-leader/README.md`（“用户 trigger”） | **5 种**：UI 交互触发、治理触发、辩证触发、skill 触发条件、人工/用户触发 |

### 2.4 Skill / Tool / Agent / Capability

| 词 | 出现位置（节选） | 实际含义 |
|---|---|---|
| Skill 技能 | `docs/design/0013`（`team/skills/` **规划**，skill 卡字段/晋升）；`docs/design/0019`（`human-facing-translation` skill 卡）；本会话宿主注入的 DSH 技能目录（**宿主能力**，非仓库资产）；`docs/working/2026-11-19-user-note`（“skill 规范”） | **3 种**：Chorus 团队技能卡（规划）、DSH 宿主技能、能力泛称 |
| Tool 工具 | DSH 工具（`read`/`write`/`send_message`…，宿主）；`spawn_teammate` 的 `tool_filter`；`tool/` 目录（vendored Covenant kit，`arch/README.md`）；`src/runtime/` “工具桥”；`artifacts` 里的工具调用证据 | **2 种**：agent 可调用工具接口、外部套件目录；`tool/` 与 Tool 同形异义 |
| Agent | DSH agent runtime（`@deepseek-ai/dsh`，`src/runtime/`）；开发团队成员（`list_agents`、`.chorus/workspace.json`）；任务团队 worker（S3-3c 单 worker）；fast/slow leader（以 session 实现）；subagent | **4 种**：运行时实例、开发成员、任务 worker、角色（以 agent 实现） |
| Capability 能力 | `docs/design/0003` C1–C10（must-have 产品能力）；S1–S3 切片（产品能力）；`todo/plan.md` D58 “Chorus 内建能力层”（IndexService 等内部服务）；`docs/design/0013` “能力 #4/#5…”（领导人能力） | **3 种**：产品能力、内部服务层、个人能力 |

### 2.5 Task / Run / Session / Work Item

| 词 | 出现位置（节选） | 实际含义 |
|---|---|---|
| Task 任务 | 共享任务板（`team_task_*`，task-NNN）；`.chorus/tasks/board.jsonl`（产品 B0-1，`StoredTask`）；`src/tasks/README.md` 的 `TaskDefinition`/`TaskState`（基准模型）；`todo/plan.md` 工作项（D-xxx）；`AGENTS.md` task class（`doc`/`code-small`…） | **4 种**：开发团队任务、产品任务、基准任务、任务类；另有“任务团队” |
| Run 运行 | `docs/conventions/lexicon.md`（“运行 = 任务团队的一次执行”）；`benchmarks/n1/results` + `pnpm bench:n1 --runs 3`（基准运行）；`docs/design/brand/frontend-sessions.md`（`commandId 作为 P0 run`）；`src/runtime/README.md` 的 `session.run(prompt)`（DSH 单轮 API）；daemon “启动恢复” | **4 种**：任务团队运行、基准运行、命令执行、DSH 单轮调用 |
| Session 会话 | `.chorus/runtime/lead-session.json`/`worker-session.json`/`slow-leader-session.json`（DSH sessionId）；`src/runtime/README.md`；`docs/design/brand/frontend-sessions.md`（**Sessions 屏**，列表项其实是 command/run）；`src/daemon` “启动恢复”；DSH `session.run`；成员 child session | **4 种**：DSH 会话、成员会话、UI Sessions 屏、UI 列表项（command） |
| Work Item 工作项 | `todo/plan.md` 的 `## 后续工作项`（D20–D35…）；`docs/requirements/scenarios.md`（plan 工作项）；`docs/design/0018`（“plan 工作项”） | **仅 1 种**：治理层计划条目（D-xxx）；**没有运行时对象** |

### 2.6 Intent Contract / Decision / Design Doc

| 词 | 出现位置（节选） | 实际含义 |
|---|---|---|
| Intent Contract 意图契约 | `docs/design/brand/intent-alignment.md`（v1.1，字段/门禁/确认 UI）；`docs/design/brand/frontend-inventory.md`（UI-46 规划）；`docs/design/brand/README.md` | **1 种**：实现前用户确认的意图/范围契约；**仅文档 + 原型演示，门禁规划** |
| Decision 决策 | `todo/decisions.md` 的 D-xxx（治理决策）；`.chorus/decisions.jsonl` + `src/daemon/decisions/`（运行时决策请求：pending/resolved/cancelled，用户 resolve）；`AGENTS.md` L10 提交 trailer `Decision:/Why:`；UI Decisions 屏 | **3 种**：治理决策、运行时决策请求、提交内决策记录 |
| Design Doc 设计文档 | `docs/design/00NN-*.md`（ADR/提案）；`docs/design/brand/**`（设计规范）；`docs/design/README.md`（索引）；`docs/reference/architecture.md`（草案） | **2 种**：决策/提案文档、设计规范；与 Spec 边界不清 |

## 3. 同词异义清单（C-01…C-12）

| # | 词 | 异义 | 严重度 | 建议 canonical 拆分 |
|---|---|---|---|---|
| C-01 | 事件 Event | 任务事件 / 切片事件 / daemon 事件 / 轨迹事件 / UI 卡 | 高 | `Event`（事实流统一抽象）+ `Event Stream`（按生产者限定：task/slice/daemon/trajectory） |
| C-02 | 事件格式 | `task.created` vs `task_created`；字段 `agent` vs `owner`（`.chorus/metrics/README.md` 明确“迁移期并存”） | 高 | 一份 schema + 版本；旧 kind 映射表；新写入方只允许一种 |
| C-03 | 日志 Log | 诊断日志 / 派发流水 / worklog / 事件流误称 | 高 | `Log`（诊断，可清理，不作事实源）与 `Event Stream`（事实）分离；`worklog` 归叙事 |
| C-04 | 审计 Audit | 对账检查 / 审计报告文档 / 抽样复核 / 插件审计行 | 中 | `Audit`（活动）+ `Audit Report`（产物）+ `Audit Log`（append-only 记录） |
| C-05 | 协议 Protocol | 协作 / 流程 / 传输 / 通道 / 错误类别 | 高 | 加限定词：`Protocol（协作）`、`Protocol（流程）`、`Protocol（传输）`；错误类别改名或标 namespace |
| C-06 | 契约 Contract | 团队契约 / 任务团队契约（规划）/ Intent Contract / 架构图示契约 / DTO / owner 责任 | 高 | 保留 `Contract` 为总类；实例必须有 `Contract kind` 与事实源路径 |
| C-07 | 决策 Decision | 治理 D-xxx / 运行时决策请求 / commit trailer | 高 | `Governance Decision`（D-xxx）与 `Runtime Decision Request` 两个限定词 |
| C-08 | 运行 Run | 任务团队运行 / 基准运行 / 命令执行 / DSH 单轮 | 高 | `Task-Team Run` / `Benchmark Run` / `Command Run` / `Session Turn` |
| C-09 | 会话 Session | DSH session / 成员 session / UI Sessions 屏 / UI 列表项（command） | 高 | `DSH Session`（上下文实例）与 `Sessions Screen`（UI）；UI 列表项改称 `Run`/`Command` |
| C-10 | 触发器 Trigger | UI 触发 / 治理触发 / 辩证触发 / skill 触发 / 用户触发 | 高 | 加限定词：`Trigger（UI 交互）`/`Trigger（治理）`/`Trigger（自动化）`；skill 用 `Trigger Condition` |
| C-11 | 工作项/任务 | Work Item（D-xxx）/ Task（task-NNN）/ 运行时任务 / 基准任务 | 中 | 按层限定；Work Item 只用于治理计划 |
| C-12 | 规范/设计文档 | 强制规范 / 设计规范 / 提案 / ADR | 中 | `Spec`（规范性）vs `Design Doc`（提案/论证）；ADR 作为 Design Doc 子类 |

## 4. 异词同义清单（D-01…D-06）

| # | 不同词 | 同一含义 | 建议 |
|---|---|---|---|
| D-01 | 事件 / 事件日志 / 事件流 / 流水 / trajectory | “发生了什么”的事实记录 | canonical `Event Stream`；`trajectory` 是 `Event Stream` 的一种生产者 |
| D-02 | 契约 / 规范 / 协议 / 约定 | 多方可依赖的规则 | 保留三者区分（见 protocol-contract-spec），但必须写明“这是契约/协议/规范” |
| D-03 | 决策 / 拍板 / 裁决 / resolution | 做出选择 | `Governance Decision` 用“裁决/决策”；运行时用“拍板/`resolution`” |
| D-04 | 运行 / 执行 / run / 一次运行 | 一次执行实例 | canonical `Run`（限定前缀）；“运行”在中文本目录定义中保留 |
| D-05 | 会话 / session / 线程（UI） | 连续上下文 | `DSH Session`（上下文）；UI 用“Sessions 屏/会话屏”，列表项是 Run |
| D-06 | 工作项 / 任务 / 条目 / 任务卡 | 待办单元 | 治理层用 `Work Item`（D-xxx），执行层用 `Task`（task-NNN），UI 显示“任务”时标层 |

## 5. “目前没有单一概念权威源”的证据

1. **没有任何文件给出完整定义**：`docs/reference/glossary.md` 自称“缩写/编号/术语速查”，只覆盖机制/编号，不定义 Event/Log/Audit、Pipeline/Workflow/Trigger 等；且其“开发团队 = 用户 + Lead”已与当前 9 人 roster 不一致（该文件自身就是证据：速查表也会漂移）。
2. **同一词在多处各自定义**：`Event` 至少 5 处、`Log` 4 处、`Protocol` 5 处、`Trigger` 5 处、`Session` 4 处（§2）；没有一处声明自己是权威。
3. **同词异义已被文档承认但未处理**：`.chorus/metrics/README.md` 明确写 `task.created` / `task_created`、`agent` / `owner` “迁移期两种并存”，但无映射表、无版本切换计划。
4. **概念被写进不同层却不标注层**：`Command`/`Run`/`Session` 在 UI 设计、runtime、lexicon 三处含义不同（§2.5），读者无法从词本身判断层。
5. **文档索引不覆盖概念**：`docs/README.md` 没有“概念”条目；`docs/architecture/README.md` 之前无 concepts 目录；`docs/reference/glossary.md` 不在 docs 主索引的“概念定义”位置。
6. **规划与现状混写**：0013 的 skill、0018 的 trigger、Intent Contract 门禁、Pipeline 等均为提议/规划，但文档中常以“机制/能力”口吻出现；无统一状态标记。

> 结论：**“没有单一概念权威源”是事实，不是修辞**。本目录的出现是为了补这个缺口，而不是再增加一份同义文档；因此必须同时提供注册/准入/冲突机制（见 [`concept-registry.md`](concept-registry.md)），否则会变成第 6 处散落定义。

## 6. 与既有术语体系的关系（不推翻，只收敛）

- `docs/conventions/lexicon.md` 的“开发团队/任务团队/运行/三类成果”是**项目层裁决**，本目录不推翻；只在其上补“概念定义”，并建议把 lexicon 的“运行”明确为 `Task-Team Run`。
- `docs/reference/glossary.md` 继续保留**缩写/编号/机制**速查；概念定义改为指针到本目录（避免双源）。
- `docs/design/*` 是**设计提案/决策**，不是概念定义；本目录引用它们的结论，但不复制论证。
- `AGENTS.md` 的 Lx/验收 Lx/机制 Mx 编号不动；概念不新增编号体系，只加限定词与注册表 id。

## 7. 审计结论（给 Lead 的 5 条）

1. 概念现状：**9 处以上同词异义、6 处异词同义、无单一权威源**（§3–§5）；高频高危词是 Event/Log、Protocol、Decision、Run/Session/Trigger。
2. 最危险的不是“术语丑”，而是**同一数据文件被不同层用不同词解释**（例：UI Sessions 把 `commandId` 叫 session/run，而 runtime 的 session 是 DSH 上下文）；会导致实现/评审/审计对不上账。
3. 事件格式已经出现**双写并存**（metrics README），建议优先做“单一 schema + 迁移映射”，这是概念治理里唯一已产生真实数据的技术债。
4. 规划词（Pipeline/Workflow/Skill/Work Item/Intent Contract）必须强制加 `规划中` 标记，禁止在汇报/文档中当现状；本目录已按状态表执行。
5. 概念治理不能只靠本文件：必须落注册表 + 准入 + 冲突处理 + 后续机器化（[`concept-registry.md`](concept-registry.md)），并指定 owner（建议 team-architect 维护定义，Lead 确认，各域 owner 提供事实源）。

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-20 | 首版审计（team-architect，task-140）：6 组词的散落位置、12 项同词异义、6 项异词同义、无单一权威源的 6 条证据、5 条结论。 |
