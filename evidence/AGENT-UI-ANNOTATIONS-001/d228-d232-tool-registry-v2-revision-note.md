# D-228–D-232 设计修订短注 — per-agent 绑定 / v2 注册表 / 双栏 Tools UI / 绑定时审批 / 评审项生命周期

> **用途**：为 2026-11-26 用户对 ADR-0029 的二次拍板（D-228–D-232）留痕，记录本轮把裁决落入 ADR 与注册表草案的范围、取舍与开放参数；**本注是设计修订留痕，不是实现或验收证据**。
> **用户裁决原话 / 留痕**：[`tool-registry-rulings-d228-d232.md`](tool-registry-rulings-d228-d232.md)（D-228「每个 agent 有自己的 tools，roles 只是意思/模板」；D-229「`Tools.组数.项数`、双栏、左组右细项、悬停详情窗是核心 Chorus 设计，参考 Covenant 的悬浮/未钉住/钉住/最小化/可调大小状态」；D-230「绑定时提审，调用时按已批准绑定放行」；D-231「评审通过后立刻程序化写入，评审项留撤销期，生命周期结束后销毁」；D-232「升到 v2」）。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-228 / D-229 / D-230 / D-231 / D-232。
> **现行设计**：[`../../docs/design/0029-tool-registry.md`](../../docs/design/0029-tool-registry.md) 文末「二次裁决修订（D-228–D-232，T-0027）」R9–R16；此前 R1–R8 与历史正文保留为历史并加显式覆盖标记。**注册表草案**：[`../../team/tools.json`](../../team/tools.json)（`chorus/tool-registry/v2`，13 条工具全部 `verification: declared`、id 唯一，非 runtime-verified）。
> **时间 / owner / 任务**：2026-11-26，team-architect，T-0027。

## 职责

把五项二次裁决落成可复查的设计修订，且保持历史决策链不丢：

1. ADR-0029 加 T-0027 横幅、在 §2 / R2 / R5 / R7 加显式覆盖标记，文末新增 R9–R16；§1–§6、历史开放问题/验收清单、R1–R8 原文不删。
2. `team/tools.json` 升 `chorus/tool-registry/v2`：`schemaHistory`、`bindingModel`（per-agent）、`uiModel`（双栏 + 核心悬浮窗）、`riskModel.approvalModel`（绑定时审批）、`bindingLifecycle`（程序化写入 + 撤销期/销毁），并新增 `agentBindings` 示意；13 条工具本体保留。
3. 本短注记录范围、取舍、只读核对发现与开放参数，供后续评审与实现任务引用。

## 裁决落点

| 决策 | 注册表 / ADR 落点 | 可复查要点 |
|---|---|---|
| D-228 | `bindingModel.authority = per-agent`、`roleAuthoritative = false`；`agentBindings` 示意；ADR R9 | SUPERSEDES D-224 / R2；role 仅默认/组合模板；权威源 Q15 为 `OPEN`；manifest 本轮未改 |
| D-229 | `uiModel.label = Tools.<组数>.<项数>`、`layout.two-column`、`detailPopover.isCoreDesign = true`、5 个状态；ADR R10 | 左组右细项、点击驱动；`minimized` / `resizable` 诚实标为 Chorus 设计扩展（见下） |
| D-230 | `riskModel.approvalModel.approvalPoint = binding-time`、`callTimePolicy = pass-if-binding-approved`、`perCallPrompt = false`；ADR R11 | SUPERSEDES R5 / Q12「绑定或调用皆可」；`enforcement` 仍为声明口径非实现门禁 |
| D-231 | `bindingLifecycle.states`、`writeAfterApproval = programmatic-immediate`、`revocationWindow.duration/storage = null`、`destruction.target = review-item`；ADR R12 | 审批后程序化写入；撤销期时长/存储显式开放；销毁不得删审计记录 |
| D-232 | `schema = chorus/tool-registry/v2`、`schemaHistory.supersedes = v1`；ADR R13 | 显式升版；旧 reader 不得按 v1 静默读取；Q14 闭合 |

## 显式覆盖（supersession）

- D-228 / R9 **覆盖** D-224 / R2「manifest role `toolIds` 为权威绑定」；role 降级为默认/组合模板。
- D-230 / R11 **覆盖** R5 / D-227「绑定时或调用时皆可提审」并闭合 Q12；审批点固定为绑定时。
- D-231 / R12 **重构** Q13（manifest role `toolIds` 写入问题随权威变更而失效）+ 部分回答「审批后程序化写入」；撤销期时长与存储仍开放。
- D-232 / R13 **覆盖** §2 v1 schema 与 Q14；升 v2。
- R1–R8、§1–§6、历史提案开放问题/验收清单、T-0024 关闭**一律保留为历史**；T-0024 按 D-222 仍无效。

## Covenant 只读核对（交互词汇）

以只读方式查看 [`tool/covenant/viewer/covenant.html`](../../tool/covenant/viewer/covenant.html)（未改、未复制任何 HTML/CSS/JS）：

- **可直接观察**：`state: "hover" | "clicked"`；`w.pinned` 布尔与 `.pin-btn.on`；`closeUnpinned()` / `closeAll()`；`.grip` + pointer 拖拽；`HOVER_CLOSE_MS = 120` 与 400ms hover-color memo；侧栏 `nav-collapsed`。
- **不可直接观察（诚实标注）**：Covenant viewer 没有名为 `minimized` 的小窗状态，也没有名为 `resizable` 的小窗状态——仅有 `textarea{resize:vertical}`、window `resize` 处理器，`.cvn-win` 宽度固定 360px。因此本设计把 `minimized` / `resizable` 记为 **Chorus 设计扩展（借折叠/拖拽语义）**，不写成「Covenant 已有现成实现」。
- `clicked`（悬停→点击保留）在 Covenant 中是过渡态；本设计归入 `unpinned` 范畴，不新增工具四态之外的第五/第六态。

## 边界

- 只写三处：`docs/design/0029-tool-registry.md`、`team/tools.json`、本短注。未改产品代码、CSS、测试、todo、任务状态、索引、`team/roles/manifest.json` 或既有证据文件。
- 只设计、不实现；没有真实 GUI（L5）与用户点检（L6），不得声称工具已可调用、已展示、已批准或已验证。
- 13 条工具全部 `verification: declared`；`evidenceRef` 无绝对本机路径；`agentBindings` 的 agentId 为占位符、`approvalRecorded = false`，均为示意，非真实 agent 清单、非已批准配置。
- schema 破坏性变更显式升 v2，不静默改 v1；高风险审批只声明绑定时口径，本轮不实现拦截、审批流或调用门禁。

## 设计取舍

- **append-only / 标记式修订**：历史正文、R1–R8、开放问题与验收清单原行保留，只加横幅、覆盖标记与新节 R9–R16；避免「改掉旧结论」造成决策链断裂（不变量 L10）。
- **权威与模板分离**：per-agent 权威绑定（落点 Q15 未定）与 role 模板示意分列；视图须标明绑定来源是 `agent` 还是 `role-template`，「来自模板」不等于「显式声明」。
- **词汇借用不冒充实现**：悬浮窗状态逐项标注来源为 `covenant-observed` 或 `chorus-design-extension`，把 Covenant 的真实观察与 Chorus 的设计扩展分开。
- **审批点前移但不越界**：D-230 只固定触发点（绑定时），D-231 只声明写入与生命周期；`enforcement` 明示非实现门禁，未获批绑定落 unknown 而非静默放行。
- **开放参数留空不臆造**：撤销期时长与存储写成 `null` + `explicit-open-parameter`；销毁只针对评审项，明确不得删除决策/证据审计记录。

## 依赖

- 只读事实源：`todo/decisions.md` D-221–D-232、`tool-registry-rulings-d223-d227.md`、`tool-registry-rulings-d228-d232.md`、`team/roles/manifest.json`（只读核对，仍无 `toolIds`）、`tool/covenant/viewer/covenant.html`（只读）、ADR-0027（role-owned 模型保留为历史）。
- 未来实现依赖：per-agent 权威绑定落点与 schema（Q15）、撤销期参数（Q16/Q17）、只读 resolver 的 per-agent/模板回退与四态负控测试、审批流/写入器/销毁器（均为后续独立任务）。
- 评审：design-lead（信息架构/状态语义）+ visual-designer（双栏与悬浮窗状态）+ dev-reviewer（v2 schema 与不变量）；L5 真实 GUI、L6 用户点检由 Lead 组织，Agent 不得替代。

## 约束

- 本注为设计留痕，**不得**用作 T-0024 或后续 tools 实现的验收依据；T-0024 的 L6 关闭按 D-222 仍无效，L5/L6 必须重做。
- 提交带 `Decision:` 与 `Why:`（不变量 L10）；执行者自报 PASS 不算验收（验收 L0–L6）。
- 未定参数（Q15–Q19）在 M1 实现前须拍板；尤其 Q15 权威存储未定前，UI 对真实 agent 仍应保持 unknown。

## 开放问题（承接 ADR R15）

Q15 权威 per-agent 绑定的存储/owner；Q16 撤销期时长；Q17 撤销期存储与 `destroyed` 删除语义；Q18 `Tools.组数.项数` 精确计数与文案；Q19 悬浮窗最小化/缩放状态持久化与审批执行者。五项均待 Lead / 用户拍板，本轮不预设结论。
