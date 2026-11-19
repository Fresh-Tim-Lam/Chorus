# 0018：快/慢 leader、抄录通道与需求分析/场景分类

> **状态**：提议（proposed，2026-11-19），待 Lead/用户裁决 §9 的 Q1–Q8 后，按 §7 分层进入 P0/P1。
> **用途**：回答“用户消息如何被低成本、低失真地接收、分类、留痕并路由到正确执行者”，并把 Chorus 的“单 Lead 编排/触发瓶颈”拆成四类可实施的角色/通道：快 leader（首屏）、慢 leader（低频 overview/架构/需求分析）、抄录/留痕通道、需求分析与评测模块。本文只做设计与流程，不改代码。
> **目标读者**：用户、Lead、todo-curator、slow-leader、dev-implementer、dev-reviewer、后续 Chorus 任务团队成员。
> **关联**：[`AGENTS.md`](../../AGENTS.md)（团队契约/写域/记忆）、[`../chronicle/README.md`](../chronicle/README.md)（用户原话时间戳档案，todo-curator 维护）、[`../../todo/plan.md`](../../todo/plan.md)、[`../../todo/requests.md`](../../todo/requests.md)、[`0013-agent-skill-and-worklog.md`](0013-agent-skill-and-worklog.md)（skill/worklog）、[`0014-software-engineering-knowledge-team.md`](0014-software-engineering-knowledge-team.md)（案例/方法）、[`0007-leader-capabilities.md`](0007-leader-capabilities.md)（组织能力矩阵）、[`0017-aoci-chorus-bootstrap.md`](0017-aoci-chorus-bootstrap.md)（索引边界）。

## 1. 背景与问题

### 1.1 用户原话（摘录，逐字；全文待 chronicle 归档）

> 我需要一个通道/agent专门把用户的话抄录到一个文档，留痕（打时间戳，注意时间戳是一个重要的档案记录手段），记住用户的思想，然后保持一个了解项目overview的状态，这个工作我不知道如何用自然语言抽象；

> chorus设计： 这个是dsh无法解决的痛点，所有内容只能lead编排和触发，扼杀了很多智能，leader负荷爆炸，

> 首先是面向首屏的agent， 这是和用户沟通的主要通道，上下文变换很快，我称之为快leader， 这有不利的点， 所以我们需要慢leader， 不被频繁地触发（意味着上下文更新）， 同时保持对项目大体设计的认识，这个人可以有专门的文档文件夹作为工作区自行维护记忆， 我们还需要需求分析 需求评测， 这个分类讨论情况有点繁杂 … 有的需求模糊需要 反馈确认分析， 有的需求很长需要整理， 有的命令式口令只需要超轻量LLM判别或者直接打通到下游触发工作等等， 所以本项目必须系统化，规范化，体系化一个文档文件夹对各种业务场景进行分析， 才能帮助继续工作抽象

来源：用户消息 turn 40（`2026-11-19T09:11:03+08:00`，Asia/Shanghai）；**逐字全文已归档为 chronicle 条目 `U-20261119-03`**（[`docs/chronicle/user-words.md`](../chronicle/user-words.md)，含 `verbatim_sha256`）。本文件仅摘录，引号内未标记处均逐字；`…` 表示省略，原文以 chronicle 为准（见 §5.4“原话只存一处”）。

### 1.2 现状核验（2026-11-19，只写已核实事实）

| 事实 | 来源/证据 |
|---|---|
| 开发团队当前是 **Lead + 7 个 DSH 成员**（docs-curator、dev-implementer、dev-reviewer、design-lead、visual-designer、todo-curator、slow-leader）；用户只与 Lead 对话 | 本会话 `list_agents`；`.chorus/workspace.json` 仍只登记 6 人（缺 todo-curator、slow-leader），属待同步漂移 |
| **抄录/留痕通道已存在**：todo-curator 的 task-47 已完成 `docs/chronicle/`（README + `user-words.md`；turn 40 逐字条目 `U-20261119-03`，含 `verbatim_sha256`）；append-only + ISO 8601 + 原文/摘要分离 | [`../chronicle/README.md`](../chronicle/README.md)、[`../chronicle/user-words.md`](../chronicle/user-words.md)（2026-11-19 核验） |
| **所有用户消息都只进 Lead 上下文**：Lead 同时做接收、理解、分类、拆解、派发、验收、深度设计；“慢”工作与“快”工作共享同一上下文 | 团队拓扑（hub）；AGENTS §7.7 默认全部协调经 Lead |
| **机器可读记录已存在但未用于路由**：DSH 共享任务板（task-1..47）、`team/dispatch-log.jsonl`、`.chorus/metrics/events.jsonl`、`.chorus/command-results.jsonl`、`team/trajectory/*.jsonl` | 任务板/目录核验；0013 §2、0014 §5.1 |
| **Chorus 运行时目前只有单 Lead 只读 session**：Command → 单 Lead session → 结果；6 角色 session、审批流、多角色调度未实现（S3-3b-3b 未开始） | `src/runtime/README.md`、`src/daemon/README.md`、plan D28 |
| **Chorus 的 Command 通道不面向“理解用户”**：它把用户命令当只读单轮 prompt，不分类、不追问、不路由到团队成员 | `src/daemon/workspace-brief.ts`、S3-3c 设计 |
| 项目文档已有 overview 类材料，但分散且部分过期：`README.md` 状态段（2026-11-17）、`docs/reference/architecture.md`（草案 v0）、`.chorus/workspace.json`、`arch/*.cvn.yaml`；没有“最后核验时间 + 事实/提案分离”的单一 overview | 本轮阅读核验 |

### 1.3 瓶颈分解

“Lead 负荷爆炸”不是单一问题，至少四个独立成本：

1. **触发耦合**：任何用户消息（一句话口令、长文需求、闲聊反馈）都唤醒同一个 Lead 上下文。上下文被高频重写，深度工作（架构/需求分析）无法积累。
2. **分类成本内化**：每条消息的“准确度/复杂度/风险”判断都消耗 Lead 上下文，且没有沉淀为可复用规则。
3. **转述链失真**：Lead → 下游成员 → 再转述；用户原话经多次概括后丢失限定词（“不要”“先”“只”“暂时”），下游按错误前提执行。
4. **记忆载体混用**：项目状态、用户想法、决策、任务台账混在聊天与若干文档里；谁维护、何时核验、什么算事实没有分工。

因此设计目标不是“再造一个更聪明的 Lead”，而是**把不同上下文经济学的工作拆到不同角色/通道，并让高频、机械的部分不经过 LLM 转述**。

### 1.4 本设计的独立判断（对用户原话中的裁决问题）

用户原话开头把“抄录/overview 这类工作由 todo agent 承担还是新招一个副手”交给我们综合裁决。Lead 已先行决定：**抄录/留痕继续由 todo-curator 承担（task-47）；新副手 slow-leader 只承担低频 overview/架构/需求分析（task-46）**。本设计的独立判断如下（与 Lead 决定一致，但补充两个边界）：

1. **不做二选一，做拆分**：抄录是“高频 + 机械 + 需保真”，慢思考是“低频 + 长上下文 + 需判断”；两者上下文经济学相反，塞进一个 agent 必然有一半做不好。
2. **抄录通道长期应是确定性管道，而不是专设 agent**：机械任务经 LLM 只会引入失真与成本；短期由 todo-curator 人工抄录并记录投递缺口，长期应由脚本/钩子把用户消息直接写入 chronicle（见 §7 P1/P3）。因此**不建议再 spawn 一个“专职抄录 agent”**。
3. **“需求分析/评测”暂不独立成 agent**：当前样本（约 40 轮用户消息）不足以支撑可靠分类器；先做成 slow-leader 下的方法/流程 + 规则库（`docs/requirements/` 待批准），达到 §2.5 的四项门槛后再评估独立 agent。
4. **“快 leader”暂不独立**：Lead 兼任；新增首屏 agent 会多一跳转述，在当前消息量下失真/成本大于收益。先拆“慢”，再按数据决定是否拆“快”。

## 2. 角色与通道设计

### 2.1 四类角色/模块总表

| 角色/模块 | 当前载体 | 触发 | 上下文策略 | 写域 | 核心产出 | 主要失败模式 |
|---|---|---|---|---|---|---|
| **快 leader** | Lead（不新建） | 每条用户消息 | 小：最近 N 条消息 + overview 摘要 + 决策表指针；不加载长设计全文 | 现有 Lead 写域 | 分类、澄清/确认、直通下游、升级慢 leader、任务卡 | 把深设计塞进快上下文；跳过确认直接派发 |
| **慢 leader** | slow-leader（已 spawn） | 里程碑/冲突/新场景/用户点名/Lead 打包请求（低频） | 大而稳：`docs/architecture/overview.md` + 场景决策表 + chronicle 索引 + 相关设计文档 | `docs/design/`、`docs/architecture/`、`docs/slow-leader/`；`docs/requirements/` 待 Lead 批准 | overview、架构/需求分析、场景分类更新、第二意见 | overview 过期；越权替 Lead 派单；重复归档原话 |
| **抄录/留痕通道** | todo-curator（task-47） | 每条用户消息后由 Lead 投递 | 极小：只做机械抄录 + 时间戳 + 来源 ID，不做解读 | `docs/chronicle/`、`docs/working/` | 逐字原话档案、时间轴、回放层 | 迟投/漏投；摘要冒充原话；重复条目 |
| **需求分析与评测模块** | 先为**方法/流程**（slow-leader 起草，Lead 批准），后评估独立 agent | 按 §4 场景表；规则不命中或高风险时 | 场景表 + 评测 rubric + 真实样本；不依赖全量聊天 | 建议 `docs/requirements/`（待批准） | 分类结论、确认问题、验收标准、误分类复盘 | 规则过拟合少量样本；把分类当决策 |

### 2.2 快 leader（当前 = Lead，不另 spawn）

- **职责**：接收用户消息；用决策表做快速分类；能直通的直通；模糊/高风险的上抛确认；把需要慢思考的打包一次交给 slow-leader；维护任务板/派发/验收。
- **不承担**：长文需求的结构化整理（交 todo-curator/slow-leader）、架构取舍的深度论证（交 slow-leader）、逐字抄录（交 todo-curator）、跨模块实现（交 dev）。
- **上下文预算**：常驻 = overview 摘要（≤1 屏）+ 场景决策表 + 当前任务板；不常驻 = 全部历史会话、全部设计文档正文、全部 chronicle 原文。
- **为什么现在不另起一个“快 leader agent”**：新增一个首屏 agent 会多一跳“用户 → 快 leader → Lead/下游”，在消息量不大（当前约每天数条）时，多一跳的失真与成本大于收益；Lead 本人就是当前唯一高频上下文。**先拆“慢”**（低频、可打包），再评估是否拆“快”。

### 2.3 慢 leader（当前 = slow-leader，已 spawn）

- **职责**：维护项目 overview（事实/提案分离）；做架构与需求分析；维护场景分类与评测方法；对关键设计给 Lead 第二意见；识别文档漂移（如 workspace.json 与运行时 roster 不一致）。
- **触发（低频，白名单）**：① 里程碑/阶段切换；② 需求冲突或“判决”类消息；③ 出现决策表未覆盖的新场景；④ 用户点名；⑤ Lead 打包请求（一次请求只带一个主题 + 证据链接）。
- **上下文策略**：慢 leader 的上下文**不跟用户消息更新**；每次唤醒从 `overview.md` + 场景表 + 相关文档重建，写回自己的记忆工作区（`docs/slow-leader/`）。
- **独立记忆工作区**：`docs/slow-leader/` 只存“我读过的、我的立场、待验证项、给 Lead 的意见草稿”；**不复制用户原话全文**（只存 chronicle 条目 ID 与 ≤1 句必要摘录）。
- **失败模式与防护**：overview 过期 → 强制 `last_verified_at` + 来源路径 + 更新触发；越权 → 只产出提议，不派单、不改 todo/AGENTS/代码；变成第二个 Lead → 明确“不接首屏、不逐条回消息”。

### 2.4 抄录/留痕通道（todo-curator，已存在）

- **定位**：**通道而非思考者**。输入是“Lead 投递的原话 + 时间 + 来源”；输出是 `docs/chronicle/user-words.md` 的 append-only 条目。规则、字段、幂等键见 [`../chronicle/README.md`](../chronicle/README.md)（本文不重复定义，避免双源）。
- **关键约束**：原文与 `summary` 严格分离；同一 `(turn, timestamp)` 只记一次；时间缺失写 `unknown`，不伪造；密钥只做标记式脱敏。
- **长期方向**：抄录是机械操作，**最终应由确定性管道（脚本/钩子）承担，而不是长期依赖 LLM agent**；在管道建立前由 todo-curator 人工执行，并记录投递缺口（见 chronicle §“自动投递缺口”）。
- **与慢 leader 的边界**：慢 leader 只读 chronicle，不写、不改、不重复归档。

### 2.5 需求分析与评测模块（先流程，后 agent）

- **现状判断**：用户说的“需求分析/需求评测”当前没有一个 agent 能可靠承担——项目只有约 40 轮用户消息、场景样本不足；直接 spawn 一个“需求分析 agent”会产出大量空转规则。
- **先做流程**：把“准确度 × 复杂度 × 风险”分类、场景表、确认问题模板、验收标准模板、误分类复盘写成文档（建议 `docs/requirements/`），由 slow-leader 起草、Lead 批准、todo-curator 提供原话证据；每条规则必须能指到至少 1 条真实用户消息。
- **再评估独立 agent 的门槛**：① 场景表覆盖 ≥ 20 条真实消息且误分类率可测；② 分类/确认带来的返工减少有证据；③ 独立 agent 的上下文成本低于 Lead 内化成本；④ 有明确的评测 rubric 与回滚（关掉 agent 回到人工分类）。
- **为什么不把它塞进快/慢 leader**：快 leader 没有时间逐条做评测；慢 leader 低频，不能保证每条消息的即时分析。它更像“分类器 + 规则库”，长期应成为**轻量模块/脚本**，而不是新的对话角色。

### 2.6 四种角色不是一个“万能 agent”的拆分

四种工作的上下文经济学相反：

| 工作 | 更新频率 | 需要的上下文 | 合并后的后果 |
|---|---|---|---|
| 首屏路由 | 每条消息 | 短、快、最新 | 被长设计拖慢 |
| 深设计/overview | 里程碑 | 长、稳、跨文档 | 被高频消息不断打断/污染 |
| 抄录 | 每条消息 | 几乎不需要理解 | 引入 LLM 反而失真 |
| 需求评测 | 批量/周期 | 样本 + 规则 | 与首屏实时性冲突 |

因此应按**触发频率 × 上下文稳定性 × 是否需要判断**分角色，而不是按“能力”分角色。

## 3. 消息通道与防失真

### 3.1 通道分层

| 通道 | 名称 | 是否经过 LLM | 用途 | 典型载体 |
|---|---|---|---|---|
| **C0** | 机械直通 | 否（脚本/人工抄录） | 用户原话 → chronicle；时间戳、来源 ID | `docs/chronicle/`（append-only） |
| **C1** | 结构化直通 | 否（读结构化卡） | 任务卡 → dev；命令卡 → 下游；带 write_scopes/验收 | 共享任务板、`.chorus/tasks/board.jsonl`、`.chorus/commands.jsonl` |
| **C2** | 轻量分类 | 规则优先，LLM 兜底 | 判断 intent/准确度/复杂度/风险，决定走 C1/C3/C4 | 决策表（§4.4） |
| **C3** | 深通道 | 是 | Lead ↔ slow-leader 的架构/需求分析、第二意见 | `docs/slow-leader/`、`docs/design/` |
| **C4** | 用户确认 | 是（面向用户） | 模糊/矛盾/高风险的确认问题；不可逆操作授权 | 对话；chronicle 记录用户回答 |

**硬规则**：

1. **无论走哪条通道，用户原话都必须先经 C0 留痕**（或至少同一轮投递），否则后续一切摘要都失去可回放基准；
2. C1 只传结构化字段（任务卡/验收/写域/证据），不传“Lead 对用户话的转述”，避免二次失真；
3. C2 只做“分类 + 置信度”，不替用户补全需求；低置信一律 C4；
4. C3 只在白名单触发（§2.3），且一次打包只带一个主题；
5. 任何不可逆/高风险操作（发版、改 tag、删除、强推、改 schema、对外发布）必须 C4 由用户拍板。

### 3.2 路由规则表

| 消息特征 | 走哪条 | 谁执行 | 延迟预期 | 失败回退 |
|---|---|---|---|---|
| 纯口令（“继续”“确认”“还是 01v1”） | C2 → C1/C4 | Lead | 秒级 | 语义不明 → C4 |
| 明确单步需求（“把 X 文档加一条”） | C2 → C1 | Lead 派 dev/todo-curator | 分钟级 | 写域冲突 → Lead 重排 |
| 多步/长文需求 | C2 → C4（确认要点）→ C3（整理/拆解）→ C1 | Lead + slow-leader | 小时级 | 需求不完整 → 确认清单 |
| 模糊/矛盾/不完整需求 | C4 → 确认后再分类 | Lead（可选 slow-leader 出选项） | 一次往返 | 用户不答 → 标记 `needs-input` 挂起 |
| 架构/优先级/跨域取舍 | C3 | Lead + slow-leader → Lead 拍板 | 天级 | 证据不足 → 交研究/案例 |
| 实现类 | C1 | dev-implementer（+ reviewer） | 按任务 | 失败 → 评审/返工 |
| 抄录/留痕 | C0 | todo-curator（或脚本） | 同轮/当日 | 漏投 → 日检对账 |
| 品牌/视觉 | C1 | 设计小组 | 按任务 | 用户选版 → L6 |
| 版本/发布/权限 | C4 | 用户 + Lead | 人工 | 无授权 → 不做 |

> 说明：C1/C2/C3 的边界在 MVP 阶段由 Lead 人工判断；表中“延迟预期”是目标 SLA，不是已实现能力。

### 3.3 防失真规则（可机器检查的尽量机器化）

1. **原文唯一**：用户原话只存 `docs/chronicle/user-words.md` 一处；`todo/requests.md` 保留“需求处理视角”的记录（沿现状），overview/设计文档只允许摘要 + 指针，不得复制全文；
2. **来源 ID**：每条摘要/决策/任务卡必须能回指 `chronicle 条目 ID` 或 `(turn, timestamp)`；新建任务卡的验收标准里写“需求来源”；
3. **摘要标记**：任何对用户话的改写必须显式标 `summary:`；禁止用摘要替换原文、禁止把“我的理解”写成“用户要求”；
4. **同轮幂等**：chronicle 以 `(turn, timestamp)` 为幂等键；重复投递只核对不改写；
5. **转述链 ≤2 跳**：用户 → Lead → 执行者；禁止“Lead → 中间 agent → 执行者”再转述需求（除非执行者需要领域翻译，且转述必须带来源 ID）；
6. **时间戳**：`YYYY-MM-DDTHH:MM:SS+08:00`；未知写 `unknown`，禁止伪造；时间戳是档案记录手段，不是可选装饰；
7. **记忆不是事实**：慢 leader 的 overview、成员记忆卡、摘要都带“先验证再采信”；与 chronicle/任务板/代码冲突时以源为准。

### 3.4 消息预算与节流

- Lead → slow-leader：**每里程碑 ≤1 次打包请求**（例外：用户点名/严重冲突）；请求必须含“主题 + 证据链接 + 期望产出 + 截止期望”；
- slow-leader → Lead：一次完成，不逐条追问；必须在 `docs/slow-leader/` 留草稿，给 Lead 的回复带“事实/提议/风险/建议”四段；
- todo-curator：只回执（已归档/缺时间/缺原文），不做需求分析；
- 禁止把“每条用户消息都开一次会”当协作；消息本身是成本。

## 4. 需求分类维度与场景分流

### 4.1 分类维度

| 维度 | 取值 | 判据（人工/规则） |
|---|---|---|
| **intent** | 判决/决定、需求、问题、反馈/纠正、想法（未定）、口语指令、闲聊 | 是否有明确动作词（“写入”“改”“做”）、是否要求选择 |
| **accuracy** | 明确 / 模糊 / 矛盾 / 不完整 / 不可核实 | 是否可写出可执行验收；是否与既有事实冲突；是否缺关键限定 |
| **complexity** | 口令（≤1 句）/ 单步 / 多步 / 长文（需整理）/ 跨域 | 涉及文件/模块数、是否需要分解、是否跨写域 |
| **risk/permission** | R0 只读 / R1 可逆写 / R2 不可逆或高影响 / 需用户拍板 | 是否删除/发版/改 schema/对外/花钱/授权 |
| **urgency** | 即时 / 当日 / 可排期 | 用户是否明确“现在/先” |
| **domain** | 现有写域（core/docs/review/design/requirements/architecture） | 与成员 domain 对照 |

### 4.2 形式化（回答“数学上取决于场景集合”）

把用户消息记为 `m`，特征向量 `x(m) = (intent, accuracy, complexity, risk, urgency, domain)`；路由函数

```text
R(x) → (owner, channel, needs_confirm, artifact_type, sla)
```

设计目标是选择场景划分 `P = {S1..Sk}` 与路由 `R`，在**保真约束**（原文必须 C0 留痕；摘要可追溯；风险门禁）下，最小化期望成本：

```text
min  E[ C_route(x) + C_exec(x) + λ·C_delay(x) + ρ·C_distortion(hops) ]
s.t. fidelity = 1（原文可回放且未被改写）
     risk gate：R2/权限类必须 C4 用户确认
```

- `C_distortion(hops)`：转述跳数越多成本越高；这是“消息通道可以绕过 agent 避免失真”的形式化理由；
- **开放世界**：现实场景集合未知且会增长 ⇒ 不追求一次性覆盖；对 `unknown/低置信` 一律走 C4（安全默认），并把新场景加入场景库；
- **评测指标**：误分类率、返工率、确认往返次数、需求达成率（用户是否接受产出）、平均延迟；先手工统计，样本足够后再评估自动分类器；
- **不做**：在样本 < 20 时用 LLM 训练/自动路由；把分类向量当客观真理（人工复核保留）。

### 4.3 场景类别表

| ID | 场景 | 典型例子（本项目） | 分类 | 通道 | 执行者 | 产出 |
|---|---|---|---|---|---|---|
| S1 | 明确口令 | “继续”“确认”“还是 01v1” | 明确/口令/R0–R1 | C2→C1 | Lead/当前 owner | 动作或确认 |
| S2 | 模糊需求 | “再设计一下术语，这个很重要” | 模糊/多步 | C4→C3 | Lead+slow-leader | 确认问题 + 选项 |
| S3 | 长文需求 | 多段设计想法/判决 | 不完整/长文 | C2→C4→C3 | Lead+slow-leader | 结构化要点 + 任务卡 |
| S4 | 矛盾/纠正 | “不是让你自己画，得招聘美工” | 矛盾/反馈 | C4 + C3 | Lead（改规则） | 纠正后的规则/决策 |
| S5 | 架构/优先级 | “快/慢 leader 怎么分”“先做哪个” | 明确/多步/高影响 | C3 | slow-leader → Lead | 分析 + 建议 + 决策 |
| S6 | 实现类 | “加一条 API”“修 F1” | 明确/单步–多步 | C1 | dev-implementer | 代码/测试/证据 |
| S7 | 文档整理/抄录 | “把用户的话抄到文档” | 明确/长文 | C0 | todo-curator | chronicle 条目 |
| S8 | 品牌/视觉 | “图标全圆头” | 明确/单步 | C1 | 设计小组 | 资产 + 评审 |
| S9 | 版本/发布/权限 | “发版”“改 tag” | 明确/R2 | C4 | 用户 + Lead | 授权记录 |
| S10 | 判断/裁决（多因素） | “你来决定 todo 承担还是新招副手” | 明确/跨域/高影响 | C3→C4 | slow-leader 建议 + Lead 拍板 | 独立判断 + 裁决点 |
| S11 | 需要长期跟踪 | “之后还要开发 X” | 明确/跨期 | C2→C1（计划） | todo-curator + Lead | plan 工作项 + 原话归档 |
| S12 | 未知/低置信 | 无法归入以上 | unknown | C4 | Lead（+slow-leader） | 确认问题或挂起 |

### 4.4 分流决策表（可执行 if/then）

```text
1. 若消息含 R2 风险（发版/删/改 schema/对外/花钱） → 必须 C4，用户确认后执行
2. 若 intent=判决 且 影响范围跨域 → C3（slow-leader 独立分析）→ Lead 拍板 → C4 知会
3. 若 accuracy ∈ {模糊, 矛盾, 不完整} → 先 C4 确认问题（≤3 个），确认后再分类
4. 若 complexity ∈ {长文, 多步, 跨域} 且非 R2 → C3 结构化（slow-leader），再由 Lead 拆任务
5. 若 intent=需求 且 可写验收 → C1（任务卡），来源填 chronicle ID
6. 若 intent=口令 且 指向明确（上下文可解析） → C2→C1 直接执行；歧义 → C4
7. 若 intent=反馈/纠正 → 先改规则/文档（C1），并检查是否推翻既有决策
8. 抄录类 → C0（todo-curator/脚本），同轮投递
9. 其余/低置信 → C4 或挂起（needs-input），不静默猜测
```

**规则维护**：每条规则必须有 ≥1 条真实消息证据（chronicle ID/任务 id），并记录误判复盘；无证据规则只能标 `candidate`。

## 5. 文档体系与防漂移

### 5.1 四类文档

| 文档 | 唯一职责 | 写者 | 读者 | 更新频率 | 防漂移机制 |
|---|---|---|---|---|---|
| `docs/architecture/overview.md` | 项目 overview：当前阶段、运行时架构、能力/缺口、团队角色、已知漂移 | slow-leader | Lead、用户、新成员 | 里程碑/阶段切换/月度；事实变化时 | `last_verified_at` + 每节来源路径 + 事实/提案分离 + 变更记录 |
| `docs/requirements/`（**建议新建，待 Lead 批准**） | 场景分类表、分流决策表、评测 rubric、误分类复盘、需求决策记录 | slow-leader 起草、Lead 批准 | Lead、todo-curator、执行者 | 出现新场景/规则修订 | 每条规则有真实消息证据；规则有状态（candidate/active/deprecated）；月度误判复盘 |
| `docs/chronicle/`（已建立） | 用户原话时间戳档案（唯一原文） | todo-curator | 所有人只读 | 每条用户消息 | append-only、幂等键、原文/摘要分离（规则见其 README） |
| `docs/slow-leader/` | 慢 leader 记忆工作区：读过的、立场、待验证、意见草稿 | slow-leader | Lead（只读） | 每次慢触发 | 不复制原话全文；TTL/过期标注；与 overview 冲突时以源为准 |

### 5.2 `docs/architecture/overview.md` 规则

- 只写**已核实事实**，并标“最后核验时间”；提案/计划单独成段并标 `proposal`；
- 每个事实给 workspace 相对路径或核验方式；不复述用户原话（引用 chronicle 条目 ID）；
- 更新触发：S 阶段完成、架构/运行方式变化、团队角色变化、发现文档漂移、月度例行；
- 与既有材料的关系：`arch/*.cvn.yaml` = 图示契约；`docs/reference/architecture.md` = 架构草案（v0，未取代）；overview 是**运行态摘要与导航**，不是新的架构契约；三源冲突时以代码/任务板/chronicle 为准，并登记漂移。

### 5.3 `docs/requirements/` 规则（提案）

- 内容：`README.md`（五段）、`scenarios.md`（场景表）、`triage-rules.md`（决策表）、`evaluation.md`（评测 rubric 与误判复盘）、`decisions.md`（需求裁决链接 todo/decisions）；
- 写者：slow-leader 起草；Lead 批准后生效；todo-curator 只提供原话证据，不写规则；
- 不写代码、不改任务状态、不替代 `todo/` 计划；与 `docs/working/` 的分工：working 存未定想法，requirements 存**已生效/待批准的分类规则**。

### 5.4 `docs/chronicle/` 规则

直接引用 [`../chronicle/README.md`](../chronicle/README.md)，本文不重复定义字段，避免双源。慢 leader 的额外纪律：

- 只读；不追加、不改写、不把原文复制进 overview/设计文档；
- 引用格式：`chronicle:<entry-id>` 或 `(turn, timestamp)` + ≤1 句必要摘录；
- 发现漏投/时间缺失 → 通知 Lead/todo-curator，不自行补写。

### 5.5 `docs/slow-leader/` 记忆工作区规则

见 [`../slow-leader/README.md`](../slow-leader/README.md)。要点：低频触发；只写自己工作区 + overview + 待批准的 requirements 草案；不复制原话；给 Lead 的第二意见必须“事实/提议/风险/建议”四段带来源。

### 5.6 防漂移总规则

1. **单一原文**：原话只在 chronicle；其他文档只能摘要 + 指针；
2. **单一计划**：活跃计划只在 `todo/plan.md`；overview 只引用，不并行维护计划；
3. **单一指标**：指标只在 `.chorus/metrics.yaml`；overview 只写“当前值/来源”，不新造口径；
4. **索引同步**：新增文档同步 `docs/README.md` 与父目录 README（本轮新增 `docs/architecture/`、`docs/slow-leader/` 需 Lead 登记，见 §9 Q7）；
5. **冲突以源为准**：chronicle（原话）> 任务板（状态/证据）> 代码/配置（运行事实）> overview/摘要（导航）；
6. **月度慢审计**：slow-leader 每月对照源文件核验 overview，记录漂移；漂移不修文档而先修源或登记原因。

## 6. 与既有机制的关系

| 既有机制 | 关系 | 不重复做什么 |
|---|---|---|
| `todo/requests.md`（需求解读角色） | 继续记“收到什么、怎么处理”；chronicle 记“原话+时间”；两者互链 | 不把 requests 当原话唯一源，也不在 chronicle 写处理动作 |
| `todo/plan.md` / `decisions.md` | 本设计只产生候选工作项；决策仍由 Lead 登记 | 不新增并行计划/决策表 |
| `team/memory/<member>.md`（0013 前身） | 慢 leader 的个人记忆卡仍可用；`docs/slow-leader/` 是其工作区，不是团队记忆 | 不复制记忆卡全文到 overview |
| 0013 skill/worklog | 场景规则可沉淀为 skill；误判复盘可写 worklog | 不把场景表当 skill 全文抄写 |
| 0014 SE 知识团队 | 本设计的“误分类/返工”可作为案例来源 | 不抢案例库/编码手册的 owner |
| 0009 集体判断 | 慢 leader 第二意见要求“先独立后讨论”；不因 Lead 已有结论而附和 | 不做多声音投票 |
| 0012 壳/daemon 生命周期 | 慢 leader 低频唤醒不依赖壳存活；长期可由 Chorus 定时任务承载 | 不把慢 leader 绑进 UI 生命周期 |

## 7. 分层实现路径

| 阶段 | 内容 | 是否改 DSH | 是否改 Chorus | 依赖 |
|---|---|---|---|---|
| **P0（现在，手动）** | 本设计文档；Lead 按 §4.4 人工分类；todo-curator 抄录（task-47）；slow-leader 手动 overview；约定 C0/C1/C3 规则 | 否 | 否（只文档） | 本文 + Lead 裁决 |
| **P1（轻量通道）** | chronicle 投递清单/SLA + 日检对账；任务卡加“需求来源”字段；场景表/决策表落地 `docs/requirements/`；slow-leader 触发白名单与打包模板；overview 月度核验 | 否 | 否（脚本/模板，另立任务） | P0 + Lead 批准 requirements 目录 |
| **P2（Chorus 内建分类建议）** | Command 屏/新屏显示“建议路由 + 置信度 + 确认问题”；规则引擎（非 LLM 优先）；审计：每条命令记录路由与结果 | 否 | 是（daemon/renderer，S3-3b 后） | P1；Chorus API |
| **P3（角色/通道自动化）** | 慢 leader 定时/事件唤醒；抄录钩子（用户消息 → chronicle）；多角色 session；评测指标入库 | 否（DSH 只提供 session/resume，已有） | 是（S3-3b-3b：6 角色 worker pool/定时任务） | P2；S3-3b-3b；metrics 口径批准 |

**明确判断**：

- **不需要改 DSH**：角色拆分、通道、分类、文档、抄录、路由建议、任务卡字段，全部在团队层/Chorus 层；DSH 只负责 session 与工具。
- **需要 Chorus 运行时**：自动投递/自动分类/推荐路由、慢 leader 定时刷新、多角色并发、路由审计与指标。
- **不建议**：为“抄录”专门 spawn 一个 agent（机械任务，脚本更可靠）；在 S3-3b-3b 前建 6 角色自动路由（运行时能力未就绪）。

## 8. 风险

| 风险 | 表现 | 缓解 |
|---|---|---|
| 角色/通道过度设计 | 消息量不大却维护 4 套流程 | P0 只用手动规则；每条规则必须有真实消息证据；月度删无用规则 |
| 慢 leader 漂移 | overview 与代码/任务板不符 | `last_verified_at` + 来源 + 月度核验；冲突以源为准 |
| 抄录失真 | 摘要冒充原话、漏投 | chronicle 规则（原文唯一/幂等/来源 ID）；日检对账 |
| 分类过拟合 | 少量样本总结出“规则” | 规则带证据与状态；样本 <20 不自动路由；误判复盘 |
| 直通误触发 | 口令绕过确认导致错误执行 | R2/权限类强制 C4；直通后仍留任务卡与证据 |
| 第二意见成本 | 慢 leader 被频繁唤醒 | 白名单 + 每次 ≤1 主题 + 打包模板；不做逐条回复 |
| 团队事实双源 | workspace.json/AGENTS 与运行时 roster 不一致 | overview 记录漂移；Lead 同步（§9 Q8） |
| 隐私/密钥 | 原话/命令含 key | chronicle 脱敏规则；本设计不打印 key |

## 9. 验收标准与待用户/Lead 裁决

### 9.1 验收（P0）

1. 本文获 Lead 确认；`docs/architecture/overview.md` 与 `docs/slow-leader/README.md` 落盘且被 `docs/README.md` 登记（由 Lead 执行）；
2. chronicle 中 turn 40 条目逐字归档、时间戳/来源完整（todo-curator task-47）；
3. 用 §4.4 决策表对 ≥3 条真实用户消息做一次路由演练，记录分类、通道、执行者、结果；
4. overview 在“最后核验时间”下列出事实与来源，至少识别 1 个真实漂移（如 workspace.json vs roster）；
5. 无原话全文被复制到 chronicle 以外的高频文档；
6. slow-leader 对一次关键设计给出“事实/提议/风险/建议”四段第二意见，并被 Lead 记录采纳/拒绝。

### 9.2 待用户/Lead 裁决

| # | 问题 | 本提案建议 |
|---|---|---|
| Q1 | “快 leader”是否要独立 agent？ | 现在不；Lead 兼任。等消息量/延迟数据证明 Lead 顶不住再拆 |
| Q2 | “抄录”长期由 agent 还是确定性脚本？ | 长期脚本/钩子；短期 todo-curator 人工，记录缺口 |
| Q3 | 需求分析/评测何时独立成 agent？ | 先流程（`docs/requirements/`），满足 §2.5 四门槛后再评估 |
| Q4 | 哪些消息允许 C1 直通（不经用户确认）？ | R0/R1 且验收可写；R2/权限类必须 C4；首个版本由 Lead 人工执行 |
| Q5 | slow-leader 触发频率与 SLA？ | 白名单 + 里程碑/冲突/新场景/点名；单次 ≤1 主题，当日给四段意见 |
| Q6 | `docs/requirements/` 是否新建、谁批准？ | 新建；slow-leader 起草、Lead 批准；不新增顶层目录 |
| Q7 | 本文新增的 `docs/architecture/`、`docs/slow-leader/` 是否登记到 `docs/README.md` 与目录组织契约？ | 是，由 Lead 执行（不在 slow-leader 写域） |
| Q8 | workspace.json / AGENTS.md 团队事实是否同步 \+todo-curator、+slow-leader？ | 是，Lead 同步；overview 记录同步前漂移 |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-19 | 初始化提案：单 Lead 瓶颈分解、四类角色/通道、消息通道与防失真、需求分类维度/形式化/场景表/决策表、文档体系与防漂移、分层实现路径、风险与验收、Q1–Q8（slow-leader，task-46）。 |
