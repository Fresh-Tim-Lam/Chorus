# T-0052：ADR-0031 多窗口管理器实现（D-247 / D-250）

> schema: chorus/evidence-note/v1
> task: T-0052（dev-implementer 实现派发；**不是**任务关闭、D-247/D-250 关闭、验收 L5/L6 或评审通过）
> decision: [`../../todo/decisions.md`](../../todo/decisions.md) D-247（上限 10）、D-250（ADR §18 返工定稿）
> design: [`../../docs/design/0031-popover-multiwindow.md`](../../docs/design/0031-popover-multiwindow.md) §1–§18；输入评审 `REV-T-0048-dev-reviewer` / `REV-T-0048-design-lead` / `REV-T-0050-dev-reviewer`
> date: 2026-11-27
> status: implemented-gates-run-not-accepted

## 1. 用途

记录把单例 popover 按 D-237/L13 **革命式替换**为多窗口管理器（ADR-0031 §18）的实现落地：模块归属、关键不变式、迁移的测试、门禁输出与剩余风险。本证据只记录实现，不关闭任何任务或决策，不代替验收 L5/L6。

## 2. 实现落点（写入范围严格受限）

| 文件 | 行数 | 单一职责 |
|---|---:|---|
| `popover/ids.js`（新） | 46 | `windowId=toolId#ordinal` 格式化/解析、按 toolId 单调不复用 ordinal、`slug`/`titleId`、最小空闲槽 1..10 |
| `popover/registry.js`（新） | 77 | 无 DOM 的 keyed 权威 + `CAPACITY=10` + 逐窗 `isPersistent`/`hasPersistent` + activate/detach |
| `popover/window-node.js`（新） | 94 | 单窗 `.cvn-win` DOM/焦点：`place(record)`、`focusHead`、`raise`、`rerender`、`destroy` |
| `popover/interactions.js`（新） | 162 | 单窗指针/键盘手势：3px 阈值、260ms 封印、rAF 合帧、只写本窗 geometry |
| `popover/manager.js`（新） | 240 | 唯一 portal + 唯一 portal-level `.cvn-live`、开/关决策阶梯、focus/owner/播报、`snapshot()` 只读视图 |
| `popover/controller.js`（存量 295→43） | 43 | 事件→manager API 薄适配 + `createPopoverController()`；净减 252（≥115） |
| `popover/markup.js`（存量 41→89） | 89 | 删逐窗 live span；每窗可见 `#ordinal` + 唯一 `titleId` 自匹配 `aria-labelledby`；五字段详情渲染逐字不变 |
| `popover/geometry.js`（存量 140） | 140 | `cascadeOffset` `%8`→`%10`（1..10→0..162），行数不增 |
| `agent-tools-ui.js`（存量 167→182） | 182 | 每 mount `ownerId` 贯通 open/open/scheduleHoverClose；`stop()`→`closeByOwner()`；`chorusTest=1` 唯一只读 CDP 缝 |
| `shell.css`（存量 1991） | 1991 | **0 新增行**；复用 `.cvn-live`(976)、`.cvn-win` z=50/60(955–956)、`.cvn-title`(962) |
| `popover/README.md` | — | 按 G2 更新五段语料（职责/边界/依赖/设计取舍/约束）索引全部新模块 |

`content/` 直接 `.js` 仍 **10/10**；新模块全部落在 `content/popover/` 子目录，未塞入 `ui/`（16/16）、无新 G3 登记、无 re-baseline。

## 3. ADR §18.1 M1–M6 逐条落地

| # | 实现 |
|---|---|
| M1 | `open({toolId,tool,trigger,intent,ownerId,forceNew?,replaceId?}) -> {ok,action?,id?,reason?}`；`forceNew`/`replaceId` 仅 manager API；`chorusTest=1` 时装 `window.__CHORUS_POPOVER__ = () => popover`（零业务逻辑、无第二 manager），`snapshot()` 露出 size/ids/titleIds/titles/liveText；未知 `replaceId`→`no-such-id` 且状态不变 |
| M2 | mount 生成 `tools:<agentId>:<++mountSeq>`，贯通 click/hover open 与 `scheduleHoverClose(ownerId)`；`stop()` 先注销监听再 `closeByOwner(ownerId)`；无全局 `hide()`；旧 `show(tool,trigger,bool)` 删除且无 shim |
| M3 | t0034/t0040/t0041/t0044/t0045 同提交重写；断言落到 `window-node.js`/`interactions.js`/`manager.js`；计数为具体数字、`reason` 具体字符串、节点同一性；加 L13 单例字段与旧 `show` 负向断言 |
| M4 | 每窗可见 `shown(name)+' #'+ordinal`；`titleId=cvn-title-'+slug(windowId)+'-'+createSeq`；根 `aria-labelledby` 指向本窗 title 节点；10 窗 10 个唯一 id；无硬编码 `id="cvn-title"` |
| M5 | `cascadeOffset` 改 `%10`；调用点由 `occupied.size` 改为 `record.windowOrdinal`（`smallestFreeSlot(usedSlots,10)`，关中间窗可复用槽）；`occupied` 只服务颜色；测 1..10 十值/十坐标/十窗十槽 |
| M6 | manager 建 portal 时恰好创建 1 个 portal 级 `.cvn-live`；`markup.js` 删逐窗 span；`announce()` 只在 manager；10 窗时 portal live=1、逐窗=0 |

N1（10 explicit clicks→10 persistent）、N2（可见 ordinal）、N3（`activeId`=最上层/最后激活）、N4（去重激活 minimized 先还原 `previous`）、N5（D-243 四指标在 ADR §18.4，L5 由 Lead 逐条核验）均按 §18.5 落地或在 L5 边界保留。

## 4. 测试迁移与新增

- 迁移：`t0034`(278)、`t0040`(297)、`t0041`(314)、`t0044`(336)、`t0045`(381)；另同步 `t0031`(268)、`t0051`(202) 的模块归属/文件数断言（五字段渲染与 D-240/241/242 断言逐字保留）。
- 新增：`t0052-window-registry.test.ts`(124) 纯身份/槽位/registry/cascade；`t0052-window-manager.test.ts`(291) 10 窗并存、cap 拒绝、forceNew/replaceId、minimized 去重还原、逐窗隔离/焦点/清理、双 mount owner 隔离、CDP 缝 snapshot、L13 负向。
- 全部测试文件 ≤400 行；断言具体到 `reason` 字符串、节点同一性、坐标值、live 文本、计数，无「不抛错」式空洞通过。

## 5. 门禁（本轮实测）

| 门禁 | 结果 | 输出摘要 |
|---|---|---|
| `pnpm test` | PASS | `Test Files 160 passed (160)`；`Tests 1141 passed (1141)`；duration ≈10s |
| `pnpm typecheck` | PASS | `tsc -p tsconfig.json --noEmit`，exit 0 |
| `pnpm build` | PASS | `tsc` + `copy-renderer-contracts.mjs`，exit 0 |
| `pnpm check` | PASS | version/layout/granularity/src-layout/shared-navigation/role-contracts 全 OK，exit 0；25 项既有 debt WARN（含新增 popover 10 直接 .js 的 G3 软上限 WARN，非 error、未登记新 debt、未 re-baseline） |

实测行数（test `lineCount` 同口径）：见 §2 表与 §4 段。

## 6. 边界与剩余风险

- **未关闭** T-0052 / D-247 / D-250；未标记任何任务 complete；评审通过 ≠ 验收通过。
- **验收 L5 未做**：Lead 须在真实 DSH Electron（`chorusTest=1`）用 `window.__CHORUS_POPOVER__()` 跑 §18.4 逐步脚本，断言 result/size/id/live、`no-such-id`、owner 双 mount、10 窗可见 ordinal/唯一 aria/live 计数/级联分布，并按 D-243 四指标逐条核（compositor 帧源、≥120 moves/s、p95 ≤16.7ms、>50ms long task=0、连续丢帧 ≤2、位置偏差 ≤1 帧）；mock/单测 ≠ 真实会话。
- **验收 L6 未做**：用户点检「最多同时 10 窗」「D-244 无回归」「序号可区分」「满窗提示可理解」「显式替换不静默关闭固定窗」；OQ-1/3/5/6/7 仍待 L6。
- **G3 软上限 WARN**：`content/popover/` 直接 `.js` 由 5 增至 10（软上限 6、硬上限 10），`pnpm check` 判 WARN 且 exit 0；这是 ADR §18.2 规定的 5 个新模块落点所致，未登记新 debt / 未 re-baseline（D-240）。
- **dev-reviewer N3**：拖拽中若另一窗被 `activate()` 并 `appendChild`，拖拽窗释放后落到其下方，按 §18.5 留作 L5 边界观察，本轮不新增规则。
- 未触碰 D-246 按钮字形/视觉、D-248 详情字段（T-0051/T-0053 五字段逐字不变）、z 权威表（D-240）、`content/` 直接 `.js` 计数、跨进程持久化（Q2 OPEN）。

## 7. 决策留痕（L10）

```
Decision: T-0052 按 ADR-0031 §18（append-only SUPERSEDES）一次性实现 D-247/D-250：进程级唯一 manager + keyed registry（windowId=toolId#ordinal，序号单调递增不复用）+ CAPACITY=10（最小空闲槽 windowOrdinal 1..10）+ 满窗「去重激活→回收唯一瞬态→reason:'cap'/显式 replaceId」（绝不静默关闭 pinned）；约 250 行逐窗 DOM/手势/焦点迁至 window-node.js(94)/interactions.js(162)，另建 ids.js(46)/registry.js(77)/manager.js(240)，每个 ≤300 且单一职责；controller.js 295→43（净减 252）、shell.css 1991 不增、content/ 直接 .js 10/10；M1 API-only + chorusTest=1 只读 CDP 缝，M2 ownerId 贯通且 stop()→closeByOwner，M3 显式迁移五个旧测试保覆盖非空洞，M4 每窗可见 #ordinal + 唯一 titleId/aria-labelledby，M5 cascade 函数与调用点双修 + 1..10 测试，M6 单一 portal-level aria-live；t0034/t0040/t0041/t0044/t0045 同提交重写并新增 t0052 双文件，README 五段语料按 G2 更新。本轮只写 popover/、agent-tools-ui.js、shell.css（0 行变更）、tests/unit、本证据，不关闭任何任务/决策。
Why: 单例结构（单 state/windowNode/timer/手势/触发焦点/颜色/mod8）在结构上只能显示 1 窗，改常量会状态串线、重犯 D-244 悬停误关、焦点错还与 8→10 完全重叠；按 D-237/L13 必须删除单例语义且不留 shim。满窗用显式拒绝+显式替换保证用户固定内容不被静默关闭且行为可测；模块拆分与净减行数守住 L12 棘轮与 G4，唯一 portal/唯一 live node 与逐窗 record 避免 a11y 缺陷和状态串线。门禁 L0/L1/L4/pnpm check 由实现者跑并贴输出；验收 L5（Lead 真实会话+bridge+D-243）与 L6（用户点检）不由本实现或证据代替。
```
