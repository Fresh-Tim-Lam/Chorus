# 用户原话时间戳档案（user-words）

> **用途**：逐字记录用户原话与时间；append-only。规则见 [`README.md`](README.md)。
> **目标读者**：用户、Lead、todo-curator、需要回溯需求来源的成员。
> **状态**：现行（2026-11-19 建立；3 条回填 + 1 条逐字 turn 40）。
> **关联**：[`README.md`](README.md)、[`../../todo/requests.md`](../../todo/requests.md)（需求处理视角）、[`../working/ideas.md`](../working/ideas.md)。

**阅读规则**

- 原话以 ` ```text ` 代码块为字节级原文（Markdown 渲染可能折叠连续空格，以代码块为准）；带 `verbatim_sha256` 的条目可用该哈希核对原文是否被改动；
- `summary:` 只是导航，不是原话；`timestamp: unknown` 表示精确时刻不可考，`date_known` 仅为日期；
- 新条目追加在末尾；更正不覆盖原文，另起 `## 更正` 条目并用 `supersedes:` 指向旧条目；
- 密钥/凭据只允许 `[REDACTED:<type>]` 标记，并写 `redaction: true`。

---

## U-20261118-01 · timestamp: unknown · 2026-11-18 · 单 agent skill 沉淀与日志撰写机制

- timestamp: unknown
- date_known: 2026-11-18
- timestamp_source: 原始发送时刻未记录；日期来自 `todo/requests.md` 2026-11-18「单 agent skill 沉淀与日志撰写机制」节
- timezone: Asia/Shanghai
- source: user → Lead（task-42）→ `todo/requests.md`
- turn: unknown
- status: backfilled-time-unknown
> 原文（逐字，含空格/标点）：
```text
后续还要开发 单agent skill沉淀、日志撰写机制，一方面可以辅助团队组织 、一方面可以总结、积累经验，
```
- summary: 用户要求后续开发单 agent skill 沉淀与日志撰写机制，服务团队组织与经验积累。
- tags: [skills, worklog, requirements]
- evidence: [`todo/requests.md` 2026-11-18 节](../../todo/requests.md)；`docs/design/0013-agent-skill-and-worklog.md`

---

## U-20261119-01 · timestamp: unknown · 2026-11-19 · 软件工程知识团队

- timestamp: unknown
- date_known: 2026-11-19
- timestamp_source: 原始发送时刻未记录；日期来自 `todo/requests.md` 2026-11-19「软件工程知识团队」节
- timezone: Asia/Shanghai
- source: user → Lead（task-44）→ `todo/requests.md`
- turn: unknown
- status: backfilled-time-unknown
> 原文（逐字，含空格/标点）：
```text
进todo: 除了调研论文的研发团队， 还得有懂开发协作流程的软件工程知识的团队，专门对事例进行分析，然后内部研讨系统的分析方法，服务于我们的基准、实验等基础设施
```
- summary: 用户要求在论文研究团队之外，另建软件工程知识团队分析事例、研讨方法，服务基准/实验基础设施。
- tags: [requirements, se-knowledge-team, benchmarks]
- evidence: [`todo/requests.md` 2026-11-19 节](../../todo/requests.md)；`docs/design/0014-software-engineering-knowledge-team.md`

---

## U-20261119-02 · timestamp: unknown · 2026-11-19 · 团队架构可视化 + AOCI 给 Chorus 配

- timestamp: unknown
- date_known: 2026-11-19
- timestamp_source: 原始发送时刻未记录；日期来自 `todo/requests.md` 2026-11-19「团队架构可视化 + AOCI 给 Chorus 配」节
- timezone: Asia/Shanghai
- source: user → Lead（task-45）→ `todo/requests.md`
- turn: unknown
- status: backfilled-time-unknown
> 原文（逐字，含空格/标点）：
```text
写入todo:   chorus里面的团队需要架构可视化 可以基于covenant魔改；   AOCI可以给chorus配
```
- summary: 用户要求把 Chorus 内部团队架构可视化（可基于 Covenant 魔改）写进 todo，并授权给 Chorus 配置 AOCI。
- tags: [visualization, covenant, aoci, requirements]
- evidence: [`todo/requests.md` 2026-11-19 节](../../todo/requests.md)；`docs/design/0016-architecture-visualization-in-chorus.md`、`docs/design/0017-aoci-chorus-bootstrap.md`

---

## U-20261119-03 · 2026-11-19T09:11:03+08:00 · 快慢 leader 分工与需求分析通道（判决）

- timestamp: 2026-11-19T09:11:03+08:00
- timezone: Asia/Shanghai
- source: turn 40 / user via lead
- turn: 40
- status: verbatim
- verbatim_sha256: 82936192b809fef3759d2b1be9ba09d630f056c0781877ecdd28cf149d3ee6b4
- verbatim_provenance: Lead 2026-11-19 投递；与 DSH 会话记录核对（记录中多空格以 `·`(U+00B7) 显示，还原为半角空格后与投递逐字一致）；sha256 基于还原文本
> 原文（逐字，含空格/标点；字节级以 text 块为准）：
```text
判决：以下内容你来（综合多方因素）决定由todoagent承担还是新招一个副手： 我需要一个通道/agent专门把用户的话抄录到一个文档，留痕（打时间戳，注意时间戳是一个重要的档案记录手段），记住用户的思想，然后保持一个了解项目overview的状态，这个工作我不知道如何用自然语言抽象；   chorus设计： 这个是dsh无法解决的痛点，所有内容只能lead编排和触发，扼杀了很多智能，leader负荷爆炸，  首先用户的话有准确程度的区分，有复杂程度的区分，  定义一些agent，消息通道（可以绕过agent避免浪费或者消息失真） 首先是面向首屏的agent， 这是和用户沟通的主要通道，上下文变换很快，我称之为快leader， 这有不利的点， 所以我们需要慢leader，  不被频繁地触发（意味着上下文更新）， 同时保持对项目大体设计的认识，这个人可以有专门的文档文件夹作为工作区自行维护记忆，     我们还需要需求分析  需求评测，  这个分类讨论情况有点繁杂，  数学上这个的设计可能取决于 现实场景的种类的集合， 而我们还要给这个”模块" 做抽象和设计， 使得能够高效处理各种情况， 比如有的需求模糊需要 反馈确认分析，  有的需求很长需要整理，  有的命令式口令只需要超轻量LLM判别或者直接打通到下游触发工作等等，  所以本项目必须系统化，规范化，体系化一个文档文件夹对各种业务场景进行分析， 才能帮助继续工作抽象
```
- summary: 用户把「抄录/留痕通道 + 项目 overview 维持 + 快 leader（高频对话）/慢 leader（低频、维护项目设计记忆）+ 需求分析与评测模块化 + 业务场景文档体系」的职责划分，判决给 todoagent 或新副手（由 todo-curator 综合决定）；核心痛点是所有内容只能由 Lead 编排触发，扼杀智能、Lead 负荷爆炸；需求需按准确度/复杂度分类，并定义消息通道与场景化处理（模糊需反馈确认、长需求需整理、口令式直达下游）。
- tags: [leadership, requirements, channels, chronicle]
- evidence: Lead 投递原话 2026-11-19（task-47）；时间戳 `2026-11-19T09:11:03+08:00`、source=`turn 40 / user via lead` 由 Lead 提供；逐字校验用 metadata `verbatim_sha256`

---

## U-20261119-04 · timestamp: unknown · 2026-11-19 · 人-agent 沟通规范（快 leader 人话输出）

- timestamp: unknown
- date_known: 2026-11-19
- observed_event_time: 2026-11-19T09:47:26.831+08:00（会话记录事件时间，**非用户端发送时刻**，仅作证据）
- timestamp_source: DSH 父会话记录 `session-ddd67ecf-87c1-4b36-8a5c-c28d404d248d` idx 7740（`user/message`，`time=1795052846831`）；Lead 投递时未采样精确发送时间，故主字段保持 `unknown`
- timezone: Asia/Shanghai
- source: turn 42 / user via lead（turn 号由父会话中下一条 assistant 记录的 `turn` 字段核实）
- turn: 42
- status: verbatim
- verbatim_sha256: 372ddba676dc92cbfaf2ae2faa2c1f2416e3384f30428d8ee7a94c3d9b766044
- verbatim_provenance: 原文取自 DSH 父会话记录（该条无 U+00B7 空格显示编码），与 Lead 投递/task-50 描述逐字比对一致（139 字符）；sha256 基于该原文
> 原文（逐字，含空格/标点；字节级以 text 块为准）：
```text
另外， 人-agent沟通规范，不能像对待agent一样和人会话，这就体现出  快leader的作用（因为把话说好可能快速冲击上下文，不过这就是他的定位）， 他得把向agent汇报的话讲清楚， 不把内部的黑话带上来，比如   字母+数字代号，  得思考怎么说，这是一门skill
```
- summary: 用户要求建立「人-agent 沟通规范」：不能像对 agent 一样对人说话；快 leader 负责把向 agent 汇报的内部内容翻译成人话（去掉字母+数字代号等黑话），这本身是一门需要练习的 skill。
- tags: [human-communication, fast-leader, skill, requirements]
- evidence: `docs/design/0019-human-facing-communication-skill.md`、`docs/requirements/human-communication.md`；Lead 投递（task-50）；DSH 父会话记录（见 `timestamp_source`）

---

## U-20261119-05 · timestamp: unknown · 2026-11-19 · 多层记忆兜底与慢 leader 指引（设计输入）

- timestamp: unknown
- date_known: 2026-11-19
- observed_event_time: 2026-11-19T10:00:08.897+08:00（会话记录事件时间，**非用户端发送时刻**，仅作证据）
- timestamp_source: DSH 父会话记录 `session-ddd67ecf-87c1-4b36-8a5c-c28d404d248d` idx 7914（`user/message`，`time=1795053608897`）；Lead 投递时未采样精确发送时间，故主字段保持 `unknown`
- timezone: Asia/Shanghai
- source: turn 44 / user via lead（turn 号由父会话中下一条 assistant 记录的 `turn` 字段核实）
- turn: 44
- status: verbatim
- verbatim_sha256: 3daef73d4e8b1d014f1638a62fc3549846c4d56a996af5808982dbb6ab813c9c
- verbatim_provenance: 原文取自 DSH 父会话记录（该条无 U+00B7 空格显示编码），与 Lead 投递/task-52 描述逐字比对一致（135 字符）；sha256 基于该原文
> 原文（逐字，含空格/标点；字节级以 text 块为准）：
```text
提示“架构设计是多层次的，快leader遗忘的细节，应该有各种设计兜底，比如快leader自己的记忆库(怎么设计，是否冗余？），或者和慢leader沟通，让慢leader协助（这样是否引入多一层消息传递，为了避免，慢leader给出指引，快leader深入团队进行工作）
```
- summary: 用户提出架构补充：架构设计是多层次的，快 leader 会遗忘细节，需要多层兜底——快 leader 自己的记忆库（如何设计、是否冗余），或与慢 leader 沟通求助（是否引入多余消息传递；为避免，让慢 leader 给指引、快 leader 深入团队工作）。这是 0020（多层记忆 + 慢 leader 指引）的设计输入。
- tags: [memory, fast-leader, slow-leader, architecture, requirements]
- evidence: `docs/design/0020-layered-memory-and-slow-leader-guidance.md`（slow-leader 产出中，task-51）；Lead 投递（task-52）；DSH 父会话记录（见 `timestamp_source`）

---

## U-20261121-01 · timestamp: unknown · 2026-11-21 · 协议/规范类型与必读触发（原话存档）

- timestamp: unknown
- date_known: 2026-11-21
- timestamp_source: Lead 投递（task-169）未提供精确时刻；本次在 DSH 会话记录中未检索到独立副本，故主字段保持 `unknown`，不伪造
- timezone: Asia/Shanghai
- source: user via lead（当前用户回合，由 task-169 转交）
- turn: unknown
- status: verbatim
- verbatim_sha256: 7441a16c60d58e081f2fe581a41435bfc505b6643557e9e6c27082eb8ac28064
- verbatim_provenance: 逐字取自任务 task-169 描述中的用户原话引用；已与 DSH 记录中该任务描述副本逐字比对一致（240 字符，sha256 相同）；记录中未检索到独立的用户消息条目，故无更早的时间戳可采信
> 原文（逐字，含空格/标点；字节级以 text 块为准）：
```text
协议（我也不知道这叫规范好还是叫协议，还是各有区别）应该存在类型区分，目前我能想到有通信协议、类型事件协议，分别在通信之前、启动这些事件之前按照协议读；各种agent参与，组建不同通信（可能从开始到结束，可能不是贯穿始终，可能有时序关系，可能看情况才出现），触发不同事件（可能从开始到结束，可能不是贯穿始终，可能有时序关系，可能看情况才出现）构成复杂的团队行为，里面的各种触发都有形形色色的必读要求（mvp设计暂时强制必读）； 当然，如果必读的频率要求宽松，当然可以设计更长的长度
```
- summary: 用户提出协议/规范需要类型区分（如通信协议、事件协议，分别在通信/事件启动前按协议读）；agent 参与使通信与触发形态复杂（贯穿/非贯穿、时序、按情况出现），带来形形色色的必读要求；MVP 暂时强制必读，频率要求宽松时可设计更长篇幅。
- tags: [agent-protocol, pre-read, requirements]
- evidence: `todo/requests.md` 2026-11-21 节；Lead 投递（task-169）

---

## U-20261122-01 · timestamp: unknown · 2026-11-22 · Memoria 知识点索引 × AOCI（纳入 todo 待实验）

- timestamp: unknown
- date_known: 2026-11-22
- observed_event_time: 2026-11-22T09:17:02.553+08:00（会话记录事件时间，**非用户端发送时刻**，仅作证据）
- timestamp_source: DSH 父会话记录 `session-ddd67ecf-87c1-4b36-8a5c-c28d404d248d`（`user/message`，`time=1795310222553`）；Lead 投递未采样精确发送时间，故主字段保持 `unknown`
- timezone: Asia/Shanghai
- source: turn 219 / user via lead（turn 号由父会话中下一条 assistant 记录的 `turn` 字段核实）
- turn: 219
- status: verbatim
- verbatim_sha256: 07f9bb845cf63ac0137768d7923c74d2f8e51a57dca5ee87c57bdb2617bce2d9
- verbatim_provenance: 原文取自 DSH 父会话记录（80 字符，无 U+00B7 编码）；Lead 投递版本在中文与拉丁词之间含 8 处空格（共 88 字符），去除空格后与本条逐字一致；**档案以用户原始消息为准**
- relay_note: Lead 投递版本（task-199）=「虽然 memoria 的 markdown 是面向知识库……和 aoci 结合起来……」，差异仅为排版空格，不改变文字
> 原文（逐字，含空格/标点；字节级以 text 块为准）：
```text
虽然memoria的markdown是面向知识库，但是它的知识点索引机制我觉得有助于agent高效阅读，这一点是可以和aoci结合起来的，纳入todo后续做实验
```
- summary: 用户认为 Memoria 的 markdown 虽面向知识库，但其知识点索引机制有助于 agent 高效阅读，可与 AOCI 结合；纳入 todo 后续做实验（不立即实现）。
- tags: [memoria, aoci, agent-reading, experiment, requirements]
- evidence: `todo/requests.md` 2026-11-22 节；`todo/plan.md` BKL-01；Lead 投递（task-199）；DSH 父会话记录（见 `timestamp_source`）

---

## U-20261122-02 · timestamp: unknown · 2026-11-22 · Memoria 阅读栈 AGPL 风险由用户承担

- timestamp: unknown
- date_known: 2026-11-22
- timestamp_source: Lead 投递（task-206）未提供精确时刻；DSH 会话记录中仅检索到 Lead 转述副本，未检索到独立用户消息记录，故主字段保持 `unknown`，不伪造
- timezone: Asia/Shanghai
- source: user via lead（当前用户回合，task-206 转述）
- turn: unknown
- status: verbatim
- verbatim_sha256: 192ea092cc298326be63eddcc5f2ef52ff4bb3ae11a1210243b24c8bdb638374
- verbatim_provenance: 逐字取自 task-206 描述/Lead 转述引号内文本；无独立用户消息副本可交叉核对；sha256 基于该原文
> 原文（逐字，含空格/标点；字节级以 text 块为准）：
```text
agpl这个我都说了不用管因为这个是我自己的项目，得想办法记住
```
- summary: 用户明确 Memoria 阅读栈的 AGPL/许可风险“不用管”，因为这是用户本人的项目；要求“想办法记住”这一风险接受，后续不再反复以 AGPL 阻塞。
- tags: [agpl, license, memoria, risk-acceptance, requirements]
- evidence: `todo/decisions.md` D-107；`docs/architecture/memoria-markdown/preview-and-citation.md` §1；`todo/plan.md` BKL-01；Lead 投递（task-206）

---

## 索引（按入库顺序）

| ID | 时间 | 标签 | 状态 |
|---|---|---|---|
| U-20261118-01 | unknown（2026-11-18） | skills, worklog | 回填 |
| U-20261119-01 | unknown（2026-11-19） | se-knowledge-team | 回填 |
| U-20261119-02 | unknown（2026-11-19） | visualization, aoci | 回填 |
| U-20261119-03 | 2026-11-19T09:11:03+08:00 | leadership, requirements | **逐字（turn 40，sha256 已记）** |
| U-20261119-04 | unknown（date_known 2026-11-19；observed 09:47:26.831） | human-communication, skill | **逐字（turn 42，sha256 已记）** |
| U-20261119-05 | unknown（date_known 2026-11-19；observed 10:00:08.897） | memory, fast/slow-leader, architecture | **逐字（turn 44，sha256 已记）** |
| U-20261121-01 | unknown（date_known 2026-11-21） | agent-protocol, pre-read, requirements | **逐字（sha256 已记）** |
| U-20261122-01 | unknown（date_known 2026-11-22；observed 09:17:02.553） | memoria, aoci, agent-reading, experiment | **逐字（turn 219，sha256 已记）** |
| U-20261122-02 | unknown（date_known 2026-11-22） | agpl, license, memoria, risk-acceptance | **逐字（sha256 已记）** |
