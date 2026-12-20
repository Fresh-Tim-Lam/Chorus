---
reviewer: "dev-reviewer"
task: "exp2-dsh-audit"
review_task: "独立审计共享盘 exp2-dsh-audit 的 DSH 单 agent 六层架构图（harness状态机MVP.html #fig-dsh、dsh-single-agent-layers.html、dsh-single-agent-layers.svg），逐层对照仓库 DSH 文档（docs/research/agent-framework/dsh-harness-concepts.md、docs/refs/dsh-capability-notes.md），核查会话事实层独立成层、Team/Subagent/Workflow 边界、定义层与宿主平台层判据、Chorus DshRuntime 跨边界使用/未使用，并对比 exp2 生命壳图的抽象层级与证据基础。只读审计；只写本评审文件。"
verdict: approve-with-issues
checklist:
  acceptance: unclear
  evidence: fail
  scope: pass
  gate: unclear
  regression: pass
blockers: []
reasons:
  - "主体方向成立：六层内容大多能逐项追到 DSH 文档章节；会话事实层独立成层有强文档依据；Chorus DshRuntime 的跨边界输入输出与『未使用工具/上下文注入/事件流』基本符合 src/runtime 代码。"
  - "但六层划分本身是整理者基于文档章节的重组，DSH 文档明确说没有统一的 agent 框架图数据源，且 D/R/H 三层不能互相冒充；图中把六层整体标为『文档证据·DSH』并称『框内六层 = 单 agent 组成』，把分析框架表达成了文档事实。"
  - "边界判据不一致：宿主平台层（插件底座）在『单 agent 边界』内，同为插件的 Team/Subagent/Workflow 却在边界外；定义层是宿主装载的 preset 配置且混入 Team 的 spawn mode/tool filter；会话事实层又存 team/member、team/task 等团队事实，与『Team 在边界外』冲突。"
  - "存在可定位的事实冲突/列错位：『编辑只影响之后创建的 agent』忽略恢复 session 用当前 preset 定义；『round 工作循环』与文档（round 属 goal/Ralph 外层策略）冲突；能力层→宿主平台层箭头把『模型请求』放在能力层；对比表 DSH 列混入 Chorus 代码事实与无文档依据的 sandbox-policy/错误分类断言。"
  - "对比表与两张图未说透抽象层级差异：图 1 是类/方法/状态转移/确认缺陷级，图 2 是层/契约级；部分对比维度（可编辑、记忆、权限/沙箱、上下文、通信、状态机）跨层或跨范围，不构成同层能力对比。"
  - "证据可复核性：当前 Chorus 工作区 Experiments/exp2/script/ 没有 HTML 声称的 agent-spec.ts、communication.ts、multi-agent-demo.ts；若 HTML 的『本工作区』指当前仓库，则增量证据不成立；若指另一快照，应注明快照路径与版本。"
evidence_refs:
  - "/trae/shared/agv2_620fda9f69b65b9c32a074022ab4792c5107edc0/exp2-dsh-audit/harness状态机MVP.html (#fig-dsh、#fig-exp2、#exp2-vs-dsh、#cmp-table、#dsh-notes、#exp2-increment、#evidence-index)"
  - "/trae/shared/agv2_620fda9f69b65b9c32a074022ab4792c5107edc0/exp2-dsh-audit/dsh-single-agent-layers.html"
  - "/trae/shared/agv2_620fda9f69b65b9c32a074022ab4792c5107edc0/exp2-dsh-audit/dsh-single-agent-layers.svg"
  - "docs/research/agent-framework/dsh-harness-concepts.md (§0、§1、§2.1–§2.5、§3.1–§3.4、§4、§6)"
  - "docs/refs/dsh-capability-notes.md (结论摘要、C1–C10、引用纪律)"
  - "docs/research/agent-framework/living-shell-layer-model.md (§1、§3、§4)"
  - "docs/research/agent-framework/harness-state-machine-mapping.md (§0、§2、§5)"
  - "docs/research/agent-framework/agent-framework-mvp-design.md (§2.2)"
  - "docs/research/agent-framework/README.md (设计取舍)"
  - "docs/conventions/review-protocol.md (§4、§5)"
  - "src/runtime/session/dsh-runtime.ts (DshRuntime.runLeadTurn、ensureHarness、getInfo)"
  - "src/runtime/session/lead-session.ts (runLeadTurnOnHarness、readLeadSessionAt/writeLeadSessionAt)"
  - "src/runtime/session/runtime-env.ts (sanitizeLeadRuntimeEnv)"
  - "src/runtime/session/context-packet.ts (buildRoleContextPacket、buildTeamContextPacket)"
  - "src/runtime/slice/runtime-slice.ts、src/runtime/pool/roles.ts、src/runtime/pool/role-session.ts、src/runtime/README.md"
  - "Experiments/exp2/script/scheduler.ts、Experiments/exp2/script/fsm.ts、Experiments/exp2/ (目录清单与 runs.jsonl/traces)"
---

# REV-exp2-dsh-audit — dev-reviewer 独立审计 verdict

> 审计对象：共享盘 `exp2-dsh-audit` 三份产物（`harness状态机MVP.html` 的 `#fig-dsh`、独立 `dsh-single-agent-layers.html`、独立 `dsh-single-agent-layers.svg`）。
> 审计方式：只读。逐层对照仓库内 DSH 文档；核对 `src/runtime` 代码；对比 `Experiments/exp2` 与 `#fig-exp2`；不修改图、HTML、SVG、`src`、`tests`、实验数据。本文件是唯一写入。
> 证据分级：**已验证**＝本次直接读到的共享文件/本仓库文档/代码；**未验证**＝外部 DSH checkout 源码或运行行为（本工作区无 `.refs/dsh`）；**推测/分析判断**＝审计者对抽象层级、边界与对比有效性的判断。
> 协议说明：用户指定 verdict 枚举为 `approve / approve-with-issues / reject`；本结论 `approve-with-issues` 表示主体方向与多数内容成立、可保留，但存在必须修正的证据标注、边界判据与事实/列错位问题，修正前不得作为权威图或“文档证据”直接引用。按 `docs/conventions/review-protocol.md` §5 的枚举，这对应 `request-changes`（有可修问题），不构成 `block`/`reject`。

## 1. 审计对象与证据基线

| 项 | 值 | 结论 |
|---|---|---|
| 共享 HTML `harness状态机MVP.html` | 112,668 字节，sha256 `7dda9d92…a6a9de2` | `#fig-dsh` 内联 SVG 与独立 `dsh-single-agent-layers.html` 内联 SVG 完全一致（diff 为空） |
| 独立 HTML `dsh-single-agent-layers.html` | 19,738 字节，sha256 `80d08512…cd68473` | 与 `#fig-dsh` 内容一致 |
| 独立 SVG `dsh-single-agent-layers.svg` | 15,231 字节，sha256 `daec3b85…d4cbcc` | 与两处内联 SVG 仅差 XML 声明，图形内容一致 |
| 仓库 DSH 文档 | `dsh-harness-concepts.md`（commit `9fb030ad35`，2026-11-02）、`dsh-capability-notes.md`（`.refs/dsh` @ `39163dd`，2026-11-13） | 已验证文档内容；外部 DSH 源码与运行未验证 |
| Chorus 代码 | `src/runtime/session/*`、`src/runtime/slice/*`、`src/runtime/pool/*`、`src/runtime/README.md` | 已验证相关符号与行为 |
| exp2 代码 | `Experiments/exp2/script/` 12 个 `.ts`；`Experiments/exp2/` 含 28,488 字节旧版 HTML、report.md、runs.jsonl（37 行）、6 个 trace | 已验证 L0 生命壳部分；HTML 声称的 `agent-spec.ts`/`communication.ts`/`multi-agent-demo.ts` 在当前工作区不存在 |

**证据基础差异（先说结论）**：DSH 侧是“仓库文档对外部 checkout 的转述”，不是 DSH 源码或运行复核；exp2 侧是“本仓库实验源码静态事实 + 脚本化复跑”。两者不是同一证据强度，也不是同一抽象层级。

## 2. 六层逐层对照（对照 `dsh-harness-concepts.md` 与 `dsh-capability-notes.md`）

| 层 | 图中职责/契约要点 | 文档依据 | 判定 | 主要问题 |
|---|---|---|---|---|
| ① 定义层（Declare） | 定义单个 agent 是什么：预设、人格、模型路由、创建档位、工具可见范围；创建时绑定；编辑只影响之后创建的 agent，不改活实例 | §2.3：agent preset（编辑只影响之后创建的 Agent，活实例保持旧组合；session log 记 preset id，恢复时用该 id 的**当前**定义，缺失定义会被拒）、persona、model route（model 在 Session 创建时固定）、spawn mode、tool filter | **部分有依据，有冲突与边界泄漏** | ①“编辑只影响之后创建的 agent”漏了“恢复 session 用当前 preset 定义”；②spawn mode 明确定义为“Team 的成员创建档位”，tool_filter.allow/deny 是 spawn 时传入（证据路径 `tool-agent-team/README.md`），把 Team 放边界外却在单 agent 定义层列这些，自相矛盾；③定义是宿主装载的 Cordis YAML/preset 配置，属 D（声明）层，不是与运行循环同类的运行组件，图中“同一层级”不成立 |
| ② 运行循环层（Agent Loop） | 持有 agent 活实例与会话身份，推进 turn / step / round 工作循环并产生事件；接收输入/恢复；产出执行结果与 durable 事件 | §2.1：Agent 是活实例、Session 有 sessionId；§2.2：turn（排空输入）、step（模型请求+工具）、round（更外层策略迭代，如 goal round、Ralph round；round 计数属策略，不统计 session 内每个 turn）、event 三分（session durable / agent live 不落日志 / capability） | **部分有依据** | ①round 不是 session 核心循环的一环，属 goal/Ralph 外层策略；图又把 Ralph 放边界外、goal 放上下文层，内部冲突；②“durable 事件”只对 session event 成立，层内示例并列 session/agent/capability 三类事件未标耐久性差异；③AgentLoop 本身是插件（`ctx.agentLoop`，可替换，见 `dsh-capability-notes.md` C10），归层 2 还是层 6 未说明；④Session 同时出现在层 2 示例与层 4，live handle 与 durable log 的归属未定义 |
| ③ 上下文层（Context） | 组装模型可见上下文：系统提示、注入内容、历史与压缩、goal / plan 引导；durable 注入/摘要写入会话事实 | §2.4：每步瀑布式 system prompt 组装（prompt section + tool schemas；prompt 只以 system/message 历史进模型）；context 注入（durable，作为 user 消息进 session 历史）；compaction（自动/手动/pruner/image offload/token 计量）；goal（持久完成目标，状态机 active/paused/blocked/complete，revision，durable `goal/change`）；plan mode（log-only session event，软引导） | **有依据，归类需细化** | ①goal 不只是“引导”，它有持久状态机与 durable `goal/change`，图中只把 goal 放在上下文示例，会话事实层示例未含 goal 状态；②“摘要写入会话事实”是合理推断，但两份被引文档未逐字说明 compaction 摘要作为 session event，宜标推断或补 compaction 文档；③“向上提供”是图的依赖方向假设，文档只描述每步组装 |
| ④ 会话事实层（Session Facts） | 持久化 append-only 会话事件，提供回放、投影、恢复与格式迁移；唯一上下文事实源；接收事件追加，输出 replay/projection/resume | §2.1：Session 是持久化、可恢复的 LLM 对话上下文（sessionId），append-only `SessionEvent` 日志是模型上下文唯一来源；§4：session event（durable）、session projection（stateOf/snapshot）、持久化后端（JSONL、格式版本/迁移链、checkpoint、独占原子发布） | **独立成层有强依据，但有边界与层级问题** | ①它是 H（历史/持久事实）层，不是与运行循环同类的 runtime 层；“六层同一层级”与 §0“D/R/H 任何一层都不能冒充另一层”及 `agent-framework-mvp-design.md` §2.2“定义、运行态、历史不能互相冒充”冲突；②§3.2 明确 Team 状态写在 Lead Session 日志，§4 session event 列表含 `team/member`、`team/task`，所以该层存团队事实，不是单 agent 专属；③Session 在层 2 与层 4 重复出现 |
| ⑤ 能力层（Capability） | 声明并执行模型可调用工具与程序性知识，实施执行策略与循环卫生；暴露工具 schema；接收调用返回 canonical/缺失结果；经宿主 seam 执行 | §2.5：ToolDefinition（schema + 强制 canonical output + execute + 宿主调度元数据 + presenter；`tools/pre-execute`→execute→`tools/post-execute`→`tool/result`）、工具执行管线（barrier/有界滚动并发池、仅显式 `isConcurrencySafe=true` 并行、失败记录 missing tool result）、Skill（按需加载）、Guard（重复调用提醒/超时策略） | **有依据** | ①“经宿主 seam 执行”是概括：工具在宿主内执行，外部副作用经 fs/subprocess/sandbox 等 capability seam；②`ToolRegistry` 是组件/类名，违反本图“不混类名”的约定；③层 5→层 6 箭头标签把“模型请求”放在能力层（见问题 M1） |
| ⑥ 宿主平台层（Host Platform） | 插件化装载与运行底座：插件、profile/bundle/patch、服务注入与可替换能力 seam；向上方 1–5 层提供插件生命周期、ctx 服务、事件总线与能力 seam | §1：Cordis plugin（DSH 唯一扩展单元；模型适配器、工具注册表、session log、agent loop 都是插件）、ctx service、capability seam、profile（web/headless/sdk/sdk-minimal/acp）、bundle、patch、config row；§1 capability seam 例：fs/subprocess/sandbox 指向远程后 Bash/PTY/LSP 一起移动 | **内容有依据，层级判据/边界不清晰** | ①DSH 是 all-plugin，层 1–5 的实现本身都是插件，Team/Subagent/Workflow 也是插件；用“插件”无法区分框内/框外，真正判据是产品范围选择；②宿主平台是跨 agent/session 共享底座，也承载 Team 插件与团队事实，不是单 agent 专属；③“向上方 1–5 层提供依赖”是作者的分层模型，文档未定义此六层依赖方向；④“能力 seam（模型/文件/进程/沙箱）”中模型适配器是 `ctx.llm` 插件，模型 provider 才是外部服务，图未区分 |

### 2.1 边界外三项的对照

| 边界外项 | 文档事实 | 判定 |
|---|---|---|
| Team | §3.2：把“一个 session”升格为 Lead，管理具名 teammate、消息、共享任务板；TeamId = root SessionId；Team 状态写在 Lead Session 日志；实验性能力、插件 | 作为独立团队子系统放在单 agent 组成之外**有依据**；但它与框内宿主平台同为 DSH 插件，且其事实写入会话事实层，说明当前边界不是干净的结构边界 |
| Subagent | §3.1：一个 agent 把任务委托给 child 的 seam（Service Definition + provider registry；child 可为进程内 fresh/历史 seed/进程外 ACP/Codex/Claude Code/DSH SDK；one-shot/continuable） | 它是 agent 可用的**委托 seam/服务**，不是普通“可选插件”；放边界外是**范围选择**（本图只画单 agent 本体，不画委托编排），不应写成“不属于单 agent”的事实 |
| Workflow / Ralph | §3.4：workflow 是模型写编排脚本、引擎用 `agent()` 批量起 subagent 的**可选能力，不属于 agent loop**；Ralph loop 是面向不可变目标的一次性 fresh-agent 工作流，每 round 一个 fresh child session | Workflow 明确“不属于 agent loop”，放单 agent 核心外**有事实依据**；Ralph 是 workflow 策略，也有依据；但层 2 又把 “round” 列为核心工作循环，与 Ralph/goal round 属外层策略冲突 |

## 3. 重点核查结论

### 3.1 会话事实层独立成层是否有依据

**有依据，独立成层成立，但需修正层级与边界表述。**

- 支持证据（已验证文档）：
  - `dsh-harness-concepts.md` §2.1：Session 是一等对象（sessionId、create→run→persist→resume/fork、format 版本与迁移链）；append-only `SessionEvent` 日志是模型上下文的唯一来源。
  - §4：session event 是 durable 事实；session projection 提供 `stateOf()/snapshot()`；持久化后端有 JSONL、版本/迁移链、checkpoint、独占原子发布。
  - §2.2：event 三分中只有 session event 落日志可 replay，agent event 不落日志；这正好支持“会话事实”作为独立持久事实层。
- 但必须说明三点：
  1. 它在文档分析框架中属 **H（历史）层**，不是 R（运行态）层的同级运行组件；图例“框内六层，同一层级”与 §0“D/R/H 任何一层都不能冒充另一层”冲突。
  2. 它**不是单 agent 专属**：§3.2 Team 状态写在 Lead Session 日志，§4 session event 含 `team/member`、`team/task`。把 Team 放边界外、却把存 Team 事实的 session log 放单 agent 框内，边界不自洽。
  3. 层 2 的“会话身份 / Session”与层 4 的“SessionEvent 日志”是 live handle 与 durable log 的拆分，文档把 Session 作为一个对象描述；图应明确拆分契约，否则两层重叠。
- 建议：保留独立层，但改标为“会话事实/历史层（H，持久事实源）”，画成 loop/context 共享的持久底座；注明“单 agent 与 Team 共用同一 session log（Team 事实亦写入 Lead Session）”；把 live Session 句柄归层 2，durable log 归层 4。

### 3.2 Team / Subagent / Workflow 放在单 agent 边界外：范围选择还是事实

**混合，但整体主要是范围选择，不是文档给出的“单 agent 边界”事实。**

- 有事实依据的部分：
  - Workflow：§3.4 明确“一个可选能力，不属于 agent loop”。
  - Team：§3.2 明确是实验性能力/插件，把 session 升格为 Lead，管理 roster/task/消息；不是单 agent 本体组成。
  - Ralph：§3.4 是 fresh-agent workflow/loop，不是 agent loop。
- 属范围选择的部分：
  - Subagent：§3.1 是“一个 agent 把任务委托给 child”的 seam/服务；是否算“单 agent 能力”取决于你把委托编排算不算单 agent 本体。图把它与 Team/Workflow 并列为“可选扩展（插件）”不准确。
  - Team/Subagent/Workflow 都是 DSH 插件，与框内宿主平台同类；边界实际是“单 agent 核心 + 宿主平台” vs “多 agent/编排扩展”，是产品范围切分。
- 建议：顶部虚线框标题改为“范围选择：本图不画多 agent 委托/团队编排”；逐项标依据（Workflow 不属于 agent loop；Team 是独立实验插件；Subagent 是委托 seam；Ralph 是 workflow 策略）；不要写成“不属于单 agent 核心层”的绝对事实。

### 3.3 定义层与宿主平台层的判据是否清晰

**不清晰，两者判据都需要重写。**

- 定义层：
  - 图的判据是“定义单个 agent 是什么”，但实际内容是**创建时绑定的声明/配置**（preset/persona/model route）。按 D/R/H 框架它是 D 层，不是运行态内层；preset 是宿主装载的 Cordis 插件树/registry，不在活 agent 实例内。
  - 若按“单 agent 可用定义”判据：应保留 preset/persona/model route（以及核心 scope 内 `tools.restrict`），把 Team 的 spawn mode 与 `tool_filter.allow/deny` 移出或明确标“Team 插件参数”。
  - 契约需补 resume 例外：恢复 session 时按 preset id 取**当前**定义，缺失定义会被拒（§2.3）。
  - 建议：把定义层画成“创建时跨边界输入/声明”，或至少标为 D（定义）层而非运行态同级层。
- 宿主平台层：
  - 图的判据是“插件化装载与运行底座”，但 DSH 是 all-plugin（模型适配器、工具注册表、session log、agent loop 都是插件；Team/Subagent/Workflow 也是插件），所以“是否插件”不能区分框内/框外。
  - 宿主平台是**共享底座**：它同时承载单 agent 核心插件、Team/Subagent/Workflow 插件与团队事实，不是单 agent 专属。
  - 建议二选一：
    - A. 拆两条边界：① DSH 宿主/产品边界（含 host platform + 所有内置/可选插件，排除外部模型 provider 与远程 capability provider）；② 单 agent 核心边界（loop/context/session facts/capability，定义作为输入；host platform 是环境底座）。
    - B. 保留一条边界，但明确“本图边界 = 单 agent 核心 + 其宿主平台（范围选择）”，并声明框内包含共享底座、框外只是未纳入的多 agent 扩展；同时把“外部依赖”改为“外部服务（模型 provider）+ 可替换 capability provider（fs/subprocess/sandbox，可本地或远程）”。

### 3.4 Chorus DshRuntime 在边界外只标使用/未使用是否准确

**大体准确，但不完整，且有分类混杂与措辞过强。**

- 已验证准确的部分（`src/runtime/session/dsh-runtime.ts`、`lead-session.ts`、`runtime-env.ts`、`context-packet.ts`、`runtime-slice.ts`）：
  - 逐轮入：`runLeadTurn(prompt)` → `harness.run(prompt)` 或 `resumeSession(savedId)` + `session.run(prompt)`；恢复失败 fallback 新 session（`runLeadTurnOnHarness`），timeout/内部 `DshRuntimeError` 不 fallback。
  - 逐轮出：`finalResponse`、`finishReason`、`sessionId`、`events.length`、`notifications.length`；`resumed`/`resumeReason`/`durationMs` 由适配层本地记录。
  - 只读：`sanitizeLeadRuntimeEnv` 强制 `DSH_PERMISSION_MODE=read-only`，覆盖宿主危险模式；Electron 宿主追加 `ELECTRON_RUN_AS_NODE=1`。
  - 未使用（适配层未调用/未消费）：DSH 工具注册/调用/审批、结构化上下文注入/压缩/goal/plan/skill、事件流内容（只计数）；记忆卡由 `buildRoleContextPacket`/`buildTeamContextPacket` 在 Chorus 本地拼进 prompt 前缀；slice 用独立 runtime 串行编排 lead/slow/worker；`src/` 中无 Team/Subagent/Workflow 调用。
- 不准确/不完整：
  1. **“只通过单轮 prompt 文本、会话标识（恢复）与只读权限约束跨入”不完整**：`ensureHarness` 还传 `profile='sdk'`、`provider`、`model`、`maxTokens`、`dshHome`、`initializeTimeoutMs`、`requestTimeoutMs`、API key env（`DEEPSEEK_API_KEY`）；Electron 下加 `ELECTRON_RUN_AS_NODE=1`；并调用 `close()` 生命周期。应把“逐轮输入”与“harness 启动配置/生命周期”分列。
  2. **“未跨边界使用”清单混杂**：记忆卡、多 worker 编排是 Chorus 本地机制，不是 DSH 边界能力；Team/Subagent/Workflow、工具、上下文注入/压缩、事件流是 DSH 能力。建议分两栏：“DSH 能力中适配层未调用/未消费”与“Chorus 侧自建、不进入 DSH 边界”。
  3. **“不使用工具、上下文注入、事件流等能力”措辞过强**：准确说法是“Chorus 适配层未调用/未消费这些 API；DSH 宿主在 `profile=sdk` 下的内部默认行为本图不判断”。对比表已写“实际工具由 DSH 宿主提供但 Chorus 未接工具事件/审批”，图内应与表一致。
  4. **对比表 DSH 列混入 Chorus 事实**：见问题 M6；应移回 Chorus 列或标为 Chorus 代码推断。

## 4. 抽象层级与“事实/推断”标注检查

**图 2 的抽象层级不统一，且把部分推断表达成确定事实。**

1. **六层不是同一层级**（问题 H1/H2/M3）：
   - 定义层 = 声明/配置（D）；运行循环层 = 运行过程；上下文层 = 功能关注点；会话事实层 = 持久存储/历史（H）；能力层 = 能力提供/执行机制；宿主平台层 = 共享底座。
   - 把它们并排成“框内六层，同一层级”，既混了 D/R/H，也混了“运行组件”与“平台底座”。
2. **“六层划分”本身是分析重组，不是文档事实**（问题 H1）：
   - `dsh-harness-concepts.md` §6.5 明确“没有统一的『agent 框架图』数据源”；§0 只给 team/personal 两层、D/R/H 三层、scope/组成两轴；§2 的小节是 2.1 身份与实例、2.2 工作循环、2.3 定义层、2.4 上下文层、2.5 能力层；§1 平台、§4 事件与持久化。
   - 图中“定义层/上下文层/能力层”沿用文档小节名；“运行循环层/会话事实层/宿主平台层”是整理者命名；“六层组成单 agent”是把章节重组后提升为结构结论。应明确标“分析框架（由文档章节重组）”，不能整体标“文档证据·DSH”。
3. **仍混入类级对象/实现细节**（问题 M4）：
   - 图例“刻意不画：类名/函数名/方法名/字段名”，但层 5 示例 `ToolRegistry`、层 4 `SessionEvent`、层 6 `ctx` 服务/Cordis、`JSONL 存储 / 版本迁移 / checkpoint` 属类名/类型名/字段名/存储实现细节；`profile/bundle/patch` 是配置机制细节。
   - 主链标签“定义绑定（创建时）”是生命周期时序；“上下文请求 ⇄ 模型可见上下文”是请求交互；与“不表示调用时序”的声明有张力。建议改为“创建时绑定（契约）”“上下文读取/组装（契约）”或明确“仅契约语义，非调用顺序”。
4. **把推断写成事实的几处**（问题 H3/H5/M1/M2/M5）：
   - “编辑只影响之后创建的 agent，不改活实例”——漏 resume 用当前定义。
   - “推进 turn / step / round 工作循环”——round 属外层策略。
   - 能力层→宿主平台层箭头含“模型请求”——模型请求不属于能力层。
   - “文件/进程/沙箱等执行面”统称外部依赖——它们是 capability seam 的 provider，可本地可远程。
   - 上下文层“goal / plan 引导”——goal 有持久状态机与 durable 事件。
5. **做得好的地方**：DSH 侧明确标“文档证据·DSH（未复核源码/运行）”；Chorus 侧标“已确认·代码”；exp2 侧标“已确认·代码/数据/推测”；三份 DSH 图形内容一致；没有把 Chorus 已实现说成 DSH 能力。问题主要是“内容有依据”被扩大成“分层本身是文档事实”。

## 5. 与 exp2 生命壳图的对比

### 5.1 两张图的抽象层级与证据基础

| 维度 | 图 1：exp2 生命壳（`#fig-exp2`） | 图 2：DSH 单 agent（`#fig-dsh`） |
|---|---|---|
| 抽象层级 | 组件/类/方法/状态转移级：`main.ts` 场景装配、`Scheduler` 两分区、`Kernel` 五状态及边、`ModelClient`/`ToolsRouter`/`ContextManager`/`Trace`/`FrontendSink`、投递三态、确认缺陷 | 宣称层/边界/跨边界契约级：六层、边界、层间契约；但仍混入 `ToolRegistry`/`SessionEvent`/JSONL/checkpoint 等类/实现细节 |
| 证据基础 | 本仓库 `Experiments/exp2/script/` 源码静态 + 脚本化复跑/离线 demo（已确认·代码/数据）；但当前工作区缺少 HTML 声称的 `agent-spec.ts`/`communication.ts`/`multi-agent-demo.ts` | 仓库内文档对外部 DSH checkout 的转述（文档证据）；本工作区无 `.refs/dsh`，未复核源码/运行 |
| 对象范围 | L0 生命壳（turn-level 五状态 + 队列 + 外围适配）+ 最小 L1 实验增量（若快照存在） | DSH 宿主 + 单 agent 核心 + 宿主平台；边界外为调用方适配、多 agent 扩展、外部 provider |
| 时间/成熟度 | MVP 实验壳，16 项可证缺口，单进程/内存态 | 宿主级个人运行时（文档描述），有 session 持久化/定义/能力/上下文分层 |
| 可比性 | 不能逐格当作同类架构对比；只能按“L0 雏形 vs 宿主级个人运行时”做范围/能力/成熟度对照 | 同上；DSH 侧为文档级，不是运行验证 |

### 5.2 现有 HTML 是否把差异说清楚

**部分说清，但不够，且对比表容易误导。**

- 已说清的部分：
  - `#exp2-vs-dsh` 有证据标签定义（已确认·代码 / 已确认·数据 / 文档证据·DSH / 推测），并说明“当前工作区未复核 DSH 源码/运行”。
  - 五条结论与“定位判断”明确：exp2 是 L0 生命壳雏形，DSH 单 agent 是宿主级个人运行时，exp2 不是 DSH 替代物；对比表 lead 也强调“DSH 本体能力”与“Chorus 实际用到的 DSH 能力”分列。
  - 两张图标题分别写“分析快照”和“分层与边界”；图 2 图例声明“统一到层/边界/契约”。
- 没说透的部分：
  1. 没有一句明确说“图 1 是组件/状态机级，图 2 是层/契约级；两张图抽象层级不同，对比表不是同层能力评分”。读者容易把图 1 的 `Kernel/Scheduler/ContextManager` 与图 2 的“运行循环/上下文/会话事实”当成同一层级的对象对比。
  2. 对比表列头“exp2 现状 vs DSH 单 agent 框架”暗示同层对照，但没有“层级/范围”列；部分行把 L0 实验壳的缺口写成对 DSH 宿主级能力的差距，或把 DSH 边界外的 Team/Subagent 能力放进“DSH 单 agent 框架”列。
  3. 证据强度差异虽有标签，但“差异结论”仍使用“DSH 工具生命周期成熟”“DSH 有完整上下文流水线”“DSH 宿主内聚”等把文档描述当作已验证运行事实的措辞。
  4. 当前工作区无法复核 HTML 声称的 exp2 增量文件；若共享 HTML 来自另一快照，应注明快照路径/commit/时间，否则“本工作区源码静态事实”不成立。

### 5.3 哪些对比维度不成立（或跨层/跨范围）

| 对比维度 | 为什么不成立/需降级 |
|---|---|
| 可编辑/扩展 | exp2 是 L0 生命壳，本无 agent 定义层；拿“改代码/AgentSpec 对象”对比 DSH preset/persona 是范围差异，不是同层实现差距。缺口清单已把它标为 L1 缺口，但对比表行未标“不适用/范围差异” |
| 记忆 | DSH 单 agent 核心不含记忆卡（记忆卡/trajectory/dispatch audit 属 Team 插件，表内已承认）；该维度对“DSH 单 agent 框架”不成立，只对 Team 插件成立 |
| 权限/沙箱 | exp2 没有宿主平台层；DSH 的 tool filter 是宿主/Team 插件能力，sandbox 是 capability seam/provider；拿“exp2 无权限模型”对比“DSH 有 scope 过滤+沙箱”是跨层对照 |
| 上下文组织 | exp2 的 `ContextManager` 是 L0 消息缓冲；DSH 上下文层含 system prompt 组装、durable 注入、compaction、goal/plan（其中 goal 属持久 session 状态、compaction 是插件），部分跨到会话/策略层；只能比“消息装配”这一小部分 |
| 通信边界 | exp2 是内核 CI/TCRR/ERR 队列 + 最小 `MessageBus`（按 exp2 文档属 L1 实验）；DSH 列写 subagent seam、Team `send_message`，这些在图 2 又被放边界外（L2/L3）；跨层且与图 2 边界矛盾 |
| 运行循环/状态机 | exp2 有显式五状态 FSM；DSH 文档 §6.1 明确“没有 agent 个人工作流的正式 FSM”，只有 turn/step/round 循环与 goal/plan/workflow 策略；行名“状态机”易让读者以为 DSH 有同类 FSM |
| 可观测/审计 | exp2 是实验 trace/runs/.raw；DSH 是 session/agent/capability 事件 + projection；Chorus 只取计数。可比，但 DSH 列“版本化持久化与审计”中的“审计”主要来自 Team dispatch audit，不是单 agent 核心 |
| 模型路由与适配 | 可比（exp2 自建 HTTP vs DSH ctx.llm vs Chorus 配置选择），但 DSH 列写“创建 child Session 前解析”是 Team 语境；单 agent root session 的表述应改为“Session 创建时固定” |
| 入口/运行载体、会话与持久化、工具挂载、角色/身份/创建、错误/重试/恢复 | 基本可比，但需注意 DSH 列为文档级、exp2 为代码级；且部分 DSH 单元格混入 Chorus 代码事实（见 M6） |

## 6. 问题清单（按严重度）

### High（影响图的可信度与核心结论）

**H1. 六层划分被标成“文档证据/DSH 六层”，把分析重组写成文档事实。**
- 位置：`dsh-single-agent-layers.html` header、SVG“图例/抽象约定 → 证据与边界”；`harness状态机MVP.html` `#fig-dsh` 标题下说明与图例“证据与边界”、`#dsh-notes` lead。
- 证据：`dsh-harness-concepts.md` §0（两层/三层 D-R-H/两轴）、§2 小节名、§6.5（“没有统一的『agent 框架图』数据源”）；`docs/research/agent-framework/README.md` 设计取舍（定义/运行/历史三层混用是命名混乱根因）。
- 修正建议：明确写“六层是整理者基于文档章节的重组（分析框架），不是 DSH 官方分层；各层内容有文档依据，分层与边界是本图的范围选择”。把 D/R/H 与六层的映射标出，避免把 D/H 层当运行态同级层。

**H2. 边界判据不一致：宿主平台/定义/会话事实是共享或声明设施，却放进“单 agent 边界”；Team/Subagent/Workflow 同为插件却在边界外。**
- 位置：`#fig-dsh` 顶部虚线框、实线外框、层 4/层 6；`#dsh-notes` “边界在哪”；独立 HTML 边界说明卡片。
- 证据：`dsh-harness-concepts.md` §1（模型适配器、工具注册表、session log、agent loop 都是插件）、§2.3（preset 是 Cordis YAML 插件树，由宿主装载）、§3.2（Team 状态写在 Lead Session 日志）、§4（session event 含 `team/member`、`team/task`）。
- 修正建议：拆两条边界（DSH 宿主/产品边界 vs 单 agent 核心边界），或把当前边界改称“单 agent 核心 + 宿主平台（范围选择）”；明确 host platform 是共享底座、定义层是创建时声明输入、session log 是单 agent 与 Team 共用事实源；顶部框逐项标注“范围选择/文档依据”。

**H3. 定义层契约与文档冲突：漏掉“恢复 session 用当前 preset 定义”。**
- 位置：`#fig-dsh` 层 ① 契约；`#dsh-notes` 六层表 ① 行；独立 HTML SVG 层 ①。
- 证据：`dsh-harness-concepts.md` §2.3 agent preset 行：“编辑只影响之后创建的 Agent，活着的 Agent 组合保持不变；… session log 记 preset id，恢复时用该 id 的当前定义，缺失定义会被拒”。
- 修正建议：改为“编辑只影响之后创建的 agent（活实例保持旧 revision）；恢复 session 时按 preset id 取当前定义，缺失定义会被拒”。

**H4. 定义层示例混入 Team 插件参数（spawn mode、tool_filter.allow/deny），与“Team 在边界外”自相矛盾。**
- 位置：`#fig-dsh` 层 ① 层内示例；`#dsh-notes` 六层表 ① 行；独立 HTML 同处。
- 证据：`dsh-harness-concepts.md` §2.3 spawn mode 行（“Team 的成员创建档位”；证据 `packages/experimental/tool-agent-team/README.md`、TEAM-SPEC）；tool filter 行（`tool_filter.allow/deny` 在 spawn 时传入；证据 tool-agent-team README）。
- 修正建议：移除或标注为 Team 插件参数；单 agent 定义层保留 preset/persona/model route，tool 限制若要保留应写核心 scope 内 `tools.restrict` 并给对应文档依据。

**H5. 运行循环层把 round 当核心工作循环，与文档及自身边界冲突。**
- 位置：`#fig-dsh` 层 ② 职责与层内示例；`#dsh-notes` 六层表 ② 行。
- 证据：`dsh-harness-concepts.md` §2.2 round 行：“更外层的策略迭代，包含一个 turn；如 goal round、Ralph round；round 计数属于对应策略，不统计 session 内每个 turn”；§3.4 Ralph loop。
- 修正建议：层 ② 改为“推进 turn / step 循环”；round 标为外层策略（goal/Ralph）迭代，或从层 ② 移出；同时说明只有 session event 是 durable，agent event 不落日志。

### Medium（影响准确性、可读性或对比有效性）

**M1. 能力层→宿主平台层箭头把“模型请求”放在能力层。**
- 位置：`#fig-dsh` 主链 层 ⑤→层 ⑥ 箭头标签“经宿主 capability seam 执行（模型请求、文件 / 进程 / 沙箱）”。
- 证据：`dsh-harness-concepts.md` §2.3 model route（agent 通过 `ctx.llm` 适配器请求模型；模型在 Session 创建时固定）、§2.5（能力层是 ToolDefinition/管线/Skill/Guard）；`dsh-capability-notes.md` C10（agent loop 是插件，可替换）。
- 修正建议：改为“经宿主 capability seam 执行（文件/进程/沙箱等工具副作用）”；模型请求单独标在运行循环层 ↔ 宿主平台 `ctx.llm` seam，模型路由归定义层。

**M2. 把文件/进程/沙箱等 capability provider 统称“外部依赖”。**
- 位置：`#fig-dsh` 顶部虚线框第二行；`#dsh-notes` 边界在哪“外部依赖”。
- 证据：`dsh-harness-concepts.md` §1 capability seam 行：“换 provider 即换整条能力（如 fs/subprocess/sandbox 指向远程后 Bash/PTY/LSP 一起移动）”；§2.3 model route（模型 provider 是外部服务）。
- 修正建议：区分“外部服务：模型 provider”与“可替换 capability provider：fs/subprocess/sandbox（可本地或远程）”；不要把 seam provider 一律画成边界外外部依赖。

**M3. 会话事实层独立成层有依据，但“六层同一层级”与 D/R/H 冲突；Session 在层 2/4 重叠；Team 事实也在 session log。**
- 位置：`#fig-dsh` 图例“层名与职责（框内六层，同一层级）”；层 ② 示例 `Session` 与层 ④ 示例 `SessionEvent 日志`；`#dsh-notes` 六层表 ④。
- 证据：`dsh-harness-concepts.md` §0（D/R/H 不能互相冒充）、§2.1（Session 是持久化可恢复上下文，SessionEvent 日志是唯一来源）、§3.2（Team 状态写在 Lead Session 日志）、§4（session event 含 team/member、team/task）；`agent-framework-mvp-design.md` §2.2（定义/运行态/历史不能互相冒充）。
- 修正建议：标层 ④ 为 H（历史/持久事实）层；层 ② 持有 live Session 句柄、层 ④ 持有 durable log；注明 session log 是单 agent 与 Team 共用事实源；不要把六层说成同一类运行层。

**M4. 抽象层级不统一、违反“刻意不画”约定。**
- 位置：`#fig-dsh` 层 ⑤ 示例 `ToolRegistry`、层 ④ 示例 `SessionEvent 日志`/`JSONL 存储 / 版本迁移 / checkpoint`、层 ⑥ 示例 `Cordis 插件`/`profile / bundle / patch`/`ctx 服务`；主链标签“定义绑定（创建时）”“上下文请求 ⇄ 模型可见上下文”；图例“刻意不画：类名/函数名/方法名/字段名”。
- 证据：`dsh-harness-concepts.md` §1/§2.5/§4（这些是组件/类型/存储/配置细节）；图例自身约定。
- 修正建议：层内示例改用层/契约语汇（“工具注册与执行管线”“会话事件日志与持久化”“插件装载与配置层”）；若保留专名，明确“专名仅作示例，不构成独立块/边界”，并删除与图例冲突的类名/字段名；时序词改为契约语义。

**M5. 上下文层把 goal/plan 仅当“引导”，漏掉 goal 的 durable 状态机。**
- 位置：`#fig-dsh` 层 ③ 职责与示例；`#dsh-notes` 六层表 ③。
- 证据：`dsh-harness-concepts.md` §2.4 goal 行（持久完成目标，状态机 active/paused/blocked/complete，revision，durable `goal/change`，goal-round 上限）；plan mode 行（`plan/mode` 是 log-only session event）。
- 修正建议：注明 goal 是持久 session 子系统（状态与 `goal/change` 事件归会话事实层，引导/注入归上下文层）；plan 标注为 log-only session event + guidance；或把 goal 从纯上下文示例中拆出。

**M6. 对比表 DSH 列混入 Chorus 代码事实与无文档依据的断言。**
- 位置：`#cmp-table` 行“错误/重试/恢复”“入口/运行载体”“权限/沙箱”“模型路由与适配”“可观测/审计”。
- 证据：
  - “错误/重试/恢复”DSH 列含“Chorus 接入分类为 timeout/auth/protocol/runtime-exit/dependency 等，超时会关闭 runtime；超时不 fallback 新 session”——这是 `src/runtime/session/dsh-runtime.ts`/`lead-session.ts` 的 Chorus 事实，且与 Chorus 列重复。
  - “入口/运行载体”DSH 列含“Chorus 用 `@deepseek-ai/dsh-sdk-client` 的 `DeepSeekHarness` 起 dsh 子进程”——Chorus 代码事实。
  - “权限/沙箱”DSH 列“宿主 sandbox-policy 由 env 控制”——两份被引 DSH 文档均无此内容；来源是 `src/runtime/session/runtime-env.ts` 注释与 `src/runtime/README.md`（Chorus 侧说法）。
  - “错误/重试/恢复”DSH 列“错误分类与失败语义在宿主/工具管线内”——两份文档只描述工具失败记录 missing tool result、turn stopping 等，未描述错误分类，属推断。
  - “模型路由与适配”DSH 列“创建 child Session 前解析”——是 Team 语境（§2.3 model route 证据指向 agent-team README）；单 agent root session 应写“Session 创建时固定”。
  - “可观测/审计”DSH 列“版本化持久化与审计”——“审计”主要来自 Team dispatch audit（§3.2），不是单 agent 核心。
- 修正建议：DSH 列只保留有文档路径的陈述；Chorus 事实移回 Chorus 列；推断标“推测/未验证”；补文档章节引用。

**M7. 对比表 DSH 列混入边界外的 Team/Subagent 能力，与图 2 边界自相矛盾。**
- 位置：`#cmp-table` 行“角色/身份/创建”“通信边界”“记忆”“模型路由与适配”；对照 `#fig-dsh` 顶部虚线框。
- 证据：`#cmp-table` 角色行含 spawn mode/tool filter；通信行含 subagent seam、Team `send_message`；记忆行含 Team 插件记忆卡；模型路由行含 child Session；而 `#fig-dsh` 把 Team/Subagent/Workflow 放边界外。`dsh-harness-concepts.md` §3.1/§3.2 证实这些属 subagent/Team 能力。
- 修正建议：DSH 列限定为单 agent 核心；Team/Subagent 能力拆子列或标“Team 插件/委托 seam（边界外）”；对比表与图 2 使用同一范围定义。

**M8. 多个对比维度跨层/跨范围，不构成同层能力对比。**
- 位置：`#cmp-table` 行“可编辑/扩展”“记忆”“权限/沙箱”“上下文组织”“通信边界”“运行循环/状态机”；`#exp2-vs-dsh` 五条结论。
- 证据：`docs/research/agent-framework/living-shell-layer-model.md` §1/§3（exp2 对应 L0 生命壳；L1 单 agent 框架/L2 通信/L3 Team 分层）；`harness-state-machine-mapping.md` §0/§5（L0–L4 分层）；`dsh-harness-concepts.md` §6.1（DSH 没有正式个人 FSM）。
- 修正建议：表前加“层级/范围”列或分组（L0 harness / L1 个人框架 / 宿主平台 / Team 插件）；不成立的维度标“不适用（范围/层级不同）”，不要写成能力差距；状态机行注明 DSH 无正式个人 FSM。

**M9. HTML 未明确两张图抽象层级不同，对比表易被误读为同层对照。**
- 位置：`#fig-exp2` 标题/lead、`#fig-dsh` lead、`#cmp-table` lead、`#exp2-vs-dsh` 定位判断。
- 证据：图 1 是组件/方法/状态转移/确认缺陷级；图 2 宣称层/契约级；HTML 有证据标签与定位说明，但无“抽象层级不同、不可逐格当同类架构对比”的明确声明。
- 修正建议：在图 1/图 2 标题或表前加“抽象层级/证据基础”说明与对比限制；表按层分组；对“成熟/完整/内聚”等判断加“（文档描述，未复核运行）”。

**M10. exp2 增量证据在当前工作区不可复核。**
- 位置：`#exp2-vs-dsh` 五条结论 2、`#exp2-increment`、`#fig-exp2` 顶部“场景装配层”与底部“已确认范围”、`#evidence-index`。
- 证据：当前工作区 `Experiments/exp2/script/` 只有 `call.ts`、`context.ts`、`fsm.ts`、`kernel-helpers.ts`、`kernel-types.ts`、`main.ts`、`model.ts`、`scheduler.ts`、`tools.ts`、`trace.ts`、`types.ts`、`util.ts`；没有 `agent-spec.ts`、`communication.ts`、`multi-agent-demo.ts`；`Experiments/exp2/` 内 grep 无 `AgentSpec`/`MessageBus`/`communication` 记录；当前仓库 `Experiments/exp2/harness状态机MVP.html` 为 28,488 字节，共享对象为 112,668 字节。
- 修正建议：若增量来自另一工作区/快照，注明路径、commit、时间，并标“当前仓库不可复核”；若指当前仓库，补文件或把相关结论降级为“未验证/另一快照”。同时注明共享 HTML 与仓库内旧版 HTML 的版本关系。

**M11. DshRuntime 跨边界输入不完整，“只通过…”排他表述不准确。**
- 位置：`#fig-dsh` 左侧 Chorus 框“跨边界使用”；`#dsh-notes` “边界在哪”“Chorus 适配层跨边界用了什么/没用什么”；独立 HTML 边界说明卡片。
- 证据：`src/runtime/session/dsh-runtime.ts` `DshRuntime.ensureHarness` 传 `profile='sdk'`、`provider`、`model`、`maxTokens`、`dshHome`、`initializeTimeoutMs`、`requestTimeoutMs`、env（含 `DEEPSEEK_API_KEY`）；`runtime-env.ts` 在 Electron 宿主加 `ELECTRON_RUN_AS_NODE=1`；`DshRuntime.close` 调 `harness.close()`。
- 修正建议：把“逐轮输入（prompt、sessionId、timeout）”与“启动配置（profile/provider/model/maxTokens/dshHome、API key env、Electron run-as-node）”“生命周期（close）”分列；把“只通过”改为“逐轮输入仅…；启动配置与生命周期另列”。

**M12. “未跨边界使用”清单混杂 Chorus 本地机制与 DSH 能力，措辞过强。**
- 位置：`#fig-dsh` 左侧“未跨边界使用”；`#dsh-notes` 用了/没用；独立 HTML 边界说明“不使用工具、上下文注入、事件流等能力”。
- 证据：记忆卡（`src/runtime/session/context-packet.ts`）与多 worker 编排（`src/runtime/slice/runtime-slice.ts`）是 Chorus 本地机制；工具/上下文注入/压缩/goal/plan/skill/Team/Subagent/Workflow 是 DSH 能力；对比表已写“实际工具由 DSH 宿主提供但 Chorus 未接工具事件/审批”。
- 修正建议：分“DSH 能力中适配层未调用/未消费”与“Chorus 侧自建、不进 DSH 边界”两栏；把“不使用”改为“Chorus 适配层未调用/未消费；DSH 宿主在 `profile=sdk` 下的内部默认行为不在本图断言”。

### Low（措辞/一致性）

**L1. 图例“右侧竖排线：同一实体的跨层一致性”对“工具 schema”是单向 5→3，不是双向一致性。**
- 位置：独立 HTML notes 卡片“右侧竖排线”；`#fig-dsh` 右侧旁路。
- 修正建议：改为“跨层契约：工具 schema（5→3，单向）；事件追加/恢复投影（2⇄4）；工具调用/canonical 结果（2⇄5）”。

**L2. “一句话回答：定义 → 运行循环 → 上下文 → 会话事实 + 能力层”把依赖/分层写成线性流程。**
- 位置：`#fig-dsh` 图例底部“一句话回答”；独立 HTML 同处。
- 修正建议：改为并列/依赖表述（如“单 agent 核心由运行循环、上下文、会话事实、能力四类关注点组成，定义在创建时绑定，均依赖宿主平台；边界外是…”），避免暗示时序。

**L3. “Subagent”与 Team/Workflow 并列为“可选扩展（插件）”不准确。**
- 位置：`#fig-dsh` 顶部虚线框第一行；`#dsh-notes` 边界在哪。
- 证据：`dsh-harness-concepts.md` §3.1（Subagent seam：Service Definition + provider registry；一个 agent 把任务委托给 child）。
- 修正建议：注明“Subagent = 委托 seam/服务；Team = 实验性团队插件；Workflow/Ralph = 可选编排能力”，并标范围选择。

**L4. “摘要写入会话事实”是合理推断但未被被引文档逐字覆盖。**
- 位置：`#fig-dsh` 层 ③ 契约；`#dsh-notes` 六层表 ③。
- 证据：`dsh-harness-concepts.md` §2.4 context 注入（durable）有依据；compaction 行描述压缩/裁剪但未逐字说摘要作为 session event。
- 修正建议：标“推断”或补 compaction 文档引用；或改为“durable 注入写入会话事实；压缩摘要是否落 session 事件待复核源码”。

**L5. 对比表差异结论使用“成熟/完整/内聚”等文档级判断，未标未验证。**
- 位置：`#cmp-table` 差异结论列（工具挂载、上下文组织、错误/重试/恢复、总体判断）。
- 修正建议：统一加“（文档描述，未复核运行）”或改为“文档描述为…”。

**L6. 独立 HTML 与 `#fig-dsh` 的“Chorus 适配层”措辞略有差异（“只通过单轮 prompt、会话恢复与只读权限约束接入，拿回最终回复与计数”），同样受 M11/M12 影响。**
- 位置：`dsh-single-agent-layers.html` 边界说明卡片；`harness状态机MVP.html` `#dsh-notes`。
- 修正建议：与 M11/M12 一并统一。

## 7. 未验证与不声称

- **未验证**：外部 DSH checkout（`D:\deepseek-harness` @ `9fb030ad35`、`.refs/dsh` @ `39163dd`）的源码与运行行为；本工作区无 `.refs/dsh`，无法复核 DSH 六层实现、错误分类、sandbox-policy、preset resume 等运行时细节；上述 DSH 结论均以仓库文档转述为准。
- **未验证**：共享 HTML 的 exp2 增量（`AgentSpec`/`MessageBus`/`multi-agent-demo`）在当前 Chorus 工作区不存在；无法判断是另一快照还是已删除。仅验证当前仓库 `Experiments/exp2/script/` 的 L0 生命壳部分（`scheduler.ts` 高优 LIFO/CI FIFO、`fsm.ts` 五状态循环等与图 1 一致）。
- **未验证**：L5/L6 真机/用户点检；本审计是静态文档与代码审计，不替代真实 DSH 会话或用户点检。
- **不声称**：本评审不修改任何图、HTML、SVG、`src/`、`tests/`、实验数据；只写本文件。本评审不判断 DSH 设计优劣，只判断图的证据标注、边界判据、事实准确性与对比有效性。
- **不声称**：`approve-with-issues` 不是对图中 DSH 结论的运行验证；修正 H1–H5、M1–M12 后，仍建议补 DSH 源码/运行复核（若需要作为权威架构图引用）。

## 8. 验收检查单（对应 `docs/conventions/review-protocol.md` §4）

| 检查项 | 结果 | 说明 |
|---|---|---|
| 1. 验收标准是否逐条满足 | unclear | 5 项审计要求均已逐项核查并给出证据位置；但被审图在“证据标注、边界判据、事实准确性、对比有效性”上有需修正项，不能判 pass |
| 2. evidence 是否真实、可打开、与声明一致 | fail | 共享文件哈希/内容已复核，DSH 文档路径可打开；但“六层划分”无文档出处、DSH 列混入 Chorus 事实/无依据断言、exp2 增量文件在当前工作区缺失，声明与证据不完全一致 |
| 3. 是否越界 | pass | 本次只读审计；只写 `.chorus/reviews/REV-exp2-dsh-audit-dev-reviewer.md`；未改图/HTML/SVG/src/tests/实验数据 |
| 4. gate/测试是否真跑过 | unclear | 文档审计无可运行门禁；已复核文件哈希、diff 一致性、代码符号与目录清单；DSH 源码/运行无法跑 |
| 5. 回归风险与遗漏项 | pass | 无代码改动，无回归风险；遗漏项为外部 DSH 源码/运行复核与 exp2 增量快照来源核实，已列为未验证 |

## 9. 最终 verdict

**approve-with-issues**（对应协议 §5 `request-changes`：有可修问题，修正前不作为权威图/文档证据引用；不构成 `block`/`reject`）。

核心保留项：六层内容多数有文档依据；会话事实层独立成层成立；Chorus DshRuntime 的逐轮输入输出与“未用工具/上下文注入/事件流”基本准确；两张图证据标签意识良好，三份 DSH 图形一致。

必须先修项：H1（六层划分标成文档事实）、H2（边界判据与共享设施）、H3（preset resume 契约）、H4（Team 参数泄漏进定义层）、H5（round 归层）；随后修 M1–M12，尤其是 M6/M7/M8/M9（对比表列错位、跨层维度、抽象层级说明）与 M10（exp2 增量证据不可复核）。
