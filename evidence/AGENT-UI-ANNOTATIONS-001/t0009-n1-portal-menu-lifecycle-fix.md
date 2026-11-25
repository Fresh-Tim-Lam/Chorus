# T-0009 / N1 修复证据 — 历史浮层 portal 菜单生命周期

> **用途**：登记设计评审（design-lead N1）与视觉评审（visual-designer Residual #2）共同指出的 N1 缺陷修复：轮询/重复渲染期间 portal 中残留重复历史菜单，点击外部 / Escape 后仍可能留有可见旧菜单而 `aria-expanded="false"`。append-only。
> **关联**：[`README.md`](README.md)、[`t0009-overlay-popover-same-level-detail.md`](t0009-overlay-popover-same-level-detail.md)、`.chorus/reviews/REV-T-0009-design-lead.md`（N1）、`.chorus/reviews/REV-T-0009-visual-designer.md`（Residual #2）、`evidence/AGENT-UI-ANNOTATIONS-001/README.md`。
> **基线**：本轮开始前 HEAD `6259cf784eb37dd478593bdf94d351a3e2b80e1c`（T-0009 实现 `47376cf` + 证据身份 `6259cf7`）。
> **记录时间**：2026-11-25T13:56+08:00。
> **状态**：缺陷已修复并提交；T-0009 **仍未完成**（未改任务状态、未关闭任何批注、未写 `todo/`/`docs/`/`.chorus/`，L5 真实 GUI 与 L6 用户点检仍开放）。

## 职责

把门户中历史菜单的挂载从「累加」改为「替换」，并让关闭路径覆盖门户内全部菜单节点，保证任何时刻至多一个菜单节点、展开态至多一个可见菜单且始终锚定当前 toggle；新增聚焦回归测试钉住该生命周期契约。

## 边界

只写 `src/desktop/renderer/shell/content/agent-detail-content.js`、`tests/unit`、`evidence/AGENT-UI-ANNOTATIONS-001`；未写 `shell.css`（无需改动，既有 `.agent-command-history-menu[hidden] { display: none; }` 已足够），未写 `docs/`、`todo/`、`.chorus/`、其他 `evidence/` 子目录或他人写域，未夹带工作区其他 agent 的改动。产品 JS 行数保持 **271 行**（修复前后均为 271，棘轮只减不增未破坏）；新测试 68 行（≤400）。`pnpm build` 未产生工作区产品文件差异。

## 依赖

`src/desktop/renderer/shell/content/agent-detail-content.js`（`closeHistory()` / `renderCommands()`）、`tests/unit/t0009-n1-portal-menu-lifecycle.test.ts`（新增，3 例）、`tests/unit/t0009-overlay-popover-same-level-detail.test.ts`（仅把被修复有意推翻的 `portal.appendChild(menu);` 断言改为 `portal.replaceChildren(menu);` 并禁止回退）。

## 设计取舍

- **挂载替换而非追加**：`renderCommands()` 在 `historyBar.innerHTML = historyBarMarkup(older, historyOpen)` 之后重新查询 `toggle` 与 `menu`，改用 `portal.replaceChildren(menu)` 取代 `portal.appendChild(menu)`。`replaceChildren` 会先清空 portal 内全部旧节点再放入当前菜单，因此轮询（`startPolling` → `refresh()` → `renderCommands()`）与历史行切换（`selectArchive()`）都不会留下第二个同 `id="agent-command-history-menu"` / 同 `data-testid` 的节点；随后 `placeMenu()` 仍按当前 toggle 的 `getBoundingClientRect()` 定位，`if (menu) menu.hidden = !historyOpen;` 保留展开态，故「展开中重渲染」只会得到一个锚定新按钮的可见菜单。
- **关闭覆盖全部节点**：`closeHistory()` 先用 `portal.querySelectorAll('[data-testid="agent-command-history-menu"]')` 遍历并把每个节点 `hidden = true`，再保留对当前 `menu` 引用的隐藏，最后写 `toggle?.setAttribute('aria-expanded', 'false')`。即使历史上已有残留节点（例如旧版本遗留），点击外部 / Escape 也不会留下任何被绘制的菜单，同时 ARIA 状态一致。菜单节点本身不从 DOM 移除，以便再次点击按钮可原位 `menu.hidden = false` 重新展开；卸载时 `stop()` 的 `portal.remove()` 仍整体清除。
- **不引入 CSS/结构变化**：`.agent-command-history-menu[hidden] { display: none; }` 与 body 级 `display: contents` portal 保持不变；D-203 tabs 下方位置、D-204 会话页签作用域（`historyAllowed()` + `closeSessionHistory?.()`）、D-202 `--radius-md`、D-206 同层 article、一屏一命令均未改动。

## 提交与哈希

| 项 | 值 |
|---|---|
| 基线 HEAD（修复前） | `6259cf784eb37dd478593bdf94d351a3e2b80e1c` |
| 实现提交 | 见文末「提交后追加」 |
| 提交标题 | `fix(ui): replace portaled history menu on re-render and hide all menus on close (T-0009 N1)` |
| 提交含 `Decision:` | 是（用 `replaceChildren` 取代 `appendChild`；关闭路径遍历隐藏 portal 内全部菜单） |
| 提交含 `Why:` | 是（轮询/行切换重渲染会残留可见旧菜单，点击外部/Escape 后与 `aria-expanded=false` 不一致，产生重复 id/ARIA 与叠绘） |
| `src/desktop/renderer/shell/content/agent-detail-content.js` | `d964e16c8b5e3fae92eafe7409174f1d321a2129576db31bac6c00ee48c41182`（271 行，修复前 `e5ecb541…`） |
| `src/desktop/renderer/shell/shell.css` | `3e51ffe6f7b91e2ad712b708de9cb4da343e95fac460bfe8ea74e8d67a585a9e`（2069 行，未改动） |
| `tests/unit/t0009-n1-portal-menu-lifecycle.test.ts` | `938ea470ca9ac9d17f79ecd85d65ff4581c45223c49b6f9aab3f91452c3b33ac`（68 行，新增） |
| `tests/unit/t0009-overlay-popover-same-level-detail.test.ts` | `99efea535eb849770f134bbedd26dfd62cd2e4c68c858d8f84ec295971c18bee`（148 行，修复前 `188dd14d…`，仅 1 处断言更新） |

## 门禁结果（亲跑输出，提交前产品代码已稳定）

| 门禁 | 结果 | 摘要 |
|---|---|---|
| 聚焦用例 `vitest run t0009-n1 + t0009 + t0008 + t0007 + t0006 + ui38` | **PASS** | 6 文件 / 25 测试通过，退出码 0 |
| 变异检验（临时还原 `appendChild` + 旧 `closeHistory`） | **按预期失败** | 新增 3 例全部失败（`portal.replaceChildren(menu);` 缺失 / portal 扫描缺失），随即恢复修复并复跑通过；证明回归测试有判别力 |
| `pnpm test` | **PASS** | 142 文件 / 935 测试通过（基线 141/932；+1 文件 +3 测试），退出码 0 |
| `pnpm typecheck` | **PASS** | `tsc -p tsconfig.json --noEmit` 无诊断，退出码 0 |
| `pnpm build` | **PASS** | `tsc` + `copy-renderer-contracts.mjs` 成功，退出码 0；工作区产品文件无新增差异 |
| `pnpm check` | **PASS** | version / layout / granularity / src-layout / shared navigation / role-contracts 全通过；24 项既有 WARN（G3/G6/G7）未新增，退出码 0 |

## 新增聚焦测试钉住的约束

1. **累加被禁止**：源码必须出现 `if (menu) { portal.replaceChildren(menu); placeMenu(); }`，且全文件不得再出现 `portal.appendChild(menu);`；同时钉住「重建 bar → 重新查询 toggle → 查询 menu → replaceChildren → placeMenu → 按 `historyOpen` 写 hidden」的先后顺序。
2. **关闭覆盖全部**：`closeHistory()` 在同一语句内先 `portal.querySelectorAll('[data-testid="agent-command-history-menu"]')` 并 `node.hidden = true`，再写 `aria-expanded='false'`；点击外部与 Escape 两条处理器都调用 `closeHistory()`，`stop()` 仍 `portal.remove()`。
3. **展开中重渲染仍唯一**：`renderCommands()` 内恰好两次 `querySelector`（toggle/menu），只使用 `replaceChildren` 挂载，可见性由 `historyOpen` 决定；轮询与行切换两条重渲染入口仍在。

## 约束 / 剩余风险

- **T-0009 未标记 complete**：未改任务板、未关闭 `下拉列表不是把顶栏撑开` / `把这个做到和输入框同层，不要再外包` 两个批注；仍需 dev-reviewer 复审、L5 真实 GUI 与 L6 用户点检方可关闭。本修复只消除 N1，不替代其余门禁。
- **静态 pin 非 DOM 实测**：本仓库无 DOM harness，回归测试钉住的是源码生命周期契约（已用变异检验验证有判别力），并非真实浏览器中的节点计数。L5/L6 需在真实页面点检：展开后轮询、快速反复开合、点击外部/Escape、切到概览/文件引用时只应看到一个菜单且关闭后无绘制残留。
- **评审其余 notes 未处理**：design-lead N2–N9 与 visual-designer Residual #1/#3/#4/#5（GUI 验证、240px 右边界估算、`role="menu"`/`role="button"` 细微不一致、`--z-popover` token 一致性、空态卡片视觉）仍为未决/非阻塞项，不在本次 N1 修复范围。
- **潜在多实例场景**：本页 Lead 详情为单挂载；若未来同页出现多个 Lead 详情实例，静态 `id="agent-command-history-menu"` 仍会冲突，属既有 N4 风险，需另立决策。

---

## 提交后追加（2026-11-25T13:58+08:00）

> append-only：上方记录保留原样；本节仅补记可证提交身份与暂存区范围。

| 项 | 值 |
|---|---|
| 实现提交（短 / 完整） | `648dd9c` / `648dd9cb901df881f192d0682b8e34d04ed53b4e` |
| 提交标题 | `fix(ui): replace portaled history menu on re-render and hide all menus on close (T-0009 N1)` |
| `Decision:` / `Why:` | 均存在于提交正文：用 `replaceChildren` 取代 `appendChild` 并在关闭时遍历隐藏 portal 全部菜单 / 轮询重渲染残留重复可见菜单与 id/ARIA，点击外部/Escape 后与 `aria-expanded=false` 不一致 |
| 提交范围核验 | `git show --pretty=format: --name-only HEAD` 仅含 5 个文件：本目录 `README.md` 与本文件、产品 JS、新增 `t0009-n1-portal-menu-lifecycle.test.ts`、更新断言的 `t0009-overlay-popover-same-level-detail.test.ts`；未夹带工作区其他 agent 的改动 |
| 提交后状态 | 产品代码与测试文件未再改动；本追加只更新证据文件本身，T-0009 仍未 complete |
