# 0029 — 工具注册表：tools 是独立能力砖块，roles 自由组合工具 ID

> **用途**：解读用户 2026-11-26 纠正（D-221 / D-222），把 tools 从「角色自带字段」改定为**独立的一等能力目录**，角色只引用工具 ID、UI 通过 `role → tool bindings` 展开某 agent 的 tools；同时纠正 T-0024 的无效 L6 关闭。本文**只设计、不实现**：产出注册表 schema、初始声明目录草案、绑定模型、诚实四态、迁移路径、验收清单与开放问题。
> **状态**：设计解读完成（team-architect，2026-11-26，T-0025 / D-221 + D-222）；**提议（proposal）**——待 Lead 采纳、design-lead / visual-designer / dev-reviewer 评审；**未授权实现**。L5（真实 GUI）与 L6（用户点检）尚未进行；设计通过不等于验收通过。**T-0024 的 completed 与 tools 批注 resolved 已由 D-222 判定无效，不得作为后续 tools 实现通过依据。**
> **日期**：2026-11-26
> **读者**：用户（拍板范围与术语）、Lead（派发/门禁/验收）、design-lead、visual-designer、dev-implementer、dev-reviewer、todo-curator、`agent-tools.js` 模块 owner。
> **关联**：[`README.md`](README.md)（索引由 Lead 在拍板后补登，本文不改索引）、[`0027-agent-tools-display.md`](0027-agent-tools-display.md)（其「role 自带 `tools` 字段 / declared `AgentTool[]`」模型被本文覆盖，保留为历史）、[`../../todo/decisions.md`](../../todo/decisions.md) D-217 / D-218 / D-221 / D-222、[`../../evidence/AGENT-UI-ANNOTATIONS-001/t0024-closure-correction.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/t0024-closure-correction.md)（用户纠正原话）、[`../../evidence/AGENT-UI-ANNOTATIONS-001/d221-d222-tool-registry-design-note.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/d221-d222-tool-registry-design-note.md)（本设计短注）、[`../../team/tools.json`](../../team/tools.json)（初始目录草案，**declared，非 runtime-verified**）、[`../../team/roles/manifest.json`](../../team/roles/manifest.json)（只读核对：现有 12 角色无 `tools` 字段）、`src/desktop/renderer/shell/content/agent-tools.js`（当前 role-owned 展示实现，只读核对）。
> **裁决修订（T-0026，2026-11-26）**：用户已就 D-223–D-227 拍板。下文 §1–§6、开放问题与验收清单**保留为历史提案（pre-ruling proposal）**，不删除；裁决后的现行口径见文末「## 裁决修订（D-223–D-227，T-0026）」，冲突时以该节为准。`team/tools.json` 已按该节增补粗细分级、owner、未解析策略与风险分级。仍为**只设计、未实现**；L5 真实 GUI 与 L6 用户点检未做。
> **二次裁决修订（T-0027，2026-11-26）**：用户已就 D-228–D-232 拍板。下文 §1–§6、历史提案开放问题/验收清单，以及「裁决修订（D-223–D-227）」R1–R8 **一律保留为历史**；现行口径见文末「## 二次裁决修订（D-228–D-232，T-0027）」R9–R16，冲突时以 R9–R16 为准。**显式覆盖**：D-228 覆盖 D-224 / R2 的「role 级权威绑定」；D-230 覆盖 R5 / Q12 的「绑定时或调用时皆可提审」；D-232 覆盖 `chorus/tool-registry/v1`（升 v2）；D-231 细化 Q13 的写入方式并新增撤销期/销毁口径（时长与存储仍为开放参数）。本轮只改本 ADR、`team/tools.json` 与证据短注；未改产品代码、CSS、测试、todo、任务状态、`team/roles/manifest.json` 或索引；L5 / L6 仍未做。
> **三次裁决修订（T-0028，2026-11-26）**：用户已就 D-233–D-236 拍板。§1–§6、R1–R8、R9–R16、历史开放问题与验收清单**一律保留为历史**；现行口径见文末「## 三次裁决修订（D-233–D-236，T-0028）」R17–R24，冲突时以该节为准。D-233 闭合 Q15（权威绑定固定为 `team/agent-bindings.json`，按 `agent.id`，程序化写入/审计/回滚集中）；D-234 定稿 `Tools.组数.项数` 计数语义（项数=全部已绑定细项，与选中无关，粗组按展开全部细项计入）；D-235 给出有界保留/上限提案（精确数字仍待用户拍板，不承诺无限保留）；D-236 把悬浮窗上升为程序级独立基础设施（跨所有导航位置，区分进程内与进程重启持久化）。评审 N1 / N2 / V8 的缺口在 R21 修正。本轮只改本 ADR、`team/tools.json` 与本轮证据短注；未改产品代码、CSS、测试、todo、任务状态、`team/roles/manifest.json`、`team/agent-bindings.json`（本轮未创建）、既有证据或索引；L5 / L6 仍未做。

> **五次修订（T-0049，2026-11-27）**：用户批注「显示信息不够详细，补充工具作用以及 agent 怎么使用」，并拍板来源 = `team/tools.json` 声明字段（D-248）。本轮新增 `declaredDetailFields` 契约块与 13 条 `tools[].usage` 声明字段，定义字段含义、权威与悬浮详情渲染契约（declared facts only、readonly、missing=未记录、no execution claim）。字段语义变更属 R1，Lead 亲跑门禁；只改注册表 / ADR / 证据，不实现。现行口径见文末「## 五次修订（D-248，T-0049）— 悬浮详情声明字段」R27–R29，冲突时以该节为准。

## 背景与用户原话

用户纠正（登记于 `evidence/AGENT-UI-ANNOTATIONS-001/t0024-closure-correction.md`，D-221 / D-222）：

```text
没有看到未声明。
tools 就是底层能力的砖块：
read / write / edit / grep
以及 Chorus 封装的 evidence / decision / task 等。
tools 不依赖某个角色，是独立的；
可以自由拼装 role、给它选能力。
```

两条独立事实必须同时成立：

1. **领域模型纠正（D-221）**：tools 是独立能力砖块，不归角色所有；角色是工具 ID 的自由组合。
2. **验收纠正（D-222）**：此前把用户对验收清单的回答解读为「未声明（unknown）可见」并关闭 T-0024 是**错误**；用户明确「没有看到未声明」。T-0024 的 L6 通过结论无效，其完成记录不得作为后续 tools 实现通过依据。

> 「没有看到未声明」不是要求把文案改得更大，而是要求：① 不再把「用户回答了清单」当作「用户看到了目标状态」；② 新的展示必须由真实 GUI（L5）+ 用户点检（L6）重新证明；③ 诚实状态要说明**为什么**是 unknown，而不是只写「未声明」三个字让人误以为这里本该有工具。

## 职责

1. 定义独立工具目录的 schema 与初始声明目录草案（primitive / chorus-wrapped 两类），所有条目标注 `declared`、**非 runtime-verified**。
2. 定义 `role → tool bindings` 模型：角色只持有工具 ID 引用；UI 上「某 agent 的 tools」= 该 agent 的角色绑定 → 注册表解析的展开结果。
3. 在新模型下重新定义 honest 四态（present / explicit-none / unknown / failed），保持 `unknown ≠ none`、`failure ≠ empty`、`declared ≠ runtime-verified`，并针对 D-222 增加「用户未看到目标状态」的收口纪律。
4. 给出从当前 `agent-tools.js` role-owned 模型到注册表模型的迁移路径（设计层；本文不改产品代码）。
5. 给出验收清单与开放问题；不改写产品代码、CSS、测试、todo、任务状态、其它 ADR 或索引。

## 边界

- **只设计**：本轮只写 `docs/design/0029-tool-registry.md`、`team/tools.json`（目录草案）、`evidence/AGENT-UI-ANNOTATIONS-001/d221-d222-tool-registry-design-note.md`；不改 `src/`、`tests/`、CSS、`todo/`、任务状态、`docs/design/README.md` 索引或其它证据。
- **注册表是声明清单，不是运行事实**：`team/tools.json` 中每条 `verification: "declared"`；没有真实运行/证据前，禁止把任何条目标为 `runtime-verified`，禁止声称「已显示该 agent 调用过的所有 tools」。
- **与「调用过」隔离**：本目录描述「可用能力」（can call），不是 0024 的「可证过程」（did call）；不从调用事件、源码 import 或 MCP server 列表反推能力。
- **与协议/团队架构隔离**：0027 已后置的「含协议的最小测试团队架构」继续后置；本文不预置协议、拓扑、工具调用过程或入参出参。
- **不复用未澄清语义**：不借用 D-212 `detail-edges` 的边语义；不新增顶层页签或 API（本期无实现）。
- **关闭权不在 Agent**：L5/L6 由 Lead 组织；本 ADR 与短注都不是关闭 D-221/D-222 批注的依据。

## 决策

### 1. 领域模型：工具独立，角色只引用 ID（D-221）

```text
Tool（一等能力砖块）
  ├─ kind = primitive       底层读写/检索能力：read / write / edit / grep
  └─ kind = chorus-wrapped  Chorus 封装的领域能力：evidence / decision / task 等

Role（能力组合，不是工具所有者）
  toolIds: string[]        引用 Tool.id；可自由增删；同一 id 可被多个角色引用

Agent（运行时/展示实例）
  agent.role → role.toolIds → registry 解析 → 该 agent 的 tools
```

铁律：

1. **工具不属于角色**：`Tool` 条目只存在于注册表，角色契约里不得再内嵌工具本体或复制 `name/description/evidenceRef`。
2. **自由拼装**：新增/删除一个角色能力 = 改该角色的 `toolIds` 引用，不改注册表；新增一个工具 = 在注册表加条目，不改任何角色本体。
3. **不得由事件推断**：`toolIds` 只能来自声明绑定；运行事件只能证明「调用过」，不能证明「可调用」。
4. **展示即展开**：UI 展示的 tools 是解析后的**只读**结果；缺 id、缺绑定、读取失败都走诚实四态，不生成假工具项。

### 2. 工具注册表 schema（`team/tools.json`，`chorus/tool-registry/v1`）

> **⚠ 已被 D-232 / R13 覆盖（T-0027）**：schema 已显式升为 `chorus/tool-registry/v2`。本节 v1 字段表保留为历史，不得据此认定 v2 仍兼容 v1；细项 id / 层级 / riskModel / unresolvedToolId 不再伪装为 v1 兼容扩展。

顶层字段：

| 字段 | 类型 | 说明 |
|---|---|---|
| `schema` | string | 固定 `chorus/tool-registry/v1`；破坏性变更必须升版本（R1 门禁） |
| `status` | string | 本草案固定 `declared-not-runtime-verified` |
| `note` | string | 声明/验证口径说明，无绝对本机路径 |
| `tools` | Tool[] | 独立能力条目，id 全局唯一 |
| `roleBindings` | object | **示意草案（illustrative）**，权威绑定未来归 `team/roles/manifest.json`；此处只为展示绑定模型 |

单条 `Tool` 必填/可选字段：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `id` | string | 是 | 稳定 ID，全局唯一；展示名与 ID 分离，缺失名时退化为 ID，**不编造别名** |
| `kind` | `'primitive' \| 'chorus-wrapped'` | 是 | primitive = 底层能力砖块；chorus-wrapped = Chorus 封装的领域能力 |
| `name` | string | 否 | 展示名；缺失退化为 `id` |
| `description` | string | 否 | 一句话语义；缺失显示「未记录」，不臆造调用过程 |
| `source` | `'registry' \| 'declared'` | 是 | 声明出处：`registry` = 本注册表声明；`declared` = 仅外部声明、尚未收编。**不由事件推断** |
| `verification` | `'declared' \| 'runtime-verified'` | 是 | 初始目录一律 `declared`；只有带可复查运行证据才可升 `runtime-verified` |
| `evidenceRef` | string | 否 | 可复查出处，脱敏、无绝对本机路径；草案指向本 ADR 章节 |
| `tags` | `{ risk: string[], capability: string[] }` | 是 | `risk`：只读/写入/共享状态/需用户批准等风险标签；`capability`：能力标签，用于角色筛选与 UI 分类 |

> `source` 与 `verification` 是两个正交维度：`source` 回答「声明从哪来」，`verification` 回答「有没有运行证据」。旧 `AgentTool.source: 'declared'|'registry'` 把两者混在一起，本 schema 拆开。

### 3. 初始目录草案（declared，**非 runtime-verified**）

| id | kind | risk / capability 要点 |
|---|---|---|
| `primitive.read` | primitive | `read-only` / `filesystem.read` |
| `primitive.write` | primitive | `write` / `filesystem.write` |
| `primitive.edit` | primitive | `targeted-write` / `filesystem.edit` |
| `primitive.grep` | primitive | `read-only` / `text.search` |
| `chorus.evidence` | chorus-wrapped | `read-only,audit-visible` / `evidence.read,evidence.append` |
| `chorus.decision` | chorus-wrapped | `user-gated,shared-state` / `decision.create,decision.wait` |
| `chorus.task` | chorus-wrapped | `shared-state,write` / `task.create,task.claim` |

- 这四个 primitive 与三个 wrapped 直接来自用户列举；**没有**更多工具被擅自补入。
- 每条 `verification: "declared"`、`evidenceRef` 指向本 ADR 第 3 节；这是设计声明，不是对现有 runtime 能力的审计结论。
- wrapped 条目的 `capability` 标签按其声明语义给出（对应 D-069 decisions、共享任务板等既有设计），仍需后续真实证据核验；不得据此宣称 Chorus 已暴露对应可调用 API。

### 4. `role → tool bindings` 模型与 UI 展开

权威绑定位置：角色契约新增 `toolIds: string[]`（未来写入 `team/roles/manifest.json`，**本轮不改**）。示例（示意，非授权配置；见 `team/tools.json` 的 `roleBindings`）：

```text
lead            → [primitive.read, primitive.grep, chorus.evidence, chorus.decision, chorus.task]
dev-implementer → [primitive.read, primitive.write, primitive.edit, primitive.grep, chorus.evidence, chorus.task]
dev-reviewer    → [primitive.read, primitive.grep, chorus.evidence]
docs-curator    → [primitive.read, primitive.write, primitive.edit, primitive.grep]
```

展开算法（设计，不实现）：

```text
1. agent.role  → role.toolIds（声明绑定，只读）
2. 每个 toolId → registry.tools[id]（按 id 精确解析，不按名称模糊匹配）
3. 全部解析成功 → present（按注册条目渲染 id/name/kind/description/source/evidenceRef/tags）
4. toolIds 缺失 / null        → unknown（区分原因：未声明绑定、注册表未加载）
5. toolIds = []              → explicit-none（明确声明无）
6. toolId 在注册表找不到      → unknown + 明示「未解析 id: ...」，**不生成占位工具**
7. 角色或注册表读取异常/加载中 → failed，不静默降级为空列表
```

- 同一工具可被多角色引用；删除角色不影响注册表；注册表下线某 id 时所有引用它的角色一起落入未解析态（诚实可见，而不是自动消失）。
- `tags.capability` 可用于按能力筛选展示，`tags.risk` 可用于高风险的额外提示；但筛选/提示不改变「是否声明」的判定。

### 5. 诚实四态（新模型）

| 状态 | 触发条件 | 展示口径（建议） | 禁止 |
|---|---|---|---|
| `present` | `toolIds` 全部解析到注册条目 | 工具列表 + 数量 + kind 分类 | 把数量写成「调用次数」；把 declared 写成已验证 |
| `explicit-none` | 角色显式 `toolIds: []` | `未声明可调用 tools` | 显示成 unknown 或空 chips |
| `unknown` | 无 `toolIds` 字段 / `null` / 注册表未加载 / id 未解析 | `未声明（unknown）— 原因：...` | 只写「未声明」而不给原因；伪造工具项 |
| `failed` | 角色契约或注册表读取失败 / 加载中 | `读取失败，稍后重试；不伪造工具。` | 用空列表冒充成功 |

- `unknown ≠ none`、`failure ≠ empty`、`declared ≠ runtime-verified`、`role-owned ≠ tool-owned` 四条必须在测试与 L6 点检中逐项可证。
- **D-222 收口纪律**：任何「用户看到了 unknown 状态」的结论必须由 L5 真实 GUI 截图/日志 + L6 用户明确点检支撑；用户回答验收清单不等于看到了状态。若用户说「没有看到」，按未通过处理，不追认旧关闭。
- unknown 态需显示**原因**（未声明绑定 / 注册表未加载 / 未解析 id），避免用户再次产生「这里本该有工具却什么都没有」的困惑；但最终文案由 visual-designer + L6 定。

### 6. 从 `agent-tools.js` role-owned 模型的迁移路径（设计，不实施）

现状（只读核对）：`agent-tools.js` 在模块内定义 `AgentTool`（`id/name/description/source/evidenceRef`）、`resolveToolsView(tools, loadState)` 接收一个已按 agent 传入的 `tools` 数组、四态已存在但数据源缺失；工具事实上由角色/声明节点自带（role-owned），没有独立目录、没有 `kind`、没有 `tags`、没有 `role → tool` 绑定。T-0024 基于该模型实现并被错误关闭。

| 阶段 | 内容 | 依赖 | 验收要点（未来任务） |
|---|---|---|---|
| M0（本轮） | 定义 schema、初始 declared 目录草案、绑定与四态模型、迁移与开放问题；留证据短注 | D-221/D-222；只读 `agent-tools.js` / `manifest.json` | 本文 + `team/tools.json` + 短注；**零** `src/` 改动；评审 + Lead 采纳 |
| M1（后续独立任务） | 角色契约加 `toolIds`（declared 绑定），不接 UI、不改注册表语义 | M0 拍板；Lead 派发与写域登记 | `manifest.json` 校验：所有 id 在注册表存在；无 id 时保持 unknown |
| M2（后续独立任务） | 只读 resolver：`(agent.role, registry) → 四态视图`；`agent-tools.js` 保留现有导出名以降低回归面，仅替换数据来源；详情窗增加 `kind`/`tags` 只读字段 | M1；Q1/Q3 拍板 | 四态负控测试；D-204~D-220 无回归；L5 + L6 重新执行 |
| M3（后续独立任务） | 双跑确认后移除 declared agent catalog 的 role-owned `tools` 字段；0027 状态改为被 0029 取代并互链 | M2 双跑通过；用户 L6 | 无残留 role-owned 数据；索引由 Lead 更新 |
| M4（后续独立任务） | runtime 验证 pass：逐条把有真实证据的条目从 `declared` 升为 `runtime-verified` | 可复查运行证据；R1 门禁 | 无证据条目保持 declared；升级可回退 |

- **回滚**：逐阶段可回退——M1 撤销 `toolIds` 字段；M2 恢复旧 resolver 数据源；M3 恢复旧字段；M4 把 `verification` 改回 `declared`。schema 破坏性变更必须升版本号，不静默改 `v1`。
- **不把 T-0024 当依据**：M2 的 L5/L6 必须重新做；旧 `t0024-closure.json` 的 `acceptanceBasis` 已失效，只能作为历史记录。
- **R1 门禁**：注册表 schema 变更、角色绑定批量改写属 R1；由 Lead 亲跑门禁，执行者自报不算验收（验收 L0–L6 不变）。

## 后果

**正**

- 工具成为可复用、可审计的一等能力；角色切换只改 ID 引用，不再复制工具本体。
- 「显示所有 tools」有了可复查的展开来源；每个显示项都能指到注册条目与 `evidenceRef`。
- `source` / `verification` 拆分后，「声明了」和「验证了」不再互相冒充；D-222 的错误收口有了结构性防复发点。

**负**

- 当前无任何 `runtime-verified` 条目，初始目录在真实验证前只能显示声明信息，即时价值有限。
- 角色绑定尚未写入角色契约（本轮不改），近期 UI 仍会落入 unknown；必须靠「原因」文案与重新 L6 来避免用户困惑。
- 迁移需要多轮独立任务与双跑；在 M2 前 UI 不能声称已按新模型展示。

## 替代方案（弃选）

| 方案 | 弃选理由 |
|---|---|
| 继续在角色里写 `tools` 字段（T-0024 模型） | 用户明确否定：工具不依赖角色；与 D-221 直接冲突 |
| 从运行时调用事件反推「所有 tools」 | 混淆「调用过」与「可调用」，与 0024 可证过程冲突 |
| 从源码 import / MCP server 自动抓取能力 | 不稳定、含不可调用项，且泄漏本机路径与内部实现 |
| 把工具塞进协议/团队架构图一起展示 | 0027 已明确后置；「有点乱」约束要求本期收敛 |
| 一开始就做 runtime-verified 目录 | 当前无证据来源；会把声明伪装成运行事实，重蹈 D-222 覆辙 |

## 依赖

- 只读事实源：`agent-tools.js`（当前四态与详情窗实现）、`team/roles/manifest.json`（12 角色无 `tools` 字段）、`docs/design/0027-agent-tools-display.md`、`todo/decisions.md` D-217/D-218/D-221/D-222、`evidence/AGENT-UI-ANNOTATIONS-001/t0024-closure-correction.md`。
- 未来实现依赖：注册表读取与校验（schema `chorus/tool-registry/v1`）、角色契约 `toolIds` 字段、只读 resolver、四态负控测试。
- 门禁：design-lead（信息架构/状态语义）+ visual-designer（视觉/文案密度）+ dev-reviewer（schema 与迁移）评审；L5 真实 GUI、L6 用户点检由 Lead 组织，Agent 不得替代。
- 索引补登（`docs/design/README.md`、`evidence/AGENT-UI-ANNOTATIONS-001/README.md`）由 Lead 处理，本文不改。

## 约束

- 本轮写域仅 `docs/design/0029-tool-registry.md`、`team/tools.json`、`evidence/AGENT-UI-ANNOTATIONS-001/d221-d222-tool-registry-design-note.md`；不改产品代码、CSS、测试、todo、任务状态、索引或其它证据。
- `team/tools.json` 所有条目 `verification: "declared"`；`roleBindings` 为 illustrative，非授权配置；不得据此声称工具已可调用或已验证。
- 四态必须可区分；unknown 需给原因；失败不得静默降级为空；不伪造工具 id / 名称 / 描述 / 证据出处。
- T-0024 旧关闭无效；不得用它证明任何后续 tools 实现通过。
- 提交带 `Decision:` 与 `Why:`（不变量 L10）；自报 PASS 不算验收（验收 L0–L6）。

## 开放问题

> **历史提案（pre-ruling）**：下表反映 D-223–D-227 之前的开放问题。其中 Q1 / Q2 / Q3 / Q6 / Q9 已由用户裁决闭合，闭合映射见文末「裁决修订」R6 与 R7；原表保留作决策演进留痕。

| # | 问题 | 本 ADR 建议 | 影响 |
|---|---|---|---|
| Q1 | 注册表的权威 owner 与写域是谁？（team-architect / product-architect / Lead） | 由 Lead 拍板并登记 owner；草案暂由 team-architect 产出 | 决定 M1–M4 谁有权改 schema 与目录 |
| Q2 | wrapped 工具粒度：`chorus.evidence` 还是 `chorus.evidence.read/write`？ | 先按用户原话用整块 `chorus.evidence` / `chorus.decision` / `chorus.task` | 影响 id 稳定性与未来细分成本 |
| Q3 | `toolIds` 权威绑定放哪里：角色契约内字段还是独立 `team/role-tools.json`？ | 优先角色契约 `toolIds`；`team/tools.json` 的 `roleBindings` 仅为示意 | 决定 M1 写域与校验入口 |
| Q4 | 详情窗是否显示 `kind` / `tags` / `verification`？折叠阈值 N0 与默认状态？ | 建议详情窗加只读 kind/风险标签；阈值与默认仍交 visual-designer + L6（D-218 Q3 未闭合） | 影响「有点乱」是否解决与 L6 文案 |
| Q5 | `runtime-verified` 的判定证据与格式是什么？ | 先定义「有可复查证据 + Lead 亲跑门禁」，格式另立 | 决定 M4 能否执行；无标准则一律 declared |
| Q6 | 未解析 toolId 归入 unknown 还是独立第五态？ | 归入 unknown 并明示原因，避免第五态复杂化 | 影响四态测试与文案 |
| Q7 | 初始角色绑定示意由谁确认？哪些角色先验？ | 本草案只示意；由 Lead + 用户对角色能力集拍板 | 决定 M1 落哪些绑定 |
| Q8 | D-222 之后如何重新做 L6（用户「没有看到未声明」）？ | 以真实 GUI 展示目标状态 + 用户明确点检为准，不接受清单代答 | 决定何时可关闭 tools 批注 |
| Q9 | 高风险 `tags.risk` 是否触发绑定/执行前批准？ | 先只做展示提示，不引入执行门；需要时另立决策 | 防止本 ADR 顺手改变权限模型 |
| Q10 | schema 校验器与 R1 门禁落点？ | 先人工核对；自动化归后续独立任务 | 决定 v1 能否机器验收 |

## 验收清单（供 Lead / 用户点检逐项核验）

- [ ] 本文含状态 / 日期 / 背景 / 决策 / 后果 / 替代方案 / 开放问题 / 关联，及职责、边界、设计取舍、依赖、约束、迁移路径、验收清单；**未**改其它 ADR、索引、todo、任务状态或产品代码。
- [ ] `team/tools.json` 通过 JSON 解析；`schema = chorus/tool-registry/v1`；7 条工具 id 唯一，`kind` 仅 primitive / chorus-wrapped，每条 `verification = declared`。
- [ ] 初始目录恰好包含 primitive.read/write/edit/grep 与 chorus.evidence/decision/task；无擅自新增工具；`evidenceRef` 无绝对本机路径。
- [ ] `roleBindings` 明确标注 illustrative，所有引用 id 在 `tools[]` 中存在；未写入角色契约、未授权实现。
- [ ] 绑定模型满足：工具不属于角色、同一 id 可多角色引用、UI 展示 = `agent.role → toolIds → registry` 展开。
- [ ] 四态齐备且 `unknown ≠ none`、`failure ≠ empty`、`declared ≠ runtime-verified` 可证；unknown 带原因；非 present 态不生成可点击假工具。
- [ ] D-222 收口纪律入文：T-0024 关闭无效；L5/L6 必须重做；「用户回答清单」不等于「用户看到状态」。
- [ ] 迁移路径 M0–M4 分阶段、每步可回退、无产品代码改动；明确 R1 门禁与 Lead 亲跑要求。
- [ ] Q1–Q10 在 M1 实现前有拍板记录；尤其 Q1 owner、Q3 绑定位置、Q8 L6 重做方式未定前不得进入实现。
- [ ] Lead 已采纳并登记 D-221 / D-222 的设计结论；design-lead / visual-designer / dev-reviewer 评审齐备；L5 真实 GUI 与 L6 用户点检完成前不得关闭 tools 批注。

## 裁决修订（D-223–D-227，T-0026）

> **状态**：生效裁决下的现行设计口径；**只设计、不实现**，L5 / L6 仍未做。上文 §1–§6 保留为历史提案，未逐条改写；冲突时以本节为准。
> **裁决来源**：[`../../todo/decisions.md`](../../todo/decisions.md) D-223 / D-224 / D-225 / D-226 / D-227；[`../../evidence/AGENT-UI-ANNOTATIONS-001/tool-registry-rulings-d223-d227.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/tool-registry-rulings-d223-d227.md)（用户原话留痕）。
> **本轮落地**：本节 ADR 增补、`team/tools.json` 增补、证据短注 [`../../evidence/AGENT-UI-ANNOTATIONS-001/d223-d227-tool-registry-revision-note.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/d223-d227-tool-registry-revision-note.md)。未改产品代码、CSS、测试、todo、任务状态、索引，也未改 `team/roles/manifest.json`。

### R1. D-223 — wrapped 工具粗细分级（保留粗组 + 新增细项）

- **粗粒度工具组（group）继续保留**：`chorus.evidence` / `chorus.decision` / `chorus.task`（历史提案 §3 的 7 条一律不删）。
- **细粒度操作项（operation）新增**：`chorus.evidence.read`、`chorus.evidence.append`、`chorus.decision.create`、`chorus.decision.wait`、`chorus.task.create`、`chorus.task.claim`；与粗组原有 `tags.capability` 一一对应，不引入用户未点名的其它能力。
- 层级表示：细项以 `parent` 指向粗组，粗组以 `expandsTo` 列出细项；`granularity` 取值 `group | operation | atomic`（primitive 为 `atomic`，无子层级）。
- **角色可绑定任一层级**：绑定粗组 = 绑定其全部细项；绑定细项 = 只声明该操作；两者可混用。
- **UI 按层级展开**：展示粗组时展开其子项；展开是展示行为，不改变 `toolIds` 的声明事实，也不把子项当成「调用过」。
- 细项与粗组同样 `verification: declared`、`source: registry`、`evidenceRef` 指向本节；不得据此宣称对应 API 已可调用。

### R2. D-224 — 权威绑定位置 = `team/roles/manifest.json`

> **⚠ 已被 D-228 / R9 覆盖（T-0027）**：权威绑定改以 **per-agent** 为键；role（`team/roles/manifest.json` 的 `toolIds`，若存在）降级为默认/组合模板，不再对任何具体 agent 具权威性。本节原文保留为历史，冲突以 R9 为准。

- 权威 `role → toolIds` 绑定的**唯一位置**是 `team/roles/manifest.json` 的角色 `toolIds` 字段。
- `team/tools.json` 的 `roleBindings` 继续且仅作 **illustrative 草案**；其 `authoritativeSource` 指向 manifest，不得反向把 tools.json 当绑定源。
- **本轮不改** `team/roles/manifest.json`（写域/任务边界之外）；当前 12 角色仍无 `toolIds`，真实角色近期仍落入 unknown。写入 `toolIds` 属 M1 独立任务与独立写域。
- 历史提案 §4「未来写入 manifest」由此定稿为「权威即 manifest 的 `toolIds`」；§4 的绑定模型与展开算法本身不变。

### R3. D-225 — `team/tools.json` owner = team-architect + Lead 审核

- 日常维护 / 编辑 owner：**team-architect**；审核与 R1 门禁：**Lead**。
- schema 破坏性变更、粗细层级批量增删、风险分级调整属 R1：Lead 亲跑门禁，执行者自报不算验收（验收 L0–L6 不变）。
- 该 owner 只覆盖 `team/tools.json`；不改 `AGENTS.md` 写域表（由 Lead 统一处理），不据此扩大本任务写域。

### R4. D-226 — 未解析 toolId → unknown，原因固定「绑定 ID 未解析」

> **⚠ 已被评审 N2 限定（T-0028，见 R21.2）**：固定文案「绑定 ID 未解析」**只**适用于「toolId 在注册表按 id 查不到」这一种情形。D-230 / R11 的「id 可解析但未获批准 / 已撤销」路径改用独立 reason code（`BINDING_NOT_APPROVED` / `BINDING_REVOKED`），**不得**再写「绑定 ID 未解析」。本节原文保留为历史，R21.2 为现行口径。

- 角色绑定了注册表中不存在的 toolId 时：`state = unknown`、`reason = "绑定 ID 未解析"`，并显式列出未解析 id。
- **不伪造工具**（不造 id / name / description / evidenceRef）、**不静默跳过**（不得从列表悄悄删除）、**不新增第五态**（仍为 present / explicit-none / unknown / failed 四态）。
- 与历史提案 §4 第 6 步、§5 unknown 行一致；本裁决把原因文案固定下来，四态测试须含该负例。
- 注册表未加载 / 读取失败仍分别走 unknown（原因：注册表未加载）与 failed，不与「绑定 ID 未解析」混同。

### R5. D-227 — 风险分级，高风险可提用户拍板（非实现门禁）

> **⚠ 触发点已被 D-230 / R11 覆盖（T-0027）**：高风险审批点固定为**绑定时**；调用时按已批准绑定放行，不再逐个弹窗。分级本身（low/medium/high）与非实现门禁口径保留，冲突以 R11 为准。

- 每条工具新增 `riskLevel`：`low`（read-only）、`medium`（write / targeted-write / audit-visible）、`high`（shared-state / user-gated）；原 `tags.risk` 作为细粒度标签保留。
- **高风险绑定或调用可升级到用户明确批准**：`escalation = "optional-user-approval"`、`autoAuthorize = false`；这是声明的策略口径，**不是执行门禁**，本轮不实现拦截或审批流。
- 粗组风险取其细项最高级：`chorus.decision` / `chorus.task` = `high`，`chorus.evidence` = `medium`；粗组展开后高风险子项仍需分别提示。
- `riskLevel`（分级）与 `tags.risk`（标注）是两个维度；分级不自动改变绑定合法性、不自动拒绝调用。

### R6. 历史提案 → 裁决闭合映射

| 历史条目 | 裁决后状态 |
|---|---|
| §2 顶层 schema 字段表 | 增 `owner`（D-225）、`unresolvedToolId`（D-226）、`riskModel`（D-227）、`hierarchy`（D-223） |
| §3 初始目录 7 条 | 保留为 group / atomic；新增 6 条 operation（D-223，用户明确授权，不属「擅自新增」） |
| §4 绑定位置「未来写入 manifest」 | 升级为「权威即 manifest.json 的 `toolIds`」（D-224）；tools.json `roleBindings` 保持 illustrative |
| §5 unknown 行 | reason 固定为「绑定 ID 未解析」（D-226） |
| Q1 owner | 已闭合：team-architect + Lead（D-225） |
| Q2 wrapped 粒度 | 已闭合：粗细分级并存（D-223） |
| Q3 绑定位置 | 已闭合：`team/roles/manifest.json` 的 `toolIds`（D-224） |
| Q6 未解析第五态 | 已闭合：unknown + 固定原因，无第五态（D-226） |
| Q9 高风险提审 | 已闭合为设计口径：可提用户拍板，非实现门禁（D-227） |

### R7. 裁决后新增开放问题

> **⚠ 本轮后续处置（T-0027，不改写原表）**：Q12 由 D-230 / R11 闭合（触发点 = 绑定时）；Q13 由 D-228 / R9 重构（manifest role `toolIds` 不再是权威）+ D-231 / R12 部分回答（审批后程序化写入 per-agent tools，撤销期与销毁的时长/存储仍开放）；Q14 由 D-232 / R13 闭合（显式升 v2）；Q11 由 D-229 / R10 的双栏计数口径细化，最终计数文案仍待 L6。原表保留为历史。

| # | 问题 | 本 ADR 建议 | 影响 |
|---|---|---|---|
| Q11 | 粗组展开时，子项是否逐条计入 tools 数量？ | 只计绑定层级项，展开子项为详情，不重复计数 | 影响前端计数与 L6 文案 |
| Q12 | `riskLevel = high` 的「提用户拍板」触发点是绑定时还是调用时？ | 两处皆可提；本轮只声明口径，触发实现另立任务 | 决定未来门禁设计范围 |
| Q13 | `team/roles/manifest.json` 的 `toolIds` 何时写入、由谁写？ | M1 独立任务，Lead 派发并登记写域；本轮未写 | 决定 UI 何时脱离 unknown |
| Q14 | 细项 id（`chorus.evidence.read` 等）是否需 schema 升版？ | 层级字段为 v1 内增补、非破坏性；若改 id 规则再升版本 | 决定 R1 门禁是否触发 |

### R8. 追加验收要点（并入历史「验收清单」，原清单不删）

- [ ] `team/tools.json` 解析通过；原 7 条 group / atomic 完整保留；新增 6 条 operation 均有 `parent` 与 `granularity: operation`，粗组有 `expandsTo`。
- [ ] 顶层 `owner.maintainer = team-architect`、`owner.reviewer = Lead`；`unresolvedToolId.reason = "绑定 ID 未解析"`；`riskModel.enforcement` 明示非实现门禁。
- [ ] `roleBindings` 仍标 illustrative，`authoritativeSource` 指向 `team/roles/manifest.json`；manifest 本轮未改。
- [ ] 四态仍为四态；未解析 id 负例落 unknown 且原因固定；无伪造、无静默跳过、无第五态。
- [ ] Q11–Q14 拍板前不得进入实现；M1–M4 与 T-0024 的 L5 / L6 重做要求不变。

## 二次裁决修订（D-228–D-232，T-0027）

> **状态**：生效裁决下的现行设计口径（本 ADR 的最新节）；**只设计、不实现**，L5 / L6 仍未做。§1–§6 与 R1–R8 保留为历史，未逐条改写；冲突时以本节 R9–R16 为准。
> **裁决来源**：[`../../todo/decisions.md`](../../todo/decisions.md) D-228 / D-229 / D-230 / D-231 / D-232；[`../../evidence/AGENT-UI-ANNOTATIONS-001/tool-registry-rulings-d228-d232.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/tool-registry-rulings-d228-d232.md)（用户原话留痕）。
> **本轮落地**：本节 ADR 增补、`team/tools.json` 升至 `chorus/tool-registry/v2`、证据短注 [`../../evidence/AGENT-UI-ANNOTATIONS-001/d228-d232-tool-registry-v2-revision-note.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/d228-d232-tool-registry-v2-revision-note.md)。未改产品代码、CSS、测试、todo、任务状态、`team/roles/manifest.json`、既有证据文件或索引。

### R9. D-228 — 权威绑定 per-agent；role 仅默认/组合模板（覆盖 D-224 / R2）

> **⚠ 已被 D-233 / R17 闭合（T-0028）**：本节「权威源 Q15 = OPEN」不再成立；权威 per-agent 绑定固定为 `team/agent-bindings.json`（按 `agent.id`，程序化写入/审计/回滚集中）。`tools.json` 的 `agentBindings` 与 role 的 `toolIds` 均不再是权威。per-agent 键与 role 模板降级的原则不变；本节原文保留为历史。

- 权威 `agent → toolIds` 绑定的键是 **agent 实例**（per-agent），不是 role。
- `team/roles/manifest.json` 的角色 `toolIds`（若未来写入）仅为**默认能力模板 / 组合参考**：可作为新 agent 的初始默认值，但对任何具体 agent 都不具权威性，不得覆盖该 agent 自己的绑定。
- `team/tools.json` 同时保留两块**示意**数据：`roleBindings`（模板示意，D-224 历史位置）与新增 `agentBindings`（per-agent 示意）；二者 `_status` 均为 `illustrative-draft-not-authoritative`。权威 per-agent 绑定的落点（存储、owner、写域）尚未定义，见 Q15。
- 展开算法更新（设计，不实现）：

```text
1. agent.id → 权威 per-agent binding（按 agent 实例键精确解析；权威源 Q15 待定）
2. 无 per-agent binding → role 默认模板（仅声明默认值；须在 UI 标明来源 = role-template）
3. toolId → registry.tools[id]（按 id 精确解析，不按名称模糊匹配）
4. 全部解析成功 → present；无绑定 / id 未解析 → unknown（原因按 D-226/R4 固定）；
   toolIds=[] → explicit-none；读取失败 → failed
```

- 来源透明：视图须标明每条绑定来自 `agent` 还是 `role-template`；「来自模板」不等于「该 agent 显式声明」。
- **SUPERSEDES**：D-224 / R2「权威绑定唯一位置 = manifest role `toolIds`」。该原文与 §4 保留为历史；role 模板不再权威。

### R10. D-229 — Tools 双栏层级 + 核心详情悬浮窗

> **⚠ 计数口径已被 D-234 / R18 定稿；悬浮窗范围已被 D-236 / R20 覆盖（T-0028）**：本节「展开子项不重复计数」的两读歧义被 R18 的「全部已绑定叶子项 + id 去重、与选中无关」替换；本节把浮窗放在 Tools 列表语境下的定位被 R20 的「程序级独立基础设施、跨所有导航位置」覆盖。双栏层级、五个状态词汇与 Covenant 扩展标注保留为历史且仍有效；`Tools.组数.项数` 的视觉文案仍交 L6。

- 展示标签固定为 `Tools.组数.项数`（例：`Tools.3.7`，**illustrative-only**，非真实 agent 数据）。
  - `组数` = 左栏可见的绑定层级组数；`项数` = 细项条目数；展开子项不重复计数（承接 Q11 历史建议）。精确计数口径与文案仍待 L6 定。
- 区域为**双栏**：左栏显示工具组（粗组 `granularity: group`，primitive `atomic` 作为单组显示）；点击左栏某组后，右栏显示其内部细项（`expandsTo` / `parent` 对应 operation）。右栏初始为空，直到有组被选中。
- **详情悬浮窗是 Chorus 核心设计**，不是辅助 tooltip：状态词汇 `hover / unpinned / pinned / minimized / resizable`。
- 交互词汇只读核对 `tool/covenant/viewer/covenant.html`（原文未改、未复制 CSS/JS）：

| 状态 | Covenant 中可观察的词汇 | Chorus 设计口径 |
|---|---|---|
| `hover` | `state:"hover"`、`HOVER_CLOSE_MS=120`、`scheduleHoverClose()`、pointerenter/leave、`.cvn-win` | 瞬态预览；离开延时关闭，移入窗体内取消关闭 |
| `unpinned` | `w.pinned === false`、`closeUnpinned()`、点击别处关闭 | 默认态；点击/悬停可保留为 `clicked` |
| `pinned` | `.pin-btn.on`、`w.pinned = true`、state 转 `clicked`、清 closeTimer | 点击别处不关闭；需显式取消 |
| `minimized` | **无同名小窗状态**；仅有侧栏 `nav-collapsed`（`#btn-nav` 收起/展开） | Chorus 设计扩展，借折叠语义；非 Covenant 已实现状态，不写成「参考了现成实现」 |
| `resizable` | **无同名小窗状态**；仅 `textarea{resize:vertical}` 与 window `resize` 处理器，`.cvn-win` 为固定 360px | Chorus 设计扩展；尺寸/持久化参数未定 |

- `clicked`（点击保留）在 Covenant 中是 `hover → clicked` 的过渡态；本设计归入 `unpinned` 范畴（保留但未钉住），不新增第六态到工具的 present / explicit-none / unknown / failed 四态。
- 悬浮窗尺寸、最小化/缩放状态的持久化与恢复属开放项（Q19）；本轮只定状态词汇与归属，不实现。

### R11. D-230 — 高风险审批前移到绑定时；调用时按已批准绑定放行

- 高风险（`riskLevel: high`）工具在 **绑定时** 提用户拍板；审批通过后，运行时调用按**已批准绑定**放行，不再逐个弹窗（除非另有新决策）。
- **SUPERSEDES**：R5 / D-227「绑定或调用皆可提审」与 R7 Q12「触发点两处皆可」。触发点固定为绑定时。
- 安全等级分级与 `tags.risk` 标注保留；`riskModel.enforcement` 仍为 `declared-policy-only-not-an-implementation-gate`：本轮只声明审批点口径，不实现拦截、审批流或调用门禁。
- 调用时若引用未获批准的绑定（例如审批被撤销、绑定被改写），按 D-226 / R4 的 unknown + 原因处理，不静默放行、不伪造已批准状态。

### R12. D-231 — 审批后程序化写入 + 评审项撤销期与销毁

> **⚠ 已被 D-235 / R19 细化（T-0028）**：撤销期结束后**隐藏评审项、保留审计记录**；新增有界（TTL + cap + 归档/压缩）保留提案。精确的 `auditRetentionTtl` / `auditMaxRecords` / `auditMaxBytes` 数值仍是显式开放参数（Q20 / Q21），不承诺无限保留。本节审批后程序化写入与「销毁仅针对评审项、不得删审计记录」的纪律不变，原文保留为历史。

- 评审通过后**立刻程序化写入**对应 agent 的 tools（设计意图，未实现）；不把流程停在手工配置或设计草案。
- 评审项生命周期（设计声明）：`pending-approval → approved → written → revocation-window → destroyed`。
  - `revocation-window`：评审通过后保留一段可反悔/撤销时间；
  - `destroyed`：生命周期结束后销毁评审项以减少占用。
- **时长与存储是显式开放参数**（Q16 / Q17）：不臆造秒数、TTL、存储位置或保留策略；`team/tools.json` 中相应字段为 `null` 并标 `explicit-open-parameter`。
- 纪律：销毁对象仅为**评审项**；不得据此删除决策/证据审计记录（不变量 L10、§6 记忆机制）。程序化写入不改变工具条目的 `verification: declared` 事实，也不构成 T-0024 式「已实现」结论。

### R13. D-232 — schema 升为 `chorus/tool-registry/v2`

- `team/tools.json` 顶层 `schema = "chorus/tool-registry/v2"`，并记 `schemaHistory.supersedes = "chorus/tool-registry/v1"`。
- **SUPERSEDES**：§2 的 v1 字段表、Q14「细项 id 是否需升版」。v2 为显式升版，旧 reader 不得按 v1 静默读取新结构；破坏性变更仍属 R1 门禁（Lead 亲跑）。

### R14. 历史条目 → 本轮覆盖映射（不删原文）

> **⚠ T-0028 后续覆盖见 R22**：本表是 D-228–D-232 相对更早历史的闭合映射；D-233–D-236（Q15/Q18/Q19/Q16/Q17）相对 R9–R16 的闭合另见 R22，两表并存，均不删原文。

| 历史条目 | 本轮状态 |
|---|---|
| D-224 / R2「manifest role `toolIds` 权威」 | **SUPERSEDED** by D-228 / R9：role 降为模板 |
| §4「绑定未来写入 manifest」、tools.json `roleBindings.authoritativeSource` | **REFRAMED**：示意模板；权威 = per-agent 绑定（落点 Q15 未定） |
| R5 / D-227「绑定或调用提审」、Q12 | **SUPERSEDED / CLOSED** by D-230 / R11：仅绑定时 |
| Q13「manifest `toolIds` 何时/由谁写」 | **REFRAMED** by D-228（不再权威）+ **PARTLY ANSWERED** by D-231 / R12（审批后程序化写入 per-agent；时长/存储仍开放） |
| Q14「细项 id 是否升版」 | **CLOSED** by D-232 / R13：v2 |
| Q11「展开子项是否计数」 | **REFINED** by D-229 / R10 双栏计数；最终文案待 L6 |
| `chorus/tool-registry/v1`、§2 字段表 | **SUPERSEDED** by D-232 / R13 |
| §1–§6、历史提案开放问题/验收清单、R1–R8、T-0024 关闭 | **保留为历史**；T-0024 关闭按 D-222 仍无效 |

### R15. 本轮新增开放问题（Q15–Q19）

| # | 问题 | 本 ADR 口径 | 影响 |
|---|---|---|---|
| Q15 | 权威 per-agent 绑定的存储位置、schema 与 owner 是谁？（role manifest 已不权威） | 未定；`agentBindings` 仅示意，权威源留 `OPEN` | 决定 M1 写域与 resolver 读取入口 |
| Q16 | 评审项撤销期时长 / 计数起点？ | 未定；JSON 字段 `null`，显式开放 | 决定可反悔窗口与自动销毁触发 |
| Q17 | 撤销期存储位置与 `destroyed` 的删除语义？ | 未定；不得删除决策/证据审计记录 | 决定存储实现与合规边界 |
| Q18 | `Tools.组数.项数` 的精确计数与文案（展开子项是否计入项数）？ | 本 ADR 给默认口径，L6 定稿 | 影响前端计数与用户点检 |
| Q19 | 悬浮窗 `minimized` / `resizable` 的状态持久化与恢复？审批由用户还是 Lead 执行？ | 未定；仅定状态词汇 | 决定 UI 状态模型与审批流归属 |

> **⚠ 三次裁决后续处置（T-0028，不改写原表）**：Q15 由 D-233 / R17 闭合（权威源 = `team/agent-bindings.json`）；Q18 计数语义由 D-234 / R18 闭合（文案仍 L6）；Q16 / Q17 由 D-235 / R19 细化（原则生效、参数仍开放，并新增 Q20 / Q21）；Q19 由 D-236 / R20 部分闭合（程序级范围 + 进程内导航持久化），**进程重启持久化**与**审批执行者**仍开放（Q22 / Q23）。原表保留为历史。

### R16. 追加验收要点（并入 R8 与历史验收清单，原清单不删）

- [ ] 本 ADR 含 R9–R16 新节、R1–R8 保留且带显式覆盖标记；§1–§6 与历史开放问题/验收清单未删。
- [ ] `team/tools.json` 通过 JSON 解析，`schema = chorus/tool-registry/v2`，`schemaHistory.supersedes = v1`；13 条工具 id 唯一、全部 `verification: declared`。
- [ ] `bindingModel.authority = per-agent`、`roleAuthoritative = false`，`SUPERSEDES D-224` 明示；`agentBindings` / `roleBindings` 均标 illustrative，权威源 Q15 为 `OPEN`。
- [ ] `uiModel` 含 `Tools.<组数>.<项数>`、双栏左组右细项、悬浮窗为核心；五个状态齐备且 `minimized` / `resizable` 诚实标为 Chorus 设计扩展，未谎称 Covenant 已实现。
- [ ] `riskModel.approvalModel.approvalPoint = binding-time`、调用时按已批准绑定放行；`enforcement` 仍为声明口径非实现门禁。
- [ ] `bindingLifecycle` 含审批后程序化写入、撤销期、销毁；时长/存储为 `null` + 显式开放，未臆造参数；不得删除审计记录。
- [ ] 只写三处（本 ADR、`team/tools.json`、本轮证据短注）；未改产品代码、CSS、测试、todo、任务状态、manifest、既有证据或索引；L5/L6 仍未做，T-0024 关闭仍无效。
- [ ] Q15–Q19 在 M1 实现前有拍板记录；提交带 `Decision:` + `Why:`，自报 PASS 不算验收。

## 三次裁决修订（D-233–D-236，T-0028）

> **状态**：生效裁决下的现行设计口径（本 ADR 最新节）；**只设计、不实现**，L5 / L6 仍未做。§1–§6、历史开放问题/验收清单、R1–R8、R9–R16 一律保留为历史，未逐条改写；冲突时以本节 R17–R24 为准。
> **裁决来源**：[`../../todo/decisions.md`](../../todo/decisions.md) D-233 / D-234 / D-235 / D-236；[`../../evidence/AGENT-UI-ANNOTATIONS-001/tool-registry-rulings-d233-d236.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/tool-registry-rulings-d233-d236.md)（用户原话留痕）。
> **本轮落地**：本节 ADR 增补、`team/tools.json` 增补（仍为 `chorus/tool-registry/v2`、13 条 `declared` 工具）、证据短注 [`../../evidence/AGENT-UI-ANNOTATIONS-001/d233-d236-tool-registry-third-revision-note.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/d233-d236-tool-registry-third-revision-note.md)。未改产品代码、CSS、测试、todo、任务状态、`team/roles/manifest.json`、`team/agent-bindings.json`（本轮未创建）、既有证据文件或索引。
> **评审缺口同步修复**：T-0026 / T-0027 评审 N1（group→child 审批派生）、N2（未批准/已撤销 reason code）、visual-designer V8（四态未按双栏重述）在本节 R21 一并修正，不另起 ADR。

### R17. D-233 — 权威 per-agent 绑定 = `team/agent-bindings.json`（闭合 Q15，覆盖 R9 的 OPEN 权威源）

- 权威 per-agent 绑定的**唯一落点**固定为 `team/agent-bindings.json`：按 `agent.id` 聚合；**程序化写入、审计与回滚集中**在该文件/其配套流程中完成。
- **SUPERSEDES**：R9「权威源 Q15 = OPEN」；`team/roles/manifest.json` 的角色 `toolIds` 与 `team/tools.json` 的 `agentBindings` / `roleBindings` **均不再是权威绑定源**，只作默认/组合模板与示意。role 模板对任何具体 agent 都不具权威性（承接 D-228 / R9，不变）。
- 本轮**不创建** `team/agent-bindings.json`（写域之外）：权威文件由 M1 独立任务建立；在它存在且可解析前，真实 agent 仍按四态落 `unknown`（原因 `BINDING_ABSENT` / `REGISTRY_NOT_LOADED`，见 R21），不得用 tools.json 示意数据冒充已绑定。
- 展开算法更新（设计，不实现）：

```text
1. agent.id → team/agent-bindings.json[agent.id]（按实例键精确解析）
2. 该键不存在 → role 默认模板（仅声明默认值；UI 标明 source=role-template；不得覆盖 agent 自身绑定）
3. toolId → registry.tools[id]（按 id 精确解析；粗组按 expandsTo / parent 派生细项）
4. 解析 + 审批校验（R21.3 派生规则）→ present / explicit-none / unknown / failed
5. 审计与回滚：对权威文件的每次写入留追加式审计条目；回滚按同一集中入口执行，不散落多处
```

- 来源透明不变：视图仍须标明每条绑定来自 `agent` 还是 `role-template`；「来自模板」不等于「该 agent 显式声明」。
- **Q15 闭合**；M1 的阻塞点从「权威源未定」转为「权威文件尚未创建」（本 ADR 不实现）。

### R18. D-234 — `Tools.<组数>.<项数>` 计数语义定稿（闭合 Q18 计数口径，细化 R10 / Q11）

- `组数` = **左栏可见的绑定组数**：绑定的粗粒度组（`granularity: group`）各计 1；绑定的 atomic primitive 作为单组各计 1；细项单独绑定时归入其 `parent` 组展示（V3 默认口径，L6 可复核）。
- `项数` = **全部已绑定细项（叶子项）总数**，与左栏当前选中哪个组**无关**：绑定的 atomic primitive 计 1；绑定的 operation 计 1；绑定的粗组按其 `expandsTo` 的**全部**细项计入；同一叶子 id 被粗组与直接绑定同时命中时**按 id 去重只计一次**（不重复计数）。
- 因此「展开子项是详情、不重复计数」的旧口径被替换为上述**全量叶子计数 + id 去重**：粗组绑定不再只算组条目本身，而是算它展开后的所有细项。例（derived-illustrative，非真实 agent 数据）：绑定 `primitive.read` + `chorus.evidence` + `chorus.task.create` ⇒ 左栏 3 组（`primitive.read`、`chorus.evidence`、`chorus.task`），叶子项 4（`primitive.read`、`chorus.evidence.read`、`chorus.evidence.append`、`chorus.task.create`）⇒ `Tools.3.4`。
- **SUPERSEDES**：R10 / `uiModel.counting`「item = bound items，expanded children not double-counted」的两读歧义（评审 V1 / V2）与 Q18 的待定计数口径；文案/字号等视觉细节仍交 L6，但计数语义由 D-234 固定。
- 四态下的计数诚实性见 R21：`unknown` / `failed` **不得**用 `Tools.0.0` 冒充，避免与 `explicit-none` 混淆。

### R19. D-235 — 撤销期后隐藏评审项、保留审计；有界保留设计（原则生效，参数待拍板）

- 撤销期（`revocation-window`）结束后：**隐藏详细评审项**（从常规 UI 移除/折叠），但**保留其审计记录**（追加式、可复核；不变量 L10 与 AGENTS §6）。「隐藏」不是「删除」，「销毁」仅针对评审项本体，不触及决策/证据审计记录。
- 用户追问「记录放多久？怎么限制无限增长？」——本节给出**有界（bounded）**方案草案，**不承诺无限期/无限量保留**：
  1. **分层**：评审项本体（热数据）只在撤销期内保留可操作状态；到期后转隐藏/归档，常规视图不再加载。
  2. **TTL**：审计记录设固定保留期 `auditRetentionTtl`；到期不立即删除，先进入归档/压缩层。
  3. **Cap**：同时设条数上限 `auditMaxRecords` 与字节上限 `auditMaxBytes`；任一触发即执行归档/压缩（滚动最旧优先），保证占用有上界。
  4. **Archive / compaction**：归档层保留 `decisionRef` / `toolId` / `agentId` / `ts` / `sha256` 指针与摘要；压缩把多条旧记录归并为一个带摘要与指针的记录，**不删除审计身份与可追溯链**。
  5. **不得删除项**：决策记录、证据记录、已知约束（constraint）与不变量 L10 相关审计；这些只能被新条目 supersede，不能因 cap 被丢弃。
- **精确数字是开放参数**：`auditRetentionTtl`、`auditMaxRecords`、`auditMaxBytes` 及归档落点/格式均**未从 D-235 推导得出**，标记 `explicit-open-parameter`、JSON 留 `null`，**须用户最终拍板**（见 Q20 / Q21）。不得臆造秒数、天数或上限，不得写成「永久保留」。
- **REFINES**：R12「撤销期时长/存储 null、销毁评审项」——原则部分按 D-235 生效（隐藏 + 保留审计 + 有界增长），参数仍开放；Q16 撤销期时长、Q17 存储/销毁语义继续保留，新增 Q20 / Q21 承接保留期与上限。

### R20. D-236 — 悬浮详情窗上升为程序级基础设施（覆盖 R10 的列表内定位，部分闭合 Q19）

- 悬浮详情窗是 **Chorus 应用级独立基础设施**：跨**所有导航位置**存在，不绑定单个 Agent 页签、工具列表或任何单一视图（用户原话「跨整个程序所有导航位置……相当于一个独立的窗」）。
- **未来类型 / 触发点**：用户明确「后续会有各种各样的类型，在各种地方触发」。因此浮窗只定义通用容器与状态词汇（R10 的 `hover / unpinned / pinned / minimized / resizable` 继续适用），内容类型与触发点集合保持**开放可扩展**，本轮不枚举具体类型、不预置触发点清单。
- **必须区分两种持久化**：
  - **进程内导航持久化**（同一运行进程内，切换页签/导航位置后浮窗状态仍保持）：由「跨所有导航位置」直接支持，是本裁决的意图范围；
  - **进程重启持久化**（应用退出再启动后恢复浮窗位置/尺寸/最小化状态）：D-236 **未规定**，保持 `OPEN`；不得根据「独立窗」措辞推断为已要求或已实现。
- **SUPERSEDES**：R10 / `uiModel.detailPopover` 把浮窗放在 Tools 列表语境下的定位；`uiModel.detailPopover` 保留为**一个使用实例**，程序级归属见 `popoverInfrastructure`（tools.json）。
- **Q19 部分闭合**：范围与进程内持久化定稿；**重启持久化**与**审批执行者（用户 vs Lead，评审 N3）**仍开放，见 Q22 / Q23。

### R21. 评审缺口修复（N1 / N2 / V8；不另起 ADR）

> 来源：`.chorus/reviews/REV-T-0026-design-lead.md`、`.chorus/reviews/REV-T-0027-design-lead.md`（N1 / N2）与 `.chorus/reviews/REV-T-0027-visual-designer.md`（V8）。均为非阻塞评审意见，本轮在现行节内显式修正，历史原文保留。

#### R21.1 两栏布局的四态重述（V8）

| 状态 | 左栏 | 右栏 | 计数标签 | 禁止 |
|---|---|---|---|---|
| `present` | 显示已绑定组（粗组 + atomic 单组） | 显示选中组的细项；atomic 显示自身详情 | `Tools.<组数>.<项数>`（按 R18） | 伪造工具项；把展开当调用 |
| `explicit-none` | 空，显示「未声明可调用 tools」 | 空 | `Tools.0.0` | 显示成 unknown 或空 chips |
| `unknown` | 空或仅显示可解析部分 | 显示**原因文案**（R21.2 的 reason code），不放假工具 | 不显示数字，显示 `Tools.unknown` + 原因 | 用 `Tools.0.0` 冒充 explicit-none |
| `failed` | 显示读取失败与重试提示 | 同左（或空并给出失败说明） | 不显示数字 | 用空列表冒充成功 |

- 四态仍互斥、无第五态；浮窗的 `clicked` 仍归入 `unpinned`，**不**并入工具数据四态。
- `unknown ≠ none`、`failure ≠ empty`、`declared ≠ runtime-verified`、`role-template ≠ 显式声明` 四条在双栏下逐项可证。

#### R21.2 distinct reason codes（N2；修正 R4 / `unresolvedToolId.note`）

| code | state | 触发条件 | 展示原因（固定文案） |
|---|---|---|---|
| `BINDING_ID_UNRESOLVED` | unknown | toolId 在注册表按 id 查不到 | `绑定 ID 未解析：<id>` |
| `BINDING_ABSENT` | unknown | `agent.id` 无权威绑定且无 role 模板 | `无权威绑定（且无 role 模板）` |
| `REGISTRY_NOT_LOADED` | unknown | 注册表未加载/不可用 | `注册表未加载` |
| `BINDING_NOT_APPROVED` | unknown | id 可解析，但高风险审批未记录/待批 | `绑定未获批准`（**不得**写「绑定 ID 未解析」） |
| `BINDING_REVOKED` | unknown | id 可解析，但批准被撤销/绑定已撤销 | `绑定已撤销`（**不得**写「绑定 ID 未解析」） |
| `READ_FAILED` | failed | 角色/权威文件/注册表读取异常 | `读取失败，稍后重试；不伪造工具` |

- 固定原因「绑定 ID 未解析」**只**适用于 `BINDING_ID_UNRESOLVED`；D-230 / R11 的未批准/被撤销路径必须用 `BINDING_NOT_APPROVED` / `BINDING_REVOKED`，不得复用该文案。D-222「unknown 必须解释为什么」保持可机器验证。
- M2 负控测试须 pin 上述固定文案、验证四态互斥、验证未解析 id 被显式列出、验证无伪造项；`closedVocabulary: true`。

#### R21.3 group→child 审批派生（N1；补 R11 / `approvalModel`）

- 绑定粗组时，**审批要求从其展开子项派生**：若 `expandsTo` 中任一子项 `riskLevel = high` 且 `escalation = user-approval-at-binding-time` / `autoAuthorize = false`，则该粗组绑定中的该子项必须先在绑定时获批；调用时按**已批准的子项**放行（`pass-if-binding-approved`）。
- 审批记录粒度 = **解析后的细项**（不是粗组条目本身）；`riskLevelFrom` 仍取最高风险子项，审批派生与之同源。
- 未获批准子项在调用时落 `unknown + BINDING_NOT_APPROVED`；被撤销落 `unknown + BINDING_REVOKED`；**不得静默放行、不得伪造已批准状态**（承接 R11）。
- 本规则须写入 M1/M2 resolver 规格；`enforcement` 仍为 `declared-policy-only-not-an-implementation-gate`，本轮不实现拦截/审批流。

### R22. 历史条目 → 本轮覆盖映射（不删原文）

| 历史条目 | 本轮状态 |
|---|---|
| Q15「权威 per-agent 源未定」/ R9 `authoritativeSource.status = OPEN` | **CLOSED** by D-233 / R17：`team/agent-bindings.json`，按 agent.id，集中写入/审计/回滚 |
| `tools.json` `agentBindings` / role `toolIds` 作为权威 | **SUPERSEDED** by D-233 / R17：降为示意/模板，不再权威 |
| R10 / Q18 / Q11「item=bound items，展开不重复计数」歧义（V1/V2） | **SUPERSEDED / FIXED** by D-234 / R18：项数=全部已绑定叶子项，粗组按 expandsTo 全计，id 去重，与选中无关 |
| R12「撤销期时长/存储 null；destroyed=销毁评审项」 | **REFINED** by D-235 / R19：到期隐藏评审项 + 保留审计 + 有界 TTL/cap/归档/压缩提案；数字仍开放 |
| R10「悬浮窗位于 Tools 列表」/ Q19 范围 | **SUPERSEDED** by D-236 / R20：程序级独立基础设施，跨所有导航位置；重启持久化仍 OPEN |
| R4「未解析固定原因『绑定 ID 未解析』」/ `unresolvedToolId.note` 折叠未批准路径 | **SCOPED** by R21.2：该文案只用于 `BINDING_ID_UNRESOLVED`；未批准/已撤销用独立 code |
| R11「调用时未批准→unknown + 原因」未给 reason code | **REFINED** by R21.2 / R21.3：`BINDING_NOT_APPROVED` / `BINDING_REVOKED` + 组到子项派生 |
| §5 四态按单列表定义（V8） | **RE-SPECIFIED** by R21.1：按双栏重述，无第五态 |
| §1–§6、R1–R8、R9–R16、历史开放问题/验收清单、T-0024 关闭 | **保留为历史**；T-0024 按 D-222 仍无效 |

### R23. 本轮开放问题（Q20–Q23）

| # | 问题 | 本 ADR 口径 | 影响 |
|---|---|---|---|
| Q20 | 审计保留期 `auditRetentionTtl` 与上限 `auditMaxRecords` / `auditMaxBytes` 的具体数值？ | **OPEN，须用户最终拍板**；D-235 未给数字，JSON 为 `null` + `explicit-open-parameter`；不得写无限保留 | 决定有界归档/压缩触发点 |
| Q21 | 归档层落点、格式与压缩摘要字段（含禁删项）？ | **OPEN**；提案为追加式归档 + `sha256` / `decisionRef` 指针，决策/证据/constraint 审计禁删 | 决定存档可复核性与合规边界 |
| Q22 | 悬浮窗是否跨进程重启持久化（位置/尺寸/最小化）？ | **OPEN**；D-236 只覆盖进程内跨导航位置，不推断重启持久化 | 决定 UI 状态模型与存储 |
| Q23 | 审批执行者是用户还是 Lead（承接 Q19 的 N3）？与程序化写入者如何分工？ | **OPEN**；用户裁决与 R11/R12 写「提用户拍板」，但执行者/写入者未定 | 决定审批流任务归属 |

> 承接未闭：Q16（撤销期时长/计数起点）、Q17（撤销期存储与 `destroyed` 语义）在 D-235 后仍为参数开放；V3（细项单独绑定在左栏的呈现）为 L6 视觉复核项。Q15 由 R17 闭合，Q18 计数语义由 R18 闭合（文案仍 L6），Q19 由 R20 部分闭合（余 Q22 / Q23）。

### R24. 追加验收要点（并入历史验收清单，原清单不删）

- [ ] 本 ADR 含 R17–R24 新节；§1–§6、R1–R8、R9–R16 与历史开放问题/验收清单保留，并在 R4 / R9 / R10 / R12 / R14 / R15 加显式 supersession 标记。
- [ ] `team/tools.json` 通过 JSON 解析；`schema = chorus/tool-registry/v2` 未升版；13 条工具 id 唯一且全部 `verification: declared`；`tools[]` 本体未被改动。
- [ ] `bindingModel.authoritativeSource` 指向 `team/agent-bindings.json`（D-233），按 `agent.id`；`agentBindings` / role `toolIds` 明示不再权威；本轮未创建权威文件。
- [ ] `uiModel.counting` 按 D-234：`组数`=左栏组数、`项数`=全部已绑定叶子项、粗组按 expandsTo 全计、id 去重、与选中无关；含 derived 示例。
- [ ] `bindingLifecycle` 按 D-235：到期隐藏评审项、保留审计、不得删决策/证据记录；有界 TTL/cap/归档/压缩提案齐备，精确数值 `null` + `explicit-open-parameter`，无「无限保留」承诺。
- [ ] `popoverInfrastructure` 按 D-236：程序级、跨所有导航位置、不绑定单页签/列表；进程内导航持久化与进程重启持久化显式区分，后者 `OPEN`；未来类型/触发点开放。
- [ ] `unresolvedToolId.reasonCodes` 为闭集；「绑定 ID 未解析」只用于 `BINDING_ID_UNRESOLVED`；`BINDING_NOT_APPROVED` / `BINDING_REVOKED` 文案不含「未解析」；四态在双栏下重述且互斥。
- [ ] `riskModel.approvalModel.groupToChildDerivation` 明示粗组按展开子项派生绑定时审批，未批准/撤销子项落 unknown，不静默放行。
- [ ] 只写三处（本 ADR、`team/tools.json`、本轮证据短注）；未改产品代码、CSS、测试、todo、任务状态、manifest、`team/agent-bindings.json`、既有证据或索引；L5/L6 仍未做，T-0024 关闭仍无效。
- [ ] Q20–Q23 在对应实现任务前拍板；提交带 `Decision:` + `Why:`；自报 PASS 不算验收（验收 L0–L6）。

## 四次裁决修订（D-237，T-0030）— 权威源革命式替换（不变量 L13）

> **状态**：现行事实口径；**只改注册表 / ADR / 证据，不实现**，L5 / L6 仍未做，T-0030 **不因此标记完成**。上文 §1–§6、R1–R8、R9–R16、R17–R24 及历史开放问题/验收清单**一律保留为历史**，未逐条改写；冲突时以本节为准。
> **裁决来源**：[`../../todo/decisions.md`](../../todo/decisions.md) D-237（用户 2026-11-27：“我们不做兼容，一律革命式”）；[`../../evidence/AGENT-UI-ANNOTATIONS-001/tool-registry-no-compat-d237.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/tool-registry-no-compat-d237.md)（用户原话留痕）；[`../../AGENTS.md`](../../AGENTS.md) 不变量 L13（禁止补丁式设计）。
> **本轮落地**：本节 ADR 增补、`team/tools.json` 权威源字段的革命式替换、证据短注 [`../../evidence/AGENT-UI-ANNOTATIONS-001/t0030-no-compat-authoritative-source-applied.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/t0030-no-compat-authoritative-source-applied.md)。未改产品代码、CSS、测试、todo、任务状态、`team/agent-bindings.json`、既有证据或索引。

### R25. D-237 + 不变量 L13 — `authoritativeSource` 从设计期标记替换为现行事实

- **现行事实**：权威 per-agent 绑定存储 = `team/agent-bindings.json`（`chorus/agent-bindings/v1`，按 `agent.id` 键控，程序化写入/审计/回滚集中）；该文件**已 materialized**（当前 `agents={}`、零批准）。真实 agent 无绑定 → `unknown + BINDING_ABSENT`，绝不落 `explicit-none`。
- **革命式替换**：`team/tools.json` 的 `bindingModel.authoritativeSource.status = DEFINED-PATH-NOT-MATERIALIZED`、`materialized=false` 被直接改写为 `status = MATERIALIZED`、`materialized=true`，并删除原 `historicalNote` / “本轮不创建权威文件”的设计期口径。**这不是兼容债务**：不保留兼容 shim、不保留双语义、不以“旧 reader 还需要”为理由。
- 同步改写 `roleBindings` / `agentBindings` 两块示意数据中仍称“权威源 `OPEN (Q15)` / store not yet defined / 落点未定”的 `authoritativeSource` 字段：它们现在指向同一现行事实，消除同一文件内“已 materialized”与“尚未定义”的双语义；示意块本身仍不具权威、不得覆盖任何 agent 自身绑定。
- **SUPERSEDES**：R17 中“本轮不创建 `team/agent-bindings.json`（写域之外）/ 权威文件尚未创建”的设计期表述——该表述只作为 ADR / 证据 / supersede 留痕存在，不再作为现行配置生效。权威落点仍为 D-233 / R17 固定的 `team/agent-bindings.json`；本轮只把其状态从“计划中”替换为“已落地”。
- **不变项**：`schema = chorus/tool-registry/v2` 不升版；13 条工具 id 唯一、全部 `verification: declared`，`tools[]` 本体逐字节未改（前后 SHA-256 同为 `206e91cc1a33432022c444ab438020eeacc0adcc2512caa1ec444644ab36163b`）；四态、`unknown ≠ none`、`declared ≠ runtime-verified`、`BINDING_ABSENT` 负例等语义不变；不创建/修改任何 agent 绑定、不提升任何 `verification`、不宣称任何 tool 为 `runtime-verified`。

### R26. 本轮验收要点（并入历史验收清单，原清单不删）

- [ ] `team/tools.json` 通过 JSON 解析；`schema = chorus/tool-registry/v2`；13 条工具 id 唯一、13 条 `verification: declared`；`tools[]` 本体逐字节未改。
- [ ] `bindingModel.authoritativeSource.status = MATERIALIZED`、`materialized = true`、`path = team/agent-bindings.json`、`bindingKey = agent.id`；无 `DEFINED-PATH-NOT-MATERIALIZED` 现行标记、无兼容 shim、无“旧 reader”理由。
- [ ] 权威源双语义消除：`roleBindings` / `agentBindings` 的 `authoritativeSource` 不再写 `OPEN (Q15)` / `store not yet defined` / “落点未定”。
- [ ] 只写三处（本 ADR、`team/tools.json`、本轮证据短注）；未改产品代码、CSS、测试、todo、任务状态、`team/agent-bindings.json`、既有证据或索引；提交带 `Decision:` + `Why:`（不变量 L10）；L5 / L6 未做，T-0024 关闭按 D-222 仍无效，T-0030 不因此标记完成。

## 五次修订（D-248，T-0049）— 悬浮详情声明字段

> **状态**：现行声明字段口径；**只改注册表 / ADR / 证据，不实现**，L5 / L6 仍未做，T-0049 不因此标记完成。上文 §1–§6、R1–R8、R9–R16、R17–R24、R25–R26 及历史开放问题/验收清单一律保留为历史，冲突时以本节为准。
> **裁决来源**：[`../../todo/decisions.md`](../../todo/decisions.md) D-248（用户 2026-11-27：「显示信息不够详细……补充工具作用以及 agent 怎么使用」，并拍板来源为 `team/tools.json` 声明字段）；[`../../evidence/AGENT-UI-ANNOTATIONS-001/multiwindow-and-tool-details-d247-d248.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/multiwindow-and-tool-details-d247-d248.md)（用户原话留痕）。
> **本轮落地**：`team/tools.json` 新增 `declaredDetailFields` 契约块 + 13 条 `tools[].usage` 声明字段；本节 ADR 增补；证据短注 [`../../evidence/AGENT-UI-ANNOTATIONS-001/t0049-tool-detail-fields.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/t0049-tool-detail-fields.md)。未改产品代码、CSS、测试、todo、任务状态、`team/agent-bindings.json`、既有证据或索引。

### R27. 字段含义与权威（declared facts only）

| 展示项（悬浮详情 label） | 注册表字段 | 含义 | 权威 | 缺失值 |
|---|---|---|---|---|
| 工具作用 | `tools[].description` | 该工具做什么；声明语义，非运行验证 | `declared` | `未记录` |
| 能力类别 | `tools[].tags.capability` | 能力分类标签，供角色筛选与 UI 分类 | `declared` | `未记录` |
| agent 用法（声明） | `tools[].usage.text`；支撑 `tools[].usage.basis` / `tools[].usage.verification` | agent 在什么声明场景下会绑定并使用该工具；派生自 `description` + `tags.capability`（高风险项另引用 `riskLevel` / `escalation` / `autoAuthorize` / `riskModel.approvalModel`） | `declared` | `未记录` |
| 风险含义 | `riskModel.levels[tools[].riskLevel]`；支撑 `tools[].tags.risk` | `low`=read-only、`medium`=write / targeted-write / audit-visible、`high`=shared-state / user-gated，加细粒度风险标注 | `declared` | `未记录` |
| 证据/出处 | `tools[].evidenceRef`；支撑 `tools[].source` / `tools[].verification` | 可复查的声明出处（渲染时去主机化脱敏）与声明/验证状态 | `declared` | `未记录` |

- **权威单一**：五项全部来自 `team/tools.json` 的声明字段；不读 `team/agent-bindings.json`，不从运行调用事件、源码 import 或 MCP server 列表反推。`authority` 一律 `declared`，`executionClaim` 一律 `false`。
- **`usage` 构造纪律**：`text` 一律以「声明用法：」开头、以「非运行调用事实。」结尾；`basis` 逐项列出派生所据的既有声明字段；`verification` 固定 `declared`。无来源时整字段缺失 → 显示「未记录」，不臆造、不把声明意图写成「agent 实际调用过」。
- **不重复造字段**：工具作用 / 能力类别 / 风险含义 / 证据出处四项已由既有声明字段承载，本轮不新增同义字段，避免同一事实两套权威（不变量 L13）。唯一新增的 per-tool 字段是 `usage`。
- **13 条 materialized 覆盖**：`primitive.read/write/edit/grep` 与 `chorus.evidence/decision/task` 及其 6 条 operation 全部有 `usage`；`usage` 不替代 `description`，也不提升任何条目的 `verification`。

### R28. 悬浮详情渲染契约（只读、无执行声明）

- **来源**：只读 `team/tools.json` 声明字段；按 R27 五项展示，沿用现有 `cvn-kv` 键值对结构（每字段一行 label / value），`evidenceRef` 走 `redactEvidencePath` 去主机化。
- **只读**：`readOnly = true`；详情窗不得提供编辑/写入/绑定/批准入口，不得把展示的声明字段回写为配置。
- **缺失**：字段 `undefined` / `null` / `''` 或 schema 未声明 ⇒ 显示「未记录」；不生成占位项、不留空、不删行；`unknown` / `failed` 态仍按 R21.1 处理，不用详情内容冒充成功。
- **无执行声明**：`noExecutionClaim = true`；禁止渲染实际调用次数/时间戳、agent 实例、绑定批准状态、`runtime-verified` 字样；展开或双击不等于「调用过」。
- **不污染来源**：`noAgentBindingsSource = true`；`team/agent-bindings.json` 只服务绑定解析，不进入详情字段。
- **本轮只定契约**：不改 `src/desktop/renderer/shell/content/popover/markup.js`、不改 CSS；实现与 L5 真实 GUI、L6 用户点检由后续任务与 Lead 组织，Agent 自报不算验收。

### R29. R1 边界与验证

- **R1 声明**：新增 `tools[].usage` 与顶层 `declaredDetailFields` 属 schema 语义变更 ⇒ **R1**；Lead 亲跑门禁，执行者自报不算验收（不变量 L2、验收 L0–L6）。
- **不升版本号**：按 T-0028 先例，本次为 additive、非破坏性、无双语义，旧 reader 忽略未知字段不产生现行双义，故 schema 仍 `chorus/tool-registry/v2`；门禁照跑，不因不升版而豁免。
- **不变项**：13 条 `id` / `granularity` / `riskLevel` / `escalation` / `autoAuthorize` / `tags.capability` 逐字段不变；13 条 `verification` 全为 `declared`；批准语义（绑定时提审、调用时按已批准绑定放行）不变；`tools[]` 本体因新增 `usage` 而变化，属预期，不等同于改了既有语义。
- **可证命令**：JSON 解析、13/13/13/13 计数、immutable 六元组逐条比对、契约块只读/无执行声明字段检查，见本轮证据短注 §3；`git diff --check` 与三文件白名单核对由 Lead 复跑。

## SUPERSEDE（D-255 / D-256，T-0057）— 同容器 accordion 与组级能力类别

> **状态**：现行口径；**只设计、不实现**，L5 / L6 未做，T-0057 不因此标记完成。上文 §1–§6、R1–R8、R9–R16、R17–R24、R25–R26、R27–R29 及历史开放问题/验收清单**一律保留为历史、逐字未改**；凡与本节冲突，以本节为准，并按下列 `SUPERSEDES` 逐条追溯（D-237 / 不变量 L13，不做兼容补丁）。
> **裁决来源**：[`../../todo/decisions.md`](../../todo/decisions.md) D-255（用户批注 `ann-mwyvoiyy`：「能力类别组是 evidence 不是『evidence.read』」）、D-256（用户批注 `ann-mwyvth1g`：「不要双栏的设计了，改成点击组或者 tool 按钮，组按钮可以角标显示该组绑定数量，点击之后可以把其内部的显示在这个容器，点击别的组按钮/再次点击这个 tool 组按钮就收起」）；原话留痕 [`../../evidence/AGENT-UI-ANNOTATIONS-001/tools-accordion-and-capability-group-d255-d256.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/tools-accordion-and-capability-group-d255-d256.md)。
> **本轮落地**：只写本 ADR、`0027-agent-tools-display.md` 与该证据短注的 note additions；**未改** `team/tools.json`、产品代码、CSS、测试、`todo/`、任务状态、`team/agent-bindings.json`、既有证据或索引。`team/tools.json` 的字段对齐（见 R30 末段）与实现属后续独立任务与写域，本轮只定契约。

### R30. D-255 — 详情「能力类别」取组级身份，禁止细项 ID

- 悬浮详情的 `能力类别` 字段（`declaredDetailFields.fieldContract.capabilityCategory`）展示值 = **该工具在 `team/tools.json` 中的组级身份标签**，不是 `tools[].tags.capability` 的细项串。用户批注直译：`chorus.evidence.read` 的类别是 `evidence`，不是 `evidence.read`。
- 归一算法（只读，全部源自注册表既有结构字段，不新增同义权威）：
  1. `granularity = operation` → 用 `parent` **精确解析**到粗组条目 → 取该组 `name`（去 `chorus.` 命名空间前缀）⇒ `evidence` / `decision` / `task`；
  2. `granularity = group` → 取自身 `name`（去前缀）⇒ 同上；
  3. `granularity = atomic`（primitive）→ 取声明族组标签 `primitive`（registry `kind = primitive` 对应的组级身份），**不**展示 `read` / `grep` 这类细项；
  4. `parent` 缺失、无法精确解析或组条目无 `name` ⇒ 显示 `未记录`（承接 D-248 缺失语义），**不得**回退到 `tags.capability` 细项值，也不得臆造组名。
- 细项身份仍由 `tools[].id` / `description` / `usage` 表达；`tags.capability` 继续承担绑定与能力筛选的细粒度语义，**不删除、不改写**（不为 D-255 制造第二套权威）。
- **SUPERSEDES**：R27 中 `capabilityCategory.sourcePath = tools[].tags.capability` 的直接渲染口径；`chorus.evidence.read → evidence.read` 的旧展示值判为非法。D-248 其余四项字段（工具作用 / agent 用法 / 风险含义 / 证据出处）与 `readOnly` / `noExecutionClaim` / `noAgentBindingsSource` / `missingValue = 未记录` / `cvn-kv` 渲染契约**不变**。
- **注册表对齐（后续任务，非本轮改动）**：`declaredDetailFields.fieldContract.capabilityCategory` 的 `sourcePath` 须由本节归一算法取代（owner = team-architect，R1 门禁）。本轮未改 `tools.json`；在对齐完成前，实现只按本节从既有 `parent` / `granularity` / `name` 派生，**不得**把旧 `sourcePath` 当现行权威，也不得加兼容 shim。

### R31. D-256 — 布局革命式替换为单一容器 accordion（SUPERSEDES R10 / R18 / R21.1 的双栏载体）

- `uiModel.layout.type` 由 `two-column` 革命式替换为 `single-container-accordion`：一个 `data-testid="agent-tools"` 容器内**同时**列出组按钮与顶层 tool 按钮，展开的细项也在**同一容器**内、紧跟其组按钮之后；不再有左栏 / 右栏。
- **状态模型**（每 agent detail panel mount 一份，不全局）：
  ```text
  expandedGroupId: string | null   // 初始 null（默认全部折叠）
  ```
  - 点击组按钮：若 `expandedGroupId === groupId` → 置 `null`（收起）；否则置 `groupId`（展开，且隐含收起上一组）。至多一个组处于展开态。
  - 点击顶层 tool 按钮：只打开详情浮窗（`intent:'click'`），**不**改变 `expandedGroupId`、不展开/收起任何组。
  - 展开/收起只改展示，不改 `toolIds` 绑定、不计为调用、不影响浮窗生命周期；切换 agent / 重新 mount → 状态重置为 `null`。
- **顶层元素集合**（承接 D-234）：组按钮 = 被绑定的粗组（`granularity = group`）或有被绑定 operation 子项的 `parent` 组（细项单独绑定归入其父组展示）；顶层 tool 按钮 = 被绑定的 atomic primitive（无父组、独立按钮、无角标）。
- **DOM / aria / 键盘**：
  - 组按钮为原生 `<button type="button" data-testid="agent-tool-group" data-tool-group="..." aria-expanded="true|false" aria-controls="<唯一 id>">`；角标是视觉计数 `aria-hidden="true"`，可及名称含「<组名>，<n> 项」。
  - 受控区 `<div id="<唯一 id>" role="group" aria-label="<组名>的内部工具" hidden>`；折叠用 `hidden` 移出可及树（非仅 CSS 隐藏），id 在折叠时仍留在 DOM 以保证 `aria-controls` 可解析。
  - tool 按钮为原生 `<button type="button" data-testid="agent-tool-item" data-tool-id="...">`，可及名称 = 展示名；Enter / Space 原生激活，Tab 顺序 = DOM 顺序。
  - 切换组后焦点保持在被点的组按钮上；若焦点位于被折叠区内，先移回组按钮再隐藏；本轮不新增自定义方向键导航。
  - 计数标签 `Tools.<组数>.<项数>` 留在 header `data-testid="agent-tools-note"`，非 aria-live 区。
- **SUPERSEDES**：R10「左栏组 / 右栏细项、右栏初始为空」、R18「组数 = 左栏组数」的**载体措辞**（计数语义本身保留，见 R32）、R21.1 `honestStatesTwoColumn` 的双栏重述、R22 对应行、`uiModel.layout.type = two-column`；`tools.json` 中的 `uiModel.layout` 与 `uiModel.honestStatesTwoColumn` 降为历史/待改写（见 R33），不得作为现行布局的第二权威。

### R32. 组按钮角标 = D-234 叶子计数；顶层 tool 按钮独立；计数语义不变

- 组按钮角标 = 该组**已绑定叶子项数**，严格按 D-234 项数口径：
  ```text
  badge(groupId) = | { leaf : (该组被绑定 ⇒ expandsTo 全部子项) ∪ (直接绑定到该组的 operation 子项) } |
                   // 按 tool id 去重
  ```
- 顶层 tool 按钮**无角标**：按钮自身即一个叶子项，计 1。
- `Tools.<组数>.<项数>` 语义**不变**：
  - `组数` = 容器内顶层按钮数（组按钮 + 顶层 tool 按钮），对应 D-234 的「左栏组数」在新容器下的等价表达；
  - `项数` = 全部已绑定叶子项，按 id 去重、与当前展开哪个组**无关**；粗组按 `expandsTo` 全计；
  - 因此展开/收起**不改变** `Tools.<组数>.<项数>`，只改变同容器内可见的细项。
- 派生示例（derived-illustrative，非真实 agent 数据）：绑定 `primitive.read` + `chorus.evidence` + `chorus.task.create` ⇒ 顶层按钮 3（`primitive.read` tool、`chorus.evidence` group、`chorus.task` group），叶子 4（`primitive.read`、`chorus.evidence.read`、`chorus.evidence.append`、`chorus.task.create`），角标 `evidence = 2` / `task = 1` ⇒ `Tools.3.4`；展开 `evidence` 后项数仍为 4。此例替换 R18 同例的双栏措辞，计数结论一致。
- `unknown` / `failed` 态仍按 D-234 / R21.1 的诚实口径：单容器内不得用 `Tools.0.0` 冒充 `explicit-none`，不显示数字、不生成假工具；`explicit-none` 显示 `Tools.0.0` 与明确文案。

### R33. 不变量 L13 — 删除双栏标记与 CSS 概念，无兼容 shim

- **删除**（不是保留为隐藏 wrapper）：markup `.agent-tools-columns` / `data-testid="agent-tools-columns"`、`.agent-tools-left` / `agent-tools-left`、`.agent-tools-right` / `agent-tools-right`；`shell.css` 的双栏 grid 规则与 `:empty` 隐藏规则；事件处理中针对右栏容器的 `querySelector` 写入路径。
- **禁止**：保留隐藏的 `.agent-tools-columns`、别名 data-attribute、左/右双渲染路径、把双栏降级为单列 grid 仍留在 DOM、以「旧 reader 还需要」为理由保留任何兼容层。
- **历史只在 ADR / 证据 / supersede 留痕**：R10 双栏、R18「左栏组数」措辞、R21.1 `honestStatesTwoColumn`、`tools.json` 的相关历史 block 均不得作为现行配置继续生效；其字段改写由后续注册表任务（owner = team-architect，R1 门禁）革命式替换，改写前实现只认本节契约。
- 不因本设计放宽 L12 行数棘轮；不新增 CSS 行数由实现任务按既有基线核对。

### R34. 保留项 — D-234 / D-244 / D-247 / D-248

- **D-234**：计数语义按 R32 原样保留，仅载体从双栏改为单容器；`selectionIndependent` 与 id 去重不变。
- **D-244**：悬停任何组按钮 / tool 按钮 / 展开区内部按钮，**不得**关闭、替换、降级或重排任何 `unpinned` / `pinned` / `minimized` 详情窗；hover 预览只在无持久窗时创建至多一个；accordion 的指针处理不得调用浮窗 `show` / `hide`，`pointerout` 仍按 ownerId 只作用于本 mount 的瞬态预览（ADR-0031 的逐窗不变式）。
- **D-247**：浮窗仍是程序级多窗口基础设施，`CAPACITY = 10`、逐窗 record、`windowId = toolId#ordinal`、`open({ toolId, tool, trigger, intent:'hover'|'click', ownerId })`、去重激活 → 回收唯一瞬态预览 → 显式拒绝（无队列、无 LRU、显式 `replaceId` 才替换、绝不静默关闭 pinned）、逐窗 aria / 焦点 / z 映射不变；展开组内 tool 点击同样走 `intent:'click'`，展开组本身不创建或关闭任何窗口。
- **D-248**：详情字段仍是 `team/tools.json` 只读声明事实、缺失 `未记录`、无执行声明；R30 只替换「能力类别」一项的渲染来源。
- 不引入新顶层页签、不新增 API（accordion 状态为组件内状态）、不把展开当调用、不改动 present / explicit-none / unknown / failed 四态集合。

### R35. 测试与验收（L5 / L6）

- **单测（后续实现任务编写，本轮不写）**：
  1. 状态机：初始 `expandedGroupId = null`；点组 A → A 展开；再点 A → 收起；点 B → A 收起、B 展开；点 tool → `expandedGroupId` 不变且 `open` 收到 `intent:'click'`；切换 agent 重置。
  2. 角标与计数：R32 公式、id 去重、粗组按 `expandsTo` 全计、展开后 `Tools.<组数>.<项数>` 不变、derived 例 `Tools.3.4`。
  3. 能力类别标签：`evidence.read → evidence`、`decision.create → decision`、`primitive.read → primitive`、`parent` 未解析 → `未记录`；负向断言细项串不出现在能力类别字段。
  4. L13 负向断言：DOM 无 `agent-tools-columns` / `-left` / `-right`；CSS 无双栏 grid 选择器；无 shim 标识。
  5. aria / a11y：`aria-expanded` 恰 0 或 1、`aria-controls` 目标存在且折叠时 `hidden`、唯一 id、焦点保留、Tab 顺序；四态在单容器内互斥。
  6. D-244 / D-247 回归：无关 hover 下 pinned 窗存活；10 窗上限与第 11 次拒绝播报；展开组内点击开窗与焦点归还。
- **L5（Lead 真实 DSH / Electron 会话，逐步断言 + 截图 / 日志）**：单容器渲染 → 组角标与 `Tools.<组数>.<项数>` 对账 → 点组展开同容器细项 → 点另一组切换 → 再点同组收起 → 点 tool 打开详情且能力类别为 `evidence` → 悬停其他按钮时已固定窗存活 → 打开 10 窗后第 11 次被显式拒绝。
- **L6（用户点检，Agent 不得替代）**：用户确认「能力类别为 evidence」、单容器 accordion 行为、角标数量、无双栏、详情窗未被误关；确认只写 `evidence/` 与 `todo/plan.md`，D-255 / D-256 不因本 ADR 关闭。
- **决策留痕（L10）**：
  ```
  Decision: D-255 把详情「能力类别」归一到 tools.json 组级身份（evidence/decision/task/primitive），禁止细项 ID；D-256 把 Tools 双栏革命式替换为单容器 accordion（组按钮+顶层 tool 按钮、角标=D-234 已绑定叶子数、点击展开/切换/收起、tool 点击开详情）；按 L13 删除双栏 markup/CSS 且无兼容 shim；D-234 计数、D-244 持久 hover、D-247 多窗、D-248 详情契约全部保留；本轮只改 ADR/证据。
  Why: 用户明确「能力类别组是 evidence 不是 evidence.read」且「不要双栏」；继续保留左右栏或把细项串当类别都是双语义/兼容污染，违反 L13。单容器 + 至多一组展开直接解决「有点乱」；角标复用 D-234 叶子计数避免两套口径；组级标签从 parent/granularity/name 派生不新增同义字段。设计通过不等于验收，L5/L6 由 Lead/用户执行，Agent 不代替。
  ```

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-26 | 首版（team-architect，T-0025 / D-221 + D-222）：定义独立工具注册表 schema 与 declared 初始目录、role→tool 绑定与 UI 展开、诚实四态、从 `agent-tools.js` role-owned 模型的迁移路径、验收清单与开放问题；只设计不实现。 |
| 2026-11-26 | 裁决修订（team-architect，T-0026 / D-223–D-227）：粗细分级（保留粗组 + 新增 6 细项）、权威绑定归 manifest、owner=team-architect + Lead、未解析原因固定、riskLevel 分级与高风险可提用户拍板；历史提案保留，只设计不实现。 |
| 2026-11-26 | 二次裁决修订（team-architect，T-0027 / D-228–D-232）：权威绑定改 per-agent（role 降模板，覆盖 D-224）、`Tools.组数.项数` 双栏 + 核心悬浮窗（Covenant 状态词汇）、高风险审批前移到绑定时、审批后程序化写入 + 评审项撤销期/销毁（时长与存储开放）、schema 升 `chorus/tool-registry/v2`；R1–R8 与历史正文保留并加覆盖标记，只设计不实现。 |
| 2026-11-26 | 三次裁决修订（team-architect，T-0028 / D-233–D-236）：权威绑定落 `team/agent-bindings.json`（按 agent.id，集中写入/审计/回滚，闭合 Q15）；`Tools.组数.项数` 计数定稿（项数=全部已绑定细项，粗组按展开全计、id 去重、与选中无关）；撤销期后隐藏评审项 + 保留审计 + 有界 TTL/cap/归档/压缩提案（数值待拍板）；悬浮窗升为程序级独立基础设施（跨所有导航位置，区分进程内/重启持久化）。另修复评审 N1/N2/V8：组→子项审批派生、未批准/已撤销独立 reason code、四态按双栏重述。R9–R16 与历史保留并加覆盖标记，只设计不实现。 |
| 2026-11-27 | 四次裁决修订（team-architect，T-0030 / D-237 + 不变量 L13）：权威源 `status` 从 `DEFINED-PATH-NOT-MATERIALIZED` / `materialized=false` 革命式替换为 `MATERIALIZED` / `materialized=true`，权威 per-agent 存储 = `team/agent-bindings.json`（已落地）；同步消除 `roleBindings` / `agentBindings` 的 `OPEN (Q15)` / `store not yet defined` 双语义；R17–R24 与历史保留，tools[] 本体逐字节未改，只改注册表/ADR/证据，不实现。 |
| 2026-11-27 | 五次修订（product-architect，T-0049 / D-248）：为悬浮详情新增 `declaredDetailFields` 契约块（字段含义/权威/渲染契约）与 13 条 `tools[].usage` 声明字段；五项展示字段（作用/能力类别/agent 用法/风险含义/证据出处）均限定 `team/tools.json` 声明事实，只读、缺失=未记录、无执行声明、不读 agent-bindings；schema 未升版但按 R1 交 Lead 亲跑门禁；R25–R26 与历史保留，只改注册表/ADR/证据，不实现。 |
| 2026-11-27 | SUPERSEDE（product-architect，T-0057 / D-255 + D-256）：R30 能力类别归一到组级身份（禁止细项 ID）；R31 双栏革命式替换为单容器 accordion（组/顶层 tool 按钮、状态、aria/键盘）；R32 角标=D-234 叶子计数、计数语义不变；R33 L13 删除双栏 markup/CSS、无兼容 shim；R34 保留 D-234/D-244/D-247/D-248；R35 测试与 L5/L6。R1–R29 与历史全文保留，只改本 ADR / 0027 / 证据，不改 tools.json、代码、CSS、测试、todo、任务状态或索引，不实现。 |
| 2026-11-27 | 附录（team-architect，T-0058 / D-257）：D-257 注册表字段值/语义同步落地；只改 `team/tools.json`、本附录与证据短注；R1–R35 与历史正文逐字未改；schema 仍 v2；13 条工具本体与既有语义不变。 |
| 2026-11-27 | 追加 SUPERSEDE（product-architect，T-0060 / D-258）：R36 逐条点名 t0031/t0051 必须删除并重写的旧断言（禁 supplement-only）；R37 固定 B4 派生通路（首选 `popover.open` 预计算、备选安全 byId；未解析=未记录、无 `tags.capability` 回退、无前缀派生）；R38 冻结 182/1989 预算的模块分配、surgical DOM/focus restore 与 pin 旧预算禁用测试。全文逐字保留，只改本 ADR / 0027 / 证据，不改 registry、代码、CSS、测试、todo、任务状态或索引，不实现。 |

## 附录：D-257 注册表字段同步落地记录（T-0058）

> **状态**：append-only 更正记录（2026-11-27，team-architect，T-0058 / D-257）；**不改写**上文 R1–R35 与历史正文，只登记 D-257 已把 `team/tools.json` 的现行字段对齐到 R30 / R31 / R32。**只设计、不实现**，L5 / L6 未做，T-0058 不因此标记完成。
> **裁决来源**：[`../../todo/decisions.md`](../../todo/decisions.md) D-257（Lead 拍板 2026-11-27）；原话与缺口留痕 [`../../evidence/AGENT-UI-ANNOTATIONS-001/tools-accordion-and-capability-group-d255-d256.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/tools-accordion-and-capability-group-d255-d256.md)（D-255 / D-256）；本轮证据短注 [`../../evidence/AGENT-UI-ANNOTATIONS-001/tools-registry-current-state-d257.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/tools-registry-current-state-d257.md)。
> **本轮落地**：只写 `team/tools.json`、本附录与上述证据短注；未改产品代码、CSS、测试、`todo/`、任务状态、`team/agent-bindings.json`、既有证据文件或索引。

- **R30 对齐（能力类别）**：`declaredDetailFields.fieldContract.capabilityCategory` 的 `sourcePath` 由 `tools[].tags.capability` 改为组级派生（`tools[].granularity + tools[].parent / tools[].name`），新增 `derivation` 四分支（operation → parent 组名、group → 自身名、primitive → `primitive`、unresolved → `未记录`），并显式 `notSource` 排除 `tags.capability`。`tags.capability` 保留不改，仅供绑定/能力筛选。SUPERSEDE 追溯见 R30。
- **R31 对齐（布局）**：`uiModel.layout.type` 由 `two-column` 革命式替换为 `single-container-accordion`；新增单容器、组按钮/顶层 tool 按钮、角标、展开/切换/收起与 aria 描述，`noCompatShim=true`。SUPERSEDE 追溯见 R31 / R33。
- **R21.1 对齐（诚实态）**：`uiModel.honestStatesTwoColumn` → `uiModel.honestStates`，四态按单容器重述；`stateModel.expandedGroupId` 为每 agent detail panel mount 一份、初始 `null`、至多一组展开；点 tool 只开详情不改展开态；无第五态。SUPERSEDE 追溯见 R31 / R21.1。
- **R32 对齐（计数载体）**：`uiModel.counting.groups` 的「左栏组数」措辞改为容器内顶层按钮数（D-234 计数语义不变）；derived 示例去掉 `leftGroups`、改 `topLevelButtons` 并补组按钮角标。SUPERSEDE 追溯见 R32。
- **历史清理（L13）**：删除 `uiModel.counting.history` 中原「left column」现行残留；`hierarchy.note` 与 `thirdRevision.reviewGapFixes.V8` 的双栏措辞改为带 SUPERSEDE 的历史标注；旧字段不保留兼容 shim、不做双语义。历史只在 ADR R10/R18/R21.1/R30–R33 与证据短注中留痕。
- **schema 不变项**：仍 `chorus/tool-registry/v2`——本次为字段值/语义同步，非新增全局结构（D-249 先例）；13 条 `id` / `granularity` / `riskLevel` / `escalation` / `autoAuthorize` / `tags.capability` 逐字段未改，`verification` 全 `declared`，批准语义与四态集合不变，`tools[]` 本体未改。
- **R30 末段 / R31 / R33 的「注册表字段改写属后续任务（team-architect，R1 门禁）」由 T-0058 完成**；此前 ADR 的 SUPERSEDE 历史表述不变。机器核验命令与输出见本轮证据短注；R1 门禁由 Lead 亲跑，执行者自报不算验收（不变量 L2）。

## SUPERSEDE（D-258 / T-0060）— dev-reviewer B3 / B4 / B5 的注册表侧清除

> **状态**：现行实现前置口径；**只设计、不实现**，本轮未改产品代码、CSS、测试、`team/tools.json`、`team/agent-bindings.json`、`todo/`、任务状态或索引；L5 / L6 未做，T-0060 不因此标记完成。上文 §1–§6、R1–R8、R9–R16、R17–R24、R25–R26、R27–R29、R30–R35、附录与全部历史开放问题/验收清单**保留为历史、逐字未改**；凡与本节冲突，以本节为准（D-237 / 不变量 L13，不做兼容补丁）。
> **来源**：[`../../todo/decisions.md`](../../todo/decisions.md) D-258；[`../../.chorus/reviews/REV-T-0057-dev-reviewer.md`](../../.chorus/reviews/REV-T-0057-dev-reviewer.md) §2 B3/B4/B5、§3 行数预算核算、§5 清除条件；证据映射追加节 [`../../evidence/AGENT-UI-ANNOTATIONS-001/tools-accordion-implementation-blockers-d258.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/tools-accordion-implementation-blockers-d258.md)；展示侧对应 [`0027-agent-tools-display.md`](0027-agent-tools-display.md) S6–S8。
> **本轮落地**：只写本 ADR、`0027-agent-tools-display.md` 与该证据短注的 append-only note additions；未改 registry、代码、CSS、测试、`todo/`、任务状态或索引。B1（schemaChange 现行块由 team-architect 在 T-0059 改写）、B2（Lead 亲跑 R1）、B6（L5 CDP 阻断）不因本节写成已清除或已通过。

### R36. B3 — 遗留测试断言逐条点名：删除/重写清单（禁 supplement-only）

> 权威清单；R35 第 1–5 项与新测试**必须在下列旧断言被删除或就地改写之后**才成立。「新增 accordion / 组级类别测试而把旧断言留在文件里」= 双语义并存，判为 B3 未清除（不变量 L13）。

- **`tests/unit/t0031-agent-tools-ui.test.ts`**
  - `:75` `describe('T-0031 / D-229 two-column behavior', …)` —— 整块删除/改写为单容器 accordion 行为块（R31 / S1）。
  - `:79` `it('renders left groups and an initially empty right column', …)` —— 标题与断言改写为「顶层组按钮 + 同容器折叠区默认 `hidden`」。
  - `:81` `expect(markup).toContain('data-testid="agent-tools-columns"');` —— 删除，翻转为 `not.toContain`。
  - `:82` `expect(markup).toContain('data-testid="agent-tools-left"');` —— 删除，翻转为 `not.toContain`。
  - `:83` `expect(markup).toContain('data-testid="agent-tools-groups"');` —— 删除/改写为顶层按钮集合断言。
  - `:84` `expect(markup).toMatch(/data-testid="agent-tools-right"><\/div>/);` —— 删除（右栏不再存在）。
  - `:85` `expect(markup).not.toMatch(/data-testid="agent-tools-right">[^<]*data-tool-id/);` —— 删除（连同「右栏」概念）。
  - `:29` `it('derives Tools.3.4 from the D-234 example (3 left groups, 4 deduped leaves)', …)` —— 「3 left groups」措辞改为「3 顶层按钮」，计数结论 `Tools.3.4` 不变（R32 / R18）。
  - `:147` `it('shows the reason in the right column without fabricating a tool or a numeric count', …)` —— 「right column」改为单容器内原因区；不含数字 / 不伪造工具的负向断言保留。
  - `:250` `it('pins the two-column CSS and the Chorus-native popover baseline without growing the ratchet', …)` —— 改写标题与 CSS 断言块。
  - `:252` `expect(css).toMatch(/\.agent-tools-columns\s*\{[^}]*display:\s*grid/);` —— 删除，翻转为无双栏 grid 选择器。
  - `:253` `expect(css).toMatch(/\.agent-tools-right:empty\s*\{[^}]*display:\s*none/);` —— 删除，翻转为无 `:empty` 隐藏规则。
  - `:262–:267` 预算块：`expect(lineCount(MODULE)).toBeLessThanOrEqual(300);`（`:263`）、`expect(lineCount(CSS)).toBeLessThanOrEqual(1995);`（`:265`）与标题 `new module ≤300, pane ≤267, shell.css ≤1995, this test ≤400` —— 改为冻结值 182 / 1989（见 R38）。
- **`tests/unit/t0051-declared-detail-fields.test.ts`**
  - `:63` `expect(detail[1].value).toBe(tool.tags.capability.join(' / ')); // tools[].tags.capability` —— 细项能力断言**删除**，改为按 R30 / R37 的组级派生值断言，并加「能力类别字段不含 `evidence.read` / `decision.create` 等细项串」负向断言（R35 第 3 项）。
  - `:197` `expect(lineCount(CSS)).toBeLessThanOrEqual(1991);` —— 第三个陈旧 CSS 预算，改为 `≤ 1989` 并宣告 `1991` 不再作为预算字面量（R38）。
- **L13 翻转与 no-retention**：改写后的断言必须证明「无 `agent-tools-columns` / `-left` / `-right` 标记、无双栏 grid / `:empty` CSS、无隐藏 wrapper / 别名属性 / 双渲染路径 / shim」，且不得再以 `tags.capability.join(' / ')` 作为能力类别期望值。任何旧正向断言留存 = 双语义污染，必须删除，不得补充式共存。
- 本 ADR 不写测试文件；上述为后续实现任务写域内的显式待办，不是本轮已完成的改动。

### R37. B4 — 组级能力派生的精确数据通路（SUPERSEDES R30「只给算法未给通路」）

- **首选路径（a，设计默认）：`popover.open` 边界预计算派生展示值**。在 `agent-tools-ui.js` 的 `onClick`（`intent:'click'`，现 `:154`）与 `onPointerOver`（`intent:'hover'`，现 `:163`）**两处**调用 `popover.open` 前，用纯函数按 `registry` 精确 id 索引预计算 `capabilityCategoryDisplay`，作为 renderer-only 入参随 `open()` 进入 WindowRecord → `popoverMarkup` → `toolDetailMarkup(tool, derived)` 的第二参数；`markup.js` 的「能力类别」reader 只读该派生值，缺省 ⇒ `未记录`。该值是渲染派生，**不是新权威、不写回 `team/tools.json`、不持久化、不构成 `runtime-verified`**（D-248 契约不变）。
- **派生算法（唯一口径，承接 R30，不新增同义字段）**：
  ```text
  1. 在 registry.tools 纯 id 索引中精确解析（不按名称/前缀模糊匹配，不用 includes/startsWith）
  2. granularity = operation → parent 精确解析到组条目 → 取该组 name
     granularity = group    → 取自身 name
     granularity = atomic   → 'primitive'
  3. 无法解析（parent 悬空 / 组条目缺失 / 组条目无 name）→ '未记录'
  ```
- **去前缀对象写死**：`group.name` 现已是裸 `evidence` / `decision` / `task`，前缀只在 `id` 上；因此只允许取**已精确解析的组条目自身的 `name`**，**禁止**对 `operation.id` / `parent` 做字符串前缀派生（含 `replace(/^chorus\./,'')`、`split('.')[0]`、去 `.read` / `.create` 后缀等）。否则在 parent 悬空时仍会产出标签，违反「未解析 ⇒ 未记录、不臆造组名」（design-lead N3 同点）。
- **禁 `tags.capability` 回退**：派生值缺失一律 `未记录`，**禁止** `derived ?? tool.tags.capability` 或任何细项串兜底；`tags.capability` 保留给绑定 / 能力筛选（R30 末段不变），但不得进入「能力类别」字段，也不得据此制造第二套权威。
- **备选路径（b，需先写进实现任务说明）**：若选择「安全传入 registry / byId 查找上下文」，必须是**调用点注入、精确 id 查找、只读、无全局 registry 单例**，复用同一算法与三条禁令；不得为兼容 24 处 `toolDetailMarkup` 调用而恢复 `tags.capability` 读取。设计默认仍为 (a)。
- **SUPERSEDES**：R30 只规定「取组级身份、禁细项 ID」的归一算法，未规定传参 / 预计算口径，导致 `toolDetailMarkup(tool)`（markup.js:64）无 registry 而无法精确解析 parent；本节补齐通路。无论哪条路径，必带 R35 第 3 项负向断言与 `parent` 未解析 ⇒ `未记录` 的正向断言。R30 其余字段（作用 / agent 用法 / 风险含义 / 证据出处）与 `readOnly` / `noExecutionClaim` / `noAgentBindingsSource` / `missingValue = 未记录` 不变。

### R38. B5 — 冻结 L12 预算内的模块分配、surgical DOM / focus、测试 pin（细化 R33 / R35 第 5 项）

- **预算分配（冻结值不可放宽）**：

  | 模块 | 冻结 / 上限（实测） | 归属 |
  |---|---|---|
  | `agent-tools-ui.js` | **182 / 300**（实测 182） | `expandedGroupId`（每 mount 一份、初始 `null`）、组/顶层 tool 按钮 markup、`aria-expanded`/`aria-controls`/`aria-hidden`/`role="group"`/`hidden`、角标 = D-234 叶子数、toggle/切组/收起事件委托、S7 派生预计算、**焦点恢复**。不得净增；182 行放不下则按 L12 在同目录新建 ≤300 行模块，不得抬高旧文件上限。 |
  | `popover/markup.js` | 98 / 300（新文件上限） | 只做五声明字段渲染；能力类别读 S7 派生值；不访问 registry、不做 byId、不读 `tags.capability`。 |
  | `shell.css` | **1989 / 1995**（实测 1989） | 删 `shell.css:948–950` 双栏 grid / `:empty` 规则（腾 3 行）；折叠区 / 角标 / `hidden` 样式净减或持平且 ≤1989；不得恢复 `.agent-tool-detail` 旧视觉或 `resize: both`。 |
  | `t0031` / `t0051` | ≤400 | 按 R36 改写，新增冻结 pin 与 no-retention 断言。 |

- **surgical DOM 更新（首选）**：toggle / 切组 / 收起**不走** `setHostInner`（现 `agent-tools-ui.js:123–129` 整体 `innerHTML` 替换会丢焦点）；只局部设置按钮 `aria-expanded`、切换受控区 `hidden`、保持 `aria-controls` 目标 id 在 DOM（折叠时靠 `hidden` 移出可及树，id 仍可解析）。被点组按钮 DOM 节点不变 ⇒ 焦点天然保留；若焦点在被折叠区内，先 `groupButton.focus()` 再置 `hidden = true`。
- **fallback focus restore**：必须整段重绘的路径（首载 / 切 agent / failed 态）在 `setHostInner` 前记录 `document.activeElement` 的 `data-tool-group` / `data-tool-id`，重绘后按同键恢复焦点；目标不存在时把焦点落到 `data-testid="agent-tools"` 容器（程序化焦点，不新增 tab stop）。两条路径都要满足 R31「焦点留在组按钮 / 折叠区内先移回」。
- **测试 pin 冻结值、禁旧预算**：
  - `t0031:262–267`：`≤300` → `lineCount(MODULE) ≤ 182`；`≤1995` → `lineCount(CSS) ≤ 1989`；pane `≤267`、本文件 `≤400` 不变；并断言测试源码不再以 `300` / `1995` / `1991` 作为这些文件的预算字面量。
  - `t0051:197`：`≤1991` → `≤1989`，并断言 `1991` / `1995` 不再出现为预算字面量。
  - R35 第 4 项（L13 无双栏）与第 5 项（aria / 焦点 / 折叠时 `hidden`）纳入上述改写；`aria-expanded` 恰 0 或 1、`aria-controls` 目标存在且唯一 id。「测试全绿」不得被写成 L12 合规证明，除非 pin 的是 182 / 1989。
- **SUPERSEDES**：R33「不因本设计放宽 L12 行数棘轮；不新增 CSS 行数由实现任务按既有基线核对」未给冻结值与超额出口，R35 第 5 项未给焦点策略；本节给出 182 / 1989 冻结值、新模块出口、surgical/focus 双策略与可机器核验的 pin。
- **决策留痕（L10）**：
  ```
  Decision: D-258 注册表侧逐条删除/重写 t0031 与 t0051 中 pin 双栏和 tags.capability 细项串的旧断言（禁 supplement-only）；B4 派生值首选 popover.open 边界预计算（click/hover 两处），精确解析组条目 name、未解析=未记录、无 tags.capability 回退、无字符串前缀派生；B5 按 agent-tools-ui.js 182 / shell.css 1989 冻结值分配 state/aria/badge/focus，toggle 用 surgical DOM 更新或重绘后 focus restore，测试 pin 冻结值且禁 300/1995/1991 旧预算。
  Why: 保留旧正向断言即双语义/兼容污染，违反 L13；细项串冒充类别与前缀截取会在 parent 悬空时臆造组名；整体 innerHTML 重绘丢焦点与 R31 直接冲突；只 pin 300/1995/1991 无法证明棘轮不增长。B1/B2/B6 由各自 owner 清除，本 ADR 不写成已通过；设计通过 ≠ 验收，L5/L6 由 Lead/用户执行。
  ```
