# src/daemon/http/

> **状态**：B4 已迁入（task-99）+ UI-48 dev 复现轨迹路由（task-148）；server.ts 从 desktop/dev-server 移入。

## 职责

daemon HTTP 传输层：路由、请求/响应、loopback 安全与静态/dev server。

## 边界

不做持久化 store/生命周期/调度；不依赖 Electron；不内联业务规则。

## 依赖

daemon/workspace、decisions、annotations、commands；contracts DTO；runtime 执行接口；Node http。

## 设计取舍

传输层独立，打破 daemon↔desktop 循环；server 显式接收 workspaceRoot/rendererDir/assetsDir。

## 约束

路由只做协议适配；loopback 边界不放松；B4 纯移动 + import 更新。

## 文件

- `api.ts`：`/api/*` 路由与 JSON 语义（← 原 daemon/api.ts）
- `api-http.ts`：JSON 响应/错误/请求体读取（← 原 daemon/api-http.ts）
- `read-routes.ts` / `read-routes-impl.ts`：只读 workspace/tasks/team/timeline 路由
- `runtime-routes.ts` / `decision-routes.ts` / `dev-routes.ts`：runtime/decision/dev 批注与复现轨迹路由
- `server.ts`：loopback HTTP server（← 原 desktop/dev-server.ts）

- [landing/README.md](landing/README.md)：landing HTML/CSP nonce 注入。
- [decisions/README.md](decisions/README.md)：决策写路由拆分（pending PATCH / resolved amend 分派）。
