# 当前计划（plan.md）

> **用途**：Chorus 当前阶段、任务清单与验收状态。本文件是活跃计划的唯一事实源。
> **目标读者**：Lead、需求解读角色、所有执行成员。
> **关联文档**：[`decisions.md`](decisions.md)（决策索引）、[`../AGENTS.md`](../AGENTS.md)（团队契约）、[`../.chorus/metrics.yaml`](../.chorus/metrics.yaml)（指标与开关）。

## 当前自主推进计划（2026-11-24 13:27，Lead 裁决）

> 用户指令：没有需要用户参与的点就继续推进并设立计划。以下项目默认由 Lead 自主执行；只有“用户拍板”或“L6 点检”列为暂停点。

| 序号 | 自主项 | 目标产物 | 验收 | 用户参与 |
|---|---|---|---|---|
| A1 | GUI 任务执行入口 | 在现有 desktop renderer 增加最小入口：选择 ready 任务与角色，调用 task run/schedule 的 IPC/控制面；不重做大型面板 | **用户可见 UI 已撤回（D-165）**：后端 `/api/roles`、`run`、`schedule` 与共享执行器保留；Tasks tab 未过 design-lead/visual-designer 评审，不得重新暴露；NAV8 机器门禁生效。L6 点检项改为“确认没有未设计入口” | 不需要实现，设计评审需 design-lead/visual-designer |
| A2 | 并发批量调度 | `task-scheduler` 支持有界并发（默认 1，显式并发上限），写域冲突/同角色 session 状态可见；串行仍是默认安全路径 | **已完成（2026-11-24）**：concurrency 1–4；仅不同角色 + 写域不相交同波；结果按原顺序；fake harness maxActive=2；真实 DSH 两任务并发证据 `evidence/D28-L5/amendments/v0.7/`；126 files/891 tests + check/build 全绿 | 不需要 |
| A3 | 剩余 SDB 风险巡查 | 按 `shared-behavior-registry.md` 扫描非 renderer 层（daemon/decisions/tasks/CLI）的同类散写；每发现一类先加机器检查再修 | **第一批完成（2026-11-24）**：执行 store 装配与冻结角色校验已收口；NAV6/NAV7 有 selftest；台账已更新。未声称未来 SDB 清零 | 不需要 |
| A4 | 正式证据与状态收口 | 把 A1–A3 的真实验证写入 `evidence/`，append-only；更新架构 overview 与计划状态 | **已完成（2026-11-24）**：`evidence/D28-L5/amendments/v0.8/`；126 files/891 tests + check/build 全绿；计划状态已同步 | 不需要 |
| A5 | 用户暂停点清单 | 汇总 L6、EXP-003 Q1–Q8、chorus-dev active、产品 pending 决策 | **已完成（2026-11-24）**：① L6 既有项用户已多次口头通过，D-171 落盘，不再重复索要；② EXP-003 Q1–Q8 参数；③ `chorus-dev` 是否切 active；④ 待决拍板（本地 `.chorus/decisions.jsonl` 当前统计 52 条 pending，测试分类按规则派生，以 DecisionPage 计数为准）。清单只列问题，不替用户裁决 | 需要 |

**执行顺序**：A1 → A2 → A3 → A4 → A5。每完成一项立即跑 `pnpm test`、`pnpm check`、`pnpm build` 并更新本节状态。

## 通信边 / control 语义 / 实时口径（T-0085，D-282，2026-11-30）

> **来源**：用户裁决 D-282（[`evidence/AGENT-FRAMEWORK-LEARNING-001/mvp-defaults-rulings-d282.md`](../evidence/AGENT-FRAMEWORK-LEARNING-001/mvp-defaults-rulings-d282.md)；决策见 [`todo/decisions.md`](decisions.md) D-282）。本节只维护**计划事实与前置/阻塞关系**，不改 `docs/research/agent-framework/editable-mvp-spec.md` 正文（其 v0.4 修订是后续任务）；历史计划不删除、不覆盖。

| 项 | 状态 | 口径（不得回退为 v0.3 默认） |
|---|---|---|
| 临时通信边 | **已裁决（覆盖 v0.3 Q1 默认）** | 按真实状态显示：agent 行为注册通信即显示边；通信关闭即消失。**MVP 预计不会出现临时通信，不为假想行为造语义**；不采用 v0.3 “关闭边保留 5 分钟”默认。边是观察事实，UI 只筛选不改写。 |
| 实时刷新 | **已裁决** | 事件驱动 + 断线重同步；**不承诺固定毫秒**（不写 SLA/毫秒指标）。验收看事件增量与 seq/gap 重同步是否正确，不看延迟毫秒数。 |
| **Agent 框架 MVP 设计** | **前置任务（尚未完成）** | control 通信语义的**唯一前置**；完成并让用户理解后，才能进入 control 语义裁决。 |
| **control 通信语义** | **BLOCKED（被阻塞）** | 必须先完成 Agent 框架 MVP 设计并让用户理解后再定；**MVP 阶段不得提前定义/实现/拍板**，任何规格或代码不得先写 control 语义作为默认。 |

**前置 → 阻塞关系（明确维护）**

- **前置：Agent 框架 MVP 设计（尚未完成）** → 完成后需让用户理解 → 由用户裁决 control 通信语义；在此之前不得推进。
- **被阻塞：control 通信语义（BLOCKED）**，不得提前定义；解除条件 = Agent 框架 MVP 设计完成 + 用户理解并明确裁决（由 Lead 记录新决策），否则保持 BLOCKED。
- 生效裁决以 D-282 为准：临时通信边按真实状态、control 阻塞、实时事件驱动 + 重同步；本节的 BLOCKED 状态只能被新决策解除，不得由实现/规格自行解除。

## 运行时收尾计划（2026-11-24，长任务 `goal-212951f9-8e4c-4569-9c4e-52f7e45adc94`）

| 项 | 目标 | 状态 | 用户参与 |
|---|---|---|---|
| R1 | 陈旧 daemon 识别与升级重启（buildFingerprint） | **已完成（2026-11-24）**：D-167；真实 stale daemon 自动 drain/spawn | 不需要 |
| R2 | 双实例 / shell 与 daemon 重启完整性 | **已完成（2026-11-24）**：D-166 一键重启先关旧 Electron 壳，用户确认无旧 Tasks UI | 不需要 |
| R3 | B0-1b 任务板底座遗留（evidence 存在性、board/events 原子性、锁边界） | **已完成（2026-11-24）**：D-168/D-169/D-170；证据存在性、完成事件补偿、锁边界回归；130 files/896 tests + check/build 全绿 | 不需要 |
| R4 | 治理审计 A4/A5 与 AGENTS §5 状态对齐 | **已完成（2026-11-24）**：AGENTS §5 改为事实（A1/A2/A3/A6/A7/A8 已实现，A4/A5 skipped）；不伪造通过 | 不需要 |
| R5 | 用户拍板 / L6 清单 | 沿用上文 A5，不重复 | 需要 |

## 阶段总览（chorus-meta-spec 08-adoption）

| 阶段 | 内容 | 状态 | 进入下一阶段条件 |
|---|---|---|---|
| P0 | L0 可靠性底座（四契约、验收阶梯、审计） | **进行中**（骨架已建，工具链/CLI/审计未完成） | L0 自检通过 + 任务板字段规范 |
| P1 | 基线测量（M2 collect） | 未开始 | ≥10 个同类任务，基线可重算两次一致 |
| P2 | 痕迹 shadow（M3） | 未开始 | P1 基线齐 |
| P3 | 评审 shadow→active（M4） | 未开始 | P2 稳定 |
| P4 | 拓扑实验（M6） | 未开始 | P3 稳定 |
| P5 | 自组织 active（M1） | 未开始 | P4 结论明确 |
| P6 | 策略更新 shadow（M5） | 未开始 | P5 稳定 |
| P7 | 个体适应度 / 淘汰 | 未计划（默认不启用） | P6 稳定 + 人类同意 |

**硬约束**：P0/P1 强制；无基线不开任何机制；样本不足保持现状并标 `experimental`。

## P0 任务清单

| ID | 任务 | 状态 | 验收 |
|---|---|---|---|
| P0-1 | 目录骨架 + 每目录 README + 根文件 | **已完成（2026-11-16）** | 布局自检通过 |
| P0-2 | 团队契约 L0 + 涌现层追加段 | **已完成（2026-11-16）** | `AGENTS.md` 落盘，生态位表无空行 |
| P0-3 | 指标字典 / 实验日志 / 评审协议 / 痕迹 schema | **已完成（2026-11-16）** | 文件存在且交叉链接 |
| P0-4 | 版本单一事实源 + 布局自检脚本 | **已完成（2026-11-16）** | `node scripts/check-version.mjs`、`node scripts/check-layout.mjs` 通过 |
| P0-5 | `pnpm install` + typecheck / test / build 跑通，记录基线 | **已完成（2026-11-16）** | install/typecheck/test/build/check 通过；测试基线 3 tests |
| P0-6 | CLI 骨架（`chorus` 入口）与最小任务板 / 事件日志实现 | 未开始 | 真实命令可跑，事件落盘 |
| P0-7 | 工具链接入：Covenant（看板）、AOCI（FRAS 索引）、XERJ（检索） | 未开始 | 看板可构建、索引可维护、检索可用 |
| P0-8 | 架构图 + 批注规范 + L0–L4 校验 | 未开始 | 图校验全绿 |
| P0-9 | 漂移审计命令（A1–A8）+ selftest | 未开始 | 注入假违规能被判定 |
| P0-10 | 团队常驻成员建立（按 `AGENTS.md` §2/§7.3） | 未开始 | spawn 带 mode/task/write_scopes |
| P0-N1 | 集群 MVP（3–5 agent + scheduler + 任务板 + 事件 + CLI） | **基本完成（2026-11-17，垂直切片）** | orchestration + integration_smoke 通过；真实 12 任务 baseline 未跑 |
| N1-1 | 资源预算/实验档位（`.chorus/runtime.json` + loader + 测试） | **已完成（2026-11-16）** | `src/config/runtime.ts`、3 个单测通过 |
| N1-2 | N1 实验协议 + 基准集 + EXP-001 预注册 | **已完成（2026-11-16）** | `docs/experiments/n1-experiment-protocol.md`、`benchmarks/n1/tasks.jsonl` |
| N1-3 | 基准 runner（orchestration fake）与结果归档 | **已完成（2026-11-16）** | 12 任务 3 runs 复现、acceptance 全 true；结果见 `benchmarks/n1/results/2026-11-16-orchestration-o1/` |
| N1-4 | orchestrator 核心（roster/scheduler/task board/events/metrics） | **部分完成（2026-11-16）** | event log、task board、benchmark 内确定性 scheduler 已实现；独立 `src/scheduler/` 与 roster 未抽离 |
| N1-5 | DSH worker 适配器（SDK：reasoning off、maxTokens、超时、事件） | **已验证（2026-11-17，临时 harness）** | integration_smoke 3/3 任务通过；产品化 `src/runtime/dsh-worker.ts` 未抽离 |
| N1-6 | 运行报告（任务 / 协作过程 / 产出 / 指标） | **已完成（2026-11-16）** | `chorus report`、`src/report/`、O1 `report.html` |
| R0-1 | 研究线来源地图（30 篇目标；当前 11 条） | 进行中（2026-11-17） | `research/sources/source-map.md` |
| R0-2 | Feng-Feng Wei EC×MAS 深读 + 概念矩阵 | 进行中（初始笔记） | `research/notes/2026-11-17-wei-feng-feng.md` |
| R0-3 | 研究团队编制与 spawn 规格 | **已完成（2026-11-17）** | `research/roster.md` |
| R0-4 | 研究议程 / 假设 / 90 天计划 | **已完成（2026-11-17）** | `research/agenda.md` |
| R0-5 | 选 2 篇 LLM MAS 基准做复现计划 | 未开始 | `research/reproductions/plan-*.md` |
| R0-6 | 研究基准 v0（协作任务 + 确定性验收 + 成本口径） | 未开始 | `research/benchmarks/README.md` |
| B0-1 | 持久任务板（跨 session：创建/认领/租约/心跳/重开/证据） | **已完成（2026-11-17；task-3 + F1 修复 task-7；独立复审 approve）** | 4 files / 19 tests；评审见 `.chorus/reviews/B0-1-review-r2.md` |
| B0-1b | B0-1 遗留：evidence 存在性、board/events 原子性、双模型收敛、main.ts 棘轮重构、锁边界 | 未开始（B0-1 复审遗留） | 逐项有回归测试/决策索引 |
| B0-2 | 产品化 DSH worker（`src/runtime/dsh-worker.ts`，超时/审批/事件） | 未开始（DSH 过渡团队执行） | integration 走产品代码而非临时 harness |
| B0-3 | 研发事件 schema + `report.html` 开发视图 | 未开始（DSH 过渡团队执行） | `dev.task.*` / `dev.commit` / `dev.review` / `dev.context.*` 可算 |
| B0-4 | 上下文 handoff（预算阈值 → 新 session + 记忆卡） | 未开始（DSH 过渡团队执行） | 触发一次 handoff 并恢复成功 |
| D0-1 | spawn DSH 过渡开发团队（Implementer + Reviewer） | **已完成（2026-11-17）** | dev-implementer / dev-reviewer 已 spawn；task-3/task-4 |
| D0-2 | `team/dev-ledger.jsonl` 最小研发账本（任务/派发/证据） | 待确认 | DSH 任务板不作组织真相 |
| C0-1 | Covenant 契约：`arch/chorus.cvn.yaml` / `development-flow.cvn.yaml` / `organization.cvn.yaml` | 待确认 | `covenant check` 0 error + 看板可开 |
| C0-2 | B0 任务卡加 `cvn_refs` / `architecture_change`；首个任务走 C0–C3 | 待确认 | 一次真实变更带契约 diff |
| M4-1 | 反“多声音淹没少数”：独立证据根、先独立后讨论、少数派报告、红队 | 提议（0009） | 规则进 AGENTS §7.6 后再实现 |
| MEM-1 | 记忆卫生：trash 目录 + TTL + memory-janitor + 禁止否定式 prompt | 提议（0009） | 注入路径不含 trash；删除审计可查 |
| B1-1 | 元团队 v0（Lead + Implementer + Reviewer） | 未开始（B0 验收后） | 3 个真实开发任务 + review + 过程指标 |
| B2-1 | 研发过程基线 + 一次策略/拓扑预注册实验 | 未开始（B1 后） | baseline + 预注册 + 可回滚 |
| S0-1 | 桌面壳路线确认（A 自建薄壳/B 拆件/C 改装）+ 名称/图标方向 | **已完成（2026-11-17：A + 名称 Chorus；迁移门槛确认）** | ADR-0010 决策生效 |
| S0-2 | Chorus 图标草案 2–3 个 + 应用名/`appId` 定稿 | **已完成（01-v1 v1.3 方案 A 全圆头；r4 approve；L6 待 S1）** | 用户选定，能区分 DSH |
| D1 | 设计小组 Art Director：品牌与图标方向简报（task-10） | **已完成** | brief 通过、用户可选 |
| D2 | 视觉设计师：竞品审计与参考板（task-11） | **已完成** | 参考板/约束可执行 |
| D3 | 图标概念板 3–5 版（task-12） | **已完成（4 版 + shortlist）** | 用户选方向 |
| D4 | 方舟 API 首轮 01/02 变体（task-13） | **已完成（6/6）** | 用户认可 01 v1/v3 |
| D5 | 回环 C 第二轮变体（task-14） | **已完成（8/8）** | 用户最终选 01-v1 |
| D6 | 01-v1 矢量精修 + 16px 光学版 + ico/png（task-15 + fix17 + smooth19 + corners21） | **已完成（v1.3；73 文件）** | 资产齐全、design-lead 评审通过 |
| D7 | design-lead 独立设计评审（r1–r4） | **已完成（request-changes → approve → r3/r4 approve）** | verdict + 必须修项 |
| D8 | 外环平滑 + 端部直角修复（用户两轮反馈） | **已完成（解析轮廓+真 Bezier；两端圆头）** | 1024/512/256/128 无直角、无折面 |
| D9 | S1 桌面壳接入 + 用户 L6 四场景点检 | **S1-1 壳完成；S1-2 图标 v1.4 已更新并重启；用户 L6 待实机点检** | 任务栏/Alt-Tab/窗口标题/关于页点检 |
| D10 | S2：5 屏 MVP（Workspace/Team/Tasks/Command/Timeline）+ daemon 骨架 | **S2-1/S2-2 完成；独立验收 request-changes（M1 只读截图/M2 seed 未入库/M3 基线）已修；用户 L6 待点检** | 5 屏可用、状态落 `.chorus/` |
| D11 | S3：团队迁移 + DSH session 重建 + 命令真实调度 | **S3-1 冻结/迁移清单；S3-2 SDK spike go；S3-3a 单 Lead 只读真实派发完成；S3-3b 6 角色待做** | 用户可在 Chorus 窗口下指令 |
| D12 | S3-2：DSH SDK 单 session spike（go/no-go） | **已完成：GO（约 7s，CHORUS_SDK_OK）** | 能起 runtime/单轮对话/证据 |
| D13 | S3-3a：单 Lead session + Command 真实派发 | **已完成（Electron runtime 修复 + failed 重试；10/74 tests）** | Command 可派发并显示结果 |
| D14 | S3-3b：持久 daemon 拆分 + 6 角色 session + 审批/工具策略 | 未开始 | 壳重启不中断团队；6/6 session、工具审批、上下文延续 |
| D17 | S3-3b-2：graceful drain + Lead session resume | **已完成（12/91 tests；drain 等完 67.2s、session 重启后回答 42）** | 计划内重启不丢任务/上下文 |
| D18 | S3-3b-3a：supervisor 自动拉起 + 计划停止 | **已完成（14/105 tests；kill -9 后 656/1211ms 恢复，stop 不复活）** | daemon 崩溃自动恢复 |
| D28 | S3-3b-3b：6 角色 worker pool + 双实例/升级回滚 + 团队迁移演练 | 未开始 | 团队搬入 Chorus 且可自举 |
| D19 | S3-3c：工作区简报注入 + Lead maxTokens 4096 | **已完成（13/97 tests；C-0024 总结 850 字、finish=completed）** | 总结类命令有真实内容 |
| D15 | Covenant 工具接入：`tool/covenant` + Chorus 架构/流程契约 + 看板 | **已完成（kit 0.4.0、2 docs check 0 error、board 已生成）** | 用户可通过 Covenant 看板查看 |
| S1-1 | Electron dev shell + Vite web 骨架 + Chorus 名称/图标 | 未开始 | 窗口标题/任务栏/关于页为 Chorus |
| S2-1 | Chorus daemon + 常驻工作区 `chorus` + 团队/任务/指令/事件 5 屏 | 未开始 | 用户能在 Chorus 窗口创建/查看任务 |
| S3-1 | 团队迁移：导入任务/记忆卡，重建 DSH sessions | 未开始 | 用户在新窗口下第一条指令，旧 DSH 任务板停用 |
| S4-1 | 打包态（后续） | 未开始 | 安装包/图标/签名 |

## 后续工作项：skill 沉淀与日志机制（D20–D27）

> 来源：用户 2026-11-18 原话（`requests.md`）+ 提案 [`docs/design/0013-agent-skill-and-worklog.md`](../docs/design/0013-agent-skill-and-worklog.md)（task-42）。**本组项在 0013 获用户/Lead 裁决前不启动实现。**

| ID | 工作项 | 优先级 | 依赖 | 验收 |
|---|---|---|---|---|
| D20 | P0：`team/skills/` + `team/worklog/` 目录与 README 五段语料、skill/worklog 模板、Lead 手写试点 | P1 | 0013 确认；Lead 在 AGENTS/team 登记写域 | 模板/索引存在；1 篇真实逐任务日志；1 条 candidate skill |
| D21 | P1：任务板 complete 时自动生成 worklog 骨架，执行者补写 lessons/failures/next | P1 | D20；B0-1 complete 钩子（已完成） | 连续 3 个任务有骨架且作者补写；无 events/trajectory 原文粘贴 |
| D22 | P1：skill candidate 提取（作者自报 / Lead 提取）+ `team/skills/INDEX.md` 维护 | P1 | D20 | INDEX 可查；candidate 字段完整、有证据 |
| D23 | P2：日/周摘要生成 + 重复失败（≥2 次）汇总转任务 | P2 | D21 | 1 份周摘要；≥1 个重复失败被识别并转任务 |
| D24 | P3：skill 晋升评审检查单 + active/deprecated 流程 | P2 | D22、D23 | 1 个 skill 走完 candidate→active；1 个 deprecated |
| D25 | P3：Lead 派单推荐（任务卡 `skill_refs` / `prior_worklogs` / `expected_failure_modes`）+ 交接注入 | P2 | D24 | 派单带 skill 引用并被验证有效；交接按顺序注入 |
| D26 | 观测：skill 复用次数、首次成功率、重复失败率、worklog 覆盖率（手工→自动） | P3 | D23、D25；需 `metrics_version` +1 | 指标可复算两次一致；只观测不排名 |
| D27 | 可选：晋升到 DSH 用户级全局 skill 库的人工门 | P3 | D24 + 用户确认 | validator/portability 通过；人工审批记录 |

**硬约束**：worklog/skill 不作验收事实；不做个人绩效排名；不复制 memory card/events/trajectory 原文；不引入新服务（检索需另立 ADR）。

## 后续工作项：软件工程知识团队（D29–D35）

> 来源：用户 2026-11-19 原话（`requests.md`）+ 提案 [`docs/design/0014-software-engineering-knowledge-team.md`](../docs/design/0014-software-engineering-knowledge-team.md)（task-44）。**在 0014 获用户/Lead 裁决前不建目录、不 spawn。**

| ID | 工作项 | 优先级 | 依赖 | 验收 |
|---|---|---|---|---|
| D29 | P0：SE 知识团队定位裁决 + `team/knowledge/` 目录/README 五段 + 案例模板与选择协议 | P1 | 0014 确认；Lead 在 AGENTS/team 登记写域 | 目录/模板/协议存在；写域已登记 |
| D30 | P0：3 个真实案例报告（B0-1 并发 lost-update / S3-3a read-only P0 / S3-3b drain-resume）+ 独立复核 | P1 | D29 | 证据链（路径/哈希/窗口）可复核；含 ≥1 失败案例；评审意见 |
| D31 | P1：案例库 + 编码手册 v0 + 失败模式分类 v0（双人编码一致性） | P1 | D30 | 判定规则可执行；≥2 案例使用同一手册；一致性记录 |
| D32 | P1：1 个基准任务规格交 benchmark owner（任务/验收/污染/成本） | P1 | D30、D31 | owner 采纳或拒绝且有理由；任务可执行 |
| D33 | P2：1 个 EXP 预注册草案 + 测量方案 + metrics 口径提案 | P2 | D32、EXP-001 | experiment owner 采纳；指标提案含反 gaming；口径变更走 `metrics_version` |
| D34 | P2：双周案例/方法研讨 + 月度“案例→方法→任务”gate | P2 | D29 | 研讨 memo；每月 1 页简报；产出任务进计划 |
| D35 | P3：案例自动采集/回放 + 与 Chorus 事件导出/报告集成 | P3 | D31、D33、S3 运行时事件 | 自动骨架人工复核通过；重放两次一致 |

## 后续工作项：课程档案 / 模块 owner / AOCI（D36–D38）

| ID | 工作项 | 优先级 | 依赖 | 验收 |
|---|---|---|---|---|
| D36 | 模块 owner 表 + 文件粒度守卫：`team/module-owners.md`、`scripts/check-granularity.mjs` 纳入 `pnpm check` | P1 | 无 | `pnpm check` 绿；每个 `src/*` 有 owner/README；超 300 行会被拒绝 |
| D37 | AOCI 接入 Chorus：另配 Chorus 仓库根/scope、主索引与维护批次 | P2 | 独立 AOCI 实例/配置；owner 登记 | AOCI root 指向 Chorus；全量索引可用；不冒充 Memoria 索引 |
| D38 | 课程档案维护：`research/archive/se-intro/` 的清单/哈希/PDF 本地副本；新增档按同一格式 | P2 | 无 | 清单可复核；版权/排除项明确；SE 团队可直接引用 |

**硬约束**：SE 团队产出只作提案（基准/实验/指标由各自 owner 定稿）；不复制原始事件/命令输出；不做个人绩效排名；不替代评审/验收；不新增顶层目录。

## 后续工作项：团队架构可视化（D39–D42）

> 来源：用户 2026-11-19 原话（`requests.md`）+ 提案 [`docs/design/0016-architecture-visualization-in-chorus.md`](../docs/design/0016-architecture-visualization-in-chorus.md)（task-45）。**在 0016 裁决前不改 `tool/covenant/`、不建生成器。**

| ID | 工作项 | 优先级 | 依赖 | 验收 |
|---|---|---|---|---|
| D39 | P0：数据管道 + `scripts/gen-team-cvn.mjs` + `arch/generated/team.cvn.yaml`（组织/角色/写域/任务归属）+ `covenant check` 0 error | P1 | 0016 确认；写域登记（scripts/arch/renderer） | 图可打开；覆盖全部成员与 role/domain；生成幂等；无敏感信息 |
| D40 | P1：只读渲染 + Team 屏“架构图”tab（daemon 静态路由 + iframe + 陈旧提示） | P1 | D39 | Chorus 窗口内可看图；数据与 workspace/board 一致；只读 |
| D41 | P1/P2：Covenant 魔改边界落地：L0 语义损失清单 → 如需 L1 `team-org@1` patch/overlay + upstream sync + MIT/UPSTREAM 记录 + arch/README 规则修订 | P2 | D39、D40；用户/Lead 批 L1 | L1 可重复构建；升级可重放；golden 回归通过；规则变更已登记 |
| D42 | P2：bundle 三图（产品/流程/团队）+ 事件刷新 + `--check` 漂移 + 只读回链 | P2 | D40、D41；S3 运行时事件 | 三图并列；刷新/陈旧提示；评审可引用快照 |

## 后续工作项：AOCI 独立实例（D43–D44）

> 来源：用户 2026-11-19 原话（已授权）+ 提案 [`docs/design/0017-aoci-chorus-bootstrap.md`](../docs/design/0017-aoci-chorus-bootstrap.md)（task-45）。**本次只规划，不执行 init/不写索引。**

| ID | 工作项 | 优先级 | 依赖 | 验收 |
|---|---|---|---|---|
| D43 | AOCI 独立 Chorus 实例：探针 → `init` → scope/排除 → `scan` baseline → `.aoci` git 边界 → owner/回滚预案（人工执行） | P1 | 用户授权（已有）；Lead 指派 Indexer；0017 Q1–Q4 | `aoci.txt`/`.aoci` 生成且 baseline 绑定 commit；`.env`/artifacts/PDF 被排除；AGENTS.md 改动已 review |
| D44 | `aoci-chorus` MCP 注册 + 首次索引（overview/maintain/update 批次 + verify aligned）+ 文档分工/索引链接 | P1 | D43；现有 aoci/aoci-covenant 不动 | overview 返回 Chorus root；verify aligned；现有两实例零改动；文档已链接 |

## 后续工作项：快/慢 leader 与消息通道（D45–D47）

| ID | 工作项 | 优先级 | 依赖 | 验收 |
|---|---|---|---|---|
| D45 | P0 手动路由：Lead 按 0018 §4.4 分类；todo-curator 逐条 chronicle；slow-leader 维护 overview；3 条真实消息路由演练 + 记录 | P1 | 0018 确认；chronicle 已建 | **已完成（3/3 事后一致；drill-2026-11-19）** |
| D46 | 需求分析流程：`docs/requirements/` 场景表/决策表/评测 rubric（slow-leader 起草、Lead 批准） | P1 | D45；Lead 批目录 | **v0 已建（规则 candidate，待双人标注/Lead 批）** |
| D47 | 抄录自动化：用户消息→chronicle 的确定性管道 + 日检对账 + dispatch-log turn 关联；不新增抄录 agent | P2 | D45；Chorus/脚本层 | 每条用户消息有 chronicle 条目或缺口告警；重复投递幂等 |
| D48 | 人-agent沟通规范：快 leader 用户面输出检查单 H1–H10；去内部代号、事实/提议/不确定分开、计划≠完成；P0 人工+5 示例自检，P1 模板化/抽查 | P1 | D45、0019/human-communication 批准 | 用户可见输出通过检查单；不出现未解释的内部编号；风险/不确定不丢失 |
| D49 | 上下文遗忘回答协议：承认不确定→按 chronicle/overview/决策/任务证据检索→四段式回答→找不到问一个收窄问题；不编造、不甩编号 | P1 | D45、chronicle、overview | 3 个验收场景通过；查不到时明确说查过什么；不把计划当完成 |
| D50 | 安全：对 tracked 文本做 secret 扫描（sk-/Bearer/api_key/.env）并纳入检查；清理已泄漏 key（轮换 + 历史重写需用户授权） | P1 | 用户轮换 key；D-053 | 当前树 0 明文；历史处置有记录；扫描误报可解释 |
| D51 | 多层记忆：`docs/fast-leader/` 指针索引（≤20 条，只指针）+ 慢 leader 指引协议（≤10 行、不代查）+ “事实必须指到源或标未验证”硬规则 | P1 | D45；0020 批准；16 条种子逐条复核 | 缓存命中≤1 分钟；慢 leader 不代查；冲突以源为准；用户可见事实有来源 |
| D52 | 辩证兜底：低频触发 + 一轮正题/反题/合题 + 5 句用户反馈模板；重大决策记录正/反/合摘要 + 未决 open；先用 3 个真实案例演练 | P1 | D45；0021 批准；slow-leader 可被请求做反题 | 3 个案例有正/反/合记录；不拖延简单执行；用户能看懂反方与拍板项 |
| D53 | **已完成（首版，2026-11-19）**：Chorus 内运行垂直切片：一条用户消息→快 leader 分类/通道→一个 worker 派发→结果事件→人话回报；持久事件日志、重启恢复、单写者/去重；保留 DSH 手工兜底与影子双跑 | P0 | D28 父项；D-056；现有 daemon/session/supervisor | 真实请求端到端无需 Lead 手工中继；事件可回放；daemon 重启不丢任务；无重复派发；可回退 DSH |
| D54 | 下游挑战通道：专职执行者可直连快 leader 提交有证据的不同意见（不经 slow-leader 中转）；快 leader 记录采纳/修改/拒绝理由；重大分歧可见；安全/不可逆风险可升级；≤1 页、一轮、禁止无新证据翻案 | P1 | D52；0021 更新；slow-leader 不当关卡 | 至少 2 个真实下游异议被记录/回应；未被静默吞掉；无噪声化 |
| D55 | 运行时队列 + Command 屏最小 UI：runtime channel 串行队列、busy 202 queued、完成后自动 pump、重启恢复 pending、legacy 隔离；Command 屏“发送到运行时”/队列状态/route 展示 | P1 | D53；task-56 | 真实队列恢复两条命令并跑完；130 tests 全绿；UI 静态/接口冒烟通过 |
| D56 | 桌面启动可靠性：daemon spawn 日志、startup 3 次重试、运行期 watchdog 自动拉起/重连、关壳如实记录 alive/dead | P1 | task-57 | 真实 kill daemon 后 316ms 恢复；日志有原因；139 tests 全绿 |
| D57 | 运行时 UI/启动修正：队列接收后发送按钮立即恢复（不 await 完整轮询，可连续排队）；快捷启动只走单 daemon ensure，避免 supervisor+Electron 双实例/5179 错端口 | P1 | D55/D56；用户实测反馈 | 按钮可在运行中继续发送；5178 单 daemon；139 tests 全绿 |
| D58 | **Chorus 内建能力层**（AOCI/索引、Covenant/架构、XERJ/检索）：定义 `IndexService`/`ArchitectureService`/`RetrievalService`；索引与架构数据归 `.chorus/`；daemon 拥有调度/健康/UI；AOCI 作为兼容格式/迁移来源，Covenant 作为 vendored 库/格式，XERJ 仅可选内部后端；进程隔离仅作为受管 worker | P1 | D-064；D43/D44 方向修正；慢 leader 之后 | 索引可在任务完成后自动更新；架构看板在 Chorus 内可读；无外部 AOCI/Covenant 产品依赖；状态在 UI 可见 |
| D59 | 慢 leader 按需触发：快 leader 决定一次非审批审查；独立 session；高风险/歧义/冲突才触发；失败继续 worker 但明确标注；结果/事件/UI badge 可追溯；worker max-tokens 截断显式提示 | P1 | D52/D54；task-58 | 真实高风险请求触发 slowReview=true 且 dissent 可见；普通请求不触发；153 tests 全绿 |
| D60 | MVP 文档编译/预览：按**能力**建 `src/document/`（Markdown 适配器 `formats/markdown/`，不建 `src/markdown`/`src/c`/`src/python`）；移植 Memoria 编译器子集（用户自有项目，D-068；保留来源/许可）；先做源码范围可映射的 block/inline AST → 安全 HTML 预览，再为后续 IDE 源码↔预览同步留接口；设计/布局由前端设计组收口；task-62 | P1 | D-068；用户新需求；task-60 设计规范 | 同一 Markdown 渲染稳定、可定位到源码行、前端可显示；不把 Memoria 图谱/FSRS/全应用带入 MVP |
| D61 | 决策/拍板协议 + Decision Inbox：结构化 DecisionRequest；持久 append-only；幂等、resolve 仅 user、agent 只能 create/wait/cancel；wait 超时明确“未批准”；Command 屏最小收件箱 | P1 | task-59；D-063 | 真实 API 全链路；174 tests 全绿；重启不丢；前端视觉待设计组 |
| D62 | 前端设计体系 P0：token/控件工厂/6 导航/Decisions 屏/可拖拽布局；不引入框架；复用现有决策 API；设计规范 + 视觉资产 + 实现拆 UI-1..9 | P1 | D-070；task-60/61/63/64/65 | 规范可执行；视觉资产交付；P0-A/B 实现；用户 L6 验收 |
| D63 | MVP 文档编译/预览：`src/document/` 能力目录（Markdown 适配器、AST/source map、安全 HTML）；只读 `/document/*.js` 静态路由；Workspace 内嵌预览 | P1 | task-62；D-068 | 28 files/190 tests 全绿；安全/XSS/源码映射/路由测试通过；图片/表格等明确未支持 |
| D64 | 前端 P0-A：token/base + 控件/组合件工厂 + Workspace/Team/Tasks/Timeline 迁移；Command/6 nav/Decisions/布局留给 P0-B | P1 | task-64；D-070 | 29 files/199 tests 全绿；品牌 hex 收敛到 tokens；旧 testid/行为保留；真实视觉 L6 待用户 |
| D65 | 视觉评审 v0.2：request-changes（M1 主 CTA 朱砂、M2 danger token、M3 resolution.note、M4 opacity/translate、M5 校验证据）；v0.3 复审 approve；P0-A 图标/P0-B 插画可集成，P0-C 卡板作 UI-6 依据 | P1 | task-66/67；D-070 | 评审文件落库；visual v0.3 文字订正后收口；卡板不嵌入运行时 |
| D66 | 前端 P0-B：Decisions 独立屏（第 2 导航 + badge）、6 导航、`chorus.layout.v1` 可拖拽/折叠/记忆布局、Command 迁移工厂、36 图标/3 插画接入、旧 Decisions 样式清理 | P1 | task-65；D-070/D-073 | 32 files/208 tests 全绿；无重复 decisions API/Inbox；真实 Electron L6 待用户；历史行点击/alias 清理留后续 |
| D67 | IDE 式文件树 Explorer + 只读文件查看：设计规范完成（Workspace Files 模式、不新增第 7 nav、懒加载、左侧 Explorer + 右侧 Viewer）；daemon 只读 tree/file API 完成（33/219 tests）；UI-10..12 实现中（设计裁决见 D-079） | P1 | D-076/D-078/D-079；task-68/69/70 | 设计/API 已就绪；UI 文件树/查看器实现；真实视觉 L6 待用户 |
| D68 | 只读文件 API 完成：`GET /api/workspace/tree`（depth 1..8、entries≤500、忽略目录、truncated）与 `/file`（UTF-8 原样、binary 标记、512KiB、敏感路径拒绝、realpath 防穿越/符号链接）；`read-routes.ts` 60→7 行薄 re-export，实现移入 `read-routes-impl.ts` 271 行满足 L12；`api.ts` 0 diff；33 files/219 tests 全绿 | P1 | task-69/71；D-076 | 只读安全 API；无写操作；UI 仍待设计规范 |
| D69 | Files UI 完成：Workspace 内 `#/workspace/files` 模式；Explorer 懒加载/展开折叠/键盘/ARIA/截断，宽度可拖拽/折叠/记忆；Viewer Markdown 编译+源码范围、文本/代码只读、binary/413/403/404/empty/error、刷新/复制路径/范围 toggle；删除原生 picker/document-preview；不新增第 7 nav；35 files/225 tests 全绿 | P1 | task-70；D-078/D-079 | 功能 UI 完成；P0-E 图标仍占位；真实 Electron L6 待用户 |
| D70 | 修复 Electron/daemon 重复实例：`detectDaemon` 以 health 为准，不再因 Electron 的 pid 存活检查误判而 spawn 第二 daemon；实测 5178 单实例复用，桌面窗口打开后不再出现 5179。新增回归测试（健康但 pid stale 仍复用） | P0 | D-075；用户报告重复 daemon/无法启动 | 35 files/226 tests 全绿；当前 5178 单实例；后续可再加 ensure 锁 |
| D71 | Files Explorer 接入 P0-E 图标：manifest 44 主源/58 光学版经 design review approve；dev 重新生成 44 键 `ui/icons.js`（旧 36 逐行不变），替换 folder/file/chevron 占位；Files 类型映射/16px optical/chevron 非 tab stop；35 files/227 tests 全绿 | P1 | task-72/73/74；D-080 | 图标接入完成；真实视觉 L6 待用户 |
| D72 | Dev 态 F12：Electron 主进程支持 F12 / Ctrl+Shift+I 切换 DevTools；`--devtools` 启动仍可 detached 打开；抽到 `src/desktop/devtools.ts` 避免 main 膨胀；36 files/230 tests 全绿 | P0 | 用户要求前后端设计对齐 | 可直接 F12 检查 DOM/CSS/布局；仅 dev shell 生效 |
| D73 | Files 文件树 + 文本区域导航/布局重做：用户已拍板 **A-lite 只读**；设计完成，dev 实现完成——Explorer 200–320 + 多 tabs（≤10）+ breadcrumb + Alt 历史 + 全高只读区 + Markdown Preview/Source；37 files/236 tests 全绿 | P1 | 用户反馈；task-75/76；D-085/D-086 | A-lite 首版完成；真实视觉 L6 待用户；编辑/分栏/搜索/多根 P1/P2 |
| D74 | 修复图标虚线框：`.c-icon` 全局 `border: 1.5px dashed` 是图标外框来源；移除真实 SVG 的边框，仅缺图占位保留 `.is-missing` 虚线；36 files/231 tests 全绿 | P0 | 用户反馈“很多图表有圆角矩形虚线框” | 真实图标只保留内部线稿；刷新生效 |
| D75 | Sessions 混合会话屏设计完成并拍板：Command→Sessions（6 nav、#/sessions、#/command 兼容），左 run 列表 + 主事件流（user/answer/route/slow/worker 事后摘要/truncated/queue/decision）+ 右上下文栏 + composer；只用现有 commands/queue/messages/decisions 数据，不建第二套消息存储；P0 不 streaming/群聊/内联审批；UI-17..20 已实现，42 files/255 tests 全绿 | P1 | 用户拍板混合 Session；task-77/79；D-088/D-089/D-092 | 首版可用；headless Edge smoke 通过；真实 960/L6 待用户；transcript/搜索/审批内联 P1 |
| D76 | 修复图标虚线框（与 D74 同轮，记录当前基线 36/231） | P0 | 用户反馈 | 已完成并提交 |
| D77 | Dev 批注板移植完成：点选元素 → selector/testid/text/route/rect → 写批注 → 自动保存到 `.chorus/dev-annotations.jsonl`（append-only/last-write-wins），GET/POST/PATCH API；Alt+Shift+A、shadow DOM 可拖动面板、marker/列表/resolve、离线 outbox 自动重试；无导出按钮；仅 dev flag 注入；39 files/243 tests 全绿 | P0 | 用户要求移植 Memoria 批注板并去掉手动导出；task-78 | 自动保存/恢复可用；真实 L6 交互待用户；无截图/多人；Session 展示 P1 |
| D78 | 批注板反馈修正：面板背景改为 0.97 不透明+blur；列表/编辑区增加删除批注（soft delete tombstone，GET 过滤），保留 Resolve/编辑；定向测试 6/6 | P0 | 用户反馈背景太透明/没有删除；D-091 | 刷新生效；可删除并保留审计 |
| D79 | VS Code 风格 Shell 设计完成：7 nav（Files 与 Workspace 同级）、无 activity bar（P1）、Files 全高 Explorer+editor、Workspace Overview、topbar workspace switcher、daemon 重启切换、活跃任务阻止切换；UI-21..23 待实现 | P1 | 用户要求 Files 同级/VS Code 风格/多工作区；task-80；D-094 | 设计完成；实现排在前置改造后 |
| D80 | 多工作区架构方案完成：应用级 userData `workspaces.json`、P0 停旧→ensure 新（单活跃）、活跃任务阻止切换、控制面走 Electron IPC、不扩 `/api/workspaces`；前置需 app root/workspace root 分离、应用数据目录、单实例锁、`/api/state` additive；plain 工作区 P0 拒绝，P1 显式初始化 | P1 | 用户要求多工作区；task-81；D-093 | 架构+前置完成（task-83）；注册表/切换 UI 待 task-85；Electron 真实启动/userData 迁移 L6 未验证 |

| D81 | 批注 triage 协议完成（task-82）：批注只作为设计输入；Lead 只建 triage/路由/验收/按表 PATCH，不再手读/改 UI；design-lead 分类/严重度/verdict/target；visual 只资产；dev 只按 UI 任务实现；slow-leader 架构；`resolved/deleted` 只 append PATCH，deleted 保留 tombstone；当前 3 条 open 已归口 task-80/84/85 | P0 | 用户批评 Lead 不应代做前端设计判断；task-82；D-095 | 协议 + 分类表已产出；后续按表执行 |
| D82 | 批注根节点回归：文件树根点击 toggle 已由 Lead 临时修，设计 triage 要求 dev 补回归测试并入 dev 实现/design 验收；Lead 不再继续改 UI | P0 | 设计 triage 表；D-095 | 待 dev 补测试；根 bug 已修 |
| D83 | Memoria Markdown AST 内核移植完成并通过独立复审：14 个文件夹、40 源码 + 14 README；AST 每 block/inline 带 source range；source-gen round-trip；position 双向映射 + validate；能力矩阵 13/10/3；CRLF/围栏/canonical/转义位置边界已修；旧入口 8 文件只减；50 files/399 tests 全绿。待接 DOM 编辑/预览与 P1 节点 | P1 | 用户要求 AST 内核与双向同步基础；task-86/88/90/92；review 87/89/91/93 approve | 内核完成；独立复审 approve；编辑/预览 UI 接入 P1 |
| D84 | src 模块目录组织审计完成（task-94）：daemon 28/runtime 13/desktop 10 平铺，3 个模块级循环（daemon↔desktop、daemon↔runtime、report↔benchmarks），守卫只查顶层 README；批准 B0 守卫基线→B1 脚手架→B2 contracts→B3 runtime→B4 daemon→B5 desktop，纯移动/入口不变；P1 做 tasks/benchmarks/report/cli、renderer、tests 镜像与文档同步 | P0 | 用户批评 src 规范不到位；task-94；D-103 | **B0–B6 完成并独立复审 approve**：B0 守卫+债务基线、B1 脚手架、B2 contracts、B3 runtime、B4 daemon、B5 desktop；debt 23→12（均 P1），daemon/runtime/desktop 根已收口；50 files/399 tests；L5 Electron smoke 13/13；P1 剩余 renderer/tasks/bench/report/cli/4 facade/bench-report 环 |


> 父项 D37（AOCI 接入 Chorus）保留为总项；D43–D44 完成后 D37 才可标记完成。可视化父项与 `arch/README.md` “不 fork”规则的关系见 0016 §4（需 Lead 修订）。

## Backlog / 待实验（不排期、不实现、不拍板）

> 只登记“值得做实验验证”的想法；**不进阶段计划、不占 D 编号、不承诺实现**。实验前必须按 `docs/experiments/experiment-log.md` 预注册（指标/基线/成本/反作弊/kill switch），实验负责人待定。

| ID | 条目 | 状态 | 来源 | 关联资产 | 前置/约束 |
|---|---|---|---|---|---|
| BKL-01 | **Memoria 知识点索引 × AOCI：提升 agent 阅读效率** | **待实验设计**（不实现、不拍板） | 用户原话 2026-11-22（[`todo/requests.md`](requests.md) 2026-11-22 节；chronicle `U-20261122-01`） | [`docs/architecture/memoria-markdown/migration-plan.md`](../docs/architecture/memoria-markdown/migration-plan.md)（S1a 阅读骨架）、AOCI（[`docs/design/0017-aoci-chorus-bootstrap.md`](../docs/design/0017-aoci-chorus-bootstrap.md) 独立实例 + [`docs/design/0015-module-ownership-and-index.md`](../docs/design/0015-module-ownership-and-index.md) 索引边界 + 本计划 D58 内建能力层）、[`src/document/README.md`](../src/document/README.md)（阅读增强能力宿主） | 先完成 S1a 与 AOCI 现状梳理；实验需预注册（实验负责人待定）；不检查/不改 AOCI 正式索引作为实验前置数据 |

**BKL-01 研究目的**：验证“Memoria 的知识点索引机制（按知识点组织/定位文档的能力）能否让 agent 更快定位、阅读、理解文档”，并探索与 AOCI 的 FRAS 索引 / Entry / Overview 结合的方式；属阅读效率实验，不是产品功能承诺。

## P1 准备

- 任务类固定为 `doc` / `code-small` / `code-large` / `review` / `research`（见 `.chorus/metrics.yaml`），不得临时新造；
- 每个任务状态变化追加一行事件到 `.chorus/metrics/events.jsonl`；
- 完成 ≥10 个同类任务后，把 **G02/G03/G05/G08** 基线回填 `.chorus/metrics.yaml`（G01/G09/G20 依赖 M4，P3 后回填）；
- 基线必须带 `{value, n, window, commit, date}`，且可重算两次一致。

## 开放问题（需用户确认）

1. 产出形态：先做能力 spike（D）；用户判断 A（插件）可能行不通，最终 A/C/B 由证据决定。见 `decisions.md` D-011、`docs/design/0003-capability-spike.md`。
2. LICENSE 与 git 远端：未定，暂不创建 LICENSE、不配置远端。
3. 团队常驻成员的起始编制（先最小 3 人还是直接按生态位全建）。
4. must-have 能力清单（spike §2）是否需要增删：尤其是「自定义工作台 UI」「替换 agent loop」是否属于自用必需。
5. skill 沉淀与日志机制的存储位置/写域/保留期/是否晋升 DSH 全局库：见 `docs/design/0013-agent-skill-and-worklog.md` §10（Q1–Q7），待用户/Lead 裁决后启动 D20。
6. 软件工程知识团队的定位/起步人数/存储与**案例数据边界**/与论文团队及基准实验接口：见 `docs/design/0014-software-engineering-knowledge-team.md` §11（Q1–Q7），待用户/Lead 裁决后启动 D29。
7. 团队架构可视化的入口（Team tab/新屏）、Covenant 魔改层级（L0 映射/L1 扩展/L2 fork）、生成物是否入库：见 `docs/design/0016-architecture-visualization-in-chorus.md` §10（Q1–Q7），待裁决后启动 D39；涉及修订 `arch/README.md` 的“不 fork”规则。
8. AOCI 独立实例命名/scope 排除/owner/首索引粒度：见 `docs/design/0017-aoci-chorus-bootstrap.md` §9（Q1–Q7），待裁决后由 Lead 指派 Indexer 执行 D43。
