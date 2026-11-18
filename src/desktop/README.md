# src/desktop/ — Chorus Electron dev 壳（S1）

> **用途**：Chorus 自己的桌面壳（S1 dev 态）：品牌窗口 + 本地 HTTP dev server + 品牌 landing 骨架；不做业务屏（S2 接入 daemon）。
> **目标读者**：桌面壳 owner、前端/daemon 接入者、验收者。
> **状态**：骨架（S1-1，2026-11-18）。只验证「web 打端口 + 桌面窗口 + 名称/图标替换」路线，不是发布态。

## 职责

- [`main.ts`](main.ts)：Electron 主进程——app 身份（`Chorus` / `ai.chorus.desktop`）、1280×800 深色窗口、品牌图标、启动 dev server、启动自检、截图；
- [`dev-server.ts`](dev-server.ts)：loopback HTTP（5178 起占用自动递增），服务 renderer 静态页与品牌资产，提供 `/health`、`/api/state`；
- [`preload.ts`](preload.ts)：最小 contextBridge，向渲染层暴露只读 `window.chorus.desktop`（版本/平台），不暴露 Node API；
- [`renderer/`](renderer/)：品牌 landing 骨架（`index.html` / `styles.css` / `app.js`），5 个导航占位（Workspace / Team / Tasks / Command / Timeline）；
- [`assets/`](assets/)：品牌资产副本（来源见 §资产来源，设计源只读不改）。

## 边界

- 不实现业务屏 / 任务板 / daemon / IPC（S2+）；
- 不引入 Vite/React（本切片约定；S2 再换正式 web UI）；
- 不修改 `docs/design/` 下的设计资产，assets 只是拷贝；
- 不做安装包 / 签名 / 自动更新（S4）。

## 依赖

- 上游：`electron`（根 package.json devDependency）、Node 内置 `http` / `fs` / `path`；
- 下游：S2 的 Chorus daemon HTTP/WS 层；模块登记在 [`../README.md`](../README.md)。

## 设计取舍

- renderer 直接由 Node `http` 服务静态文件（不引入打包器）：S1 目标是「可运行 + 可验收」，S2 换 Vite 时路由层可保留；
- app 身份三处一致：窗口标题 `Chorus`、`app.setName('Chorus')`、`app.setAppUserModelId('ai.chorus.desktop')`；
- 自检 + 截图内置在 `--smoke` 模式：证据一键复现，任一断言失败以非零退出码让失败可见；
- preload 用 CommonJS 写法（Electron 对 `.js` preload 的加载方式），并 `Object.freeze` 只读暴露。

## 约束

- 写域：只动 `src/desktop/`；设计资产只读；
- 产品窗口不出现 DSH（DeepSeek Harness）名称/图标/字样：`--smoke` 自检含 `noDshBranding` 断言；
- 端口只绑定 `127.0.0.1`，不对外监听；不打印任何密钥；
- 新文件源码 ≤300 行、测试 ≤400 行（L12）。

## 运行与验收

```powershell
pnpm build                    # 先编译 dist/desktop/*.js（preload/main 依赖构建产物）
pnpm desktop:dev              # 打开 Chorus dev 窗口（默认不开 DevTools）
pnpm desktop:dev --devtools   # 打开窗口并弹出 DevTools
pnpm desktop:dev --smoke      # 启动 → 截图 → 打印自检 JSON → 退出（证据用）
```

`--smoke` 输出 JSON（`summary` + `checks`）包含 `windowTitle` / `appName` / `appUserModelId` /
`serverUrl` / `port` / `screenshot`；截图固定写到 `artifacts/s1-shell/chorus-window.png`。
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

图标为 01 回环 C / Refrain C **v1.4（两端真半圆端帽，r5 approve；由 v1.3 方案 A 全圆头升级）**，
用户选定；`.ico` 用于窗口/任务栏，mark-dark PNG 用于 landing 页。更换资产时同步更新本表 sha256。
