# 跨工作区拍板：左栏工作区横向条（task-184 / task-185）

> **状态**：设计草案，未改 src、未 commit；数据能力依赖 product task-185 v2 契约（控制面跨 root 聚合 + resolve 路由），尚未实现。
> **用户已定**：工作区条不是只读名字——要**看所有工作区的 pending decisions 并在在线工作区拍板**；列出所有工作区名字；横向滚动、不换行；active 高亮；“瀑布”若指 masonry 布局**待确认**，本设计不实现。
> **读取源**（直接读，不是 Lead 转述）：
> - `docs/architecture/agent/decision-workspace-scope.md` v2（task-185：控制面枚举 root、读各自 journal、按 `(workspaceId,id)` 包装合并、resolve 路由、离线仅看）。
> - `docs/architecture/multi-workspace.md`（P0 单活跃 daemon、registry/切换/离线语义）。
> - `docs/design/brand/decisions-page-ui-fix.md`（DecisionPage/composer/工作区第 5 批注的既有 UI 裁决）。
> - `src/desktop/renderer/shell/decisions/decisions-sidebar.js` 与 `shell.css` 的 `.sidebar-decision-*`/`.decision-filter`、`ui/base.css` 滚动条基线。
> **原型/截图**（FAKE，10 个工作区）：
> - [`index.html`](../../../artifacts/design/decisions-workspace-strip/index.html)（`?view=all|chorus|chorus-lab|research-lab|ops`、`?scroll=end`、`?status=blocking`）。
> - [`workspace-strip.png`](../../../artifacts/design/decisions-workspace-strip/workspace-strip.png)（全部视图，真实计数，横向溢出）。
> - [`workspace-strip-1280.png`](../../../artifacts/design/decisions-workspace-strip/workspace-strip-1280.png)（1280×800）。
> - [`workspace-strip-end.png`](../../../artifacts/design/decisions-workspace-strip/workspace-strip-end.png)（滚到末尾）。
> - [`workspace-strip-online.png`](../../../artifacts/design/decisions-workspace-strip/workspace-strip-online.png)（在线工作区，可拍）。
> - [`workspace-strip-offline.png`](../../../artifacts/design/decisions-workspace-strip/workspace-strip-offline.png)（离线可看，提交禁用）。
> - [`workspace-strip-unreadable.png`](../../../artifacts/design/decisions-workspace-strip/workspace-strip-unreadable.png)（不可读，计数 `—`）。

---

## 0. 一页结论

```text
工作区条（全部名字；真实 pending 计数；不换行；横向滚动）
[全部 34] [chorus 8 active] [chorus-lab 6 online] [research-lab 4 离线] → ...
状态筛选（现有四项，不变）  [全部 34] [阻塞 18] [可后置 16] [已决 5]
决策列表（纵向；每项带 workspace 标签）
  全部视图：跨区合并；在线项可拍，离线项仅查看
  单工作区：该区 decisions；在线可拍；离线可看不可拍
```

- 工作区条不是只读名单：每项**真实 pending 计数**来自控制面跨 root 合并；点选筛选该区 decisions。
- “全部”是视图项（非“当前工作区”伪项）：默认全部，合并所有可读工作区；没有“当前工作区”标签。
- 不换行、横向滚动；所有工作区名字可到达；长名省略 + `title`。
- 当前 active 工作区用 active 标记/点，选中视图用琥珀高亮；两者分开：active 是 daemon 当前 workspace，selected 是列表筛选。
- **在线可拍**：resolve 通过控制面 IPC 路由到该 decision 所属工作区 daemon；**离线可看不可拍**（提交禁用 + 原因）；unreadable 计数 `—`/无列表。
- 状态筛选与工作区两轴正交；切换工作区保留状态筛选，切换状态保留工作区。
- **不伪造**：计数来自真实合并/文件；离线不显示假 0；unreadable 不显示数据；renderer 不直接写 JSONL。
- “瀑布”：若 masonry 布局，与横向条冲突，Q1 待确认，未实现；当前列表纵向单列。

---

## 1. 数据契约（task-185 v2）

### 1.1 P0 数据流

```text
[已注册 workspace root 列表]
      │
Electron main / 控制面（本地可信，只读 + resolve 代理）
  for each root:
    ├─ workspace.json → workspaceId/name（缺失 → 目录名 + inferred）
    ├─ .chorus/decisions.jsonl → DecisionRecord[]（坏行 skip + 报告）
    ├─ daemon health/detect → online/offline/unreadable
    └─ wrap: { workspaceId, workspaceName, workspaceOnline,
               workspaceIdSource, decision: 原始 record }
      │ 按 (workspaceId, decision.id) 去重；workspace 顺序 + createdAt 排序
      ▼
renderer
  ├─ 工作区条：所有名字 + 按当前状态轴计数的真实 count
  ├─ 列表：全部/选中 workspace 的 decisions；带 workspace 标签
  └─ resolve：IPC 请求控制面，不直接写文件/JSONL
```

- **不修改 DecisionRecord schema、不重写 journal**；`workspaceId` 只存在于控制面包裹层（`workspaceIdSource: 'workspace-json'|'inferred'`）。
- **根列表**来自应用级最小 registry/配置；不扫描全盘、不猜路径。
- **重复**：按 `(workspaceId,id)` 去重；同 workspaceId 多 root 标冲突，不静默合并。
- **计数**：由合并 items 按 workspace × 当前状态/blocking 计算；不依赖当前 daemon `/api/decisions`。
- **历史 22 条**：当前 root 旧记录无 workspaceId，wrapper 归当前 workspace（inferred），不写 journal。

### 1.2 resolve 路由

```text
renderer 选择 A/B/C 或自由填写 → IPC resolveDecision({workspaceId, decisionId, action, optionId?, note?})
  → 控制面校验 item 存在 + workspace daemon online + 非 draining/错误
    ├─ 通过：POST 该 workspace daemon /api/decisions/:id/resolve（actor=user）
    └─ 失败：workspace-offline / not-found / not-pending / 409 / 410
              renderer 显示原因，不改本地状态，不伪造成功
```

- **在线才可拍**；离线不自动启动 daemon、不写文件、不假装成功。
- 成功后用返回 record 更新 item/计数；控制面重读文件校正。
- 403/409/410 透传原 API 语义。

### 1.3 状态矩阵

| 状态 | 可看 | 计数 | 可拍 | UI |
|---|---|---|---|---|
| active/online + 可读 | ✅ 真实 items | 真实 | ✅ 路由到该 daemon | 正常 |
| offline + 可读 | ✅ 真实 items | 真实 | ❌ | 名字仍显示；列表可看；提交禁用 + 原因 |
| unreadable/缺失 | ❌ | `—` | ❌ | “工作区不可读”；不显示假 0 |
| 加载中 | 骨架 | 骨架 | ❌ | 骨架条 |
| 聚合失败 | 已知项 | 已知/`—` | ❌ | 错误条 + 重试；不伪造 |
| 重复 workspaceId | 冲突提示 | 不合并 | ❌ | 明确冲突 |

---

## 2. 视觉/布局

### 2.1 结构

- 位置：状态筛选**上方**；宽=侧栏内宽；高 36px（含滚动条预留）；与状态筛选 8px 间距。
- 容器：`display:flex; flex-wrap:nowrap; overflow-x:auto; overflow-y:hidden`。
- 不换行、不截断成“更多”菜单；全部名字通过横向滚动可达；最后一项右侧留 12px padding。
- 单工作区仍显示该名字一项；**不出现“当前工作区”标签**；不出现纯“全部工作区”伪 workspace（“全部”是视图项，与名字条并列，明确标识）。
- 项：`flex:0 0 auto; white-space:nowrap; max-width:190px; height:28px; padding:3px 7px`；gap 5px。
- 名称：10.5px；长名 `text-overflow:ellipsis`; `title` 全文；`aria-label` 也含全文。
- 计数：9.5px mono；与名字同一行；不换行。
- 状态点：6px；active 琥珀实心；online 青实心；offline 空心灰；unreadable 红色虚线环。
- active 标记：当前 daemon workspace 右侧小 `active` 文本（不只是颜色）；selected 视图用琥珀边框/浅底。两者可同时存在（默认“全部”选中，chorus 带 active 标记）。
- 全部项：虚线边框（未选）→ 选中实线；计数=所有可读工作区之和；不是 workspace，不伪造名字。

### 2.2 横向滚动条（“注意样式”）

```css
.sidebar-decision-workspaces {
  --ws-scroll-thumb: rgba(246, 237, 225, .22);
  display: flex;
  flex-wrap: nowrap;
  gap: 5px;
  overflow-x: auto;
  overflow-y: hidden;
  padding: 6px 12px 9px;
  scrollbar-width: thin;
  scrollbar-color: var(--ws-scroll-thumb) transparent;
}
.sidebar-decision-workspaces::-webkit-scrollbar { height: 10px; }
.sidebar-decision-workspaces::-webkit-scrollbar-track {
  background: transparent;
}
.sidebar-decision-workspaces::-webkit-scrollbar-thumb {
  min-width: 36px; border: 3px solid transparent; border-radius: 999px;
  background: var(--ws-scroll-thumb); background-clip: padding-box;
}
.sidebar-decision-workspaces::-webkit-scrollbar-thumb:hover {
  background: rgba(242, 169, 59, .55); background-clip: padding-box;
}
```

- 10px 高；透明/极浅轨道；圆角 thumb；hover 琥珀；不隐藏滚动能力。
- 边缘渐隐仅提示，不遮挡可点击区域。
- 与全局 `ui/base.css` 的 10px 品牌滚动条一致；不单独覆盖尺寸。

### 2.3 溢出/滚动

- 初始选中“全部”→ 滚动位置 0；选中 workspace 时 `scrollIntoView({inline:'nearest'})`。
- 普通 wheel `deltaY` → `scrollLeft`（有溢出且未到边界时 preventDefault；无溢出/到边界/shift/deltaX 原生不劫持）；键盘/触控板/Shift+Wheel/触摸滑动均可横向滚；最后一项完整可见。
- 滚动条本身可拖动（桌面）；不设置 `touch-action:none`。

---

## 3. 交互/键盘/ARIA

### 3.1 结构

```html
<div class="sidebar-decision-workspaces" role="toolbar"
     aria-orientation="horizontal" aria-label="工作区筛选">
  <button class="decision-workspace is-all is-selected" type="button"
          aria-pressed="true" aria-label="全部工作区，全部 34 条">全部 34</button>
  <button class="decision-workspace" type="button" data-workspace-id="chorus"
          data-status="active" aria-pressed="false"
          aria-label="chorus，当前工作区，全部 8 条">chorus 8 <span>active</span></button>
  <button class="decision-workspace" type="button" data-workspace-id="research-lab"
          data-status="offline" aria-pressed="false"
          aria-label="research-lab，离线可看，全部 4 条">research-lab 4</button>
</div>
```

- `role="toolbar"` + `aria-orientation="horizontal"`；`aria-label="工作区筛选"`。
- 每项 `<button>` + `aria-pressed`；**不用 tab/tablist**（这是筛选，不是页面 tab）。
- active 工作区：`aria-label` 说“当前工作区”；selected 视图：`aria-pressed=true`；二者可不同。
- 不加原生 `disabled`（离线/unreadable 仍要可聚焦/读屏）；用 `aria-disabled="true"` + click no-op/toast（拍板按钮另行禁用）。
- 计数/状态放 `aria-label`；视觉子元素 `aria-hidden=true` 防重复朗读。
- 长名 `title` + aria 全文；不靠省略号猜。

### 3.2 键盘

| 键 | 行为 |
|---|---|
| `Tab` | 进入 toolbar 落在 selected 项（roving tabindex=0） |
| `ArrowLeft/Right` | 移动焦点；`scrollIntoView`；不改变选择 |
| `Home/End` | 首/末项 |
| `Enter/Space` | 选择聚焦项；unreadable 仍可聚焦但选择后只显示错误/空态 |
| `Shift+Wheel`/触控板 | 原生横向滚动 |
| `Escape` | 保持焦点，不关闭侧栏 |

- roving tabindex：selected 项 0，其他 -1；focus 与 selection 分离。
- 选择后列表回顶部；工作区条保持选中项可见。
- `aria-live` 提示：“已切换到 X”“X 离线，可看不可拍”“X 不可读”。

### 3.3 触摸

- 原生 `overflow-x:auto`；不拦截 `touchmove`；项最小 44×28 触控目标；滚动条可拖动。

---

## 4. 两轴正交与计数

| 操作 | 工作区轴 | 状态轴 |
|---|---|---|
| 点工作区 | 切数据/列表 | 保留（全部/阻塞/可后置/已决） |
| 点状态筛选 | 保留 | 切当前视图内状态 |
| 计数 | 每工作区在当前状态轴下 count | 由同一合并 items 计算 |
| 全部 | 所有可读工作区合并；总数=可读之和 | 状态过滤后总数 |
| 空态 | 该区无数据/离线/不可读 | 当前状态无结果 |

- 工作区不是第五个状态 chip；状态四项不变。
- 切换工作区不清空状态筛选；状态切换不清空工作区。
- 不按计数排序（避免抖动）；排序 active/current → online → offline/unreadable，组内名称/id 稳定。

---

## 5. 离线/不可读/resolve

| 场景 | 列表 | 计数 | 提交 |
|---|---|---|---|
| offline 可读 | 真实 decisions 可看 | 真实 count | 禁用；提示“工作区离线，无法拍板；启动/连接后可拍” |
| unreadable | 空/错误 | `—` | 禁用 |
| online | 正常 | 真实 | 可拍；路由到所属 daemon |
| resolve 时掉线 | 保留列表 | 保留 | 本次失败；错误；回滚 UI；不伪造成功 |
| 409/410 | 原列表 | 保留 | 错误透传；刷新后校正 |
| 重复 workspaceId | 冲突提示 | 不合并 | 禁止 |

- renderer **不直接读写 JSONL**；resolve 只走控制面→所属 daemon API。
- 离线可看来自控制面读取的文件快照；不假装 daemon 在线。

---

## 6. “瀑布”待确认

- 用户原话含“瀑布”；未确认。若指 **masonry/瀑布流布局**，与左栏横向条冲突，需另做列表布局设计；若指纵向流动，即当前单列列表。
- 本设计不实现 masonry；Q1 待用户确认。

---

## 7. 实现修改点（后续 task）

| 文件/位置 | 修改 |
|---|---|
| 控制面（desktop main/IPC） | registry root 列表；枚举读 workspace.json/decisions.jsonl；wrap/merge `(workspaceId,id)`；resolve 路由到所属 daemon；IPC 暴露 list/merge/resolve；不写 journal。 |
| `shell/decisions/decisions-sidebar.js` | 状态筛选上方 `renderWorkspaceStrip()`；全部+所有 workspace；真实 counts；选中/active；offline/unreadable；点击筛选；键盘/aria；`scrollIntoView`。 |
| 同上 数据/事件 | 接收控制面 workspace items；按 `(workspaceId,id)` 合并；状态轴计算 counts；resolve 只发 IPC；离线禁用提交。 |
| `shell/shell.css` | `.sidebar-decision-workspaces`/`.decision-workspace*`；横向 10px 滚动条；长名 ellipsis；active/online/offline/unreadable；selected/all；focus/aria-disabled。 |
| `shell/decisions/decision-page.js` | 拍板提交携带 workspaceId；离线/不可读禁用；成功只更新对应 workspace item。 |
| 测试 | 全部名字/计数、8+ 溢出、不换行、横向滚动、键盘/aria、两轴正交、离线可看不拍、unreadable `—`、resolve 路由/409/410、重复 ID 冲突。 |
| 截图 | 1440/1280 全部视图、滚到末尾、在线可拍、离线禁用、unreadable；无“当前工作区”单项。 |

---

## 8. 验收点

**数据**
- 工作区条包含 registry 全部 root 名称；每个计数=合并后当前状态轴真实条数；不伪造。
- 全部计数=所有可读工作区之和；unreadable `—`；重复 workspaceId 不合并。
- 点工作区只筛该区；全部视图跨区合并，每项带 workspace 标签；resolve 只路由所属 daemon；离线禁用、不写 JSONL。
- 历史 22 条归当前 workspace；不改 schema/journal。

**视觉/交互**
- 横向单行、不换行、10px 品牌滚动条；长名 ellipsis+title；所有名字可滚到。
- active 标记与 selected 区分；无“当前工作区”单项；全部是视图项，不冒充 workspace。
- 状态筛选四项不变，两轴正交。
- 离线名字/列表可看，提交禁用并说明；unreadable 无假数据。
- “瀑布”未实现 masonry，列表纵向。

**ARIA/键盘**
- toolbar/aria-orientation；每项 aria-pressed/aria-label；roving tabindex；←→/Home/End；Enter/Space；offline 可聚焦读屏；aria-live 状态。
- 长名 title/aria 全文；状态不靠颜色单独表达。

---

## 9. 待用户拍板

| # | 问题 | 倾向 |
|---|---|---|
| Q1 | “瀑布”是 masonry 还是纵向流动？ | 未确认前不实现 masonry |
| Q2 | 全部视图默认还是选当前工作区？ | 默认“全部”（用户要看不同工作区） |
| Q3 | 离线可看但拍板禁用，是否提供“启动/连接”入口？ | P0 只提示；P1 可 safe ensure |
| Q4 | 工作区条放状态筛选上方还是下方？ | 上方（当前） |
| Q5 | 长名上限 190px 是否合适？ | 是，title/aria 全文 |
| Q6 | 窄侧栏 <280px 是否仍单行滚动？ | 是 |





