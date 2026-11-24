# Chorus 项目 overview（运行态摘要）

> **状态**：生效（slow-leader 维护，2026-11-19 首版）。
> **最后核验**：`2026-11-19T10:02:56+08:00`（Asia/Shanghai），核验点：git HEAD `5630734`；本轮核验 docs/README 索引、workspace roster、plan D45–D49、chronicle 条目；未跑测试/构建门禁。
> **用途**：一屏回答“Chorus 现在是什么、哪些能力已实现、还缺什么、团队是谁、有哪些已知文档漂移”，供 Lead、用户、新成员与 Agent 快速进入状态。
> **目标读者**：Lead、用户、新加入成员、需要判断现状的 Agent。
> **关联**：[`README.md`](README.md)（本目录规则）、[`../../AGENTS.md`](../../AGENTS.md)、[`../../todo/plan.md`](../../todo/plan.md)、[`../design/0018-fast-slow-leadership-and-requirement-triage.md`](../design/0018-fast-slow-leadership-and-requirement-triage.md)、[`../../arch/README.md`](../../arch/README.md)、[`../chronicle/README.md`](../chronicle/README.md)。

> 读法：**事实**段落只写已核实内容并给来源；**提案/计划**段落显式标注。与源文件冲突时以源为准（代码/任务板/chronicle > 本页）。本页不复制用户原话（原话唯一档案在 [`docs/chronicle/`](../chronicle/README.md)）。

## 1. 一句话定位与当前阶段

**Chorus 是面向 DSH（DeepSeek Harness）的多 Agent 协作 harness**：用可测量、可回滚的机制重构 Agent Teams；架构方向 **C' = 集群原生 orchestrator + DSH SDK 作为个体 agent runtime**（ADR-0004，采纳 2026-11-16，N0 能力 spike 通过；N1 垂直切片 2026-11-17 通过）。

**当前阶段**：P0（L0 可靠性底座 + 工具链）进行中，同时在做 S1–S3 产品的纵向切片；团队已从“用户 + Lead”扩展为 Lead + 7 个常驻成员（见 §5）。机制状态：**M2 适应度 = `measure`（只采集），其余 M1/M3/M4/M5/M6 = `off`**；无 stable 基线，未启用任何涌现机制（来源：`.chorus/metrics.yaml`、`AGENTS.md` §7.2、`README.md`）。

## 2. 运行时架构（已实现部分）

```text
用户 ──对话──> Lead（DSH 宿主；当前唯一首屏通道）
                 │ 写任务板 / 派发 / 验收
                 ▼
        Chorus 运行时（本仓库产品代码）
        ┌────────────────────────────────────────────────┐
        │ Electron 壳（客户端，src/desktop）               │
        │   五屏：Workspace / Team / Tasks / Command /     │
        │         Timeline（S2-2）                         │
        │        │ HTTP /api/*                             │
        │        ▼                                         │
        │ chorusd 独立 node 进程（src/daemon）              │
        │   · /api/workspace|tasks|team|timeline|commands  │
        │   · POST /api/commands/:id/dispatch（202 异步）   │
        │   · 命令派发、结果合并、启动恢复、graceful drain  │
        │   · supervisor（scripts/chorusd-supervisor.mjs） │
        │        │ spawn / SDK                             │
        │        ▼                                         │
        │ DSH Lead session（src/runtime）                   │
        │   · 单角色、只读、单轮；maxTokens 4096            │
        │   · 强制 DSH_PERMISSION_MODE=read-only + 清洗     │
        │   · Electron 宿主 ELECTRON_RUN_AS_NODE=1          │
        │   · Lead session 持久恢复（resumeSession）        │
        └────────────────────────────────────────────────┘
                 │ 落盘
                 ▼
        .chorus/（workspace.json、commands.jsonl、command-results.jsonl、
                 tasks/board.jsonl、metrics/events.jsonl、daemon/、runtime/）
```

**依赖版本**：根依赖 `@deepseek-ai/dsh` 与 `@deepseek-ai/dsh-sdk-client` 必须 exact 同版本；`src/runtime/README.md` 记录为 `0.2.2-rc.4`。

**两条“任务板”必须区分**（常见混淆）：

| 名称 | 位置 | 当前内容 | 用途 |
|---|---|---|---|
| DSH 共享任务板（开发团队运行态） | 本会话 `team_task_*` 工具 | task-1…task-47（历史/进行中） | Lead 派发、验收、成员协作 |
| Chorus 产品自己的任务板 | `.chorus/tasks/board.jsonl` | 6 行，仅 T-0001 smoke | 产品 B0-1 的持久任务板实现与测试 |

## 3. S1–S3 纵向切片状态

| 切片 | 内容 | 状态 | 证据/来源 |
|---|---|---|---|
| **S1** | Electron dev 壳 + Chorus 名称/图标 v1.4 + 窗口期 | **壳完成；用户 L6 实机点检（任务栏/Alt-Tab/标题/关于页）待做** | `plan.md` D9；`resources/`/`artifacts/brand/`；`src/desktop/` |
| **S2** | 五屏 MVP UI + daemon 数据层/API；只读展示 | **S2-1/S2-2 完成；独立验收 request-changes 已修；用户 L6 待点检** | `plan.md` D10；`src/desktop/renderer/`；`src/daemon/README.md` |
| **S3-3a** | 单 Lead session + Command 真实派发 | **完成**：`POST /api/commands/:id/dispatch` 202→running→completed/failed；failed 可重试；**强制只读**（用户命令不能 shell/写文件） | `src/runtime/README.md`、`src/daemon/README.md`；`.chorus/reviews/S3-3a-review*.md`；`artifacts/s3-lead/` |
| **S3-3b-1** | 独立 `chorusd` 进程；壳只是客户端 | **完成**：关/重开壳不中断 daemon；pid/health/启动恢复 | `src/daemon/README.md`；`artifacts/s3-daemon/` |
| **S3-3b-2** | graceful drain + Lead session resume | **完成**：drain 等 running 命令完成/超时标 interrupted；重启后 resume 上下文 | `src/daemon/README.md`、`src/runtime/lead-session.ts`；`artifacts/s3b2/` |
| **S3-3b-3a** | supervisor 自动拉起 + 计划停止 | **完成**：kill -9 后指数退避重启；`daemon:stop` 不复活 | `scripts/chorusd-supervisor.mjs`；`artifacts/s3-supervisor/` |
| **S3-3c** | 工作区简报注入 + Lead 输出预算 | **完成**：≤4KB 只读简报 + maxTokens 4096；总结类命令有真实内容 | `src/daemon/workspace-brief.ts`；`artifacts/s3c/` |
| **S3-3b-3b / D28** | 6 角色 worker pool + 角色池切片接线 + 团队迁入 Chorus 自举 | **底座、fake-harness、真实 SDK 六角色会话、显式/并发任务调度与 GUI 最小入口已完成**：Tasks 侧栏 + HTTP run/schedule + 有界并发（1–4，不同角色/写域不相交）+ SDB NAV1–NAV7；双实例/升级回滚、团队 active 与用户 L6 仍待做 | `src/runtime/pool/`、`src/daemon/commands/`、`src/desktop/renderer/shell/tasks/`、`evidence/D28-L5/`、D-143/D-160/D-161/D-162 |
| **S3 整体目标** | 用户可在 Chorus 窗口下指令并调度团队 | **部分**：单 Lead 与角色池切片（fake harness）可跑；真实团队自举未验证 | 同上 |

**验收阶梯现状**（`AGENTS.md` §4）：L0 typecheck、L1 test（基线：14 files / 105 tests，2026-11-18 核验；本轮只核验到 14 个测试文件存在，未复跑用例数）、L4 build 曾通过；L2 golden/benchmark 未建立；L3 索引未接入；**L5 部分**（integration_smoke 3/3 + 真实 Electron 派发证据）；**L6 用户点检 S1/S2 部分待做**。

## 4. 工具链现状：Covenant / AOCI / 研究线

| 工具/线 | 现状（已核实） | 未做/边界 |
|---|---|---|
| **Covenant** | `tool/covenant/` = 上游 kit **0.4.0**（MIT）原样副本；`arch/chorus.cvn.yaml`（C4 容器）+ `arch/development-flow.cvn.yaml`（指令流程）已建，`arch/README.md` 记录 `check` 0 error / 0 warning；看板 `tool/covenant/viewer/chorus.html` 已生成 | `organization.cvn.yaml`、`index.yaml` 待建；团队可视化（0016）与 Covenant 魔改 L1 未做；**不得直接改 vendored `tool/covenant/`** |
| **AOCI** | **Chorus 尚未接入**：仓库无 `.aoci/`、无 `aoci.txt`；本会话 MCP 只有 `aoci`（repo=`D:\AAA_Jupyter\Memoria`）与 `aoci-covenant`（repo=`D:\AAA_Project\Covenant`），**没有 `aoci-chorus`** | 独立 Chorus 实例/注册/首索引见 0017（D43–D44，仅规划未执行）；不得把 Memoria 索引当 Chorus |
| **XERJ** | 未接入；用户明确“现在用不着” | 需要时另立评估 |
| **研究线 `research/`** | 论文调研团队编制/议程/来源地图已有（R0-3/R0-4 完成；R0-1/R0-2 进行中）；**团队未 spawn** | R0-5/R0-6 未开始；与 0014 SE 知识团队分工见 0014（提议） |

## 5. 团队角色（运行时事实）与已知漂移

**运行时 roster（2026-11-19，`list_agents` 核验）**：Lead + 7 个成员 = docs-curator（docs）、dev-implementer（core）、dev-reviewer（review）、design-lead（brand）、visual-designer（visual）、todo-curator（requirements）、slow-leader（architecture）。

**近期分工事实**：

- **todo-curator**：todo/规划 + 用户原话时间戳档案（task-47，`docs/chronicle/`）；
- **slow-leader**：低频 overview/架构/需求分析/第二意见（task-46，本文件即产物）；
- **designed 小组**：brand 简报与图标资产（核心 01-v1 已定）；
- **dev-implementer / dev-reviewer**：S3 实现与独立评审。

**已知文档漂移（本页登记，不自行修源）**：

| # | 漂移 | 事实 | 建议处理 |
|---|---|---|---|
| D-1 | 团队事实双源（**已解决**） | `AGENTS.md` 头部/§2、`.chorus/workspace.json`、`team/module-owners.md` 已同步 **8 人**（含 todo-curator、slow-leader，D-049）；`chorus-dev` taskTeam 仍只登记原 6 人、status=migrating（有意为之，不擅自塞新成员） | 已由 Lead 同步；taskTeam 迁移时再按迁移清单处理 |
| D-2 | 计划状态需持续核对 | `todo/plan.md` 任务清单与 D 编号状态条可能不同步（如 S1-1/S2-1/S3-1 行）；DSH 共享任务板个别任务状态需 Lead 核对 | Lead 核对任务板后修 plan；overview 不据此判断 |
| D-3 | `docs/reference/architecture.md` 过时 | 该文件 v0（2026-11-16）称“模块均为骨架（只有 README，无实现）”；S3 已有 runtime/daemon/tasks 等实现 | 保留为“架构草案”，由架构 owner 另立更新；本页不据此判断现状 |
| D-4 | docs 索引（**部分解决**） | `docs/README.md` 已登记 `chronicle/`、`architecture/`、`slow-leader/`、`requirements/`、0018/0019/requirements 文档（D-049 及后续）；**`fast-leader/` 与 0020 尚未登记**（本轮新增，Lead 写域） | Lead 在 `docs/README.md` 登记 `fast-leader/`、0020 及 0020 相关条目 |

## 6. 关键事实源地图（去哪看什么）

| 问题 | 看哪里 |
|---|---|
| 团队契约 / 写域 / 验收阶梯 / 机制开关 | [`AGENTS.md`](../../AGENTS.md)、[`.chorus/metrics.yaml`](../../.chorus/metrics.yaml) |
| 当前计划 / 待办 / 开放问题 | [`todo/plan.md`](../../todo/plan.md)、[`todo/requests.md`](../../todo/requests.md)、[`todo/decisions.md`](../../todo/decisions.md) |
| 用户到底在何时说了什么（逐字） | [`docs/chronicle/user-words.md`](../chronicle/user-words.md)（todo-curator 维护；条目状态见其 README） |
| 设计决策与论证 | `docs/design/00NN-*.md`（0012 壳/daemon 生命周期；0013 skill/worklog；0014 SE 团队；0015 索引边界；0016 团队可视化；0017 AOCI；0018 快/慢 leader；0019 人-agent 沟通；0020 多层记忆兜底） |
| 需求路由 / 人话输出 / 遗忘协议 | `docs/requirements/`（README、scenarios、triage-rules、evaluation、human-communication、context-recovery、drill-2026-11-19） |
| 快 leader 指针记忆（提案） | `docs/fast-leader/pointer-index.md`（骨架，待 Lead 确认后启用；只存指针） |
| 图示契约（C4/流程） | `arch/README.md` + `arch/*.cvn.yaml` + Covenant 看板 |
| 运行时实现与边界 | `src/runtime/README.md`、`src/daemon/README.md`、`src/desktop/`、`src/tasks/README.md` |
| 派发与收口流水 | `team/dispatch-log.jsonl`、`team/memory/<member>.md` |
| 评审 verdict | `.chorus/reviews/*.md` |
| 证据与产物 | `artifacts/`（gitignored 临时区，路径在任务 evidence 中） |

## 7. 当前主要风险/缺口（Top 5）

1. **单 Lead 上下文瓶颈**：所有用户消息、分类、派发、深设计共享 Lead 上下文；配套设计见 0018（快/慢 leader、通道、场景分类）与 0020（多层记忆兜底/慢 leader 指引，避免多跳）。
2. **6 角色团队真实自举未完成**：S3-3b-3b 底座、fake-harness、真实 SDK 六角色会话、显式/并发任务调度与 GUI 最小入口已通；团队 active、双实例与用户 L6 未验证，不能宣称团队已迁入。
3. **审批/denied 语义缺失**：只读拦截时命令状态可能仍为 `completed`，调用方不能把 completed 一律当成功。
4. **索引/契约工具未闭环**：AOCI 未接 Chorus、Covenant 团队可视化/组织契约未建；文档靠人工同步（本页已登记 4 处漂移）。
5. **L6 用户点检未完成**：S1 壳与 S2 五屏的实机点检、S3 命令的真实用户验收仍待用户。

## 8. 提案/计划（非现状，明确标注）

- 快/慢 leader 与需求分类：见 [0018](../design/0018-fast-slow-leadership-and-requirement-triage.md)（提议，待裁决 Q1–Q8）；
- 人-agent 沟通规范（快 leader“人话翻译”）：见 [0019](../design/0019-human-facing-communication-skill.md)（提议；P0 人工检查单 `docs/requirements/human-communication.md`）；
- 多层记忆兜底 + 慢 leader 指引：见 [0020](../design/0020-layered-memory-and-slow-leader-guidance.md)（提议；`docs/fast-leader/` 骨架待 Lead 启用）；
- 需求路由/评测 v0：`docs/requirements/`（规则 candidate，待 Lead 批准；演练见 `drill-2026-11-19.md`）；
- 上下文遗忘回答协议：`docs/requirements/context-recovery.md`（生效，D49）；
- 团队架构可视化（0016）与 AOCI 独立实例（0017）：提议，未实施；
- skill/worklog（0013）、SE 知识团队（0014）、模块 owner 粒度（0015 生效）：按 `todo/plan.md` D20–D44 排期；
- 6 角色团队迁移/自举：S3-3b-3b（D28）底座、六角色会话、显式/并发任务调度与 GUI 最小入口完成；团队 active/双实例/用户 L6 待做。

## 9. 记忆分层与兜底（提案，见 0020）

| 层 | 内容 | 状态（2026-11-19） |
|---|---|---|
| L1 热上下文 | 当前会话 | 现状（易丢失） |
| L2 快 leader 指针记忆 | `docs/fast-leader/pointer-index.md`（索引级缓存） | **提案/骨架**，待 Lead 确认后启用；只存指针与元数据 |
| L3 overview/架构知识 | 本文件 + `docs/slow-leader/` | 现状（本文件由 slow-leader 维护） |
| L4 持久档案/证据/代码/成员 | chronicle、decisions、任务板、repo、成员 | 现状（权威源） |

**检索顺序**：L1 → L2（命中且 TTL 内 → 直接去 L4 取证）→ L4（有指针时）→ L3（未命中/需判断 → 要一条指引）→ L4（按指引深入）→ 用户确认/登记缺口。**L2/L3 不替代 L4 事实源**；慢 leader 只给指引、不代查（避免多一跳）。

## 变更记录与核验方式

| 日期 | 变更 |
|---|---|
| 2026-11-19 | 首版（slow-leader，task-46）：定位、运行时架构、S1–S3 状态、工具链、团队与 4 处漂移、事实源地图、风险。 |
| 2026-11-19 | 复核更新（slow-leader，task-51）：HEAD 5630734；D-1/D-4 标记已解决/部分解决；补 0019/0020/requirements/fast-leader/context-recovery 指针；新增 §9 记忆分层（提案）。 |

**核验命令（只读）**：`git rev-parse --short HEAD`、`git status --porcelain`、`Get-ChildItem .chorus`、本会话 `list_agents`、`team_task_list`、读 `src/runtime/README.md`/`src/daemon/README.md`/`arch/README.md`/`docs/chronicle/README.md`。下次更新前先重跑这些核验，并更新 `last_verified_at`。
