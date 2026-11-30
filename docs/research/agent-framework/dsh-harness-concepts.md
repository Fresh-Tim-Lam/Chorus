# DSH Harness 概念表（agent / team / task / event 的定义与生命周期）

> **用途**：把 DeepSeek Harness（下称 DSH）里与「agent 个人框架」「agent 团队框架」直接相关的概念，按定义、生命周期、关键字段、证据路径逐条列出；供用户学习、供 Chorus 建模时逐条对照，不把 DSH 的实现细节当成 Chorus 已具备的能力。
> **目标读者**：用户（先学概念再定命名）、Lead（判断哪些可复用）、product-architect / team-architect（做 Chorus 侧建模）、后续实现者。
> **关联文档**：[`README.md`](README.md)（本目录入口）、[`chorus-framework-gap.md`](chorus-framework-gap.md)（Chorus 对照）、[`editable-mvp-options.md`](editable-mvp-options.md)（可编辑 MVP 选项）、[`../../architecture/concepts/skill-tool-agent-capability.md`](../../architecture/concepts/skill-tool-agent-capability.md)（Chorus 现行四概念）、[`../../architecture/concepts/task-run-session-workitem.md`](../../architecture/concepts/task-run-session-workitem.md)（Chorus 现行工作单元四概念）。
> **状态**：外部证据整理（2026-11-30，agent-framework-mentor，T-0082）；**只读调研**，未改 DSH 源码、未改 Chorus `src/`、未 commit。DSH 是外部本地 checkout，不是 Chorus 仓库资产。

## 0. 证据根与读法

本文所有 DSH 证据均来自本地只读 checkout：

```text
D:\deepseek-harness
commit 9fb030ad35e8c0dc9c6dbf6a65cd9e545cc20e06（2026-11-02）
```

表中「证据路径」均相对该 checkout；引用章节名而非行号，遵守 Chorus 不变量 L12。DSH 文档有中英双份，本文只引英文主文档与包 README（中文版通常同源）。**局限**：该 checkout 的版本可能落后或领先于用户当前运行的 DSH；具体行为以用户运行环境为准，本文只作概念证据。

读法（本文的核心分析框架，不是 DSH 官方术语）：

```text
两层：
  team framework     多 agent 如何组成团队：成员、角色/域、派发、协议、任务、消息、审计
  personal framework 单个 agent 如何组成：身份、能力、上下文、模型路由、执行策略、工作循环

三层（任何一层都不能冒充另一层）：
  D 定义层（declare）   想让它是什么：preset / persona / 配置 / 团队 spec / 角色规范
  R 运行态层（runtime） 它现在是什么：session、turn/step、roster 投影、task 状态、状态点
  H 历史层（history）   它发生过什么：session event log、team journal、dispatch audit、记忆卡

两轴：
  scope 轴：team（多 agent）↔ personal（单 agent）
  组成轴：身份 / 能力 / 上下文 / 执行策略 / 工作协议
```

DSH 的很多「编辑后不立即生效」不是缺陷，而是这三层分工的直接结果（见 §2.4、§2.5）。

## 1. 平台与装载：plugin / profile / bundle / patch / seam

| 概念 | 一句话定义 | 生命周期 / 关键字段 | 证据路径 |
|---|---|---|---|
| **Cordis plugin** | DSH 的唯一扩展单元；插件向共享 `ctx` 贡献 service、类型化事件、可逆副作用 | 装载 → 注册（effect）→ 卸载（注册回滚）；产品每个部分（模型适配器、工具注册表、session log、agent loop）都是插件 | `docs/architecture.md` §Cordis；`docs/cordis-primer.md` |
| **ctx service** | 一个带 `ctx.<key>` 的服务对象，是插件之间与 agent 之间的扩展点 | 由 Service Definition 声明；provider 注册；consumer 注入；缺服务时首次访问显式失败 | `docs/architecture.md` §Core packages、§Capability seams |
| **capability seam** | 可替换能力的三角：Service Definition + Service Provider + Consumer；单个角色不叫 seam | 换 provider 即换整条能力（如 fs/subprocess/sandbox 指向远程后 Bash/PTY/LSP 一起移动） | `docs/glossary.md` §capability-seam；`docs/architecture.md` §Capability seams |
| **profile** | 启动时由有序层拼出的插件树；存在 Harness home，列出它叠加的 bundle 与用户 patch | `web` / `headless` / `sdk` / `sdk-minimal` / `acp` 是模板；`dsh --profile <name>` 选择；`--dump-config` 可看实际树 | `docs/architecture.md` §Profiles and bundles、§Application launch |
| **bundle** | 一种分发格式：Cordis 配置行 + 它们挂载的代码；插入后仍可被上层 patch | 在 `package.json` 的 `dsh.bundle` 声明 patch 文件 | 同上 |
| **patch** | 按 row id 整行替换 config 或插入新 row 的覆盖层 | 层序：profile bundles → profile patch → home patch → `--patch`；preset patch 在 `config.plugins` 内套用同样层序 | 同上 |
| **config row** | 一条插件装配记录（id / name / config） | Loader 按行装载；preset 的 `plugins` 就是一组 row | `packages/preset/agent-preset-registry/README.md` §Use this package |

> 对 Chorus 的含义：DSH 没有「改一个中央配置文件」的单点，所有「定义」都是可 patch 的组合层。若 Chorus 要做可编辑框架，必须先决定编辑的是 **哪一层的哪个 row**，否则会出现「写了一个没人读的文件」。

## 2. Agent 与个人框架（personal framework）

### 2.1 身份与实例

| 概念 | 一句话定义 | 生命周期 / 关键字段 | 证据路径 |
|---|---|---|---|
| **Agent** | 一个有独立会话与工具权限的 LLM 执行实例；是实例，不是角色定义 | 由 AgentLoop 创建 → running / inactive → 卸载或退役；关键身份 = live Agent 对象 + Session | `docs/architecture.md` §Core packages；`docs/subsystems/core.md` |
| **Session** | 一个持久化、可恢复的 LLM 对话上下文（`sessionId`）；append-only `SessionEvent` 日志是模型上下文的唯一来源 | create → run（多 turn）→ persist → resume / fork；format 有版本与迁移链 | `docs/architecture.md` §Session log；`packages/session/README.md` |
| **agent scope** | 每个 agent 的注册作用域：贡献（tool/prompt section/variable/restriction/listener）要么 global，要么只属于一个 scope key | 约定：活的 agent 就是自己 scope 的 key；scoped 注册不向下继承给 subagent；lineage 只是数据，不影响可见性 | `docs/glossary.md` §agent-scope；`docs/subsystems/scope.md` |
| **lineage** | 父子事实，作为数据携带：`parentSession`、持久 `delegationDepth`、运行时 `subagentDepth` | 只描述血缘，**不影响可见性**；子树行为用 lineage 表达，不用 scope 结构 | `docs/glossary.md` §agent-scope |

### 2.2 工作循环：turn / step / round

| 概念 | 一句话定义 | 生命周期 / 关键字段 | 证据路径 |
|---|---|---|---|
| **turn** | 一个 session 里一次「排空已接纳输入」的过程；模型与工具停下或终止策略介入后结束 | 开 turn → 认领输入 → 组装 prompt → 0..n step → `agent/turn-stopping` → 关 turn；durable `turn/start` / `turn/end` | `docs/glossary.md` §loop hierarchy；`docs/architecture.md` §Turn flow |
| **step** | 一次模型请求 + 它引发的工具执行；一个 turn 含 0..n 个 step | `step/start` → `agent/request` → `llm/stream` → `assistant/message` → `tool/call*` → `tool/result*` → `step/end` | `docs/architecture.md` §Turn flow；`docs/agent-lifecycle.md` |
| **round** | 更外层的策略迭代，包含一个 turn；如 goal round、Ralph round | round 计数属于对应策略，不统计 session 内每个 turn | `docs/glossary.md` §loop hierarchy、§goal、§Ralph |
| **event 三分** | session event（durable 事实）/ agent event（live 协调）/ capability event（策略与适配器） | session event 进日志、可 replay；agent event 不落日志；capability event 不 import agent loop | `docs/architecture.md` §Events |

### 2.3 个人框架的「定义层」：preset / persona / model route / mode

| 概念 | 一句话定义 | 生命周期 / 关键字段 | 证据路径 |
|---|---|---|---|
| **agent preset** | 用普通 Cordis YAML 声明一个 agent 的子插件（工具、prompt section、skill 等）；session 选一个 preset | 定义立即装载；**编辑只影响之后创建的 Agent，活着的 Agent 组合保持不变**；revision 保留，最后引用释放才销毁旧树；session log 记 preset id，恢复时用该 id 的**当前**定义，缺失定义会被拒 | `packages/preset/agent-preset/README.md`；`packages/preset/agent-preset-registry/README.md` |
| **persona** | 可组合的 agent 人格/角色提示，属于 preset 子插件之一 | 随 preset 装载；per-agent persona 与 tool-variant 通过 shadowing 覆盖同名全局项 | `packages/preset/README.md`；`docs/glossary.md` §agent-scope（shadowing） |
| **model route** | agent 通过 `ctx.llm` 的适配器向模型 provider 发请求；Team 在创建子 Session 前解析 `provider` / `model` / `reasoningEffort` | 解析优先级：手动 override > spawn mode/preset 或显式 model > deployment default；**model 在 Session 创建时固定**；改 model 只对下一次新 child Session 生效 | `packages/llm/README.md`；`packages/experimental/agent-team/README.md` §Model resolution |
| **spawn mode** | Team 的成员创建档位：`mechanical` / `standard` / `deep` / `creator` | 映射到 deployment 的 `mechanicalModel` / 默认 / `deepModel` / `creatorPreset`；Pro 模型默认被拒（`TEAM_PRO_MODEL_FORBIDDEN`）；在 `team-spec/v1` 中 mode 仅作展示/审计，v9 roster 不持久化 | `packages/experimental/tool-agent-team/README.md` §Use this package；`packages/experimental/agent-team/TEAM-SPEC.md` §字段 |
| **tool filter / restriction** | 对单个 scope 裁剪全局工具集：允许/拒绝具名工具；被过滤掉的工具既不在 prompt 里，也拒绝执行，表现与不存在一致 | `tool_filter.allow/deny` 在 spawn 时传入；`tools.restrict` 是 scope 内的交集过滤；过滤后再生效 scope-local 注册 | `packages/experimental/tool-agent-team/README.md` §What the model can do；`docs/glossary.md` §agent-scope |

> 关键事实（直接影响「可编辑 MVP」）：**DSH 本身没有内置的 preset 写入 API 或 GUI 编辑器**。registry 的 `read` Remote 只把某个声明渲染成 YAML 供客户端展示，**不接受 YAML 写回**；新增/改 preset 的方式是 bundle patch + plugin manager（Creator mode 在对话里写 bundle）。见 `packages/preset/agent-preset-registry/README.md` §Use this package、§Known Limitations。

### 2.4 个人框架的「上下文层」

| 概念 | 一句话定义 | 生命周期 / 关键字段 | 证据路径 |
|---|---|---|---|
| **system prompt 组装** | 每步请求前由 `ctx.systemPrompt` 组装 prompt section 与工具 schema；prompt 只以 `system/message` 历史进入模型 | 瀑布式 `system-prompt/assemble`；prompt 只作为 session event 存在，空渲染会清掉所有 active system node | `docs/architecture.md` §Turn flow；`docs/subsystems/system-prompt.md` |
| **context 注入** | 不定义工具、只给每步请求加模型可见上下文的插件族：workspace 指令、`@file`、其它 session 快照、时间、tmux 位置 | **durable**：注入的指令与引用作为 user 角色消息进入 session 历史，可持久、replay、compact；默认只挂 `agent-instructions`（AGENTS.md/CLAUDE.md） | `packages/context/README.md` |
| **compaction** | 接近上下文上限时把旧历史压成摘要；另有 `/compact`、工具输出裁剪、超预算图片替换 | 自动压缩 + 手动 + pruner + image offload；token 计量在独立服务 | `packages/compaction/README.md`；`docs/subsystems/compaction.md` |
| **goal** | 挂在既有 session 上的持久完成目标；状态机 `active / paused / blocked / complete`，有 revision 与 goal-round 上限 | 创建/编辑/暂停/恢复/完成/阻塞/清除；每个 mutation 是一条 durable `goal/change`；`blocked` 必须带稳定 code + 说明；activation 是进程本地，不落盘 | `docs/subsystems/goal.md` |
| **plan mode** | 每 agent 的记录型协作状态；激活时把部署方给的 guidance section 放进每个模型请求；是软引导，不是沙箱 | `plan/mode` 是 log-only session event；`exit_plan_mode` 工具 + `/plan` 命令；状态 `{active, pending}` | `docs/subsystems/plan.md` |

### 2.5 个人框架的「能力层」：tool / skill / guard

| 概念 | 一句话定义 | 生命周期 / 关键字段 | 证据路径 |
|---|---|---|---|
| **ToolDefinition** | 注册到 scoped registry 的可调用能力：模型可见 schema + 强制 canonical output + `execute` + 宿主调度元数据 + 可选 presenter | 注册 → 按 scope 可用 → 调用走 `tools/pre-execute` → `execute` → `tools/post-execute` → `tool/result`；`schemas()` 只把 name/description/parameters 放进模型请求 | `docs/subsystems/tools.md` §ToolDefinition；`docs/architecture.md` §Turn flow |
| **Tool call pipeline** | 工具调用的统一管线：分类执行模式、barrier / 有界滚动并发池、按模型顺序回填结果 | 每步内 loop；失败也要记录 missing tool result；`isConcurrencySafe` 只有显式 `true` 才并行 | `docs/tool-execution-pipeline.md`；`docs/agent-lifecycle.md` |
| **Skill** | 可复用的程序性知识包（`SKILL.md` 或 `<name>.md`）；不是可执行代码、不是 session event | provider 注册 → 目录发现（project/user/custom/bundled 分层）→ catalog → 模型用 `skill` 工具按需加载完整指令；registry 按 host + per-scope 分层合并 | `docs/subsystems/skills.md`；`packages/skill/README.md` |
| **Guard** | 循环卫生策略：重复工具调用提醒、工具调用超时策略 | 都是 base bundle 里的插件，可调可移除 | `packages/guard/README.md` |

## 3. 委托与团队框架（team framework）

### 3.1 委托原语：subagent

| 概念 | 一句话定义 | 生命周期 / 关键字段 | 证据路径 |
|---|---|---|---|
| **Subagent seam** | 一个 agent 把任务委托给 child、继续 child 的工作、发现所有 child 的委托能力 | Service Definition + provider registry；child 可以是进程内 fresh / 历史 seed / 进程外 ACP / Codex / Claude Code / DSH SDK；one-shot 或 continuable | `packages/subagent/README.md`；`docs/subsystems/subagent.md` |
| **continuable child** | 可接受后续 turn 的持久 child；Team 的成员就是 Lead 的 continuable direct child | 创建 → 跑 turn → 持久化 → 可 resume / 被中断 / 被退役；Team 退役时释放其 child Session | `packages/experimental/agent-team/README.md` §Summary、§Durability model |

### 3.2 团队运行态：TeamService

| 概念 | 一句话定义 | 生命周期 / 关键字段 | 证据路径 |
|---|---|---|---|
| **Team** | 把「一个 session」升格为 Lead，给它具名 teammate、直发消息、持久共享任务板 | `TeamId` = root `SessionId`；Team 状态写在 Lead Session 日志；需要 durable session storage；实验性能力 | `docs/subsystems/agent-team.md` §Identity and roster；`packages/experimental/agent-team/README.md` |
| **roster / member** | 成员行：id=SessionId、name、description、provider、context lineage、model、domain、group、phase、error | 生命周期：`provisioning` → `active` / `failed` → `retired`；退役是终态但行保留用于任务归属与历史；`running/inactive` 是派生状态，不回写 roster | `docs/subsystems/agent-team.md` §Identity and roster、§Web projection |
| **team task** | 共享任务 DAG 的一个节点：完整快照 + revision 做 CAS + blockers + 写域 + 证据/无产物理由 | `pending` / `in_progress` / `completed` / `deleted` tombstone；所有 mutation 追加整值快照；blockedBy 必须无环；writeScopes 是 advisory 不是锁 | `docs/subsystems/agent-team.md` §Shared task DAG |
| **domain / group / quota** | 成员的声明域、工作组、组配额；跨域任务要 borrow；组任务与组配额是硬约束（创建时拒绝不一致） | `domain` 是 home domain；`group` 是工作群；`borrowed` + `domainFit` + `returnNotes` 记录借调；`groupQuotas` 是资源边界 | `packages/experimental/agent-team/README.md` §Configuration；`docs/subsystems/agent-team.md` §Shared task DAG |
| **messaging / steer** | `send_message` 把消息压入目标 inbox；运行中的目标在最近 step 边界收到，非活跃目标会启动或冷恢复 | 接受 ≠ 模型已处理；每条消息都尝试 Steer；没有新的 outbox/重发去重；历史 mailbox 记录只读保留 | `docs/subsystems/agent-team.md` §Messages；`packages/experimental/agent-team/README.md` §Messaging |
| **memory card / trajectory / dispatch audit** | 有界记忆卡（lead/human/self 三种权威）、结构化工作轨迹（append-only 事件流、不含消息正文）、派发审计行 | 退役 fail-closed：完成的任务没有记忆卡 section 或没有 Lead ruling 会被拒；轨迹按任务/类型/风险过滤 | `packages/experimental/tool-agent-team/README.md` §What the model can do；`docs/subsystems/agent-team.md` §Cordis API |
| **snapshot** | 把 roster + task board + 可选协议摘要导出为机器可检的 `team-board-snapshot/v3` | 纯投影，不新增持久事实源；用于文档/快照/运行时三方对账 | `packages/experimental/tool-agent-team/README.md` §Read the protocol registry；`docs/subsystems/agent-team.md` §Web projection |
| **Team 面板（Web UI）** | 交互式右栏面板：读共享 Session 投影（成员/组/任务），叠加 live 会话状态，并通过生成的 Typert Remote 执行写操作（任务创建/更新、成员组、中断、消息、退役、组解散、peer mute、记忆写入） | 面板不把浏览器派生值当权威；所有写仍走 TeamService 权限与 CAS 规则；`team_snapshot` 是机器可检导出 | `packages/experimental/agent-team/README.md` §Model Experience；`docs/subsystems/agent-team.md` §Web projection |
| **protocol registry** | 可选的 `team/protocols.json`（`team-protocols/v1`）：登记协议的 id、版本、enforcement、owner、scope、checks | 文件缺失 = 功能关闭、保持 v8；非法注册表显式失败；`refuse` 必须有机器可判约束；`topic` 只审计；markdown source 漂移会被报告 | `docs/guides/team-plugin-migration.md` §protocol-registry；`packages/experimental/tool-agent-team/README.md` §Read the protocol registry |
| **TeamSpec** | 一层**纯数据**的可拼装团队规格（`team-spec/v1`）：components（lead/member/observer）+ groups | 是个导入/导出视图，**不是新的持久事实源**；装配器只用既有 Team API（snapshot / spawn / setMemberGroup / setMemberModel）；不发送业务任务；v9 roster 不持久化 mode；observer 是占位 | `packages/experimental/agent-team/TEAM-SPEC.md` |

### 3.3 团队「定义层」在 DSH 里对应什么

DSH 没有独立的「team definition」持久对象。最接近的是：

1. **`team-spec/v1`（纯数据、导入导出视图）**：能描述团队形态，但明确不是运行时事实源；
2. **roster 本身**：通过 spawn / setMemberGroup / setMemberModel / retire 等 API 变更，变更落到 Lead Session 日志（history），再由 `agentTeam` projection 派生运行态；
3. **profile / bundle patch**：决定 Team 插件本身是否挂载、限额、domain allow-list、group quota 等部署级配置。

因此 DSH 的「团队可编辑」是一个 **API 驱动 + 事件落日志** 模型：已有一个实验性 Team 面板作为写操作的 GUI（任务/成员组/消息/退役等），但**没有团队定义规格（TeamSpec）的编辑器**。TeamSpec 反而说明：DSH 团队也认为需要一层声明式规格，只是把它定位为视图而不是权威源。

### 3.4 执行编排：workflow / Ralph

| 概念 | 一句话定义 | 生命周期 / 关键字段 | 证据路径 |
|---|---|---|---|
| **workflow** | 模型写一段编排脚本，由引擎执行并用 `agent()` 批量起 subagent；一个可选能力，不属于 agent loop | start → phases/log/agent-start/agent-end → end；`WorkflowMeta`（name/description/phases）是纯数据；结果 `completed/cancelled/error`；`workflow/*` 事件只观察、载荷是数据快照 | `docs/subsystems/workflow.md` |
| **Ralph loop** | 面向不可变目标的一次性 fresh-agent 工作流；每个 round 是一个 fresh child session，用 bounded handoff 传递跨轮状态 | 不是 same-session goal、不是 scheduler；child 不继承父/前轮对话，只靠共享 workspace + Ralph handoff | `docs/glossary.md` §Ralph |

## 4. 事件与持久化（为什么 DSH 能「只读投影」）

| 概念 | 一句话定义 | 生命周期 / 关键字段 | 证据路径 |
|---|---|---|---|
| **session event** | 进入 append-only session log 的 durable 事实；模型可见即已记录 | `turn/*`、`step/*`、`system/message`、`user/message`、`assistant/message`、`assistant/attempt`、`tool/*`、`goal/change`、`plan/mode`、`team/member`、`team/task` 等 | `docs/architecture.md` §Session log、§Turn flow |
| **agent event** | 观察/拦截在飞工作的 live 扩展点（inbox、step、status、request、validation、continuation） | 不落日志；waterfall 监听者必须 `next()` 委托；`agent/turn-stopping` 是 serial 终点 | `docs/architecture.md` §Events、§Turn flow |
| **capability event** | 给 seam 挂策略/适配器的事件（`fs/*`、`tools/*`、`telemetry/*`） | 不 import agent loop；注册即 effect | `docs/architecture.md` §Events |
| **session projection** | 把已提交事件增量折叠成整体当前值；host consumer 读一个 typed state | 注册 unit → 折叠 → `stateOf()` / `snapshot()`；Team 的 roster/task 投影就是 `agentTeam` unit | `docs/architecture.md` §Session log（Projection seam）；`docs/subsystems/agent-team.md` §Web projection |
| **持久化后端** | JSONL session 存储、格式版本与相邻迁移链、checkpoint 策略 | 只读打开不发布 successor；写打开先编码、校验、独占发布新代；已发布代路径永不重命名/替换/删除 | `docs/architecture.md` §Session log；`packages/session/README.md` |

## 5. 生命周期速查

```text
Agent:    create/spawn（带 preset/role/scope/model） → active/running → inactive → unload/retire
Session:  create → turn* → persist → resume / fork / export
Task:     pending → in_progress（有 owner）→ completed；deleted 是保留 tombstone；revision 每 mutation +1
Member:   provisioning → active | failed → retired（终态，行保留）
Team:     root Session 存在即 Team；roster/task 写在 Lead Session 日志；TeamSpec 只是导入导出视图
Goal:     active → paused / blocked / complete；activation 进程本地；clear 留 tombstone
Workflow: start → phase*/agent-start* → agent-end* → end（completed/cancelled/error）
Skill:    provider 注册 → discovery → catalog → 按需 load；不是 session event
Preset:   定义装载 → session 选择 → agent 绑定 revision → 定义更新只影响新 Agent
```

## 6. DSH 没有直接提供的东西（建模时不要假设）

1. **没有「agent 个人工作流的正式 FSM」**：只有 turn/step/round 循环与 goal/plan/workflow 策略；没有可编辑的状态集合与转换规则。
2. **没有「team definition」的权威持久对象**：TeamSpec 是导入导出视图；真实 roster 由 Team journal 派生。
3. **没有 preset 的写回 API / GUI 编辑器**：只有读取渲染 + bundle patch 安装；写回必须走 plugin manager 或 Creator mode。
4. **没有「编辑当前活 Agent 组合」的接口**：preset/工具/模型都在 Session 创建时固定；改定义影响新 Agent。
5. **没有统一的「agent 框架图」数据源**：可证事实分散在 session log、Team projection、Skills/Tools registry、config。
6. **没有把「团队协议」强制成代码**：protocol registry 可选，缺省即 v8；enforcement 只覆盖可机器判定的约束。
7. **没有跨 Session 的全局 run 注册表**：run 是策略层概念；session/event 才是 durable 事实。

## 7. 证据清单（按主题）

| 主题 | 主证据 |
|---|---|
| 平台/装载/事件/turn flow/session log | `docs/architecture.md` |
| 术语（scope/goal/loop/Ralph/capability-seam） | `docs/glossary.md` |
| agent 一轮的精确时序 | `docs/agent-lifecycle.md` |
| Agent Teams 类型与投影 | `docs/subsystems/agent-team.md` |
| Team 运行、限额、model 解析、协议注册表 | `packages/experimental/agent-team/README.md` |
| Team 工具面（mode/preset/persona/tool_filter/memory/trajectory） | `packages/experimental/tool-agent-team/README.md` |
| TeamSpec（可拼装团队规格） | `packages/experimental/agent-team/TEAM-SPEC.md` |
| Preset / persona / registry | `packages/preset/README.md`、`packages/preset/agent-preset/README.md`、`packages/preset/agent-preset-registry/README.md` |
| Tools / 执行管线 | `docs/subsystems/tools.md`、`docs/tool-execution-pipeline.md` |
| Skills | `docs/subsystems/skills.md`、`packages/skill/README.md` |
| Subagent | `docs/subsystems/subagent.md`、`packages/subagent/README.md` |
| Workflow | `docs/subsystems/workflow.md` |
| Goal / Plan | `docs/subsystems/goal.md`、`docs/subsystems/plan.md` |
| Context / Compaction / Guard | `packages/context/README.md`、`packages/compaction/README.md`、`packages/guard/README.md` |
| Model provider | `packages/llm/README.md` |
| Session 持久化 | `packages/session/README.md`、`docs/subsystems/persistence.md` |

## 8. 局限与不声称

- 本文是**概念级**整理，不是对 DSH 全部源码的证明；字段与行为以引用文档/README 为准，未逐行核对实现。
- DSH 本地 checkout 版本（`9fb030ad35`，2026-11-02）可能与用户当前运行版本不同；版本差异需以运行环境复核。
- 本文不评价 DSH 设计优劣，也不把 DSH 概念直接等同于 Chorus 应采用的术语；命名与建模由用户拍板。

## 变更记录

| 日期 | 变更 | 作者 |
|---|---|---|
| 2026-11-30 | 首版：DSH 平台/个人/团队/任务/事件概念表 + 生命周期 + 证据清单 + 未提供项 | agent-framework-mentor（T-0082） |
