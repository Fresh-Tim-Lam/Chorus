# T-0031 — M2 tools UI（双栏计数 + 程序级浮窗）

> schema: chorus/evidence-note/v1
> task: T-0031（M2 实现；**不是**审批写入器、执行门禁、L5/L6 验收或任务关闭）
> decisions: D-229 / D-230 / D-234 / D-236（并承接 D-233 / D-237）
> date: 2026-11-27
> status: implementation-written-gates-test-typecheck-build-green-**check-blocked-by-new-G3**-not-accepted
> design basis: `docs/design/0029-tool-registry.md` R17–R26；`team/tools.json` v2；`team/agent-bindings.json`；T-0029/T-0030 evidence

## 1. 实际写入（全部在派发写域内）

| 文件 | 内容 |
|---|---|
| `src/desktop/renderer/shell/content/agent-tools-ui.js`（新增，226 行） | 把 T-0029 只读 resolver 接入 Agent 概览 Tools 区：`buildToolsView` / `groupModel` / `countTools` / `countLabel` / `agentToolsUiMarkup` / `groupItemsMarkup` / `toolDetailMarkup` / `mountAgentTools`；单一进程级 portal 浮窗 `POPOVER_STATE`。 |
| `src/desktop/renderer/shell/content/agent-detail-content.js`（267 行，未增长） | import 由 `agent-tools.js` 改为 `agent-tools-ui.js`；概览区插入 `agentToolsPlaceholderMarkup()`；`mountAgentTools(element, agentId)` 一次挂载、`destroy` 时 `stopTool?.()`。 |
| `src/desktop/renderer/shell/shell.css`（1995 行，未增长） | 原 T-0024 tools CSS 块**原位替换**为双栏 grid + 右栏 `:empty` 隐藏 + 浮窗 `.agent-tools-popover`（`pointer-events:auto`、`resize:both`、minimized 隐藏 body）；沿用既有 base class。 |
| `tests/unit/t0031-agent-tools-ui.test.ts`（新增，248 行，21 tests） | pin 计数、双栏、六 reason code、四态互斥、浮窗五态、行预算。 |
| `tests/unit/t0024-agent-tools-display.test.ts`（修改） | 仅把已失效的 T-0024 **集成断言**改指新模块（纯函数与 CSS 旧断言保留）；T-0024 关闭按 D-222 仍无效。 |
| 本证据 | 实现痕迹（design trace，**不是**验收）。 |

未改 `team/*`、ADR、todo、任务状态、索引、`scripts/*`、既有证据；未新建子目录。

## 2. 需求逐条落地（可机器复核）

- **resolver 接线**：`mountAgentTools` 通过 `api.getWorkspaceFile` 只读读取 `team/agent-bindings.json` 与 `team/tools.json`，解析后交 `resolveAgentBindings`；读取失败落 `failed/READ_FAILED`，不伪造工具。
- **`Tools.<组数>.<项数>`**：`countTools` 组数 = `groupModel` 左栏组数（粗组/atomic 各 1，细项归父组）；项数 = `view.leafIds` 的 `Set` 去重大小（粗组按 `expandsTo` 全展开），与左栏选中无关。D-234 派生例 `primitive.read + chorus.evidence + chorus.task.create`（task.create 审批后）实测 `Tools.3.4`。
- **双栏**：`agentToolsUiMarkup` 产出 `agent-tools-left` / `agent-tools-right`；present 态右栏初始为空，仅点击 `[data-tool-group]` 后由 `groupItemsMarkup` 填细项。
- **四态/六码**：`unknown` 显示 `Tools.unknown` + reason，不显示 `Tools.0.0`；`explicit-none` 才是 `Tools.0.0`；`failed` 无数字。六码固定文案逐字复用 T-0029；`BINDING_NOT_APPROVED`=「绑定未获批准」、`BINDING_REVOKED`=「绑定已撤销」，均不含「未解析」。无第五态；`clicked` 归入 `unpinned`。
- **高风险组绑定审批派生**：直接消费 resolver 的 group→child 派生结果；测试 pin `chorus.decision` 未批 → `BINDING_NOT_APPROVED`、批 `*.create` 后 → `present` 且细项含 `*.create`/`*.wait`。
- **程序级浮窗**：模块级单例 portal（`if (app) return app`、`document.body.appendChild`），pane `stop()` 只解绑本 pane 监听、不移除 portal ⇒ 进程内跨导航保持；无 `localStorage` / `sessionStorage` / `indexedDB` ⇒ 不承诺进程重启持久化。`resizable` 为能力标记（`data-popover-resizable="true"` + CSS `resize:both`），非第六态。
- **只读、不越权**：详情体仅声明字段；无审批按钮、写入器、执行/派发门禁；`verification` 只显示 `declared（声明，非运行验证）`，不产生 runtime-verified 声称。

## 3. 门禁结果（执行者自报，**须 Lead 复跑**；验收 L0–L6 不因自报通过）

| 命令 | 结果 |
|---|---|
| `pnpm test` | PASS — 151 files / 1039 tests（1018 既有 + 21 本任务） |
| `pnpm typecheck` | PASS |
| `pnpm build` | PASS |
| `pnpm check` | **FAIL（新增，非环境性）** — `ERROR [G3] src/desktop/renderer/shell/content 直接源码 11 > 硬上限 10`；其余 version/layout/granularity/shared-navigation/role-contracts 通过，23 条 G3/G6/G7 WARN 为存量债务。 |

**根因**：`content/` 原有 10 个直接 `.js`，新增 `agent-tools-ui.js` 成第 11 个，触发 `scripts/src-layout-core.mjs:139` 的非模块根硬上限 10。行预算（L12）全部满足：226≤300 / 267≤267 / 1995≤1995 / 248≤400；此 FAIL 与行数无关。

**未自行修复的原因**：派发写域明确为「Write only: agent-tools-ui.js / agent-detail-content.js / shell.css / tests/unit / evidence/…」。消除该 ERROR 需要删除已被取代的 `content/agent-tools.js`（或把它移入带五段 README 的子目录并改测试引用），或改 `scripts/layout-debt.json`；两者都在写域之外，且「新违规必须清零」不允许把新违规登记为债务。已就此向父 agent 请求写域裁决，**提交暂缓**，不让失败状态落地。

**环境备注**：本轮 `node_modules/electron` 为指向 `.pnpm/electron@44.7.0` 的正常符号链接、`electron.d.ts` 存在，未复现 T-0029 记录过的 harness shim 污染；无需 `pnpm install --offline --frozen-lockfile --ignore-scripts`。

## 4. 明确未做 / 不得误读

- 未关闭 T-0031、未改任务状态；评审与验收 L0–L6（尤其 L5 真实 GUI、L6 用户点检）仍待办；评审通过 ≠ 验收通过。
- T-0024 的 L6 关闭按 D-222 仍无效；本证据不构成 tools 批注关闭依据。
- 未写入任何 agent 绑定或批准、未提升任何 `verification` 为 runtime-verified、未实现审批写入器或执行门禁。
- 权威 store 当前 `agents={}`：真实 agent 在 GUI 中解析为 `unknown + BINDING_ABSENT`，双栏右栏显示原因而非空 chips。
- Q22（进程重启持久化）、Q23（审批执行者与写入者分工）仍开放；本实现不选边。

## 5. 剩余风险

- **G3 硬上限（阻塞）**：需写域裁决后清除，否则 `pnpm check` 不绿。
- 只读加载依赖 `api.getWorkspaceFile('team/*.json')`；若运行时 workspace 根不含 `team/`（如打包安装目录），诚实落 `failed/READ_FAILED`，不会冒充 present——但真实 GUI 需 L5 验证该路径可用性。
- 浮窗 hover→pinned/minimized 的交互只在源码层与断言层验证（vitest node 环境无 DOM）；L5 真实 GUI 交互与 L6 用户点检未做。

## 6. 追加纠错（append-only）：Lead 写域裁决 + 革命式移除旧模块（2026-11-27）

> 本节**只追加**，不改写上文 §1–§5：当时的 G3 FAIL 与「提交暂缓」按现场如实保留，最终状态以本节及 §7 为准。
> 依据：Lead verdict `scope-expanded`（`team/dispatch-log.jsonl`，T-0031）+ 新任务 T-0032（`.chorus/tasks/board.jsonl` seq 71）；D-237 / 不变量 L13「不做兼容，一律革命式」。

- **裁决**：Lead 选 A——删除已被取代的 `src/desktop/renderer/shell/content/agent-tools.js`，不登记债务、不留兼容 shim；写域相应扩展到该 legacy 文件。
- **实际移除**：删除 legacy 模块本体；`tests/unit/t0024-agent-tools-display.test.ts` 收窄为「D-204..D-220 保留行为 + 无残留 import + 行预算 + 证据血统」回归，其 role-owned 纯函数用例由 `t0029-agent-bindings.test.ts` + `t0031-agent-tools-ui.test.ts` 覆盖。
- **CSS 同步去兼容**：`.agent-tool-detail` 直接写 `pointer-events: auto; resize: both; overflow: auto`，删除 T-0024 遗留的 `pointer-events: none` 与 `.agent-tools-popover` 覆盖规则；shell.css 仍为 **1995 行**（原位替换，未增长）。
- **无残留 import**：`src/` 与 `tests/` 中不存在对已删模块的 import（回归测试逐文件扫描断言）。
- **G3 清除**：`content/` 直接 `.js` 源码由 11 回落至 10（≤硬上限 10），未改 `scripts/layout-debt.json`。
- **边界不变**：T-0031 / T-0032 **均未标记完成**；评审（dev / design-lead / visual-designer）与验收 L0–L6 仍待办；T-0024 关闭按 D-222 仍无效；未写绑定/批准、未升 verification、未实现审批写入器或执行门禁。

## 7. 追加纠错（append-only）：写域裁决后门禁复跑结果（2026-11-27）

> 本节只追加复跑事实；§3 的原始 FAIL 行按 append-only 纪律保留，最终门禁状态以本节为准。

- **写域裁决后 Lead/执行者复跑（四门全绿）**：`pnpm test` PASS — 151 files / 1026 tests（T-0024 18 个 role-owned 用例被 5 个保留/移除回归用例替换）；`pnpm typecheck` PASS；`pnpm build` PASS；`pnpm check` PASS（G3 hard ERROR 清零；`src/desktop/renderer/shell/content` 现为 10 个直接 `.js`，仅触发既有的软上限 6 WARN，无新违规、未改 `scripts/layout-debt.json`）。
- **归因**：§3 的 `pnpm check` FAIL 是**我新增第 11 个直接源码文件触发的 G3 硬上限**，非环境性、非 electron shim；经 Lead 写域裁决后按 D-237/L13 革命式移除死模块消除，未登记债务、未保留兼容 shim。本轮 `node_modules/electron` 类型正常，未复现 T-0029 的 harness shim 污染。
- **最终行预算**：`agent-tools-ui.js` 226≤300；`agent-detail-content.js` 267≤267；`shell.css` 1995≤1995；`t0031-agent-tools-ui.test.ts` 249≤400；`t0024-agent-tools-display.test.ts` 63≤400（存量只缩不增）。
- **结论边界不变**：自报不算验收（L2/L3）；R1/设计/视觉评审与验收 L5（真实 GUI）、L6（用户点检）仍 outstanding；**T-0031 / T-0032 均未在任务板标记 complete**；T-0024 关闭按 D-222 仍无效。

## 8. 追加纠错（append-only）：§7 行数更正（2026-11-27）

- §7 中 `tests/unit/t0024-agent-tools-display.test.ts` 的「63 行」为陈旧计数，从最终产物重新计数实际为 **67 行**（仍 ≤400）；其余行数（226 / 267 / 1995 / 249）不变，预算结论不变。本节仅更正该事实，不改产品代码、测试、CSS 或任务状态。

## 9. 追加（append-only）：Coverage 迁移逐项交代与残留项（2026-11-27）

> 本节只追加事实、不改写 §1–§8；对应派发 action 1「不得静默丢弃 coverage」。T-0031 / T-0032 仍未标记 complete。

- **基线差额**：`tests/unit/t0024-agent-tools-display.test.ts` 在 HEAD 有 18 个用例，现为 5 个（2 个 D-204..D-220 保留行为原样留存 + 3 个 D-237/L13 移除回归），净减 13；与 §3 自报 1039 用例、本次 `pnpm test` 实测 1026 用例的差额一致。新增 `t0031-agent-tools-ui.test.ts` 21 个用例；`t0029-agent-bindings.test.ts` 21 个用例为 M1 resolver 基线，未在本次改动中删减。
- **已定向到权威模块（行为仍有效）**：四态互斥/unknown≠none → `t0031`「four states are mutually exclusive and there is no fifth state」；PRESENT/显式 none/失败的数字语义 → `t0031`「D-234 count semantics」与「explicit-none is Tools.0.0；unknown and failed carry no numeric count」；非 present 态无 `data-tool-id` → `t0031`「never emits clickable tool items in a non-present state」；详情只读无审批/调用/派发 → `t0031`「the detail body is read-only」；portal/teardown → `t0031`「single process-level portal that survives pane teardown」与 pane wiring 用例；opaque/fixed/z-index 42 → `t0031` CSS pin 用例；行预算 → `t0031`「line budgets」（CSS 上限从 1998 收紧到 1995）。
- **随角色自持模型退役（旧签名不再有对应行为，非静默丢弃）**：`resolveToolsView(tools, loadState)` / `agentToolsMarkup(tools)` / `toolDetailFields()` 的「调用方直接传 declared 数组」入口随 `agent-tools.js` 删除；现行入口为 `buildToolsView(agentId, { store, registry, loadState })` + `agentToolsUiMarkup(view, registry)` + `toolDetailMarkup(tool)`，数据只来自权威 `team/agent-bindings.json` 与 `team/tools.json`。旧「name 缺失退化 stable id」与「详情 5 字段齐全」的字面断言不再针对独立 `toolDetailFields()` 导出；等价字段仍由 `toolDetailMarkup` 的 `shown()` 给出（`未记录`），但无逐字 pin。
- **未逐字移植的弱覆盖（如实披露，不声称等价）**：`未声明可调用 tools` 精确串、`thinking/计划` 禁词、`<script>` 转义精确串、`Overview panel only` 放置顺序四项未在新测试中逐字复现；对应行为仍存在于 `agent-tools-ui.js` / `agent-detail-content.js` 源码，且有较宽的同类断言（非 present 无按钮、只读详情、单次挂载、CSS pin）。逐字恢复属独立加测，不在本次写域裁决内。
- **残留注释（已上报 Lead 并排队）**：`src/desktop/renderer/shell/content/agent-bindings.js:15` 仍有历史注释 `mirrors agent-tools.js TOOL_STATE`；无运行时 import，不构成兼容 shim 或双语义，且该文件不在 T-0031/T-0032 写域。Lead 已以 `a5997a7 chore(tasks): queue stale lineage comment rewrite` 排队独立改写；本提交不动该文件。
