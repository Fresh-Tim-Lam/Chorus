# Pre-Read Gate 决策记录、研讨与待拍板

> **用途**：记录 Pre-Read Gate 的**已拍板决定**（Q1/Q4/P1/P3/task-171）、**研讨中**问题（Q2 内容设计、Q3 触发时机），以及 task-168/171 引出的协议类型、摘要策略、skill/经验、上下文边界、触发矩阵与待拍板项；同时保留待确认项与内部默认。本文是**议题素材**，不是替用户拍板；Q2/Q3 由 Lead 直接主持研讨、用户拍板。
> **目标读者**：用户、Lead（研讨主持/门禁）、dev-implementer（实现前确认）、design-lead（P1 UI）、dev-reviewer、team-architect（网络/组织语义）、研讨参与者。
> **关联文档**：[`README.md`](README.md)、[`pre-read-gate.md`](pre-read-gate.md)、[`pre-read-schema.md`](pre-read-schema.md)、[`pre-read-protocols.md`](pre-read-protocols.md)（Protocol/摘要/skill/上下文/例子 + 用户原话）、[`pre-read-glossary.md`](pre-read-glossary.md)（MVP 最小术语）、[`pre-read-disable-request.md`](pre-read-disable-request.md)（Q4 修正语义 + Decision 映射）、[`pre-read-seminar-brief.md`](pre-read-seminar-brief.md)（研讨素材）。
> **状态**：v0.7（2026-11-21，product-architect，task-164/165/168/170/171/172/173/174）；**Q1/Q4（修正）已拍板**；**P1 修正/P3 已拍板**；**task-171 已定（摘要方案2、术语统一、上下文边界）；task-172 已拍板：MVP 不拆 skill/经验层；task-173 已定：多维协议/启动事件/唤醒压缩；task-174：全部待定项已转 Decision 数据包（22 条）**；**Q2/Q3 研讨中**；**P2/P4–P8 待拍板**；Q5–Q8 待确认；详见 §2.3/§2.4 与拍板数据包。

## 0. 使用方式

- `[已拍板]`：用户已决定（2026-11-21，task-165），实现必须遵守；不得在研讨中重开为“待定”。
- `[研讨中]`：用户未定，**本文不设推荐、不预设答案**；由 Lead 直接主持研讨，用户拍板。本文只给问题边界、候选与素材；研讨素材见 [`pre-read-seminar-brief.md`](pre-read-seminar-brief.md)。
- `[待确认]`：尚未进入本次研讨；用户可随时确认或否决（本文保留推荐，仅作参考）。
- `[内部默认]`：仅对非研讨项生效；凡涉及 Q2/Q3 的默认**暂缓**，实现任务不得把讨论中的候选当已定规则。
- 拍板后：更新本文件 + 对应语义/schema；Lead 在 `todo/decisions.md` 登记 D-xxx；用户原话进 chronicle；实现以更新后规范验收。

## 1. 已拍板（Q1 / Q4 修正，2026-11-21；P1/P3 见 §2.1）

### Q1 [已拍板] 内容长度单位：bytes 权威，tokens 仅 P1 辅助

- **拍板结论**：**bytes（UTF-8 字节）为权威长度单位**，用于硬上限与证据；**tokens 仅 P1 辅助估算，不参与硬门/不阻断门点**。
- **落地**：
  - config `limits.unit` MVP 只允许 `bytes`；`tokens` 返回 `unsupported-unit`（P1 升 v2 才接受）。
  - 证据记录 `bytes` / `injected_bytes`；若 P1 显示 token 估算，标 `approx`、注明估算方式，**不得**作为 gate pass/fail 依据。
  - 默认两级上限（单源 32KB / 总 64KB，可调 1KB–256KB）属内部默认，见 §4 D1。
- **保留选项（供审计）**：A bytes 权威；B tokens 权威；C 两者取严格。用户选 A。
- **影响**：可复算、跨模型稳定、与 `workspace-brief`（4096 bytes）先例一致；P1 tokens 只做提示需注意“不是同一把尺”。

### Q4 [已拍板 修正] agent 不能直接自关，只能发 Disable Request（审核式关闭）

- **修正结论（2026-11-21，task-170，取代此前“允许自关+审计”）**：
  - `enabled=true` 为默认；agent 可自设 **sources/limits**，**不能直接 `enabled=false`**（配置写入拒绝 `disable-request-required`）。
  - agent 只能发 **Disable Request**：复用现有 **Runtime Decision Request / Decisions 屏（`/api/decisions`）**，**不新建 board**。
  - **pending 期间 gate 仍强制**；**用户 approve 后才关闭**；**reject / request_changes 保持开启**；agent 可 cancel/到期（均保持开启）。
  - 全程审计：Decision journal + pre-read config journal（materialize/re-enable）+ metrics 事件；P1 人类 **lock/强制**（approved disable 在 lock 下不生效）。
  - agent 可自行 **re-enable**（安全方向，无需审批，写审计）；MVP 仅整 gate 关闭，不支持按 source/network 局部关闭。
- **映射（详见 [`pre-read-disable-request.md`](pre-read-disable-request.md)）**：Decision `kind='approve'`；`idempotencyKey=pre-read-disable:<agent>:<config_revision>:<fingerprint>`；`requestedBy.member=agent_id`；`blocking=false`；risk high/reversible；不设 `defaultAction`；审批仅 user（现有 403 user-only）；`approve`→materialize `enabled=false`，`reject`/`request_changes`→保持开启。
- **保留选项（供审计）**：A 允许直接自关；B 不允许自关；C 审核式自关（发 Disable Request，用户审批）。**用户选 C**（本修正）。
- **影响/边界**：pending 不降低强制；关闭后 gate skipped 并审计；Disable Request 不是 Intent confirm；不改变任务状态；P0 无认证限制仍在（approve 仅 user 是协议约束）。P1 lock/强制另立。
- **可逆性**：决策与配置 journal 均可重放；P1 lock 可收紧。

## 2. 研讨中（2 项，不预设答案）

> 执行说明：Q2/Q3 由 **Lead 直接做头**（主持研讨、收敛议题），用户拍板；product-architect 提供素材与边界，不替用户定。以下只写问题边界与必须回答的问题，**不推荐选项、不设默认**；候选清单与实验草案见 [`pre-read-seminar-brief.md`](pre-read-seminar-brief.md)。

### Q2 [研讨中] 必读内容本身如何设计：分层、场景、规范层、skill 化

- **用户提出的问题域（原话要点，不代替原话）**：必读内容本身怎么设计？不同场景读不同内容；可多层次（**索引导读 + agent 记忆库**），像 skill；**协议/规范这类规范层**怎么办。
- **问题边界（需研讨回答，不预设答案）**：
  1. **分层**：索引/导读、agent 记忆、协议/规范、任务上下文、skill 包（或 skill 化内容包）各自是否应进 pre-read？哪层进 MVP/P1？层与层是“都要”还是“按场景选”？
  2. **场景化**：不同 task class / work kind / 角色/风险级别是否读不同层？由谁声明（agent 自设 / 任务模板 / 团队策略 / 人类）？
  3. **权威与信任**：每层的事实源/owner 是谁？索引与记忆是“指针/提示”而非事实，如何避免把“读过记忆”当“已核实”？
  4. **体积与预算**：每层预算如何分配（单源/总 bytes）？索引 vs 全文、摘要 vs 原文如何取舍？——原 Q2 的“超限策略”（fail closed / 截断 / 摘要 / 人工放行）**是内容设计的子问题**，一并研讨，不预设。
  5. **skill 化**：pre-read 是否应是“skill 包”（触发条件 + 内容/步骤 + 验证 + 失败模式）而非仅文件列表？“skill 包”与 Chorus 团队 skill（0013 提议、未实现）和 DSH 宿主 skill 的边界是什么？
  6. **规范层**：AGENTS（团队契约）、docs/conventions、Intent Contract（用户确认范围）、arch 契约等规范层，是“必读全文”“必读摘要+指针”还是“只读与本次任务相关条款”？由谁维护“读哪段”的映射？
- **本文不提供结论**；研讨产出应为：分层清单（MVP/P1）+ 每层 owner/权威/预算/场景规则 + 超限策略 + 与 skill/规范层的接口。
- **与已拍板项的关系**：Q1（bytes 单位）已定，但不决定“读多少/读哪层”；Q4（自关）已定，但不决定“内容是什么”。

### Q3 [研讨中] 触发时机与触发事件：是否任何触发事件之前都要读

- **用户提出的问题域（原话要点）**：触发时机——**任何触发事件之前都要读吗**？例如用户触发 Agent、Agent 间通信、节律唤醒、记忆压缩后等；**可能作为实验参数臂对比**。
- **问题边界（需研讨回答，不预设答案）**：
  1. **“干活开始”的定义**：哪些事件算“开始干活”（新任务 claim、run/session turn、收到委派/消息、定时唤醒、压缩后继续、源/config 变化后继续）？哪些只是“通知/协调”不算？
  2. **事件→门点映射**：每个触发事件对应哪个门点（claim/run_start/complete）？还是需要新的门点（如 `on_event`）？
  3. **重复与去重**：同一任务多次事件（连续消息、多次唤醒）是否重复投递？按 task/session/hash 去重？重复投递的上下文成本与收益如何权衡？
  4. **记忆压缩后**：上下文压缩可能丢掉已投递的必读内容——压缩后是否必须重投？重投原文 vs 摘要 vs 指针？与“不靠记忆、回源”的纪律如何配合？
  5. **Agent 间通信**：同伴消息/委派是否触发必读？高频消息会不会造成注入抖动/成本爆炸？哪些消息类型应强制？
  6. **节律唤醒**：定时/周期唤醒时，若任务/源未变，是否重复读？“新鲜度”与“成本”的取舍。
  7. **源/config 变化**：文件/契约/AGENTS/config 变化如何被感知（gate 时算 hash vs 监听）？变化后必须重读还是只标 stale？
  8. **实验化**：Q3 可作为实验参数臂（每 task / 每 run / 按事件 / 混合），研讨需给出候选臂与判定指标（见 seminar brief §6）。
- **本文不提供结论**；研讨产出应为：触发事件清单与分类 + 事件→门点映射 + 去重/失效规则 + 实验臂与判定标准（或明确“暂按某保守默认，待实验”）。
- **与已拍板项的关系**：Q1/Q4 不回答触发频率；现有 `pre-read-gate.md` 的 claim/run_start/complete 是**机械门点**，不等于“触发策略”（哪些事件要触发、多久一次）。

## 2.1 task-168 新设计输入：规范/协议类型、触发矩阵、团队行为组合（待拍板）

> 用户 task-168 原话逐字保留在 [`pre-read-protocols.md`](pre-read-protocols.md) §0（不改写成确定规则）。P1（task-171 修正）/P3 已拍板；P2/P4–P8 仍待拍板。与 Q2/Q3 的关系：P2/P4/P5 影响“读什么（Q2）”，P6/P7/P8 影响“何时读/是否强制（Q3）”，可并入研讨议程。

| # | 状态 | 问题/结论 | 选项素材（审计用） | 影响 |
|---|---|---|---|---|
| P1 | **[已拍板 2026-11-21；task-171 修正]** | **MVP 统一 Protocol（协议）上位词**：规范类（原 Norm 收敛）+ CP/EP/LP 子类型；**不再把 Norm 当独立名词/字段** | A 四类（旧）；B 统一 Protocol（用户 task-171 选） | 术语/schema/门点按“Protocol + 规范类/CP/EP/LP”固定；见 [`pre-read-glossary.md`](pre-read-glossary.md) |
| P2 | 待拍板 | 协议权威与注册表：谁拥有/登记协议元数据？ | A `team/protocols.json`（Lead）登记、文档为 authority；B 文档 front-matter 自声明；C 暂不注册表、config 内联 | MVP 引用方式与漂移风险 |
| P3 | **[已拍板 2026-11-21]** | **默认必读；可自关但必须走审核事件**：复用 Runtime Decision Request / Decisions 屏（`/api/decisions`），**不新建 board**；pending 仍强制；用户 approve 才关闭；reject 保持；审计；P1 lock/强制 | A 参与即强制；B 禁止自关；C 审核式自关（用户选） | Q4 修正为 Disable Request；详见 [`pre-read-disable-request.md`](pre-read-disable-request.md) |
| P4 | 待拍板 | 网络/参与方声明归属 | A team-architect 定义网络拓扑、product-architect 定 schema；B agent 自设网络；C 混合 | 组织语义 vs 个人配置边界 |
| P5 | 待拍板 | 触发条件表达力（MVP 子集） | A event+direction+phase+role+network；B +task class/risk；C 任意谓词 | 配置复杂度/可校验性 |
| P6 | 待拍板 | 频率↔预算映射与覆盖权 | A 表驱动 profile + 上限；B 公式；C 只由 agent 自设 | 与 Q1/Q3 联动；用户体验 |
| P7 | 待拍板 | 协议版本失效规则 | A major 不兼容阻断；B 任意版本变化强制重读；C 仅记录 | 稳定性 vs 新鲜度 |
| P8 | 待拍板 | 协议触发证据粒度 | A 每触发一条 evidence；B 按 session 聚合；C 采样 | 审计完整性 vs 存储/噪声 |

> P1（修正）/P3 已拍板，实现必须遵守；P2/P4–P8 仍待 Lead/用户决定，本文只给素材，不写成已定。Q4 已按 P3 修正（见 §1 Q4）。

## 2.2 task-171 已定/建议（摘要、skill/经验、上下文、例子）

| # | 状态 | 结论 | 说明 |
|---|---|---|---|
| T1 | **已拍板（用户）** | 规范/协议层采用**方案 2**：`protocol_hash` + **关键条款摘要**，摘要必须版本化（summary_version/hash/status/审批） | 不再要求全文注入；摘要由 Protocol owner 审批；缺失/未审批/stale → fail closed；见 protocols §4.8/schema |
| T2 | **已拍板（用户）** | MVP 术语统一：规范和协议统称 **Protocol**；Norm 不再是独立名词；保留 CP/EP/LP 子类型 | 见 glossary v1.1 |
| T3 | **[已拍板 2026-11-21，task-172]** | **MVP 不拆 skill/经验层**（用户确认）：不新增独立 skill/经验层；必须遵守的流程知识写 Protocol（规范类）走 hash+摘要；经验只留 L2 提示、不进 Reading Set、不能替代协议；skill 保持宿主/团队外部能力，P1 有证据再拆 | 见 protocols §4.9 |
| T4 | **product-architect 定义**（实现约束） | 上下文只可改输入（sources/limits/config/re-enable）；关闭走 Disable Request；不能改已注入上下文/Read Evidence/摘要；版本+hash+事件；不得静默篡改；P0 本地信任限制如实标注 | 见 protocols §4.10 / gate §8.1 |
| T5 | **product-architect 定义**（判定规则） | 任务消息前 = CP +（若承载/触发类型化事件）EP，不是二选一；唤醒启动新 run 才进 LP/start；记忆压缩是上下文生命周期事件≠启动但触发重读 | 见 protocols §4.11 / gate §5.1 |

### 2.3 仍待拍板/待定清单（task-172 汇总）

| 类别 | 项目 |
|---|---|
| **P2/P4–P8** | P2 协议权威/注册表；P4 网络/参与方归属；P5 触发条件表达力；P6 频率↔预算；P7 协议版本失效；P8 证据粒度 |
| **Q2/Q3** | Q2 内容分层/摘要粒度/场景；Q3 触发事件与时机（含唤醒/压缩/通信）——研讨中 |
| **Q5–Q8** | Q5 未配置 agent 默认；Q6 投递模式；Q7 源类型；Q8 agent 自设机制 |
| **摘要细节** | 关键条款选取粒度/维护者；摘要审批 UI/流程（P1）；何条件下允许回退全文；摘要存储路径/保留 |
| **Disable Request 细节** | 审批时 config revision 变化的 stale 处理；re-enable 权限（是否 P1 限人类）；局部关闭（按 source/network）是否做；Decision 是否加 category 字段；4 个 metrics kind 登记 |

### 2.4 task-173 已定：多维协议、启动事件、唤醒/压缩

> 用户对“发消息/启动事件/定时唤醒/上下文压缩”的语义补充已并入；**分类是多维而非互斥桶**，详细矩阵见 [`pre-read-protocols.md`](pre-read-protocols.md) §4.11、[`pre-read-gate.md`](pre-read-gate.md) §5.1。

| # | 状态 | 结论 | 说明 |
|---|---|---|---|
| T6 | **已定（task-173）** | 动作可同时是 CP/EP/LP，Reading Set 取**并集**，不二选一；证据保留维度标签 | D1 消息交换→CP；D2 类型化事件→EP；D3 新 run/session/工作回合→LP/start |
| T7 | **已定** | 发任务消息通常 **CP +（若载荷是类型化事件）EP**；纯文本仅 CP；只发事件仅 EP；“发消息协议”=CP，事件协议按需 | 不是“发消息就一定 EP”；只有 typed event 契约/载荷才加 EP |
| T8 | **已定** | **Start Event** = 创建/进入新 run/session/工作回合的生命周期转换；**不是“读规范事件”**；读是 gate 结果；complete/retire/handoff 不是 start | 定义见 glossary v1.3 |
| T9 | **已定** | 定时唤醒：只唤醒/检查/通知（不启动工作回合）→ **不读 start 协议**；开启新工作回合 → 必须走 LP/start + Reading Set；不能一刀切 | 纯唤醒不产生 start，但若发消息/事件仍按 CP/EP |
| T10 | **已定** | 上下文压缩：**不是启动事件**；下一次工作动作前必须重读/刷新 Reading Set（reason=`memory_compaction`），旧 evidence `stale`；不得跳过 | 压缩是上下文生命周期事件，不等于新 start |

> **拍板数据包（task-174）**：以上 P2/P4–P8、Q2/Q3、Q5–Q8、摘要 S1–S5、Disable 细节 D1–D5 已逐条转为 Runtime Decision Request payload，见 [`pre-read-decision-pack.md`](pre-read-decision-pack.md) / [`.json`](pre-read-decision-pack.json)；摘要工件流程见 [`pre-read-summary-lifecycle.md`](pre-read-summary-lifecycle.md)。



## 3. 待确认（Q5–Q8，未进入本次研讨）

> 以下仍待用户确认/否决；本文保留推荐仅作参考。若研讨涉及，可并入或另议。

| # | 问题 | 选项（简） | 参考推荐 |
|---|---|---|---|
| Q5 | 默认开关：无配置时 gate 开/关 | A 默认关；B 默认开；C 默认开但空源 no-op | A（避免无预期阻断） |
| Q6 | 投递模式：运行时投递 vs agent 自报 | A runtime_injection 权威；B agent_tool_read；C 并存 | A（证据可证；自报 P1 弱证据） |
| Q7 | MVP 源类型 | A file+intent；B +memory/spec；C +URL；D 只 file | A（其他缺基础设施；URL 不建议） |
| Q8 | agent 自设机制 | A 启动/注册 payload；B agent 工具/API；C 直接写文件；D 开发 CLI | A+D（MVP）；B P1；C 不推荐 |

## 4. 内部默认（非研讨项；用户可否决）

| # | 默认 | 状态/理由 |
|---|---|---|
| D1 | `unit=bytes`；默认单源 32KB / 总 64KB，可调 1KB–256KB | **Q1 已拍板 bytes**；具体数值仍可调 |
| D2 | 超限默认 `fail_closed`，可显式 `truncate`（标记+证据） | **暂缓**：属 Q2 研讨，不生效、不作为实现默认 |
| D3 | 触发默认 claim/run_start/complete + 同 task 一次 + 源变失效 | **暂缓**：属 Q3 研讨，不生效、不作为实现默认 |
| D4 | 证据由运行时写；`agent_tool_read` P1 且标 `self_reported` | 防伪造（Q6 待确认） |
| D5 | 配置/证据 append-only journal + 锁内重读；坏行 fail closed | 沿用任务板教训 |
| D6 | 默认源类型 `file`/`intent`；URL 不做；memory P1 标提示 | Q7 待确认；material |
| D7 | 未配置 agent 的 gate 行为待 Q5 确认；**不得默认“可关”**；已有配置默认 `enabled=true`（P3） | 可审计“为什么没 gate”；P3 默认必读 |
| D8 | 任务元数据缺失按“适用”处理 | 不因缺字段静默跳过 |
| D9 | 配置变更使未完成任务 evidence stale，需重投 | 安全默认；与 Q3 边界有交叉 |
| D10 | 人类 UI 的强制/放行/锁定 P1；MVP 无 override；**MVP 关闭只能走 Disable Request + 用户 approve** | **Q4 已修正（P3）**：disabled 不能直接写；lock/enforce P1 |
| D11 | `config_changed` 审计字段：old/new enabled、revision、actor、at；approve materialize 记录 `disable_decision_id` | Q4/P3 落地；不写正文 |
| D12 | 术语只允许 [`pre-read-glossary.md`](pre-read-glossary.md) 的 6 个 MVP 名称；禁用同义词不得进字段/事件/UI 规范 | task-170 已拍板 |

## 5. 落地与研讨衔接

1. Q1/Q4（修正）/P1/P3 已按 §1/§2.1 落地到 [`pre-read-gate.md`](pre-read-gate.md)、[`pre-read-schema.md`](pre-read-schema.md)、[`pre-read-disable-request.md`](pre-read-disable-request.md)、[`pre-read-glossary.md`](pre-read-glossary.md)。
2. Q2/Q3 由 Lead 主持研讨：目标/议程/关键分歧见 [`pre-read-seminar-brief.md`](pre-read-seminar-brief.md)；达成结论后更新本文件为 `[已拍板]`，并同步语义/schema。
3. P2/P4–P8 仍待拍板，详见 [`pre-read-protocols.md`](pre-read-protocols.md)；P2/P4/P5 影响“读什么（Q2）”，P6/P7/P8 影响“何时读/是否强制（Q3）”。
4. 实验（若采用 Q2/Q3 参数臂）必须先预注册到 `docs/experiments/experiment-log.md`，指标口径按 `.chorus/metrics.yaml` 流程（metrics owner/Lead）；实验指标不得直接当门禁（AGENTS §7）。
5. Lead 在 `todo/decisions.md` 登记 D-xxx；用户原话由 todo-curator 进 chronicle；实现任务以更新后规范验收。

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-21 | v0 | 首版（task-164）：4 个待拍板项 + 4 个待确认 + 10 条内部默认 | product-architect |
| 2026-11-21 | v0.1 | task-165：Q1（bytes 权威/tokens P1 辅助）与 Q4（MVP 自关+审计、P1 lock）标已拍板并写结论；Q2 重写为“内容设计（分层/场景/规范层/skill 化，含超限子问题）”、Q3 重写为“触发事件与时机（用户/Agent 间/节律/压缩/源变，可作实验臂）”，均标研讨中且不预设答案；Q2/Q3 相关内部默认暂缓；新增 D11 审计字段；对齐 Lead 主持、用户拍板 | product-architect |
| 2026-11-21 | v0.2 | task-168：新增 §2.1 协议/规范类型、触发矩阵、团队行为组合的 P1–P8 待拍板（含 MVP 强制必读 vs Q4 自关冲突 P3）；链接 `pre-read-protocols.md`；状态/落地/changelog 同步 | product-architect |
| 2026-11-21 | v0.3 | task-170：P1（Norm+CP/EP/LP 四类）与 P3（默认必读、审核式自关/复用 Decision Board）标已拍板；Q4 修正为 Disable Request 语义（pending 仍强制、approve 才关闭、reject 保持）；P2/P4–P8 仍待拍板；新增术语表/Disable Request/映射链接与 D12 | product-architect |
| 2026-11-21 | v0.4 | task-171：P1 修正为统一 Protocol（Norm 收敛）；新增 §2.2 task-171 已定/建议（摘要方案2、术语、skill/经验、上下文、例子）；状态/链接同步 | product-architect |
| 2026-11-21 | v0.5 | task-172：skill/经验“不拆层”由建议改为**已拍板**；新增 §2.3 仍待拍板/待定汇总（P2/P4–P8、Q2/Q3、Q5–Q8、摘要/Disable Request 细节）；状态/changelog 同步 | product-architect |
| 2026-11-21 | v0.6 | task-173：新增 §2.4 已定（多维协议并集、发消息 CP/EP、Start Event 定义、定时唤醒分纯唤醒/启动工作回合、压缩非启动但下一次工作前重读）；状态/changelog 同步 | product-architect |
| 2026-11-21 | v0.7 | task-174：待定项已转 Decision 数据包（22 条，13 阻塞/9 后置）；链接 `pre-read-decision-pack.md/.json` 与 `pre-read-summary-lifecycle.md`；状态/changelog 同步 | product-architect |
