# Pre-Read 最小术语表（MVP v1.3）

> **用途**：固定 Chorus Agent Pre-Read 在 MVP 使用的**最小术语集（5 个）**；按用户 task-171 拍板：**“规范和协议统称为协议”**，不再把 Norm 作为独立名词；只保留必要子类型（通信/事件/生命周期）。已拍板 **skill/经验不拆独立层（task-172）**；**协议分类为多维、启动事件/触发事件定义见 task-173**。每项给**唯一推荐名称**与**禁用同义词**，并划清与 Decision / Intent Contract / Contract 的边界。
> **目标读者**：Lead、用户、dev-implementer、dev-reviewer、design-lead（UI 文案）、team-architect、所有写文档的人。
> **关联文档**：[`README.md`](README.md)、[`pre-read-gate.md`](pre-read-gate.md)、[`pre-read-protocols.md`](pre-read-protocols.md)（Protocol 定义/摘要/多维判定/例子）、[`pre-read-disable-request.md`](pre-read-disable-request.md)、[`../concepts/protocol-contract-spec.md`](../concepts/protocol-contract-spec.md)（Spec/Contract/Protocol 权威定义）。
> **状态**：术语表 v1.3（2026-11-21，product-architect，task-171/172/173）；**已拍板**（task-170 固定最小名词 + task-171 统一“协议”、收敛 Norm + task-172 不拆 skill/经验层；task-173 多维判定/启动事件定义）。新增/改名需用户/Lead 拍板并更新本表与索引。

## 1. 五个 MVP 术语（唯一推荐 + 禁用同义词）

> 写法纪律：**英文术语为规范名**（代码/事件/文档标题用），中文为**显示名**；同一概念只允许一个规范名；禁用同义词不得用于规范/字段/事件名。

| # | 规范名（英文） | 中文显示名 | 定义（MVP） | 禁用同义词（不得用于规范/字段/事件） |
|---|---|---|---|---|
| 1 | **Pre-Read Gate** | 预读门 | 每个 agent 的执行前门禁机制：配置 + 触发点 + 投递 + 证据；**不是**一个配置项或一次阅读 | 必读开关、阅读门、强制阅读、前置阅读、Read Gate、pre-read 开关、阅读审批 |
| 2 | **Reading Set** | 阅读集 | 某次触发要投递的必读内容集合（Protocol / 文件 / Intent revision 等）；由配置与触发规则计算 | 必读清单、必读项、白名单、阅读包、required reads、reading list、阅读列表 |
| 3 | **Protocol** | 协议 | **MVP 统一上位词**：所有“必读的规范与交互规则”统称协议；内容形态可为**规范类**（描述应该怎样，如 AGENTS/conventions）或**交互类**（通信/事件/生命周期）；必须带 hash + 版本化摘要（见 [`pre-read-protocols.md`](pre-read-protocols.md)） | **Norm（不再是独立名词）**、规范、规范文件、规范文档、标准、规则、spec（pre-read 语境）、policy、流程协议、接口协议、协议文档 |
| 4 | **Read Evidence** | 读取证据 | 一次门禁尝试的**可审计投递证明**：Protocol/摘要版本/hash、bytes、是否截断、策略、时间；只证明投递，不证明理解 | 阅读记录、已读证明、回执、read log、阅读日志、确认已读 |
| 5 | **Disable Request** | 关闭请求 | agent 请求关闭自己 Pre-Read Gate 的**唯一合法方式**；复用 Runtime Decision Request，经用户审批生效 | 自关、关闭申请、关闭开关、disable、停用 gate、关闭审批、豁免申请 |

**Protocol 的必要子类型（固定，不单独算术语）**：
- **CP**（Communication Protocol，通信协议）：管**交互信封**——消息类型、寻址、顺序、ack/超时、升级、格式/脱敏；通信前读。
- **EP**（Event Protocol，类型化事件协议）：管**事件载荷/契约**——kind/schema/version/幂等/消费契约；事件前读。
- **LP**（Lifecycle Protocol，生命周期协议）：管**状态转换**——spawn/claim/start/complete/retire/handoff；转换前读。
- 引用必须写 `CP/EP/LP`；“规范类内容”写 `Protocol（规范类）`，不写 Norm。

## 2. 与既有概念的边界（不得混称）

| 既有概念 | 关系/边界 | 在本目录的写法 |
|---|---|---|
| **Contract（契约）** | 多方**承诺**；Protocol 是 MVP 的必读上位词，但不等同 Contract | 引用写 `Contract（团队）` / `Contract（意图）` |
| **Spec（规范）** | 概念目录指“描述性规范”；MVP 将其收进 **Protocol（规范类）**，不单列术语 | 文档/代码用 `Protocol（规范类）`；与概念目录对话时可注“≈ Spec” |
| **Protocol（协议）** | 沿用概念目录“交互规则”定义；MVP 再收进规范类内容，作为上位词 | 必须写 `Protocol` + 子类（CP/EP/LP）或 `Protocol（规范类）`；不再用 Norm |
| **Intent Contract** | 用户确认的范围/验收契约；可读其 revision，但**读 ≠ confirm** | 写 `Intent Contract`；不得用“确认”指 pre-read 通过 |
| **Runtime Decision Request** | 现有 `/api/decisions` 的待拍板对象；Disable Request 复用它 | 首次写 `Disable Request（Runtime Decision Request）`，后文用 `Disable Request` |
| **Decisions 屏 / 拍板看板** | 现有 UI；**不是新 board**；Disable Request 显示在同一看板 | 写 `Decisions 屏`；禁止新造 “Disable Board / 关闭看板” |
| **Read/读取** | 只表示“内容被投递进上下文”；不表示“理解/掌握” | 写 `Read Evidence` 或“读取（投递）”；不得写“已学会/已确认理解” |
| **Skill / 经验（非术语）** | **已拍板（task-172）：MVP 不拆独立层**；必需流程知识写 `Protocol（规范类）`；经验只作 L2 提示，不进 Reading Set、不能替代协议；skill 保持宿主/团队外部能力，P1 有证据再拆 | 不把 skill/经验列为 Protocol 子类或 Reading Set 成员；需要时写“Protocol（规范类）/经验提示（非必读）” |
| **Start Event（启动事件，解释性非术语）** | 生命周期转换中**创建/进入新 run/session/工作回合**的那一类（claim 后开始工作、run_start、新 work turn、恢复后继续工作）；触发 LP/start；**不是“读规范事件”**，也不等于所有生命周期转换（complete/retire/handoff 不是 start） | 写 `Start Event` 或“启动转换”；禁止“读规范事件/开始读事件/启动读事件” |
| **Trigger Event（触发事件，解释性非术语）** | 任何导致 gate attempt 的条件（唤醒/压缩/通信/状态转换等）；它触发读，但**读不是事件类型**；trigger 不等于 start | 写 `Trigger Event`；禁止把“触发”与“开始”混用 |

## 3. 正误对照

| 场景 | 正确 | 错误（禁用） |
|---|---|---|
| 描述机制 | “worker 的 Pre-Read Gate 在 claim 前触发” | “worker 的必读开关打开了” |
| 描述内容 | “本任务的 Reading Set 含 Protocol（规范类）:AGENTS 与 CP:team-comm v1.0” | “必读清单/白名单包含规范” |
| 描述规范类 | “Protocol（规范类）:AGENTS，hash+摘要 v2” | “Norm/规则/spec 文件” |
| 描述协议 | “EP:task-events v1.0” | “事件规范/协议文档” |
| 描述证据 | “Read Evidence 记录 Protocol hash/摘要版本/truncated” | “已读回执/阅读记录” |
| 描述关闭 | “agent 发 Disable Request，pending 仍强制，用户 approve 后关闭” | “agent 自己关了 gate / 关闭申请” |

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-21 | v1.0 | 首版（task-170）：6 个 MVP 术语（含 Norm） | product-architect |
| 2026-11-21 | v1.1 | task-171：按用户拍板“规范和协议统称协议”，收敛 Norm 独立名词；术语收敛为 5 个（Pre-Read Gate/Reading Set/Protocol/Read Evidence/Disable Request）；Protocol 定义含规范类+CP/EP/LP；更新边界/正误/禁用词 | product-architect |
| 2026-11-21 | v1.2 | task-172：新增“Skill/经验（非术语）”边界行——**MVP 不拆独立层已拍板**：流程知识写 Protocol（规范类）、经验只作 L2 提示不进 Reading Set、skill 外部能力 P1 再拆 | product-architect |
| 2026-11-21 | v1.3 | task-173：新增“Start Event（启动事件）”“Trigger Event（触发事件）”解释性边界行——启动=生命周期转换（创建/进入新 run/session/工作回合），不是“读规范事件”；触发≠开始；协议分类为多维，Reading Set 取并集 | product-architect |
