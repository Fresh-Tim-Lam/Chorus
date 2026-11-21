# src/desktop/control-plane/ — UI-65 跨工作区拍板控制面

> **状态**：P0（task-186）最小 workspace registry + 跨 root decisions 只读聚合 + online resolve 路由；不改变 DecisionRecord schema、不重写 journal、不自动启动 daemon。

## 职责

- [`workspace-registry.ts`](workspace-registry.ts)：应用级 `workspaces.json`（`chorus/workspaces/v1`）的最小读/补全；当前工作区始终登记，`CHORUS_WORKSPACES` 仅作测试/夹具显式附加项（不落盘）。
- [`decisions-aggregate.ts`](decisions-aggregate.ts)：枚举 registry root，读各自 `.chorus/workspace.json` + `.chorus/decisions.jsonl` + daemon 健康探测；按 `(workspaceId,id)` 包装合并；离线可看、unreadable 计数 `null`、重复 workspaceId 标冲突；resolve 只 POST 所属 online daemon 的 `/api/decisions/:id/resolve`。
- [`decisions-ipc.ts`](decisions-ipc.ts) + [`decisions-channels.ts`](decisions-channels.ts)：主进程 IPC 白名单 `chorus:decisions:listAll` / `chorus:decisions:resolve`；preload 只暴露这两个方法，renderer 不碰 fs/JSONL。

## 边界

- 不写 `.chorus/decisions.jsonl`，不修改 DecisionRecord，也不向 journal 回填 `workspaceId`；writer 仍是各 workspace daemon。
- 不扫描全盘、不猜路径；只枚举 registry root。P0 不自动启动/切换 daemon，不实现 masonry。
- 不把绝对 root 返回 renderer；只返回 workspace metadata/rootLabel。HTTP 只请求 loopback daemon。
- 离线 resolve 必须失败且不 fetch/不写文件；409/410/403 原样透传。

## 依赖

- 上游：Node `fs`/`path`、`src/daemon/decisions/decision-store.ts`（只读 `read()`）、`src/daemon/lifecycle/daemon-control.ts`（`detectDaemon`）、`src/contracts/decision/*`。
- 下游：Electron [`main.ts`](../main.ts) 注册 IPC、[`preload.ts`](../preload.ts) 白名单桥、renderer [`shell/decisions/`](../renderer/shell/decisions/README.md)。

## 设计取舍

- 控制面是本地可信**读聚合器**，不是新事实源；成功 resolve 后由 renderer 重新 `listAll` 校正 items/counts。
- 状态：`online` / `offline`（文件可读、daemon 不健康）/ `unreadable`（root 或 journal 不可读）/ `conflict`（同 workspaceId 多 root）；后两者不合并、计数 `null`、不可拍。
- duplicate `(workspaceId,id)` 由 id 冲突从根上禁止；同一 workspace 的 journal last-write-wins 沿用 `DecisionStore` 语义。
- 合并顺序：active → online → offline → unreadable/conflict，组内 names/id 稳定；工作区条与状态筛选两轴正交。

## 约束

- 新文件源码 ≤300 行（L12）；IPC 频道字符串集中登记；preload 不暴露任意 IPC/Node API。
- `CHORUS_WORKSPACES` 仅测试/夹具用途，不写入注册表；app 数据目录仍由 `CHORUS_APP_DATA`/Electron userData 决定。
- 当前工作区 root 不能读时该条目 `unreadable`，不伪造 0；不自动 ensure P1。
