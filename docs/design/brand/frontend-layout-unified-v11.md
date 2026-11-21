# 统一布局方案 v0.11：Activity 左栏 + Page 主区 + DecisionPage + 样例边界

> **任务**：task-177。用户指出前端还没有看到“修正后的 VS Code 布局方案”，要求把 v0.8 singleton、v0.9 Activity 左栏、v0.10 顶部展缩/Tooltip、拍板 Activity/DecisionPage、以及 dockview v2 的左右栏拖拽示意合并成**一份统一方案**，并明确哪些只是样例、未进产品。
> **状态**：**设计草案（v0.11），待用户拍板**。本文与 [`frontend-main-state.md`](frontend-main-state.md) §10.7 配套；不写 src、不改 App、未 commit。
> **读取源**：`frontend-main-state.md` v0.8/v0.9/v0.10 全文、`frontend-tooltip-hover-v1.md`、`decisions-board-mvp.md`、`.chorus/decisions.jsonl`、`src/daemon/http/decision-routes.ts`、`src/desktop/renderer/decisions-view.js`、`artifacts/design/vscode-layout-dnd-samples/dockview-sample-v2.html` 与其 README。
> **原型**：[`artifacts/design/layout-unified-v11/index.html`](../../../artifacts/design/layout-unified-v11/index.html)；截图同目录。

---

## 0. 一页结论（先看这个）

```
┌─ Window ────────────────────────────────────────────────────────────────┐
│ Topbar: workspace / 当前 screen / 连接 / FAKE 边界                      │
├──── Activity 48 ────┬─ Sidebar 308 ──────────┬─ Main: Empty/Single/Dual ─┤
│ [顶部 展缩按钮]     │ owner = activity       │  Page 是主区唯一页面单位   │
│ Workspace           │ workspace: Agents/files│  PageType:                │
│ 拍板 badge 22       │ decisions: D-xxxx 列表 │    file | agent |         │
│ Architecture        │ architecture: ws list  │    architecture | decision│
│ 数据/模型/Intent    │ data/model: 空态        │  Single: 一个 Page        │
│                     │ intent: 契约列表       │  Dual: 两个 Page（异类型）│
│                     │                        │  Contract: 全主区例外     │
└─────────────────────┴────────────────────────┴───────────────────────────┘
       │ Activity 点击 = 只切左栏，不改 MainState
       │ Sidebar 条目 = 有向触发（例如 D-xxxx → DecisionPage）
       │ 主区 Page = PageType singleton；同类型 tabs 只在 Page 内
```

**统一后的唯一推荐**
1. **Activity 栏 6 项**：Workspace、**拍板**、Architecture、数据、模型、Intent；顶部是 v0.10 的左栏展缩按钮；tooltip 全走 PRI-14。
2. **Activity 只切左栏**；**拍板不是 surface**，没有 `surface='decisions'`。
3. **DecisionPage 是普通 PageType**，与 File/Agent/Architecture 一样参与 Empty/Single/Dual；左栏列表点击才打开/聚焦它。
4. **PageType singleton**：每种类型最多一个 Page；DecisionPage 内允许多个 D-xxxx tabs（理由见 §2.4）。
5. **Contract 仍是唯一全主区 surface**；DecisionPage 与 Contract 互不替代。
6. **左右栏/底部整块拖拽（dockview v2）只是样例**：不是产品 P0 布局；产品布局仍是 Activity+Sidebar+Single/Dual，**未接入 dockview**。

---

## 1. IA：六个 Activity、唯一 Sidebar、Page 主区

### 1.1 Activity 顺序（推荐）

| # | Activity id | 图标/标签 | 左栏内容 | 主区变化 |
|---|---|---|---|---|
| 0 | （顶部按钮） | 展缩 chevron | 不占一个 Activity 项；展缩当前左栏 | 无 |
| 1 | `workspace` | Workspace | Agents / Files tabs | pages |
| 2 | `decisions` | **拍板**（badge 22；aria 说 13 阻塞） | D-xxxx 列表、阻塞/可后置、筛选、状态 | pages（不变；点条目才开 DecisionPage） |
| 3 | `architecture` | Architecture | workspace list | pages |
| 4 | `data` | 数据 | 空态 | pages（不变） |
| 5 | `model` | 模型 | 空态 | pages（不变） |
| 6 | `intent` | Intent | 契约列表/空态 | contract（唯一全主区例外） |

- 位置理由：拍板是跨 Workspace/Architecture/Data/Model/Intent 的用户动作；放在 Workspace 后能第一时间看到阻塞 badge，又不会改变现有 5 项相对顺序。
- 备选：复用 Workspace 的 sidebar 内嵌拍板；不推荐（会混淆 Workspace owner，阻塞提醒弱），只作为降级方案。

### 1.2 Activity / Sidebar / Page 三层职责

| 层 | 负责 | 不负责 |
|---|---|---|
| Activity | 选中哪个左栏 owner；badge；展缩按钮；tooltip | 打开页面、替换 MainState |
| Sidebar | 当前 owner 的列表/筛选/选中/scroll；条目的触发意图 | 维护全局 page/tab 状态 |
| MainState/Page | Empty/Single/Dual；PageType singleton；同类型 tabs；冷却/关闭/窄窗/恢复 | 左侧列表内容；Activity 选中 |

- `sidebar.owner === activity`（Contract 时强制 intent）；切 Activity 替换整个左栏，不串内容。
- 左栏各 Activity 的 `view`（filter/selected/scroll）独立；P0 仅内存。

---

## 2. 状态机总览

### 2.1 MainState

```text
Empty ──openPage──▶ Single(Page)
Single(P) ──same PageType tab──▶ Single(P + tab/focus)
Single(P) ──different PageType + canFitDual──▶ Dual(P, target, active=target)
Single(P) ──different PageType + !canFitDual──▶ Single(P) + toast（不替换 source）
Dual(L,R) ──same type in target──▶ Dual(target tab; active=target)
Dual(L,R) ──different type in target──▶ target cooling→saved→exiting → Dual(target=new Page)
Dual ──close Page/tab──▶ Single(remaining) | Empty
Dual ──容宽<900──▶ Single(active Page)；另一页 archive
Contract ⇄ pages：保留/恢复 MainState；Contract 期间主区不渲染 pages
```

- `canFitDual`：主区可用宽 ≥900px；每页 ≥320px。与 sidebar 展缩无关。
- PageType singleton：一个 MainState 中每种 PageType 最多一个 Page；同类型 tabs 只在该 Page 内；跨类型永不同栏。
- 源 Page 永不替换：任何触发只作用于另一侧/新建页；目标替换必须先 cooling→saved→exiting，旧 scene 进 archive。
- P0：MainState/scene 仅内存，不跨重启；archive ≤8 scene/8KB/64KB，恢复先拉数据+loading。

### 2.2 DecisionPage 状态机（v0.11 核心）

```text
Activity 拍板点击 ──▶ 只切 sidebar owner=decisions，MainState 不变
左栏 D-xxxx 行点击/Enter ──▶ openDecision(D)
  Empty                        → Single(DecisionPage[tabs:[D]])
  Single(DecisionPage)         → focus D if exists; else add tab (≤10)
  Single(P≠decision)+宽         → Dual(P, DecisionPage, active=decision); P 保留
  Single(P≠decision)+窄         → no-op + toast
  Dual(一侧有 DecisionPage)    → focus that side + add/focus tab
  Dual(两侧都无 DecisionPage)  → 对侧 cooling→saved→exiting → DecisionPage；源 active Page 保留
  transition != null           → no-op
关闭最后一个 decision tab       → Page 移除 → Single(另一页)/Empty
窄窗 Dual 容宽不足             → Single(active Page)；另一页 archive
```

- 列表点击是唯一入口；Activity 点击、badge 变化、后台刷新都不打开页面。
- 若 DecisionPage 已存在则聚焦它，不创建第二个（singleton）。
- 页面内多个 D-xxxx tabs；页签与左栏列表不同：列表仍是所有 pending 的入口，页面 tabs 只表示最近打开/比较的 D。
- `decision` tab 的 `identity = decision:<workspaceId>:<decisionId>`；Page identity=`decision:<workspaceId>`。
- 与 Contract：Contract 打开时隐去 pages 但保留 MainState/DecisionPage；关闭恢复；Contract 下点拍板 Activity 按 A6 先关 Contract、恢复 pages、再只切左栏，不自动开 D。

### 2.3 拍板列表 → 页面（用户流）

1. 用户在 Activity 点 **拍板**：只看到左栏列表，主区仍是当前 Page（保留）。
2. 左栏默认 `全部`，按阻塞/可后置分组；badge 22，stat 13/9；筛选/搜索/键盘上下移动。
3. 点击 `D-0001`（或 Enter）：若已有 DecisionPage → 聚焦 D-0001 tab；否则按 §2.2 打开/新建。
4. DecisionPage 内：summary/options/recommendation/risk/evidence；**选项（A/B/C + 自由填写同一 radio group）+ 单提交**（task-179/180，无独立 action 按钮）。A/B/C → choose/approve（不带 note）；自由填写 + 文本 → request_changes(note)；未选/空 → disabled；文本拒绝不伪造 reject；actor=user；失败不伪造。
5. 拍板成功：badge/列表更新；当前 tab 变只读已决，**不自动关闭**；用户可点下一条，或关闭 tab。
6. 关闭最后一个 decision tab：Page 消失，回 Single/Empty；左栏列表/筛选保留。
7. 刷新/重进：P0 页面/scene 仅内存，列表重新拉；不假装保持。

### 2.4 DecisionPage 多 tabs vs 单 D 单页（设计裁决）

**选择：singleton DecisionPage + 多 D-xxxx tabs（≤10）**。理由：
1. 用户需要横向比较 D-0001/D-0003/D-0005 的推荐/风险；单 D 单页会跨类型替换、丢失现场；
2. v0.8 已拍板“同类型 Page 内保留同类型 tabs”，decision 与 file/agent/architecture 同构，复用同一规则/测试/关闭逻辑；
3. 左栏列表仍是完整 22 条入口，页面 tabs 只承载“已打开/最近比较”的少量 D，不复制列表；
4. 反例：22 个 D 全部开 tab 会撑爆，所以上限 10 + toast；不自动淘汰（避免静默丢现场）。

---

## 3. 合并 v0.8 / v0.9 / v0.10 / v0.11 的规则

| 来源 | 保留的规则 | 在统一方案中的位置 |
|---|---|---|
| v0.8 | PageType singleton；同类型 tabs；Dual 双类型；source 永不替换；冷却/恢复；FilePage 多文件；Agent in-place | §2.1；DecisionPage 复用 |
| v0.9 | Activity/Sidebar owner；切 Activity 替换整个左栏；Contract ⇔ intent sidebar；A6 返回恢复；sidebar view 保留 | §1.2；§2.2 Contract |
| v0.10 | Activity bar 顶部展缩；折叠后切 Activity 保持折叠；窄窗 forced collapse；PRI-14 tooltip、无原生 title；P0 仅内存 | §1.1；全 profile |
| v0.11 | Activity 拍板；decisions sidebar owner；DecisionPage 普通 Page；多 D tabs；列表触发；无 surface decisions | §2.2/§2.3 |
| dockview v2 | 仅样例：整栏拖拽/四边停靠/Popout/JSON | **§4 样例边界，不进产品 P0** |

### 3.1 展缩/窄窗与 DecisionPage

- 顶部展缩只改 `sidebar.collapsed`；不改 `activity/sidebar.owner/MainState`。
- 折叠后点拍板：只切左栏 owner=decisions，保持折叠；展开显示拍板列表。
- 窄窗 `<900`：Activity forced collapse；DecisionPage 若当前 Single 则全宽可读；不可新建 Dual；已开 DecisionPage 若是 active 保留；另一页 archive。
- 拍板列表的筛选/选中在折叠/展开、Activity 切换内保留（P0 内存）。

### 3.2 Contract / Intent 边界

- Contract 仍是唯一 `surface='contract'`；Intent Activity 触发 Contract；拍板 Activity 不触发 surface。
- DecisionPage 与 Contract 可以同时存在（MainState 保留 + contract surface 覆盖主区）；关闭 Contract 恢复 DecisionPage。
- Intent Confirm 若产生 DecisionRecord，只通过 `/api/decisions` 进入拍板列表/DecisionPage；Contract 内不复制拍板详情。
- 拍板动作 actor=user；agent 只能创建/取消/等待，不能 resolve。resolve 只写用户 resolution 事实；materializer 可幂等写 config/journal，但自由文本不是自动指令，语义变更须新 proposal/Decision。

---

## 4. 样例边界（必须诚实）

| 能力 | 状态 | 位置/说明 |
|---|---|---|
| Activity 6 项（含拍板）/顶部展缩/PRI-14 tooltip | **设计，未实现** | 本文+v0.10/v0.11；真实 app 未接入 |
| DecisionPage / 拍板列表 / API 对齐 | **设计，未实现** | `decisions-board-mvp.md`；未改 src |
| 同类型 Page tabs / Dual / Contract | **已有设计规则，未实现** | v0.8/v0.9；真实 app 待 UI 任务 |
| dockview v2 左右栏整组拖拽、四边停靠、Popout、布局 JSON | **仅样例，不进产品 P0** | `artifacts/design/vscode-layout-dnd-samples/dockview-sample-v2.html`；第三方库，不是 Chorus 布局/状态机；未加依赖、未改 src |
| 自由布局/整栏浮动/多窗口 | **未设计为产品 P0/P1** | 需用户另行拍板；与 v0.8 MainState 的 Single/Dual 约束冲突，不能拿样例冒充产品 |

- 统一原型中的 **dockview v2 按钮只是跳转样例**，不是产品能力；样例会明确标 `FAKE/样例`。
- 原型只用 FAKE 数据，不调用 API；真实实现必须使用现有 decisions API，不伪造 resolved。
- 原型不是行为验收；L6 必须真实 app/回放。

---

## 5. 统一原型

- 路径：[`artifacts/design/layout-unified-v11/index.html`](../../../artifacts/design/layout-unified-v11/index.html)（file:// 可开）。
- 演示：
  - 顶部左栏展缩按钮（视觉；原型只切换 `collapsed` 样式）；
  - Activity 6 项，拍板 badge 22；点 Activity 只切左栏，不改主区；
  - 左侧拍板列表（D-0001/D-0003/D-0005…），点击打开/聚焦 DecisionPage；
  - 主区 Single/Dual 切换；Dual 展示 DecisionPage + AgentPage 两页；
  - DecisionPage tabs（D-0001/D-0003）+ 关闭 tab；状态提示；
  - “dockview v2 样例”按钮打开样例，标样例边界；
  - 顶部小字 IA 总览：Activity → Sidebar → MainState → PageType。
- 截图：`unified-dual.png`（Dual：DecisionPage + AgentPage）、`unified-single.png`（Single DecisionPage）、`unified-ia.png`（IA/状态总览）。
- 原型 README 列明与 app 差异；不替代 L6。

---

## 6. 待用户拍板

| # | 问题 | 设计倾向 |
|---|---|---|
| Q1 | Activity 位置：拍板第 2 项（Workspace 后）是否接受？ | 接受；备选为 Architecture 后 |
| Q2 | Activity 拍板只切左栏、列表点击才开页；是否确认？ | 确认；这是 v0.8 规则的直接应用 |
| Q3 | DecisionPage 多 D tabs（≤10） vs 单 D 单页？ | 多 tabs；理由 §2.4 |
| Q4 | Dual 两侧均无 DecisionPage 时，打开 D 替换对侧旧页（archive）是否接受？ | 接受；或不打开并 toast，请拍板 |
| Q5 | 拍板成功后当前 tab 保留只读 vs 自动关闭？ | 保留只读，避免丢失上下文 |
| Q6 | 是否把 dockview 整栏拖拽列入 P1/P2 产品规划？ | 目前只作样例，不进 P0；需另行立项评估与 MainState 的冲突 |
| Q7 | Activity badge 显示 22 总数、sidebar 显示 13/9；是否确认？ | 确认 |
| Q8 | 是否保留 `拍板` 左栏的历史筛选，不单独做 History 页面？ | 保留筛选 |


