# src/desktop/ — Chorus Electron dev 壳（S1）

> **用途**：Chorus 自己的桌面壳（S1 dev 态）：品牌窗口 + daemon 客户端（启动 ensure/看护/重连）；HTTP 层已归 `../daemon/http/`（B4）；不做业务屏（S2 接入 daemon）。
> **目标读者**：桌面壳 owner、前端/daemon 接入者、验收者。
> **状态**：S3-3b-3c（2026-11-19）：启动 daemon 重试、运行期 watchdog、离线可见、chorusd.log 启动证据；**task-83 应用级 userData/单实例/app-workspace root 分离**；**task-186 UI-65 跨工作区拍板控制面**（最小 registry + decisions 聚合 IPC + online resolve 路由）；仍是 dev 壳，不是发布态。

## 职责

- [`main.ts`](main.ts)：Electron 主进程编排——app 身份、窗口、启动 daemon、启动自检、截图；启动失败显示明确错误且不打开假可用窗口（行数冻结，生命周期/自检已拆出）；
- [`app-bootstrap.ts`](app/app-bootstrap.ts)：**task-83 启动前生命周期**——应用级 userData（`CHORUS_APP_DATA` 优先）、旧仓库 `.chorus/desktop/profile` 一次性可回退迁移、`requestSingleInstanceLock`（第二实例聚焦已有窗口后退出）；不写 secret；
- [`startup-check.ts`](app/startup-check.ts)：**UI-25 启动自检**——窗口标题/身份/preload/activity bar 2 项/侧栏 Agent+Files/空态/无旧 nav+无 footer/screenshot；summary 的 `workspaceRoot` 用实际数据根；
- [`daemon-close.ts`](app/daemon-close.ts)：关壳时 daemon 健康探测，只探测/记录 alive|dead，不主动停 daemon；
- [`app-data.ts`](app/app-data.ts)：应用数据目录解析与旧 profile 迁移纯 helper；
- [`single-instance.ts`](app/single-instance.ts)：单实例锁纯 helper（`CHORUS_DISABLE_SINGLE_INSTANCE=1` 仅测试/脚本旁路）；
- [`daemon-session.ts`](daemon/daemon-session.ts)：**S3-3b-3c daemon 客户端会话**——启动 `ensureDaemonWithRetry`（3 次/短退避，每次日志+事件，失败含脱敏 chorusd.log 尾部）；窗口 watchdog 每 2.5s `detectDaemon`，死亡/不健康时页面注入离线 banner 并 ensure 重启/重连（失败指数退避）；关壳时 detect 后如实写 alive/dead；daemon 数据/事件使用实际 workspaceRoot；
- [`preload.ts`](preload.ts)：最小 contextBridge，向渲染层暴露只读 `window.chorus.desktop`（版本/平台）与白名单 `window.chorus.decisions`（listAll/resolve IPC），不暴露 Node API/任意 IPC；
- [`renderer/`](renderer/)：UI-25/34 最小壳（`index.html` / `app.js` / `shell/`）；activity bar 2 入口（显式状态）+ Workspace 侧栏 Agent 两组列表/Files 树 + Architecture 工作区列表（P0 Chorus 占位）+ 可手动折叠双模式侧栏 + 动态页签/左右双 pane（split 仅右键菜单、移动 active tab）+ Agent 架构 declared 占位/节点 popover + File/Agent detail 只读内容；`shell/state/` 为单一 ShellState；旧六屏代码保留但不挂载/不删除 API；
- [`control-plane/`](control-plane/README.md)：**UI-65 跨工作区拍板控制面**——应用级 workspace registry、按 `(workspaceId,id)` 聚合各 root decisions、daemon online/offline/unreadable、resolve IPC 路由；renderer 不直接读写 JSONL；
- [`shell/devtools.ts`](shell/devtools.ts)：DevTools 快捷键/启动开关（动态 import 自 main）；
- [`assets/`](assets/)：品牌资产副本（含 `assets/README.md`，来源见 §资产来源，设计源只读不改）。

## 边界

- 壳是 daemon 客户端，不实现 daemon/任务板业务、不做 supervisor；
- 关壳不主动停 daemon（生命周期见 `src/daemon/README.md` 与 ADR-0012）；
- 不引入 Vite/React（本切片约定；S2 再换正式 web UI）；
- 不修改 `docs/design/` 下的设计资产，assets 只是拷贝；
- 不做安装包 / 签名 / 自动更新（S4）。

## 依赖

- 上游：`electron`（根 package.json devDependency）、`node:http`/`fs`/`path`、`src/daemon/lifecycle/daemon-control.ts` + `daemon-startup.ts` + `app-paths.ts` + `src/daemon/workspace/workspace-identity.ts`；
- 下游：daemon HTTP 层已归 [`../daemon/http/`](../daemon/http/README.md)（B4）；多工作区切换（task-85）只在此壳上扩展；模块登记在 [`../README.md`](../README.md)。

## 设计取舍

- renderer 直接由 Node `http` 服务静态文件（不引入打包器）：S1 目标是「可运行 + 可验收」，S2 换 Vite 时路由层可保留；
- app 身份三处一致：窗口标题 `Chorus`、`app.setName('Chorus')`、`app.setAppUserModelId('ai.chorus.desktop')`；
- **启动失败可见**：ensure 重试 3 次（600ms/1200ms），事件写 `artifacts/s3-daemon/daemon-events.jsonl`；仍失败抛 `DaemonStartupError`（含 `.chorus/daemon/chorusd.log` 脱敏尾部），main 弹错误框并退出，不创建窗口；
- **运行期不静默**：watchdog 2.5s detect；死亡/不健康 → 页面 connection pill 变「daemon 离线 · 正在重连…」+ banner；ensure 成功同 URL reload、URL 变化 loadURL；失败指数退避（≤30s）不刷屏；
- 自检 + 截图内置在 `--smoke` 模式：证据一键复现，任一断言失败以非零退出码让失败可见；
- preload 用 CommonJS 写法（Electron 对 `.js` preload 的加载方式），并 `Object.freeze` 只读暴露；
- **task-83 app/workspace root 分离**：app root = 代码/构建产物/资源；workspace root = `.chorus/` 数据；renderer/assets 与 daemon launcher 均来自 app root，任意外部 workspace 不需要自己的 `dist/`；Electron userData 迁到应用级，旧仓库 profile 只在目标不存在/为空时复制，失败保留旧目录，回退可设 `CHORUS_APP_DATA` 指回旧 profile；`requestSingleInstanceLock` 第二实例聚焦后退出；`/api/state` additive `workspaceName/workspaceKind` 不新增绝对路径。

## 约束

- 写域：只动 `src/desktop/`；设计资产只读；
- 产品窗口不出现 DSH（DeepSeek Harness）名称/图标/字样：`--smoke` 自检含 `noDshBranding` 断言；
- 端口只绑定 `127.0.0.1`，不对外监听；不打印任何密钥；daemon 日志 `.chorus/daemon/chorusd.log` 只记录命令/pid/进程输出，不写 key；
- 新文件源码 ≤300 行、测试 ≤400 行（L12）；main.ts 保持冻结行数（task-83 已把生命周期/自检拆到新模块）；

## 运行与验收

```powershell
pnpm build                    # 先编译 dist/desktop/*.js（preload/main 依赖构建产物）
pnpm desktop:dev              # 打开 Chorus dev 窗口（默认不开 DevTools）
pnpm desktop:dev --devtools   # 打开窗口并弹出 DevTools
pnpm desktop:dev --smoke      # 启动 → 截图 → 打印自检 JSON → 退出（证据用）
```

`--smoke` 输出 JSON（`summary` + `checks`）包含 `windowTitle` / `appName` / `appUserModelId` /
`serverUrl` / `port` / `activityLabels` / `sidebarTabs` / `emptyState` / `screenshot`；截图固定写到 `artifacts/s1-shell/chorus-window.png`。
`/health` 返回 `chorus-desktop-ok`，`/api/state` 返回只读壳状态。

### 受限宿主（agent 沙箱 / 受限桌面会话）启动方式

本团队的 DSH agent shell 里有两个宿主级限制，普通用户桌面不受影响：

1. `ELECTRON_RUN_AS_NODE=1` 被宿主注入：Electron 会退化成像 Node 一样执行，需要先清除；
2. Chromium sandbox broker 在受限会话不可用：Electron 启动即 `0xC0000005`（同机 Edge/Chromium
   正常，属 Electron 子进程 sandbox 初始化问题）；开发态加 `--no-sandbox` 可绕过。

因此本环境证据命令为：

```powershell
$env:ELECTRON_RUN_AS_NODE = $null
pnpm desktop:dev --smoke --no-sandbox        # 退出码 0 + 13 项自检全 true + 截图
pnpm desktop:dev --no-sandbox                # 常驻窗口，窗口标题为 Chorus
```

`--no-sandbox` 只是本环境的开发态绕过，**不得**成为默认（S4 打包前复核）。普通桌面直接
`pnpm desktop:dev` 即可，保持 sandbox 开启。

`app.getAppUserModelId()` 在 Electron 44 公开 API 中不存在（只有 set）；`--smoke` 打印生效值
并用 `appUserModelIdSource: "getter" | "set-value"` 标注来源。

### 安装注意

`electron` 的安装脚本（下载 ~120MB 二进制）可能被 pnpm 的构建脚本策略跳过：若
`node_modules/electron/dist/electron.exe` 不存在，在仓库根执行一次
`node node_modules/electron/install.js`（国内可先 `$env:ELECTRON_MIRROR='https://npmmirror.com/mirrors/electron/'`）。

壳的 userData 固定在工作区 `.chorus/desktop/profile`（ADR-0010 §5：工作区状态归 `.chorus/`），
首次启动自动创建；它是运行时状态，建议后续加入 `.gitignore`。

## 资产来源（只读拷贝，不改设计源）

| 本地文件 | 设计源 | sha256 |
|---|---|---|
| `assets/chorus-app.ico` | `docs/design/brand/final/01-refrain-c/exports/01-refrain-c-app.ico` | `5B2DC5E6D83E8E222807C7FEC8535EEED9A797BB36BEB56683EF3D74A9A338DA` |
| `assets/chorus-mark-dark-256.png` | `docs/design/brand/final/01-refrain-c/exports/01-refrain-c-mark-dark-256.png` | `9B6E77FD2DC060D2FDC95963576974EE6C301B347E26642C17C4EFD9829C4B4B` |
| `assets/ui/empty-decisions.svg` | `artifacts/brand/ui/illustrations/empty-decisions.svg`（visual task-61） | `b5a3bc19d6274c93c50e2328016b9f916d00901793b9c1405dc1290183c94cd3` |
| `assets/ui/empty-history.svg` | `artifacts/brand/ui/illustrations/empty-history.svg`（visual task-61） | `91e215295906e348f29315561da8cac4f5b2fceec65d72ce42c69f5a11cbc2d5` |
| `assets/ui/error.svg` | `artifacts/brand/ui/illustrations/error.svg`（visual task-61） | `87087c6944abd63e0a3b587d4577135c13b1016b1393d330e1527c4386286364` |

图标为 01 回环 C / Refrain C **v1.4（两端真半圆端帽，r5 approve；由 v1.3 方案 A 全圆头升级）**，
用户选定；`.ico` 用于窗口/任务栏，mark-dark PNG 用于 landing 页。更换资产时同步更新本表 sha256。

## 子文件夹（B5 已迁入，task-100）

B5 已按审计目标树纯移动；`main.ts`/`preload.ts` 入口与 package main/dist 不变。

- [`app/`](app/README.md)：应用生命周期（userData/迁移/单实例/启动自检）。
- [`shell/`](shell/README.md)：壳内工具（DevTools；preload 入口保持根）。
- [`daemon/`](daemon/README.md)：壳侧 daemon 客户端（启动/看护/关壳探测）。
- [`control-plane/`](control-plane/README.md)：UI-65 跨工作区拍板控制面（registry/聚合/IPC）。
