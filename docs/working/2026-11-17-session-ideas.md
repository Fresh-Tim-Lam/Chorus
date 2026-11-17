# 2026-11-17 会话想法规范化笔记（B0 自举 / Leader 能力 / Covenant / 过渡团队 / N1）

> **用途**：把 2026-11-17 会话中关于 B0 自举、DSH 过渡开发团队、Leader 组织能力矩阵、Covenant 开发循环、术语极简、当前团队事实与 N1 垂直切片结果的想法整理成结构化笔记，供 Lead 在长会话/上下文压缩后恢复上下文，并作为升级 ADR/决策/任务的候选输入；2026-11-17 晚追加"集体判断与记忆卫生"（§2.10）与"B0-1 完成与独立评审"（§2.11）。**不是决策源**：正式结论以 [`todo/decisions.md`](../../todo/decisions.md)、[`todo/plan.md`](../../todo/plan.md)、[`../design/`](../design/README.md) 为准。
> **目标读者**：Lead、用户、后续承接 B0 / Covenant 任务的成员、docs-curator 后续维护者。
> **关联**：[`ideas.md`](ideas.md)（想法索引）、[`README.md`](README.md)（本目录职责）、[`../design/0006-bootstrap-development.md`](../design/0006-bootstrap-development.md)、[`../design/0007-leader-capabilities.md`](../design/0007-leader-capabilities.md)、[`../design/0008-covenant-development-loop.md`](../design/0008-covenant-development-loop.md)、[`../design/0009-collective-judgment-and-memory-hygiene.md`](../design/0009-collective-judgment-and-memory-hygiene.md)、[`../conventions/lexicon.md`](../conventions/lexicon.md)。
> **状态**：工作笔记（非权威；2026-11-17 整理，来源与核验见 §6）。

## 1. 会话背景

- **会话日期**：2026-11-17（Asia/Shanghai）。
- **基线 commit**：`git rev-parse HEAD` = `506f5f0f156a0f0e81c5d1ac3573ed975284c95f`（`docs: define leader capabilities, DSH transition team and Covenant development loop`）。
- **本次相关提交**：`2eac01c`（0006 自举开发提案）、`74cd438`（术语极简）、`d83d581`（integration smoke 通过 + 研究线）、`506f5f0`（0007 Leader 能力 / 0008 Covenant 开发循环）、`665013e`（工作笔记提交）、`e01c3bd`（B0-1 持久任务板通过独立评审 + 0009/工作笔记提交）。
- **当前 HEAD**：`e01c3bd`（2026-11-17 晚，B0-1 独立评审通过后的提交）。
- **工作区状态**：`e01c3bd` 已提交 B0-1、0009 与本目录工作笔记；当前仅 `team/dispatch-log.jsonl` 等 Lead 维护项未提交，提交由 Lead 统一处理。
- **后续追加**：2026-11-17 晚用户提出"多声音淹没少数 / 白熊效应与垃圾记忆"，见 §2.10（0009 已随 `e01c3bd` 提交）；同晚 B0-1 完成并过独立评审，见 §2.11。
- **本目录维护者**：docs-curator（DSH 过渡期文档辅助成员，domain=docs，写域 `docs/working/`；Lead 裁决 2026-11-17，见 §2.8）。
- **笔记范围**：默认覆盖会话中与 B0 / 组织 / Covenant / 术语 / N1 相关的想法；实现细节以 `src/` 与 `benchmarks/` 为准，本笔记只留要点与链接。

## 2. 已规范化想法

### 2.1 自举开发范式：B0 → B1 → B2 → B3

- **一句话**：先用 Chorus 雏形开发 Chorus（B0 种子），再让开发团队作为任务团队跑在 Chorus 上（B1 狗粮），然后用研发过程指标自迭代（B2），最后产品化（B3）。研发过程本身就是一次可重算的运行。
- **来源**：[`0006-bootstrap-development.md`](../design/0006-bootstrap-development.md)（状态：采纳，accepted，2026-11-17）；提交 `2eac01c`；决策 [D-018](../../todo/decisions.md)。

| 阶段 | 目标 | 关键点 | 验收（原文要点） |
|---|---|---|---|
| B0 种子（当前） | 让 Chorus 能承载一个最小任务团队 | 持久任务板、DSH worker 产品化、事件日志 + 开发报告、上下文 handoff、研发事件 schema | 一个真实开发任务由 Chorus 任务板承载，agent 在独立 session 完成，产出代码 + 测试 + 报告；中途手工触发一次 handoff 并恢复成功 |
| B1 元团队 v0 | 开发团队作为一个任务团队跑在 Chorus 上 | 3 角色起步：Lead（调度/验收）、Implementer（写代码）、Reviewer/Researcher（独立评审/调研）；`run_kind: dev` 与产品/研究运行分开 | 3 个真实开发任务完成，有 review、有证据、有研发过程指标 |
| B2 自迭代 | 用研发过程指标调 Chorus 策略/拓扑/机制 | 先建 ≥10 个开发任务基线；一次只改一个变量、预注册、固定窗口、可回滚 | 结论回灌 `src/` 与 `.chorus/`，保留回滚 |
| B3 产品化 | 外部任务团队 + 研究任务团队 + 多租户 | 权限、预算、UI；元团队只保留最小核心 | 外部任务团队/研究任务团队跑在 Chorus 上 |

- **研发过程指标**（0006 §4）：流动 / 质量 / 上下文 / 成本 / 协作 / 知识六类；反作弊规则：不排名个人、聚合到任务/团队/阶段、指标只用于改系统。
- **本会话状态**：已采纳（D-018）。B0 五项能力在 `plan.md` 中对应 B0-1～B0-4，**均未开始**；0006 §6 还有 3 项待用户确认（见冲突 C-04）。

### 2.2 B0 五项能力：把 Lead 的组织能力外置到磁盘

- **核心判断**：B0 不是做产品功能，而是做「Lead 的组织能力的外部载体」；上下文一压缩，只存在于一个会话里的任务分解/派发/验收/记录就会丢失。
- **来源**：[`0007-leader-capabilities.md`](../design/0007-leader-capabilities.md) §1；[`0006`](../design/0006-bootstrap-development.md) §3；提交 `506f5f0` / `2eac01c`。

| B0 能力 | 内容 | 保住的 Leader 能力 | plan.md 任务 |
|---|---|---|---|
| 持久任务板 | 跨 session：创建、认领、租约/心跳、完成、重开、证据 | 任务分解、验收定义、写域、派发、状态恢复 | B0-1（未开始） |
| 产品化 DSH worker | session 即 agent，独立 workspace、超时、审批、事件 | 把 agent 变成可替换执行器 | B0-2（未开始） |
| 事件日志 + 报告开发视图 | 任务/过程/产出/指标覆盖开发任务 | 观察、复盘、验收证据 | B0-3（未开始） |
| 上下文 handoff | 预算/压缩时触发新 session + 记忆卡 | 长任务上下文交接，抗 compaction | B0-4（未开始） |
| 研发事件 schema | `dev.task.*`、`dev.commit`、`dev.review`、`dev.test`、`dev.decision`、`dev.context.*`、`dev.handoff` | 组织记忆，不靠聊天 | B0-3 |

- **映射说明**：0006 把"事件日志 + 报告"与"研发事件 schema"分列为两项，plan.md 合并为 B0-3 一项交付，计数为 4 个任务；本笔记按 plan.md 口径登记（不修改 plan，见冲突 C-08 的轻微漂移项）。
- **当前状态**：N1 侧的 `event log` / `task board` / `report` 已有实现（`src/metrics/event-log.ts`、`src/tasks/task-board.ts`、`src/report/`），但属于运行侧能力；研发事件 schema、handoff、跨 session 持久化尚未做。

### 2.3 DSH 过渡开发团队：Lead + Implementer + Reviewer，不照搬 DSH 组织模型

- **一句话**：B0 阶段用 DSH Agent Teams 做**执行器**（session 运行时），组织语义（角色、任务、写域、验收、记录）由 Chorus 账本/事件/报告承载；MVP 后按能力检查表搬家。
- **来源**：0007 §3–§4、§6；提交 `506f5f0`；决策 D-018（执行修订）、D-013（集群原生 orchestrator）。

**计划中的过渡团队编制（0007 §4 原始编制）**

| 角色 | 人数 | 职责 | 写域（0007 原文） |
|---|---|---|---|
| Lead | 1 | 分解、派发、验收、记录、人类接口 | `team/`、`todo/`、`docs/`、`.chorus/` |
| Implementer | 1 | 实现 B0/MVP 任务；带测试与证据 | `src/`、`tests/`、`scripts/` |
| Reviewer/Researcher | 1 | 独立评审、测试复核、必要文献/资料 | `.chorus/reviews/`、`docs/reviews/`（代码只读） |

> 实际成员与最终写域见 §2.8；2026-11-17 晚已全部 spawn（dev-implementer / dev-reviewer + docs-curator 文档辅助）。

- **运作规则**：不建 DSH 子 agent 树，三人平铺，Lead 通过任务与消息协调；每轮先写任务卡（目标/验收/写域/证据）再 spawn/派发；权威记录 = `team/dev-ledger.jsonl`（B0 先落最小版）+ `team/dispatch-log.jsonl`，DSH 任务板只作执行提示；同一时刻只允许一个成员写 `src/`；reviewer 不改代码只出 verdict；人类 gate 保留在改核心调度/安全策略、删除、发版、改 schema 之前。
- **不照搬 DSH 的 7 条理由**（0007 §3）：单根会话 + subagent 树把组织结构绑死在宿主；`maxActiveSubagents=8` / `maxDepth=1` 是宿主参数不是组织模型；任务变更不唤醒 idle agent；不自动释放 owner 会出幽灵 owner；任务板只读不能当组织契约；无独立 cwd 会写域冲突；宿主 UI 即组织视图。→ Chorus 对应做法：roster/roles 定义团队、调度器主动 wake + lease、任务板可写 + 事件化、每 agent 独立 workspace + write_scopes、报告从事件生成。
- **本会话状态**：原则已由 D-018 生效；**编制已落地**——`plan.md` D0-1 已完成（2026-11-17：dev-implementer / dev-reviewer 已 spawn；docs-curator 为文档辅助成员；C-02 全部 resolved）；D0-2（`team/dev-ledger.jsonl`）仍待确认（C-07）。

### 2.4 Leader 组织能力矩阵（12 项，当前 1 ✅ / 6 🟡 / 5 ❌）

- **来源**：0007 §2（2026-11-17 核验）；提交 `506f5f0`。**状态：检查用，待用户确认后转 ADR**。
- **12 项能力**：① 任务分解 ② 派发/调度 ③ 权限/写域 ④ 上下文供给 ⑤ 上下文交接 ⑥ 评审/验收 ⑦ 失败恢复 ⑧ 组织记忆 ⑨ 观察/复盘 ⑩ 预算/资源 ⑪ 权威/身份 ⑫ 决策/升级。
- **现状结论**：只有 #9 观察/复盘 ✅（运行报告已有）；6 项 🟡（#1 #3 #6 #8 #10 #12）；5 项 ❌（#2 #4 #5 #7 #11）。所以现在不能"搬家"，先用 DSH 过渡团队开发 MVP，同时把 B0 能力补上。
- **复核提示**：矩阵写于同日，N1-5（integration_smoke 3/3）与 N1-1（runtime 预算 loader）证据在其后落地，部分 🟡 项的"临时 harness 证据 vs 产品化实现"需要区分（见冲突 C-05）。

### 2.5 DSH → Chorus 搬家检查表与回滚

- **来源**：0007 §5；提交 `506f5f0`。
- **规则**：搬家前逐项打勾；**任何一项没有 Chorus 实现或明确人工桥接，就不搬**。
- **12 项检查**：任务板持久化；任务卡含 acceptance/evidence/write_scopes/deps；claim/lease/heartbeat + stall 释放；调度器能 wake idle worker；写域冲突 claim 前阻塞 + 事件；task brief 可由事件/文档生成；handoff 可手工触发并恢复；至少 1 次真实独立评审 verdict；研发事件覆盖任务/提交/测试/评审/决策；报告能看开发任务/时间线/产出/研发指标；worker 强制超时/token 预算；spawn/retire/策略变更有人类 gate 与记录。
- **步骤**：冻结 DSH 新 spawn → 导出任务账本/事件/证据/记忆卡 → 在 Chorus 重建 roster 与任务 → 双跑 1 个任务对照 → 通过后切换 → 保留 1 周回滚窗口。
- **回滚条件**：任务丢失、写域冲突、验收证据缺失、成本超预算。
- **本会话状态**：检查表 12 项均未勾选（0007 文档内为未勾选状态；B0 能力多数未实现），搬家步骤未开始。

### 2.6 Covenant 驱动开发循环 C0–C4（提议）

- **一句话**：把架构/组织/流程写成可校验的语义契约（`.cvn`），任务带 `cvn_refs`，变更走 `check/diff/patch-check/apply/index/adr` 门禁；Covenant 只管架构契约，不替代任务板/调度/指标。
- **来源**：[`0008-covenant-development-loop.md`](../design/0008-covenant-development-loop.md)（状态：提议，待用户确认）；提交 `506f5f0`；决策 D-019（提议）；D-015（Covenant 边界：不进产品核心、不 fork、独立 CLI/MCP 调用）。

| 循环 | 内容 |
|---|---|
| C0 建模 | 变更前先读契约；新任务在 `.cvn` 中落到节点/流程步骤；生成架构简报 `pnpm covenant ai brief <doc>`（外部 CLI，路径待定）；模型缺失/过时先提架构补丁，不直接改代码 |
| C1 任务化 | 任务卡增加 `cvn_refs` / `architecture_change` / `write_scopes` / `acceptance` / `evidence`；图上批注可直接转任务；任务事件 `dev.task.created` 带 `cvn_refs` |
| C2 变更与门禁 | `check` → `diff`（breaking 分级）→ `patch-check` → `apply` → `index`（FRAS）→ `adr` → `modules/granularity` → 测试/评审/人类 gate；`architecture_change: true` 但 `.cvn` 未更新 ⇒ 拒绝合并；breaking ⇒ 人类 gate + 回滚方案 |
| C3 记录与评审 | 报告附看板快照、`diff`、批注状态、FRAS 变化；Reviewer 看"代码 + 契约 diff + 证据"；事件 `dev.architecture.changed` / `dev.annotation.resolved` / `dev.diff.breaking` |
| C4 迁移与自迭代 | 搬家时把组织图与任务流写入 `organization.cvn.yaml` / `development-flow.cvn.yaml`；组织/拓扑每次变更更新图并跑 `check` |

- **三个契约文件**（先最小）：`arch/chorus.cvn.yaml`（C4 容器/组件，机器门禁 `check`）；`arch/development-flow.cvn.yaml`（任务生命周期，结构校验 + 语义评审）；`arch/organization.cvn.yaml`（角色/写域/人类 gate，语义看板，不假装机器强制）。
- **边界**：Covenant 不是任务板/调度器/指标库；不 fork、不嵌入（AGPL-3.0 外部调用）；组织图不是机器可执行权限；不追求"全图"，先 C4 容器/组件 + 开发流程，组织图最后加。
- **与 Covenant 相关的研发指标**：架构漂移数、看板覆盖率（有 `cvn_refs` 的任务占比，目标 ≥90% 在搬家检查表）、批注年龄、breaking 门禁率、FRAS 覆盖率、文档一致性。
- **本会话状态**：提议（D-019 待用户确认）；`arch/` 当前只有 `README.md`，尚无 `.cvn.yaml`；`plan.md` C0-1/C0-2 标"待确认"。Covenant 接入触发条件未定（见冲突 C-06）。

### 2.7 术语极简：两团队、一产品、三记录

- **来源**：[`lexicon.md`](../conventions/lexicon.md)；提交 `74cd438`；决策 D-017（生效 2026-11-17）。
- **词表**：Chorus（产品/运行时）｜开发团队（造 Chorus，当前 = 用户 + Lead + docs-curator）｜任务团队（Chorus 运行时承载的 agent 组合，当前没有）｜运行（任务团队的一次执行）｜开发成果（源码/文档/决策/测试/契约）｜运行记录（一次运行的事件/报告/工作区文件/证据）｜研究成果（论文/综述/复现报告/研究基准）。
- **三条用法规则**：① "团队"只有两种：开发团队 / 任务团队；"研究团队"必须写全"研究任务团队（计划中）"；"项目团队"是禁用词。② Chorus 不是团队，运行也不是团队。③ 不用裸词"产物"，分别说开发成果 / 运行记录 / 研究成果，汇报时标明类别。
- **与 DSH Agent Teams 的关系**：DSH Agent Teams 是宿主提供的过渡工具；它产生的成员与任务不是 Chorus 的开发团队/任务团队，"除非明确声明这是临时测试运行"。
- **本会话状态**：已生效；"当前事实"段已按 Lead 裁决 2026-11-17 更新（C-01 resolved），见 §2.8。

### 2.8 当前团队事实（2026-11-17）

- **当前团队**（来源：[`AGENTS.md`](../../AGENTS.md) 头部、[`lexicon.md`](../conventions/lexicon.md) §当前事实、[`team/dispatch-log.jsonl`](../../team/dispatch-log.jsonl) spawn 行；核验于 2026-11-17 晚）：**开发团队（DSH 过渡）= 用户 + Lead + docs-curator + dev-implementer + dev-reviewer**；无其他常驻成员。
  - docs-curator：文档辅助（domain=docs，写域 `docs/working/`）；
  - dev-implementer：实现（domain=core，写域 `src/`、`tests/`）；
  - dev-reviewer：独立评审（domain=review，写域 `.chorus/reviews/`）；
  - 以上 DSH 成员均属开发团队，**不是任务团队**。
- **Lead 写域**：`docs/` 正式文档（`docs/working/` 除外，归 docs-curator）、`team/`、`todo/`、`.chorus/`（AGENTS §2/§7.3 已对齐，C-03 resolved）。
- **没有运行中的任务团队**；integration smoke 的 3 个 DSH session 是一次测试运行，跑完即销毁（来源：lexicon；experiment-log）。
- **研究任务团队尚未 spawn**；`research/roster.md` 是编制与写域，不是成员表（来源：lexicon；`research/README.md`）。
- **DSH 过渡团队编制**：0007 的计划角色已全部落地——Lead + dev-implementer + dev-reviewer，外加 docs-curator 文档辅助（spawn 行：2026-11-17T13:04 / 13:16）；`plan.md` D0-1 已完成（2026-11-17）。
- 详细核验表见 §3。

### 2.9 N1 垂直切片通过：orchestration 3 runs + integration_smoke 3/3

- **来源**：提交 `d83d581`；[`experiment-log.md`](../experiments/experiment-log.md) EXP-001；[`n1-experiment-protocol.md`](../experiments/n1-experiment-protocol.md) §10；N1 结果目录。
- **事实**：orchestration 档同 seed 重跑 3 次事件序列可复现，completed 11/12（RS-02 按场景拒绝认领），G31=0；integration_smoke 真实 DSH 3 sessions 完成 3/3 任务（DOC-01 / CS-01 / RV-01），证据可验证，acceptance 全 true。
- **EXP-001 状态**：`decided` —— **N1 垂直切片 accept**；`integration_baseline`（12 任务真实基线）**未跑**，团队真实 baseline 仍为 `null`；**不声称任何机制收益**（M1/M3/M4/M5/M6 全 off，M2 只采集）。
- **报告路径**：integration smoke → `benchmarks/n1/results/2026-11-17T12-29-39-314Z-integration-smoke/report.html`；orchestration O1 → `benchmarks/n1/results/2026-11-16-orchestration-o1/report.html`（两个文件均已核验存在，2026-11-17）。
- **证据路径**：见 §6.2 证据表。

### 2.10 2026-11-17 追加：集体判断与记忆卫生（多声音淹没少数 / 白熊效应）

- **证据路径/来源**：用户 2026-11-17 会话提出；设计文档 [`0009-collective-judgment-and-memory-hygiene.md`](../design/0009-collective-judgment-and-memory-hygiene.md)（状态：提议 proposed，2026-11-17，待用户确认；**已随 `e01c3bd` 提交**）；本笔记只记录与链接，**不改** 0009 / AGENTS / review-protocol 等正式文档。
- **用户原话要点**：① "团队里多个人根据相似的依据进行论证，'声音'盖过少数，有时会让正确判断被淹没。" ② "越强迫自己不要想某事，就越容易想；对垃圾记忆的处理手段是**彻底删除**，不是打标记；团队可以专门有人负责垃圾桶文件夹的管理和清理维护。"

**现象一：相似依据的多声音淹没少数**

- **机制**：不是"人多错"，而是**证据相关性**——多个 agent 共享同一来源/同一 prompt/同一模型偏见时，票数 ≠ 独立证据；讨论顺序、表达自信、消息长度会放大"音量"，但都不是正确性证据；多数派一旦形成，少数派会自我审查（沉默螺旋）。
- **设计约束**（0009 §1）：① 按**独立证据根**计数，不按人头/消息数（同一来源的多个复述合并为一个证据根）；② **先独立、后讨论**（先各自写 verdict 与理由，再看他人结论）；③ **保留少数派报告**（少数意见、反例、未解释证据必须进入最终记录）；④ **红队角色**（至少一人构造反方论证与反例，不以"同意"为产出）；⑤ **多数票不定义真**（Lead/人类 gate 依可复核证据与检查单，多数票只是信号）；⑥ 反模式：把"大家都同意"写成"已验证"、用人数/消息数当证据强度、同一模型/同一上下文多次复述算多票。
- **指标**（M2 只测、不作门禁）：独立证据根多样性；少数派意见存活率（是否进入最终记录）；相关票占比（同来源票 / 总票）；结论翻转率 / 事后被推翻率；自信度与正确率偏差（overconfidence）。

**现象二：白熊效应与垃圾记忆**

- **机制**："不要想 X"会在 prompt/记忆里反复出现 X，等于持续注入；"标记为忽略/废弃"仍留在检索/注入路径，模型仍可能看到并受其影响；真正有效的是**从可注入记忆中移除**，审计层只留不可注入的摘要（hash/reason/actor/time），并让删除不可逆。
- **设计约束**（0009 §2）：① **可注入记忆 vs 审计账本分离**（memory cards / traces / scratchpads / 检索索引中的垃圾物理删除；event log / decisions / ADR append-only 且永不注入，删除事件只记 `hash/reason/actor/time`）；② **禁止"忽略/不要想"进入 prompt**（不写"不要使用 X""忘记 X"；直接移除 X，并用正向任务说明替代）；③ **垃圾桶目录** `.chorus/trash/`（不可被检索/注入）+ 默认 TTL 7 天（可配置）+ 删除审计；④ **专门角色 `memory-janitor`**（support 生态位：垃圾桶日常管理、过期清理、删除审计、验证检索/注入路径不含 trash、维护"应删/不可删"清单、每周报告）；⑤ **白熊效应防护**：prompt 组装器不得生成"不要想/不要用"否定指令，正确动作是删除 + 替换上下文。
- **角色与写域**（0009 §3）：`dev-reviewer` → `.chorus/reviews/`（红队反例，不参与多数投票）；`memory-janitor`（计划）→ `.chorus/trash/`、`.chorus/memory/`（清理记录）；`docs-curator` → `docs/working/`（不删正式记录）。memory-janitor **不删** decisions/ADR/event log/源码。
- **指标**（M2 只测）：注入中的过期/废弃项数（目标 0）；垃圾桶平均停留时长、清理延迟；删除后重现率（目标 0）；否定式 prompt 指令数（目标 0）。

**对机制的影响（0009 §4）**

- **M3 痕迹**：新增 `visibility: trash` 不是方案——trash 必须移出检索/注入索引；痕迹过期进 trash，再彻底删除；注入器只读 active。
- **M4 共识**：默认仍 `off`；若未来启用，必须支持独立证据根、先独立后讨论、少数派报告、红队；禁止简单多数票决定事实；没有这些前置条件，M4 不得从 `off` 进入 `measure` 之外的状态。
- **M2 适应度**：上述指标先只测、不排名个人；相关票/多声音不是正面指标。

**开放问题（待用户/Lead 确认，0009 §5）**

1. 两条设计约束是否写进 AGENTS §7.5/§7.6（涉及契约，需确认）；
2. `.chorus/trash/` 的 TTL（建议 7 天）与清理频率（建议每周）；
3. `memory-janitor` 是固定角色还是由 docs-curator 兼任；
4. 是否允许 `dev-reviewer` 兼任红队（本轮倾向先这样，避免再增成员）。

- **关联想法**：[`ideas.md`](ideas.md) I-017（多声音淹没少数）、I-018（白熊效应/垃圾彻底删除/trash janitor）；升级建议见 §7。

### 2.11 B0-1 完成与独立评审（2026-11-17 晚）

- **结果**：B0-1「最小持久任务板 + `chorus task` CLI」通过独立评审并提交：commit `e01c3bd`（`feat: pass B0-1 persistent task board after independent review`）。门禁基线：`pnpm test` **4 files / 19 tests**（task-store 13）；`typecheck` / `build` / `test` / `check` 全通过（复审亲跑，2026-11-17）。
- **独立评审链路**（review 文件：[`.chorus/reviews/B0-1-review.md`](../../.chorus/reviews/B0-1-review.md)、[`.chorus/reviews/B0-1-review-r2.md`](../../.chorus/reviews/B0-1-review-r2.md)；任务 task-3 → task-6 → task-7 → task-8）：
  1. **首轮评审**（task-6，dev-reviewer）verdict = **request-changes**：F1（必须修）并发 lost-update——`TaskStore` last-write-wins、无跨进程互斥；确定性探针显示 stale claim 双成功、owner 覆盖、seq 重复，stale create 同 id 覆盖导致任务丢失。另有 F2 重复 complete 拒绝原因误报、F3 退出码分类不一致、F4 `src/tasks/README.md` 与 `StoredTask` 不一致。
  2. **修复**（task-7，dev-implementer）：create/claim/complete 加跨进程互斥 **`board.lock`**（`openSync(lock,'wx')` 原子创建、有界重试、stale 锁 rename 抢占、token 防误删），**取得锁后重新加载 board 再校验/写入**（锁内重读，消除 stale 实例覆盖）；补跨实例回归测试；修 F2/F3/F4。
  3. **复审**（task-8，dev-reviewer）verdict = **approve**：8 进程并行 claim 仅 1 成功、6 进程并行 create 无重复 id/丢任务、旧反例探针复跑通过、锁语义（超时/抢占/异常释放）实测通过；无必须修项。
- **残余风险 → B0-1b 候选**（复审 §5 的 R1–R6 + 首轮遗留）：崩溃残留锁恢复时延（默认锁超时 2s < stale 判定 10s）；>10s 操作可能被 stale 抢占；读侧不取锁的极限一致性；`board.lock` 未 gitignore；`task-store.ts` 已达 300 行上限需拆分；evidence 存在性未校验；board 与 events 两文件非原子；`task-board`/`task-store` 双状态机收敛；lease/心跳/reopen 归 B0-1b/B0-3；跨机器/网络文件系统不在 B0-1。
- **边界**：M4 未启用；复审 approve 仅代表独立评审通过，不等于 Lead 的验收 L0–L6 亲跑；B0-1 最终验收结论由 Lead 记录。
- **来源**：commit `e01c3bd`；`.chorus/reviews/B0-1-review.md` / `B0-1-review-r2.md`；任务板 task-3 / task-6 / task-7 / task-8；[`AGENTS.md`](../../AGENTS.md) §4 门禁基线（4 files / 19 tests）；[`plan.md`](../../todo/plan.md) B0-1 / B0-1b / D0-1 行（2026-11-17 更新）。

## 3. 当前团队事实核验表

| 事实 | 内容 | 证据 | 时效/备注 |
|---|---|---|---|
| 开发团队规模 | **用户 + Lead + docs-curator + dev-implementer + dev-reviewer**，无其他常驻成员 | [`AGENTS.md`](../../AGENTS.md) 头部；[`lexicon.md`](../conventions/lexicon.md) §当前事实；[`team/dispatch-log.jsonl`](../../team/dispatch-log.jsonl) spawn 行 | ✅ 2026-11-17 晚核验 |
| Lead 写域 | `docs/` 正式文档（`docs/working/` 除外，归 docs-curator）、`team/`、`todo/`、`.chorus/` | lexicon §当前事实；[`AGENTS.md`](../../AGENTS.md) §2/§7.3；0007 §4 | ✅ 已对齐（C-03 resolved） |
| 任务团队 | 无运行中的任务团队 | lexicon §当前事实；EXP-001（integration smoke 是测试运行） | 2026-11-17 |
| 研究任务团队 | 计划中，未 spawn；`research/roster.md` 是编制不是成员表 | lexicon；`research/README.md` | 2026-11-17 |
| DSH 过渡期实际成员 | Lead + docs-curator（文档辅助，domain=docs，写域 `docs/working/`）+ dev-implementer（实现，domain=core，写域 `src/`、`tests/`）+ dev-reviewer（评审，domain=review，写域 `.chorus/reviews/`） | [`team/dispatch-log.jsonl`](../../team/dispatch-log.jsonl) spawn 行（2026-11-17T13:04:09.966Z / 13:16:01Z）；[`AGENTS.md`](../../AGENTS.md) 头部；0007 §4 | ✅ 已全部 spawn（2026-11-17） |
| DSH 过渡团队编制 | 0007 计划角色 + 文档辅助全部落地：Lead / dev-implementer / dev-reviewer / docs-curator | 0007 §4；[`plan.md`](../../todo/plan.md) D0-1（已完成 2026-11-17） | ✅ 已执行（D0-1 完成） |
| 任务载体 | Lead 派发仍走 DSH 共享任务板；Chorus 任务板 B0-1 已实现（`.chorus/tasks/board.jsonl` + `chorus task` CLI，`e01c3bd`），尚未接管派发 | 0007 §4 "DSH 任务板只作执行提示"；[`.chorus/tasks/README.md`](../../.chorus/tasks/README.md)；本笔记 §2.11 | 过渡期（B0-1 已交付） |
| 研发账本 | `team/dev-ledger.jsonl` 仍不存在（B0-1 的任务板 `.chorus/tasks/board.jsonl` 是 Chorus 任务板，不等同研发账本） | [`team/`](../../team/README.md)；0007 §4；`plan.md` D0-2（待确认） | 缺口（C-07，仍未解决） |

## 4. 冲突与待决问题

> 原则：只记录冲突与建议，**不擅自修改正式契约/ADR/决策**（本文件作者写域仅 `docs/working/`）。

### C-01 DSH 成员归属口径未定义（✅ 已解决，Lead ruling 2026-11-17）

- **原冲突**：[`lexicon.md`](../conventions/lexicon.md) 与 `AGENTS.md` 头部原写"开发团队 = 用户 + Lead（1 人 + 1 agent），无其他常驻成员"；但 2026-11-17 本次会话已 spawn docs-curator（`team/dispatch-log.jsonl` spawn 行），其归属没有口径。
- **裁决（Lead，2026-11-17）**：docs-curator 是 **DSH 过渡开发团队文档辅助成员**（domain=docs，写域 `docs/working/`），属于**开发团队辅助，不是任务团队**；不改变研究任务团队未 spawn 的事实。当前开发团队 = **用户 + Lead + docs-curator**。
- **落盘位置**：[`AGENTS.md`](../../AGENTS.md) 头部、[`lexicon.md`](../conventions/lexicon.md) §当前事实、[`README.md`](../../README.md)、[`team/README.md`](../../team/README.md)、[`0007`](../design/0007-leader-capabilities.md) §4（均 2026-11-17 由 Lead 更新）。
- **状态**：`resolved`（Lead ruling 2026-11-17）；本笔记 §2.8 / §3 已同步。

### C-02 过渡团队编制（Implementer + Reviewer）与实际首个成员（docs-curator）不一致（✅ 已解决，Lead ruling 2026-11-17）

- **原冲突**：0007 §4/§6 计划 3 角色（Lead / Implementer / Reviewer）并建议先 spawn Implementer + Reviewer；实际第一个 spawn 的是文档维护角色 docs-curator，不在 3 角色表中。
- **裁决（Lead，2026-11-17）**：docs-curator 作为"过渡团队文档辅助成员"纳入过渡团队（0007 §4 已新增该角色行，写域 `docs/working/`，职责 = 工作笔记与想法规范化）；Implementer/Reviewer 当时仍是**计划**。→ **后续（2026-11-17 晚）**：dev-implementer / dev-reviewer 已 spawn，编制全部落地（见 §2.8 / §2.11）。
- **落盘位置**：[`0007`](../design/0007-leader-capabilities.md) §4、[`team/README.md`](../../team/README.md)、[`lexicon.md`](../conventions/lexicon.md) §当前事实。
- **状态**：`resolved`（docs-curator 归属已定；剩余等待项是 `plan.md` D0-1 的用户确认，该等待项不属于本冲突）。

### C-03 写域表不一致：0007 的 Lead 含 `docs/`，AGENTS.md §2/§7.3 的 Lead 不含 `docs/`（✅ 已解决，2026-11-17 晚）

- **冲突**：0007 §4 原写 Lead 写域 = `team/`、`todo/`、`docs/`、`.chorus/`；[`AGENTS.md`](../../AGENTS.md) §2 团队成员表与 §7.3 生态位表原写 Lead 写域 = `team/`、`todo/`、`.chorus/metrics/`（无 `docs/`）。本次实际把 `docs/working/` 委派给 docs-curator，而 Lead 仍直接新增/修改过 `docs/working/README.md`。
- **建议**：明确 `docs/working/` 为 docs-curator 专属写域；Lead 对 `docs/` 的写权限定为`docs/` 正式文档（`docs/working/` 除外），并在 AGENTS.md 与 0007 写域表中对齐（正式契约修改由 Lead 处理）。
- **状态**：`resolved`（2026-11-17 晚）：[`0007`](../design/0007-leader-capabilities.md) §4、[`lexicon.md`](../conventions/lexicon.md) §当前事实与 [`AGENTS.md`](../../AGENTS.md) §2/§7.3 写域表均已对齐。
- **归属**：Lead；涉及 AGENTS.md（人 + Lead 权限）时必须 Ask First。

### C-04 0006 §6 用户确认项与 D-018 "生效"状态之间的确认缺口

- **冲突**：0006 §6 列了 4 项"需要用户确认的决策"（① 是否采纳自举循环；② B0 范围是否按 5 条能力冻结；③ 元团队首批是否 3 人；④ 人类 gate 是否保留在单向门/验收 L6/核心调度与安全策略）；D-018 只明确覆盖 ①，并把 0006 标为"生效（按执行修订）"；②③④ 的确认状态没有记录。尤其 ② "B0 不通过不建团队、范围不再加 UI/多租户"是防蔓延的关键约束。
- **建议**：在 `todo/decisions.md` 或 `plan.md` 补记 ②③④ 的状态（生效 / 暂缓 + 依据原话）；未确认前 ②③④ 保持"⏳ 暂缓"，不得当作已生效约束使用。
- **归属**：Lead / 需求解读角色；来源待补（未找到用户对 ②③④ 的确认原话）。

### C-05 0007 能力矩阵状态可能过时（同日 N1 证据未回填）

- **冲突**：0007 §2 的状态表（1 ✅ / 6 🟡 / 5 ❌）写于 2026-11-17，但同日其后落地了 N1-1（runtime 预算 loader + 3 单测）与 N1-5（真实 worker integration_smoke 3/3，临时 harness）证据；矩阵没有区分"临时 harness 证据"与"产品化实现"。例如 #10 预算/资源仍标 🟡"配置有；未强制"，而临时 harness 已验证超时/预算路径；#6 评审仍标 🟡，integration smoke 的 RV-01 是基准评审任务，不算真实研发评审。
- **建议**：转 ADR 前复核 #6/#9/#10 三行，并加注解"临时 harness 证据不算产品化，状态不因此升格"；不直接改 0007 正文。
- **归属**：Lead（0007 转 ADR 时更新）。

### C-06 Covenant 接入触发条件未定（D-015 "接入待 N1" vs N1 已过垂直切片）

- **冲突**：D-015 写 Covenant"接入待 N1"；D-019/0008 提议 C0–C4；`plan.md` C0-1/C0-2 标"待确认"；`arch/` 当前只有 `README.md`，没有 `.cvn.yaml`。N1 垂直切片（2026-11-17）已 accept，但 `integration_baseline`（12 任务真实基线）未跑、N1-2/N1-4 产品化仍有缺口——"接入待 N1"的 N1 指哪个完成点没有定义。
- **建议**：Lead 明确 Covenant 接入触发条件（例：N1 垂直切片即可，还是等 integration_baseline / B0-1 任务板持久化后），再把 D-019 转正或暂缓；若转正，按 0008 §6 首批动作排 C0-1（三契约文件）→ C0-2（任务卡字段 + 首个任务走 C0–C3）。
- **归属**：Lead + 用户；Covenant CLI 路径/版本仍是"来源待补"（0008 标"路径待定"）。

### C-07 权威研发账本缺失：`team/dev-ledger.jsonl` 不存在

- **冲突**：0007 §4 要求"权威记录 = `team/dev-ledger.jsonl`（B0 先落最小版）+ `team/dispatch-log.jsonl`，DSH 任务板只作执行提示"；实际 `team/` 下只有 `dispatch-log.jsonl` 与 `memory/`，本会话的任务（task-1）只存在于 DSH 宿主任务板 + dispatch-log spawn 行。按 0007 的口径，这属于"像团队但记录不全"。
- **建议**：尽快落地 dev-ledger 最小 schema（建议字段：`ts` / `actor` / `phase`(spawn|task|claim|evidence|verdict|retire) / `target` / `task` / `evidence` / `verdict` / `note`），从本会话起补记 task-1；是否启用由 Lead 裁决（`plan.md` D0-2）。
- **归属**：Lead；写域 `team/`（docs-curator 只记录，不写）。

### C-08 文档轻微漂移（3 处，建议修正但不属于 docs-curator 写域）

| # | 位置 | 现象 | 建议 |
|---|---|---|---|
| 1 | [`experiment-log.md`](../experiments/experiment-log.md) EXP-001 头部 | 状态已 `decided` 且已填 2026-11-17 阶段结果，但"日期"仍写"2026-11-16 → 待执行" | 把日期字段改为实际区间（2026-11-16 → 2026-11-17），保留"integration_baseline 待执行"的单独说明 |
| 2 | [`plan.md`](../../todo/plan.md) P0-5 | 写"测试基线 3 tests"，当前基线为 **6 tests / 3 files**（AGENTS.md §4 与 `tests/` 实测一致） | 由需求解读角色更新 plan 的当前基线数字（可保留 P0-5 当时的历史值并另注当前值） |
| 3 | [`docs-management.md`](../conventions/docs-management.md) §4 目录登记表 | 2026-11-17 新增的 `docs/working/` 未登记到"目录登记表"（`docs/README.md` 已登记） | 补一行 `docs/working/`（用途：工作笔记与想法规范化；说明：docs-curator 维护） |

- **归属**：需求解读角色 / Lead（`todo/`、`docs/conventions/` 非 docs-curator 写域）；docs-curator 只登记不修改。

## 5. 候选决策（建议升级去向）

> "候选-xx"不是正式编号；正式 ID 由需求解读角色/Lead 分配。

| 候选 | 建议去向 | 依据 | 建议动作 | 状态 |
|---|---|---|---|---|
| 候选-01 0007 转 ADR（Leader 组织能力矩阵 + 搬家门槛） | `docs/design/0007` 状态改"采纳"；必要时登记 ADR 编号 | 0007 标题、§2、§5；C-05 | 用户确认后转 ADR，回填矩阵复核结果 | ⏳ 待用户确认 |
| 候选-02 DSH 过渡团队编制与写域口径（含 docs 辅助角色） | `todo/decisions.md` 新增 1 行 + 更新 AGENTS.md §2/§7.3 写域表 | C-01 / C-02 / C-03 | ✅ Lead 裁决 2026-11-17：docs-curator = 过渡团队文档辅助成员（domain=docs，写域 `docs/working/`），Lead 写域含 `docs/` 正式文档；已落 AGENTS.md 头部/§2/§7.3、lexicon、README、team/README、0007 §4 | ✅ 已裁决（2026-11-17） |
| 候选-03 `team/dev-ledger.jsonl` 最小 schema 与启用时点 | `plan.md` D0-2 + `team/` 契约说明（0007 §4） | C-07；0007 §4 | 定 schema，从本会话起补记 | ⏳ 待确认 |
| 候选-04 Covenant 接入范围与触发条件（D-019 转正/暂缓） | `todo/decisions.md` D-019 状态；`plan.md` C0-1/C0-2 | C-06；0008 §5/§6 | 明确触发条件，再排 C0-1 → C0-2 | ⏳ 待用户确认 |
| 候选-05 是否跑 EXP-001 `integration_baseline`（12 任务真实基线） | `docs/experiments/experiment-log.md` + `plan.md` N1 缺口 | I-014；EXP-001 | 用户确认预算（200k token / 30 min）与目的；工作区干净才开跑 | ⏳ 待用户确认 |
| 候选-06 B0 范围冻结 + 人类 gate 清单（0006 §6 #2/#4） | `todo/decisions.md` / `plan.md` | C-04；0006 §5/§6 | 用户确认后写成决策行 + B0 范围清单 | ⏳ 来源待补 |
| 候选-07 `docs/working/` 维护节奏与责任 | AGENTS.md / `docs/working/README.md` / decisions.md 流程决策 | I-015；task-1；Lead 裁决 2026-11-17 | ✅ 已裁决：docs-curator 为开发团队文档辅助成员、写域 `docs/working/`；维护按每会话收口执行，长期保有/退役由 Lead 按任务决定 | ✅ 已裁决（2026-11-17） |
| 候选-08 文档轻微漂移修正（3 处） | experiment-log / plan.md / docs-management.md | C-08 | 需求解读角色修正；docs-curator 顺手维护 `ideas.md` 状态 | ⏳ 待排期 |

## 6. 证据与来源

### 6.1 来源总表

| 项 | 值 |
|---|---|
| 会话日期 | 2026-11-17（Asia/Shanghai） |
| 基线 commit | `506f5f0f156a0f0e81c5d1ac3573ed975284c95f` |
| 当前 HEAD | `e01c3bd`（2026-11-17 晚，B0-1 独立评审通过后的提交） |
| 相关提交 | `2eac01c`（0006）、`74cd438`（lexicon）、`d83d581`（integration smoke + research）、`506f5f0`（0007/0008）、`665013e`（工作笔记）、`e01c3bd`（B0-1 + 0009 + 工作笔记提交） |
| 主要文档 | [`0006`](../design/0006-bootstrap-development.md)、[`0007`](../design/0007-leader-capabilities.md)、[`0008`](../design/0008-covenant-development-loop.md)、[`lexicon`](../conventions/lexicon.md)、[`decisions`](../../todo/decisions.md)、[`plan`](../../todo/plan.md)、[`experiment-log`](../experiments/experiment-log.md)、[`n1-protocol`](../experiments/n1-experiment-protocol.md) |
| 记录类证据 | [`team/dispatch-log.jsonl`](../../team/dispatch-log.jsonl)（2026-11-17T13:04:09.966Z spawn 行） |
| Lead 裁决（2026-11-17） | C-01/C-02 resolved：docs-curator = DSH 过渡期文档辅助成员（domain=docs，写域 `docs/working/`），属开发团队辅助、不是任务团队；开发团队 = 用户 + Lead + docs-curator；落盘于 [`AGENTS.md`](../../AGENTS.md) 头部、[`lexicon.md`](../conventions/lexicon.md) §当前事实、[`README.md`](../../README.md)、[`team/README.md`](../../team/README.md)、[`0007`](../design/0007-leader-capabilities.md) §4 |
| 追加来源（0009，2026-11-17 晚） | 用户会话提出"多声音淹没少数 / 白熊效应与垃圾记忆"；设计文档 [`0009-collective-judgment-and-memory-hygiene.md`](../design/0009-collective-judgment-and-memory-hygiene.md)（提议，已随 `e01c3bd` 提交）→ 本笔记 §2.10 |
| B0-1 证据（2026-11-17 晚） | commit `e01c3bd`（`feat: pass B0-1 persistent task board after independent review`）；评审 [`B0-1-review.md`](../../.chorus/reviews/B0-1-review.md)（request-changes）→ [`B0-1-review-r2.md`](../../.chorus/reviews/B0-1-review-r2.md)（approve）；任务 task-3 / task-6 / task-7 / task-8；门禁 4 files / 19 tests → 本笔记 §2.11 |
| 提交状态 | 本笔记与 `ideas.md` 已于 `e01c3bd` 提交（工作笔记）；当前仅 `team/dispatch-log.jsonl` 等 Lead 维护项未提交，提交由 Lead 统一处理 |

### 6.2 N1 证据表

| 运行 | 结果 | 证据路径 | 备注 |
|---|---|---|---|
| O1 orchestration（3 runs，fake worker，seed=20261116） | 3 runs 复现一致（`reproducible=true`）；completed 11/12（RS-02 按场景拒绝认领）；G31=0；G02=0.1818、G03=1、G05=0、G08 p50=99、G28 p50=29、G29 p50=190、G30=1 | [`benchmarks/n1/results/2026-11-16-orchestration-o1/`](../../benchmarks/n1/results/2026-11-16-orchestration-o1/summary.json) | fake 虚拟时间，不是团队真实基线 |
| 修复前对照（o1-prerepair） | G31=2（reopen 后 owner 误报），作为判别力证据 | [`benchmarks/n1/results/2026-11-16-orchestration-o1-prerepair/`](../../benchmarks/n1/results/2026-11-16-orchestration-o1-prerepair/summary.json) | 不并入 O1 结果 |
| I1 integration_smoke（真实 DSH，3 sessions，reasoning=off，max_output_tokens=512，3 任务） | 3/3 完成、证据可验证、acceptance 全 true；G02=0、G03=1、G05=0、G08≈9861 ms、G28≈1 ms、G29≈26 ms、G30=1、G31=0 | [`benchmarks/n1/results/2026-11-17T12-29-39-314Z-integration-smoke/`](../../benchmarks/n1/results/2026-11-17T12-29-39-314Z-integration-smoke/summary.json)（含 `report.html`、`run.json`、`events.jsonl`、workspaces） | N1 垂直切片 accept 的依据；样本 3，不作真实基线 |
| I2 integration_baseline（12 任务） | **未跑**；团队真实 baseline 仍为 `null` | — | EXP-001 的剩余项；是否跑见候选-05 |

### 6.3 来源待补 / 未核验项

| 项 | 说明 |
|---|---|
| 0006 §6 #2/#3/#4 的用户确认原话 | 未在仓库找到记录（C-04）；建议 Lead 补记 |
| Covenant CLI 可用性、路径与版本 | 0008 标"路径待定"；未核验 `D:\AAA_Project\Covenant` 的可调用性（C-06） |
| docs-curator 的长期保有/退役口径 | 归属已裁决（C-01/C-02 resolved，2026-11-17）；长期保有/退役仍由 Lead 按任务决定，无单独文档 |
| `docs/working/` 是否登记进 `docs-management.md` 目录登记表 | 当前未登记（C-08） |
| 测试基线数字 | 2026-11-17 晚实测 **4 files / 19 tests**（AGENTS §4 已同步，R5 已由 Lead 处理）；[`plan.md`](../../todo/plan.md) P0-5 的旧数字仍待需求解读角色更新（C-08） |

### 6.4 本笔记自检

- 布局自检：`node scripts/check-layout.mjs` **通过**（`layout OK: 根白名单、目录 README、docs 索引、关键文件均通过`，2026-11-17）。
- 链接自检：`docs/working/` 3 个文件的相对链接全部可解析（0 缺失，2026-11-17）。
- 交叉链接：`ideas.md` ↔ 本笔记 ↔ `README.md` 互相引用；本笔记所有正式文档引用均为相对链接。
- 写域：本笔记只写 `docs/working/`；未改 `src/`、`AGENTS.md`、`todo/`、`docs/design/`、`docs/conventions/`。

## 7. 应升级为 ADR / 决策 / 任务的建议清单（结尾）

| 类型 | 建议对象 | 依据 | 建议动作 | 负责角色 |
|---|---|---|---|---|
| **ADR** | 0007 → ADR-0007（Leader 组织能力矩阵 + DSH→Chorus 搬家门槛） | C-05；0007 状态"检查用，待用户确认后转 ADR" | 用户确认后转 ADR，复核矩阵状态并补"临时 harness 证据不算产品化"注解 | Lead / 用户 |
| **决策** | 过渡团队编制与写域口径（含 docs 辅助角色、docs/working 写域） | C-01 / C-02 / C-03 | ✅ 已裁决（Lead ruling 2026-11-17，已落 AGENTS.md 头部、lexicon、README、team/README、0007 §4；AGENTS.md §2/§7.3 写域表已于 2026-11-17 晚同步） | Lead |
| **决策** | `team/dev-ledger.jsonl` 最小 schema 与从第一天记录 | C-07；0007 §4；D0-2 | 定 schema 并补记本会话 task-1 | Lead |
| **决策** | Covenant 接入范围与触发条件（D-019 转正/暂缓） | C-06；D-015；0008 §6 | 明确触发条件后更新 D-019 状态与 C0-1/C0-2 排期 | Lead / 用户 |
| **决策** | 是否跑 EXP-001 `integration_baseline`（12 任务真实基线） | I-014；EXP-001 | 确认预算与目的；工作区干净才开跑；跑完回填 baseline | Lead / 用户 |
| **决策** | B0 范围冻结 + 人类 gate 清单（0006 §6 #2/#4） | C-04 | 记录用户确认结果，防 B0 蔓延 | 用户 / 需求解读角色 |
| **决策 / ADR** | 0009 集体判断与记忆卫生：两条设计约束是否写入 AGENTS §7.5/§7.6；`.chorus/trash/` TTL 与清理频率；`memory-janitor` 角色归属；`dev-reviewer` 是否兼任红队 | 0009 §4/§5；本笔记 §2.10 | 用户确认后由 Lead 更新 AGENTS（Ask First）并把 0009 状态改为采纳；docs-curator 只维护笔记链接 | 用户 / Lead |
| **任务** | ✅ D0-1 已完成（dev-implementer / dev-reviewer 于 2026-11-17 spawn）；剩余 D0-2（`team/dev-ledger.jsonl`）、C0-1/C0-2（Covenant 契约与任务卡） | plan.md；C-07 / C-06 | D0-2 定 schema 并补记；C0-1/C0-2 按 Lead 裁决排期 | Lead |
| **任务** | B0-1b：B0-1 残余风险（崩溃残留锁恢复时延、>10s stale 抢占、读侧一致性、`board.lock` gitignore、`task-store` 300 行拆分、evidence 存在性、board/events 原子性、双状态机收敛、lease/心跳/reopen） | 复审 §5 R1–R6；`e01c3bd`；本笔记 §2.11 | Lead 排期：任务卡带验收/写域；lease/心跳/reopen 归 B0-1b 或 B0-3 | Lead |
| **任务** | B0-1～B0-4 依赖排序（建议 B0-1 → B0-3 → B0-4 → B0-2） | 0006 §3；plan.md | plan.md 补依赖/顺序说明；B0-2 依赖 worker 产品化证据 | Lead / 需求解读角色 |
| **文档修正** | C-08 三处漂移（EXP-001 日期、plan 测试基线、docs-management 登记表） | C-08 | 由对应 owner 修正；docs-curator 只维护 `ideas.md` 状态 | 需求解读角色 / Lead |
| **流程** | `docs/working/` 维护节奏（每会话收口、状态流转责任、ADR 升格提醒） | I-015；候选-07 | ✅ 已裁决（Lead ruling 2026-11-17）：docs-curator = 开发团队文档辅助成员，写域 `docs/working/`；每会话收口按本目录 README 执行 | Lead |

## 8. 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-17 | 初版：docs-curator 整理 2026-11-17 会话想法（B0 自举、DSH 过渡团队、Leader 能力矩阵、搬家检查表、Covenant C0–C4、术语极简、当前团队事实、N1/EXP-001 结果）；登记 8 项冲突（C-01～C-08）与 8 项候选决策；基线 commit `506f5f0`。 |
| 2026-11-17 | 自检：`node scripts/check-layout.mjs` 通过；`docs/working/` 3 个文件相对链接 0 缺失。 |
| 2026-11-17 | 同步 Lead 裁决（task-2）：C-01/C-02 标 `resolved`（Lead ruling 2026-11-17）并写裁决摘要；§2.8/§3 当前事实更新为"用户 + Lead + docs-curator"；§2.3/§2.7/§5/§6/§7 同步；未改正式文档。 |
| 2026-11-17 | 追加 §2.10「集体判断与记忆卫生」（多声音淹没少数 / 白熊效应与垃圾记忆，来源 0009 提议，HEAD `665013e` 之后新增）；§1/§6.1/§7 同步；I-017/I-018 已在 `ideas.md` 登记；未改正式文档。 |
| 2026-11-17 | 同步 B0-1 完成与团队事实（task-9）：§2.8/§3 更新为 5 人开发团队；新增 §2.11「B0-1 完成与独立评审」（首轮 request-changes F1 → `board.lock` + 锁内重读 → 复审 approve；4 files / 19 tests；`e01c3bd`）；C-03 标 resolved；§1/§2.3/§6.1/§6.3/§7 同步；`ideas.md` 新增 I-019、更新 I-005/I-012；未改正式文档。 |
