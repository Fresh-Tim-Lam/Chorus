# 项目看板原型 v0.1

静态 HTML/CSS/JS 原型：团队与人共用的当前项目看板。四视图、浏览/编辑/批注三模式、任意元素批注、localStorage 持久化、JSON 导入导出；不接后端、不改 `src/`。

## 运行

- **直接打开**：双击 [`index.html`](index.html)（`file://`），无需服务器。
- **本地服务**：在本目录执行 `node serve.mjs` 或 `node serve.mjs 4173`，打开 `http://127.0.0.1:4173/`；端口占用会自动尝试后续端口。脚本只托管本目录静态文件，没有数据 API、不写磁盘。
- **重置**：顶部「数据」→「恢复示例数据」；首次打开是 52 条事项的真实 todo-map 种子 + 2 条示例批注。

## 职责

承载「当前项目看板」的设计与可点击验证：信息架构（全景/事项/依赖/里程碑 + 右侧检查器）、视觉语言、编辑态、批注态、空态与错误态、双入口（`file://` / 本地服务）行为差异。配套说明见 [`../../project-board-design.md`](../../project-board-design.md)。

## 边界

- 只写 `docs/design/brand/prototypes/project-board/`；不改 `src/`、`todo/`、`.chorus/`，不实现 daemon/API。
- `seed.js` 是原型种子，不是事实源：数据来自共享盘上 todo-curator 的 `todo/todo-map.md` 第一版（核验 2026-12-21；制作时本工作区 `todo/` 尚未落盘）。事实源落盘后以仓库文件为准。
- 批注与编辑只存在当前浏览器当前来源的 `localStorage`（键 `chorus.project-board.v1`）；跨模式/跨机器用「导出 JSON / 导入 JSON」。

## 依赖

- 无 npm 依赖；现代浏览器（Chromium 157 已验证，其他浏览器未验证）。
- 本地服务模式需要 Node.js ≥ 20，仅用内置 `node:http`/`node:fs`。
- 品牌标复制自 `docs/design/brand/final/01-refrain-c/exports/`（`brand-mark.png`、`brand-mark-32.png`），tokens 复制自 `src/desktop/renderer/ui/tokens.css` 语义层；上游更新时需手动同步。

## 设计取舍

- **经典脚本 + 全局命名空间 `ChorusBoard`**：避开 `file://` 下 ES module 的 CORS 限制，保证双击即用；同时拆成 `seed / store / anchor / views-* / annotations / inspector / dialogs / app`，职责可单独评审。
- **批注锚点用 `key + rel + rx/ry`**：不用一次性 DOM 引用；数据或页面重渲染后按稳定 key 重新定位，目标消失时进入「失联批注」而非静默删除。
- **直接打开与本地服务同一份代码**：差异仅在浏览器来源隔离、同源标签页同步（`storage` 事件）与提示文案；不为了演示做两套逻辑。
- **编辑入口分两层**：卡片上只放高频字段（标题、owner、状态），完整字段与删除放检查器，避免卡片内表单过密；换泳道保留旧字段，不丢数据。
- **批注态排除 `data-ui` 区域**：顶栏、侧栏、图钉和浮层永远可操作，保证不会被困在批注模式里。

## 约束 / 文件地图

| 文件 | 职责 |
|---|---|
| `index.html` | 页面骨架、顶栏、图层、对话框容器、脚本顺序 |
| `tokens.css` / `board.css` / `views.css` / `inspector.css` | 品牌 token；基础/顶栏/总览；事项/依赖/里程碑；检查器/批注层/响应式 |
| `seed.js` | 真实 todo-map 结构的演示种子（52 事项、8 里程碑、8 依赖链、7 其他视图、5 来源待补、2 示例批注） |
| `store.js` | localStorage 读写、校验、模式识别、导入导出载荷 |
| `ui.js` | 转义、图标、toast、确认框、下载、时间格式 |
| `anchor.js` | 批注锚点生成/解析/失联判定 |
| `views-overview.js` / `views-items.js` / `views-graph.js` / `views-milestones.js` | 四个主视图模板（只读渲染 + 编辑态字段标记） |
| `annotations.js` | 批注态：捕获、hover/选中框、图钉、浮层编辑、面板列表、定位/失联 |
| `inspector.js` | 右侧检查器（详情/编辑表单/批注 tab 壳） |
| `dialogs.js` | 数据与存储对话框、新建事项对话框、JSON 导入 |
| `app.js` | 状态、视图 hash 路由、渲染编排、编辑/拖拽事件、跨标签页同步 |
| `serve.mjs` | 仅静态文件的本地服务（127.0.0.1，默认 4173） |

约束：不手动改 `localStorage` 以外的事实源；保持 `data-anno-key`、`data-ui`、`data-edit-*` 约定；`serve.mjs` 不做写接口；测试/截图等临时文件不入库；原型文件属于设计交付，不进入产品构建（`src/` 的 300 行守卫不覆盖此处，但拆分仍以单文件单一职责为准）。
