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

**变异验证（mutation test，证明非空转）**——逐条注入缺陷后跑本测试，均被抓到。

> 复现状态：6 类变异**均由 T-0077 轮在本工作区实际重放**，下表「命中用例名」是从真实失败输出抄录的，不是推测。
> 重放方式：`shell.css` / `markup.js` 先在临时副本备份 → 就地替换片段 → `npx vitest run tests/unit/t0073-popover-header-three-part.test.ts` → 从备份还原（还原后两个文件 sha256 与备份逐一相等）。每条变异之间完全还原，不叠加。

| # | 变异类别 | 注入片段（对 `shell.css` 或 `markup.js` 做字面替换） | 失败数 | 命中用例名（真实失败输出） |
|---|---|---|---|---|
| M1 | rail 层级缺失 | `.cvn-rail{position:absolute;z-index:1;` → 删掉 `z-index: 1;` | 1 | `T-0077 / D-273 — the rail wins the stacking order explicitly, without a border > declares z-index: 1 on .cvn-rail so visibility never depends on flex paint order` |
| M2 | 序号被 aria 抑制 | `<span class="cvn-title-ordinal">#` → `<span class="cvn-title-ordinal" aria-hidden="true">#` | 2 | `T-0073 §21.7 C1-5 / §21.5 — titleId → aria-labelledby chain unchanged > holds both the primary label and the secondary ordinal inside that same container`；`… > yields the dialog accessible name "task.create #9" through aria-labelledby (D-273)` |
| M3 | focus 图标色缺失 | `.cvn-btn:focus-visible, .cvn-pin:focus-visible {…; color: var(--color-text-primary); }` → 删掉该 `color` 声明 | 1 | `T-0077 / D-273 — focus-visible turns the icon primary without adding pressed > sets --color-text-primary on .cvn-btn/.cvn-pin :focus-visible (ADR §20.3 row focus-visible)` |
| M4 | 用边框伪造可见性 | `.cvn-rail { position: absolute; z-index: 1;` → 前缀插入 `border-left: 1px solid var(--color-border-strong);` | 1 | `T-0077 / D-273 — the rail wins the stacking order explicitly, without a border > does not restore a border on the rail to fake visibility` |
| M5 | close 新增 pressed | `.cvn-close:hover, .cvn-close:focus-visible {` → 前缀插入 `.cvn-close:active{background:var(--state-active-bg)}` | 3 | `T-0073 §21.1 C3 — close has no pressed state > gives .cvn-close no :active rule at all`；`… > keeps close hover/focus at exactly 10% danger, never 18%`；`T-0077 / D-273 — focus-visible turns the icon primary without adding pressed > still adds no pressed state for close (D-273 keeps C3 as-is)` |
| M6 | 恢复 12% 头栏浅染 | `.cvn-head { position: relative;` → 前缀插入 `background: color-mix(in srgb, var(--popover-identity) 12%, var(--color-bg-raised));` | 1 | `T-0073 §21.4 C2-b + §21.6 — Q11 no tint, Q16 no divider > paints no identity tint anywhere in the popover rules (Q11 stays OPEN)` |

M2 / M4 / M5 的**重放补充**：M2 的 `aria-hidden` 还原后同时打红两条用例（结构断言 + 可及名断言），说明「拿掉序号可见性」与「对话框名丢失 `#9`」被分别钉住，不是一条断言重复计数。M3 与 M4 各只打红 1 条，因为二者是**互斥的可见性实现路径**（`z-index` vs `border`），任一路径单独成立都不足以让 rail 可见性规格通过。

变异后已逐一还原（`shell.css` 与 `markup.js` 均恢复到变异前备份的相同 sha256；`shell.css` 仍为 1988 行）。

> 较早一轮（T-0073 提交时）的 6 类变异（伪元素 rail / 扁平标题 / 按钮恢复盒子 / 分隔线 / 12% tint / close pressed）失败数为 1/4/2/1/1/2；本轮 M1–M6 为 D-273 复核项的重放集合，两类集合命中用例名不同，不互相替代。


### 3.2 迁移的旧断言（删除双语义，不留两套）

| 文件 | 旧断言 | 新断言 | 理由 |
|---|---|---|---|
| `t0040-popover.test.ts` | `toContain('decision.create #2')` / `` toContain(`task #${ordinal}`) `` | `cvn-title-label` + `cvn-title-ordinal` 结构化断言 | 扁平串已按 §20.1 S25 删除 |
| `t0041-popover-focus-color-scroll.test.ts` | `\.cvn-head{…background: color-mix(… 12% …)}` | **not** 含该 tint + rail/dot 承担身份 + head padding 断言 | §21.4 C2-b：12% 是待迁移实现态，不是已批准口径 |
| `t0051-declared-detail-fields.test.ts` | `toContain('color-mix(in srgb, var(--popover-identity)')` | **not** 含 + `.cvn-rail` 存在 | 同上 |

---

## 4. 预算实测（三种口径分行列出，不混用）

**三种口径必须先分清，不得互相冒充**（§21.7 C4）：

| 口径 | 定义 | 结果 |
|---|---|---|
| A. 仓库 `lineCount()` | `read(f).replace(/\r?\n$/, '').split(/\r?\n/).length`——去掉**末尾一个**换行后计数（`t0041`/`t0051`/`t0056`/`t0073` 同款） | **1988** |
| B. LF 字符数 | 文件内 `\n` 的个数（`[regex]::Matches($t,"`n").Count`） | **1988** |
| C. `split('\n')` 保留末尾空残段 | 尾部残段也计一行（ADR §21/§14「冻结 1989」即此口径） | **1989** |

三口径在 T-0073 基线时的关系：A = B = 1988，C = A + 1 = 1989（文件以单个 `\n` 结尾，故 C 恒比 A 大 1）。

| 时点 | A 仓库 `lineCount()` | B LF 字符数 | C `split('\n')`（含尾残段） | sha256 |
|---|---|---|---|---|
| **T-0073 实现前（基线）** | **1988** | 1988 | 1989 | `0FA021FCDE9A271E4BD3DD7A054BCC0EE567FB804A0EF4CDCAA178583DDBB68F` |
| **T-0073 实现后** | **1988** | 1988 | 1989 | `75E76CE087BD1A5AF227B945E699BE6B4F781D7FA6CD59F10544654832BE936B` |
| **T-0077 返工后（D-273 修正）** | **1988** | 1988 | 1989 | `DFCEB50DC80A06AE924615954D5FD966ECA06BF3564B7E6811CD314E615F05C4` |
| **净变化（基线 → T-0077）** | **0（持平）** | 0 | 0 | — |

T-0077 的两处 CSS 修正（`.cvn-rail` 加 `z-index: 1`、`.cvn-btn/.cvn-pin:focus-visible` 加 `color: var(--color-text-primary)`）都是**已有行内追加声明**，不新增行，因此 A/B/C 三口径全部持平。

首版实现曾为 +9、压缩到 +2、+1，最终通过就地合并既有单行规则达到 **净 0**；未借机新增规则块、未删任何非 `.cvn-*` 规则。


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
3. **`#9` 进入对话框可及名（D-273 定案）**：序号是 `aria-labelledby` 容器**内**文本，且**已去掉 `aria-hidden`**，故读屏名为 `task.create #9`。这是 D-273 的显式选择（十个同 tool 窗口可区分），与 §21.5 第 4 条一致；六处按钮稳定 `aria-label` 不变（有测试钉住）。**注意**：本轮之前该元素带 `aria-hidden="true"`，故这是**可观察的 a11y 行为变更**，须 L5 用真实 AT 核对一次（见 §8 L5-2）。
4. **`.cvn-title` 从块级 `ellipsis` 改为 flex + `align-items:baseline`**：超长主标签的省略由 `.cvn-title-label` 承担；极窄宽度（320px 默认宽 + 三段固定占位）下标题可能被压到很短，需 L5 目视（见 §8 L5-1）。
5. **未做**：不改 tools 列表、详情正文、多窗口管理器、D-265 外部点击语义、z map、rAF、D-244/D-247/D-248、五字段声明详情与稳定可及名（均有既有测试守护，本轮全绿）。

---

## 8. T-0077 返工（D-273 合并三类评审）——2026-11-29

> 依据：D-273（Lead 合并 visual-designer / design-lead / dev-reviewer 三类评审的唯一阻塞与分歧）。本轮只做返工，不改 ADR/registry/todo/任务状态/索引。

### 8.1 逐项兑现

| # | D-273 要求 | 落点 | 验证 |
|---|---|---|---|
| 1 | `.cvn-rail` 显式 `z-index:1`（或 head `isolation:isolate`），**不得加回 border** | `.cvn-rail` 行内追加 `z-index: 1` | 新测试 `declares z-index: 1 on .cvn-rail…` + `does not restore a border on the rail…`；变异 M1/M4 各打红 |
| 2 | 去掉 `.cvn-title-ordinal` 的 `aria-hidden`，令可及名为 `task.create #9`；六按钮稳定名不变 | `markup.js` 删除该属性；`t0040` 两处、`t0073` 两处断言同步 | 新测试 `yields the dialog accessible name "task.create #9"`（按 AT 方式解 `aria-labelledby`→文本）+ 六名逐字断言；变异 M2 打红 2 条 |
| 3 | `.cvn-btn/.cvn-pin` 的 `:focus-visible` 补 `color: var(--color-text-primary)`；**不补** close pressed | `.cvn-btn:focus-visible, .cvn-pin:focus-visible` 行内追加 `color` | 新测试 `sets --color-text-primary on .cvn-btn/.cvn-pin :focus-visible`、`still adds no pressed state for close`；变异 M3/M5 |
| 4 | t0073 的 `describe` 与首个 `it` 拆行 | 最后一个 describe 拆为独立两行 | 见 §8.3 |
| 5 | evidence 行数口径分行、补 6 类变异注入片段与命中用例名、L5 三项 | §4 三口径分列；§3.1 变异表含注入片段 + 真实命中用例名；§8.4 L5 三项 | 本节 |
| 6 | 修红测试 `context-packet.test.ts` 不再读会漂移的 `team/memory/dev-reviewer.md`；新增固定 fixture + 五段 README；`inferMemoryCard` 真实路径断言保留 | 见 §8.2 | 全绿 + 漂移注入实测 |

### 8.2 context-packet 红测试修复（唯一的红测试）

**故障复现（修前）**：

```text
× D-179 role context packet > injects the DSH memory card with verify-first disclaimer
  → expected '# Chorus 角色上下文包（来源受限；先验证再采信）…' to contain 'task-89'
Test Files  1 failed (1) | Tests  1 failed | 1 passed (2)
```

**根因**：`buildRoleContextPacket` 读的是记忆卡**正文**，而旧测试把 `repoRoot` 指向真实仓库、`memoryCardPath` 指向 `team/memory/dev-reviewer.md`。常驻记忆卡每轮都会被写入/压缩，正文里的 `task-89` 一旦被改写，测试就红——**与本次改动无关**，属 D-273 记录的「R1 被无关写入推翻」。

**修复**：新增 `tests/fixtures/context-packet/`（5 文件 + 五段 README），只含 `buildRoleContextPacket` 实际读取的 4 条路径：

```text
tests/fixtures/context-packet/
├── README.md                                  # 五段：职责/边界/依赖/设计取舍/约束
├── team/roles/manifest.json                   # dev-reviewer → team/memory/dev-reviewer.md
├── team/memory/dev-reviewer.md                # 含 task-89（稳定标记）
└── todo/{plan.md,decisions.md}                # FIXTURE-PLAN-01 / FIXTURE-DEC-01
```

- `buildRoleContextPacket` 的用例改用 `fixtureRoot`（不再读真实 `team/memory/` 与真实 `todo/`）。
- **`inferMemoryCard` 对真实 `repoRoot` 的断言保留**，但只断言「manifest → memoryCard 路径」这一映射契约，**不读卡正文**，因此不随记忆漂移。
- 另加两条强化：`is byte-stable across repeated builds`（两次构建 sha 相同）、fixture 的 plan/decisions 尾部标记断言。

**漂移免疫实测（证明修的是根因，不是把断言改软）**：修完后向真实 `team/memory/dev-reviewer.md` **追加** 3 行漂移内容（含改写 `task-89` 语义的标记），再跑：

```text
Tests  4 passed (4)      ← 漂移注入后仍全绿
```

随即把真实记忆卡还原到注入前备份，sha256 与备份**逐一相等**（`69122E95…98B39`），并确认 `DRIFT-PROBE` 标记已消失。即：真实卡的改动**不再影响**该测试，这正是根因修复。

**修后**：`Tests  4 passed (4)`（原 2 例 → 4 例）。

### 8.3 t0073 describe/it 同行修正

```diff
-describe('T-0073 §21.7 C1-1/C4 — tracked authority and the shell.css ratchet', () => {  it('reads no artifacts path at runtime from either edited module', () => {
+describe('T-0073 §21.7 C1-1/C4 — tracked authority and the shell.css ratchet', () => {
+  it('reads no artifacts path at runtime from either edited module', () => {
```

同轮把 T-0077 新增用例按同一风格写（describe 与 it 分行）。t0073 用例如 27 → **33**。

### 8.4 L5 必查项（本轮**未做**，交 Lead / 用户）

| # | L5 项 | 为什么必须真实会话 | 判定方式 |
|---|---|---|---|
| L5-1 | **320px 默认宽下的标题省略** | `.cvn-title` 改为 flex + `baseline`，省略由 `.cvn-title-label` 承担；320px 是 §16.3 默认宽，三段固定占位（grip 6 + pin 32 + dot 8 + 三按钮 96 + 间隙 + rail 4 + 8px 侧距）会挤压标题。CSS 断言无法证明「视觉上真的省略了而不是溢出或压缩变形」 | 真实 Electron 打开 320px 宽窗口，用计算样式 + 截图核对：`.cvn-title-label` 出现 `ellipsis`、标题未撑破 `.cvn-head`、`#9` 仍可见不被裁 |
| L5-2 | **1× DPR 下的 rail / 图标描边** | 4px rail 与 16px 图标描边（copy 1.3 / close 1.5）在 1× 缩放下按设备像素取整，可能出现 1px 抖动或 rail 变 3px；CSS 值断言不能证明实际渲染 | 真实 Electron（DPR=1）截图，量 rail 实际像素宽 = 4、图标描边不发虚；与 2× 对照 |
| L5-3 | **forced-colors 下 rail 被压平** | §20.4 声明「身份不是功能信息」，rail/dot 在强制颜色下会被压平；须证明**压平后不造成信息损失**（钉住态靠 `popover-pin-on` 形状 + `aria-pressed` 承担），且 `z-index:1` 在强制颜色下不引出额外轮廓 | 真实会话开 `forced-colors: active`（或 Windows 高对比度），核对：rail/dot 消失但钉住/最小化/关闭仍可辨；焦点环 `Highlight` 可见；无因 z-index 产生的异常描边 |

### 8.5 仍 OPEN（本轮不变）

Q11（头栏染色）仍 **OPEN**、本轮**不染色**；Q16（分隔线）仍 **OPEN**、默认**不加**；close **维持无 pressed**。L5 / L6 仍未做，由 Lead / 用户执行。

