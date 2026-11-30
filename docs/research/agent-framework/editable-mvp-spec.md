# 自迭代 MVP 可执行规格：双视图 + agent-facing 编辑接口 + apply/记忆连续性

> **用途**：把 D-277 的五项目标收敛为可执行规格：团队框架视图 schema、个人框架视图 schema、agent-facing 编辑接口的 D-221 定性、apply 的 diff/校验/审批/审计/回滚/idle/记忆连续性，以及与 D-215 的关系。本文是**规格提案**，不是实现，也不是对用户术语的最终拍板。
> **目标读者**：用户（确认剩余拍板点）、Lead（排期与拆分）、product-architect / team-architect（schema 与语义 owner）、dev-implementer（后续实现者）、design-lead（只读视图）。
> **关联文档**：[`README.md`](README.md)、[`editable-mvp-options.md`](editable-mvp-options.md)（T-0082 选项）、[`chorus-framework-gap.md`](chorus-framework-gap.md)（G1–G14）、[`dsh-harness-concepts.md`](dsh-harness-concepts.md)、[`../../../todo/decisions.md`](../../../todo/decisions.md) D-215 / D-221 / D-223 / D-230 / D-233 / D-238 / D-277、[`../../design/0026-agent-workflow-tab.md`](../../design/0026-agent-workflow-tab.md)、[`../../design/0029-tool-registry.md`](../../design/0029-tool-registry.md)、[`../../../evidence/AGENT-FRAMEWORK-LEARNING-001/mvp-decisions-d277.md`](../../../evidence/AGENT-FRAMEWORK-LEARNING-001/mvp-decisions-d277.md)。
> **状态**：规格 v1（2026-11-30，agent-framework-mentor，T-0083）；**提议，未实现**；未改 `src/`、`tests/`、`todo/`、`decisions`、任务状态、索引。文中「候选 ID / 候选路径」均为提案，不是已拍板命名。

## 0. 依据、范围与假设

### 0.1 D-277 已拍板（目标）

```text
1. 编辑定义并应用到运行态（不是只存声明）。
2. 团队架构视图 + 个人框架视图，两者都做。
3. MVP 暂不做人工编辑器，只暴露 agent-facing 接口；人通过 agent 间接修改。
4. apply 时机：目标 agent 必须处于待命状态才立即生效；必须说明修改后记忆连续性。
5. 个人框架 MVP 单元：身份画像 + tools + 上下文必读 + 工作循环/验收 + 记忆卡。
```

### 0.2 现行约束（不可绕过）

- **D-215**：「工作流」页是只读投影（查看/筛选/缩放 + 悬浮详情），不写回、不派发、不冒充正式 FSM；D-216：有真实源前不画边。
- **D-221**：tools 是独立能力砖块；角色只引用 tool ID / 能力集合；区分 primitive 与 chorus-wrapped。
- **D-223**：wrapped tool 粗细分级（粗组 + 细操作）。
- **D-230**：高风险工具在**绑定**时提审，调用时按已批准绑定放行；不逐次弹窗。
- **D-233 / D-238**：per-agent 绑定权威在 `team/agent-bindings.json`；必须通过封装 writer 接口写入/审计/回滚，**不得直接改文档对象**。
- **L13**：禁止补丁式设计/双语义；语义变更革命式替换，历史只在证据/ADR 保留。

### 0.3 本规格的假设（需用户确认，见 §F）

- **A1**：MVP 的「团队」可能指开发团队（DSH 过渡团队）或运行时任务团队 `chorus-dev`；schema 用 `teamScope` 同时兼容，实现先做一个（剩余问题 Q1）。
- **A2**：视图是**只读**的；本 MVP 不提供任何人类编辑 UI，编辑只通过 agent 调用工具。
- **A3**：调用 apply 的 agent 通常是 Lead；**MVP 不允许 agent 对自身 apply**（自身框架修改需外部编排/下次启动，见 §5.4 的 caller 规则）。
- **A4**：定义存储是实现细节；**工具是唯一写入路径**，视图从「定义存储 + 运行时投影」派生；不允许直接改 JSON/Markdown 定义文档（沿用 D-238 的封装接口原则）。
- **A5**：MVP 的「记忆连续性」采用「同一身份 + 新 generation」模型（§D.8）；这是提案，需用户确认。

## 1. 结论摘要

1. **两个视图、两套 schema、一个共同信封**：团队视图与个人视图共享 `schema/viewKind/generatedAt/status/target/sources` 信封和 `agentId` 关联，但不硬塞同一组字段。
2. **团队视图**先覆盖可证字段：团队身份、角色模板、成员行、域/组、工具绑定摘要、任务/派发入口、协议状态、完整性告警；组/配额、拓扑边、可编辑 generation 是规划字段。
3. **个人视图**按 D-277 的五类单元组织：身份画像、tools、上下文必读、工作循环/验收、记忆卡；每项都带来源、层（declared/runtime/history）、状态（present/explicit-none/unknown/failed）。
4. **agent-facing 接口在 D-221 语义下是 tool**，且是 **chorus-wrapped 工具组 + 细操作**（D-223）；不是 Skill、不是 Capability、不是 role 字段。候选组 `chorus.framework`，四操作 `read/propose/apply/rollback`（候选，不是最终命名）。
5. **编辑 = propose，apply = 提交**：propose 只做校验+diff+暂存，不改变运行态；apply 才写运行态；rollback 可回退。
6. **变更分两类**：团队分配/拓扑类 **in-place**（同一 generation、同一 session）；个人组成类 **新 generation**（同一身份、新 session、记忆卡+摘要续接）。
7. **idle 判据 fail-closed**：`active` 阶段 + `inactive` 运行态 + 无 owned in-progress 任务 + 无 pending inbox（可读时）+ 无 apply 锁；任一 unknown 视为不 idle。
8. **审批分两关**：工具绑定审批（D-230）+ 具体变更审批（approvalRef）；两者不可互相替代；调用时不再逐次弹窗。
9. **审计与回滚是一等公民**：每次 propose/apply/rollback 追加审计；apply 事务失败自动回滚；手动回滚需审批；永不删除历史。
10. **MVP 下 D-215 不需要修改**：编辑能力只在 agent tool 面，两个视图只读，工作流页保持原样；只有未来把编辑搬进工作流页才需要 supersede（§E）。

## 2. A. 团队框架视图 schema（team framework view）

### 2.1 共同信封

```jsonc
{
  "schema": "chorus/framework-view/v1",
  "viewKind": "team",
  "generatedAt": "RFC3339",
  "status": "present | explicit-none | unknown | failed",
  "target": {
    "teamScope": "development | task",
    "teamId": "development | chorus-dev",
    "definitionRevision": 12,
    "runtimeTeamId": "session-id-or-null"
  },
  "sources": [
    { "kind": "definition | runtime | history", "path": "workspace-relative-or-api", "observedAt": "RFC3339", "sha256": "optional" }
  ],
  "warnings": ["roster-drift", "source-conflict", "..."],
  "sections": { "identity": {}, "roles": [], "members": [], "groups": [], "topology": {}, "protocols": {}, "tasks": {}, "dispatch": {}, "integrity": {}, "apply": {} }
}
```

> 规则：每个 section/字段都带 `state`、`layer`（declared/runtime/history）、`source`。字段缺失写 `unknown`，不推断；`explicit-none` 与 `unknown` 必须分开（沿用 0029 honest states）。
>
> `target.teamId`：`chorus-dev` 来自 `.chorus/workspace.json` 的 taskTeam id；`development` 是**视图层稳定 id（候选）**，因为现有 developmentTeam 是数组、没有团队实体 id；实现时若宿主能给出 root session id，用它作 `runtimeTeamId`，`teamId` 仍用视图层稳定 id。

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
| `topology.edges[]` | 成员间关系（reportsTo / reviews / delegates） | array | 规划；dispatch-log 可推导但不是权威拓扑 | declared | planned |
| `protocols.contractVersion/contractPath` | 插件契约版本与路径 | string | `team/plugin-contract.json` | declared | present |
| `protocols.registryStatus` | configured / missing / invalid | string | `team/protocols.json` 是否存在/可解析 | declared | present |
| `protocols.entries[]` | 协议条目（id/version/enforcement/owner/scope/checks） | array | `team/protocols.json`（当前缺失） | declared | explicit-none/unknown |
| `tasks.source` | 任务板来源 | string | DSH 宿主任务板 / `.chorus/tasks/board.jsonl` | declared | present（双模型需标注） |
| `tasks.total/byStatus/byOwner/lastUpdated` | 任务计数与最近更新 | object | 任务板 API / 文件 | runtime | present（只读摘要，不嵌任务正文） |
| `dispatch.path/lastTs` | 派发日志入口与最近一行 | string | `team/dispatch-log.jsonl` | history | present |
| `integrity.rosterDrift[]` | 四源不一致告警 | array | 对照 workspace.json / manifest / list_agents / AGENTS | derived | present（只报警，不自动修） |
| `integrity.missingSources[]` | 缺失来源 | array | 读取失败/文件缺失 | derived | present |
| `apply.definitionRevision/lastChange/pendingChange` | 定义版本与变更状态 | object | 规划：定义存储 + 变更台账 | declared | planned |

> **状态列读法**：`present` = 现有来源可直接算出；`partial` = 有部分来源/需派生；`planned` = 当前没有机器源，字段先由 MVP 定义存储首次承载（**不等于 MVP 视图必须实现**；团队视图的组/拓扑是否进 MVP 由 Q1 范围决定，未实现时显示 `unknown/未配置`，不画假数据）。

### 2.3 视图示例（illustrative，不是真实数据）

```jsonc
{
  "schema": "chorus/framework-view/v1",
  "viewKind": "team",
  "generatedAt": "2026-11-30T05:40:00Z",
  "status": "present",
  "target": { "teamScope": "task", "teamId": "chorus-dev", "definitionRevision": 1, "runtimeTeamId": null },
  "sections": {
    "identity": { "id": "chorus-dev", "name": "chorus-dev", "status": "active", "state": "present", "layer": "declared", "source": ".chorus/workspace.json" },
    "members": [
      {
        "agentId": "lead", "name": "lead", "roleId": "lead", "domain": "coordination",
        "phase": "active", "runtimeStatus": "inactive", "state": "present",
        "sources": [".chorus/workspace.json", "team/roles/manifest.json"],
        "warnings": []
      }
    ],
    "groups": { "items": [], "state": "unknown", "note": "运行时组对象未实现；unknown ≠ explicit-none" },
    "topology": { "edges": [], "state": "unknown", "note": "无权威拓扑源；dispatch-log 只可推导，未采纳" },
    "protocols": { "contractVersion": 10, "registryStatus": "missing", "entries": [], "state": "unknown", "note": "注册表缺失；不是 explicit-none" },
    "integrity": { "rosterDrift": ["workspace.json 8 vs manifest 12 vs taskTeam 12"], "state": "present" }
  }
}
```

### 2.4 团队视图的读法

- **两层来源不能静默合并**：`members[]` 的 declared 字段来自 workspace/manifest，runtime 字段来自 Team 投影；同一字段两个来源冲突时，标 `source-conflict` 警告，取 runtime 为运行事实、declared 为定义事实，不二选一藏起来。
- **视图只读**：任何 section 不提供 `edit`/`apply` 字段；编辑通过 §C 的 tool。
- **`status` 是视图整体状态**：`failed` 时仍返回可读部分 + `warnings`，不白屏、不伪造。

## 3. B. 个人框架视图 schema（personal framework view）

### 3.1 共同信封（个人）

```jsonc
{
  "schema": "chorus/framework-view/v1",
  "viewKind": "personal",
  "generatedAt": "RFC3339",
  "status": "present | explicit-none | unknown | failed",
  "target": {
    "teamScope": "development | task",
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

1. `personal.target.agentId` 必须能在 `team.sections.members[]` 中找到；找不到 → `personal.status=unknown` + `warning=member-not-in-team-view`。
2. 两视图的 `definitionRevision` 必须同源（定义存储版本）；同一 agent 的 `toolsSummary` 与 `personal.tools` 必须由同一 `agent-bindings` 计算；不一致 → `source-conflict`。
3. 团队视图的 `members[].generation` 与个人视图 `identity.generation` 必须一致。
4. 两视图都**只读**；不提供内联编辑、不提供“点击改字段”。

## 4. C. agent-facing 编辑接口：D-221 定性

### 4.1 结论（回答用户「这个应该叫 tool 吧？」）

**是，但要说准：它是 D-221 意义上的 tool，具体是 `chorus-wrapped` 类型的工具组（粗组 + 细操作，D-223），不是 Skill、不是 Capability、不是角色字段。**

> 对用户口语的回应：平时叫「tool」没问题；进入正式模型/注册表时，准确说法是 **chorus-wrapped 工具组（含 read/propose/apply/rollback 细操作）**，避免和 primitive tool、Skill、Capability、视图混淆。

| 概念 | 是否 | 理由 |
|---|---|---|
| **Tool** | **是** | 它是模型可调用、有 schema/权限/副作用/错误语义的原子接口；调用会改变 Chorus 的定义/运行态（`apply`），符合 `skill-tool-agent-capability.md` §2 与 D-221 |
| **chorus-wrapped tool** | **是** | 它封装的是 Chorus 自己的框架定义与 apply 管线，不是 read/write/grep 这类宿主 primitive；对应 D-221 的「Chorus 封装的底层能力砖块」 |
| **工具组 + 细操作** | **是** | 按 D-223，粗组（如 `chorus.framework`）下挂细操作（read/propose/apply/rollback）；可整体绑定或只绑细项 |
| **Skill** | **否** | Skill 是可复用的程序性知识（触发/步骤/验证），本身不执行；本接口会执行写操作 |
| **Capability** | **否** | Chorus 的 Capability 是对外可验收承诺（产品能力），不是原子调用接口；工具是实现承诺的砖块 |
| **role 字段** | **否** | D-221 明确 tools 独立于角色；agent 通过 per-agent bindings（D-233）引用工具，不是把工具写进角色本体 |
| **视图（view）** | **否** | 两个视图是只读投影，不是可调用接口；不要把它们也叫 tool |
| **人工编辑器** | **否（MVP）** | D-277 明确 MVP 不做人工编辑器；将来若做 UI，它是 tool 的消费方，不是 tool 本身 |

### 4.2 工具组与动作（候选，不是最终命名）

按 D-223 粗细分级，建议一个粗组 + 四个细操作：

| 候选操作 | 作用 | 是否改变运行态 | 建议风险 |
|---|---|---|---|
| `chorus.framework.read` | 读团队/个人框架视图（只读） | 否 | low |
| `chorus.framework.propose` | 校验 patch、计算 diff、暂存变更（不应用） | 否 | medium |
| `chorus.framework.apply` | 提交已审批变更到定义/运行态 | **是** | high |
| `chorus.framework.rollback` | 回退一次变更（需审批） | **是** | high |

候选命名方案：

- **方案 C1（推荐形态，ID 待定）**：一组 `chorus.framework` + 四操作；参数用 `viewKind: team|personal` 区分目标。优点：一个能力域、审批与审计集中；缺点：`apply` 同时覆盖两类变更，schema 分支较多。
- **方案 C2**：拆两组 `chorus.teamFramework` / `chorus.agentFramework`，各四操作。优点：绑定与风险更细；缺点：工具数翻倍，团队与个人共享字段要重复表达。

> **命名结论只到「类别 + 形态」**：类别 = chorus-wrapped tool group；具体 ID 属于工具注册表命名，需用户/Lead 在 0029 体系内拍板（剩余问题 Q5）。本文不把候选 ID 写成现行事实。

### 4.3 接口输入输出契约（提案）

```jsonc
// read
{ "viewKind": "team|personal", "target": { "teamScope": "...", "teamId": "...", "agentId": "optional" } }
// → framework view（§A/§B）

// propose
{ "viewKind": "team|personal", "target": {...}, "patch": { "operations": [ { "path": "sections.tools.toolIds", "value": ["..."] } ] }, "expectedRevision": 12 }
// → { "changeId": "...", "diff": {...}, "validation": {"ok": true, "errors": []}, "risk": "high", "requiredApproval": true, "state": "PROPOSED" }

// apply
{ "changeId": "...", "expectedRevision": 12, "approvalRef": "D-xxx" }
// → { "state": "APPLIED", "newRevision": 13, "newGeneration": 4, "view": {...} }

// rollback
{ "changeId": "...", "expectedRevision": 13, "approvalRef": "D-xxx" }
// → { "state": "ROLLED_BACK", "newRevision": 14, "view": {...} }
```

- `patch` 采用**受限 JSON Merge Patch**：只允许已声明路径；数组整体替换（不做逐项 diff 语义）；required 字段不允许 `null` 删除；未知路径直接拒绝。
- 所有操作必须带 `expectedRevision` 做 CAS；不一致 → `REVISION_CONFLICT`，不覆盖。
- `apply` 不接受“直接传完整定义覆盖”的路径，避免绕过校验与审计。

### 4.4 风险与审批边界（与 D-230 的关系）

- **D-230 管的是「工具绑定审批」**：agent 要被允许持有 `apply` 工具，需在 per-agent bindings 里以高风险绑定时用户批准（decisionRef）记录。若绑定粗组 `chorus.framework`，按 D-230 的 `groupToChildDerivation`：任一高风险子项（`apply`/`rollback`）必须在绑定时批准；未批准子项调用时按 `unknown + BINDING_NOT_APPROVED` 处理，本 spec 不重复定义该规则。
- **本规格还需要「具体变更审批」**：`apply` 调用必须带 `approvalRef`（用户对这次变更的批准记录），因为一次 apply 改变的是团队/agent 定义本身，影响面不是“调用一次工具”能覆盖的。两者不互相替代。
- **与 D-230 的补充关系需要显式确认**：D-230 明确“运行时调用不再逐个弹窗，除非另有新决策”。本 spec 增加的“具体变更审批”属于对 D-230 的补充；若进入实现，必须由用户/Lead 另立决策确认，不能由本规格自行声称已兼容。
- **待用户确认**：是否所有 apply 都需要 approvalRef，还是只有高风险字段需要（见 Q4）；`approvalRef` 用现有 decision 记录，还是新增最小 approval 记录（见 Q4 说明）。

## 5. D. apply 流程（diff / 校验 / 审批 / 审计 / 回滚 / idle / 记忆）

### 5.1 变更分类（决定是否需要新 generation）

| 变更类 | 包含字段 | 生效方式 | 记忆/会话 | idle 要求 | 审批 |
|---|---|---|---|---|---|
| **T1 团队分配类** | 成员 domain/group、任务/派发归属（**不改 roleId/角色模板**） | in-place 更新定义 + 运行态 roster | 同一 generation、同一 session；记忆不变 | 受影响成员 idle | 高（approvalRef） |
| **T2 团队全局类** | 组/配额、拓扑边、协议注册表、任务规则 | in-place 更新定义；不改变现存 session | 同一 generation；不影响已有记忆 | 无受影响成员时可不要求 idle；有则要求 | 高（approvalRef） |
| **T3 成员增删类** | 新增成员、退役成员 | spawn 新 session / retire 旧 session | 新成员 = 新 generation；退役保留历史 | 退役：无 open 任务 + 记忆卡/ruling 满足；新增：无 | 高（approvalRef + 退役 fail-closed） |
| **P1 个人组成类** | 身份画像、roleId/角色模板、persona、tools、上下文必读、工作循环、验收 | **新 generation**；旧 generation 退役但保留 | 同一 agent 身份；新 session；记忆卡 + 有界摘要续接 | 目标 idle | 高（approvalRef） |
| **P2 记忆卡类** | 记忆卡内容/结构 | 写卡；**对当前 generation 不生效**，下次 generation 生效 | 当前 session 记忆不变；新 generation 看到新卡 | 不要求 idle（但 apply 记录标注 pending） | 中（可审计，是否需 approvalRef 见 Q4） |

> 规则：**同一变更不得混合 T 类与 P 类**。混合时拆成两个 change，分别审批/审计；避免“一半 in-place、一半新 generation”的双语义。

### 5.2 流程（五步）

```text
1 read    → 取 view + baseRevision + generation，记录来源
2 propose → 校验 schema/引用/语义/风险 → 计算 diff → 暂存 change（状态 PROPOSED）
3 approve → 用户对 change 给 approvalRef（高风险）；未批准不能 apply
4 apply   → CAS 检查 revision + idle 判据 + approvalRef 有效 → 事务性写入
            → 成功后 bump revision（P1 同时 bump generation）→ 追加审计
5 verify  → 重新 read 目标 view，检查新状态；失败则自动回滚事务并追加失败审计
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

- **fail-closed**：除 `not-exposed` 外，任一条件 `unknown`（例如 runtime 状态缺失、任务板读取失败）→ 视为 **不 idle**，返回 `TARGET_NOT_IDLE` 并附证据，不允许“猜它空闲”。
- **多目标**：团队变更要求所有 affected members 均 idle；`affected` 由 patch 路径推导；推导不出 → 拒绝。
- **全局变更**：无 affected member 时（如协议注册表条目）不做 idle 检查，但要求无 in-progress 任务的 writeScopes 与变更路径相交；相交未知 → 拒绝。
- **caller**：`apply` 的调用者若是目标成员 → 对 in-place 类返回 `SELF_APPLY_NOT_SUPPORTED`；对 P1 类同样不支持（自身新 generation 需要外部编排/下次启动，MVP 不做）。
- **`inactive` 不等于“任务完成”**：idle 只表示“现在可安全改”，不表示没有未完成任务。
- **P2 例外**：记忆卡写入不改变当前 generation（§D.1），因此不强制 idle，但仍需要 `activeApplyLock=false` 与 `expectedRevision` CAS；apply 记录标注 `effectiveAt: next-generation`。

### 5.5 审批边界

| 变更类 | 工具绑定审批（D-230） | 具体变更审批（approvalRef） | 审批时点 |
|---|---|---|---|
| read | 低风险绑定，可自动 | 不需要 | — |
| propose | 低-中风险绑定 | 不需要（不改变运行态，但审计） | — |
| T1/T2/T3 | 高风险绑定，用户批准 | **需要** | propose 后、apply 前 |
| P1 | 高风险绑定，用户批准 | **需要** | 同上 |
| P2 | 中风险绑定 | 建议需要（记忆可能影响后续行为）；待 Q4 确认 | 同上 |
| rollback | 高风险绑定 | **需要** | 手动回滚前；自动回滚（apply 失败）不需要 |

- `approvalRef` 必须是可复查的批准记录（现有 decision 记录或新的 approval 记录）；**agent 不能自报批准**，`TEAM`/`task` 的完成证据不能替代。
- 审批记录与 apply 审计分离：批准是“允许这次变更”，审计是“实际发生了什么”。

### 5.6 审计字段（append-only）

候选落点：`team/framework-audit.jsonl` 或 `.chorus/framework/audit.jsonl`（**候选，不是已定路径**）。每行至少：

```jsonc
{
  "ts": "RFC3339",
  "changeId": "...",
  "actor": { "agentId": "...", "sessionId": "...", "tool": "chorus.framework.apply" },
  "target": { "teamScope": "...", "teamId": "...", "agentIds": [] },
  "changeClass": "T1|T2|T3|P1|P2",
  "baseRevision": 12,
  "diffSha256": "...",
  "approvalRef": "D-xxx",
  "idleEvidence": { "runtimeStatus": "inactive", "ownedInProgressTasks": 0, "pendingInbox": "0 | not-exposed", "observedAt": "..." },
  "result": "APPLIED|REJECTED|FAILED|ROLLED_BACK",
  "newRevision": 13,
  "newGeneration": 4,
  "rollbackOf": null,
  "error": null
}
```

规则：追加不改写；纠错用新条目 + supersede；不删除旧记录（L10/L13 精神）。

### 5.7 回滚

- **自动回滚**：apply 事务失败（写一半、校验失败、新 generation 启动失败）→ 恢复上一 revision/generation，追加 `FAILED` + `ROLLED_BACK` 审计。
- **手动回滚**：需 approvalRef；两种方式：
  - T 类：恢复上一 revision 的定义与运行态字段；
  - P1 类：切换 active generation 指针回上一代（若旧 session 仍可用且 idle），或**前向回滚**（用旧定义创建新 generation，保留当前记忆卡）；具体选哪种，待 Q3 确认。
- **不删除**：旧 generation 的 session、记忆卡、审计全部保留；回滚本身是新的审计记录。
- **回滚不是“撤销历史”**：视图显示当前 active generation + 历史 generation 列表；不把旧代数据擦除。

### 5.8 记忆连续性模型（回答“还是同一个 / 新 generation / 分支”）

**结论（提案）：同一 agent 身份 + 新 generation；不是同一个 session 热改，也不是默认 fork。**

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
APPLIED → ROLLED_BACK
错误码：VALIDATION_FAILED / REVISION_CONFLICT / TARGET_NOT_IDLE / APPROVAL_REQUIRED /
        POLICY_DENIED / SELF_APPLY_NOT_SUPPORTED / APPLY_FAILED / UNKNOWN_EVIDENCE /
        ROLLBACK_REQUIRES_APPROVAL
```

## 6. E. 与 D-215 的关系

### 6.1 MVP 方案：D-215 保持原样

- 两个视图是**只读投影**：团队架构视图 + 个人框架视图；不提供任何人类编辑入口。
- 编辑能力只在 **agent-facing tool**（§C）：人通过对话让 agent 调 tool；UI 不出现写按钮、不写回。
- 工作流页继续按 D-215：只读查看/筛选/缩放 + 悬浮详情；不写回、不派发、不冒充正式 FSM。
- 因此 **MVP 不需要修改 D-215，也不需要 supersede 任何条款**；需要新增的是一条独立决策（记录本 spec 的 tool/apply/views 语义），不改 D-215。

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
5. 新的 apply 语义有独立决策记录，不塞进 0026 的既有条款。

## 7. F. MVP 不做项与剩余待用户拍板问题

### 7.1 MVP 不做（明确排除，防范围膨胀）

1. 不做人类编辑器 / 可视化编辑 / 图编辑（D-277 已排除）。
2. 不做正式 FSM（D-215 仍不冒充）。
3. 不做非 idle 的自动排队 apply（MVP 直接拒绝；排队/下次 spawn 见 Q2）。
4. 不做 agent 自改（self-apply）——自身框架修改需要外部编排/下次启动。
5. 不做并发 apply（同一 target 同时只能有一个 change）。
6. 不做 skills、model/mode 编辑（Q5 未列；model 由部署固定）。
7. 不做任务板/派发日志的编辑（它们有各自工具/契约）。
8. 不做跨团队/跨工作区编辑。
9. 不做自由文本生成定义（只接受结构化 patch）。
10. 不删除历史（generation、session、审计、记忆卡只归档）。
11. 不做直接改 JSON/Markdown 定义文档（必须走 tool + 封装写入）。
12. 不做“保存即生效”的 watch/自动 apply。
13. 不做双权威/双写：未完成定义权威迁移的字段不开放 apply（`POLICY_DENIED`）。

### 7.2 剩余待用户拍板问题（≤5）

| # | 问题 | 为什么需要拍板 | 本 spec 的默认（若用户不另行指定） |
|---|---|---|---|
| Q1 | **MVP 的「团队」范围**：开发团队（DSH 过渡团队）还是运行时任务团队 `chorus-dev`？ | 两者的成员事实、任务板、idle 来源不同；schema 已兼容，但实现先做哪个影响验收 | 先做**开发团队**（与自迭代直接相关），`chorus-dev` 复用同一 schema |
| Q2 | **目标不 idle 时 apply 怎么办**：直接拒绝 / 排队到 idle / 下次 spawn 生效？ | D-277 只说“待命才立即生效”，未说非待命时的行为 | **直接拒绝**（`TARGET_NOT_IDLE`），不做队列；排队/延迟 apply 后置 |
| Q3 | **记忆连续性**：确认「同一身份 + 新 generation（记忆卡+有界摘要）」？回滚用旧 session 复活还是前向回滚？ | 决定 generation 模型与回滚实现；也回答用户“记忆是否还是之前那个” | 同一身份 + 新 generation；回滚默认**前向回滚**（旧定义造新 generation），旧 session 只审计 |
| Q4 | **审批粒度**：所有 apply 都要 approvalRef，还是只有高风险字段需要？P2（记忆卡）是否也要？ | 影响人机交互成本与合规；D-230 只管工具绑定审批，不管具体变更 | T1/T2/T3/P1 需要 approvalRef；P2 可审计但暂不强制（待用户定） |
| Q5 | **工具命名/粒度**：一个 `chorus.framework` 组四操作，还是拆 team/personal 两组？最终中文/英文 ID 是否现在定？ | 工具注册表命名属 0029 体系，需用户/Lead 拍板；本文只给候选 | 一组 `chorus.framework` + 四操作；ID 可后定 |

> 以下不是用户术语问题，但需 Lead / product-architect / team-architect 在实现前定：① 定义存储的位置与权威迁移方案（§5.3）；② 新增工具组属 0029 schema 变更，按 R1 门禁（Lead 亲跑）；③ schema owner 与视图 owner（建议 product-architect + team-architect 共管，design-lead 只负责视图呈现）；④ approvalRef 的具体记录载体（复用 decision 工具或新增最小 approval 记录）。

### 7.3 交付给下游的验收切片（建议，不是排期）

```text
S0 规格（本文）→ 用户确认 Q1–Q5
S1 只读双视图：团队视图 + 个人视图（present/unknown/failed 四态 + provenance）
S2 propose：结构/引用/语义校验 + diff + change 暂存 + 审计（不写运行态）
S3 apply（T1 单字段）：CAS + idle 判据 + approvalRef + 事务 + 审计 + 自动回滚
S4 apply（P1 新 generation）：seed 记忆卡+摘要 + 旧代保留 + 失败回退
S5 rollback + 手动审批边界
```

## 8. 与 D-221 / D-215 / D-230 的冲突核对

| 决策 | 本 spec 是否冲突 | 说明 |
|---|---|---|
| D-221（tools 独立砖块） | 不冲突 | 编辑接口建模为 chorus-wrapped tool group，绑定走 per-agent bindings，不写进角色字段 |
| D-223（粗细分级） | 不冲突 | 粗组 + 四细操作；可整体或按细项绑定 |
| D-230（绑定时审批） | **需补充决策确认** | 工具绑定审批 + 具体变更审批是两关；D-230 说过“不再逐个弹窗，除非另有新决策”，本 spec 的第二关需用户/Lead 另行确认（不是规格自行生效） |
| D-233/D-238（绑定权威 + 封装写入） | 不冲突 | 工具是唯一写路径，不直接改 JSON；审计/回滚集中 |
| D-215（工作流页只读） | **MVP 不冲突** | 编辑只在 tool 面；视图只读；只有未来图内编辑才需 supersede（§E.2） |
| L13（禁止双语义） | 需遵守 | 定义存储与运行时投影分离；旧字段/旧路径不得留作兼容；变更审计保留历史 |

## 变更记录

| 日期 | 变更 | 作者 |
|---|---|---|
| 2026-11-30 | 首版：D-277 收敛为双视图 schema、tool 定性、apply/审计/回滚/idle/记忆连续性、D-215 保持方案、MVP 不做项与 Q1–Q5 | agent-framework-mentor（T-0083） |
