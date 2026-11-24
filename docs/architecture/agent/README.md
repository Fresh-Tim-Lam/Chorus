# Chorus Agent 运行时语义（docs/architecture/agent/）

> **用途**：定义 Chorus 运行时 **Agent**（不是 DSH 过渡期开发团队成员）的执行前语义，当前首篇为 **Agent Pre-Read Gate（预读门）**：每个 agent 自设“干活前必读什么 + 内容长度上限”，运行时在 claim/start/complete 门点强制并留下可审计 read evidence。也回答“读过 ≠ 理解/确认”，以及与 Task / Intent Contract / AGENTS / 记忆卡的边界。
> **目标读者**：Lead、用户、dev-implementer（后续实现）、dev-reviewer（评审）、design-lead（后续人类 UI）、team-architect（与团队上下文规则对接）、slow-leader（overview 引用）。
> **关联文档**：[`pre-read-gate.md`](pre-read-gate.md)（语义/门点/状态机/摘要/上下文/边界）、[`pre-read-schema.md`](pre-read-schema.md)（配置/证据/事件/协议/摘要 schema）、[`pre-read-options.md`](pre-read-options.md)（决策记录：Q1/Q4/P1（修正）/P3 已拍板、Q2/Q3 研讨中、P2/P4–P8 待拍板）、[`pre-read-protocols.md`](pre-read-protocols.md)（Protocol/摘要策略/skill/上下文/例子/用户原话）、[`pre-read-glossary.md`](pre-read-glossary.md)（MVP 最小术语 5 个 + 禁用同义词）、[`pre-read-disable-request.md`](pre-read-disable-request.md)（Q4 修正：Disable Request ↔ Decisions 映射）、[`pre-read-seminar-brief.md`](pre-read-seminar-brief.md)（Q2 内容分层/Q3 触发事件研讨素材与实验草案）；概念 [`../concepts/skill-tool-agent-capability.md`](../concepts/skill-tool-agent-capability.md)、[`../concepts/task-run-session-workitem.md`](../concepts/task-run-session-workitem.md)、[`../concepts/protocol-contract-spec.md`](../concepts/protocol-contract-spec.md)；上游事实 [`../../../src/runtime/README.md`](../../../src/runtime/README.md)、[`../../../src/daemon/workspace/workspace-brief.ts`](../../../src/daemon/workspace/workspace-brief.ts)、[`../../../.chorus/tasks/README.md`](../../../.chorus/tasks/README.md)、[`../../../.chorus/metrics/README.md`](../../../.chorus/metrics/README.md)、[`../../../AGENTS.md`](../../../AGENTS.md)、[`../../../team/memory/README.md`](../../../team/memory/README.md)、[`../team/operating-model.md`](../team/operating-model.md)、[`../intent/README.md`](../intent/README.md)。
> **状态**：语义定义 v1.3（2026-11-23，product-architect，task-164/165/168/170/171/172/173/174/181/182/185/202/203/249/256）；**先文档、未实现**。Q1（bytes 权威）已拍板；**Q4 修正（P3）**；**P1 修正**：MVP 统一 Protocol；**task-171/172/173 已定**：摘要/skill 不拆层/上下文边界/多维判定；**task-174**：22 条 Decision 数据包 + 摘要流程；**task-181/182/185：跨工作区拍板契约**；**task-202/203：Acceptance Decision 事件闭环（blocking 条件化/CDP 预检/失败 todo/过期/步骤结果；完成≠验收通过，user 唯一审批）**；**task-249：拍板文件证据必须带 location（excerpt 仅历史兼容）**；**task-256：已决但未落地拍板更正协议（resolved+not_landed 可更正、landed 只能补充/supersede）**；P2/P4–P8 待拍板；Q2/Q3 研讨中。

## 职责

- 维护 Chorus **运行时 Agent 执行前语义**：Pre-Read Gate 的开关、必读源、长度上限、超限策略、触发时机、门点、审计证据、配置持久化与版本。
- 明确“运行时能保证什么”：能保证**内容被投递并留证**；不能保证“agent 理解了”，更不能替代 Intent confirm / 评审 / L6。
- 对未定项给**方案选项 + 影响**；**Q2/Q3 研讨中，不预设推荐/默认**；其他待确认项保留参考推荐。不替用户拍板；MVP 与 P1/P2 分层写清。
- 为后续实现（src/intent 之外的新模块，如 `src/agents/pre-read/`）提供可验收规格；实现完成后由 product-architect 做语义一致性评审。

## 边界

- **不是** DSH 过渡期开发团队的协议：DSH 成员（Lead/dev/design…）的“必读”仍是宿主 prompt 与团队上下文规则（[`../team/operating-model.md`](../team/operating-model.md) §4.2）；本能力是 **Chorus 产品运行时**，不得把 DSH 现状写成“已启用 gate”。
- **不是** 人类 UI/视觉设计：P1 的“人类查看/修改/强制/放行”界面由 design-lead 后续设计；本目录只定义它需要的字段与语义。
- **不是** 任务板/Intent Contract 的替代：任务状态与完成证据仍归任务板；Intent confirm 仍归用户与 Intent 业务域（[`../intent/README.md`](../intent/README.md)）。
- **不是** 内容权威：必读源的内容事实仍是源文件/契约本身；gate 只负责“投递 + 留证 + 门禁”。
- **不是** “读过=理解”：证据只证明 delivery，不证明 comprehension；不替代评审、验收、点名确认。
- 不写 `src/`、不改 UI/design 品牌文档、不改 `AGENTS.md`、不 commit；只写本目录与必要索引。

## 依赖

- **上游事实/先例**：
  - 现有 runtime 是单 Lead + 单 worker + 慢 leader session、**只读单轮**、prompt 注入（`src/runtime/`）；本能力先以 worker 为第一个接线对象；
  - 工作区简报已有 **bytes 上限 + 截断标记 + bytes/truncated 返回**先例（`workspace-brief.ts`，`BRIEF_MAX_BYTES=4096`）；
  - 任务板状态只有 `ready → in_progress(claim) → completed`，无独立 `start`；claim=开始（`.chorus/tasks/README.md`、`src/tasks/task-store.ts`）；
  - 指标事件日志纪律：新 `kind` 必须先写进 `.chorus/metrics/README.md` 再使用（`.chorus/metrics/README.md` §纪律 3）；
  - 记忆卡是有界提示（≤100 行），不是客观事实（`team/memory/README.md`）。
- **下游消费者**：runtime prompt 构建（worker/Lead）、任务 claim/complete 门禁、`.chorus/metrics` 事件、后续人类 UI（design-lead）、审计/复盘。
- **前置未实现能力**：Chorus 尚无 agent 注册表/6 角色任务团队（D28 未开始）、Intent Contract 运行时（规划）；本设计用 `agent_id` 字符串与 source type 状态标注这些依赖，不假装已具备。

## 设计取舍

1. **运行时投递优先于 agent 自报**：MVP 采用 **runtime_injection**——运行时读取必读源、按预算裁剪/截断后注入 prompt，并记录 delivery evidence。这样“读到了什么”是运行时事实，不是 agent 自述；agent 自报 read（P1）只作弱证据，不能单独过硬门。
2. **bytes 作为权威长度单位**：bytes 确定、无需 tokenizer、与现有 brief/痕迹上限先例一致；tokens 与模型/分词器绑定，仅 P1 作辅助预算（不伪造精确换算）。
3. **fail closed 是默认**：必读缺失/不可读/超预算时默认阻止 claim/start/complete，不允许“静默跳过”；截断只允许显式配置 + 显式标记 + 证据记录。
4. **config 与 evidence 都 append-only**：配置变更、投递/阻断都要可审计；不维护可随手改的“当前配置单文件”。
5. **门点放在运行时边界而非任务板内**：任务板保持同步/纯文件；运行时负责读取/注入/证据；两者通过 task_id/run_id 关联，不互相越权。
6. **MVP 不做人类 UI、不接外部 URL、不做摘要/人工放行**：先验证“自设开关 + 必读投递 + 可审计 + 硬门禁”闭环，避免范围膨胀（与用户“mvp 先 agent 自设”一致）。

## 约束（硬规则）

1. **未过 gate 不得 claim/start/complete**（当该 agent 配置启用且任务适用时）；拒绝必须有可见原因与事件，不得静默放行。
2. **不得静默跳过**：配置启用后，每次 gate 触发都必须产生决策记录（passed/blocked/skipped_not_applicable），缺失记录=实现缺陷。
3. **不得伪装成功**：gate 失败时命令/运行必须标 failed/blocked，不得用 completed 掩盖（沿用 L6 纪律）。
4. **只投递声明过的源**：不得用“模型自己会读”替代必读投递；源解析失败默认 fail closed。
5. **证据可复核**：evidence 记录源身份/版本/hash/实际字节/是否截断/策略；不得只写“已读”。
6. **读 ≠ 理解 ≠ 确认**：gate 证据不能替代 Intent confirm、评审、L6 或任务完成 evidence。
7. **配置自设边界（MVP）**：只允许 agent 修改自己的配置（actor 身份由运行时注入，不信任 payload）；**Q4 已拍板：MVP 允许 agent 自关但必须审计（`config_changed` + `enabled=false`）**；人类/Lead lock/强制为 P1。
8. **不在事件/日志写正文或密钥**：只写源路径/哈希/id/尺寸；不复制必读内容到 metrics/日志（避免第二事实源与泄漏）。

## 索引

| 文件 | 内容 | 状态 |
|---|---|---|
| [`pre-read-gate.md`](pre-read-gate.md) | Pre-Read Gate 定义表、门点（含 CP/EP/LP）、状态机、超限/触发/频率、摘要策略、上下文边界、**多维判定矩阵（启动事件/唤醒/压缩）**、Disable Request、边界、实现落点 | 语义 v0.5 |
| [`pre-read-schema.md`](pre-read-schema.md) | 配置/证据/事件 schema、存储、校验/版本/失效、Protocol（规范类+CP/EP/LP）+ 版本化摘要字段、Disable Request 状态 | schema v0.4 |
| [`pre-read-options.md`](pre-read-options.md) | 决策记录：Q1/Q4（修正）/P1（修正）/P3/task-171/172/173 已定；Q2/Q3 研讨中；P2/P4–P8 待拍板；Q5–Q8 待确认；§2.3 待定清单/§2.4 多维判定 | 已拍板 + 研讨中 + 待拍板 |
| [`pre-read-protocols.md`](pre-read-protocols.md) | 用户原话、Protocol（规范类+CP/EP/LP）类型表、摘要策略、触发矩阵、团队组合、skill/经验、上下文边界、**多维判定矩阵+启动事件/唤醒/压缩结论**；P1/P3 已拍板、P2/P4–P8 待拍板 | 设计模型 v0.4 |
| [`pre-read-glossary.md`](pre-read-glossary.md) | **MVP 最小术语表（5 个）**：Pre-Read Gate / Reading Set / Protocol（含 CP/EP/LP） / Read Evidence / Disable Request；含 Start Event/Trigger Event 解释性边界 | 已拍板 v1.3 |
| [`pre-read-disable-request.md`](pre-read-disable-request.md) | Q4 修正语义：默认必读、只能发 Disable Request（复用 `/api/decisions`/Decisions 屏）、pending 仍强制、approve 才关闭、reject 保持；Decision kind/字段/发起/审批/幂等/审计/metrics kind 映射 | 已拍板 v1 |
| [`pre-read-summary-lifecycle.md`](pre-read-summary-lifecycle.md) | ProtocolSummaryRef 创建/审批/版本/失效/存储/回退全文/证据绑定；owner vs Lead vs user 边界；MVP 6 步流程 + P1 UI/API 预留 | 设计 v0 |
| [`pre-read-decision-pack.md`](pre-read-decision-pack.md) + [`.json`](pre-read-decision-pack.json) | **拍板数据包**：22 条待定项 → Runtime Decision Request payload（A/B/C+推荐）；13 阻塞/9 可后置；机读 JSON 可直接 `POST /api/decisions` | 数据包 v0.1（未拍板） |
| [`decision-workspace-scope.md`](decision-workspace-scope.md) | 跨工作区拍板契约（task-181/182/185）：**控制面枚举 root、读各自 decisions.jsonl、按 (workspaceId,id) 包装合并**；所有工作区名字/真实计数/筛选；在线 resolve、离线仅看；不改 schema/journal、renderer 不写 JSONL | 契约 v2 |
| [`acceptance-decision-loop.md`](acceptance-decision-loop.md) | **验收项事件闭环（task-202/203）**：用户变更→task.completed→agent 生成 Acceptance Decision（kind `acceptance` + payload）→进 Decisions 屏/DecisionPage；user 唯一审批，completed≠accepted；**blocking 条件化、可选 CDP 预检、失败/过期 todo、SLA/续期、步骤结果 P0 内存/P1 持久化**；AD1–AD12 | 设计 v1 |
| [`decision-evidence-location-authoring.md`](decision-evidence-location-authoring.md) | **拍板证据定位写入契约（task-249）**：excerpt 仅历史兼容/展示；**新证据 path⇒location（startLine/endLine 或 blockId）否则 `schema_error` 拒绝创建**；legacy 标记 `legacyLocateByExcerpt` 只读 fallback、不回填；URL/纯文本规则；workspace/evidenceRoot 关系；agent/CLI/UI authoring 从选区/TOC/citation 生成；P0/P1/回滚/dev 清单；EL1–EL6 | 契约 v1（待确认） |
| [`decision-resolution-amendment.md`](decision-resolution-amendment.md) | **已决但未落地拍板更正协议（task-256）**：additive `executionState`（not_landed/in_progress/landed）+ `landedAt`/`landedEvidence`；resolve 默认 not_landed、旧记录派生；人工标记 > 落地证据 > task 信号优先级；resolved+not_landed 可更正（action/optionId/note/summary、`previousResolution`、revision+1、理由「用户更正拍板」、事件通知重执行）；landed/in_progress/offline/跨工作区只读 + 二次确认；task-247/D-114 边界、回滚、dev 清单、T1–T16、A1–A12、RA1–RA7 | 设计 v0（待拍板） |
| [`pre-read-seminar-brief.md`](pre-read-seminar-brief.md) | 研讨素材：目标/必答问题、五层内容分层、Protocol/摘要/skill/上下文/例子、E1–E6 触发事件、边界、Q2/Q3/协议实验、议程、Top 14 分歧 | 研讨素材 v0.3 |
| [`shared-behavior-registry.md`](shared-behavior-registry.md) | SDB（领域行为散写）防治台账：行为→owner→唯一入口→调用点→机器检查；2026-11-24 审计与风险点 | 初版 |
| [`semantic-reconciliation.md`](semantic-reconciliation.md) | 语义对账：用户原话→Lead 理解→备选理解→确认→执行→回链；Lead 理解偏差的三层兜底 | 初版 |

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-21 | v0 | 首版（task-164）：目录/归属、Pre-Read Gate 语义与 schema 入口、边界与约束、待拍板项索引 | product-architect |
| 2026-11-21 | v0.1 | task-165：记录 Q1/Q4 已拍板；Q2/Q3 转研讨中并链接研讨简报；新增 `pre-read-seminar-brief.md` 索引；状态/约束同步 | product-architect |
| 2026-11-21 | v0.2 | task-168：新增 `pre-read-protocols.md`（Norm/CP/EP/LP、触发矩阵、团队行为组合、用户原话）；gate/schema/options/seminar-brief 同步协议扩展与 P1–P8 待拍板；索引/状态更新 | product-architect |
| 2026-11-21 | v0.3 | task-170：新增 `pre-read-glossary.md`（6 术语）与 `pre-read-disable-request.md`（Q4 修正/Decision 映射）；P1/P3 标已拍板；gate/schema/options/protocols/seminar-brief 同步；索引/状态更新 | product-architect |
| 2026-11-21 | v0.4 | task-171：MVP 统一 Protocol（Norm 收敛）；新增摘要策略/skill 判断/上下文边界/例子；术语 v1.1（5 个）；gate v0.4/schema v0.4/options v0.4/protocols v0.3/seminar v0.3；索引/状态更新 | product-architect |
| 2026-11-21 | v0.5 | task-173：多维协议判定、Start Event 定义、唤醒/压缩规则；gate v0.5/protocols v0.4/glossary v1.3/options v0.6；索引/状态更新 | product-architect |
| 2026-11-21 | v0.6 | task-174：新增 `pre-read-summary-lifecycle.md`（协议摘要工件/审批/失效/存储/回退/API 预留）与 `pre-read-decision-pack.md/.json`（22 条 Decision payload，13 阻塞/9 后置）；索引/状态更新 | product-architect |
| 2026-11-21 | v0.7 | task-181：新增 `decision-workspace-scope.md`（workspaceId 归属/API/UI 筛选/回填/P0-P1/回滚；W1–W8 待拍板）；decision pack 增工作区筛选说明；索引/状态更新 | product-architect |
| 2026-11-21 | v0.8 | task-182：按用户否决修订——W4 已定“列出所有已注册/可见工作区名字、横向滚动不换行、不显示当前单项”；补数据来源/瀑布待确认/降级风险；decision pack §4 同步 | product-architect |
| 2026-11-21 | v0.9 | task-185：纠正“只读名单”——控制面枚举所有 root、读各自 decisions.jsonl、按 (workspaceId,id) 合并；P0 看所有工作区+在线拍、离线仅看；resolve 路由所属 daemon；不改 schema/journal/renderer 不写 JSONL；索引/状态更新 | product-architect |
| 2026-11-22 | v1.0 | task-202：新增 `acceptance-decision-loop.md`（Acceptance Decision 事件闭环：kind/payload、task.completed 触发、user 唯一审批、completed≠accepted、步骤/证据/回退、DecisionPage 预留、AD1–AD8 待拍板）；索引/状态更新 | product-architect |
| 2026-11-22 | v1.1 | task-203：按用户修订 acceptance——blocking 条件化（高风险/用户指定 true）、可选 CDP 预检（仅证据）、失败/要求修改/过期生成幂等 todo 且不自动 reopen、过期 SLA/展示/续期、P0 内存勾选 vs P1 步骤结果持久化+stale；AD9–AD12；索引/状态更新 | product-architect |
| 2026-11-23 | v1.2 | task-249：新增 `decision-evidence-location-authoring.md`（excerpt 仅历史兼容/展示；新证据 path⇒location 否则 schema_error；legacy `legacyLocateByExcerpt` 只读 fallback、不回填；URL/纯文本/workspace/evidenceRoot；authoring 从选区/TOC/citation；P0/P1/dev 清单/EL1–EL6）；索引/状态更新 | product-architect |
| 2026-11-23 | v1.3 | task-256（D-124 改派 subagent）：新增 `decision-resolution-amendment.md`（已决但未落地拍板更正：executionState/优先级、更正白名单与审计、二次确认与可见性、事件通知、task-247/D-114 边界、回滚、dev/T/A/RA）；索引/状态更新 | subagent |
