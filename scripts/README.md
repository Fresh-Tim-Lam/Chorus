# scripts/ — 可复用开发脚本

> **用途**：正式可复用的开发脚本（版本同步、布局自检、后续审计/索引脚本）；不放一次性临时脚本。
> **目标读者**：维护者、CI 配置者。
> **关联文档**：[`../docs/guides/operations.md`](../docs/guides/operations.md)（命令说明）、[`../docs/conventions/version.md`](../docs/conventions/version.md)、[`../docs/conventions/directory-organization.md`](../docs/conventions/directory-organization.md)（临时区铁律）。

## 脚本

| 脚本 | 用途 | 依赖 |
|---|---|---|
| [`sync-version.mjs`](sync-version.mjs) | 把 `src/version.ts` 的版本写进 `package.json` | Node 内置模块 |
| [`check-version.mjs`](check-version.mjs) | 校验版本一致，不一致退出码 1 | Node 内置模块 |
| [`check-layout.mjs`](check-layout.mjs) | 根白名单、README、docs 索引登记检查 | Node 内置模块 |
| [`check-src-layout.mjs`](check-src-layout.mjs) | **task-95 B0** src 结构守卫 G1–G9：嵌套 README/五段、目录源码 6/10、模块根 ≤2、行数棘轮、入口稳定、shim、import 环/禁止边、README 索引；存量债务 WARN，新违规 FAIL；`--selftest` 注入 7 类假违规 | Node 内置模块；`src-layout-core.mjs`/`src-layout-graph.mjs`/`src-layout-selftest.mjs`、`layout-debt.json`、`granularity-baseline.json`、`legacy-shims.json` |
| [`src-layout-core.mjs`](src-layout-core.mjs) | G1–G8 纯扫描与债务匹配核心 | `src-layout-graph.mjs` |
| [`src-layout-graph.mjs`](src-layout-graph.mjs) | src import 图 + Tarjan SCC | Node 内置模块 |
| [`src-layout-selftest.mjs`](src-layout-selftest.mjs) | G9 临时 fixture 自检（缺 README/五段/超文件/行增长/环/shim/索引） | Node 内置模块 |
| [`export-dsh-transition.mjs`](export-dsh-transition.mjs) | DSH 过渡团队迁移快照导出 | Node 内置模块 |
| [`chorusd-supervisor.mjs`](chorusd-supervisor.mjs) | **S3-3b-3a** chorusd 极小 supervisor：自动拉起 daemon（指数退避 ≤10s）、计划停止不复活、单实例锁/状态/日志；`--ensure`/`--stop`/`--status` | 需先 `pnpm build`（import `dist/daemon/supervisor/supervisor-control.js`）与 `dist/daemon/main.js` |
| [`launch-chorus.cmd`](launch-chorus.cmd) | 桌面快捷方式入口：构建 → 用 daemon `--ensure` 等健康（单实例，不额外起 supervisor）→ 启动 Electron 壳；`--no-electron` 只做构建与 daemon 检查，`--no-build` 跳过构建 | Node/pnpm、`node_modules\.bin\electron.cmd`、`dist/daemon/main.js` |
| [`restart-chorus.cmd`](restart-chorus.cmd) | 一键重启：任意目录双击 → 构建 → 停旧 Electron 壳 → 停旧 daemon → 复用 launch 入口；可固定到任务栏/桌面快捷方式 | Node/pnpm、`launch-chorus.cmd`、`stop-chorus-shell.ps1` |
| [`stop-chorus-shell.ps1`](stop-chorus-shell.ps1) | 只结束本仓库路径的 Electron 进程，不影响其他 Electron 应用 | PowerShell 7 |
| [`check-role-contracts.mjs`](check-role-contracts.mjs) | D-174 角色规范守卫：8 个角色文件/必填段落/索引、mission contract、AGENTS 元规范不写过程状态；`--selftest` 注入缺段落 | Node 内置模块 |
| [`shadow-migration.mjs`](shadow-migration.mjs) | chorus-dev 影子迁移：隔离 workspace 生成 8 个 onboarding packet 并重放 3 个 fake-runtime 任务；不调用真实 API、不切 active | 需先 `pnpm build` |

## src-layout 守卫（task-95 B0；B6 收口）

- `pnpm check` 已并入 `check-src-layout`；当前输出 **12 条存量债务 WARN**（G3:7 G6:4 G7:1），不阻塞 CI。
- `layout-debt.json`：字段 `rule/key/owner/expiresBatch/reason`；`batch` 为当前批次（**B5**）。到期条目会使生产 check **FAIL**，不是只 WARN；新增违规/债务增长同样 FAIL。
- `granularity-baseline.json`：存量文件 path→lines，只许 ≤ 基线；移动文件时更新路径且行数不变；新文件受 300/400 行上限。
- `legacy-shims.json`：空；只允许跨批例外（≤10 行 re-export、`@deprecated` + owner + expiry）。当前 `daemon/http/read-routes.ts` 与 `document/types.ts` 是 P1 兼容 facade，暂以 P1 债务跟踪。
- G7：每个 SCC 只报 **1 条 canonical 债务**（`cycle:<modules>`，带 `edges` 快照）；同环的 pair/edge 不重复计数；SCC 内新增边、新 SCC、禁止边仍 FAIL。
- 每批重构后：删除对应 debt 条目 → 若移动文件则更新 baseline 路径（不改行数）→ `pnpm check` 无对应 WARN → `pnpm check:src-layout:selftest` 仍通过。
- `pnpm check:src-layout:selftest` 读取生产 `layout-debt.json` 断言 `batch=B5` 且 `expired=0`；用生产债务副本注入 expired 断言 ERROR；同时覆盖 7 类假违规、G7 canonical 去重/新边分支。

## 纪律

- 只放**可复用**脚本：一次性的复现 / 诊断脚本放 `artifacts/`；
- 脚本无第三方依赖优先；必须可重复运行且输出可判读；
- 失败必须非零退出码，不得「打印警告但返回 0」；
- 新增脚本登记到本文件与 `docs/guides/operations.md`（`chorusd-supervisor.mjs` 的 operations 文档登记待 docs owner 合并；本任务写域不含 `docs/`）。
