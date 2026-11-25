# 0028 — Agent 详情入边/出边语义澄清（T-0014 / D-212）

> **状态**：澄清稿（clarification-only，2026-11-25）；**未采纳为行为/数据变更，不含实现**，D-212/T-0014 不在本文关闭。**D-216 用户拍板（2026-11-25）已在本文「决策落地：D-216」节记录：有真实数据源前隐藏 `detail-edges` 入边/出边，作为当前选定行为（原候选表与开放问题保留为历史）。本文仍不含实现，不声称已上线。**
> **日期**：2026-11-25
> **背景**：用户批注 `ann-mwvujt9t-99d06c58`（2026-11-25 16:13，对象 `div.detail-edges`）：「这个的表示的内容意义是什么，看上去里面还是占位，我觉得它可以在很多地方表示，比如团队架构图，比如协议库啥的，不清楚」。D-212 登记于 [`../../todo/decisions.md`](../../todo/decisions.md)，读源码事实见 [`../../evidence/AGENT-UI-ANNOTATIONS-001/annotation-d212-edge-semantics.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/annotation-d212-edge-semantics.md)。
> **读者**：Lead、用户（L6 点检）、需求/设计/架构角色、dev-implementer、dev-reviewer。
> **关联**：[`0016-architecture-visualization-in-chorus.md`](0016-architecture-visualization-in-chorus.md)（团队架构投影提案，非现状）、[`0024-agent-session-detail.md`](0024-agent-session-detail.md)（同一详情面板的会话语义）、[`../../src/desktop/renderer/shell/content/agent-detail-content.js`](../../src/desktop/renderer/shell/content/agent-detail-content.js)、[`../../src/desktop/renderer/shell/architecture/architecture-catalog.js`](../../src/desktop/renderer/shell/architecture/architecture-catalog.js)、[`../../src/desktop/renderer/shell/architecture/architecture-page.js`](../../src/desktop/renderer/shell/architecture/architecture-page.js)。

## 决策落地：D-216（2026-11-25，用户拍板）—— 当前选定行为

> 本节 append-only，记录已生效的用户裁决；上文「当前事实 / 边界」与下文「候选未来含义 / 约束 / 开放问题」原文保留为历史与推导过程。D-216 登记见 [`../../todo/decisions.md`](../../todo/decisions.md)；D-212 原话与只读核对见 [`../../evidence/AGENT-UI-ANNOTATIONS-001/annotation-d212-edge-semantics.md`](../../evidence/AGENT-UI-ANNOTATIONS-001/annotation-d212-edge-semantics.md)。

- **选定行为（不是候选，是当前决定）**：在 Agent 详情 UI 中**隐藏** `div.detail-edges` 的入边 / 出边，直到出现带 `source` / `generatedAt`（或 `version`）/`evidenceRef` 的真实数据源为止。
- 隐藏期间**不展示** `BASE_EDGES` 声明式示意边，也**不**用「declared · 示意 · 非实时」标签把它们继续摆在详情面板里；用户已明确选择「先隐藏比打标签更干净」。
- 这不改变上文「当前事实」：`agent-detail-content.js` / `architecture-catalog.js` 的声明式示意边仍存在于代码与架构页；本决定只约束 **Agent 详情** 的展示行为，不判定 0016 团队架构页，也不接任何新数据源。
- 「隐藏」不等于「没有关系」；缺数据仍按 0023 / 0024 纪律写「未记录 / 未接入」，不得把隐藏解读为否定事实。
- 下文候选表 D「未接入即隐藏」由此从**候选**升为**已选当前行为**（表内已就地标注）；原开放问题 1 由 D-216 裁决为 D。
- 本文仍为设计 / 决策记录：实际隐藏 DOM 与补测试属实现任务，需设计评审 + L5 / L6；**不声称已上线**，也不在本轮关闭 D-212 / T-0014 的批注状态（由 Lead 按用户点检收口）。
- 后续若接入真实源（团队架构投影 B 或协议契约 C），须另立 ADR 并满足下文「任一真实语义所需的最小数据绑定」，不得借 D-216 的隐藏直接复活示意边。

## 职责

只回答四问：当前「入边/出边」表达什么、是不是占位、数据由谁提供、与「团队架构图 / 协议库」可能是什么关系。

不定义新行为、不改 UI 文案、不接数据源、不关闭 D-212/T-0014；本轮只产出澄清与证据。

## 当前事实（只读代码核对）

- `agent-detail-content.js` `edgeRows()`：入边 = `edge.to === 当前 agentId`，出边 = `edge.from === 当前 agentId`；每行显示 `type`、`label`、`←/→ 对端节点名`（对端未命中则退回 id）。空结果显示「无」。
- `buildAgentDetail()`：节点取 `loadFamilyCatalog(workspace).nodes`，边取同一 catalog 的 `edges`；节点缺失时才经 `findAgent()` 回退（该回退**不**提供边）。
- `architecture-catalog.js`：文件头自述「declared 静态声明……不是实时注册表/消息流」，常量 `ARCHITECTURE_SOURCE_NOTE = '示意，未接真实注册表'`。`BASE_NODES` 8 个节点、`BASE_EDGES` 10 条边（type 词表：`command / review / delegate / decision / scope / result / data`）。`loadFamilyCatalog()` 只向 workspace 节点注入 workspace 名/id，**边原样复制**，无 API、无注册表、无事件流。
- `architecture-page.js` 把这同一份 catalog 画成 SVG `arch-edge`，图例写明 `declared · 非实时`；`runtime` 节点带 `placeholder: true`，对应边 label 为 `run/session (P1)`。
- 批注截图中的 Lead「入边 3 / 出边 3」可逐条对上 `BASE_EDGES`：入 = command(User)、review response(Slow Leader)、result(Worker 1)；出 = review request(Slow Leader)、delegate(Workspace Agent)、decision(User)。
- `shell.css` 的 `.detail-edges/.detail-edge` 只是排版样式，**没有**来源标注或「示意」图例；这与用户「看上去还是占位」的观感一致。

## 边界

- 当前这些边**不是**运行时消息、命令记录、派发日志、任务归属、权限写域、协议契约，也不是 0016 的团队组织投影。它们是一组**声明式示例边**，只表达「P0 没有真实注册表时，Family 各角色之间的一张固定协作示意关系」。
- 可以确认「是示意/占位性质」：源码自述 `示意，未接真实注册表`、`declared · 非实时`，且 `runtime` 节点与 `run/session (P1)` 明确标记未接入。但**不能**说它「无意义」——它有确定的当前含义（上节），也不能把它说成真实数据。
- 入/出是**图方向**（谁指向我 / 我指向谁），不等于「流入/流出的真实事件」；`edgeRows()` 只按 id 过滤，不校验事件是否发生。
- 详情面板与架构页共用同一 catalog；两处都没有对终端用户说明「declared 示意」。这是可读性缺口，不是数据错误；修文案属实现，本文不做。
- 由 `findAgent()` 回退得到的 Agent（例如 declared agent catalog 中的 `atlas-agent` 不在 `BASE_NODES`）边列表通常为空。「无」只表示**示意边未覆盖它**，不得解读为「该 Agent 没有关系」。
- 0016 团队架构图与 D-213「tools 优先、再做最小协议测试团队架构」都是提案/后续任务：仓库中**未发现**协议库数据源，本文不声称二者已接入本 UI。

## 设计取舍

### 当前含义（现状）

P0 用一份静态 declared catalog，让架构页和 Agent 详情在「没有真实注册表」时仍有一致、确定、可测试的结构示例；代价正是本次批注：用户会把示例边误读为真实语义。保留它的价值是「不伪造运行时数据」，风险是「不注明它是示意」。

### 候选未来含义（仅为候选，均未批准）

| 候选 | 边表示什么 | 需要的数据源 | 对应用户举例 | 前置条件 |
|---|---|---|---|---|
| A 保留示意 + 标注来源 | 仍为 declared 示例边，仅在 UI 明示「declared · 示意 · 非实时」 | 现有 `BASE_EDGES` | 都不是，只消除误解 | 最小文案任务 + L6 点检 |
| B 团队架构投影 | 角色/成员间**聚合**协作关系（派发/评审/写域协作） | 0016 的 `arch/generated/team.cvn.yaml`（由 workspace/board/dispatch-log 生成，带 `generatedAt` 与陈旧提示） | 「团队架构图」 | 0016 Q1–Q7 裁决 + 生成器落地 + `agentId`↔成员节点映射 + 新 ADR |
| C 协议/消息契约 | 角色间有 id/版本/证据的消息或工具契约（把 command/review/delegate/result 升级为受管协议边） | 未来 tools/protocol 注册表（D-213 可能产出） | 「协议库」 | 先定义协议清单 schema 与 owner；D-213 结论；新 ADR |
| D 未接入即隐藏〔**D-216 已选为当前行为**；原表保留为历史〕 | 无真实源时不显示边或显示「未接入」 | 无 | 避免占位误导 | 用户/L6 裁决 + 实现任务 |

B 与 C 不得合并：D-213 明确先 tools、后协议测试团队架构；两者的数据源与 owner 不同。任何候选落地都须新 ADR + 评审 + L6，不得在本轮顺带实现。

### 任一真实语义所需的最小数据绑定

- 显式来源：`source`（declared / generated / registry）、`generatedAt` 或 `version`、权威路径与 owner。
- 边字段至少：`from`、`to`（可解析到稳定节点 id）、`type`、`label`、`evidenceRef`（可复查出处）；聚合场景另需 `count`。
- 节点身份映射：`agentId` 如何对应团队投影成员 id / 协议角色 id；映射不到时显示「未接入」，**不回退到 `BASE_EDGES` 冒充真实数据**（除非显式标注 declared）。
- 方向语义：明确 in/out 只是图方向，不是运行时因果或消息收发。
- 陈旧与降级：源不可用时保留「数据截至 … / 未接入」，不用示意边填空。

## 依赖

- 代码：`agent-detail-content.js`（`edgeRows` / `buildAgentDetail` / overview 面板）、`architecture-catalog.js`（`BASE_NODES` / `BASE_EDGES` / `loadFamilyCatalog`）、`architecture-page.js`（同一 catalog 的图渲染与图例）、`agent-catalog.js`（`findAgent` 回退）、`shell.css`（`.detail-edge*`）。
- 文档/证据：D-212 决策登记、`user-annotations-2026-11-25-1608.md`、本目录证据文件；0016（团队投影提案）、0024（详情面板语义）、D-213（tools/协议后续）。
- 数据（候选，未接入）：`arch/generated/team.cvn.yaml`、tools/protocol 注册表（尚不存在）。

## 约束

- 设计-only：不改 `src/**`、`todo/**`、任务状态、其它 ADR；无实现、无测试、无 UI 改动。
- 提交仅含本文与证据文件；按不变量 L10 在提交信息写 `Decision:` / `Why:`。
- 不把 declared 示意写成运行时事实；不把 0016 / D-213 提案写成现状（§7.10 / §7.11）。
- 保留既有「缺数据不补造节点/边」纪律（`ARCHITECTURE_EMPTY`、未知 id 返回 null）。
- 后续语义变更须新 ADR + design-lead / visual-designer 评审 + 用户 L6 点检；本轮不关闭 D-212/T-0014。

## 开放问题

1. ~~保留 declared 示意并在 UI 标注来源（A），还是真实源接入前隐藏边（D）？需用户/L6 裁决。~~ **已由 D-216 裁决：选 D（有真实源前隐藏）；本行保留为历史。**
2. 若选团队架构图（B）：是否直接复用 0016 生成物的聚合边？`agentId` 与成员节点如何映射，family 级节点是否需要在详情显示边？
3. 若选协议库（C）：边是「角色间消息契约」还是「工具/能力调用」？D-213 的 tools-first 是否会产出可绑定的协议清单？当前仓库无协议库数据源。
4. `command/review/delegate/decision/scope/result/data` 这套 type 词表是否要固化为受管枚举，以免被读成运行时事件类型？
5. `findAgent()` 回退 Agent 的边为空时，是否应显式显示「示意边未覆盖 / 未接入」而不是「无」？
6. 边的权威数据源 owner 是谁（架构负责人 / 需求角色 / Lead）？后续 ADR 由谁批准并登记到决策索引？

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-25 | 初版：只读核对 catalog/渲染代码，区分 declared 示意与团队架构/协议库候选语义；不含实现（T-0014 / D-212，design-lead）。 |
| 2026-11-25 | 应用 D-216（design-lead，T-0016）：将「有真实数据源前隐藏 detail-edges 入边/出边」记为**当前选定行为**（非候选）；候选 D 提升为已选、开放问题 1 标记已裁决；原候选表与开放问题保留为历史，不含实现、不声称已上线。 |
