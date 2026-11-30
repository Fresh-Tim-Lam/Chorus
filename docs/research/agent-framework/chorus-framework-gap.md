# Chorus 框架现状与缺口：team framework vs agent personal framework

> **用途**：把 Chorus 现有的「团队框架」与「单个 agent 框架」事实、设计、规划分层摊开，对照 DSH 概念，指出做「可编辑 MVP」前必须补齐的缺口；不替用户拍板命名或方案。
> **目标读者**：用户（判断现状与缺口）、Lead（排期与派单）、product-architect / team-architect（建模）、design-lead（视图与编辑面）、后续实现者。
> **关联文档**：[`README.md`](README.md)、[`dsh-harness-concepts.md`](dsh-harness-concepts.md)（DSH 概念与证据）、[`editable-mvp-options.md`](editable-mvp-options.md)、[`../../architecture/team/operating-model.md`](../../architecture/team/operating-model.md)、[`../../architecture/team/contract-owners.md`](../../architecture/team/contract-owners.md)、[`../../architecture/concepts/skill-tool-agent-capability.md`](../../architecture/concepts/skill-tool-agent-capability.md)、[`../../architecture/concepts/task-run-session-workitem.md`](../../architecture/concepts/task-run-session-workitem.md)、[`../../design/0026-agent-workflow-tab.md`](../../design/0026-agent-workflow-tab.md)、[`../../../todo/decisions.md`](../../../todo/decisions.md) D-215 / D-221 / D-276。
> **状态**：现状分析（2026-11-30，agent-framework-mentor，T-0082）；只读现有事实，**不改** `src/`、`todo/`、`decisions`、任务状态、索引。

## 0. 结论摘要

1. Chorus 现在**有大量团队框架事实**（契约、角色、roster、派发、记忆、任务、工具绑定），但它们是**多份文件 + 运行时投影 + 历史流水**的拼合，没有一层统一的「团队定义对象」。
2. Chorus 现在**几乎没有「个人框架定义对象」**：角色规范是文档，记忆卡是历史/提示，工具绑定是 per-agent JSON，model/mode 不在 Chorus 定义里，skill/worklog 仍是规划。单个 agent 的「组成」目前是**读出来的**，不是**声明出来的**。
3. 这与 DSH 的结构相反：DSH 有明确的定义层（preset/persona/config/TeamSpec）与运行态层（session/roster/task/event）。但 DSH **个人框架**（preset/persona/能力组合）没有可编辑 GUI，定义编辑主要靠 bundle patch 与 Creator mode；**团队运行态**有实验性 Team 面板可写 roster/task/message，但没有团队定义 spec 编辑器。
4. 因此「可编辑 MVP」不是「给现有工作流页加编辑」，而是要先回答：**编辑哪一个定义对象、写到哪里、什么时候生效、如何校验/审计/回滚**。这四问不回答，实现必然返工。
5. D-215 的只读边界管的是**工作流页这一个视图表面**；它不禁止另建编辑面。冲突是否发生，取决于 MVP 选择「编辑定义」还是「编辑工作流图」（见 `editable-mvp-options.md`）。

## 1. 分析框架：两层 × 组成轴 × 三层

```text
两层
  team framework      多 agent 团队：成员集合、角色/域、派发、协议、任务、消息、审计
  personal framework  单个 agent：身份、能力、上下文、模型路由、执行策略、工作循环

个人框架的组成轴（建议用于建模，不是命名）
  身份    agent 实例 / 角色模板 / 名字 / 域 / 组
  能力    tools、skills、权限/风险、审批
  上下文  prompt/persona、必读、记忆、会话上下文、压缩策略
  执行策略 model/provider、mode、并行/上限、超时/防护
  工作协议 任务生命周期、消息、验收/证据、交接/退役

三层（必须显式区分，不能互相冒充）
  D 定义层（declare）  想让它是什么：角色规范、manifest、bindings、workspace seed、团队 spec
  R 运行态层（runtime）它现在是什么：DSH session/roster/task、dispatch-log、状态点
  H 历史层（history）  它发生过什么：session log、dispatch audit、memory card、trajectory、evidence
```

> 这套分层不是 Chorus 官方术语，是本目录为讨论「可编辑」而提出的分析工具；是否采用、叫什么，由用户拍板。

## 2. Chorus 现行事实（只列可指到文件的）

### 2.1 团队框架（team framework）

| 对象 | 现行事实 | 载体 / 事实源 | 性质 |
|---|---|---|---|
| 团队契约 | 分层模型、角色表、写域、铁律、派发不变量 L1–L13 | `AGENTS.md` §0.5/§2、`AGENT.md` | 定义层（人写，Agent 只读） |
| 角色目录 | 12 个角色：spec 路径、memoryCard、writeScopes、requiredReads；common reads；missionContract | `team/roles/manifest.json`、`team/roles/README.md` | 定义层（机器目录） |
| 角色规范 | 每个角色的职责、边界、必读、验收、交接 | `team/roles/*.md` | 定义层（文档） |
| 工作区 roster | 8 个 developmentTeam 行（id/name/role/domain/status/source）；1 个 taskTeam `chorus-dev`（12 名成员） | `.chorus/workspace.json` | 定义/运行时之间的 tracked seed（文件自己注明成员变更需同步 AGENTS 与任务板） |
| 运行时 roster | `list_agents` / `team_snapshot` / `agentTeam` projection | DSH 宿主插件（Team 能力） | 运行态层（不在 Chorus 仓库） |
| 派发流水 | append-only：`ts/actor/phase/target/desc`；spawn 带 task/mode，done 带 evidence/verdict；Lead 补 `lead-spawn`/`lead-verdict` | `team/dispatch-log.jsonl`；契约见 `AGENTS.md` §3 | 历史层 |
| 记忆卡 | 每成员一张有界卡：确认事实/失败路径/坑/被推翻假设；注入带「先验证再采信」 | `team/memory/`、`AGENTS.md` §6 | 历史/上下文层 |
| 轨迹 | 结构化工作轨迹（append-only 事件流，不含消息正文） | `team/trajectory/`（DSH 插件物化） | 历史层 |
| 任务板 | 开发团队任务板 = DSH 宿主共享任务系统；产品任务板 = `.chorus/tasks/board.jsonl`（B0-1，双模型） | 任务系统 / `src/tasks/` | 运行态层（双模型） |
| 工具注册表 | 13 个工具（primitive + chorus-wrapped），全部 `verification=declared`；组/细项层级；风险分级；审批绑定时 | `team/tools.json`（`chorus/tool-registry/v2`） | 定义层（declared，未 runtime-verified） |
| per-agent 工具绑定 | 12 个 agent 的权威绑定 + 9 条高风险审批 + append-only 审计 + revisions | `team/agent-bindings.json`（`chorus/agent-bindings/v1`） | 定义层（权威，已 materialized） |
| 契约 owner 登记 | C-01…C-19（契约/事实源/语义 owner/写者/评审/状态）+ D-1…D-8 偏差 | `docs/architecture/team/contract-owners.md` | 提议（临时 v0） |
| 模块 owner | 片区/模块维护责任 | `team/module-owners.md` | 定义层（与 roster 有漂移记录） |
| 团队协议注册表 | `team/protocols.json` **缺失**；`team/plugin-contract.json` v10 已声明 | `team/plugin-contract.json`；DSH `team_protocol_list` 返回 `configured:false` | 定义层（部分缺失） |
| 运行时任务团队契约 | `chorus-dev` 的 mission：职责/边界/必读/写域/验收/交接/授权 | `team/mission-contract.md` | 定义层（active） |
| 团队 spec（可拼装） | **不存在**；没有 `team-spec/v1` 等价文件 | — | 缺口 |
| 组/配额 | AGENTS §2 有「研讨小组」概念，`chorus-dev` 有 12 人名单；Chorus 无 group/quota 运行时对象 | `AGENTS.md` §2、`.chorus/workspace.json` | 概念/规划 |

### 2.2 个人框架（personal framework）

| 组成 | 现行事实 | 载体 | 缺口 |
|---|---|---|---|
| 身份 | 成员名 + role；`agent.id` 在 bindings 中就是成员名 | manifest / workspace.json / agent-bindings | 无稳定实例 id 与可改名映射；role（模板）与 member（实例）未形式化分开 |
| 角色/画像 | role spec 文档（职责/边界/必读/验收/交接） | `team/roles/*.md` | 文档不是组合式 persona；无机器可读 persona 字段 |
| 能力（tools） | per-agent `toolIds` + 审批；role 只作模板 | `team/agent-bindings.json`、`team/tools.json`、manifest | 无编辑面；bindings 是手写/程序写入，无 UI；未 runtime-verified |
| 能力（skills） | 规划：`team/skills/`、生命周期 candidate→…→active | `docs/design/0013`（提议） | 目录不存在 |
| 上下文 | `requiredReads`、common reads、记忆卡、AGENTS/AGENT；DSH 的 `AGENTS.md` 注入 | manifest、memory、context 插件 | 无统一「这个 agent 该看什么」的声明对象；requiredReads 是列表不是依赖图 |
| 模型路由 | 不在 Chorus 定义；由 DSH spawn mode / deployment default / `team/model-overrides.json` 决定 | `team/model-overrides.json`、DSH | role/manifest 无 model/provider/reasoningEffort 字段 |
| mode | 仅出现在 dispatch-log 的 spawn 行；manifest 无字段 | `team/dispatch-log.jsonl` | 不是可编辑定义的一部分 |
| 工作循环 | 无 Chorus 定义；DSH turn/step/round + goal/plan 是宿主能力 | DSH | 无个人工作流/循环的声明或投影（0026 只是看图） |
| 会话 | DSH child session；Chorus runtime 另有三类 session 文件（lead/worker/slow） | `.chorus/runtime/*-session.json`、DSH | 与「个人框架」未建立引用关系 |
| 记忆 | 有界记忆卡 | `team/memory/` | 是历史/提示，不是定义 |
| 验收/证据 | 任务卡 evidence + AGENTS 验收阶梯 | 任务系统 / AGENTS §4 | 未与个人框架定义绑定 |

### 2.3 设计层（已登记、未实现或部分实现）

| 文档 | 内容 | 状态 |
|---|---|---|
| `docs/design/0023` | Agent 状态点显示真实 runtime 状态 | 需求已登记，待评审 |
| `docs/design/0024` | Agent Session 详情：一屏一命令、可证过程 | 需求已登记，多轮用户修订 |
| `docs/design/0025` | Agent 结果层 | 设计 |
| `docs/design/0026` | 工作流页签；D-215 定为只读查看/筛选/缩放 + 点击悬浮详情；不写回、不派发、不冒充 FSM | **D-215 生效；未实现** |
| `docs/design/0027` | Tools 展示（计数/单容器 accordion/悬浮详情） | 设计已多轮修订 |
| `docs/design/0028` | Agent 详情入边/出边语义；D-216 有真实源前隐藏 | 生效约束 |
| `docs/design/0029` | 工具注册表与绑定模型 | 设计，未实现审批流 |

> 关键：`0026` 的「工作流」是**单 Agent + 当前命令的只读投影视图**，不是团队框架编辑器，也不是个人框架定义器。

### 2.4 规划层（尚未实现，不得写成现状）

| 项 | 内容 | 来源 |
|---|---|---|
| 自迭代 MVP 知识学习 | 先学 DSH/agent framework，再定命名；MVP 必须可编辑 | D-276（本目录正在做） |
| 团队技能/工作日志 | `team/skills/`、`team/worklog/`、生命周期与晋升 | `docs/design/0013`（提议） |
| 6 角色任务团队 | D28 未开始 | `docs/architecture/overview.md` §3 |
| 能力注册表 | Capability 名/owner/状态/验收/证据 | `skill-tool-agent-capability.md` Q3（建议 P1） |
| 组织规则机器化 | 任务卡 schema 增 contract owner/并行计数/写域锁 | `operating-model.md` §8.2 |
| 契约 owner 运行时化 | 登记表 → JSON + CAS/lease + 交接事件 | 同上 |
| 团队组织可视化 | 0016 的 Team 屏/图 | 0016 提议 |

## 3. DSH ↔ Chorus 对照

### 3.1 团队框架

| DSH 概念 | Chorus 对应现状 | 差异/缺口 |
|---|---|---|
| Team（root Session 即团队） | `chorus-dev` taskTeam + `developmentTeam` roster（文件） | Chorus 没有运行时 Team 对象；团队是文档 + roster seed + 任务板拼合 |
| roster（SessionId/name/phase/model/domain/group） | `workspace.json` 行 + manifest role + `list_agents` | 四源漂移已登记（contract-owners D-1）；无 group/quota 运行时字段 |
| team task（revision/CAS/blockers/writeScopes/evidence/domain/group/workKind） | DSH 任务板（宿主）+ 产品任务板（JSONL，字段不同） | 双模型字段不一致；writeScopes 均 advisory |
| TeamSpec（纯数据导入导出视图） | 无 | 缺一层可拼装团队规格；`workspace.json` 不是 spec |
| protocol registry | `team/plugin-contract.json` v10；`protocols.json` 缺失 | 协议注册表未配置；行为保持 v8 |
| memory card / trajectory / dispatch audit | `team/memory`、`team/trajectory`、`dispatch-log` | 形态接近；Chorus 的 memory 是 Markdown 卡，不是 DSH 的 authority 段模型 |
| group / domain / quota | AGENTS 研讨小组概念；无运行时 group | 无组配额、无组任务、无 peer mute 等运行时语义 |
| Team UI projection | 无；工作流页只做单 Agent 只读投影 | 团队框架没有可视图，更没有编辑面 |

### 3.2 个人框架

| DSH 概念 | Chorus 对应现状 | 差异/缺口 |
|---|---|---|
| Agent（live 实例） | DSH child session + role 文档 | Chorus 没有「agent 实例对象」，只有成员名 |
| agent preset（组合式定义） | role spec 文档 | 不是组合式、不可机器执行、无 revision |
| persona | role spec 里的文字 | 无 persona 字段/组合 |
| tool registry + scopes + restriction | `team/tools.json` + `agent-bindings.json` | 定义已有；无编辑面、无 runtime 校验 |
| skill | 规划（0013） | 不存在 |
| model route + spawn mode | DSH 决定；Chorus 只在 dispatch-log 记 mode | 不在个人框架定义里 |
| session/turn/step/round | DSH；Chorus 只存 runtime session 文件 | 无个人工作循环模型 |
| goal / plan mode | 宿主能力，Chorus 未使用 | 未纳入框架 |
| context（AGENTS.md/注入/压缩） | `requiredReads` + 记忆卡 + AGENTS | 无统一上下文来源声明 |
| memory card | `team/memory` | 是历史/提示，不是定义 |
| subagent / workflow | DSH 宿主能力 | 未在 Chorus 框架中建模 |

## 4. 缺口清单（按对可编辑 MVP 的阻塞程度）

| # | 缺口 | 证据 | 对 MVP 的影响 |
|---|---|---|---|
| G1 | **没有统一的个人框架定义对象**：role/memory/bindings/model/mode 分散在 5+ 文件，无单一 schema | manifest、agent-bindings、dispatch-log、workspace.json | 编辑器不知道编辑谁、写到哪 |
| G2 | **定义/运行态/历史三层混用**：workspace.json 自称 tracked seed 又要同步 AGENTS；dispatch-log 既像流水又被当审计 | workspace.json notes、AGENTS §3 | 编辑定义会与运行时/历史冲突 |
| G3 | **role（模板）与 member（实例）未分开**：agent.id = 成员名；名字可变（DSH 允许 rename） | agent-bindings 键、DSH roster name 可变 | 改名/换人会让绑定与审计错位 |
| G4 | **写域只是 advisory**：manifest/writeScopes、DSH writeScopes 都不是锁；B0-3 未实现 | AGENTS L1、operating-model §4.1 | 编辑团队写域不会真正改变并发安全 |
| G5 | **无 per-agent 能力编辑面**：bindings 是 JSON + writer API，无 UI/校验/审批流 | 0029、agent-bindings | 可编辑 MVP 的能力编辑只能先做声明 |
| G6 | **无 model/provider/mode 定义字段**：model 由 DSH 解析，mode 只在 dispatch-log | manifest、model-overrides | 「编辑个人框架」无法表达模型策略 |
| G7 | **无 skill/worklog 资产**：0013 仍是提议，目录不存在 | skill-tool 文档 §3.3 | 个人框架缺少「程序性知识」维度 |
| G8 | **无个人工作流/循环模型**：0026 只是看图的只读投影，不是定义 | 0026、D-215 | 「可编辑工作流」缺被编辑的对象 |
| G9 | **D-215 只读与可编辑需求未裁决**：工作流页只读；MVP 要可编辑 | D-215、D-276 | 选错表面就会直接违反现行决策 |
| G10 | **团队协议注册表缺失**：`team/protocols.json` 未配置 | plugin-contract v10、DSH 工具返回 configured:false | 团队协议仍只在文档里，不可机器校验 |
| G11 | **任务板双模型 + 宿主资产**：DSH 任务板不是 Chorus 资产；产品板字段不同 | task-run-session-workitem §2.3 | 团队框架的任务维度没有单一事实源 |
| G12 | **无团队 spec（可拼装规格）**：无 `team-spec/v1` 等价物 | DSH TEAM-SPEC；Chorus 无对应文件 | 「编辑团队」没有声明式落点 |
| G13 | **定义层变更无统一门禁/审计/回滚**：只有 tool binding writer 有审计 | agent-bindings writeAuditRollback | 编辑定义可能绕过 R1/L10 |
| G14 | **「declared vs verified」只在 tools 域落实**：框架视图没有统一的 honest states | 0029 honestStates、0027 | 框架编辑器容易把声明画成运行事实 |

## 5. 对「可编辑 MVP」的直接约束（从缺口推出，不是方案）

1. **必须先选定义对象**：团队 spec、个人 spec、还是两者同源；不然只能做「看起来能编辑」的表单。
2. **必须声明生效范围**：只改声明（供导出/下次 spawn）/ 改下次 spawn / 改当前运行态。DSH 的现成规律是「定义变更只影响之后创建的 Agent，model 在 Session 创建时固定」——可参考，但要由用户确认 Chorus 是否接受。
3. **必须给定义层配 revision + 校验 + 门禁 + 审计 + 回滚**，否则违反 L10/L13 的精神，且无法证明编辑安全。
4. **必须保留三层诚实标签**：declared / runtime-verified / unknown / failed；编辑预览不得声称运行事实。
5. **D-215 不能被静默绕过**：要么另建编辑面（D-215 不动），要么显式 amend/supersede D-215（需用户拍板，不能由 Agent 代替）。

## 6. 不由本目录裁决的事

- 术语选型（框架/编排/组装/配置/蓝图/预设……）——由用户拍板；
- 是否 supersede / amend D-215——用户拍板，且需另行登记决策；
- MVP 的实现顺序与任务拆分——Lead 与 role owner；
- 是否引入统一 agent 实例 id、是否把 role 与 member 形式化分开——product-architect / team-architect 建模后再定；
- 团队协议注册表的具体条目与 enforcement——Lead + team-architect，不属本目录。

## 变更记录

| 日期 | 变更 | 作者 |
|---|---|---|
| 2026-11-30 | 首版：两层 × 三层分析框架、Chorus 事实/设计/规划、DSH 对照、G1–G14 缺口、对可编辑 MVP 的约束 | agent-framework-mentor（T-0082） |
