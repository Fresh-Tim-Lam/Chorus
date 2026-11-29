# T-0073：顶栏三段式实现（ADR-0030 §20 + §21 / D-272 / REV-T-0067 C1–C5）

> 执行者：常驻成员 dev-implementer（domain=core，mode=standard，创建时模型 deepseek-flash）。
> 任务：T-0073 `Implement v10 popover header redesign`，write_scopes = `src/desktop/renderer/shell/content/popover/markup.js`、`src/desktop/renderer/shell/shell.css`、`tests/unit`、`evidence/AGENT-UI-ANNOTATIONS-001`。
> 本文件只追加实现留痕；不改写 ADR / registry / todo / 任务状态 / 索引。

---

## 1. 前置依据（按 §21.7 硬前置逐条兑现）

| 前置 | 出处 | 本轮落点 |
|---|---|---|
| C1-1 运行时权威落 tracked src | §21.7 C1 | `markup.js`（tracked）产出三段式结构 + rail + ordinal；`shell.css`（tracked）承载构图；**零 `artifacts/` 路径读取** |
| C1-2 沿用 `POPOVER_ICONS` 先例 | §21.7 C1-2 | 8 个控件全部来自 `src/desktop/renderer/ui/icons.js` 的 `POPOVER_ICONS`（§18.3 锚点 + source SHA-256） |
| C1-3 **不新增任何图标资产** | §21.7 C1-3 | **`no new icon asset`**：§20/§21 未新增图标；头栏 8 控件（grip / pin / pin-on / minimize / restore / copy / close / resize）本就在 `POPOVER_ICONS`，故**不需要新的 source SHA-256**。`Object.keys(POPOVER_ICONS).length === 8` 有测试钉住 |
| C1-4 rail 用真实 element、禁伪元素 | §21.7 C1-4 / §16.3 | `<span class="cvn-rail" aria-hidden="true">` 真实元素；`shell.css` 与 `markup.js` 均无 `.cvn-rail::` / `.cvn-head::` |
| C1-5 `titleId`→`aria-labelledby` 链路不变 | §21.7 C1-5 | `titleId` 仍落在 `aria-labelledby` 指向的 `.cvn-title` 容器；序号是容器内**子**元素，不夺 id |
| C2-a 4px 身份条是 §16.3 既定几何 | §21.3 | rail `width: var(--space-2)`（=4px），**非新值**；未引入 `--popover-header-rail-width` |
| C2-b Q11 未决 → 暂不染色 | §21.4 | 删除 `.cvn-head` 的 12% 浅染；身份只由 rail + 8px dot 承担。Q11 仍 **OPEN**，见 §6 |
| C2-c `#9` = 窗口实例序号 | §21.5 | 渲染 `record.ordinal`（`ids.js` `nextOrdinal(toolId)` 分配、`manager.js` 写入 record）；**非 createSeq**；视觉次级 |
| C3 关闭按钮无 pressed | §21.1 | `.cvn-close` **未补** `:active`，维持「无 pressed」；10% danger 仅 `:hover`/`:focus-visible` |
| C4 冻结预算净减或持平 | §21.7 C4 | **1988 → 1988，净变化 0**，两次数值见 §4 |
| C5 16px 已交付、去盒化才是真变更 | §21.2 | 16px 视觉未动；把 `.cvn-btn`/`.cvn-pin` 从 1px 边框+不透明底改为 `transparent` + `border: 0` |

---

## 2. 实现内容

### 2.1 `src/desktop/renderer/shell/content/popover/markup.js`

头栏由「扁平一列」改为三段有序分组（§20.1 / §19.6 顺序不变）：

```text
.cvn-head
├── .cvn-rail        (span, aria-hidden)            ← 唯一身份边框载体，真实元素
├── .cvn-identity    (span)                          ← 身份区
│   ├── .cvn-grip    (span, aria-hidden)
│   ├── <button .cvn-pin data-popover-action=pin>
│   └── .cvn-dot     (span, aria-hidden)             ← 8px 身份点
├── .cvn-title-group (span)                          ← 标题区
│   └── .cvn-title   (span, id=titleId)              ← aria-labelledby 指向此处
│       ├── .cvn-title-label     ← 主标签 task.create，--fs-h2/600/primary
│       └── .cvn-title-ordinal   ← 次级 #9，--fs-xs/mono/secondary，aria-hidden
└── .cvn-actions     (span)                          ← 动作簇
    ├── <button .cvn-btn data-popover-action=copy>
    ├── <button .cvn-btn data-popover-action=minimize>
    └── <button .cvn-btn .cvn-close data-popover-action=close>
```

- 删除了旧的扁平 `const title = name + ' #' + ordinal` 拼接（双语义必须删除，不留兼容）。
- 序号缺失（`record.ordinal` falsy）时**整个** `.cvn-title-ordinal` 不渲染，不输出 `>#`。
- `record.ordinal` 经 `escapeHtml()`（`String(value ?? '')` 安全化）；不改窗口 id 规则、不改 `windowOrdinal`、不改多窗口管理器。

### 2.2 `src/desktop/renderer/shell/shell.css`

- `.cvn-head`：新增 `position: relative`（rail 定位基准）+ `gap: var(--space-4)`（标题→动作簇 8px）+ `padding: 0 var(--space-4) 0 calc(var(--space-4) + var(--space-2))`（8px 侧距 + 4px rail 让位）；**删除 12% 浅染**。
- `.cvn-rail`：`position:absolute; inset 左 0; width: var(--space-2); background: var(--popover-identity); pointer-events:none`。
- `.cvn-identity` / `.cvn-title-group` / `.cvn-actions`：三个 flex 分组；`gap: var(--space-2)`（4px）；标题组 `flex:1; min-width:0` 吸收余宽，动作簇 `flex:none`。
- `.cvn-title` 改 `display:flex; align-items:baseline; gap: var(--space-2)`；`.cvn-title-label` 承担 `ellipsis`；`.cvn-title-ordinal` 次级样式。
- `.cvn-btn, .cvn-pin`：`border: 0`、`background: transparent`、`color: var(--color-text-secondary)`；保留 32×32 命中；删 `border-color: --popover-identity` 于 `.cvn-pin.is-on`（原为盒边框，去盒化后无意义）。
- `.cvn-close`：**未改动**（无 `:active`，10% danger 维持）。
- `.cvn-actions` / `.cvn-title-group` / `.cvn-head`：**无** `border-left`/`border-right` → Q16 默认无分隔线。

---

## 3. 测试

### 3.1 新增 `tests/unit/t0073-popover-header-three-part.test.ts`（27 例）

覆盖三段式 markup、真实 rail、`aria-labelledby` 链、close no pressed、no tint / no divider、copy 几何不变、`shell.css` ratchet。

**反空转设计**：每条关键断言配负向对照，例如

- 顺序断言同时证明「存在」与「有序」；`focus order` 用 `indexOf` 单调性；
- 伪元素检测器用 `.cvn-head::before` 样本做阳性对照，证明检测器有判别力；
- 扁平串 `task.create #9` 断言 **not** 出现（旧语义已删）；
- `.cvn-close:active` **不存在**，同时 `.cvn-btn:active` **存在**（证明 matcher 非哑）；
- ratchet 断言 `after <= 1988` 且 `lineCount-1 < lineCount`（证明计数器是活的，不是常数）。

**变异验证（mutation test，证明非空转）**——逐条注入缺陷后跑本测试，均被抓到：

| 注入的缺陷 | 失败用例数 |
|---|---|
| `.cvn-head` 恢复 12% 浅染 | 1 |
| `.cvn-close:active{background:--state-active-bg}` | 2 |
| `.cvn-head::before{content:""}` 伪元素 rail | 1 |
| 标题退回扁平 `name #n` | 4 |
| `.cvn-btn` 恢复不透明底 + 1px 边 | 2 |
| `.cvn-actions` 加 `border-left` 分隔线 | 1 |

变异后已逐一还原（`shell.css` sha256 复原为 `75E76CE0…BE936B`，1988 行）。

### 3.2 迁移的旧断言（删除双语义，不留两套）

| 文件 | 旧断言 | 新断言 | 理由 |
|---|---|---|---|
| `t0040-popover.test.ts` | `toContain('decision.create #2')` / `` toContain(`task #${ordinal}`) `` | `cvn-title-label` + `cvn-title-ordinal` 结构化断言 | 扁平串已按 §20.1 S25 删除 |
| `t0041-popover-focus-color-scroll.test.ts` | `\.cvn-head{…background: color-mix(… 12% …)}` | **not** 含该 tint + rail/dot 承担身份 + head padding 断言 | §21.4 C2-b：12% 是待迁移实现态，不是已批准口径 |
| `t0051-declared-detail-fields.test.ts` | `toContain('color-mix(in srgb, var(--popover-identity)')` | **not** 含 + `.cvn-rail` 存在 | 同上 |

---

## 4. 预算实测（同一工具、同一口径）

工具：仓库既有 `lineCount()` 约定（`read(file).replace(/\r?\n$/,'').split(/\r?\n/).length`，`t0051`/`t0056`/`t0041` 同款），与 `Get-Content` / LF 计数一致。

| 时点 | `shell.css` 行数 | LF 字符数 | sha256 |
|---|---|---|---|
| **实现前（基线）** | **1988** | 1988 | `0FA021FCDE9A271E4BD3DD7A054BCC0EE567FB804A0EF4CDCAA178583DDBB68F` |
| **实现后** | **1988** | 1988 | `75E76CE087BD1A5AF227B945E699BE6B4F781D7FA6CD59F10544654832BE936B` |
| **净变化** | **0（持平）** | 0 | — |

口径说明（§21.7 C4 要求先确认）：`split('\n')` 若**保留**末尾空残段会得到 1989；ADR §21/§14 的「冻结 1989」即该口径。本表统一用「去掉末尾一个换行再计数」的仓库 `lineCount()` 口径（1988），**两种口径下净变化均为 0**（1989→1989）。首版实现为 +9、后续压缩到 +2、+1，最终通过就地合并既有单行规则达到 **净 0**；未借机新增规则块、未删任何非 `.cvn-*` 规则。

新文件行数：`t0073` 测试 ≤400（受测试钉住）；`markup.js` ≤300；`icons.js` 未改（≤59）；`content/` 直接 `.js` 保持 10/10；`popover/` `.js` 保持 10。

---

## 5. 门禁（本代理自跑，Lead 仍需亲跑 R1）

```text
pnpm test      → Test Files 163 passed (163) / Tests 1200 passed (1200)
pnpm typecheck → exit 0 (tsc -p tsconfig.json --noEmit)
pnpm build     → exit 0 (tsc + copy-renderer-contracts)
pnpm check     → exit 0 (src-layout OK: 25 debt WARN；shared navigation OK；role contracts OK)
```

- `pnpm check` 的 WARN 为**存量已登记债务**（G3 目录源码数 / G6 shim / G7 模块循环），本轮未新增、未触碰；`src/desktop/renderer/shell/content/popover` 的 G3 WARN 在其改动前即存在（模块数仍为 10）。
- `pnpm` 在 PowerShell 下把命令行回显到 stderr（`NativeCommandError` 文案），退出码为准：全部 `EXIT=0`。

---

## 6. 仍 OPEN / 未做

| 项 | 状态 | 说明 |
|---|---|---|
| **Q11 头栏染色** | **OPEN（未决）** | 本轮按 §20.2 默认「不染色」实现：身份只走 rail + dot，头栏底回到不透明 `--color-bg-raised`。原 12% 浅染**已删除**（§21.4 视其为待迁移实现态）。是否保留浅染仍由 Lead + 用户裁决；如需恢复须走 append-only 并以 L6 复核，**不得就地改百分比** |
| **Q16 分隔线** | **OPEN** | 默认**不加**；本轮无 `border-left/right`。若 L6 认为标题与动作簇过近，走 append-only 更正后再加 |
| 关闭按钮 pressed | **维持无 pressed** | 未补规则。如需补属**新决策**，须写进派发单并 L5/L6 逐项点检 |
| **L5 真实 DSH 会话** | **未做** | 由 Lead 组织；mock/单测 ≠ 真实会话。§20.5 需用计算样式核对 40/42px、1px 中性框、4/4/4/8 间隙、16/32 命中 |
| **L6 用户点检** | **未做** | 用户 only；D-239 未关闭前 T-0035 L6 仍记失败 |
| 真实 Electron 视觉 | **未做** | 本轮无 GUI 截图；rail/dot 的实际渲染、forced-colors 压平后的可辨性须 L5 实测 |

---

## 7. 风险与已知边界

1. **rail 与 `.cvn-win` 的圆角叠合**：rail 用 `border-radius: var(--panel-radius) 0 0 0` 贴合左上圆角；`.cvn-head` 有 `border-radius` 但未 `overflow:hidden`。若后续给 `.cvn-head` 加背景/描边，rail 可能溢出圆角——需 L5 目视确认。
2. **rail 在 forced-colors 下被压平**：§20.4 已声明「身份不是功能信息」，钉住态靠 `popover-pin-on` 形状 + `aria-pressed` 承担；本轮未新增任何把身份写进可及名的 ARIA（N6 合规）。
3. **`#9` 进入对话框可及名**：序号是 `aria-labelledby` 容器**内**文本，故读屏名含 `#9`（`task.create #9`）。这符合 §21.5 第 4 条「把序号纳入容器文本是 DOM 变更」的既有期望，但**属可观察的 a11y 变化**，须 L5 逐字核对六处稳定 `aria-label` 未变（有测试钉住）。序号元素自身 `aria-hidden="true"`，避免重复播报。
4. **`.cvn-title` 从块级 `ellipsis` 改为 flex + `align-items:baseline`**：超长主标签的省略由 `.cvn-title-label` 承担；极窄宽度（320px 默认宽 + 三段固定占位）下标题可能被压到很短，需 L5 目视。
5. **未做**：不改 tools 列表、详情正文、多窗口管理器、D-265 外部点击语义、z map、rAF、D-244/D-247/D-248、五字段声明详情与稳定可及名（均有既有测试守护，本轮全绿）。
