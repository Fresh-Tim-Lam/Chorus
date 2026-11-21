# Pre-Read Gate 研讨简报（Lead 主持素材）

> **用途**：为 Pre-Read Gate 的 Q2（必读内容设计）与 Q3（触发时机）研讨提供**议题素材**：内容分层、触发事件清单、与既有概念边界、实验问题草案、一页议程与关键分歧。**本文不替用户拍板、不预设答案**；由 **Lead 直接做头** 主持，用户拍板。决策记录与状态以 [`pre-read-options.md`](pre-read-options.md) 为准。
> **目标读者**：Lead（主持/收敛）、用户（拍板）、研讨参与者（product-architect/team-architect/slow-leader/dev-reviewer 等）、后续实现者。
> **关联文档**：[`pre-read-options.md`](pre-read-options.md)（状态/已拍板/研讨中/待拍板）、[`pre-read-gate.md`](pre-read-gate.md)（现有门点/状态机）、[`pre-read-schema.md`](pre-read-schema.md)（配置/证据 schema）、[`pre-read-protocols.md`](pre-read-protocols.md)（Protocol/摘要策略/skill/上下文/例子/用户原话）、[`pre-read-glossary.md`](pre-read-glossary.md)（MVP 最小术语）、[`pre-read-disable-request.md`](pre-read-disable-request.md)（Q4 修正 + Decision 映射）、[`../intent/README.md`](../intent/README.md)、[`../team/operating-model.md`](../team/operating-model.md)、[`../../../AGENTS.md`](../../../AGENTS.md)、[`../../../team/memory/README.md`](../../../team/memory/README.md)、[`../../../todo/plan.md`](../../../todo/plan.md)、[`../../experiments/experiment-log.md`](../../experiments/experiment-log.md)、[`../../../.chorus/metrics.yaml`](../../../.chorus/metrics.yaml)。
> **状态**：研讨素材 v0.4（2026-11-21，product-architect，task-165/168/170/171/172）；**未达成结论**。Q1/Q4（修正）/P1（修正）/P3 已拍板；task-171 摘要方案2、术语统一、上下文边界、例子规则已定；**task-172 skill/经验不拆层已拍板**；Q2/Q3 研讨中；P2/P4–P8 待拍板。

## 0. 使用方式

- **角色**：Lead 主持与收敛；用户拍板；product-architect 提供素材/边界/实验草案；其他人可被邀提供反例。本文不写“结论”，只写“要回答什么/候选是什么/代价是什么”。
- **产出**：① Q2/Q3 结论或“以实验决定”；② 若做实验，实验臂 + 判定指标 + owner + 预注册；③ 后续实现任务/文档更新清单。
- **纪律**：不把本文候选当已定；不把“读过”当“理解/确认”；不把实验指标直接当门禁（AGENTS §7）；未拍板项不得写成现状。

## 1. 研讨目标与必须回答的问题

**目标**：回答 Pre-Read Gate “读什么（Q2）”与“何时读（Q3）”，并判断是否需要实验臂对比。

| 块 | 必须回答 |
|---|---|
| **A. 内容分层（Q2）** | 索引/导读、agent 记忆、协议/规范、任务上下文、skill 包五层各自是否进 pre-read？MVP 与 P1 各做哪几层？不同场景（task class/work kind/角色/风险）读不同层吗？每层权威/owner/预算/超限策略？规范层读全文、摘要还是“相关条款+指针”？ |
| **B. 触发事件（Q3）** | 哪些事件算“开始干活”并触发必读：用户触发、Agent 间通信、节律唤醒、记忆压缩后、源/config 变化？事件→门点如何映射？去重/重复投递规则？压缩后是否强制重读？ |
| **C. 实验化** | 哪些是“先拍板”的问题，哪些“必须实验决定”？候选实验臂、指标、样本、判定标准、停止条件？ |
| **D. 边界确认** | Intent/Task/Memory/AGENTS 边界是否无异议？谁拥有“内容层”的权威（不是 gate owner）？ |

## 2. 内容分层（Q2 素材）

> 共同问题：每层的事实源与 owner 不同；**pre-read 只负责投递/留证，不改变内容权威**。下表的“是否进 pre-read”均为**待议**，不是建议。

| 层 | 典型载体/例子 | 权威/owner（现状） | 变化频率 | 当前实现状态 | 待议问题 |
|---|---|---|---|---|---|
| **L1 索引/导读** | `docs/README.md`、`docs/architecture/overview.md`、各文件夹 README 五段、`docs/fast-leader/pointer-index.md`（提案） | 各目录 owner；overview=slow-leader | 中 | 已有文档；AOCI 未接入；指针索引是提案 | 索引是否足以“导航”？索引本身过期怎么办（overview 有 last_verified）？是否要“导读摘要”还是只要链接？ |
| **L2 Agent 记忆** | `team/memory/<member>.md`（≤100 行）、记忆卡注入、记忆分层（0020 提案） | 成员本人/Lead；记忆卡是提示非事实 | 高（每任务） | 有记忆卡规则；注入由宿主/团队流程 | 记忆算必读吗？“读记忆”不等于事实核实；记忆压缩后是否重读？垃圾记忆/白熊效应（0009）如何避免注入？ |
| **L3 协议/规范** | `AGENTS.md`（团队契约）、`docs/conventions/*`、Intent Contract（用户确认范围）、`arch/*.cvn.yaml`（架构契约）、设计规范 | 团队契约=人/Lead；conventions=各自 owner；Intent=用户确认；arch=架构 owner | 低–中（但变更影响大） | AGENTS 生效中；Intent 运行时未实现；arch 契约已用 | 读全文 vs 摘要 vs 只读相关条款？谁维护“条款→场景”映射？规范冲突时 pre-read 不裁决，读哪份？ |
| **L4 任务上下文** | 任务卡（title/acceptance/writeScopes/status/evidence）、workspace brief（≤4KB 运行时快照）、Intent ref、依赖任务 | 任务板/Lead；brief=runtime | 高（每任务） | 任务板+Brief 已实现；任务无 intent_ref/class 字段 | 任务卡已是 prompt 一部分，pre-read 是否重复？是否只补“必读源指针”？与 Intent Contract 的引用关系？ |
| **L5 Skill 包** | DSH 宿主 skill（宿主能力）、`team/skills/`（0013 提议、未实现）、skill 卡（如人话沟通 0019） | 宿主/团队 owner（规划） | 低–中 | 宿主 skill 可加载；Chorus 团队 skill 未实现 | pre-read 单位是否应为“skill 包”（触发+内容+验证+失败模式）？“像 skill”与真实 skill 的边界？是否只投递“active”skill？ |

**分层的横切问题（必须回答）**：
1. **范围**：五层全要，还是按场景选？MVP 最小集合是什么？
2. **权威**：每层谁维护、谁批准进 pre-read 清单？gate 不能成为内容 owner。
3. **预算**：Q1 已定 bytes；每层如何分配单源/总预算？超出时按 Q2 子问题处理（fail closed / 截断 / 摘要 / 人工放行——仍研讨中）。
4. **索引 vs 全文**：读索引后再按需读全文（两跳），还是直接投递全文（一跳、成本高）？与“多跳损耗”如何权衡（0018/0020 的上下文预算讨论可参考）。
5. **过期/失效**：各层版本/hash 如何绑定？内容变化触发重读（与 Q3 源变事件交叉）。
6. **诚实标注**：索引/记忆/摘要必须标“非事实/可能过期”，不得让 agent 把提示当结论。

### 2.6 task-168/171 输入：MVP 统一 Protocol（五层内的细化）

> 用户 task-171 拍板：**“规范和协议统称为协议”**，Norm 不再是独立名词；只保留必要子类型。完整定义/摘要/例子见 [`pre-read-protocols.md`](pre-read-protocols.md)。

| 类型 | 一句话 | 读的时机 | 与五层关系 |
|---|---|---|---|
| **Protocol（规范类）** | 原 Norm 收敛：“应该怎样”的描述性规则（AGENTS/conventions/设计规范） | 角色/任务开始、内容或摘要版本变更时 | L3 规范层（描述性） |
| **CP 通信协议** | 通信前：消息类型/寻址/顺序/ack/升级/格式（交互信封） | 每次通信前（首条/版本变） | L3 + L1 索引导读 |
| **EP 类型化事件协议** | 事件前：kind/schema/version/幂等/消费契约（事件载荷） | emit/consume/事件生产动作前 | L3 + L4 任务上下文 |
| **LP 生命周期协议** | 转换前：spawn/claim/start/complete/retire/handoff | 状态转换前 | L3 + L4（任务状态机） |

> **内容形态（task-171）**：L3 默认投递 **protocol_hash + 关键条款摘要（summary_version 版本化、owner 审批）**，不再要求全文；摘要缺失/未审批/stale → fail closed。详见 protocols §4.8。

**团队行为组合（task-168）**：多个 agent 可组不同通信/事件网络，覆盖模式有：贯穿全程、部分阶段、有时序、条件出现、事件驱动、节律、onboarding；每个触发点有不同必读集（`Reading Set`），声明/校验规则与 P2/P4–P8 待拍板见 protocols §3/§6。研讨需回答：网络如何声明、谁声明、两个网络重叠时必读取并集还是优先级、协议版本失效如何处理。

### 2.7 分层结论的另一条维度：按“触发”而非只按“内容”

Q2 目前按内容分层；task-168 提示还要按**触发类型**组织：同一 L3 协议在“通信前/事件前/转换前”读不同条款、不同预算；因此研讨建议同时产出“内容层 × 触发类型”二维表（pending，见 protocols 文档 §2）。

### 2.8 task-171 已定/建议（供研讨确认细节）

| 议题 | 状态 | 结论/素材 | 详见 |
|---|---|---|---|
| 规范层摘要 | **已拍板（用户）** | 方案2：protocol_hash + 关键条款摘要；摘要版本化/owner 审批；缺失/stale fail closed；默认不投全文 | protocols §4.8、schema |
| 术语 | **已拍板（用户）** | 统称 Protocol；Norm 收敛；保留 CP/EP/LP | glossary v1.1 |
| skill vs 经验 | **[已拍板 2026-11-21，task-172]** | **MVP 不拆层**：不新增独立 skill/经验层；必须遵守的流程知识写 Protocol（规范类）走 hash+摘要；经验只留 L2 提示、不进 Reading Set、不能替代协议；skill 保持宿主/团队外部能力，P1 有证据再拆 | protocols §4.9 |
| 上下文边界 | **product-architect 定义（实现约束）** | 只可改 sources/limits/config/re-enable；关闭走 Disable Request；不能改已注入上下文/证据/摘要；版本+hash+事件；不得静默篡改 | protocols §4.10、gate §8.1 |
| 例子判定 | **product-architect 定义** | 任务消息前 = CP +（若承载/触发类型化事件）EP；唤醒启动 run 才进 LP/start；压缩≠启动但触发重读 | protocols §4.11、gate §5.1 |

## 3. 触发事件清单（Q3 素材）

> 现有 gate 的 `claim / run_start / complete` 是**机械门点**；Q3 要讨论的是**哪些事件应触发/刷新必读**，以及频率与去重。下表均为待议。

| # | 事件 | 定义/例子 | 当前机制/事实 | 可能触发？ | 主要风险/待议 |
|---|---|---|---|---|---|
| E1 | **用户触发** | 用户新命令/消息 → Command/Run | `POST /api/runtime/messages` → 队列 → 快 leader/worker（S3-3c） | 高概率 | 每次用户消息都读会重复注入；按“新任务/新 session”去重？ |
| E2 | **Agent 间通信** | Lead→成员消息、角色间委派、peer 消息、任务交接 | DSH 宿主消息；Chorus 6 角色未迁入（D28） | 待议 | 高频消息导致注入抖动/成本爆炸；哪些消息算“开始干活”（委派任务 vs 通知）？ |
| E3 | **节律唤醒** | 定时/周期任务、Lead 轮询、任务团队节拍 | 当前无统一调度器；supervisor 只拉起 daemon | 待议 | 任务/源未变时重复读无收益；如何判定“有新信息”？ |
| E4 | **记忆压缩后** | 上下文压缩/摘要后继续 | DSH 上下文压缩；`context-recovery` 要求先重查任务板/审计（不靠记忆） | 高关注 | 压缩可能丢掉已投递内容 → 应重投（原文/摘要/指针？）；与“回源”纪律配合；重复注入成本 |
| E5 | **源/config 变更** | 必读文件 hash 变、Intent revision 变、AGENTS 变、gate config revision 变 | gate 设计已支持“证据 stale/重投”；当前无文件监听 | 高关注 | 监听 vs gate 时算 hash？变更范围（逐文件 vs 整层）？变更后必须重读还是只标记？ |
| E6 | 其他候选 | 任务 claim/run_start/complete（现有门点）、失败重试、session resume fallback、模型/角色/工作区切换、评审/验收前 | 部分已实现；部分规划 | 待议 | 哪些只是机械门点、哪些是“刷新”事件？会不会重复计数？ |

**事件→门点/去重问题（必须回答）**：每个触发事件对应哪个门点（claim/run_start/complete/新 `on_event`）？去重键用 task/session/source-hash/config-revision 中的哪些？同一 task 连续事件是否只投递一次？重复投递的上下文成本 vs 新鲜度收益？

**task-168 协议触发映射（新素材）**：通信前/事件前/转换前分别读 CP/EP/LP；完整矩阵（通信/事件/生命周期 × 触发 × 门点 × 强制 × 失败可见）见 [`pre-read-protocols.md`](pre-read-protocols.md) §2。研讨需确认：每个 E1–E6 事件对应哪些协议类型、哪个门点、是否新增 `on_event` 门点。

## 4. 与既有概念的边界（研讨需确认无异议）

| 相邻概念 | 边界（不可谈判的规则） | 仍待议 |
|---|---|---|
| **Intent Contract** | pre-read 的 `intent` 源绑定“当前 confirmed revision”的 id/version/hash；**读过 ≠ 确认**，不替代 Gate 2（用户 confirm）/Gate 5（L6）；契约语义变更 → evidence stale | 是否把 Intent 摘要列入 L4？契约未 confirmed 时读草稿还是 fail closed？ |
| **Task** | gate 只阻断 claim/start/complete，不新增任务状态；任务完成仍要任务 evidence（L3）；gate 证据 ≠ 任务证据 | 任务卡内容已在 prompt，是否还进 pre-read？任务 class 缺失时如何分层？ |
| **Memory（记忆卡/记忆库）** | 记忆卡是**提示非事实**（≤100 行）；投递记忆 ≠ 事实核实；不得把记忆注入当“必读事实层” | 记忆是否算 L2 必读？压缩后重读原文/摘要？垃圾记忆/白熊效应如何处理？ |
| **AGENTS.md** | 团队契约，归人/Lead；gate 不修改；DSH 过渡期开发团队**不受**本 gate 强制 | 规范层读全文/摘要/相关条款？谁维护映射？ |
| **DSH 过渡期** | 不在本能力范围；不得把宿主 prompt/成员协议写成“已启用 gate” | 迁移到 Chorus 任务团队后的接入顺序 |

## 5. 实验问题草案（供 Lead/用户决定是否做）

> 前提：先预注册到 `docs/experiments/experiment-log.md`；指标口径按 `.chorus/metrics.yaml` 流程（metrics owner/Lead）；M2 当前只采集、无 stable 基线；**实验指标不得直接当门禁**（AGENTS §7）；实验不得静默降级必读。

### 5.1 内容分层实验（Q2）

- **问题**：读更多层是否提升任务结果，还是只增加上下文成本？
- **候选臂**：
  - C0 对照：gate 关闭（当前行为基线）
  - C1：仅 L1 索引导读
  - C2：L1 + L2 agent 记忆（指针/摘要）
  - C3：L1 + L3 协议/规范摘要（或相关条款）
  - C4：L1 + L3 + L4 任务上下文/Intent 摘要
  - C5：完整分层（L1–L4 + L5 skill 包）/ skill 化包
- **指标（草案）**：
  - 操作：注入 bytes、重复字节率、gate 阻断率、stale/失效次数、完成耗时。
  - 结果：任务验收通过率、返工/重开率、澄清轮次、遗漏/返工事件、人评“读到的内容是否用上”。
  - 成本：上下文占比、模型调用/延迟（tokens 若 P1 只作参考）。
- **混淆/风险**：任务难度不同、agent/模型不同、学习效应；需按 task class 分层、固定模板、盲评结果；样本小先定性。
- **判定**：是否出现“多读一层→显著降返工/澄清”且成本可接受；否则保留最小层。

### 5.2 触发时机实验（Q3）

- **问题**：触发越频繁是否越新鲜，还是只增加重复与延迟？
- **候选臂**：
  - T0：每 task 一次（claim/run_start/complete；现有机械门点）
  - T1：每 run / 每次 session turn
  - T2：事件驱动（用户/Agent 间/节律/压缩/源变）
  - T3：混合（T0 + 压缩后/源变重投 + 可选节律）
- **指标（草案）**：重复注入 bytes、过期内容使用次数（stale incident）、任务结果指标、延迟、上下文成本、压缩后遗漏事件。
- **设计**：可按 task class 分层随机/轮换；实验单位=task；记录每个任务的触发事件与 evidence，事后对照。

### 5.3 实验纪律（必须）

1. 先预注册：假设/臂/指标/样本/停止条件；
2. 不牺牲安全：不得为了实验关闭 fail closed/审计；不得静默跳过；
3. 不拿实验指标当门禁（AGENTS §7.4：只有 stable 才可门禁，当前无基线）；
4. 数据源：`.chorus/metrics/events.jsonl`、evidence journal、任务板、评审/L6；口径变更需 metrics_version +1；
5. 结论写回 `docs/experiments/experiment-log.md`，并更新 options/gate 文档；未证明写“未证明”。

### 5.4 协议/网络实验候选（task-168，可选）

- **问题**：按协议类型（CP/EP/LP）强制读是否改变通信/事件合规与任务结果？网络覆盖模式（贯穿/部分/条件）是否影响成本与漏读？
- **候选臂**：G0 无协议必读；G1 只 CP；G2 CP+EP；G3 CP+EP+LP（全协议）；G4 按网络条件（只对参与网络/条件触发读）。
- **指标（草案）**：协议违规/拒绝次数、消息/事件格式错误、重放失败、网络参与阻断率、任务结果/返工、注入 bytes、延迟。
- **注意**：**P3 已拍板（默认必读、审核式关闭）**；G0“无协议必读”在 MVP 生产不可用，只能作为理论对照且需用户/Lead 批准；无法拦截的消息/事件边界不得伪造成实验成功。

## 6. 一页议程（Lead 主持用，建议 60–70 分钟）

| 时间 | 事项 | 产出 | 备注 |
|---|---|---|---|
| 0–5 | 目标/边界/不预设答案声明 | 对齐“读什么/何时读”两问；确认不替用户定 | Lead 主持；本文为素材 |
| 5–20 | **Q2 内容分层 + task-168 类型**：五层哪些进、Norm/CP/EP/LP 哪些进、MVP 集合、权威/预算、索引 vs 全文、规范层 | 分层/类型清单 + owner/预算 + 待实验项 | 可用 §2 表与 §2.6 过 |
| 20–35 | **Q3 触发事件 + 协议矩阵**：E1–E6、通信/事件/生命周期门点、事件→门点、去重、压缩后重读 | 触发/协议映射 + 去重规则 | §3 + protocols §2 |
| 35–50 | **组合模型与实验化**：网络覆盖/条件、协议版本失效、实验臂/指标/样本/判定 | 网络声明方向 + 实验臂与预注册 owner，或“先拍板不做实验” | §5；protocols §3；需 metrics owner |
| 50–60 | **待拍板收敛（P2/P4–P8）**：注册表、网络归属、频率预算、版本/证据；task-171 摘要/skill/上下文/例子确认细节 | 各待拍板项的结论或明确“后续/实验决定” | protocols §6/options §2.1/§2.2 |
| 60–70 | 决策/owner/下一步（buffer） | 写入 options/chronicle/D-xxx；实现切片与 owner | Lead 收敛；超时可砍 buffer |

**会前材料**：本简报 + `pre-read-options.md`（状态/待拍板）+ `pre-read-gate.md`（现有门点）+ `pre-read-protocols.md`（协议类型/矩阵/组合）。
**会后输出模板**：结论（Q2/Q3 与 P2/P4–P8 中已决项）/ 分层与触发/协议清单 / 网络声明方向 / 实验臂与指标 / owner / 待办任务 / 未决项。

## 7. 关键分歧（Top 14，供 Lead 直接抓）

1. **“必读=投递” vs “必读=理解/能力”**：gate 只能证明投递；若用户期待“真正学会”，会与“读≠理解”边界冲突。→ 先明确 gate 的承诺边界。
2. **索引/导读 vs 摘要 vs 全文**：**task-171 已拍板方案2**：默认 hash+关键条款摘要（版本化），不再要求全文；剩余分歧是摘要粒度/谁审/何时回退全文（P1）。
3. **记忆层是否算必读**：记忆卡是提示非事实；把记忆纳入必读可能放大“把记忆当事实”的风险；排除又可能丢关键上下文。→ 决定 L2 的定位（指针/摘要/只读不 gate）；task-171 建议经验不进 Reading Set。
4. **触发频率与成本**：每事件都读最鲜但重复注入；每 task 一次最省但可能过期。→ Q3 实验臂需要指标与判定。
5. **Agent 间通信是否算“干活”**：高频消息若触发必读，会造成抖动/成本；若不算，可能漏掉委派前必读。→ 需事件分类（任务委派 vs 通知）；task-171 判定：CP+可能 EP。
6. **记忆压缩后强制重读**：压缩可能丢内容，重读可恢复但成本/重复；不重读则违反“必读”。→ 压缩≠启动但触发重读（task-171）。
7. **规范层读哪一段**：已转为“摘要选哪些关键条款”（protocols §4.8）；摘要粒度与维护成本仍需确认。
8. **实验可行性**：任务成功/理解很难测；代理指标易 gaming；样本小。→ 先定性 + 小样本，实验只作参考，不当门禁（已有纪律）。
9. **Norm vs Protocol 是否分类型**：**已拍板（P1 修正）**：MVP 统一 Protocol（规范类+CP/EP/LP），Norm 收敛；剩余分歧是协议注册表/权威归属（P2）与触发条件表达力（P5）。
10. **网络/参与方归属**：多个 agent 通信/事件网络由谁声明（team-architect 组织模型 vs agent 自设 vs 混合）？重叠网络的必读是并集还是优先级？→ P4。
11. **MVP 强制必读 vs Q4 自关**：**已拍板（P3）**：默认必读；关闭只能发 Disable Request（复用 Runtime Decision Request / Decisions 屏），pending 仍强制，用户 approve 才关闭，reject 保持；剩余分歧是“审批 stale/局部关闭/re-enable 权限”等细节（见 disable-request §5）。
12. **强制边界可行性**：当前无多 agent 消息/事件总线；MVP 只能在运行时可控边界强制。通信前/事件前门点是先设计等实现，还是先做可控切片？→ 与 D28/消息总线排期联动。
13. **skill 层 vs 经验层**：**已拍板（task-172）**：MVP 不拆层——不新增独立 skill/经验层；流程知识写 Protocol（规范类）走 hash+摘要；经验只留 L2 提示、不进 Reading Set、不能替代协议；skill 保持宿主/团队外部能力，P1 有证据再拆。剩余待拍板为 P2/P4–P8 与摘要/Disable Request 细节。
14. **上下文可否手动篡改**：**task-171 定义**：只能改输入（sources/limits/config/re-enable）；不能改已注入上下文/证据/摘要；关闭走 Disable Request；版本+hash+事件，不得静默篡改；P0 本地信任限制如实标注。

## 8. 本文不做什么 / 会后需落地的产物

- 不替用户定 Q2/Q3/P2/P4–P8，不写“推荐默认”进实现（P1/P3/task-171 已定按 options/术语表/Disable Request/摘要策略执行）。
- 不修改 `pre-read-gate.md` 的门点被讨论替代——现有 claim/run_start/complete 仍是机械门点；Q3 只决定“哪些事件触发/刷新”；CP/EP/LP 门点按 P1 修正类型但触发细则仍待 P5/研讨。
- 不启动实验（需预注册与 owner）。
- 会后应产出：Q2/Q3 结论或实验决定；P2/P4–P8 中可决项；`pre-read-options.md` 状态更新；实验预注册（若做）；实现任务（A1–A6 + 协议/网络/Disable Request 切片）与 owner；`docs/chronicle` 用户原话由 todo-curator 记录。

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-21 | v0 | 首版（task-165）：研讨目标/必答问题、五层内容分层、E1–E6 触发事件清单、Intent/Task/Memory/AGENTS/DSH 边界、Q2/Q3 实验草案、60 分钟议程、Top 8 关键分歧、会后产物 | product-architect |
| 2026-11-21 | v0.1 | task-168：新增 §2.6 规范/协议类型（Norm/CP/EP/LP）、§2.7 触发维度、§3 协议触发映射、§5.4 协议/网络实验候选、议程 60→70 分钟与 P1–P8 收敛、关键分歧扩到 Top 12、会后产物补充协议/网络切片 | product-architect |
| 2026-11-21 | v0.2 | task-170：P1/P3 标已拍板；§5.4 G0 臂限制；§7 分歧 9/11 改为已决+剩余细节；§8 输出更新；状态/链接同步 | product-architect |
| 2026-11-21 | v0.3 | task-171：MVP 统一 Protocol（Norm 收敛）；§2.6 重写；新增 §2.8 摘要/skill/上下文/例子；§7 分歧 2/9/14 与新增 13；议程/状态/输出同步 | product-architect |
| 2026-11-21 | v0.4 | task-172：skill/经验“不拆层”标已拍板（§2.8/§7-13）；状态/changelog 同步 | product-architect |
