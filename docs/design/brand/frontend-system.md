# 前端设计体系（Chorus Desktop UI）：控件工厂 / 布局系统 / Decisions 交互规范

> **用途**：定义 Chorus 桌面壳前端的**设计体系与交互规范**——设计 token、控件工厂（基础件/组合件/数据驱动件）、布局系统（VSCode 式可拖拽/可记忆）、Decisions（决策）屏交互、与现有 `styles.css` 的迁移策略，以及首版（P0）可落地范围；给 dev-implementer 拆任务、visual-designer 做视觉交付的共同依据。
> **目标读者**：Lead、design-lead、visual-designer、dev-implementer、dev-reviewer；后续任何改桌面 UI 的成员。
> **关联文档**：[`brief.md`](brief.md)（品牌叙事/色板/图标）、[`final/01-refrain-c/README.md`](final/01-refrain-c/README.md)（当前图标 v1.4）、[`frontend-inventory.md`](frontend-inventory.md)（组件/布局清单，可执行）、[`frontend-visual-handoff.md`](frontend-visual-handoff.md)（美术交付清单）、[`frontend-files.md`](frontend-files.md)（Files Explorer/Viewer 基线，task-68）、[`frontend-files-layout-options.md`](frontend-files-layout-options.md)（Files 布局重做选项，task-75 待拍板）、[`frontend-sessions.md`](frontend-sessions.md)（Sessions 混合会话，task-77）、[`frontend-shell-vscode.md`](frontend-shell-vscode.md)（历史 7 nav 方案，**task-106 已取代**）、[`frontend-minimal-shell.md`](frontend-minimal-shell.md)（布局/内容，旧 v0.4）、[`frontend-main-state.md`](frontend-main-state.md)（**当前唯一权威控件状态机 v0.6/v1.0**）、[`../../design/0010-mvp-shell-and-resident-workspace.md`](../../design/0010-mvp-shell-and-resident-workspace.md) §5–§6（工作区状态归属/品牌验收）、[`../../../src/desktop/renderer/README.md`](../../../src/desktop/renderer/README.md)（现状）、[`../../../src/daemon/README.md`](../../../src/daemon/README.md)（API 约定）、[`../../../AGENTS.md`](../../../AGENTS.md)（写域/评审/L12）。
> **状态**：**P0 定稿候选（v0.12，task-128 MainState v0.6/v1.0；UI-35..39/v0.4 状态机语义已被 UI-40..44 重写；旧 7 nav/UI-21..24 冻结/作废；可评审）**，2026-11-20；待 Lead 下发 dev 任务与 visual 任务，用户 L6 仅看视觉/交互结果。**本文件不改 `src/`、不 commit。**

## 0. 一页结论（给 Lead / 用户）

前端 UI 从「每屏手写 HTML + 一份 223 行 CSS」升级为**有设计体系的产品 UI**，但**不引入框架、不引入构建步骤、不引入新依赖**（保持现在的纯 HTML/CSS/ES module + daemon HTTP API）。体系分四层：

1. **设计 token 层**（`ui/tokens.css`）：品牌色 → 语义色、字号/间距/圆角/阴影/动效/焦点；旧 `styles.css` 的变量名先做别名，迁移期零视觉破坏。
2. **控件工厂层**（`ui/*.js` + `ui/*.css`）：**基础件**（按钮/输入/badge/图标…）→ **组合件**（面板/卡片/列表行/对话框/空态…）→ **数据驱动件**（状态 badge、任务行、决策卡…）；屏幕只做组合与数据映射，不再手写控件 HTML/CSS。
3. **布局系统**（P0）：应用壳（侧栏 + 主区 + 状态栏）；**可拖拽侧栏宽度**、**每屏列表/详情分栏可拖拽**、侧栏可折叠、尺寸记忆/重置、键盘可达。P0 不做完整 IDE（不做面板拖拽停靠/标签组/多窗口）。
4. **Decisions 屏**：待用户裁决的**决策 Inbox + 详情 + 决策卡**；approve / reject / choose / request_changes；不可逆二次确认；pending/阻塞计数；决策后不再提醒；过期/取消/错误/历史状态。

**已定的关键取舍（详见各节）**：不引入全量 UI 框架（React/Vue）→ 用「工厂函数返回 HTML 字符串」的薄层；布局持久化 **P0 用 localStorage，P1 增加 `.chorus/desktop/layout.json`（daemon API，作为可检查的权威副本）**；导航从 5 屏变 **6 屏**（Decisions 第 2 位 + 待处理 badge），会改动 S1 smoke/单元测试的 5 项断言（dev 同轮更新）；主按钮文字由白色改**深松墨**（对比度 3.45→4.57，无障碍达标）。

**首版（P0）范围**：token/base + 工厂层 + 现有 5 屏迁移 + Decisions 屏（**接入 task-59 已落地的 `/api/decisions` + `.chorus/decisions.jsonl` 与既有最小 Inbox**，不重复实现存储/API）+ 布局（侧栏/分栏拖拽/折叠/记忆/重置）+ 键盘/焦点/对比度基线 + 测试与 smoke 更新。详见 §8。

**与 task-59 的对齐（2026-11-19，task-63 修正）**：决策数据层、HTTP API、agent client 与 Command 屏最小 Decision Inbox 已由 task-59 落地并有测试；本规范中的 Decisions 屏是**UI 体系化迁移/扩展**（第 2 导航 + 设计系统 + 交互细化），**不新增第二套 decisions 存储或 API**。UI-5 视为已完成。

## 1. 职责与治理（为什么不能再「随手拼 UI」）

- **前端设计组（design-lead）**：token、控件/布局/交互规范、组件清单、设计评审；**不写产品代码**。
- **visual-designer**：图标/插画/决策卡视觉/动效质感，交付 `artifacts/brand/ui/**`；**不改 renderer CSS/HTML**，不引入依赖。
- **dev-implementer**：按本规范与清单实现 `src/desktop/renderer/**`、`src/daemon/**` 的 decisions/layout API；**不得在屏幕里手写一次性控件样式**（新增控件必须先登记 [`frontend-inventory.md`](frontend-inventory.md) 并经 design-lead 评审）。
- **Lead**：拆任务、排期、验收；不直接改 UI 设计；涉及品牌视觉的判断交设计组。
- **评审门禁**：
  1. 新控件/变体：先改 inventory（ID/状态/API/验收）→ design-lead 评审 → 实现 → 视觉检查；
  2. 屏幕改动：必须走工厂件；截图（1280×800 + 960×640）由设计组/visual-designer 目视；
  3. 迁移期：每阶段保持 `pnpm typecheck`、`pnpm test`、desktop smoke 全绿；`[data-testid]` 与品牌约束（无 DSH、品牌色、无外部 URL）不回归。

## 2. 信息架构与屏幕（现有五屏 + Decisions）

**窗口**：默认 1280×800，最小 960×640（`src/desktop/main.ts`）；暗色主题（P0 只做暗色；浅色 P1 预留 token 结构）。

**导航**（P0，6 个顶层项；顺序固定）：

| # | 导航 id | 标题 | 信息层级/布局模式 | 主要对象 | 数据源（daemon API） | P0 关键动作 |
|---|---|---|---|---|---|---|
| 1 | `workspace` | Workspace | **Overview 仪表盘**（计数卡 + 待决策/团队/任务/事件/队列/快捷入口）；不再包含文件树 | 工作区快照/事件/命令/待决策 | `GET /api/workspace`、`GET /api/timeline`、`GET /api/decisions` | 打开 Files/Sessions/Tasks；显示待决策数；切换后默认落此 |
| 2 | `files` | Files | **顶级 Files 工作台**：Explorer + tabs + breadcrumb/history + editor（task-75 A-lite，待用户拍板）；与 Workspace 同级 | 文件树/文件（只读） | `GET /api/workspace/tree`、`GET /api/workspace/file` | 打开/切换文件；`#/files?path=` 深链；`#/workspace/files` 重定向 |
| 3 | `decisions` | Decisions | **列表/详情分栏** + 筛选 + 待处理 banner | 决策请求（DecisionRecord，`chorus/decision/v1`） | **task-59 已落地**：`POST/GET /api/decisions`、`GET /api/decisions/:id`、`POST /:id/resolve`（仅 user）、`POST /:id/cancel`、`GET /:id/wait?timeoutMs=` | approve/reject/choose/request_changes（resolve 仅 user；cancel 由 agent 发起、UI 只读展示）；见 §7 |
| 4 | `tasks` | Tasks | 工具栏 + 列表/详情分栏 | 任务 | `GET /api/tasks`、`GET /api/tasks/:id` | 筛选、看详情（只读） |
| 5 | `sessions` | Sessions | 列表/主会话流/上下文三栏；Advanced 折叠旧 Command；**保持第 5 项** | 运行时 run/队列/结果/decision 引用 | `GET /api/commands`、`GET /api/runtime/queue`、`POST /api/runtime/messages`；`/api/decisions` 只读引用 | 发送消息/查看混合事件/重试/队列；`#/command` 兼容重定向；旧仅记录/派发在 Advanced |
| 6 | `team` | Team | 成员卡网格 + 任务团队面板 | 开发团队/任务团队 | `GET /api/team` | 只读；P1 架构可视化入口 |
| 7 | `timeline` | Timeline | 单面板事件流 | 事件 | `GET /api/timeline?limit=50` | 只读 |

- 导航层：侧栏 = 品牌区（现有图标/名称）+ **workspace switcher（当前/最近/添加，P0）** + 主导航 **7 项**（Workspace、Files、Decisions、Tasks、Sessions、Team、Timeline；Sessions 保持第 5）+ 侧栏底部状态（daemon 端口/在线点）。**task-80：Files 从 Workspace 子模式升为顶级，与 Workspace 同级；6→7 nav**，详见 [`frontend-shell-vscode.md`](frontend-shell-vscode.md)；task-77 的 Command→Sessions 兼容保留。
- **Workspace Overview** 不再含 Files 模式/文件树；Files 顶级负责 Explorer+editor；旧 `#/workspace/files` 重定向到 `#/files`（task-80 UI-21）。
- Workspace switcher：topbar 左侧（推荐）或侧栏 workspace 行；多工作区切换为显式 daemon 重启语义，不伪造即时切换；详见 shell §3。
- Decisions 导航项右侧显示**待处理 badge**（数字，>99 显示 `99+`；`aria-label="N 个待处理决策"`）；阻塞时 badge 加 `is-blocking` 视觉（琥珀描边）。
- topbar：eyebrow（分区/阶段）+ 屏幕标题 + 右侧连接 pill + 壳身份；P0 增加「重置布局」入口（图标按钮 + tooltip，见 §6.7）。
- 内容区：唯一滚动容器（`screen-host`），各屏内部可有独立滚动区（列表/详情），但**页面本身不双滚动**；列表/详情分栏见 §6。
- 状态原则：所有数据屏必须实现 **loading / empty / error / offline** 四态；失败只影响当前屏，不白屏、不伪造成功（沿用现有纪律）。
- 响应式：`≥1200px` 舒适；`960–1199px` 紧凑（侧栏可折叠，分栏比例收窄）；`<960px` 不保证（窗口最小值）。P0 不做移动端。

## 3. 设计 token

### 3.1 色彩（语义 token；唯一来源 `ui/tokens.css`）

品牌色（brief §4.1，**不得新增品牌资产用色**；UI 状态色为扩展，见注）：

| Token | 值 | 用途 | 对深松墨对比度 |
|---|---|---|---|
| `--color-bg-canvas` | `#10201D` 深松墨 | 应用底、主背景 | — |
| `--color-bg-deep` | `#0A1714` | 底栏/侧栏渐变底（深一档） | — |
| `--color-bg-raised` | `#1B2E2A` 墨绿灰（brief 深底辅色） | 浮层/输入底/卡片底 | 12.3:1（作浅色文字底） |
| `--color-bg-panel` | `rgba(246,237,225,.045)` | 面板/卡片叠加 | — |
| `--color-border` | `rgba(246,237,225,.10)` | 默认描边/分隔线 | — |
| `--color-border-strong` | `rgba(246,237,225,.22)` | 选中/悬停描边 | — |
| `--color-text-primary` | `#F6EDE1` 暖米白 | 主文字/图标 | **14.54:1** ✅ |
| `--color-text-secondary` | `#8FA39D` 灰绿 | 次要文字（≥12px） | **6.33:1** ✅ |
| `--color-text-tertiary` | `rgba(246,237,225,.62)`（≈`#9F9F97`） | 元信息/辅助（≥12px） | **6.32:1** ✅ |
| `--color-text-disabled` | `rgba(246,237,225,.38)`（≈`#676E67`） | 仅禁用/装饰，**不得承载必读信息** | 3.21:1（不达正文 AA） |
| `--color-action` | `#E4572E` 朱砂 | 主行动/强调/不可逆 | **4.57:1** ✅（正文） |
| `--color-highlight` | `#F2A93B` 琥珀金 | 信息/焦点/高亮/等待 | **8.44:1** ✅ |
| `--color-success` | `#46C2B0` 湖水青（brief 第三声部） | 完成/成功 | **7.71:1** ✅ |
| `--color-danger` | `#E06C75`（**UI 扩展色**，非品牌资产） | 失败/错误/危险状态 | **5.27:1** ✅ |
| `--color-on-action` | `#10201D` 深松墨 | 朱砂/琥珀实底上的文字 | 朱砂上 4.57:1 ✅ |
| `--color-focus-ring` | `#F2A93B` | `:focus-visible` 外环 | 8.44:1 ✅ |

**用色规则**：① 正文对比度 ≥4.5:1，大字号（≥18.66px bold/24px）≥3:1；**不得用 `--color-text-disabled` 传达状态**；② 朱砂只用于主行动/不可逆/阻塞；琥珀用于信息/等待/焦点；成功用湖水青；失败用扩展红；③ 状态不得只靠颜色区分（必须同时有文字/图标）；④ 半透明色必须叠加在已知底色上校验（本表按深松墨计算；面板底 `#1A2926` 上 secondary 仍 5.67:1 ✅）；⑤ 禁止渐变/3D/发光（品牌 brief §8 禁止项），唯一例外是既有页面背景的极低透明度径向渐变（P1 是否保留由设计组定）；⑥ 扩展红 `#E06C75` 属 UI-only，后续在 brief §4.1 补记（不影响图标资产）。

### 3.2 字体与排版

- 字体栈（P0 不引入 web font）：UI `"Segoe UI","Microsoft YaHei",system-ui,-apple-system,sans-serif`；等宽 `"Cascadia Code",Consolas,monospace`（ID/路径/代码）。
- 字号阶梯：`--fs-display 28px/1.15`（页面标题）、`--fs-h1 22px/1.25`、`--fs-h2 15px/1.35`（面板标题）、`--fs-body 14px/1.6`（中文正文）、`--fs-sm 13px/1.5`、`--fs-xs 12px/1.45`、`--fs-2xs 11px/1.4`（eyebrow/元信息）；数字与时间用 `font-variant-numeric: tabular-nums`。
- 字重：400 正文 / 500 中等 / 600 小标题 / 650 强调（现有）；eyebrow 600 + `letter-spacing:.16em` + `text-transform:uppercase`。
- 行宽：正文最大 72ch；面板内文字自然换行；ID/路径 `overflow-wrap:anywhere`。

### 3.3 间距 / 圆角 / 阴影 / 动效 / 焦点 / 层级

- 间距（4px 基）：`--space-1..12` = 2/4/6/8/10/12/14/16/18/22/28/32；组件内边距用 `--space-2..5`，页面区块用 `--space-6..9`。
- 圆角：`--radius-xs 4`、`sm 6`、`md 8`、`lg 10`、`xl 12`、`2xl 14`、`pill 999`（现有 8/9/10/11/12/13/14 → 归一到这 6 档；迁移期旧类保留）。
- 阴影：`--shadow-1 0 1px 2px rgba(0,0,0,.25)`；`--shadow-2 0 8px 24px rgba(0,0,0,.35)`；**默认用描边而非阴影**，阴影只给浮层/对话框/下拉。
- 动效：`--dur-fast 120ms`、`--base 160ms`、`--slow 220ms`；`--ease-standard cubic-bezier(.2,.8,.2,1)`；允许的动画：hover/焦点、badge 数字变化（P1，180ms scale）、对话框淡入（160ms）、面板折叠用 opacity/translate（**不做 height 动画**）、spinner 旋转；**禁止**自动循环动画/视差/大面积渐变。`prefers-reduced-motion: reduce` 时全部降为 0ms（spinner 保留匀速旋转但可停）。
- 焦点：`:focus-visible { outline:2px solid var(--color-focus-ring); outline-offset:2px; border-radius: inherit }`；**禁止无替代地 `outline:none`**；朱砂实底上用米白焦点环。
- 层级：`--z-sticky 10`、`--z-popover 100`、`--z-backdrop 200`、`--z-dialog 210`、`--z-toast 300`。
- 密度：`comfortable`（默认，行高 44、卡片内边距 16）与 `compact`（列表/决策卡，行高 36、内边距 12）；P0 固定 comfortable，compact 以 modifier 类预留（`.is-compact`）。
- 图标：16/20/24 三档，默认 20（导航）、16（按钮/行内）、24（空态/大按钮）；线性 1.5px 描边、圆角端点、`currentColor`。

### 3.4 组件级 token 示例（写入 `ui/tokens.css`）

```css
:root {
  /* 兼容别名：迁移期旧 styles.css 直接能用，Phase E 删除 */
  --ink: var(--color-bg-canvas);
  --ink-deep: var(--color-bg-deep);
  --ink-raised: var(--color-bg-panel);
  --paper: var(--color-text-primary);
  --paper-muted: var(--color-text-tertiary);
  --paper-faint: var(--color-text-disabled); /* 旧值=38%；仅装饰/禁用，不承载必读信息 */
  --cinnabar: var(--color-action);
  --amber: var(--color-highlight);
  --ok: var(--color-success);
  --bad: var(--color-danger);
  --line: var(--color-border);

  /* 控件 */
  --btn-radius: var(--radius-md);
  --btn-height-sm: 24px; --btn-height-md: 32px; --btn-height-lg: 40px;
  --input-height: 32px;
  --panel-radius: var(--radius-xl);
  --card-radius: var(--radius-lg);
  --list-row-height: 44px;
  --sidebar-width: 264px;          /* 布局变量由 layout-store 覆盖 */
}
```

## 4. 控件工厂（“工厂”语义与 API）

### 4.1 四层与依赖方向

| 层 | 内容 | 允许依赖 | 例子 |
|---|---|---|---|
| L0 token | `ui/tokens.css`、`ui/base.css` | 无 | 颜色/字号/焦点/滚动条 |
| L1 基础件 | `ui/primitives.js`（+ `controls.css`） | `html.js`、token | Button/Input/Badge/Icon |
| L2 组合件 | `ui/feedback.js`、`ui/panels.js`（+ `panels.css`） | L1 | Panel/Card/ListRow/EmptyState/Dialog |
| L3 功能块 | `ui/decision.js`、`ui/layout.js`、屏幕模块（+ 对应 CSS） | L1/L2 | DecisionCard/Resizer/AppShell |
| 屏幕 | `screens/*.js` | L1–L3 + API | Workspace 屏只组合 |

**规则**：下层不 import 上层；屏幕不直接拼 `<button class="btn">`；所有用户/接口数据经 `html.js` 转义（`escapeHtml` 语义沿用现状，`raw()` 仅用于本模块可信模板）；不引入框架/打包器/新依赖；**数据驱动件**（`ui/status.js`，P0 可并入 `render-utils.js`）集中维护状态→tone/文案/图标映射。

### 4.2 工厂 API 契约（统一形状）

```js
// UI 控件 = 纯函数：props(含数据) → HTML 字符串；无状态、无副作用
button({ label:'重试', variant:'secondary', size:'md', icon:'refresh', busy:false, disabled:false, action:'retry', testid:'retry' })
// => '<button class="c-button c-button--secondary c-button--md" data-action="retry" data-testid="retry" ...>…</button>'
```

- **变体枚举**：`variant`: `primary | secondary | ghost | danger | quiet`；`size`: `sm | md | lg`；`tone`（badge/banner）：`neutral | info | warn | ok | bad`；`state` 不放进变体，统一由 `is-*` 类 + ARIA 表达。
- **状态**：default / hover / active / focus-visible / disabled / busy(loading) / selected / dragging / invalid；所有交互件必须实现前 6 个；列表可选 selected；拖拽件必须实现 dragging。
- **命名**：CSS `c-<block>__<part>` + `is-<state>`；DOM 行为钩子 `data-action="<verb>"`（事件委托在 `app.js`/`ui/behavior.js`），选择器测试钩子 `data-testid="<kebab>"`；**保留现有 testid**（S1/S2/S3 测试依赖）。
- **行为**：事件委托 + `data-*`；对话框用原生 `<dialog>`；拖拽用 Pointer Events + `setPointerCapture`；无内联事件处理器；无 `innerHTML` 拼接未转义数据。
- **组合规则**：每屏/每面板最多 1 个 `primary`；`danger` 动作必须二次确认（§7）；按钮文字动词化；图标按钮必须有 `aria-label`；同一 toolbar 高度一致；列表行整行可点用 `<button>`/`<a>`，行内再有按钮时阻止冒泡并保证焦点顺序。
- **数据驱动件**：`statusBadge(status)`、`decisionCard(request)`、`decisionDetail(request)`、`evidenceList(items)`、`taskRow(task)`、`commandRow(command)`、`eventRow(event)`、`memberCard(member)`；映射表集中在 `ui/status.js`（状态→tone/文案/图标），屏幕不得内联 tone 判断。

### 4.3 与现有实现的关系

现有 `views.js`/`command-view.js`/`render-utils.js` 的纯函数模式是本体系的基础：迁移时**保留函数式字符串渲染**，逐步把 HTML 片段抽到 `ui/*`，屏幕文件只保留「数据→组件组合」。不引入虚拟 DOM、不引入模板语言。

## 5. 与现有 `src/desktop/renderer/styles.css` 的迁移策略

**现状**：`styles.css` 223 行，`:root` 中已有 4 品牌色 + `--ok/--bad` 扩展色；组件样式与屏幕样式混在单一文件；测试断言「`styles.css` 含 4 个品牌 hex」「渲染器文件 ≤300 行」「5 个 data-nav」「文件名固定列表」。迁移必须显式处理这些断言。

**原则**：**Token 先行 → 组件抽取 → 屏幕替换 → 旧规则删除**；任何阶段都不允许「大爆炸重写」。旧变量名保留为别名（§3.4），旧 class 保留至少一个迭代，确保测试/选择器/S1 smoke 不回归。

| 阶段 | 内容 | 验收/检查 |
|---|---|---|
| **A. Token 层** | 新增 `ui/tokens.css` + `ui/base.css`（reset/typography/焦点/滚动条），`index.html` 中 **先** 引 tokens/base，再引 `styles.css`；旧变量全部变别名；品牌 hex 只出现在 tokens.css | 视觉与现状一致（截图对比）；`pnpm typecheck`/`pnpm test`；dev-server 测试的「品牌色在 styles.css」断言改读 `ui/tokens.css`（dev 同轮）；`styles.css` 行数不增 |
| **B. 组件层** | 新增 `ui/html.js`、`ui/primitives.js`、`ui/feedback.js`、`ui/panels.js` + `ui/controls.css`/`ui/panels.css`；先做组件与单元测试，不迁屏 | 每个工厂 props/状态/转义有测试；组件 CSS 独立文件；无屏幕改动；预览页（dev 临时页，artifacts）目视 |
| **C. 屏幕迁移** | 逐屏替换：Workspace → Team → Timeline → Tasks → Command（顺序可调，一次一屏）；每屏迁移后删除对应的旧 `styles.css` 规则；保留旧 class 作为 `@deprecated` 别名直到 E | 每屏：testid 不变、S1 smoke 通过、截图对比（结构/间距 ≤2px 设计容差，颜色 token 命中）；`styles.css` 行数单调下降 |
| **D. Decisions + Layout** | 新增 `ui/decision.js`、`ui/layout.js`、`screens/decisions.js`、`ui/decisions.css`、`ui/layout.css`；index.html 导航 6 项；S1 smoke/测试更新（`navCount 5→6`、nav 顺序含 `decisions`、README 文件清单） | Decisions P0 验收（§7.8）；拖拽/键盘/记忆验收（§6.7）；smoke 与测试全绿 |
| **E. 清理/棘轮** | 删除旧别名/旧规则；`styles.css` 最终只留 `@layer` 入口或删除（改为 `screens.css`）；加入 `scripts/check-ui.mjs`（P1）：禁止 token 外硬编码 hex、禁止屏幕手写 `class="btn"`、检查 testid 清单 | `styles.css` 行数 ≤ 迁移前；grep 无硬编码颜色（token/装饰例外清单）；设计组目视通过 |

**兼容性约束（dev 必须同轮处理，否则测试会红）**：
1. `tests/unit/desktop-renderer.test.ts`：五 nav 精确列表 + `RENDERER_FILES`（现含 `decisions-view.js`/`decisions-ui.js`）/行数断言 → 改 6 nav 并加新文件；「品牌 hex 在 styles.css」改读 tokens（或 tokens 被 styles.css `@import`）；
2. `tests/unit/desktop-renderer.test.ts` 的 **Decisions 最小 Inbox 断言**（`data-decisions-panel`、`data-testid="decisions-panel"`、`data-decision-action`、`decision-risk`、`decision-evidence`、`decision-history`、`api.resolveDecision`、`actor: 'user'`、`refreshDecisionsPanel`/`handleDecisionAction`）——UI-6 迁移时**保留这些与 `decisions-view.js`/`decisions-ui.js` 的接口名**，或同轮更新测试（不允许静默删除）；
3. `tests/unit/desktop-dev-server.test.ts`：`/styles.css` 品牌色断言（改读 tokens）；`rendererDir` 下所有 `.html/.css/.js` 必须无 DSH（新文件同样遵守）；
4. `src/desktop/main.ts`：启动自检 `navCount===5`/`navLabels` → 6 项 + `Decisions`；smoke 文案「五屏」→「六屏」；
5. `src/desktop/renderer/README.md` 与 `src/daemon/README.md`（已在 task-59 更新 decisions API，UI 侧补 renderer 说明/新文件）；
6. 旧 `[data-testid]`（brand-icon/shell-footer/screen-root/loading-state/error-state/empty-state/task-list/task-detail/command-*）与现有 decisions 选择器（`decisions-panel`、`decisions-empty`、`decisions-error`、`data-decision-*`、`data-decisions-retry`、`data-decision-message`）全部保留到迁移完成；`window.__CHORUS_RENDERER_READY__` 语义不变；`api.getDecisions`/`api.resolveDecision` 名称保留（测试断言）。
7. **Files 迁移（UI-12）**：`tests/unit/desktop-renderer.test.ts` 的 `mountDocumentPreview`/`data-document-preview`/`data-doc-ranges`/`data-src-start`/`compileDocument(source)`/`sourceMap.blocks` 断言同轮迁移为 Files Viewer 的等价断言（保留 `data-doc-ranges`/`data-src-start/end` 语义），不得静默删测试；`input[type=file]`/`data-doc-file`/粘贴 textarea 从 Workspace 移除（详见 `frontend-files.md` §1.3/§8）。

**回滚**：A–E 每阶段独立可回滚（保留旧文件/别名，不删数据；布局有「重置布局」；Decisions 只新增、不动现有 API 语义）。

## 6. 布局系统（VSCode 式 P0：可拖拽分栏 + 记忆）

### 6.1 区域与 DOM

```text
.app-shell
├─ aside.c-sidebar            ← 品牌/工作区/导航/状态；宽度可拖拽、可折叠
│   └─ button.c-resizer[data-resizer="sidebar"]   ← 右侧 8px 命中区
├─ main.c-main
│   ├─ header.c-topbar        ← eyebrow/标题/连接 pill/重置布局
│   └─ section.c-screen-host  ← 唯一滚动容器；各屏渲染于此
└─ footer.c-statusbar         ← 端口/版本/在线状态（现 footer）
```

- 分栏屏（Tasks/Decisions）：内容区 `.c-split`（两侧面板 + `button.c-resizer[data-resizer="split"]`），比例写入 `--split-a`；窄窗口按 §6.5 收窄。
- **Files 模式（Workspace 内）**：`.c-files-split` = Explorer（`--files-explorer-width`）+ `button.c-resizer[data-resizer="files"]` + 只读 Viewer；宽度/折叠字段见 §6.3，布局/交互详见 [`frontend-files.md`](frontend-files.md) §2。
- 所有区域在 960×640 仍可用：侧栏可折叠到 0，主区最小 560px；分栏在窄窗仍为双栏，但按 clamp 收窄（两侧最小 300/260）；**P0 不引入抽屉/堆叠切换**（详情抽屉/单栏模式 P1）。

### 6.2 交互规则

| 项 | 规则 |
|---|---|
| 侧栏拖拽 | Pointer down → `setPointerCapture` → move 更新宽度（clamp 200–420，默认 264；与 `ui/layout.js` 实现一致）→ up 保存；双击 resizer 恢复 264；拖拽中仅改 CSS 变量（rAF 节流），不重排 DOM |
| 分栏拖拽 | 同屏独立比例；`--split-a` clamp 0.3–0.7，且两侧最小 300/260px；双击恢复 0.55（Decisions 0.5） |
| 折叠 | 侧栏折叠按钮（topbar 左侧或侧栏头，`aria-expanded`）→ 宽度 0 + 边缘 8px 展开热区；快捷键 `Ctrl/Cmd+B`（仅窗口聚焦时）；分栏面板标题栏可折叠（P1，P0 仅侧栏） |
| 键盘 | resizer `tabindex=0`、`role="separator"`、`aria-orientation`、`aria-valuemin/max/now`；←/→ 每次 2%（Shift 5%）；Home/End 复位；折叠按钮 Enter/Space |
| 指针/光标 | 命中区 ≥8px；hover 琥珀、拖拽朱砂；拖拽时 `cursor:col-resize`、`user-select:none`、禁止文本选择；触控板/触摸用 Pointer Events |
| 视觉 | 1px 分隔线 + 8px 热区；hover/focus 才显示高亮；不出现常驻粗条（避免视觉噪音） |
| 性能 | 拖拽用 CSS 变量 + `transform` 不影响布局的动画；不重建列表；保存 250ms debounce |
| 重置 | topbar「重置布局」图标按钮（tooltip）→ 确认（P1 可跳过）→ 默认值 + 清存储 + 提示「布局已重置」；键盘可达 |

### 6.3 布局状态模型（P0 实际实现：`chorus.layout.v1` 扁平字段 + Files 扩展）

> **实现事实（2026-11-19）**：`src/desktop/renderer/ui/layout.js` 当前使用**扁平字段** `{sidebarWidth, sidebarCollapsed, splitRatio}`（不是早期草稿里的嵌套 schema）；本节以实现为准。task-68 Files 模式采用 **additive 扩展**，不换 key、不破坏旧数据。

```json
{
  "sidebarWidth": 264,
  "sidebarCollapsed": false,
  "splitRatio": 0.5,
  "filesExplorerWidth": 260,
  "filesExplorerCollapsed": false,
  "filesTabs": ["src/desktop/renderer/files-screen.js", "docs/design/brand/frontend-files.md"],
  "filesActiveTab": "docs/design/brand/frontend-files.md",
  "filesEditorMode": "preview",
  "filesPreviewWidth": 360,
  "filesPreviewCollapsed": true,
  "sessionsListWidth": 260,
  "sessionsContextWidth": 260,
  "sessionsContextCollapsed": false,
  "sessionsSelectedId": "C-0042",
  "activeWorkspaceId": "chorus"
}
```

- 字段：`sidebarWidth`（200–420，默认 264）、`sidebarCollapsed`、`splitRatio`（0.3–0.7，Tasks/Decisions 共用）、`filesExplorerWidth`（200–420，默认 240/260）、`filesExplorerCollapsed`、**`filesTabs`（≤10 个 workspace-relative path，只存 path/顺序）**、**`filesActiveTab`（path 或 null）**、**`filesEditorMode`（preview/source/split；P0 只 preview/source）**、**`filesPreviewWidth`（300–480，默认 360）**、**`filesPreviewCollapsed`（默认 true；P0 无右侧预览时保留字段）**、**`sessionsListWidth`（240–320，默认 260）**、**`sessionsContextWidth`（240–320，默认 260）**、**`sessionsContextCollapsed`（默认 false；960 自动折叠）**、**`sessionsSelectedId`（`C-####` 或 null；失效回退最新）**、**`activeWorkspaceId`（最后打开的 workspace id；失效回退启动 workspace）**。
- `normalizeLayout` 必须保留/归一化新增字段；旧数据缺字段 → 默认值；未知字段忽略；解析失败 → 默认布局 + console.warn；窗口/容器变窄只重 clamp，不回写非法值；`filesTabs` 过滤绝对路径/`..`/非字符串，超过 10 截断；`filesActiveTab` 不在 tabs 中回退首项。
- Files Explorer 运行时另按 split 宽度钳制 `min(420, splitWidth - 360 - 8)`；低于 200 自动折叠（视觉），不写非法值；A-lite 的 editor 最小 440、preview P1 最小 300；详见 [`frontend-files-layout-options.md`](frontend-files-layout-options.md) §5。
- Sessions 运行时 list/context 各 240–320；960 以下 context 自动折叠/抽屉、列表可折叠为主列选择器；不写非法值；详见 [`frontend-sessions.md`](frontend-sessions.md) §9。
- **多工作区（task-80）**：shell 宽度/折叠全局保留；切换 workspace 时清空 Files tabs/history、Sessions 选中（P0 不跨 workspace 持久化）；`activeWorkspaceId` 持久化最后 workspace；7 nav 不新增 layout 字段；详见 [`frontend-shell-vscode.md`](frontend-shell-vscode.md) §5。
- **tabs 状态持久化（P0）**：仅 path/顺序/active/mode；不存内容、滚动位置、dirty；history 为会话态，不写入布局；**筛选项/树展开状态**仍不写入布局（P1 再定）；跨屏共享的只有侧栏/全局分栏比例；Files 模式本身由路由 (`#/workspace/files`) 决定，不写入布局。

### 6.4 存储位置：localStorage vs `.chorus/desktop/layout.json`（决策）

| 维度 | `localStorage`（P0） | `.chorus/desktop/layout.json`（P1） |
|---|---|---|
| 现在可用性 | ✅ renderer 直接可用，零后端/预加载改动 | ❌ 需 daemon API（或 Electron IPC），renderer 无文件权限 |
| 归属 | Chromium profile 位于 `.chorus/desktop/profile` → **已经是工作区局部**（不是机器全局） | 工作区 `.chorus/desktop/`（`.gitignore` 已整体忽略） |
| 可检查/可重置 | ❌ LevelDB 不透明，只能靠 UI 重置 | ✅ 人可读、可删、可备份/导出 |
| 故障表现 | 配额/禁用时抛错 → 内存降级 | 写失败/损坏需降级；需原子写与校验 |
| 并发/多窗口 | 后写覆盖，可接受（P0 单窗口） | 需锁/最后写赢；多窗口 P2 |
| 测试成本 | 低（内存 stub 即可） | 中（API + store + 原子写测试） |
| 版本/迁移 | 自带 `schema` 字段即可 | 同 + 文件损坏恢复路径 |
| 可分享/团队布局 | ❌ | ✅（P2 预设导出） |

**结论（推荐 Lead 登记为决策）**：
- **P0：`localStorage`（key `chorus.layout.v1`）**，作为唯一运行时真相；profile 已在工作区 `.chorus/desktop/` 下，满足「工作区状态自包含」；实现最小、可先验证拖拽手感。
- **P1：新增 `.chorus/desktop/layout.json`** 作为**可检查的权威副本**，经 daemon 新增 `GET/PUT/DELETE /api/desktop/layout`（P1 实现；P0 不预留半成品）。读取顺序：P1 起 `GET` 成功 → 文件为准；否则 localStorage → 默认。写入：localStorage 立即写 + 250ms debounce `PUT`；`PUT` 失败 → 保持 localStorage 可用 + 非阻塞提示「布局仅保存在本机缓存」；文件缺失/损坏 → 回退 localStorage（一次）并重建文件。文件写入原子（tmp+rename）、大小 ≤16KB、schema 校验、`503` draining 时不写（保留缓存）。
- **不选 Electron IPC 直写文件**：preload 目前只暴露只读壳信息；文件/工作区状态归 daemon（0010 §5、`.chorus/` 由 daemon 管理），走 `/api/*` 与现有架构一致，且 CSP/权限面更小。

### 6.5 故障降级

1. 解析失败/版本不符 → 默认布局 + 控制台 warn + topbar 一次性 pill「布局已重置」；
2. localStorage 不可用（隐私/配额）→ 内存布局（本次会话有效）+ 非阻塞提示；不阻塞渲染；
3. 保存失败 → 保留内存值，下次成功后重试；不弹模态；
4. 窗口缩到 clamp 以下 → 运行期视觉 clamp（不写回），恢复窗口后回到保存值；
5. 布局 API 超时/离线 → 只影响持久化，不影响功能；恢复后重试一次。

### 6.6 首版范围（明确不做）

**P0 做**：侧栏拖拽/折叠/记忆；Tasks、Decisions 两屏分栏拖拽/记忆；双击/键盘复位；重置布局；窄窗口 clamp；无布局时默认值；键盘可达与 ARIA。
**P0 不做**：面板拖动停靠/标签组/浮动面板；跨屏统一面板布局；多窗口；布局预设/导出导入；面板展开动画；密度切换。

### 6.7 布局 P0 验收清单

1. 侧栏拖拽：200–420 clamp；结束后刷新页面仍保持；双击 resizer 恢复 264；拖动中无文本选中/无布局抖动；
2. Tasks/Decisions 分栏：比例 0.3–0.7 且两侧 ≥300/260；刷新保持；双击恢复默认；两屏互不影响；
3. 侧栏折叠：按钮 `aria-expanded` 正确；折叠后可用 8px 热区/快捷键展开；刷新保持折叠状态；
4. 键盘：Tab 可到两个 resizer；←/→ 2%（Shift 5%）调整并更新 `aria-valuenow`；Home/End 复位；折叠按钮 Enter/Space；
5. 重置：清 localStorage + 默认布局 + 一次性提示；不可用时内存降级不报错；
6. 故障：损坏 JSON/未知 schema → 默认布局 + console.warn；`localStorage` 禁用不崩溃；
7. 960×640：布局可用、无水平滚动、操作区可见；1280×800 默认视觉不回归；
8. 性能：拖拽仅更新 CSS 变量 + rAF；无逐帧 DOM 重建；保存 debounce ≤250ms。
9. **Files Explorer（task-68）**：`filesExplorerWidth` 200–420、默认 240；拖拽/折叠/刷新保持；split 宽度 <568 自动折叠；键盘 ←/→ 8/24px、Home/End、双击复位；不写非法值；详见 [`frontend-files.md`](frontend-files.md) §2。
10. **Files 工作台（task-75，待用户拍板）**：tabs（≤10）/active/mode/preview 宽度/折叠持久化；history 不持久化；A-lite 全高、editor ≥440；B/C 适配后同样验收；详见 [`frontend-files-layout-options.md`](frontend-files-layout-options.md) §5/§7。
11. **Sessions（task-77）**：列表/context 宽度与折叠、selectedId 持久化；960 context 自动折叠；`#/sessions` 与 `#/command` 兼容；F12 保留；不伪造 streaming/阶段；详见 [`frontend-sessions.md`](frontend-sessions.md) §9。
12. **7 nav/多工作区（task-80）**：Files 顶级与 Workspace 同级；7 nav 路由/旧链接重定向；workspace switcher/切换时清空 workspace-scoped 状态；activeWorkspaceId；详见 [`frontend-shell-vscode.md`](frontend-shell-vscode.md) §3/§5。

## 7. Decisions 交互规范

### 7.1 目标与语义

- **定位**：agent（或 Lead）通过现有 `POST /api/decisions` 提交「待用户裁决」的结构化决策请求；用户在一个 Inbox 里**批准/拒绝/选择/要求修改**（`POST /:id/resolve`，仅 user）；agent 等待用 `GET /:id/wait`，超时≠批准；结果写入 `.chorus/decisions.jsonl` 的历史（`resolved` + `resolution`）。**持久决策索引仍由 Lead/todo-curator 写 `todo/decisions.md`**（UI 不自动写、不新增存储）。
- **不打扰语义**：用户处理后，该请求**立即移出 pending**、badge 减一、不再弹出任何提醒；失败才保留并提示错误；过期/取消只留历史（现有 `decision-client` 的 wait 超时语义一致：agent 不得伪造已批准）。
- **阻塞语义**：`blocking:true` 的 pending 请求会阻塞下游工作 → Decisions 导航 badge 加阻塞态 + Workspace「待决策」卡显示 `N（阻塞 M）` + Decisions 屏顶部 banner；**不弹模态**。
- **现状**：Command 屏已有最小 Decision Inbox（task-59）；本设计把 Inbox 提升为独立 Decisions 屏（第 2 导航），迁移时**同一数据源 `/api/decisions`**，不重复实现。

### 7.2 数据契约与 API（**已由 task-59 落地，UI 只接入，不重复实现 store/API**）

> **事实（2026-11-19，task-59 已提交）**：决策持久在 `.chorus/decisions.jsonl`（append-only + `.chorus/decisions.lock`，last-write-wins 按 `id`，`revision` 递增，`idempotencyKey` 幂等），协议 `chorus/decision/v1`；HTTP 路由在 `src/daemon/decision-routes.ts`；agent 侧 `src/runtime/decision-client.ts`（create/list/get/wait/cancel，无 resolve）；Command 屏已有最小 Decision Inbox（`decisions-view.js` / `decisions-ui.js`，本次 UI-6 只做体系化 UI 迁移与扩展）。**不要再设计第二套 decisions 存储/API**；UI 若需额外视图字段，只能在现有 API 响应上做前端派生（如分组/排序/文案），不改存储。

**DecisionRecord（`chorus/decision/v1`，现有 API 返回形状）**：

```json
{
  "schema": "chorus/decision/v1",
  "id": "D-0001",
  "idempotencyKey": "agent-abc-001",
  "revision": 3,
  "status": "pending | resolved | expired | cancelled",
  "title": "是否把 Decisions 作为第 6 个顶层导航",
  "summary": "一句话说明要决定什么、为什么现在要决定",
  "kind": "approve | choose | confirm | escalate",
  "blocking": true,
  "requestedBy": { "member": "Lead", "task": "task-60", "command": "C-0001" },
  "options": [
    { "id": "a", "label": "第 6 个顶层导航", "description": "…", "consequence": "…" }
  ],
  "recommendation": { "optionId": "a", "why": "…" },
  "risk": { "level": "low | medium | high | critical", "impact": "…", "reversible": false, "notes": "不可逆点/回滚说明（由 agent 写入）" },
  "evidence": [
    { "label": "D-046 决策", "path": "todo/decisions.md" },
    { "label": "renderer 现状", "path": "src/desktop/renderer/index.html", "excerpt": "…" }
  ],
  "expiresAt": 1730000000000,
  "defaultAction": { "action": "approve", "optionId": "a", "authorizedBy": "user" },
  "createdAt": 1730000000000,
  "updatedAt": 1730000000000,
  "resolution": { "action": "approve | reject | choose | request_changes", "optionId": "a", "note": "…", "actor": "user", "at": 1730000000000, "revision": 4 },
  "cancellation": { "reason": "撤回", "actor": "agent", "at": 1730000000000, "revision": 4 }
}
```

- **状态语义**：`status` 只有 `pending / resolved / expired / cancelled`；**不是** approved/rejected——用户拍板结果在 `resolution.action`（approve/reject/choose/request_changes）。UI 展示规则：`resolved` 显示「已决 · 批准/拒绝/选择/要求修改」；`expired`/`cancelled` 只读并显示原因（`resolution`/`cancellation`）。`expiresAt` 为 epoch ms，**到期由读取时计算为 expired，不自动拍板、不自动执行 `defaultAction`**（defaultAction 仅审计）。
- **不可逆**：用 `risk.reversible === false` 表达（无独立 `reversibility`/`rollback` 字段）；不可逆说明/回滚风险看 `risk.impact`/`risk.notes`；字段缺失时 UI 显示通用提示，不臆造回滚方案。
- **选项**：`options[].id/label/description?/consequence?`；推荐是独立 `recommendation{optionId,why}`，**不要**用 option.recommended 字段；`kind=choose` 才允许 choose 动作（daemon 校验 `kind!==choose` 时 choose → 400 invalid-action）。
- **证据**：`evidence[].label/path?/excerpt?`（无 kind 分类字段；前端可按 path 前缀给图标）。
- **时间**：全部 epoch ms（`createdAt/updatedAt/expiresAt/resolution.at/cancellation.at`），前端用 `formatTime` 统一展示。

**API（现有，不改语义）**：

| 方法/路径 | 语义 | 状态码 |
|---|---|---|
| `POST /api/decisions` | **agent 创建**结构化 DecisionRequest（必填 `idempotencyKey/title/summary/kind/blocking`；可选 `requestedBy/options/recommendation/risk/evidence/expiresAt/defaultAction`）；同 `idempotencyKey` 幂等返回已有（200），新建 201 | 201/200/400/503 |
| `GET /api/decisions?status=pending\|resolved\|expired\|cancelled` | 列表 `{decisions, pending}`（按状态分组排序，pending 优先）；非法 status 400；无 limit 参数（store 内部默认最多 100） | 200/400 |
| `GET /api/decisions/:id` | 单条；不存在 404 | 200/404 |
| `GET /api/decisions/:id/wait?timeoutMs=` | 有界长轮询（0..30000ms，默认 10000）：返回 `{decision, timedOut, waitedMs}`；超时仍 pending，**绝不表示批准**；UI 不使用（agent 用） | 200/400/404 |
| `POST /api/decisions/:id/resolve` | **用户拍板**：body `{action, optionId?, note?, actor:"user"}`；仅 `actor=user`（agent → 403 user-only）；pending→resolved、revision+1；已终态 409；已过期 410；choose 缺 optionId 400；request_changes 缺 note 400 | 200/400/403/404/409/410/503 |
| `POST /api/decisions/:id/cancel` | **agent 取消自己的 pending**：body `{reason, actor?}`；revision+1、记录 `cancellation`；终态 409、过期 410；**UI 不提供用户取消按钮**（只读展示 cancelled） | 200/400/404/409/410/503 |

- **前端接入点（现有，保留/复用）**：`api.getDecisions(status?)`、`api.resolveDecision(id,{action,optionId?,note?,actor:'user'})`（`api.js`）；渲染 `decisions-view.js`（`renderDecisionsPanel`）、交互 `decisions-ui.js`（`refreshDecisionsPanel`/`handleDecisionAction`）；Command 屏内嵌最小 Inbox 的 `data-decisions-panel` 位置由 UI-6 迁移到独立 Decisions 屏（见 §7.3）。**UI-5 不再需要实现 daemon 层**。
- **测试/契约**：`tests/unit/decision-api.test.ts`、`decision-store.test.ts`、`decision-client.test.ts` 已覆盖（idempotency、user-only、409/410、wait 超时、expired 读取、重启恢复、draining 503）；UI 迁移不得改 API 语义；如需显示新字段先确认 API 可派生或另开 API 扩展任务。

### 7.3 屏幕结构

- **导航**：新增独立 `Decisions` 屏（第 2 位）；Command 屏内最小 Inbox 迁移后改为**紧凑入口**（显示「待决 N · 阻塞 M」+ 跳转链接），不再重复渲染完整卡片，避免两个 Inbox 行为分裂。
- 顶部：标题 `Decisions` + 计数（`待决 N · 阻塞 M`）+ 筛选 chips：`待决`（默认）/`全部`/`阻塞`/`已决`/`已过期`/`已取消`（对应 `status=pending/resolved/expired/cancelled`；`阻塞` 为前端按 `blocking && status==='pending'` 过滤）。现有 `GET /api/decisions` 无 `blocking` 查询参数，前端在客户端过滤；数据量大再另开 API 扩展。
- 列表（左/上）：决策卡（紧凑模式）；空态：`暂无待决决策` + 说明 + 可切「全部」；loading 三态沿用。
- 详情（右/下）：标题、元信息（`kind`/风险/不可逆/requestedBy/时间/`expiresAt`）、摘要、**推荐**（`recommendation`）、选项（`options`，含 `description/consequence`）、证据（`label/path/excerpt`）、风险（`risk.level/impact/reversible/notes`）、**resolution/取消记录**、**操作区**（sticky 底部）。
- 操作区（仅 `pending`）：`批准` / `拒绝` / `要求修改`；`kind==='choose'` 时以选项 radio + `选择` 提交（无独立「取消请求」用户动作；`cancelled` 由 agent 调用 cancel、UI 只读展示）。`request_changes` 备注必填；`reject` 备注可选（高风险建议填写）；提交中禁用 + spinner；错误就地显示；**不需要也不存在 revision 前置校验参数**（服务端以当前状态判定 409/410）。
- 窄窗口：双栏 clamp；P0 不引入抽屉；操作区仍可见（sticky）。
- 导航 badge：`GET /api/decisions` 返回的 `pending` 计数；阻塞数由前端从列表过滤；处理后立即以服务端返回/重新拉取更新（失败回滚）。

### 7.4 决策卡（卡片视觉与内容密度）

**折叠态**（列表行，高度 ≤88px）：第一行 = 标题（1 行省略）+ 右侧状态/风险 badge；第二行 = 摘要（1 行）+ 类型 + 截止/时间；第三行/右侧 = 选项数、推荐标记、阻塞标记；整卡可点开详情（`<button>`/`<a>` 语义，Enter 打开）。
**展开/详情**：按 §7.2 完整字段；证据每条 = 图标 + `label` + `path`/`excerpt`（只读、可复制，不跳转外部）；风险等级以 **文字 + 图标 + 颜色** 三重表达；`risk.reversible === false` 显示「不可逆」徽章 + `risk.impact/notes`（无字段时显示通用提示，不臆造回滚方案）；推荐项用 `recommendation.optionId` 对应选项 + 琥珀描边 + 「推荐」文字（不只用颜色）；`resolved` 显示 `resolution.action/optionId/note/at`，`cancelled` 显示 `cancellation.reason`。
**密度**：P0 固定 comfortable；列表卡 `is-compact` 预留。
**空/加载/错误**：列表空态与详情空态分开；加载用 3 行骨架（P1）或 spinner（P0）；错误含重试（现有 `decisions-error`/`data-decisions-retry` 行为保留到迁移完成）。

### 7.5 操作与确认边界（确认矩阵）

> API 事实：`resolve` 的 `action` 只有 4 个：`approve/reject/choose/request_changes`；`choose` 需 `optionId` 且仅 `kind=choose` 的记录允许；`request_changes` 必须 `note`；`reject` 的 note 在 API 层可选（UI 可建议/要求，但不要假装服务端强制）；**没有用户 cancel 动作**（cancelled 由 agent 调 cancel 产生）。

| 动作 | 条件 | 确认方式 |
|---|---|---|
| approve | `status=pending` | 详情内按钮直接提交（文案「批准」）；`risk.reversible===false` 时弹确认。`kind=choose` 的记录 UI 默认走「选择」（不显示批准/拒绝为主路径），避免无 optionId 的语义歧义 |
| approve（不可逆） | `risk.reversible===false` | **对话框 + 勾选「我已了解不可逆风险」+ 展示 `risk.impact/notes`**，按钮「确认不可逆并批准」；无 `risk.notes` 时显示通用提示，不要求填写 |
| choose | `kind=choose` 且 `options` 非空；`optionId ∈ options` | 选中 radio → 「确认选择」按钮（无弹窗）；approve/reject 在 choose 类记录上仍可用（API 允许）但作为**次要动作**，主路径是选择 |
| reject | `status=pending` | 详情内提交；note 可选（高风险/critical 建议要求，客户端提示，不阻塞 API） |
| reject（high/critical） | `risk.level∈{high,critical}` | 对话框（note 建议必填）+ 二次确认（客户端策略） |
| request_changes | `status=pending`；**note 必填** | 详情内提交；空 note 前端阻止并提示（与 API 400 一致） |
| ~~cancel（用户取消）~~ | — | **不存在该用户动作**；`cancelled` 状态只读展示 `cancellation.reason/actor/at`；如未来要允许用户取消，另开 API 决策 |

**规则**：① 对话框用原生 `<dialog>`（`aria-modal`、焦点陷阱、Esc 关闭、关闭后焦点回到触发按钮）；② 不可默认聚焦危险按钮（默认焦点在「取消/关闭」）；③ 提交中禁止重复点击；④ 409（已终态）/410（已过期）→ 关闭对话框、刷新数据、提示「该决策已更新/已过期，请重新查看」；⑤ 失败不静默：错误文案就地显示（可重试）；⑥ 操作完成后：服务端返回 resolved 记录 → 移出 pending、badge 更新、显示 resolution、**不再提醒**。
**状态刷新**：resolve/cancel 后重新 `GET /api/decisions`（现有 `refreshDecisionsPanel` 思路），不做乐观伪造；badge 用响应中的 `pending`。

### 7.6 状态矩阵（对齐现有 `status` 枚举）

| 状态/记录 | 列表表现 | 详情/操作 | 导航 badge |
|---|---|---|---|
| `pending` | 正常卡；`blocking` 加阻塞徽章；`risk.reversible===false` 加不可逆徽章 | 操作可用（approve/reject/choose/request_changes） | 计入（来自 API `pending`） |
| `resolved` + action=approve | 绿色「已决 · 批准」 | 只读 + `resolution.note/at` | 不计 |
| `resolved` + action=reject | 红色「已决 · 拒绝」 | 只读 + 拒绝 note | 不计 |
| `resolved` + action=choose | 绿色「已决 · 选择：<option label>」 | 只读 + 选项/note | 不计 |
| `resolved` + action=request_changes | 琥珀「已决 · 要求修改」 | 只读 + note；等待 agent 新请求 | 不计（新请求另建记录） |
| `expired` | 灰「已过期」（读取时计算） | 动作禁用；只读；显示 `expiresAt` | 不计 |
| `cancelled` | 灰「已取消」 | 只读；显示 `cancellation.reason/actor` | 不计 |
| loading | 骨架/spinner | — | 保持旧值 |
| error（请求失败） | 错误块 + 重试 | 保留可重试 | 保持旧值 |
| submitting（客户端） | 按钮 busy、禁用 | 不可重复提交 | 暂不减（成功后以服务端 pending 为准） |

### 7.7 文案与无障碍

- 动作文案：`批准` / `拒绝` / `选择` / `要求修改`；`risk.reversible===false` 提示「此决定不可逆：…（详见风险说明）」；不出现「AI/模型/agent 黑话」给用户的按钮文案；卡片内容来自结构化数据；`resolved/cancelled/expired` 用「已决/已取消/已过期」而非「批准完成」等自造状态。
- 无障碍：badge 用文本（`aria-label` 含数字）；风险/不可逆有文字；操作结果 `aria-live="polite"`；对话框 label 关联标题；列表项可键盘打开；焦点顺序 = 卡片→详情→操作区；不依赖颜色。
- 键盘：Tab/Shift+Tab、Enter/Space 激活；对话框 Esc；列表 ↑/↓ 切换（P1 roving tabindex；P0 用 Tab）。**P0 不设置单键快捷键**（避免误批）。

### 7.8 P0 验收清单（dev 与设计组共同）

1. 6 项导航；Decisions 第 2 位 + badge（API `pending` 数）正确、处理后立即更新、上限 `99+`；Command 屏迁移后只保留紧凑入口，不出现两个 Inbox 行为分裂；
2. Inbox 筛选（待决/全部/阻塞/已决/已过期/已取消）；`阻塞` 为前端按 `blocking && status==='pending'` 过滤；阻塞 banner 与 Workspace 计数一致；
3. 卡片/详情字段完整（标题/摘要/`kind`/`risk`/不可逆/推荐/选项/证据/`requestedBy`/`expiresAt`/`resolution`/`cancellation`）；缺失字段有占位而非空白；
4. approve/reject/choose/request_changes 全路径；请求体符合现有 API（`choose` 带 `optionId`、`request_changes` 带 `note`、`actor:'user'`）；409/410/403/400/网络错误可见且可恢复；不可逆确认（`risk.reversible===false`）生效；
5. 处理后移出 pending、不提醒；`expired`/`cancelled`/失败状态正确；不伪造已决；
6. 键盘全路径 + 焦点可见 + 对话框焦点陷阱/Esc；对比度按 §3.1；
7. 空/加载/错误三态（列表与详情各自）；
8. 只经现有 `/api/decisions` 读取/决策（不新增 decisions 存储/API，不读本地文件）；`decision-api.test.ts` 等既有测试保持通过（UI 不改 API 语义）。

## 8. 首版范围、分期与任务拆分

### 8.1 P0（首版，dev 可拆任务）

| 任务（建议 ID） | 内容 | 依赖 | 验收 |
|---|---|---|---|
| UI-1 | `ui/tokens.css` + `ui/base.css` + index.html 引用顺序 + 旧变量别名；测试/品牌色断言迁移 | — | §5 阶段 A；视觉不变（截图） |
| UI-2 | `ui/html.js`、`primitives.js`、`feedback.js`、`panels.js`、`status.js` + 对应 CSS + 组件测试 | UI-1 | 工厂 API/转义/状态测试；组件预览 |
| UI-3 | 迁移 Workspace / Team / Timeline | UI-2 | testid/smoke/截图；旧规则删除 |
| UI-4 | 迁移 Tasks / Command（保留队列/轮询/重试行为，以及现有最小 Decision Inbox 的入口/行为，不破坏 `decisions-view.js`/`decisions-ui.js` 测试断言） | UI-2 | 同上 + Command 行为测试 |
| ~~UI-5~~ | **已由 task-59 覆盖，不重复实现**（daemon: `.chorus/decisions.jsonl` + `/api/decisions` 6 路由 + 校验/store/client + Command 最小 Inbox 已落地并有测试） | — | 无需新工作；UI 接入现有 API 即可 |
| UI-6 | Decisions 屏：把现有最小 Inbox 迁移为 6 导航独立屏（列表/详情/操作/确认/过期取消展示/历史/badge/banner/三态）；接入 `api.getDecisions`/`api.resolveDecision`，不新增存储/API | UI-2、UI-7（布局可后置）、视觉清单 | §7.8 |
| UI-7 | 布局系统：侧栏/分栏拖拽、折叠、记忆（localStorage）、重置、键盘/ARIA、降级 | UI-1/UI-2 | §6.7 |
| UI-8 | 导航 6 项 + badge；`main.ts` smoke、renderer/dev-server 测试（含现有 decisions 断言迁移）、README、截图 | UI-1、UI-6 | `pnpm test` + smoke 全绿 |
| UI-9 | 清理：删除旧样式/别名、更新 docs、`check-ui` 检查（P1 可后置） | UI-3/4/6/7 | `styles.css` 行数下降；grep 无违规 |
| UI-10 | **Files Explorer 壳 + 树**（task-68）：Workspace Files 模式、`ui/files.css`、懒加载树、展开/折叠/选中/hover/focus、键盘/ARIA、空/加载/错误/截断、忽略目录说明；接 `api.getWorkspaceTree` | task-69 API、UI-1/2、UI-7 | `frontend-files.md` §8；树全路径 + 忽略/截断/错误；1280/960 截图 |
| UI-11 | **只读 Viewer**：文件请求、面包屑/meta/只读、Markdown 编译+源码范围、文本/代码、binary/too-large/empty/protected/not-found/error、刷新/复制路径；接 `api.getWorkspaceFile` | UI-10、`src/document` | Markdown 渲染/范围、代码等宽、413/二进制/403/404；不执行 HTML；无编辑/保存 |
| UI-12 | **Files 集成与迁移**：`#/workspace/files` 路由/模式条；移除 `document-preview` 的 file picker/粘贴；layout 扩展 `filesExplorerWidth/Collapsed` + resizer/持久化/降级；测试/smoke/README 更新 | UI-10、UI-11 | 6 nav 不变；Files 深链；宽度记忆；无 file picker；`desktop-renderer` document-preview 断言同轮迁移 |
| UI-13 | **Files A-lite 布局壳（task-75，待拍板）**：全高 workbench、header/模式条、Explorer 固定/折叠/宽度、editor 全高（移除 72vh）、960/1280 约束 | UI-10/11/12、UI-7、用户拍板 A | `frontend-files-layout-options.md` §7；占满高度、无 72vh、6 nav 不变、截图 |
| UI-14 | **tabs + 历史 + breadcrumb**：多 tabs（开/关/切/溢出）、active 高亮、会话 history 前进后退、可点击 breadcrumb 定位、当前文件树高亮 | UI-13、layout tabs 字段 | tabs ≤10 持久化/恢复；Alt+Left/Right；breadcrumb 目录定位；键盘/ARIA/测试 |
| UI-15 | **Markdown 模式 + editor 位**：Preview/Source 切换、源码范围入工具/Inspector；Split P1（若用户拍板 P0 则含右侧 preview）；dirty/保存槽不实现但留 DOM/注释 | UI-14、`src/document` | Markdown 默认 Preview、可切 Source；非 MD 无 Preview；P0 无编辑器/保存；`filesEditorMode` 持久化 |
| UI-16 | **树增强（P1）**：搜索/过滤（API 或 loaded 策略）、密度 24/28、显示忽略项、多根 P2 | UI-13、API 讨论 | 仅 P1；不计入 P0 验收 |
| UI-17 | **Sessions 壳 + 数据映射**（task-77）：Command→Sessions、`#/sessions` + `#/command` 兼容、左列表/主列/context/composer 骨架；runtime-only 五状态、队列/结果轮询；不建消息存储 | UI-4（Command 基线）、UI-7、现有 runtime API | `frontend-sessions.md` §11；6 nav 不变；五状态；空/加载/错误；1280/960 |
| UI-18 | **主会话流卡片**：user/answer/status/queue/route/slow/worker（事后摘要）/truncated/error/retry/decision 引用；无实时阶段伪造 | UI-17、`/api/decisions` 只读引用（Q1） | answer/error/truncated/dissent 正确；decision 链接；无字段不渲染；a11y |
| UI-19 | **Advanced + 兼容迁移**：仅记录/派发/legacy 列表/队列收进 Advanced；保留旧 testid/行为或同轮更新测试；nav/route/标题/README 迁移 | UI-17、现有 command-view/runtime-ui | 旧 Command 能力可用；Advanced 默认折叠；6 nav/测试更新；`#/command` 兼容 |
| UI-20 | **Context/布局/响应式/ARIA**：context 字段、折叠/宽度持久化、960 窄窗、F12、键盘/ARIA、轮询停止/性能 | UI-17、layout v1 Sessions 字段 | 宽度/折叠记忆；960 无横滚；F12 不冲突；键盘全路径；轮询 stop |
| UI-21 | **7 nav Shell/IA**（task-80）：Files 顶级（`#/files`）与 Workspace 同级；7 nav（Sessions 第 5）；`#/workspace/files`→`#/files`、`#/command`→`#/sessions`；Workspace 去 Files 模式条；smoke/README/nav 测试 | UI-4、UI-7、Files/Sessions 基线 | `frontend-shell-vscode.md` §6；7 nav；旧深链重定向；6→7 smoke；1280/960 |
| UI-22 | **Files 全高 + Workspace Overview + status bar**：Files 复用任务 task-75；Overview 保留/移除；status bar；bottom panel P1；F12/批注板/主题不动 | UI-21、UI-13..15 | Files 全高；Overview 无 Files 模式；status bar；F12/主题/批注锚点不回归 |
| UI-23 | **Workspace switcher/切换**：topbar 最近列表/添加；确认 modal；活跃任务阻止；switching 状态机；daemon 重启 adapter；失败保留；切换后重置/路由 | UI-21、task-81 注册表/生命周期 | 最近列表/添加；活跃阻止；重启状态；失败不显示假数据；成功落 `#/workspace` |
| UI-24 | **响应式/ARIA/布局/验收**：960/1280；switcher 键盘/ARIA；activeWorkspaceId；切换中 aria-live；无横滚；F12；测试 | UI-21/22/23、UI-7 | 960 无横滚；键盘/ARIA；layout 记忆；切换状态可见；testid/smoke |
| UI-30..34 | ~~task-115 2 pane 三视图/状态机~~ | — | **已被 task-121/UI-35..39 取代，且 v0.4 收口** |
| UI-35..39 | ~~task-123 v0.4 单类型 region/替换~~ | — | **已被 task-127/MainState v0.5 与 UI-40..44 取代**（Activity 不再作页面触发；源页永不替换；有向触发/冷却） |
| UI-40 | **MainState 核心**（task-128）：新 `main-state` 纯模块；`Empty/Single/Dual`、Page/PageTab/PageScene/Transition、selectors；Page 同类型 tabs；替换 `shell-state.regions`；无 activeRegion 顶层 | 当前 shell | 三态转换；Dual 复合；Page 同类型 tabs；无 activeRegion 顶层 |
| UI-41 | **Trigger Engine**：有向触发图（架构→Agent、Agent→文件、activity/sidebar→page）；source=active Page；target=另一侧；Single 同类型 tab/异类型 Dual/no-op；Activity 只切 sidebar 不触发页面 | UI-40 | 根因：Agent 页 + Architecture activity/工作区点击不被替换；单/双/空；同/异类型 |
| UI-42 | **Page 生命周期/现场**：`active→cooling→saved→exiting→replaced`；`saved→restoring→active`；scene 只存可序列化状态标识（无 API/HTML/DOM/命令结果/文件内容）；archive LRU/预算；恢复先按 identity 拉数据 + loading 再套状态 | UI-40/41 | 冷却/退出/替换；恢复加载顺序；scene purity；LRU；源不变；transition 不叠加 |
| UI-43 | **UI 迁移**：Activity 只切 sidebar；sidebar 条目走 trigger；tabs/content/file tree 从 Page 读取；删除 activeRegion 替换路径；关闭/窄窗/Dual 收敛 | UI-40..42 | 两页/单页/空态；关闭；窄窗；无旧 activeRegion 替换 |
| UI-44 | **验收/退场**：v0.4 旧触发/activeRegion/merge 删除；旧 testid/hash/README/smoke；根因回归；scene purity/内存上限；F12/主题/批注板 | UI-40..43 | 根因场景；恢复 loading；scene 无渲染数据；全量测试；截图 |

**交接顺序（与 Lead 排期一致）**：UI-1 → UI-2 → UI-3/UI-4 → UI-6 → UI-7/UI-8 → UI-9；**task-68 Files：task-69 API → UI-10 → UI-11 → UI-12**（可并行于 Decisions 线，依赖 UI-7 布局）；**task-75 Files 重做：用户拍板 → UI-13 → UI-14 → UI-15 →（P1）UI-16**；**task-77 Sessions：UI-17 → UI-18 → UI-19 → UI-20**（依赖 UI-4/UI-7，可与 Files 并行）；**task-80 Shell：UI-21 → UI-22 → UI-23（等 task-81）→ UI-24**；**task-127 MainState v0.5：UI-40 → UI-41 → UI-42 → UI-43 → UI-44**（UI-21..24、UI-30..34、UI-35..39 状态机语义冻结）；UI-1..4、UI-6..9 由 dev-implementer 串行承接（等 task-62 Markdown 完成后启动），UI-5 已由 task-59 完成。visual（task-61）与 UI-1/2 并行；UI-6 依赖视觉资产（可先用占位图标，按 visual 交付替换）；Files 图标为 P0-E（见 handoff §3.6）；UI-13.. 的 tabs/history 图标如需另开 P0-F 增量。

### 8.2 P1（下一迭代）

命令条/命令面板（Ctrl+K）、Toast/通知中心、Tooltip/Dropdown/Popover、Tabs（Team 架构可视化入口，D-046）、列表 roving tabindex/键盘加速、布局预设/导出导入、`.chorus/desktop/layout.json` + daemon API、面板折叠、密度切换、浅色主题、筛选状态持久化、Decisions 批量操作/过期重开、决策登记草稿。

### 8.3 P2（探索）

完整 IDE 式停靠、多窗口、标签组、主题编辑器、插件 UI、虚拟滚动、拖拽排序、可视回归流水线。

**明确不做（P0–P2 非目标）**：引入 React/Vue/构建步骤/新依赖；自定义字体；i18n/移动端；Dsh 品牌元素；营销页。

## 9. 验收方式

- **设计侧**：design-lead 按 §7.8/§6.7 与 inventory 验收；visual-designer 按 handoff 验收视觉；用户看视觉/交互（L6，不可由 Agent 替代）。
- **工程侧（dev）**：`pnpm typecheck`、`pnpm test`（更新 nav 断言/新增组件测试；Decisions 接入现有 `decision-*.test.ts`，不改 API 语义）、desktop smoke（启动/截图/6 nav/无 DSH）；拖拽用 devtools 手工/脚本验证；localStorage 损坏/禁用测试；键盘全路径；对比度按 token 表抽检；无网络请求（除 `/api/*`）。
- **证据**：每个 UI 任务交付截图（1280×800、960×640）+ 关键交互录屏/说明；Decisions 需 8 状态截图；布局需默认/拖拽后/重置三张。

## 10. 风险与开放问题

| # | 风险/问题 | 影响 | 建议/决策 |
|---|---|---|---|
| R1 | 导航 5→6 破坏 S1 smoke/单测（`navCount=5`、精确 nav 列表） | 中 | dev 在 UI-8 同轮更新 `main.ts`/测试/README；不与迁移拆开 |
| R2 | CSS 拆分后「品牌色在 styles.css」测试失败 | 低 | 断言改读 `ui/tokens.css`（dev 同轮）；token 文件保留 4 品牌 hex |
| R3 | Decisions 数据层已由 task-59 落地，但 UI 尚未接入/迁移 | 中 | UI-6 直接接入现有 `api.getDecisions`/`api.resolveDecision` 与现有测试；不再新建 store/API；UI-5 撤销 |
| R4 | 布局 localStorage 与 P1 文件双写不一致 | 中 | P0 只 localStorage；P1 才引入文件与读优先级（§6.4）；避免半成品 |
| R5 | 拖拽影响 smoke 截图/性能 | 低 | 默认布局固定；拖拽 rAF + CSS 变量；smoke 只验默认 |
| R6 | 迁移期旧样式/新样式并存导致视觉漂移 | 中 | 分阶段 + 截图对比 + 旧别名；每阶段可回滚 |
| R7 | 决策卡信息过密/不清晰 | 中 | 折叠/详情双层；风险/不可逆三重表达；visual 交付卡 states 检查 |
| R8 | 主按钮「深松墨文字」被用户认为不够醒目 | 低 | 先按对比度执行；L6 若否决，改 outline primary（朱砂文字 on ink 4.57），不改布局 |
| R9 | Command 屏现有最小 Inbox 与 Decisions 新屏并存导致双入口/行为分裂 | 中 | UI-6 迁移时 Command 只留紧凑入口（计数 + 跳转）；完整 Inbox 唯一在 Decisions 屏；保留旧选择器到迁移完成 |
| R10 | 现有状态是 `resolved`（结果在 `resolution.action`），设计文档/视觉若继续用 approved/rejected 会误导实现 | 中 | 文档/视觉/实现统一用 pending/resolved/expired/cancelled + resolution.action；禁止自造状态 |
| R11 | Files 模式依赖 task-69 只读 API；API 字段/错误码若与设计不一致 | 中 | 以 task-69 实现为准；UI 按状态码+已知 error 映射（`frontend-files.md` §5.3）；Lead 在 API 完成时回填契约 |
| R12 | Files 替代 document-preview 时测试/文件选择器迁移遗漏 | 中 | UI-12 同轮更新 `desktop-renderer.test.ts` 的 document-preview 断言、移除 `input[type=file]`/粘贴，保留源码范围能力 |
| R13 | Files 布局选型（A/B/C）未拍板就实现，导致返工 | 高 | 本文件与 `frontend-files-layout-options.md` 只给方案；用户拍板后再派 UI-13..；当前 UI-10..12 保持运行但布局以拍板方案替换 |
| R14 | tabs/history 状态膨胀或失效 path 导致启动异常 | 中 | tabs ≤10、只存 path；失效 path 丢弃并一次性提示；history 仅会话不持久化；损坏值回退默认 |
| R15 | Sessions 阶段/中间消息被误实现为实时 streaming，伪造 fast/slow/worker 进度 | 高 | 现有 API 无 transcript；P0 只做完成后摘要（`route/slowReview/slowLeaderStatus/slowLeaderDissent/truncated`），运行中只显示队列/状态；P1 另开只读 API |
| R16 | Command→Sessions 改名破坏 nav 测试/旧 `#/command` 入口 | 中 | 6 nav 数量不变；`#/command` 重定向；旧 Command 低层能力进 Advanced；UI-19 同轮更新测试/README |
| R17 | 多工作区切换被实现为“即时切换”，daemon 仍是单 workspace root，导致数据错位/丢任务 | 高 | P0 只做显式 daemon 重启；活跃 runtime/queue 时阻止切换；失败保留当前 workspace；task-81 结论优先；UI-23 验收失败态 |
| R18 | 7 nav/旧 Files 模式迁移漏改 smoke、深链、testid，或 960 下侧栏拥挤 | 中 | UI-21 同轮更新 nav/smoke/README；`#/workspace/files` 重定向；960 截图；旧 `files-mode-*` 测试迁移 |
| Q1 | Decisions 放第 6 个顶层导航还是 Team/Tasks 的 tab？ | 中 | 建议顶层 + badge（待决策是高频/阻塞事项）；如用户反对再改，不影响 API |
| Q2 | 决策结果与 `todo/decisions.md` 的持久索引如何对应？ | 中 | 现有 API 无 `decisionRef` 字段；P0 UI 只展示决策记录本身（D-#### 与 `todo/decisions.md` 的 D-### 是两套编号，不强行映射）；如需登记，由 Lead/todo-curator 决定并可另开 API 扩展 |
| Q3 | 扩展红 `#E06C75` 是否进 brief？ | 低 | UI-only token；后续 brief §4.1 补记，不影响图标/品牌资产 |
| Q4 | 浅色主题时间 | 低 | P1；token 结构已支持，P0 只暗色 |
| Q5 | 密度/字号（14px 基准）是否满足用户阅读习惯 | 低 | L6 实测后调 token，不重构 |

## 11. 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-19 | v0.1 | 首版 P0 设计体系：token/工厂/布局/Decisions/迁移/范围/风险；待 Lead 评审与 dev 拆任务 | design-lead |
| 2026-11-19 | v0.2 | **task-63 修正**：对齐 task-59 已落地 `.chorus/decisions.jsonl` + `/api/decisions`（create/list/get/resolve/cancel/wait，resolve 仅 user；状态 pending/resolved/expired/cancelled；`resolution.action` 表达结果；expired 读取时计算）；删除第二套 decisions store/API、`requests.jsonl`、`decide` 端点与自造字段；UI-5 撤销（task-59 覆盖），UI-6 改为接入现有 API + 视觉迁移；更新 testid/API/测试兼容约束、风险 R3/R9/R10、交接顺序（UI-1..4/6..9 等 task-62 Markdown 后串行） | design-lead |
| 2026-11-19 | v0.3 | **task-68**：Workspace 内 `Files` 模式（`#/workspace/files`，不新增第 7 nav）；IDE 式文件树 + 只读 Viewer；§6.3 对齐实际 `chorus.layout.v1` 扁平实现并追加 `filesExplorerWidth/filesExplorerCollapsed`；新增 UI-10..12、R11/R12；详见 [`frontend-files.md`](frontend-files.md) | design-lead |
| 2026-11-19 | v0.4 | **task-75**：Files 布局重做选项（A-lite/B/C）待用户拍板；§6.3 追加 `filesTabs/filesActiveTab/filesEditorMode/filesPreviewWidth/filesPreviewCollapsed`；新增 UI-13..16、R13/R14；详见 [`frontend-files-layout-options.md`](frontend-files-layout-options.md) | design-lead |
| 2026-11-19 | v0.5 | **task-77**：Command→Sessions（`#/sessions`，`#/command` 兼容；Advanced 收低层）；混合会话流/五状态/context/composer；§6.3 追加 `sessionsListWidth/sessionsContextWidth/sessionsContextCollapsed/sessionsSelectedId`；UI-17..20、R15/R16；详见 [`frontend-sessions.md`](frontend-sessions.md) | design-lead |
| 2026-11-19 | v0.6 | **task-80**：Files 顶级与 Workspace 同级，6→7 nav（Sessions 第 5）；VS Code Shell/status bar；workspace switcher/显式 daemon 重启；§6.3 追加 `activeWorkspaceId`；UI-21..24、R17/R18；详见 [`frontend-shell-vscode.md`](frontend-shell-vscode.md) | design-lead |
