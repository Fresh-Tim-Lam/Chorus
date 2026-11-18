# 0013：单 agent skill 沉淀与日志撰写机制

> **状态**：提议（proposed，2026-11-18），待用户/Lead 确认后进入 P0 模板与手动试点。
> **用途**：把两条并行需求落成机制——① 单个 agent 的实践经验沉淀成**可复用 skill**；② 建立**逐任务/日/周日志**。前者服务“组织”（Lead 派单、交接、验收、复盘），后者服务“经验”（避免重复踩坑、可积累、可评审）。本文同时划定与 memory card / trajectory / events / decisions 的分工，避免重复载体。
> **目标读者**：用户、Lead、dev-implementer、dev-reviewer、docs-curator、后续任务团队成员。
> **关联**：[`AGENTS.md`](../../AGENTS.md) §6（记忆机制）、[`team/README.md`](../../team/README.md)、[`team/memory/README.md`](../../team/memory/README.md)、[`0007-leader-capabilities.md`](0007-leader-capabilities.md)（能力 #4/#5/#8/#9）、[`0009-collective-judgment-and-memory-hygiene.md`](0009-collective-judgment-and-memory-hygiene.md)、[`0012-self-iteration-and-daemon-lifetime.md`](0012-self-iteration-and-daemon-lifetime.md)、[`../conventions/lexicon.md`](../conventions/lexicon.md)、[`../../todo/plan.md`](../../todo/plan.md) D20–D27、[`../../todo/requests.md`](../../todo/requests.md) 2026-11-18。

## 1. 背景与需求

用户原话（2026-11-18）：

> 后续还要开发 单agent skill沉淀、日志撰写机制，一方面可以辅助团队组织 、一方面可以总结、积累经验，

翻译成两个机制、两个落点：

| 需求 | 机制 | 组织落点 | 经验落点 |
|---|---|---|---|
| 单 agent skill 沉淀 | `team/skills/`：技能卡（触发条件 + 步骤 + 验证 + 失败模式 + 证据） | Lead 派单时引用、交接时注入、避免重复踩坑 | 程序性知识可复用、可评审、可晋升 |
| 日志撰写机制 | `team/worklog/`：逐任务 / 日 / 周日志 | 周报、交接、评审证据、失败升级 | 叙事性经验（为什么、教训、下一步） |

关键判断：当前项目已经有“事实”（memory card）、“事件”（trajectory / events）、“结论”（decisions / ADR）三类载体，唯独缺**“下次怎么做”的程序性知识**（skill）和**“这次为什么这样、学到什么”的叙事记录**（worklog）。本设计只补这两层，不重建已有载体。

## 2. 现状与缺口

| 载体 | 记录什么 | 组织方式 | 主要缺口 |
|---|---|---|---|
| `team/memory/<member>.md` | 蒸馏后的确认事实、失败路径、坑、被推翻假设 | 按成员；有界 8 KiB；任务完成自动追机器段，注入带“先验证” | 只回答“我这次遇到什么”；不提供可执行步骤；不能跨成员复用 |
| `team/trajectory/<member>/task-*.jsonl` | 工具级事件（读/写/门禁/claim/失败/重试） | 按成员×任务；机器生成 | 是审计视角，没有判断、教训、下一步；不适合人读 |
| `.chorus/metrics/events.jsonl` | 研发事件（task.created/claimed/completed 等） | 按任务；append-only | 用于计数与时间线，不承载经验 |
| `todo/decisions.md` / `docs/design/` | 拍板结论与论证 | 按决策 | 只记结论，不记执行经验 |
| `docs/working/` | 未定讨论与想法 | 按主题 | 不是任务完成记录，不该承载逐任务日志 |

由此得出四个缺口：

1. **skill 无载体**：反复成功的操作（如“改文件前先读”“门禁输出要贴原文”）只存在于个人上下文或记忆卡；
2. **任务完成后无 agent 自述**：trajectory 能证明“做了什么”，不能解释“为什么”和“下次怎么更快”；
3. **失败模式无跨成员汇总**：同一坑（read-before-edit、grep 扫 node_modules）在多个成员记忆卡里重复出现，没有升级为团队级规则；
4. **Lead 派单/交接无可检索的经验索引**：派单前无法查“谁做过类似任务、有什么可复用步骤”。

## 3. 定义与边界（先分清四种知识载体）

| 层 | 定义 | 回答的问题 | 谁写 | 默认是否注入 |
|---|---|---|---|---|
| **skill** | 可复用操作手册：触发条件 + 前置条件 + 步骤 + 验证 + 失败模式 + 证据 | 下次**任何人**怎么做 | 作者提炼 + 非作者评审 | `active` 后可进任务 brief |
| **worklog** | 执行者的叙事日志：意图、动作、结果、证据、教训、下一步 | 这次**为什么**这么做、学到什么 | 执行者本人 | 不自动注入；按需检索/交接引用 |
| **memory card** | 成员的有界记忆：我确认的事实、踩过的坑 | 我这次确认了什么 | 系统抽取 + 人工 | 是（带“先验证”） |
| **trajectory / events** | 机器事件流 | 实际发生了什么、计数多少 | 系统 | 不注入；审计用 |

**铁律**：skill 是“程序性知识”，worklog 是“叙事性知识”，memory card 是“个人事实”，trajectory 是“客观事件”。四者可以互相引用，但**不得互相抄写全文**；冲突时以事件/证据为准，不以日志或技能卡为准。

## 4. 单 agent skill 沉淀

### 4.1 什么算 skill

一条 skill 必须同时满足：

- **可复用**：至少 2 个不同任务会遇到同一触发条件；
- **可执行**：步骤是命令/动作，不是“注意一下”；
- **可验证**：写明怎么判定成功（测试、门禁、检查项、输出特征）；
- **有失败模式**：至少记录 1 种已知失败及修正；
- **有证据**：指向任务/日志/评审/artifacts 的 workspace 相对路径。

**不算 skill**：一次性的任务过程；记忆卡全文；提示词模板；产品功能需求；未经验证的“最佳实践”；任何含密钥/个人信息的片段。

### 4.2 存储、命名与写域

```text
team/
  skills/
    README.md                 # 五段语料：职责/边界/依赖/取舍/约束
    INDEX.md                  # 机器或 Lead 维护的索引：id/status/owner/scope/tags/applies_to
    <member>/                 # 成员私有草稿区，成员只写自己的子目录
      <verb>-<object>.md
    shared/                   # 晋升为 active 的团队共享 skill，Lead 维护
      <verb>-<object>.md
    archive/                  # deprecated / merged / rejected 保留追溯，不注入
  worklog/
    README.md
    <member>/YYYY-MM-DD-task-<id>.md
    daily/YYYY-MM-DD.md
    weekly/YYYY-Www.md
    archive/YYYY-MM.md        # 压缩后的逐任务日志
```

- **命名**：`<verb>-<object>.md`，kebab-case，如 `read-before-edit.md`、`daemon-drain-evidence.md`；skill id = 相对 `team/skills/` 的路径；
- **写域**：成员写 `team/skills/<member>/` 与 `team/worklog/<member>/`；`shared/`、`INDEX.md`、`daily/`、`weekly/` 由 Lead 写。**落地前必须由 Lead 在 `AGENTS.md` §2/§7.3 与 `team/README.md` 登记这两个子目录写域**（本设计不改 AGENTS）；
- **权限**：团队内可见；不进入 Chorus 运行时 API；不含密钥/个人敏感信息。

### 4.3 skill schema

Front matter（可机器解析）+ 固定小节：

```markdown
---
id: read-before-edit
title: 修改文件前先读取
status: candidate | draft | active | deprecated | rejected | merged
owner: dev-implementer
scope: global-dev | domain:<x> | task-class:<c>
applies_to: [implementation, code-small]
trigger: 准备 edit/write 一个本会话尚未读过的文件
tags: [tooling, write-safety]
reviewed_by: Lead            # review 通过后必填
created: 2026-11-18
updated: 2026-11-18
ttl_days: 90
supersedes: null
evidence: [team/worklog/..., artifacts/..., .chorus/reviews/...]
---

## 触发条件
## 前置条件
## 步骤
## 验证
## 失败模式与修正
## 反例（不该用这个 skill 的场景）
## 证据
## 变更记录
```

### 4.4 生命周期

```text
candidate ──> draft ──> review ──> active ──> deprecated
    │            │          │          │
    │            │          ├─> rejected（评审否决，留原因）
    │            │          └─> merged（并入已有 skill）
    └─> dropped（不再相关，留原因）
```

| 状态 | 进入条件 | 退出条件 | 谁可操作 |
|---|---|---|---|
| `candidate` | 日志/复盘/任务完成时发现可复用点 | 作者写出可执行步骤 → `draft`；或不相关 → `dropped` | 任意成员 |
| `draft` | 有触发条件、步骤、验证占位；在 ≥2 个任务中试用并记录结果 | 作者补全失败模式与证据，提 review | 作者 |
| `review` | 作者提交评审 | 非作者按检查单通过 → `active`；否决 → `rejected`/回 `draft` | 非作者成员或 Lead |
| `active` | 通过评审，进入 `shared/` | 过时/被取代/连续 2 次使用失败 → `deprecated` | Lead 批准 |
| `deprecated` | 失效或被取代 | 保留追溯，不再推荐/注入 | Lead |

### 4.5 晋升门槛（active 的必要条件）

1. **≥2 次成功使用**：来自不同任务，worklog 或任务 evidence 可证；允许在 `draft` 阶段边试用边记录（试用任务数计入，不需要先 active 才能用）；
2. **≥1 次失败复盘**：记录失败模式与修正，不能只写成功路径；
3. **非作者评审**：按检查单（触发可识别？步骤可执行？验证可判定？与现有 skill 重复？）通过；
4. **证据链**：front matter `evidence` 至少 1 条 workspace 相对路径；
5. **无敏感信息**：自检 + 评审抽查。

`active` 后才能被任务卡引用（`skill_refs`）与交接注入。

### 4.6 owner / TTL / 作用域

- **owner**：提出者即维护者；owner 退役/转域时，skill 必须转 `shared/` 或 `deprecated`，不能变幽灵技能；
- **TTL**：默认 90 天未被引用 → 自动回 `review` 复核（**不是删除**）；连续 2 次使用失败 → `deprecated`；
- **作用域**：`global-dev`（全开发团队）/ `domain:<x>`（如 `domain:core`）/ `task-class:<c>`（如 `task-class:review`）；
- **可见性**：团队内；不得写入用户级全局库（见 4.7）。

### 4.7 与 DSH 全局 skill 库的边界

DSH 用户级 skill 库（`~/.agents/skills`）是**跨项目、经 validator、可移植**的全局技能；本项目 `team/skills/` 是**项目级、开发团队自用、待晋升**的知识。

- 项目 skill **不自动**同步到用户级库；
- 只有同时满足“跨项目通用 + 无项目内部路径 + 通过 validator/portability 检查 + 用户确认”的 skill，才由 Lead 发起晋升（人工、单独任务）；
- 反向：可引用全局 skill 作为前置条件，但项目 skill 必须自包含，不依赖某个成员的本机环境。

### 4.8 反模式

把一次成功当 skill；写“看情况/注意一下”；没有验证步骤；复制记忆卡或工作日志全文；写绝对本机路径/密钥；一个 skill 覆盖多个不相关触发；用 skill 替代契约/门禁。

## 5. 日志撰写机制

### 5.1 三层日志

| 层 | 文件 | 谁写 | 何时写 | 篇幅 |
|---|---|---|---|---|
| 逐任务 | `team/worklog/<member>/YYYY-MM-DD-task-<id>.md` | 执行者 | 任务 complete 前 | ≤60 行 |
| 日摘要 | `team/worklog/daily/YYYY-MM-DD.md` | Lead（或轮值） | 当日收尾 | ≤40 行 |
| 周摘要 | `team/worklog/weekly/YYYY-Www.md` | Lead | 每周或每 5 个任务 | ≤60 行 |

### 5.2 字段模板

逐任务日志（固定字段，缺项写“无”）：

```markdown
# task-42 · 2026-11-18 · <标题>
owner: todo-curator
intent: 一句话说明要达成什么
actions: 关键动作（引用 trajectory 路径，不粘贴原始事件）
result: 完成 / 部分 / 失败；关键产出
evidence: [workspace 相对路径, ...]
lessons: 可复用经验（若够格，标记 “skill-candidate: <slug>”）
failures: 失败路径与原因（没有写“无”）
next: 交给谁 / 下一步 / 未完成项
open: 待确认问题
```

日摘要：`日期 / 完成任务 / 未完成与阻塞 / 决策候选 / skill 候选 / 明日重点`。
周摘要：`周期 / 完成与未完成 / 重复失败（≥2 次） / skill 候选与晋升 / 流程改动建议 / 下周重点`。

### 5.3 存储与 append-only

- 逐任务日志**一任务一文件**；完成后只允许追加（如 `## 更正`），不得覆盖历史；
- 日/周摘要一周期一文件；同一周期内可补齐，但改正文需在末尾写变更记录；
- `team/worklog/README.md` 维护索引与字段契约；`daily/` 与 `weekly/` 由 Lead 汇总，避免多写者冲突。

### 5.4 保留、压缩与 TTL

| 内容 | 热存 | 之后 | 不删除的东西 |
|---|---|---|---|
| 逐任务日志 | 90 天 | 压缩进 `archive/YYYY-MM.md`，保留任务 id + 一行摘要 + 证据链接 | evidence 指向的 artifacts/reviews/任务板记录 |
| 日摘要 | 1 年 | 归档，不再注入 | — |
| 周摘要 | 长期 | 作为经验索引长期保留 | — |
| skill | 90 天未引用回 review | deprecated 进 `archive/`，不再推荐 | 状态与原因 |

> 与 0009 记忆卫生一致：worklog 属**审计/复习层**，默认不注入 prompt；过期是压缩归档，不是“打忽略标记”。可注入层（active skill、memory card）中的垃圾才物理清理。

### 5.5 脱敏与安全

- 禁止写入：API key/token、`.env` 值、个人信息、完整聊天记录、绝对本机路径；
- 路径一律 workspace 相对；外部来源给链接不粘贴全文；
- 错误输出先截断并 redact（`sk-*`、`Bearer *`、环境变量值）；不确定时写“见 evidence 文件”；
- 写入前自检；Lead 周摘要/评审抽查；发现泄露按 0009 删除流程处理（移出可注入层并审计）。

### 5.6 与现有载体的分工（去重规则）

| 信息 | 唯一载体 | worklog 怎么写 |
|---|---|---|
| 何时开始/结束、状态变化 | events | 不写时间线，引用任务 id |
| 实际读写/门禁/失败命令 | trajectory | 写“做了什么/为什么”，不粘贴事件行 |
| 确认事实/坑 | memory card | 只写 pointer（`见 memory card`），不复制 |
| 决策 | decisions/ADR | 写“引用了哪个决策”，不改写决策 |
| 未定讨论 | docs/working | 不写；未定问题写 `open:` 并指向 working 笔记 |

**去重判据**：机器已能回答的（谁在何时改了哪个文件）不重复写；worklog 只写机器事件无法回答的判断、教训、下一步。

### 5.7 触发时机与最低要求

- **必须写**：R1/R2 风险任务、失败/回滚任务、交接/退役前、产生 candidate skill 的任务；
- **建议写**：普通实现/文档任务；
- **可不写**：一次性查询、纯只读巡检（但日摘要要记一行）；
- 自动生成骨架（P1）不得替代作者补写 `lessons/failures/next`；空骨架视为未完成日志。

## 6. 如何辅助团队组织（组织落点）

1. **派单**：任务卡增加三个可选字段——`skill_refs`（相关 active skill id）、`prior_worklogs`（同类任务日志路径）、`expected_failure_modes`（来自历史失败模式）。Lead 在 create 前查 `team/skills/INDEX.md` 与近 4 周周摘要；
2. **避免重复踩坑**：派单 brief 注入相关 `active` skill 的“触发条件+步骤+验证”；若任务类型在周摘要里出现 ≥2 次同类失败，先修 skill 或流程再派；
3. **交接**：成员退役/上下文 handoff 的注入顺序 = memory card（先验证）→ 最近 3 篇 worklog → 相关 active skill → 当前任务卡；比只有记忆卡更能恢复“为什么”；
4. **验收/评审**：worklog 是作者自述，**不是验收证据**；reviewer 用它定位证据与意图，判定仍以 trajectory/门禁/artifacts 为准；
5. **复盘升级**：周摘要汇总重复失败；同一失败模式 ≥2 次 → 产出一条候选任务（修 skill、改流程、加门禁），由 Lead 排期；
6. **指标（M2 观测，不作门禁、不排名个人）**：skill 复用次数、首次成功率、重复失败率、worklog 覆盖率、评审采纳率。

## 7. 如何总结、积累经验（经验落点）

```text
trajectory / events（原始事件）
      │ 提炼“判断与教训”
      ▼
worklog（逐任务叙事）──汇总──> 日/周摘要（团队级模式）
      │ 提炼“可复用步骤”                │
      ▼                                  ▼
memory card（个人事实）          skill（程序性知识，可晋升）
```

- 每个任务的经验产出 = 证据（artifacts/任务板）+ worklog（叙事）+ 可选 candidate skill；
- 复用路径：active skill 进任务 brief；新成员/新 session 注入 skill + 最近 worklog；退役时个人 skill 转 `shared/` 或 `deprecated`；
- 防退化：skill 有 TTL、失败即降级、deprecated 不再推荐；日志保留指向证据的链接，压缩不丢追溯；
- 与 memory card 的分工：memory 回答“我确认了什么”，skill 回答“下次怎么做”，worklog 回答“这次为什么”；三者互链不互抄。

## 8. MVP 分阶段

| 阶段 | 内容 | 依赖 | 验收 |
|---|---|---|---|
| **P0** 模板 + 手动 | 建 `team/skills/`、`team/worklog/` 与 README 五段语料；落 skill/worklog 模板；Lead 在 1–2 个任务上手工示范 | 本文确认 + Lead 登记写域 | 目录与模板存在；1 篇真实逐任务日志；1 条 candidate skill；INDEX 有 1 行 |
| **P1** 任务完成自动追加 | 任务板 complete 时生成 worklog 骨架（task/evidence/trajectory 路径），执行者补写 lessons/failures/next；候选 skill 由作者自报或 Lead 提取 | P0；B0-1 任务板 complete 钩子（已有） | 连续 3 个任务有骨架且由作者补写；无 events/trajectory 原文粘贴；缺 `lessons/next` 的日志被标记 |
| **P2** 周报/摘要 | Lead 每周或每 5 个任务写周摘要；汇总重复失败与候选 skill | P1 | 1 份周摘要；至少 1 个重复失败被识别并转任务；候选 skill 清单 |
| **P3** skill 晋升评审 + 派单推荐 | skill review 检查单与 lifecycle；派单自动推荐 skill；deprecated 流程；可选晋升 DSH 全局库（人工） | P2 | 至少 1 个 skill 走完 candidate→active 且被派单引用并验证有效；至少 1 个 deprecated；Lead 派单带 `skill_refs` |

## 9. 明确不做

- 不把 worklog/skill 当客观事实或验收证据（判定以 evidence/trajectory/门禁为准）；
- 不做个人绩效排名/打分，不用日志字数、skill 数量做考核；
- 不复制 memory card 全文、不粘贴 events/trajectory 原始事件；
- 不引入新服务/数据库/向量检索（MVP 只用文件 + `INDEX.md`；检索需求另立 ADR）；
- 不自动写用户级 DSH 全局 skill 库；
- 不让 skill 替代契约、门禁、决策或评审；
- 不要求每个任务都写日志（R1+/失败/交接必须）。

## 10. 待用户/Lead 裁决

| # | 问题 | 本提案建议 |
|---|---|---|
| Q1 | “单 agent skill”语义：每成员私有经验库，还是团队共享项目库？ | 个人 owner 起草、团队可见、评审后进 `shared/` |
| Q2 | 存储位置 `team/skills/`、`team/worklog/`（需扩成员写域）是否可接受？ | 是；由 Lead 改 AGENTS/team 登记写域 |
| Q3 | 是否允许 P1 自动生成骨架时由系统写 `team/worklog/`（而非执行者手写）？ | 允许生成骨架，但 `lessons/next` 必须人工补写 |
| Q4 | 保留期数值（逐任务 90 天热存 / 日摘要 1 年）？ | 先按此执行，后续按 volume 调整 |
| Q5 | 是否要把指标纳入 `.chorus/metrics.yaml`（需 `metrics_version` +1）？ | P3 后再纳入，先手工统计 |
| Q6 | 是否开放晋升到 DSH 全局 skill 库？ | 单独任务 + 用户确认，不在本 MVP 内 |
| Q7 | 周报频率：固定每周 vs 每 N 任务？ | 每 5 个任务或每周，取先到者 |

## 11. 整体验收标准

1. 目录、README 五段、模板、INDEX 齐备，且写域在 AGENTS/team 登记；
2. 至少 1 篇真实逐任务日志（含 lessons/next 与证据链接），无敏感信息；
3. 至少 1 条 skill 走完 candidate→active（2 成功 + 1 失败复盘 + 非作者 review），并被一次真实派单引用；
4. 至少 1 份周摘要，识别出 ≥1 个重复失败并转成任务；
5. 与 memory card/trajectory/events 无重复抄写；冲突时判定以证据为准；
6. 过期/失效 skill 可 deprecated，且不再被推荐。

## 12. 后续任务映射（plan D 编号）

| 计划项 | 内容 | 优先级 | 依赖 |
|---|---|---|---|
| D20 | P0：skill/worklog 目录 + README + 模板 + 手写试点 | P1 | 本文确认；Lead 登记写域 |
| D21 | P1：任务完成自动生成 worklog 骨架 | P1 | D20、B0-1 complete 钩子 |
| D22 | P1：skill candidate 提取 + `INDEX.md` 维护 | P1 | D20 |
| D23 | P2：日/周摘要生成 + 重复失败汇总 | P2 | D21 |
| D24 | P3：skill 晋升评审检查单 + active/deprecated 流程 | P2 | D22、D23 |
| D25 | P3：Lead 派单推荐（`skill_refs` / `prior_worklogs`）+ 交接注入 | P2 | D24 |
| D26 | 观测：skill 复用/重复失败/日志覆盖率指标（手工→自动） | P3 | D23、D25；需 `metrics_version` +1 |
| D27 | 可选：晋升到 DSH 全局 skill 库的人工门 | P3 | D24 + 用户确认 |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-18 | 初始化提案：现状/缺口、skill 定义与生命周期、日志机制、组织/经验落点、P0–P3 与 D20–D27（todo-curator，task-42）。 |
