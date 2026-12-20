# 操作手册（operations）

> **用途**：Chorus 仓库的安装、开发、测试、构建、校验命令与当前可用状态；命令详源，`AGENT.md` 只给摘要。
> **目标读者**：执行成员、发布执行者、新接入维护者。
> **关联文档**：[`../../AGENT.md`](../../AGENT.md) §3（命令摘要）、[`../conventions/version.md`](../conventions/version.md)、[`../conventions/logging.md`](../conventions/logging.md)。

## 1. 前置条件

- Node.js ≥ 20（`node --version`）；
- pnpm（`pnpm --version`）；
- Windows 下使用 PowerShell 7（`pwsh`）。

### 凭据（本地）

- 根目录 `.env` 存 `DEEPSEEK_API_KEY=...`，**已被 `.gitignore` 排除**，禁止提交；
- 无凭据时复制 `.env.example` 为 `.env` 再填值；
- 运行需要模型轮次的脚本时显式加载：`node --env-file=.env <script>`（Node ≥20.6），或 PowerShell 中读入环境变量；
- 凭据不得写入文档、日志、任务 evidence 或代码注释。

## 2. 命令表

| 目的 | 命令 | 当前状态 |
|---|---|---|
| 版本一致校验 | `node scripts/check-version.mjs` | 已执行通过（2026-11-16） |
| 布局 / 文档索引自检 | `node scripts/check-layout.mjs` | 已执行通过（2026-11-16） |
| 合并自检 | `pnpm check` | 已执行通过（2026-11-16） |
| 安装依赖 | `pnpm install` | 已执行通过（2026-11-16；需在可启动子进程的环境执行） |
| 静态检查（验收 L0） | `pnpm typecheck` | 已执行通过（2026-11-16） |
| 单测（验收 L1） | `pnpm test` | 已跑通（2026-11-17；4 files / 13 tests）；`vitest.config.ts` 用 threads 池 |
| B0-1 任务板 CLI | `node dist/cli/main.js task create/list/show/claim/complete` | 已实现并通过独立评审（2026-11-17，D-021；`B0-1-review-r2.md` approve） |
| N1 orchestration 基准 | `pnpm build && node dist/cli/main.js bench --profile orchestration --runs 3 --out benchmarks/n1/results/<id>` | 已跑通（2026-11-16；fake worker、0 token） |
| 构建（验收 L4） | `pnpm build` | 已执行通过（2026-11-16） |
| 一键重启桌面壳 + daemon | 双击 `scripts\restart-chorus.cmd`（或 `cmd /c scripts\restart-chorus.cmd`） | 已实现（2026-11-24）；任意工作目录可用，先关旧 Electron 壳、再停旧 daemon、最后启动新壳 |
| 版本同步 | `pnpm version:sync` | 已实现（改完 `src/version.ts` 后执行） |

> `pnpm-workspace.yaml` 设了 `verifyDepsBeforeRun: false`：受限沙箱下 pnpm 的自动 install 会被子进程管道限制拦截；依赖安装由人显式执行，校验命令只跑 node 脚本。

> 未验证的命令不得在汇报中写成「已通过」；首次执行后把实际输出摘要补进本文件与会话记录。

## 3. 校验脚本说明

### check-version.mjs

读取 `src/version.ts` 的 `VERSION` 与 `package.json` 的 `version`，不一致时退出码 1 并打印两值；一致时打印 `version OK: <v>`。

### check-layout.mjs

检查：

- 根目录白名单（越权文件 / 目录）；
- 每个一级目录与 docs 子目录、src 模块目录是否有 README；
- docs 根是否只有 README 与子目录；
- docs 内每个非 README 文档是否被父目录 README 引用。

失败时列出全部 findings 并以退出码 1 结束。修复后重跑，不允许「先放行后补索引」。

## 4. 依赖与构建（待 P0-5）

1. `pnpm install`；
2. `pnpm typecheck`（验收 L0）；
3. `pnpm test`（验收 L1，先建最小测试与基线）；
4. `pnpm build`（验收 L4，产物 `dist/` 不提交）；
5. 把基线数字写进 `AGENTS.md` §4 与 `docs/sessions/` 记录。

## 5. Git 纪律

- 只提交本工作区；提交前跑 `pnpm check`（或两条 node 校验）；
- 生成物（`dist/`、`coverage/`、`logs/`、`artifacts/`）不提交；
- 可回退决策在提交信息写 `Decision:` + `Why:`；实验变更带 `experiment: EXP-NNN`；
- 不擅自 push / 强推 / 打 tag（不变量 L5、L2）；远端未配置（决策 D-007）。

## 6. 故障排查

| 症状 | 处理 |
|---|---|
| `node` 不在 PATH | 使用 DSH 捆绑的 Node（通过 `load_workspace_dependencies` 获取路径）或安装 Node ≥20 |
| `pnpm` 不存在 | `corepack enable` 或安装 pnpm；未安装前只跑 node 脚本 |
| check-layout 报未登记文档 | 在父目录 README / `docs/README.md` 补链接，跑通再继续 |
| check-version 不一致 | 改 `src/version.ts` 后 `pnpm version:sync`，不要手改 `package.json` |
