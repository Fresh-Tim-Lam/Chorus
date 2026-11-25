# 批注证据：D-212 detail-edges 语义澄清（T-0014）

> **用途**：登记用户批注 `ann-mwvujt9t-99d06c58`，并留只读源码核对结果，供后续设计/实现/评审复核「入边/出边当前是什么、是否占位、数据从哪来」。
> **目标读者**：Lead、用户、设计/架构角色、dev-implementer、dev-reviewer。
> **关联**：[`../../todo/decisions.md`](../../todo/decisions.md) D-212、`../../docs/design/0028-agent-detail-edges-semantics.md`、[`user-annotations-2026-11-25-1608.md`](user-annotations-2026-11-25-1608.md)、[`README.md`](README.md)。
> **状态**：registered / 待用户与 Lead 裁决；**design-only，无代码、无 UI、无测试变更**。created 2026-11-25。

## 职责

- 原样保留批注与对象选择器；
- 以可复算的文件哈希锚定「分析时的源码事实」，区分事实与候选解释；
- 指向澄清 note，不代替 note 做设计裁决。

## 边界

- 本文是**批注登记 + 只读分析证据**，不是实验结果（无 CDP/L5/L6 断言）；不得把「示意边」写成运行时事实，也不得把 0016 团队投影 / D-213 协议库写成已接入。
- T-0014 与 D-212 仍 open；本文不关闭、不改任务状态、不改 `todo/`。
- 分析只读，不修改任何 `src/**` 文件；下列哈希仅标识分析时版本，后续源码变动需新证据，不覆盖本文件。

## 用户原话与对象

| 字段 | 值 |
|---|---|
| id / revision | `ann-mwvujt9t-99d06c58` / 1 |
| createdAt | 2026-11-25T08:13:29.201Z（本地 16:13） |
| note | 这个的表示的内容意义是什么，看上去里面还是占位，我觉得它可以在很多地方表示，比如团队架构图，比如协议库啥的，不清楚 |
| selector | `div.main-panes > section.main-pane.is-active:nth-of-type(1) > section.main-content > section.content-pane.agent-detail-content > div:nth-of-type(3) > div.detail-edges:nth-of-type(2)` |
| 批注时可见文本 | 入边 3 command/command ← User、review/review response ← Slow Leader、result/result ← Worker 1；出边 3 review/review request → Slow Leader、delegate/delegate → Workspace Agent、decision/decision → User |
| 原始登记 | `.chorus/dev-annotations.jsonl` 第 155 行（只读） |

## 只读核对（事实，非裁决）

- `agent-detail-content.js:16-21` `edgeRows()`：入边按 `edge.to === agentId`、出边按 `edge.from === agentId` 过滤；展示 `type` / `label` / `←|→ 对端名`（未命中退回 id）；空为「无」。
- `agent-detail-content.js:23-35,216,225`：`buildAgentDetail()` 的节点与边均来自 `loadFamilyCatalog(workspace)`；节点缺失走 `findAgent()` 回退但该回退不提供边；overview 面板渲染「入边 N / 出边 N」。
- `architecture-catalog.js:1-7`：自述 declared 静态声明、「不是实时注册表/消息流」，`ARCHITECTURE_SOURCE_NOTE = '示意，未接真实注册表'`。
- `architecture-catalog.js:9-18,20-31`：`BASE_NODES` 8 节点（含 `runtime` `placeholder:true`）、`BASE_EDGES` 10 条边，type 为 `command/review/delegate/decision/scope/result/data`。
- `architecture-catalog.js:33-42`：`loadFamilyCatalog()` 只改 workspace 节点的 name/id，边原样复制；无 API / 注册表 / 事件流。
- `architecture-page.js:24-34,43-53`：同一 catalog 渲染为 SVG `arch-edge`，图例 `declared · 非实时`。批注中 Lead 的 3+3 条与 `BASE_EDGES` 逐条一致。
- `agent-catalog.js:46-48`：`findAgent()` 来自 runtimeAgents / declared agent catalog，不是 family catalog；`atlas-agent` 在 agent catalog 但不在 `BASE_NODES`，其详情边为空。
- `shell.css:976-1035`：`.detail-edge*` 仅排版，无来源/示意图例（用户「看上去还是占位」的直接观感来源）。

### 锚点（分析时 HEAD 与文件 SHA-256）

```text
HEAD 7243b12b5a7e1c19a45b0675c8d3c15143f2cbd5
de470980ee1ca444292efaa34008371f772cc310228f4f2bd4f3e28263a33f95  src/desktop/renderer/shell/content/agent-detail-content.js
40b87556decd5c9720288417f7d0d7afd69d97efdf14c9f293067e78c4d7ce5c  src/desktop/renderer/shell/architecture/architecture-catalog.js
d8455ab04502cad8c7d2cc6de6b15874769967a1ebd79524bce831526da24950  src/desktop/renderer/shell/architecture/architecture-page.js
64b28b9eb045fda8b3a34f88790e0df08cdfa7fb49e871d6062a9112994750c8  src/desktop/renderer/shell/agent-catalog.js
237415cf0bc84712888110dfece226926fd030ca958989c9617b966530b3f1fc  src/desktop/renderer/shell/shell.css
```

## 结论边界

- 可确认：当前边是 declared 静态示意（源码明写「示意，未接真实注册表」「declared · 非实时」），非运行时/派发/任务/协议数据。
- 不可声称：它不是「无意义」，而是有固定当前含义；团队架构图、协议库均未被此 UI 承载，仓库未发现协议库数据源。
- 候选未来语义（标注来源 / 团队投影 / 协议契约 / 未接入即隐藏）与所需数据见 design note；均未批准，不在本证据中落地。

## 依赖

用户批注登记、D-212 决策、design note 0028；源码锚点如上。

## 约束

append-only：后续澄清只新增文件/章节并在 README 索引标注；不覆盖既有证据。不记录密钥/隐私。无 reviewer verdict（非实验证据）；验收 L5/L6 仍待用户与 Lead。

## 开放问题

1. 保留示意并标注来源，还是真实源接入前隐藏？
2. 团队架构图候选是否复用 0016 生成物，`agentId` 如何映射成员节点？
3. 协议库候选的边是消息契约还是工具调用，D-213 是否产出可绑定清单？
4. type 词表是否固化为受管枚举？
5. `findAgent()` 回退 Agent 的边为空时是否显式说明「示意未覆盖」？
6. 边的权威 owner 与后续 ADR 批准人是谁？

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-25 | 初版：登记 D-212 批注与只读源码核对、哈希锚点、结论边界（design-lead，T-0014）。 |
