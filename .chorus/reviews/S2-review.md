---
reviewer: "dev-reviewer"
task: "task-28 / task-30"
review_task: "task-31"
verdict: request-changes
checklist:
  acceptance: pass
  evidence: fail
  scope: pass
  gate: pass
  regression: pass
reasons:
  - "S2 产品功能独立复现通过：门禁全绿（7 files / 47 tests）；真实 Electron 窗口内五屏 hash 路由、内容/空态/loading/error、Command 只记录标注与 C-#### 提交、Tasks 详情、Team 6 卡/taskTeams 空态、Timeline 6 事件全部实测通过；页面无 DSH，无密钥，无伪执行；API 的 200/201/400/404/405、loopback、UTF-8、命令持久化均通过。"
  - "截图真实性可证：实现者 `tasks.png`（sha256 394ff6…）与本评审独立 CDP 捕获逐字节一致；`workspace.png`（sha256 95c12a…）是 Lead 建空 commands 种子前的版本（含『缺失 .chorus/commands.jsonl』告警），README 记录的 sha 与实际文件一致。建种子后本评审实测 API warnings 已空、UI 告警消失；当前真实窗口捕获 sha256 674c7e…。"
  - "必须修（交接证据/工作区状态）：`artifacts/s1-shell/chorus-window.png` 在交接时为只读（IsReadOnly=True）。`pnpm desktop:dev` / `--smoke` 在 capturePage 后写该文件即 EPERM 退出，故『S1 13 项 smoke 仍全 true』在当前交接态不可复现；本评审清除只读后才跑出 exit 0 / 13 项 true，评审结束已还原只读原状。"
  - "必须修（提交清单）：`.chorus/workspace.json` 与空种子 `.chorus/commands.jsonl` 仍是 untracked；若提交遗漏，新检出/新环境启动会重新出现缺失 commands 的 UI 告警。另 AGENTS L1 基线仍写 6 files/36 tests，实测为 7 files/47 tests（与 task-31 预期一致），需 Lead 更新。"
evidence_refs:
  - ".chorus/reviews/S2-review.md"
  - "src/daemon/README.md"
  - "src/daemon/api.ts"
  - "src/daemon/workspace-store.ts"
  - "src/daemon/command-store.ts"
  - "src/desktop/dev-server.ts"
  - "src/desktop/renderer/README.md"
  - "src/desktop/renderer/app.js"
  - "src/desktop/renderer/views.js"
  - ".chorus/workspace.json"
  - "artifacts/s2-ui/workspace.png"
  - "artifacts/s2-ui/tasks.png"
---

# S2 独立验收：daemon API + 五屏 UI

> 验收对象：task-28（S2-1 daemon/API）+ task-30（S2-2 五屏 UI）。验收任务：task-31。评审员：dev-reviewer。
> 方法：只读源码 + 门禁亲跑 + 真实 Electron 窗口内 CDP 驱动五屏/截图 + 直接请求全部 API + 独立浏览器弱网/断网态验证；作者自评与作者日志仅对照、不作证据。
> 结论：**request-changes**。S2 功能验收本身通过；阻塞项是交接工作区的证据文件只读（导致启动/S1 smoke 不可复现）与两个未跟踪 seed、基线文档陈旧。

## 0. 输入冻结

| 项 | 值 |
|---|---|
| HEAD | `c872442`（fix(desktop): use v1.4 round-cap Chorus icon；S2 未提交） |
| S2 新增/修改 | 新 `src/daemon/`（5 ts + README，最大 233 行）；`src/desktop/dev-server.ts` 挂载 `/api/*`；`.chorus/workspace.json` seed；`src/desktop/renderer/` 五屏（app 197 / views 271 / api 55 / index 71 / styles 189 行 + README）；`tests/unit/workspace-store.test.ts` 211、`desktop-renderer.test.ts` 137、扩展 `desktop-dev-server.test.ts` 270；`artifacts/s2-ui/` 证据 |
| 协议/基线 | 实测 7 files / 47 tests；任务卡预期 7/47；`src/daemon`、`src/desktop/renderer` 均有 README 五段；文件行数均 ≤300、测试 ≤400 |
| 环境限制 | 本 DSH shell 需 `ELECTRON_RUN_AS_NODE=$null`；本机受限会话下 `capturePage()` 需 `--disable-features=CalculateNativeWinOcclusion` 才不抛 `UnknownVizError`（见 §5）；`--no-sandbox` 仅本机证据用途 |

## 1. 门禁（亲跑）

| 门禁 | 结果 |
|---|---|
| `pnpm typecheck` | exit 0 |
| `pnpm build` | exit 0 |
| `pnpm test` | **7 files / 47 tests 全过**（workspace-store 6、desktop-renderer 11、desktop-dev-server 11 等） |
| `pnpm check` | version OK + layout OK（`scripts/check-layout.mjs` 已含 `daemon` 模块） |
| 代码规范 | `src/daemon/*` 69–233 行、`renderer/*` 55–271 行、测试 137–270 行；无新依赖；README 五段齐 |

## 2. API 验收（真实壳运行中直接请求）

基址 `http://127.0.0.1:5178`（服务只监听 `127.0.0.1`；代码另有 `isLoopback` 显式校验）：

| 请求 | 实测 |
|---|---|
| `GET /health` | 200 `chorus-desktop-ok` |
| `GET /api/state` | 200 Chorus / ai.chorus.desktop / chorus / 5178 |
| `GET /api/workspace` | 200；counts.tasks=1、events=6、commands=0、team=6、taskTeams=0；`warnings.missingFiles=[]`、corrupt=0、invalid=false；`notes[0]` 中文 UTF-8 完整 |
| `GET /api/tasks` | 200，1 条 T-0001（completed, owner=dev-implementer, revision=2） |
| `GET /api/tasks/T-0001` | 200，含 acceptance/writeScopes/evidence/owner/时间 |
| `GET /api/tasks/NOPE-404` | **404** `{error:"task-not-found"}`（JSON，无堆栈） |
| `GET /api/team` | 200，developmentTeam=6、taskTeams=[] |
| `GET /api/timeline?limit=5` | 200，5 条倒序事件；`limit=0` → **400**；默认 limit 返回 6 条 |
| `GET /api/commands` | 200 `[]` |
| `POST /api/commands {text,actor}` | **201** `C-0001`、status=pending、actor 回显；命令日志落盘一行 UTF-8 JSON |
| `POST` 非法 JSON / 空文本 / 数组体 | 均 **400** |
| `PUT /api/commands` / `GET /api/unknown` | 405 / **404** |
| Content-Type | `application/json; charset=utf-8` |
| 持久化闭环 | POST 后 GET 立即可见；读取 `.chorus/commands.jsonl` 的 `text` 与提交中文逐字一致；随后把测试命令清除、空种子恢复（0 bytes，sha256 `e3b0c442…`），API 重新 `[]` 且 warnings.missingFiles 仍空 |
| 只读边界 | 任务板/事件流 sha 在验收前后不变；daemon 仅命令追加有写路径，无执行/调度 API |

## 3. 五屏 UI（真实 Electron 窗口内 CDP 驱动）

启动：`electron . --no-sandbox --remote-debugging-port=<free> --disable-features=CalculateNativeWinOcclusion`；OS 级窗口 `MainWindowTitle=Chorus`、handle≠0；CDP 目标 `page title=Chorus url=http://localhost:5178/`。

| 屏 | 实测 |
|---|---|
| Workspace | `#/workspace`；计数 任务1 / 事件6 / 命令0 / 团队6；最近事件 6；最近命令空态；**无**「读取告警」banner（空 seed 生效）；footer `Electron dev shell · localhost:5178` |
| Team | `#/team`；6 张 member-card（Lead/dev-implementer/dev-reviewer/docs-curator/design-lead/visual-designer，含 role/domain/status）；taskTeams 空态「S3 迁移后出现」 |
| Tasks | `#/tasks`；全部/ready/in_progress/completed 筛选可用；ready → 空态；completed → T-0001 行；点击行 → `#task-detail` 加载 acceptance / WRITESCOPES / EVIDENCE / owner / 时间（只读） |
| Command | `#/command`；显著标注「**只记录，待 S3 调度执行**。提交会写入 .chorus/commands.jsonl（status=pending），不会立即执行、不改变任务状态」；提交中文命令 → 提示 `已记录 C-0001 · status=pending`，列表出现 `C-0001 … pending`；API 同步可见（随后清理测试命令） |
| Timeline | `#/timeline`；6 条事件倒序（kind/时间/task/agent） |
| 路由 | `#/team` 深链、刷新后仍为 team；`root[data-active-screen]`、`[data-nav].is-active`、标题同步 |
| 三态 | 弱网（1500ms 延迟）切屏捕获 `data-testid=loading-state`「正在加载 Workspace…」；CDP offline 切 Tasks 捕获 `error-state`「加载失败 / Failed to fetch / 重试」+ `daemon offline`；恢复后点「重试」回到正常内容；Team/Command/Tasks-filter 空态均实测 |
| 品牌/边界 | 全程 `body.innerText` 无 `dsh|deepseek`；截图目视无 DSH；五导航/Chorus/MVP 常驻工作区 chorus 保持；无白屏；Command 无伪执行 |

## 4. 截图真实性（任务重点）

| 证据 | 核验 |
|---|---|
| `artifacts/s2-ui/tasks.png` | sha256 `394ff6bc…` 与 README 一致；**与本评审独立 CDP 捕获逐字节相同**（同 sha、149409 bytes）→ 真实、可复现 |
| `artifacts/s2-ui/workspace.png` | sha256 `95c12abf…` 与 README 一致；图像显示「读取告警：缺失 .chorus/commands.jsonl」= Lead 建空 seed **之前**的真实状态；同目录 `electron-workspace.png` 同 sha |
| 当前状态对照 | 建 seed 后本评审真实窗口捕获 sha256 `674c7ef7…`（无告警，计数 1/6/0/6），与 app 自身 `capturePage` 落盘一致 → 旧截图可解释、非伪造 |
| S1 13 smoke | 清除截图只读属性后，`pnpm desktop:dev --smoke --no-sandbox --disable-features=CalculateNativeWinOcclusion` → exit 0、13/13 checks true（windowTitle/appName/appUserModelId/pageTitle/rendererReady/iconLoaded/navCount/navLabels/workspaceLabel/footerPort/preloadBridge/noDshBranding/screenshotWritten）；常驻启动自检亦 13/13 true |

## 5. 限制（如实记录）

1. **交接证据文件只读**：`artifacts/s1-shell/chorus-window.png` 在接收时为 `ReadOnly`；`pnpm desktop:dev` / `--smoke` 在 `capturePage` 后写证据即 `EPERM` 并退出。这是当前工作区启动/复验阻塞，不是 S2 代码缺陷；本评审为跑通而临时清除只读，结束已还原只读与原始 sha（`f962ce07…`）。
2. **本机截图环境**：评审时会话下 `capturePage()` 需 `--disable-features=CalculateNativeWinOcclusion`，否则 `UnknownVizError`；实现者 09:44 的证据运行未用该开关（可能为锁屏/远程会话状态差异）。正常桌面 L6 预期无需该开关。
3. **dev 态非打包**：任务栏/Alt-Tab/AUMID/关于页仍留用户 L6（截图只含 web 内容区，不含窗口 chrome）；`--no-sandbox`/sandbox:false/unsafe-inline CSP 为 dev 验收态，S4 打包前复核。
4. **单测边界**：S2 renderer 测试是静态断言（无浏览器自动化）；本轮五屏/三态/交互由评审 CDP 实跑补齐，测试本身不替代真实窗口。
5. **命令测试数据**：评审 POST 的 `C-0001`（API 与 UI 各一次）已删除并恢复空种子；`.chorus/commands.jsonl` 仍 0 bytes / sha `e3b0c442…`，无 `.chorus/commands.lock` 残留。

## 6. 必须修 vs 可后续

### 必须修（提交/L6 前）

- **M1 证据文件可写**：清除 `artifacts/s1-shell/chorus-window.png` 的只读属性（或改为运行时写入可容忍失败/独立证据路径），使 `pnpm desktop:dev` / `--smoke` 在交接态可直接复现 S1 13 项；当前交接态启动即失败。
- **M2 seed 入库**：把 `.chorus/workspace.json` 与空 `.chorus/commands.jsonl` 纳入提交；否则新检出会重新触发「缺失 commands」UI 告警并丢失 workspace 计数/团队 seed。
- **M3 基线文档**：AGENTS 验收 L1 基线由 6 files/36 tests 更新为 7 files/47 tests（与 task-31 预期一致）；由 Lead 更新。

### 可后续（不阻塞本切片）

- F1 重新生成 `artifacts/s2-ui/workspace.png`（当前是建 seed 前含告警的版本；真实性已证，但建议证据与最终状态一致）。
- F2 在 `src/desktop/README.md` 的本机限制里补一句 `capturePage` 的 `CalculateNativeWinOcclusion`/UnknownVizError 绕过（仅在受限/锁屏会话需要，禁止成为默认）。
- F3 非 `--smoke` 启动也会覆盖 S1 证据截图（与 S1 评审 F4 同）；建议只 smoke 写证据。
- F4 renderer 测试保持静态；真实窗口回归可继续用 `artifacts/s2-ui/capture-electron.mjs` 类脚本（非门禁）。
- F5 命令日志无分页/无鉴权、API 仅 loopback 是 MVP 已知限制；S3/S4 前复核。
- F6 任务栏/Alt-Tab/AUMID/关于页与打包品牌一致性留 L6/S4。

## 7. 是否可交用户 L6

**修完 M1/M2 后可交用户 L6**：S2 功能面（API 契约、五屏内容、三态、Command 只记录、无 DSH/无伪执行、S1 smoke）已独立跑通；但**当前交接态**直接启动会因只读证据文件失败，需先解除只读，且把两个 seed 纳入提交。L6 请用户重点看：五屏切换/信息密度、Command 标注与 C-#### 手感、任务栏与 Alt-Tab 图标（dev 态 caveat）、整体品牌观感；dev 态不能替代打包验收。

## 8. 复现（最小）

```powershell
$env:ELECTRON_RUN_AS_NODE = $null
pnpm typecheck; pnpm build; pnpm test; pnpm check
pnpm desktop:dev --no-sandbox    # 启动五屏（本机受限会话如遇 UnknownVizError 加 --disable-features=CalculateNativeWinOcclusion）
# API
Invoke-RestMethod http://127.0.0.1:5178/api/workspace
Invoke-RestMethod http://127.0.0.1:5178/api/tasks
Invoke-RestMethod 'http://127.0.0.1:5178/api/timeline?limit=5'
Invoke-RestMethod http://127.0.0.1:5178/api/team
Invoke-WebRequest -Method POST http://127.0.0.1:5178/api/commands -ContentType 'application/json' -Body '{"text":"测试命令"}'
```

## 9. 独立性声明

- 未把作者自评/日志当证据；五屏、三态、命令提交、API、截图一致性、S1 smoke 均本评审独立执行/比对。
- 只写 `.chorus/reviews/`；未改代码/资产、未 commit；测试命令与临时进程/临时文件已清理，S1 截图与 `.chorus/desktop` 运行时已还原到接收时状态（截图只读属性亦还原，故 M1 仍需处理）。
- 本 verdict 仅作 Lead 初验输入，不替代验收 L0–L6（尤其 L6 用户点检）与 Lead 提交前门禁亲跑。
