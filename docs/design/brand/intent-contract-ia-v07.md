# Intent Contract: MainState v0.7 IA/状态机调整（task-144）

> **状态**：`confirmed`（用户已确认；可进入 UI-47 实现；Intent Confirm 业务语义仍归 product-architect）。
> **contract_id**：`mainstate-ia-v07`
> **版本**：v1.0（confirmed）
> **confirmed_at**：2026-11-20T17:00:48+08:00（Asia/Shanghai）
> **confirmed_by**：用户
> **confirmation_quote**：`可以`
> **contract_sha256**：见 §12（v1.0 正文哈希）
> **owner**：design-lead（仅前端呈现/视觉/交互与 MainState 控件状态机；**Intent Confirm 的业务事件/权限/存储/状态事实源等由 product-architect 负责**）
> **边界**：只写 `docs/design/brand/` 与 `artifacts/design/`；不写 src，不 commit；与 product-architect 冲突只记录，不自行改业务语义。
> **原话来源**：task-144 Lead 转述用户最新前端 IA/状态机要求（2026-11-20）；A1–A7 于 task-145 由用户确认“可以”。

## 1. 原话/需求矩阵（转述，不改写）

| 来源 | 需求原文/转述 | 意图推断 | 置信度 | 未决 |
|---|---|---|---|---|
| task-144 #1 | “Intent Contract 不再用右侧抽屉，左栏 IC 触发后占满整个主区” | Contract 从覆盖层变为**主区全宽表面**；不是 Page 内抽屉 | high | 关闭/返回、侧栏是否保留 |
| task-144 #2 | “取消一个 Agent 页显示多个 agent；AgentPage 只绑定一个 agent；页签改为该 agent 的不同详情页签” | AgentPage 单 agent；tabs = detail tabs（概览/会话/文件引用等），不再多 agent tabs | high | 具体 detail tab 集合 |
| task-144 #3 | “文件树直接显示 Chorus 当前工作区；active agent 属于别的 workspace 时跟随该 workspace” | File tree root 由 workspace context 决定；active AgentPage 的 workspace 优先 | high | 切到 File/Architecture / 手动切 workspace 时如何回退 |
| task-144 #4 | “重新抽象文件树/Agent 切换与主区页面的对应关系；更新 MainState v0.7” | 导航/替换规则需按 identity 重新定义，不只是 type | high | 多文件/多架构页签是否保留 |
| task-144 #5 | “保留源页面不替换等规则；评估并取消同类型多 agent tabs” | 源保护不变；Agent 多 tabs 取消；其他类型评估 | high | File/Architecture 是否保留页内多 tabs |
| task-144 #6 | “先出 Intent Contract + HTML 原型/截图，不写 src/业务文档，不 commit” | 先对齐 UI/IA，再实现 | high | 用户确认门 |

## 2. 目标（用户可观察）

1. 点最左栏 `IC` 后，Intent Contract **占满主区**；关闭后回到打开前的页面布局（不丢页面）。
2. AgentPage 只显示一个 agent；页签是该 agent 的详情视图（不是多个 agent）。
3. 文件树默认显示 Chorus 当前工作区；active Agent 属于其他 workspace 时，文件树切到该 agent 的 workspace。
4. 文件树点击、Agent 切换、工作区切换与主区页面的对应关系明确；源页面不被替换。
5. 保留 Dual/冷却/替换/关闭/窄窗/scene restore 既有语义；取消多 agent 页签。
6. 先给出可点击原型与截图，用户确认后才进入实现。

## 3. 非目标

- 不定义 Intent Confirm 的业务事件模型、权限、审计/幂等/存储（product-architect 拥有）。
- 不实现生产代码、不改 src、不 commit。
- 不决定工作区/权限/文件索引后端细节；只定义前端 IA/状态机。
- 不把原型当 L6/已实现。

## 4. 术语

| 术语 | 定义 | 禁用/易混 |
|---|---|---|
| **Page** | 主区一个分页面单位，类型 File/Agent/Architecture | 不再用 region 作为页面 |
| **MainState** | 页面布局状态：Empty/Single/Dual | 不把 Intent Contract 当 Page |
| **Surface** | 主区当前表面：`pages` 或 `contract`；contract 全宽占主区，pages 保留在 returnTo | 不是右侧抽屉 |
| **AgentPage** | 单 agent 页面；identity=`agent:<id>`；tabs 是该 agent 的 detail tabs | 禁止多 agent tabs |
| **DetailTab** | Agent 详情页签：概览/会话/文件引用（暂定） | 不是 agent 列表 |
| **WorkspaceContext** | 当前工作区 + active agent workspace 的派生 | 文件树 root 来源 |
| **fileTreeWorkspaceId** | 文件树显示的工作区：active Agent workspace 优先，否则 currentWorkspaceId | 不写死 Chorus |
| **source page** | 触发源页面；永不替换 | 目标页才替换 |

## 5. 颗粒度与交付物

- **G2 交互 + G3 视觉**：Intent Contract、状态表、可点击 HTML 原型、Edge 截图。
- 交付：本 Intent Contract、`frontend-main-state.md` v0.7、`artifacts/design/main-state-v07/index.html` + README + 截图。
- 明确不交付：生产 src、product-architect 业务规范、最终确认 UI 形态。

## 6. 状态机摘要（v0.7，详见 MainState v0.7）

```text
Surface = pages | contract
  pages:   MainState = Empty | Single(Page) | Dual(left,right,activeSide)
  contract: 全宽主区，保留 returnTo MainState；关闭恢复
```

- 左栏 IC：`pages → contract`；返回：`contract → pages(returnTo)`；不替换页面。
- Page 类型：File/Agent/Architecture。
- **AgentPage**：单 agent；tabs=detail tabs（概览/会话/文件引用）；无多 agent tabs。
- **FilePage**：保留同 workspace 多文件 tabs（A4 已确认）。
- **ArchitecturePage**：单 workspace（A5 已确认）。
- 触发规则按 **type + identity**：
  - 目标页可承载同 identity → 聚焦/加页内 tab；
  - Agent 不同 identity → 不能加 tab：Dual 则替换目标页；Single 可承载则建 Dual，否则 no-op；**源不替换**；
  - File 同 workspace 多文件 → 目标 FilePage 加 tab；
  - 目标类型不同 → 目标页 cooling→saved→exiting→replaced（既有规则）。
- 文件树：`fileTreeWorkspaceId = activeAgent?.workspaceId ?? currentWorkspaceId`；Agent workspace 为 shared/null → fallback current。
- 文件树点文件 → 以该 workspace 触发 FilePage；源页面按上述规则保留。
- 窄窗/关闭/scene 规则沿用 v0.6。

## 7. 已拍板 A1–A7（task-145，用户原话“可以”）

| ID | 问题 | 选项 | 最终决定 | 影响 | 状态 |
|---|---|---|---|---|---|
| A1 | Agent detail tabs 具体集合 | 概览/会话/文件引用；或再加任务/设置 | **概览 / 会话 / 文件引用 3 个** | AgentPage 信息架构 | 已确认 |
| A2 | active Agent 离开后文件树回退 | 回到 current / 保持最后 agent workspace | **回到 currentWorkspace**（Agent 离开即恢复） | 文件树可预期性 | 已确认 |
| A3 | 手动切 workspace 与 active Agent 异 workspace 冲突 | Agent workspace 优先 / 手动覆盖 | **Agent workspace 优先，直到 Agent 失活；冲突需显式提示** | 文件树 root | 已确认 |
| A4 | FilePage 是否保留多文件 tabs | 保留 / 单文件 | **保留同 workspace 多文件 tabs** | 多文件工作流 | 已确认 |
| A5 | ArchitecturePage 多 workspace tabs | 保留 / 单 workspace | **单 workspace** | 架构切换 | 已确认 |
| A6 | Contract 打开时侧栏/导航 | 禁用页面导航 / 可导航并自动关闭 contract | **侧栏可见；页面导航先返回 pages 再导航** | 操作连续性 | 已确认 |
| A7 | Agent 无 workspace/shared 时文件树 | currentWorkspace / 空 | **currentWorkspace fallback** | 共享 agent | 已确认 |

## 8. 验收场景

| 场景 | 预期 | 证据 |
|---|---|---|
| 左栏 IC | 主区全宽 Intent Contract；页面不丢；返回恢复原 Single/Dual | 截图/点击 |
| AgentPage | 只显示一个 agent；tabs=概览/会话/文件引用 | 截图 |
| 选另一个 Agent（Single） | 可承载→Dual，源 Agent 保留；不可承载→no-op；不新增 agent tab | 状态检查 |
| 选另一个 Agent（Dual） | 目标侧替换为新 Agent；源侧不变；无多 agent tab | 状态检查 |
| 文件树跟随 | active Atlas agent → 文件树显示 Atlas；回到 Chorus/其他页 → Chorus | 截图 |
| 文件树点文件 | 目标 FilePage 以对应 workspace 打开；源页面不替换 | 状态检查 |
| Contract 关闭 | 恢复打开前 MainState 和 activeSide | 截图 |
| 窄窗/关闭/scene | 沿用 v0.6 规则 | 回归 |

## 9. 失败/空态/边界

- 无 active agent：文件树 currentWorkspace。
- Agent workspace 不存在/无权限：文件树显示空态 + 错误提示；不伪造文件。
- Contract 无契约：空态“暂无 Intent Contract”，返回按钮。
- Contract 打开时 window 窄：仍全宽；Contract 内部自适应。
- 无文件/空工作区：文件树空态。
- 单页不可承载 Dual：Agent 切换 no-op toast；源页面保留。

## 10. 明确不做

- 不做 Intent Confirm 业务事件/状态/权限/审计/存储。
- 不做真实文件系统/daemon/API。
- 不做生产组件/测试/提交。
- A1–A7 已确认；原型按已确认规则实现，不把未确认项写成最终规则。

## 11. 变更记录

| 版本 | 日期 | 变更 | 确认 |
|---|---|---|---|
| v0.1 | 2026-11-20 | task-144 首版 Intent Contract（draft）；A1–A7 待确认 | 未确认 |
| **v1.0** | 2026-11-20 | task-145：A1–A7 全部按推荐确认（用户原话“可以”）；status=confirmed；记录 confirmed_at/by/quote/hash | 已确认 |

## 12. 确认记录

| 字段 | 值 |
|---|---|
| contract_id | `mainstate-ia-v07` |
| version | `v1.0` |
| status | `confirmed` |
| confirmed_at | `2026-11-20T17:00:48+08:00`（Asia/Shanghai） |
| confirmed_by | 用户 |
| confirmation_quote | `可以` |
| contract_sha256 | `5210f3314334a46e1505722a29a9c18af90ea2538a9364c2f54886b71a7fe8b2` |
| hash_scope | v1.0 正文 §1–§11（UTF-8，不含本 §12 确认记录） |
| 决策 | A1–A7 全部按推荐，见 §7 |
| 实施门禁 | UI-47 起可派；Intent Confirm 业务事件/权限/审计/存储仍归 product-architect |

> 确认事件来源：task-145 Lead 转述用户“可以”。本文件是 design-lead 的 UI/IA Intent Contract；不替代 product-architect 的业务规格。
