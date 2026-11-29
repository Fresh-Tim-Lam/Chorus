# evidence/ — 正式证据根（持久、可复核、append-only、可 commit）

> **用途**：承载**正式证据**：与实验（EXP）/决策绑定、可独立复核、可长期保留、写入后不再修改、允许随仓库 commit 的结果与判据。首批结构：`evidence/EXP-002/B4/`（EXP-002 B4 的 CDP/保真/L6 正式证据）。
> **目标读者**：Lead、用户、实验负责人、dev-implementer、dev-reviewer、后续审计/复核者。
> **关联**：[`../docs/experiments/exp-002-memoria-preview-protocol.md`](../docs/experiments/exp-002-memoria-preview-protocol.md)（EXP-002 协议 v0.3）、[`../docs/experiments/experiment-log.md`](../docs/experiments/experiment-log.md)（EXP 预注册/结论）、[`../docs/architecture/skills/cdp-real-machine-evaluation.md`](../docs/architecture/skills/cdp-real-machine-evaluation.md)（CDP 证据纪律）、[`../docs/conventions/review-protocol.md`](../docs/conventions/review-protocol.md)（reviewer verdict）、[`../artifacts/README.md`](../artifacts/README.md)（生成/临时产物语义）、[`../AGENTS.md`](../AGENTS.md) §0.5 L2/L5/L11/L12。

## 1. 职责

- 保存**正式证据**：实验/任务的 result JSON、截图、DOM/签名、自证/sabotage、fixture manifest、env、reviewer verdict、最终报告等；供人/agent 独立复核。
- 以 `evidence/<EXP-id>/<phase>/` 为规范路径（phase 如 `B4`；任务证据用 `evidence/<task-id>/<phase>/`）。
- 每个证据目录必须有 README/索引、manifest、owner/日期、绑定 EXP/决策 id，以及“写入后不改”的约束。
- 允许 **commit**：正式证据随仓库版本化，便于审计与回溯；commit 信息必须带 EXP/任务 id。
- 证据文件必须可复核：记录 `mode/credential/env/build`、目标、fixture sha、命令/时间、限制（limitations）。

## 2. 边界（与 artifacts / .chorus / docs 区分）

| 目录 | 语义 | 是否正式证据 | 典型内容 |
|---|---|---|---|
| **`evidence/`** | **持久、可复核、绑定 EXP/决策、append-only、可 commit** | **是** | result JSON、截图、签名/自证/sabotage、manifest/env、reviewer verdict、报告 |
| `artifacts/` | 生成/临时/可重建产物（gitignore） | **否**（只能作工作区） | runner 草稿、临时截图、缓存、一次性日志 |
| `.chorus/` | 运行时数据/事件/队列/状态 | 否（运行事实，非验收证据） | commands、events、任务板、runtime state |
| `docs/` | 规范/设计/决策/实验预注册（权威文本） | 否（规范不是证据） | 协议、决策、overview |

**红线**：
- **不得**把正式证据默认写到 `artifacts/`；`artifacts/` 只放可重建/临时文件，随时可删。
- **不得**把 `.chorus/` 运行数据当正式证据（可引用事件，但验收证据要在 `evidence/` 落 artifact）。
- **不得**用 `docs/` 里的描述代替证据；docs 记录“应该怎样/为什么”，evidence 记录“实际发生了什么”。
- **不得**放密钥、token、个人隐私、未脱敏的用户数据；敏感内容先脱敏（`redacted: true` 并说明）。
- **不得**在本目录放生成中间物/截图草稿/缓存（放 `artifacts/`）。

## 3. 依赖

- 实验/决策协议：`docs/experiments/**`、`docs/decisions`（决策 id）、`docs/conventions/review-protocol.md`。
- 证据生成/复核方法：`docs/architecture/skills/cdp-real-machine-evaluation.md`（CDP6 默认证据根 = `evidence/<exp-id>/<phase>/`）。
- 证据校验：reviewer verdict、Lead 亲跑（L2/L5）、实验停止条件/rollback；需要机器校验时由后续 runtime/tool 读取 manifest/schema。
- 与 `artifacts/` 的边界：`artifacts/` 生成工作区；`evidence/` 只存**最终、可复核、需保留**的产物。

## 4. 设计取舍

1. **独立根而非 artifacts 子目录**：`artifacts/` 在 `.gitignore`（生成/可重建）；正式证据需要可 commit、可审计、不可被清理，故新建 `evidence/`。
2. **append-only**：证据写入后不修改；修正只能新增 `amendments/<timestamp>-<reason>.json`（含 `supersedes`/`reason`），或新增文件并在 README 索引标注；不删除历史证据（除敏感信息合规删除，须记录）。
3. **按 EXP/phase 组织**：`evidence/<EXP-id>/<phase>/`，与实验协议/阶段一一对应；不按日期/作者散放。
4. **manifest + sha**：fixture/环境/结果文件用 sha256 固定，前后比对；避免“同一路径内容被悄悄改”。
5. **reviewer 可复核**：每个正式实验证据目录必须有 `reviewer-verdict.json`（非作者）；reviewer 只看证据与协议，不采信实现者自报。
6. **可 commit 但克制**：只提交需要长期保留的证据；大截图可保留但需说明；不提交可重建缓存/中间文件。
7. **索引优先**：每个 EXP/phase 目录有 README 索引，说明文件、生成命令、owner、绑定协议、复核状态。

## 5. 约束

- 路径：`evidence/<EXP-id>/<phase>/`；EXP id 大写（如 `EXP-002`），phase 大写（如 `B4`）；任务证据 `evidence/<task-id>/<phase>/`。
- 写入后不可修改；修正走 `amendments/`。**不要**覆盖 result JSON/截图/verdict。
- 必须含：`README.md`（索引）、`manifest-before.json`/`manifest-after.json`（适用时）、`env.json`、`reviewer-verdict.json`（实验证据）、`limitations.md`。
- result JSON 必须含：`schema`、`evidenceRoot`、`expId`/`taskId`、`phase`、`mode`、`credential`、`env`、`build/commit`、`target`、`fixtures`、`assertions`、`limitations`、`createdAt`。
- 证据必须绑定协议/决策 id；无绑定不得称为“正式证据”。
- 提交前检查：无 secret/隐私；路径相对仓库根；manifest sha 可复算；reviewer 非作者。
- 本目录只承载证据，不写规范/设计/代码；规范/设计变更走 `docs/`，代码走 `src/`。
- 目录 README 五段（职责/边界/依赖/设计取舍/约束）；新增 EXP/phase 先建 README 再写证据。

## 6. 索引（当前）

| 路径 | 内容 | 绑定 | 状态 |
|---|---|---|---|
| [`README.md`](README.md) | 根语义与规则 | AGENTS/EXP 协议 | 生效（2026-11-22） |
| [`EXP-002/README.md`](EXP-002/README.md) | EXP-002 证据索引 | EXP-002 | planned |
| [`EXP-002/B4/README.md`](EXP-002/B4/README.md) | B4 正式证据结构/文件规范 | EXP-002 B4 | planned（未产出） |
| [`D28-L5/README.md`](D28-L5/README.md) | 真实 DSH 只读会话与 resume 冒烟 | D28-L5 / L5 | 已产出（2026-11-24） |
| [`TEAM-ROLES-001/README.md`](TEAM-ROLES-001/README.md) | 角色规范、派发接入包与 AGENTS 元规范边界 | D-174/D-175/D-176 | 已产出（2026-11-24） |
| [`CHORUS-DEV-MIGRATION-001/README.md`](CHORUS-DEV-MIGRATION-001/README.md) | chorus-dev 搬家第一阶段快照与影子迁移计划 | 用户授权 / D-177 | 进行中（未切 active） |
| [`MEMORY-PARITY-001/README.md`](MEMORY-PARITY-001/README.md) | DSH 过渡团队与 Chorus 同角色记忆一致性抽样对照 | D-179/D-180 | 已产出（2026-11-24） |
| [`EXP-005/README.md`](EXP-005/README.md) | 6 角色记忆一致性矩阵 | EXP-005 | 已产出（2026-11-24） |
| [`EXP-006/README.md`](EXP-006/README.md) | 12 人迁移范围记忆一致性矩阵 | D-182/EXP-006 | 已产出（2026-11-24） |
| [`CHORUS-DEV-ACTIVE-001/README.md`](CHORUS-DEV-ACTIVE-001/README.md) | chorus-dev active 单向门 preflight、回滚与切换结果 | D-183 | 已产出（2026-11-24） |
| [`FRONTEND-RUNTIME-001/README.md`](FRONTEND-RUNTIME-001/README.md) | 前端命令空结果故障、旧 session 迁移与实机验证 | D-188 | 已产出（2026-11-24） |
| [`FRONTEND-RUNTIME-002/README.md`](FRONTEND-RUNTIME-002/README.md) | runtime already closed 与 worker 输出预算修复 | D-189/D-190 | 已产出（2026-11-24） |
| [`FRONTEND-RUNTIME-003/README.md`](FRONTEND-RUNTIME-003/README.md) | 前端 runtime 角色记忆注入与 C-0048 复测 | D-191 | 已产出（2026-11-24） |
| [`TEAM-CONTEXT-001/README.md`](TEAM-CONTEXT-001/README.md) | 12 人团队记忆包接入与 C-0049 复测 | D-192 | 已产出（2026-11-24） |
| [`DSH-CONTEXT-IMPORT-001/README.md`](DSH-CONTEXT-IMPORT-001/README.md) | DSH 上下文原样复制进 Chorus 与 C-0050 复测 | D-193 | 已产出（2026-11-24） |
| [`AGENT-UI-ANNOTATIONS-001/README.md`](AGENT-UI-ANNOTATIONS-001/README.md) | Agent 状态点与 Session 详情新批注实现证据 | D-194/D-195/D-196 | 已产出（2026-11-24） |
| [`AGENT-UI-ANNOTATIONS-001/annotation-ann-mwvj9rxt.md`](AGENT-UI-ANNOTATIONS-001/annotation-ann-mwvj9rxt.md) | 历史列表置顶 + 下拉按钮新批注登记 | D-199 | superseded by D-201 |
| [`AGENT-UI-ANNOTATIONS-001/annotation-ann-mwvj9rxt-l6-rejection.md`](AGENT-UI-ANNOTATIONS-001/annotation-ann-mwvj9rxt-l6-rejection.md) | 用户对 details/summary 实现的 L6 否决与返工 | D-201 | open / assigned T-0005 |
| [`AGENT-UI-ANNOTATIONS-001/t0005-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0005-review-gate.json) | T-0005 四类评审通过、L5/L6 仍待点检 | D-201 | superseded by D-202 |
| [`AGENT-UI-ANNOTATIONS-001/annotation-ann-mwvj9rxt-d202-topbar.md`](AGENT-UI-ANNOTATIONS-001/annotation-ann-mwvj9rxt-d202-topbar.md) | 历史按钮改为圆角矩形固定顶栏 | D-202 | open / assigned T-0006 |
| [`AGENT-UI-ANNOTATIONS-001/t0006-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0006-review-gate.json) | T-0006 三类评审通过、L5/L6 仍待点检 | D-202 | superseded by D-203 |
| [`AGENT-UI-ANNOTATIONS-001/annotation-ann-mwvo1ryu-d203.md`](AGENT-UI-ANNOTATIONS-001/annotation-ann-mwvo1ryu-d203.md) | 历史下拉放到 Agent tabs 下方独立栏 | D-203 | open / assigned T-0007 |
| [`AGENT-UI-ANNOTATIONS-001/t0007-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0007-review-gate.json) | T-0007 三类评审通过、L5/L6 仍待点检 | D-203 | superseded by D-204 |
| [`AGENT-UI-ANNOTATIONS-001/annotation-session-tab-scope-d204.md`](AGENT-UI-ANNOTATIONS-001/annotation-session-tab-scope-d204.md) | 历史栏仅限会话页签 | D-204 | open / assigned T-0008 |
| [`AGENT-UI-ANNOTATIONS-001/ui-pattern-dropdown-vs-inline-disclosure.md`](AGENT-UI-ANNOTATIONS-001/ui-pattern-dropdown-vs-inline-disclosure.md) | 下拉浮层 vs 内联展开的区别 | D-205 | 说明文档 / 待实施 |
| [`AGENT-UI-ANNOTATIONS-001/annotation-command-same-level-as-input-d206.md`](AGENT-UI-ANNOTATIONS-001/annotation-command-same-level-as-input-d206.md) | 命令详情与输入框同层、不再外包 | D-206 | implemented in T-0009 / L5+L6 pending |
| [`AGENT-UI-ANNOTATIONS-001/t0009-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0009-review-gate.json) | T-0009 浮层与同层评审 + N1 复审通过 | D-205/D-206 | superseded by D-207/D-208 |
| [`AGENT-UI-ANNOTATIONS-001/annotation-tab-style-and-opaque-menu-d207-d208.md`](AGENT-UI-ANNOTATIONS-001/annotation-tab-style-and-opaque-menu-d207-d208.md) | 历史栏页签同款样式 + 下拉不透明背景 | D-207/D-208 | open / assigned T-0010 |
| [`AGENT-UI-ANNOTATIONS-001/t0010-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0010-review-gate.json) | T-0010 四类评审通过、L5/L6 待点检 | D-207/D-208 | completed via annotation deletion |
| [`AGENT-UI-ANNOTATIONS-001/annotation-command-inner-content-same-level-d209.md`](AGENT-UI-ANNOTATIONS-001/annotation-command-inner-content-same-level-d209.md) | 命令详情内部内容也需与输入框同层 | D-209 | open / assigned T-0011 |
| [`AGENT-UI-ANNOTATIONS-001/t0011-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0011-review-gate.json) | T-0011 四类评审通过、L5/L6 待点检 | D-209 | reviews complete / L5+L6 pending |
| [`AGENT-UI-ANNOTATIONS-001/user-annotations-2026-11-25-1608.md`](AGENT-UI-ANNOTATIONS-001/user-annotations-2026-11-25-1608.md) | 结果上提、工作流页签、边语义、tools 展示四条新批注 | D-210–D-213 | registered / 待设计 |
| [`AGENT-UI-ANNOTATIONS-001/d215-d218-rulings-applied.md`](AGENT-UI-ANNOTATIONS-001/d215-d218-rulings-applied.md) | 用户对工作流/边/tools 的拍板已落到 ADR | D-215–D-218 | 设计决策已记录 |
| [`AGENT-UI-ANNOTATIONS-001/t0017-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0017-review-gate.json) | T-0017 四类评审通过、L12 折返、L5/L6 待点检 | D-210/D-214 | rejected by D-219 |
| [`AGENT-UI-ANNOTATIONS-001/t0018-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0018-review-gate.json) | T-0018 三类评审通过、display-only 隐藏边、L5/L6 待点检 | D-216 | reviews complete / L5+L6 pending |
| [`AGENT-UI-ANNOTATIONS-001/annotation-page-scroll-natural-reply-d219.md`](AGENT-UI-ANNOTATIONS-001/annotation-page-scroll-natural-reply-d219.md) | 整页签滚动、回复自然铺开，取消结果内滚 | D-219 | open / assigned T-0021 |
| [`AGENT-UI-ANNOTATIONS-001/t0021-whole-pane-scroll.md`](AGENT-UI-ANNOTATIONS-001/t0021-whole-pane-scroll.md) | T-0021 整页签滚动实现证据 | D-219 | implementation delivered / reviews pending |
| [`AGENT-UI-ANNOTATIONS-001/t0021-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0021-review-gate.json) | T-0021 三类评审通过、L5/L6 待点检 | D-219 | reviews complete / L5+L6 pending |
| [`AGENT-UI-ANNOTATIONS-001/annotation-history-hover-detail-d220.md`](AGENT-UI-ANNOTATIONS-001/annotation-history-hover-detail-d220.md) | 历史下拉项 hover 显示详情小窗 | D-220 | open / assigned T-0023 |
| [`AGENT-UI-ANNOTATIONS-001/t0023-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0023-review-gate.json) | T-0023 四类评审通过、JS 折返、L5/L6 待点检 | D-220 | closed / user L6 OK |
| [`AGENT-UI-ANNOTATIONS-001/t0024-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0024-review-gate.json) | T-0024 三类评审通过、G3 澄清、L5/L6 待点检 | D-217/D-218 | reviews complete / L5+L6 pending |
| [`AGENT-UI-ANNOTATIONS-001/t0022-adr0025-d219-sync.md`](AGENT-UI-ANNOTATIONS-001/t0022-adr0025-d219-sync.md) | ADR-0025 同步 D-219 自然铺开 | D-219 | design doc synced |
| [`AGENT-UI-ANNOTATIONS-001/d221-d222-tool-registry-design-note.md`](AGENT-UI-ANNOTATIONS-001/d221-d222-tool-registry-design-note.md) | 独立工具注册表与角色绑定设计 | D-221/D-222 | superseded by D-223..D-227 |
| [`AGENT-UI-ANNOTATIONS-001/tool-registry-rulings-d223-d227.md`](AGENT-UI-ANNOTATIONS-001/tool-registry-rulings-d223-d227.md) | 工具注册表粗细分级、绑定、owner、未解析与风险拍板 | D-223–D-227 | 生效 |
| [`AGENT-UI-ANNOTATIONS-001/d223-d227-tool-registry-revision-note.md`](AGENT-UI-ANNOTATIONS-001/d223-d227-tool-registry-revision-note.md) | ADR-0029 / team/tools.json 按裁决修订 | D-223–D-227 | superseded by D-228..D-232 |
| [`AGENT-UI-ANNOTATIONS-001/tool-registry-rulings-d228-d232.md`](AGENT-UI-ANNOTATIONS-001/tool-registry-rulings-d228-d232.md) | per-agent tools、双栏 UI、绑定时审批、程序化写入、v2 | D-228–D-232 | 生效 |
| [`AGENT-UI-ANNOTATIONS-001/d228-d232-tool-registry-v2-revision-note.md`](AGENT-UI-ANNOTATIONS-001/d228-d232-tool-registry-v2-revision-note.md) | ADR-0029 / tools.json v2 修订留痕 | D-228–D-232 | design revised / reviews complete |
| [`AGENT-UI-ANNOTATIONS-001/t0027-design-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0027-design-review-gate.json) | T-0027 三类评审通过；Q15 阻塞 M1 | D-228–D-232 | superseded by D-233 |
| [`AGENT-UI-ANNOTATIONS-001/d233-d236-tool-registry-third-revision-note.md`](AGENT-UI-ANNOTATIONS-001/d233-d236-tool-registry-third-revision-note.md) | 绑定存储、计数语义、审计保留、程序级浮窗修订 | D-233–D-236 | reviews complete / M1 ready with preconditions |
| [`AGENT-UI-ANNOTATIONS-001/t0028-design-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0028-design-review-gate.json) | T-0028 三类评审通过；M1 前置条件 | D-233–D-236 | design reviews complete / M1 ready |
| [`AGENT-UI-ANNOTATIONS-001/t0029-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0029-review-gate.json) | T-0029 M1 resolver 三类评审通过；数据层验收口径待定 | D-233–D-236 | reviews complete / acceptance pending |
| [`AGENT-UI-ANNOTATIONS-001/t0030-no-compat-authoritative-source-applied.md`](AGENT-UI-ANNOTATIONS-001/t0030-no-compat-authoritative-source-applied.md) | 革命式替换过时权威标记 | D-237 / L13 | completed |
| [`AGENT-UI-ANNOTATIONS-001/t0030-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0030-review-gate.json) | T-0030 配置层评审通过 | D-237 / L13 | completed |
| [`AGENT-UI-ANNOTATIONS-001/t0031-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0031-review-gate.json) | T-0031 M2 双栏 tools UI，N1/N2 修复后评审通过 | D-229/D-230/D-234/D-236/D-237 | reviews complete / L5+L6 pending |
| [`AGENT-UI-ANNOTATIONS-001/t0035-bindings-writer.md`](AGENT-UI-ANNOTATIONS-001/t0035-bindings-writer.md) | 封装写入接口 + D-238 12-agent 真实绑定矩阵 | D-238 | reviews complete / L5+L6 pending |
| [`AGENT-UI-ANNOTATIONS-001/t0035-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0035-review-gate.json) | T-0035 三类评审通过；R1 门禁通过，L5/L6 待点检 | D-238 | reviews complete / L5+L6 pending |
| [`AGENT-UI-ANNOTATIONS-001/t0036-covenant-popover-design-evidence.md`](AGENT-UI-ANNOTATIONS-001/t0036-covenant-popover-design-evidence.md) | D-239 Covenant 风格可拖拽悬浮窗设计证据 | D-239 | design revised / D-240 gate satisfied |
| [`AGENT-UI-ANNOTATIONS-001/t0038-adr0030-d240-preconditions.md`](AGENT-UI-ANNOTATIONS-001/t0038-adr0030-d240-preconditions.md) | ADR-0030 文件结构 / z-index 前置条件 | D-240 | narrow recheck approved |
| [`AGENT-UI-ANNOTATIONS-001/t0038-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0038-review-gate.json) | ADR 前置条件复审通过 | D-237/D-239/D-240 | recheck approved |
| [`AGENT-UI-ANNOTATIONS-001/t0040-covenant-popover-implementation.md`](AGENT-UI-ANNOTATIONS-001/t0040-covenant-popover-implementation.md) | D-239 Covenant 风格可拖拽悬浮窗实现证据 | D-239/D-240 | request-changes fixed / L5+L6 pending |
| [`AGENT-UI-ANNOTATIONS-001/t0040-request-changes-d239.md`](AGENT-UI-ANNOTATIONS-001/t0040-request-changes-d239.md) | T-0040 焦点 / 窗口色 / 滚动返工项 | D-239 | fixed by T-0041 |
| [`AGENT-UI-ANNOTATIONS-001/t0041-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0041-review-gate.json) | T-0041 三类窄复审通过 | D-239/D-240 | superseded by D-241 L6 failure |
| [`AGENT-UI-ANNOTATIONS-001/t0042-adr0030-chorus-adapted-rework.md`](AGENT-UI-ANNOTATIONS-001/t0042-adr0030-chorus-adapted-rework.md) | ADR-0030 Chorus 自适应 / 去连线 / 流畅拖拽修订 | D-241 | reviews complete |
| [`AGENT-UI-ANNOTATIONS-001/t0043-adr0030-q8-chorus-native-tokens.md`](AGENT-UI-ANNOTATIONS-001/t0043-adr0030-q8-chorus-native-tokens.md) | Q8 Chorus-native 悬浮窗令牌 / 几何提案 | D-242 | reviews complete / Q11 light solid tint |
| [`AGENT-UI-ANNOTATIONS-001/t0043-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0043-review-gate.json) | T-0043 评审闭合；实现前置条件 | D-242/D-243 | ready for implementation |
| [`AGENT-UI-ANNOTATIONS-001/l5-drag-performance-preregistration-d243.md`](AGENT-UI-ANNOTATIONS-001/l5-drag-performance-preregistration-d243.md) | L5 拖拽性能环境与帧口径预注册 | D-243 | 生效 |
| [`AGENT-UI-ANNOTATIONS-001/t0044-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0044-review-gate.json) | T-0044 三类评审通过，等真机 L5/L6 | D-241/D-242/D-243 | reviews complete / L5+L6 pending |
| [`AGENT-UI-ANNOTATIONS-001/t0045-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0045-review-gate.json) | T-0045 hover bug 修复与核验删除评审通过 | D-244/D-245 | reviews complete / L5+L6 pending |
| [`AGENT-UI-ANNOTATIONS-001/t0046-adr0030-verify-control-supersede.md`](AGENT-UI-ANNOTATIONS-001/t0046-adr0030-verify-control-supersede.md) | ADR-0030 核验保留口径 supersede | D-245 | synced |
| [`AGENT-UI-ANNOTATIONS-001/t0048-multiwindow-design.md`](AGENT-UI-ANNOTATIONS-001/t0048-multiwindow-design.md) | D-247 多窗口管理器设计 | D-247 | design revised / recheck pending |
| [`AGENT-UI-ANNOTATIONS-001/multiwindow-adr-request-changes-d250.md`](AGENT-UI-ANNOTATIONS-001/multiwindow-adr-request-changes-d250.md) | ADR-0031 M1–M6 与 N1–N5 返工记录 | D-250 | rework delivered / recheck pending |
| [`AGENT-UI-ANNOTATIONS-001/t0049-tool-detail-fields.md`](AGENT-UI-ANNOTATIONS-001/t0049-tool-detail-fields.md) | tools.json 声明详情字段与 R1 证据 | D-248/D-249 | R1 gates green / dev approved |
| [`AGENT-UI-ANNOTATIONS-001/t0049-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0049-review-gate.json) | T-0049 三类评审与 R1 门禁汇总 | D-248/D-249 | reviews complete / rendering implementation pending |
| [`AGENT-UI-ANNOTATIONS-001/t0053-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0053-review-gate.json) | T-0053 D-251 guard 与词汇返工复审通过 | D-251 | narrow rechecks complete |
| [`AGENT-UI-ANNOTATIONS-001/t0054-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0054-review-gate.json) | T-0054 D-252/D-253 修复复审通过 | D-252/D-253 | narrow rechecks complete / L5+L6 pending |
| [`AGENT-UI-ANNOTATIONS-001/t0047-popover-button-art.md`](AGENT-UI-ANNOTATIONS-001/t0047-popover-button-art.md) | D-246 悬浮窗按钮组矢量设计 | D-246 | conditional sign-off / conditions in ADR §19 |
| [`AGENT-UI-ANNOTATIONS-001/button-art-conditions-d254.md`](AGENT-UI-ANNOTATIONS-001/button-art-conditions-d254.md) | D-254 按钮实现 C1–C5 前置条件 | D-254 | ADR gate approved / implementation conditional |
| [`AGENT-UI-ANNOTATIONS-001/t0055-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0055-review-gate.json) | T-0055 ADR §19 文档门禁复审 | D-254 | gate approved / implementation recheck required |
| [`AGENT-UI-ANNOTATIONS-001/t0056-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0056-review-gate.json) | T-0056 矢量按钮实现复审通过 | D-254 | implementation approved / L5+L6 pending |
| [`AGENT-UI-ANNOTATIONS-001/tools-accordion-and-capability-group-d255-d256.md`](AGENT-UI-ANNOTATIONS-001/tools-accordion-and-capability-group-d255-d256.md) | D-255/D-256 accordion 与组级能力设计 | D-255/D-256 | registry synced / preconditions added |
| [`AGENT-UI-ANNOTATIONS-001/tools-accordion-implementation-blockers-d258.md`](AGENT-UI-ANNOTATIONS-001/tools-accordion-implementation-blockers-d258.md) | D-258 B3–B5 实现前置条件 | D-258 | narrow recheck approved |
| [`AGENT-UI-ANNOTATIONS-001/t0060-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0060-review-gate.json) | accordion 实现前置与 registry R1 汇总 | D-255/D-256/D-257/D-258 | implementation ready |
| [`AGENT-UI-ANNOTATIONS-001/t0061-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0061-review-gate.json) | T-0061 三类评审通过，等真机 L5/L6 | D-255/D-256 | reviews complete / L5+L6 pending |
| [`AGENT-UI-ANNOTATIONS-001/t0062-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0062-review-gate.json) | T-0062 批注修复三类评审通过 | D-259/D-260 | reviews complete / L5+L6 pending |
| [`AGENT-UI-ANNOTATIONS-001/t0063-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0063-review-gate.json) | T-0063 同容器重排与颜色区分评审通过 | D-261/D-262 | reviews complete / doc follow-up / L5+L6 pending |
| [`AGENT-UI-ANNOTATIONS-001/t0077-review-gate.json`](AGENT-UI-ANNOTATIONS-001/t0077-review-gate.json) | T-0073 顶栏实现与 D-273 返工闭环 | D-266/D-272/D-273 | implementation rechecked / L5+L6 pending |
| [`DESKTOP-EPIPE-001/README.md`](DESKTOP-EPIPE-001/README.md) | Electron 主进程 EPIPE 崩溃登记 | D-197 | closed / completed |
| [`DESKTOP-IME-001/README.md`](DESKTOP-IME-001/README.md) | Windows 中文输入失效登记（批注板 + Agent 会话） | D-198 | open / registered |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-22 | 首版：新建 evidence/ 正式证据根语义（持久、可复核、绑定 EXP/决策、append-only、可 commit；与 artifacts/.chorus/docs 区分）；建立 EXP-002/B4 结构（task-217，slow-leader）。 |
