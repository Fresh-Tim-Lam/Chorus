---
reviewer: "dev-reviewer"
task: "exp2-dsh-audit-v2"
review_task: "复检共享盘 exp2-dsh-audit/v2 的 DSH 单 agent 六层架构图三份产物（harness状态机MVP.html、dsh-single-agent-layers.html、dsh-single-agent-layers.svg）：逐条核对原评审 REV-exp2-dsh-audit-dev-reviewer.md 的 H1–H5、M1–M12、L1–L6 是否关闭；专项复核 M10 的 exp2 增量文件存在性/跟踪状态；检查新边界划分、证据标注、对比表是否引入新问题。只读审计；只写本评审文件，不覆盖原评审。"
verdict: approve-with-issues
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: unclear
  regression: pass
blockers: []
reasons:
  - "原评审 H1–H5、M1–M12、L1–L6 已全部关闭或仅余低风险措辞/图示边：六层明确标为整理者分析框架而非 DSH 官方分层；边界拆为外层 DSH 产品边界 + 内层单 agent 核心范围；定义层 resume 契约、Team 参数归位、round 归外层策略、会话事实层 H 定位、goal 状态归 H、DshRuntime 输入/启动配置/未使用清单均按意见修正；对比表新增层级/范围列并分列 DSH 核心与边界外 Team/Subagent/Workflow。"
  - "M10 专项复核结论：产出方说法在仓库分支 trae/agent-148b5606424185cd 上成立——commit 5ef202a 中三个文件存在且被 git 跟踪，字节数 4,061/5,964/7,272 与 HTML 一致；但三文件由 ef72465 引入，5ef202a 本身只新增 dsh-single-agent-layers.html；当前评审工作区分支 trae/agent-67949d17bdccb961（HEAD 51d809b）不含 5ef202a 与这些文件。v1 的『仓库没有』是分支/快照差异，不是虚构文件；v2 仍有『当前工作区/commit 5ef202a』未写分支名的表述残留。"
  - "仍存在/新增问题（均非阻断）：①对比表列头『DSH 边界外：多 agent / 编排』与新的双边界模型矛盾（Team/Subagent/Workflow 在外层 DSH 产品边界内、单 agent 核心外）；②图 2 宿主平台只画了 6→H 一条箭头，文字称其为框内各层共享底座，但未画 ②/⑤→⑥ 的模型适配 seam/能力 seam 及 ⑥→核心的依赖边；③图例『刻意不画类名』仍保留 AgentLoop 组件名、『虚线框 = 共享边界』措辞不准；④对比表两处引用/表述可更精确（inbox 在 §3.2/§4 而非 §2.2；模型解析在 Team child Session 语境）。"
  - "新边界划分、证据标注、对比表主体成立：外层/内层边界清楚，D/R/H 不互相冒充，证据标签区分分析框架/文档转述/代码事实/推断，未再发现把 Chorus 代码事实写进 DSH 列或把 Team 能力写成单 agent 核心。"
evidence_refs:
  - "/trae/shared/agv2_620fda9f69b65b9c32a074022ab4792c5107edc0/exp2-dsh-audit/v2/harness状态机MVP.html (127,628 字节，sha256 d721f607…b2b195d；#fig-dsh、#cmp-table、#dsh-notes、#exp2-increment、#evidence-index)"
  - "/trae/shared/agv2_620fda9f69b65b9c32a074022ab4792c5107edc0/exp2-dsh-audit/v2/dsh-single-agent-layers.html (27,249 字节，sha256 4248ee4f…25f4cf7)"
  - "/trae/shared/agv2_620fda9f69b65b9c32a074022ab4792c5107edc0/exp2-dsh-audit/v2/dsh-single-agent-layers.svg (20,467 字节，sha256 7fc96e1b…4b43d7d9)"
  - ".chorus/reviews/REV-exp2-dsh-audit-dev-reviewer.md (原评审，未改动)"
  - "docs/research/agent-framework/dsh-harness-concepts.md (§0、§1、§2.1–§2.5、§3.1–§3.4、§4、§6)"
  - "docs/refs/dsh-capability-notes.md (结论摘要、C1–C10)"
  - "docs/research/agent-framework/living-shell-layer-model.md、harness-state-machine-mapping.md、agent-framework-mvp-design.md、README.md"
  - "src/runtime/session/dsh-runtime.ts (DshRuntime.runLeadTurn、ensureHarness、close、getInfo)"
  - "src/runtime/session/lead-session.ts (runLeadTurnOnHarness、readLeadSessionAt/writeLeadSessionAt)"
  - "src/runtime/session/runtime-env.ts (sanitizeLeadRuntimeEnv)"
  - "src/runtime/session/context-packet.ts、src/runtime/slice/runtime-slice.ts、src/runtime/pool/roles.ts、src/runtime/pool/role-session.ts"
  - "Experiments/exp2/script/ (当前评审工作区分支 12 个 .ts，不含 agent-spec.ts/communication.ts/multi-agent-demo.ts)"
  - "仓库分支 trae/agent-148b5606424185cd：commit 5ef202a、ef72465；Experiments/exp2/script/agent-spec.ts、communication.ts、multi-agent-demo.ts、main.ts、fsm.ts、scheduler.ts"
---

# REV-exp2-dsh-audit-v2 — dev-reviewer 复检 verdict

> 复检对象：共享盘 `exp2-dsh-audit/v2/` 三份产物。只读复检；只写本文件，不覆盖原评审 `REV-exp2-dsh-audit-dev-reviewer.md`。
> 证据分级：**已验证**＝本次直接读到的共享 v2 文件、仓库文档/代码、git 对象与离线运行结果；**未验证**＝外部 DSH checkout 源码/运行行为；**分析判断**＝对图示边界/抽象层级的评价。
> 结论：`approve-with-issues`。原评审 High/Medium 问题全部关闭；仅余非阻断的图示边、列头措辞、M10 分支表述与少量引用精确性问题。

## 1. v2 产物与一致性

| 项 | 值 | 结论 |
|---|---|---|
| `v2/harness状态机MVP.html` | 127,628 字节；sha256 `d721f607…b2b195d` | 已读 `#fig-dsh`、`#cmp-table`、`#dsh-notes`、`#exp2-increment`、`#evidence-index` |
| `v2/dsh-single-agent-layers.html` | 27,249 字节；sha256 `4248ee4f…25f4cf7` | 已读全部说明卡片 |
| `v2/dsh-single-agent-layers.svg` | 20,467 字节；sha256 `7fc96e1b…4b43d7d9` | 与 `#fig-dsh` 内联 SVG、独立 HTML 内联 SVG 内容一致（仅 XML 声明差异） |
| 原评审 | `.chorus/reviews/REV-exp2-dsh-audit-dev-reviewer.md` | 未改动 |

## 2. 原评审问题逐条关闭情况

| 编号 | 原问题 | v2 状态 | 复检依据 |
|---|---|---|---|
| H1 | 六层划分被标成文档证据/DSH 官方分层 | **关闭** | 独立 HTML 标题/lead、`#fig-dsh` 图例“证据与分层声明”、底部注均明确“六层是整理者按文档章节重组的分析框架，不是 DSH 官方统一框架图；分层与边界是范围选择，不是文档事实”，并引 §0 两层/D-R-H 三层/两轴与 §6.5 |
| H2 | 边界判据不一致（宿主平台/定义/会话事实 vs Team/Subagent/Workflow） | **关闭** | 新双边界：外层实线框 = DSH 宿主/产品边界（所有插件与共享底座、Team/Subagent/Workflow 在内；Chorus 适配与外部服务在外）；内层虚线框 = 单 agent 核心范围（②③⑤）；D 为创建时声明输入，H 与宿主平台为共享底座/事实源；橙框明确“范围选择、仍在 DSH 产品边界内” |
| H3 | 定义层漏“恢复 session 用当前 preset 定义” | **关闭** | 层 ① 契约、`#dsh-notes` ①、对比表“可编辑/扩展”均写明“恢复 session 按 preset id 取当前定义，缺失拒绝” |
| H4 | 定义层混入 Team 的 spawn mode / tool_filter | **关闭** | 层 ① 示例只保留预设声明/人格提示/模型路由，并注明 Team spawn mode/tool_filter 属 Team 插件参数；橙框与 `#dsh-notes` ① 同步说明 |
| H5 | 运行循环层把 round 当核心工作循环 | **关闭** | 层 ② 职责改为 turn/step；示例注明“round 属 goal/Ralph 外层策略，不归本层”；橙框、底部注、对比表一致 |
| M1 | 能力层→宿主平台层箭头含“模型请求” | **关闭** | 该箭头已删除；层 ⑤ 契约只保留工具 schema/规范结果/能力 seam；`#dsh-notes` ⑤ 与图例明确“模型请求不在本层，运行循环经宿主模型适配 seam 请求外部 provider” |
| M2 | 文件/进程/沙箱统称外部依赖 | **关闭** | 底部注/独立 HTML 边界说明明确“模型 provider 是外部服务；fs/subprocess/sandbox 是 capability provider，可本地或远程，不统称外部依赖” |
| M3 | 会话事实层与 D/R/H 冲突、Session 重叠、Team 事实共享 | **关闭** | 层 ④ 标为 H（历史/持久事实；不专属单 agent），注明 Team 事实写入 Lead Session、与 Team 共用 session log；层 ② 持 live Session 句柄，H 持 durable log；图例声明“不是同一类运行组件，D/R/H 不能互相冒充” |
| M4 | 抽象层级混类名/实现细节 | **关闭（余低风险）** | 图 2 已移除 ToolRegistry/SessionEvent/JSONL/checkpoint 等；层 ⑥ 仍保留 `AgentLoop` 组件名，见 N4 |
| M5 | 上下文层 goal/plan 仅当引导、漏 durable 状态机 | **关闭** | 层 ③ 注明“goal 状态/事件归 H 层；摘要落事件=推断·待复核”；层 ④ 示例含 goal/plan 状态事件；`#dsh-notes` ③ 说明 plan 为 log-only 事件 + 软引导 |
| M6 | 对比表 DSH 列混入 Chorus 事实/无依据断言 | **关闭** | 表分列 DSH 核心 / DSH 边界外 / Chorus 实际；sandbox-policy、错误分类明确“被引文档未描述，本表不断言”；错误分类/超时 fallback 只在 Chorus 列；SDK 子进程只在 Chorus 列；模型解析的 child Session 表述移入 Team 列 |
| M7 | 对比表 DSH 列混入边界外 Team/Subagent 能力 | **关闭（余列头措辞）** | 新增“DSH 边界外：多 agent / 编排”列，spawn mode/tool_filter、subagent、Team send_message、记忆卡、Team dispatch audit 均移入该列；但列头“DSH 边界外”与双边界模型措辞冲突，见 N1 |
| M8 | 多个对比维度跨层/跨范围 | **关闭** | 新增“层级/范围与可比性”列：可编辑/扩展=范围差异；记忆=对 DSH 单 agent 核心不成立；权限/沙箱=跨层/跨范围；上下文=仅部分可比；通信=跨层/跨范围；运行循环/状态机=不适用同层对比；可观测=部分可比 |
| M9 | HTML 未说清两张图抽象层级不同 | **关闭** | `#exp2-vs-dsh` 警告框、图 1/图 2 标题与 lead、`#cmp-table` lead 均明确“图 1 组件/状态机级 vs 图 2 层/契约级，不能逐格当同类架构对比” |
| M10 | exp2 增量证据在当前工作区不可复核 | **关闭（余分支/commit 措辞）** | 见第 3 节专项核查；文件在仓库分支 `trae/agent-148b5606424185cd` 的 `5ef202a` 存在且被跟踪；v2 已加“若旧快照缺少请以包含该 commit 的工作区为准”；残留见 N3 |
| M11 | DshRuntime 跨边界输入不完整 | **关闭** | 左侧适配层分“逐轮输入/逐轮输出/启动配置与权限/生命周期”：profile=sdk、provider/model/maxTokens/dshHome、initializeTimeoutMs/requestTimeoutMs、API key env、read-only、Electron run-as-node、close() 均已列；与 `DshRuntime.ensureHarness`/`runLeadTurn`/`close` 及 `sanitizeLeadRuntimeEnv` 一致 |
| M12 | “未跨边界使用”混杂、措辞过强 | **关闭** | 分“DSH 能力：适配层未调用/未消费”与“Chorus 本地自建，不进 DSH 边界”；并声明“仅指适配层未调用 API，不断言 DSH 宿主 profile=sdk 内部默认行为” |
| L1 | 右侧竖排线“一致性”单向/双向措辞 | **关闭** | 改为“工具 schema（5→3，单向）”“工具调用 ⇄ 规范/缺失结果”“事件追加 ⇄ 历史/投影” |
| L2 | “一句话回答”线性流程 | **关闭** | 改为“单 agent 核心 = 运行循环 + 上下文 + 能力三类运行关注点，共享 H 会话事实底座，均依赖 all-plugin 宿主平台；D 创建时绑定；多 agent 在 DSH 边界内、核心外；Chorus 与外部服务在边界外” |
| L3 | Subagent 与 Team/Workflow 并称可选插件 | **关闭** | 橙框注明 Subagent 是委托 seam/服务，不是普通可选插件；是否算单 agent 能力取决于范围选择 |
| L4 | 摘要写入会话事实未标推断 | **关闭** | 层 ③ 契约、图例证据强度、`#dsh-notes` ③、对比表结论均标“推断·待复核” |
| L5 | “成熟/完整/内聚”把文档描述当运行事实 | **关闭** | 改为“文档描述为较完整…未复核运行，不能当已验证实现”；对比表结论强调 DSH 为文档级证据 |
| L6 | 独立 HTML 与 `#fig-dsh` 措辞不一致 | **关闭** | 两处 DshRuntime 说明与边界措辞一致，且 SVG 内容一致 |

## 3. M10 专项复核：exp2 增量文件存在性与 git 跟踪

**结论：产出方说法在其工作区分支上成立；v1 的“仓库没有”是评审工作区分支/浅克隆差异，不是虚构文件。v2 已加旧快照说明，但“当前工作区/commit 5ef202a”仍应补分支名与引入 commit。**

已验证事实：

1. **当前评审工作区**：`/workspace/Chorus-ucdr78g4` 在分支 `trae/agent-67949d17bdccb961`（HEAD `51d809b`）；`git cat-file -t 5ef202a` 报 `Not a valid object name`；`Experiments/exp2/script/` 仅 12 个 `.ts`，没有 `agent-spec.ts`、`communication.ts`、`multi-agent-demo.ts`。这解释了 v1 的观察。
2. **同一仓库的远程分支 `trae/agent-148b5606424185cd`**：浅克隆后 `git log` 包含 `5ef202a feat: update workspace`；`git ls-tree -r 5ef202a -- Experiments/exp2/script/` 显示三个文件均为 tracked blob：
   - `agent-spec.ts`（4,061 字节）
   - `communication.ts`（5,964 字节）
   - `multi-agent-demo.ts`（7,272 字节）
   与 v2 `#exp2-increment` 所列字节数一致。
3. **引入 commit 精度**：`git log --oneline -- agent-spec.ts communication.ts multi-agent-demo.ts` 仅显示 `ef72465`；`git show --stat 5ef202a` 只新增 `Experiments/exp2/dsh-single-agent-layers.html`。即：三文件**由 `ef72465` 引入，在 `5ef202a` 已存在并被跟踪**；v2 写“被 git 跟踪（commit 5ef202a）”不算错，但容易误读为 5ef202a 引入。
4. **行为与数据边界**：`git diff afa7602..5ef202a -- Experiments/exp2/script/fsm.ts Experiments/exp2/script/scheduler.ts` 为空（未改生命壳/调度）；`main.ts` 6 个 scenario 均用 `AgentSpec` 装配；`Experiments/exp2/runs.jsonl` 仍 37 行；离线 `multi-agent-demo.ts` 复跑全部 PASS；`main.ts` 2/3/4/6 重定向到 `/tmp` 复跑输出与 v2 摘要一致（bark 9/3/stop、retry 8/3/err:network、interleave 9/3/stop、delivery 2 轮）。

残留（N3）：v2 `#exp2-increment` 与 `#evidence-index` 的“当前工作区存在/commit 5ef202a”未写分支名；建议改为“在分支 `trae/agent-148b5606424185cd` 的 `5ef202a` 存在并被跟踪（由 `ef72465` 引入）；本评审工作区分支不同，故 v1 未见”。

## 4. 新问题与仍存在的问题

### N1（Medium）对比表列头“DSH 边界外：多 agent / 编排”与新的双边界模型矛盾
- 位置：`#cmp-table` 表头列 5；`#cmp-table` lead“把 DSH 单 agent 核心与边界外的 Team/Subagent/Workflow 分列”；同表“总体判断”行又正确写“位于 DSH 产品边界内、单 agent 核心外”。
- 证据：`#fig-dsh` 橙框与独立 HTML“边界与范围说明”均明确 Team/Subagent/Workflow/Ralph 在**外层 DSH 宿主/产品边界内、单 agent 核心范围外**；只有 Chorus 适配层与外部服务在外层 DSH 边界之外。
- 修正建议：列头改为“DSH 单 agent 核心外（仍在 DSH 产品边界内）：多 agent / 编排”；lead 同步改为“单 agent 核心外（DSH 边界内）”。不要再用无修饰的“DSH 边界外”。

### N2（Medium）宿主平台只画了 6→H 一条箭头，与“框内各层共享底座/核心依赖宿主平台”的文字不一致
- 位置：`#fig-dsh` 层 ⑥ 契约与底部注、图例“一句话回答”、`#dsh-notes` ⑤、独立 HTML 图例“跨层契约旁路”；图中层 ⑥→层 ④ 的单箭头（标签“共享底座：插件 / 服务 / seam”）。
- 证据：文字称“为框内各层与扩展插件提供插件生命周期、服务/事件总线、模型适配与可替换能力 seam”“单 agent 核心…均依赖 all-plugin 宿主平台”“模型请求经宿主模型适配 seam 到外部 provider（不在能力层）”“工具副作用经宿主可替换能力 seam 执行”；但图中没有任何 ⑥→①/②/③/⑤ 的依赖边，也没有 ②→⑥ 模型适配 seam、⑤→⑥ 能力 seam 或外部 provider 路径；图例把“模型请求”列为“跨层契约旁路”却没有对应路径。
- 修正建议：至少加一条从 ⑥ 到外层/内层的共享底座括号或总线（标“all-plugin 宿主底座：插件生命周期/服务/事件/seam”），并补 ②→⑥（模型适配 seam→外部 provider）与 ⑤→⑥（能力 seam）两条契约边；若刻意只画代表边，应在图例明确“仅画 host→H 代表边，其余依赖见文字”，避免图文矛盾。

### N3（Low）M10 分支/commit 表述不够精确
- 位置：`#exp2-increment` lead 与“可复现命令”上方说明；`#evidence-index` 行“exp2 AgentSpec / 通信增量”；`#evidence-index` 证据边界段。
- 证据：见第 3 节；当前评审工作区分支 `trae/agent-67949d17bdccb961` 无 `5ef202a` 对象；三文件由 `ef72465` 引入、在 `5ef202a` 已存在。
- 修正建议：写明分支 `trae/agent-148b5606424185cd`、引入 commit `ef72465` 与快照 commit `5ef202a`；保留“旧快照请核对 commit”的提示。

### N4（Low）图例“刻意不画类名”仍有 `AgentLoop` 组件名；“虚线框 = 共享边界”措辞不准
- 位置：`#fig-dsh` 层 ⑥ 示例“AgentLoop / 工具注册 / 会话日志 / Team 本身都是插件”；图例“刻意不画：类名 / 函数名 / 方法名 / 字段名”；独立 HTML 图例“符号”卡片“虚线框 = 分析范围 / 共享边界”。
- 证据：`AgentLoop` 是文档中的组件/插件名（`dsh-capability-notes.md` C10），与“不画类名”有轻微张力；图内唯一虚线框是“单 agent 核心范围（②③⑤）”，不是共享边界（共享的是 H 与宿主平台，位于虚线框外）。
- 修正建议：将示例改为“agent loop 插件 / 工具注册 / 会话日志 / Team 本身都是插件”，或明确“层内示例允许组件/插件专名，仅作例举”；“虚线框”改为“单 agent 核心分析范围”。

### N5（Low）对比表两处引用/语境可更精确
- 位置：`#cmp-table` 行“通信边界”DSH 核心列“（§2.2、§3.2 对 inbox 的说明）”；行“模型路由与适配”DSH 核心列“provider/model/reasoningEffort 解析…文档对 Team 另有…”。
- 证据：`dsh-harness-concepts.md` §2.2 是 turn/step/round/事件三分，inbox 在 §4 agent event 行（inbox/step/status/request/validation/continuation）与 §3.2 messaging/steer 行；§2.3 model route 行的解析生命周期写的是“Team 在创建子 Session 前解析 provider/model/reasoningEffort”，core 列只应保留“agent 通过模型适配器请求 provider；model 在 Session 创建时固定”，解析细节归边界外 Team 列。
- 修正建议：通信边界引“§3.2、§4”；模型路由 core 列删“provider/model/reasoningEffort 解析”或标注“解析生命周期属 Team child Session”，边界列保留解析细节。

### N6（Low）“工具副作用经宿主可替换能力 seam 执行”可更准确
- 位置：`#fig-dsh` 层 ⑤ 契约；独立 HTML SVG 同处。
- 证据：`dsh-harness-concepts.md` §2.5 工具在宿主内走统一执行管线（schema/规范输出/执行/缺失结果/回填）；§1 capability seam 例是 fs/subprocess/sandbox 等可替换 provider，不是所有工具执行都经 seam。
- 修正建议：改为“工具在宿主内执行；外部副作用经宿主可替换能力 seam（provider 可本地或远程）”。

### N7（Low）外层边界“外部服务在框外”与本地 capability provider 的表述可统一
- 位置：`#fig-dsh` 外层实线框标签、独立 HTML 边界说明“外层实线框”。
- 证据：底部注已说明 fs/subprocess/sandbox 等 capability provider 可本地或远程；本地 provider 作为插件在 DSH 外层边界内，只有远程/外部服务在框外。
- 修正建议：边界标签写“外部服务（远程 provider）在框外”，或加“本地 capability provider 仍在框内，远程 provider 在外”。

## 5. 边界划分、证据标注、对比表复检结论

- **边界划分**：双边界方案清楚解决了原 H2；外层 DSH 产品边界/内层单 agent 核心范围/橙框范围选择的层次可读；D、H、宿主平台“不在核心运行范围内但被核心使用/共享”的定位有文字与图示支撑。残留是 N1 列头措辞与 N2 宿主平台边。
- **证据标注**：分析框架（整理者重组）、文档转述（未复核源码/运行）、代码事实（已确认）、推断·待复核四类标注齐全；六层不再被写成 DSH 官方事实；压缩摘要落事件、DSH 错误分类/sandbox-policy 未被被引文档覆盖等均已显式标限。
- **对比表**：新增“层级/范围与可比性”列、DSH 核心/边界外/Chorus 三列分离，M6/M7/M8 的主体问题已修；不再把 Chorus 代码事实写进 DSH 列，不再把 Team 能力写成单 agent 核心，不成立的维度已标“不适用/仅部分可比/范围差异”。残留是 N1 列头、N5 两处引用/语境。
- **Chorus 适配**：DshRuntime 逐轮输入/输出、启动配置、只读环境、close、未调用/未消费与本地自建清单均与 `src/runtime` 代码一致；M11/M12 已关闭。
- **M10**：文件真实存在且被跟踪（在产出分支），离线 demo 与脚本化场景可复跑；原“文件不存在”矛盾已澄清为分支/快照差异；残留仅 N3 表述精度。

## 6. 未验证与不声称

- **未验证**：外部 DSH checkout（`9fb030ad35`、`39163dd`）源码与运行行为；本工作区无 `.refs/dsh`；DSH 内容仍为仓库文档转述，本次只复核文档与图示一致性。
- **未验证**：真实 API 场景（happy、unstable）未复跑（需要 `Experiments/hy4flash.txt`）；本次只复跑离线 `multi-agent-demo.ts` 与脚本化场景 2/3/4/6（重定向到 `/tmp`，未改历史数据）。
- **未验证**：L5/L6 真机/用户点检；本评审为静态文档/代码/图示审计，不替代真实 DSH 会话或用户点检。
- **不声称**：本次未修改 v2 图/HTML/SVG、`src/`、`tests/`、实验数据；只新增本评审文件，原评审文件未覆盖。
- **不声称**：`approve-with-issues` 不是对 DSH 运行行为的验证；N1/N2 等非阻断项建议修正后再作为权威图引用。

## 7. 最终 verdict

**approve-with-issues**

- 原评审 H1–H5、M1–M12、L1–L6 已全部关闭（M4/M7/M10 仅余低风险措辞/图示边）。
- M10 已澄清：三文件在仓库分支 `trae/agent-148b5606424185cd` 的 `5ef202a` 存在且被 git 跟踪，由 `ef72465` 引入；v1 未见是评审工作区分支/浅克隆差异。
- 仍存/新增问题：N1（表头“DSH 边界外”与双边界模型矛盾）、N2（宿主平台仅 6→H 一条边，缺核心依赖/模型与能力 seam 边）、N3（M10 分支/commit 表述）、N4（AgentLoop 类名/虚线框措辞）、N5（inbox/模型解析引用语境）、N6（工具副作用措辞）、N7（外部服务/本地 provider 表述）。均非阻断，建议按上述位置修正。
