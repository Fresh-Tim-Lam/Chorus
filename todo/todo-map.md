# todo 地图（todo-map.md）

> **用途**：把 `todo/` 与 `docs/chronicle/` 里散落的活跃项、阻塞项、待认领项、最近完成、依赖链与里程碑汇总成一张可核对的地图；只做视图，不新增事实源。
> **目标读者**：Lead、team-architect、todo-curator、需要知道「现在做到哪、卡在哪、等谁拍板」的成员。
> **关联文档**：[`README.md`](README.md)、[`plan.md`](plan.md)、[`decisions.md`](decisions.md)、[`requests.md`](requests.md)、[`cognition-gaps.md`](cognition-gaps.md)、[`../docs/chronicle/README.md`](../docs/chronicle/README.md)、[`../AGENTS.md`](../AGENTS.md)。
> **状态**：第一版（核验于 2026-12-21）；2026-12-21 并入认知差台账 CG-001–CG-005：五条均已由用户于 2026-12-21 确认（见 §2.1，原阻塞 BL-15–BL-19），无待确认台账条目；台账条目同时保留在待认领 §3.1（负责人仍为提议）。与 `plan.md` / `decisions.md` 冲突时以原文件为准；无法定位来源的条目见 §7「来源待补」。

**读法**：每条都带来源；现有文件没写 owner 的进 §3「待认领」并给建议归属；阻塞项没有解除条件的写「解除条件待补」；日期或复核日期未记录的写「待确认」，不臆造。

---

## 1. 进行中

| ID | 一句话 | owner | 下一步动作 | 依赖 | 来源 | 日期 |
|---|---|---|---|---|---|---|
| IN-01 | P0 阶段：L0 可靠性底座（四契约、验收阶梯、审计） | team-architect（执行 owner，[`AGENTS.md`](../AGENTS.md) §0.5/§2） | 推进下一阶段三包（见 WA-15/WA-16）并回填 plan 状态冲突（见 BL-14） | L0 自检通过 + 任务板字段规范 | [`plan.md`](plan.md) 阶段总览；[`AGENTS.md`](../AGENTS.md) §2 | 2026-11-16（状态更新 2026-12-01） |
| IN-02 | Agent 框架 MVP 设计（前置任务：规格修订、术语/可编辑性矩阵、队列项解释） | agent-framework-mentor（D-276 授权招聘；常驻状态待确认） | 修订 `docs/research/agent-framework/editable-mvp-spec.md`，完成 D-287 Q1/Q2 大白话解释与 D-290 Q2/Q3 术语表 | D-282/D-283/D-284/D-285/D-286/D-290/D-291/D-292 | [`plan.md`](plan.md) 通信边节；[`decisions.md`](decisions.md) D-276–D-292 | 2026-12-01 |
| IN-03 | 开发事项先后顺序图机制：todo 地图第一版 | todo-curator | 维护本文件；后续接入封装接口自动维护（接口形态待确认） | 无（第一版基于现有 `todo/` 与 `docs/chronicle/`） | [`requests.md`](requests.md) 2026-12-11 节；本轮用户请求 | 2026-12-11 |
| IN-04 | 用户草稿区域 9 条草稿待整理入库 | todo-curator | 逐条整理进 `plan.md` / `decisions.md`，或标「待确认」交用户确认；草稿条目见 §3 WA-01–WA-09 | 无 | [`用户草稿区域.txt`](用户草稿区域.txt)；[`README.md`](README.md) 文件职责表 | 待确认 |

---

## 2. 阻塞

| ID | 一句话 | 阻塞类型 | 阻塞原因 | 责任人 | 解除条件 | 升级对象 | 下次复核日期 | 来源 |
|---|---|---|---|---|---|---|---|---|
| BL-01 | control 通信语义 | 等依赖 | 前置「Agent 框架 MVP 设计」未完成，且需用户理解后裁决；MVP 不得提前定义/实现/拍板 | team-architect（新决策由用户裁决，Lead 转达） | Agent 框架 MVP 设计完成 + 用户理解并明确裁决（新决策）；否则保持 BLOCKED | 用户（经 Lead） | 待确认 | [`plan.md`](plan.md) 通信边节；D-282 |
| BL-02 | 宿主限制：team-architect 不能自行 `spawn_teammate`，需 Lead 代 spawn | 等权限 | 宿主 Agent Teams 当前仅 Team Lead 可调 `spawn_teammate` | Lead + team-architect | 宿主开放成员 spawn，或用户确认长期由 Lead 代 spawn 的过渡方案 | 用户 / 宿主 | 待确认 | [`AGENTS.md`](../AGENTS.md) 头部；D-299/D-300/D-301 |
| BL-03 | D-287 Q1/Q2：带类型队列项含义未理解、Q2 暂缓 | 等决策 | 用户对 Q1 不理解、Q2 回答「等等」，不视为接受 | agent-framework-mentor（解释）；Lead（转达） | 用大白话解释 queue itemKind 与 Event 区别，并获用户确认 Q1/Q2 | 用户 | 待确认 | D-287 |
| BL-04 | 0013 skill 沉淀与日志机制（D20–D27） | 等决策 | 0013 §10 Q1–Q7 未裁决；裁决前不启动实现 | 待确认（建议 todo-curator 跟踪） | 0013 §10 Q1–Q7 获用户/Lead 裁决 | 用户 | 待确认 | [`plan.md`](plan.md) D20–D27；[`requests.md`](requests.md) 2026-11-18 节 |
| BL-05 | 0014 软件工程知识团队（D29–D35） | 等决策 | 0014 §11 Q1–Q7 未裁决；裁决前不建目录、不 spawn | 待确认（建议 todo-curator 跟踪） | 0014 §11 Q1–Q7 获裁决 | 用户 | 待确认 | [`plan.md`](plan.md) D29–D35；[`requests.md`](requests.md) 2026-11-19 节 |
| BL-06 | 0016 团队架构可视化（D39–D42） | 等决策 | 0016 §10 Q1–Q7 未裁决；裁决前不改 `tool/covenant/`、不建生成器 | 待确认（建议 todo-curator 跟踪） | 0016 §10 Q1–Q7 获裁决 | 用户 | 待确认 | [`plan.md`](plan.md) D39–D42；[`requests.md`](requests.md) 2026-11-19 节 |
| BL-07 | 0017 AOCI 独立实例（D43–D44） | 等决策 | 0017 §9 Q1–Q7 未裁决；只规划，不执行 init/不写索引 | 待确认（建议 todo-curator 跟踪） | 0017 §9 Q1–Q7 获裁决并由执行 owner 指派 Indexer | 用户 | 待确认 | [`plan.md`](plan.md) D43–D44；[`requests.md`](requests.md) 2026-11-19 节 |
| BL-08 | `plan.md` 开放问题 1–8（产出形态、LICENSE/远端、起始编制、must-have、skill、SE 团队、可视化、AOCI；含 D-007/D-019/D-020） | 等决策 | 逐项未获用户确认 | 待确认（建议 todo-curator 跟踪） | 8 项逐项获用户确认/裁决 | 用户 | 待确认 | [`plan.md`](plan.md) 开放问题；D-007/D-019/D-020 |
| BL-09 | 多项 UI/桌面功能 L6 用户点检未完成（D9/D10/D67/D75/D77/D80/A1 等） | 等决策（用户点检） | L6 不可由 Agent 替代，用户尚未完成对应点检 | 用户（Lead 协调，team-architect 收口） | 用户完成对应 L6 点检并记录到 `evidence/` 与 `todo/plan.md` | 用户 | 待确认 | [`plan.md`](plan.md) D9/D10/D67/D75/D77/D80/A1；[`AGENTS.md`](../AGENTS.md) §4 |
| BL-10 | T-0065/T-0066 design-lead 唤醒运行时阻塞 | 等依赖（执行环境） | 连续两次 background agent 未登记失败、无产物；已停止重复派发 | team-architect（执行 owner） | 可用执行环境恢复，或用户授权改派（D-269 曾授权新成员 `header-art-designer`） | 用户 | 待确认 | D-267/D-268；`evidence/AGENT-UI-ANNOTATIONS-001/design-lead-runtime-blocked-d268.md` |
| BL-11 | D-284 的 D-215 supersede 条款待逐条列清 | 等证据 | 规格/ADR 尚未逐条列出 supersede 条款，不得口头覆盖 | 待确认（建议 team-architect / product-architect） | ADR/规格逐条列出 D-215 被 supersede 条款 | team-architect | 待确认 | D-284；D-215 |
| BL-12 | D-286 领域模型草案一致性与缺口分析未完成 | 等证据 | 草案尚未对照 v0.4 规格校验，不能正式化 | agent-framework-mentor | 完成一致性/缺口分析并给出正式化建议 | team-architect | 待确认 | D-286；D-288 |
| BL-13 | D-290 Q2/Q3 正式术语表与可编辑性矩阵待产出 | 等证据 | 用户需要概念词典与「可编辑/不可编辑」边界，尚未产出 | agent-framework-mentor | 产出术语表与可编辑性矩阵并经用户确认 | 用户 | 待确认 | D-290 |
| BL-14 | `plan.md` 与 `decisions.md` 状态冲突（B0-1b、B0-2/3/4、P0-6..P0-10、S1-1/S2-1 等） | 等证据 | `plan.md` 仍写「未开始/待确认」，而 decisions 显示已完成或已实现（D-146/D-147/D-148/D-168–D-170/D-29/D-31 等），缺少逐项回填 | todo-curator | 逐项对照 decisions/evidence 回填 `plan.md`，或明确标「待确认」 | team-architect | 待确认 | [`plan.md`](plan.md) 任务清单 vs [`decisions.md`](decisions.md)；本轮核验 |

### 2.1 已确认 / 已决策（来自认知差台账，原阻塞项移入）

| ID | 条目 | 状态 | 用户原话（逐字） | 日期 | 来源 |
|---|---|---|---|---|---|
| BL-15 | CG-001 DSH 会话日志能否同时作为产品审计权威记录 | 已确认 | 用户已拍板：CG-001（DSH 会话日志能否同时当产品审计权威记录）= 可以；CG-003（可编辑的 agent 主循环是否算产品）= 算。 | 2026-12-21 | [`cognition-gaps.md`](cognition-gaps.md) CG-001、§5；纪要 §三议程2、§六第10项、§八第1问；`facts-dsh.md`；`c-conditional.md` 改变立场证据第4条 |
| BL-16 | CG-002 运行状态以底层运行时为准，界面能展示每个 agent 的实际运行状态（Chorus 的设计特色） | 已确认 | 用户已拍板三条：CG-002（运行状态以哪边为准）= 界面以底层运行时为准，能展示每个 agent 实际运行状态，这是 Chorus 的设计特色；CG-004（单 agent 接到多 agent 的接口和验收标准）= 具体过程定义托管给通信协议，协议包含文档和对应程序，验收按协议走；CG-005（exp2 基准）= 以新的当前检出为准。 | 2026-12-21 | [`cognition-gaps.md`](cognition-gaps.md) CG-002、§5；纪要 §三议程2、§八第2问；`b-minority.md` §二.1；`c-conditional.md` 最强论证 |
| BL-17 | CG-003 「可编辑的 agent 主循环本身」算产品 | 已确认 | 用户已拍板：CG-001（DSH 会话日志能否同时当产品审计权威记录）= 可以；CG-003（可编辑的 agent 主循环是否算产品）= 算。 | 2026-12-21 | [`cognition-gaps.md`](cognition-gaps.md) CG-003、§5；纪要 §三议程1/6、§七、§八第3问；`b-minority.md` §五④ |
| BL-18 | CG-004 单 agent 到多 agent 的接口与验收：具体过程定义托管给通信协议（协议包含文档和对应程序），验收按协议走 | 已确认 | 用户已拍板三条：CG-002（运行状态以哪边为准）= 界面以底层运行时为准，能展示每个 agent 实际运行状态，这是 Chorus 的设计特色；CG-004（单 agent 接到多 agent 的接口和验收标准）= 具体过程定义托管给通信协议，协议包含文档和对应程序，验收按协议走；CG-005（exp2 基准）= 以新的当前检出为准。 | 2026-12-21 | [`cognition-gaps.md`](cognition-gaps.md) CG-004、§5；纪要 §三议程1/4、§八第4问；`c-seam.md`（多 agent 仅回合边界 inbox） |
| BL-19 | CG-005 exp2 基准以新的当前检出为准（原 `5ef202a` 快照 vs 当前 `afa7602` checkout 的来源冲突已由用户裁决） | 已确认 | 用户已拍板三条：CG-002（运行状态以哪边为准）= 界面以底层运行时为准，能展示每个 agent 实际运行状态，这是 Chorus 的设计特色；CG-004（单 agent 接到多 agent 的接口和验收标准）= 具体过程定义托管给通信协议，协议包含文档和对应程序，验收按协议走；CG-005（exp2 基准）= 以新的当前检出为准。 | 2026-12-21 | [`cognition-gaps.md`](cognition-gaps.md) CG-005、§5；纪要 §一1.2、§六第20项、§八第5问、§九第2/4项；`c-conditional.md` 前提；`facts-exp2.md` |

---

## 3. 待认领（没有 owner 的条目）

| ID | 一句话 | 建议归属 | 状态 / 说明 | 来源 | 日期 |
|---|---|---|---|---|---|
| WA-01 | 看板展示式：内嵌 HTML 浏览 + 批注版选取元素（含状态机 UI / 轨迹） | design-lead / visual-designer | 草稿，未确认 | [`用户草稿区域.txt`](用户草稿区域.txt) 第 1 段 | 待确认 |
| WA-02 | 模型 activity：用户配置 API 与模型（api n:m 模型；模型 1:1 自然语言描述，MVP 暂用） | product-architect | 草稿，未确认 | [`用户草稿区域.txt`](用户草稿区域.txt) 第 2 段 | 待确认 |
| WA-03 | 统计看板：显示各 API 使用数据 | product-architect / design-lead | 草稿，未确认 | [`用户草稿区域.txt`](用户草稿区域.txt) 第 3 段 | 待确认 |
| WA-04 | VS Code 自由布局（参考本地 HTML 原型） | design-lead / visual-designer | 草稿；原型为本地文件路径，未入库 | [`用户草稿区域.txt`](用户草稿区域.txt) 第 4 段 | 待确认 |
| WA-05 | 模型切换后重新了解上下文（提供商切换是否导致上下文记忆不同） | product-architect | 草稿，问题待确认 | [`用户草稿区域.txt`](用户草稿区域.txt) 第 5 段 | 待确认 |
| WA-06 | 单 agent 工作流砖块化，让架构团队自主设计 | product-architect / team-architect | 草稿，未确认 | [`用户草稿区域.txt`](用户草稿区域.txt) 第 6 段 | 待确认 |
| WA-07 | 任务对象：标注/类型、任务相关文档、注册/完成、节点数据结构、前缀任务（先决）与关联任务 | product-architect | 草稿，未确认 | [`用户草稿区域.txt`](用户草稿区域.txt) 第 7 段 | 待确认 |
| WA-08 | Chorus 内部「设计模式」（软件工程面向对象设计概念） | slow-leader / team-architect | 草稿，未确认 | [`用户草稿区域.txt`](用户草稿区域.txt) 第 8 段 | 待确认 |
| WA-09 | 内嵌人的知识库：agent 汇报写入工作区文件、逐项汇报、「确认汇报」作为事件、未确认认知阻塞开发（可开关） | product-architect / design-lead | 草稿，未确认 | [`用户草稿区域.txt`](用户草稿区域.txt) 第 9 段 | 待确认 |
| WA-10 | R0-1 研究线来源地图（30 篇目标；当前 11 条） | research-lead / 研究团队（尚未 spawn） | plan 标进行中，owner 未记录 | [`plan.md`](plan.md) R0-1 | 2026-11-17 |
| WA-11 | R0-2 Feng-Feng Wei EC×MAS 深读 | 研究团队（尚未 spawn） | plan 标进行中（初始笔记），owner 未记录 | [`plan.md`](plan.md) R0-2 | 2026-11-17 |
| WA-12 | R0-5 选 2 篇 LLM MAS 基准做复现计划 | 研究团队（尚未 spawn） | 未开始 | [`plan.md`](plan.md) R0-5 | 待确认 |
| WA-13 | R0-6 研究基准 v0（协作任务 + 确定性验收 + 成本口径） | 研究团队（尚未 spawn） | 未开始 | [`plan.md`](plan.md) R0-6 | 待确认 |
| WA-14 | BKL-01 Memoria 知识点索引 × AOCI（提升 agent 阅读效率） | slow-leader / 研究线（实验负责人待定） | 待实验设计，不排期、不实现、不拍板 | [`plan.md`](plan.md) BKL-01；[`requests.md`](requests.md) 2026-11-22 节；chronicle `U-20261122-01` | 2026-11-22 |
| WA-15 | T-0098 meta channel / Protocol 实现包 | team-architect 派发 / dev-implementer（待确认） | D-302 三包之二；T-0097 已完成，是否已启动待确认 | D-302；D-305 | 2026-12-01 |
| WA-16 | T-0099 通知/拍板 comment 实现包 | team-architect 派发 / dev-implementer + design-lead（待确认） | D-302 三包之三，排在 T-0098 后；启动状态待确认 | D-302；D-297；D-301 | 2026-12-01 |
| WA-17 | N1-4 orchestrator 核心（独立 `src/scheduler/` 与 roster 未抽离） | team-architect / dev-implementer | 部分完成，owner 未记录 | [`plan.md`](plan.md) N1-4 | 2026-11-16 |
| WA-18 | D-298 agent name 热更改规格（display name vs 稳定 agentId） | product-architect | 产品要求已记录，规格待产出 | D-298；D-300 | 2026-12-01 |
| WA-19 | D36 模块 owner 表 + 文件粒度守卫 | team-architect（建议） | plan 列为后续工作项，但 requests 2026-11-19 显示已新增 `team/module-owners.md` 与 `scripts/check-granularity.mjs`，状态待确认 | [`plan.md`](plan.md) D36；[`requests.md`](requests.md) 2026-11-19 节 | 待确认 |

### 3.1 认知差台账条目（负责人均为 todo-curator 提议；CG-001–CG-005 均已于 2026-12-21 由用户确认）

| ID | 一句话 | 建议归属 | 状态 / 说明 | 来源 | 日期 |
|---|---|---|---|---|---|
| CG-001 | DSH 会话日志能否同时作为产品审计权威记录 | product-architect（提议） | 已确认（用户 2026-12-21 拍板）；已从阻塞移至 §2.1（原 BL-15） | [`cognition-gaps.md`](cognition-gaps.md) CG-001、§5 | 2026-12-21 |
| CG-002 | 运行状态以底层运行时为准，界面能展示每个 agent 的实际运行状态 | team-architect（提议） | 已确认（用户 2026-12-21 拍板）；已从阻塞移至 §2.1（原 BL-16） | [`cognition-gaps.md`](cognition-gaps.md) CG-002、§5 | 2026-12-21 |
| CG-003 | 「可编辑的 agent 主循环本身」算产品 | product-architect（提议） | 已确认（用户 2026-12-21 拍板）；已从阻塞移至 §2.1（原 BL-17） | [`cognition-gaps.md`](cognition-gaps.md) CG-003、§5 | 2026-12-21 |
| CG-004 | 单 agent 到多 agent 的接口与验收：过程定义托管给通信协议（含文档与程序），验收按协议走 | team-architect（提议） | 已确认（用户 2026-12-21 拍板）；已从阻塞移至 §2.1（原 BL-18） | [`cognition-gaps.md`](cognition-gaps.md) CG-004、§5 | 2026-12-21 |
| CG-005 | exp2 基准以新的当前检出为准 | team-architect（提议） | 已确认（用户 2026-12-21 拍板）；原来源冲突已裁决；已从阻塞移至 §2.1（原 BL-19） | [`cognition-gaps.md`](cognition-gaps.md) CG-005、§5 | 2026-12-21 |

---

## 4. 最近完成（最近 10 条）

| ID | 完成项 | 日期 | 证据位置 | 来源 |
|---|---|---|---|---|
| DN-01 | T-0097 底座/schema（Definition Store、tool-registry/v3、schema owner、Approval）返工后复检通过 | 2026-12-01 | `evidence/AGENT-FRAMEWORK-LEARNING-001/t0097-gate-record.md`；`docs/design/0032-tool-registry-architecture-group.md` | D-304 |
| DN-02 | AGENTS.md v0.2：Lead 只做人-agent 沟通；team-architect 为架构 leader + 执行 owner | 2026-12-01 | [`AGENTS.md`](../AGENTS.md)；`evidence/AGENT-FRAMEWORK-LEARNING-001/agents-contract-v02.md` | D-302 |
| DN-03 | T-0080 拖拽状态下禁止触发其他小窗 hover | 2026-11-30 | `evidence/AGENT-UI-ANNOTATIONS-001/t0080-drag-hover-gate.md`；`.chorus/reviews/REV-T-0080-dev-reviewer.md` | D-274/D-275 |
| DN-04 | T-0073 顶栏三类评审条件合并返工 | 2026-11-29 | `.chorus/reviews/REV-T-0067-design-lead.md`；`docs/design/0030-popover-covenant-style.md` §21 | D-272/D-273 |
| DN-05 | T-0068 `team/plugin-contract.json` v9 契约声明与 notice=ok 复验 | 2026-11-28 | `evidence/TEAM-PLUGIN-CONTRACT-001/`；`team/plugin-contract.json` | D-270 |
| DN-06 | D84 `src` 模块目录组织审计 B0–B6 完成并独立复审 approve | 2026-11-24 | [`plan.md`](plan.md) D84（50 files/399 tests；L5 Electron smoke 13/13） | [`plan.md`](plan.md) D84 |
| DN-07 | D83 Memoria Markdown AST 内核移植完成并通过独立复审 | 2026-11-24 | [`plan.md`](plan.md) D83（review 87/89/91/93 approve） | [`plan.md`](plan.md) D83 |
| DN-08 | A2 并发批量调度（concurrency 1–4；仅不同角色 + 写域不相交同波） | 2026-11-24 | `evidence/D28-L5/amendments/v0.7/`；[`plan.md`](plan.md) A2 | [`plan.md`](plan.md) A2；D-161 |
| DN-09 | A3 剩余 SDB 风险巡查第一批（store 装配/冻结角色校验收口；NAV6/NAV7 selftest） | 2026-11-24 | [`plan.md`](plan.md) A3；`scripts/check-shared-navigation.mjs` | [`plan.md`](plan.md) A3；D-162 |
| DN-10 | A4 正式证据与状态收口（append-only 写入 `evidence/`） | 2026-11-24 | `evidence/D28-L5/amendments/v0.8/`；[`plan.md`](plan.md) A4 | [`plan.md`](plan.md) A4 |

---

## 5. 依赖图

```mermaid
flowchart TD
  AF["Agent 框架 MVP 设计<br/>规格修订 + 术语/可编辑性矩阵 + 队列项解释"] --> U1["用户理解与裁决"]
  U1 --> CTRL["control 通信语义（BLOCKED）"]
  T97["T-0097 底座/schema（已完成）"] --> T98["T-0098 meta channel / Protocol"]
  T98 --> T99["T-0099 通知/拍板 comment"]
  P13["0013 裁决"] --> D20 --> D21 --> D22 --> D23 --> D24 --> D25 --> D26 --> D27
  P14["0014 裁决"] --> D29 --> D30 --> D31 --> D32 --> D33 --> D34
  P16["0016 裁决"] --> D39 --> D40 --> D41 --> D42
  P17["0017 裁决"] --> D43 --> D44 --> D37["D37 AOCI 接入 Chorus（父项）"]
  P0["P0 L0 底座（进行中）"] --> P1["P1 基线测量"] --> P2["P2 痕迹 shadow"] --> P3["P3 评审 shadow→active"] --> P4["P4 拓扑实验"] --> P5["P5 自组织 active"] --> P6["P6 策略更新 shadow"] --> P7["P7 个体适应度（未计划）"]
  S1a["S1a 阅读骨架 + AOCI 现状梳理"] --> BKL["BKL-01 阅读效率实验"]
  classDef critical fill:#fde2e1,stroke:#c0392b,stroke-width:2px;
  class AF,U1,CTRL critical;
```

**关键路径**：

1. **当前硬阻塞链（关键路径）**：Agent 框架 MVP 设计 → 用户理解与裁决 → control 通信语义；未解除前 control 不得定义/实现/拍板（D-282）。
2. **近期实现主链**：T-0097（已完成）→ T-0098 meta channel / Protocol → T-0099 通知/拍板 comment；三包共享 schema，按 D-302 串行。
3. **机制启用长链**：P0 → P1 → P2 → P3 → P4 → P5 → P6 → P7；无基线不得进入 `active`（[`plan.md`](plan.md) 阶段总览）。
4. **并行等待裁决的支链**：0013 / 0014 / 0016 / 0017 四条提案链各自阻塞对应 D 编号工作项；BKL-01 依赖 S1a 与 AOCI 现状梳理。

---

## 6. 里程碑

| 里程碑 | 内容 | 状态 | 进入下一阶段条件 | 风险 / 范围蔓延 |
|---|---|---|---|---|
| P0 | L0 可靠性底座（四契约、验收阶梯、审计） | 进行中（骨架已建，工具链/CLI/审计未完成） | L0 自检通过 + 任务板字段规范 | `plan.md` 中 P0-6..P0-10 等状态与 decisions 冲突（BL-14）；T-0097 曾因 L12 行数棘轮返工（D-303） |
| P1 | 基线测量（M2 collect） | 未开始 | ≥10 个同类任务，基线可重算两次一致 | 基线仍为空（D-005）；无基线不得开机制 |
| P2 | 痕迹 shadow（M3） | 未开始 | P1 基线齐 | M3 默认 `off` |
| P3 | 评审 shadow→active（M4） | 未开始 | P2 稳定 | M4 默认 `off` |
| P4 | 拓扑实验（M6） | 未开始 | P3 稳定 | M6 默认 `off`（行为=hub） |
| P5 | 自组织 active（M1） | 未开始 | P4 结论明确 | M1 默认 `off` |
| P6 | 策略更新 shadow（M5） | 未开始 | P5 稳定 | M5 默认 `off`（`apply_mode: suggest`） |
| P7 | 个体适应度 / 淘汰 | 未计划（默认不启用） | P6 稳定 + 人类同意 | 永不排名个人、复合分 F 永不入门禁（AGENTS §7.4） |

**其他里程碑视图（按 `plan.md` 既有分组）**：

- **自主推进 A1–A5**：A1 用户可见 UI 已撤回（D-165），后端保留，L6 改为「确认没有未设计入口」（BL-09）；A2/A3/A4/A5 已完成（2026-11-24）。风险：A1 的 L6 确认尚未闭环。
- **运行时收尾 R1–R5**：R1–R4 已完成（2026-11-24）；R5 沿用 A5，不重复。风险：无新增。
- **下一阶段三包 T-0097–T-0099**：T-0097 完成（D-304）；T-0098/T-0099 待启动（WA-15/WA-16）。风险：三包共享 schema，必须串行，不能并行制造双权威（D-302）；owner 与启动证据待补。
- **设计提案组 0013/0014/0016/0017**：全部等待用户/Lead 裁决（BL-04–BL-07）。风险：四组提案各自带 D20–D44 大组工作项，未裁决前不应启动。
- **Agent 框架 MVP 范围**：从只读投影扩大到 Workflow FSM 真执行（D-284）、Protocol/Channel 进入 MVP（D-291）、meta channel 用户原创设计（D-292）、通知/拍板 comment（D-294/D-297）。**范围蔓延风险高**，且 control 仍 BLOCKED，需防止规格继续膨胀。
- **用户草稿 9 条（WA-01–WA-09）**：未入库、未确认。风险：模型 activity、统计看板、VS Code 自由布局、任务对象数据结构等均为新功能方向，未确认前不应进入排期。
- **L6 用户点检积压**：D9/D10/D67/D75/D77/D80 等已实现功能待用户点检（BL-09）。风险：功能已实现但验收链未闭环，不应写成「已验收」。

---

## 7. 来源待补

- `todo/cognition-gaps.md`：2026-12-21 从共享盘接收并落入 `todo/`（已同步用户确认记录 §5）；CG-001–CG-005 五条均已由用户于 2026-12-21 确认并移入 §2.1（原 BL-15–BL-19）；CG-005 原来源冲突（`5ef202a` vs `afa7602`）已由用户裁决为「以新的当前检出为准」；台账原文未改写。
- 用户草稿区域 9 条（WA-01–WA-09）：仅有草稿文本，无日期、无 turn/时间戳、无 owner；来源仅为 [`用户草稿区域.txt`](用户草稿区域.txt) 本身。
- `plan.md` 状态冲突项（BL-14）：相关行内无 evidence 路径，最新状态只能由 `decisions.md` 间接定位，逐项证据**待补**。
- T-0098 / T-0099：D-302 只定串行顺序，未记录 owner 与启动证据；启动状态与负责人**待确认**。
- 多项「下次复核日期」：现有文件均未记录，统一标**待确认**，待执行 owner 排定复核节奏后回填。
