# D-215–D-218 裁决应用留痕（T-0016）

> **用途**：为 2026-11-25 用户四条拍板（D-215 / D-216 / D-217 / D-218）落到 ADR-0026 / 0027 / 0028 留痕；只记录设计决策已应用，不作为实现或验收证据。
> **时间 / owner / 任务**：2026-11-25，design-lead，T-0016。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-215 / D-216 / D-217 / D-218（均已登记为生效）。
> **原话登记**：[`user-annotations-2026-11-25-1608.md`](user-annotations-2026-11-25-1608.md)（`ann-mwvufp5i-26a0b45c` D-211、`ann-mwvujt9t-99d06c58` D-212、`ann-mwvum7bs-91805632` D-213）。
> **关联 ADR**：[`../../docs/design/0026-agent-workflow-tab.md`](../../docs/design/0026-agent-workflow-tab.md)「决策落地：D-215」、[`../../docs/design/0027-agent-tools-display.md`](../../docs/design/0027-agent-tools-display.md)「决策落地：D-217 / D-218」、[`../../docs/design/0028-agent-detail-edges-semantics.md`](../../docs/design/0028-agent-detail-edges-semantics.md)「决策落地：D-216」。

## 职责

逐条登记裁决内容、落到哪篇 ADR 的哪一节、哪些原开放问题被收敛，以及哪些仍未定；本注 append-only，不覆盖 `user-annotations-2026-11-25-1608.md` 或 `d213-tools-display-design-note.md` 已登记内容。

| 决策 | 用户裁决 | 应用位置 | 收敛 / 保留 |
|---|---|---|---|
| D-215 | 「工作流」页签；「可操作」= 只读查看/筛选/缩放 + 点击元素打开悬浮详情窗；不写回/派发，不冒充正式 FSM | ADR-0026「决策落地：D-215」 | Q1（定名「工作流」）、Q2（只读 + 悬浮窗）、Q3（不建 FSM）定案；Q4/Q5/Q7/Q8 仍开放；原正文与开放问题表保留为历史 |
| D-216 | 有真实数据源前隐藏 `detail-edges` 入边/出边 | ADR-0028「决策落地：D-216」 | 候选 D 升为**当前选定行为**（非候选）；开放问题 1 裁决为 D；候选表与其余开放问题保留为历史 |
| D-217 | Chorus 当前没有 tools 类型/注册表；先定义类型、数据源与 unknown 态，不得凭空列工具 | ADR-0027「决策落地：D-217 / D-218」 | 明确写出「无 tools 类型/注册表/`tools` 字段/`api`/12 角色契约无工具清单」；给出 `AgentTool` 最小类型、`source` 与 unknown 判定；Q1 升为展示前置，仍开放 |
| D-218 | tools 列表 + 点击工具显示详情悬浮小窗；折叠阈值/默认未定 | ADR-0027「决策落地：D-217 / D-218」 | 原「点击就地展开」被覆盖并标注；工具详情窗只读；Q3 阈值/默认保持开放，交视觉 + L6 |

## 边界

- 只记录**设计决策已应用**，不声称功能已实现、已上线或已通过验收；L5（真实 GUI）与 L6（用户点检）仍待 Lead 组织。
- 不关闭 D-211 / D-212 / D-213 批注状态；批注收口由 Lead 按用户点检执行。
- 不把 D-216 的隐藏解读为「这些 Agent 没有关系」，也不把 tools 的 `unknown` 解读为「无工具」。
- 不改动 `docs/design/README.md`、`evidence/README.md`、本目录 README 索引；索引补登由 Lead 处理。

## 设计取舍

采用 append-only 新增节 + 就地标注的方式：在每篇 ADR 顶部加「决策落地」节记录已生效裁决，旧正文、候选表与开放问题保留为历史并就地标注收敛结果，不重写原推导过程。这样既能从 ADR 直接读到现行决定，又保留「为什么这样定」的上下文，符合不变量 L10 的可回退决策留痕要求。

## 依赖

`todo/decisions.md` D-215–D-218、`team/roles/manifest.json`（只读核对：12 角色无 `tools` 字段/注册表）、`user-annotations-2026-11-25-1608.md`、ADR-0026 / 0027 / 0028。

## 约束

- 本轮只写 3 篇 ADR 与本注；**不改**产品代码、CSS、测试、`todo/`、任务状态、索引及其它文档；提交带 `Decision:` / `Why:`（不变量 L10）。
- 不伪造 tools 数据或状态，不复用 D-212 声明式示意边；折叠阈值、悬浮窗视觉形态与默认状态保持开放，不在本轮拍板。
- 本注为设计决策留痕，不是实现证据；实现后须重新评审并做 L5 / L6 点检，才由 Lead 关闭相关批注。
