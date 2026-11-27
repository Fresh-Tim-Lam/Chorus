# T-0061（重试）：单容器 accordion 与组级能力类别实现证据

> **用途**：登记 T-0061 对 D-255 / D-256 / D-258（ADR-0027 S1–S8、ADR-0029 R30–R38）的实现层落地、门禁输出、冻结预算与保留项。**这不是验收通过证明**：验收 L5（真实会话，当前 CDP 阻断）与 L6（用户点检）未做；T-0061 / D-255 / D-256 未标记完成，关闭权不在本执行者。

## 1. 写域（逐文件回报）

| 路径 | 变更 |
|---|---|
| `src/desktop/renderer/shell/content/agent-tools-ui.js` | 革命式移除双栏：删 `.agent-tools-columns/-left/-right` markup、`data-testid`、右栏写入路径与 `agent-tools-list`；单容器 header + `agent-tool-buttons`；`setHostInner` 前后接 `focusSnapshot`/`restoreFocus`；两处 `popover.open`（click/hover）统一经 `openDetail` 预计算并传入 `capabilityCategoryDisplay`；`expanded` 每 mount 一份、`load()` 重置为 `null` |
| `src/desktop/renderer/shell/content/popover/tools/capability.js`（新，36 行） | `deriveCapabilityCategoryDisplay(tool, registry)` + 纯 id 索引 `indexTools()`；operation→精确解析 `parent` 组条目取 `name`、group→自身 `name`、atomic→`primitive`、未解析→`未记录`；无细项能力串回退、无 `replace(/^chorus`/`split('.')` 前缀派生、不写注册表 |
| `src/desktop/renderer/shell/content/popover/tools/accordion.js`（新，99 行） | `createAccordionState` / `groupModel` / `groupItemsMarkup` / `accordionMarkup` / `toggleGroup` / `focusSnapshot` / `restoreFocus`；组按钮原生 `<button>` + `aria-expanded`/`aria-controls`/`aria-label`、角标=`groupModel().leaves.length`（D-234）、受控区 `role="group"` + 唯一 id + `hidden`；toggle 只局部改属性与 `hidden`，不整体重绘；焦点在被折叠区时先移回组按钮 |
| `src/desktop/renderer/shell/content/popover/tools/README.md`（新） | 子目录 G1/G2 五段语料；说明为何置于子目录（父目录直接源码保持 10/10，G3 硬上限） |
| `src/desktop/renderer/shell/content/popover/manager.js` | `open()` 接收 `capabilityCategoryDisplay`，写入 WindowRecord；去重激活时若派生值变化则刷新并重绘；其余决策阶梯（CAPACITY=10、瞬态唯一、显式拒绝、绝不静默关 pinned）未改 |
| `src/desktop/renderer/shell/content/popover/markup.js` | `toolDetailMarkup(tool, derived)`；「能力类别」只读派生值，缺省 `未记录`，不再读 `tools[].tags.capability`；`popoverMarkup` 从 record 透传派生值；五字段顺序与 D-251 渲染边界逐字保留 |
| `src/desktop/renderer/shell/shell.css` | 删除 `:948–950` 双栏 grid / `:empty` 规则，改为 `.agent-tool-buttons`/`.agent-tool-badge`/`.agent-tool-region[hidden]`；Q11 视觉、Covenant 令牌、rAF 拖拽相关 `.cvn-*` 规则未动 |
| `src/desktop/renderer/shell/content/popover/README.md` | 登记两个新模块与冻结预算口径（182/1989） |
| `tests/unit/t0031-agent-tools-ui.test.ts` | 就地删除/翻转 R36 点名的双栏正向断言（`:75/:79/:81-85/:147/:250/:252-253/:29`）；改为单容器 accordion + 状态机/角标/aria/焦点/surgical DOM 断言；预算 pin 182/1989；新增 stale-literal 扫描 |
| `tests/unit/t0051-declared-detail-fields.test.ts` | 删除 `tags.capability.join(' / ')` 能力类别断言（原 `:63`），改为组级派生值 + 细项串负向 + 三条禁令源守卫；`:197` CSS 预算 1991→1989；popover 目录计数随拆分更新 |
| `tests/unit/t0024/t0034/t0040/t0041/t0045/t0056-*.test.ts` | 仅把陈旧 CSS 预算字面量 1995/1991 与 tools 模块上限 300 改为冻结值 1989/182；无其他语义改动 |
| 本文件 | 新增实现证据（append-only） |

未改：`agent-detail-content.js`（仍 267 行、原样挂载）、`team/tools.json`、`todo/`、任务板、`docs/`、索引、AOCI。

## 2. 语义核对

- **L13**：`src/**` 与 `tests/**` 中 `agent-tools-columns/-left/-right/-groups` 仅存在于 t0031 的负向断言；无隐藏 wrapper、别名属性、双渲染路径或 shim。
- **Accordion**：单容器顶层同时列组按钮与顶层 atomic tool 按钮；`expandedGroupId` 初始 `null`、至多一组；点另一组切换、再点同组收起；点 tool 只走 `intent:'click'|'hover'` 开详情、不改展开态；角标 D-234 叶子数（id 去重、`expandsTo` 全计、与选中/展开无关），`Tools.<组数>.<项数>` 不变。
- **aria / 焦点**：组按钮原生 `button`、`aria-expanded` 恰 0 或 1、`aria-controls` 指向同容器唯一 id，折叠区 `hidden` 但 id 仍在 DOM；surgical toggle 保持被点按钮 DOM 节点不变；焦点在被折叠区内时先 `focus()` 再隐藏；整段重绘走 `focusSnapshot`/`restoreFocus`，目标缺失回落 `data-testid="agent-tools"` 容器（新增 `tabindex="-1"`，不进 tab 顺序）。
- **组级能力**：`chorus.evidence.read → evidence`、`chorus.decision.create → decision`、`chorus.task.create → task`、`group → 自身 name`、`primitive.read → primitive`、parent 悬空/组缺失/组无 name → `未记录`；细项串不得出现在该字段；派生值经 `manager.open` → WindowRecord → `popoverMarkup` → `toolDetailMarkup(tool, derived)`；`markup.js` 不访问 registry、不读细项能力串；`tags.capability` 保留不改，仅服务绑定/筛选。
- **保留项**：vector 按钮、五字段详情、Q11 浅染、10 窗管理器、rAF 拖拽、无 guide line 均未改；D-244 持久 hover、D-247 十窗与逐窗 ownerId、D-248 只读声明事实由原测试继续覆盖。

## 3. 行数预算（机器实测）

| 文件 | 冻结 / 上限 | 实测 |
|---|---|---|
| `agent-tools-ui.js` | 182 / 300 | **147** |
| `popover/tools/accordion.js` | ≤300（新模块） | **99** |
| `popover/tools/capability.js` | ≤300（新模块） | **36** |
| `popover/markup.js` | 98→99 / 300 | **99** |
| `shell.css` | 1989 / 1995 | **1988** |
| `t0031` / `t0051` | ≤400 | **387 / 235** |

两新模块置于 `content/popover/tools/` 子目录：父目录直接源码仍 10/10，`pnpm check` 的 G3 硬上限（10）未被突破；这是把 D-258 B5「182 行放不下则新建 ≤300 行模块」与 G3 同时满足的唯一落点。测试 pin 182/1989，tests/unit 中 1995/1991 与 tools 模块 300 预算字面量已清零（由 t0031 扫描证明）。

## 4. 门禁（执行者实跑，贴出口码）

```
pnpm test       exit=0   161 files / 1164 tests passed
pnpm typecheck  exit=0
pnpm build      exit=0
pnpm check      exit=0   src-layout OK / shared navigation OK / role contracts OK（25 debt WARN 为存量登记）
```

`git diff --check`：见提交前核对；写域白名单核对：`git status --short -- src tests evidence/AGENT-UI-ANNOTATIONS-001` 仅列上表文件。

## 5. 边界与风险

- L5 仍被 CDP 入口阻断（`l5-cdp-probe-blocked.md`），本轮未做真实会话截图/逐步断言；L6 用户点检未做。设计/实现通过不等于验收通过。
- hover 派生值在 `popover.open` 两处边界预计算；去重激活同一 toolId 时会刷新派生值并重绘窗口（不改变生命周期）；该重绘路径未在真实 GUI 中观察，属 L5 待验项。
- 顶层 tool 按钮判定依赖 `groupModel().granularity === 'atomic'`（注册表 `kind=primitive` 条目）；若未来新增非 primitive 的 atomic 条目，仍需 L6 复核分类文案。
- 不标记 T-0061 / D-255 / D-256 完成；关闭、验收与 R1（如涉及）由 Lead / 用户执行。

```
Decision: T-0061 按 L13 以单容器 accordion 革命式替换 tools 双栏（组/顶层 tool 按钮、角标=D-234 叶子数、至多一组展开、原生 button+aria+focus 保留），详情能力类别取组级派生、未解析=未记录、无细项串回退与前缀伪造；派生经 popover.open 双边界预计算并透传 WindowRecord→markup；冻结预算 182/1989 只减不增，超额逻辑落 content/popover/tools/ 子目录新模块以同时满足 G3；就地翻转 t0031/t0051 旧断言并 pin 冻结值。
Why: 保留双栏或细项能力串即为双语义/兼容污染（L13/D-258 B3-B4）；整体 innerHTML 重绘丢焦点违反 R31（B5）；只 pin 300/1995/1991 无法证明 L12 棘轮不增长；新模块放父目录会触发 G3 硬上限 10。L5/L6 未做，不宣称验收通过或任务完成。
```
