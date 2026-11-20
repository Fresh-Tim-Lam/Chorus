# Event / Log / Audit（事实记录三概念）

> **状态**：定义 v0（2026-11-20，team-architect，task-140）；`已实现/仅文档/规划` 逐项标注。
> **用途**：把“发生了什么（事实）”“过程输出（诊断）”“核对（审计）”三类记录分开，避免用“日志/事件”互称导致指标、审计、UI 对不上账。
> **目标读者**：指标官、Lead、运行时/daemon/UI 实现者、审计者。
> **关联**：[`README.md`](README.md)、[`concept-audit.md`](concept-audit.md) §2.1、[`.chorus/metrics/README.md`](../../../.chorus/metrics/README.md)、[`../../conventions/logging.md`](../../conventions/logging.md)、[`../../../AGENTS.md`](../../../AGENTS.md) §5/§7.4/§7.5。

## 0. 一句话区分

- **Event（事件）**：**发生过的事实**，append-only、可由机器重算、指标与审计的原料；不表达“好坏”。
- **Log（日志）**：**过程输出**，用于诊断与排障；可被清理，**不是事实源**（同一件事可以有日志也可以没有）。
- **Audit（审计）**：**核对活动**，读取事实源、比对规则、产出 finding/报告；**不产生新事实**（除非登记为事件）。

## 1. Event（事件）

### 1.1 定义

> Event = 在某一时刻、由某一主体、对某一对象发生的**不可变状态变化/动作记录**；有唯一生产者、稳定 schema、可追加、可由消费者重放或聚合。

**是什么**：`task.created`、`task.claimed`、`task.completed`、`slice.worker.completed`、`daemon.started`、评审 verdict 事件、实验事件。
**不是什么**：
- 不是“日志文本”（无结构的人读输出）；
- 不是“审计结论”（审计是活动；审计发现可另发事件，但事件本身不是审计）；
- 不是“UI 卡片”（UI 只是事件的呈现）；
- 不是“计划/意图”（那是 Work Item/Intent Contract）。

### 1.2 必填字段（建议统一 schema）

| 字段 | 必填 | 说明 |
|---|---|---|
| `schema` | 是 | 建议 `chorus/event/v1`（当前各事件流未统一） |
| `id` | 建议 | 事件唯一 id（当前多由位置/序号隐含） |
| `ts` | 是 | 事件发生时间；统一 epoch ms（当前 `events.jsonl` 用 ms；部分文档/文件用 ISO，需统一） |
| `kind` | 是 | 稳定枚举（`task.created` 等）；新 kind 先登记 |
| `producer` | 是 | 生产者（模块/命令/daemon/成员）；不可缺 |
| `subject` | 建议 | 对象 id（task/command/decision…） |
| `actor` | 建议 | 触发者（member/user/system） |
| `data` | 否 | 小体量结构化载荷（大对象放 evidence 路径） |
| `severity` | 否 | 仅错误/告警事件使用 |
| `note` | 否 | 一句话；不支持多行长文（长文进 worklog/设计文档） |

### 1.3 现有事件流（事实）

| 事件流 | 生产者 | 状态 | 证据 |
|---|---|---|---|
| `.chorus/metrics/events.jsonl` | `src/metrics/event-log.ts`、B0-1 CLI、任务状态变化 | **已实现**（最小） | `.chorus/metrics/README.md`；`src/metrics/README.md` |
| `.chorus/runtime/slice-events.jsonl` | `src/runtime/slice-events.ts`（S3-3c 切片） | **已实现** | `src/runtime/README.md`（`slice.started`…`slice.completed`） |
| `.chorus/daemon/daemon-events.jsonl` | daemon 生命周期/恢复 | **已实现** | `src/daemon/README.md`（启动/停止/复用/恢复） |
| `team/trajectory/<member>/task-*.jsonl` | 团队插件轨迹（工具调用/读写/门禁） | **已实现（宿主插件）** | `team/trajectory/`；`docs/design/0013` §2 |
| 评审/quorum 事件 | `src/review/`（骨架） | **规划中** | `src/review/README.md` 状态=骨架 |
| 实验事件 | `docs/experiments/` + `.chorus/metrics.yaml` | **仅文档约定** | `.chorus/metrics/README.md`（机制事件 kind） |

### 1.4 生命周期

```text
产生（状态变化/动作） → 追加（append-only，禁止改写） → 消费（指标/审计/UI/迁移） → 归档/切片（不删除）
纠错：不修改旧行；追加 correction/supersedes 事件，并写明原因
```

**owner**：事件流的写入模块 owner（任务事件=Lead/任务板 owner；切片事件=runtime owner；daemon 事件=daemon owner）；**schema owner=指标官/Lead**（当前空缺，Lead 代）。
**存储/审计**：`.chorus/**`（gitignored 运行数据；部分事件日志入库用于基线）；只追加、不重写；报告引用事件必须给路径与 sha 或行号。

### 1.5 当前冲突与缺口（可执行修法）

1. **kind 双命名**：`task.created` 与 `task_created` 并存（`.chorus/metrics/README.md` 自述）→ 建映射表 + 规定新写入方只允许 `task.*`；旧 kind 只读兼容。
2. **字段双命名**：`agent` 与 `owner` 并存 → 新事件统一 `actor`（或 `owner`），旧字段映射。
3. **时间格式**：`events.jsonl` 用 epoch ms，部分设计与轨迹用 ISO → 事件统一 ms；显示层再格式化。
4. **多事件流无统一入口**：无 `chorus events` 命令、无事件总线 → 规划（见 [`concept-registry.md`](concept-registry.md) §5）。
5. **UI 卡被叫“事件”** → UI 层改称“事件卡/阶段摘要卡”，事件仅指数据行。

## 2. Log（日志）

### 2.1 定义

> Log = 为了**诊断/排障/过程留痕**而写出的连续文本或结构化输出；可清理、可滚动、可脱敏，**不承诺可重算，也不是审计事实源**。

**是什么**：`logs/` 调试日志、daemon `chorusd.log`、`artifacts/**/gate-*.log`、命令 stdout/stderr 采集、启动诊断 tail。
**不是什么**：不是 Event（无稳定 schema、不保证完整/有序）；不是 dispatch-log（那是派发流水/事件流）；不是 worklog（那是叙事知识，见 skill-tool 文档）；不是审计报告。

### 2.2 子类（必须限定）

| 子类 | 定义 | 现状 | 证据 |
|---|---|---|---|
| 诊断日志 Diagnostic Log | 调试/失败原因/退出码 | **已实现（ad-hoc）** | `docs/conventions/logging.md`；`logs/`（gitignore） |
| 守护进程日志 Daemon Log | `chorusd` 生命周期/启动错误 | **已实现** | `.chorus/daemon/chorusd.log`（`src/daemon/README.md`） |
| 门禁/命令日志 Gate/Command Log | 构建/测试/真实命令输出证据 | **已实现（artifacts）** | `artifacts/**/gate-*.log`（任务 evidence） |
| 正式运行日志 Runtime Log | 产品“一次运行”的结构化日志 | **规划中** | `docs/conventions/logging.md` §3“待实现” |
| 叙事工作日志 Worklog | 执行者写“为什么/教训/下一步” | **规划中** | `docs/design/0013`（`team/worklog/` 提议） |

### 2.3 纪律

- 不写密钥/个人敏感信息；失败可见（退出码/输入摘要/原因，不变量 L6）；
- 日志可清理；需要长期证据的必须已在任务板登记 evidence 或转成 Event/Report；
- 报告引用日志给 workspace 相对路径；**不得只写“日志显示正常”**；
- 日志不得被当成事实源计算指标（指标只能从 Event 重算）。

## 3. Audit（审计）

### 3.1 定义

> Audit = 按规则**核对**事实源（Event/文件/代码/数据）与声明/契约是否一致的活动；产出 findings/报告；审计本身**不改事实**（修复是另一个动作，另记 Decision/Event）。

**是什么**：漂移审计（A1–A8）、评审抽样复核、协议注册表审计、迁移一致性 `--check`、review 10% 抽样、慢审计（slow-leader 月度核对 overview）。
**不是什么**：不是 Log（审计不是过程输出）；不是 Event（审计是活动，不是事实行）；不是“检查清单文档本身”（那是 Spec/Checklist）；不是“作者自检”（自评不算审计）。

### 3.2 审计类型与现状

| 审计 | 输入 | 输出 | 现状/证据 |
|---|---|---|---|
| 漂移审计 A1–A8 | dispatch-log/任务板/commit/版本 | `chorus audit` findings | **规划中**（`AGENTS.md` §5） |
| 迁移一致性审计 | 冻结 manifest vs 当前源 | `--check` 退出码/漂移列表 | **已实现**（`scripts/export-dsh-transition.mjs --check`） |
| 评审抽样审计 | 评审 verdict/payload | 复核结论 | **仅文档约定**（`docs/conventions/review-protocol.md` §9，M4 未启用） |
| 协议注册表审计 | `team/protocols.json` | `protocol_result:"audit"`/drift | **能力在宿主**（插件 v9；项目 registry 未配置） |
| 月度慢审计 | `docs/architecture/overview.md` vs 源 | 漂移登记 | **仅文档约定**（`docs/fast-leader/README.md`） |
| 组织/结构审计 | 任务板/roster/文档 | 审计报告 | **已实现（人工文档）**；本目录 `team-organization-audit.md`、`src-module-layout-audit.md` |

### 3.3 生命周期与输出

```text
触发（定时/里程碑/事件/人工） → 收集事实（只读） → 按规则比对 → 产出 findings（位置/证据/严重度/建议）
→ 登记（任务/决策/报告） → 修复（另一动作） → 复审（可重跑，结果可复现）
```

**owner**：审计活动 owner（漂移审计=Lead；评审抽样=评审协调员；慢审计=slow-leader；组织审计=team-architect）；**审计规则**（Spec）owner 见 [`protocol-contract-spec.md`](protocol-contract-spec.md)。
**存储/审计**：审计报告入库（`docs/architecture/*-audit.md` 或评审目录）；审计运行记录若需要可发 Event；**审计不得静默改事实**（修复必须走 Decision/提交）。
**硬规则**：审计必须**有可复现命令/路径**；结论引用作者自评无效；找不到证据时写“未证明”，不得写“通过”。

## 4. 三者关系（一张表记牢）

| 维度 | Event | Log | Audit |
|---|---|---|---|
| 回答 | 发生了什么 | 过程输出是什么 | 声明与事实是否一致 |
| 结构 | 稳定 schema | 自由/半结构 | 规则 + findings |
| 可变性 | 只追加，不改写 | 可清理/滚动 | 只读输入，产出报告 |
| 是否事实源 | **是**（原料） | 否 | 否（核对者） |
| 能否重算指标 | 是 | 否 | 不适用（审计可重跑） |
| 典型路径 | `.chorus/metrics/events.jsonl` | `logs/`、`artifacts/**/*.log` | `docs/architecture/*-audit.md`、`chorus audit`（规划） |
| owner | 写入模块 owner + schema owner | 写入模块 owner | 审计执行者 + 规则 owner |

> 一句话：**Event 是“账本”，Log 是“行车记录仪的临时录像”，Audit 是“查账”**。查账时看账本和发票，不看临时录像；临时录像可清理，账本不行。

## 5. 与相邻概念的关系

- Event 与 Task/Run/Session：一次 Run/Session 会产生多条 Event（如 `task.claimed`、`slice.worker.completed`）；Event 不拥有生命周期，只记录变化。
- Event 与 Evidence：Evidence 是“产物路径 + hash”（不变量 L3），不一定是 Event；Evidence 可被 Event 引用（`data.evidence`）。
- Audit 与 Decision：审计 finding 通常导致 Decision（修复/接受风险），Decision 记在 `todo/decisions.md`（治理）或 `.chorus/decisions.jsonl`（运行时），审计报告本身不是 Decision。
- Log 与 worklog：worklog 是叙事知识（规划，0013），Log 是诊断输出；两者都不作事实源。

## 6. 争议/待裁决

| # | 问题 | 建议 |
|---|---|---|
| Q1 | `ts` 统一 epoch ms 还是 ISO？ | 事件统一 ms；展示层格式化 |
| Q2 | `agent` / `owner` / `actor` 三选一？ | 新事件用 `actor`（member/user/system），兼容旧字段 |
| Q3 | 是否允许“UI 事件卡”继续叫事件？ | 不；改“事件卡/阶段摘要卡”，事件只指数据行 |
| Q4 | 审计报告是否入库（当前 `*-audit.md` 在 docs/architecture）？ | 保持入库；但必须进索引并标日期/范围/复现命令 |
| Q5 | `chorus audit` 何时实现？ | Chorus 规划 P1（AGENTS §5 A1–A8）；先做 A1–A3/A7 最小集 |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-20 | 首版（task-140）：Event/Log/Audit 定义、schema 建议、现有事件流清单、生命周期、冲突与争议。 |
