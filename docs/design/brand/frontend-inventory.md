# 前端控件 / 布局清单（可执行）

> **用途**：把 [`frontend-system.md`](frontend-system.md) 的体系落成**可执行清单**：每个控件/布局的 ID、层级、优先级、变体/状态、工厂 API、DOM/class/testid 契约、无障碍与验收；dev-implementer 可据此拆前端任务，visual-designer 可据此做视觉交付，design-lead 据此评审。
> **目标读者**：dev-implementer、design-lead、visual-designer、dev-reviewer、Lead。
> **关联文档**：[`frontend-system.md`](frontend-system.md)（体系/布局/Decisions 规范）、[`frontend-visual-handoff.md`](frontend-visual-handoff.md)（美术交付）、[`frontend-files-layout-options.md`](frontend-files-layout-options.md)（Files 布局）、[`frontend-sessions.md`](frontend-sessions.md)（Sessions 混合会话）、[`frontend-shell-vscode.md`](frontend-shell-vscode.md)（历史 7 nav，task-106 已取代）、[`frontend-minimal-shell.md`](frontend-minimal-shell.md)（布局/内容，旧 v0.4）、[`frontend-main-state.md`](frontend-main-state.md)（**当前权威 MainState v0.10 / UI chrome v1.0**）、[`frontend-tooltip-hover-v1.md`](frontend-tooltip-hover-v1.md)（PRI-14/hover 审计）、[`intent-contract-ia-v08.md`](intent-contract-ia-v08.md)（task-147 Intent Contract v1.1 confirmed）、[`intent-contract-ia-v07.md`](intent-contract-ia-v07.md)（task-144/145 v1.0 confirmed 基线）、[`intent-alignment.md`](intent-alignment.md)（v1.4；§6.7 原型行为一致性；业务事件由 product-architect 负责）、[`../../../artifacts/design/main-state-v10/index.html`](../../../artifacts/design/main-state-v10/index.html)（v0.10 原型）、[`../../../src/desktop/renderer/README.md`](../../../src/desktop/renderer/README.md)（现状与兼容约束）、[`../../../src/daemon/README.md`](../../../src/daemon/README.md)（API）。
> **状态**：P0 定稿候选 v0.22（2026-11-21，task-63/68/75/77/80 历史；**task-128 MainState v0.6/v1.0；task-135/136/139/141 Intent Confirm MVP；task-144/145 MainState v0.7；task-147 v0.8 singleton；task-149 数据/模型占位；task-152 v0.9 Activity/Sidebar ownership；task-159 v0.10 / UI chrome v1.0 confirmed：Activity bar 顶部展缩 + PRI-14 tooltip + hover 清单**；UI-35..39/v0.4 语义作废）；随 `frontend-system.md` 评审；新增控件/变体必须先更新本清单再实现（design-lead 评审）。

## 0. 使用方式

- **ID 规则**：`FND-*` 基础、`PRI-*` 基础控件、`CMP-*` 组合控件、`DTF-*` 数据驱动工厂、`LAY-*` 布局、`SCR-*` 屏幕。新控件用下一个空号，不回收。
- **优先级**：P0 = 首版必须；P1 = 下一迭代；P2 = 探索；「—」= 不计划。
- **验收**：每条至少满足——视觉状态齐全、键盘可达、对比度按 §3.1、testid 稳定、无 DSH/外部 URL、无新依赖、行数 ≤300/文件（源码；L12）。
- **实现位置**（建议）：`src/desktop/renderer/ui/`（基础/组合/功能块 + CSS）、`src/desktop/renderer/screens/`（屏幕）；旧文件在迁移期保留。

## 1. 基础层

| ID | 名称 | P | 内容 | 验收 |
|---|---|---|---|---|
| FND-01 | `ui/tokens.css` | P0 | 语义色/字号/间距/圆角/阴影/动效/焦点/z-index；旧 `:root` 变量别名（迁移期） | 4 品牌 hex 仅在此文件；对比度符合 system §3.1；无硬编码在别处（除装饰例外） |
| FND-02 | `ui/base.css` | P0 | reset、`html/body` 尺寸、字体栈、`::selection`、滚动条、`:focus-visible`、`prefers-reduced-motion`、`.is-compact` 等全局 modifier | 旧视觉不变；键盘焦点可见；减少动效生效 |
| FND-03 | `ui/icons.js` + `icons` manifest | P0 | 内联 SVG 图标工厂（`icon(name, size)`），数据来自 visual-designer 的 manifest（路径/`viewBox`/尺寸） | `currentColor`、16/20/24、无外部请求、缺图标回退为占位方块并 console.warn |
| FND-04 | `ui/layout.css` | P0 | AppShell/Sidebar/Main/Topbar/StatusBar/Split/Resizer 布局与状态 | §6.7 验收；960×640 无横滚 |
| FND-05 | `ui/files.css` | P0 | Files 模式/Explorer/FileTree/FileViewer/Breadcrumb/SourceRangeList 样式；`--files-explorer-width`；树行/选中/焦点/缩进；Viewer 等宽/状态 | `frontend-files.md` §3/§4/§6；不硬编码品牌 hex；无新依赖；960×640 可用 |

## 2. 基础控件（L1）

| ID | 名称 | P | 变体 / 尺寸 | 状态 | 工厂 API（props） | DOM/测试契约 | 验收 |
|---|---|---|---|---|---|---|---|
| PRI-01 | Button | P0 | `variant`: primary/secondary/ghost/danger/quiet；`size`: sm/md/lg；可选 `icon`（左/右）、`iconOnly` 用 PRI-02 | 默认/hover/active/focus/disabled/busy/selected | `button({label, variant, size, icon, iconPos, busy, disabled, type, action, testid, ariaLabel})` | `.c-button`, `data-action`, `aria-busy`, `disabled` | primary 每区 ≤1；busy 时禁用且文案保留；对比度达标；危险动作必有确认（system §7.5） |
| PRI-02 | IconButton | P0 | sm/md；`tone`: default/attention/danger | 同上 | `iconButton({icon, label, size, tone, action, testid})` | `.c-icon-button`, 必填 `aria-label` | 图标按钮必须有可读 label；≥24×24 命中区（WCAG 2.2） |
| PRI-03 | TextInput | P0 | 普通/搜索（P1） | 默认/hover/focus/disabled/invalid | `textInput({name, value, placeholder, disabled, invalid, label, testid})` | `.c-field`, `.c-input`, `<label>` 关联 | label 关联、invalid 有文字提示、Enter 行为由表单决定 |
| PRI-04 | TextArea | P0 | rows 2–6 | 同上 | `textArea({name, value, rows, placeholder, disabled, label, maxlength, testid})` | `.c-field`, `.c-textarea` | 同 PRI-03；auto-resize P1 |
| PRI-05 | Select | P0 | 原生 `<select>` | 默认/focus/disabled | `select({name, options:[{value,label}], value, label, testid})` | `.c-select`（原生） | 键盘可用；不自定义下拉（P0） |
| PRI-06 | Checkbox | P0 | 单选框/确认框 | 默认/hover/focus/checked/disabled/invalid | `checkbox({name, checked, label, hint, disabled, required, testid})` | `.c-checkbox`, `aria-describedby` | 命中区 ≥24px；必填错误可读 |
| PRI-07 | RadioGroup | P0 | 纵向；选项可带 `summary/consequences` | 默认/focus/checked/disabled | `radioGroup({name, options:[{id,label,summary,disabled}], value, label})` | `.c-radio-group`, `role="radiogroup"` | 方向键切换、roving tabindex；选中不只靠颜色 |
| PRI-08 | Badge | P0 | `tone`: neutral/info/warn/ok/bad；尺寸 xs/sm | 静态 | `badge({label, tone, size})` | `.c-badge` | 文本 + 色彩；对比度；不单独表意（配 label） |
| PRI-09 | Chip / FilterChip | P0 | 可点筛选 chip（`aria-pressed`） | 默认/hover/focus/active/selected/disabled | `chip({label, active, count, action, testid})` | `.c-chip`, `aria-pressed` | 选中状态可见；键盘 Enter/Space |
| PRI-10 | StatusDot | P0 | 在线/离线/忙碌/等待 | 静态 | `statusDot({tone, label})` | `.c-status-dot`, `aria-hidden` + 文本伴随 | 不单独表意 |
| PRI-11 | Spinner | P0 | sm/md | 旋转/静止（reduced-motion） | `spinner({size, label})` | `.c-spinner`, `role="progressbar"`/`aria-label` | 不阻塞焦点；reduced-motion 降级 |
| PRI-12 | Icon | P0 | 16/20/24 | 静态 | `icon({name, size, title})` | `.c-icon`（内联 `<svg>`） | `currentColor`；装饰用 `aria-hidden` |
| PRI-13 | Kbd | P1 | 键帽 | 静态 | `kbd({keys})` | `.c-kbd` | 仅提示，不替代操作 |
| PRI-14 | Tooltip（v1.0 唯一 tooltip） | P1 | top/bottom/left/right | 默认/show | `tooltip({content, id})`（配合 `aria-describedby`） | `.c-tooltip`, `role="tooltip"` | **hover + 键盘 focus 显示**；Esc 关闭；不承载唯一信息；**禁止原生 `title=`**；详见 `frontend-tooltip-hover-v1.md` |
| PRI-15 | Avatar/Monogram | P1 | 圆形/方形 | 静态 | `monogram({name, tone})` | `.c-monogram` | 对比度；无图片时用首字母 |

## 3. 组合控件（L2）

| ID | 名称 | P | 组成/变体 | 关键规则 | 验收 |
|---|---|---|---|---|---|
| CMP-01 | Panel | P0 | 标题 + 内容 + 可选 footer/工具条；`tone`: default/raised/warn | 面板不做可点击整块；标题用 `--fs-h2`；内边距 16/18 | 标题层级正确（h2/h3）；不嵌套滚动（除列表） |
| CMP-02 | Card | P0 | 通用卡片；`interactive`: false/true | 交互卡用 `<button>`/`<a>` 语义 | 可点卡有 focus/active；不与内部按钮冲突 |
| CMP-03 | SectionHeader | P0 | eyebrow + 标题 + 右侧 meta/actions | 一屏一个 h1；区块 h2 | 语义层级正确 |
| CMP-04 | StatTile（计数卡） | P0 | label/value/hint/tone | 数字 tabular；hint 1 行省略 | 0 值正常显示；点击（若可）有反馈 |
| CMP-05 | KVList | P0 | dt/dd 行，列宽可配 | 值可含 code/chip | 长值换行；`overflow-wrap:anywhere` |
| CMP-06 | ListRow | P0 | 通用行：leading/主文/次文/右侧 meta/badge；`selected` | 整行可点用 button/a；行内动作阻止冒泡 | 行高 44（compact 36）；键盘可选中 |
| CMP-07 | Toolbar | P0 | 左筛选/中信息/右动作 | 动作 ≤3 时平铺，超出收「更多」（P1） | 960px 不溢出；换行策略明确 |
| CMP-08 | FilterChips | P0 | Chip 组 | 选中一个（单选） | `aria-pressed`/roving；键盘可用 |
| CMP-09 | Banner / Alert | P0 | `tone`: info/warn/ok/bad；可关闭（P1） | 信息不遮挡操作；`role="status"`/`alert` 按紧急度 | 文案 ≤2 行可读；无颜色-only 语义 |
| CMP-10 | StateBlock | P0 | 空/加载/错误/离线/无权限 | 空态给下一步动作；错误给重试；加载给 label | 不用「加载中」空白替代；错误不吞详情 |
| CMP-11 | Dialog | P0 | confirm / alert / form（P1） | 原生 `<dialog>`；焦点陷阱；默认焦点在安全按钮；Esc 关闭；返回焦点 | 键盘全路径；危险按钮不默认聚焦；移动/窄窗可用 |
| CMP-12 | EvidenceList | P0 | 证据项：图标 + `label` + `path`/`excerpt` | `evidence[].label/path?/excerpt?`（无 kind 分类；按 path 前缀给图标）；不直接打开外部 URL；路径可复制 | 长路径省略中间；复制有反馈（P1） |
| CMP-13 | RiskBadge | P0 | `risk.level`：low/medium/high/critical | 文字 + 图标 + 色；critical 用 danger；与 blocking 区分 | 不只靠颜色；`risk.impact/notes` 可读 |
| CMP-14 | ReversibilityBadge | P0 | `risk.reversible === false` 时显示「不可逆」 | 无独立 reversibility 字段；同时展示 `risk.impact/notes`；无字段时通用提示，不臆造回滚方案 | 不可逆提示句清晰、无歧义 |
| CMP-15 | OptionList | P0 | `options[]`（id/label/description?/consequence?）+ `recommendation.optionId` | 推荐项用琥珀描边 + 「推荐」文字；`kind==='choose'` 才显示选择主路径；approve/reject 在 choose 记录上次要 | 多选项键盘可用；不默认选中（推荐项可预选但可改）；选后确认才提交 |
| CMP-16 | DecisionCard | P0 | 折叠态（列表）/`is-compact` 预留 | 状态：pending/resolved(approve/reject/choose/request_changes)/expired/cancelled；风险/不可逆/阻塞/推荐标记 | 各状态视觉；标题/摘要省略规则；可键盘打开 |
| CMP-17 | DecisionDetail | P0 | 完整字段 + 操作区 | 摘要/推荐/选项/证据/风险/`resolution`/`cancellation` 分区；操作区 sticky | 960×640 操作可见；字段缺失占位 |
| CMP-18 | DecisionHistoryList | P0 | **已决/已过期/已取消列表**（从 `GET /api/decisions` 过滤，不是单条 record 的历史时间线——API 不返回 revision 历史） | 展示 id/标题/结果/时间/原因；不可编辑 | 与 Inbox 同一数据源；空历史提示；不伪造 revision 历史 |
| CMP-19 | DecisionActionBar | P0 | 按钮组（approve/reject/choose/request_changes）+ 选项选中 + 备注 + 错误/成功提示 | 提交体 `{action, optionId?, note?, actor:'user'}`；`request_changes` note 必填；choose 需 optionId；**无用户 cancel**；提交中禁用；aria-live | 全路径 + 400/403/409/410 处理（system 7.5） |
| CMP-20 | PendingBadge | P0 | 导航数字 badge；`is-blocking` | 数字来自 `GET /api/decisions` 的 `pending`；阻塞数前端按 `blocking && status==='pending'` 过滤；`99+`；`aria-label` 含数量 | 与 API 同步；失败保持旧值；初始 loading 不显示 0 |
| CMP-21 | Topbar | P0 | eyebrow + h1 + meta（连接 pill/身份）+ 重置布局按钮 | 一屏一个 h1；连接状态三态 | 960px 不溢出；状态文本可读 |
| CMP-22 | StatusBar | P0 | 端口/版本/在线点（现 footer） | 等宽字体；不抢焦点 | 端口真实；无 DSH |
| CMP-23 | SidebarNav | P0 | 品牌 + 工作区 + 6 nav + badge + 状态；折叠态 | 当前项 `aria-current="page"`；badge 聚焦可读 | 折叠后仅图标/热区可用（P1 图标 rail）；键盘顺序正确 |
| CMP-24 | SplitPane | P0 | `--split-a`、两侧最小宽、窄窗 clamp | 布局比例持久化；不重建 DOM | system §6.7 |
| CMP-25 | Resizer | P0 | 竖向/侧栏；8px 命中；focus 可见 | `role="separator"`、`aria-valuemin/max/now`、键盘 2%/Shift 5%、双击复位 | 指针+键盘均可；拖动无选中 |
| CMP-26 | EmptyIllustration | P0 | 空/错误插画容器（图由 visual 交付） | 96/160 两档；装饰性 `aria-hidden` + 文本说明 | 有文本；无文字图片；暗色适配 |
| CMP-27 | Toast | P1 | info/ok/warn/bad；可关闭 | 不堆叠 >3；aria-live；自动消失 4s | 可键盘关闭；不遮挡操作 |
| CMP-28 | CommandPalette | P1 | `Ctrl/Cmd+K`；搜索+动作 | 焦点陷阱；Esc；最近项 | 键盘全路径；无结果态 |
| CMP-29 | FileTree | P0 | `role=tree`；根/节点；懒加载；展开/折叠/选中/hover/focus；空/加载/错误/截断 | 见 `frontend-files.md` §3；服务端排序不改序；testid `file-tree` | 键盘全路径（↑↓←→/Home/End/Enter/Space）；aria-expanded/aria-selected；1280/960 |
| CMP-30 | FileTreeRow | P0 | 目录/文件行：chevron+folder/file 图标+名称；缩进 14px/层；行高 28；选中琥珀条；长名中间省略 | 图标映射见 DTF-08；图标为装饰（文字可读）；点击整行；`data-path` | 目录/文件/选中/折叠/加载/错误行；hover/focus 可见 |
| CMP-31 | FileViewer | P0 | 头部（面包屑/meta/只读）+ toolbar（刷新/复制/源码范围）+ body（Markdown/文本/状态） | 只读；不执行 HTML；`aria-live`；不显示绝对路径；无编辑/保存/上传 | Markdown/文本/代码/binary/413/403/404/empty/error；源码范围 |
| CMP-32 | Breadcrumb | P0 | workspace / path 段；中间省略；title 完整路径 | 静态文本（P0）；复制路径按钮；不做路径输入 | 长路径不撑破；无主机绝对路径 |
| CMP-33 | SourceRangeList | P0 | Markdown 块列表：类型 + 行范围；点击高亮/滚动 | 数据来自 `compileDocument` 的 `sourceMap.blocks`；保留 `data-src-start/end` 语义 | toggle 可开合；空文档提示；键盘可达 |
| CMP-34 | FilesModeSwitch | P0 | Workspace 内 Overview / Files 两个 chip/按钮 | hash 切换（`#/workspace` / `#/workspace/files`）；`aria-current`/`aria-pressed` | 6 nav 不变；Back 可用；键盘可达 |
| CMP-35 | FileTabs | P0（task-75 待拍板） | 顶部单行多 tabs：打开/激活/关闭/溢出；active 下划线；关闭按钮；中键关闭 | 最多 10；只读 P0 无 dirty；tab path 持久化（layout `filesTabs/filesActiveTab`）；`role=tablist`/`tab` | 开/关/切/恢复；键盘可达；不覆盖 Ctrl+W/F12 |
| CMP-36 | BreadcrumbNav | P0（task-75） | `workspace / dir / file`；目录段可点击定位 Explorer，文件段为当前；←/→ 历史按钮 | 长路径省略/title 全路径；不做路径输入；复制路径保留；`aria-label=文件路径` | 目录定位、当前文件、历史 disabled 态 |
| CMP-37 | ViewModeToggle | P0（task-75） | Markdown `Preview / Source`；Split P1 | 非 Markdown 不显示 Preview；Split 由用户拍板；状态写 `filesEditorMode` | Preview/Source 切换；P0 无编辑/保存 |
| CMP-38 | PreviewPane / Inspector | P1 | 右侧预览/大纲/源码范围/元数据；可折叠、宽度 300–480 | P0 只留 `filesPreviewWidth/filesPreviewCollapsed` 字段；不嵌运行时 | P1 Split/Inspector；960 自动收起 |
| CMP-39 | HistoryControls | P0（task-75） | 文件历史前进/后退按钮：disabled/active；Alt+Left/Right | 会话栈 ≤50；不持久化；新打开截断前进分支；不存滚动 | 往返正确；按钮/快捷键；ARIA |
| CMP-40 | SessionsList | P0（task-77） | 左侧 runtime run 列表：状态/commandId/标题/时间/badges；筛选 All/Active/Waiting/Needs decision/Done/Failed；空/加载/错误 | commandId 作为 P0 run；legacy 不进列表；listbox/option；不存消息；选中同步 `sessionsSelectedId` 与深链 | 五状态；筛选/键盘；空/错误；1280/960 |
| CMP-41 | SessionItem | P0（task-77） | 行：状态点+label、C-####、文本首行、时间、route/slow/truncated badge | 选中高亮/aria-selected；不伪造未读/头像；长文本截断 title 全文 | 状态/hover/focus/selected/active |
| CMP-42 | SessionFlow | P0（task-77） | 主流程事件：user/status/queue/route/slow/worker/answer/error/decision/truncated | 卡片按 result 字段派生；阶段卡标“完成后摘要”；无 streaming/中间消息；answer 纯文本转义；`aria-live` | 事件顺序/缺字段不渲染/truncated/dissent/decision |
| CMP-43 | SessionCard | P0（task-77） | 状态/阶段/错误/decision/截断卡片（标题、badge、meta、动作） | 复用 panel/feedback；不新增审批按钮；decision 只链接；阶段卡不伪装实时 | active/waiting/done/failed/truncated/dissent |
| CMP-44 | SessionComposer | P0（task-77） | textarea + 发送；Ctrl/Cmd+Enter；≤4000；空禁用；提交中防双发 | POST `/api/runtime/messages`；成功清空并选新 run；失败保留；队列状态；不乐观插入；无附件/富文本 | 空/成功/错误/queueing；焦点/ARIA |
| CMP-45 | SessionContext | P0（task-77） | 窄右栏：状态/队列/渠道/sessionId/耗时/attempt/route/slow/truncated/finishReason/resumed/decision/任务·文件快捷 | 只显示现有字段；缺字段 `—`；model 不伪造（API 未暴露）；可折叠；960 抽屉 | 折叠/宽度；缺失字段；无横滚 |
| CMP-46 | SessionsAdvanced | P0（task-77） | 旧 Command 低层：仅记录/派发/legacy 列表/队列原始；默认折叠 | 保留旧 testid/行为到迁移完成；不占 nav；不污染主 composer | 旧能力可用；默认折叠；测试/兼容 |
| CMP-47 | WorkspaceSwitcher | P0（task-80） | topbar 当前 workspace + 下拉最近列表（name/root basename/lastOpened/missing）；添加工作区入口；当前项勾选 | registry 由 app/task-81 提供；renderer 不存 registry；不暴露绝对路径给 agent；加载/空/错误；`aria-haspopup/listbox` | 当前/最近/空/错误/添加校验；键盘；切换中禁用 |
| CMP-48 | WorkspaceSwitchDialog | P0（task-80） | 切换确认/状态：目标、daemon 重启警告、活跃任务阻止、validating/stopping/starting/reconnecting/ready/failed | 不伪造即时切换；失败保留当前 workspace；`aria-live`；不显示目标假数据 | 空闲切换成功、活跃阻止、失败保留、重试 |

## 4. 数据驱动工厂（L3）

| ID | 工厂 | P | 输入 | 输出/规则 |
|---|---|---|---|---|
| DTF-01 | `statusTone(status)` / `statusBadge(status)` | P0 | 状态字符串 | 任务/命令：`pending→info`、`in_progress/queued/running→warn`、`completed→ok`、`failed→bad`、`cancelled/expired→neutral`；决策：`pending→warn`、`resolved→ok`（结果文案取 `resolution.action`）、`expired→bad`、`cancelled→neutral`；未知→neutral + 原文 |
| DTF-02 | `taskRow(task)` / `taskDetail(task)` | P0 | 任务 | 保持现有字段（id/title/status/owner/revision；详情含 acceptance/writeScopes/evidence/blockedBy） |
| DTF-03 | `commandRow(command)` / `queueBanner(queue)` | P0 | 命令/队列 | 保留 channel/route/slow-leader/truncated badge 与重试/派发行为（迁移期不改语义） |
| DTF-04 | `eventRow(event)` | P0 | 事件 | 时间格式沿 `formatTime`；kind badge |
| DTF-05 | `memberCard(member)` | P0 | 团队成员 | name/role/domain/status badge |
| DTF-06 | `decisionCard/decisionDetail/evidenceList/historyList` | P0 | **现有 `DecisionRecord`（`chorus/decision/v1`）** | 字段映射见 system §7.2：status pending/resolved/expired/cancelled；结果取 `resolution.action`；取消取 `cancellation`；不可逆取 `risk.reversible===false`；时间 epoch ms 用 `formatTime`；无 `history`/`decisionRef` 字段（历史列表=已终态记录集合） |
| DTF-07 | `workspaceCounts(snapshot)` | P0 | workspace 快照 + decisions list | 4 现有卡 + 「待决 N（阻塞 M）」卡；`pending` 取 `GET /api/decisions` 响应；`blocking` 前端过滤；P0 可并行请求 |
| DTF-08 | `fileKind(entry)` / `fileIcon(name, encoding?)` / `formatBytes(n)` | P0 | 文件条目/文件名/API encoding | `dir→folder/folder-open`；`.md/.markdown→Markdown`（file-markdown）；代码/配置扩展→file-code；其他 utf8→file；binary→file-binary；大小 B/KiB/MiB（1 位）；未知回退 file |
| DTF-09 | `normalizeTabs(record)` / `pushHistory(history, path)` / `fileModeFor(path)` | P0（task-75） | layout record / tab path / 文件类型 | tabs ≤10、去重、path 校验（相对/无 `..`）；active 回退；history 会话栈 ≤50、前进分支截断；Markdown→preview/source，非 MD→source；不存内容 |
| DTF-10 | `sessionStatus(command, result, queue, pendingDecisionsByCommand)` / `derivePhaseCards(result)` | P0（task-77） | commands/result/queue/decision 引用 | 五状态优先级（needs-decision>failed>active>waiting>done）；phase 卡只从 result 字段派生；无字段不渲染；不伪造 streaming/中间消息；不把 legacy 当 session |
| DTF-11 | `workspaceSwitchState(target, queue, sessionStatus)` / `resetWorkspaceScopedState(layout)` | P0（task-80） | registry/queue/session/layout | 校验→活跃阻止→confirm→validating/stopping/starting/reconnecting/ready/failed；失败保留当前；切换清 Files tabs/history、Sessions 选中；activeWorkspaceId 持久化；不伪造即时切换 |
| DTF-12 | ~~v0.4 regions/单类型替换~~ | ~~P0（task-123）~~ | — | **作废；由 DTF-13 MainState 取代** |
| DTF-13 | `reduceMain(state, action)` / selectors (`mainKind`,`activePage`,`targetSide`,`canFitDual`,`pageSceneKey`) | P0（task-128） | MainState Empty/Single/Dual；Page/PageTab；Transition；scene | `Empty/Single/Dual`；Page 单类型；有向触发；源不替换；cooling→saved→exiting→replaced；saved→restoring→active；scene 只存状态；P0 内存 |

## 5. 布局与屏幕

| ID | 名称 | P | 结构 | 验收 |
|---|---|---|---|---|
| LAY-01 | AppShell | P0 | sidebar + main(topbar+screen-host) + statusbar；CSS 变量宽度 | system §6.7；旧 5 屏全可用 |
| LAY-02 | WorkspaceLayout | P0 | count-grid (auto-fit, ≥180px) + 2 列 split + 单面板 | 5 卡不挤压；窄窗换行 |
| LAY-03 | ListDetailLayout | P0 | 左列表（min 320）/右详情（min 280）+ Resizer；工具栏 | Tasks 行为不变；Decisions 复用 |
| LAY-04 | GridCardsLayout | P0 | `repeat(auto-fill,minmax(220px,1fr))` | Team 成员卡不拉伸变形 |
| LAY-05 | FormListLayout | P0 | banner + form panel + list panel | Command 队列/轮询行为不变 |
| LAY-06 | TimelineLayout | P0 | 单面板事件流 | 只读；倒序；limit 显示 |
| SCR-01 | Workspace Overview | P0（task-80） | 快照/计数/事件/命令/待决策/团队/任务/队列摘要 + Files/Sessions 快捷；**不含文件树/模式条** | 切换后默认落此；三态；待决策卡；testid 兼容；Files 入口卡 |
| SCR-02 | Decisions | P0 | **由 task-59 的 Command 最小 Inbox 迁移为第 2 导航独立屏**（system §7.3）：列表/详情 + 筛选 + 操作 + 过期/取消只读 + 历史列表；数据只走现有 `/api/decisions` | system §7.8；保留旧 decisions 选择器/接口名或同轮更新测试；不新增存储/API |
| SCR-03 | Tasks | P0 | 筛选 + 列表/详情 | 现有测试与行为（只读、详情）不变 |
| SCR-04 | Team | P0 | 成员网格 + taskTeams | 空态文案保留 |
| SCR-05 | Sessions（原 Command） | P0 | 列表/主会话流/上下文；Composer；Advanced 收旧仅记录/派发/legacy | **7 nav 第 5 项**；`#/sessions` + `#/command` 兼容；仅 runtime 进列表；不建消息存储 |
| SCR-06 | Timeline | P0 | 事件流 | 只读 |
| LAY-07 | FilesWorkspaceLayout | P0 | Workspace Files 模式：模式条 + Explorer（200–420，默认 240，可折叠）+ resizer + Viewer（min 360）；`--files-explorer-width` | `frontend-files.md` §2；`chorus.layout.v1` 追加 `filesExplorerWidth/Collapsed`；窄窗自动折叠；1280/960 |
| LAY-08 | FilesWorkbenchLayout | P0（task-75 待拍板） | A-lite：全高 workbench + header/模式条 + Explorer + tabs + breadcrumb/history + editor（≥440）+ 可选 preview（300–480）；B/C 复用容器 | `frontend-files-layout-options.md` §2/§5；追加 `filesTabs/filesActiveTab/filesEditorMode/filesPreviewWidth/filesPreviewCollapsed`；移除 `min(72vh,720)`；6 nav 不变 |
| LAY-09 | SessionsLayout | P0（task-77） | list 240–320 + main（min 480）+ context 240–320（可折叠）；960 context 抽屉/列表折叠；全高、主列内部滚动 | `frontend-sessions.md` §2/§9；layout 追加 `sessionsListWidth/sessionsContextWidth/sessionsContextCollapsed/sessionsSelectedId`；7 nav/`#/command` 兼容；F12 |
| LAY-10 | AppShellLayout | P0（task-80） | 7 nav 侧栏 + topbar workspace switcher + screen-host + status bar；Files 全高；无 activity bar/dock；960 侧栏折叠 | `frontend-shell-vscode.md` §1/§2；6→7 nav；`#/files`/`#/workspace/files` 重定向；layout 追加 `activeWorkspaceId`；1280/960 |
| LAY-11 | ~~v0.4 MinimalShellRegions~~ | ~~P0（task-123）~~ | — | **作废；由 LAY-12 MainState 布局取代** |
| LAY-12 | MainStateLayout | P0（task-128） | activity bar 48 + Workspace/Architecture sidebar + **Empty/Single/Dual**；Dual 两 Page + activeSide；Page 单类型 + 同类型 tabs；无全局 tab；scene 只存状态/P0 不持久化 | `frontend-main-state.md` v0.6 §2–§7；可承载两页阈值；关闭/窄窗收敛；960 |
| SCR-07 | Files（顶级） | P0（task-80） | `#/files`：全高 Files 工作台；`#/workspace/files` 重定向；只读；替代旧 Workspace Files 子模式 | 7 nav 与 Workspace 同级；深链 `#/files?path=`；无 file input；task-75 UI 复用 |

## 6. 交互态矩阵（P0 必测）

| 控件 \ 状态 | default | hover | focus-visible | active/pressed | disabled | busy | selected | invalid |
|---|---|---|---|---|---|---|---|---|
| Button | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | 可选 | — |
| IconButton | ✓ | ✓ | ✓ | ✓ | ✓ | — | 可选 | — |
| TextInput/TextArea | ✓ | ✓ | ✓ | — | ✓ | — | — | ✓ |
| Select | ✓ | ✓ | ✓ | — | ✓ | — | — | — |
| Checkbox/Radio | ✓ | ✓ | ✓ | — | ✓ | — | ✓ | ✓ |
| Chip | ✓ | ✓ | ✓ | ✓ | ✓ | — | ✓ | — |
| ListRow | ✓ | ✓ | ✓ | ✓ | — | — | ✓ | — |
| DecisionCard | ✓ | ✓ | ✓ | 可选 | — | — | — | — |
| FileTreeRow | ✓ | ✓ | ✓ | — | — | ✓(loading) | ✓ | — |
| FileViewer | ✓ | — | 内容区可聚焦 | — | — | ✓ | — | — |
| FileTabs | ✓ | ✓ | ✓ | ✓ | — | — | ✓(active) | — |
| BreadcrumbNav | ✓ | ✓ | ✓ | — | — | — | ✓(current) | — |
| HistoryControls | ✓ | ✓ | ✓ | — | ✓ | — | — | — |
| ViewModeToggle | ✓ | ✓ | ✓ | ✓ | — | — | ✓ | — |
| SessionsList | ✓ | — | ✓ | ✓ | — | ✓ | ✓ | — |
| SessionComposer | ✓ | — | ✓ | ✓(send) | ✓ | ✓(submitting) | — | ✓(empty) |
| SessionContext | ✓ | — | ✓ | — | — | ✓ | — | — |
| WorkspaceSwitcher | ✓ | ✓ | ✓ | ✓ | ✓(switching) | ✓ | ✓(current) | — |
| WorkspaceSwitchDialog | ✓ | — | ✓ | — | ✓ | ✓(state) | — | ✓(failed) |
| Files Resizer | ✓ | ✓ | ✓ | ✓ | — | — | — | — |
| Resizer | ✓ | ✓ | ✓ | ✓ | — | — | — | — |

所有控件必须：键盘可达（Tab 顺序合理、Enter/Space 触发）、焦点可见（2px 琥珀环）、对比度符合 system §3.1、无颜色-only 语义。

## 7. DOM / testid 契约（稳定选择器）

**保留现有（不得改名）**：`brand-icon`、`shell-footer`、`screen-root`、`screen-title`、`connection-pill`、`shell-identity`、`shell-status`、`workspace-label`、`loading-state`、`error-state`、`empty-state`、`task-list`、`task-detail`、`command-note`、`command-input`、`command-actor`、`command-submit`、`runtime-submit`、`runtime-queue`、`command-list`、`dispatch-<id>`、`retry-<id>`、`workspace-warnings`；**Decisions（task-59 已落地，UI-6 迁移时保留接口名/选择器或同轮更新测试）**：`decisions-panel`、`decisions-empty`、`decisions-error`、`data-decisions-panel`、`data-decisions-retry`、`data-decision-id`、`data-decision-status`、`data-decision-action`、`data-option-id`、`data-decision-note`、`data-decision-message`、`data-decision-resolution`、`decision-card`、`decision-risk`、`decision-evidence`、`decision-history`、`api.getDecisions`、`api.resolveDecision`、`decisions-view.js`/`decisions-ui.js` 导出名（`renderDecisionsPanel`/`refreshDecisionsPanel`/`handleDecisionAction`）。

**新增（建议）**：`decisions-nav`、`decisions-badge`、`decision-list`、`decision-card-<id>`、`decision-detail`、`decision-actions`、`decision-approve`、`decision-reject`、`decision-choose`、`decision-request-changes`、`decision-confirm-dialog`、`decision-confirm-irreversible`、`decision-history-list`、`layout-resizer-sidebar`、`layout-resizer-split`、`layout-reset`、`nav-decisions`；**Files（task-68）**：`workspace-files`、`files-mode-switch`、`files-mode-overview`、`files-explorer`、`file-tree`、`file-tree-root`、`file-tree-empty`、`file-tree-loading`、`file-tree-error`、`file-tree-truncated`、`file-tree-item`（`data-path`）、`files-resizer`、`files-explorer-toggle`、`file-viewer`、`file-breadcrumb`、`file-meta`、`file-readonly`、`file-body`、`file-loading`、`file-error`、`file-binary`、`file-too-large`、`file-empty`、`file-refresh`、`file-copy-path`、`file-source-ranges`；**Files 布局重做（task-75）**：`file-tabs`、`file-tab`（`data-path`）、`file-tab-close`、`files-history-back`、`files-history-forward`、`file-breadcrumb`（升级为可点击 `CMP-36`）、`file-view-toggle`、`file-preview-pane`、`files-workbench`；**Sessions（task-77）**：`sessions-screen`、`nav-sessions`、`sessions-list`、`sessions-list-item`（`data-command-id`）、`sessions-empty`、`sessions-error`、`sessions-filter-*`、`session-main`、`session-title`、`session-user`、`session-status-card`、`session-phase-route`、`session-phase-slow`、`session-phase-worker`、`session-answer`、`session-error`、`session-truncated`、`session-decision-link`、`session-context`、`session-context-toggle`、`session-composer`、`session-input`、`session-send`、`session-queue`、`session-refresh`、`sessions-advanced`、`session-advanced-toggle`；**7 nav/Shell（task-80）**：`nav-files`、`workspace-switcher`、`workspace-switcher-current`、`workspace-switcher-list`、`workspace-item`（`data-workspace-id`）、`workspace-add`、`workspace-switch-confirm`、`workspace-switch-status`、`shell-status-bar`；旧 Command 保留在 Advanced：`command-note`、`command-input`、`command-actor`、`command-submit`、`runtime-submit`、`command-list`、`runtime-queue`、`dispatch-<id>`、`retry-<id>`；保留 `data-doc-ranges`/`data-src-start`/`data-src-end` 语义。

## 8. 迁移映射（旧 class → 新组件）

| 旧 class（`styles.css`） | 新组件/类 | 说明 |
|---|---|---|
| `.btn` / `.btn-primary` / `.btn-small` | `CMP?` → `PRI-01` `c-button` | 迁移期旧类保留别名 |
| `.chip` | `PRI-09` `c-chip` | 选中态 `.is-active` → `.is-selected` |
| `.panel` / `.panel-title` | `CMP-01` `c-panel` | 面板半径/内边距走 token |
| `.count-card` / `.count-*` | `CMP-04` `c-stat-tile` | 数字 tabular |
| `.badge-*` | `PRI-08` `c-badge` + `DTF-01` | tone 映射集中 |
| `.banner-*` | `CMP-09` `c-banner` | role 按语义 |
| `.state*` | `CMP-10` `c-state-block` | 统一空/错/加载 |
| `.field*` / `.form-row` | `PRI-03/04/05` + `c-field` | label 关联 |
| `.task-row` / `.event-row` / `.command-row` | `CMP-06` `c-list-row` + DTF-02/03/04 | 行内动作保留 |
| `.member-card` | `CMP-02` + DTF-05 | — |
| `.split` / `.split-tasks` | `CMP-24` `c-split` | 改为 LAY-03 |
| `.sidebar` / `.nav-item` / `.brand*` | `CMP-23` + `LAY-01` | 折叠/拖拽 |
| `.pill*` | `PRI-08`/`CMP-09` | 按语义拆分 |
| `.footer` | `CMP-22` `c-statusbar` | — |
| `.decision-card` / `.decision-*`（task-59 最小 Inbox） | `CMP-16`/`CMP-17`/`CMP-19` + DTF-06 | UI-6 迁移；保留 `data-decision-*` 行为钩子与测试断言到迁移完成 |
| `.command-*`（旧 Command 低层） | `CMP-46` `SessionsAdvanced` | task-77 将仅记录/派发/legacy 列表收进 Advanced；保留旧 testid/行为到迁移完成或同轮更新测试 |
| `.document-preview*`（file picker/粘贴/编译） | `CMP-29`–`CMP-33` + `LAY-07` + `SCR-07` | UI-12 迁移：删除 `input[type=file]`/`data-doc-file`/粘贴；保留 `compileDocument`/`sourceMap.blocks`/`data-doc-ranges`/`data-src-start/end` 语义 |
| `.c-files-split`（task-68 单 Viewer） | `LAY-08` + `CMP-31/35/36/37/39` | task-75 按用户拍板 A/B/C 重排；保留 Explorer/Viewer 能力与 7 nav；移除固定 72vh |
| Workspace 内 Files 模式条 / `.files-mode-*` | `CMP-47/48` + `LAY-10` + `SCR-07` | task-80：Files 升顶级 `#/files`，旧 `#/workspace/files` 重定向；删除 mode switch；nav 6→7；`workspace-label` 改为 switcher（UI-21 同轮更新测试） |

## 9. P0 实施顺序与验收（对应 system §8.1 UI-1..UI-34）

| 步骤 | 任务 | 内容/验收 |
|---|---|---|
| 1 | **UI-1** | FND-01/02 → 视觉不变 + 测试调整（品牌 hex 移到 tokens） |
| 2 | **UI-2** | PRI-01..12、CMP-01/03/04/05/06/08/09/10、DTF-01 → 组件测试通过 |
| 3 | **UI-3** | SCR-01/04/06 迁移 → testid/smoke/截图 |
| 4 | **UI-4** | SCR-03/05 迁移 → Command 行为测试；保留最小 Inbox 入口/行为 |
| — | ~~**UI-5**~~ | **已由 task-59 覆盖**：`.chorus/decisions.jsonl` + `/api/decisions` + 校验/store/client + Command 最小 Inbox；**无新工作** |
| 5 | **UI-6** | SCR-02 + CMP-12..20 + DTF-06 → 接入现有 API + system §7.8；不新增 decisions 存储/API |
| 6 | **UI-7** | LAY-01/03 + CMP-24/25 + FND-04 → system §6.7 |
| 7 | **UI-8** | 6 nav + badge（CMP-20/23、PRI-08）+ smoke/测试（含 decisions 断言迁移）/README |
| 8 | **UI-9** | 清理、别名移除、`check-ui`（P1） |
| 9 | **UI-10** | CMP-29/30 + LAY-07 + FND-05/DTF-08：Files 壳/懒加载树/键盘/空加载错误/截断 → `frontend-files.md` §8；依赖 task-69 API |
| 10 | **UI-11** | CMP-31/32/33 + DTF-08：Viewer（Markdown 编译+范围、文本/代码、binary/413/403/404/error） |
| 11 | **UI-12** | SCR-07 + CMP-34：`#/workspace/files`、模式条、移除 document-preview picker、layout 扩展、测试/smoke 迁移 |
| 12 | **UI-13** | LAY-08 + CMP-29：A-lite 全高 workbench/Explorer/editor；960/1280；移除 72vh；用户拍板后 |
| 13 | **UI-14** | CMP-35/36/39 + DTF-09：多 tabs/历史/可点击 breadcrumb/当前文件高亮 |
| 14 | **UI-15** | CMP-37/38 + DTF-09：Markdown Preview/Source、（P1）Split/Inspector、`filesEditorMode` 持久化 |
| 15 | **UI-16** | 树搜索/过滤/密度/显示忽略项（P1）；多根 P2 |
| 16 | **UI-17** | CMP-40/41/42/44 + LAY-09：Sessions 壳/列表/五状态/轮询/composer；Command→Sessions、`#/command` 兼容；不建消息存储 |
| 17 | **UI-18** | CMP-42/43 + DTF-10：主流程 user/status/route/slow/worker 事后摘要/answer/error/truncated/retry/decision 引用 |
| 18 | **UI-19** | CMP-46：Advanced 收旧仅记录/派发/legacy；旧 testid/行为/测试同轮迁移 |
| 19 | **UI-20** | CMP-45/LAY-09：context/宽度/折叠/960/F12/键盘/ARIA/轮询停止 |
| 20 | **UI-21** | LAY-10 + SCR-01/07：7 nav、Files 顶级、Workspace Overview、路由重定向、7 nav smoke/README/测试迁移 |
| 21 | **UI-22** | Files 全高 + Overview + status bar；复用 task-75；bottom panel P1；F12/批注板/主题不回归 |
| 22 | **UI-23** | CMP-47/48 + DTF-11：workspace switcher/最近/添加/确认/活跃阻止/daemon 重启/失败保留；依赖 task-81 |
| 23 | **UI-24** | 960/1280、switcher 键盘/ARIA、activeWorkspaceId、切换状态、测试/验收 |
| 24 | **UI-35..39** | ~~v0.4 region/替换~~ **已被 task-127/UI-40..44 取代** |
| 25 | **UI-40** | DTF-13 + LAY-12：MainState Empty/Single/Dual；Page/PageTab/Transition；无 activeRegion 顶层 |
| 26 | **UI-41** | Trigger Engine：架构→Agent、Agent→文件、activity/sidebar→page；source 不替换；Single 同类型 tab/异类型 Dual/no-op；Activity 不触发页面 |
| 27 | **UI-42** | Page active→cooling→saved→exiting→replaced；saved→restoring→active；scene 只存状态标识；恢复先拉数据/loading；archive LRU/预算；P0 内存 |
| 28 | **UI-43** | UI 迁移：Activity 只切 sidebar；sidebar 条目走 trigger；tabs/content/file tree 从 Page 读；删 activeRegion 替换；关闭/窄窗/Dual 收敛 |
| 29 | **UI-44** | 退场/验收：v0.4 旧触发/activeRegion/merge 删除；旧 hash/testid/README/smoke；根因回归；scene purity/内存上限；全量测试 |
| 30 | **UI-45** | MainState v0.6 **可点击 HTML 原型**（`artifacts/design/main-state-v06/index.html`）：Empty/Single/Dual、三 Page、源保护、冷却/替换、窄窗、scene restore；**Intent Confirm MVP 效果**（左栏 IC+badge、右侧抽屉、顶栏确认/评论、确认后 badge 消失、完全拒绝事件回 draft）；作为未来 Design Lab 参照 |
| 31 | **UI-46** | **Intent Confirm MVP（规划）**：最左 Activity 栏入口；用户仅确认/评论；仅用户本人确认；append-only+版本/hash；整版原子确认；评论可完全拒绝并由用户事件回 draft；事件溯源事实源；评论 resolved/retracted 审计可见性治理；无逐项勾选 |
| 32 | **UI-47..51（v0.7）** | Surface/Contract 全主区；Agent 单实体+detail tabs；type+identity 导航；文件树 workspace context；v0.7 验收/退场（详见 MainState v0.7 §10.3.7） |
| 33 | **UI-52..55（v0.8）** | singleton PageType；Dual 双类型；唯一 FilePage 多 tabs；Agent in-place 替换；交错回归/验收（详见 MainState v0.8 §10.4.7） |
| 34 | **UI-56（Activity 占位）** | 数据/模型 Activity 图标 + 左栏空态；只切侧栏、不触发主区；不伪造数据/token；详见 MainState v0.8 §10.4.6 |
| 35 | **UI-57..60（v0.9）** | Activity/Sidebar ownership；IC 契约列表/空态；Contract 同步/返回恢复；移除 `main-sidebar-toggle`；真实 app 回放/README 差异（详见 MainState v0.9 §10.5.7） |
| 36 | **UI-61..62（v0.10 / UI chrome v1.0）** | Activity bar 左栏展缩按钮（位置/icon/aria/tooltip/折叠后切换/窄窗/Contract）；原生 `title=` 清零 + PRI-14 统一 + hover 允许/禁止清单（详见 MainState §10.6.5、`frontend-tooltip-hover-v1.md`） |

> **交接顺序**：UI-1 → UI-2 → UI-3/UI-4 → UI-6 → UI-7/UI-8 → UI-9；Files 线：task-69 API → UI-10 → UI-11 → UI-12（可并行于 Decisions 线，依赖 UI-7）；**task-75：用户拍板 A/B/C → UI-13 → UI-14 → UI-15 →（P1）UI-16**；**task-77 Sessions：UI-17 → UI-18 → UI-19 → UI-20**（依赖 UI-4/UI-7，可与 Files 并行）；**task-80 Shell：UI-21 → UI-22 → UI-23（等 task-81）→ UI-24**；**task-128 MainState v0.6：UI-40 → UI-41 → UI-42 → UI-43 → UI-44**（UI-21..24、UI-30..34、UI-35..39 状态机语义冻结）；**task-135：UI-45 设计原型（非生产）**；**task-136：UI-45 加 Intent Contract/Confirm 演示，UI-46 Intent Confirm UI 规划**；**task-139：Intent Confirm MVP（确认/评论、仅用户确认、append-only+版本/hash、最左栏入口）**；**task-141：完全拒绝用户事件回 draft、事件溯源事实源、评论 resolved/retracted 治理、左栏 badge/右侧抽屉效果**；**task-144：MainState v0.7（Contract 全主区、单 Agent 详情 tabs、文件树 workspace 跟随）**；**task-145：A1–A7 全部确认，Intent Contract v1.0 confirmed（原话“可以”，hash 见契约 §12），可派 UI-47**；**task-147：MainState v0.8 singleton/Dual 双类型/唯一 FilePage tabs/Agent in-place（Intent Contract v1.1 confirmed：主区双页、Agent 类型最多一个）**；**task-149：Activity 数据/模型图标占位，只切侧栏不触发主区**；**task-152：v0.9 Activity/Sidebar ownership、IC 契约列表/空态、Contract 同步/返回恢复、移除 pane `main-sidebar-toggle`、原型行为一致性机制**；**task-159：v0.10 Activity bar 左栏展缩按钮 + UI chrome v1.0 / PRI-14 tooltip / 原生 title 清零 / hover 允许禁止清单**；UI-1..4、UI-6..9 由 dev 串行承接（Lead 已排期，等 task-62 Markdown 完成后启动）；UI-5 已完成。visual（task-61）与 UI-1/2 并行；Files 图标 P0-E 见 handoff §3.6；tabs/history 图标如需另开 P0-F 增量。

## 10. Chorus 后续能力登记（规划，非已实现）

| 能力 | 状态 | 说明 | 入口 |
|---|---|---|---|
| **Intent Contract 门禁** | **规划** | 实现前必须有用户确认的 Intent Contract（版本+hash）；未确认不派 dev/不实现；变更 diff 重确认；owner：UI/状态 design-lead、架构/需求 task-specific owner（1–2 契约）、slow-leader 仅顾问/评审 | [`intent-alignment.md`](intent-alignment.md) |
| **复杂设计强制 HTML prototype** | **已拍板规则（当前手工）** | 多状态/空间/分屏/响应式/时序必须可点击 HTML；简单单状态可 Markdown；未机器强制 | 同上 §5/§6 |
| **Chorus Intent Confirm UI（MVP）** | **规划（UI-46）** | 最左 Activity 栏入口 + badge；用户仅确认/评论；仅用户本人确认、Agent 只 draft/评论；append-only+版本/hash；整版原子确认；评论可完全拒绝（用户事件回 draft，不经 Agent/Lead）；事件溯源事实源；评论 resolved/retracted 审计可见性治理；当前 DSH 用会话确认，原型仅 FAKE 占位 | 同上 §6.4–§6.6；UI-45 原型入口 |
| **Design Lab** | **规划** | 原型库、版本/评审/回放、与任务板/注释板/Intent Contract 联动；Chorus 后续能力 | 同上 §9 |
| **原型→状态机一致性检查** | **规划** | 当前人工评审；未来机器/半自动核对 | — |
| **MainState v0.9 原型** | **设计资产（非产品）** | UI-57..60 参照；Activity/Sidebar ownership、IC 契约列表/空态、Contract 同步/返回、无 pane toggle；README 列 app 差异；FAKE DATA、自包含 | [`../../../artifacts/design/main-state-v09/index.html`](../../../artifacts/design/main-state-v09/index.html) |

- **已实现 vs 规划**：当前已实现的是既有 shell/状态机实现（UI-35..39/v0.4，已定稿由 UI-40..44 重写）与静态设计文档；**Intent Contract 门禁、Chorus Intent Confirm UI（UI-46）、Design Lab、HTML prototype 自动化均为规划**，不得写成“已具备”。

**Definition of Done（每个 UI 任务）**：代码 ≤300 行/文件；无新依赖；`pnpm typecheck`/`pnpm test` 绿；受影响屏幕截图（1280×800、960×640）；design-lead 目视；无 DSH/外部 URL；testid 不回归。
