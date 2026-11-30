# 自迭代 MVP 可执行规格：架构图语义 + editagent + apply 队列 / generation 记忆

> **用途**：把 D-277 与 D-279/D-280/D-281 的拍板收敛为可执行规格：架构图/团队框架视图语义、个人框架视图、`editagent` 工具契约、apply 队列/idle/generation 记忆连续性、审批/审计/回滚，以及与 D-215 的关系。本文是**规格提案**，不是实现，也不是对用户术语的最终拍板。
> **目标读者**：用户（确认剩余拍板点）、Lead（排期与拆分）、product-architect / team-architect（schema 与语义 owner）、dev-implementer（后续实现者）、design-lead（只读视图）。
> **关联文档**：[`README.md`](README.md)、[`editable-mvp-options.md`](editable-mvp-options.md)（T-0082 选项）、[`chorus-framework-gap.md`](chorus-framework-gap.md)（G1–G14）、[`dsh-harness-concepts.md`](dsh-harness-concepts.md)、[`../../../todo/decisions.md`](../../../todo/decisions.md) D-215 / D-221 / D-223 / D-230 / D-233 / D-238 / D-277 / D-279 / D-280 / D-281、[`../../design/0026-agent-workflow-tab.md`](../../design/0026-agent-workflow-tab.md)、[`../../design/0029-tool-registry.md`](../../design/0029-tool-registry.md)、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/mvp-decisions-d277.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/mvp-decisions-d277.md)、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/mvp-final-decisions-d279-d280.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/mvp-final-decisions-d279-d280.md)、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/architecture-semantics-d281.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/architecture-semantics-d281.md)。
> **状态**：规格 v0.3（2026-11-30，agent-framework-mentor，T-0084）；**提议，未实现**；未改 `src/`、`tests/`、`todo/`、`decisions`、任务状态、索引。v0.1 为 T-0082 学习/选项；v0.2 为 T-0083 D-277 收敛；v0.3 合入 D-279/D-280/D-281（架构语义、临时通信边、实时更新链、editagent、apply 队列、高风险字段审批）。历史章节不删除，变更记录 append-only。

## 0. 依据、范围与假设

### 0.1 已拍板（D-277 + D-279 + D-280 + D-281）

```text
D-277（目标）：
1. 编辑定义并应用到运行态。
2. 团队架构视图 + 个人框架视图，两者都做。
3. MVP 暂不做人工编辑器，只暴露 agent-facing 接口；人通过 agent 间接修改。
4. apply 时机：目标 agent 必须待命才立即生效；说明记忆连续性。
5. 个人框架 MVP 单元：身份画像 + tools + 上下文必读 + 工作循环/验收 + 记忆卡。

D-279（最终修正）：
1. 非 idle 不直接拒绝：作为事件进入目标 agent 的任务队列。
2. 同一 agent 身份 + 新 generation；回滚采用前向回滚。
3. 高风险字段需要 approvalRef；记忆卡暂不强制（可审计、不阻塞）。
4. agent-facing 工具名 = editagent，属于 architecture 组，替代候选 chorus.framework。

D-280/D-281（架构语义）：
1. 范围 = Chorus 开发态内部现有 agent；不包含任务团队 agent、retired/历史 generation（默认不进主图）。
2. 节点 = member 实例粒度；一个 agent 圆角框 = 一个节点。
3. 边 = agent 间通信；可永久、可临时；架构界面必须实时正确显示。
4. 已知通信类型 = 消息通信、控制通信；行为尚未设计完，必须可扩展。
5. 架构不是人工画图，不是可选视图，而是 Chorus 高度封装框架下按设计自动推导出的可交互界面；agent 在后端按程序设定调用接口编辑/创建 agent，图随设计行为自动更新。
```

### 0.2 现行约束（不可绕过）

- **D-215**：「工作流」页是只读投影（查看/筛选/缩放 + 悬浮详情），不写回、不派发、不冒充正式 FSM；D-216：有真实源前不画边。
- **D-221**：tools 是独立能力砖块；角色只引用 tool ID / 能力集合；区分 primitive 与 chorus-wrapped。
- **D-223**：wrapped tool 粗细分级（粗组 + 细操作）。
- **D-230**：高风险工具在**绑定**时提审，调用时按已批准绑定放行；不逐次弹窗。D-279 将“具体变更审批”限定为**高风险字段**，记忆卡不强制。
- **D-233 / D-238**：per-agent 绑定权威在 `team/agent-bindings.json`；必须通过封装 writer 接口写入/审计/回滚，**不得直接改文档对象**。
- **L13**：禁止补丁式设计/双语义；语义变更革命式替换，历史只在证据/ADR 保留。

### 0.3 本规格的假设（需用户确认，见 §F）

- **A1**：范围按 D-281 落为 **Chorus 开发态内部现有 agent**；`architecture.scope = "development"`，不把 `chorus-dev` 任务团队并入主图（未来另立视图）。
- **A2**：视图是**只读**的；本 MVP 不提供任何人类编辑 UI，编辑只通过 agent 调用 `editagent`。
- **A3**：apply 的调用者可以是任意被授权 agent；**目标为调用者自身时只能排队**（等它下次 idle 由 apply worker 处理），不能立即生效。
- **A4**：定义存储是实现细节；**`editagent` 是唯一写入路径**，视图从「定义存储 + 运行时投影 + 事件流」派生；不允许直接改 JSON/Markdown 定义文档（沿用 D-238 的封装接口原则）。
- **A5**：记忆连续性 = **同一 agent 身份 + 新 generation + 前向回滚**（D-279 已确认，§D.8）。
- **A6**：架构图是**语义投影**，不是可选显示模式、不是人工画布；节点/边由定义与通信事件自动推导；UI 交互限定为选择/缩放/筛选/详情（不写回）。
- **A7**：非 idle 的 apply 进入**目标 agent 的任务队列**；队列由架构 apply worker 在目标 idle 时处理（§D.4）。

## 1. 结论摘要

1. **范围（D-281）**：只看 Chorus 开发态内部现有 agent；节点 = member 实例；不把任务团队 agent、retired/历史 generation 画进主图。架构不是可选视图，而是按设计自动推导的语义投影。
2. **两个视图、两套 schema、一个共同信封**：团队架构图（节点/边）+ 个人框架视图；共享 `schema/viewKind/generatedAt/status/target/sources` 信封和 `agentId` 关联，但不硬塞同一组字段。
3. **团队架构图**：节点来自开发态 member 实例；边来自 agent 间通信（永久 + 临时），已知类型 `message` / `control`，可扩展；边有生命周期（open/closed）与来源事件；图带 `graphRevision`，UI 按增量事件实时更新。
4. **个人视图**按 D-277 的五类单元组织：身份画像、tools、上下文必读、工作循环/验收、记忆卡；每项都带来源、层（declared/runtime/history）、状态（present/explicit-none/unknown/failed）。
5. **接口是 `editagent`**：属于 `architecture` 工具组，是 D-221 意义上的 chorus-wrapped tool；不是 Skill、不是 Capability、不是 role 字段；`editagent` 同时承担 inspect/propose/apply/rollback/create，替代候选 `chorus.framework`。
6. **编辑 = propose，apply = 提交**：propose 只做校验+diff+暂存；apply 才写运行态；rollback 可回退（前向回滚）。
7. **非 idle 不拒绝**：apply 作为事件进入目标 agent 的任务队列，由 apply worker 在目标 idle 时处理；目标为调用者自身时只能排队。
8. **记忆连续性（D-279）**：同一 agent 身份 + 新 generation；团队分配类 in-place 同 generation；个人组成类新 generation（记忆卡 + 有界摘要续接）；回滚 = 前向回滚。
9. **审批**：工具绑定审批（D-230）+ **高风险字段**变更审批（approvalRef）；记忆卡（P2）可审计但不强制 approvalRef、不阻塞。
10. **MVP 下 D-215 不需要修改**：编辑只在 `editagent` tool 面；架构图/个人视图只读且交互限定在查看；工作流页保持原样。只有未来把编辑搬进工作流页才需要 supersede（§E）。

## 2. A. 团队架构图 / 团队框架视图 schema（development architecture）

> D-281：这不是「可选视图」，而是开发态 agent 语义结构的投影。节点=member 实例；边=agent 间通信（永久/临时）；图随 `editagent` 与通信事件实时增量更新。

### 2.1 共同信封

```jsonc
{
  "schema": "chorus/framework-view/v1",
  "viewKind": "team",
  "generatedAt": "RFC3339",
  "status": "present | explicit-none | unknown | failed",
  "target": {
    "teamScope": "development",
    "teamId": "development",
    "definitionRevision": 12,
    "graphRevision": 87,
    "lastEventSeq": 4521
  },
  "sources": [
    { "kind": "definition | runtime | history", "path": "workspace-relative-or-api", "observedAt": "RFC3339", "sha256": "optional" }
  ],
  "warnings": ["roster-drift", "source-conflict", "..."],
  "sections": {
    "identity": {}, "roles": [], "members": [], "groups": [], "topology": {},
    "protocols": {}, "tasks": {}, "dispatch": {}, "integrity": {}, "apply": {},
    "architecture": { "nodes": [], "edges": [], "queue": [] }
  }
}
```

> 规则：每个 section/字段都带 `state`、`layer`（declared/runtime/history）、`source`。字段缺失写 `unknown`，不推断；`explicit-none` 与 `unknown` 必须分开（沿用 0029 honest states）。
>
> `teamScope` 在 v0.3 收敛为 `development`（D-281）；预留 `task` 字段但主图不并入任务团队 agent。`teamId = development` 是**视图层稳定 id（候选）**，因为现有 developmentTeam 是数组、没有团队实体 id；若宿主能给出 root session id，用它作 `runtimeSessionId`。
>
> `graphRevision` 是架构投影版本（每次节点/边/队列变化 +1）；`lastEventSeq` 是当前投影已消费的最后事件序号，用于断线重连与增量同步（§2.5.4）。

### 2.2 字段表（现行可证 / 规划）

| 路径 | 含义 | 类型 | 现行来源（可证） | 层 | MVP 状态 |
|---|---|---|---|---|---|
| `identity.id` / `name` / `status` | 团队标识、名称、状态 | string | `.chorus/workspace.json`（workspace / taskTeam） | declared | present |
| `identity.source` | 该团队事实从哪来 | string | workspace.json `source` 字段 | declared | present |
| `roles[]` | 角色模板集合 | array | `team/roles/manifest.json` | declared | present |
| `roles[].roleId/specPath/memoryCardPath/writeScopes/requiredReads` | 角色规范与写域 | object | manifest | declared | present |
| `members[]` | 成员行 | array | workspace.json + `list_agents`/`team_snapshot` + manifest | declared + runtime | present（合并来源，需 provenance） |
| `members[].agentId/name/roleId/domain/phase` | 成员身份与阶段 | string | workspace.json；运行时 phase 来自 Team 投影 | declared/runtime | present |
| `members[].runtimeStatus` | running / inactive / provisioning / failed | string | `list_agents` | runtime | present（若宿主可读） |
| `members[].model/modelSource/mode` | 模型与 spawn 档位 | string | Team roster 投影 / dispatch-log（mode） | runtime/history | partial（mode 仅日志） |
| `members[].writeScopes` | 该成员写域（来自角色模板） | string[] | manifest；运行时任务另有 advisory writeScopes | declared | present（注明非锁） |
| `members[].generation` | 个人框架 generation | integer | 规划：定义存储 + generation 表 | declared | planned |
| `members[].toolsSummary` | 绑定工具数/最高风险 | object | `team/agent-bindings.json` + tools.json | declared | present（只读摘要） |
| `groups[]` | 工作组 | array | 规划；AGENTS §2 只有「研讨小组」概念 | declared | planned |
| `groups[].groupId/quota/seminar/members/leaderId` | 组字段 | object | 规划；参考 DSH TEAM-SPEC | declared | planned |
| `topology.permanentEdges[]` | 设计态永久通信关系（谁可向谁发消息/控制；允许通道） | array | 规划：定义存储的 communication settings | declared | planned |
| `architecture.nodes[]` | 架构节点（= member 实例） | array | member 行 + runtime 投影 | declared/runtime | present |
| `architecture.nodes[].nodeId/agentId/name/roleId/domain/group/runtimeStatus/generation` | 节点字段 | object | workspace/manifest/list_agents/generation 表 | declared/runtime | present（generation planned） |
| `architecture.edges[]` | 架构边（通信） | array | 永久边：定义存储；临时边：通信事件流 | declared/runtime | present（message/control 首版） |
| `architecture.edges[].edgeId/type/from/to/lifetime/state/correlationId/openedAt/closedAt/sourceEvent` | 边字段 | object | 见 §2.5 | runtime/declared | present（可扩展） |
| `architecture.queue[]` | apply 队列事件（目标非 idle 时） | array | 规划：apply 队列 | runtime | planned |
| `architecture.lastEventSeq/graphRevision` | 投影版本与事件位点 | integer | 事件流/投影 | runtime | present（实现时） |
| `protocols.contractVersion/contractPath` | 插件契约版本与路径 | string | `team/plugin-contract.json` | declared | present |
| `protocols.registryStatus` | configured / missing / invalid | string | `team/protocols.json` 是否存在/可解析 | declared | present |
| `protocols.entries[]` | 协议条目（id/version/enforcement/owner/scope/checks） | array | `team/protocols.json`（当前缺失） | declared | explicit-none/unknown |
| `tasks.source` | 任务板来源 | string | DSH 宿主任务板 / `.chorus/tasks/board.jsonl` | declared | present（双模型需标注） |
| `tasks.total/byStatus/byOwner/lastUpdated` | 任务计数与最近更新 | object | 任务板 API / 文件 | runtime | present（只读摘要，不嵌任务正文） |
| `dispatch.path/lastTs` | 派发日志入口与最近一行 | string | `team/dispatch-log.jsonl` | history | present |
| `integrity.rosterDrift[]` | 四源不一致告警 | array | 对照 workspace.json / manifest / list_agents / AGENTS | derived | present（只报警，不自动修） |
| `integrity.missingSources[]` | 缺失来源 | array | 读取失败/文件缺失 | derived | present |
| `apply.definitionRevision/lastChange/pendingChange` | 定义版本与变更状态 | object | 规划：定义存储 + 变更台账 | declared | planned |

> **状态列读法**：`present` = 现有来源可直接算出；`partial` = 有部分来源/需派生；`planned` = 当前没有机器源，字段先由 MVP 定义存储首次承载（**不等于 MVP 视图必须实现**；团队视图的组/配额是否进 MVP 由实现范围决定，未实现时显示 `unknown/未配置`，不画假数据）。
>
> v0.3 修订：`topology.edges` 的旧「规划关系边」拆成 **`topology.permanentEdges`（设计态通信设定）** 与 **`architecture.edges`（实时通信边）**；架构边不是「拓扑示意」，而是 D-281 要求的语义结构投影。

### 2.3 视图示例（illustrative，不是真实数据）

```jsonc
{
  "schema": "chorus/framework-view/v1",
  "viewKind": "team",
  "generatedAt": "2026-11-30T06:10:00Z",
  "status": "present",
  "target": { "teamScope": "development", "teamId": "development", "definitionRevision": 12, "graphRevision": 87, "lastEventSeq": 4521 },
  "sections": {
    "identity": { "id": "development", "name": "Chorus 开发态团队", "status": "active", "state": "present", "layer": "declared", "source": ".chorus/workspace.json" },
    "members": [
      { "agentId": "lead", "name": "lead", "roleId": "lead", "domain": "coordination", "phase": "active", "runtimeStatus": "inactive", "state": "present", "sources": [".chorus/workspace.json", "team/roles/manifest.json"] },
      { "agentId": "dev-implementer", "name": "dev-implementer", "roleId": "dev-implementer", "domain": "core", "phase": "active", "runtimeStatus": "running", "state": "present", "sources": [".chorus/workspace.json", "team/roles/manifest.json"] }
    ],
    "groups": { "items": [], "state": "unknown", "note": "运行时组对象未实现；unknown ≠ explicit-none" },
    "topology": { "permanentEdges": [], "state": "unknown", "note": "设计态通信设定尚未建模；不是 explicit-none" },
    "protocols": { "contractVersion": 10, "registryStatus": "missing", "entries": [], "state": "unknown", "note": "注册表缺失；不是 explicit-none" },
    "integrity": { "rosterDrift": ["workspace.json 8 vs manifest 12"], "state": "present" },
    "architecture": {
      "nodes": [
        { "nodeId": "agent:lead", "agentId": "lead", "name": "lead", "domain": "coordination", "runtimeStatus": "inactive", "generation": 3, "state": "present" },
        { "nodeId": "agent:dev-implementer", "agentId": "dev-implementer", "name": "dev-implementer", "domain": "core", "runtimeStatus": "running", "generation": 2, "state": "present" }
      ],
      "edges": [
        { "edgeId": "msg:ann-1", "type": "message", "lifetime": "ephemeral", "state": "closed", "from": "lead", "to": "dev-implementer", "correlationId": "message-123", "openedAt": "2026-11-30T06:09:58Z", "closedAt": "2026-11-30T06:09:59Z", "sourceEvent": "communication/message.delivered" },
        { "edgeId": "ctrl:req-7", "type": "control", "lifetime": "until-closed", "state": "open", "from": "lead", "to": "dev-implementer", "correlationId": "control-7", "openedAt": "2026-11-30T06:10:00Z", "closedAt": null, "sourceEvent": "communication/control.requested" }
      ],
      "queue": [
        { "queueEventId": "apply-9", "changeId": "chg-9", "target": "dev-implementer", "state": "queued", "requestedAt": "2026-11-30T06:09:57Z" }
      ]
    }
  }
}
```

### 2.4 团队视图的读法

- **两层来源不能静默合并**：`members[]` 的 declared 字段来自 workspace/manifest，runtime 字段来自 Team 投影；同一字段两个来源冲突时，标 `source-conflict` 警告，取 runtime 为运行事实、declared 为定义事实，不二选一藏起来。
- **视图只读**：任何 section 不提供 `edit`/`apply` 字段；编辑通过 `editagent`（§C）；架构图 UI 只做选择/缩放/筛选/详情。
- **`status` 是视图整体状态**：`failed` 时仍返回可读部分 + `warnings`，不白屏、不伪造。
- **架构不是可选视图**：`architecture` 是语义结构投影；UI 可以有不同布局/缩放，但不能把节点/边当作“手工画出来的示意图”。

### 2.5 架构图语义（D-281）

#### 2.5.1 节点 = member 实例

```jsonc
{
  "nodeId": "agent:<agentId>",      // 以 member 实例为粒度，不以 role 模板为节点
  "agentId": "dev-implementer",
  "name": "dev-implementer",
  "roleId": "dev-implementer",       // 展示用，不是节点主粒度
  "domain": "core",
  "group": null,
  "runtimeStatus": "running | inactive | provisioning | failed",
  "generation": 2,
  "toolsSummary": { "count": 8, "riskMax": "high" },
  "state": "present | unknown | failed",
  "sources": ["..."]
}
```

规则：

- 只画 **Chorus 开发态内部现有 agent**；retired 成员、历史 generation、`chorus-dev` 任务团队 agent 默认不进主图（可在未来“历史/任务团队”视图另开，不影响主图）。
- 一个 agent 圆角框 = 一个节点；role 模板不是节点。一个 agent 的多个 generation 不拆成多个节点；节点显示当前 active generation。
- 节点必须能区分 `runtimeStatus`（running/inactive 等）；`inactive` ≠ retired。
- 节点新增/删除由 `editagent` 的 create/retire 或运行时 roster 变化驱动，不手工拖入。

#### 2.5.2 边 = agent 间通信

```jsonc
{
  "edgeId": "message:<messageId> | control:<controlId> | perm:<relationId>",
  "type": "message | control | <future-type>",
  "lifetime": "permanent | ephemeral | until-closed",
  "state": "open | closed",
  "from": "<agentId>",
  "to": "<agentId>",
  "correlationId": "<messageId/controlId/relationId>",
  "summary": "≤N 字、无正文/无密钥",
  "openedAt": "RFC3339",
  "closedAt": "RFC3339|null",
  "closeReason": "delivered | processed | responded | timeout | revoked | design-removed | ttl",
  "sourceEvent": "<event-type>@<seq>",
  "stateConfidence": "observed | derived | unknown"
}
```

边的三类生命周期：

| lifetime | 来源 | 建立 | 消失 | 用途 |
|---|---|---|---|---|
| **permanent** | 定义存储的通信设定 / 协议（谁可向谁发消息/控制、允许通道） | `editagent` 写入或定义加载 | 设计删除/撤销（`design-removed`） | 表达长期协作关系 |
| **ephemeral** | 单次通信事件（消息） | `communication/message.sent` | `delivered/processed` + 保留窗口结束（或 TTL） | 表达“刚刚发生的消息” |
| **until-closed** | 有请求-响应的控制通信 | `communication/control.requested` | `responded/cancelled/timeout/revoked` | 表达“正在进行的控制” |

- 已知类型只有 `message`、`control`；**类型可扩展**：新增类型需注册 `edgeType`（type id、lifetime 策略、必需字段、open/close 事件、审计口径）；未注册类型不得静默丢弃，渲染为 `unknown-type` 并告警。
- 边不承载消息正文/密钥；“摘要”只允许声明式短文本，详情走只读回链。
- 同一条消息/控制只生成一条边（按 `correlationId` 幂等）；重复投递/重试不重复建边。
- 关闭后边不立即从存储删除：投影保留“最近关闭”窗口（窗口长度待 Q1 确认），更早的关闭边只留在事件日志/历史，不占主图。

#### 2.5.3 临时通信边生命周期（建立/存续/消失/审计）

```text
message:
  sent（opened） → delivered（可关闭） → processed（可关闭） → closeReason=delivered/processed
  若长时间未观察到 delivered/processed → TTL 关闭，closeReason=ttl
  若消息撤销/发送失败 → closeReason=revoked

control:
  requested（opened） → responded / cancelled / timeout / revoked（closed）
  未响应 → timeout（由控制协议定义）
  连接断开/目标退役 → closeReason=revoked

permanent:
  declared（opened） → design-removed / revoked（closed）
```

审计：每条边的 open/close 都写 `sourceEvent`（事件类型 + seq）；关闭必须带 `closeReason`；禁止“静默消失”。若投影错过关闭事件，重连时用快照重算，不保留幽灵边。

#### 2.5.4 实时更新事件链

```text
① 事实产生
   editagent apply / create / retire / 通信收发 / 控制请求响应 / roster 状态变化
② 事件追加
   architecture event log（append-only，单调 seq）：
     architecture/node.added|updated|removed
     architecture/edge.opened|updated|closed
     architecture/queue.enqueued|started|applied|failed
     communication/message.sent|delivered|processed
     communication/control.requested|responded|timeout|cancelled
③ 投影折叠
   architecture projector：按 seq 折叠 → graphRevision+1 → 生成 delta
④ 推送
   SSE/WebSocket 推送 architecture/graph-delta { graphRevision, seq, delta }
⑤ 客户端
   初次 snapshot；按 seq 顺序应用 delta；发现 gap/乱序 → 请求全量 snapshot 重同步
   重连携带 lastEventSeq；服务端从 seq+1 补发或直接给 snapshot
⑥ 验收
   “实时正确”= 已提交事件在下一帧/下一次推送内反映；无幽灵 open 边；无漏节点；
   关闭边必须出现 closed 状态（或从主图按窗口移除），不得显示为仍 open
```

- 事件是唯一事实源；UI 不做本地推断建边。
- 未知事件类型：记录 warning，不崩溃；仍可重同步。
- 延迟不做硬性毫秒承诺，验收以“事件驱动、无轮询漂移、断线可重同步”为准。

#### 2.5.5 图交互（可交互 ≠ 可编辑）

- 允许：选择节点/边、缩放/平移、按 type/status/time 筛选、点开只读详情（来源事件、时间、相关 agent、queue 状态）、回链到个人视图/任务/证据。
- 禁止：拖拽创建/删除节点、手动画边、编辑通信、写回任何状态、把图当权限源/事实源。
- 与 D-215 的关系：架构图是独立只读投影；不是「工作流」页，也不要求修改 D-215（§E）。

## 3. B. 个人框架视图 schema（personal framework view）

### 3.1 共同信封（个人）

```jsonc
{
  "schema": "chorus/framework-view/v1",
  "viewKind": "personal",
  "generatedAt": "RFC3339",
  "status": "present | explicit-none | unknown | failed",
  "target": {
    "teamScope": "development",
    "teamId": "development",
    "agentId": "dev-implementer",
    "definitionRevision": 12,
    "generation": 3
  },
  "sources": [ { "kind": "definition | runtime | history", "path": "...", "observedAt": "..." } ],
  "sections": {
    "identity": {}, "tools": {}, "context": {}, "workLoop": {},
    "acceptance": {}, "memory": {}, "runtime": {}, "apply": {}
  }
}
```

### 3.2 五类单元字段表（D-277 Q5）

| 单元 | 路径 | 含义 | 现行来源 | 层 | MVP 状态 |
|---|---|---|---|---|---|
| **身份画像** | `identity.agentId/name` | 稳定身份与显示名 | workspace.json / bindings 键 | declared | present |
| | `identity.roleId/roleSpecPath` | 角色模板与规范文件 | manifest / `team/roles/*.md` | declared | present |
| | `identity.personaRef` | 画像/人格定义（当前是角色规范文字；未来可独立 persona） | 角色规范文件；规划独立字段 | declared | partial |
| | `identity.domain/group/phase` | 域、组、阶段 | workspace / Team 投影 | declared/runtime | partial（group 规划） |
| | `identity.generation` | 个人框架代次 | 规划：generation 表 | declared | planned |
| | `identity.description` | 一句话职责 | workspace / role spec | declared | partial |
| **tools** | `tools.bindingSource` | `agent` / `role-template` / `absent` | `team/agent-bindings.json`；manifest 模板 | declared | present |
| | `tools.toolIds[]` | 权威绑定 ID | agent-bindings.json | declared | present |
| | `tools.resolvedLeaves[]` | 粗组展开后的细项（去重） | tools.json 的 `expandsTo/parent` | declared | present |
| | `tools.approvals` | 高风险细项审批状态 | agent-bindings approvals | declared | present |
| | `tools.riskLevelMax` | 最高风险等级 | tools.json riskModel | declared | present |
| | `tools.registryRevision` | 注册表版本/修订 | tools.json schema/revision | declared | present |
| **上下文必读** | `context.requiredReads[]` | 角色必读事实源 | manifest | declared | present |
| | `context.commonReads[]` | 团队共同必读 | manifest.common + AGENTS | declared | present |
| | `context.memoryCards[]` | 注入的记忆卡引用 | `team/memory/*.md`；规划注入快照 | declared/history | present（引用）/planned（注入快照） |
| | `context.missing[]` | 路径不存在/不可读 | 校验派生 | derived | present |
| **工作循环/验收** | `workLoop.trigger` | 如何接到工作（任务/命令/消息） | 角色规范 + AGENTS；规划结构化 | declared | partial |
| | `workLoop.steps[]` | 声明式步骤/阶段（不是正式 FSM） | 角色规范文字；规划结构化 | declared | planned |
| | `workLoop.stopWhen` | 何时停/交证据 | 角色规范 + AGENTS §4；规划结构化 | declared | partial |
| | `workLoop.handoff` | 交接要求 | 角色规范、AGENTS L3 | declared | partial |
| | `acceptance.criteria[]` | 验收标准 | 角色规范、任务卡 acceptance；规划结构化 | declared | partial |
| | `acceptance.evidencePolicy` | 证据要求 | AGENTS §4、L3；任务板 evidence | declared | present（引用） |
| | `acceptance.reviewer` | 独立评审要求 | AGENTS §7.6 / 角色规范 | declared | present（引用） |
| **记忆卡** | `memory.path` | 记忆卡路径 | `team/memory/<member>.md` | history | present |
| | `memory.summary` | 有界摘要（事实/失败/坑/推翻假设） | 记忆卡文件 | history | present（读取受限） |
| | `memory.authoritySections` | lead/human/self 权威段 | DSH 记忆卡段模型；Chorus Markdown 需映射 | history | planned（结构映射） |
| | `memory.injectedAtGeneration` | 该卡注入到哪个 generation | 规划：generation 表 | declared | planned |
| | `memory.status` | active/archived | 文件状态/归档命名 | history | present（归档可判） |
| **运行时** | `runtime.sessionId` | 当前generation 的会话 | DSH child session | runtime | present（若宿主可读） |
| | `runtime.status` | running / inactive | `list_agents` | runtime | present |
| | `runtime.currentTask` | 当前任务 | 任务板 owner + in_progress | runtime | present |
| | `runtime.lastActivity` | 最近活动时间 | 会话/事件 | runtime | present |
| **apply 状态** | `apply.baseRevision` | 本次编辑基于的定义版本 | 规划：定义存储 | declared | planned |
| | `apply.lastChange` | 最近一次 apply | 规划：变更台账 | history | planned |
| | `apply.pendingChange` | 待审批/待生效变更 | 规划：变更台账 | declared | planned |

> **五类单元均纳入 MVP 视图**。其中「工作循环/验收」的机器字段当前没有来源（角色规范是文字），MVP 由新的定义存储首次建立这些字段（`planned` 指“当前无来源”，不是“MVP 排除”）；在定义尚未建立时，视图显示 `unknown` + 角色规范文字引用，不伪造结构化步骤。

### 3.3 视图示例（illustrative）

```jsonc
{
  "schema": "chorus/framework-view/v1",
  "viewKind": "personal",
  "generatedAt": "2026-11-30T05:40:00Z",
  "status": "present",
  "target": { "teamScope": "development", "teamId": "development", "agentId": "dev-implementer", "definitionRevision": 12, "generation": 3 },
  "sections": {
    "identity": { "agentId": "dev-implementer", "name": "dev-implementer", "roleId": "dev-implementer", "roleSpecPath": "team/roles/dev-implementer.md", "domain": "core", "phase": "active", "generation": 3, "state": "present" },
    "tools": { "bindingSource": "agent", "toolIds": ["primitive.read", "primitive.write", "primitive.edit", "primitive.grep", "chorus.evidence.read", "chorus.evidence.append", "chorus.task.create", "chorus.task.claim"], "resolvedLeaves": ["..."], "approvals": { "chorus.task.create": "approved", "chorus.task.claim": "approved" }, "riskLevelMax": "high", "registryRevision": 2, "state": "present" },
    "context": { "requiredReads": ["AGENTS.md L12", "docs/guides/operations.md", "team/roles/dev-implementer.md"], "commonReads": ["AGENTS.md", "AGENT.md", "todo/plan.md", "team/dispatch-log.jsonl", "team/README.md"], "memoryCards": ["team/memory/dev-implementer.md"], "state": "present" },
    "workLoop": { "trigger": "task-claim-or-assignment", "steps": [], "stopWhen": "evidence-complete", "handoff": "write evidence + memory card", "state": "partial" },
    "acceptance": { "criteria": [], "evidencePolicy": "workspace-relative path + optional sha256", "reviewer": "dev-reviewer", "state": "partial" },
    "memory": { "path": "team/memory/dev-implementer.md", "summary": ["确认事实", "失败路径", "坑", "被推翻假设"], "status": "active", "state": "present" },
    "runtime": { "sessionId": "session-...", "status": "inactive", "currentTask": null, "state": "present" },
    "apply": { "baseRevision": 12, "lastChange": null, "pendingChange": null, "state": "explicit-none" }
  }
}
```

### 3.4 两个视图的一致性规则

1. `personal.target.agentId` 必须能在 `team.sections.members[]` 与 `team.sections.architecture.nodes[]` 中找到；找不到 → `personal.status=unknown` + `warning=member-not-in-team-view`。
2. 两视图的 `definitionRevision` 必须同源（定义存储版本）；同一 agent 的 `toolsSummary` 与 `personal.tools` 必须由同一 `agent-bindings` 计算；不一致 → `source-conflict`。
3. 团队视图的 `members[].generation`、`architecture.nodes[].generation` 与个人视图 `identity.generation` 必须一致。
4. 架构图的节点/边必须来自定义、运行时与通信事件；个人视图不得私自“补一个节点”。
5. 两视图都**只读**；不提供内联编辑、不提供“点击改字段”。

## 4. C. agent-facing 编辑接口：`editagent`（architecture 组）

### 4.1 结论（D-279 + D-221）

**工具名已由用户拍板：`editagent`；所属工具组：`architecture`。** 按 D-221 的语义，它是 **chorus-wrapped tool**（Chorus 封装的底层能力砖块），不是 Skill、不是 Capability、不是角色字段；按 D-223，它作为 `architecture` 粗组下的工具项存在，可被 per-agent bindings 绑定（D-233）。

> 对用户口语的回应：平时叫「tool」没问题；正式注册表里它就是一个 tool（`architecture.editagent`），同时承担只读 inspect 与写操作 propose/apply/create/rollback。替代 D-278 的候选 `chorus.framework.*`，不再使用该候选名。

| 概念 | 是否 | 理由 |
|---|---|---|
| **Tool** | **是** | 模型可调用、有 schema/权限/副作用/错误语义；`apply`/`create`/`rollback` 改变 Chorus 定义与运行态 |
| **chorus-wrapped tool** | **是** | 封装 Chorus 自己的架构定义、通信设定与 apply 管线，不是 read/write/grep 这类宿主 primitive |
| **architecture 组下的工具** | **是** | D-223 粗细分级：`architecture` 是粗组，`editagent` 是其中工具；未来可在同组加只读/审计类工具 |
| **Skill** | **否** | Skill 是程序性知识，不执行；本接口执行有副作用的操作 |
| **Capability** | **否** | Capability 是对外可验收承诺，不是原子调用接口 |
| **role 字段** | **否** | D-221：tools 独立于角色；通过 per-agent bindings 引用 |
| **视图/编辑器 UI** | **否** | 架构图/个人视图只读；`editagent` 是后端 agent 调用的接口，不是人造 UI |

### 4.2 动作（action）与副作用

一个工具、多个 action，避免工具数量膨胀；每个 action 都有独立输入/风险/审计：

| action | 作用 | 改变运行态 | 风险 | approvalRef |
|---|---|---|---|---|
| `inspect` | 读架构图/个人框架视图/队列状态（只读） | 否 | low | 不需要 |
| `propose` | 校验 patch（member 字段或通信设定）、计算 diff、暂存 change | 否 | medium | 不需要 |
| `create` | 创建新 member（含初始个人框架定义） | **是** | high | **需要** |
| `apply` | 提交已审批 change；idle → 立即，非 idle → 入队 | **是** | high | 仅高风险字段需要（§4.4） |
| `rollback` | 前向回滚一次已 apply 的 change | **是** | high | **需要** |
| `cancel` | 取消一个 queued/ready 的队列事件（需授权） | 是（仅队列） | medium | 不需要（审计） |

- `editagent` 不能直接编辑临时通信边（那是观察事实）；它编辑的是**通信设定**（永久边：谁可向谁发消息/控制、允许通道），临时边由真实通信事件产生（§2.5）。
- 工具整体 `riskLevel=high`（含 create/apply/rollback）；绑定到 agent 时按 D-230 走高风险绑定审批；`inspect`/`propose` 虽低风险，但同工具绑定仍受工具级审批约束（若要更细，可后续拆只读工具）。

### 4.3 输入/输出契约（提案）

```jsonc
// inspect
{ "action": "inspect", "view": "architecture|personal", "target": { "scope": "development", "agentId": "optional" } }
// → framework view（§A/§B），含 architecture.nodes/edges/queue

// propose
{ "action": "propose", "target": { "scope": "development", "agentId": "dev-implementer" },
  "patch": { "operations": [ { "path": "sections.tools.toolIds", "value": ["..."] } ] },
  "expectedRevision": 12 }
// → { "changeId": "chg-...", "diff": {...}, "validation": {"ok": true}, "risk": "high", "requiresApprovalRef": true, "state": "PROPOSED" }

// create
{ "action": "create", "target": { "scope": "development" }, "member": { "agentId": "...", "name": "...", "roleId": "...", "domain": "..." }, "expectedRevision": 12, "approvalRef": "D-xxx" }
// → { "state": "QUEUED|APPLIED", "changeId": "...", "queueEventId": "..." }

// apply
{ "action": "apply", "changeId": "chg-...", "expectedRevision": 12, "approvalRef": "D-xxx" }
// → { "state": "APPLIED|QUEUED", "queueEventId": "...", "newRevision": 13, "newGeneration": 4, "view": {...} }

// rollback
{ "action": "rollback", "changeId": "chg-...", "expectedRevision": 13, "approvalRef": "D-xxx" }
// → { "state": "APPLIED|QUEUED", "newRevision": 14, "rollbackOf": "chg-...", "view": {...} }

// cancel（仅队列）
{ "action": "cancel", "queueEventId": "apply-9" }
// → { "state": "CANCELLED", "queueEventId": "apply-9" }
```

- `patch` 采用**受限 JSON Merge Patch**：只允许已声明路径；数组整体替换；required 字段不允许 `null` 删除；未知路径拒绝。
- 所有写 action 必须带 `expectedRevision` 做 CAS；不一致 → `REVISION_CONFLICT`。
- 不接受“直接传完整定义覆盖”的路径，避免绕过校验与审计。
- `apply`/`create`/`rollback` 在目标非 idle 时返回 `QUEUED`（D-279），不是错误；调用者用 `inspect` 查队列。
- 响应中不返回模型自由文本 diff；只返回结构化 `diff/validation`。

### 4.4 风险与审批（D-230 + D-279）

- **工具绑定审批（D-230）**：`editagent` 为高风险工具；agent 必须获高风险绑定审批才能持有。绑定粗组 `architecture` 时，按 `groupToChildDerivation` 处理高风险子项。
- **具体变更审批（D-279）**：只有**高风险字段**需要 `approvalRef`。首版高风险字段：
  - 身份/角色：`agentId`、`name`、`roleId`、`domain`、`group`、`generation` 切换；
  - 能力与权限：`tools.toolIds`、工具审批、通信设定（谁可向谁发消息/控制、允许通道）；
  - 生命周期：`create`、`retire`、`apply` 到运行态、`rollback`。
- **非高风险字段**：`identity.description`、`context.requiredReads`、`workLoop`/`acceptance` 的声明文本、`memory`（P2）等；可审计但不强制 `approvalRef`。
- **记忆卡（P2）**：D-279 明确暂不强制 approvalRef；写入审计 + 不阻塞；生效于下一个 generation。
- `approvalRef` 必须可复查（现有 decision 记录或新的最小 approval 记录）；**agent 不能自报批准**；approvalRef 不是逐次弹窗，是记录。
- 与 D-230 的关系：D-230 的“调时不逐次弹窗”仍成立；`approvalRef` 是高风险字段的变更前置记录，建议由 Lead 在 0029 体系内确认（见 §F 非用户事项）。

## 5. D. apply 流程（diff / 校验 / 审批 / 审计 / 回滚 / idle / 记忆）

### 5.1 变更分类（决定是否需要新 generation）

| 变更类 | 包含字段 | 生效方式 | 记忆/会话 | idle / 队列 | 审批 |
|---|---|---|---|---|---|
| **T1 团队分配类** | 成员 domain/group、任务/派发归属（**不改 roleId/角色模板**） | in-place 更新定义 + 运行态 roster | 同一 generation、同一 session；记忆不变 | 受影响成员 idle → 立即；否则入队 | 高风险字段需要 approvalRef |
| **T2 团队全局类** | 组/配额、永久通信设定、协议注册表、任务规则 | in-place 更新定义；不改变现存 session | 同一 generation；不影响已有记忆 | 无 affected member 可立即；有则 idle/入队 | 高风险字段需要 approvalRef |
| **T3 成员增删类** | 新增成员、退役成员 | spawn 新 session / retire 旧 session | 新成员 = 新 generation；退役保留历史 | 退役：无 open 任务 + 记忆卡/ruling 满足；新增：无需 idle | 需要 approvalRef + 退役 fail-closed |
| **P1 个人组成类** | 身份画像、roleId/角色模板、persona、tools、上下文必读、工作循环、验收 | **新 generation**；旧 generation 退役但保留 | 同一 agent 身份；新 session；记忆卡 + 有界摘要续接 | 目标 idle → 立即；否则入队 | 高风险字段需要 approvalRef |
| **P2 记忆卡类** | 记忆卡内容/结构 | 写卡；**对当前 generation 不生效**，下次 generation 生效 | 当前 session 记忆不变；新 generation 看到新卡 | 不要求 idle / 不入队；仅 CAS + 审计 | 不需要 approvalRef（D-279），可审计 |

> 规则：**同一变更不得混合 T 类与 P 类**。混合时拆成两个 change，分别审批/审计；避免“一半 in-place、一半新 generation”的双语义。

### 5.2 流程（六步，含队列）

```text
1 inspect → 取 view + baseRevision + generation + 队列状态，记录来源
2 propose → 校验 schema/引用/语义/风险 → 计算 diff → 暂存 change（状态 PROPOSED）
3 approve → 高风险字段需要 approvalRef；其他字段可跳过（审计仍记）
4 apply   → CAS 检查 revision + approvalRef 有效
             if 目标 idle 且非 self → 立即事务性写入
             else → 生成 queue event，状态 QUEUED（D-279 不拒绝）
5 process → architecture apply worker 在目标 idle 时消费队列：
             CAS 复核 → 事务性写入 → bump revision/generation → 审计 → 关闭 queue event
6 verify  → 重新 inspect 目标 view；失败则自动回滚事务并追加失败审计
```

### 5.3 diff 与校验

**校验分层**：

1. **结构校验**：patch 路径必须在 schema 中声明；类型/长度/枚举正确。
2. **引用完整性**：toolIds 在 tools.json 可解析；roleId 在 manifest；路径存在；group 成员不重复；domain 在允许列表（若配置）。
3. **语义校验**：不产生双语义（L13）；不保留旧字段作为兼容；不把 `unknown` 当 `explicit-none`；不把 `declared` 当 `runtime-verified`。
4. **策略校验**：写域/owner 权限；高风险字段需要 approvalRef；工具绑定必须走 writer 接口（D-238）。
5. **容量/卫生**：记忆卡 ≤100 行；无密钥/敏感信息；不新增未登记文件。

**diff 输出**：`{ changedPaths[], before, after, removed[], added[], risk, requiresApproval }`；不返回模型自由文本作为 diff。

**定义权威与迁移（L13，必须在实现前定）**：MVP 必须有**唯一 declared 权威**（新的定义存储）。现有 `workspace.json`、`team/roles/manifest.json`、`team/agent-bindings.json`、角色规范/Markdown 不能继续作为可写权威，否则就是双语义。迁移只允许两种形态之一：

1. **定义存储 → 生成/同步现有文件**：现有文件降为派生只读视图（推荐，符合 L13）；
2. **现有文件保持只读事实源，定义存储只存增量字段**：必须证明不会出现同一字段两处写；否则不批准。

迁移完成前，视图对未迁移字段标 `source`，并**禁止 apply 这些字段**（返回 `POLICY_DENIED`），避免双写；迁移方案与首批字段范围是实现决策，但必须先于 apply 落地。

### 5.4 idle 判据（“待命状态”的机器定义）

```text
idle(agent) :=
  rosterPhase(agent) = active
  AND runtimeStatus(agent) = inactive          // list_agents 的 inactive ≠ 任务完成
  AND ownedInProgressTasks(agent) = ∅          // team_task_list owner=agent status=in_progress
  AND pendingInbox(agent) ∈ {0, not-exposed}   // 见下：0 空闲；not-exposed 是能力缺失；>0/unknown 不空闲
  AND activeApplyLock(agent) = false
```

`pendingInbox` 的三态：

| 值 | 含义 | 对 idle 的影响 |
|---|---|---|
| `0` | 宿主能读出 inbox 且为空 | 通过 |
| `>0` | 有未消费消息/下一步输入 | 不 idle |
| `not-exposed` | 宿主**没有** inbox 读能力（文档化能力缺失，不是读取失败） | 视为通过，但在 `idleEvidence` 记录 `not-exposed`；MVP 验收必须写明该限制 |
| `unknown` | 有该能力但读取失败/超时 | **不 idle**（fail-closed） |

规则：

- **idle 判定只决定“立即 or 入队”**（D-279）：idle → 立即 apply；不 idle → 生成 queue event（`QUEUED`），**不直接拒绝**。
- **fail-closed**：除 `not-exposed` 外，任一条件 `unknown`（例如 runtime 状态缺失、任务板读取失败）→ 视为 **不 idle**，转队列并记录 `UNKNOWN_EVIDENCE`，不允许“猜它空闲”。
- **多目标**：团队变更要求所有 affected members 均 idle 才立即；否则整体入队（不做部分 apply）。
- **全局变更**：无 affected member 时（如协议注册表条目）不做 idle 检查，但要求无 in-progress 任务的 writeScopes 与变更路径相交；相交未知 → 入队。
- **caller / self-target**：目标 = 调用者自身时**只能排队**（调用者正在运行，不可能“自身 idle”）；apply worker 在它下次 idle 时处理。目标 ≠ 调用者时按 idle 判定。
- **`inactive` 不等于“任务完成”**：idle 只表示“现在可安全改”，不表示没有未完成任务。
- **P2 例外**：记忆卡写入不改变当前 generation（§D.1），因此不要求 idle、不入队；仅需 `activeApplyLock=false` 与 `expectedRevision` CAS；apply 记录标注 `effectiveAt: next-generation`。

### 5.5 审批边界（D-279：高风险字段才需要）

| 操作 / 变更 | 工具绑定审批（D-230） | 具体变更审批（approvalRef） | 审批时点 |
|---|---|---|---|
| `inspect` | 工具绑定（高风险工具，需绑定时批准） | 不需要 | — |
| `propose` | 同上 | 不需要（不改变运行态，但审计） | — |
| T1/T2/T3（高风险字段） | 同上 | **需要** | propose 后、apply/入队前 |
| P1（高风险字段） | 同上 | **需要** | 同上 |
| P2（记忆卡） | 同上 | **不需要**（D-279；可审计、不阻塞） | — |
| `create` / `rollback` | 同上 | **需要** | 执行前 |
| 非高风险字段（description/requiredReads/声明式 workLoop 等） | 同上 | 不需要 | — |

- “高风险字段”清单见 §4.4；字段清单本身属于 schema 契约，变更需走 0029/R1。
- `approvalRef` 必须是可复查的批准记录（现有 decision 记录或新的最小 approval 记录）；**agent 不能自报批准**，TEAM/task 完成证据不能替代。
- 审批记录与 apply/queue 审计分离：批准是“允许这次变更”，审计是“实际发生了什么”。

### 5.6 审计字段（append-only）

候选落点：`team/framework-audit.jsonl` 或 `.chorus/framework/audit.jsonl`（**候选，不是已定路径**）。每行至少：

```jsonc
{
  "ts": "RFC3339",
  "changeId": "...",
  "queueEventId": "apply-... | null",
  "actor": { "agentId": "...", "sessionId": "...", "tool": "architecture.editagent" },
  "target": { "scope": "development", "agentIds": [] },
  "changeClass": "T1|T2|T3|P1|P2",
  "baseRevision": 12,
  "diffSha256": "...",
  "approvalRef": "D-xxx | null",
  "idleEvidence": { "runtimeStatus": "inactive | running | unknown", "ownedInProgressTasks": 0, "pendingInbox": "0 | not-exposed | >0 | unknown", "observedAt": "..." },
  "execution": "immediate | queued-worker",
  "result": "QUEUED | APPLIED | REJECTED | FAILED | ROLLED_BACK",
  "newRevision": 13,
  "newGeneration": 4,
  "rollbackOf": null,
  "error": null
}
```

规则：追加不改写；纠错用新条目 + supersede；不删除旧记录（L10/L13 精神）。队列的 enqueued/started/applied/failed 也各有审计行（或同一 `changeId` 多行）。

### 5.7 回滚（D-279：前向回滚）

- **自动回滚**：apply 事务失败（写一半、校验失败、新 generation 启动失败）→ 恢复上一 revision/generation，追加 `FAILED` + `ROLLED_BACK` 审计。
- **手动回滚**：需 approvalRef（高风险操作）；统一采用**前向回滚**：
  - T 类：以旧定义创建新的 revision（而不是覆盖当前 revision），审计标 `rollbackOf`；
  - P1 类：以旧定义创建**新 generation g+1**（保留当前记忆卡 + 有界摘要），旧 session 只作历史，不复活旧 session 作为 active 指针。
- **不删除**：旧 generation 的 session、记忆卡、审计全部保留；回滚本身是新的审计记录。
- **回滚不是“撤销历史”**：视图显示当前 active generation + 历史 generation 列表；不把旧代数据擦除。
- **回滚也要排队**：目标非 idle 时，rollback 同样生成 queue event，由 worker 在 idle 时执行。

### 5.8 记忆连续性模型（回答“还是同一个 / 新 generation / 分支”）

**结论（D-279 已确认）：同一 agent 身份 + 新 generation；不是同一个 session 热改，也不是默认 fork；回滚采用前向回滚。**

```text
agentIdentity (stable id/name)
  └── generation g0 → g1 → g2 ...   // 每次 P1 变更 +1
        ├── sessionId
        ├── definitionRevision
        ├── memoryCardSnapshotRef
        ├── seedSummaryRef（有界最终状态摘要）
        ├── status: active | retired | failed
        └── parentGeneration
```

| 问题 | 回答 |
|---|---|
| 记忆还是之前那个吗？ | **身份连续、记忆通过「记忆卡 + 有界摘要」续接**；不是同一段原始会话上下文。 |
| 同一个 session 热改？ | **不做**。DSH 的 preset/model 在 Session 创建时固定；热改会让同一 session 的组成/模型前后不一致，破坏“模型可见即已记录”的诚实性。 |
| 新 generation？ | **是**。P1 类变更创建新 generation；旧 generation 退役但保留 session 与记忆卡，供审计/回滚。 |
| 分支（fork）？ | **MVP 不做**。fork 适合并行探索，不是“改框架后继续干活”的默认语义；作为回滚/实验选项后置。 |
| 团队成员域/组变更呢？ | T1/T2：同一 generation、同一 session，记忆不受影响。 |
| 记忆卡改了，当前 agent 会立刻变吗？ | **不会**。卡片写入对下一次 generation 生效；当前 session 不重写；视图标 `pending`。 |

**新 generation 的 seed 内容**（按优先级，全部有界）：

1. 记忆卡快照（`team/memory/<member>.md`，≤100 行）；
2. 有界最终状态摘要（上一 generation 的完成/未完成/坑/交接；参考 DSH `context: inherit` + final-state summary 的 bounded 原则）；
3. `requiredReads` / `commonReads`（声明必读）；
4. 不注入原始完整对话历史（fresh context 原则，AGENTS §6 / operating-model §4.2）。

**失败处理**：新 generation 启动失败 → 旧 generation 保持 active，apply 标 `FAILED`，不出现“既退役又没起来”的空窗。

### 5.9 状态与错误码（提案）

```text
PROPOSED → VALIDATED → APPROVAL_REQUIRED → APPLIED
                    ↘ REJECTED
PROPOSED/VALIDATED → QUEUED → (worker) APPLIED | FAILED | CANCELLED | STALE
APPLIED → ROLLED_BACK

错误码：VALIDATION_FAILED / REVISION_CONFLICT / APPROVAL_REQUIRED /
        POLICY_DENIED / APPLY_FAILED / UNKNOWN_EVIDENCE /
        ROLLBACK_REQUIRES_APPROVAL / QUEUE_STALE / QUEUE_CANCELLED /
        WORKER_UNAVAILABLE
```

### 5.10 apply 队列（D-279）

#### 5.10.1 队列事件

```jsonc
{
  "queueEventId": "apply-<n>",
  "changeId": "chg-...",
  "targetAgentId": "dev-implementer",
  "requestedBy": { "agentId": "lead", "sessionId": "..." },
  "requestedAt": "RFC3339",
  "state": "queued | ready | applying | applied | failed | cancelled | stale",
  "expectedRevision": 12,
  "approvalRef": "D-xxx | null",
  "notBefore": "RFC3339 | null",
  "expiresAt": "RFC3339 | null",
  "attempts": 0,
  "error": null
}
```

#### 5.10.2 生命周期与 worker

```text
apply（目标非 idle 或 self）→ queue event state=queued
目标进入 idle → worker 将队首事件置 ready
worker 执行：CAS 复核 revision → 事务性 apply → applied / failed
若 baseRevision 已变 → stale（不自动合并；调用者需重新 propose）
若事件过期/取消 → cancelled / expired
```

- **worker**：Chorus 后端的 architecture apply worker；不由目标 agent 自己消费（避免“待命时没有人在跑任务”的死锁）。
- **顺序**：同一 target 的队列按 `requestedAt` FIFO，一次只处理一个；不同 target 可并行。
- **幂等**：`queueEventId` 去重；重复 `apply` 不重复入队。
- **取消**：调用者可用 `editagent(action:"cancel", queueEventId)` 取消 queued/ready 事件（需授权；审计）。
- **过期**：可选 `expiresAt`；默认不过期（MVP 简化），过期策略待实现。
- **可见性**：架构视图的 `architecture.queue[]` 与节点徽标显示 queued/applying 数量；队列变化也推进 `graphRevision`。

#### 5.10.3 self-target

- 目标 = 调用者：只能入队（调用者正在运行）；worker 在它下次 idle 时处理。
- P1 self 变更：worker 创建新 generation、退役当前 session、启动新 session；若启动失败 → 旧 generation 保持 active，queue event=failed。
- 这要求 worker 能安全地在其 target idle 时操作；MVP 必须先证明“idle 窗口内没有在飞 turn”。

## 6. E. 与 D-215 的关系

### 6.1 MVP 方案：D-215 保持原样

- 两个视图是**只读投影**：团队架构图（节点/边实时投影）+ 个人框架视图；不提供任何人类编辑入口。
- 编辑能力只在 **agent-facing tool**（§C `editagent`）：人通过对话让 agent 调 tool；UI 不出现写按钮、不写回、不拖拽造节点/边。
- 工作流页继续按 D-215：只读查看/筛选/缩放 + 悬浮详情；不写回、不派发、不冒充正式 FSM。**架构图不是工作流页**，两者都是只读投影，但语义不同。
- 因此 **MVP 不需要修改 D-215，也不需要 supersede 任何条款**；需要新增的是独立决策（记录 `editagent`/apply 队列/架构图投影语义），不改 D-215。若未来要让架构图支持图上编辑，那是**新的架构图决策**，同样不自动改 D-215。

### 6.2 如果未来必须把编辑搬进「工作流」页：需显式 supersede/amend 的条款

仅当用户明确要求“在图上直接编辑”时，才需要处理以下条款（**本任务不自行修改**）：

| # | 需 supersede/amend 的现行条款 | 来源 | 原因 |
|---|---|---|---|
| 1 | “「可操作」= 只读查看 / 筛选 / 缩放 + 点击悬浮详情” | D-215 / 0026 §决策落地 | 图上编辑会新增写操作 |
| 2 | “不做写回、不派发” | D-215 | 编辑必然写回（是否派发另定） |
| 3 | “不冒充正式 FSM” | D-215 | 可编辑图必须先定义节点/边/状态语义，否则是假 FSM |
| 4 | “有真实数据源前先隐藏入边/出边” | D-216 / 0028 | 可编辑边需要权威边源 |
| 5 | “先 P0 可点击原型 + design-lead/visual-designer 双评审，不先开放” | 0026 §分阶段交付 | 编辑面需要新的门禁与评审路径 |
| 6 | “若用户明确要正式状态机，另立 ADR 定义状态/转换/不变量” | 0026 §边界 | 可编辑图若承载转换，必须另立 ADR |

### 6.3 保持 D-215 不动的边界条件

只要满足以下全部，编辑与 D-215 不冲突：

1. UI 上没有任何“编辑/保存/写回”按钮；
2. 视图无内联编辑，只展示 + 回链；
3. 编辑只通过 agent tool，且 tool 结果不被渲染成可编辑图；
4. 工作流页的数据源仍只读，不因 apply 而出现“图上假状态”；
5. 新的 apply 语义有独立决策记录，不塞进 0026 的既有条款；
6. 架构图的边来自通信事件/永久通信设定，**不复用 0028 的 detail-edges**（D-216 约束的是 Agent 详情页的声明边，不是本架构图）。

## 7. F. MVP 不做项与剩余待用户拍板问题

### 7.1 MVP 不做（明确排除，防范围膨胀）

1. 不做人类编辑器 / 可视化编辑 / 图上拖拽造节点或边（D-277/D-281）。
2. 不做正式 FSM（D-215 仍不冒充；架构图不是 FSM）。
3. 不做 self-target 的**立即** apply（self 只能入队，由 worker 在 idle 时执行）。
4. 不做同一 target 的并发 apply（队列 FIFO，一次一个）；不同 target 可并行。
5. 不做 skills、model/mode 编辑（D-277 Q5 未列；model 由部署固定）。
6. 不做任务板/派发日志的编辑（它们有各自工具/契约）。
7. 不做跨团队/跨工作区编辑；主图只含开发态现有 agent。
8. 不做自由文本生成定义（只接受结构化 patch）。
9. 不删除历史（generation、session、审计、记忆卡、关闭边的事件只归档）。
10. 不做直接改 JSON/Markdown 定义文档（必须走 `editagent` + 封装写入）。
11. 不做“保存即生效”的 watch/自动 apply。
12. 不做双权威/双写：未完成定义权威迁移的字段不开放 apply（`POLICY_DENIED`）。
13. 不做临时通信边的人工编辑/隐藏（边是观察事实；UI 只筛选，不改写）。
14. MVP 只内建 `message` / `control` 两种边类型；其他类型走注册扩展，不硬编码。

### 7.2 剩余待用户拍板问题（≤3）

| # | 问题 | 为什么需要拍板 | 本 spec 的默认（若用户不另行指定） |
|---|---|---|---|
| Q1 | **临时通信边在架构图上的保留窗口与聚合**：每条消息一条边、关闭后保留多久？是否按“最近 5 分钟/最近 N 条”聚合？ | D-281 要求“实时正确显示”，但未定义“关闭后还看不看”；保留窗口影响可读性、性能与“幽灵边”风险 | 默认：打开边全显示；关闭的临时边保留 **最近 5 分钟**；每条 `correlationId` 一条边（不按会话聚合）；更早的只进历史/事件日志 |
| Q2 | **`control` 通信的最小语义**：MVP 只做通用 request→response/timeout，还是现在就定义打断/暂停/审批等业务动作？ | 用户说“行为尚未设计完，需可扩展”；过早定义业务动作会锁死，过晚则控制边只有空壳 | 默认：只做通用 `control` 边（request/response/timeout/cancel 四态 + `action` 自由扩展字段），不内建具体业务动作；未来按类型注册 |
| Q3 | **架构图“实时”的验收口径**：事件驱动 + 无幽灵边/漏节点即可，还是需要明确端到端延迟上限？ | 影响验收方式与实现（SSE/WebSocket、重同步策略） | 默认：事件驱动、提交后下一次推送必达、断线可重同步；不承诺固定毫秒；若用户要延迟上限，需给数字 |

> 若无额外答复，可按以上默认进入设计/实现任务拆分；Q1/Q2 的影响面最大，建议优先确认。以下不是用户术语问题，但需 Lead / product-architect / team-architect 在实现前定：① 定义存储位置与权威迁移方案（§5.3）；② `editagent`/`architecture` 组属 0029 schema 变更，按 R1 门禁（Lead 亲跑）；③ schema/视图 owner；④ `approvalRef` 载体（复用 decision 工具或新增最小 approval 记录）；⑤ apply worker 的部署位置与故障恢复。

### 7.3 交付给下游的验收切片（建议，不是排期）

```text
S0 规格（本文）→ 用户确认 Q1–Q3（或接受默认）
S1 只读架构图 + 个人视图：节点/边/队列四态 + provenance + graphRevision/增量同步
S2 `editagent` inspect/propose：schema/引用/语义校验 + diff + change 暂存 + 审计（不写运行态）
S3 apply（T1 单字段）：idle 立即 + 非 idle 入队 + CAS + worker 消费 + 审计 + 自动回滚
S4 apply（P1 新 generation）：seed 记忆卡+摘要 + 旧代保留 + 失败回退
S5 rollback（前向回滚）+ 高风险字段 approvalRef
S6 临时通信边 instrumentation：message/control open/close + 实时 delta + 断线重同步
```

## 8. 与 D-221 / D-215 / D-230 / D-279 的冲突核对

| 决策 | 本 spec 是否冲突 | 说明 |
|---|---|---|
| D-221（tools 独立砖块） | 不冲突 | `architecture.editagent` 是 chorus-wrapped tool；绑定走 per-agent bindings，不写进角色字段 |
| D-223（粗细分级） | 不冲突 | `architecture` 粗组 + `editagent` 工具；可整体或按工具绑定；未来可在同组加只读/审计工具 |
| D-230（绑定时审批） | **需补充确认** | 工具绑定审批 + 高风险字段变更审批是两关；D-230 的“调用时不逐个弹窗”仍成立；`approvalRef` 是高风险字段的变更前置记录，需 Lead 在 0029 体系内确认载体 |
| D-233/D-238（绑定权威 + 封装写入） | 不冲突 | `editagent` 是唯一写路径，不直接改 JSON/Markdown；审计/回滚集中 |
| D-215（工作流页只读） | **MVP 不冲突** | 架构图/个人视图只读；编辑只在 `editagent`；工作流页不动。只有未来图内编辑才需 supersede（§E.2） |
| D-279（队列/高风险字段/命名） | 不冲突 | 本 spec 按 D-279 落：非 idle 入队、同身份+新 generation+前向回滚、高风险字段 approvalRef、工具名 `editagent`/组 `architecture` |
| D-280/D-281（架构语义） | 不冲突 | 主图只含开发态 member 实例；边为通信（永久/临时）；图是自动推导的实时投影，不是人工画布 |
| L13（禁止双语义） | 需遵守 | 定义存储与运行时投影分离；旧字段/旧路径不得留作兼容；变更审计保留历史 |

## 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-30 | v0.1 | 首版：D-277 收敛为双视图 schema、tool 定性、apply/审计/回滚/idle/记忆连续性、D-215 保持方案、MVP 不做项与 Q1–Q5 | agent-framework-mentor（T-0083） |
| 2026-11-30 | v0.2 | 合入 D-277 最终答复（编辑定义并应用、双视图、agent-facing 接口、idle、五类单元）；重写 A/B/C/D/E/F 与冲突表 | agent-framework-mentor（T-0083） |
| 2026-11-30 | v0.3 | 合入 D-279/D-280/D-281：架构图语义（member 节点 + 通信边、永久/临时、实时增量事件链）、临时边生命周期与审计、`editagent`（architecture 组）替代 `chorus.framework` 候选、非 idle 入队 + apply worker、高风险字段 approvalRef/记忆卡不强制、同身份+新 generation+前向回滚、D-215 只读边界与 3 个剩余问题 | agent-framework-mentor（T-0084） |
