# src/daemon/ — Chorus daemon 数据层与 HTTP API（S2-1）

> **用途**：给 Chorus MVP 五屏提供只读数据视图与「用户命令」写入口；聚合工作区元数据、任务板、事件流与命令日志，并以 `/api/*` 暴露给桌面壳（S2-2 的五屏 UI 消费）。
> **目标读者**：daemon owner、S2 UI 实现者、验收者。
> **状态**：骨架（S2-1，2026-11-18）。只做数据层 + API；调度、DSH session、真实 agent 执行、审批流都不在本模块。

## 职责

- [`workspace-store.ts`](workspace-store.ts)：只读聚合 `.chorus/workspace.json`（工作区 + 开发团队 roster + taskTeams）、`.chorus/tasks/board.jsonl`（last-write-wins 回放）、`.chorus/metrics/events.jsonl`（时间线）、命令日志；提供 `getSnapshot()` / `listTasks()` / `getTask(id)` / `getTeam()` / `listEvents(limit)` / `listCommands()`；
- [`command-store.ts`](command-store.ts)：append-only `.chorus/commands.jsonl`，`appendCommand(text, actor)` 校验文本（非空/≤4000 字符）、生成 `C-0001` 递增 id、`status: "pending"`、真实时间；跨进程追加用 `.chorus/commands.lock` 串行化；
- [`api.ts`](api.ts)：`/api/*` 路由与 JSON 语义（200/201/400/404/405/500），含请求体解析与 loopback 校验；由 `src/desktop/dev-server.ts` 挂载；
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
| `GET /api/commands` | 命令数组（按 id 升序） | 200 |
| `POST /api/commands` | body `{text, actor?}`；返回 pending command | 201 / 400 |

S1 的 `GET /health` / `GET /api/state` 仍由 `src/desktop/dev-server.ts` 提供、行为不变。
所有响应 `content-type: application/json; charset=utf-8`；错误体为 `{ error, detail? }`。

## 边界

- 只读任务板/事件流；唯一写入口是命令追加（不碰任务状态机、不执行命令）；
- 不实现调度、DSH session、审批、真实 agent 执行（S3+）；
- 不做鉴权（仅 loopback 绑定 + 显式 loopback 校验）；不对外监听；
- 不实现 UI（S2-2 在 renderer 消费这些 API）。

## 依赖

- 上游：`src/tasks/board-lock.ts`（跨进程锁，命令 id 防并发重复）、`src/tasks/task-store.ts`（任务模型类型，只读回放不写）、`.chorus/` 数据文件约定；
- 下游：`src/desktop/dev-server.ts`（挂载 `/api/*`）；S2-2 五屏 UI；S3 迁移后的任务团队。

## 设计取舍

- 每次请求从磁盘重读（无缓存）：MVP 数据量小，换取「POST 命令后立刻可见」与实现简单；
- 读取容错优先：坏行/缺失文件降级为空集 + `warnings`，不把解析异常变成 500；
- 命令 id 用 `C-####` 递增，锁内先重读再分配；命令日志 append-only，不删除不改写；
- REST 形状保持「集合=数组、单体=对象、错误=`{error}`」；不引入框架/新依赖。

## 约束

- 数据文件 schema：`workspace.json` 为 `chorus/workspace/v1`，命令日志一行一条 `{id,text,actor,status,ts}`；
- 新文件源码 ≤300 行；不修改 renderer/main/preload（S2-2 范围）；
- 已知限制：无分页（任务/命令全量返回，MVP 数据量可接受）；无鉴权仅限 loopback；`/api/state` 与 daemon 快照中的 workspace 字段来源不同（前者是壳状态、后者是数据文件）。
