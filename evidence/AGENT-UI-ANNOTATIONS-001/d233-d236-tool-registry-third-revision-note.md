# D-233–D-236 设计修订短注 — 权威绑定文件 / 计数语义 / 有界保留 / 程序级浮窗

> **用途**：为 2026-11-26 用户对 ADR-0029 的三次拍板（D-233–D-236）留痕，记录把裁决落入 ADR 与注册表草案的范围、取舍与开放参数；**本注是设计修订留痕，不是实现或验收证据**。
> **用户裁决原话 / 留痕**：[`tool-registry-rulings-d233-d236.md`](tool-registry-rulings-d233-d236.md)（D-233「`team/agent-bindings.json` 集中文件，按 agent.id，程序化写入/审计/回滚集中」；D-234「组数=左栏组数；项数=全部已绑定细项总数，与当前选中无关，粗组按展开全部细项计入」；D-235「第一个，但是记录放多久？怎么限制无限增长？」→ 到期隐藏评审项、保留审计，TTL 与 cap 需有界设计后再拍板；D-236「跨整个程序所有导航位置……相当于一个独立的窗，后续会有各种各样的类型，在各种地方触发」）。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-233 / D-234 / D-235 / D-236。
> **现行设计**：[`../../docs/design/0029-tool-registry.md`](../../docs/design/0029-tool-registry.md) 文末「三次裁决修订（D-233–D-236，T-0028）」R17–R24；此前 §1–§6、R1–R8、R9–R16 与历史开放问题/验收清单保留为历史并加显式覆盖标记。**注册表草案**：[`../../team/tools.json`](../../team/tools.json)（仍为 `chorus/tool-registry/v2`，13 条工具全部 `verification: declared`、id 唯一，非 runtime-verified；`tools[]` 本体未改）。
> **时间 / owner / 任务**：2026-11-26，team-architect，T-0028。

## 职责

1. ADR-0029 加 T-0028 横幅，在 R4 / R9 / R10 / R12 / R14 / R15 加显式 supersession 标记，文末新增 R17–R24；历史原文不删。
2. `team/tools.json` 增补：权威源指向 `team/agent-bindings.json`、`uiModel.counting` 按 D-234 定稿、闭集 reason code、组→子项审批派生、有界保留提案、程序级浮窗；schema 保持 v2，13 条工具本体不动。
3. 同步修复评审 N1 / N2 / V8 三个非阻塞缺口（见下）。
4. 本短注记录范围、显式覆盖、开放参数与边界，供后续评审与实现任务引用。

## 裁决落点

| 决策 | 注册表 / ADR 落点 | 可复查要点 |
|---|---|---|
| D-233 | `bindingModel.authoritativeSource.path = team/agent-bindings.json`、`bindingKey = agent.id`、`centralized = [programmatic-write,audit,rollback]`；ADR R17 | 闭合 Q15；`agentBindings` / role `toolIds` **明示不再权威**；本轮**未创建**权威文件（写域之外），M1 建立 |
| D-234 | `uiModel.counting`（`selectionIndependent=true`、`coarseBindsAllChildren=true`、`dedupeByToolId=true`、derived 示例 `Tools.3.4`）；ADR R18 | 组数=左栏组数；项数=全部已绑定叶子项；粗组按 expandsTo 全计、id 去重；与选中无关；文案仍 L6 |
| D-235 | `bindingLifecycle.postWindow` + `boundedRetention`（TTL/cap/归档/压缩提案，参数 `null`）；ADR R19 | 到期隐藏评审项、保留审计；**不承诺无限保留**；精确数值须用户拍板 |
| D-236 | 顶层 `popoverInfrastructure` + `uiModel.detailPopover.scope/persistence`；ADR R20 | 程序级、跨所有导航位置、不绑定单页签/列表；进程内导航持久化 vs 进程重启持久化显式区分，后者 `OPEN`；未来类型/触发点开放 |

## 显式覆盖（supersession）

- D-233 / R17 **覆盖** R9「权威源 Q15 = OPEN」与「`tools.json` agentBindings / role toolIds 为权威」；权威固定为 `team/agent-bindings.json`（按 agent.id，集中写入/审计/回滚）。Q15 闭合；per-agent 键与 role 模板降级原则不变。
- D-234 / R18 **覆盖** R10 / Q11 / Q18「展开子项不重复计数」的两读歧义（评审 V1 / V2）；项数改为全量叶子项 + id 去重，与左栏选中无关。
- D-235 / R19 **细化** R12：撤销期结束后隐藏评审项 + 保留审计 + 有界增长提案；Q16 / Q17 仍参数开放，新增 Q20 / Q21。
- D-236 / R20 **覆盖** R10 把浮窗放在 Tools 列表语境下的定位（Q19 部分闭合）；`uiModel.detailPopover` 保留为通用浮窗的一个使用实例。
- R4 / `unresolvedToolId.note` 的固定文案「绑定 ID 未解析」被 R21.2 **限定**为只适用于 `BINDING_ID_UNRESOLVED`；未批准/已撤销改用独立 code。
- §1–§6、R1–R8、R9–R16、历史开放问题/验收清单、T-0024 关闭**一律保留为历史**；T-0024 按 D-222 仍无效。

## 评审缺口修复（非阻塞意见同步落地）

| 来源 | 缺口 | 本轮修正 |
|---|---|---|
| `REV-T-0026-design-lead.md` / `REV-T-0027-design-lead.md` N1 | 粗组绑定未写明「从展开子项派生绑定时审批」 | R21.3 + `riskModel.approvalModel.groupToChildDerivation`：按子项粒度派生，未批准/撤销落 `unknown`，不静默放行 |
| 同上 N2 | 未批准/已撤销被折进「绑定 ID 未解析」，D-222「解释为什么」失真 | R21.2 + `unresolvedToolId.reasonCodes`（闭集 6 项）：`BINDING_NOT_APPROVED` / `BINDING_REVOKED` 文案不含「未解析」；M2 负控测试 pin 固定文案 |
| `REV-T-0027-visual-designer.md` V8 | 四态按单列表定义，未按双栏重述 | R21.1 + `uiModel.honestStatesTwoColumn`（present/explicit-none/unknown/failed 各含左右栏、计数标签、禁止项），无第五态 |

## 有界保留设计（D-235；数值待拍板）

- **分层**：评审项（热，撤销期内可操作）→ 审计（暖，追加式保留 `auditRetentionTtl`）→ 归档（冷，追加式 + `sha256`/`decisionRef`/`toolId`/`agentId`/`ts` 指针）。
- **Cap**：`auditMaxRecords` 与 `auditMaxBytes` 双上限，任一触发即滚动最旧优先归档/压缩，保证占用有上界。
- **Compaction**：多条旧记录归并为一个带摘要与指针的记录；不删审计身份与可追溯链。
- **禁删**：决策记录、证据记录、constraint、不变量 L10 相关审计、被 supersede 的历史；只能 supersede，不能因 cap 丢弃。
- **不承诺无限保留**：`infiniteRetention: false`；`auditRetentionTtl` / `auditMaxRecords` / `auditMaxBytes` / 归档落点/格式均为 `null` + `explicit-open-parameter`，**须用户最终拍板**（Q20 / Q21），本轮不臆造秒数、天数或上限。

## 悬浮窗范围（D-236）

- **进程内导航持久化**：同一运行进程内跨页签/导航位置保持，由「跨所有导航位置」直接支持，是本裁决意图范围。
- **进程重启持久化**：应用退出再启动后恢复浮窗位置/尺寸/最小化状态——D-236 **未规定**，保持 `OPEN`（Q22），不得据「独立窗」措辞推断为已要求或已实现。
- **未来类型 / 触发点**：用户明确「各种各样类型、各种地方触发」；容器与状态词汇通用化，具体类型/触发点本轮不枚举。

## 边界

- 只写三处：`docs/design/0029-tool-registry.md`、`team/tools.json`、本短注。未改产品代码、CSS、测试、todo、任务状态、`team/roles/manifest.json`、`team/agent-bindings.json`（本轮未创建）、既有证据文件或索引。
- 只设计、不实现；没有真实 GUI（L5）与用户点检（L6），不得声称工具已可调用、已展示、已批准或已验证。
- 13 条工具全部 `verification: declared`；`evidenceRef` 无绝对本机路径；`tools[]` 本体未改；schema 保持 v2（D-232 仍现行，无破坏性变更）。
- 高风险审批仍为声明口径（`declared-policy-only-not-an-implementation-gate`），本轮不实现拦截、审批流或调用门禁；审批执行者（用户 vs Lead）仍开放（Q23）。

## 设计取舍

- **append-only / 标记式修订**：历史正文、R1–R8、R9–R16、开放问题与验收清单原行保留，只加横幅、覆盖标记与新节 R17–R24；避免「改掉旧结论」造成决策链断裂（不变量 L10）。
- **权威与示意分离**：权威落点固定到独立集中文件；本文件 `agentBindings` / `roleBindings` 明示意不权威，避免「示意数据被当已绑定」重蹈 D-222 覆辙。
- **reason code 闭集**：固定文案与 state 一一绑定，未批准/已撤销不再使用「绑定 ID 未解析」，让 D-222「unknown 必须解释为什么」可机器验证。
- **有界而非无限**：D-235 的原则（隐藏 + 保留审计）落地，但给增长加 TTL + cap + 归档/压缩上界；精确数值留给拍板，不伪造参数。
- **浮窗范围外扩**：从 Tools 列表内的交互提升为程序级基础设施，同时把「进程内」与「跨重启」两种持久化切开，避免把未规定项写成已实现。

## 依赖

- 只读事实源：`todo/decisions.md` D-221–D-236、`tool-registry-rulings-d233-d236.md`、`team/roles/manifest.json`（只读核对，本轮未改）、`team/tools.json`、`tool/covenant/viewer/covenant.html`（R10 五态来源，本轮未改、未复制）、ADR-0027（role-owned 模型保留为历史）。
- 未来实现依赖：`team/agent-bindings.json` 的 schema/写入器/审计/回滚（M1）、只读 resolver 的 agent.id 入口与四态闭集 reason code、组→子项审批派生、审批流/写入器/归档压缩器（均为后续独立任务）。
- 评审：design-lead（信息架构/状态语义）+ visual-designer（双栏与浮窗范围）+ dev-reviewer（v2 schema、13 工具、不变量）；L5 真实 GUI、L6 用户点检由 Lead 组织，Agent 不得替代。

## 约束

- 本注为设计留痕，**不得**用作 T-0024 或后续 tools 实现的验收依据；T-0024 的 L6 关闭按 D-222 仍无效，L5/L6 必须重做。
- 提交带 `Decision:` 与 `Why:`（不变量 L10）；执行者自报 PASS 不算验收（验收 L0–L6）。
- 开放参数（Q20–Q23；承接 Q16 / Q17 / V3）在对应实现任务前须拍板；尤其保留期与上限数值未拍板前，不得写成「永久/无限保留」，权威文件未创建前真实 agent 仍应保持 unknown。

## 开放问题（承接 ADR R23）

Q20 审计保留期 `auditRetentionTtl` 与上限 `auditMaxRecords` / `auditMaxBytes` 的具体数值；Q21 归档层落点/格式与压缩摘要字段（含禁删项）；Q22 悬浮窗是否跨进程重启持久化；Q23 审批执行者（用户 vs Lead）与程序化写入者分工。承接未闭：Q16 撤销期时长/计数起点、Q17 撤销期存储与 `destroyed` 语义、V3 细项单独绑定在左栏的呈现（L6）。四项均待 Lead / 用户拍板，本轮不预设结论。
