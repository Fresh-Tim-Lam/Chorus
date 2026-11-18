---
reviewer: "dev-reviewer"
task: "task-23"
review_task: "task-24"
verdict: request-changes
checklist:
  acceptance: pass
  evidence: pass
  scope: unclear
  gate: pass
  regression: pass
reasons:
  - "S1-1 的可启动性与品牌硬验收独立复现通过：本机真实 Electron 窗口打开（OS MainWindowTitle=Chorus、MainWindowHandle≠0），/health 200 chorus-desktop-ok，/api/state 为 Chorus/ai.chorus.desktop/chorus/5178，页面含 Chorus、MVP 常驻工作区 chorus、5 导航、localhost:5178，页面无 DSH/DeepSeek；窗口 ico 与页面 mark 均与设计最终 01-v1 资产 sha256 完全一致。"
  - "证据可复现：评审独立重跑 `pnpm desktop:dev --smoke --no-sandbox`，13/13 自检 true、exit 0，截图与实现者证据 byte 级一致（sha256 6f7a2cab…，220212 bytes）；门禁 typecheck/build/test/check 全绿（5 files / 26 tests）。"
  - "必须处理（提交前）：① `pnpm-workspace.yaml` 不在 task-23 声明的写域内，且 `allowBuilds.electron` 仍是占位字符串 `set this to true or false`；需 Lead 追认或回退，并设为明确布尔值/验证装依赖路径。② `.chorus/desktop/`（Electron userData profile）未 gitignore，README 自己也标注「建议后续加入」，用户启动后会污染仓库状态，提交前应收口。"
  - "可后续：AGENTS L1 基线仍 4 files/19 tests（实测 5/26）；`scripts/check-layout.mjs` 模块清单未含 desktop；README 关于 preload「CommonJS」的描述与实际 ESM→.mjs 拷贝不符；非 --smoke 启动也会覆盖截图证据；dev 态任务栏/Alt-Tab/AUMID/关于页需用户 L6 或打包态确认。"
evidence_refs:
  - ".chorus/reviews/S1-1-review.md"
  - "src/desktop/main.ts"
  - "src/desktop/dev-server.ts"
  - "src/desktop/preload.ts"
  - "src/desktop/renderer/index.html"
  - "src/desktop/README.md"
  - "tests/unit/desktop-dev-server.test.ts"
  - "artifacts/s1-shell/chorus-window.png"
  - "artifacts/s1-shell/electron-smoke.log"
  - "artifacts/s1-shell/electron-window.log"
  - "artifacts/s1-shell/README.md"
---

# S1-1 独立验收：Chorus Electron dev 壳品牌与可启动性

> 验收对象：task-23（S1-1 Chorus Electron dev 壳）。验收任务：task-24。评审员：dev-reviewer。
> 方法：只读源码 + 亲自启动/健康检查 + OS 级窗口检查 + 门禁复跑 + 资产 hash 比对；作者自评与作者日志只作对照，不作证据。
> 结论：**request-changes**。窗口/品牌/端口/页面/门禁均独立复现通过；两个提交前必须处理项都是**范围与工作区卫生**（非窗口功能缺陷）。L6 视觉点检可以在本机进行，但 dev 态不能作为打包品牌结论。

## 0. 输入冻结

| 项 | 值 |
|---|---|
| HEAD | `dca8a32f7020b6694aa8b066bb105de75695d26e`（品牌 01-v1 收尾后；S1-1 未提交） |
| 新增/修改 | 新 `src/desktop/`（main 261 行、dev-server 228、preload 22、renderer 3 文件、README 93、assets 2 文件）；`tests/unit/desktop-dev-server.test.ts` 129 行；`src/README.md` 登记 desktop；`package.json` 增 electron ^44.7.0 / main / desktop:dev；`pnpm-lock.yaml`、`pnpm-workspace.yaml` 变更 |
| 截图证据 | `artifacts/s1-shell/chorus-window.png`：1264×761、220212 bytes、sha256 `6F7A2CABEB6061C047DAE76F8253776BD4BF3A02E1544DF06393E3CC74CC707D` |
| 环境限制 | 本 DSH agent shell 注入 `ELECTRON_RUN_AS_NODE=1`（需清除）；受限会话 Chromium sandbox broker 不可用（Electron 需 `--no-sandbox` 才起，README 已如实记录，非默认） |

## 1. 启动与健康检查（亲跑）

独立复跑（工作区、受限宿主绕过；未改代码/资产）：

```powershell
$env:ELECTRON_RUN_AS_NODE = $null
pnpm desktop:dev --no-sandbox          # 常驻窗口
pnpm desktop:dev --smoke --no-sandbox  # 截图 + 自检 JSON + exit 0
```

| 检查 | 实际结果 | 判定 |
|---|---|---|
| 真实 GUI 窗口 | Electron 主进程 `MainWindowTitle = Chorus`、`MainWindowHandle ≠ 0`、`Responding = true`；4 个 electron 进程（主+渲染等） | pass |
| 启动打印 | `[chorus-desktop] dev server listening on http://localhost:5178`、`loading http://localhost:5178`；`--smoke` summary 打印 windowTitle/appName/appUserModelId/serverUrl/port/screenshot | pass |
| `/health` | `http://127.0.0.1:5178/health` 与 `http://localhost:5178/health` 均 200，body `chorus-desktop-ok` | pass |
| 监听范围 | `Get-NetTCPConnection -LocalPort 5178` 仅 `127.0.0.1`（loopback） | pass |
| `/api/state` | `{"appName":"Chorus","appId":"ai.chorus.desktop","version":"0.0.0","workspaceId":"chorus","workspaceRoot":"D:\\AAA_Project\\Chorus","platform":"win32","port":5178}` | pass |
| 自检 | `--smoke` 13/13 全 true、exit 0 | pass |
| 截图可复现 | 独立重跑得到 220212 bytes、sha256 与实现者证据**完全一致**（见 §4 披露） | pass |

## 2. 品牌硬验收

| 项 | 证据 | 判定 |
|---|---|---|
| 窗口标题 `Chorus` | 代码 `title: 'Chorus'`；OS `MainWindowTitle=Chorus`（独立于应用自检） | pass |
| `app.getName()` | `app.setName('Chorus')` 于 ready 前；smoke summary `appName=Chorus` | pass（应用自报，配合 OS 标题） |
| `app.setAppUserModelId('ai.chorus.desktop')` | win32 ready 后调用；`/api/state.appId`、smoke summary 一致 | pass（代码+应用自报）；**OS shell 归属未独立验证，见 §5** |
| 窗口 icon 来自最终 01-v1 资产 | `src/desktop/assets/chorus-app.ico` sha256 `29D203CAAFEABAFC2B7E4A236B92EF2F89112DCB7B57BF851B7F68A9D6435F4C` = `docs/design/brand/final/01-refrain-c/exports/01-refrain-c-app.ico`；`chorus-mark-dark-256.png` sha256 与设计导出 `01-refrain-c-mark-dark-256.png` 完全一致 | pass（资产级）；**窗口/任务栏实际取图需 L6** |
| 页面/窗口不出现 DSH | 页面 HTML 无 `dsh|deepseek`；renderer 三文件扫描无；窗口标题 Chorus；桌面源码中 4 处 DSH 仅出现在自检正则/README 说明（非产品 UI） | pass |
| 截图可见 | 已读图：Chorus 侧栏 + 品牌图标 + `Chorus` 标题 + `MVP 常驻工作区 chorus` + 5 导航 + 状态卡 + 底部 `Electron dev shell · localhost:5178` | pass |

## 3. 页面内容与门禁

- 页面实测（HTTP 200）：含 `Chorus`、`MVP 常驻工作区 chorus`、`Workspace/Team/Tasks/Command/Timeline`、`localhost:5178`、`<title>Chorus</title>`；无 `dsh|deepseek`。
- 静态资产：`/assets/chorus-app.ico` 200 `image/x-icon` 40411 bytes；`/styles.css` 200 且含 4 个品牌色板（#10201d/#f6ede1/#e4572e/#f2a93b）；`/assets/%2e%2e/package.json`、`/nope.txt` 均 404（遍历防护测试通过）。
- 门禁（亲跑）：`pnpm typecheck` 0、`pnpm build` 0、`pnpm test` **5 files / 26 tests 全过**（新增 desktop-dev-server 7）、`pnpm check` 0（version/layout OK）。
- 模块 README：`src/desktop/README.md` 含职责/边界/依赖/设计取舍/约束五段（另有运行与资产来源）；`src/README.md` 已登记 desktop；新文件行数均 ≤300，测试 129 ≤400。
- 密钥：`src/desktop/**` 与 `artifacts/s1-shell/*` 对 `DEEPSEEK_API_KEY`/`API_KEY`/`sk-…`/`Bearer …`/`password`/`secret` 扫描 0 命中；`.env` 无改动；启动日志不含凭据。

## 4. 截图真实性、限制与评审披露

- **真实性**：截图来自 `BrowserWindow.webContents.capturePage()`；评审独立重跑同一启动路径，得到**逐字节相同**的 PNG（同 sha256、同 220212 bytes），说明实现者截图不是伪造/手改，且当前源码可复现。
- **截图内容范围**：capturePage 只含 web 内容区（1264×761），**不含 OS 标题栏/任务栏/窗口图标**；因此截图不能证明任务栏/Alt-Tab 图标，也不能单独证明窗口标题（标题由 §1 的 OS MainWindowTitle 独立证明）。
- **评审披露**：独立复跑在仓库工作区进行（受限宿主下 Electron 子进程在 OS temp 目录 mkdir 被拒，隔离临时根失败并已清理）；复跑重写同一截图，内容 sha 不变（仅文件 mtime 变化）。评审期间的 `.chorus/desktop` runtime profile 与 root `smoke.log` 已清理；未改源码/资产/未 commit。

## 5. 限制（如实记录，不当作已通过）

1. **GUI 真实性**：窗口在本机交互 session 真实打开（OS 标题/句柄/响应性已验证）；截图仅为内容区。
2. **任务栏 / Alt-Tab / 关于页图标**：dev 态（未打包，electron.exe 直接运行）下这些 shell 表现**未验证**，需用户 L6 点检；打包态（S4）才能作为发布品牌结论。`appUserModelId` 在 Electron 44 无公开 getter，smoke 用 set-value 回退标注来源，OS shell 侧归属未独立验证。
3. **dev 态非打包**：`--no-sandbox` 只是本机受限 shell 的绕过（README 明确禁止成为默认；`desktop:dev` 脚本未包含它）；sandbox、签名、安装包、自动更新均属 S4。
4. **安全边界（S2/S4 复核）**：`sandbox:false`、CSP 含 `unsafe-inline`、loopback `/api/state` 无鉴权——dev 壳可接受，S2 接业务 API 前需复核。

## 6. 必须修 vs 可后续

### 必须处理（提交前；不阻塞用户在本机做 L6 视觉点检）

- **M1 范围/配置**：`pnpm-workspace.yaml` 新增 `allowBuilds: electron: set this to true or false`。
  - 该文件不在 task-23 声明的写域（`src/desktop`、`src/README.md`、`package.json`、`pnpm-lock.yaml`、`tests`、`artifacts/s1-shell`）内；需 Lead **追认该项变更**或回退/改走授权方式（L1/L10）。
  - `electron` 的值是**占位字符串**而非布尔；`pnpm install --lockfile-only` 在当前 pnpm 11.22 未报错，但语义不明确，fresh install 的 electron postinstall 是否放行未证明。请设为明确 `true`（或 `false` 并写清手动 `install.js` 路径），并在提交说明记录。
- **M2 工作区卫生**：`.chorus/desktop/`（Electron userData profile，README 引用 ADR-0010 §5）未加入 `.gitignore`；用户一旦启动就会在仓库内生成 Chromium profile（数百文件），提交时极易误入。提交前加 `.chorus/desktop/` 忽略（或改 userData 位置），并在 README 去掉“建议后续”悬置措辞。

### 可后续（不阻塞本切片，建议登记）

- **F1** `AGENTS.md` §4 验收 L1 基线仍写 4 files / 19 tests；实测 5 files / 26 tests，由 Lead 更新。
- **F2** `scripts/check-layout.mjs` 的 `srcModules` 清单未包含 `desktop`，新模块 README 不受 `pnpm check` 强制；建议 support/Lead 补一行。
- **F3** README「设计取舍」写 “preload 用 CommonJS 写法”，实际是 ESM 源码 + 启动时复制为 `.mjs`（`main.ts` 注释与实现一致）；README 作为模块索引锚点应修正该句。
- **F4** 非 `--smoke` 的普通启动也会执行 `captureAndVerify` 并重写 `artifacts/s1-shell/chorus-window.png`；建议只在 `--smoke` 写证据（或写独立路径），避免用户启动覆盖证据。
- **F5** 证据目录 `artifacts/` 被 gitignore，截图/log 只能本机留存；Lead 若需要可提交证据，请另存到受版本管理的位置或在任务记录中保留路径与 sha。
- **F6** dev 态任务栏/Alt-Tab/AUMID/关于页（见 §5）需用户 L6；S4 打包后再复核品牌 shell 一致性。

## 7. 是否可交用户 L6

**可以交用户做 L6 视觉点检**：本机真实窗口已独立验证打开、标题 `Chorus`，品牌 landing（图标/名称/工作区/5 导航/端口）与截图一致，端口/health 可访问，截图可复现。
但请用户明确这是 **dev 态、非打包**：任务栏/Alt-Tab/关于页图标、AUMID 归属需用户在 L6 观察并反馈；`--no-sandbox` 仅本机受限 shell 证据用途。提交 B0/S1 前请先处理 M1/M2。

## 8. 复现方式（最小）

```powershell
# 环境前提（本 DSH agent shell）
$env:ELECTRON_RUN_AS_NODE = $null
pnpm install          # 若 node_modules/electron/dist/electron.exe 缺失，按 README 跑 node node_modules/electron/install.js
pnpm build; pnpm test; pnpm check
pnpm desktop:dev --no-sandbox           # 常驻窗口，标题 Chorus
pnpm desktop:dev --smoke --no-sandbox   # exit 0 + 13 项 checks + 截图

# 独立核验
Get-Process electron | Where-Object MainWindowTitle -eq 'Chorus'
Invoke-WebRequest http://127.0.0.1:5178/health
Invoke-RestMethod http://127.0.0.1:5178/api/state
(Get-FileHash artifacts/s1-shell/chorus-window.png -Algorithm SHA256).Hash
```

## 9. 独立性声明

- 未采信作者自评/作者日志作为证据；启动、窗口、health、页面、资产 hash、门禁均本评审亲跑/亲比对。
- 只写 `.chorus/reviews/`；未改代码/资产/未 commit；评审产生的临时进程已停止、临时文件已清理；真实 `.chorus/desktop` runtime 状态已清理。
- M4 未启用；本 verdict 只作 Lead 初验输入，不替代验收 L0–L6（尤其 L6 用户点检）与 Lead 提交前的门禁亲跑。
