# T-0018 — 按 D-216 隐藏声明式 detail-edges（实现证据）

> **用途**：登记 D-216「有真实数据源前隐藏 Agent 详情入边/出边」的实现产物、行数/哈希、门禁与未决风险；append-only，不关闭任务或批注。
> **时间 / owner / 任务**：2026-11-25，dev-implementer，T-0018（派见 `team/dispatch-log.jsonl` 的 T-0018 `lead-spawn`，mode=mechanical）。
> **决策**：[`../../todo/decisions.md`](../../todo/decisions.md) D-216（用户拍板 2026-11-25）；[`../../docs/design/0028-agent-detail-edges-semantics.md`](../../docs/design/0028-agent-detail-edges-semantics.md)「决策落地：D-216」（ADR-0028 把当前边记为 declared 示意数据，非运行时/协议数据）。
> **原话 / 上游证据**：[`user-annotations-2026-11-25-1608.md`](user-annotations-2026-11-25-1608.md) `ann-mwvujt9t-99d06c58`；[`annotation-d212-edge-semantics.md`](annotation-d212-edge-semantics.md)；[`d215-d218-rulings-applied.md`](d215-d218-rulings-applied.md)。
> **状态**：已实现并提交；**T-0018 未标记 complete**，D-212 批注、L5/L6 与评审仍待 Lead 收口。

## 职责 / 边界

只做一件事：把 Agent 详情概览里的 `div.detail-edges`（入边/出边）从 DOM 模板移除，并删掉随之失效的 `.detail-edges` / `.detail-edge*` 样式。

- **隐藏而非否定**：`buildAgentDetail()` 仍返回 `ARCHITECTURE_SOURCE = 'declared'` 的示意边数据（`incoming` / `outgoing`）；仅不在详情概览渲染。不写「无 / 没有关系」，不放占位，也不放「declared · 示意 · 非实时」标签——按 D-216「先隐藏比打标签更干净」。
- **不动数据源**：不接注册表、不接 0016 团队架构投影、不接协议库；示意边仍存在于 `architecture-catalog.js` 与架构页，ADR-0028「当前事实」继续成立；无真实源前隐藏不等于 Agent 没有关系。
- **写域**：仅 `src/desktop/renderer/shell/content/agent-detail-content.js`、`src/desktop/renderer/shell/shell.css`、`tests/unit/t0018-detail-edges-hidden.test.ts`、本目录证据文件（本文件 + [`README.md`](README.md) 索引一行）。工作区其他成员的未提交文件未被暂存或提交。

## 行数 / 哈希（工作树，提交前测得）

| 文件 | 修改前 | 修改后 | SHA-256（修改后） |
|---|---|---|---|
| `src/desktop/renderer/shell/content/agent-detail-content.js` | 268 行（ratified 上限 268） | **267 行**（−1，≤268） | `2fe2e43b1b584b5e22680c3fb71263126327da3b003d9a8e4c94da06edf613d4` |
| `src/desktop/renderer/shell/shell.css` | 2059 行（ratified 上限 2059） | **1998 行**（−61，≤2059） | `419a7b9281ba042e2aabb1a83af9c76b750f0dfd8c8245b9d589201433ab85e8` |
| `tests/unit/t0018-detail-edges-hidden.test.ts` | 不存在 | **63 行**（≤400） | `9d4da9f26fb11181ac6a2074f0175af02117884d8e4d406085eed0d87f6c6abe` |

> 两个存量文件都小于基线，符合 AGENTS.md L12 棘轮；**未 rebaseline**。本证据文件与 README 的自哈希随本提交自然变化，不在此自证。

## 行为核对

1. 概览容器 `data-agent-detail-panel="overview"` 与 `div.detail-fields`（id/role/layer/scope/status/source）原样保留；只删一条 `div.detail-edges` 模板行与解构里不再需要的 `incoming/outgoing`。
2. `edgeRows()` / `buildAgentDetail()` 未改：示意边仍是可查的 declared 数据，既有 `desktop-content.test.ts` 仍断言入边含 `command`、出边含 `delegate`。
3. `shell.css` 只删 `.detail-edges` / `.detail-edge` / `.detail-edge-type` / `.detail-edge-label` / `.detail-edge-other` / `.detail-edge--empty` 六条规则及空行；`.agent-session` / `.lead-composer` / 结果带 / 滚动规则未动。
4. D-204..D-220 未被触碰；历史栏、D-220 hover 悬浮详情、D-210/D-214 结果带、D-219 整页签滚动与自然回复流保持原样（见 `t0021-whole-pane-scroll.md` / `t0023-history-hover-detail.md`）。
5. 没有新增 UI 文案、没有新页签、没有新 API、没有伪造关系，也没有把隐藏写成「无关系」的空态。

## 测试

`tests/unit/t0018-detail-edges-hidden.test.ts`（4 tests）逐条 pin：概览无 `.detail-edges` / 两个 edge testid / 空态；CSS 无死规则且 session/composer 保留；示意数据仍在、无「没有关系 / 无关系 / 无入边 / 无出边 / no relations / placeholder」声明、catalog 仍自述 `示意，未接真实注册表`；L12 行数 ≤268 / ≤2059 与证据决策留痕。

## 门禁结果（提交前亲跑）

| 门禁 | 结果 | 摘要 |
|---|---|---|
| 定向 vitest | **PASS** | `pnpm exec vitest run tests/unit/t0018-detail-edges-hidden.test.ts` → 1 文件 / 4 测试通过，退出码 0 |
| `pnpm test` | **PASS** | **148 文件 / 979 测试**全绿（原 147/975，+1 文件 +4 测试），退出码 0 |
| `pnpm typecheck` | **PASS** | `tsc -p tsconfig.json --noEmit` 无诊断，退出码 0 |
| `pnpm build` | **PASS** | `tsc` + `copy-renderer-contracts.mjs` 成功，退出码 0 |
| `pnpm check` | **PASS** | version / layout / granularity / src-layout / shared navigation / role-contracts 全通过；24 项既有 WARN 未新增 WARN 行 |
| `git diff --check`（仅本任务文件） | **PASS** | 无输出，退出码 0 |

> 测试文件首轮曾因过宽的 `placeholder` 断言失败（composer textarea 自带 `placeholder=` 属性）；已收窄为仅禁止「无关系」类声明与 edge 空态，未放松对隐藏本身的 pin。四门禁在收窄后重跑并全绿。

## 决策 / 约束 / 剩余风险

- **Decision:** 直接在 Agent 详情概览模板移除 `div.detail-edges` 并删除失效的 `.detail-edge*` CSS；保留 `buildAgentDetail()` 的 declared 示意边数据与既有 API，不写空态、不打标签、不接新数据源。
- **Why:** D-216 用户拍板「有真实源前先隐藏比打标签更干净」；保留数据模型使隐藏可被证明为展示决策而非「Agent 没有关系」，与 ADR-0028 的 declared 示意定位一致；两个存量文件只减不增，符合 L12 棘轮且完全可逆（revert 即可恢复）。
- **剩余风险**：L5 真实 GUI（CDP/DOM/像素）未复核；L6 用户点检未做；design-lead / visual-designer / dev-reviewer 评审未收。真实数据源出现时不得借本提交复活示意边，须另立 ADR 并满足 ADR-0028 的最小数据绑定。T-0018 **未标记 complete**，D-212 批注仍 open，关闭权在 Lead。
