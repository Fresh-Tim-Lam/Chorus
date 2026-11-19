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
| [`export-dsh-transition.mjs`](export-dsh-transition.mjs) | DSH 过渡团队迁移快照导出 | Node 内置模块 |
| [`chorusd-supervisor.mjs`](chorusd-supervisor.mjs) | **S3-3b-3a** chorusd 极小 supervisor：自动拉起 daemon（指数退避 ≤10s）、计划停止不复活、单实例锁/状态/日志；`--ensure`/`--stop`/`--status` | 需先 `pnpm build`（import `dist/daemon/supervisor-control.js`）与 `dist/daemon/main.js` |
| [`launch-chorus.cmd`](launch-chorus.cmd) | 桌面快捷方式入口：构建 → 用 daemon `--ensure` 等健康（单实例，不额外起 supervisor）→ 启动 Electron 壳；`--no-electron` 只做构建与 daemon 检查 | Node/pnpm、`node_modules\.bin\electron.cmd`、`dist/daemon/main.js` |

## 纪律

- 只放**可复用**脚本：一次性的复现 / 诊断脚本放 `artifacts/`；
- 脚本无第三方依赖优先；必须可重复运行且输出可判读；
- 失败必须非零退出码，不得「打印警告但返回 0」；
- 新增脚本登记到本文件与 `docs/guides/operations.md`（`chorusd-supervisor.mjs` 的 operations 文档登记待 docs owner 合并；本任务写域不含 `docs/`）。
