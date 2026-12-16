# REV-T-0031 / T-0032 / T-0033 — dev-reviewer verdict

```yaml
reviewer: "dev-reviewer"
task: "T-0031 / T-0032 / T-0033 (M2 tools UI, revolutionary legacy removal, L13 lineage rewrite)"
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
reasons:
  - "All eight requested checks confirmed against source, tests, config and evidence; no fatal contract/scope/evidence issue."
  - "Gates independently re-run by reviewer: pnpm check exit 0 (content/ direct .js = 10, G3 hard ERROR gone; 24 pre-existing G3/G6/G7 WARN only), pnpm test exit 0 (151 files / 1026 tests)."
evidence_refs:
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0031-tools-ui-m2.md"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0033-stale-lineage-comment-rewrite-d237.md"
  - "docs/design/0029-tool-registry.md (R10/R18/R20/R21.1-R21.3/R25)"
  - "team/tools.json"
  - "team/agent-bindings.json"
  - "src/desktop/renderer/shell/content/agent-tools-ui.js"
  - "src/desktop/renderer/shell/content/agent-bindings.js"
  - "src/desktop/renderer/shell/content/agent-detail-content.js"
  - "src/desktop/renderer/shell/shell.css"
  - "tests/unit/t0031-agent-tools-ui.test.ts"
  - "tests/unit/t0024-agent-tools-display.test.ts"
```

> 评审边界：本 verdict 为独立 dev 评审（M4 预置协议），**不替代**验收 L0–L6；不把自报当验收；**不关闭** T-0031 / T-0032 / T-0033。L5 真实 GUI 交互与 L6 用户点检仍 outstanding；T-0024 关闭按 D-222 仍无效。任务板复核：三条任务均仍为 `status: ready`（board.jsonl seq 70/71/72），无提前完成标记。

## 逐项核验（8 项）

| # | 检查 | 结论 | 依据 |
|---|---|---|---|
| 1 | `Tools.<组数>.<项数>` 左栏组数 + 全部去重叶子项、与选中无关 | **PASS** | `countTools`（agent-tools-ui.js:50-56）组数取 `groupModel(...).length`（粗组/atomic 各 1 组、细项归父组，:30-47），项数取 `new Set(view.leafIds).size`；`view.leafIds` 来自 resolver step 7（agent-bindings.js:152-169）对全部绑定项的 `expandsTo` 展开并按 id 去重。t0031 测试 pin D-234 派生例 `Tools.3.4`、双向绑定去重 `Tools.1.2`、细项归父 `Tools.1.1`、selection-independent（:26-57）。 |
| 2 | 双栏左组/右细项，右栏初始为空至选中 | **PASS** | `agentToolsUiMarkup` present 态只填 left、right 为空串（:68-83）；`onClick` 命中 `[data-tool-group]` 才由 `groupItemsMarkup` 填右栏（:194-202）；CSS `.agent-tools-columns{display:grid}` + `.agent-tools-right:empty{display:none}`（shell.css:948-949）。测试 pin 初始空右栏、点击后才出 `data-tool-id`（t0031:77-94）。 |
| 3 | 四态 + 六个闭集 reason code，未批准/已撤销文案互异且不含「未解析」 | **PASS** | `BINDING_STATE` 4 态（agent-bindings.js:16-21）、`REASON_CODE` 6 码（:24-31）、`REASON_STATE` 5 unknown + 1 failed（:34-41）；`BINDING_NOT_APPROVED`=「绑定未获批准」、`BINDING_REVOKED`=「绑定已撤销」（:44-51），均不含「未解析」。测试六码全覆盖 + 固定文案 + 四态互斥无第五态（t0031:116-166）。 |
| 4 | 高风险组审批由展开子项派生 | **PASS** | resolver step 7 展开粗组为细项，step 8 逐细项检查 `riskLevel==='high' && autoAuthorize!==true` 的 approvals（revoked→`BINDING_REVOKED`；无 approved+decisionRef→`BINDING_NOT_APPROVED`，:152-186）。测试 pin `chorus.decision` 未批→unknown/BINDING_NOT_APPROVED，批 `*.create` 后→present 且含 `*.create`/`*.wait`（t0031:168-177）。与 tools.json `groupToChildDerivation`/ADR R21.3(N1) 一致。 |
| 5 | 程序级只读浮窗五态、仅进程内、无重启持久化、无审批写入器/runtime-verified 声称 | **PASS** | 模块级单例 portal `if(app)return app` + `document.body.appendChild`（:106-113），`stop()` 只解绑本 pane 监听并 `hide()`、不移除 portal（:219-225）⇒ 进程内跨导航保持；无 `localStorage`/`sessionStorage`/`indexedDB`（测试 pin，t0031:189-197）⇒ 不承诺重启持久化（Q22 仍 OPEN）。五词汇 `POPOVER_STATE`（:7-9），hover/unpinned/pinned/minimized 走 `data-popover-state`，`resizable` 作为能力标记 `data-popover-resizable="true"` + CSS `resize:both`（:130-136，shell.css:954-955）——非第六态，证据已如实披露。详情体仅字段、`verification=declared（声明，非运行验证）`，无 approve/dispatch/writeFile/按钮（:99-104，测试 t0031:211-221）。注：当前仅 Tools 细项一个触发点接入；ADR R20 明确未来类型/触发点 OPEN，单例 portal 已满足程序级基础设施定位，非缺陷。 |
| 6 | legacy `agent-tools.js` 删除 + 覆盖迁移台账 + 无残留 import | **PASS** | 文件已不存在（`Test-Path`=false；content/ 直接 `.js`=10）；src/tests 全树扫描无 `content/agent-tools.js` / `from './agent-tools.js'` 引用，唯一命中是 t0024 的守卫断言本身与 ui 模块名子串（grep 复核）。t0024 收窄为 5 用例（2 保留行为 + 3 D-237 移除回归），18→5 净减 13 与 1039→1026 差额一致；证据 §9 逐项交代重定向/退役/4 项未逐字移植的弱覆盖，未声称等价。 |
| 7 | L13 过时注释血统改写 | **PASS** | `agent-bindings.js:15` 现为「Locally authoritative four mutually exclusive honest states for the I/O-free resolver; aligned with ADR-0029 / team/tools.json / agent-tools-ui.js as applicable.」，已无 `mirrors agent-tools.js TOOL_STATE`；f2c8878 diff 确认仅改该 1 行、文件仍 203 行、导出与 resolver 行为逐字节不变。 |
| 8 | 行预算 226/267/1995/249/203 与证据诚实 | **PASS** | 实测行数：agent-tools-ui.js=226、agent-detail-content.js=267、shell.css=1995、t0031 test=249、t0024 test=67、agent-bindings.js=203，全部满足预算（226≤300 / 267≤267 / 1995≤1995 / 249≤400 / 203≤300）。证据 append-only：§3 原 G3 FAIL 与「提交暂缓」保留、§6-§8 追加裁决与更正、§8 主动把 63→67 更正、§9 显式披露弱覆盖未逐字移植，无把提案写成现状、无把自报写成验收。 |

## 门禁复核（评审员独立亲跑，非采信自报）

- `pnpm check` → exit 0：`version / layout / granularity / src-layout / shared-navigation / role-contracts` 全 OK；`src-layout OK: 24 debt WARN（登记 12 项，G1–G9）`，其中 `src/desktop/renderer/shell/content 直接源码 10 > 软上限 6` 为 WARN（硬上限 10，未超）。**G3 硬错误已清零**，未改 `scripts/layout-debt.json`。
  - 说明 WARN 数 23（证据 §3，11 文件时 content/ 为 ERROR 不计入 WARN）→ 24（10 文件时转为软 WARN）与实测一致，证据口径自洽。
- `pnpm test` → exit 0：`Test Files 151 passed (151)` / `Tests 1026 passed (1026)`。
- typecheck/build：证据与三提交记录均报 PASS（exit 0）；本轮未重复执行，未见反证。

## 范围与提交纪律

- 三提交写域合规：f5b8939 仅触 `agent-tools-ui.js` / `agent-detail-content.js` / `shell.css` / `tests/unit` / evidence（+ 经 Lead 写域裁决 T-0032 删除 legacy 模块）；e07838b 仅追加 evidence §9；f2c8878 仅改 `agent-bindings.js:15` + 新增 evidence。三者均未改 `team/*`（本次任务）、ADR 正文、todo、任务状态、索引或既有证据原文。
- 三提交 message 均含 `Decision:` / `Why:`（不变量 L10）；删除为 D-237/L13 革命式替换，不留兼容 shim、未登记债务。
- 回归风险：无新增第五态、无伪造工具/批准、无 runtime-verified 提升、无审批写入器或执行门禁；残留仅为已披露的 4 项弱覆盖逐字断言（行为仍在源码，有较宽同类断言）与 Q22/Q23 开放参数——均非阻塞，不要求本轮返工。

**结论：approve（dev 评审通过）**。仍待：design-lead / visual-designer 评审、验收 L5 真实 GUI（hover→pinned/minimized、api.getWorkspaceFile 路径在打包环境可用性）与 L6 用户点检；三任务保持未关闭。
