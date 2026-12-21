/*
 * 项目看板原型 · 真实数据结构示例
 * 来源：todo/todo-map.md（第一版，核验于 2026-12-21）。制作时本工作区 todo/ 尚未落盘，
 * 种子取自共享盘同名版本；仅作原型种子，不替代 todo/ 事实源。
 */
(function () {
  const items = [
    // 1. 进行中
    { id: 'IN-01', lane: 'doing', title: 'P0 阶段：L0 可靠性底座（四契约、验收阶梯、审计）', owner: 'team-architect（执行 owner，AGENTS.md §0.5/§2）', next: '推进下一阶段三包（见 WA-15/WA-16）并回填 plan 状态冲突（见 BL-14）', depends: 'L0 自检通过 + 任务板字段规范', source: 'plan.md 阶段总览；AGENTS.md §2', date: '2026-11-16（状态更新 2026-12-01）' },
    { id: 'IN-02', lane: 'doing', title: 'Agent 框架 MVP 设计（前置任务：规格修订、术语/可编辑性矩阵、队列项解释）', owner: 'agent-framework-mentor（D-276 授权招聘；常驻状态待确认）', next: '修订 docs/research/agent-framework/editable-mvp-spec.md，完成 D-287 Q1/Q2 大白话解释与 D-290 Q2/Q3 术语表', depends: 'D-282/D-283/D-284/D-285/D-286/D-290/D-291/D-292', source: 'plan.md 通信边节；decisions.md D-276–D-292', date: '2026-12-01' },
    { id: 'IN-03', lane: 'doing', title: '开发事项先后顺序图机制：todo 地图第一版', owner: 'todo-curator', next: '维护本文件；后续接入封装接口自动维护（接口形态待确认）', depends: '无（第一版基于现有 todo/ 与 docs/chronicle/）', source: 'requests.md 2026-12-11 节；本轮用户请求', date: '2026-12-11' },
    { id: 'IN-04', lane: 'doing', title: '用户草稿区域 9 条草稿待整理入库', owner: 'todo-curator', next: '逐条整理进 plan.md / decisions.md，或标「待确认」交用户确认；草稿条目见 §3 WA-01–WA-09', depends: '无', source: '用户草稿区域.txt；README.md 文件职责表', date: '待确认' },

    // 2. 阻塞
    { id: 'BL-01', lane: 'blocked', title: 'control 通信语义', blockType: '等依赖', reason: '前置「Agent 框架 MVP 设计」未完成，且需用户理解后裁决；MVP 不得提前定义/实现/拍板', owner: 'team-architect（新决策由用户裁决，Lead 转达）', exit: 'Agent 框架 MVP 设计完成 + 用户理解并明确裁决（新决策）；否则保持 BLOCKED', escalate: '用户（经 Lead）', reviewAt: '待确认', source: 'plan.md 通信边节；D-282' },
    { id: 'BL-02', lane: 'blocked', title: '宿主限制：team-architect 不能自行 spawn_teammate，需 Lead 代 spawn', blockType: '等权限', reason: '宿主 Agent Teams 当前仅 Team Lead 可调 spawn_teammate', owner: 'Lead + team-architect', exit: '宿主开放成员 spawn，或用户确认长期由 Lead 代 spawn 的过渡方案', escalate: '用户 / 宿主', reviewAt: '待确认', source: 'AGENTS.md 头部；D-299/D-300/D-301' },
    { id: 'BL-03', lane: 'blocked', title: 'D-287 Q1/Q2：带类型队列项含义未理解、Q2 暂缓', blockType: '等决策', reason: '用户对 Q1 不理解、Q2 回答「等等」，不视为接受', owner: 'agent-framework-mentor（解释）；Lead（转达）', exit: '用大白话解释 queue itemKind 与 Event 区别，并获用户确认 Q1/Q2', escalate: '用户', reviewAt: '待确认', source: 'D-287' },
    { id: 'BL-04', lane: 'blocked', title: '0013 skill 沉淀与日志机制（D20–D27）', blockType: '等决策', reason: '0013 §10 Q1–Q7 未裁决；裁决前不启动实现', owner: '待确认（建议 todo-curator 跟踪）', exit: '0013 §10 Q1–Q7 获用户/Lead 裁决', escalate: '用户', reviewAt: '待确认', source: 'plan.md D20–D27；requests.md 2026-11-18 节' },
    { id: 'BL-05', lane: 'blocked', title: '0014 软件工程知识团队（D29–D35）', blockType: '等决策', reason: '0014 §11 Q1–Q7 未裁决；裁决前不建目录、不 spawn', owner: '待确认（建议 todo-curator 跟踪）', exit: '0014 §11 Q1–Q7 获裁决', escalate: '用户', reviewAt: '待确认', source: 'plan.md D29–D35；requests.md 2026-11-19 节' },
    { id: 'BL-06', lane: 'blocked', title: '0016 团队架构可视化（D39–D42）', blockType: '等决策', reason: '0016 §10 Q1–Q7 未裁决；裁决前不改 tool/covenant/、不建生成器', owner: '待确认（建议 todo-curator 跟踪）', exit: '0016 §10 Q1–Q7 获裁决', escalate: '用户', reviewAt: '待确认', source: 'plan.md D39–D42；requests.md 2026-11-19 节' },
    { id: 'BL-07', lane: 'blocked', title: '0017 AOCI 独立实例（D43–D44）', blockType: '等决策', reason: '0017 §9 Q1–Q7 未裁决；只规划，不执行 init/不写索引', owner: '待确认（建议 todo-curator 跟踪）', exit: '0017 §9 Q1–Q7 获裁决并由执行 owner 指派 Indexer', escalate: '用户', reviewAt: '待确认', source: 'plan.md D43–D44；requests.md 2026-11-19 节' },
    { id: 'BL-08', lane: 'blocked', title: 'plan.md 开放问题 1–8（产出形态、LICENSE/远端、起始编制、must-have、skill、SE 团队、可视化、AOCI；含 D-007/D-019/D-020）', blockType: '等决策', reason: '逐项未获用户确认', owner: '待确认（建议 todo-curator 跟踪）', exit: '8 项逐项获用户确认/裁决', escalate: '用户', reviewAt: '待确认', source: 'plan.md 开放问题；D-007/D-019/D-020' },
    { id: 'BL-09', lane: 'blocked', title: '多项 UI/桌面功能 L6 用户点检未完成（D9/D10/D67/D75/D77/D80/A1 等）', blockType: '等决策（用户点检）', reason: 'L6 不可由 Agent 替代，用户尚未完成对应点检', owner: '用户（Lead 协调，team-architect 收口）', exit: '用户完成对应 L6 点检并记录到 evidence/ 与 todo/plan.md', escalate: '用户', reviewAt: '待确认', source: 'plan.md D9/D10/D67/D75/D77/D80/A1；AGENTS.md §4' },
    { id: 'BL-10', lane: 'blocked', title: 'T-0065/T-0066 design-lead 唤醒运行时阻塞', blockType: '等依赖（执行环境）', reason: '连续两次 background agent 未登记失败、无产物；已停止重复派发', owner: 'team-architect（执行 owner）', exit: '可用执行环境恢复，或用户授权改派（D-269 曾授权新成员 header-art-designer）', escalate: '用户', reviewAt: '待确认', source: 'D-267/D-268；evidence/AGENT-UI-ANNOTATIONS-001/design-lead-runtime-blocked-d268.md' },
    { id: 'BL-11', lane: 'blocked', title: 'D-284 的 D-215 supersede 条款待逐条列清', blockType: '等证据', reason: '规格/ADR 尚未逐条列出 supersede 条款，不得口头覆盖', owner: '待确认（建议 team-architect / product-architect）', exit: 'ADR/规格逐条列出 D-215 被 supersede 条款', escalate: 'team-architect', reviewAt: '待确认', source: 'D-284；D-215' },
    { id: 'BL-12', lane: 'blocked', title: 'D-286 领域模型草案一致性与缺口分析未完成', blockType: '等证据', reason: '草案尚未对照 v0.4 规格校验，不能正式化', owner: 'agent-framework-mentor', exit: '完成一致性/缺口分析并给出正式化建议', escalate: 'team-architect', reviewAt: '待确认', source: 'D-286；D-288' },
    { id: 'BL-13', lane: 'blocked', title: 'D-290 Q2/Q3 正式术语表与可编辑性矩阵待产出', blockType: '等证据', reason: '用户需要概念词典与「可编辑/不可编辑」边界，尚未产出', owner: 'agent-framework-mentor', exit: '产出术语表与可编辑性矩阵并经用户确认', escalate: '用户', reviewAt: '待确认', source: 'D-290' },
    { id: 'BL-14', lane: 'blocked', title: 'plan.md 与 decisions.md 状态冲突（B0-1b、B0-2/3/4、P0-6..P0-10、S1-1/S2-1 等）', blockType: '等证据', reason: 'plan.md 仍写「未开始/待确认」，而 decisions 显示已完成或已实现（D-146/D-147/D-148/D-168–D-170/D-29/D-31 等），缺少逐项回填', owner: 'todo-curator', exit: '逐项对照 decisions/evidence 回填 plan.md，或明确标「待确认」', escalate: 'team-architect', reviewAt: '待确认', source: 'plan.md 任务清单 vs decisions.md；本轮核验' },

    // 3. 待认领
    { id: 'WA-01', lane: 'unclaimed', title: '看板展示式：内嵌 HTML 浏览 + 批注版选取元素（含状态机 UI / 轨迹）', owner: 'design-lead / visual-designer', statusNote: '草稿，未确认', source: '用户草稿区域.txt 第 1 段', date: '待确认' },
    { id: 'WA-02', lane: 'unclaimed', title: '模型 activity：用户配置 API 与模型（api n:m 模型；模型 1:1 自然语言描述，MVP 暂用）', owner: 'product-architect', statusNote: '草稿，未确认', source: '用户草稿区域.txt 第 2 段', date: '待确认' },
    { id: 'WA-03', lane: 'unclaimed', title: '统计看板：显示各 API 使用数据', owner: 'product-architect / design-lead', statusNote: '草稿，未确认', source: '用户草稿区域.txt 第 3 段', date: '待确认' },
    { id: 'WA-04', lane: 'unclaimed', title: 'VS Code 自由布局（参考本地 HTML 原型）', owner: 'design-lead / visual-designer', statusNote: '草稿；原型为本地文件路径，未入库', source: '用户草稿区域.txt 第 4 段', date: '待确认' },
    { id: 'WA-05', lane: 'unclaimed', title: '模型切换后重新了解上下文（提供商切换是否导致上下文记忆不同）', owner: 'product-architect', statusNote: '草稿，问题待确认', source: '用户草稿区域.txt 第 5 段', date: '待确认' },
    { id: 'WA-06', lane: 'unclaimed', title: '单 agent 工作流砖块化，让架构团队自主设计', owner: 'product-architect / team-architect', statusNote: '草稿，未确认', source: '用户草稿区域.txt 第 6 段', date: '待确认' },
    { id: 'WA-07', lane: 'unclaimed', title: '任务对象：标注/类型、任务相关文档、注册/完成、节点数据结构、前缀任务（先决）与关联任务', owner: 'product-architect', statusNote: '草稿，未确认', source: '用户草稿区域.txt 第 7 段', date: '待确认' },
    { id: 'WA-08', lane: 'unclaimed', title: 'Chorus 内部「设计模式」（软件工程面向对象设计概念）', owner: 'slow-leader / team-architect', statusNote: '草稿，未确认', source: '用户草稿区域.txt 第 8 段', date: '待确认' },
    { id: 'WA-09', lane: 'unclaimed', title: '内嵌人的知识库：agent 汇报写入工作区文件、逐项汇报、「确认汇报」作为事件、未确认认知阻塞开发（可开关）', owner: 'product-architect / design-lead', statusNote: '草稿，未确认', source: '用户草稿区域.txt 第 9 段', date: '待确认' },
    { id: 'WA-10', lane: 'unclaimed', title: 'R0-1 研究线来源地图（30 篇目标；当前 11 条）', owner: 'research-lead / 研究团队（尚未 spawn）', statusNote: 'plan 标进行中，owner 未记录', source: 'plan.md R0-1', date: '2026-11-17' },
    { id: 'WA-11', lane: 'unclaimed', title: 'R0-2 Feng-Feng Wei EC×MAS 深读', owner: '研究团队（尚未 spawn）', statusNote: 'plan 标进行中（初始笔记），owner 未记录', source: 'plan.md R0-2', date: '2026-11-17' },
    { id: 'WA-12', lane: 'unclaimed', title: 'R0-5 选 2 篇 LLM MAS 基准做复现计划', owner: '研究团队（尚未 spawn）', statusNote: '未开始', source: 'plan.md R0-5', date: '待确认' },
    { id: 'WA-13', lane: 'unclaimed', title: 'R0-6 研究基准 v0（协作任务 + 确定性验收 + 成本口径）', owner: '研究团队（尚未 spawn）', statusNote: '未开始', source: 'plan.md R0-6', date: '待确认' },
    { id: 'WA-14', lane: 'unclaimed', title: 'BKL-01 Memoria 知识点索引 × AOCI（提升 agent 阅读效率）', owner: 'slow-leader / 研究线（实验负责人待定）', statusNote: '待实验设计，不排期、不实现、不拍板', source: 'plan.md BKL-01；requests.md 2026-11-22 节；chronicle U-20261122-01', date: '2026-11-22' },
    { id: 'WA-15', lane: 'unclaimed', title: 'T-0098 meta channel / Protocol 实现包', owner: 'team-architect 派发 / dev-implementer（待确认）', statusNote: 'D-302 三包之二；T-0097 已完成，是否已启动待确认', source: 'D-302；D-305', date: '2026-12-01' },
    { id: 'WA-16', lane: 'unclaimed', title: 'T-0099 通知/拍板 comment 实现包', owner: 'team-architect 派发 / dev-implementer + design-lead（待确认）', statusNote: 'D-302 三包之三，排在 T-0098 后；启动状态待确认', source: 'D-302；D-297；D-301', date: '2026-12-01' },
    { id: 'WA-17', lane: 'unclaimed', title: 'N1-4 orchestrator 核心（独立 src/scheduler/ 与 roster 未抽离）', owner: 'team-architect / dev-implementer', statusNote: '部分完成，owner 未记录', source: 'plan.md N1-4', date: '2026-11-16' },
    { id: 'WA-18', lane: 'unclaimed', title: 'D-298 agent name 热更改规格（display name vs 稳定 agentId）', owner: 'product-architect', statusNote: '产品要求已记录，规格待产出', source: 'D-298；D-300', date: '2026-12-01' },
    { id: 'WA-19', lane: 'unclaimed', title: 'D36 模块 owner 表 + 文件粒度守卫', owner: 'team-architect（建议）', statusNote: 'plan 列为后续工作项，但 requests 2026-11-19 显示已新增 team/module-owners.md 与 scripts/check-granularity.mjs，状态待确认', source: 'plan.md D36；requests.md 2026-11-19 节', date: '待确认' },

    // 4. 已确认（原 BL-15–BL-19，来自认知差台账）
    { id: 'CG-001', lane: 'confirmed', formerId: 'BL-15', title: 'DSH 会话日志能否同时作为产品审计权威记录', owner: 'product-architect（提议）', statusNote: '已确认（用户 2026-12-21 拍板）', quote: '用户已拍板：CG-001（DSH 会话日志能否同时当产品审计权威记录）= 可以；CG-003（可编辑的 agent 主循环是否算产品）= 算。', reviewAt: '2026-12-28', source: 'cognition-gaps.md CG-001、§5；纪要 §三议程2、§六第10项、§八第1问', date: '2026-12-21' },
    { id: 'CG-002', lane: 'confirmed', formerId: 'BL-16', title: '运行状态以底层运行时为准，界面能展示每个 agent 的实际运行状态（Chorus 的设计特色）', owner: 'team-architect（提议）', statusNote: '已确认（用户 2026-12-21 拍板）', quote: '用户已拍板三条：CG-002（运行状态以哪边为准）= 界面以底层运行时为准，能展示每个 agent 实际运行状态，这是 Chorus 的设计特色；CG-004（单 agent 接到多 agent 的接口和验收标准）= 具体过程定义托管给通信协议，协议包含文档和对应程序，验收按协议走；CG-005（exp2 基准）= 以新的当前检出为准。', reviewAt: '2026-12-28', source: 'cognition-gaps.md CG-002、§5；纪要 §三议程2、§八第2问', date: '2026-12-21' },
    { id: 'CG-003', lane: 'confirmed', formerId: 'BL-17', title: '「可编辑的 agent 主循环本身」算产品', owner: 'product-architect（提议）', statusNote: '已确认（用户 2026-12-21 拍板）', quote: '用户已拍板：CG-001（DSH 会话日志能否同时当产品审计权威记录）= 可以；CG-003（可编辑的 agent 主循环是否算产品）= 算。', reviewAt: '2026-12-28', source: 'cognition-gaps.md CG-003、§5；纪要 §三议程1/6、§七、§八第3问', date: '2026-12-21' },
    { id: 'CG-004', lane: 'confirmed', formerId: 'BL-18', title: '单 agent 到多 agent 的接口与验收：过程定义托管给通信协议（含文档与程序），验收按协议走', owner: 'team-architect（提议）', statusNote: '已确认（用户 2026-12-21 拍板）', quote: '用户已拍板三条：CG-002（运行状态以哪边为准）= 界面以底层运行时为准，能展示每个 agent 实际运行状态，这是 Chorus 的设计特色；CG-004（单 agent 接到多 agent 的接口和验收标准）= 具体过程定义托管给通信协议，协议包含文档和对应程序，验收按协议走；CG-005（exp2 基准）= 以新的当前检出为准。', reviewAt: '2026-12-28', source: 'cognition-gaps.md CG-004、§5；纪要 §三议程1/4、§八第4问', date: '2026-12-21' },
    { id: 'CG-005', lane: 'confirmed', formerId: 'BL-19', title: 'exp2 基准以新的当前检出为准', owner: 'team-architect（提议）', statusNote: '已确认（用户 2026-12-21 拍板；原来源冲突已裁决）', quote: '用户已拍板三条：CG-002（运行状态以哪边为准）= 界面以底层运行时为准，能展示每个 agent 实际运行状态，这是 Chorus 的设计特色；CG-004（单 agent 接到多 agent 的接口和验收标准）= 具体过程定义托管给通信协议，协议包含文档和对应程序，验收按协议走；CG-005（exp2 基准）= 以新的当前检出为准。', reviewAt: '2026-12-28', source: 'cognition-gaps.md CG-005、§5；纪要 §一1.2、§六第20项、§八第5问', date: '2026-12-21' },

    // 5. 最近完成（最近 10 条）
    { id: 'DN-01', lane: 'done', title: 'T-0097 底座/schema（Definition Store、tool-registry/v3、schema owner、Approval）返工后复检通过', evidence: 'evidence/AGENT-FRAMEWORK-LEARNING-001/t0097-gate-record.md；docs/design/0032-tool-registry-architecture-group.md', source: 'D-304', date: '2026-12-01' },
    { id: 'DN-02', lane: 'done', title: 'AGENTS.md v0.2：Lead 只做人-agent 沟通；team-architect 为架构 leader + 执行 owner', evidence: 'AGENTS.md；evidence/AGENT-FRAMEWORK-LEARNING-001/agents-contract-v02.md', source: 'D-302', date: '2026-12-01' },
    { id: 'DN-03', lane: 'done', title: 'T-0080 拖拽状态下禁止触发其他小窗 hover', evidence: 'evidence/AGENT-UI-ANNOTATIONS-001/t0080-drag-hover-gate.md；.chorus/reviews/REV-T-0080-dev-reviewer.md', source: 'D-274/D-275', date: '2026-11-30' },
    { id: 'DN-04', lane: 'done', title: 'T-0073 顶栏三类评审条件合并返工', evidence: '.chorus/reviews/REV-T-0067-design-lead.md；docs/design/0030-popover-covenant-style.md §21', source: 'D-272/D-273', date: '2026-11-29' },
    { id: 'DN-05', lane: 'done', title: 'T-0068 team/plugin-contract.json v9 契约声明与 notice=ok 复验', evidence: 'evidence/TEAM-PLUGIN-CONTRACT-001/；team/plugin-contract.json', source: 'D-270', date: '2026-11-28' },
    { id: 'DN-06', lane: 'done', title: 'D84 src 模块目录组织审计 B0–B6 完成并独立复审 approve', evidence: 'plan.md D84（50 files/399 tests；L5 Electron smoke 13/13）', source: 'plan.md D84', date: '2026-11-24' },
    { id: 'DN-07', lane: 'done', title: 'D83 Memoria Markdown AST 内核移植完成并通过独立复审', evidence: 'plan.md D83（review 87/89/91/93 approve）', source: 'plan.md D83', date: '2026-11-24' },
    { id: 'DN-08', lane: 'done', title: 'A2 并发批量调度（concurrency 1–4；仅不同角色 + 写域不相交同波）', evidence: 'evidence/D28-L5/amendments/v0.7/；plan.md A2', source: 'plan.md A2；D-161', date: '2026-11-24' },
    { id: 'DN-09', lane: 'done', title: 'A3 剩余 SDB 风险巡查第一批（store 装配/冻结角色校验收口；NAV6/NAV7 selftest）', evidence: 'plan.md A3；scripts/check-shared-navigation.mjs', source: 'plan.md A3；D-162', date: '2026-11-24' },
    { id: 'DN-10', lane: 'done', title: 'A4 正式证据与状态收口（append-only 写入 evidence/）', evidence: 'evidence/D28-L5/amendments/v0.8/；plan.md A4', source: 'plan.md A4', date: '2026-11-24' }
  ];

  const milestones = [
    { id: 'P0', label: 'P0', title: 'L0 可靠性底座', status: 'doing', content: '四契约、验收阶梯、审计', enter: 'L0 自检通过 + 任务板字段规范', risk: 'plan.md 中 P0-6..P0-10 等状态与 decisions 冲突（BL-14）；T-0097 曾因 L12 行数棘轮返工（D-303）' },
    { id: 'P1', label: 'P1', title: '基线测量（M2 collect）', status: 'not-started', content: '建立可重算的同类任务基线', enter: '≥10 个同类任务，基线可重算两次一致', risk: '基线仍为空（D-005）；无基线不得开机制' },
    { id: 'P2', label: 'P2', title: '痕迹 shadow（M3）', status: 'not-started', content: '痕迹记录进入只观察模式', enter: 'P1 基线齐', risk: 'M3 默认 off' },
    { id: 'P3', label: 'P3', title: '评审 shadow→active（M4）', status: 'not-started', content: '独立评审与共识机制', enter: 'P2 稳定', risk: 'M4 默认 off' },
    { id: 'P4', label: 'P4', title: '拓扑实验（M6）', status: 'not-started', content: '通信拓扑实验', enter: 'P3 稳定', risk: 'M6 默认 off（行为=hub）' },
    { id: 'P5', label: 'P5', title: '自组织 active（M1）', status: 'not-started', content: '认领与自组织', enter: 'P4 结论明确', risk: 'M1 默认 off' },
    { id: 'P6', label: 'P6', title: '策略更新 shadow（M5）', status: 'not-started', content: '策略表实验', enter: 'P5 稳定', risk: 'M5 默认 off（apply_mode: suggest）' },
    { id: 'P7', label: 'P7', title: '个体适应度 / 淘汰', status: 'unplanned', content: '默认不启用', enter: 'P6 稳定 + 人类同意', risk: '永不排名个人、复合分 F 永不入门禁（AGENTS §7.4）' }
  ];

  const graph = {
    chains: [
      { id: 'critical', tone: 'critical', title: '硬阻塞链 · 当前关键路径', note: '未解除前 control 不得定义/实现/拍板（D-282）。', nodes: [
        { id: 'IN-02', label: 'Agent 框架 MVP 设计', sub: '规格修订 + 术语/可编辑性矩阵', status: 'doing', ref: 'IN-02' },
        { id: 'gate-user', label: '用户理解与裁决', sub: '大白话解释 + 用户明确拍板', status: 'waiting' },
        { id: 'BL-01', label: 'control 通信语义', sub: 'BLOCKED · 不得提前定义', status: 'blocked', ref: 'BL-01' }
      ] },
      { id: 'delivery', tone: 'delivery', title: '近期实现主链 · 三包串行', note: 'T-0097 → T-0098 → T-0099；共享 schema，不能并行制造双权威（D-302）。', nodes: [
        { id: 'DN-01', label: 'T-0097 底座/schema', sub: 'Definition Store · tool-registry/v3', status: 'done', ref: 'DN-01' },
        { id: 'WA-15', label: 'T-0098 meta channel', sub: 'Protocol 实现包 · 是否启动待确认', status: 'unclaimed', ref: 'WA-15' },
        { id: 'WA-16', label: 'T-0099 通知/拍板 comment', sub: '实现包 · 排在 T-0098 后', status: 'unclaimed', ref: 'WA-16' }
      ] },
      { id: 'p0013', compact: true, title: '0013 · 技能沉淀', note: '裁决前不启动 D20–D27。', nodes: [
        { id: 'BL-04', label: '0013 裁决', sub: '等用户', status: 'blocked', ref: 'BL-04' },
        { id: 'd20-27', label: 'D20–D27', sub: '技能沉淀与日志', status: 'waiting' }
      ] },
      { id: 'p0014', compact: true, title: '0014 · SE 知识团队', note: '裁决前不建目录、不 spawn。', nodes: [
        { id: 'BL-05', label: '0014 裁决', sub: '等用户', status: 'blocked', ref: 'BL-05' },
        { id: 'd29-35', label: 'D29–D35', sub: '软件工程知识团队', status: 'waiting' }
      ] },
      { id: 'p0016', compact: true, title: '0016 · 团队架构可视化', note: '裁决前不改 tool/covenant/、不建生成器。', nodes: [
        { id: 'BL-06', label: '0016 裁决', sub: '等用户', status: 'blocked', ref: 'BL-06' },
        { id: 'd39-42', label: 'D39–D42', sub: '架构可视化', status: 'waiting' }
      ] },
      { id: 'p0017', compact: true, title: '0017 · AOCI 实例', note: '裁决并指派 Indexer 后才执行 init。', nodes: [
        { id: 'BL-07', label: '0017 裁决', sub: '等用户', status: 'blocked', ref: 'BL-07' },
        { id: 'd43-44', label: 'D43–D44', sub: '独立实例准备', status: 'waiting' },
        { id: 'd37', label: 'D37 父项', sub: 'AOCI 接入 Chorus', status: 'waiting' }
      ] },
      { id: 'mechanisms', title: '机制启用长链 · 无基线不 active', note: '无基线不得进入 active；P0/P1 强制。', nodes: [
        { id: 'P0', label: 'P0 底座', sub: '进行中', status: 'doing' },
        { id: 'P1', label: 'P1 基线', sub: '未开始', status: 'waiting' },
        { id: 'P2', label: 'P2 痕迹', sub: '未开始', status: 'waiting' },
        { id: 'P3', label: 'P3 评审', sub: '未开始', status: 'waiting' },
        { id: 'P4', label: 'P4 拓扑', sub: '未开始', status: 'waiting' },
        { id: 'P5', label: 'P5 自组织', sub: '未开始', status: 'waiting' },
        { id: 'P6', label: 'P6 策略', sub: '未开始', status: 'waiting' },
        { id: 'P7', label: 'P7 适应度', sub: '未计划', status: 'waiting' }
      ] },
      { id: 'reading', compact: true, title: '阅读效率实验', note: '待实验设计，不排期。', nodes: [
        { id: 's1a', label: 'S1a + AOCI 梳理', sub: '阅读骨架与现状', status: 'unclaimed' },
        { id: 'bkl', label: 'BKL-01', sub: '阅读效率实验', status: 'waiting' }
      ] }
    ],
    keyPaths: [
      '当前硬阻塞链（关键路径）：Agent 框架 MVP 设计 → 用户理解与裁决 → control 通信语义；未解除前 control 不得定义/实现/拍板（D-282）。',
      '近期实现主链：T-0097（已完成）→ T-0098 meta channel / Protocol → T-0099 通知/拍板 comment；三包共享 schema，按 D-302 串行。',
      '机制启用长链：P0 → P1 → P2 → P3 → P4 → P5 → P6 → P7；无基线不得进入 active。',
      '并行等待裁决的支链：0013 / 0014 / 0016 / 0017 四条提案链各自阻塞对应 D 编号工作项；BKL-01 依赖 S1a 与 AOCI 现状梳理。'
    ]
  };

  const otherViews = [
    { id: 'auto', title: '自主推进 A1–A5', status: 'A1 待 L6；A2–A5 已完成', points: ['A1 用户可见 UI 已撤回（D-165），后端保留；L6 改为「确认没有未设计入口」（BL-09）', 'A2 并发批量调度：concurrency 1–4；仅不同角色且写域不相交同波', 'A3 剩余 SDB 风险巡查第一批完成，NAV6/NAV7 selftest 生效', 'A4 正式证据与状态收口完成（2026-11-24）', 'A5 用户暂停点清单完成；待用户项见 BL-09'], risk: 'A1 的 L6 确认尚未闭环。' },
    { id: 'runtime', title: '运行时收尾 R1–R5', status: 'R1–R4 已完成', points: ['R1 陈旧 daemon 识别与升级重启（buildFingerprint）', 'R2 双实例 / shell 与 daemon 重启完整性', 'R3 任务板底座遗留：证据存在性、board/events 原子性、锁边界', 'R4 治理审计 A4/A5 与 AGENTS §5 状态对齐', 'R5 沿用 A5，不重复'], risk: '无新增。' },
    { id: 'three-pack', title: '下一阶段三包 T-0097–T-0099', status: 'T-0097 完成；T-0098/T-0099 待启动', points: ['T-0097 完成（D-304）', 'T-0098 / T-0099 待启动（WA-15/WA-16）', '三包按 D-302 串行推进'], risk: '三包共享 schema，必须串行，不能并行制造双权威（D-302）；owner 与启动证据待补。' },
    { id: 'proposals', title: '设计提案组 0013/0014/0016/0017', status: '全部等待用户/Lead 裁决', points: ['0013 skill 沉淀与日志（D20–D27）', '0014 软件工程知识团队（D29–D35）', '0016 团队架构可视化（D39–D42）', '0017 AOCI 独立实例（D43–D44）'], risk: '四组提案各自带大组工作项，未裁决前不应启动。' },
    { id: 'agent-mvp', title: 'Agent 框架 MVP 范围', status: '范围蔓延风险高', points: ['从只读投影扩大到 Workflow FSM 真执行（D-284）', 'Protocol/Channel 进入 MVP（D-291）', 'meta channel 用户原创设计（D-292）', '通知/拍板 comment（D-294/D-297）'], risk: 'control 仍 BLOCKED，需防止规格继续膨胀。' },
    { id: 'drafts', title: '用户草稿 9 条（WA-01–WA-09）', status: '未入库、未确认', points: ['看板展示式 + 批注版选取元素', '模型 activity、统计看板', 'VS Code 自由布局、任务对象数据结构', 'Chorus 内部「设计模式」、内嵌人的知识库'], risk: '未确认前不应进入排期。' },
    { id: 'l6', title: 'L6 用户点检积压', status: '待用户点检', points: ['D9/D10/D67/D75/D77/D80 等已实现功能待用户点检（BL-09）', 'L6 不可由 Agent 替代', '完成后记录到 evidence/ 与 todo/plan.md'], risk: '功能已实现但验收链未闭环，不应写成「已验收」。' }
  ];

  const gaps = [
    'todo/cognition-gaps.md：2026-12-21 从共享盘接收并落入 todo/（已同步用户确认记录 §5）；CG-001–CG-005 已由用户确认并移入 §2.1；台账原文未改写。',
    '用户草稿区域 9 条（WA-01–WA-09）：仅有草稿文本，无日期、无 turn/时间戳、无 owner；来源仅为 用户草稿区域.txt 本身。',
    'plan.md 状态冲突项（BL-14）：相关行内无 evidence 路径，最新状态只能由 decisions.md 间接定位，逐项证据待补。',
    'T-0098 / T-0099：D-302 只定串行顺序，未记录 owner 与启动证据；启动状态与负责人待确认。',
    '多项「下次复核日期」：现有文件均未记录，统一标「待确认」，待执行 owner 排定复核节奏后回填。'
  ];

  window.ChorusSeed = {
    schema: 'chorus.project-board/v1',
    source: {
      document: 'todo/todo-map.md',
      revision: '第一版',
      verifiedAt: '2026-12-21',
      note: '制作时本工作区 todo/todo-map.md 尚未落盘；种子取自共享盘同名版本（核验于 2026-12-21）。落盘后以仓库 todo/todo-map.md 为准。'
    },
    project: {
      name: 'Chorus',
      kicker: '当前项目 · 项目看板',
      title: 'P0：先把 L0 可靠性底座收成日常',
      summary: '当前先完成 L0 可靠性底座：四契约、验收阶梯、审计与任务板字段规范。骨架已建，工具链 / CLI / 审计尚未完成；未过 L0 自检，不进入 P1 基线测量。',
      phase: 'P0',
      phaseLabel: '进行中（骨架已建）',
      phaseCondition: 'L0 自检通过 + 任务板字段规范',
      phaseRisk: 'plan.md 中 P0-6..P0-10 等状态与 decisions 冲突（BL-14）；T-0097 曾因 L12 行数棘轮返工（D-303）。',
      verifiedAt: '2026-12-21'
    },
    lanes: [
      { id: 'doing', label: '进行中', hint: '正在推进，能说出下一步动作', prefix: 'IN' },
      { id: 'blocked', label: '阻塞', hint: '卡在依赖、决策、权限或证据上', prefix: 'BL' },
      { id: 'unclaimed', label: '待认领', hint: '没有 owner，先认领再排期', prefix: 'WA' },
      { id: 'confirmed', label: '已确认', hint: '用户已拍板，团队需遵守', prefix: 'CG' },
      { id: 'done', label: '最近完成', hint: '最近 10 条，附证据位置', prefix: 'DN' }
    ],
    items,
    milestones,
    graph,
    otherViews,
    gaps,
    annotations: [
      {
        id: 'AN-DEMO-1', kind: 'question', status: 'open', author: '原型示例', demo: true,
        createdAt: '2026-12-21T10:50:00+08:00', updatedAt: '2026-12-21T10:50:00+08:00',
        anchor: { view: 'overview', key: 'overview:phase', rel: '', label: '当前阶段卡', text: '进入下一阶段的条件', rx: 0.94, ry: 0.58 },
        note: '「进入下一阶段的条件」能否直接写出现在还差哪几项？具体到可核对，比一句抽象条件更好用。'
      },
      {
        id: 'AN-DEMO-2', kind: 'suggest', status: 'open', author: '原型示例', demo: true,
        createdAt: '2026-12-21T10:52:00+08:00', updatedAt: '2026-12-21T10:52:00+08:00',
        anchor: { view: 'items', key: 'item:BL-14', rel: '', label: 'BL-14 · plan.md 状态冲突', text: 'plan.md 与 decisions.md 状态冲突', rx: 0.88, ry: 0.12 },
        note: '这类「状态冲突」会让人误判 P0 还没做；建议卡面直接标一个「待回填」标签。'
      }
    ]
  };
})();
