# D-223–D-227 设计修订短注 — 工具注册表粗细分级 / 权威绑定 / owner / 未解析原因 / 风险分级

> **用途**：为 2026-11-26 用户对 ADR-0029 的五项拍板留痕，记录本轮把裁决落入 ADR 与注册表草案的范围与取舍；**本注是设计修订留痕，不是实现或验收证据**。
> **用户裁决原话 / 留痕**：[`tool-registry-rulings-d223-d227.md`](tool-registry-rulings-d223-d227.md)（D-223「粗细分级」、D-224「`team/roles/manifest.json` 的 `toolIds`」、D-225「team-architect + Lead 审核」、D-226「unknown + 明确原因：绑定 ID 未解析」、D-227「安全等级分级，可以给用户提审（拍板）」）。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-223 / D-224 / D-225 / D-226 / D-227。
> **现行设计**：[`../../docs/design/0029-tool-registry.md`](../../docs/design/0029-tool-registry.md) 文末「裁决修订（D-223–D-227，T-0026）」；**注册表草案**：[`../../team/tools.json`](../../team/tools.json)（`chorus/tool-registry/v1`，13 条全部 `verification: declared`，非 runtime-verified）。
> **时间 / owner / 任务**：2026-11-26，team-architect，T-0026。

## 职责

把五项裁决落成可复查的设计修订，且保持历史提案不丢：

1. ADR-0029 顶部加裁决横幅，开放问题表加「历史提案（pre-ruling）」标记，文末新增「裁决修订」R1–R8；§1–§6 原正文保留为历史，冲突以新节为准。
2. `team/tools.json` 增补 `revision` / `owner` / `hierarchy` / `unresolvedToolId` / `riskModel`，并为每个工具补 `granularity` / `riskLevel`；保留原 7 条，新增 6 条细项。
3. 本短注记录范围、取舍、依赖与开放问题，供后续评审与实现任务引用。

## 裁决落点

| 决策 | 注册表 / ADR 落点 | 可复查要点 |
|---|---|---|
| D-223 | `hierarchy` + 3 粗组 `expandsTo` + 6 条 `granularity: operation` 细项 | 4 atomic / 3 group / 6 operation；角色可绑任一层级；UI 按层级展开 |
| D-224 | `roleBindings.authoritativeSource` 指向 `team/roles/manifest.json` 的 `roles.*.toolIds` | `roleBindings` 仍 `_status: illustrative-draft-not-authoritative`；manifest 本轮未改 |
| D-225 | 顶层 `owner.maintainer = team-architect`、`reviewer = Lead`、`gate = R1` | 日常维护与门禁审核分离；不据此扩写域 |
| D-226 | 顶层 `unresolvedToolId.state = unknown`、`reason = "绑定 ID 未解析"`、`fabricateTool/silentSkip/fifthState = false` | 四态不变；未解析 id 显式列出、不伪造、不静默跳过 |
| D-227 | 顶层 `riskModel`（low/medium/high、`optional-user-approval`、`autoAuthorize: false`、`enforcement` 非实现门禁）+ 每条 `riskLevel` | 高风险绑定/调用可提用户拍板；本轮不实现拦截或审批流 |

## 边界

- 只写三处：`docs/design/0029-tool-registry.md`、`team/tools.json`、本短注。未改产品代码、CSS、测试、todo、任务状态、索引，也未改 `team/roles/manifest.json` 或既有证据文件。
- 只设计、不实现；没有真实 GUI（L5）与用户点检（L6），不得声称工具已可调用、已展示或已验证。
- 13 条工具全部 `verification: declared`；`evidenceRef` 无绝对本机路径；`roleBindings` 及其 `_hierarchyExample` 均为示意，非授权配置。
- 不复用 D-212 边语义、不新增顶层页签或 API、不预置工具调用过程与入参出参。

## 设计取舍

- **append-only / 标记式修订**：ADR 历史提案正文、开放问题表、验收清单与变更记录原行一律保留，只加横幅、标记、新节与新行；避免「改掉旧结论」造成决策链断裂（不变量 L10）。
- **粗细并存而非二选一**：按 D-223 保留 `chorus.evidence` 等粗组并新增 6 条细项；细项与粗组既有 `capability` 标签一一对应，不擅自扩张工具集。
- **权威与示意分离**：D-224 把绑定权威钉在 manifest；当前 manifest 仍无 `toolIds`，如实说明近期 UI 仍会落 unknown，不把草案当已落地配置。
- **风险分级不越界变门禁**：D-227 只声明分级与「可提用户拍板」，`enforcement` 明确为非实现门禁；`riskLevel` 与 `tags.risk` 分列，避免分级顺手改变权限模型。
- **未解析原因固定**：D-226 把原因文案固定为「绑定 ID 未解析」，并与「注册表未加载 / 读取失败」分流到 unknown / failed，保持四态稳定。

## 依赖

- 只读事实源：`todo/decisions.md` D-221–D-227、`tool-registry-rulings-d223-d227.md`、`team/roles/manifest.json`（只读核对：12 角色无 `toolIds`）、ADR-0027（role-owned 模型保留为历史）。
- 未来实现依赖：manifest `toolIds` 写入（M1，独立任务）、只读 resolver 的层级展开与四态负控测试（M2）、schema 校验器与 R1 门禁落点（原 Q10）。
- 评审：design-lead（信息架构/状态语义）+ visual-designer（展开层级与文案密度）+ dev-reviewer（schema 与层级不变量）；L5 真实 GUI、L6 用户点检由 Lead 组织，Agent 不得替代。

## 约束

- 本注为设计留痕，**不得**用作 T-0024 或后续 tools 实现的验收依据；T-0024 的 L6 关闭仍按 D-222 无效，L5/L6 必须重做。
- 注册表 schema 破坏性变更必须升版本；本轮层级字段为 v1 内增补、非破坏性（Q14 待拍板确认）。
- 裁决后新增开放问题 Q11–Q14 在 M1 实现前须拍板；尤其 Q13（manifest `toolIds` 由谁写、何时写）未定前，UI 对真实角色仍应保持 unknown。
- 提交带 `Decision:` 与 `Why:`（不变量 L10）；执行者自报 PASS 不算验收（验收 L0–L6）。

## 开放问题（承接 ADR 裁决修订 R7）

Q11 粗组展开子项是否计入 tools 数量；Q12 高风险「提用户拍板」触发在绑定时还是调用时；Q13 manifest `toolIds` 写入时机与 owner；Q14 细项 id 规则是否触发 schema 升版。四项均待 Lead / 用户拍板，本轮不预设结论。
