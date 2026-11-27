# T-0056 / D-254：悬浮窗矢量按钮组实现记录（append-only，2026-11-27）

> **角色**：dev-implementer（实现层）。**写域**：仅 `src/desktop/renderer/ui/icons.js`、`src/desktop/renderer/shell/content/popover/markup.js`、`src/desktop/renderer/shell/shell.css`、`tests/unit/t0056-popover-vector-icons.test.ts`、`tests/unit/t0041-popover-focus-color-scroll.test.ts`（单条结构断言）、本证据。**未改** docs / ADR / todo / decisions / 任务状态 / dispatch-log / 索引 / 既有证据 / artifacts。
> **权威**：[`../../docs/design/0030-popover-covenant-style.md`](../../docs/design/0030-popover-covenant-style.md) §18.3 / §19（S19–S23）；[`../../.chorus/reviews/REV-T-0047-design-lead.md`](../../.chorus/reviews/REV-T-0047-design-lead.md) C1–C5；[`button-art-conditions-d254.md`](button-art-conditions-d254.md) source SHA-256 表。
> **定位**：实现提交记录，不是验收 L0–L6 结果、不是 design-lead 窄复审、不是 T-0056 / D-246 关闭、不是用户点检。Q12 仍为 conditional；D-239 未关闭前 T-0035 L6 仍记失败。

## 1. C1–C5 逐条实现映射

| 条件 | 实现落点 | 事实 |
|---|---|---|
| C1 tracked 权威 | `ui/icons.js` 新增 `POPOVER_ICONS` / `getPopoverIcon()`（独立导出，**不进 `ICONS`**，故 `iconNames()` 仍 44 项、既有快照哈希不变） | 8 个精确 SVG 元素字符串逐字节内联；每条带 `anchor`（§18.3.1–§18.3.6）与 `sha256`（下表）；`markup.js` 只 import tracked 模块，无 `fetch` / `readFileSync` / `require` / 动态 `import(`；运行时零 artifacts 路径读取 |
| C2 aria | `markup.js` 模板原样保留 6 处 `aria-label`、`aria-pressed`、`aria-expanded`、`title`、`role`、`tabindex`、`data-*` | 逐字值：`窗口抓手：按住拖动，Alt 加方向键移动` / `钉住` / `复制详情` / `最小化`·`还原` / `关闭` / `缩放手柄：按住拖动，Alt 加方向键调整尺寸`；未采用 §18.3 长名称 |
| C3 close hover | `shell.css` `.cvn-close:hover, .cvn-close:focus-visible` | `background: color-mix(in srgb, var(--color-danger) 10%, transparent)`；CSS 全文无 `18%`、无 `--color-control-close-hover`；图标仍 `--color-danger` |
| C4 16px 光学版 | `POPOVER_ICONS[*].sizes[16]`；`copy@16` 引用 `ICONS["copy"]["16"].elements`（同一数组引用）；`resize.sizes[8]` 小 viewBox 专绘；`grip` 仅 `sizes[16]` 且 viewBox `0 0 6 16` | 7 个 16px 独立绘制：主描边 1.3、close 1.5、minimize 1.5/1.1@.55、pin-on 卡箍 1.65；24 网格主源保留供权威核对 |
| C5 CSS / 命中区 | `shell.css` `.cvn-btn,.cvn-pin` / `.cvn-close` `min-width,min-height: var(--btn-height-md)`（32px）；`.cvn-resize` 24px × 24px（`--btn-height-sm`）透明命中、10px 视觉落在 `.cvn-resize .cvn-icon` | 删除 `.cvn-grip` `font-size`、`.cvn-pin { opacity:.6 }`、`.cvn-pin.is-on::after`、`rotate(-30deg)`、`opacity:1`；`forced-colors` `Highlight` 扩到 `.cvn-btn:focus-visible`/`.cvn-pin:focus-visible`；`reduced-motion` `transition:0ms` 扩到 `.cvn-btn`/`.cvn-pin`/`.cvn-icon` |

glyph `⋮ / 📌 / 复制 / — / ▢ / ×` 文本节点全部删除；无 `@font-face` / `::before` 字符回退、无 shim（L13）。`data-popover-action` / `class` / `data-testid` / 五字段详情 / 10 窗 manager / rAF 合帧 / 去 guide / z map / Q11 浅染 / D-240–D-244 均未改。

## 2. 引用 source SHA-256（本轮只读取、未改 artifacts）

| 源文件 | SHA-256（与 D-254 证据一致） |
|---|---|
| `popover-grip.svg` | `973b0fad7b908e41dbea356361ce5a991ac51c2d0990d2cdadaf5d6e72ff4307` |
| `popover-pin.svg` | `70b770390178f1b2961f1ef1f36bafe03a8a0e641d52cb44c423f585b9f95b77` |
| `popover-pin-on.svg` | `61412f5373a4d866c8bc65d54bc33c19ae1750cc4b4e573758909e03bd25aec1` |
| `popover-minimize.svg` | `3408e2aa306eef1846fbd488abe9785adc57ddc2c01f7153cc702a65a1ecfc4a` |
| `popover-restore.svg` | `9085bfa5bb17ee86edc6139af362b2e1c42af187d9f921eeb83777d2e14ab09f` |
| `popover-close.svg` | `68e5780a5cbdcd79e8beba00a14520276decd23fbf452393253e96eb9683b701` |
| `popover-resize.svg` | `4bcfdbda628c52ceaa4e4913898a19c2272731680b6289e8695dd92b050f4eb2` |
| `popover-copy.svg` | `c812d71c54be0fed88dcbb0e540190a357036fc8e4dff6e9e5782adae8648ec9` |
| `manifest.json` | `a82fa4166be9d7394b44fcebf85d5b0084fabca5d435649bdf2d4525c6dcaf07`（仅核对，未内联） |

## 3. 门禁输出（dev-implementer 亲跑，自报不等于验收）

| 门禁 | 结果 |
|---|---|
| 新增单测 `t0056-popover-vector-icons.test.ts` | 14/14 pass |
| `pnpm test` | **161 files / 1158 tests passed，exit 0** |
| `pnpm typecheck` | exit 0，无诊断 |
| `pnpm build` | exit 0（含 renderer contracts copy） |
| `pnpm check` | exit 0；25 debt WARN（G3:7 G6:4 G7:1）与改动前一致，无新增 ERROR / 无 re-baseline |
| 预算 | `shell.css` 1989 行（≤1991，净减 2）；`icons.js` 57 行（≤基线 59）；`markup.js` ≤300；新测试 ≤400；`content/` 与 `content/popover/` 各 10 个直接 `.js`（不变） |

## 4. 非阻塞测试更新

`t0041-popover-focus-color-scroll.test.ts` 原第 288 行断言 `border: 1px solid var(--popover-identity)` 位于 `.cvn-resize {}`；C5 把 24px 透明命中区放在 `.cvn-resize` 本体、10px 视觉边框移到 `.cvn-resize .cvn-icon`，故将该**单条结构断言**改到新位置，identity 色源与 D-241 语义不变。其余 t0040/t0041/t0045 预算与语义断言未动。

## 5. 未决与边界

- **Q12**：design-lead 条件签核仍在；C1–C5 的实现提交侧已逐条落地，但**窄复审须由 design-lead 重做**，本证据不代替。
- **Q13 / Q14**：10% 与 16px 光学版为设计口径的实现；L5 由 Lead 真实会话核对、L6 由用户收口；不写成已交付。
- **未关闭**：T-0047 / T-0055 / T-0056 未 complete；D-239 / D-246 未关闭；T-0035 L6 仍记失败。
- **不由 Agent 代替**：验收 L0–L6（尤其 L5 真实会话、L6 用户点检）由 Lead / 用户执行。

## 6. 决策留痕（L10）

```
Decision: T-0056 / D-254 由 dev-implementer 以革命式替换（L13）把悬浮窗 6 个字符/emoji 控件改为 tracked 矢量按钮：在 ui/icons.js 增加独立 POPOVER_ICONS 映射（8 个精确 SVG 元素字符串，逐条带 §18.3 锚点 + source SHA-256，copy@16 复用既有数组、resize 小 viewBox 专绘、grip 原生 6×16、其余 7 个 16px 独立光学版），markup.js 只从该 tracked 模块渲染 svg、零运行时 artifacts 读取；稳定 aria-label 与 ARIA/role/tabindex/data-* 逐字保留；关闭 hover 由 18% 降为 10% danger tint；头栏按钮命中 ≥32×32、resize 命中 24px/视觉 10px；删除 .cvn-grip font-size、.cvn-pin.is-on::after、rotate(-30deg)、opacity:.6，forced-colors Highlight 与 reduced-motion 0ms 扩到按钮/图标。shell.css 净减 2 行至 1989，无 re-baseline；未改 docs/todo/decisions/状态/索引/artifacts。
Why: design-lead 对 T-0047 只给有条件签核，gitignored SVG 在 fresh clone 不存在且不可 diff，不能当 shipped truth；18% 关闭 hover 对比余量不足、16px 缩放描边失真、字符与 CSS rotate 残留会形成 shim 并重演 D-239/D-241 两次 L6 否决。按 D-237/L13 不留兼容层，按 D-242 不新增全局令牌（强度升级须 Lead R1），按 L10 在提交内留 Decision/Why；本轮是实现而非验收，L5 真实会话与 L6 用户点检不由 Agent 代替，design-lead 窄复审仍待完成，D-239 未关闭前 T-0035 L6 仍记失败。
```
