# T-0024 — Agent 概览 tools 展示 + 点击只读悬浮详情（D-217 + D-218）

> **用途**：登记 T-0024 的实现边界、四态语义、无伪造纪律、字段来源与门禁结果；本任务**替代 T-0019**（旧任务 write scope 指向生成合约目录，已作废）。
> **关联**：`docs/design/0027-agent-tools-display.md`（D-217/D-218 落地节）、`todo/decisions.md` D-217/D-218、`src/desktop/renderer/shell/content/agent-tools.js`、`src/desktop/renderer/shell/content/agent-detail-content.js`、`src/desktop/renderer/shell/shell.css`、`tests/unit/t0024-agent-tools-display.test.ts`。
> **状态**：实现完成、门禁待贴；**未标记 complete**（L5 真实 GUI / L6 用户点检仍由 Lead 组织，Agent 不得替代）。

## 职责与范围

- 只在本期展示「该 Agent 声明的可调用 tools」，**不**展示协议、协议类型、团队架构图、通信拓扑、工具调用过程或入参出参；协议/最小含协议测试架构显式后置（D-213/D-218）。
- `AgentTool` 最小类型定义在**新模块** `agent-tools.js`，**不**写入生成合约目录 `src/desktop/renderer/contracts/`（T-0019 作废原因）。字段：`id`（稳定）、`name`（缺失退化为 id，不编造别名）、`description?`、`source: 'declared'|'registry'`（不由事件推断）、`evidenceRef?`（脱敏、无绝对本机路径）。
- 权威 tools 数据源当前**不存在**（D-217/Q1）：没有注册表、没有 `tools` 字段、没有 `/api/tools` 端点。本期不新增 fetch/API，不接数据源；因此所有 Agent 的 tools 段按真实情况渲染 `unknown`。

## 四态语义（互不等价；unknown ≠ none，failure ≠ empty）

| 状态 | 触发 | 展示文案 | 是否生成可点击工具项 |
|---|---|---|---|
| `present` | 非空 `AgentTool[]` | `Tools · N` + 每项一个按钮 | 是（真实声明项） |
| `explicit-none` | `tools: []` | `未声明可调用 tools` | 否（**不生成**空 chips） |
| `unknown` | 字段缺失 / `null` | `未声明（unknown）` | 否（**不生成**假工具） |
| `failed` | 读取失败 / 加载中 | `读取失败，稍后重试；不伪造工具。` / `读取中…` | 否 |

- 本期无数据源 → 默认走 `unknown` 分支；`failed` 仅为未来读取路径保留的诚实降级，不静默变成空列表。
- 三个非 `present` 状态均不渲染 `data-tool-id` 按钮，避免用户点到不存在的工具。

## 悬浮详情窗字段来源（只读）

点击真实工具项 → 打开 portal 化的 `position:fixed` 详情窗（`agent-tool-detail`），字段仅取 `AgentTool` 可证字段：

| 字段 | 来源 | 缺失 |
|---|---|---|
| `id` | `AgentTool.id` | `未记录` |
| `名称` | `AgentTool.name`（退化为 id） | `未记录` |
| `描述` | `AgentTool.description` | `未记录` |
| `来源` | `AgentTool.source`（declared / registry） | `未记录` |
| `证据出处` | `AgentTool.evidenceRef` | `未记录` |

- 详情窗**只读**：无编辑、无「调用 / 派发」按钮；不复用 D-205 历史下拉的 `agent-command-history-detail` 业务语义，仅沿用覆盖式浮层纪律。
- 缺失字段一律 `未记录`，不伪造思考/计划/工具调用内容；所有文本经 `escapeHtml` 转义。

## 占位与连带约束

- 位置：`data-agent-detail-panel="overview"` 内，`.detail-fields` 之后、会话面板之前；只在概览页签可见，不新增第四页签、不在会话/文件引用页重复。
- D-216 隐藏边保持隐藏；D-204 历史栏仅会话页签；D-205 覆盖式浮层；D-219 整页签自然滚动、结果无内滚；D-220 历史 hover 详情未改。
- 行数棘轮：`agent-detail-content.js` 267 行（未增）、`shell.css` 折叠 `detail-fields` 两规则后为 1995 行（≤1998）、新模块 133 行（≤300）、测试 ≤400。

## 门禁

| 门禁 | 结果 | 实际输出摘要 |
|---|---|---|
| `pnpm test` | **PASS** | 149 个测试文件 / 997 条测试全部通过（含新增 `t0024-agent-tools-display.test.ts`）；退出码 0 |
| `pnpm typecheck` | **PASS** | `tsc -p tsconfig.json --noEmit` 无错误，退出码 0 |
| `pnpm build` | **PASS** | `tsc -p tsconfig.json && copy-renderer-contracts.mjs` 成功；未手改生成合约目录，退出码 0 |
| `pnpm check` | **PASS** | version / layout / granularity / src-layout / shared navigation / role contracts 全 OK；退出码 0；24 条存量 debt WARN（G3:7 G6:4 G7:1，含 content 目录软上限 6→9 的 G3 WARN，非阻断） |
| 行数棘轮 | **PASS** | `agent-tools.js` 133（≤300）、`agent-detail-content.js` 267（未增）、`shell.css` 1995（≤1998）、测试 ≤400 |

> 说明：`shell.css` 通过折叠 `.detail-fields` / `.detail-fields > div` 两条规则腾出 13 行后加入 tools 样式，净减 3 行；既有会话/历史/结果带 CSS 规则与 `[hidden]` 语义未改。
> 未跑 L5 真实 GUI / L6 用户点检；本轮结论来自导出 markup、源码与 CSS 静态 pin，非截图或像素实测。
> 实现提交：`e243c756e522ccd804598a1cd0287aad54a826bb`（代码 + 测试 + 本证据首版，含 Decision/Why）。本行按同目录 append-only 先例在提交后补记，哈希指向已落库实现提交，不改写历史。

## 未决风险

- Q1 权威 tools 源未拍板：当前只能显示 `unknown`，无真实工具清单可验证；接入真实源前不得宣称「显示所有 tools」。
- 折叠阈值 N0 与默认展开/折叠状态按 D-218 留待 visual-designer + L6；本期工具列表全展开，不做阈值折叠。
- L5 真实 GUI 与 L6 用户点检未进行；单测/静态检查不等于真实会话验收。
