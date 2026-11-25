# T-0004 实现证据 — ann-mwvj9rxt-126a894a / D-199 历史列表置顶与下拉按钮

> **用途**：登记 T-0004 的提交、源文件哈希、门禁结果与未决风险（append-only）。
> **关联**：[`README.md`](README.md)、[`annotation-ann-mwvj9rxt.md`](annotation-ann-mwvj9rxt.md)、[`../../docs/design/0024-agent-session-detail.md`](../../docs/design/0024-agent-session-detail.md)。
> **记录时间**：2026-11-25T11:04:11.2047897+08:00。
> **状态**：实现已提交；T-0004 **未完成**（未标记 complete，批注保持 open，待 dev-reviewer / 用户点检）。

## 职责

记录“历史列表放到 agent-command-list 区域顶部、默认收起、一个按钮下拉、点击历史行仍切换当前命令详情”这一布局变更的可证结果。

## 边界

只改布局与列表模板，不改视觉风格；主区仍是一屏一命令（D-196/T-0002），不伪造过程事件。不写 `evidence/DESKTOP-IME-001/**`（写域外）。

## 依赖

`src/desktop/renderer/shell/content/agent-detail-content.js`、`src/desktop/renderer/shell/shell.css`、`tests/unit/ui38-agent-session.test.ts`。

## 设计取舍

提取 `commandListMarkup(current, older)` 作为列表模板唯一来源：`<details class="agent-command-archive">` 作为**第一个子节点**位于当前命令详情之前；无 `open` 属性 ⇒ 默认收起；唯一 `<summary>` 即单一 dropdown 按钮；历史行仅改 `selectedCommandId` 后重渲染单个详情，主区语义不变。

## 提交与哈希

| 项 | 值 |
|---|---|
| 实现提交（短） | `25b8b9e` |
| 实现提交（完整） | `25b8b9ead0afdf4e0b604fe45b2b19802fc327d3` |
| 提交标题 | `feat(ui): move T-0004 history dropdown to top of agent-command-list` |
| `src/desktop/renderer/shell/content/agent-detail-content.js` | `e24b5bfe81e703d07c96477a8a7cb498e5a9bbb763eea2db20098fa3c0fc769d` |
| `src/desktop/renderer/shell/shell.css` | `27806dfde41ae51b22bb21f10f60942994f288a25aa3764a486bcf595e25e97e` |
| `tests/unit/ui38-agent-session.test.ts` | `93dc9470f862614246c9c6b7b3ab670481074547f117823ed8c7bb280ab0461c` |

> 基线核对：`git show 25b8b9e^:src/desktop/renderer/shell/content/agent-detail-content.js`（即 `fca462a`）的 SHA-256 为 `9c14d9a1…`，与 D-198 报告一致；当前哈希 `e24b5bfe…` 仅因本任务合法产品代码变更而改变。
> 修正记录：证据初稿曾把并发提交 `f2ddcc5`（父 agent 的 `decision(ui): preserve IME baseline hash snapshot`）误记为实现提交，已按 `git log` 更正为 `25b8b9e`。

## 门禁结果（亲跑输出）

| 门禁 | 结果 | 摘要 |
|---|---|---|
| `pnpm test tests/unit/ui38-agent-session.test.ts` | **PASS** | 4/4 测试通过（含新增 T-0004 聚焦测试） |
| `pnpm test` | **FAIL（1 项，非本任务测试）** | `tests/unit/desktop-ime-001-selectors.test.ts:18` 的 D-198 哈希钉失败；其余 136 文件 / 913 测试通过 |
| `pnpm typecheck` | **PASS** | `tsc -p tsconfig.json --noEmit` 无输出 |
| `pnpm build` | **PASS** | `tsc` + `copy-renderer-contracts.mjs` 成功 |
| `pnpm check` | **PASS** | version / layout / granularity / src-layout / NAV1–NAV11 / role-contracts 全通过；24 项既有 WARN 未新增 |

### 唯一失败的根因（不得隐藏）

`tests/unit/desktop-ime-001-selectors.test.ts` 读取 `evidence/DESKTOP-IME-001/report.json` 的 `sourceHashes`，断言 `agent-detail-content.js` 的 SHA-256 仍为 `9c14d9a1…`（D-198 记录“诊断未改产品代码”）。T-0004 合法修改该文件后哈希变为 `e24b5bfe…`，因此该钉 stale。`evidence/DESKTOP-IME-001/report.json` 不在本任务写域；放宽该测试会把真实门禁变成假通过（L6），故未修改二者。已即时上报父 agent；Lead 以 **D-200** 决定保留 D-198 报告快照不变，改由该测试把 pin 与基线 commit `df33996` 的对应文件内容比对（`tests/unit/desktop-ime-001-selectors.test.ts`）。该修复已由 Lead 派给另一 agent，不属于本任务写改范围。

## 新增测试钉住的约束

1. `markup.startsWith('<details')` 且 archive 出现在 `data-command-id=` 之前 ⇒ 历史元素为 `agent-command-list` 首子节点；
2. `<details>` 无 `open` ⇒ 默认收起；
3. 全串仅 1 个 `<summary>`，且有 `data-testid="agent-command-history-toggle"` ⇒ 单一 dropdown 按钮；
4. 历史行带 `data-archive-command`，源码含 `selectedCommandId = target.getAttribute('data-archive-command')` 与 `renderCommands(currentCommands)` ⇒ 点击历史行切换当前命令详情；
5. 主区仅 1 个 `class="agent-command"`（当前命令）⇒ 一屏一命令未被破坏。

## 约束 / 剩余风险

- **未完成**：T-0004 未标记 complete；`annotation-ann-mwvj9rxt.md` 保持 open，待 dev-reviewer 验收与用户点检（验收 L5/L6）。
- **门禁未全绿**：`pnpm test` 因跨任务 stale hash pin FAIL（根因与上；D-200 修复由另一 agent 处理，本任务未覆盖）。
- 无 DOM 环境（未引入 jsdom/happy-dom）：结构断言基于导出纯函数 `commandListMarkup()` 的真实输出，点击行为断言基于源码 wiring；未在真实 GUI 中验证视觉结果。
- 设计文档要求“新布局前完成 design-lead / visual-designer 审阅”，未在本次实现中确认完成。

---

## 追加：D-200 基线钉修复与全门禁复核（2026-11-25T11:06:19.7917485+08:00）

> append-only：上方记录保留原样；本节以 D-200 裁定的基线比对法关闭 stale hash pin 失败，不重写历史、不编辑 `evidence/DESKTOP-IME-001/report.json`。

### 提交

| 项 | 值 |
|---|---|
| 修复提交（短） | `450d71f` |
| 修复提交（完整） | `450d71fe3b2b5e2fa58f187999c14e90fc47e720` |
| 提交标题 | `test(ui): verify IME baseline pin against df33996 per D-200` |
| Decision | `tests/unit/desktop-ime-001-selectors.test.ts` 改为比较 `git show <report.head>:<file>` 的基线 blob 字节（D-198 基线提交 `df33996a7e781af85005bbb97af7946c7b61fcda`），不再读工作树；报告与 pin 均不改。 |
| Why | T-0004 合法修改 `agent-detail-content.js` 使工作树哈希变为 `e24b5bfe…`，D-200（f2ddcc5）裁定诊断期快照仍权威；改报告或放宽断言会把真实门禁变成假通过（L6）。 |

### 更正（不改写上方记录）

上方「实现提交（完整）」误填为 `f2ddcc5a4ebdc0df0a26a44eb0b511e258c620a3`（那是 D-200 决策提交）；实现提交 `25b8b9e` 的完整哈希应为 `25b8b9ead0afdf4e0b604fe45b2b19802fc327d3`。

### 源文件哈希（SHA-256，修复提交后工作树）

| 文件 | SHA-256 |
|---|---|
| `src/desktop/renderer/shell/content/agent-detail-content.js` | `e24b5bfe81e703d07c96477a8a7cb498e5a9bbb763eea2db20098fa3c0fc769d` |
| `src/desktop/renderer/shell/shell.css` | `27806dfde41ae51b22bb21f10f60942994f288a25aa3764a486bcf595e25e97e` |
| `tests/unit/ui38-agent-session.test.ts`（T-0004 聚焦测试） | `93dc9470f862614246c9c6b7b3ab670481074547f117823ed8c7bb280ab0461c` |
| `tests/unit/desktop-ime-001-selectors.test.ts`（D-200 基线钉） | `4cafe8bdb0c9e24c2103b346a67e0b215f5a5352a1d3c33f2505d0cbe1ddea81` |
| 基线复核 `git show df33996:<file>` | `dev-annotator-template.js` = `c9524c8f…`、`agent-detail-content.js` = `9c14d9a1…`，与 `report.json` 的 `sourceHashes` 逐项一致 |

### 门禁结果（全绿，亲跑输出）

| 门禁 | 结果 | 摘要 |
|---|---|---|
| `pnpm exec vitest run tests/unit/desktop-ime-001-selectors.test.ts tests/unit/ui38-agent-session.test.ts` | **PASS** | 2 文件 / 9 测试通过（含 D-200 基线钉与 T-0004 聚焦测试） |
| `pnpm test` | **PASS** | 137 文件 / 914 测试通过，退出码 0 |
| `pnpm typecheck` | **PASS** | `tsc -p tsconfig.json --noEmit` 无输出，退出码 0 |
| `pnpm build` | **PASS** | `tsc` + `copy-renderer-contracts.mjs` 成功，退出码 0 |
| `pnpm check` | **PASS** | version / layout / granularity / src-layout / NAV1–NAV11 / role-contracts 全通过；24 项既有 WARN（G3/G6/G7）未新增，退出码 0 |

### 约束 / 剩余风险

- **T-0004 未标记 complete**：批注 `ann-mwvj9rxt-126a894a` 保持 open，待 dev-reviewer 验收与用户点检（验收 L5/L6）。
- 无 DOM 环境：结构断言基于导出纯函数 `commandListMarkup()` 的真实输出与源码 wiring，未在真实 GUI 中验证视觉结果。
- 设计文档要求“新布局前完成 design-lead / visual-designer 审阅”，未在本任务中确认完成。
- D-198 报告 `sourceHashes` 仍为诊断期快照（未改，符合 D-200），其 `head` = `df33996` 与基线钉一致。
