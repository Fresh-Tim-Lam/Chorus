# Chorus 开发团队契约（AGENTS.md）

> **用途**：开发、维护、验收 Chorus 的团队（人 + AI）的强制契约，含 L0 可靠性规则与 L1 涌现层追加段。**不约束 Chorus 运行时里的任务团队**；任务团队契约将来另立（`mission contract`）。任何 agent 进入本仓库、任何执行 owner 派发任务前必须读完本文件。
> **当前团队事实（2026-12-20）**：开发团队 = 用户 + `chorus-dev` 12 人名册（status=active，D-183）：**lead**（仅人-agent 沟通；无写域）、**team-architect**（架构 leader + 执行 owner；派发/门禁/收口/审计）、**product-architect**、**dev-implementer**、**dev-reviewer**、**docs-curator**、**todo-curator**、**design-lead**、**visual-designer**、**slow-leader**、**markdown-porter**、**open-source-researcher**。12 人角色与写域的唯一口径见 §2.1；`team/roles/manifest.json` 是机器投影，`.chorus/workspace.json` 是运行时投影，`team/module-owners.md` 是片区视图，四者同轮同步。退役/一次性角色（`frontend-tester`、`header-art-designer`、`agent-framework-mentor`）的 merged-into 记录见 `team/roles/manifest.json#retiredRoles`，不计入 12 人名册。`research/` 是计划中的研究任务团队，尚未 spawn。宿主 Agent Teams 当前仅 Team Lead 可调 `spawn_teammate`：team-architect 提需求、Lead 代 spawn 属于宿主限制下的过渡，不代表 Lead 恢复派发/审批职责。
> **目标读者**：项目负责人、Lead Agent、所有模块 owner、评审员、后续维护者。
> **关联文档**：[`AGENT.md`](AGENT.md)（接入指南）、[`docs/README.md`](docs/README.md)（文档总索引）、[`.chorus/metrics.yaml`](.chorus/metrics.yaml)（指标与开关唯一事实源）、[`docs/experiments/experiment-log.md`](docs/experiments/experiment-log.md)（实验预注册）、[`docs/conventions/review-protocol.md`](docs/conventions/review-protocol.md)（评审协议）。
> **状态**：生效中（核验于 2026-12-01）。

## 0. 优先级与编号消歧

- **优先级**：§0–§6（L0 可靠性契约）优先；§7（L1 涌现层追加段）与 §0–§6 冲突时以 §0–§6 为准。L0 规则来自 `index-first-project-kickoff` 与 `dsh-agent-team-governance`，本文件只落项目实例值，不复制其方法正文。
- **编号消歧**：分层名为 L0（可靠性）/ L1（涌现）/ L2（项目参数）；引用既有契约编号时必须写「**验收 Lx**」（L0–L6 验收阶梯）或「**不变量 Lx**」（L1–L13 派发不变量），两套编号与分层名互不替代。
- **原则**：每一条规则都必须对应一个机器检查项、工具拒绝或明确的人工核验动作；靠「记住」的规则遵守率是随机的。暂不可判定的规则标注「待实现」，不得写成现状。

---

## 0.5 执行 owner 派发不变量（违反即返工）

```
L1. spawn 前必须先建任务并声明 write_scopes；与存活成员写域重叠 ⇒ 排队，不许并行
L2. 执行者自报 PASS 不算验收：R1 级（打包/发版/改 tag/强推/改 schema）必须由执行 owner（team-architect）亲跑门禁并贴输出
L3. 关闭任务必须有 evidence（产物路径）；退役成员名下任务必须同轮收口，否则变幽灵 owner
L4. 版本号与生成产物属人权限：执行 owner 只在人明确授权后动，且回报中披露
L5. 不可逆操作（删除/强推/发版/改 schema 破坏兼容）先给回滚方案再执行；发版前核对【远端】tag
L6. "看起来成功其实没做"的路径，修法是【让失败可见】，不是"改对就完"
L7. 对话被压缩后不凭记忆回答"还剩什么"：重查任务板 + 审计 + git log
L8. 版本级规划必须由需求解读角色产出并写进计划文件；执行 owner 不得凭记忆排期
L9. spawn 必须【显式】传工作模式：扫一遍/跑一条命令得出结果的用 mechanical；不传 = 没做决策
L10. 决策必须留索引：可回退决策在提交内写 `Decision:` + `Why:`；无提交的写入决策索引；
       无法指到现行条款的"发现"只能作为建议，不得直接变成检查
L11. 工作区边界：只写本工作区。其他有独立团队的工作区只读；确需写入必须三件套：
       用户当轮授权 + 逐文件回报 + 改他人团队产物前先问
L12. 文件粒度：文件夹承载高一级语义，文件只承载一个可命名职责。新文件源码≤300行/测试≤400行；
       存量文件冻结行数、只许减不许增（棘轮）；子文件夹必须有 README 五段语料；
       引用写「文件夹/文件」，禁止「文件:行号」
L13. 禁止补丁式设计：项目不做兼容式补丁，语义/结构/schema 变更一律革命式替换。
        旧字段、旧标记、旧权威源必须删除或显式改写为现行事实；不得保留兼容 shim、双语义或“旧 reader 还需要”的理由。
        历史只能在 ADR/证据/supersede 留痕中保留，不得作为现行配置继续生效；回退走显式 supersede/审计，不靠兼容层。
```

> Chorus 当前处于 P0；**chorus-dev 12 人开发团队** status=active（D-183），L1–L13 自第一个常驻成员起生效。历史 DSH 过渡团队（6 人）只保留在 `docs/migration/dsh-transition-2026-11-18/` 冻结档，不再作为现行 roster。

---

## 1. 单一事实源

| 类别 | 唯一来源 | 写权限 |
|---|---|---|
| 边界 / 禁止行为 | [`AGENT.md`](AGENT.md) + 本文件 §0/§0.5 | 人（Agent 只读） |
| 涌现层规则 | 本文件 §7 | 人 + team-architect（Ask First） |
| 指标定义与机制开关 | [`.chorus/metrics.yaml`](.chorus/metrics.yaml) | 指标官（改口径需 team-architect 批且 `metrics_version` +1） |
| 实验预注册与结论 | [`docs/experiments/experiment-log.md`](docs/experiments/experiment-log.md) | 实验负责人 / team-architect |
| 评审流程细节 | [`docs/conventions/review-protocol.md`](docs/conventions/review-protocol.md) | 评审协调员（Ask First） |
| 成员、角色与写域 | 本文件 §2.1 角色表（唯一名册）；§7.3 生态位仅作 M1 粗分组。`team/roles/manifest.json`（机器投影）、`.chorus/workspace.json`（运行时投影）、`team/module-owners.md`（片区视图）必须同轮同步 | team-architect |
| 角色专属规范 | [`team/roles/`](team/roles/README.md)；运行时团队见 [`team/mission-contract.md`](team/mission-contract.md) | 各角色 owner / team-architect |
| 派发记录 | [`team/dispatch-log.jsonl`](team/dispatch-log.jsonl)（append-only） | team-architect（追加） |
| 任务板 | 共享任务系统（后续由 Chorus harness 提供） | 各 owner |
| 计划 / 决策 / 开放问题 | [`todo/`](todo/README.md)（`plan.md`、`decisions.md`、`requests.md`） | todo-curator |
| 用户原话 | [`todo/requests.md`](todo/requests.md)（只追加） | todo-curator |
| 索引 | `arch/index.yaml`（待接入 AOCI，`--write` 生成） | team-architect（合并后统一跑） |
| 架构图 | [`arch/`](arch/README.md) | team-architect |
| 版本号 | [`src/version.ts`](src/version.ts)（`package.json` 由脚本同步） | 人（`pnpm version:check` 校验） |
| 生成产物 | `dist/**`（gitignore） | 构建脚本，**不手改** |

---

## 2. 团队分层模型（v0 草稿，用户原话为准）

```
架构团队（按架构图分层负责）
  架构组织者        衡量各架构负责人文件量 / 上下文收益（非严格要求，可裁量）
  架构负责人（每层） 保证自己层次的内容与 Covenant 看板架构内容一致
        ⇅ 交织层（最底层板块）
混合角色          最小粒度架构人员兼职该内容开发；隶属【开发团队】——避免消息传递损失
开发团队          混合角色 + 其他开发成员
研讨小组          可能多个，专题性质
辅助人员          支撑角色
```

> 当前为 **chorus-dev 12 人开发团队**（status=active，见头部与 §2.1）；成员必须在 spawn 时声明 mode/task/write_scopes。

> **术语**：本节描述的是**开发团队**（造 Chorus）的分层；Chorus 运行时里的**任务团队**不适用本表，见 [`docs/conventions/lexicon.md`](docs/conventions/lexicon.md)。

### 2.1 现行角色与写域（唯一名册，2026-12-20）

写域按路径前缀唯一归属；表内 `carve-out` 路径归其专用 owner，父目录 owner 不得写。未列入的临时产物写 `artifacts/`（按任务卡借用，不是正式写域）。`docs/fast-leader/` 仍是未启用提案骨架，无 active 写者，启用前不得作为事实源。

| 角色 | 职责 | 写域（唯一口径） | 生态位 |
|---|---|---|---|
| **lead** | 仅人-agent 沟通、统筹转达用户裁决；不派发、门禁、收口、架构审批 | 无写域（仅沟通；不写仓库文件） | `lead` |
| **team-architect** | 架构 leader + 执行 owner：组织/契约架构、架构审批、派发、门禁、收口、审计、规范通知；维护 roster 与模块 owner | `team/`、`docs/conventions/`、`docs/architecture/team/`、`docs/architecture/concepts/`、`docs/architecture/README.md`、`arch/`、`.chorus/workspace.json`、`.chorus/metrics.yaml`、`docs/migration/`、`docs/experiments/`、`benchmarks/` | `architect` |
| **product-architect** | 产品/业务语义、Intent Contract、非品牌 ADR、Agent 运行时语义与 Skill 注册表 | `src/contracts/`、`docs/design/`（carve-out：不含 `docs/design/brand/`）、`docs/architecture/intent/`、`docs/architecture/agent/`、`docs/architecture/skills/` | `architect` |
| **dev-implementer** | 产品实现、模块边界与 README、文件粒度 | `src/`、`tests/`（carve-out：不含 `src/contracts/`、`src/document/`、`tests/unit/document/`） | `core-dev` |
| **dev-reviewer** | 独立评审、盲评协调、verdict | `.chorus/reviews/` | `reviewer` |
| **docs-curator** | 文档辅助：工作笔记规范化、操作指南、docs 总索引与文档归档 | `docs/working/`、`docs/guides/`、`docs/README.md`、`docs/prompts/`、`docs/sessions/` | `support` |
| **todo-curator** | 需求/待办规划、决策索引、用户原话时间戳档案 | `todo/`、`docs/chronicle/` | `requirements` |
| **design-lead** | 品牌/Art Director：前端设计体系、视觉规范与设计评审 | `docs/design/brand/` | `architect` |
| **visual-designer** | 视觉/图标资产与交付 | `artifacts/brand/` | `support` |
| **slow-leader** | 低频副手：运行态 overview、架构/需求分析、场景分类与评测 | `docs/architecture/overview.md`、`docs/architecture/multi-workspace.md`、`docs/architecture/src-module-layout-audit.md`、`docs/slow-leader/`、`docs/requirements/` | `architect` |
| **markdown-porter** | Markdown 内核移植与 Memoria 阅读迁移方案 | `src/document/`、`tests/unit/document/`、`docs/architecture/memoria-markdown/` | `core-dev` |
| **open-source-researcher** | 开源调研、外部参考与来源地图 | `research/`、`docs/research/`、`docs/refs/`、`docs/reference/` | `support` |

**退役/一次性角色（不在 12 人名册）**：`frontend-tester`（merged-into `dev-reviewer`，D-118）、`header-art-designer`（merged-into `design-lead`，D-269 一次性招募）、`agent-framework-mentor`（merged-into `product-architect`，成果在 `docs/research/agent-framework/`）。机器标记见 `team/roles/manifest.json#retiredRoles`。

**铁律**：

1. **混合角色隶属开发团队**（不是架构团队编制），避免架构与开发之间消息传递损失；
2. 架构负责人的一致性基准 = **Covenant 看板**（待接入；接入前以 `docs/reference/architecture.md` 为临时基准，并在决策索引登记）；
3. 分层不是严格要求：架构组织者按上下文收益裁量，单人可兼任多层；
4. 写域隔离不变：两个 Agent 操作同一文件不得并行写。

---

## 3. 派发记录契约

[`team/dispatch-log.jsonl`](team/dispatch-log.jsonl) 每行一条 JSON（append-only），必填字段：`ts` / `actor` / `phase` / `target` / `desc`；`phase` 取值 `spawn` / `message` / `retire` / `done` / `owner-spawn` / `owner-verdict` / `peer-mute` 等（`lead-spawn` / `lead-verdict` 只见于历史日志）；spawn 行必带 `task` + `mode`；done 行必带 `evidence` + `verdict`。

**兜底规则**：宿主插件写入的行可能不捕获 `mode` / `task` / `evidence` / `verdict`，执行 owner（team-architect）必须追加 `owner-spawn` / `owner-verdict` 行。`lead-spawn` / `lead-verdict` 仅作为历史 phase 值保留在既有日志，不再表示现行职责。

**当前状态**：Chorus harness 尚未实现审计命令；在实现前，执行 owner（team-architect）手工追加并在 `team/dispatch-log.jsonl` 留下全部派发与裁决记录。宿主限制下由 Lead 代写时必须标注为过渡。

---

## 4. 验收阶梯（执行 owner 亲跑）

| 级 | 动作 | 何时必跑 | 状态记录位置 |
|---|---|---|---|
| 验收 L0 | 静态检查：`pnpm typecheck` | 任何代码改动 | 当轮报告 / 证据，不在本文件记状态 |
| 验收 L1 | 单测：`pnpm test` | 任何代码改动 | 当轮报告 / 证据，不在本文件记状态 |
| 验收 L2 | 黄金 / 基准：`golden` / `benchmark` | 改了输出格式、指标口径或性能 | 实验与证据目录 |
| 验收 L3 | 索引：`verify`（索引 / ADR / 模块 README / 测试） | 提交前；**先 `index --write`** | AOCI / 索引事实源 |
| 验收 L4 | 构建：`pnpm build` | 改了构建链 | 当轮报告 / 证据 |
| 验收 L5 | 真实 DSH 会话剧本：逐步断言 + 截图/日志 | 任何交互/团队行为改动 | 真实会话证据目录；**mock ≠ 真实会话** |
| 验收 L6 | 用户点检 | 交互/视觉/团队行为改动，**Agent 不得替代** | 用户确认只写 `evidence/` 与 `todo/plan.md`，不在本文件记状态；已确认项不重复索要 |

**铁律**：① 索引先于 verify；② 自报全绿必须贴输出；③ mock/单测 ≠ 真实会话；④ 基线数字随新增更新，不得只写「全绿」。

---

## 5. 漂移审计（机器兜底，待实现）

`chorus audit`（规划中）全量检查 + `--json` 机器可读 + `selftest` 注入假违规证明有判别力。基线机制：字段契约自 `cutoff_ts` 起生效；基线后违规 FAIL，存量只有 WARN（如实呈现，不追溯不回填）。

> 「对应」列指 §0.5 的 L1–L13 派发不变量，不是 §4 的验收级。
> 实现状态不在本文件维护；查 `src/audit/README.md`、`scripts/audit-drift.mjs --selftest` 与当轮证据。

| 编号 | 检查 | 对应 | 规则入口 |
|---|---|---|---|
| A1 | spawn 带 `mode` | L9 | 漂移审计 A1 |
| A2 | spawn 带 `task` | L1 | 漂移审计 A2 |
| A3 | done 带 `evidence` + `verdict` | L3 | 漂移审计 A3 |
| A4 | tag 指向存在的 commit 且与远端一致 | L5 | 漂移审计 A4（无远端时明确 skipped，不写成通过） |
| A5 | 计划文件不落后于最后 spawn | L7 | 漂移审计 A5 |
| A6 | 触及源码/契约的提交含 `Decision:` | L10 | 漂移审计 A6 |
| A7 | 成员表 owner 都在派发日志出现（幽灵 owner） | L3 | 漂移审计 A7 |
| A8 | `src/version.ts` 与 `package.json` 版本一致 | L4 | `pnpm version:check` |

---

## 6. 记忆机制（知识不靠口头交接）

| 载体 | 内容 | 写入者 |
|---|---|---|
| [`team/memory/<member>.md`](team/memory/README.md) | 有界记忆卡：确认的事实（带证据）/ 失败路径 / 留下的坑 / 推翻的假设 | 任务完成/退役时追加 |
| [`team/dispatch-log.jsonl`](team/dispatch-log.jsonl) | 派发与收口流水 | team-architect |
| [`todo/decisions.md`](todo/decisions.md) | 决策索引（含被推翻记录） | 需求解读角色 |
| **文件夹 README（索引锚点）** | 职责 / 边界 / 依赖 / 设计取舍 / 约束——替代文件级索引 | 文件夹负责人（架构负责人或混合角色） |
| FRAS 索引 | **模块（文件夹）级** f/r/a/s + 源哈希（AOCI，待接入） | Indexer / team-architect |

**铁律**：记忆卡不是客观事实，注入时带「先验证再采信」；跨会话交接读「索引 + 文件夹 README + 决策」，不读聊天记录。

---

## 7. 涌现层追加段（L1，chorus-meta-spec）

> 默认状态：M2 采集默认开，其余机制默认关（M6 关闭时行为 = hub）。启用必须走实验日志预注册 + 指标基线。
> 配置键约定：状态一律 `mechanisms.<id>.state`（`off|measure|shadow|active|frozen`），kill switch = 置 `off`；M5 另有 `apply_mode`，M6 另有 `preset`/`per_class`。
> 指标唯一定义在 [`.chorus/metrics.yaml`](.chorus/metrics.yaml)；本段只写规则与引用点。

### 7.1 分层与状态

- **L0 可靠性**：沿用 §0–§6，不改写。
- **L1 涌现**：六个机制，每个都有状态机与 kill switch。
- **L2 本项目参数**：生态位、任务类、阈值、权重写在本段与 `.chorus/metrics.yaml`。

机制状态机：`off → measure → shadow → active →（frozen）`。**没有基线不得进 `active`**；先测量后放权；默认关闭、逐项启用。

### 7.2 机制状态与开关

| 机制 | 状态 | 负责人 | kill switch |
|---|---|---|---|
| M1 自组织认领 | `off` | team-architect | `mechanisms.organisms.state: off` |
| M2 群体适应度 | `measure` | 指标官 | `mechanisms.fitness.state: off`（采集停；`enforce` 另置 false） |
| M3 痕迹 stigmergy | `off` | 痕迹管理员 | `mechanisms.stigmergy.state: off` |
| M4 共识与互评 | `off` | 评审协调员 | `mechanisms.consensus.state: off` |
| M5 策略更新 | `off`（`apply_mode: suggest`） | team-architect | `mechanisms.policy_update.state: off` |
| M6 通信拓扑 | `off`（`preset: hub`） | 拓扑官 | `mechanisms.topology.state: off`（行为回落 hub） |

### 7.3 生态位与自组织（M1，默认 off）

生态位 = 角色 × 领域 × 写域的 L1 粗分组（M1 默认 off）；**实际可写路径以 §2.1 角色表为准**，两者冲突时 §2.1 优先：

| 生态位 | 角色 | 领域 | 写域前缀（粗分组） | 在飞上限 |
|---|---|---|---|---|
| `lead` | lead | `coordination` | 无写域（仅人-agent 沟通） | 0 |
| `requirements` | todo-curator | `requirements` | `todo/`、`docs/chronicle/` | 2 |
| `architect` | team-architect / product-architect / slow-leader / design-lead | `architecture` | 见 §2.1 各自写域（含 carve-out） | 3 |
| `core-dev` | dev-implementer / markdown-porter | `core` | `src/`、`tests/`（carve-out 见 §2.1） | 2 |
| `reviewer` | dev-reviewer | `review` | `.chorus/reviews/` | 2 |
| `support` | docs-curator / visual-designer / open-source-researcher | `ops` | 见 §2.1 各自写域 | 2 |

- 认领唯一路径：读就绪任务 → 域匹配 → 写域不重叠 → CAS `claim`（revision 冲突就重读）→ 记录事件；
- **前提**：任务建时留 `unassigned_reason`（不指派）或先由 owner release，成员才有可认领任务；对已指派任务 `claim` 的 CAS 行为**需实测确认**；
- 跨域必须声明 borrow（为何非你不可 / 对 home 域影响 / 回归计划），完成时写 return_notes；
- 已认领任务超过 `stale_sla_minutes`（30）无事件心跳 ⇒ team-architect 释放并留 warning 痕迹；
- 就绪任务超过 `stale_sla_minutes` 无人认领 ⇒ team-architect 拆分 / 改域 / 指派；
- 局部自治：A0/A1 允许；A2/A3 为 experimental，扩域需 team-architect + 人类确认。

### 7.4 适应度口径（M2，默认只测不奖）

- 指标唯一定义在 `.chorus/metrics.yaml`；新增 / 改口径先改字典并 +1 `metrics_version`；
- 只有 `stable` 指标可做门禁；`experimental` 只能观测；`unsupported` 只能人工抽样；
- 每个指标必须有：定义、公式/采集、数据源、owner、基线、反 gaming；
- 复合分 F 永不入门禁、永不排名个人；
- 事件日志：`.chorus/metrics/events.jsonl`，一行一个 JSON，追加不改写；字段 `{ts, kind, task, owner, class, note}`。

### 7.5 痕迹纪律（M3，默认 off）

- 介质：`.chorus/traces/YYYY-MM.jsonl`（schema 见 `.chorus/traces/trace-entry.schema.json`）；
- 一条一主题、必须署名与给 scope/evidence；无证据的高置信结论无效；
- 追加不改写；纠错用新条目 + `supersedes`；旧条目保留；
- 可见性 `public|team|lead`；`lead` 级需在 `meta.reason` 说明理由；
- 默认 TTL 30 天；`constraint` 不衰减，只能被新 constraint 取代；
- 注入按 score 排序，单任务 ≤ 8 条且 ≤ 4096 字节，并记录被注入条目 id；
- 「检索不到」不得当「不存在」（L0 纪律）。

### 7.6 评审与共识（M4，默认 off）

| 风险 | 最少独立评审 | 盲评 | 额外 |
|---|---|---|---|
| R0 | 0 | 否 | 自查记录 |
| R1 | 1 | 是 | 检查单全项 |
| R2 | 2（不同上下文） | 是 | 争议 team-architect 裁决 + 人类确认 |
| R3 | — | — | 走 L0 单向门 |

- 独立 = 彼此不看结论；同一评审员 / 同一 agent 只计 1 票（DSH 无法验证模型多样性，不把「不同模型」当硬门槛；跨组 + 去署名 + 独立书写是主要隔离手段）；
- 评审 payload 去除作者身份；verdict 先写后揭；
- 检查单与 verdict 格式见 `docs/conventions/review-protocol.md`；
- 禁止自评、同一对成员互评 ≥3 次、评审前私下对齐；
- verdict：`approve / request-changes / block`；分歧升级：作者回应 → 换人复审 → team-architect 裁决 → R2+ 人类确认；
- **M4 只替代 team-architect 初验**；不替代验收阶梯（**验收 L0–L6**，尤其 L6 人验）与 R1 门禁亲跑。评审通过 ≠ 验收通过。

### 7.7 通信拓扑（M6，默认 off / 行为 = hub）

- 默认全部协调经 team-architect，跨组消息必须经 team-architect；
- 组内 peer 直连仅在实验任务类上启用，且须留痕；
- 消息预算：R1 ≤ 6 条/任务；同一决定转述 ≤ 1 次；
- 升级路径：owner → 领域 owner → team-architect → 人类；R2+ 才允许直接升级人类。

### 7.8 策略更新（M5，默认 off）

- 策略槽表：`dispatch.owner / dispatch.topology / review.level / memory.cards / prompt.template / route.escalation`；
- 任何影响「谁做 / 怎么做 / 谁验收」的规则必须进策略表；口头规则视为漂移；
- 一次一个变量、预注册、固定窗口；样本不足保持现状；每窗口最多 1 次变更；
- 变更 = 改文件 + git commit（message 带 `experiment: EXP-xxx`）；回滚 = revert。

### 7.9 回滚与 kill switch

1. 优先改配置值回 `off`（kill switch 一律 `mechanisms.<id>.state: off`，改完确认生效），不改代码、不删数据；
2. 污染（错误痕迹 / 错误评审被采纳）⇒ `frozen` + 逐条 supersede，不批量删除；
3. 回滚后写复盘：触发条件、影响、根因、是否重试；
4. 全局熔断：全部机制 `off`，回到 L0 责任模型。

### 7.10 审计与复盘节奏

- 每窗口（建议 10 个任务）核对：指标切片、机制状态、未答问题、漂移（实际做法 vs 本契约）；
- 每阶段做一次 30 分钟治理检查，结论写进实验日志；
- 审计抽样：评审 10% 人工复审、痕迹 20 条判重、策略漂移逐条核对；
- 报告用语：未证明写「未证明」，未启用写「未启用」，不得把提案写成现状。

### 7.11 不伪造涌现（发布门槛）

声称「引入 / 启用了某涌现机制」之前，逐条回答：

1. 新增了哪个**决策**（不是哪个会议 / 角色名）？由谁做、以前由谁做？
2. 用哪个 `stable` 指标、什么基线、多久窗口证明更好？
3. 变差会怎样？kill switch 是改哪个值？
4. 新失效模式是什么，反作弊条款在哪？
5. 若答不出，是否已标 `experimental` 或 `rejected`？

任一答不出 ⇒ 只能标 `experimental`，不得写成「已具备」。

---

## 8. 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-16 | v0 | 初始化：L0 团队契约 + L1 涌现层追加段（M2=measure，其余 off，基线留空） | Lead |
| 2026-11-27 | v0.1 | 新增不变量 L13：禁止补丁式设计，语义/结构/schema 变更一律革命式替换；同步 L1–L13 引用 | Lead |
| 2026-12-01 | v0.2 | Lead 只做人-agent 沟通；team-architect 成为架构 leader + 执行 owner，负责派发、门禁、收口、审计、规范通知；宿主受限代 spawn 标为过渡；生态位 lead 写域归零、architect 接管执行写域与在飞上限 | 用户授权，Lead 执行替换 |
| 2026-12-20 | v0.3 | 统一 chorus-dev 12 人角色与写域为 §2.1 唯一名册；补齐 docs/guides、docs/research、docs/refs、docs/architecture 子目录、docs/requirements、src/contracts、src/document 归属与 carve-out；登记 3 个退役/一次性角色 merged-into；manifest/workspace/module-owners 作为同步投影 | team-architect（用户授权自维护） |
