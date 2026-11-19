# Files 布局重做方案（task-75）：Explorer + 文本区域导航

> **用途**：用户明确对当前 Files 的「左侧 Explorer + 右侧单 Viewer」布局与导航不满意。本文给 **2–3 个可拍板布局方案**（A VS Code 式 / B 文档工作台式 / C 最小改动基线）、文件树与文本区域导航规范、`chorus.layout.v1` 扩展、UI-13.. 拆分与验收、P0/P1 边界；**先设计，不实现**，用户拍板后再派 dev。
> **目标读者**：用户（拍板）、Lead（排期/决策）、dev-implementer（实现）、visual-designer（如需补图标）、design-lead（复审）。
> **关联文档**：[`frontend-files.md`](frontend-files.md)（当前 Files v0.1 基线）、[`frontend-system.md`](frontend-system.md)（§2 IA/§6 布局/§8 任务）、[`frontend-inventory.md`](frontend-inventory.md)（UI-10..12 与新增 UI-13..）、[`frontend-visual-handoff.md`](frontend-visual-handoff.md)（P0-E 图标）、[`../../../src/desktop/renderer/files-screen.js`](../../../src/desktop/renderer/files-screen.js)（当前实现）、[`../../../src/desktop/renderer/ui/files.css`](../../../src/desktop/renderer/ui/files.css)、[`../../../src/desktop/renderer/ui/layout.js`](../../../src/desktop/renderer/ui/layout.js)、[`../../../AGENTS.md`](../../../AGENTS.md)（L6/L12）。
> **状态**：**布局选项草案（2026-11-19，task-75）**；只写 `docs/design/brand/`，不改 src/资产、不 commit；**待用户拍板**。

## 0. 一页结论与推荐

**推荐 P0：A-lite（VS Code 式，去掉新增活动栏）**——保留全局 6 nav 作为「活动栏」；Files 内是 **Explorer（固定/可折叠）+ 顶部多 tabs + breadcrumb + 只读文本区域**；右侧预览/Inspector 留 P1（布局先留字段），Markdown P0 提供 Preview/Source 切换，Split 由用户拍板。**文本区域 P0 先只读**（不做编辑/保存），但 tabs/breadcrumb/历史/模式位为未来 editor 留好位置。

- **为什么不是现状**：当前实现是「Explorer + 单 Viewer」，没有 tabs、文件历史（前进后退）、可点击 breadcrumb、预览/源码切换；`c-files-split` 被固定为 `min(72vh,720px)`，不像 IDE 那样占满内容区；模式条+Explorer 标题+Viewer 标题等 chrome 把文本区挤小；用户对导航/布局的不满正是这些结构问题，不是图标/配色问题。
- **A-lite 最小闭环**：tabs（打开/关闭/切换/溢出）+ 前进后退 + breadcrumb 可定位 + Markdown Preview/Source + Explorer 当前文件高亮；**不新增第 7 nav**，路由仍是 `#/workspace/files`。
- **B 作为备选**：如果用户更重视阅读宽度/文档工作台（而不是常驻 Explorer），选 B（可折叠抽屉树 + 全宽文档 + 右侧 inspector）；树不再常驻。
- **C 作为保守基线**：只加 tabs/最近文件/breadcrumb/前进后退，保持单 Viewer；风险最低，但最不像 IDE，可能仍不满意。
- **P0 文本区域默认只读**：编辑/保存是未来能力；布局与 tabs 状态为 editor 留位，P0 不显示保存按钮/不产生未保存状态。

## 1. 当前实现的问题（重做依据）

当前 `files-screen.js` / `ui/files.css` 的结构：

```text
Workspace · Files
[Overview | Files] [Explorer toggle]  只读文件查看 · IDE Explorer
┌ Explorer 240 ┐┌ 单 Viewer：breadcrumb / meta / 只读 / [刷新][复制路径][源码范围] ┐
│ tree         ││ 单文件内容（Markdown/文本/状态）                              │
│              ││ 源码范围（可选）                                                │
└──────────────┘└──────────────────────────────────────────────────────────────┘
高度固定 min(72vh, 720px)
```

用户不满意的可归因结构问题：

1. **没有 tabs**：打开第二个文件就替换当前文件，无法并排比较/快速回切；IDE 的文件导航核心缺失。
2. **没有文件历史/前进后退**：点击 tree 往返后无法回到上一文件；breadcrumb 只是静态文本，不能定位。
3. **单 Viewer 没有预览/源码模式**：Markdown 只能看渲染结果，不能切源码；也没有分栏预览的入口。
4. **Explorer 与文本区域关系弱**：Explorer 是固定栏，但当前文件在树中高亮/滚动不保证；折叠按钮在模式条，不在 Explorer 自身；当前文件与 tabs 未联动。
5. **布局不满高**：`height: min(72vh, 720px)` + 模式条 + 双层 header 导致文本区矮、下方留白；窄窗 760px 以下直接隐藏 Explorer，没有抽屉/切换方案。
6. **模式切换与导航混在一行**：Overview/Files、Explorer 折叠、提示文案挤在同一模式条，没有信息层级。

## 2. 三个布局方案

### 2.1 方案 A — VS Code 式（P0 推荐，A-lite）

```text
┌──────────────┬──────────────────────────────────────────────────────────────┐
│ 全局 6 nav    │ Files 头：Workspace / Files   [Overview|Files]  [⌕? P1] [⋯] │
│ (活动栏角色)  ├────────────┬─────────────────────────────────────────────────┤
│ Workspace    │ EXPLORER   │ tabs: [file.ts ×] [README.md ×] [props.json ×]   │
│ Decisions    │ 260px      ├─────────────────────────────────────────────────┤
│ Tasks        │ ▾ src      │ breadcrumb: workspace / src / file.ts  [←][→]   │
│ Team         │   file.ts  ├─────────────────────────────────────────────────┤
│ Command      │   ui/      │ toolbar: [Preview|Source] (Markdown) [刷新]      │
│ Timeline     │ ▸ docs     │                                                 │
│              │            │  只读文本/预览区域（占满剩余高度，无 72vh 限制） │
│              │ [折叠]     │                                                 │
└──────────────┴────────────┴─────────────────────────────────────────────────┘
```

- **活动栏**：P0 **不新增**独立 activity bar；全局 6 nav 承担活动栏职责（避免第 3 条竖栏/7th nav）。P1 若要 explorer/search/source 图标轨，可在 Files 内加 44px rail，不改变 6 nav。
- **Explorer**：固定左栏，200–320（默认 260），可折叠到 0；宽度/折叠持久化；当前文件行高亮 + 自动滚动到可见；折叠后保留「Explorer」切换和当前文件名。
- **tabs**：顶部单行多 tabs，最多 10 个（P0），关闭按钮在 tab 内；溢出横向滚动；active tab 下划线；未来 dirty 点/保存入口在 tab 上预留。
- **breadcrumb**：tabs 下方（或 tabs 同区第二行），workspace/目录/文件；点击目录在 Explorer 中定位，点击文件打开；前进/后退按钮在 breadcrumb 右侧。
- **文本区域**：占满剩余高度（`flex:1`），不用固定 72vh；Markdown P0 `Preview`/`Source` 切换；文本/代码只读等宽；右侧预览/Inspector P1（布局先留 `filesPreviewWidth`）。
- **优点**：最接近用户说的“像 IDE”；文件切换/往返/定位完整；6 nav 不变；未来 editor 只需替换只读源码 pane。
- **缺点**：chrome 比现状多（tabs+breadcrumb+toolbar）；960px 下三列偏挤，需要 Explorer 自动折叠/预览折叠；实现量中等（UI-13/14/15）。

### 2.2 方案 B — 文档工作台式

```text
┌──────────────┬──────────────────────────────────────────────┬───────────────┐
│ 全局 6 nav    │ tabs: [README.md ×] [notes.md ×]             │ Inspector/P1  │
│              ├──────────────────────────────────────────────┤ 大纲/元数据   │
│              │ breadcrumb: workspace / docs / README.md      │ 300px（可折叠）│
│ [☰ 文件树]    ├──────────────────────────────────────────────┤               │
│  抽屉 240px   │ Markdown 预览 / 源码（全宽，阅读优先）          │               │
│  （可收）     │                                              │               │
└──────────────┴──────────────────────────────────────────────┴───────────────┘
```

- 树是可折叠**抽屉**（默认收起，点击 ☰ 以 240px 覆盖/推入）；tabs 仍保留；文本区全宽，右侧 Inspector 展示大纲/源码范围/元数据（P1）。
- **优点**：阅读/文档预览宽度最大；树不常驻，符合 Chorus「文档工作台」而非完整 IDE；Markdown 体验最好；右侧 inspector 给源码范围/大纲位置。
- **缺点**：文件浏览没有 A 直接；抽屉遮挡/推入需要焦点管理；用户想要“IDE 式”可能觉得树不够常驻；实现与 A 相当但交互不同。
- **适用**：用户更常读 Markdown/长文档，文件树只作辅助；愿意接受树默认收起。

### 2.3 方案 C — 最小改动基线

```text
┌──────────────┬──────────────────────────────────────────────────────────────┐
│ 全局 6 nav    │ Files 头 [Overview|Files]  [复制路径][刷新]                  │
│              ├────────────┬─────────────────────────────────────────────────┤
│              │ EXPLORER   │ tabs: [file.ts ×] [README.md ×]                 │
│              │ 240px      ├─────────────────────────────────────────────────┤
│              │ tree       │ breadcrumb / [←][→]                             │
│              │            │ 单 Viewer（Markdown Preview/Source 切换）        │
└──────────────┴────────────┴─────────────────────────────────────────────────┘
```

- 保留当前 Explorer+单 Viewer，只补 tabs、最近文件、breadcrumb 前进后退、当前文件高亮、Markdown Preview/Source；**不做**右侧预览/Inspector、不做分栏、不做抽屉。
- **优点**：改动最小、风险最低；先解决“单文件替换/无法回退/无法切源码”的核心痛点。
- **缺点**：仍不是真正的 IDE 布局；没有并排比较/分栏；用户对“布局不对”的预期可能仍不满足；后续还要再迁移到 A/B。
- **适用**：先快速交付、避免大面积返工；作为 A 的分阶段第一步。

### 2.4 方案对比

| 维度 | A（VS Code 式） | B（文档工作台） | C（最小改动） |
|---|---|---|---|
| Explorer 常驻 | ✅ 固定（可折叠） | ⚠️ 抽屉默认收起 | ✅ 固定 |
| 多 tabs | ✅ P0 | ✅ P0 | ✅ P0（可退单文件） |
| 前进/后退 + breadcrumb | ✅ P0 | ✅ P0 | ✅ P0 |
| Markdown Preview/Source | ✅ P0 | ✅ P0 | ✅ P0 |
| 分栏/右侧预览 | P1（布局留位） | ✅ 右侧 Inspector P1 | ❌ |
| 阅读宽度 | 中 | 最大 | 中 |
| 960px 可用 | 需 Explorer/预览自动折叠 | 较好 | 较好 |
| 实现量 | 中 | 中 | 小 |
| 未来 editor | 最自然 | 自然（全宽） | 需再迁移 |
| 6 nav 不变 | ✅ | ✅ | ✅ |
| **推荐** | **P0 推荐（A-lite）** | 备选（阅读优先） | 保守基线 |

## 3. 文件树导航（三方案共性 + 差异）

### 3.1 结构、密度、缩进

- 根：workspace 名（`/api/workspace` name；不显示主机绝对路径）；根默认展开，P0 不折叠。
- 行高：默认 **28px**；P1 提供 **24px 紧凑密度**（同一 token，用户可选/记忆）；`font-size` 12–13px；图标 16。
- 缩进：每层 **14px**（与现状一致），P0 不加竖导线；P1 可选 `└`/引导线（避免视觉噪音）。
- 文件图标：沿用 P0-E `folder/folder-open/file/file-markdown/file-code/file-binary`；chevron `chevron-right/down`（16px）；chevron **不单独 tab stop**，只作展开/折叠指示。
- 当前文件：选中行 `is-selected` + 琥珀左条；active tab 切换/打开时**滚动到可见**；Explorer 收起时在头部显示当前文件名 + 切换按钮。
- 目录点击：整行点击 = 选中 + 展开/折叠（IDE 习惯）；文件点击 = 打开到新 tab（若已打开则激活）；双击不另设行为。
- 空/加载/错误/截断：沿用 Files v0.1 状态；新增 **当前文件不在树中**（被 API 过滤/删除）时在 header 提示，不静默消失。

### 3.2 固定/折叠、搜索/过滤、多根

| 能力 | A | B | C | P0/P1 |
|---|---|---|---|---|
| Explorer 固定 | ✅ 固定左栏 | ❌ 抽屉 | ✅ 固定 | A/C P0；B P0 抽屉 |
| Explorer 折叠 | ✅ 宽度/折叠持久化 | ✅ 抽屉开合（记忆） | ✅ 宽度/折叠 | P0 |
| 树搜索/过滤 | P1 | P1 | P1 | 不阻塞 P0；服务端无 search API，不做“只过滤已加载节点”的假搜索 |
| 显示忽略项开关 | P1 | P1 | P1 | P0 隐藏 `.git/node_modules/dist/build/.pnpm-store/.chorus/logs/artifacts` |
| 多根 | P2（API 单根） | P2 | P2 | P0 单根；多根需 API/daemon 扩展，不在本轮 |
| 密度切换 | P1 | P1 | P1 | 默认 28；紧凑 24 作为 P1 |
| 当前文件高亮/定位 | P0 | P0 | P0 | 必须 |

### 3.3 键盘模型（P0）

- 树：保留现有 roving tabindex/↑↓←→/Home/End/Enter/Space；`→` 展开或到首子；`←` 折叠或到父；收起时切到 Explorer 头部。
- tabs：`Alt+1..9` 切换第 N 个 tab（P0 可只做点击/中键关闭；键盘 P1 完整）；`Ctrl+PageUp/PageDown` 为 P1（避免 Electron 快捷键冲突）；**不绑定 `Ctrl+W`/`F12`**（关闭窗口/DevTools 由壳层保留）；tab 内 `Home/End`/左右移动 P0 可用。
- 历史：`Alt+Left/Right` 前进/后退（P0）；焦点在文本区时同样生效，输入框（未来 editor）聚焦时让位。
- 快捷键约束：F12 固定给 devtools；`Ctrl+Shift+E` 聚焦 Explorer（P1 可选）；不覆盖浏览器/系统保留键；所有快捷键在 `prefers-reduced-motion`/窄窗下不改变布局。

## 4. 文本区域导航

### 4.1 单文件 vs 多 tabs（推荐 P0 多 tabs）

- **P0 多 tabs**：最多 **10 个**（可配置 P1）；打开文件加入 tabs；已打开则激活；关闭按钮、中键关闭、溢出横向滚动；active 下划线；不显示“未保存”内容（P0 只读）。
- **单文件**仅作为 C 的降级/用户选择；A/B 默认多 tabs。
- tabs 状态写入 `chorus.layout.v1`（见 §5），只存 path/顺序/active，不存内容；启动时按 path 恢复，失效 path 丢弃并显示一次非阻塞提示。
- 关闭 dirty tab（未来 editor）→ P1 确认对话框；P0 无 dirty。

### 4.2 文件历史（前进/后退）与 breadcrumb

- P0 会话内 history stack（最多 50）：打开文件 push；前进/后退移动指针；新打开截断前进分支；不持久化（会话态；与 tabs 区分）。
- 工具栏按钮 `←`/`→`（disabled 状态） + `Alt+Left/Right`；history 只记录文件 path，不记录滚动位置（P1）。
- Breadcrumb：`workspace / dir / subdir / file`；P0 **目录段可点击**在 Explorer 中定位/展开，文件段是当前文件；不把 breadcrumb 做成路径输入框；长路径中间省略，title 全路径；复制路径保留。
- 当前实现只有静态 `<span>workspace</span>`，必须替换为可交互 breadcrumb（P0）。

### 4.3 Markdown：Preview / Source / Split

- P0：Markdown 文件默认 **Preview**（现有 `src/document` 安全编译），toolbar 切换 **Source**（只读等宽源码）；文本/代码默认 Source，无 Preview 按钮。
- **Split（左右源码+预览）**：P0 还是 P1 由用户拍板；推荐 **P1**（先 Preview/Source 切换，降低 P0 复杂度），但布局/`layout.v1` 预留右侧 pane 宽度，后续加 Split 不返工。
- 若用户选 Split P0：A/B 的右侧 pane 显示预览，左侧只读源码；960px 下自动折叠右侧或切单栏，不能挤到 <360px。
- 未来 editor：Source pane 从只读 `<pre>` 替换为编辑器（不引入新框架/依赖的约束仍在）；tabs 的 dirty 点/保存按钮/`Ctrl+S` 位预留；P0 不显示保存/不产生未保存。
- 源码范围：保留现有 `data-doc-ranges`/块定位；P0 从 Viewer 底部列表移到 **Inspector/工具菜单**（A 可放右侧 P1，B 放右侧 inspector；P0 可折叠在文本区底部），不丢失 `sourceMap.blocks` 能力。

### 4.4 只读 viewer 与未来 editor 的关系

| 能力 | P0 只读（推荐） | P1/P2 editor |
|---|---|---|
| 打开/切换文件 | ✅ tabs | ✅ |
| 文本选择/复制 | ✅ | ✅ |
| 编辑/保存 | ❌（不显示编辑/保存） | P2（或 P1 只读→编辑渐进） |
| dirty 状态/关闭确认 | ❌ | P1/P2 |
| Undo/Redo | ❌（浏览器只读） | P2 |
| Split preview | P1 | ✅ |
| 快捷键 Ctrl+S | 不绑定（保留给未来） | 保存 |

- 布局上为 editor 留：tabs 的关闭按钮/未来 dirty 点位置、Source pane 的只读容器、保存按钮槽（P0 隐藏）、`Ctrl+S` 未占用；这不等于 P0 要实现编辑。

## 5. 布局与 `chorus.layout.v1`

### 5.1 推荐字段（additive，不换 key）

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
  "filesPreviewCollapsed": true
}
```

- 沿用扁平字段（与当前 `ui/layout.js` 一致，不 bump key、不迁移旧数据）；新增：
  - `filesTabs`：最多 10 个 workspace-relative path；仅 path 字符串，不存内容/滚动；校验字符串、拒绝绝对路径/`..`；无效项启动时丢弃。
  - `filesActiveTab`：path 或 `null`；不在 tabs 中则回退第一项。
  - `filesEditorMode`：`preview`/`source`/`split`；P0 只实现 preview/source，split 字段为 P1 预留/非法值回退 preview。
  - `filesPreviewWidth`：300–480，默认 360；`filesPreviewCollapsed` 默认 true（P0 不显示预览时仍保留字段）。
  - `filesExplorerWidth`/`filesExplorerCollapsed` 沿用；默认 260（可保持 240）。
- clamp/校验：Explorer 200–420；Preview 300–480；editor 最小 440；窄窗 auto-collapse Explorer/Preview；不写非法值；旧数据/未知字段忽略，新字段缺失用默认。
- tabs 状态持久化在 localStorage（P0）；P1 `.chorus/desktop/layout.json` 随布局一起存；**不持久化 history/scroll**（会话态）；P0 无 dirty 状态可存。
- 6 nav 不变；`#/workspace/files` 保留；模式条移到 Files header（不再作为独立一行挤 Chrome 高度）。

### 5.2 布局 DOM/尺寸（A-lite）

```text
.c-files-workbench
├─ .c-files-header（模式条/当前文件/操作）
├─ .c-files-tabs（tablist）
├─ .c-files-breadcrumb-row（breadcrumb + ←/→）
└─ .c-files-main
   ├─ .c-files-explorer（200–320，可折叠）
   ├─ .c-resizer[data-resizer="files"]
   └─ .c-files-editor（flex:1，min 440）
      ├─ .c-files-toolbar（Preview/Source + 刷新/复制）
      └─ .c-files-body（滚动，占满高）
```

- 整体高度：`height: 100%`/`flex:1`，移除 `min(72vh,720px)`；`screen-host` 唯一滚动容器约束下，Files 内部滚动，不产生页面双层滚动。
- 960×640：Explorer 默认收起（或 200px）+ editor ≥440；右侧 preview P1 自动收起；tabs 横向滚动；1280×800：Explorer 260 + editor 剩余。
- F12 devtools：壳层保留 F12；Files 不绑定；tabs/历史快捷键避开 F12/Ctrl+W。

## 6. 状态与边界

| 场景 | 表现 |
|---|---|
| 空工作区/空目录 | 树 EmptyState；Viewer 区“选择文件”空态；tabs 空 |
| 树加载 | 根骨架；目录内联 loading；不清空已打开 tabs/文本 |
| 树/文件错误 | 树行错误 + 重试；Viewer 错误 tab 状态；其他 tabs 不受影响 |
| 大文件（API 413） | tab 保留，body 明确“超过 512 KiB”；不加载内容 |
| 二进制/不支持 | tab 保留，body 二进制提示；P1 图片预览 |
| 敏感文件 403 | tab 可保留? P0 不自动打开；点击显示 protected；不缓存内容 |
| 当前 tab 文件被删除 | 404 状态 + 重试/关闭 tab；不崩溃 |
| tabs 恢复失效 | 启动丢弃失效 path，提示一次；不阻塞其他 tab |
| 未保存（未来） | P1/P2：dirty 点 + 关闭确认 + 保存入口；P0 不显示 |
| 窄窗/折叠 | Explorer/Preview 自动折叠；当前文件仍在 header/breadcrumb 可见 |
| 空 tabs + 选中树文件 | 打开新 tab；树选中高亮 |

## 7. UI-13.. 拆分与验收

| 任务 | 内容 | 依赖 | 验收 |
|---|---|---|---|
| **UI-13 Files A-lite 布局壳** | 全高 workbench、header/模式条、Explorer 固定/折叠/宽度、editor 全高、移除 72vh；960/1280 约束 | task-69 API、UI-10/11/12（当前 Files 基线）、UI-7 layout | 占满高度无 72vh；Explorer 折叠/记忆；6 nav 不变；无 file picker；截图 1280/960 |
| **UI-14 tabs + 历史 + breadcrumb** | 多 tabs（开/关/切/溢出）、active 高亮、会话 history 前进后退、可点击 breadcrumb（目录定位）、当前文件树高亮 | UI-13、layout v1 tabs 字段 | 打开/关闭/切换/恢复 10 tabs；Alt+Left/Right；breadcrumb 目录定位；键盘/ARIA；测试 |
| **UI-15 Markdown 模式 + editor 位** | Preview/Source 切换、源码范围入 inspector/工具；Split P1（如用户拍板 P0 则本任务含右侧 preview）；tabs dirty/保存槽不实现但留 DOM/注释 | UI-14、`src/document` | Markdown 默认 Preview、可切 Source；非 MD 无 Preview；源码范围不丢；P0 无编辑器/保存；layout `filesEditorMode` 持久化 |
| **UI-16 树增强（P1）** | 搜索/过滤（需 API 或仅 loaded 节点策略）、密度 24/28、显示忽略项、多根 P2 | UI-13、API 讨论 | 只在 P1；不在 P0 验收 |

- **顺序**：A-lite 先 UI-13（骨架）→ UI-14（导航）→ UI-15（模式）；UI-16 P1；B/C 若用户拍板，UI-13/14/15 复用，UI-13 的 Explorer 容器改为抽屉/单 Viewer 即可。
- 现有测试：`document-preview` 迁移已由 UI-12 完成；新增 tabs/history/breadcrumb 测试；`desktop-renderer` 断言更新；6 nav/smoke 不变。
- Visual：tabs/breadcrumb/back-forward/Preview-Source 需要 `chevron-left`、`close`、`split` 等小图标时，另开 P0-F 增量（可先用现有 chevron 旋转/字符 `×`/文字按钮占位，不阻塞 UI-13/14）；不改变 P0-E 已交付图标。

## 8. P0 / P1 / P2

- **P0（推荐 A-lite）**：全高布局；Explorer 固定/折叠/当前高亮；多 tabs（10）；前进后退；可点击 breadcrumb；Markdown Preview/Source；只读；tabs 状态持久化；空/加载/错误/大文件/二进制/敏感/删除 tab；6 nav 不变。
- **P1**：Split preview/右侧 preview；Inspector（大纲/源码范围）；tabs 键盘完整（Alt+数字/Ctrl+Page）；树搜索/过滤/密度/显示忽略项；history 滚动位置；dirty/保存位（editor 仍 P2）；图片预览；bundle 布局文件。
- **P2**：真编辑/保存/未保存确认；多根/远程；拖拽 tabs/Explorer 排序；完整 IDE 停靠；终端/git。

## 9. 给用户拍板（3–5 个问题 + 默认推荐）

1. **选哪个布局？** A VS Code 式（A-lite，推荐）/ B 文档工作台式 / C 最小改动基线。
   - 默认推荐 **A-lite**：最接近“IDE 式文件树 + 文本区域”，6 nav 不变；B 适合阅读优先，C 适合先快速交付。
2. **文本区域 P0 要真的可编辑，还是先只读布局？**（必答）
   - 默认推荐 **先只读 P0**：保留 tabs/breadcrumb/历史/Preview-Source 与未来 editor 的 DOM/布局位；编辑/保存/未保存作为 P1/P2，不把 P0 变成编辑器项目。
3. **P0 是否要多 tabs？** 默认推荐 **是**（最多 10，持久化 tab path）；若选 C 且想最小，可先单文件+最近文件（不推荐，导航仍弱）。
4. **Markdown 分栏（源码+预览）放 P0 还是 P1？** 默认推荐 **P1**：P0 先 Preview/Source 切换；布局预留右侧 pane，P1 加 Split 不返工。
5. **树搜索/过滤、多根是否 P0？** 默认推荐 **都 P1/P2**：P0 单根、无搜索（服务端无 search API，避免假过滤）；搜索 P1、多根 P2。

> 用户拍板后：按选定方案更新 system/inventory 的 UI-13.. 依赖/验收，再派 dev；**先不写代码**。

## 10. 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-19 | v0.1 | 首版：3 方案（A/B/C）、树/文本区导航、layout v1 扩展、UI-13..、用户 5 问与默认推荐 | design-lead |
