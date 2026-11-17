# ADR-0010：Chorus MVP 桌面壳与常驻工作区

> **状态**：提议（proposed，2026-11-17），待用户确认。
> **用途**：确定 Chorus MVP 的桌面壳路线、常驻工作区模型、团队迁移方式与品牌替换要求；回答「从零做壳 / 拆 DSH 组件 / 改装 DSH」的权衡。
> **目标读者**：用户、Lead、dev-implementer、后续桌面壳/前端负责人。
> **关联**：[`0004-cluster-native-orchestrator.md`](0004-cluster-native-orchestrator.md)、[`0006-bootstrap-development.md`](0006-bootstrap-development.md)、[`0007-leader-capabilities.md`](0007-leader-capabilities.md)、[`../conventions/lexicon.md`](../conventions/lexicon.md)。

## 1. 目标（用户原话转写）

1. Chorus MVP 里，**Chorus 项目本身作为常驻项目工作区**；团队迁移进去；之后用户在 MVP 窗口里下指令。
2. 桌面壳先用 **dev 态**：web 打端口 + 程序窗口；打包态以后再说。
3. 必须替换**程序图标和名称**，让用户能和 DSH 区分。
4. 桌面壳路线三选一：从零开发 / 拆 DSH 组件 / 在 DSH 上改装；要求给出权衡分析。

## 2. 结论（先给建议）

**推荐：自建薄壳（Electron dev shell）+ Chorus 自己的 web UI + DSH SDK 作为 headless agent runtime；不 fork DSH 的桌面壳。**

- Chorus 拥有：窗口、品牌、工作区、团队编制、任务板、事件、审批、报告；
- DSH 只作为「个体 agent 的运行时」：通过 `@deepseek-ai/dsh-sdk-client` 启动 session，不把 DSH 的 Agent Teams/UI 当产品组织模型；
- 开发期可以保留 DSH Web GUI 作为**调试窗口**，但产品窗口必须是 Chorus 自己的，名称/图标独立。

## 3. 三条路线权衡

| 维度 | A. 从零自建薄壳（推荐） | B. 拆 DSH 组件复用 | C. 在 DSH 上改装/换皮 |
|---|---|---|---|
| 首个可用 MVP 速度 | 中 | 中–慢（拆解+适配） | 快 |
| 产品身份/品牌 | 高（完全可控） | 中（残留 DSH 结构） | 低–中（容易像 DSH 换皮） |
| 与 C' 架构契合 | 高（Chorus 拥有调度/团队） | 中（被 DSH 组件边界牵引） | 低（组织语义仍是 DSH 的） |
| DSH 耦合 | 低（只依赖 SDK 契约） | 高（内部包/私有 API） | 很高（fork 后要跟上游） |
| 升级/维护 | 中（自己维护 UI） | 高（拆件常随上游变） | 很高（长期维护 fork） |
| 后续打包 | 中（Electron 打包成熟） | 中 | 中 |
| 主要风险 | UI 工作量/范围膨胀 | 拆不干净、隐藏耦合 | 变成“DSH 换皮”，产品路线被宿主限制 |

**为什么不是 C（最快）**：
- DSH 是 MIT（已核对 GitHub 仓库 license=MIT），法律上可改；但它的价值是「一切皆插件」的宿主，Chorus 的产品语义（团队/任务/机制/报告）与 DSH 的 Agent Teams/插件 UI 不同；
- 换皮只能快速得到“像 IDE 的聊天窗”，但任务板、团队编制、审批、研发过程指标仍要另做，最后变成“DSH 壳 + Chorus 内嵌”；
- 上游更新、插件兼容、品牌残留会持续消耗；违背“不能照搬 DSH”的原则。

**为什么不是 B（拆件）**：
- 拆 DSH 的 web/electron 组件需要跟随其内部包边界与构建链；MVP 阶段这是把宿主复杂度搬进产品；
- 若确实需要现成 UI 组件，优先**按 MIT 选单个通用组件**（如编辑器/终端），不做整壳拆解。

**为什么 A 可接受**：
- MVP 只需要 5 个界面：工作区、团队、任务板、指令/对话、事件/报告；不需要复制 DSH 的全部 IDE 能力；
- 壳很薄：Electron 主进程只负责窗口、菜单、图标、加载本地 web；业务全在 Chorus daemon；
- 后续打包 Electron 成熟；dev 态就是 `vite dev server + Electron loadURL`。

## 4. MVP 架构（建议）

```text
Electron dev shell（Chorus 窗口，dev 态）
        │ loadURL http://127.0.0.1:<port>
        ▼
Chorus Web UI（Vite + TS/React 或轻量 DOM）
        │ HTTP / WebSocket
        ▼
Chorus daemon（Node/TS，产品核心）
  ├─ Workspace registry（Chorus 项目 = 常驻工作区）
  ├─ Team roster（Lead / implementer / reviewer / docs…）
  ├─ Task board（复用 B0-1 持久任务板）
  ├─ Scheduler / sessions（DSH SDK headless）
  ├─ Event log / reports / approvals
  └─ DSH runtime（仅 agent 执行器）
```

**MVP 界面（最小 5 屏）**：

1. **Workspace**：常驻工作区列表；首个固定为 `chorus`（路径 = 本仓库）；
2. **Team**：成员、角色、写域、状态；
3. **Tasks**：任务板（ready/in_progress/completed）、证据、claim/complete；
4. **Command**：用户对 Lead 下指令（自然语言 + 结构化任务创建）；显示当前 run/session；
5. **Timeline/Report**：事件流、审批请求、报告链接。

**技术选型**：

- 壳：**Electron**（团队 TS/Node 熟悉；dev 态 loadURL；后续 electron-builder 打包；图标/名称/`appId` 可控）。Tauri 暂不推荐（Rust 栈、MVP 收益低）。
- UI：优先 **Vite + TypeScript**；是否 React 可在 S1 决定，若用 React 需在 `pnpm-workspace` 增加前端包并更新目录契约。
- daemon：Node/TS，复用现有 `src/`（任务板/事件/报告），新增 HTTP/WS 层。
- 运行时：`@deepseek-ai/dsh-sdk-client`（MIT）启动 headless session；不嵌入 DSH UI。

## 5. 常驻工作区与团队迁移

**工作区模型（MVP 先单工作区）**：

- Workspace id：`chorus`；root：`D:\AAA_Project\Chorus`（可配置）；
- 工作区状态：`.chorus/`（任务板、事件、团队、运行记录）；
- 用户指令入口：Command 屏 → Lead session；所有任务/审批/证据落 `.chorus/`；
- 先不做多项目切换；接口预留 `workspaceId`，B3 再扩展。

**迁移步骤**：

1. **冻结** DSH 过渡团队：不再 spawn 新成员，现有成员收尾；
2. **导出**：任务板（`task-1..9`）、`team/dispatch-log.jsonl`、记忆卡、评审文件、当前任务状态；
3. **建工作区**：Chorus daemon 注册 `chorus` 工作区；导入任务/团队编制/历史事件；
4. **重建会话**：用 DSH SDK 在 Chorus 内为每个角色创建 session，注入记忆卡/任务 brief；不等同“搬进程”，而是搬**控制面与状态**；
5. **切换**：用户在 Chorus 窗口下指令；DSH Agent Teams 只作为开发期临时工具；
6. **验收**：任务板/事件/证据/审批/角色在 Chorus 侧可见；旧 DSH 任务板不再作为真相源。

## 6. 品牌替换（硬性验收）

- 应用名：**Chorus**（窗口标题、任务栏、关于页；`productName: Chorus`，`appId: ai.chorus.desktop`）；
- 图标：独立于 DSH 的 Chorus 图标（建议“多节点环形/声部汇聚”图形；颜色避开 DSH 品牌色）；至少 `.ico`（Windows）+ `.png`；dev 窗口和打包应用都用它；
- 不得在 Chorus 产品窗口显示 DSH 名称/图标；DSH 只允许出现在日志/设置里的“运行时”说明；
- 验收：Alt-Tab、任务栏、窗口标题、关于页四处都能一眼区分 Chorus 与 DSH。

## 7. 分阶段任务

| 阶段 | 内容 | 验收 |
|---|---|---|
| S0 | 本 ADR + 壳选型确认；生成 Chorus 图标草案 | 用户确认路线/名称/图标方向 |
| S1 | Electron dev shell + Vite web 骨架 + Chorus 名称/图标；打开窗口 | 窗口标题/任务栏/关于页为 Chorus |
| S2 | daemon + workspace `chorus` + 团队/任务/指令/事件 5 屏 | 用户可在 Chorus 窗口创建/查看任务 |
| S3 | 团队迁移：导入任务/记忆卡，重建 DSH sessions | 用户下指令由 Chorus 内团队执行；旧 DSH 停用 |
| S4 | 打包态（后续） | 安装包/图标/签名 |

## 8. 开放问题（待用户确认）

1. 壳路线：是否采纳 **A 自建薄壳**（推荐）？还是先 C 快速换皮、后续再换？
2. 名称是否就用 **Chorus**（还是 Chorus Studio / Chorus MVP）？
3. 图标方向：多节点环形、声部汇聚、字母 C 变体——选一个；是否要我先生成 2–3 个草案？
4. UI 技术：React 还是轻量 DOM（影响依赖与目录契约）。
5. 迁移验收：是否要求“用户在新窗口下第一条指令”作为迁移完成门槛？
