# 0029 — 工具注册表：tools 是独立能力砖块，roles 自由组合工具 ID

> **用途**：解读用户 2026-11-26 纠正（D-221 / D-222），把 tools 从「角色自带字段」改定为**独立的一等能力目录**，角色只引用工具 ID、UI 通过 `role → tool bindings` 展开某 agent 的 tools；同时纠正 T-0024 的无效 L6 关闭。本文**只设计、不实现**：产出注册表 schema、初始声明目录草案、绑定模型、诚实四态、迁移路径、验收清单与开放问题。
> **状态**：设计解读完成（team-architect，2026-11-26，T-0025 / D-221 + D-222）；**提议（proposal）**——待 Lead 采纳、design-lead / visual-designer / dev-reviewer 评审；**未授权实现**。L5（真实 GUI）与 L6（用户点检）尚未进行；设计通过不等于验收通过。**T-0024 的 completed 与 tools 批注 resolved 已由 D-222 判定无效，不得作为后续 tools 实现通过依据。**
> **日期**：2026-11-26
> **读者**：用户（拍板范围与术语）、Lead（派发/门禁/验收）、design-lead、visual-designer、dev-implementer、dev-reviewer、todo-curator、`agent-tools.js` 模块 owner。
> **关联**：[`README.md`](README.md)（索引由 Lead 在拍板后补登，本文不改索引）、[`0027-agent-tools-display.md`](0027-agent-tools-display.md)（其「role 自带 `tools` 字段 / declared `AgentTool[]`」模型被本文覆盖，保留为历史）、[`../../todo/decisions.md`](../../todo/decisions.md) D-217 / D-218 / D-221 / D-222、[`../../evidence/AGENT-UI-ANNOTATIONS-001/t0024-closure-correction.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/t0024-closure-correction.md)（用户纠正原话）、[`../../evidence/AGENT-UI-ANNOTATIONS-001/d221-d222-tool-registry-design-note.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/d221-d222-tool-registry-design-note.md)（本设计短注）、[`../../team/tools.json`](../../team/tools.json)（初始目录草案，**declared，非 runtime-verified**）、[`../../team/roles/manifest.json`](../../team/roles/manifest.json)（只读核对：现有 12 角色无 `tools` 字段）、`src/desktop/renderer/shell/content/agent-tools.js`（当前 role-owned 展示实现，只读核对）。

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

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-26 | 首版（team-architect，T-0025 / D-221 + D-222）：定义独立工具注册表 schema 与 declared 初始目录、role→tool 绑定与 UI 展开、诚实四态、从 `agent-tools.js` role-owned 模型的迁移路径、验收清单与开放问题；只设计不实现。 |
