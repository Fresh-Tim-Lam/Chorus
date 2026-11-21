# Pre-Read 协议类型、摘要策略、触发矩阵与团队行为组合 v0.4

> **用途**：把用户 task-168/171/173 的设计输入落成**可讨论的语义模型**：MVP 统一 Protocol（协议）上位词（规范类 + CP/EP/LP 子类型）；给出“通信前/事件前/转换前读什么”的**多维判定矩阵**；定义多 agent 通信/事件网络组合模式；定义 **hash + 关键条款摘要（版本化）** 的规范层策略、skill/经验判断、上下文防篡改边界、启动事件与唤醒/压缩判定规则；并合并到既有 Pre-Read 设计（五层、Q1 bytes、Q4/P3、runtime injection、gate 点、Intent/Task 边界）。
> **目标读者**：Lead（主持/收敛）、用户（拍板）、dev-implementer（后续实现）、dev-reviewer、team-architect（网络/组织语义对接）、design-lead（P1 UI）。
> **关联文档**：[`pre-read-gate.md`](pre-read-gate.md)、[`pre-read-schema.md`](pre-read-schema.md)、[`pre-read-options.md`](pre-read-options.md)、[`pre-read-glossary.md`](pre-read-glossary.md)（MVP 最小术语）、[`pre-read-disable-request.md`](pre-read-disable-request.md)（Q4 修正 + Decision 映射）、[`pre-read-seminar-brief.md`](pre-read-seminar-brief.md)、[`../concepts/protocol-contract-spec.md`](../concepts/protocol-contract-spec.md)（Protocol/Contract/Spec 定义权威）、[`../concepts/event-log-audit.md`](../concepts/event-log-audit.md)、[`../concepts/pipeline-workflow-trigger.md`](../concepts/pipeline-workflow-trigger.md)、[`../team/operating-model.md`](../team/operating-model.md)（通信拓扑）、[`../team/direct-user-channel.md`](../team/direct-user-channel.md)（人面通道）。
> **状态**：设计模型 v0.4（2026-11-21，product-architect，task-168/170/171/173）；**P1 修正（MVP 统一 Protocol、收敛 Norm）与 P3（默认必读、审核式关闭）已拍板**；**task-171 已定：方案2 摘要、skill/经验不拆层（task-172）、上下文边界、例子规则**；**task-173 已定：多维协议判定、启动事件定义、唤醒/压缩规则**；P2/P4–P8 待拍板；Q1/Q4（修正）已拍板、Q2/Q3 研讨中。与概念目录的 Spec/Contract/Protocol 定义**不冲突**：MVP 的 Protocol 上位词包含“规范类”（≈ Spec）与“交互类”（CP/EP/LP）。

## 0. 用户原话（task-168，逐字，未改写）

> “协议（我也不知道这叫规范好还是叫协议，还是各有区别）应该存在类型区分，目前我能想到有通信协议、类型事件协议，分别在通信之前、启动这些事件之前按照协议读；各种agent参与，组建不同通信（可能从开始到结束，可能不是贯穿始终，可能有时序关系，可能看情况才出现），触发不同事件（可能从开始到结束，可能不是贯穿始终，可能有时序关系，可能看情况才出现）构成复杂的团队行为，里面的各种触发都有形形色色的必读要求（mvp设计暂时强制必读）； 当然，如果必读的频率要求宽松，当然可以设计更长的长度”

> 使用纪律：以上是**设计输入**，不是已拍板规则；本文把其中的关键词转成待议模型，不把用户的“可能/我也不知道”改写成确定结论。

## 1. 规范（Norm）与协议（Protocol）：类型表

> **总原则**：Norm 是“应该怎样”的**描述性规范**；Protocol 是“多方如何交互/失败如何回应”的**交互规则**（概念目录定义）。两者都可被 pre-read 投递，但**触发时机、强制方式、失败模式不同**；Protocol 必须能指到 schema/注册表，Norm 可以只是文档（Spec）。

| 类型 | 定义（MVP 统一术语） | 权威来源示例（现状） | owner | MVP 是否强制 | 读的时机 | 失败模式 |
|---|---|---|---|---|---|---|
| **Protocol（规范类 / standard）** | “应该怎样”的描述性规则（原 Norm 收敛于此）；带 hash + 版本化摘要 | `AGENTS.md`（团队契约）、`docs/conventions/*`、设计规范、`docs/requirements/*`（部分提案） | 各文档 owner（团队契约=人/Lead；conventions=各自 owner） | **默认必读**（P3）；关闭整个 gate 需 Disable Request | 角色开始/任务开始时；内容或摘要版本变更时 | 评审/审计/质量漂移；不直接拒绝消息 |
| **Protocol（通信协议 CP）** | 两个及以上主体之间**消息交换**的规则（交互信封）：消息类型、寻址、顺序、ack/超时、升级、格式/脱敏 | `team/protocols.json`（**缺失**，宿主 v9 能力）、`docs/architecture/team/direct-user-channel.md`（转发协议文档）、0018 C0–C4 通道规则（文档） | 协议 owner（Lead/team-architect/通道 owner） | **默认必读**（P3）；pending/拒绝期仍强制 | **每次通信前**（send/receive/forward 首次或协议版本变化时） | 消息拒绝/阻断/误路由/泄漏；不合法协议不得发 |
| **Protocol（类型化事件协议 EP）** | **类型化事件**的形状/版本/枚举/顺序/幂等/消费者契约（事件载荷） | `.chorus/metrics/README.md`（event kind 登记）、`src/runtime/slice/slice-events.ts`（slice 事件 schema）、Intent Contract 事件 schema（[`../intent/event-schema-and-state-machine.md`](../intent/event-schema-and-state-machine.md)）、Decision 协议（`src/contracts/decision/`） | 事件流 writer owner + schema owner（指标官/Lead；Intent=product-architect） | **默认必读**（P3）；pending/拒绝期仍强制 | **事件前/启动这些事件之前**（emit/consume/触发事件生产动作前）；schema 版本变化时 | 非法事件/重放断裂/指标错账；不得发未登记 kind |
| **Protocol（生命周期协议 LP）** | agent/任务/运行的**状态转换协议**：spawn/activate/claim/start/complete/reopen/retire/handoff、run/session 状态、任务状态机 | `AGENTS.md` §0.5/§2、`src/tasks/task-store.ts`（ready→in_progress→completed）、`src/runtime/`（run/session 生命周期） | Lead（团队契约/任务板）；runtime owner（run/session） | **默认必读**（P3）；pending/拒绝期仍强制 | **状态转换前**（claim/start/complete/retire/handoff 等） | 非法转换/丢任务/幽灵 owner/静默失败；转换前必须先读 |

> **MVP 术语（task-171 已拍板）**：“规范和协议统称为 **Protocol（协议）**”；上表的“规范类”是 Protocol 的内容形态，**Norm 不再是独立名词/字段/事件名**。引用必须写 `Protocol（规范类）` 或 `CP/EP/LP`，不得写 Norm。

**Protocol 公共属性（MVP）**：`protocol_id`、`protocol_kind`（`standard | communication | event | lifecycle`）、`version`（major.minor）、`owner`、`authority_ref`（权威文件路径/ID）、`protocol_hash`（权威内容 hash）、`summary_ref` + `summary_version` + `summary_hash`（**关键条款摘要**，见 §4.8）、`parties`、`messages/events`（类型枚举）、`triggers`、`enforcement`（MVP `required`）、`failure_mode`、`status`（draft/active/deprecated）。**Protocol 与 Contract 不混称**；引用时写限定名（Protocol（规范类）/CP/EP/LP）。

**与 Intent Contract 的分类**：Intent Contract 本身是**用户确认的范围/验收契约（Contract/Spec）**，其事件（`review.confirmed` 等）按 **EP** 处理；pre-read 读契约内容属 Norm/L4 任务上下文，**不等于** Intent confirm（边界见 §4.6）。

## 2. 协议—触发矩阵

> 读法：**触发 → 读什么协议 → 何时读 → gate 点 → MVP 强制方式 → 失败可见**。行是“触发类型”，不是完整清单；具体协议实例要登记 id/version/hash。

### 2.1 通信协议（CP）触发

| 触发事件 | 何时读 | 必读协议（示例） | gate 点 | MVP 强制 | 失败可见 |
|---|---|---|---|---|---|
| 用户→agent 新消息 | 首次回应用户前 | 人面通道协议（direct-user-channel/人话规范）、通道分类（0018 C0–C4） | G2 run_start / `on_event` | required | 不得代答/不得越权；标 blocked |
| agent→agent 同伴消息 | 发送前（首条/协议变更） | 通信协议（目标网络/消息类型；`team/protocols.json` 未来）、peer 规则 | `on_send` | required | 消息拒绝/不发；审计 |
| Lead 派发/委派 | 派发前 | 派发协议（任务卡字段/写域/证据）、任务团队通信协议 | G1 claim / `on_send` | required | 不派/回滚；记录原因 |
| 升级/求助/争议 | 升级前 | 升级协议（0021 辩证/升级路径）、人面通道协议 | `on_event` | required | 不升级/标 blocked |
| 成员→用户直报（规划） | 首次直报前 | 直通通道协议（身份/权限/审计/预算） | `on_send` | P1（当前无通道） | 无通道=不做，不伪装 |

### 2.2 类型化事件协议（EP）触发

| 触发事件 | 何时读 | 必读协议（示例） | gate 点 | MVP 强制 | 失败可见 |
|---|---|---|---|---|---|
| 任务状态事件 `task.created/claimed/completed` | emit 前 | `.chorus/metrics/README`（kind 字段/登记纪律）、任务板 schema | `on_emit` / G1–G3 | required | 不追加/标失败；指标不重算 |
| Run/slice 事件（`slice.*`、worker） | emit 前 | `src/runtime/slice/slice-events.ts` schema、runtime README | `on_emit`/G2 | required | 事件写失败→run fail，不伪成功 |
| Decision 事件（create/resolve） | emit 前 | `src/contracts/decision/` 协议、D-069 语义 | `on_emit` | required | 拒绝写；agent 不能 resolve |
| Intent 事件（confirm/reject/comment） | emit 前 | Intent 事件 schema/状态机/权限（[`../intent/event-schema-and-state-machine.md`](../intent/event-schema-and-state-machine.md)） | `on_emit` | required（Intent 实现后） | 403/409；不追加 |
| 评审 verdict / 实验事件 | emit 前 | `docs/conventions/review-protocol.md`（流程规范，按 Norm 处理）、实验预注册 | `on_emit` | required | 不写/标失败 |
| 消费事件（读/投影） | 消费前 | 对应事件 schema/版本、消费者契约 | `on_consume` | 待议（P3） | 不消费/标 stale |

### 2.3 生命周期协议（LP）触发

| 触发事件 | 何时读 | 必读协议（示例） | gate 点 | MVP 强制 | 失败可见 |
|---|---|---|---|---|---|
| spawn/activate agent | 启动前 | 角色/写域/验收/上下文协议（`AGENTS.md`、operating-model） | `on_start` | required | 不启动/回退 |
| claim 任务 | claim 前 | 任务板状态机、写域/证据/完成协议 | **G1 claim** | required | 拒绝 claim；任务保持 ready |
| start/run | run 开始前 | run/session 生命周期、只读/权限边界 | **G2 run_start** | required | 不启动；失败可见 |
| complete/收口 | 完成前 | 完成证据/记忆卡/契约交接协议 | **G3 complete** | required | completion_rejected；不伪完成 |
| retire/handoff | 退役/交接前 | 交接协议（无幽灵 owner、记忆卡、契约登记） | `on_transition` | required | 不允许退役/交接未完成 |
| resume/fallback | 恢复前 | session resume 协议、不伪造上下文规则 | `on_start` | required | 标 resumed=false/失败，不假装 |

### 2.4 按条件选择协议（矩阵输入）

Protocol 的选择不只看事件名，还看：**参与方/角色**（Lead/worker/reviewer/human）、**方向**（send/receive/emit/consume/transition）、**时序阶段**（spawn/active/收口/退役）、**条件**（task class、work kind、风险级、网络成员、消息类型、是否跨组）、**网络**（见 §3）。每个触发点允许声明多个 required-read 规则；运行时按优先级求并集（§3.3）。

## 3. 团队行为组合模型

### 3.1 概念

| 概念 | 定义 | 载体（建议） |
|---|---|---|
| **Network（通信/事件网络）** | 多个 agent + 一组协议 + 覆盖范围/时序/条件构成的交互空间；可分通信网、事件网或混合 | 网络声明（配置/团队拓扑；见 §5/待拍板） |
| **Participant（参与）** | 某 agent 在某网络中的成员关系与角色 | 每 agent 配置/团队 roster |
| **Trigger Rule** | “当某事件/条件出现时，必须读哪些协议/规范”，含 `when`/`require`/`enforcement`/`budget`/`evidence` | config `trigger_rules`（schema v0.2） |
| **Required-Read Set** | 某次触发实际要求的必读集合（协议+规范+任务上下文），去重后按预算投递 | runtime 计算 |
| **Participation Gate** | 触发对应的门点（发送前/事件前/转换前），未通过不得参与 | gate 点 + evidence |

### 3.2 覆盖/时序/条件模式

| 模式 | 含义 | 例子 | 触发与读法 | 频率/预算含义 |
|---|---|---|---|---|
| **贯穿全程 Always** | 从开始到结束都在网络里 | Lead 在 hub 网络；任务团队主通信网 | 每次通信/事件前（按协议） | 频率高 → 预算宜紧/内容精炼 |
| **部分阶段 Partial** | 只在某阶段参与 | 评审阶段才加入评审网；收口才进交接网 | 阶段进入时读一次阶段协议 | 频率中 → 标准预算 |
| **有时序 Ordered** | 协议有顺序（A→B→C） | claim→start→complete；submit→verdict→respond | 每步转换前读该步协议 | 换步触发；可增量 |
| **条件出现 Conditional** | 条件满足才出现 | 高风险/冲突/不可逆才走升级协议；跨组才读跨组协议 | 条件为真时读 | 低频 → 可更长内容 |
| **事件驱动 Event-driven** | 由类型化事件触发 | 收到 decision request/Intent 变更 | emit/consume 前读事件协议 | 视事件频率 |
| **节律/周期 Rhythmic** | 定时/周期唤醒 | 日检、周报、慢 leader 节律 | 唤醒前读节律协议/规范 | 低频 → 可更长内容 |
| **一次性 Onboarding** | 角色开始/网络首次加入 | spawn 时读团队契约+角色规范 | 首次进入读一次 | 极低频 → 最长预算 |

### 3.3 声明与校验（组合规则）

- **Required-read 计算**：`reads(trigger) = 网络协议(applicable) ∪ trigger_rules.required ∪ 角色/任务 Norm`；按 `protocol_id+version+hash` 去重；优先级：显式 trigger rule > 网络声明 > agent 默认。
- **预算**：总和 ≤ 该触发 `budget_profile` 的 bytes；Q1 已定 bytes；超限策略仍属 Q2 研讨（不预设）。**MVP 强制必读**意味着默认不允许“读不到也继续”，超限处理需研讨/Lead 明确（§4.3）。
- **版本/失效**：协议版本 major 不兼容 → 阻断并提示；minor 兼容 → 记录但可读；协议/规范 hash 变化 → evidence stale（复用现有规则）。
- **证据**：每个触发 attempt 一条 evidence，带 `network_id`、`protocol_id/type/version/hash`、`trigger`（事件/方向/条件）、bytes/truncated/decision；不写正文。
- **校验**：运行时校验“声明存在 + 参与方匹配 + 必读集非空 + 预算 + 版本”；失败默认阻止该次参与（MVP 强制），不允许静默跳过。
- **声明归属（待拍板）**：网络拓扑/参与方由 team-architect 的组织模型定义？agent 自设是否可加入网络？产品-architect 定义 schema/触发语义；团队层网络声明与个人配置的优先级需明确（见 §6 P4）。

### 3.4 组合示例（设计示意，非实现）

```text
任务团队（示意）：
  Network N1 通信网（贯穿全程）: Lead + worker, CP=任务通信协议v1
  Network N2 事件网（贯穿）: 所有成员, EP=任务事件schema v1 + metrics kind
  Network N3 评审网（部分/有时序）: worker + reviewer, CP=评审协议v1
  Network N4 升级网（条件出现）: 满足高风险/冲突时 Lead + slow-leader, CP=升级协议v1
触发：
  worker claim T-1 → LP(任务状态机)+CP(N1)+EP(N2) 必读 → G1
  worker emit task.completed → EP(N2) 必读 → on_emit/G3
  reviewer 进入评审阶段 → CP(N3)+Norm(评审规范) 必读 → G2/阶段门
  Lead 触发升级 → CP(N4) 必读 → on_event
```

## 4. 与现有设计合并

### 4.1 与五层内容（seminar brief §2）

| 五层 | 与 Protocol 的关系（task-171 收敛后） |
|---|---|
| L1 索引/导读 | 指向 Protocol/摘要目录的**索引**；不替代协议或摘要；可作为低预算层 |
| L2 agent 记忆 | 提示非事实；**不能替代 Protocol**；不得把“记忆里有”当已读协议 |
| L3 协议/摘要 | **本文件主体**：Protocol（规范类）+ CP/EP/LP；内容形态为 **hash + 版本化关键条款摘要**（§4.8） |
| L4 任务上下文 | 提供“本次适用哪个协议/网络”的绑定（task class/work kind/条件） |
| L5 skill 包 | 与 Protocol/经验层的关系见 §4.9；MVP 不单列 skill 层，skill 只作来源/未来封装 |

### 4.2 与 Q1（bytes 已拍板）

- 协议内容按 bytes 计量；每个 Protocol 源（含摘要）有 bytes 上限；网络/触发预算同样按 bytes 汇总。tokens 仍仅 P1 辅助、不参与硬门。

### 4.3 与 Q4（修正后）与 MVP“强制必读”

**已拍板（task-170，P3 结论）**：**默认必读；agent 可以自关，但只能发 Disable Request（复用 Runtime Decision Request / Decisions 屏 `/api/decisions`，不新建 board）；pending 期间仍强制；用户 approve 后才关闭；reject/request_changes 保持开启；全程审计；P1 人类 lock/强制。**

| 阶段 | 行为 |
|---|---|
| 默认 | `enabled=true`，门点强制；agent 可自设 sources/limits |
| 申请 | agent 只能发 **Disable Request**（`kind='approve'`，`requestedBy.member=agent_id`，单一 pending） |
| pending | **gate 仍强制**；不得因“已申请”跳过/放宽；审计可见 |
| approve | materialize `enabled=false`（记录 decision_id/revision）；gate 关闭并审计；agent 可自行 re-enable |
| reject / request_changes | 保持开启；request_changes 必须 note；agent 可调整后重新申请 |
| cancel / expired | 保持开启；审计；可重新申请 |
| P1 | 人类 lock/强制：approved disable 在 lock 下不生效；禁止/收紧关闭 |

> 详细映射（Decision kind/字段/发起/审批/幂等/审计/metrics kind）见 [`pre-read-disable-request.md`](pre-read-disable-request.md)；术语见 [`pre-read-glossary.md`](pre-read-glossary.md)。**不再是待拍板方案；A/B/C 仅留审计记录。**

### 4.4 与 runtime injection

- MVP 仍采用 runtime_injection（运行时读+注入+证据）：协议/规范由运行时投递；通信/事件门点若运行时无法拦截（当前无消息总线/事件总线），MVP 只能在**运行时可控边界**（run 开始、任务 claim/complete）强制；DSH peer 消息、未来事件总线需 P1/任务团队实现后才能强制（见 §5）。
- **不得**把“UI 隐藏/agent 自律”冒充强制；无法拦截的边界必须标“未实现”。

### 4.5 与 gate 点

- 现有 G1 claim / G2 run_start / G3 complete 保留；新增协议触发门点：`on_send`（通信前）、`on_emit`/`on_consume`（事件前/消费前）、`on_transition`（生命周期转换前，可复用 G1–G3 并扩展 retire/handoff）。
- 门点与协议类型对应关系见 §2；所有门点共用同一 evidence schema（扩展 `protocol/network/trigger` 字段）。

### 4.6 与 Intent / Task 边界

- **Intent**：Intent Contract 是 Contract/Spec；其事件是 EP；pre-read 读契约≠confirm，不替代 Gate 2/L6；契约 revision/hash 变化 → stale。
- **Task**：LP 把任务状态机作为生命周期协议；gate 只阻断 claim/start/complete，不新增任务状态；任务完成仍要任务 evidence；协议必读 evidence ≠ 任务 evidence。
- **Protocol（规范类，AGENTS 等）**：团队契约/规范作为 Protocol（规范类）投递；不改 AGENTS；DSH 过渡团队不受本 gate 强制。**Norm 不再是独立术语（task-171）**。

### 4.7 频率 ↔ 内容长度（用户“频率宽松可更长”）

> 与 Q3 研讨联动；下表为**候选参数**，不是已定默认。

| 频率档 | 典型触发 | 候选预算 profile | 说明 |
|---|---|---|---|
| 每消息/每交换 | CP 每条消息/回复前 | tight（示例 8KB） | 高频，必须精炼；可只读消息类型相关条款 |
| 每回合/每 run | EP/LP 每次 run | standard（16–32KB） | 平衡 |
| 每任务 | claim/start/complete | standard（32–64KB） | 可读任务相关协议+规范 |
| 每 session/每天/低频 | 节律、日检 | loose（64–128KB） | 低频可读更长内容 |
| 一次性/onboarding | spawn/首次入网 | extended（128–256KB） | 最长，含团队契约/规范 |

- **谁决定**：网络/协议声明频率提示，agent/团队选择 profile，人类 P1 可覆盖（待拍板 P6）；上限仍受 256KB cap 与模型上下文限制。
- 频率档具体分界与是否自动换算（profile 表 vs 公式）仍待 Q3/实验；不预设。

### 4.8 Protocol 摘要策略（task-171 已拍板：方案 2）

> 用户 task-171 选择**方案 2**：允许“协议 hash + 关键条款摘要”，**摘要本身必须版本化**；不是永远全文。MVP 不再要求把协议全文注入上下文。

**内容模型（MVP）**：

```text
Protocol 权威内容（源文件/文档，owner 维护）
  ├─ protocol_hash = sha256(权威内容 bytes)      ← 完整性锚点
  ├─ summary_ref（摘要工件路径/ID）
  ├─ summary_version（单调递增版本，如 1/2/3 或 semver）
  ├─ summary_hash = sha256(摘要 bytes)
  ├─ summary_status = draft | approved | deprecated
  └─ clause_refs[]（关键条款定位：章节/锚点/条款 id；摘要必须能指回原文）
```

- **注入内容 = 摘要（关键条款）+ pointer（protocol_id/hash/ref）**；默认**不注入全文**；全文是权威源，可在需要时人工查阅，不作为 MVP 默认投递。
- **摘要必须版本化**：任何摘要文本/条款变化 → `summary_version` +1、`summary_hash` 变化；**禁止原地静默改摘要**。
- **摘要审批**：摘要由 **Protocol owner** 编写/审批（consumer agent 不得自写/自改摘要）；`summary_status=approved` 才可用于 gate；draft/deprecated 不得投递（fail closed）。
- **证据绑定**：Read Evidence 记录 `protocol_hash + summary_version + summary_hash + clause_refs? + summary_bytes + injected_bytes`；任一变化 → 证据 stale，需重投。
- **失效/失败**：`protocol_hash` 变而摘要未更新 → summary stale → 阻断；摘要缺失/未审批 → `summary_missing`/`summary_unapproved` → **fail closed**（不静默回退全文；P1 可评估受控回退）。
- **审计**：摘要版本、审批人/时间、protocol_hash 变化、使用记录（evidence）可追溯；Owner 变更摘要需登记（P1 UI）。
- **长度**：摘要自身计入 bytes 预算；摘要应远小于全文，且按频率 profile 可调（§4.7）；超限按 Q2 处理（待研讨）。

**边界**：摘要不是新事实源；冲突时以权威 Protocol 原文 + hash 为准；摘要“关键条款”选取规则由 protocol owner 维护，pre-read 不裁决条款正确性。

> **完整生命周期**（创建/审批/version/stale/存储/回退全文/API 预留）见 [`pre-read-summary-lifecycle.md`](pre-read-summary-lifecycle.md)。

### 4.9 skill 层 vs 经验层：判断与 MVP 建议

| 维度 | Skill 层（能力/流程包） | 经验层（记忆/经验） |
|---|---|---|
| 本质 | **规范化的可复用流程**（触发条件+步骤+验证+失败模式） | **情境化的经验/提示**（记忆卡、历史教训） |
| 权威 | 有 owner/版本；可评审 | 个人/团队记忆；**提示非事实** |
| 可复用 | 高（跨任务复用） | 低（情境相关，易过期） |
| 验证 | 可定义验证/验收 | 不能当验收证据 |
| 与 Protocol | 可被 Protocol（规范类）承载/引用 | 不能替代 Protocol；最多作为线索 |

**判断**：**概念上不重复，但作为 pre-read 的独立层会重复“指导行为”的功能**。Skill 是“怎么做”的规范，经验是“上次发生什么”的线索；二者权威/验证/生命周期不同，但 MVP 若同时建“skill 必读层 + 经验必读层”，会与 Protocol（规范类）三层重叠、增加配置/证据/审批复杂度，属于过度设计。

**MVP 建议（product-architect 判断，可被用户否决）**：
1. **不新增独立 skill 层/经验层**；MVP 只保留 Protocol（规范类/CP/EP/LP）+ Reading Set。
2. 必需的流程知识 → 写成 **Protocol（规范类）**，用 hash+摘要投递；skill 仅作为其来源/未来封装形态。
3. 经验 → 留在 L2 记忆/提示层，**不进 Reading Set、不作为必读、不能替代协议**；注入时标“提示，非事实”。
4. skill 机制（DSH 宿主 skill、0013 团队 skill）保持外部/规划能力；P1 若出现“skill 需要不同触发/验证”的证据，再评估拆层，不在 MVP 预设。

### 4.10 上下文边界与防篡改（task-171 定义）

> 上下文 = 运行时按本次 gate attempt **现组装**的只读注入内容（Reading Set + 摘要 + 指针）。它不是一份可编辑文档；agent/user 只能改**输入**，不能改**已注入结果**。

| 对象 | 能否改 | 合法方式 | 是否需审批/事件 | 审计/检测 |
|---|---|---|---|---|
| **sources（读什么协议/源）** | agent 可改（受 P2/P4–P8 约束） | 受控配置 API / 开发 CLI；写 config journal | 写 `config_changed` 事件；不需用户审批（除关闭） | config revision + event；直接改文件→hash/revision 不符，fail closed |
| **limits（上限/预算）** | agent 可改，**不得超过 hard cap**（256KB；P1 人类可收紧） | 同上 | `config_changed`；提高上限不豁免 gate | evidence 记 bytes/limit；超限 fail closed/按 Q2 策略，不静默截断 |
| **enabled（关闭）** | agent **不能直接改 false** | **Disable Request**（Runtime Decision Request） | pending 仍强制；**user approve** 才生效；reject 保持 | Decision journal + config journal + metrics；见 [`pre-read-disable-request.md`](pre-read-disable-request.md) |
| **已注入的上下文（prompt 片段）** | **不能** | 只能重新走 gate 重新组装 | 重投需新 attempt/证据 | 运行时只读；无“原地编辑”接口；篡改无合法路径 |
| **Read Evidence** | **不能** | 运行时 append-only 写 | — | append-only + 锁内重读；坏行/断链 fail closed；agent 不能伪造 passed |
| **Protocol 原文/摘要** | consumer agent **不能** | 由 Protocol owner 变更 + 摘要新版本/审批 | owner 审批；`summary_version/hash` 变化 | evidence stale；无审批摘要不可用；直接改文件→hash 不符 |
| **经验/记忆** | agent 可按记忆流程写 | 记忆卡/记忆库流程 | 非 pre-read 审批；不进 Reading Set | 注入标“提示非事实”；不能当 Read Evidence |

**硬规则（不得静默篡改）**：
1. **没有“直接改上下文”的合法操作**；只能改输入 + 重新 gate 组装。
2. 任何配置/摘要/协议变化必须**版本+hash+事件**；旧 evidence 不得复用（stale）。
3. 提高 limits 不代表能塞进模型上下文；运行时按实际上下文上限 fail closed，**不得静默截断后声称 passed**。
4. P0 本地无认证是事实：直接改 `.chorus/**` 文件在物理上可能，但**语义上禁止**；append-only/锁/hash/revision 校验会暴露不一致并 fail closed；P1 用认证/UI 收紧。
5. 用户/Lead 也不能绕过事件直接改 evidence/摘要；人类权限走 P1 lock/审批流程，而不是静默编辑。

### 4.11 多维判定：协议类型、启动事件、唤醒/压缩（task-171/173）

> **核心原则（task-173）**：协议分类是**多维向量，不是互斥桶**。一个动作可同时是“通信行为 + 事件 + 生命周期阶段 + 规范类内容需求”；**Reading Set 取并集，不能二选一**。

**判定维度（D1–D6）**：
- **D1 CP（通信）**：是否在两个及以上主体间**交换消息**（信封/寻址/顺序/ack/格式）？是 → CP。用户说的“发消息协议”就是 CP。
- **D2 EP（事件）**：是否**产生/消费类型化事件**（已登记的 kind/schema/幂等/消费契约）？是 → EP。**“发消息是一个动作”不自动等于 EP**；只有该发送动作本身有类型化事件契约（如已登记 `message.sent`）或载荷是类型化事件时，才加 EP。
- **D3 LP/start（生命周期）**：是否**创建/进入新的 run/session/工作回合**？是 → LP（并标记 Start Event）。
- **D4 内容需求**：所选维度对应的 Protocol（规范类/CP/EP/LP）是否要求必读？是 → 进入 Reading Set。
- **D5 并集**：Reading Set = 所有适用维度所需 Protocol 的**并集**（按 protocol_id+version+hash 去重，保留维度标签）；证据记录全部维度/protocol id。
- **D6 读 ≠ 事件**：**读协议是 gate 的结果/动作，不是一种事件类型**；Start Event 是触发 gate 的生命周期对象，不是“读规范事件”。

**Start Event（启动事件）定义**：
> 生命周期状态转换中，**创建或进入新的 run/session/工作回合**的那一类转换（如 claim 后开始工作、run_start、进入新 work turn、恢复后继续工作）；它触发 LP/start 门点与对应 Reading Set。**不是**“读规范事件”，也**不等于所有生命周期转换**（complete/retire/handoff 是 LP 转换但不是 start）；通知/唤醒/压缩本身不是 start。

| 动作（示例） | CP? | EP? | LP/start? | Reading Set（并集） | 门点/结论 |
|---|---|---|---|---|---|
| Agent 间纯文本通知 | ✅ | ❌（无 typed event） | ❌ | CP（“发消息协议”） | `on_send`；只读 CP |
| Agent 间发任务消息，载荷是类型化事件（如 `task.assigned`） | ✅ | ✅（载荷事件） | ❌（除非同时开启新工作回合） | CP + EP | `on_send` + `on_emit`；**并集，不是二选一** |
| 只发类型化事件、无消息 | ❌ | ✅ | ❌ | EP | `on_emit`；只读 EP |
| claim 后开始工作 / run_start / 进入新 work turn | 视情况 | 视情况 | ✅ **Start** | LP + 适用的 CP/EP + 规范类 | G1/G2 或 LP/start；start 触发 gate |
| complete / retire / handoff | 视情况 | 视情况 | ❌（非 start，仍是 LP） | LP + 适用协议 | G3/`on_transition`；不是 start |
| 定时唤醒：只唤醒/检查/通知 | ❌ | ❌（除非发事件） | ❌ | **不读 start 协议**；若发消息/事件则对应 CP/EP | 不产生 start；不做 Reading Set |
| 定时唤醒：开启新工作回合 | 视情况 | 视情况 | ✅ **Start** | LP/start + 对应 Reading Set | G2/LP/start；不得跳过 |
| 上下文压缩 | ❌ | ❌（上下文生命周期事件，非 typed 业务事件） | ❌（不是 start） | 下一次工作动作前**重读/刷新当前 Reading Set**（reason=`memory_compaction`） | 旧 Read Evidence stale；不得跳过 |

**例子结论**：
1. **Agent 间发任务消息**：**CP +（若载荷/契约是类型化事件）EP**；“发消息协议”（CP）与事件协议（EP，如适用）都要读，Reading Set 取并集。纯文本仅 CP；只发事件仅 EP。
2. **启动事件**：是**创建/进入新 run/session/工作回合的生命周期转换**，不是“读规范事件”；读协议是 gate 的结果。claim/run_start/进入新 work turn 可触发 start；complete/retire 不是 start。
3. **定时唤醒**：不能一刀切。**只唤醒/检查/通知**（不启动工作回合）→ 不读 start 协议；**唤醒后开启新工作回合** → 必须走 LP/start 与对应 Reading Set。
4. **上下文压缩**：**不是启动事件**；但下一次工作动作前必须**重读/刷新当前 Reading Set**（reason=`memory_compaction`），旧 evidence `stale`；**不得跳过**。

> 与 runtime injection 的关系：上述“读”均由 gate 执行（运行时投递+证据），不是事件本身；动作维度只决定“要不要读、读哪些”，不决定“读什么内容”（内容仍来自 Protocol/摘要）。

## 5. 当前实现状态与差距（诚实）

| 能力 | 现状 | 差距 |
|---|---|---|
| 协议注册表 | `team/protocols.json` **缺失**；宿主 v9 有 registry 能力（本会话 notice 显示 missing） | 需 Lead 建/登记；pre-read 可引用其 id/version |
| 通信门点 | 当前 runtime 单 Lead+worker，无多 agent 消息总线；DSH 消息是宿主工具 | `on_send` 无法在 MVP 真正拦截；多团队/D28 后实现 |
| 事件门点 | 有 events 文件与 slice-events，但无统一事件总线/emit 拦截 | MVP 只能约束运行时自己写的事件；外部事件 P1 |
| 生命周期门点 | 任务板 claim/complete 已实现；无独立 start/retire/handoff 运行时对象 | G1/G3 可做；G2/转换门点 P1 |
| 网络模型 | 无 Network/Participant 运行时对象；team-architect 有组织模型文档 | 需 schema + 团队/网络声明；P1 |
| Intent/Task 接入 | Intent 运行时未实现；任务板无 intent_ref/class | 先按文档语义，实现后打开 |

> MVP 可落地的范围：**agent 自设配置 + 协议/规范 source 类型 + G1/G2/G3 门点（运行时可控边界）+ evidence**；消息/事件总线级强制需后续切片，不得宣称已实现。

## 6. 状态：已拍板 / 待拍板（P2/P4–P8 不预设答案）

**task-171 已定（用户拍板 + product-architect 定义）**：
- **内容策略**：方案 2 —— **Protocol hash + 关键条款摘要，摘要版本化**（§4.8）；不再要求全文注入。
- **术语**：**规范和协议统称 Protocol（协议）**；Norm 不再是独立名词；保留 CP/EP/LP 子类型（§1、[`pre-read-glossary.md`](pre-read-glossary.md)）。
- **skill/经验**：MVP 不新增独立层；必需流程知识写 Protocol（规范类）；经验留 L2 提示、不进 Reading Set（§4.9，建议可被用户否决）。
- **上下文边界**：只能改输入（sources/limits/config/re-enable）；不能改已注入上下文/证据/摘要；关闭走 Disable Request；版本+hash+事件，不得静默篡改（§4.10）。
- **例子判定**：CP 管交互信封、EP 管事件载荷；任务消息可两者并集；唤醒启动 run 才进 LP/start；压缩≠启动但触发重读（§4.11）。

| # | 状态 | 问题/结论 | 选项素材（审计用） | 影响 |
|---|---|---|---|---|
| P1 | **[已拍板 2026-11-21；task-171 修正]** | **MVP 统一“Protocol（协议）”上位词**（规范类 + CP/EP/LP 子类型）；**Norm 收敛，不再独立** | A 四类（旧）；B 统一 Protocol（用户 task-171 选） | 类型表/术语/schema 按“Protocol + 子类型”固定；不再用 Norm |
| P2 | 待拍板 | 协议权威与注册表：谁拥有/登记协议元数据？ | A `team/protocols.json`（Lead）登记，文档为 authority；B 文档 front-matter 自声明；C 暂不注册表、config 内联 | 决定 MVP 引用方式与漂移风险 |
| P3 | **[已拍板 2026-11-21]** | **默认必读；审核式自关**：复用 Runtime Decision Request / Decisions 屏，不新建 board；pending 仍强制；approve 才关闭；reject 保持；审计；P1 lock | A 参与即强制；B 禁止自关；C 审核式自关（用户选） | Q4 修正为 Disable Request；详见 [`pre-read-disable-request.md`](pre-read-disable-request.md) |
| P4 | 待拍板 | 网络/参与方声明归属 | A team-architect 定义网络拓扑，product-architect 定 schema；B agent 自设网络；C 两者混合 | 组织语义 vs 个人配置边界 |
| P5 | 待拍板 | 触发条件表达力（MVP 子集） | A event+direction+phase+role+network；B + task class/risk；C 任意谓词 | 配置复杂度/可校验性 |
| P6 | 待拍板 | 频率↔预算映射与覆盖权 | A 表驱动 profile + 上限；B 公式；C 只由 agent 自设 | 与 Q1/Q3 联动；用户体验 |
| P7 | 待拍板 | 协议版本失效规则 | A major 不兼容阻断；B 任意版本变化强制重读；C 仅记录 | 稳定性 vs 新鲜度 |
| P8 | 待拍板 | 协议触发证据粒度 | A 每触发一条 evidence；B 按 session 聚合；C 采样 | 审计完整性 vs 存储/噪声 |

> P1（修正）/P3 已拍板，实现必须遵守；P2/P4–P8 待 Lead/用户决定，本文不写成已定。与 Q2/Q3 的关系：P2/P4/P5 影响“读什么（Q2）”，P6/P7/P8 影响“何时读/是否强制（Q3）”。

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-21 | v0 | 首版（task-168）：用户原话保留、Norm/CP/EP/LP 类型表、协议触发矩阵、团队行为组合模型、与五层/Q1/Q4/injection/gate/Intent/Task 合并、频率↔长度候选表、现状差距、P1–P8 待拍板 | product-architect |
| 2026-11-21 | v0.2 | task-170：P1/P3 标已拍板；§4.3 改为 Q4 修正；§6 状态表；链接术语表/Disable Request | product-architect |
| 2026-11-21 | v0.3 | task-171：MVP 统一 Protocol（收敛 Norm）；新增 §4.8 摘要策略（hash+关键条款摘要/版本/审批/证据/失效）、§4.9 skill vs 经验判断与 MVP 建议、§4.10 上下文边界与防篡改、§4.11 两个例子判定规则；P1 修正为统一上位词；changelog | product-architect |
| 2026-11-21 | v0.4 | task-173：§4.11 重写为**多维协议判定矩阵**（CP/EP/LP/start 并集）；新增 Start Event 定义（生命周期转换≠读规范事件）；定时唤醒分“纯唤醒/启动工作回合”；上下文压缩=非启动但必须下一次工作前重读（reason=memory_compaction，旧 evidence stale）；changelog | product-architect |
