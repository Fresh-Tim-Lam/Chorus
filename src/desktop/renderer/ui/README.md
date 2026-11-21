# ui —— 设计 token 与控件工厂

## 职责

- 提供前端 P0 的 token/base 层与纯函数控件工厂（HTML 字符串），供现有屏幕逐步迁移；
- 设计规范来源：`docs/design/brand/frontend-system.md` §3–7、`frontend-inventory.md` UI-1..15、`frontend-files.md`、`frontend-files-layout-options.md`（A-lite）；
- 保留旧 class/testid 别名，迁移期零视觉破坏；P0-B/C/D 增加**独立 Decisions 屏**、图标 manifest、localStorage 布局、6 nav、**Files A-lite Explorer/tabs/breadcrumb/history/Preview-Source**。

## 边界

- 不引入框架/构建器/新依赖；不做完整 IDE/面板停靠；不做 Decisions 的 v0.3 最终视觉（结构先落地）；Files 不做编辑/搜索/文件监听；
- 工厂只做「props → HTML」，不 fetch、不持有状态、不操作 DOM（layout-ui/files-tree/files-viewer 是明确的 DOM/网络例外）；
- token 外的品牌 hex 禁止出现在其他文件；允许迁移期旧别名存在；

## 依赖

- `html.js` 是唯一转义/属性工具；L1 `primitives.js` 依赖 html、`icons.js`；L2 `feedback.js`/`panels.js` 依赖 L1；
- `status.js` 是 DTF-01 状态映射唯一入口；`layout.js` 是纯布局状态/恢复，`layout-ui.js` 只做 DOM 绑定；
- Files：`files-navigation.js`/`files-model.js` 纯函数，`files-tree.js`/`files-viewer.js` 只读 DOM+API；根层 `files-workbench.js` 编排 tabs/breadcrumb/history/editor；`files.css` 为 Files 布局；shell 侧栏文件树传 `hideRoot: true`，加载/键盘/ARIA 仍以 root path='' 为内部锚；
- Sessions：`sessions.css` 为全高 list/main/context/composer 布局；根层 `sessions-model.js`/`sessions-view.js`/`sessions-ui.js` 拆纯数据/纯 HTML/交互+轮询；`layout.js`/`layout-ui.js` 扩展 sessions 宽度/折叠/selected 与 resizer；
- Dev annotator：`dev-annotator-model.js` 纯函数（selector/outbox/cache），[`dev-annotator/`](dev-annotator/README.md) 轨迹子模块（隐私安全点击/状态快照、trace 缓存/outbox、录制/列表/步骤批注、样式），`dev-annotator-style.js`/`dev-annotator-template.js`/`dev-annotator-drag.js` 为 shadow DOM 表现；根层 `dev-annotator.js` 只在 dev flag 下注入；
- CSS：`tokens.css` → `base.css`，`controls.css`/`panels.css`/`layout.css`/`decisions.css`/`files.css`/`sessions.css` 在旧 `styles.css` 后加载。

## 设计取舍

- 工厂输出同时保留 `c-*` 与旧 class，确保 S1/S2/S3 选择器与现有样式兼容；
- 主按钮使用 `--color-on-action` 深松墨文字（对比度 4.57:1）；
- 图标使用 visual-designer `manifest/icons.json` 生成的 `icons.js`（44 项=旧 36 + P0-E 8；内联 SVG、currentColor、16px optical；缺图标回退占位）；插画用 `/assets/ui/*.svg`；Files 树已接 folder/folder-open/file-*/chevron；
- 布局 key `chorus.layout.v1`（侧栏宽/折叠/分栏 + `filesExplorerWidth/filesExplorerCollapsed` + `filesTabs/filesActiveTab/filesEditorMode` + P1 preview 字段 + `sessionsListWidth/sessionsContextWidth/sessionsContextCollapsed/sessionsSelectedId`），键盘可达、损坏值回退；折叠只做 opacity/translate，不做 width/height 动画；
- Sessions 只读映射现有 commands/queue/pending decisions：五状态 runtime run、完成后阶段摘要、decision 只读链接、composer 入队；不建消息存储、不伪造 streaming；960/1200 窄窗 list/context 覆盖折叠；
- Files A-lite 只读：全高 workbench、tabs≤10 只存 path、可点击 breadcrumb、Alt←/→ 会话 history（不持久化）、Markdown Preview/Source；不执行 HTML/外链；Markdown 256 KiB、API 512 KiB；源码范围保留；
- Dev annotator：shadow DOM 隔离、dev flag 注入、自动 POST/PATCH `.chorus/dev-annotations.jsonl`、失败 localStorage outbox 重试；无导出按钮；不改变 6 nav/F12/Files 布局；
- 所有动态文本 `escapeHtml`，属性经 `attrs()` 校验；body/content 只接受可信工厂 HTML 或 `src/document` 编译 HTML。

## 约束

- 新文件 ≤300 行（L12）；工厂纯函数必须有单测；
- 保留 testid：`loading-state`/`error-state`/`empty-state`/`task-list`/`task-detail` 等；
- 新控件/变体先更新 `frontend-inventory.md` 并经 design-lead 评审。

## 子文件夹

- [scroll/README.md](scroll/README.md)：横向-only wheel 映射工具（UI-66）；token/全局滚动条规则仍在 	okens.css/ase.css。

- [	ooltip/README.md](tooltip/README.md)：共享自定义 tooltip（data-tooltip，无原生 title）。
