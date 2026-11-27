# T-0033：清除已删模块的过时注释血统（D-237 / 不变量 L13）

> **用途**：记录 T-0033 对 `src/desktop/renderer/shell/content/agent-bindings.js:15` 的注释改写：把指向已删除 `agent-tools.js` 的过时 L13 残留，改写为现行事实。
> **依据**：D-237（用户 2026-11-27：“我们不做兼容，一律革命式”；原话留痕 [`tool-registry-no-compat-d237.md`](tool-registry-no-compat-d237.md)；决策索引 [`../../todo/decisions.md`](../../todo/decisions.md)）；[`../../AGENTS.md`](../../AGENTS.md) 不变量 L13（禁止补丁式设计：旧字段/旧标记/旧权威源必须删除或显式改写为现行事实，历史只能在 ADR/证据/supersede 留痕中保留）；不变量 L10（提交带 `Decision:` / `Why:`）。
> **任务**：T-0033（mechanical）。本证据为 append-only 补录，**不**关闭 T-0033，**不**改变任何任务状态。

## 改写前后（革命式，非兼容）

| 项 | 改写前（过时残留） | 改写后（现行事实） |
|---|---|---|
| `agent-bindings.js:15` 注释 | `Four mutually exclusive honest states (mirrors agent-tools.js TOOL_STATE, kept local: I/O-free).` | `Locally authoritative four mutually exclusive honest states for the I/O-free resolver; aligned with ADR-0029 / team/tools.json / agent-tools-ui.js as applicable.` |
| 词汇权威归属 | 声称镜像 `agent-tools.js` 的 `TOOL_STATE`（已删模块） | 本地权威：四态由 I/O-free resolver（`agent-bindings.js` 自身）定义并导出 |
| 对齐对象 | 已删模块的旧常量（无现行引用） | ADR-0029 §5 / R21.1、`team/tools.json`（`uiModel.honestStatesTwoColumn` / `unresolvedToolId.reasonCodes` 闭集）与消费方 `agent-tools-ui.js` |

按 D-237 / L13：不保留“镜像已删除模块”的血统说明，不设兼容 shim、不保留双语义；“四态互斥、无第五态”作为现行语义保留，但不再挂在已删模块名下。仅改这一行注释；模块导出、`BINDING_STATE` 值、resolver 行为逐字节不变。

## 事实核验（本轮只读）

| 核验项 | 结果 |
|---|---|
| `agent-tools.js` 是否已删除 | 是（源码树仅存 `agent-tools-ui.js`；`tests/unit/t0024-agent-tools-display.test.ts` 的 T-0032 断言“superseded module is gone and no source or test imports it”通过） |
| `agent-tools-ui.js` 是否消费本地词汇 | 是（`import { BINDING_STATE, resolveAgentBindings } from './agent-bindings.js'`，四态分支 `PRESENT` / `EXPLICIT_NONE` / `UNKNOWN` / `FAILED`） |
| ADR-0029 四态语义 | §5 / R21.1：present / explicit-none / unknown / failed 互斥、无第五态；`unknown ≠ none`、`failure ≠ empty` |
| `team/tools.json` | `uiModel.honestStatesTwoColumn`：`mutuallyExclusive: true`、`fifthState: false`；`unresolvedToolId.closedVocabulary: true`（六码闭集）；`bindingModel.authoritativeSource` 已 MATERIALIZED（D-237 / T-0030） |
| `agent-bindings.js` 行数 | 203（改写前 203 → 改写后 203；仅改 1 行注释，未增减行） |

## 门禁（本轮亲跑，退出码均为 0）

| 门禁 | 命令 | 结果 |
|---|---|---|
| 验收 L1 | `pnpm test` | PASS（151 files / 1026 tests；含 `t0029-agent-bindings` 21、`t0031-agent-tools-ui` 21、`t0024-agent-tools-display` 5） |
| 验收 L0 | `pnpm typecheck` | PASS（exit 0） |
| 验收 L4 | `pnpm build` | PASS（exit 0；renderer contracts 复制完成） |
| check | `pnpm check` | PASS（exit 0；version / layout / granularity / src-layout / shared-navigation / role-contracts 均 OK；src-layout 报 24 项既有 G3/G6/G7 WARN，非本次引入，且未导致失败） |

## 边界

- 仅写两处：`src/desktop/renderer/shell/content/agent-bindings.js`（第 15 行注释）与本证据短注。
- 未改产品逻辑、CSS、测试、决策、`todo/`、任务状态、`team/`、ADR 正文、既有证据、索引或 AOCI 索引。
- 这是注释语义改写（L13 残留清理），不是产品实现证明；L5 真实 GUI 与 L6 用户点检未因此触发。
- T-0033 **未标记完成**；验收与关闭权不在本执行者。
