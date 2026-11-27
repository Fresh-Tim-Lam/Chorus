# REV-T-0036 / D-239 — dev-reviewer feasibility verdict (ADR-0030)

```yaml
reviewer: "dev-reviewer"
task: "T-0036 / D-239 — ADR-0030 Covenant-style draggable popover: FEASIBILITY review only; design/proposal, no implementation; does NOT mark task complete"
review_task: "Read-only review of commit f4be88589468b31af069fd1ed8c2ca2cf8ebe7ea (Decision:/Why:, 2 files +270 lines), docs/design/0030-popover-covenant-style.md (ADR-0030, 220 lines), evidence/AGENT-UI-ANNOTATIONS-001/t0036-covenant-popover-design-evidence.md (50 lines), evidence/AGENT-UI-ANNOTATIONS-001/popover-redesign-d239.md, D-239 in todo/decisions.md:233, and the CURRENT src/desktop/renderer/shell/content/agent-tools-ui.js (243 lines) + src/desktop/renderer/shell/shell.css (1995 lines). Assess implementability of the specified Covenant visual tokens, drag semantics (pointer capture, 3px threshold, 260ms suppression, viewport clamp, keyboard fallback), resize (280x200 min, viewport-16 max), five states, portaled singleton and L13 revolutionary replacement within existing line budgets; classify open questions Q1-Q7 as blocking vs default/L6."
risk: R1
verdict: request-changes   # NO-GO for implementation as written; conditional GO only after B1-B3 below
checklist:
  acceptance: fail          # feasibility of the specified spec within existing budgets is NOT demonstrated
  evidence: pass            # f4be885 contents / ADR / evidence note / D-239 all present and consistent
  scope: pass               # ADR is design-only; no product code was changed by T-0036
  gate: unclear             # no implementation to gate; L0-L4 not run (N/A), L5/L6 not done
  regression: unclear       # z-index band (Q7) and L12 ratchet conflicts unresolved
reasons:
  - "B1 (BLOCKING, line budget): agent-tools-ui.js is 243 lines (machine ceiling 300, 57 headroom; not in granularity-baseline.json), shell.css is 1995 lines with T-0031-ratified ceiling 1995 and L12 'exists only decrease'. The ADR's drag + resize + guides + keyboard + color-assignment + markup/aria work is ~150-240 JS lines and ~60-120 CSS lines. The named two-file budgets cannot hold it."
  - "B2 (BLOCKING, G3 hard limit): src/desktop/renderer/shell/content/ has exactly 10 direct .js files = DIRECT_HARD_LIMIT; ui/ has 16 registered debt files (directFiles:16). A new helper module in either folder is a NEW G3 violation => pnpm check FAIL. ADR gives no file plan."
  - "B3 (BLOCKING, Q7): ADR proposes Covenant z-bands 15/20+/50, but Chorus actually has tab-context-menu z=20, history-menu 40, history-detail 41, agent-tool-detail 42, file-toc var(--z-popover,100) with token=100, shell-toast var(--z-toast)=300, c-tooltip=301. 'Integrate and check conflicts later' is not a decision; implementation cannot pick a correct z-index."
  - "Q1-Q6 can be shipped as the ADR's own defaults and confirmed/adjusted at L6; Q2 is explicitly deferred (no cross-process persistence this round, Q22 stays open). None of Q1-Q6 blocks coding."
  - "Portaled singleton is already implemented (module-level `app` cache, popoverApp() :178-182); five-word vocabulary and 120ms hover close already exist; L13 revolutionary replacement is correctly demanded by the ADR and must DELETE the current .agent-tool-detail visual baseline (border 1px --color-border, radius-md, shadow-2, native resize:both, z=42), not patch it."
evidence_refs:
  - "f4be88589468b31af069fd1ed8c2ca2cf8ebe7ea (git show --stat: 2 files, +270; Decision:/Why: present)"
  - "docs/design/0030-popover-covenant-style.md (full 220 lines; §4 drag, §5 resize, §11 Q1-Q7)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/t0036-covenant-popover-design-evidence.md (full 50 lines)"
  - "evidence/AGENT-UI-ANNOTATIONS-001/popover-redesign-d239.md (full 25 lines); todo/decisions.md:233 (D-239)"
  - "src/desktop/renderer/shell/content/agent-tools-ui.js (243 lines; :6-10 vocab, :106-113/:178-182 singleton, :117-126 place, :145-153 render, :154-175 lifecycle)"
  - "src/desktop/renderer/shell/shell.css (1995 lines; :946-955 current popover rules; :1480-1482 tab-menu z=20; :1134/:1140 z=40/41; :1957 z-popover; :1526-1547 z-toast; src/desktop/renderer/ui/tokens.css:82/:85 --z-popover:100/--z-toast:300)"
  - "scripts/src-layout-core.mjs:10-13 (SOURCE_EXTS .ts/.js, soft 6, hard 10, module root 2); :126-160 (G3/G4); scripts/granularity-baseline.json (no agent-tools-ui.js/shell.css key); scripts/layout-debt.json:22-29 (ui/ directFiles:16)"
  - ".chorus/reviews/REV-T-0031-dev-reviewer.md:43 (ratified agent-tools-ui.js=226, shell.css=1995), REV-T-0017-dev-reviewer.md:15 + REV-T-0017-dev-reviewer-l12-recheck.md:27 (CSS ratchet precedent)"
notes:
  - "This is a FEASIBILITY verdict on a design proposal, not an implementation acceptance. request-changes = the ADR needs a concrete file/budget plan and a Q7 decision before an implementer can be dispatched; it is NOT an approval of implementation."
  - "STANDING: M4 review does not replace acceptance L0-L6. No gates were run (nothing to gate). L5 real DSH GUI and L6 user point-check remain Lead-run; T-0035 L6 stays failed while D-239 is open. No task was marked complete; only this verdict file was written."
```

## 1. 范围与方法

只读核对：commit `f4be885`（设计+证据两文件，+270，带 `Decision:`/`Why:`，L10 合规）、ADR-0030、设计证据、D-239 否决留痕、当前 `agent-tools-ui.js` / `shell.css`，以及 L12/G3/G4 机器规则（[`src-layout-core.mjs`](../../../scripts/src-layout-core.mjs)、[`granularity-baseline.json`](../../../scripts/granularity-baseline.json)、[`layout-debt.json`](../../../scripts/layout-debt.json)）与既有 ratchet 判例（REV-T-0031、REV-T-0017 及其 recheck）。未跑门禁（本轮无实现可跑）；未改任何产品代码、ADR、证据、任务状态或索引。

## 2. 基线事实（当前源码）

| 事实 | 证据 |
|---|---|
| 单例 portal 已实现：`if(app)return app` + `document.body.appendChild`，`stop()` 只移除 pane 监听不删 portal | `agent-tools-ui.js:106-113, 178-182, 236-242` |
| 五词汇与 120ms hover close 已存在 | `agent-tools-ui.js:6-10, 127-132` |
| pin/minimize 切换、`role="dialog"`、`data-popover-state`、`data-popover-resizable="true"` 已存在 | `agent-tools-ui.js:133-153` |
| **无**拖拽（`pointerdown/move/up/capture`、3px 阈值、260ms 封印、`activateWin`、`updateGuides`）、**无** resize 手柄逻辑、**无**键盘回退（`tabindex`/`Alt+方向`/`aria-live`）、**无** Covenant 令牌/38px 头栏/360px/10px/2px 逐窗色边框/阴影/8 色/引导线/z 带 | `agent-tools-ui.js` 全文 + `shell.css:954-955` |
| 现有 `.agent-tool-detail` 用 Chorus 主题令牌 + 原生 `resize:both` + `z-index:42`；minimize 仅 `body{display:none}` | `shell.css:954-955` |
| 行数：`agent-tools-ui.js` **243**、`shell.css` **1995**；ratchet 基线 T-0031 记录 226 / 1995 | 独立计数 + REV-T-0031:43 |

结论：ADR 中约 1/3 的基础设施已在位（单例、词汇、hover 定时、状态属性），其余为**净新增**。

## 3. 可行性判定：现有行预算内不可实现

| 约束 | 实测 | 判定 |
|---|---|---|
| `agent-tools-ui.js` ≤300（未入 baseline，按新文件计） | 243，余 **57** 行 | 不足。拖拽(~40-60)+缩放(~35-50)+引导线(~30-50)+键盘(~20-30)+状态/markup/aria/8 色(~30-50) ≈ **150-240 行**，即使高度压缩也远超 57 |
| `shell.css` 1995 冻结（L12「只许减不许增」，T-0031 已 ratify 1995） | 1995，余 **0** 行 | 不足。7 令牌 + 外壳/头栏/抓手/色点/控件/8 色/引导线/焦点环/reduced-motion/forced-colors ≈ **60-120 行**净新增，必须靠等量删除抵消；ADR 未给抵消方案 |
| `content/` 直接 .js 硬上限 10 | **10/10** | 不能在该文件夹直接新增模块（新违规 FAIL，非债务 WARN） |
| `ui/` 直接 .js 债务登记 `directFiles:16` | **16/16** | 不能把新模块塞进 `ui/`（17 即新违规） |

**技术路径存在，但 ADR 没写，因此按现状不可派发实现**：
1. 新建 `content/popover/` 子文件夹，放 ≤300 行模块（drag / resize / guides+keyboard 各自成文），并按 L12 G1/G2 写五段 README；或由 Lead 明确裁决 `content/` G3 豁免/债务重登记（需写入决策索引）。参考先例 `ui/dev-annotator-drag.js`（46 行）只覆盖 pointer capture + clamp，**不含** 3px 阈值、260ms 封印、键盘、引导线，不可直接复用为完整解。
2. CSS ratchet 需 Lead 明确二选一：显式 re-baseline（写 `Decision:`/决策索引），或净零压缩（等量删旧规则）。REV-T-0017 N1 已确立「先压缩、不悄悄 re-baseline」判例；本次规模远大于当时的 +3 行。
3. 新增测试文件 ≤400 行——此项无问题。

**L13 张力**：革命式替换要求删除旧视觉基线（上述 `.agent-tool-detail` 规则 + 原生 `resize:both`），而 L12 要求净行数不增——两者只有「删旧规则腾出的行数 ≥ 新 Covenant 规则行数」才兼容。ADR §10 验收清单没有行预算行，也未指认新文件落点，这必须由 B1/B2 补齐。

## 4. 各项要求的可行性（结论在 B1-B3 解决后）

- **Covenant 视觉令牌 / 窗口外壳 / 头栏 / 控件 / 同色引导线 / z 带**：语义明确、行锚点可复查，**设计可行**；落在 CSS 预算外（见上）。注意 Covenant 令牌 `--bg/--panel/…` 与 Chorus `ui/tokens.css` 既有 `--color-*` 体系并存，需 design-lead 确认不产生双语义（L13）。
- **拖拽（pointer capture / 3px / 260ms / viewport clamp / keyboard）**：全部语义可实现，浏览器原生 API 足够；钳制算法需 Q1 默认值；键盘回退是 Chorus 补充、非借用，需明确写入验收；成本在 57 行余量之外。
- **缩放（280×200 最小 / viewport-16 最大 / 左上锚定 / 键盘等价 / minimize 时隐藏）**：可实现；数值参数由 Q3/Q5 定默认，L6 复核。
- **五态**：词汇与 hover/unpinned/pinned/minimized 已有；`resizable` 目前只是 CSS `resize:both` + 属性字符串，需改为真能力标志 + 手柄 + 键盘 + 钳制。`clicked` 归入 `unpinned` 的口径已与 ADR 一致。可行但属重写。
- **portaled singleton**：已满足，无需改动；这是 ADR 唯一可零成本落地的硬要求。
- **L13 革命式替换**：ADR 表述正确（§1、§8、§11），但必须落实为「删除现有 `.agent-tool-detail` 视觉规则与原生 resize」，不得保留兼容 shim；与 L12 的净零约束共同构成 B1。

## 5. Q1-Q7 分类

| # | 问题 | 结论 | 理由 |
|---|---|---|---|
| Q1 | 拖拽整窗钳制 vs Covenant 原文不钳制 | **非阻塞：默认 + L6** | 可逆参数；按 ADR 默认实现，L6 向用户明示这是有意差异并确认 |
| Q2 | 位置/尺寸跨进程重启持久化 | **非阻塞：默认本轮不做 + Q22 保持 OPEN** | ADR 已明确本轮只进程内；现有单例 portal 已满足，无新增存储 |
| Q3 | 最小尺寸 280×200 | **非阻塞：默认 + L6** | 纯数值，L6 复核即可 |
| Q4 | minimize 折叠形态（仅头栏 vs 色点角标） | **非阻塞：默认仅头栏 + L6 视觉** | 且为 Chorus 扩展（非 borrowed），L6 确认形态 |
| Q5 | 缩放手柄常显 vs hover/聚焦显 | **非阻塞：默认常显 + L6 视觉** | 视觉密度决策，可逆 |
| Q6 | 保留核验/复制、去掉连线控件 | **非阻塞：默认 + L6** | 与「详情窗只读」一致；连线=写操作应删除；影响头栏控件集合但不阻塞编码 |
| Q7 | z-index 带与 Chorus 浮层统一 | **阻塞（B3）** | ADR 的 15/20+/50 与 Chorus 实际值冲突：tab-menu=20、history-menu=40、history-detail=41、tool-detail=42、file-toc=100、toast=300、tooltip=301。默认值会把窗压在已有浮层下（回归）或违背 ADR 的「z-order 借用 Covenant」声称。「集成时核对」不是决策；需 Lead + design-lead 先定统一 z-index 映射并写入 ADR/决策索引 |

**汇总：真正阻塞实现的是 Q7（外加 B1/B2 两个 ADR 未覆盖的预算/结构条件）；Q1-Q6 均可按 ADR 默认值实现并在 L6 复核。**

## 6. 放行条件（请 Lead 裁决后再派发实现）

- **B1**：给出 ADR-0030 的实现文件计划与行预算表（含 JS 新模块落点、CSS re-baseline 或净零压缩方案），并经 Lead 记录决策。
- **B2**：解决 `content/` 10/10 与 `ui/` 16/16 的 G3 约束——新建带五段 README 的子文件夹，或明确的 Lead 豁免/债务重登记。
- **B3**：决议 Q7 的 Chorus 统一 z-index 映射（逐项列出 20/40/41/42/100/300/301 与 Covenant 15/20/50 的对应），写入 ADR §11 与决策索引。

## 7. 边界声明

本 verdict 是 M4 预置协议下的独立 dev 可行性评审，**不批准实现**、**不替代验收 L0–L6**。门禁未跑（无实现）；L5 真实 DSH 会话与 L6 用户点检仍由 Lead 组织，Agent 不得代替；D-239 未关闭前 T-0035 L6 仍记失败。**未把任何任务标记为 complete**；本轮仅写本 verdict 文件。
