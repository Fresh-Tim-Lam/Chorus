# T-0023 实现证据 — D-220 历史下拉项 hover 只读详情悬浮小窗

> **用途**：先登记 D-220 的**精确字段映射**（实现前约束伪造），再登记实现提交、哈希、门禁与未决风险（append-only）。
> **用户原话**：`要求下拉后在选项悬停能够看到悬浮小窗显示各种详细的信息（具体看类的设计……）`（`ann-mwvzqi4i-3fc3ec2c`，2026-11-25 18:38，D-220）。
> **关联**：[`README.md`](README.md)、[`annotation-history-hover-detail-d220.md`](annotation-history-hover-detail-d220.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-204..D-220。
> **状态**：字段映射先行登记；实现提交与门禁在本文后段追加。**T-0023 未标记 complete**，批注保持 open。

## 职责

历史下拉打开后，鼠标悬停（或键盘聚焦）某个历史选项，显示**只读**详情悬浮小窗。小窗只呈现 `/api/commands` 已返回的 `CommandRecord` / `CommandResult` 可证字段；任何契约中不存在的字段（模型思考链、工具调用、猜测的 session 内容）一律不生成。

## 边界（数据来源唯一事实源）

`GET /api/commands` 由 `src/daemon/http/api.ts` 把 `.chorus/commands.jsonl` 的 `CommandRecord` 与 `.chorus/command-results.jsonl` 的 `CommandResultRecord` 按 `commandId` 合并为：

```
CommandRecord  = { id, text, actor, status:'pending', ts, channel }
CommandResultRecord | null = { commandId, status:'running'|'completed'|'failed', attempt?, startedAt, completedAt?, durationMs?, sessionId?, result?, finishReason?, resumed?, resumeReason?, route?, slowReview?, slowLeaderStatus?, slowLeaderDissent?, truncated?, error?:{ category, name, message } }
```

该合并对象即 hover 小窗的**唯一输入**。小窗不读取事件日志、session 文本或任何其它来源；绝不把缺省值伪装成真实记录。

## 精确字段映射（实现前登记）

小窗字段固定为 8 行，顺序如下；`label` 为界面文案，`source` 为取值表达式，`transform` 为变换，`absent` 为字段缺失时的显示。所有值都经 HTML 转义。

| # | 界面 label | source（合并命令对象上的路径） | transform | absent（字段缺失/空） |
|---|---|---|---|---|
| 1 | `id` | `command.id` | `String()` | `未记录` |
| 2 | `status` | `command.result.status ?? command.status` | `String()` | `未记录`（两者都没有时；**不**默认成 `pending`） |
| 3 | `时间` | `command.ts` | 与详情区一致的 `formatTime`（`zh-CN`, 24h）；无效值归一 | `未记录` |
| 4 | `actor` | `command.actor` | `String()` | `未记录` |
| 5 | `命令摘要` | `command.text` | 原样字符串；超过 120 字符取前 120 + `…`（省略号显式表示截断） | `未记录` |
| 6 | `结果摘要` | `command.result.result`（string，或 object.message）→ 否则 `command.result.error.message` | 原样字符串；同样 120 字符截断 + `…` | `未记录`；**不**对任意对象做 `JSON.stringify` 冒充摘要 |
| 7 | `错误类别` | `command.result.error.category` | `String()`；仅在 `error` 对象存在时读 | `未记录` |
| 8 | `耗时` | `command.result.durationMs` | 仅 `typeof === 'number'` 时显示 `${n} ms`（含 `0`） | `未记录` |

### 明确不展示 / 不伪造

- **不展示** `finishReason` / `route` / `sessionId` / `attempt` / `slowReview*` / `resumed*` / `truncated` 等虽然真实存在但不在 D-220 许可列表的字段。
- **不生成** 模型思考链、工具调用、子 agent 名单、进度百分比、推测的时间或任何“看起来像详情”的占位文本。
- `未记录` 是唯一的缺省文案；不使用 `—` / `unknown` / 空串来混入真实字段。
- 摘要的 `…` 只表示“原文更长”，不添加原文中没有的内容。
- hover **只读**：不触发 `selectArchive`、不改当前命令、不改 composer、不滚动页面，保留一屏一命令与自然回复流。

## 依赖

`src/desktop/renderer/shell/content/agent-detail-content.js`（导出纯映射函数 + 悬浮小窗 markup + portal hover 生命周期）、`src/desktop/renderer/shell/shell.css`（fixed overlay / 不透明背景 / `pointer-events:none`）、`tests/unit/t0023-history-hover-detail.test.ts`。

## 设计取舍

| 项 | 值 |
|---|---|
| 内部实现 | 内部类名/结构自选；采用独立 `detailPortal` + 单个复用节点，`position:fixed` 锚定被 hover 行，右置优先、空间不足左置，并做视口夹取 |
| 只读保证 | 小窗无 button/input/`data-archive-command`，CSS `pointer-events:none`，不会截获 hover 或点击 |
| 生命周期 | `mouseover`/`focusin` 显示；`mouseout`/`focusout`、关闭菜单、选中历史行、轮询重渲染、视口变化、tab 切换、destroy 均隐藏 |
| 不透明背景 | `background: var(--color-bg-raised)`（D-208 已证明为不透明 hex token），z-index 41 高于菜单 40 |
| 回退 | revert 实现提交即可；小窗是加法，不改变既有 DOM 层级 |

## 约束

保留 D-204..D-219：历史栏只在会话页签、菜单仍是 portaled overlay、背景不透明、结果自然铺开且整页签滚动、自然回复流、一屏一命令。CSS 行数保持 ≤2060（L12 棘轮，只减不增）。不关闭任何任务或批注；评审（dev/design/visual）、L5 真实 GUI 与 L6 用户点检仍待 Lead 裁决。

## 实现与门禁（提交后追加，append-only）

> 本节在实现提交 `066317eb92d3f00ff2f6928e802cbde3a03cd5bf` 之后追加；上方字段映射在该提交中已随代码落地，早于或同步于实现。

### 实现锚点

| 项 | 值 |
|---|---|
| 实现提交（短 / 完整） | `066317e` / `066317eb92d3f00ff2f6928e802cbde3a03cd5bf` |
| 提交标题 | `feat(ui): show read-only command detail on history hover (D-220)` |
| `Decision:` / `Why:` | 均在提交正文：只读 hover 小窗、8 字段白名单、缺省 `未记录`、独立 detail portal、hover 不改命令/composer、CSS 2059 行；理由见提交 message |
| 提交范围 | 5 文件：`agent-detail-content.js` + `shell.css` + 新测试 + 本证据与 README 索引；**未**暂存任何其它 agent 的未提交文件 |
| `src/desktop/renderer/shell/content/agent-detail-content.js` | `108579f93e30ca6fb5fd55f7b8640782136106fc03b7e21777cb9f16cc76cd95`（300 行，L12 ≤300，无余量） |
| `src/desktop/renderer/shell/shell.css` | `febf9f644aa92751edac2dfb33d0e4106e585b3251cb3577dd44a977fff8a2b1`（**2059 行**，较 2060 基线 −1；L12 只许减不许增） |
| `tests/unit/t0023-history-hover-detail.test.ts` | `d2922eef979fe59501658ed9e2269cae1de5501cc90ff7f8e3aa4006ea9f9e62`（163 行，≤400；16 个测试） |
| 证据文件本身 | 追加前（实现提交内版本）`3eed712c7f0e87a1af63f0a41c9b5b0cdaf82926c90031d50d472ded07d9f222`；追加后哈希自然变化 |

- **实现要点**：`historyDetailFields(command)` 是纯映射，返回固定顺序 8 行 `{label,value}`；`historyDetailMarkup(command)` 生成 `role="tooltip"` 的裸 `div`，无 button/input/`data-archive-command`，所有值经 `escapeHtml`。`mountLeadSession` 内新增独立 `detailPortal`，`placeDetail(row)` 按 `data-archive-command` 在 `currentCommands` 中查真实记录并定位（右置优先、越界左置、视口夹取），`hideDetail()` 在 row leave / focusout / `closeHistory` / 轮询重渲染 / resize+scroll / destroy 时清空。
- **只读保证**：hover 处理函数不含 `selectArchive` / `startPolling` / `input.value`；CSS `pointer-events:none` 使小窗不截获 hover 或点击；`detailPortal` 与 `portal.replaceChildren(menu)` 互不干扰，不会残留重复节点。
- **保留约束**：历史栏仍仅会话页签可见（`historyAllowed` + `hidden`），菜单仍 portaled 且 `background: var(--color-bg-raised)` 不透明，结果仍为窗格级裸节点、无内部滚动、整页签滚动；`selectArchive` 仍只替换单个当前命令（一屏一命令）。

### 门禁结果（亲跑输出，提交前产品代码与测试已稳定）

| 门禁 | 结果 | 摘要 |
|---|---|---|
| 定向 `pnpm exec vitest run tests/unit/t0023-history-hover-detail.test.ts` | **PASS** | 1 文件 / 16 测试通过，退出码 0 |
| `pnpm test` | **PASS** | 147 文件 / 973 测试通过（基线 146/957；+1 文件 / +16 测试），退出码 0 |
| `pnpm typecheck` | **PASS** | `tsc -p tsconfig.json --noEmit` 无诊断，退出码 0 |
| `pnpm build` | **PASS** | `tsc` + `copy-renderer-contracts.mjs` 成功，退出码 0；未产生额外产品文件差异 |
| `pnpm check` | **PASS** | version / layout / granularity / src-layout / shared navigation / role-contracts 全通过；24 项既有 WARN（G3:19 G6:4 G7:1）未新增 |
| `git diff --check`（仅本任务 5 文件） | **PASS** | 无输出，退出码 0 |

### 新增聚焦测试钉住的约束

1. **数据映射**：8 个字段与顺序逐项 pin；`result.status` 优先于 `command.status`；失败命令读取 `error.category` 与 `durationMs`（含 `0`）；object `result.result` 只取 `.message`，不 `JSON.stringify` 整个对象。
2. **无伪造**：空记录 8 项全为 `未记录`，序列化结果不含 `thinking` / `tool` / `unknown` / `—`；不沿用 `statusOf()` 的 `pending` 缺省；摘要截断只用前 120 字符 + `…`。
3. **只读 markup**：单一 `role="tooltip"` 节点、8 行字段、无交互控件与选择钩子，记录文本被 HTML 转义。
4. **hover show/hide**：`mouseover`/`focusin` 显示、`mouseout`/`focusout`/关闭/重渲染/视口变化/destroy 隐藏；hover 分支不含 `selectArchive`；独立 portal 不被菜单 `replaceChildren` 影响。
5. **CSS 与保留约束**：popover `position:fixed` / `z-index:41` > 菜单 `40` / 不透明 `--color-bg-raised` / `pointer-events:none`；`shell.css` ≤2060 行；菜单 portaled、历史栏会话限定、结果无内部滚动。

### 约束 / 剩余风险

- **T-0023 未标记 complete**：D-220 只授权实现，不等于验收；批注保持 open，需 dev-reviewer、design-lead、visual-designer 评审与 L5（真实 GUI）/ L6（用户点检）后由 Lead 裁决。本实现未复用任何旧任务的 approve。
- **未做真实 GUI / DOM 验证**：本环境无 DOM harness，结论来自导出 markup、源码与 CSS 静态 pin，非截图或像素实测。需在 GUI 点检：hover 是否即时出窗、移出/关闭/Escape/切页签是否立即隐藏、小窗是否遮挡菜单行或截获点击、长文本是否按 120 字符截断且换行、无结果命令是否显示 `未记录` 而非异常。
- **定位为 CSS/JS 语义推断**：右置/左置回退与视口夹取基于 `getBoundingClientRect()` 与 `offsetWidth/Height`，未在真实多屏/窄窗中实测；L5 若发现越界，应另立决策检查定位策略，不在本任务内扩大写域。
- **JS 行数无余量**：`agent-detail-content.js` 恰好 300 行（L12 上限），后续同类改动需先拆分职责或压缩，不可直接追加。
- **只读边界**：`result.result` 为对象时仅读 `.message`；其它真实字段（`finishReason`/`route`/`attempt`/`slowReview*` 等）虽存在但不在 D-220 许可列表，故不展示——如用户后续要求“更多信息”，需新决策扩展白名单并重做证据映射。
- **非 Lead Agent**：无历史命令，hover 行为不触发；既有错误态与过程读取逻辑未改。

**Decision:** 以 `066317e` 实现 D-220 的最小可逆 hover 只读详情，并把精确字段映射、门禁与风险以 append-only 证据登记；不关闭任何任务或批注，不暂存他人写域文件。

**Why:** 用户把内部实现留给我们但明确要 hover 小窗；先把字段白名单写入证据可防止伪造模型思考链。证据中的提交哈希只能在提交后取得，按同目录 T-0021 先例分两次提交，保证事实源自洽且可回溯。
