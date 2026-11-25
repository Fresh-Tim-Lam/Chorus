# T-0023 dev-review N1 — D-220 JS 棘轮偏差修复证据

> **用途**：登记 `REV-T-0023-dev-reviewer.md` N1（JS 300/300、相对 269 基线 +31）的**拆分修复**：把 D-220 hover 详情职责移入新作用域文件，产品文件回到 ratified 行数以内；**不 rebaseline、不关闭任务/批注**。
> **触发**：`.chorus/reviews/REV-T-0023-dev-reviewer.md` N1（2026-11-25 dev-review verdict，request-changes 由 `80a2ff4` 登记）。
> **关联**：[`README.md`](README.md)、[`t0023-history-hover-detail.md`](t0023-history-hover-detail.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-204..D-220、[`../../AGENTS.md`](../../AGENTS.md) L12。
> **状态**：修复已实现并提交；**T-0023 仍未 complete**，批注 `ann-mwvzqi4i-3fc3ec2c` 保持 open，L5 真实 GUI / L6 用户点检与三类评审仍待 Lead 裁决。

## 职责 / 边界

只做一次**职责拆分 + 回迁**：D-220 的纯字段映射、tooltip markup、悬浮层的 portal/定位/显示隐藏生命周期全部进入新文件 `src/desktop/renderer/shell/content/history-hover-detail.js`；`agent-detail-content.js` 只保留调用点（一个工厂、一处 `attach`、一处 `detach`、三处 `hideDetail`）并回迁共享的 `formatTime`。

- **写域**：仅 `agent-detail-content.js`、新 `history-hover-detail.js`、`tests/unit/t0023-history-hover-detail.test.ts`、本目录证据文件与 [`README.md`](README.md)。
- **未写**：`scripts/granularity-baseline.json`、`todo/`、`docs/`、`.chorus/reviews/`、`src/desktop/renderer/shell/shell.css`、其他 agent 的未提交文件。工作区其他成员的改动未被暂存或提交。
- **CSS 零改动**：保持 `t0023` 的 2059 行与 `febf9f64…`，不借本次修复调整样式。

## 行数 / 哈希（工作树，提交前测得）

| 文件 | 修复前（基线 / 偏差实现） | 修复后 | SHA-256（修复后） |
|---|---|---|---|
| `src/desktop/renderer/shell/content/agent-detail-content.js` | `3d2d0cd` ratified **269 行** / `066317e` **300 行**（+31，零余量）；SHA `10bfd47b6efaead08fbc6fd5f2be08eb4d84a98b2321819ae78938a773e1a1b7` → `108579f93e30ca6fb5fd55f7b8640782136106fc03b7e21777cb9f16cc76cd95` | **268 行**（≤269，较 ratified 基线 −1） | `13a5e558c7e93d2cc153d15728a273dc093242168b63ad975c886e5988cbfe96` |
| `src/desktop/renderer/shell/content/history-hover-detail.js`（新） | 不存在 | **58 行**（≤300） | `2e8ea0c5cd8268c5fd1d7207bd6604f82718c205aa2e328fe7840709ad7fe9d7` |
| `tests/unit/t0023-history-hover-detail.test.ts` | `066317e` 163 行 / 16 测试，SHA `d2922eef979fe59501658ed9e2269cae1de5501cc90ff7f8e3aa4006ea9f9e62` | **178 行**（≤400）/ **18 测试** | `fa9b08921b4cd0fdbd08daaad08407ff9ad599e6ab89af34f1aeb9b73af3d72b` |
| `src/desktop/renderer/shell/shell.css` | 2059 行 | **2059 行**（零改动） | `febf9f644aa92751edac2dfb33d0e4106e585b3251cb3577dd44a977fff8a2b1` |
| `evidence/AGENT-UI-ANNOTATIONS-001/t0023-history-hover-detail.md` | 115 行 | **115 行**（本修复未改动，历史哈希 `2917aec5…` 保持有效） | `2917aec5101cfd12b73a449912ec3b4ab78761373c875cff4f32438ba032ff3f` |

> 本证据文件与 `README.md` 的自哈希随本提交自然变化，不在表内自证；产品/测试/CSS 哈希在提交内稳定。

## 行为等价核对（未改语义）

1. **8 个 evidence-only 字段、顺序与缺省不变**：`historyDetailFields` / `historyDetailMarkup` 的映射体逐字搬迁到新文件；仍只读 `id / status / 时间 / actor / 命令摘要 / 结果摘要 / 错误类别 / 耗时`，`result.status` 优先、无 `pending` 回退、`0 ms` 保留、摘要仅取 `.message` 不 `JSON.stringify`、超 120 字符截为 `…`，全部缺省 `未记录`。原 `agent-detail-content.js` 保留 re-export，外部 API 不变。
2. **tooltip 只读 / 不透明 / 不截获点击不变**：markup 仍是单个 `role="tooltip"` 裸 `div`（无 button/input/`data-archive-command`）；CSS `pointer-events:none`、`--color-bg-raised` 不透明、z-index 41 > 菜单 40 未动。
3. **separate detailPortal 不变**：工厂每次 `mountLeadSession` 只创建一个 `document.body` 子节点，与菜单 `portal` 并列；`portal.replaceChildren(menu)` 仍无法复制或移除它。
4. **全部 hide 触发不变**：`mouseout` / `focusout`（含 `row.contains(relatedTarget)` 守卫）、`closeHistory`（外部点击 / Escape / 切页签 / 选历史行）、轮询重渲染、`resize` + capture `scroll`、destroy 都到达同一个 `hideDetail()`；`visible()` 谓词 = 原 `historyOpen && historyAllowed()`。
5. **hover 不改命令/composer 不变**：hover 分支只调 `placeDetail` / `hideDetail`；`selectArchive` / `startPolling` / `input.value` 仍只在 click/key/submit 路径。
6. **D-204..D-219 逐字保留**：相对 ratified 基线 `3d2d0cd` 的 diff 仅含 8 处集成改动（import/re-export、`formatTime` 迁出、工厂调用、3 处 `hideDetail`、`attach`、`detach`）；`historyAllowed` / `selectArchive` / `replaceDetailNodes` / `replaceResultNode` / `setDetail` / 菜单 portaling / `.agent-command-result` 规则未触碰。
7. **不 rebaseline**：`git log --all --grep=rebaseline -i` 仅命中 T-0017 的两次历史修复提交；`scripts/granularity-baseline.json` 无 diff；`agent-detail-content.js` 268 行回到 T-0017/T-0021 的 269 行基线以下，机器门禁 `pnpm check` 与规范棘轮同时满足。

## 测试变更

`tests/unit/t0023-history-hover-detail.test.ts` 16 → **18 测试**：原 8 字段映射、无伪造、只读 markup、CSS/保留约束断言全部保留；hover 生命周期源码 pin 改为指向新模块（`HOVER`），内容文件 pin 改为工厂/`attach`/`detach`/3 处 `hideDetail`；新增两项：
- 工厂 + 单次 attach/detach + re-export 的接线 pin；
- L12 行数 ratchet pin（内容文件 ≤269、新模块 ≤300）。

定向复跑：`pnpm exec vitest run tests/unit/t0023-history-hover-detail.test.ts` → **1 文件 / 18 测试 PASS**，退出码 0。

## 门禁结果（亲跑输出，提交前）

| 门禁 | 结果 | 摘要 |
|---|---|---|
| 定向 vitest | **PASS** | 1 文件 / 18 测试，退出码 0 |
| `pnpm test` | **PASS** | **147 文件 / 975 测试**（原 147/973，+2 测试），退出码 0 |
| `pnpm typecheck` | **PASS** | `tsc -p tsconfig.json --noEmit` 无诊断，退出码 0 |
| `pnpm build` | **PASS** | `tsc` + `copy-renderer-contracts.mjs` 成功，退出码 0；无额外产品文件差异 |
| `pnpm check` | **PASS** | version / layout / granularity / src-layout / shared navigation / role-contracts 全通过；24 项既有 WARN 未新增 WARN 行 |
| `git diff --check`（仅本任务 4 类文件） | **PASS** | 无输出，退出码 0 |

## 决策 / 约束 / 剩余风险

- **Decision:** 按 dev-review N1 把 D-220 的字段映射、markup 与悬浮层生命周期拆到 `history-hover-detail.js`，内容文件回落到 268 行（ratified 269 以下），并以 re-export 保持旧 API；不 rebaseline、不改 CSS、不改任务/批注状态。
- **Why:** L12 要求存量文件只减不增；+31 行已吃掉全部余量，拆职责是唯一既能保留行为又能恢复棘轮的 reversible 方案。共享 `formatTime` 一并迁入并回导，避免两处实现漂移。
- **新 WARN 细节（已披露）**：`pnpm check` 的 `G3 src/desktop/renderer/shell/content 直接源码 N > 软上限 6` 由 7 变为 8（新模块所致）；该目录在修复前已超软上限，WARN 行数仍为 24，门禁未失败。不修改 src-layout 基线或增减其它文件。
- **L5/L6 仍未完成**：本修复同为静态源码 / 导出函数 / CSS pin，未做真实 DOM、像素或用户点检；原证据 `t0023` 的 N1（真实 GUI 隐藏触发、越界定位、不截获点击）继续有效并需在 L5/L6 复核。
- **T-0023 未标记 complete**：批注保持 open；dev/design/visual 三份 verdict 与本修复均不等于验收，关闭权在 Lead。
