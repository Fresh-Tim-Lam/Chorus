# src/daemon/ — Chorus daemon 数据层与 HTTP API（S2-1 + S3-3a）

> **用途**：给 Chorus MVP 五屏提供只读数据视图与「用户命令」写入口；聚合工作区元数据、任务板、事件流与命令日志，并以 `/api/*` 暴露给桌面壳（S2-2 的五屏 UI 消费）；S3-3a 起支持单条命令派发到单个只读 Lead DSH session。
> **目标读者**：daemon owner、S2/S3-3 UI 实现者、验收者。
> **状态**：S2-1 数据层 + API 已实现；S3-3a 增加命令派发（202 异步）与结果合并（`command-results.jsonl`）。调度、6 角色 session、审批流仍不在本模块（S3-3b）。

## 职责

- [`workspace-store.ts`](workspace-store.ts)：只读聚合 `.chorus/workspace.json`（工作区 + 开发团队 roster + taskTeams）、`.chorus/tasks/board.jsonl`（last-write-wins 回放）、`.chorus/metrics/events.jsonl`（时间线）、命令日志；提供 `getSnapshot()` / `listTasks()` / `getTask(id)` / `getTeam()` / `listEvents(limit)` / `listCommands()`；
- [`command-store.ts`](command-store.ts)：append-only `.chorus/commands.jsonl`，`appendCommand(text, actor)` 校验文本（非空/≤4000 字符）、生成 `C-0001` 递增 id、`status: "pending"`、真实时间；跨进程追加用 `.chorus/commands.lock` 串行化；
- [`api.ts`](api.ts)：`/api/*` 路由与 JSON 语义（200/201/202/400/404/405/409/500），含请求体解析与 loopback 校验；S3-3a 增加 `POST /api/commands/:id/dispatch`（委托 `src/runtime/command-dispatcher`）与 `GET /api/commands` 结果合并；由 `src/desktop/dev-server.ts` 挂载；
- [`jsonl.ts`](jsonl.ts)：容错 JSON/JSONL 读取（缺失/坏行不抛错，计数返回）；
- [`types.ts`](types.ts)：数据与传输类型。

## HTTP API（本模块提供，dev server 挂载）

| 方法与路径 | 说明 | 成功状态 |
|---|---|---|
| `GET /api/workspace` | 快照：工作区/团队/计数/最近事件/命令数/读取 warning | 200 |
| `GET /api/tasks` | 任务板只读回放数组（last-write-wins） | 200 |
| `GET /api/tasks/:id` | 单个任务；不存在 `{error:"task-not-found"}` | 200 / 404 |
| `GET /api/team` | `{ developmentTeam, taskTeams }` | 200 |
| `GET /api/timeline?limit=50` | 事件倒序（limit 1..500，非法 400） | 200 / 400 |
| `GET /api/commands` | 命令数组（按 id 升序），每条合并 `result`（`null` 或 `{status: running/completed/failed, result?, error?, sessionId?, durationMs?, startedAt, completedAt?}`，来源 `.chorus/command-results.jsonl`） | 200 |
| `POST /api/commands` | body `{text, actor?}`；返回 pending command | 201 / 400 |
| `POST /api/commands/:id/dispatch` | 触发单条命令异步派发（不阻塞 HTTP），命令不存在 404、已有 running/completed/failed 或 runtime 忙 409；成功返回 `{commandId,status:"running",startedAt}` | **202** / 404 / 409 |

S1 的 `GET /health` / `GET /api/state` 仍由 `src/desktop/dev-server.ts` 提供、行为不变。
所有响应 `content-type: application/json; charset=utf-8`；错误体为 `{ error, detail? }`。

### S3-3a 派发语义与只读边界

- `POST /api/commands/:id/dispatch` 只做「抢占 + 调度」：立即 202，真实执行在后台；结果由 `GET /api/commands` 的 `result` 字段反映（pending→running→completed/failed）。
- 幂等/重试：同一 commandId 最新结果 running/completed 时再次派发返回 409 `{error:"already-dispatched", status}`；**最新结果 failed 时允许重试**（202，追加 attempt+1 的新 running→completed/failed，历史行保留、不覆盖）；同一时刻只允许一条命令在跑，第二条返回 409 `{reason:"runtime-busy"}`。
- 失败不伪造：runtime 抛错/`finishReason=error` 时写 `failed`（无 `result` 字段），`error` 含 redact 后的类别/消息；`GET /api/commands` 的 `result` 含 `attempt`，UI 对 failed 行展示「重试」按钮（重试走同一 dispatch 接口）。
- **Electron 宿主**：`src/runtime/` 会对 Electron 主进程的 runtime 子进程注入 `ELECTRON_RUN_AS_NODE=1`（SDK 用 electron.exe 作 Node 运行 dsh bin），daemon 侧无需感知；普通 Node 宿主不注入。
- **只读强制**：派发下层 `src/runtime/dsh-runtime.ts` 固定子进程 `DSH_PERMISSION_MODE=read-only`，并清洗宿主继承的 danger-full-access/workspace-write；用户命令不能执行 shell 或写工作区文件（dsh sandbox 拦截）。被拦截时模型文本（如 `CHORUS_READONLY_BLOCKED`）落在 `result`，状态可能仍是 `completed`——调用方不能把 completed 一律当成功（S3-3b 增加 denied 语义）。
- 审批流未启用：S3-3a 只允许纯文本无副作用命令；工具/审批设计属 S3-3b。

## 边界

- 只读任务板/事件流；写入口是命令追加 + 命令派发（不碰任务状态机；派发委托 `src/runtime/`，不在此实现模型调用）；
- 不实现 6 角色调度、审批 UI/answerer、工具审批（S3-3b）；
- 不做鉴权（仅 loopback 绑定 + 显式 loopback 校验）；不对外监听；
- 不实现 UI（S2-2/S3-3 在 renderer 消费这些 API）。

## 依赖

- 上游：`src/tasks/board-lock.ts`（跨进程锁，命令 id 防并发重复）、`src/tasks/task-store.ts`（任务模型类型，只读回放不写）、`src/runtime/`（命令派发与只读 Lead runtime）、`.chorus/` 数据文件约定；
- 下游：`src/desktop/dev-server.ts`（挂载 `/api/*`）；S2-2 五屏 UI；S3 迁移后的任务团队。

## 设计取舍

- 每次请求从磁盘重读（无缓存）：MVP 数据量小，换取「POST 命令后立刻可见」与实现简单；
- 读取容错优先：坏行/缺失文件降级为空集 + `warnings`，不把解析异常变成 500；
- 命令 id 用 `C-####` 递增，锁内先重读再分配；命令日志 append-only，不删除不改写；
- REST 形状保持「集合=数组、单体=对象、错误=`{error}`」；不引入框架/新依赖；
- 派发是异步 202 + 后台执行：HTTP 不被模型调用阻塞；命令状态由 append-only `command-results.jsonl` 合并进 GET，幂等/并发/失败语义由 dispatcher 保证。

## 约束

- 数据文件 schema：`workspace.json` 为 `chorus/workspace/v1`，命令日志一行一条 `{id,text,actor,status,ts}`，命令结果一行一条 `{commandId,status,startedAt,...}`（append-only，last-write-wins 读取）；
- 新文件源码 ≤300 行；不修改 renderer/main/preload 之外的壳文件（S2-2/S3-3 范围）；
- 只读边界由 runtime 强制（见 `src/runtime/README.md`）；daemon 不提供绕过只读的派发参数；
- 已知限制：无分页（任务/命令全量返回，MVP 数据量可接受）；无鉴权仅限 loopback；`/api/state` 与 daemon 快照中的 workspace 字段来源不同（前者是壳状态、后者是数据文件）。
