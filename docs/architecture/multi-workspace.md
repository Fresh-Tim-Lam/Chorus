# 多工作区架构：注册表、切换语义与 daemon 生命周期

> **状态**：架构方案（proposed，2026-11-19），**只设计不实现**；P0 为单活跃工作区（一个窗口一个 workspace），P1 再评估常驻多 daemon/多窗口。本文如实标注未验证项。
> **用途**：回答“Chorus 如何从单工作区 label 升级为多工作区切换”：工作区注册表存哪/字段/权限/损坏恢复；切换时 daemon 生命周期（每工作区一 daemon vs 停旧启新 vs 单 daemon 多 context）；切换语义（Sessions/Decisions/Tasks/Files/Team/跨工作区历史/失败态）；添加/移除/最近列表；API 契约是否扩展；P0/P1 切分与回滚。
> **目标读者**：Lead、dev-implementer、design-lead（task-80 VS Code shell/workspace switcher）、daemon owner、评审员、用户。
> **关联**：[`overview.md`](overview.md)（运行态事实）、[`../design/brand/frontend-shell-vscode.md`](../design/brand/frontend-shell-vscode.md)（task-80：7 nav / topbar workspace switcher / 切换 UI 语义）、[`../design/0020-layered-memory-and-slow-leader-guidance.md`](../design/0020-layered-memory-and-slow-leader-guidance.md)（记忆分层/指针索引）、[`../design/0012-self-iteration-and-daemon-lifetime.md`](../design/0012-self-iteration-and-daemon-lifetime.md)（壳/daemon 生命周期原则）、[`../../src/daemon/README.md`](../../src/daemon/README.md)、[`../../src/desktop/README.md`](../../src/desktop/README.md)、[`../../src/desktop/renderer/README.md`](../../src/desktop/renderer/README.md)、[`../../todo/plan.md`](../../todo/plan.md)（D 编号由 Lead 补登）。

## 1. 结论摘要（先给答案）

1. **注册表**：新增**应用级** `workspaces.json`（`chorus/workspaces/v1`），存于 Electron `app.getPath('userData')`（或 `CHORUS_APP_DATA` 覆盖），**不存**在各工作区 `.chorus/` 里（否则无法枚举/切换）；只存 id/绝对 root/显示名/最近打开/种类/缓存元数据，**不存** key/token/env。原子写 + 备份 + 损坏隔离恢复；对 UI/agent 只给**显示名 + 脱敏路径标签**，完整绝对路径仅主进程/daemon 本地使用。
2. **daemon 生命周期**：P0 采用 **“切换时停旧 daemon → ensure 新 daemon”**（单活跃），因为现有 `--ensure`/drain/stop/supervisor 已验证、隔离清楚；**每工作区常驻多 daemon**（A）留 P1（可快速切换/后台任务连续，但并发/端口/资源未验证）；**单 daemon 多 workspace context**（C）需要 daemon 大改，不选。
3. **切换语义**：一个窗口同一时刻只显示一个工作区（P0）；Sessions/Decisions/Tasks/Files/Team/Timeline 数据源 = 当前活跃 daemon 的 workspace root；跨工作区历史不合并（各自 `.chorus/` 独立）；**有 running/queued/active 任务时阻止切换**（task-80 Q2 已定，P0 不提供强制切换，保证不丢任务）；pending 决策不阻止切换（持久化，回来可继续，可能过期）；目标失败/离线/目录被删时保留旧连接并显示明确错误，不白屏、不假装切换成功。
4. **API**：P0 **不在 daemon 加 `/api/workspaces`**；注册/切换属于**控制面**，放 Electron 主进程 + preload IPC；daemon 数据面 `/api/*` 保持“当前工作区”契约不变（`/api/state` 只做 additive 字段与后续脱敏）。
5. **先决条件（当前代码不满足，必须做）**：daemon 目前默认把 `rendererDir/assetsDir` 放在 workspace root 下，并用 `rendererDir` 上溯推断数据 root；多工作区必须**分离 app root（代码/渲染资源）与 workspace root（数据/文件）**，否则任意工作区都会起不来或绑错数据根。另有 Electron `userData` 被写进仓库 `.chorus/`、缺少单实例锁等问题。
6. **未验证**：多 daemon 并发、switch orchestration（停→起→watchdog 重绑→load）、跨工作区队列恢复、用户级 profile 迁移、Windows 路径规范化等，见 §10。

## 2. 现状事实（只读核验，2026-11-19）

| 事实 | 证据（workspace 相对） |
|---|---|
| 壳把**仓库根**硬编码为唯一工作区：`APP_ROOT = dist/desktop/../..`、`WORKSPACE_ID='chorus'`；窗口加载该 root 的 daemon URL | `src/desktop/main.ts` |
| 壳启动即 `ensureDaemon`/watchdog；`DesktopAppOptions.appRoot` 同时充当 workspaceRoot | `src/desktop/daemon-session.ts`、`src/desktop/main.ts` |
| Electron `userData` 被指向**仓库内** `.chorus/desktop/profile`（不是应用级目录） | `src/desktop/main.ts` |
| daemon 支持 `--workspace-root`、`--workspace-id`、`--app-id`、`--port`、`--drain-timeout`；默认 root = `process.cwd()` | `src/daemon/main.ts`、`src/daemon/daemon-spawn.ts` |
| daemon 状态/命令/决策/队列/session/批注都落在**该 root 的 `.chorus/`**：`daemon/`、`commands.jsonl`、`command-results.jsonl`、`commands.lock`、`decisions.jsonl`、`runtime/`、`dev-annotations.jsonl`、`tasks/board.jsonl`、`metrics/events.jsonl`、`workspace.json` | `src/daemon/*.ts`、`.chorus/` 目录约定 |
| 单实例语义是**按 root** 的：`detectDaemon(root)` 读该 root 的 `chorusd.json`；`ensureDaemon(root)` 复用健康 daemon，并校验 `info.workspaceRoot === resolve(root)`；不同 root 的 daemon 互不可见 | `src/daemon/daemon-control.ts` |
| 端口默认 5178，被占用时自动递增（最多 20 次）；每个 daemon 记录自己的实际 port/url | `src/desktop/dev-server.ts`、`src/daemon/daemon-control.ts` |
| supervisor/锁/计划停止都按 root 落 `.chorus/daemon/`；supervisor 的 daemon 脚本默认 `${workspaceRoot}/dist/daemon/main.js` | `scripts/chorusd-supervisor.mjs`、`src/daemon/supervisor-control.ts` |
| daemon 数据层 `createDaemonApi({rootDir})` 所有 store 绑定单一 root；`startDevServer` 未显式传 workspaceRoot 时用 `rendererDir` 上溯推断（daemon main 当前未传） | `src/daemon/api.ts`、`src/desktop/dev-server.ts`、`src/daemon/main.ts` |
| `/api/state` 返回 `{appName, appId, version, workspaceId, workspaceRoot, platform, port}`；landing 页注入 `__CHORUS_STATE__` | `src/desktop/dev-server.ts` |
| `/api/*` 全部是当前 workspace 的数据视图（workspace/tasks/team/timeline/commands/runtime/decisions/dev-annotations），无 workspace 维度参数 | `src/daemon/README.md`、`src/daemon/api.ts` |
| 渲染器侧栏写死 `MVP 常驻工作区 chorus`；smoke/单测断言该文案与 6 nav | `src/desktop/renderer/index.html`、`tests/unit/desktop-renderer.test.ts`、`tests/unit/desktop-dev-server.test.ts` |
| 当前导航为 6 nav（Workspace/Decisions/Team/Tasks/Sessions/Timeline）；Files 是 Workspace 内模式；**task-80 已定 P0 改 7 nav + Files 顶级**（UI-21），本文只保证数据面/切换契约不变 | `src/desktop/renderer/README.md`、`../design/brand/frontend-shell-vscode.md` |
| `.chorus/workspace.json` 是**每工作区**元数据（id/name/team），缺失时 store 回退默认 `id=chorus/name=Chorus` | `src/daemon/workspace-store.ts`、`.chorus/workspace.json` |
| 仓库内**没有**工作区注册表/最近列表/切换 IPC；Electron 未调用 `requestSingleInstanceLock` | 代码检索（`src/desktop/`、`src/daemon/`） |

## 3. 需求与非目标

**目标**

1. 支持“添加/最近/切换/移除”多个工作区，切换后各屏数据源正确、状态可见；
2. 明确 daemon 生命周期与切换失败/中断语义，**不丢**运行结果与 pending 决策；
3. 注册表可靠（原子写/损坏恢复/去重/迁移），不泄漏 secrets 与不必要的绝对路径；
4. 不破坏现有单工作区 API/验收；P0 可回滚到单工作区；
5. 与 task-80 的 VS Code shell/workspace switcher 对齐，不替它做视觉决策。

**非目标（P0）**

- 不做多窗口同时看两个工作区、不做跨工作区会话/任务合并视图；
- 不做每工作区常驻多 daemon（P1 评估）；
- 不做“单 daemon 多 workspace context”内核重构；
- 不做工作区文件删除/移动/重命名（移除只删注册项）；
- 不做账号/多用户/远端工作区（SSH、容器）——P2 另议；
- 不自动初始化任意目录为 Chorus 工作区（P1 可提供显式初始化）。

## 4. 工作区注册表

### 4.1 存储位置（三选一对比）

| 方案 | 优点 | 缺点 | 结论 |
|---|---|---|---|
| **应用级 userData** `app.getPath('userData')/workspaces.json`（默认 `%APPDATA%\Chorus\`；可用 `CHORUS_APP_DATA` 覆盖） | 与 app 生命周期一致；不依赖某个 workspace；可随 app 备份/清理；权限属当前用户 | 需要把当前**写进仓库**的 userData 迁回应用级；打包/开发两态路径不同 | **P0 采用** |
| 每工作区 `.chorus/workspace.json` 扩展 | 随仓库走、可 review | 无法在“尚未打开”时枚举；切到新工作区前读不到；多工作区列表不可能 | ❌ 只保留为**工作区自身元数据**，不是注册表 |
| 用户 home `~/.chorus/workspaces.json` | 不依赖 Electron；CLI 可共用 | 与 Electron 约定分离；Windows 路径/权限不一；新工具面 | P1 如需 CLI 再抽公共库，P0 不做 |

**P0 迁移**：当前 `USER_DATA_DIR = repo/.chorus/desktop/profile` 是“每仓库一份”的 dev profile，放注册表会被绑死到某个仓库。方案：新增应用级数据目录（Electron `app.getPath('userData')` 或 `CHORUS_APP_DATA`），注册表放 `workspaces.json`；仓库内 `.chorus/desktop/profile` 仅作为 dev 可选的 profile 覆盖（若继续使用，需明确“不能把注册表放这里”）。首次启动自动注册当前仓库 root 并设为 active，保证老用户升级后仍直接可用。

### 4.2 文件 schema

```jsonc
{
  "schema": "chorus/workspaces/v1",
  "version": 1,
  "activeId": "ws_7f3a2c",           // 最近一次激活的工作区；启动恢复用
  "updatedAt": "2026-11-19T16:30:00+08:00",
  "workspaces": [
    {
      "id": "ws_7f3a2c",            // 注册项 id（生成，不随路径变）
      "root": "D:\\…\\Projects\\chorus", // 绝对路径；仅在主进程/本地使用（见 4.5）
      "displayName": "chorus",       // 目录 basename 或 .chorus/workspace.json.name
      "kind": "chorus",              // chorus | plain | unknown（是否已有 .chorus/workspace.json）
      "meta": {                      // 缓存，非权威；用于列表显示，打开后由 daemon 校正
        "workspaceId": "chorus",     // .chorus/workspace.json.id
        "name": "Chorus",
        "status": "active"
      },
      "addedAt": "2026-11-19T15:00:00+08:00",
      "lastOpenedAt": "2026-11-19T16:30:00+08:00",
      "lastSeenVersion": "0.1.0"     // 上次打开时的 app 版本（迁移/兼容提示用）
    }
  ]
}
```

**字段规则**：

- 不存 daemon 的 port/pid/url（易过期）；daemon 状态以 `.chorus/daemon/chorusd.json` 为权威，列表只显示“离线/在线”实时探测结果；
- 不存用户凭据、`.env`、token、API key、模型配置；不存命令/决策/文件内容；
- `root` 必须为规范化绝对路径（Windows 大小写/分隔符统一，见 4.4）；
- `meta` 可过期，UI 必须容忍（打开后 daemon 返回真实 workspace 元数据）。

### 4.3 校验与去重

**添加时校验**（主进程执行，禁止渲染器直接任意路径）：

1. 路径存在、是目录、可读；`stat` 不跟随危险符号链接（P1 再细化）；
2. 规范化：`realpath` + Windows 大小写不敏感 + 统一分隔符；拒绝空/根目录（如 `C:\`）与 UNC 网络路径（P1 再评估，P0 给明确提示）；
3. 去重：规范化 root 已注册 → 不新增，更新 `lastOpenedAt` 并激活（提示“已存在”）；
4. 种类检测：`.chorus/workspace.json` 存在且可解析 → `kind=chorus`（读取 `id/name` 进 `meta`）；无 `.chorus/` → `kind=plain`（P0 允许添加但功能受限：Files 只读、其余屏空态；不自动 init）；
5. 同一 `meta.workspaceId` 出现在不同 root（仓库副本）→ 允许添加但列表标“同名工作区”，避免误认（不自动合并）；
6. 写注册表采用**锁内重读**：主进程内单写者 + 原子替换；多实例由单实例锁禁止（见 5.7）。

### 4.4 损坏恢复与迁移

- **原子写**：`workspaces.json.tmp` → fsync/rename；每次成功写保留 `.bak`（上一版）；
- **读取校验**：schema/version/字段类型；未知 version 只读不写（提示升级）；
- **损坏**：JSON 解析失败或 schema 不符 → 将原文件重命名为 `workspaces.json.corrupt-<ts>`，尝试 `.bak`；都失败则从“当前/最近一次已知 root”重建最小注册表（不猜其他路径）；事件写应用日志（不写用户目录内容）；
- **迁移**：v1→vN 逐步迁移，缺字段补默认；`activeId` 指向不存在项 → 回退最近 `lastOpenedAt`；均无 → 空状态（引导添加）；
- **启动恢复**：按 `activeId` 尝试 `ensureDaemon`；失败则显示“上次工作区不可用（离线/已删除）”，提供重试/选择其他/移除；不自动删注册项；
- **并发**：应用单实例锁 + 主进程串行化写队列；渲染器只发 IPC，不直接写文件。

### 4.5 路径与 secret 暴露边界

| 读者 | 允许看到 | 不允许 |
|---|---|---|
| **渲染器/UI** | `displayName`、`workspaceId`、`rootLabel`（如 `…\Projects\chorus`，盘符+末两级脱敏）、`kind`、`lastOpenedAt`、missing/offline 状态 | 完整绝对路径（P0 默认不返回；P1 可“显示路径”显式操作）、任何 key/token、其他工作区命令/文件内容 |
| **Agent/HTTP API 调用方** | 当前工作区 `workspaceId/name/status`（来自 `.chorus/workspace.json`） | 注册表列表、其他工作区路径、daemon 内部状态文件 |
| **主进程/daemon（本地）** | 完整 root（启动 daemon、文件树、日志） | 不写 key；日志不打印 `.env` |

**现状问题**：`/api/state` 与 `__CHORUS_STATE__` 当前返回绝对 `workspaceRoot`。P0：UI 不再展示/使用它；P1：脱敏（移除该字段或改 `workspaceRootLabel`）并同步测试/文档；在此之前不得新增更多绝对路径字段。

## 5. daemon 生命周期

### 5.1 三种方案对比

| 方案 | 切换成本 | 任务连续性 | 隔离/复杂度 | 现有代码支持 | 未验证风险 |
|---|---|---|---|---|---|
| **A 每工作区一个 daemon（常驻）** | 低（window.loadURL 目标 daemon；若已启动） | 好（旧工作区任务继续跑） | 每 root 独立状态但多进程/多端口/多 supervisor | 结构上接近（状态都按 root），但壳只管理一个 root | 多 daemon 并发未测；端口/资源/孤儿进程；supervisor 冲突；安全面变大 |
| **B 停旧 → 启新（单活跃）** | 中（drain 等待，最长 ≈ drainTimeout + 余量） | 旧工作区运行中命令被 drain/中断（可重试）；队列回来可恢复 | 单 daemon 单端口，现有 stop/ensure/watchdog 路径 | **已验证**（S3-3b-1/2/3a 证据），只需壳层编排 | switch orchestration 未测；watchdog 重绑；UI 状态切换 |
| **C 单 daemon 多 workspace context** | 低（进程内切换） | 中（取决于实现） | 最大：所有 store/runtime/queue/session 需支持多 root；请求隔离 | ❌ 需要 daemon 级重构 | 交叉污染、长轮询/决策/队列串扰；不建议 P0 |

**P0 推荐：B（停旧启新，单活跃 daemon）**。理由：复用已验证的 `ensure/drain/stop/supervisor` 语义；隔离清楚；一个窗口一个工作区与用户预期一致；失败可回退到旧工作区。**P1 再评估 A**（需要“秒级切换 + 后台任务连续”的实际需求与证据；先做 A 的并发/端口/资源原型）。不选 C（除非出现强需求与单独架构评审）。

### 5.2 P0 切换流程（状态机）

```text
[shell: active(ws_old)]
   │ 用户选择 ws_new（或添加后激活）
   ▼
1. 校验目标：注册项存在、root 存在/可读、（可选）.chorus 可读
   │ 失败 → 状态“切换失败（目标不可用）”，保持 active(ws_old)，不白屏
   ▼
2. 安全门：探测 ws_old 是否有 running/queued/active runtime 任务（`/api/runtime/queue` + Sessions active/waiting）
   │ 有 → **阻止切换**：提示“有运行中/排队任务，完成后切换”；P0 不提供强制切换/中断切换（task-80 Q2）
   │ pending 决策不阻止（持久化；切换后回来可继续，可能过期）
   │ 用户取消/关闭确认 → 留在 ws_old
   ▼
3. stop ws_old daemon（仅空闲切换会走到这里）：走现有 `POST /api/daemon/drain` / `stopDaemon`
   │ drain 成功 → 正常停止；若检查后到 stop 之间出现新任务（竞态）→ 走 drain；超时标 interrupted（可重试，不丢）
   │ stop 失败/超时 → 报错，保持 ws_old，可重试（不强制 kill 除非用户确认）
   ▼
4. ensure ws_new daemon：`ensureDaemon({workspaceRoot: ws_new.root, appRoot: <app>, ...})`
   │ 失败（renderer 缺失/端口耗尽/权限）→ 状态“启动失败”，给出日志入口/重试/改选；
   │   可选择回滚：重新 ensure ws_old 并恢复窗口（旧 daemon 已被 stop，需要重启，任务可恢复）
   ▼
5. 重绑壳：dispose 旧 watchdog → 新 watchdog(ws_new.root, newUrl) → loadURL(newUrl)
   │ 保留 hash 路由：目标工作区存在该路由则恢复，否则回 `#/workspace`（不 404 白屏）
   ▼
6. 更新注册表：activeId=ws_new.id、lastOpenedAt、lastSeenVersion（原子写）
   ▼
[shell: active(ws_new)]
```

**关键原则**：切换不是原子的分布式事务，但必须**可见**：每一步失败都有明确 UI 状态、可重试、可回滚到旧工作区；不把“daemon 已停但新 daemon 未起”伪装成成功。

### 5.3 端口、ensure 与 watchdog

- **端口**：沿用每 daemon 默认 5178 起自动递增；两个 daemon 并存时第二者递增（未验证并发下是否稳定/是否会被占用误判）；壳只使用 `chorusd.json` 的 URL，不写死端口；
- **ensure**：以目标 root 调 `ensureDaemon`；同 root 已有健康 daemon 则复用（多窗口/多次点击安全）；跨 root 不共享；
- **watchdog**：当前 `createDaemonWatchdog` 绑定 `appRoot` 与 `initialUrl`，需改为“可重绑”（dispose + 以新 root 重建）；否则切工作区后 watchdog 会盯着旧 daemon；
- **supervisor**：按 root 独立；P0 建议切换时先让旧 supervisor 停止（`supervisor:stop` 或计划停止）再停 daemon，避免“切换后旧 supervisor 把旧 daemon 拉回来”；未验证“supervisor 运行下的切换”路径，P0 可作为已知限制：**supervisor 开启时要求先按计划停止/或切换时自动委托**（实现前需 spike）；
- **对外 URL**：窗口 URL 随 daemon 变化（端口不同 → origin 不同），因此 localStorage/布局 key 是否按工作区分开，见 6.6。

### 5.4 运行中任务、队列与决策

| 数据 | 切换时行为 | 是否丢失 | 验证状态 |
|---|---|---|---|
| running command | 旧 daemon drain 等待完成；超时标 `failed(interrupted)`，历史保留、可重试 | 不丢；token 级输出可能中断 | drain 已验收；跨工作区切换未验 |
| runtime 队列（no-result 命令） | daemon 停止后留在 `commands.jsonl`；下次该工作区 daemon 启动 `recover()` 重新入队 | 不丢（队列顺序/重试语义需实测） | `recover()` 文档化，未跨重启实测 |
| pending decisions | `.chorus/decisions.jsonl` 持久化；切走后仍 pending，回来可 resolve；`expiresAt` 可能过期 | 不丢；可能过期 | 持久化已验收；切换/过期 UI 未验 |
| Lead/worker session | `.chorus/runtime/*.json` 持久化；旧 daemon 停止后下次 resume/fallback | 上下文可能重来（不保证 token 级） | resume 已验收；切工作区未验 |
| dev annotations | 落在活动 daemon 的 `.chorus/dev-annotations.jsonl`；切走后随工作区隔离 | 不丢；P0 不跨工作区显示 | 未验（无 workspaceId 字段） |
| 未写盘的日志/stdout | `.chorus/daemon/chorusd.log`、`artifacts/` 随工作区 | 可能截断 | — |

**P0 规则（与 task-80 Q2 对齐）**：有 running/queued/active 时**阻止切换**（不提供强制切换/中断切换）；pending decisions **不阻止**（持久化，回来可继续，`expiresAt` 可能过期）；切换前 UI 禁用 switcher/发送/文件操作。P1 再评估“切换前 drain/cancel 活跃任务后允许切换”。

### 5.5 与现有 `--ensure`/CLI/settings 的关系

- 保留 `chorusd --workspace-root <dir>` 作为底层能力；P0 切换通过主进程调用 ensure/stop，不要求用户手敲；
- `daemon:stop`/`daemon:status` 目前按 cwd 的 root；P1 增加 `--workspace-root` 显式参数与 `chorus workspace` CLI（P2）；
- “settings”目前没有应用级设置文件；注册表即第一份应用级状态，需新增应用数据目录（P0 前置）。

### 5.6 daemon 必须的前置改造（实现前 spike/任务）

1. **app root 与 workspace root 分离**：daemon 增加显式 `--app-root`（或由主进程传 `rendererDir/assetsDir/documentDir` 的**应用目录**），数据 root 只来自 `--workspace-root`；`startDevServer` 必须显式传 `workspaceRoot`，不能再靠 `rendererDir` 上溯；
2. **supervisor/daemon 脚本路径**：supervisor 默认 `workspaceRoot/dist/daemon/main.js` 要改为 app root 的脚本（或传 `--daemon-script`）；
3. **单实例锁**：Electron `app.requestSingleInstanceLock()`，第二实例聚焦已有窗口，避免两个壳并发写注册表/抢 daemon；
4. **应用数据目录**：注册表/应用级日志放应用 userData（或 `CHORUS_APP_DATA`），不与某工作区 `.chorus/` 绑定；
5. **smoke/测试契约更新**：`MVP 常驻工作区 chorus` 文案、6 nav、`/api/state` 字段变化需同步测试（由实现任务做）。

### 5.7 失败矩阵

| 失败点 | UI 状态 | 行为 | 回滚 |
|---|---|---|---|
| 目标 root 已删除 | “工作区不可用”+ 移除/重新定位 | 不切换；注册项标 missing | 留旧工作区 |
| 目标 root 无权限/不可写 | 明确错误 | 不切换 | 留旧工作区 |
| 旧 daemon drain 超时 | “正在停止（超时）” | 标 interrupted 后继续停；或用户取消 | 可重试 stop |
| 旧 daemon stop 失败 | “停止失败” | 不 ensure 新 daemon，不切换 | 重试/强制停止（需确认） |
| 新 daemon 启动失败 | “启动失败”+日志入口/重试/改选 | 留在切换中状态 | 可回滚重启旧 daemon |
| 页面 load 失败 | “页面加载失败”+重试 | 保留壳，不白屏 | reload/回旧 URL |
| 注册表写失败 | “已切换但未能记住” | 会话继续，下次启动回旧 active | 重试写/提示 |
| 应用崩溃/断电 | 启动时按 activeId 恢复 | 旧 daemon 可能仍在（watchdog 未跑） | 探测/ensure |

## 6. 切换语义（按数据源）

| 屏/数据 | 切换后来源 | 跨工作区 | 失败/离线 |
|---|---|---|---|
| **Sessions** | 当前 daemon 的 commands/results/decisions/runtime | 不合并；各自历史 | 队列/决策离线时显示离线态，不伪造 |
| **Decisions** | 当前 `.chorus/decisions.jsonl` | 不合并；pending 留在原工作区 | 未连接时只读缓存不可信 → 显示未连接 |
| **Tasks** | 当前 `.chorus/tasks/board.jsonl` | 不合并 | 只读回放，缺失显示空+warning |
| **Files** | 当前 daemon `/api/workspace/tree|file`（只读） | 不跨工作区浏览（P1 可开第二个树） | 目录删除→新 daemon 启动失败/树空+错误 |
| **Team** | 当前 `.chorus/workspace.json` roster | 不合并 | 缺失回退空/默认（注意默认 name=Chorus 的误显示，见 §10） |
| **Timeline** | 当前 `.chorus/metrics/events.jsonl` | 不合并 | 空态 |
| **F12 DevTools** | 窗口级，与工作区无关 | — | 不影响 |
| **dev 批注板** | 活动 daemon 的 `.chorus/dev-annotations.jsonl` | P0 不跨工作区；P1 记录加 `workspaceId` 并在面板标当前工作区 | 切走后旧批注不在当前列表（属正常隔离） |

### 6.1 单窗口 vs 多窗口

P0：**一个窗口同一时刻一个工作区**；不提供分屏/并排两个工作区（避免数据源歧义与多 daemon 复杂度）。P1：评估“多窗口，每窗口一个工作区”（比单窗口并排更简单、隔离更好），或“单窗口 tabs 多工作区”（更复杂）。

### 6.2 深链与路由（与 task-80 对齐）

- 工作区切换会让窗口 origin 变化（端口不同）；P0 **成功后进入目标工作区默认屏 `#/workspace`**（task-80），不跨工作区恢复旧 hash；
- 切换时清空 workspace-scoped UI 状态：Files tabs/history、Sessions 选中（task-80 §3.4）；
- 旧深链（`#/files`、`#/sessions/...`）在新工作区按新数据解析；目标不存在 → 空/错误态，不 404 白屏、不显示旧工作区数据；
- 路由迁移：`#/workspace/files` → `#/files`；`#/command` → `#/sessions`（task-80 UI-21，保持兼容）。

### 6.3 布局/本地 UI 状态

- 现有布局 key `chorus.layout.v1` 存 localStorage，**按 origin 隔离**：不同工作区端口不同 → 布局天然分开（可能符合预期，也可能让用户觉得“设置丢了”）；
- P0 与 task-80 对齐：`chorus.layout.v1` **仅 additive 增 `activeWorkspaceId`**；shell 布局（侧栏宽度/折叠）全局保留；workspace-scoped 状态（Files tabs/history、Sessions 选中）切换时清空，不跨工作区持久化；P0 不改 key、不迁移存储；
- 是否要把布局迁到应用级（跨工作区共享）留 P1 评估；P0 明确“布局按工作区独立”即可。

### 6.4 最近列表与“回到上次”

- 侧栏/顶部显示：当前工作区名 + 最近 N（建议 5–10）+ “添加/全部”；
- 最近排序 `lastOpenedAt` desc；缺失/离线项置底并标记；
- 启动按 `activeId` 恢复；失败则提示“上次工作区不可用”，不自动清空列表。

### 6.5 F12 / 批注板

- F12 仍只切 DevTools（`src/desktop/devtools.ts`），不受切换影响；
- 批注板存储随活动 daemon 工作区隔离；P1 在批注记录中增加 `workspaceId/workspaceName`（append-only schema additive），面板显示“当前工作区：X”；P0 若不加字段，批次数据仍按文件隔离，不会串工作区；
- 批注 `route/url` 里的端口会变：跨工作区复用批注时需重算 selector/route，P1 处理。

## 7. 添加 / 移除 / 最近列表

### 7.1 添加

- 入口：侧栏“添加工作区” → 主进程 `dialog.showOpenDialog({properties:['openDirectory']})`；
- 校验：存在/目录/可读/规范化/去重/种类（§4.3）；
- 成功：写注册表、加入最近、可选立即切换（P0 建议：添加后询问“立即切换？”）；
- 失败：不写注册表，显示原因（无权限/重复/根目录/网络路径…）。

### 7.2 移除（P1；P0 不做 UI，但语义先定）

- **P0 不做移除入口**（task-80 Q3）；P1 做时：只移除注册项、不删除磁盘文件；
- 确认对话框必须写明“不会删除文件”；
- 当前活动项被移除：先切到其他项/空状态，再移除；daemon 先按方案停；
- 运行中/有 pending 决策的工作区：提示“该工作区可能有未完成状态”，允许移除（数据仍在磁盘，重新添加可恢复）或取消；
- 已删除目录的注册项：标 missing，提供“移除”或“重新定位”（P1）。

### 7.3 最近列表

- 显示：名称、脱敏路径、最近打开时间、在线/离线/missing；
- 上限：显示最近 10；注册表可不设硬上限（P0 软上限 50，超过提示清理）；
- 排序/拖拽固定 P1。

### 7.4 权限与安全

- 注册表文件权限：仅当前用户可读写（POSIX 0600 / Windows 用户 profile ACL）；
- 主进程验证 IPC sender frame（只允许自家窗口/本地 origin），拒绝任意路径参数（路径只能来自对话框或注册表已有项）；
- 不在渲染器暴露文件写入能力；不记录 `.env`/key；日志脱敏；
- 工作区路径可能含用户名（如 `C:\Users\<name>\...`）：回归 §4.5 脱敏策略。

## 8. API / 协议

### 8.1 P0：控制面走 Electron IPC，不扩 daemon `/api/workspaces`

理由：daemon 是**每工作区**的，切换动作要 stop/ensure 其他 daemon，不能由被切换的 daemon 自己完成；若把注册表放进 daemon，则“切换”会变成“杀自己再启别人”，失败语义复杂且会扩大数据面契约。

**preload IPC（示意，P0 实现时定稿）**：

```text
chorus.workspaces.list(): { activeId, items: [{id, displayName, rootLabel, kind, lastOpenedAt, state}] }
chorus.workspaces.add(): { id, displayName } | { canceled } | { error }
chorus.workspaces.remove(id): { ok } | { error }
chorus.workspaces.activate(id, { confirm?: 'drain'|'cancel' }): { ok, url, workspaceName } | { error, phase }
chorus.workspaces.current(): { id, displayName, workspaceId, kind }
```

- 渲染器只读这些；不直接文件系统；
- 切换是一个**长动作**：返回进度事件（`switch-progress`：validating/stopping/starting/loading/done/failed），UI 显示明确阶段与可取消点（P0 至少显示阶段，不必须可取消）。

### 8.2 daemon 数据面保持不变

- `/api/workspace|tasks|team|timeline|commands|runtime|decisions|dev/annotations` 语义不变（仍是“当前 daemon 绑定的工作区”）；
- `/api/state` **additive**：可加 `workspaceName/workspaceKind`（帮助 UI 头部）；P0 不动 `workspaceRoot`（兼容），P1 脱敏/移除并同步测试；
- `/health` 不变。

### 8.3 未来（P1/P2）

- 可选本地控制端点（非 daemon 数据面）：`chorus workspace list/add/remove/switch` CLI 或独立 control service；不复用 per-workspace daemon；
- 若将来要跨工作区聚合视图（P2），应新建“聚合只读层”，而不是给每个 daemon 加 workspace 参数。

## 9. P0 / P1 切分、实现顺序与回滚

### 9.1 P0（最小可用：最近列表 + 切换 + daemon 重启）

**前置**（P0-a，必须先做，否则切换不可靠）：

1. app root 与 workspace root 分离（daemon `--app-root`/显式 dirs；`startDevServer` 显式 workspaceRoot；supervisor 脚本路径来自 app root）；
2. 应用级数据目录 + 注册表模块（schema/校验/原子写/备份/损坏恢复/去重）；
3. Electron 单实例锁 + 主进程写串行化；
4. `/api/state` additive 字段（name/kind）与现有字段兼容；测试基线更新。

**P0-b（切换，与 task-80 UI-21/22/23 联调）**：

5. preload IPC + 主进程 workspace 控制逻辑（list/add/activate；remove 接口预留、UI 不做）；
6. 切换编排：校验 → **有 running/queued/active 则阻止** → stop 旧（空闲时 drain/stop）→ ensure 新 → watchdog 重绑 → loadURL（默认 `#/workspace`）→ 更新注册表；
7. UI：topbar/侧栏 workspace switcher（当前项 + 最近列表 + 添加 + 状态/错误；视觉由 task-80 定，数据契约按本文）；
8. 失败矩阵与回滚入口；首次升级自动注册当前仓库；7 nav/Files 顶级路由迁移（task-80 UI-21）；
9. 测试：注册表单测（损坏/去重/迁移）、IPC、切换编排 fake daemon（含“活跃任务阻止”）、单实例；smoke/测试更新（动态 workspace label、7 nav、路由）。

**P0 已知限制（如实写）**：切换只允许在空闲时进行（有运行中/排队任务时阻止，P0 不提供强制切换）；不后台继续跑旧工作区；无跨工作区历史；plain 工作区功能受限；supervisor 运行下的切换未验证（默认先停 supervisor 或要求关闭 supervisor）。

### 9.2 P1（完整多工作区/无缝）

1. 每工作区常驻 daemon（A）原型：并发/端口/资源/孤儿进程/升级回滚验证后启用，用于“秒级切换 + 后台任务连续”；
2. 多窗口（每窗口一工作区）；或单窗口 tabs（评估后再定）；
3. plain 工作区初始化 Chorus（显式动作）；工作区“重新定位”；
4. 跨工作区最近活动/搜索（只读聚合层）；
5. 路径脱敏/权限细化；CLI `chorus workspace`；
6. task-80 的 VS Code shell 完成后，把 workspace switcher 与其导航/布局稳定整合。

### 9.3 回滚

- 功能开关 `CHORUS_MULTI_WORKSPACE=0` → 回到单工作区（硬编码/单 root）路径；注册表保留但忽略；
- 注册表写前备份 `.bak`；损坏自动隔离；
- 切换失败可回旧工作区（需要重启旧 daemon，任务恢复）；
- 每个 P0 子步骤独立可回滚（先合入前置改造，再加切换 UI），避免一次性大改。

## 10. 风险与未验证项（必须如实）

| # | 未验证项 | 影响 | P0 处置 |
|---|---|---|---|
| U1 | 两个 daemon 并发（不同 root）是否稳定 | P1 方案 A 的前提 | P0 不并发；P1 先 spike |
| U2 | switch orchestration（stop→ensure→watchdog→load）端到端 | P0 核心路径 | 实现时加 fake+真实 smoke，双工作区演练 |
| U3 | runtime 队列在切走/切回后的恢复（`recover()` 语义） | 可能丢排队位置/重复执行 | 实测：切走前入队 → 切回后看队列 |
| U4 | pending decisions 跨切换/过期 | 用户拍板丢失感 | 实测 + UI 标过期 |
| U5 | appRoot≠workspaceRoot 的 daemon（renderer/assets/supervisor 路径） | 任意工作区起不来 | 前置改造 + 单测/真实启动验证 |
| U6 | Electron userData 从仓库 `.chorus/desktop/profile` 迁到应用级 | 现有 dev 行为/测试 | 迁移任务 + smoke |
| U7 | Windows 路径规范化/大小写/UNC/符号链接 | 重复注册/越界 | 规范化 + 测试；UNC P1 |
| U8 | 单实例锁与现有 smoke/dev 流程 | 开发体验 | 测试 + 环境变量旁路 |
| U9 | supervisor 运行中切换 | 旧 daemon 被拉回 | P0 要求先停 supervisor 或走委托 |
| U10 | 布局 localStorage 按 origin 隔离的用户感受 | “设置丢失”投诉 | P0 明确按工作区独立；P1 可迁应用级 |
| U11 | `/api/state.workspaceRoot` 脱敏的兼容性 | 测试/第三方依赖 | P0 保留字段但 UI 不用；P1 脱敏并迁移 |
| U12 | plain 工作区默认 `workspaceId=chorus/name=Chorus` 回退造成误显示 | 所有 plain 工作区同名 | 注册表显示名优先；daemon 增加 kind/name 真相；P1 清理回退 |

**其他风险**：路径/用户名泄露（§4.5）、多实例注册表竞态（单实例锁）、孤儿 daemon/端口耗尽（启动失败提示、P1 清理命令）、用户误以为“切换=后台任务继续”（UI 必须说清）。

## 11. 验收场景（P0）

1. **首次升级**：旧用户启动 → 当前仓库自动注册并 active；单工作区行为不变（既有测试全绿）。
2. **添加+切换**：添加第二个 Chorus 工作区 → 切换 → 侧栏名称/9 屏数据源/Files 根均变为目标；切回正常。
3. **运行中切换**：旧工作区有 running command → 提示 → 选等待（drain 完成）或中断（标 interrupted 可重试）→ 切换成功；结果不丢。
4. **pending 决策**：旧工作区有 pending 决策 → 切走 → 切回可继续拍板；过期项显示过期且不自动执行。
5. **失败/离线**：目标目录删除/无权限/daemon 起不来 → 明确错误、可重试/改选、不白屏、旧工作区状态不丢。
6. **注册表损坏**：手工破坏 `workspaces.json` → 启动隔离损坏文件、从 `.bak`/当前 root 恢复、列表可用、有日志。
7. **移除不删文件**：移除工作区后目录与 `.chorus` 仍在；重新添加可恢复；当前项移除时先切走。
8. **安全**：渲染器/API 不返回其他工作区内容或完整路径（P0 检查 `/api/state` 字段使用；P1 脱敏）、无 key、无 `.env`。
9. **单实例**：二次启动聚焦已有窗口，不并发写注册表/起第二个壳。

## 12. 与 task-80（VS Code shell / Files 顶级导航 / workspace switcher）对齐

task-80 已产出 [`frontend-shell-vscode.md`](../design/brand/frontend-shell-vscode.md)（v0.1，2026-11-19）。其 P0 结论与本文一致/互补，对齐如下：

| # | task-80 P0 结论 | 本文对应/立场 |
|---|---|---|
| A1 | **7 nav**（Workspace/Files/Decisions/Tasks/Sessions/Team/Timeline）；Files 与 Workspace 同级；P0 不做 activity bar | 本文不决定 nav；数据面不变。路由迁移（`#/workspace/files`→`#/files`、`#/command`→`#/sessions`）由 UI-21 实施 |
| A2 | workspace switcher 放 **topbar**（当前项 + 最近列表 + 添加）；替换单 label | 数据来自本文 IPC（`list/current/add/activate`）；切换是长动作，需阶段/失败态；testid 由 task-80 定 |
| A3 | Files 顶级；Workspace Overview 移除 Files 模式条 | Files 仍读当前 daemon `/api/workspace/tree|file`；切换后根随工作区；无需新协议 |
| A4 | `chorus.layout.v1` **additive 增 `activeWorkspaceId`**；切换清空 Files tabs/history、Sessions 选中；P0 不持久化 per-workspace tabs | 与本文 §6.3 一致：shell 布局全局保留，workspace-scoped 状态清空；P1 再评估 per-workspace 持久化 |
| A5 | 切换 = **停止当前 daemon → 启动目标 daemon → reload**；**有运行中/排队 runtime 任务时阻止切换**；失败保留当前 workspace，不显示假数据 | 与本文 §5.2/§5.4 一致（P0 停旧启新 + 活跃任务阻止）；本文补充注册表/校验/失败矩阵/app-root 前置改造 |
| A6 | 7 nav 引起 smoke/README/测试更新（UI-21 同轮）；`MVP 常驻工作区 chorus` 固定文案替换为动态工作区名 | 本文 §5.6 列为前置/联调项；smoke 断言需动态 label（保留 `data-testid` 锚点） |
| A7 | P0 **做添加**（原生目录选择 + 校验，不自动切换）；**不做移除**（P1） | 与本文 §7.1/§7.2 一致：P0 add + activate；remove 语义先定、UI 留 P1 |
| A8 | 切换失败保留当前 workspace；不伪造即时切换 | 与本文 §5.7 失败矩阵一致；切换阶段必须可见、可重试、可回滚 |

**接口契约（task-80 UI-23 消费）**：`workspaces.list/current/add/activate`；`activate` 返回 switch 阶段事件（validating/stopping/starting/loading/done/failed）；`list` 项为 `{id, displayName, rootLabel, kind, lastOpenedAt, state}`（不含完整绝对路径）。**若实现发现“daemon 重启切换”不可行**（task-80 Q2 的降级条件），则按 task-80 把 switcher 降为只读/切换 P1，不伪造。

## 13. 待拍板问题（Lead/用户）

| # | 问题 | 建议 |
|---|---|---|
| Q1 | P0 daemon 策略：停旧启新（单活跃）vs 每工作区常驻 daemon？ | **停旧启新**（B）；A 留 P1（需 spike 并发/端口/资源） |
| Q2 | 注册表位置：应用 userData（`%APPDATA%/Chorus`）vs 用户 home vs 仓库内？ | **应用 userData**（`CHORUS_APP_DATA` 覆盖）；当前仓库内 profile 需迁移 |
| Q3 | 切换时旧工作区有 running/queued 任务：阻止切换、还是允许 drain 后切？ | **P0 阻止**（task-80 Q2）；P1 再提供“drain/cancel 后再切” |
| Q4 | P0 是否允许添加非 Chorus 目录（plain workspace）？ | 允许添加但功能受限（Files 只读/其他空态）；不自动 init；P1 再做初始化；若更保守可 P0 仅允许 `.chorus` 工作区（二选一，倾向允许 plain 但明确受限） |
| Q5 | 路径暴露：渲染器是否只拿 `displayName + 脱敏 rootLabel`、完整路径只在主进程？`/api/state.workspaceRoot` 何时脱敏？ | P0 渲染器不展示完整路径；P1 脱敏 `/api/state` 并迁移测试 |
| Q6 | 多窗口/单窗口 tabs：P1 是否只做“多窗口，每窗口一个工作区”？ | 优先多窗口（隔离简单）；task-80 把多窗口/双 workspace 放 P1，跨 workspace 并行放 P2；tabs 不优先 |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-19 | 初版：结论摘要、现状核验、注册表设计/校验/损坏恢复/路径边界、daemon 三方案对比与 P0 停旧启新流程、切换语义、添加/移除/最近、IPC 与 API 边界、P0/P1 顺序与回滚、风险与 12 个未验证项、验收场景、task-80 对齐、Q1–Q6（slow-leader，task-81）。 |
