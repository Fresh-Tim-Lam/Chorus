# 决策索引（decisions.md）

> **用途**：记录所有可回退决策与理由；被推翻的决策保留原行，另增新行说明取代关系。提交内的可回退决策同时写 `Decision:` + `Why:`。
> **目标读者**：Lead、需求解读角色、后续维护者。
> **关联文档**：[`../AGENTS.md`](../AGENTS.md) §0.5 L10、[`../docs/conventions/meta-rules.md`](../docs/conventions/meta-rules.md)。

| ID | 日期 | 决策 | 理由 | 状态 | 依据 / 关联 |
|---|---|---|---|---|---|
| D-001 | 2026-11-16 | 项目定位为「多 Agent 协作 harness」，直接重构而非改造现有 DSH Agent Teams 插件 | 用户原话：现有插件不完善、改造 slop；群体智能路线更适合大型研发项目 | 生效 | `requests.md` 2026-11-16 |
| D-002 | 2026-11-16 | 技术栈：TypeScript / Node ≥20 / pnpm | 与 DSH、Covenant 生态一致，工具链现成 | 生效 | `requests.md` 2026-11-16 |
| D-003 | 2026-11-16 | 单包 `src/` 模块化布局（暂不拆 pnpm workspace 多包） | 早期模块边界未定；文件夹即语义单元，后续按分发边界再拆包 | 生效（可重评） | `docs/reference/architecture.md` |
| D-004 | 2026-11-16 | L1 机制默认：M2=`measure`，其余 `off`（M6 off 时行为=hub） | chorus-meta-spec 最小启动路径；无基线不开机制 | 生效 | `.chorus/metrics.yaml` |
| D-005 | 2026-11-16 | 基线留空，P1 完成 ≥10 个同类任务后回填 | 空目录项目最缺基线，不伪造数字 | 生效 | `todo/plan.md` |
| D-006 | 2026-11-16 | 运行形态（DSH 插件 vs 独立进程）暂不定稿 | 需要先确认 DSH 插件/会话边界与宿主能力；属于单向门，需用户确认 | **待定** | `todo/plan.md` 开放问题 1 |
| D-007 | 2026-11-16 | 不创建 LICENSE、不配置 git 远端 | 用户未指定许可证与远端；不虚构法律与托管决策 | 待用户确认 | `todo/plan.md` 开放问题 2 |
| D-008 | 2026-11-16 | 版本事实源放 `src/version.ts`，`package.json` 由脚本同步 | 避免包清单手改导致双源漂移；校验可机器执行 | 生效 | `docs/conventions/version.md` |
| D-009 | 2026-11-16 | 活跃计划放 `todo/`，不在 `docs/` 设并行 `to-dolist.md` | L0 团队契约规定计划归 `todo/`；并行待办会造成双源漂移 | 生效 | `AGENTS.md` §1 |
| D-010 | 2026-11-16 | 中文文档为权威，`README.en.md` 为同步摘要 | 用户默认语言习惯为中文；英文仅对外摘要 | 生效 | `README.md` |
| D-011 | 2026-11-16 | 产出形态先做能力 spike（D），目标先自用；A（插件）/ C（SDK 新壳）/ B（fork）由 spike 证据决定 | 用户判断 A 可能行不通；fork 成本高、属单向门；先验证再投入 | 生效（形态待定） | `docs/design/0002-output-form-spike-first.md`、`0003-capability-spike.md` |
| D-012 | 2026-11-16 | 官方 DSH 源码浅克隆到 `.refs/dsh`（gitignore，只读参考） | 插件能力核对需要源码证据；不把 147MB 参考源码入库 | 生效 | `docs/refs/README.md`、`.refs/dsh` @39163dd |
| D-013 | 2026-11-16 | 方向：集群原生 orchestrator + DSH SDK 作为个体 agent runtime（C'）；不做插件、不重写单 agent harness、不 fork | DSH 的团队模型（单根会话 + subagent 树 + cap + 回合驱动）是硬约束；SDK 支持另进程多 session；差异化在团队层与度量 | **生效（2026-11-16 采纳）** | `docs/design/0004-cluster-native-orchestrator.md` |
| D-014 | 2026-11-16 | N0 spike 验证 SDK 多 session、独立 cwd、事件、唤醒、恢复、资源上限 | 用证据决定 C'/N1/A，不在未验证前投入实现 | **已完成（2026-11-16 通过）** | `docs/design/0005-sdk-worker-spike.md`、`benchmarks/n0-sdk/2026-11-16/` |
| D-015 | 2026-11-16 | Covenant 用途：L0 图示契约 + 架构一致性基准 + Agent 架构上下文；不进产品核心、不 fork | 图示契约必须有可判定基准；Covenant 是 AGPL-3.0，独立 CLI/MCP 调用可，嵌入需另评估；任务板/指标不用它 | 生效（接入待 N1） | `arch/README.md`、`AGENTS.md` §2 |
| D-016 | 2026-11-17 | 建立研究线：`research/` 专职多智能体论文科研；首批角色 research-lead / paper-scout / reproducer；以 Feng-Feng Wei（EC × MAS）为起点；N1 垂直切片以 integration_smoke 通过 | 产品需机制证据；科研线负责分类、复现、基准与论文，避免产品线凭直觉设计机制 | **生效（2026-11-17）** | `research/README.md`、`research/roster.md`、`research/agenda.md`、`research/sources/source-map.md` |
| D-017 | 2026-11-17 | 术语极简：**开发团队**（造 Chorus，当前 = 用户 + Lead）/ **任务团队**（Chorus 运行时承载，当前无）/ **Chorus 产品** / **运行** / **开发成果 / 运行记录 / 研究成果**；`research/` 标注为计划中的研究任务团队；不再使用“项目团队”“产物”裸词 | 团队与产物语义过载，导致把计划当成员、把运行记录当研究成果；极简词表可机器检查、可口头使用 | **生效（2026-11-17）** | `docs/conventions/lexicon.md`、`AGENTS.md` 头部、`research/README.md` |
| D-018 | 2026-11-17 | 采纳「自举开发」：B0 种子 → B1 元团队狗粮 → B2 用研发过程指标自迭代 → B3 产品化；**B0 执行主体改为 DSH 过渡开发团队（Lead + Implementer + Reviewer）**，Chorus 同步记录研发任务/事件；MVP 后按能力检查表搬家 | 单人扛不住上下文压缩与串行；但过早让 Chorus 承载团队会把协调成本压到未稳定产品上；先用 DSH 做执行器、Chorus 做组织账本，再替换 | **生效（2026-11-17，按 0006 执行修订）** | `docs/design/0006-bootstrap-development.md`、`0007-leader-capabilities.md`、`todo/plan.md` |
| D-019 | 2026-11-17 | 提议开发范式加入 Covenant：架构/组织/流程用 `.cvn` 语义契约，任务带 `cvn_refs`，变更走 `check/diff/patch-check/apply/index/adr` 门禁；Covenant 只做架构契约，不做任务板/调度/指标 | 开发过程需要可校验的架构与组织边界，避免任务与架构脱节；但不能把 Covenant 误用成团队运行时 | **提议（待用户确认）** | `docs/design/0008-covenant-development-loop.md` |
| D-020 | 2026-11-17 | 提议采用集体判断与记忆卫生约束：按独立证据根而非人头计数；先独立后讨论、保留少数派/红队；垃圾记忆彻底删除（可注入层）而非打标记；`.chorus/trash/` + TTL + memory-janitor；禁止否定式 prompt | 用户指出相似依据的多声音会淹没正确少数；白熊效应使“打标记/禁止想”强化垃圾记忆；这两条是团队认知失效的直接来源 | **提议（待用户确认）** | `docs/design/0009-collective-judgment-and-memory-hygiene.md` |
| D-021 | 2026-11-17 | B0-1 任务板切片**通过**：独立评审首轮 request-changes 发现 F1 跨进程 lost-update；实现者加 board.lock + 锁内重读修复；复审 approve。验收基线更新为 4 files / 19 tests；F5/F6/F7/F9 等遗留转 B0-1b | 评审发现了作者自测未覆盖的真实并发缺陷；修复后 8 进程并行 claim/create 验证通过；符合“执行者自报不等于验收” | **生效（2026-11-17）** | `src/tasks/`、`.chorus/reviews/B0-1-review.md`、`B0-1-review-r2.md`、`todo/plan.md` B0-1 |
| D-022 | 2026-11-17 | Chorus MVP 采用 **A 自建薄壳**（Electron dev shell + Chorus Web UI + DSH SDK headless runtime），不 fork DSH 桌面壳；Chorus 项目本身作为常驻工作区 `chorus`，团队迁移后用户在 Chorus 窗口下指令；程序名 `Chorus`、独立图标；迁移完成门槛 = 用户在新窗口下第一条指令 | DSH 虽为 MIT 可改，但换皮/拆件会把宿主结构带进产品；自建薄壳与 C' 架构一致、品牌可控、维护成本可接受；MVP 只需 5 屏；用户已确认路线/名称/迁移门槛 | **生效（2026-11-17 用户确认；图标待选）** | `docs/design/0010-mvp-shell-and-resident-workspace.md`、`0011-icon-concepts.md`、`todo/plan.md` S0–S4 |
| D-023 | 2026-11-17 | 美术/图标/品牌视觉**不由 Lead 承担**：成立设计小组（design-lead + visual-designer），Lead 的 0011 临时草图撤回；设计小组产出方向/概念/矢量资产，用户选择，Lead 只协调与验收 | 用户明确要求招聘美工团队；美术判断需要独立角色与审美责任，Lead 兼任会污染设计并浪费上下文 | **生效（2026-11-17）** | `docs/design/brand/README.md`、`docs/design/0011-icon-concepts.md`（撤回）、`AGENTS.md` 团队事实 |
| D-024 | 2026-11-17 | 用户选定主图标 **01-v1**（回环 C 首轮 API 变体：厚笔画/大开口/短钩/朱砂大点+琥珀小点）；最终以设计小组矢量重绘为准，16px 光学版单独绘制；AI 位图不作成品 | 用户明确“还是 01v1”；v1 比 v4 更符合其审美，保留原构图比例；设计小组负责精修与验收，Lead 不替代美术判断 | **生效（2026-11-17）** | `docs/design/brand/final/01-refrain-c/`（D6 产出）、`artifacts/brand/api/01-v1.png` |
| D-025 | 2026-11-17 | D6/D7 通过：01-v1 矢量资产完成并通过 design-lead 复审（F1 厚短钩修复、F2 preview、F3 20px、F4 DSH 移出）；**资产层可交 L6**，但四场景需 S1 实机后用户点检 | 设计评审发现收笔细须偏离用户选定 v1，修复后 48/64px 钩区恢复且回归通过；AI 位图已转为矢量资产；L6 不可由 Agent 替代 | **生效（2026-11-17，L6 待 S1）** | `docs/design/brand/final/01-refrain-c/README.md`、`reviews/D6-01-v1-review.md`、`reviews/D6-01-v1-review-r2.md` |
| D-026 | 2026-11-17 | 用户反馈“外环棱角顿挫，不够圆润”后，v1.2 用解析轮廓（1600 段）+ C1 宽度剖面 + 真 Bézier（320 C）+ 高倍超采样重出；design-lead r3 **approve**，1024/512/256/128 无可见折面；平切端保留 | 旧版 260 段折线 + 1× 渲染导致外轮廓多边形感；控制点/超采样修复可从根上消除，不改用户选定构图 | **生效（2026-11-17）** | `docs/design/brand/final/01-refrain-c/README.md`、`preview/preview-smoothness-before-after.png`、`reviews/D6-01-v1-review-r3.md` |
| D-027 | 2026-11-17 | 用户反馈“还是有直角”并给出 01-v1 原图；v1.3 将 C 两端平切端改为圆头端（起笔 r=79、钩尾 r=21.5，G1 连续），**平切端规格作废**；design-lead r4 approve；保留厚 C/大开口/双点/深松墨 tile/16px | 用户要的是 01-v1 的圆润端，不是 brief 的平切规格；位图不能直接当图标（白边/小尺寸糊），矢量按参考重绘 | **生效（2026-11-17）** | `docs/design/brand/final/01-refrain-c/`、`preview/preview-corners-before-after.png`、`reviews/D6-01-v1-review-r4.md` |
