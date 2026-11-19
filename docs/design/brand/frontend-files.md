# Files：IDE 式文件树 Explorer + 只读文件查看器（P0）

> **用途**：把当前 Workspace 里未设计的「选择本地 Markdown 文件」input/file picker，替换为 Chorus 内的 **IDE 式文件树 + 只读文件查看器**；定义位置/布局/树交互/查看器/只读 API 契约/过滤/与 `chorus.layout.v1` 的兼容/UI-10..12 拆分与验收。
> **目标读者**：dev-implementer（task-69 API + UI-10..12）、design-lead（评审）、visual-designer（补图标）、Lead（排期/决策）。
> **关联文档**：[`frontend-system.md`](frontend-system.md)（§2 Workspace、§3 token、§6 布局、§8 任务）、[`frontend-inventory.md`](frontend-inventory.md)（新增控件/布局/testid）、[`frontend-visual-handoff.md`](frontend-visual-handoff.md)（新增图标清单）、[`../../../src/document/README.md`](../../../src/document/README.md)（Markdown 编译）、[`../../../src/desktop/renderer/ui/files-viewer.js`](../../../src/desktop/renderer/ui/files-viewer.js)（当前 Viewer 编译/范围逻辑）、[`../../../src/daemon/README.md`](../../../src/daemon/README.md)（API 约定）、[`../../../AGENTS.md`](../../../AGENTS.md)（L6/L12）。
> **状态**：P0 草案（2026-11-19，task-68）；**布局更新（task-75）**：本文 Explorer+单 Viewer 为 v0.1 基线；用户已表示对布局/导航不满意，重做选项见 [`frontend-files-layout-options.md`](frontend-files-layout-options.md)，**待用户拍板**；UI-13.. 实现以拍板方案为准。**只设计，不改 `src/`/资产，不 commit**；实现依赖 task-69 只读 API。

## 0. 一页结论

**位置**：不新增第 7 个导航；在 **Workspace 屏内新增 `Files` 模式**（路由 `#/workspace/files`；`#/workspace` 仍是 Overview）。Workspace 导航保持 active，6 nav 不变、S1 smoke 的 nav 断言不变。Files 模式是全宽的 **左侧 Explorer + 右侧只读 Viewer** 分栏，替代当前 Workspace 里的 `document-preview` 面板（**删除 `input[type=file]` 与系统文件选择框**）。

**P0 能做**：只读懒加载文件树（目录展开/折叠、键盘、选中/hover/focus、空/加载/错误/截断）、文件查看（Markdown 用 `src/document` 编译 + 块源码范围；文本/代码只读等宽；二进制/大文件明确提示）、隐藏忽略目录（`.git`/`node_modules`/`dist`/`build`/`.pnpm-store`/`.chorus`/`logs`/`artifacts`）、Explorer 宽度拖拽/折叠/记忆（`chorus.layout.v1` 加两个字段）、只读 API（task-69 契约）。

**P0 不做**：新建/重命名/删除/保存/上传；系统文件选择；写 API；搜索/过滤框（P1）；图片/PDF 预览（P1）；语法高亮/行号（P1）；多标签页/多根/文件监视（P1/P2）。

**关键取舍**：① Workspace 内部模式而非第 7 nav / 全局侧栏嵌树；② 懒加载 `depth=1` 而非一次拉全树；③ 只读 viewer 与 Explorer 同屏（IDE 感），不做 modal；④ Markdown 编译上限（256 KiB）与 API 上限（512 KiB）分层处理，超 Markdown 上限降级纯文本并提示；⑤ viewer 不执行 HTML、不执行文件内容、不跟随外部链接。

## 1. 位置与信息架构

### 1.1 三个候选与取舍

| 方案 | 优点 | 代价/风险 | 结论 |
|---|---|---|---|
| A. Workspace 屏内 `Files` 模式（推荐） | 不破坏 6 nav；全宽 Explorer+Viewer；路由可深链；Workspace 语义自然（工作区文件） | Workspace 屏承担两种模式，需清晰 mode switch；`document-preview` 要迁移 | **P0 采用** |
| B. 独立 `Files` 第 7 导航 | 入口最直；后续 IDE 扩展空间大 | 破坏“6 nav”契约与 smoke/测试；导航开始膨胀；用户未要求新增导航 | P1 再评估 |
| C. 全局侧栏内嵌树 | 像 VS Code 左侧 Explorer | 与现有品牌/导航/折叠/布局冲突；树层级挤占导航；后续难扩展 | 不采用 |

### 1.2 路由与模式

- `#/workspace` → Workspace **Overview**（现有计数/面板/命令/事件；移除 `document-preview` 面板）。
- `#/workspace/files` → **Files 模式**；Workspace nav active；topbar 标题仍 `Workspace`（可在 eyebrow/内容头显示 `Files`）。
- 模式切换：Workspace 内容顶部一个**紧凑模式条**（Overview / Files 两个 chip/button，`aria-pressed`/`aria-current`），点击切 hash；浏览器 Back 可用；不新增 nav 项。
- `#/workspace/files/<encoded path>` **P1**；P0 不把选中文件写入 URL（选中状态在内存）。
- Files 模式是 Workspace 的子视图，不改变 `screens` 的 6 项列表与 `main.ts` 的 6 nav 自检；仅 `routeFromHash` 的 param 用于模式（现有路由已支持 `#/<screen>/<param>`）；dev 可直接用 param 判断。

### 1.3 与现有 Markdown 预览的关系

- **替代**：Workspace Overview 里的 `document-preview` 面板（文件 input + 粘贴 textarea + 编译按钮）从 Workspace 移除；其“Markdown 编译 + 块源码范围”能力迁移进 Files Viewer（见 §4）。
- **关系**：不是 tab/同区切换；Files 模式内是 **Explorer（左）+ Viewer（右）分栏**，Markdown 只是 Viewer 的一种渲染态；Overview 不再保留 Markdown 预览面板/文件选择器。
- **保留**：`/document/index.js` 浏览器 ESM、`compileDocument(source,{format:'markdown'})`、`sourceMap.blocks`、`data-src-start/end` 行为；Viewer 继续使用，不复制编译器。
- **不保留**：`input[type=file]`、`data-doc-file`、粘贴 Markdown 的 textarea 与“加载示例/清空/编译”按钮（P1 可另做“临时预览”入口，不属于 Files P0）。
- **测试迁移**：`tests/unit/desktop-renderer.test.ts` 目前断言 `mountDocumentPreview`、`data-document-preview`、`data-doc-ranges`、`data-src-start`、`compileDocument(source)`、`sourceMap.blocks`；UI-12 必须同轮更新为 Files Viewer 的等价断言（保留 `data-doc-ranges`/`data-src-start/end` 语义最佳），不能静默删除断言。

## 2. 布局与 `chorus.layout.v1` 兼容

### 2.1 Files 模式布局

```text
Workspace · Files mode (#/workspace/files)
┌ mode bar：Overview | Files                                   ┐
┌─────────────────────────────────────────────────────────────┐
│ Explorer（左，可拖拽 200–420，默认 240）│ Viewer（右，min 360）│
│ ┌ head: EXPLORER · 工作区名 · [刷新] [折叠]               │  head: 面包屑 / 只读 / 大小 / 类型   │
│ ├ tree（role=tree，滚动）                                 │  toolbar: 刷新 · 复制路径 · 源码范围 │
│ │  ▾ chorus（root）                                       │  body: Markdown 编译 / 文本 / 状态   │
│ │    ▸ src                                               │  status: aria-live                   │
│ └ foot: 已隐藏 .git 等（只读）                             │                                       │
└─────────────────────────────────────────────────────────────┘
```

- 左 Explorer：标题、刷新、折叠；树滚动区；底部“只读 · 已隐藏忽略目录”说明。
- 中间：竖向 resizer（8px 命中、1px 线，样式同既有 resizer；`role="separator"`）。
- 右 Viewer：满高、可滚动；空状态“选择左侧文件查看”；文件详情状态。
- 窗口 960×640：默认全局侧栏若展开，内容约 696px；Explorer 240 + Viewer 448 可用；若 split 宽度 < 568px（200+360+8）则自动折叠 Explorer，显示“Explorer”切换，Viewer 占满；用户手动展开时钳制 Explorer 宽度，Viewer 不小于 360。
- 不改变全局侧栏宽度/折叠、Tasks/Decisions 的 `splitRatio`；Files 用自己的 `filesExplorerWidth`。

### 2.2 `chorus.layout.v1` 扩展（additive，不换 key）

当前实现（`src/desktop/renderer/ui/layout.js`，2026-11-19）使用**扁平字段**：`{sidebarWidth, sidebarCollapsed, splitRatio}`，`normalizeLayout` 只保留这三个字段。Files 模式**追加两个字段**（仍是 `chorus.layout.v1`，不 bump key、不迁移旧数据）：

```json
{
  "sidebarWidth": 264,
  "sidebarCollapsed": false,
  "splitRatio": 0.5,
  "filesExplorerWidth": 240,
  "filesExplorerCollapsed": false
}
```

- 默认：`filesExplorerWidth=240`，`filesExplorerCollapsed=false`。
- clamp：`filesExplorerWidth` 200–420；运行时再按 split 宽度限制为 `min(420, splitWidth - 360 - 8)`；低于 200 视作自动折叠（不写回非法值）。
- `normalizeLayout` 必须接受并保留新字段（旧数据/未知字段缺失 → 默认）；旧版本读到新字段会忽略，新版本读到旧数据用默认；不新增 schema 字段、不换 localStorage key。
- 如果 P1 落 `.chorus/desktop/layout.json`，这两个字段随现有布局 JSON 一起存；不预做半成品。
- CSS 变量：`--files-explorer-width`（折叠时 0）；`.c-files-split` 的网格/宽度用它；Viewer 用 `minmax(0,1fr)`。
- resizer：`data-resizer="files"`；Pointer Events + `setPointerCapture`；拖拽只改 CSS 变量，pointerup 后 debounce 250ms 保存；`aria-valuemin=200`、`aria-valuemax=420`、`aria-valuenow`；键盘 ←/→ 8px（Shift 24px）、Home/End 200/420、双击复位 240；拖拽中 `cursor:col-resize`、禁用选中。
- 折叠：Explorer head 的折叠按钮 `aria-expanded`；折叠后显示 8px 热区/切换按钮；刷新页面保持折叠；键盘可操作。
- 失败降级：解析失败/旧数据缺字段 → 默认 240/展开 + console.warn（沿用 layout 现有降级）；localStorage 不可用 → 内存布局；不阻塞 Files 渲染。

## 3. 文件树（Explorer）

### 3.1 数据与懒加载

- P0 只调用 `GET /api/workspace/tree?path=<rel>&depth=1`（见 §5）；根 `path` 为空；每展开一个目录再请求该目录 `depth=1`。
- 节点模型（前端内存）：`{ name, path, type:'dir'|'file', size?, expanded, state:'idle|loading|loaded|error', children? }`。
- 根节点自动展开（用 `/api/workspace` 的 workspace name/id 显示为根标签，如 `chorus`）；根不可折叠（或可折叠但默认展开，P0 固定展开）。
- 服务端排序：目录优先、名称稳定（大小写/本地化由服务端保证）；前端不改序。
- 目录展开时若 `state=loading` 显示 1 行内联 spinner；失败显示“目录加载失败 · 重试”行；空目录显示“空目录”行；不要用整树 loading 阻塞已加载节点。
- 截断：`truncated:true` 时在该目录末尾显示“仅显示前 500 项（目录过大）”，P0 不做“加载更多/搜索”（P1）；仍可展开/刷新。
- 刷新：Explorer header 刷新按钮重载根（保留/重置展开状态可选；P0 重置到根展开并尽量保留已展开路径，失败则回到根）；不轮询、不监视文件系统。
- 过滤（服务端默认）：`.git`、`node_modules`、`dist`、`build`、`.pnpm-store`、`.chorus`、`logs`、`artifacts`；P0 无“显示忽略项”开关；Explorer 底部固定说明“只读 · 已隐藏 .git / node_modules / .chorus / dist 等”。P1 再加开关/搜索。
- 敏感文件：`.env`、`.env.*`、`secrets/`、`config/local.*` 等文件 API 会拒绝（403）；**建议 API 的 tree 也过滤**，如仍返回则 UI 正常显示行、点击后在 viewer 显示“该文件受保护，无法查看”，不自动打开、不显示内容（安全兜底）。此点见 §10 待决策。
- 符号链接：服务端负责 realpath/前缀校验；UI 不 resolve 路径；若打开返回 403/404，显示通用错误，不显示主机绝对路径。

### 3.2 树行视觉与状态

| 项 | 规范 |
|---|---|
| 行高 | 28px（compact）；水平内边距 8px；缩进 `depth * 14px`；最小可点区域整行 |
| 图标 | 目录 `folder`/`folder-open`（16）；文件按 §6 DTF-08 选 `file-markdown`/`file-code`/`file-binary`/`file`；`chevron-right`/`chevron-down` 16，用 `currentColor` |
| 目录行 | chevron + folder 图标 + 名称；点击整行 = 选中 + 展开/折叠；`aria-expanded` |
| 文件行 | file 类型图标 + 名称（单行省略，`title` 完整路径）；点击 = 选中 + 打开 viewer |
| 选中 | 背景 `--color-bg-raised` + 左侧 2–3px 琥珀条（`--color-highlight`），文字主色；不只用颜色（可加 `aria-selected`） |
| hover | 背景 `--color-bg-panel`/raised 轻量，不改变布局 |
| focus-visible | 2px 琥珀 outline + offset 2（行内不裁剪）|
| 加载/错误/空 | 内联行：spinner + “加载中…”、错误 + 重试按钮、空目录灰字 |
| 截断 | 末尾琥珀/灰字提示行，不伪装成文件节点 |
| 长名 | 中间省略（CSS `text-overflow:ellipsis`），`title` 完整路径；不换行撑高 |

### 3.3 键盘与 ARIA（P0 必做）

- 容器：`<div role="tree" aria-label="工作区文件" tabindex="0">`；展开子项用 `role="group"`；行 `role="treeitem"`，目录有 `aria-expanded="true|false"`，选中行 `aria-selected="true"`；`aria-level`/`aria-setsize`/`aria-posinset` 可选。
- roving tabindex：树内只有一个 tabindex=0 的当前焦点行；`Tab` 进入/离开树一次；焦点行用 `data-tree-focus`/class 标记，不靠 `:focus` 单独。
- 键位（P0）：
  - ↑/↓：上一/下一可见行（跨展开层级）；
  - →：目录折叠时展开；已展开时移到第一个子项；文件无动作；
  - ←：目录展开时折叠；否则移到父目录；根无动作；
  - Home/End：首/末可见行；
  - Enter/Space：文件打开；目录切换展开；
  - 字符快速定位：P1（P0 不实现）。
- 焦点与选择分离：方向键移动焦点；Enter/点击才改变选中/打开；选中文件在父目录折叠后 viewer 保持打开（选中记录保存 path），刷新后若不存在则 viewer 404 状态。
- 打开文件后焦点仍在树行；Viewer 内容区可 Tab 进入（`tabindex="0"`，`aria-label="文件内容"`）；`aria-live="polite"` 状态区播报“已加载/加载失败”。

### 3.4 空/加载/错误状态

- **整树加载**：根请求中显示 5 行骨架（可复用 LoadingState 变体），不显示假文件名。
- **空工作区**：根 entries 为空 → EmptyState“工作区没有可显示的文件”，说明忽略目录规则。
- **目录加载错误**：该行下方错误行 + 重试；不使整树失效。
- **API 错误**：按 §5.4 映射；树错误提供重试；不显示服务端堆栈/主机路径。
- **离线/daemon 503**：保留已加载树 + 顶部 banner“daemon 不可用，文件树可能不完整”，重试。

## 4. 只读文件查看器（Viewer）

### 4.1 状态机

`idle | loading | markdown | text | code | binary | too-large | empty | protected | not-found | error`

- idle：未选文件；显示“选择左侧文件查看（只读）”。
- loading：文件请求中；保留上次内容或骨架（P0 显示 spinner + 文件名）。
- markdown：`ext` 为 `.md/.markdown` 且 `encoding='utf8'`；用 `/document/index.js` 编译。
- text/code：`encoding='utf8'` 非 Markdown；只读等宽 `<pre><code>`；`language?` 显示为标签，不做高亮（P1）。
- binary：`encoding='binary'`；不显示内容；“二进制文件，暂不支持预览” + 文件名/大小；P1 图片预览。
- too-large：HTTP 413；显示上限（512 KiB）与文件大小（若树已知）；不显示内容。
- empty：`content === ''`；显示“空文件”。
- protected：403；显示“该文件受保护，无法查看”。
- not-found：404；显示“文件不存在或已移动” + 刷新。
- error：其他/网络；错误 + 重试。

### 4.2 Markdown 编译与源码范围

- 动态 `import('/document/index.js')`；`compileDocument(text,{format:'markdown'})`；仅信任其 `html`（安全 HTML），不再拼接文件原文到 innerHTML。
- 编译上限：默认 **256 KiB**（`DEFAULT_MAX_DOCUMENT_BYTES`）；API 文件上限 512 KiB。
  - ≤256 KiB：正常 Markdown 渲染；
  - >256 KiB 且 ≤512 KiB：**降级为纯文本只读** + 顶部 warning“Markdown 预览上限 256 KiB，已降级为纯文本”（不带 HTML）；
  - >512 KiB：API 413 → `too-large` 状态（不下载）。
- 源码范围：保留块级 `sourceMap.blocks`、`data-block-id`/`data-src-start`/`data-src-end`；Viewer toolbar 有“源码范围”toggle（`aria-expanded`）；展开显示块类型 + 行范围列表（`CMP-33`），点击高亮对应块并滚动；默认折叠（P0）；与现有 document-preview 行为一致。
- 编译失败：`DocumentCompileError` 的 code（如 `TOO_LARGE`/`INVALID_INPUT`）显示可读错误；不白屏、不吞错误。
- 链接：编译器已做协议白名单；Viewer 拦截 Markdown 链接点击，显示“只读预览，不打开外部链接”（P0）；P1 可允许 `mailto`/受控打开。
- HTML 文件：按纯文本/code 显示，**绝不执行**；`encoding='utf8'` 也不作为 HTML 渲染。
- 空/仅空白：空文件 state；空白内容按空文件处理。

### 4.3 文本/代码

- `<pre><code>`，等宽 `Cascadia Code/Consolas`，`white-space:pre`，横向滚动；行号/语法高亮/自动换行 P1。
- 使用 `textContent`/转义输出，禁止把内容当 HTML。
- 大文本（≤512 KiB）一次性渲染可接受；不虚拟滚动 P0；超长单行横向滚动。
- `language?` 仅作标签显示（如 `ts`/`json`）；无语言也不报错。
- 二进制/非 UTF-8：不尝试文本解码（以 API `encoding` 为准）。

### 4.4 头部、面包屑与只读语义

- 头部：面包屑 `workspace / path / segments`（静态文本，段间 `/`；长路径中间省略，`title` 完整）；工具：刷新当前文件、复制相对路径、Markdown“源码范围” toggle。
- meta：文件大小（B/KiB/MiB 一位小数）、类型（Markdown/文本/代码/二进制）、`只读` badge（`aria-label="只读文件"`）；不显示绝对主机路径。
- 面包屑点击跳转/定位 P1；P0 仅复制路径。
- 只读约束：无编辑/保存/上传/新建/重命名/删除按钮；无 `contenteditable`；无拖拽上传；无右键文件操作菜单；工具栏仅有查看类动作。
- 文件变更：P0 不自动监视；提供刷新按钮；刷新失败/不存在 → 404 state；P1 可加“文件已变化”提示。

### 4.5 Viewer 空/加载/错误

- 未选：EmptyState“选择左侧文件查看（只读）”；不显示 input/file picker。
- 加载：header 保留（文件名/路径）、body spinner、状态区“加载中…”。
- 错误/受保护/过大/不存在：见 §4.1；都在 Viewer body 内显示，保留 Explorer 可用。
- 空文件：`空文件` + 大小 0 B；不显示空 `<pre>` 占位。

## 5. 只读 API 契约（与 task-69 对齐）

### 5.1 端点与字段

| 方法/路径 | 请求 | 200 响应 |
|---|---|---|
| `GET /api/workspace/tree?path=<rel>&depth=1` | `path` 工作区相对路径，空=根；`depth` 1..8（P0 前端只用 1） | `{ path, entries:[{name,path,type:'dir'\|'file',size?}], truncated }` |
| `GET /api/workspace/file?path=<rel>` | 工作区相对路径，必填 | `{ path, size, encoding:'utf8'\|'binary', content?, language? }` |

- **tree**：根为工作区仓库根；只读目录列表；目录优先/名称稳定排序；默认忽略 `.git`、`node_modules`、`dist`、`build`、`.pnpm-store`、`.chorus`、`logs`、`artifacts`；`entries ≤500`、`depth ≤8`，超限 `truncated:true`；不接受 `includeHidden`（P0 不做）。
- **file**：只读单文件；UTF-8 返回原文（Markdown 也返回原文，由前端编译）；二进制返回 `encoding:'binary'` 且不返回内容；≥/＞512 KiB → 413；拒绝 `.env`/`.env.*`/`secrets/`/`config/local.*`/`.git/`/`node_modules/` 等及符号链接逃逸；HTML 不执行；GET/HEAD only。
- **路径安全**：工作区相对 POSIX 路径；服务端拒绝绝对路径、`..`、NUL、反斜杠异常、realpath 逃逸；前端永远用服务端返回的 `path` 或根，不拼绝对路径；请求用 `encodeURIComponent`；错误不泄漏主机路径。
- **大小**：API 文件上限 **512 KiB**；Markdown 编译上限 **256 KiB**；tree 每目录 500 项、深度 8。
- **只读**：无 create/rename/delete/save/upload 端点；UI 只发 GET；不新增写操作、不改 `.chorus` 状态。

### 5.2 前端客户端（`api.js` 增两个方法）

- `getWorkspaceTree(path = '', depth = 1)` → `request('/api/workspace/tree?...')`；
- `getWorkspaceFile(path)` → `request('/api/workspace/file?path=...')`；
- 沿用现有 `request` 的 8s timeout/错误归一化；不缓存到 localStorage；树节点/当前文件仅内存缓存。

### 5.3 错误映射（UI）

| HTTP / error | UI 状态/文案 |
|---|---|
| 400 `invalid-path`（或等价） | 树/文件“路径无效”；不显示服务端 detail 中的主机路径 |
| 403 `forbidden`/`outside-workspace`/`protected` | 文件“该文件受保护，无法查看”；目录“无法访问该目录” |
| 404 `not-found` | “文件/目录不存在或已移动” + 刷新 |
| 413 `too-large` | `too-large`：“文件超过 512 KiB 预览上限” |
| 405 | 内部错误（正常 UI 不会触发） |
| 500 / 503 | 通用“读取失败/daemon 不可用” + 重试 |
| 网络超时 | “读取超时” + 重试 |

- 错误体统一 `{error, detail?}`；UI 以 **HTTP 状态 + 已知 error 串**映射，不依赖未确认的错误码字符串；task-69 的最终 code 名以实现为准（见 §10 Q3）。
- 树 `truncated` 不是错误：显示截断提示；文件 413 不是空文件：显示明确提示。

### 5.4 过滤与安全边界（UI 表达）

- 默认隐藏目录清单由服务端执行；UI 不自行过滤服务端 entries（避免与 API 不一致）；底部显示固定说明。
- 敏感文件：若出现在 tree，UI 不自动打开；点击后 403 → protected 状态；不显示内容、不缓存、不复制。
- 符号链接：UI 不 resolve；打开失败 → 403/404 状态；不显示真实路径。
- 路径穿越：UI 从不接受手工输入路径（P0 无地址栏输入）；所有 path 来自 tree/API；若响应 path 与请求不符，UI 以响应 path 为准并显示通用错误（异常防护）。

## 6. 组件、token、图标

### 6.1 复用

- token：`--color-bg-canvas/raised/panel`、`--color-text-primary/secondary/tertiary`、`--color-border`、`--color-highlight`、`--color-action`、`--radius-*`、`--space-*`、`--fs-*`、焦点环；不新增品牌色。
- 组件：`panel`、`button`、`icon`、`badge`、`chip`、`state`（Loading/Empty/Error）、`splitPane`/`resizer` 机制、`layout` 存储；不重做全局布局。
- 类：`c-files-*` 新 CSS 文件 `ui/files.css`；沿用 `c-split`/`c-resizer` 视觉语言；testid 按 §6.3。

### 6.2 新增组件（详见 inventory）

- `CMP-29 FileTree`：`role=tree`、根/节点、状态；`CMP-30 FileTreeRow`；`CMP-31 FileViewer`；`CMP-32 Breadcrumb`；`CMP-33 SourceRangeList`；`CMP-34 FilesModeSwitch`（Overview/Files）；`LAY-07 FilesWorkspaceLayout`；`DTF-08 fileKind/icon/size` 映射。
- 只读、无 context menu、无文件操作按钮；Viewer 内容不可编辑。

### 6.3 testid（新增，保留现有）

`workspace-files`、`files-mode-switch`、`files-mode-overview`、`files-explorer`、`file-tree`、`file-tree-root`、`file-tree-empty`、`file-tree-loading`、`file-tree-error`、`file-tree-truncated`、`file-tree-item`（`data-path`）、`files-resizer`、`files-explorer-toggle`、`file-viewer`、`file-breadcrumb`、`file-meta`、`file-readonly`、`file-body`、`file-loading`、`file-error`、`file-binary`、`file-too-large`、`file-empty`、`file-refresh`、`file-copy-path`、`file-source-ranges`。

保留现有文档预览测试语义：`data-doc-ranges`、`data-src-start`/`data-src-end`、`DOCUMENT_MODULE_URL='/document/index.js'`、`compileDocument`、`sourceMap.blocks`；UI-12 可把新 viewer 的选择器同轮更新到测试。

### 6.4 需 visual-designer 补的图标（P0-E）

| 名称 | 用途 | 尺寸 |
|---|---|---|
| `folder` | 目录折叠 | 16（+20/24） |
| `folder-open` | 目录展开 | 16（+20/24） |
| `file` | 通用文件/未知类型 | 16（+20/24） |
| `file-markdown` | `.md/.markdown` | 16（+20/24） |
| `file-code` | 代码/配置/JSON/YAML 等 | 16（+20/24） |
| `file-binary` | 二进制 | 16（+20/24） |
| `chevron-right` | 目录折叠箭头 | 16（+20） |
| `chevron-down` | 目录展开箭头 | 16（+20） |

- 无需新插画（复用 `empty-decisions/error` 或 StateBlock）；`search`/`image`/`file-image` 为 P1；不得改变现有图标风格（24 网格/1.5 描边/currentColor）。
- 新图标交付到 `artifacts/brand/ui/**`（visual-designer），dev 更新 `ui/icons.js` 后再用；P0 可先用占位/`file` 回退，不阻塞 UI-10 骨架。

## 7. 状态矩阵与无障碍

| 区域 | 状态 | 表现 |
|---|---|---|
| Tree | default/hover/focus/selected/expanded/collapsed/loading/error/empty/truncated | 见 §3.2/§3.4；loading/error 行不显示假文件名 |
| Viewer | idle/loading/markdown/text/code/binary/too-large/empty/protected/not-found/error | 见 §4.1 |
| 模式条 | Overview/Files | `aria-pressed` 或 `aria-current`；hash 切换 |
| Explorer resizer | default/hover/drag/focus | 同既有 resizer：1px 线/琥珀 hover/朱砂拖拽/2px focus 环；8px 命中；键盘可达 |

- 无障碍：tree role/aria-expanded/aria-selected/roving tabindex；Viewer 区域 `role="region"`/`aria-label`，内容可 Tab 聚焦；`aria-live="polite"` 播报加载/错误；不只靠颜色；焦点可见；键盘全路径可完成“打开文件/切换目录/刷新”。
- 对比度沿用 system §3.1；树行小字用 `--color-text-secondary`（≥12px），禁用色不得承载信息。
- 动效：hover/focus 120ms；目录展开只改 DOM/高度不强制动画（P0 可无动画）；reduced-motion 0ms；禁止 width/height 大动画（与 system §3.3 一致）。

## 8. UI-10..12 拆分、依赖与验收

| 任务 | 内容 | 依赖 | 验收 |
|---|---|---|---|
| **UI-10 Explorer + Files 壳** | `ui/files.css`、`ui/files-tree.js`（或等价）：模式条、Explorer 壳、懒加载树、展开/折叠/选中/hover/focus、键盘/ARIA、空/加载/错误/截断、忽略说明；接 `getWorkspaceTree`；不接 Viewer 内容 | **task-69 API**；UI-1/2（token/工厂）；UI-7（layout） | 树加载/展开/收起/键盘全路径；忽略目录不出现；截断提示；错误重试；1280/960 截图 |
| **UI-11 Viewer** | `ui/files-viewer.js`：文件请求、面包屑/meta/只读、Markdown 编译+源码范围、文本/代码、binary/too-large/empty/protected/not-found/error、刷新/复制路径；接 `getWorkspaceFile` | UI-10；`src/document`（已有） | Markdown 渲染与范围定位；代码等宽；413/二进制/403/404 明确；不执行 HTML；无编辑/保存 |
| **UI-12 集成与迁移** | Workspace `#/workspace/files` 路由/模式切换；把 `document-preview`（文件 input/粘贴）从 Workspace 移除；`api.js` 两方法；layout `filesExplorerWidth/Collapsed` 扩展 + resizer/持久化/降级；测试/smoke/README 更新 | UI-10、UI-11、layout 扩展 | 6 nav 不变；`#/workspace/files` 可深链；Explorer 宽度记忆；刷新恢复；无 file picker；测试更新（含 document-preview 断言）全绿 |

- 顺序：task-69 API → UI-10 → UI-11 → UI-12；UI-10 可用 API fixtures 先行，UI-11 可用假文件响应先做；visual 图标可并行（`folder/folder-open/file*`），先用占位/`file` 回退。
- 现有 `document-preview.js` 可复用/搬迁编译与范围代码；`document-preview` 测试同轮替换，不删除测试能力。
- 不新增第 7 nav；`main.ts` navCount 仍 6；若 UI-12 改 screen title 需注意 smoke 断言（P0 建议 topbar 仍 Workspace，Files 显示在内容头/eyebrow）。

## 9. P0 / P1 / P2

**P0**：Workspace Files 模式；只读懒加载树；Markdown/文本/代码只读查看；二进制/大文件/受保护提示；源码范围 toggle；忽略目录；Explorer 拖拽/折叠/记忆；空/加载/错误；键盘/ARIA；移除文件 input/系统选择框。

**P1**：树搜索/过滤框；显示忽略项开关；图片/PDF 预览（二进制里有类型判断）；语法高亮/行号/自动换行；多标签页；文件监视/刷新提示；面包屑定位与“在树中显示”；选中文件深链；布局 `.chorus/desktop/layout.json`；树展开状态/选中记忆；复制文件内容。

**P2**：编辑/保存/上传；新建/重命名/删除；终端/git 面板；多根/远程工作区；拖拽上传；完整 IDE 停靠。

**明确不做**：系统文件选择框；`input[type=file]`；写 API；在 Chorus 内执行文件内容/HTML；读取 `.env`/密钥；看绝对主机路径；上传/下载/导出。

## 10. 待决策 / 开放问题（给 Lead）

| # | 问题 | 建议/默认 |
|---|---|---|
| Q1 | Files 放 Workspace 内部模式，还是独立第 7 导航/全局侧栏？ | P0 内部模式（不破坏 6 nav）；P1 再评估独立导航 |
| Q2 | 现有 `document-preview` 的“粘贴 Markdown/示例/清空”是否保留？ | P0 移除（用户明确不要文件选择器）；P1 可另做“临时预览”，不作为文件入口 |
| Q3 | task-69 最终 error code 字符串/字段是否与本文一致？ | UI 以 HTTP 状态+已知 `error` 映射，不绑定未确认字符串；Lead/dev 在 API 完成时回填 |
| Q4 | 敏感文件是否在 tree 层过滤（`.env`/secrets）？ | 建议 tree 过滤；若 API 不过滤，UI 点击后 403 protected，不自动打开 |
| Q5 | Markdown 256–512 KiB 是降级纯文本还是直接提示过大？ | 建议降级纯文本 + warning（内容仍只读、安全） |
| Q6 | 源码范围 P0 是否保留？ | 建议保留（现有能力，不能回归）；若排期紧张可放 P1 但需用户确认 |
| Q7 | 布局字段用扁平 `filesExplorerWidth/filesExplorerCollapsed` 还是嵌套 `workspace:{...}`？ | 扁平（匹配现有 `ui/layout.js`）；additive 不换 key |
| Q8 | tree 根是否显示 workspace 名/是否允许折叠？ | 显示 workspace 名，根默认展开且 P0 不折叠 |
| Q9 | 目录点击行为：单击=选中+展开，还是仅 chevron 展开？ | 单击整行=选中+展开/折叠（IDE 习惯）；键盘 →/← 同义 |
| Q10 | 文件深链 `#/workspace/files/<path>` 是否 P0？ | P0 不做；P1 加，避免 hash 路径编码复杂度 |

## 11. 变更记录

| 日期 | 版本 | 变更 | 作者 |
|---|---|---|---|
| 2026-11-19 | v0.1 | 首版：Workspace Files 模式、只读树/查看器、task-69 API 契约、layout v1 扩展、UI-10..12、待决策 | design-lead |
