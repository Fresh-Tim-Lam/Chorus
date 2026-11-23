# src/daemon/ — Chorus daemon 数据层、HTTP API 与独立 chorusd 进程（S2-1 + S3-3a + S3-3b-1）

> **用途**：给 Chorus MVP 五屏提供只读数据视图与「用户命令」写入口；聚合工作区元数据、任务板、事件流与命令日志，并以 `/api/*` 暴露给桌面壳（S2-2 的五屏 UI 消费）；S3-3a 起支持单条命令派发到单个只读 Lead DSH session；**S3-3b-1 起 HTTP server 由独立 `chorusd` 进程承载，Electron 壳只是客户端**（壳关闭/重启不中断 daemon，见 `docs/design/0012-self-iteration-and-daemon-lifetime.md`）。
> **目标读者**：daemon owner、S2/S3-3 UI 实现者、验收者。
> **状态**：S2-1 数据层 + API 已实现；S3-3a 增加命令派发（202 异步）与结果合并（`command-results.jsonl`）；S3-3b-1 增加独立 daemon 进程/pid/health/优雅停止/启动恢复；**task-83 起显式 app root（代码/资源）与 workspace root（`.chorus/` 数据）分离**。graceful drain、持久 session、6 角色调度仍不在本模块（S3-3b-2/3）。

## 职责

- [`app-paths.ts`](lifecycle/app-paths.ts)：**task-83 app root/workspace root 路径纯逻辑**——app root 推导（`dist/daemon` 上溯两级）、renderer/assets/daemon launcher 默认路径；外部 workspace 不需要自己的 `dist/`；
- [`daemon-config.ts`](lifecycle/daemon-config.ts)：**chorusd CLI 配置**——`--app-root`、`--workspace-root`、renderer/assets override、版本从 app root 读、显示身份从 workspace root 读；
- [`workspace-identity.ts`](workspace/workspace-identity.ts)：**`/api/state` additive 身份**——读 `.chorus/workspace.json` 的 id/name（缺失时 basename），返回 `chorus|plain`，不暴露绝对路径；
- [`workspace-store.ts`](workspace/workspace-store.ts)：只读聚合 `.chorus/workspace.json`（工作区 + 开发团队 roster + taskTeams）、`.chorus/tasks/board.jsonl`（last-write-wins 回放）、`.chorus/metrics/events.jsonl`（时间线）、命令日志；提供 `getSnapshot()` / `listTasks()` / `getTask(id)` / `getTeam()` / `listEvents(limit)` / `listCommands()`；
- [`workspace-brief.ts`](workspace/workspace-brief.ts)：**S3-3c 只读工作区简报 + Lead prompt wrapper**——派发时把 workspace 元数据/counts/任务简表/团队/taskTeams/最近事件命令压成 ≤4KB 快照（明确标注「派发时快照、不是实时、禁止改文件」），并包一层只读单轮/优先直接回答/总结类不调工具的指令；超长逐级裁剪、按字节硬截断，不读 `.env`/不含 key；
- [`runtime-messages.ts`](commands/runtime-messages.ts)：**S3-3c runtime 入队**——`POST /api/runtime/messages` 校验 `{text}` → 追加 `channel="runtime"` command → `RuntimeQueue.enqueue` → 202 `{commandId,status:"queued"|"running",queued,depth}`（busy 排队，不 409）；同时导出 `createRuntimeQueue`（启动 recovery）；legacy 手工路径不变；
- [`api-http.ts`](http/api-http.ts)：`api.ts` 抽出的 JSON 响应/错误体/受限请求体读取（S3-3c 为 api.ts 减行、避免棘轮膨胀）；
- [`runtime-routes.ts`](http/runtime-routes.ts)：`POST /api/runtime/messages` 与 `GET /api/runtime/queue` 的路由处理（S3-3c 从 api.ts 抽出；draining 503、body 400）；
- [`read-routes.ts`](http/read-routes.ts)：workspace/tasks/task detail/team/timeline 只读路由（S3-3d 从 api.ts 抽出，保持原 200/400/404/405 语义）；
- [`dev-annotation-store.ts`](annotations/dev-annotation-store.ts)：**dev 点选批注存储（task-78）**——append-only `.chorus/dev-annotations.jsonl`（schema `chorus/dev-annotation/v1`），按 id last-write-wins、revision 递增；坏行容错、`.chorus/dev-annotations.lock` 串行写；不硬删除，`open|resolved`；可选 `traceId`/`stepId` 关联；
- [`dev-trace-store.ts`](annotations/dev-trace-store.ts)：**UI-48 dev 复现轨迹存储**——append-only `.chorus/dev-traces.jsonl`（schema `chorus/dev-trace/v1`），每条 trace 含步骤序号/时间戳/点击目标/主区状态快照；最多 500 步，只保留 white-list 字段，不存输入值/文件内容；`.chorus/dev-traces.lock` 串行写；
- [`dev-annotation-routes.ts`](http/dev-routes.ts)：**dev 批注/轨迹 HTTP 路由**——`GET/POST /api/dev/annotations`、`PATCH /api/dev/annotations/:id`、`GET/POST /api/dev/traces`；400/404/405/409；loopback 由 api.ts 统一校验；内容不执行/不注入 DOM；
- [`decision-store.ts`](decisions/decision-store.ts)：**S3-3d 持久决策存储**——append-only `.chorus/decisions.jsonl` + `.chorus/decisions.lock`，按 id last-write-wins；idempotencyKey 幂等、pending→resolved/cancelled revision+1、expired 按 expiresAt 计算；重启恢复 pending；不自动执行 defaultAction；协议/校验来自 [`../contracts/decision/`](../contracts/decision/README.md)；
- [`decision-routes.ts`](http/decision-routes.ts)：**S3-3d 决策 HTTP 路由**——创建/列表/详情/resolve/cancel/wait 长轮询；resolve 仅 actor=user（agent 403）；写操作 draining 503；
- [`evidence/README.md`](evidence/README.md)：**D-141 证据文件监听**——监听 docs/evidence 文本变化，debounce 后调用 rebind 传播并派生“需重审”；kill switch `CHORUS_EVIDENCE_REBIND_WATCH=off`；
- [`api.ts`](http/api.ts)：`/api/*` 路由与 JSON 语义（200/201/202/400/404/405/409/500），含请求体解析与 loopback 校验；S3-3a 增加 `POST /api/commands/:id/dispatch`（委托 `src/runtime/dispatch/command-dispatcher`）与 `GET /api/commands` 结果合并；S3-3b-2 增加内部 `POST /api/daemon/drain`（跨进程优雅停止）并在 draining 期间对写路由返回 503；由 `src/daemon/http/server.ts` 挂载；
- [`main.ts`](main.ts)：**`chorusd` CLI 入口**（`--foreground` 前台常驻、`--ensure` 复用或拉起、`--stop` 优雅停止、`--status` 打印健康、`--drain-timeout` 秒；`--workspace-root` 数据根、`--app-root` 代码/资源根）；启动 `src/daemon/http/server.ts` 的 `startDevServer`（显式 workspaceRoot；renderer/资产来自 app root），写 pid/json、打印 URL、SIGTERM/SIGINT/HTTP drain 进入 graceful drain、启动恢复 running command；`/api/state` 额外带 workspace 显示名/种类；
- [`drain.ts`](lifecycle/drain.ts)：**S3-3b-2 graceful drain 纯逻辑**——轮询 `.chorus/command-results.jsonl` 等待 running command 完成；超时用 `markInterruptedCommands` 标 interrupted；返回 `{drained,timedOut,waitedMs,running,interrupted}`；
- [`drain-state.ts`](lifecycle/drain-state.ts)：draining 进程内状态 + 跨进程 drain 请求（Windows 外部 SIGTERM 不触发 JS handler，`daemon:stop` 走 `POST /api/daemon/drain`）；
- [`daemon-control.ts`](lifecycle/daemon-control.ts)：daemon 生命周期控制纯逻辑——pid/json 读写、`/health` 探测、已有健康 daemon 复用、优雅停止（先 HTTP drain，等待 > drain timeout，超时才 SIGKILL）；detached spawn 实现见 [`daemon-spawn.ts`](lifecycle/daemon-spawn.ts)；
- [`daemon-spawn.ts`](lifecycle/daemon-spawn.ts)：**S3-3b-3c detached 启动 + 启动日志**——stdout/stderr 追加到 `.chorus/daemon/chorusd.log`（父进程 spawn 后关闭 fd，保留 detached/unref；记录 launch 时间/args/pid/错误，不写 key），Electron 宿主注入 `ELECTRON_RUN_AS_NODE=1`；task-83 起 launcher 默认 app root `dist/daemon/main.js`、cwd=app root，不读 workspace 的 `dist/`；
- [`daemon-startup.ts`](lifecycle/daemon-startup.ts)：**S3-3b-3c 启动重试/诊断**——`ensureDaemonWithRetry` 有限次短退避、attempts 历史、失败抛 `DaemonStartupError`（含脱敏 daemon 日志尾部）；`describeDaemonHealth`/`daemonLogTail` 供桌面 watchdog/错误 UI 使用；
- [`daemon-recovery.ts`](lifecycle/daemon-recovery.ts)：启动恢复（latest `running` → 追加 `failed(interrupted)`，历史保留、可重试）与 `artifacts/s3-daemon/daemon-events.jsonl` 生命周期证据；
- [`supervisor-control.ts`](supervisor/supervisor-control.ts)：**S3-3b-3a supervisor 控制逻辑**——`.chorus/daemon/supervisor.json`（pid/daemonPid/restarts/lastExit/appRoot）、单实例锁 `supervisor.lock`、指数退避 `computeBackoffDelay()`、计划停止文件 `planned-stop`、`delegateStopToSupervisor()`（daemon:stop 在 supervisor 运行时委托它停止）；supervisor 脚本见 [`../../scripts/chorusd-supervisor.mjs`](../../scripts/chorusd-supervisor.mjs)，task-83 起 daemon script/子进程 cwd 用 app root；
- 所有 daemon 内数据/传输 DTO 已迁 [`../contracts/daemon-api.ts`](../contracts/daemon-api.ts)，本模块只保留实现与 store/route。

## S3-3b-1 独立 chorusd 进程

```text
Electron 壳 (客户端) --HTTP--> chorusd (独立 node 进程; pid/health 落盘 .chorus/daemon/)
      │                              │
  关闭/重开壳不影响 daemon      启动恢复: running → failed(interrupted)，可重试
```

- **启动**：`pnpm daemon:dev`（build + 前台 `node dist/daemon/main.js`）；`pnpm desktop:dev`（build + `--ensure` + electron 壳）；壳启动时也会 `ensureDaemon()`（探测 `/health` → 复用；无则 detached spawn，Electron 宿主用 `ELECTRON_RUN_AS_NODE=1`）。
- **停止**：`pnpm daemon:stop`（读 `.chorus/daemon/chorusd.pid` → `POST /api/daemon/drain` 请求 drain；等待时间 > `drainTimeoutMs` + 余量，绝不 SIGKILL 正在 drain 的进程）；supervisor 运行时 `daemon:stop` 自动委托 supervisor（见 S3-3b-3a），不会复活；`pnpm daemon:status` 看 pid/health。
- **落盘**：`.chorus/daemon/chorusd.pid`、`.chorus/daemon/chorusd.json`（pid/port/url/workspace/version/startedAt）、`.chorus/daemon/daemon-events.jsonl`（启动/停止/复用/恢复事件）；整个目录 gitignored。
- **壳边界**：`src/desktop/main.ts` 不再 `startDevServer`；`window-all-closed` 只 `app.quit()`，不杀 daemon（daemon 生命周期由 `daemon:stop` 管理）。
- **启动恢复**：daemon 启动时若 `command-results.jsonl` 最新状态仍为 `running`，追加 `failed`（`error.category="interrupted"`、`name="DaemonRestartError"`），不覆盖历史；因 dispatcher 允许 latest=failed 重试，UI「重试」即可恢复。
- **端口**：默认 5178，占用时沿用 `startDevServer` 的自动递增；pid/json 记录实际端口/URL。

## task-83 app root / workspace root 分离

- **定义**：app root 承载代码、`dist/`、renderer/assets；workspace root 只承载 `.chorus/` 数据。daemon 的 `--workspace-root` 显式指定数据根，`--app-root`/`--renderer-dir`/`--assets-dir` 指定代码与资源；外部 workspace 不需要自己的 `dist/`。
- **启动链**：`daemon-spawn` 从 launcher 推导 app root 并传 `--app-root`、以 app root 为 cwd，默认 launcher 取 app root `dist/daemon/main.js`；supervisor 同样使用 app root 的 script/cwd，`.chorus/daemon/` 仍写 workspace root。
- **数据面**：`startDevServer` 必须显式传 `workspaceRoot`，不再从 rendererDir 上溯；`/api/state` additive `workspaceName/workspaceKind`（来自 workspace 身份），不新增绝对路径；原 `workspaceRoot` 字段保留到 P1 脱敏。
- **未做**：多工作区注册表/切换（task-84/85）；plain workspace 的初始化。

## S3-3b-3c 启动日志、重试与桌面 watchdog

- **启动日志**：`launchDaemonDetached` 不再 `stdio:'ignore'`；daemon 的 stdout/stderr 追加到 `.chorus/daemon/chorusd.log`（目录 gitignored），文件含每次 spawn 的时间、launcher args、pid，以及 daemon 自身的启动 JSON/错误堆栈；不写 key。父进程 spawn 后立即关闭 log fd，detached/unref 语义不变。
- **启动重试**：`ensureDaemonWithRetry`（`daemon-startup.ts`）默认 3 次、退避 600/1200ms；每次尝试经 `onAttempt` 记录事件；全部失败抛 `DaemonStartupError`（attempts + 脱敏 log 尾部 + `logFile`），桌面壳据此显示明确错误、不创建假可用窗口。
- **桌面 watchdog**（`src/desktop/daemon/daemon-session.ts`）：窗口打开后每 2.5s detectDaemon；死亡/健康检查失败时把 connection pill 改为 `daemon 离线 · 正在重连…` 并插入 banner，调用 ensure 重启/重连（URL 变化 loadURL，否则 reload）；失败按指数退避，成功后移除 banner；事件写 `artifacts/s3-daemon/daemon-events.jsonl`。
- **关壳**：只 detect 后如实写 `shell closed; chorusd alive/dead pid=…`，不主动停 daemon。

## S3-3b-2 graceful drain + Lead session resume

```text
SIGTERM/SIGINT/HTTP drain ──► draining: POST /api/commands、POST .../dispatch → 503
                              │
                              ├─ 等待 running command 到 completed/failed（--drain-timeout，默认 30s）
                              ├─ 超时仍 running → 追加 failed(interrupted)（历史保留、可重试）
                              └─ 事件日志 draining / drain-waited|drain-timeout / drain-interrupted / stopped
```

- **触发**：POSIX 下 SIGTERM/SIGINT；**Windows 外部 `process.kill(pid,'SIGTERM')` 不会触发 JS handler**，因此 `daemon:stop` 优先调用内部 `POST /api/daemon/drain`（幂等），由 daemon 主进程执行同一 drain 流程；`--drain-timeout <秒>` 默认 30（可传 90 等）。
- **drain 期间**：`GET /api/*` 仍可读；新 command/dispatch 返回 503 `{error:"daemon-draining",detail}`；已接受的 running command 不被取消，等它自然完成。
- **stop 等待**：`daemon-control.stopDaemon` 从 `chorusd.json` 读 `drainTimeoutMs`，默认等待 `drainTimeoutMs + 15s` 后才 SIGKILL；正常路径不 forced（证据 `stop.forced` 不存在/`stopDidNotForce`）。
- **事件**：`artifacts/s3-daemon/daemon-events.jsonl` 追加 `draining`、`drain-waited`（含 waitedMs/running/drained）或 `drain-timeout`、`drain-interrupted`、`stopped`。
- **Lead session resume**：`src/runtime/session/lead-session.ts` 持久化 `.chorus/runtime/lead-session.json`；daemon 重启后下一次派发先 `resumeSession`+`session.run`，失败 fallback 新 session 且 `resumed=false/reason` 落盘（详见 `src/runtime/README.md`）。
- **与启动恢复的关系**：drain 成功完成 → 重启后无 running 需要恢复；daemon 被强杀/崩溃 → 下次启动恢复 running→interrupted（S3-3b-1 已有）。

## S3-3c 工作区简报注入 + 输出预算

- **简报**：`api.ts` 创建 dispatcher 时传 `promptBuilder`，每次派发调用 `buildLeadDispatchPrompt()` 重新读 `.chorus/` 快照（任务/团队/事件/命令可能已变），生成 ≤4096B 只读简报；`workspace-brief.ts` 负责数据压缩、控制字符清洗、超长逐级裁剪与硬截断标记。
- **prompt wrapper**：`你是 Chorus Lead（只读单轮）… [只读工作区简报 | 派发时快照] … [用户命令] … [执行要求]`——总结/状态类问题优先直接引用简报回答、不调工具、不改文件。
- **输出预算**：`DSH_LEAD_DEFAULTS.maxTokens` 1024 → **4096**（S3-3c），避免总结类命令 completed 但 `finishReason=max-tokens` 空 result；`requestTimeoutMs` 不变。
- **证据**：`artifacts/s3c/workspace-brief-report.json` + `command.png`（真实 Electron 窗口派发，brief 1965B / prompt 2735B / result 850 字 / finish=completed；旧 C-0005/C-0006 记录不变）。

## S3-3b-3a supervisor 自动拉起 + 计划停止

```text
scripts/chorusd-supervisor.mjs ──spawn──► dist/daemon/main.js --foreground（daemon 自己写 pid/health/drain）
        │ 非计划退出：500ms→1s→2s→4s→8s→10s 指数退避重启
        │ 计划停止：.chorus/daemon/planned-stop → daemon --stop（drain）→ supervisor 退出、不复活
        └ 单实例锁 supervisor.lock + supervisor.json；日志 supervisor.log / supervisor-daemon.log
```

- **scripts**：`daemon:supervise`（`--ensure`：已有 supervisor 复用；否则 detached 启动并等 daemon health）、`supervisor:stop`、`supervisor:status`；`daemon:stop` 在 supervisor 运行时写 `planned-stop` 并等 supervisor 优雅停止（`viaSupervisor:true`），supervisor 内部调 `daemon --stop` 时用 `CHORUS_SUPERVISOR_INTERNAL=1` 避免递归。
- **状态**：`.chorus/daemon/supervisor.json`（pid/daemonPid/restarts/startedAt/lastExit/state）、`supervisor.lock`、`planned-stop`、`supervisor.log`（JSONL 事件）、`supervisor-daemon.log`（daemon stdout/stderr）；目录已 gitignore。
- **恢复语义**：kill -9 daemon 后 supervisor 在 ≤10s 内重启新 daemon（实测首启 656ms、二次退避 1211ms）；计划停止不做自动复活。supervisor 自身崩溃后再次 `daemon:supervise` 会接管：若旧 daemon 仍健康则先优雅停掉再重启，避免双 daemon。
- **证据**：`artifacts/s3-supervisor/supervisor-report.json`（checks.allPassed=true）；未做 supervisor 自身高可用/双实例切换（后续 S3-3b-3b）。

## HTTP API（本模块提供，dev server 挂载）

| 方法与路径 | 说明 | 成功状态 |
|---|---|---|
| `GET /api/workspace` | 快照：工作区/团队/计数/最近事件/命令数/读取 warning | 200 |
| `GET /api/tasks` | 任务板只读回放数组（last-write-wins） | 200 |
| `GET /api/tasks/:id` | 单个任务；不存在 `{error:"task-not-found"}` | 200 / 404 |
| `GET /api/team` | `{ developmentTeam, taskTeams }` | 200 |
| `GET /api/timeline?limit=50` | 事件倒序（limit 1..500，非法 400） | 200 / 400 |
| `GET /api/commands` | 命令数组（按 id 升序），每条带 `channel: "legacy"|"runtime"`（缺省归一为 legacy）并合并 `result`（`null` 或 `{status: running/completed/failed, route?, slowReview?, slowLeaderStatus?: skipped/completed/failed, slowLeaderDissent?, result?, error?, sessionId?, durationMs?, startedAt, completedAt?}`，来源 `.chorus/command-results.jsonl`） | 200 |
| `POST /api/commands` | body `{text, actor?}`；返回 pending legacy command（draining 时 503） | 201 / 400 / 503 |
| `POST /api/runtime/messages` | **S3-3c 单 worker 队列入口**：校验 `{text}` → 追加 `channel="runtime"` command → 入队；返回 202 `{commandId,status:"queued"|"running",queued,depth}`（busy 不 409）；结果从 `GET /api/commands` 查；draining 503 | **202** / 400 / 503 |
| `GET /api/runtime/queue` | 队列状态 `{channel:"runtime",depth,running,queued,total}`（只读；不自动执行 legacy） | 200 |
| `POST /api/commands/:id/dispatch` | 旧路径：触发单条命令异步派发（不阻塞 HTTP），命令不存在 404、已有 running/completed/failed 或 runtime 忙 409；成功返回 `{commandId,status:"running",startedAt}`；draining 时 503 | **202** / 404 / 409 / 503 |
| `POST /api/daemon/drain` | 内部跨进程优雅停止请求（`daemon:stop` 用）：进入 draining 并返回 202；幂等 | **202** / 405 |
| `POST /api/decisions` | **S3-3d 创建决策**：结构化 DecisionRequest（必填 idempotencyKey/title/summary/kind/blocking；选项/推荐/风险/证据/expiresAt 可选）；同 idempotencyKey 幂等返回已有（200），新决策 201；draining 503 | **201** / 200 / 400 / 503 |
| `GET /api/decisions?status=pending\|resolved\|expired\|cancelled` | 决策列表 `{decisions,pending}`，pending 优先；status 非法 400 | 200 / 400 |
| `GET /api/decisions/:id` | 单条决策；不存在 404 | 200 / 404 |
| `POST /api/decisions/:id/resolve` | 用户拍板 body `{action: approve\|reject\|choose\|request_changes, optionId?, note?, actor:"user"}`；只有 actor=user 允许（agent 403），revision+1 持久化；已 resolved/cancelled 409、expired 410 | 200 / 400 / 403 / 404 / 409 / 410 |
| `POST /api/decisions/:id/cancel` | agent 取消自己的 pending body `{reason, actor?}`；记录原因/revision；已终态 409 | 200 / 400 / 404 / 409 |
| `GET /api/decisions/:id/wait?timeoutMs=` | 有界长轮询（0..30000ms，默认 10000）：返回 `{decision,timedOut,waitedMs}`；超时仍 pending，绝不表示批准 | 200 / 400 / 404 |
| `GET /api/dev/annotations` | **task-78 dev 批注列表**：折叠后的最新快照 `{annotations,skippedLines,missing}`；坏行只计数不抛错 | 200 |
| `POST /api/dev/annotations` | 创建批注 body `{selector,tag?,testid?,dataPath?,dataNav?,text?,note?,rect?,viewport?,route?,url?}`；返回 revision=1、status=open 的 `chorus/dev-annotation/v1` | **201** / 400 |
| `PATCH /api/dev/annotations/:id` | 更新 `{note?,selector?,text?,status?:open\|resolved,expectedRevision?}`；revision+1、last-write-wins；expectedRevision 不匹配 409；不做硬删除；可选 `traceId`/`stepId` 创建时关联 | 200 / 400 / 404 / 409 |
| `GET /api/dev/traces` | **UI-48 dev 轨迹列表**：按 startedAt 倒序 `{traces,skippedLines,missing}`；坏行只计数；每步只含安全 target/state | 200 |
| `POST /api/dev/traces` | 创建一条完整复现轨迹 body `{id,startedAt,endedAt,durationMs,truncated,steps}`；步骤 ≤500；返回 `chorus/dev-trace/v1` | **201** / 400 |

S1 的 `GET /health` / `GET /api/state` 仍由 `src/daemon/http/server.ts` 提供、行为不变。
所有响应 `content-type: application/json; charset=utf-8`；错误体为 `{ error, detail? }`。

### S3-3d 决策/拍板协议

- **写入**：agent 通过 `POST /api/decisions` 提交结构化 DecisionRequest；同 `idempotencyKey` 幂等返回已有，不重复创建；agent 提交后只等待/继续，不反复提醒用户。
- **拍板**：只有 `actor:"user"` 可调用 resolve（approve/reject/choose/request_changes）；agent 调用返回 403；record 带 `revision+1`、时间、note、resolution，append-only 持久化，重启后 pending 仍可 resolve。
- **等待**：agent 用 `GET /api/decisions/:id/wait?timeoutMs=` 有界长轮询；超时返回 timedOut=true 且 decision 仍 pending，绝不表示批准；`src/runtime/decision/decision-client.ts` 封装 create/list/get/wait/cancel（故意无 resolve）。
- **过期/取消**：`expiresAt` 到期在读取时显示 `expired`（不会自动执行 defaultAction）；agent 可 cancel 自己的 pending 并记录原因；defaultAction 仅存审计，首版不自动拍板。
- **UI**：Command 屏内嵌最小 Decisions Inbox（pending 数量/卡片/选项/推荐/风险/证据/历史/用户 action）；视觉与体系化布局后续由设计团队重做（task-60/61）。

### S3-3a 派发语义与只读边界

- `POST /api/commands/:id/dispatch` 只做「抢占 + 调度」：立即 202，真实执行在后台；结果由 `GET /api/commands` 的 `result` 字段反映（pending→running→completed/failed）。
- 幂等/重试：同一 commandId 最新结果 running/completed 时再次派发返回 409 `{error:"already-dispatched", status}`；**最新结果 failed 时允许重试**（202，追加 attempt+1 的新 running→completed/failed，历史行保留、不覆盖）；同一时刻只允许一条命令在跑，第二条返回 409 `{reason:"runtime-busy"}`。
- **S3-3c 派发 prompt**：每次派发由 `workspace-brief.ts` 构造 ≤4KB 只读工作区简报并包一层「只读单轮/优先直接回答/总结类不调工具/不要改文件」wrapper；简报是派发时快照，不是实时数据。
- **S3-3c 单 worker 切片**：`POST /api/runtime/messages` 是新的自动路径——快 leader（现有 Lead session）输出 JSON 路由，answer 直接 completed，delegate 交给独立 worker session（`.chorus/runtime/worker-session.json`）执行；快 leader 判定高影响/歧义/冲突/不可逆/安全/架构/多角色时可在 worker 前请求一次慢 leader 非审批审查（独立 `.chorus/runtime/slow-leader-session.json`），意见注入 worker prompt，失败默认继续 worker 但结果/事件明确标注失败；事件写 `.chorus/runtime/slice-events.jsonl`。旧 `POST /api/commands` + `POST /api/commands/:id/dispatch` 不传 executeTurn，仍是旧单 Lead 行为（可回退路径）。
- **S3-3c 队列**：`RuntimeQueue` 只管理 `channel="runtime"` 命令；单 worker 串行，busy 时入队（新入口 202 queued，不再 409）；`onSettled` 后自动 pump 下一条；failed 不自动重试；API 创建时 `recover()` 把无结果的 runtime 命令放回队列（running/interrupted/completed/failed 不重跑），legacy 不自动执行。队列状态以 commands+results 为准，不建易失文件。
- **S3-3c Command 屏**：主按钮「发送到运行时」→ `/api/runtime/messages`；「仅记录」+ 旧「派发到 Lead」保留为 legacy 路径；行内显示 channel/route/状态，banner 显示队列 running/depth/total。
- 失败不伪造：runtime 抛错/`finishReason=error` 时写 `failed`（无 `result` 字段），`error` 含 redact 后的类别/消息；`GET /api/commands` 的 `result` 含 `attempt`，UI 对 failed 行展示「重试」按钮（重试走同一 dispatch 接口）。
- **Electron 宿主**：`src/runtime/` 会对 Electron 主进程的 runtime 子进程注入 `ELECTRON_RUN_AS_NODE=1`（SDK 用 electron.exe 作 Node 运行 dsh bin），daemon 侧无需感知；普通 Node 宿主不注入。
- **只读强制**：派发下层 `src/runtime/session/dsh-runtime.ts` 固定子进程 `DSH_PERMISSION_MODE=read-only`，并清洗宿主继承的 danger-full-access/workspace-write；用户命令不能执行 shell 或写工作区文件（dsh sandbox 拦截）。被拦截时模型文本（如 `CHORUS_READONLY_BLOCKED`）落在 `result`，状态可能仍是 `completed`——调用方不能把 completed 一律当成功（S3-3b 增加 denied 语义）。
- 审批流未启用：S3-3a 只允许纯文本无副作用命令；工具/审批设计属 S3-3b。

## 边界

- 只读任务板/事件流；写入口是命令追加 + 命令派发（不碰任务状态机；派发委托 `src/runtime/`，不在此实现模型调用）；
- **进程边界（S3-3b-1）**：daemon 是独立 node 进程，Electron 壳只做客户端；壳关闭不杀 daemon，daemon 停止必须显式 `daemon:stop`；
- 不实现 graceful drain/双实例切换/持久 session（S3-3b-2/3）；`--stop` 只做 SIGTERM 优雅关闭，在跑命令若未完成由下次启动恢复为 interrupted；
- 不实现 6 角色调度、审批 UI/answerer、工具审批（S3-3b）；
- 不做鉴权（仅 loopback 绑定 + 显式 loopback 校验）；不对外监听；
- 不实现 UI（S2-2/S3-3 在 renderer 消费这些 API）。

## 依赖

- 上游：`src/tasks/board-lock.ts`（跨进程锁，命令 id 防并发重复）、`src/tasks/task-store.ts`（任务模型类型，只读回放不写）、`src/contracts/daemon-api.ts`（DTO/API 形状）与 `src/contracts/decision/`（协议/纯校验）、`src/runtime/`（命令派发与只读 Lead runtime、结果存储）、`src/daemon/http/server.ts`（S3-3b-1 复用 `startDevServer` 挂载静态资源与 `/api/*`）、`.chorus/` 数据文件约定；
- 下游：`src/desktop/main.ts`（壳作为 daemon 客户端）；S2-2 五屏 UI；S3 迁移后的任务团队。

## 设计取舍

- 每次请求从磁盘重读（无缓存）：MVP 数据量小，换取「POST 命令后立刻可见」与实现简单；
- 读取容错优先：坏行/缺失文件降级为空集 + `warnings`，不把解析异常变成 500；
- 命令 id 用 `C-####` 递增，锁内先重读再分配；命令日志 append-only，不删除不改写；
- REST 形状保持「集合=数组、单体=对象、错误=`{error}`」；不引入框架/新依赖；
- 派发是异步 202 + 后台执行：HTTP 不被模型调用阻塞；命令状态由 append-only `command-results.jsonl` 合并进 GET，幂等/并发/失败语义由 dispatcher 保证。

## 约束

- 数据文件 schema：`workspace.json` 为 `chorus/workspace/v1`，命令日志一行一条 `{id,text,actor,status,ts,channel?}`（channel 缺省=legacy；runtime 才自动排队），命令结果一行一条 `{commandId,status,startedAt,...}`（append-only，last-write-wins 读取）；决策 `.chorus/decisions.jsonl` 一行一条 `chorus/decision/v1` 快照（append-only、last-write-wins、锁 `.chorus/decisions.lock`）；
- daemon 落盘 schema：`.chorus/daemon/chorusd.json` 为 `chorus/daemon/v1`（`{pid,port,host,url,workspaceRoot,rendererDir,assetsDir,version,appName,appId,workspaceId,platform,startedAt}`），`chorusd.pid` 为纯文本 pid；`/health` 仍返回 `chorus-desktop-ok`，不新增/变更 API 语义；
- 新文件源码 ≤300 行；不修改 renderer/main/preload 之外的壳文件（S2-2/S3-3 范围）；
- supervisor 状态 schema：`supervisor.json` 为 `chorus/daemon-supervisor/v1`；`supervisor.lock`/`planned-stop` 为短生命周期控制文件；supervisor 只能通过 `scripts/chorusd-supervisor.mjs` 启动（`daemon:supervise`），避免双开；
- 只读边界由 runtime 强制（见 `src/runtime/README.md`）；daemon 不提供绕过只读的派发参数；
- 已知限制：无分页（任务/命令全量返回，MVP 数据量可接受）；无鉴权仅限 loopback；`/api/state` 与 daemon 快照中的 workspace 字段来源不同（前者是壳状态、后者是数据文件）；daemon 自身重启会中断在跑命令（已恢复为 interrupted，S3-3b-2 做 drain）；supervisor 自身未做 HA/双实例切换（S3-3b-3b），崩溃后靠人工 `daemon:supervise` 接管。

## 子文件夹（B4 已迁入，task-99）

B4 已按审计目标树纯移动；`src/daemon/main.ts` 与 `dist/daemon/main.js` 不动。

- [`http/`](http/README.md)：HTTP 路由、请求/响应与 server（B4 从 desktop/dev-server 迁入）。
- [`lifecycle/`](lifecycle/README.md)：进程控制/启动/恢复/drain/配置/路径。
- [`supervisor/`](supervisor/README.md)：supervisor 控制逻辑；脚本仍在 `scripts/`。
- [`workspace/`](workspace/README.md)：工作区聚合/简报/身份/JSONL。
- [`commands/`](commands/README.md)：runtime 入队入口（command-store 已归 runtime/dispatch）。
- [`decisions/`](decisions/README.md)：decision store；协议/校验去 contracts。
- [`annotations/`](annotations/README.md)：dev 批注存储；路由去 http。

- [pre-read/summary-store.ts](pre-read/summary-store.ts): Pre-Read append-only summary store (A2) under .chorus/agents/pre-read/summaries/; see [pre-read/README.md](pre-read/README.md).
