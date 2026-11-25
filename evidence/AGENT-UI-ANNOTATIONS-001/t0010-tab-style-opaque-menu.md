# T-0010 实现证据 — D-207 页签同款历史栏 + D-208 不透明下拉

> **用途**：登记 T-0010 的提交、源文件哈希、门禁结果与未决风险（append-only）。
> **用户原话 1**：`采用和页签栏一样的样式，ui保持圆角矩形`（ann-mwvs066x-fb688ad8，2026-11-25 15:02）。
> **用户原话 2**：`下拉列表是透明背景的不合格`（ann-mwvs0is0-93676e3c，2026-11-25 15:02）。
> **关联**：[`README.md`](README.md)、[`annotation-tab-style-and-opaque-menu-d207-d208.md`](annotation-tab-style-and-opaque-menu-d207-d208.md)、[`../../todo/decisions.md`](../../todo/decisions.md) D-207/D-208、`../../docs/design/0024-agent-session-detail.md` D-207/D-208 修订。
> **记录时间**：2026-11-25T15:08:27.6675752+08:00。
> **基线**：当前 HEAD `0f3abd39537ea44c9809d9d4ba197c53cf963115`（`evidence(ui): register tab-style and opaque-menu rework`）。
> **状态**：实现已提交；T-0010 **未完成**（未标记 complete，两个批注保持 open，待重新 dev / design / visual 评审与 L5（真实 GUI）/ L6（用户点检）后由 Lead 关闭）。T-0009 及其评审中与 D-207/D-208 冲突的批准（boxed `--outlined` 按钮外观）已被用户新批注覆盖，不作为本任务通过依据。

## 职责

按 D-207 把历史栏与触发按钮改为与 `.agent-detail-tabs` 一致的视觉样式，按钮仍保持 `--radius-md` 圆角矩形、不再使用独立 boxed 按钮外观；按 D-208 把下拉列表背景改为显式不透明 token，移除对半透明 `--color-bg-panel` 的依赖，并加聚焦测试 pin 背景属性。保留 D-204 会话页签作用域、D-205 覆盖式浮层（栏不增高）、D-206 命令详情与输入框同层、D-203 tabs 下方位置、行切换详情与一屏一命令。

## 边界

只写 `src/desktop/renderer/shell/content/agent-detail-content.js`、`src/desktop/renderer/shell/shell.css`、`tests/unit`、`evidence/AGENT-UI-ANNOTATIONS-001`；未写 `docs/`、`todo/`、`.chorus/`、其他 `evidence/` 子目录或他人写域，未夹带工作区其他 agent 的改动。产品 JS 保持 **271 行**（棘轮未增）；新增测试 103 行（≤400）；未新增设计 token。`pnpm build` 未产生工作区产品文件差异。

## 依赖

`src/desktop/renderer/shell/content/agent-detail-content.js`、`src/desktop/renderer/shell/shell.css`、`tests/unit/t0010-tab-style-opaque-menu.test.ts`（新增），以及为适配 D-207 视觉覆盖而最小化更新的 `t0007` / `t0008` / `ui38` 三个既有用例（仅改被明确推翻的 `--outlined` boxed 外观断言，未删测试）；`src/desktop/renderer/ui/tokens.css` 只读引用以证明 token 不透明度。

## 设计取舍

- **根因**：`--color-bg-panel: rgba(246, 237, 225, 0.045)` 本身是半透明 token，D-208 前菜单用它做背景，因此在内容之上透出下方文字/边框，被用户判不合格。菜单改用 `--color-bg-raised`（`#1b2e2a`，不透明 hex，与 `.arch-popover` / `.tab-context-menu` / `.file-toc-popover` 一致）；行 hover 同步从 `--color-bg-raised`（与新菜单底色相同、会不可见）改为 `--state-hover-bg`，保持可见反馈。测试直接 pin 菜单 `background: var(--color-bg-raised);` 并断言 token 为不透明 hex、`--color-bg-panel` 为 rgba。
- **D-207 同款**：`.agent-detail-history-bar` 改为与 `.agent-detail-tabs` 相同的 `display:flex` / `gap:4px` / `padding:8px 0 0` / `border-bottom:1px solid var(--color-border)` / `background:transparent`，不再是独立 boxed 面板；`.agent-command-history-button` 基础态逐项对齐 `.agent-detail-tab`（`padding:5px 10px`、透明边框、`--color-text-tertiary`、透明背景、`font-size:12px`），展开/hover 态逐项对齐 `.agent-detail-tab.is-active`（`--color-highlight` / `--color-bg-panel` / `border-color: var(--color-border)` / `font-weight:600`）。按钮类名与 CSS 中的 `--outlined` boxed 外观被删除。
- **保留的圆角矩形**：`.agent-command-history-button--rounded { border-radius: var(--radius-md); }` 原样保留，仍是 8px 圆角矩形而非 `--radius-pill` 胶囊；D-202 的该约束未被 D-207 推翻。
- **未动的运行时语义**：`commandTopBarMarkup()` 仅改按钮 class 字符串，未改 `data-testid` / `aria-expanded` / `aria-controls` / `role="menu"` / 历史行 `data-archive-command`；portal 生命周期、`getBoundingClientRect()` 锚定、D-204 作用域判定、`detail.outerHTML` 同层替换均未改。
- **测试更新理由**：D-207 明确“不再使用独立 boxed 按钮外观”，故 `t0007` / `t0008` / `ui38` 中对 `--outlined` 的正向断言改为负向断言；这是用户新否决直接覆盖的旧形态，与 T-0009 更新被 D-205/D-206 推翻断言的先例一致，未删除任何测试文件。

## 约束

| 项 | 值 |
|---|---|
| 实现提交（短 / 完整） | 见文末「提交后追加」 |
| 提交标题 | `feat(ui): tab-styled history bar and opaque dropdown (D-207 + D-208)` |
| 提交含 `Decision:` | 是（历史栏/按钮对齐页签栏并保留 `--radius-md`；删除 boxed `--outlined`；菜单改不透明 `--color-bg-raised`、行 hover 改 `--state-hover-bg`；保留 D-204/205/206/203） |
| 提交含 `Why:` | 是（用户 15:02 两条新批注明确否决独立 boxed 外观与透明下拉；`--color-bg-panel` 为 rgba 半透明，T-0009 批准在冲突处被覆盖） |
| `src/desktop/renderer/shell/content/agent-detail-content.js` | `4fe7ceb59339840f6f560dc095a787cd5bf32b1cdb9b71166dcf1a4db592554e`（271 行） |
| `src/desktop/renderer/shell/shell.css` | `cf59dd9e60220ffa6e1bf24d19d39a783a88cc1b4f92a29a9809d83b25c3fe58`（2070 行） |
| `tests/unit/t0010-tab-style-opaque-menu.test.ts` | `6052d8eefdf825d19cd6f27d9618a9d787ad5995f76d245e14293e822e3d6de2`（103 行） |
| `tests/unit/t0007-history-bar-below-tabs.test.ts` | `4d0fc1f2b3dcb3e3faaacc23d48da2d233364781cb3ceb97ef157d950bc295b2`（112 行） |
| `tests/unit/t0008-session-tab-scoped-history-bar.test.ts` | `899b498d1c0525a5879fa9d53a0aa04f669aad6d0a6ce6f4f040514ab03e0bd0`（116 行） |
| `tests/unit/ui38-agent-session.test.ts` | `3fff5068165f9de8c413d25d19e936c337da413cd9ef26a181fa92dcd81da6da`（113 行） |

> `t0006` / `t0009` / `t0009-n1` 未改动（SHA-256 分别保持 `282562f5…` / `188dd14d…` 等原值）；本任务未触碰其断言。

## 门禁结果（亲跑输出，提交前产品代码已稳定）

| 门禁 | 结果 | 摘要 |
|---|---|---|
| `pnpm exec vitest run tests/unit/t0010-… t0009-… t0008-… t0007-… t0006-… ui38-…` | **PASS** | 6 文件 / 27 测试通过（含 5 条 T-0010 聚焦测试），退出码 0 |
| `pnpm test` | **PASS** | 143 文件 / 940 测试通过（含新增 1 文件 / 5 测试），退出码 0 |
| `pnpm typecheck` | **PASS** | `tsc -p tsconfig.json --noEmit` 无诊断，退出码 0 |
| `pnpm build` | **PASS** | `tsc` + `copy-renderer-contracts.mjs` 成功，退出码 0；工作区产品文件无新增差异 |
| `pnpm check` | **PASS** | version / layout / granularity / src-layout / shared navigation / role-contracts 全通过；24 项既有 WARN（G3:19 G6:4 G7:1）未新增，退出码 0 |

## 新增聚焦测试钉住的约束

1. **D-207 栏同款**：`rule('.agent-detail-tabs')` 与 `rule('.agent-detail-history-bar')` 同时含 `display:flex` / `gap:4px` / `padding:8px 0 0` / 同款 `border-bottom`；栏 `background:transparent`、不含 `--color-bg-panel` 面板底、仍 `flex:0 0 auto` 且无 `overflow-y:auto`。
2. **D-207 按钮同款且仍圆角矩形**：基础态与 `.agent-detail-tab`、展开/hover 态与 `.agent-detail-tab.is-active` 逐 token 相同；`--rounded` 仍为 `--radius-md` 而非 `--radius-pill`；markup/CSS 不再出现 `--outlined` boxed 外观。
3. **D-208 不透明背景**：`rule('.agent-command-history-menu')` 精确匹配 `background: var(--color-bg-raised);`，不含 `--color-bg-panel` / `transparent` / `rgba` / `hsla` / `color-mix`；tokens 中 `--color-bg-raised` 为 6 位 hex、`--color-bg-panel` 为 rgba（透明根因留痕）；行 hover 改 `--state-hover-bg` 保持可见。
4. **保留项**：栏位于 tabs 之后、非会话页签带 `hidden`、`historyAllowed()` / `document.body.appendChild(portal)` / `portal.replaceChildren(menu)` / `getBoundingClientRect()` / `detail.outerHTML` / `selectedCommandId` 切换链仍在，菜单默认 `hidden` 且历史行不含当前命令。

## 约束 / 剩余风险

- **T-0010 未标记 complete**：两个新批注保持 open；需重新 dev-reviewer、design-lead、visual-designer 评审及 L5（真实 GUI 交互）/ L6（用户点检）后方可由 Lead 关闭。本实现未引用 T-0009 或更早任务的任何 approve 作为通过依据。
- **未做真实 GUI 验证**：本环境无 DOM harness；样式/背景断言基于 exported 纯函数真实 markup 与源码/CSS/token 静态 pin，非截图或像素实测。用户必须在 GUI 点检：历史栏与页签栏视觉一致、按钮为圆角矩形且不再是独立描边框、展开后下拉列表背景完全不透明且不与下方内容混叠、顶栏高度与详情位置不变、点击外部/Escape 关闭、切离会话页签后浮层消失。
- **active 态仍用 `--color-bg-panel`**：按钮展开/hover 态刻意沿用 `.agent-detail-tab.is-active` 的同一 token（用户要求“和页签栏一样”），该 token 为半透明但在不透明画布之上只作为薄高亮层；D-208 只约束下拉列表背景，若用户随后把该要求扩展到所有状态，需另立决策并同步改页签栏自身。
- **栏底色改为透明**：由独立面板底改为页签栏式透明条后，历史栏与页签栏之间出现两道相邻 hairline 边框；这是“和页签栏一样”的直接结果，属 L6 点检项，若用户要求合并边框需另立决策。
- **行 hover Token 切换**：`--state-hover-bg` 为 rgba 叠层，铺在不透明菜单底色之上可见；若后续替换 token 体系需重新确认对比度。
- **历史栏仅在 Lead 详情页出现**：非 Lead 无历史命令故不渲染空控件；未改变该既有行为。

---

## 提交后追加（待提交完成后补记）

> append-only：上方记录保留原样；本节仅在提交完成后补记可证提交身份与暂存区范围。

---

## 提交后追加（2026-11-25T15:09:09.2538290+08:00）

| 项 | 值 |
|---|---|
| 实现提交（短 / 完整） | `4b841a6` / `4b841a6bf5b6e648b10cdaedf2b07eea6135905a` |
| 提交标题 | `feat(ui): tab-styled history bar and opaque dropdown (D-207 + D-208)` |
| `Decision:` / `Why:` | 均存在于提交正文：页签同款栏/按钮并保留 `--radius-md`、删除 boxed `--outlined`、菜单改不透明 `--color-bg-raised`、行 hover 改 `--state-hover-bg`、保留 D-204/205/206/203 与行切换 / 用户 15:02 否决独立 boxed 外观与透明下拉，`--color-bg-panel` 为 rgba 半透明，T-0009 批准在冲突处被覆盖 |
| 提交范围核验 | `git show --pretty=format: --name-only HEAD` 仅含 8 个文件：本证据目录的 `README.md` 与本文件、`agent-detail-content.js`、`shell.css`、新增 `t0010` 聚焦测试，以及被 D-207 视觉覆盖波及的 `t0007` / `t0008` / `ui38` 三个既有用例；未夹带工作区其他 agent 的改动 |
| 提交后状态 | 产品代码与测试文件未再改动；本追加仅更新证据文件本身。此追加段按 T-0009 先例留在工作区（未再产生提交），提交 `4b841a6` 内的证据已含完整门禁与哈希记录 |

---

## 更正：t0009 测试文件哈希引用（append-only，2026-11-25T15:15:21.1772563+08:00）

> 本节仅更正正文第 46 行的一处过期哈希引用；上方正文及既有「提交后追加」各段保留原样，不重写。按 append-only 规则，旧引用留痕、由本节 supersede。

| 项 | 值 |
|---|---|
| 触发 | dev-reviewer 独立评审发现正文第 46 行所引 `tests/unit/t0009-overlay-popover-same-level-detail.test.ts` 的哈希 `188dd14d…` 为 N1 之前的原始值，已过期 |
| 过期引用（第 46 行原文，保留不改写） | `t0009` 哈希 `188dd14d…`（pre-N1 原始值） |
| 现行正确哈希（本次核验） | `99efea535eb849770f134bbedd26dfd62cd2e4c68c858d8f84ec295971c18bee`（完整 64 位） |
| 核验命令 | `Get-FileHash -Algorithm SHA256 -Path tests/unit/t0009-overlay-popover-same-level-detail.test.ts` |
| 核验时间 | 2026-11-25T15:15:21.1772563+08:00 |
| 来源 / 事实源 | 提交 `648dd9cb901df881f192d0682b8e34d04ed53b4e`（`fix(ui): replace portaled history menu on re-render and hide all menus on close (T-0009 N1)`）合法修改了该测试文件；`git log -- tests/unit/t0009-overlay-popover-same-level-detail.test.ts` 与 N1 recheck（`Get-FileHash`）双重确认 |
| 对 T-0010 主张的影响 | **无**。原主张「T-0010 未触碰 `t0009` / `t0009-n1` / `t0006` 文件」**仍然成立**：T-0010 提交 `4b841a6` 仅含 8 个文件（本证据目录 `README.md` 与本文件、`agent-detail-content.js`、`shell.css`、新增 `t0010` 测试、被 D-207 覆盖的 `t0007` / `t0008` / `ui38`），不含上述三个文件；该哈希变化来自 T-0009 N1 提交 `648dd9c`，与 T-0010 无关 |
| 旁证 | `t0006-history-topbar.test.ts` 仍为 `282562f5271e6cc3f40701a52f74043b5f1673f657b8250db5b2ca468f6e2f0b`，未变 |
| 状态不变 | T-0010 **仍未完成**，未标记 complete；两个批注保持 open，待 dev / design / visual 评审与 L5 / L6 后由 Lead 关闭 |

**Decision:** 以 append-only 追加本节更正过期哈希引用，保留正文第 46 行原文不改写；不改产品代码与测试；不将 T-0010 标记为 complete。

**Why:** 该哈希为 dev-reviewer 指出的唯一 stale 引用，变化源于 T-0009 N1 提交 `648dd9c` 对 t0009 测试的合法修改，非 T-0010 所为；证据须自洽且可追溯（事实源 = `648dd9c` + N1 recheck），故以新证据段 supersede 旧引用，符合痕迹纠错纪律与本文件 append-only 规则。
