# Task / Run / Session / Work Item（工作单元四概念）

> **状态**：定义 v0（2026-11-20，team-architect，task-140）。四个概念**都有真实数据，但没有统一模型**：Task 有双模型、Run 有三义、Session 有四义、Work Item 只有文档。本文给“将来必须怎么分”的可执行定义 + 现状。
> **用途**：回答“工作项、任务、运行、会话”的层级与边界，解决 UI 把 `commandId` 叫 run/session、runtime 把 DSH 上下文叫 session、lexicon 把任务团队执行叫“运行”的混用。
> **目标读者**：Lead、任务板/运行时/UI 实现者、审计者。
> **关联**：[`README.md`](README.md)、[`concept-audit.md`](concept-audit.md) §2.5、[`../../conventions/lexicon.md`](../../conventions/lexicon.md)、[`.chorus/tasks/README.md`](../../../.chorus/tasks/README.md)、[`src/tasks/README.md`](../../../src/tasks/README.md)、[`src/runtime/README.md`](../../../src/runtime/README.md)、[`../../design/brand/frontend-sessions.md`](../../design/brand/frontend-sessions.md)、[`../../../todo/plan.md`](../../../todo/plan.md)。

## 0. 一句话层级

```text
Work Item（治理计划，D-xxx）
   └─ Task（可执行工作单元，task-NNN / T-xxx）
        └─ Command（用户/系统请求，C-xxxx，仅产品运行时）
             └─ Run（一次执行实例：基准运行 / 命令执行 / 任务团队运行）
                  └─ Session（DSH 会话上下文，sessionId）
                       └─ Event（事实行）
```

> 读法：**Work Item 是“想做什么”，Task 是“分配给谁做”，Command/Run 是“实际怎么跑”，Session 是“用哪个上下文跑”，Event 是“跑出了什么事实”。**

## 1. Work Item（工作项）

### 1.1 定义

> Work Item = **治理层计划条目**：来自 todo/需求/决策，有编号、优先级、依赖、验收口径；它还不是可指派任务，只是“计划中的事”。

**是什么**：`todo/plan.md` 的 `D20–D35`、`D45–D47` 等工作项（`## 后续工作项：…`）；`docs/requirements/scenarios.md` 里“plan 工作项”；决策/需求里的待办条目。
**不是什么**：不是 Task（没有 owner/写域/执行状态）；不是 Decision（决策是已作出的选择）；不是 Issue（仓库未用 Issue 工作流）；不是运行时对象。

### 1.2 生命周期与字段

```text
候选（需求/决策产生） → 计划（进 todo/plan.md，有 D 编号/优先级/依赖/验收） → 转化（拆成 Task） → 关闭（全部子 Task 完成或取消）
```

| 字段 | 说明 |
|---|---|
| id | `D-xxx`（plan 编号）/ `D20` 等；必须唯一 |
| 来源 | chronicle 用户原话 ID / 决策 D 编号 / 提案文档 |
| 优先级 / 依赖 | P0/P1/P2；`依赖` 指向其他 D/任务 |
| 验收 | 可观察结果（不写“做好”） |
| owner | todo-curator（起草/维护）+ Lead（定稿） |

**现状**：**仅文档约定**（`todo/plan.md`）；无运行时对象、无机器校验（编号/依赖人工维护）。**证据**：`todo/plan.md` §“后续工作项”；`docs/requirements/scenarios.md` S11。

## 2. Task（任务）

### 2.1 定义

> Task = **可执行、可指派、可验收的工作单元**：有 owner、写域、验收标准、证据、状态；完成必须留证据（不变量 L3）。

**是什么**（当前两套模型 + 一套基准模型）：

| 模型 | 载体 | 字段/状态 | 状态 | 证据 |
|---|---|---|---|---|
| 开发团队任务板 | 共享任务系统（`team_task_*`，task-NNN） | id/title/description/owner/writeScopes/blockedBy/status/evidence/domain/workKind | **已实现（宿主插件）** | `team_task_list`/`team_snapshot` |
| 产品持久任务板（B0-1） | `.chorus/tasks/board.jsonl`（`StoredTask`） | id/title/acceptance/writeScopes/evidence/status/revision/attempts/ownerId | **已实现（部分）** | `.chorus/tasks/README.md`、`src/tasks/task-store.ts` |
| N1 基准任务 | `benchmarks/n1/tasks.jsonl`（`TaskDefinition`/`TaskState`） | id/class/title/evidence/writeScopes/scenario | **已实现（基准夹具）** | `src/tasks/README.md`、`benchmarks/n1/README.md` |

**不是什么**：不是 Work Item（Task 可执行/有 owner）；不是 Command（Task 是开发/产品工作单元，Command 是用户请求）；不是 Run（Task 是“要做的事”，Run 是“做的一次”）；不是 task class（`doc`/`code-small`… 是分类标签，不是对象）。

### 2.2 生命周期

```text
created（建任务，带 owner 或 unassigned_reason） → ready（依赖清零） → claimed（CAS，写域不重叠） → in-progress
  → completed（证据 + 契约更新 + 记忆卡） → reopened（返工） / released（释放） / deleted（仅治理，留审计）
```

- **完成硬条件**：evidence（workspace 相对路径，可加 sha256）；跨域借调需 return_notes；契约变更需 owner 批准；
- **owner**：Lead（建/派/验收）+ 任务 owner（执行）+ 评审（独立 verdict）。

### 2.3 现状与冲突

- 双模型并存是**有意切片**：基准要可复现（内存+虚拟时钟），B0-1 要跨进程（JSONL+真实时间）；收敛方向 B3（`src/tasks/README.md`）。
- **字段不一致**：产品板 `title/acceptance`，基准 `TaskDefinition(id/class/...)`，DSH 板 `subject/description`——同叫 Task 但字段不同；引用时必须说“哪个板”。
- **未实现**：租约/心跳/写域阻塞（B0-3）；任务类强制（B0-1 未含 class/domain）。

## 3. Run（运行/执行实例）

### 3.1 定义

> Run = **一次执行实例**：某个 Trigger/Command/Task 启动的一次执行，有 run id、开始/结束、状态、产生的 Event/证据；同一定义可重跑多次，每次一个 Run。

**是什么**（当前 3 个真实子类）：

| 子类 | 定义 | 载体/证据 | 状态 |
|---|---|---|---|
| `Benchmark Run` | 基准的一次执行（`--runs 3` 的每一次） | `benchmarks/n1/results/`、`pnpm bench:n1` | **已实现** |
| `Command Run` | 一条用户命令的一次执行（dispatch→completed/failed） | `.chorus/command-results.jsonl`；UI Sessions 用 `commandId` 当 run id | **已实现** |
| `Task-Team Run` | 任务团队的一次执行（lexicon 的“运行”） | 无运行时对象（任务团队未实现） | **规划中** |
| `Session Turn` | DSH session 的一次 `run(prompt)` 单轮 | `src/runtime/README.md`（`session.run`） | **已实现（内部 API）** |

**不是什么**：不是 Task（Run 是执行，Task 是要做的事）；不是 Session（Session 是上下文容器，一个 Run 可能跨/换 Session）；不是“运行日志”；不是“任务团队”（Run 是团队的一次执行，不是团队）。

### 3.2 生命周期与字段（建议统一）

```text
created（由 Trigger/Command/Task 启动） → running → completed / failed / interrupted / cancelled
```

| 字段 | 说明 |
|---|---|
| runId | 唯一；当前只有 `commandId`/基准 run 序号，**无统一 runId** |
| runKind | `benchmark` / `command` / `task-team` / `session-turn` |
| triggerRef | 触发它的 Trigger/Command/Task id |
| startedAt/endedAt/durationMs | 时间 |
| status | running/completed/failed/interrupted/cancelled |
| sessionRefs | 参与的 DSH sessionId（可多个） |
| events/evidence | 产生的 Event 范围/证据路径 |
| owner | 执行者/负责人 |

**现状缺口**：无统一 `runId`、无 Run 注册表；UI 的 “run” 实际是 `commandId`；daemon 启动恢复只能按 `command-results` 推导 interrupted——**这是“无统一 Run 模型”的直接代价**。

## 4. Session（会话）

### 4.1 定义

> Session = **DSH 会话上下文实例**：一个持久化/可恢复的 LLM 对话上下文（`sessionId`），有 provider/model/dshHome、消息历史、可 resume；它是 Run 可使用的上下文容器。

**是什么**：
- **Lead Session**：`.chorus/runtime/lead-session.json`（快 leader 上下文，S3-3b-2 持久恢复）；
- **Worker Session**：`.chorus/runtime/worker-session.json`（S3-3c 单 worker）；
- **Slow Leader Session**：`.chorus/runtime/slow-leader-session.json`（按需审查）；
- **成员 child session**：`spawn_teammate` 创建的成员会话（宿主插件管理）；
- **UI Sessions 屏**：呈现 run/command 列表与事件流的**界面**（不是 Session 对象）。

**不是什么**：不是 UI 屏（屏叫 `Sessions Screen`）；不是 Run（一个 Session 可被多个 Run 复用/恢复；一个 Run 可换 Session）；不是成员（成员有身份/角色，Session 是上下文）；不是“聊天记录”（记录是 Event/消息，Session 是上下文状态）。

### 4.2 生命周期与存储

```text
create（新会话） → run（一轮或多轮） → persist（sessionId 落盘） → resume（下次恢复） / fallback（失败则新会话，如实标 resumed=false）
```

- **存储**：`.chorus/runtime/*-session.json`（gitignored）；DSH session log 在 dshHome（外部）；
- **审计**：`resumed`/`resumeReason` 写入 CommandResult；**不伪造恢复**（S3-3b-2 明确 fallback 不假装记住）；
- **owner**：runtime owner（实现）+ Lead（快 leader session 使用）。

### 4.3 现状与冲突

- 已实现 DSH session + 三类持久 session 文件；UI Sessions 屏已实现（D-092：42 files/255 tests）。
- **冲突**：UI 设计把 `commandId` 当 run/session，把“一次命令执行”叫 Session；runtime 的 Session 是 DSH 上下文。同一词跨层 → 必须限定：`DSH Session` / `Sessions Screen` / `Command Run`。
- **规划**：P1 暴露 transcript/实时 phase（需只读 API，frontend-sessions §12）；多 Session 并存（6 角色）未做。

## 5. 四者对比（判定表）

| 维度 | Work Item | Task | Run | Session |
|---|---|---|---|---|
| 层 | 治理计划 | 治理/产品工作单元 | 执行 | 上下文 |
| 标识 | D-xxx | task-NNN / T-xxx | runId（当前缺失） | sessionId |
| 是否有 owner | todo-curator/Lead | Lead 指派 + owner | 执行者 | runtime/Lead |
| 是否有写域 | 否 | 是 | 否（继承 Task/Command） | 否 |
| 生命周期 | 候选→计划→转化→关闭 | created→…→completed/reopened | created→running→completed/failed | create→run→persist/resume |
| 事实源 | `todo/plan.md` | 任务板（两套） | 运行记录（三套） | `.chorus/runtime/*-session.json` |
| 现状 | 仅文档 | 已实现（双模型） | 已实现（三义，无统一） | 已实现（四义，需限定） |

## 6. 命名建议（必须限定）

| 场景 | 应写 | 不要写 |
|---|---|---|
| 开发计划条目 | Work Item / 工作项 `D-xxx` | 任务（无限定） |
| 开发团队任务 | 开发任务 / `task-NNN` | 任务（无限定） |
| 产品任务板任务 | 产品任务 / `T-xxx` | 任务（无限定） |
| 一次基准执行 | Benchmark Run | 运行（无限定） |
| 一次用户命令执行 | Command Run / `commandId` | Session / run（无限定） |
| 任务团队一次执行 | Task-Team Run | 运行（无限定） |
| DSH 上下文 | DSH Session / `sessionId` | 会话（无限定） |
| UI 屏 | Sessions Screen / Sessions 屏 | Session |

## 7. 争议/待裁决

| # | 问题 | 建议 |
|---|---|---|
| Q1 | 是否引入统一 `runId`（命令/基准/任务团队共用）？ | 建议 P1 引入，先由 daemon 生成 `run-xxxx`，兼容 `commandId` 查询 |
| Q2 | UI Sessions 列表项改叫 Run 还是 Command？ | 建议 UI 层面叫 **Run**（一次运行），数据层字段仍是 `commandId` |
| Q3 | Task 双模型何时收敛？ | 按 `src/tasks/README.md`：B3 统一；P0 不并行新增第二个模型 |
| Q4 | Work Item 是否要进任务板？ | 不；Work Item 是治理计划，转成 Task 才进任务板（避免两套状态） |
| Q5 | Session 文件是否要入库？ | 不；gitignored；需要审计的是 sessionId + resumed 结果，不是上下文全文 |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-20 | 首版（task-140）：Work Item/Task/Run/Session 定义、层级、双模型/三义/四义现状、命名建议、争议。 |
