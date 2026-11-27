# D-250：ADR-0031 多窗口设计返工项

> **用途**：记录 dev-reviewer 对多窗口设计的 request-changes。
> **评审**：[`../../.chorus/reviews/REV-T-0048-dev-reviewer.md`](../../.chorus/reviews/REV-T-0048-dev-reviewer.md)。
> **状态**：不可派实现，先修 ADR。

## 必修 M1–M6

```text
M1 forceNew / replaceId 的调用路径：
   明确 API-only 还是新增 UI 触发；L5 的显式替换步骤必须可执行

M2 ownerId 贯通：
   agent-tools-ui.js 的 open 需带 ownerId
   stop() 需 closeByOwner() 而不是 popover.hide()

M3 测试迁移：
   t0034 源正则、t0040/t0041/t0044/t0045 单例断言需显式重写并保留覆盖

M4 10 窗标题与 a11y：
   title+ordinal 可见
   id 不可硬编码 cvn-title，aria-labelledby 需逐窗唯一

M5 cascade 调用点：
   不能只把 %8 改 %10；controller 传 occupied.size≤3，
   调用点必须改为窗口序号/实例序，测试 1..10

M6 aria-live：
   单一 portal-level live node
   删除/不使用 per-window live span
```

## 追加：design-lead N1–N5（T-0048 复审）

```text
N1 §5.1 “持久窗最多 9 个”是错误的无条件表述。
   正确口径：存在 transient hover preview 时持久窗 ≤9；
             没有 transient 时，10 次显式点击必须得到 10 个持久窗。
   必须加 10 explicit clicks → 10 persistent windows 单测验收。

N2 重复 toolId 的 ordinal 必须可见，不只是 windowId 内部字段。
N3 activeId 需明确为 topmost / last-activated，不等同焦点拥有者。
N4 dedup 激活 minimized 窗口时是否自动 un-minimize，必须写明。
N5 L5 验收清单必须包含 D-243 第 4 指标：位置偏差 ≤1 帧。
```

## 行数风险

```text
controller 295/300，L12 棘 ratchet only-decrease
ADR 必须明确 ~250 行 per-window DOM/gesture/focus 逻辑落到哪些新模块
新模块每个 ≤300，职责单一
测试每个 ≤400
shell.css 不增长
```

## 边界

设计返工先做；实现任务在复审通过后派。T-0047 美工按钮组为另一条独立线。

## D-250 返工落地（T-0050，2026-11-27，append-only）

> 证据类型：设计返工痕迹（design trace，**不是**评审通过、**不是**验收 L0–L6、**不是**任务/决策关闭、不授权实现派发）。
> 产物：[`../../docs/design/0031-popover-multiwindow.md`](../../docs/design/0031-popover-multiwindow.md) §18「D-250 request-changes 修订」：append-only SUPERSEDES，§1–§17 原文保留为历史、逐条可追溯（D-237 / 不变量 L13）。
> 本轮唯一写入：ADR-0031 追加 §18；本证据追加本节。上文「必修 M1–M6 / 追加 design-lead N1–N5 / 行数风险 / 边界」原文保持不动。
> 复核基线（2026-11-27 实测）：`controller.js` 295、`agent-tools-ui.js` 167、`geometry.js` 140、`state.js` 60、`markup.js` 41、`frame.js` 42、`shell.css` 1991、`content/` 直接 `.js` 10/10、`team/tools.json` 13 工具。

### M1–M6 逐条闭合（对照上文「必修 M1–M6」）

| # | 上文必修 | 定稿口径（ADR §18.1） |
|---|---|---|
| M1 | forceNew/replaceId 调用路径；L5 显式替换须可执行 | **API-only scope**（不新增 UI、不发明手势，OQ-2 收口为 API-only）。固定 `open({toolId,tool,trigger,intent,ownerId,forceNew?,replaceId?})`；renderer 装唯一只读测试缝 `window.__CHORUS_POPOVER__ = () => controller`（仅 `chorusTest=1`，零业务逻辑、不得建第二个 manager）；L5 在真实 Electron 用 CDP `Runtime.evaluate` 执行 forceNew 与 replaceId 两次调用，断言 result / registry.size / id / live 文本、未知 id 返回 `no-such-id` 且状态不变 |
| M2 | ownerId 贯通；stop() 用 closeByOwner 而非全局 hide | mount 生成 `ownerId='tools:'+agentId+':'+ ++mountSeq`；`agent-tools-ui.js:144/150/153` 的 open/open/pointerout 全部带 ownerId（intent click/hover、scheduleHoverClose(ownerId)）；`:165` 的 `popover.hide()` 删除改 `closeByOwner(ownerId)`；旧 `show(tool,trigger,bool)` 删除不 shim（L13） |
| M3 | t0034/t0040/t0041/t0044/t0045 单例断言迁移且保覆盖 | 逐文件迁移表（§18.1-M3）：t0034 render/pointer 正则与 `window.setTimeout` 计数改落新模块（全 `popover/*.js` 合计恰 1）；t0040 cascade/markup/预算；t0041 逐 record 焦点；t0044 live 读数改 portal 级；t0045 registry 谓词 + owner 门控 + 预算。保留原行为覆盖与 REV-T-0044/45 非空洞标准，加 L13 单例字段负向断言；每测试文件 ≤400 |
| M4 | 每窗可见 title+ordinal；id 非硬编码、aria-labelledby 唯一 | 可见标题 `tool.name + ' #' + ordinal`（每窗都有）；`titleId = 'cvn-title-' + slug(windowId) + '-' + createSeq`（createSeq 进程单调，DOM-safe、十窗唯一）；根 `aria-labelledby="<titleId>"` 指向本窗 title 节点；禁任何 `id="cvn-title"` / `aria-labelledby="cvn-title"`；复用 `.cvn-title` 现有 CSS |
| M5 | cascade 调用点不能只改 %8；传 occupied.size≤3 须改序号；测 1..10 | `geometry.js` 改 `%10`（1..10 → 0..162）；**调用点** `controller.js:280` 由 `occupied.size` 改为 `record.windowOrdinal`（open 时按最小空闲槽 `min k∈1..10` 分配、生命周期不变），弃「持久窗计数 + 1」（关中间窗会撞槽）；`occupied` 只服务颜色；测 `cascadeOffset(1..10)` 十值、`openPosition` 十组坐标、10 窗 10 槽；负向断言无 `occupied.size` 参与位置 |
| M6 | 单一 portal-level aria-live；删逐窗 live span | manager 建 portal 时恰好建 1 个 `<span class="cvn-live" data-testid="cvn-live" aria-live="polite">`；`markup.js:39` 删逐窗 span；`announce()` 只在 manager 实现并写该节点，逐窗拖拽/缩放/复制/满窗/替换/closeByOwner 全经 manager；禁逐窗 `querySelector('[data-testid="cvn-live"]')`；10 窗时 portal live 数 =1、逐窗 =0；复用 `shell.css:976`，零 CSS 增长 |

### design-lead N1–N5 逐条闭合（对照上文「追加」段）

| # | 定稿口径（ADR §18.5） |
|---|---|
| N1 | §5.1 改为条件式：仅存在唯一瞬态预览时持久窗 ≤9；10 次显式点击得 10 个持久窗；加单测用例（§18.3-2） |
| N2 | 每窗可见 `#ordinal` + 唯一 `titleId`（并入 M4） |
| N3 | `activeId` 定义为最上层 / 最后激活的窗（Esc / 外部点击目标），键盘焦点跟随原生点击 + 逐 record `returnFocus`，pointerdown 只置顶不抢焦点 |
| N4 | **去重激活 `minimized` 目标先还原 `previous` 生命周期**（`state.js:45–48` 已有 `previous`），再置顶 / 刷新 / 必要时聚焦；不留 42px 折叠头栏；加去重激活用例（§18.3-2） |
| N5 | L5 清单逐条列出 D-243 四指标含「位置偏差 ≤1 帧」（§18.4） |

> dev-reviewer N3（拖拽中被激活窗的 DOM 顺序）保留为 L5 边界观察项，不新增规则。

### 行数与模块分配（对照上文「行数风险」）

| 去向 | 职责（单一） | 预算 |
|---|---|---|
| 新 `ids.js` | 身份/槽位分配（纯） | ≤300（约 50） |
| 新 `registry.js` | 记录 + 开/关纯决策（无 DOM） | ≤300（约 150） |
| 新 `window-node.js` | 单窗 DOM 与焦点（约 150 行） | ≤300 |
| 新 `interactions.js` | 单窗指针/键盘手势（约 110 行） | ≤300 |
| 新 `manager.js` | 进程级编排：portal + 唯一 live + 生命周期/焦点/清理/播报 | ≤300（约 160） |
| `controller.js`（存量 295） | 薄适配 + `createPopoverController()` 工厂 | **≤180（净减 ≥115，L12 棘轮）** |
| `markup.js`（41） | 删逐窗 live、渲染唯一 titleId/可见 ordinal | ≤300 |
| `agent-tools-ui.js`（167） | M2 ownerId 贯通 | ≤300（约 200） |
| `shell.css`（1991） | 0 新增行（`.cvn-live`:976、z=50/60:955–956 已存在） | **1991 不增** |

约 250 行逐窗 DOM/手势/焦点主要落入 `window-node.js` + `interactions.js`（合计约 260）；每新模块 ≤300 且职责单一；`content/` 直接 `.js` 仍 10/10；无新 G3 debt、无 re-baseline；实现提交须按 G2 更新 `popover/README.md` 五段语料（本轮不改）。

### 测试与验收更新（对照上文「行数风险 / 边界」）

- 新增测试要求 9 类：id/槽位、registry/cap（含 10 持久窗、forceNew/replaceId、minimized 去重还原）、cascade 1..10、a11y（唯一 titleId/ordinal）、live（1 vs 0）、owner（双 mount/stop/无全局 hide）、多窗隔离/焦点/清理、M3 迁移、预算（controller<295、shell.css≤1991）。沿用 REV-T-0044/45 非空洞标准。
- 验收 L5：补 bridge 可执行的显式替换步骤、owner 双 mount、可见 ordinal/唯一 aria/live 计数/级联分布；D-243 四指标 verbatim（compositor 帧源、≥120 moves/s、p95 ≤16.7ms、>50ms long task=0、连续丢帧 ≤2、位置偏差 ≤1 帧）。
- 验收 L6：补「3 色重复时靠序号可区分」「满窗拒绝提示可理解」「显式替换不静默关闭固定窗」；OQ-2 收口为 API-only；OQ-1/4/7 保持待 L6 / OPEN。
- 承接 design-lead N1–N5 全部闭合；dev-reviewer N3 留作 L5 边界观察。

### 边界

- 本轮只写 ADR-0031 §18 与本证据本节；**未改**产品代码、CSS、测试、`todo/decisions.md`、任务板、dispatch-log、索引、AOCI、其他证据（含 `popover/README.md`）。
- 未关闭 T-0048 / D-250 / D-247；未标记任何任务 complete；评审通过 ≠ 验收通过。
- 验收 L5（Lead 真实 DSH 会话 + bridge + D-243 性能）与 L6（用户点检）未做，Agent 不代替；实现任务须在复审通过后另派。

### 决策留痕（L10）

```
Decision: T-0050/D-250 产出 ADR-0031 §18（append-only SUPERSEDES），逐条闭合 dev-reviewer M1–M6 与 design-lead N1–N5：API-only + 可执行 L5 bridge；ownerId 贯通与 closeByOwner；单例测试显式迁移保覆盖；每窗可见 ordinal 与唯一 aria-labelledby；cascade 函数+调用点双修 + 1..10 测试；单一 portal-level aria-live；minimized 去重激活先还原 previous。约 250 行逐窗逻辑分配至 window-node.js/interactions.js/ids.js/registry.js/manager.js（各 ≤300、单一职责），controller 自 295 净减至 ≤180，shell.css 1991 不增。本轮只改 ADR 与本证据两文件。
Why: 这些缺口会把「架构可行」变成一次性实现派发的失败点：无调用路径则 L5 显式替换不可执行、ownerId 不通则卸载误关/泄漏、单例测试不改则 L1 失败、重复 id 与逐窗 live 是 a11y 缺陷、只改模数被 occupied.size≤3 掩盖重叠、controller 零余量且 250 行无归属违反 L12 棘轮。按 D-237/L13 以显式 SUPERSEDES 固化（非补丁），按 L10 在提交内留 Decision/Why；L5/L6 不由 Agent 代替。
```

