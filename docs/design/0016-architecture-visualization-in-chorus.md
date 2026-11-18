# 0016：Chorus 团队架构可视化（Covenant 魔改边界与数据管道）

> **状态**：提议（proposed，2026-11-19），待用户/Lead 裁决 §11 的 Q1–Q7 后进入 P0。
> **用途**：让 **Chorus 内部的团队/角色/写域/任务归属/协作关系**可视化，而不只是产品 C4 架构图；评估基于 Covenant 的“魔改”边界，设计 `.chorus/workspace.json` + 任务板 + dispatch-log → `arch/generated/team.cvn.yaml` → 渲染 → Chorus 内嵌查看的只读数据管道。
> **目标读者**：用户、Lead、daemon/renderer owner、架构负责人、Covenant 维护者（未来 aoci-owner / arch owner）。
> **关联**：[`../../tool/covenant/UPSTREAM.md`](../../tool/covenant/UPSTREAM.md)（vendored kit）、[`../../arch/README.md`](../../arch/README.md)、[`0008-covenant-development-loop.md`](0008-covenant-development-loop.md)、[`0010-mvp-shell-and-resident-workspace.md`](0010-mvp-shell-and-resident-workspace.md)、[`0012-self-iteration-and-daemon-lifetime.md`](0012-self-iteration-and-daemon-lifetime.md)、[`../../docs/conventions/lexicon.md`](../conventions/lexicon.md)、[`../../todo/plan.md`](../../todo/plan.md) D39–D42、[`../../todo/requests.md`](../../todo/requests.md) 2026-11-19。

## 1. 背景与原话

用户原话（2026-11-19）：

> 写入todo:   chorus里面的团队需要架构可视化 可以基于covenant魔改；   AOCI可以给chorus配

现状：

- `arch/chorus.cvn.yaml`（C4 容器）与 `arch/development-flow.cvn.yaml`（指令派发流程）已建，`check` 0 error，看板 `tool/covenant/viewer/chorus.html` 可打开——但它们是**产品/流程**视图；
- 组织信息散落在 `.chorus/workspace.json`（developmentTeam/taskTeams）、`.chorus/tasks/board.jsonl`（任务 owner/写域/状态）、`team/dispatch-log.jsonl`（派发/收口）、`.chorus/reviews/`（评审关系）、`team/module-owners.md`（片区 owner）；
- 现有 Team 屏是**表格/卡片**视图，看不到“谁和谁协作、任务归属到哪个角色/域、哪些角色是计划中”；
- Covenant 当前是 `tool/covenant/` **原样 vendored kit 0.4.0（MIT）**，规则是“不修改上游源码，升级整体替换”；用户已授权**魔改**，但需要明确边界，避免污染上游、无法升级。

目标：新增一类**只读、可复查、可刷新**的组织投影图，让 Lead/用户/Agent 都能看到团队结构与任务归属；产品 C4 仍由现有文档承担。

## 2. 可视化对象（先定义“画什么”）

| 对象 | 数据来源 | 展示方式（P0） | 不画什么 |
|---|---|---|---|
| 开发团队 / 任务团队 | `.chorus/workspace.json` `developmentTeam` / `taskTeams` | 团队框（frame/container）+ 成员节点 | 不把“计划团队”画成已存在（`impl_status: planned`） |
| 角色 / domain / 状态 | 同上 `role/domain/status` | 成员节点 `person` + 角色分组 frame + tags | 不推断未声明的角色 |
| 写域 | AGENTS/team 文档 + 任务卡 `writeScopes` | 成员 `props.write_scopes` + summary；P1 自定义 `write-scope` kind | 不把图当权限执行（写域仍是任务板/AGENTS） |
| 任务归属 | 任务板 `ownerId/status/writeScopes` | 成员负载（open/completed 计数）+ 任务归属视图 | 不逐条画任务（会爆炸）；引用 board 路径 |
| 协作关系 | `dispatch-log`（spawn/message/done/lead-verdict）+ 评审（author→reviewer） | 聚合边（`depends-on`/`calls` + `x-edge` 标注“派发/评审/协作”） | 不画消息正文/频率细节（隐私/噪声） |
| 模块 owner | `team/module-owners.md`（D36） | P1 可选 overlay | 不与写域混为一谈 |
| 产品架构 / 流程 | `arch/chorus.cvn.yaml`、`development-flow.cvn.yaml` | 独立看板，bundle 并列 | 不塞进组织图 |

**边界**：这是**结构视图**，不是运行时状态机、任务板、指标看板；数据为生成时快照，必须显示 `generatedAt` 与陈旧提示。

## 3. 与现有 Covenant 看板 / Team 屏的关系

| 视图 | 回答的问题 | 载体 | 状态 |
|---|---|---|---|
| 产品 C4 | Chorus 由哪些容器/数据/外部依赖组成 | `arch/chorus.cvn.yaml` → `chorus.html` | 已有 |
| 指令流程 | 一条 Command 如何被派发/执行/失败 | `arch/development-flow.cvn.yaml` | 已有 |
| **团队组织/任务归属** | 谁在团队里、角色/写域、任务归谁、谁与谁协作 | 新增 `arch/generated/team.cvn.yaml` → `team.html` | 本提案 |
| Team 屏（表格） | 当前成员/角色/任务的事实数据 | renderer `views.js`（现有） | 已有；P1 加“架构图”入口 |

**关系**：表格是事实数据（可点、可筛选）；图是结构投影（看形状、看异常）。两者不互相替代；图中的节点可 `links` 回链到 `.chorus/workspace.json` / `team/module-owners.md` / board，但不嵌入运行时写操作。

## 4. Covenant 魔改边界（关键）

### 4.1 当前事实（2026-11-19）

- `tool/covenant/` = 上游 kit `0.4.0`，MIT，`bin/covenant.mjs` 单文件 CLI，含 `check / build / bundle / serve / patch-check / index / ...`；
- CLI 的**剖面注册表是内置的**（`REGISTRY`，含 `c4-container@1`、`mixed@1`、`graph@1` 等）；**没有外部剖面加载入口**；“未注册的剖面”直接报错；
- 现有内置剖面词表里**没有** `team / role / write-scope` 等组织语义 kind；`mixed@1` 允许全部内置 kind/关系，但关系语义仍是 `calls/depends-on/...`；
- `arch/README.md` 现规则：“不 fork / 修改 Covenant 源码；工具作为 `tool/covenant/` 原样副本使用”。

### 4.2 三层魔改策略（由轻到重）

| 层 | 做法 | 改哪里 | 成本/风险 | 何时用 |
|---|---|---|---|---|
| **L0 适配层（默认，先做）** | 不改 kit：生成标准 `.cvn.yaml`，用内置 `mixed@1`/`c4-container@1` 映射组织语义；主题、布局、数据管道全在 Chorus 侧 | `scripts/`、`arch/generated/`、`src/daemon`（静态路由）、renderer | 零 fork；语义有损（用 props/tags/边 label 承载） | P0/P1 |
| **L1 扩展层（按需）** | 在 `tool/covenant-chorus/` 放**最小 patch + 构建脚本**：把 vendored kit 复制到该目录，仅注册 Chorus 剖面（如 `team-org@1`）与品牌主题；`tool/covenant/` 保持不动 | 新增 `tool/covenant-chorus/`（patch、profiles、build 脚本） | 可重复构建；需每次上游升级重放 patch；MIT 合规 | 若 L0 语义不够（P1 评估） |
| **L2 Fork（最后手段）** | 完整 fork 到 `tool/covenant-chorus/`，改内核/渲染 | 同 L1 目录，允许改更多 | 升级成本高、易漂移；必须记录 upstream commit、LICENSE/NOTICE、golden 回归 | L1 仍不满足且用户/Lead 批准 |

**铁律**：

1. **不直接修改 `tool/covenant/`**（vendored 上游副本）；所有 Chorus 差异放 `tool/covenant-chorus/`（L1/L2）或 Chorus 自有目录（L0）；
2. **不改校验语义**（L0–L4 的 parse/schema/kernel/profile 规则）来“让图通过”；契约可信度优先于图好看；
3. 魔改只允许三类扩展点：**剖面注册（新 kind/关系词表）、视觉主题、数据/CLI 接入**；不得把任务板/指标/机制状态塞进 Covenant 内核；
4. **MIT 合规**：保留上游 `LICENSE`、记录来源 `UPSTREAM.md`（版本/commit/日期/改动清单）；对外分发时附 NOTICE；
5. **升级策略**：上游新 kit → 整包替换 `tool/covenant/` → 在 `tool/covenant-chorus/` 重放 patch → 跑回归（`check` 0 error + `chorus.html`/`team.html` 黄金快照 diff）→ 更新 `UPSTREAM.md`；
6. 规则变更需 Lead 更新 `arch/README.md` §1 与决策索引（现“不 fork”规则被本提案有条件修订，见 §11 Q2）。

### 4.3 P0 语义映射（L0，不 fork）

`mixed@1` 下用现有 kind 表达组织语义，并**显式记录语义损失**：

| 组织语义 | P0 映射 | 说明 |
|---|---|---|
| 团队 | `container`（`x-team-id/kind/status` props） | 团队框；`impl_status` 标 active/migrating/planned |
| 角色 | `frame`（分组框） | 用 frame 表达角色分组，不伪造 kind |
| 成员 | `person`（`x-member-id/domain/status` props + tags） | 写域放 `props.write_scopes` + summary |
| 写域 | 成员 props/tags（P0）；L1 自定义 `write-scope` kind | P0 不单独画写域节点，避免语义混淆 |
| 任务归属 | 成员 props（open/completed 计数）+ 归属视图 | 不逐任务画；引用 board 路径 |
| 派发/评审/协作 | `depends-on`/`calls` + `props.x-edge` + summary | 边 label 写明语义；不画消息正文 |
| 计划中的角色/团队 | `impl_status: planned` / `partial` | 图例必须区分“已实现/计划中/未接入” |

> 语义损失清单写入 `arch/generated/README.md`；若评审认为损失不可接受，转 L1 自定义剖面（Q2）。

## 5. 数据管道

```text
.chorus/workspace.json ─┐
.chorus/tasks/board.jsonl ─┤
team/dispatch-log.jsonl ───┼─> scripts/gen-team-cvn.mjs ─> arch/generated/team.cvn.yaml
team/module-owners.md ─────┤        （确定性、只读、脱敏）          │
.chorus/reviews/*.md ──────┘                                       ▼
                                        Push-Location tool/covenant; node bin/covenant.mjs check ../../arch/generated
                                                                   ▼
                                        build ─> artifacts/covenant/team.html（gitignored；CLI 以 kit 为 cwd）
                                                                   ▼
                                        daemon 静态路由 + Team 屏 iframe（P1）
```

### 5.1 生成器契约

- 位置：`scripts/gen-team-cvn.mjs`（≤300 行，无新依赖）；
- 输入：`--workspace <path>`、`--board <path>`、`--dispatch <path>`；默认取仓库路径；
- 输出：`arch/generated/team.cvn.yaml`（确定性排序：团队→角色→成员→边）；`--check` 只比较生成结果与磁盘、不写；
- `meta` 写入：`generatedFrom`（各源路径 + sha256）、`generatedAt`（ISO 时间）、`generator: scripts/gen-team-cvn.mjs`、`non_goals`；
- 脱敏：只读结构化字段（id/name/role/domain/status/counts），**不写 dispatch 消息正文、不写模型输出、不写绝对路径**；写域用 workspace 相对路径；
- 规模控制：成员 ≤ 20、边只保留聚合关系（同一对 actor→target 合并 + count），任务只保留计数与样例 id（可选）；
- 幂等：同一输入两次生成字节一致（时间戳可用 `SOURCE_DATE_EPOCH` 或 `--fixed-time` 覆盖，便于回归）；
- `check` 门禁：生成后按 §5.3 的 cwd 约定跑 `check ../../arch/generated`，必须 0 error；warning 记录在案。

### 5.2 刷新与陈旧

| 阶段 | 刷新方式 | 陈旧提示 |
|---|---|---|
| P0 | 手工 `pnpm arch:team`（新增 script） | 图内 `meta.generatedAt` + 页面角标 |
| P1 | daemon 启动时/管理端触发；Team 屏“架构图”按钮刷新 | 与源 sha256 对比，显示“数据截至 …” |
| P2 | 事件驱动（roster/board 变化后 debounce） | `--check` 进 CI/`pnpm check`（仅组织/roster，任务计数不阻塞） |

### 5.3 渲染与内嵌

- P0：按下方命令构建 `team.html`，先在本机浏览器打开验证语义与布局；
- 命令约定：CLI 需以 kit 为 cwd 才能找到 `schema/`（见 `arch/README.md`），因此由 `pnpm arch:team` 包装为 `Push-Location tool/covenant; node bin/covenant.mjs check ../../arch/generated; node bin/covenant.mjs build ../../arch/generated -o ../../artifacts/covenant/team.html; Pop-Location`；
- P1：daemon 增加只读静态路由（如 `/covenant/*`，仅 `artifacts/covenant/`）；Team 屏加“架构图”tab，`<iframe src="/covenant/team.html">`；CSP `frame-src 'self'`；**不启用 `serve --edit`**；
- P2：bundle（kit cwd 下 `covenant bundle ../../arch -o ../../artifacts/covenant/site`）并列产品 C4 / 指令流程 / 团队三张图，Team 屏或新屏内切换；
- 只读优先：**不做**图上编辑/批注写回（Covenant 编辑服务是 human-only，另立任务）；批注展示只读。

## 6. `arch/generated/team.cvn.yaml` 最小骨架

```yaml
covenant: "0.1"
id: chorus/generated/team
profile: mixed@1
meta:
  title: Chorus 开发团队组织投影（生成物）
  purpose: 展示团队/角色/写域/任务归属/协作结构；数据为生成快照。
  non_goals: [权限执行, 运行时状态机, 任务明细]
  status: review
  rev: 1
  updated: 2026-11-19T00:00:00+08:00
  owners: [ai:lead]
  x-generated:
    by: scripts/gen-team-cvn.mjs
    generatedAt: 2026-11-19T00:00:00+08:00
    sources:
      - { path: .chorus/workspace.json, sha256: "<sha>" }
      - { path: .chorus/tasks/board.jsonl, sha256: "<sha>" }
      - { path: team/dispatch-log.jsonl, sha256: "<sha>" }
elements:
  - { id: f.team.dev, kind: frame, name: 开发团队（DSH 过渡）, props: { x-team-id: dsh-transition } }
  - { id: e.member.lead, kind: person, name: Lead, summary: "coordination / active", tags: [lead], props: { x-member-id: lead, x-domain: coordination, write_scopes: ["team/", "todo/", "docs/"] } }
  - { id: e.member.dev-implementer, kind: person, name: dev-implementer, summary: "core / active", tags: [core], props: { x-member-id: dev-implementer, x-domain: core, write_scopes: ["src/", "tests/"] } }
relations:
  - { id: r.lead-impl, kind: depends-on, from: e.member.lead, to: e.member.dev-implementer, summary: "派发/验收（聚合 12 次）", props: { x-edge: dispatch } }
views:
  - id: v.org
    title: 团队组织
    include: { elements: [f.*, e.*], relations: [r.*] }
    layout: { engine: elk, direction: RIGHT }
```

> 实际生成时按数据全量填充；上面的 id 只示范命名规则（`f.role.*`/`e.member.*`/`r.<from>-<to>`）。

## 7. MVP 分阶段

| 阶段 | 内容 | 依赖 | 验收 |
|---|---|---|---|
| **P0** | 生成器 + `arch/generated/team.cvn.yaml` + `arch/generated/README.md`（五段/映射/语义损失）+ `pnpm arch:team` + `check` 0 error + 手工渲染 `team.html` | 本提案确认；写域登记 | 图可打开；节点覆盖全部开发团队成员与 role/domain；`check` 0 error；两次生成字节一致；无敏感信息 |
| **P1** | daemon 只读静态路由 + Team 屏“架构图”tab（iframe）+ 刷新/陈旧提示 + bundle（团队/流程/产品三图）+ L1 评估结论（是否需要 `team-org@1`） | P0；D40 | Chorus 窗口内可看图；刷新后数据与 workspace/board 一致；陈旧提示可见 |
| **P2** | 事件驱动刷新 + `--check` 漂移检查（仅组织类数据）+ 图内节点回链（任务/文档，只读跳转）+ 快照归档供评审引用 | P1；S3 运行时事件 | 组织变化后图自动更新/提示；评审报告可引用快照；漂移检查可复算 |

## 8. 风险与缓解

| 风险 | 表现 | 缓解 |
|---|---|---|
| 数据过期 | 图与 Team 屏/任务板不一致 | `generatedAt` + 源 sha256 + 陈旧提示；P2 漂移检查 |
| 角色/写域错误 | 图把“计划角色”画成已存在，或写域过期 | `impl_status` + 图例；写域以 AGENTS/任务板为准；reviewer 抽查 |
| 可视化夸大 | 边/节点密度制造“协作很好”的印象 | 聚合边标注 count；不画消息正文；报告用语区分“结构”与“效果” |
| 图爆炸 | 逐任务/逐消息导致不可读 | 只画聚合；任务计数替代任务节点；视图分层 |
| iframe 安全 | 内嵌页可执行/外链/编辑 | 只读本地静态 + CSP `frame-src 'self'` + 不启用编辑服务 |
| 魔改漂移 | 改了 vendored kit 无法升级 | L0 优先；L1 最小 patch + 重放流程；L2 需决策 + golden 回归 |
| 语义损失 | `mixed@1` 用 `depends-on` 表达“派发/评审”不精确 | P0 文档化映射；L1 自定义剖面；评审不可接受则升级 |
| 图被当权限 | 有人按图执行写域 | 图只读；写域执行仍在任务板/AGENTS；页面加“非权限来源”提示 |

## 9. 明确不做

- 不做图上的编辑/批注写回（Covenant `serve --edit` 是 human-only，另立任务）；
- 不用图替代任务板/Team 屏/指标/机制状态；不把 Chorus 业务写进 Covenant 内核；
- 不直接修改 `tool/covenant/`；不在 P0/P1 引入前端框架/新服务；
- 不画未声明的角色/写域；不把计划团队画成 active；
- 不记录 dispatch 消息正文、模型输出、密钥或绝对本机路径。

## 10. 待用户/Lead 裁决

| # | 问题 | 本提案建议 |
|---|---|---|
| Q1 | 可视化入口：Team 屏 tab（iframe）还是新屏？ | 先 Team 屏 tab，P2 再评估独立屏 |
| Q2 | Covenant 魔改层级：L0 映射优先，是否预先批准 L1 扩展层？ | P0 用 L0；P1 按语义损失评估再批 L1；L2 单独决策 |
| Q3 | 生成物是否入库：`arch/generated/team.cvn.yaml` tracked，`team.html` 归 artifacts？ | 是；cvn 可 review，html 为构建产物（gitignored） |
| Q4 | `pnpm check` 是否纳入生成/漂移检查？ | P2 起只检查组织类数据，任务计数不阻塞 |
| Q5 | 图的数据范围：是否包含冻结迁移 roster/模块 owner？ | P0 只 workspace+board+dispatch；roster/module-owner 作 P1 overlay |
| Q6 | 是否允许图内回链到任务/文档（只读跳转）？ | P2；链接只读、不嵌入敏感内容 |
| Q7 | 是否需要在图里展示“计划中”的 research/SE 知识团队？ | 是，用 `impl_status: planned` + 图例 |

## 11. 验收标准（整体）

1. `arch/generated/team.cvn.yaml` 由生成器产出，`check` 0 error，生成幂等，无敏感信息；
2. 图中覆盖开发团队全部成员、角色/domain、写域、任务归属计数、派发/评审聚合边；
3. Chorus 窗口内可只读查看（P1），带 `generatedAt` 与陈旧提示；
4. 产品 C4 / 指令流程 / 团队组织三图可并列打开（bundle），互不替代；
5. 若启用 L1：patch 可重复构建、上游升级可重放、golden 回归通过、MIT/UPSTREAM 记录完整；
6. 无“图被当权限/事实源”的路径，页面/文档明确声明只读与非权限来源。

## 12. 后续任务映射（plan D 编号）

| 计划项 | 内容 | 优先级 | 依赖 |
|---|---|---|---|
| D39 | 数据管道 + 生成器 + `arch/generated/team.cvn.yaml` + check 0 error | P1 | 本提案确认；写域登记（scripts/arch/daemon） |
| D40 | 只读渲染 + Team 屏架构图 tab（daemon 静态路由、iframe、陈旧提示） | P1 | D39 |
| D41 | Covenant 扩展层评估/落地：L0 语义损失清单 → L1 `team-org@1` patch + upstream sync + arch/README 规则修订 | P2 | D39、D40；用户/Lead 批 L1 |
| D42 | bundle 三图 + P2 事件刷新/漂移检查/只读回链 | P2 | D40、D41；S3 运行时事件 |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-19 | 初始化提案：可视化对象、Covenant L0/L1/L2 魔改边界、P0 语义映射、数据管道、内嵌方案、P0–P2、风险与 Q1–Q7（todo-curator，task-45）。 |
