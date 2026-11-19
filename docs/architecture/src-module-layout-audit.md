# src 模块目录组织审计与重构方案

> **状态**：审计+方案（proposed，2026-11-19），**只读审计，不改 src**；P0/P1 为建议排期。
> **用途**：回答用户“`src` 很多文件夹没有按规范组织、规范不到位”：给出逐模块现状（直接文件数/职责混杂/依赖面/测试依赖）、目标目录树与逐文件移动映射、迁移顺序与兼容策略、机器守卫建议（先改守卫还是先重构）、P0/P1 切分与每步验收；明确“当前 check-granularity 只查 `src/*` 直系 README”这一规范缺口。
> **目标读者**：Lead、dev-implementer（唯一 src owner）、dev-reviewer（评审重构 diff）、reviewer、后续架构/索引 owner。
> **关联**：[`../../AGENTS.md`](../../AGENTS.md) §0.5 L12（文件粒度/棘轮）、[`../../docs/conventions/directory-organization.md`](../conventions/directory-organization.md)（目录契约）、[`../../docs/design/0015-module-ownership-and-index.md`](../design/0015-module-ownership-and-index.md)（文件夹=索引锚点）、[`../../src/README.md`](../../src/README.md)（模块清单，已过时）、[`../../team/module-owners.md`](../../team/module-owners.md)、[`../../scripts/check-granularity.mjs`](../../scripts/check-granularity.mjs)、[`../../scripts/check-layout.mjs`](../../scripts/check-layout.mjs)、[`../architecture/overview.md`](overview.md)。

## 1. 结论摘要

1. **规范确实没到位，而且守卫在“报绿”**：`pnpm check` 当前通过（实测 `check-granularity`/`check-layout` 均 exit 0），但 `src/daemon` 28 个直接 `.ts`、`src/runtime` 13 个、`src/desktop` 10 个平铺；`check-granularity.mjs` 只查 `src/*` 直系目录 README 与单文件行数，**不查嵌套目录 README、不查每目录直接文件数、没有实现 L12 声称的“存量行数只减不增”棘轮**。
2. **根因不是“大家不守规范”，是规范没有可执行边界**：模块根目录被当作“文件夹语义单元”，文件只是“实现细节”，于是每个功能抽一个文件平铺在模块根；没有“目录直接文件上限/嵌套 README/导入图”守卫，平铺是理性选择。
3. **有 3 个模块级循环依赖**：`daemon ↔ desktop`、`daemon ↔ runtime`、`report ↔ benchmarks`；它们不是抽象问题，已经让重构变难（任何移动都可能踩环）。重构必须同时修依赖方向。
4. **目标形态**：模块根只放**入口**（`main.ts`/`preload.ts`/`index.ts`），其余按**子角色文件夹**承载语义；新建 `src/contracts/` 放跨模块协议/DTO；`dev-server` 从 desktop 移到 daemon/http（它本质是 daemon 的 HTTP 传输层）；`command-store`/`decision` 协议上移，消除 `runtime→daemon`。
5. **先改守卫，后重构**：守卫先以**债务基线/告警模式**上线（现有违规 WARN、新增违规 FAIL），保证重构期间“新平铺”立刻可见；每完成一个模块重构就从基线移除该项，最后切严格模式。**不先重构**——没有守卫就无法证明“已达标”，也无法阻止重构过程再次平铺。
6. **P0 只做**：守卫基线 + `src/contracts/` + `runtime` 拆分 + `daemon` 拆分 + `desktop` 拆分（含 3 个循环修复）；`tasks/benchmarks/report/cli`、renderer 子拆分、tests 镜像、文档同步放 P1。
7. **未验证**：大规模移动的测试导入 churn、rename-only diff 是否可评审、Electron/dev-server 移动后 smoke、与 task-83 等并行改动的冲突，见 §9。

## 2. 现状事实（2026-11-19 只读核验）

### 2.1 总量与守卫

| 指标 | 值 | 来源 |
|---|---|---|
| `src` TypeScript 文件 | 123 个 / 12,251 行 | 文件枚举 |
| `tests` 文件 | 50 个 / 7,656 行 | AGENTS §4 基线 50 files / 399 tests（2026-11-19） |
| 现有守卫 | `check-granularity`：src ≤300 行、tests ≤400 行、`src/*` 有 README；`check-layout`：根白名单/一级目录 README/docs 索引/关键文件 | `scripts/*.mjs` |
| 守卫实测 | 两者 exit 0（**结构性违规不被发现**） | 2026-11-19 实跑输出 |
| 未实现 | 嵌套目录 README、每目录直接文件上限、五段语料存在性、行数棘轮、导入图/循环依赖、旧路径 shim 规则、`src/README` 索引完整性 | 守卫源码 |

### 2.2 逐模块现状

| 模块 | 直接 `.ts` | 行数 | 职责混杂点 | 对外 import（出） | 被谁 import（入） | 测试引用 |
|---|---|---|---|---|---|---|
| `daemon` | **28** | 3,770 | HTTP 路由（api/read/runtime/decision/annotation）+ 持久化 store（command/decision/annotation/workspace）+ 进程生命周期（control/spawn/startup/recovery/drain/supervisor）+ 配置/路径/身份 + DTO | runtime(12)、tasks(4)、desktop(1) | desktop(9)、runtime(5) | 40 处 |
| `runtime` | **13** | 1,946 | DSH session 适配（dsh/lead-session/env/errors）+ 派发/队列/结果（dispatcher/queue/results）+ 切片编排（slice/slice-events/fast/slow/worker-prompt）+ decision client | daemon(5)、tasks(2) | daemon(12)、desktop(1) | 28 处 |
| `desktop` | **10** | 1,041 | Electron 生命周期（main/bootstrap/app-data/single-instance/startup-check）+ daemon 客户端（daemon-session/daemon-close）+ HTTP dev server（dev-server）+ preload/devtools | daemon(9)、runtime(1) | daemon(1) | 25 处 |
| `tasks` | 4 | 618 | 任务板状态机（task-board）+ 跨进程锁（board-lock）+ JSONL 仓库（task-store）+ 路径校验（workspace-path） | metrics(2) | daemon(4)、runtime(2)、benchmarks(1)、cli(2) | 12 处 |
| `benchmarks` | 3 | 470 | 基准 runner + 任务加载 + 指标重算 | config(1)、metrics(2)、report(1)、tasks(1) | cli(1)、report(1) | 1 处 |
| `report` | 2 | 365 | 报告数据装配 + 静态 HTML 渲染 | benchmarks(1) | benchmarks(1)、cli(1) | 0 |
| `cli` | 2 | 294 | CLI 入口 + `chorus task` 子命令 | benchmarks(1)、report(1)、tasks(2) | —（外部 `bin`） | 0 |
| `config` | 1 | 126 | 运行时配置加载/校验 | — | benchmarks(1) | 1 处 |
| `document` | 2（root） | 57 文件总量 | **已按子角色文件夹拆分**（ast/compiler/contract/formats/position/render/source-map/validate），几乎每个子目录有 README | 内部为主 | desktop renderer 等 | 37 处 |
| `metrics` | 1 | 37 | 事件日志 | — | benchmarks(2)、tasks(2) | — |
| `mechanisms`/`team`/`traces`/`review`/`policy` | 0 | 0 | 只有 README 骨架（未实现） | — | — | — |
| `desktop/renderer` | 16 个直接 JS | — | 壳/路由/视图/会话/文件/决策/批注混在模块根；`ui/` 已分层（24 个 JS） | — | — | 多处 |
| `desktop/assets` | 2 | — | **缺 README**（`assets/ui` 有） | — | — | — |

### 2.3 循环依赖（模块级，实测）

| 环 | 关键边（文件级） | 建议修法 |
|---|---|---|
| `daemon ↔ desktop` | `daemon/main.ts → desktop/dev-server.ts`；`desktop/dev-server.ts → daemon/api.ts`；`desktop/* → daemon/daemon-control|startup|recovery` | 把 `dev-server` 移入 `daemon/http/server.ts`（它是 HTTP 传输层，不属于 Electron）；`desktop` 只保留“客户端”依赖 daemon 控制模块，方向固定为 desktop→daemon |
| `daemon ↔ runtime` | `runtime/command-dispatcher.ts → daemon/types.ts`；`runtime/runtime-queue.ts → daemon/command-store.ts, daemon/types.ts`；`runtime/decision-client.ts → daemon/decision-validation.ts`；`runtime/runtime-slice.ts → daemon/types.ts`；反向 `daemon/* → runtime/*` | ① `daemon/types.ts` → `src/contracts/daemon-api.ts`；② `daemon/command-store.ts` → `runtime/dispatch/command-store.ts`（命令持久化属引擎）；③ `decision-protocol/validation` → `src/contracts/decision/`；之后 runtime 不再 import daemon，daemon→runtime 单向 |
| `report ↔ benchmarks` | `benchmarks/runner.ts → report/html.ts`；`report/data.ts → benchmarks/tasks.ts` | runner 只返回结果数据，**不在 benchmarks 内渲染报告**；由 `cli`（组合根）调用 `report` 生成 HTML；`report/data` 改收“run 数据目录/任务类型”，不再依赖 benchmarks 实现（P1 细化） |

> 结论：不做依赖方向修正，只“移动文件”会把环带到新路径；P0 必须把环修掉。

### 2.4 规范与文档脱节（证据）

- `src/README.md` 仍写“当前所有模块只有 README，没有实现”“runtime/daemon 骨架”“五屏 UI 桥”，与现状（daemon 3,770 行、runtime 1,946 行、desktop S1–S3 多轮迭代）严重不符；
- `src/README.md` 模块清单没有 `contracts/`（不存在）、未说明嵌套目录规则；
- `team/module-owners.md` 写 `src/reports/`（目录不存在，实为 `report/`），且未登记 `document/` 的 owner 细节；
- `docs/reference/architecture.md` 的模块树是 P0 初版（无 daemon/desktop/document），未随实现更新；
- `check-layout.mjs` 的 `docsSubdirs` 列表也过期（未含 architecture/chronicle/slow-leader/requirements/fast-leader），但检查仍“通过”——说明守卫只覆盖白名单，不覆盖“新增目录”。
- 根因：**L12 的“文件夹=语义单元”被理解为“顶级模块目录=文件夹”，模块根被允许无限平铺文件**；`check-granularity` 的注释甚至明确写“不检查文件夹内文件数”，把职责判断完全交给人工（不可证）。

## 3. 目标目录树

### 3.1 总体原则

1. **模块根只放入口**：`src/<module>/` 直接源码 ≤2（通常 `main.ts`/`index.ts`），不放入口以外的实现文件；
2. **子文件夹承载子角色**：一个文件夹=一个可命名职责（transport/store/lifecycle/session/slice…），子文件夹必须有 README 五段；
3. **`src/contracts/`**：只放**跨模块数据契约与纯校验**（DTO/协议/错误码），不放业务编排；任何模块可依赖 contracts，contracts 不依赖任何模块（除 node 内建）；
4. **依赖单向**：`desktop → daemon → runtime → contracts/tasks/metrics`；`cli` 是组合根（可依赖 report/benchmarks/tasks）；禁止反向与循环；
5. **入口路径稳定**：`src/daemon/main.ts`（`dist/daemon/main.js` 被 supervisor/package scripts 引用）、`src/desktop/main.ts`（Electron `main`）、`src/desktop/preload.ts`（`preparePreload` 复制）、`src/cli/main.ts`（`bin`）、`src/index.ts`、`src/version.ts` **不移动**；
6. **移动即纯移动**：每批只做“移动 + import 更新 + 新增 README”，不允许顺手改行为/重构逻辑；行数不增加（棘轮）。

### 3.2 目标树（P0 三大模块 + contracts）

```text
src/
  index.ts                         # 公共入口（不移动）
  version.ts                       # 版本事实源（不移动）
  README.md                        # 更新：模块/子模块索引、入口清单、依赖方向
  contracts/                       # 新增模块：跨模块契约（只放 DTO/协议/校验）
    README.md
    daemon-api.ts                  # ← daemon/types.ts
    decision/
      README.md
      protocol.ts                  # ← daemon/decision-protocol.ts
      validation.ts                # ← daemon/decision-validation.ts
  tasks/                           # P1（先列目标；P0 不动）
    README.md
    board/  README.md + task-board.ts + board-lock.ts + workspace-path.ts
    store/  README.md + task-store.ts
  runtime/                         # P0
    README.md
    session/                       # DSH 会话适配
      README.md
      dsh-runtime.ts
      lead-session.ts
      runtime-env.ts
      runtime-errors.ts
    dispatch/                      # 命令派发/队列/结果/持久化
      README.md
      command-dispatcher.ts
      command-results.ts
      runtime-queue.ts
      command-store.ts             # ← daemon/command-store.ts（依赖方向上移）
    slice/                         # 单 worker 切片编排与提示词
      README.md
      runtime-slice.ts
      slice-events.ts
      fast-leader.ts
      slow-leader.ts
      worker-prompt.ts
    decision/                      # agent 侧 decision client
      README.md
      decision-client.ts
  daemon/                          # P0
    main.ts                        # 入口（不移动，dist 路径稳定）
    README.md
    http/                          # HTTP 传输层（路由 + server）
      README.md
      api.ts
      api-http.ts
      read-routes.ts
      read-routes-impl.ts
      runtime-routes.ts
      decision-routes.ts
      dev-routes.ts                # ← dev-annotation-routes.ts
      server.ts                    # ← desktop/dev-server.ts（打破 daemon↔desktop）
    workspace/                     # 工作区数据聚合/简报/身份/JSONL
      README.md
      workspace-store.ts
      workspace-brief.ts
      workspace-identity.ts
      jsonl.ts
    lifecycle/                     # 进程生命周期/配置/路径
      README.md
      daemon-control.ts
      daemon-spawn.ts
      daemon-startup.ts
      daemon-recovery.ts
      drain.ts
      drain-state.ts
      app-paths.ts
      daemon-config.ts
    supervisor/
      README.md
      supervisor-control.ts
    commands/                      # runtime 入队入口（路由已在 http）
      README.md
      runtime-messages.ts
    decisions/
      README.md
      decision-store.ts
    annotations/
      README.md
      dev-annotation-store.ts
  desktop/                         # P0
    main.ts                        # Electron 入口（不移动）
    preload.ts                     # 保持（dist/desktop/preload.js 被 main 复制）
    README.md
    app/                           # 应用生命周期
      README.md
      app-bootstrap.ts
      app-data.ts
      single-instance.ts
      startup-check.ts
    daemon/                        # 壳侧 daemon 客户端
      README.md
      daemon-session.ts
      daemon-close.ts
    shell/                         # 壳内工具
      README.md
      devtools.ts
    renderer/                      # 现有（P1 再拆 screens/shell/ui）
    assets/                        # 资产；补 README（P0 小修）
  benchmarks/                      # P1
    README.md
    runner/   README.md + runner.ts
    tasks/    README.md + tasks.ts
    metrics/  README.md + metrics.ts
  report/                          # P1
    README.md
    data/     README.md + data.ts
    render/   README.md + html.ts
  cli/                             # P1
    README.md
    main.ts                        # 入口（不移动）
    commands/ README.md + task-command.ts
  config/                          # 单文件例外（保留）
    README.md
    runtime.ts
  document/                        # 保持（已按子角色拆分，作为正例）
```

### 3.3 逐文件移动映射

> 路径均为 `src/` 内相对路径；“不移动”=保持原路径（入口/单文件例外）。移动批次见 §5。

| 旧路径 | 新路径 | 所属批 |
|---|---|---|
| `index.ts`、`version.ts` | 不移动 | — |
| `daemon/main.ts` | 不移动（入口） | — |
| `daemon/api.ts`、`api-http.ts`、`read-routes.ts`、`read-routes-impl.ts`、`runtime-routes.ts`、`decision-routes.ts` | `daemon/http/` 同名 | B4 |
| `daemon/dev-annotation-routes.ts` | `daemon/http/dev-routes.ts` | B4 |
| `desktop/dev-server.ts` | `daemon/http/server.ts` | B4 |
| `daemon/workspace-store.ts`、`workspace-brief.ts`、`workspace-identity.ts`、`jsonl.ts` | `daemon/workspace/` 同名 | B4 |
| `daemon/daemon-control.ts`、`daemon-spawn.ts`、`daemon-startup.ts`、`daemon-recovery.ts`、`drain.ts`、`drain-state.ts`、`app-paths.ts`、`daemon-config.ts` | `daemon/lifecycle/` 同名 | B4 |
| `daemon/supervisor-control.ts` | `daemon/supervisor/supervisor-control.ts` | B4 |
| `daemon/runtime-messages.ts` | `daemon/commands/runtime-messages.ts` | B4 |
| `daemon/decision-store.ts` | `daemon/decisions/decision-store.ts` | B4 |
| `daemon/dev-annotation-store.ts` | `daemon/annotations/dev-annotation-store.ts` | B4 |
| `daemon/types.ts` | `contracts/daemon-api.ts` | B2 |
| `daemon/decision-protocol.ts` | `contracts/decision/protocol.ts` | B2 |
| `daemon/decision-validation.ts` | `contracts/decision/validation.ts` | B2 |
| `daemon/command-store.ts` | `runtime/dispatch/command-store.ts` | B3 |
| `runtime/dsh-runtime.ts`、`lead-session.ts`、`runtime-env.ts`、`runtime-errors.ts` | `runtime/session/` 同名 | B3 |
| `runtime/command-dispatcher.ts`、`command-results.ts`、`runtime-queue.ts` | `runtime/dispatch/` 同名 | B3 |
| `runtime/runtime-slice.ts`、`slice-events.ts`、`fast-leader.ts`、`slow-leader.ts`、`worker-prompt.ts` | `runtime/slice/` 同名 | B3 |
| `runtime/decision-client.ts` | `runtime/decision/decision-client.ts` | B3 |
| `desktop/app-bootstrap.ts`、`app-data.ts`、`single-instance.ts`、`startup-check.ts` | `desktop/app/` 同名 | B5 |
| `desktop/daemon-session.ts`、`daemon-close.ts` | `desktop/daemon/` 同名 | B5 |
| `desktop/devtools.ts` | `desktop/shell/devtools.ts`（同步 `main.ts` 动态 import 路径） | B5 |
| `desktop/main.ts`、`preload.ts` | 不移动 | — |
| `tasks/task-board.ts`、`board-lock.ts`、`workspace-path.ts` | `tasks/board/` 同名 | P1 |
| `tasks/task-store.ts` | `tasks/store/task-store.ts` | P1 |
| `benchmarks/runner.ts` | `benchmarks/runner/runner.ts` | P1 |
| `benchmarks/tasks.ts` | `benchmarks/tasks/tasks.ts` | P1 |
| `benchmarks/metrics.ts` | `benchmarks/metrics/metrics.ts` | P1 |
| `report/data.ts` | `report/data/data.ts` | P1 |
| `report/html.ts` | `report/render/html.ts` | P1 |
| `cli/task-command.ts` | `cli/commands/task-command.ts` | P1 |
| `cli/main.ts` | 不移动（入口） | — |
| `config/runtime.ts` | 不移动（单文件模块例外） | — |

## 4. 兼容策略与迁移规则

### 4.1 旧路径 shim 规则（尽量不用）

| 场景 | 是否 shim | 规则 |
|---|---|---|
| 内部模块移动，import 全在本仓库 | ❌ 不 shim | 同批更新所有 import（src + tests），一次性绿 |
| 入口/被外部路径硬编码 | ❌ 不移动 | `daemon/main.ts`、`desktop/main.ts`、`desktop/preload.ts`、`cli/main.ts`、`index.ts`、`version.ts` 固定；`package.json` main/bin、`scripts/chorusd-supervisor.mjs` 的 `dist/daemon/main.js` 不变 |
| 与并行任务冲突/需跨批次兼容 | ✅ 临时 shim | 旧文件仅 `export * from '<新路径>.js'`，≤10 行，文件头 `@deprecated` + owner + 删除批次；登记 `scripts/legacy-shims.json`（路径/owner/expiry）；守卫对未登记 shim、超期 shim FAIL |
| tests 引用 | ❌ 不 shim | tests 是仓库内代码，直接更新路径；不维护测试 shim |
| docs/scripts 字符串引用 | 视情况 | `dist/**` 入口必须稳定；`src/**` 路径引用由文档同步任务更新（不是 shim） |

**禁止**：长期保留 `*.legacy.ts` 掩盖未完成的迁移；shim 不计入目录文件上限但计入 shim 注册表总量（≤10）。

### 4.2 批次内“纯移动”纪律

1. 一个任务/提交只做**一个模块**（或一个依赖批次）的移动；`git diff --find-renames` 应显示 rename；
2. 只允许改：文件路径、import 路径（保留 `.js` 后缀，NodeNext）、本模块 README/index；不允许行为、类型签名、导出名变化；
3. 每批结束必须：`pnpm typecheck`、`pnpm test`、`pnpm build`、`pnpm check`、`node scripts/check-src-layout.mjs` 全绿；行数不增加；
4. 移动后更新 `src/README.md` 索引、受影响模块 README 的“依赖/被依赖”一节；
5. 跨模块大批量 import 更新用一次性 codemod（脚本），但 codemod 结果必须人工审阅 diff（防止误替换字符串/动态 import）。

### 4.3 测试与文档依赖

- 50 个测试文件中有 39+ 直接 import `src/<module>/...`；`daemon` 40 处、`runtime` 28 处、`desktop` 25 处、`tasks` 12 处引用受影响，需在同批更新；
- 测试仍平铺 `tests/unit/`（50 文件），**P1 再按模块镜像目录**（`tests/<module>/<subrole>/...`），避免同一批同时改 src+tests 结构导致无法评审；
- `src/README.md`、`docs/reference/architecture.md`、`team/module-owners.md` 需在 P0 收尾/P1 同步（本审计不改它们，登记为后续任务）；
- AGENTS §4 测试基线（50 files / 399 tests）在移动后必须复核并更新（若测试文件数不变则数字不变，但路径变化不影响计数）。

## 5. 迁移顺序（含依赖）

```text
B0 守卫基线（不移动文件）
  → B1 目标文件夹 + README 脚手架（不移动文件）
  → B2 src/contracts/（types + decision 协议/校验）       [解除 runtime→daemon 的一半]
  → B3 runtime 拆分（session/dispatch/slice/decision；command-store 从 daemon 移入）
  → B4 daemon 拆分（http/workspace/lifecycle/supervisor/commands/decisions/annotations；
        dev-server 从 desktop 移入 daemon/http；server 显式传 workspaceRoot） [解除 daemon↔desktop、daemon↔runtime]
  → B5 desktop 拆分（app/daemon/shell；devtools 动态 import 更新；assets 补 README）
  → P1：tasks/benchmarks/report/cli 拆分；report↔benchmarks 解环（runner 不渲染报告，cli 组合）；
        renderer 拆分（screens/shell/ui）；tests 镜像；文档同步；移除 shim/债务；守卫切严格
```

**顺序理由**：contracts 无业务依赖且被两端使用，先做可让后续移动不再互相踩；runtime 是 daemon 的下游、runtime 拆完 daemon 才可稳定 import 新路径；desktop 依赖 daemon，最后拆；tasks/benchmarks 体量小、影响面低，放 P1 不阻塞三大模块；renderer 与视觉/交互强相关，需与 task-80/design 侧协同。

## 6. 机器守卫建议

### 6.1 新增 `scripts/check-src-layout.mjs`（并入 `pnpm check`）

| # | 检查 | 规则（建议值） | 失败级别 |
|---|---|---|---|
| G1 | **嵌套 README** | `src/**` 下每个包含源码文件（.ts/.js）或子目录的文件夹必须有 `README.md`；纯资产目录（`desktop/assets/**`）需 README 或列 allowlist | FAIL |
| G2 | **README 五段** | README 必须含标题五段：职责/边界/依赖/设计取舍/约束（允许额外段） | FAIL |
| G3 | **每目录直接源码上限** | 任意目录直接 `.ts/.js` ≤6（硬）；>4 WARN；模块根 `src/<module>/` 直接 ≤2（入口）；`src/` 根直接 ≤2（index/version） | FAIL/WARN |
| G4 | **行数棘轮** | 新文件 ≤300（tests ≤400）；存量文件以 `scripts/granularity-baseline.json`（path→lines）为基线，只许 ≤ 基线；移动文件需更新基线路径（行数不变） | FAIL |
| G5 | **入口稳定** | `src/daemon/main.ts`、`src/desktop/main.ts`、`src/desktop/preload.ts`、`src/cli/main.ts`、`src/index.ts`、`src/version.ts` 存在；`package.json` main/bin 指向的 `dist/**` 与入口对应 | FAIL |
| G6 | **旧路径 shim** | 只允许 `scripts/legacy-shims.json` 登记的 shim；shim ≤10 行、只 re-export、含 `@deprecated`/owner/expiry；超期或未登记 FAIL | FAIL |
| G7 | **导入图/循环** | 解析 import 建模块图；出现环 FAIL（P0 已知 3 环入 allowlist，修完移除）；禁止 `runtime→daemon`、`daemon→desktop`、`report↔benchmarks` | FAIL |
| G8 | **README 索引完整** | `src/README.md` 列出所有模块及其 README；每个模块 README 列出其直接子文件夹 README；子文件夹 README 被父 README 索引 | FAIL |
| G9 | **自检** | `--selftest` 注入假违规（超 6 文件/缺 README/环/shim）必须被判定，证明守卫有判别力（对齐 AGENTS A8 思路） | FAIL（selftest 失败=守卫失效） |

**例外机制**：`scripts/layout-debt.json`（或 exceptions）显式登记“当前违规 + owner + 到期批次/日期”；只允许**存量**债务，新增违规一律 FAIL；债务到期 FAIL。这既是“先让失败可见”，也避免一次性把 CI 打红。

### 6.2 先改守卫还是先重构？

**先改守卫**，理由：

1. 没有守卫，“重构完成”不可证——只能靠人声称；评审无法判断下一批是否又平铺；
2. 守卫可在**不动代码**的情况下先上线（债务基线/WARN），把“规范没到位”变成可见清单，风险最低；
3. 重构期间新文件很容易再次平铺；守卫对**新增**违规 FAIL 才能防止边拆边涨；
4. 顺序建议：B0 写守卫 + 债务基线 + `--warn` 接入 `pnpm check`（不阻塞旧违规）→ 每批重构删除对应债务 → 最后切严格 FAIL；
5. 反向（先重构）只适合“无守卫但有充分评审”的小仓库；本项目已有 123 个 src 文件、50 个测试，人工评审无法覆盖。

### 6.3 守卫与现有 `check-granularity`/`check-layout` 的关系

- 保留 `check-granularity` 的行数/顶层 README，新增 `check-src-layout` 做嵌套/文件数/五段/棘轮/导入图/shim；
- `check-layout` 的 `docsSubdirs`/`srcModules` 白名单改为**扫描实际目录**（否则新增模块永远不检查）；
- `src/README.md` 的模块清单从“手写表”改为“由 `check-src-layout` 校验与 README 一致”，避免再次落后。

## 7. P0 / P1 切分与验收

### 7.1 P0（本方案的核心重构）

| 步 | 内容 | 完成标准（全部满足） |
|---|---|---|
| **B0** | 守卫脚本 + 债务基线 + `pnpm check` 接入（旧违规 WARN/新违规 FAIL）+ selftest | `pnpm check` 通过；`--selftest` 证明能抓 5 类假违规；债务清单列出现状（daemon/runtime/desktop/renderer/缺 assets README） |
| **B1** | 创建目标子文件夹 + README 五段（不移动文件） | 目录存在、五段通过、无行为变化 |
| **B2** | `src/contracts/`（daemon-api、decision protocol/validation） | runtime/daemon 改为 import contracts；`runtime→daemon` 边减少；全绿 |
| **B3** | runtime 拆分（session/dispatch/slice/decision；command-store 上移） | runtime 根直接文件 ≤2（理想 0）；runtime 不再 import daemon；tests 更新；`pnpm test` 50 files/399 通过 |
| **B4** | daemon 拆分（含 dev-server 移入、入口保留、supervisor 脚本仍工作） | daemon 根直接文件=1（main.ts）；无 daemon→desktop；daemon→runtime 单向；`node dist/daemon/main.js --status` 健康探测正常（无 daemon 时 exit 1 但输出合法）；全绿 |
| **B5** | desktop 拆分（app/daemon/shell；动态 import 更新；assets README） | desktop 根直接文件 ≤2（main/preload）；无 desktop→runtime（dev-server 已移）；Electron 启动 smoke 通过（L5 人工/截图）；全绿 |

**P0 验收总则**：每批 `pnpm typecheck && pnpm test && pnpm build && pnpm check`；`git diff --find-renames` 显示纯 rename；无行数增加；已知 3 环中至少 daemon↔desktop/daemon↔runtime 已消除；新旧入口 dist 路径不变。

### 7.2 P1（收敛与守卫严格化）

1. `tasks/benchmarks/report/cli` 拆分（含 report↔benchmarks 解环：runner 返回数据、cli 组合渲染）；
2. `desktop/renderer` 拆分（screens/shell/views；ui/ 保持）；assets 规则固化；
3. tests 镜像目录（`tests/<module>/...`）+ 测试基础设施分文件夹；
4. 文档同步：`src/README.md`（重写现状/模块/入口/依赖方向）、`docs/reference/architecture.md`（模块树）、`team/module-owners.md`（`report/` typo、新增 contracts 归属）；
5. 移除全部 shim / 债务 allowlist；守卫切严格（G3 模块根 ≤2、任意目录 ≤6、循环 0）；
6. 指标观测（可选）：每目录直接文件数/最大文件数/环数/README 覆盖率，手工月报（不排名）。

### 7.3 回滚

- 每批独立提交（或独立任务），可 `git revert` 单批；
- 移动不改 schema/数据/协议；回滚只影响代码路径；
- shim 与 import codemod 在同批，回滚一起回；
- 守卫在 B0 先以 WARN 上线，重构失败不影响现有 `pnpm check`；严格化留到最后一批。

## 8. 风险 / 未验证项

| # | 风险/未验证 | 影响 | 缓解 |
|---|---|---|---|
| U1 | 大规模 import 更新（tests 100+ 处）易漏/误替换 | 编译失败或运行时 import 错 | codemod + 全量 typecheck/test；`--selftest`；小批提交 |
| U2 | rename-only diff 可评审性 | reviewer 无法看完全部 diff | 每批 ≤1 模块；`git diff -M --stat`；评审抽样 import 图/入口 |
| U3 | Electron smoke 在 desktop/dev-server 移动后是否仍通过（L5 真实会话，mock 不算） | 交互回归 | B5 必跑 `desktop:dev` smoke + 截图；保留旧入口路径 |
| U4 | 与并行 src 改动冲突（如 task-83 类 app-data/workspace 改造仍在演进） | 合并冲突/重复移动 | 写域串行（dev-implementer 单 owner，L1）；每批前后 rebase；审计快照 2026-11-19 |
| U5 | `check-src-layout` 自身误报/漏报 | 干扰开发或虚假安全感 | `--selftest` 注入 5 类违规；债务 allowlist 显式；PR 阶段先 WARN |
| U6 | 行数棘轮基线维护成本 | 每移动一次要更新 path→lines | 脚本自动生成/更新基线（仅移动不改行数），评审确认无增长 |
| U7 | 跨模块契约放 `contracts/` 会不会变垃圾场 | 新“共享层”膨胀 | contracts 只放 DTO/协议/纯校验；守卫限制 contracts 直接文件 ≤6 且禁业务编排；README 边界 |
| U8 | 未来新增模块再次平铺 | 规范回退 | G3/G7 FAIL + 新文件 cap + 评审检查单 |
| U9 | `src/README.md` 等文档仍写“骨架/未实现” | 误导 agent/人 | P1 文档同步任务；本审计登记 |
| U10 | AOCI 未接入，移动后无自动索引校验 | 索引不更新 | 暂无索引可更新；AOCI 接入后先重建 baseline（另 task） |

## 9. 与现有文档/owner 的对齐

| 文档 | 现状问题 | 本方案要求 |
|---|---|---|
| `docs/conventions/directory-organization.md` | §4 已写“文件夹=语义单元/五段/≤300”，但没有“每目录直接文件上限/嵌套 README/导入图” | P0 B0 增补一条“每目录直接源码上限 + 子角色文件夹”规则（由 Lead/文档 owner 改，slow-leader 不越权） |
| `src/README.md` | 状态严重过时（“只有 README 无实现”）、模块清单缺 contracts、未写依赖方向 | P1 重写；B0 起要求 guard 校验 README 索引完整 |
| `team/module-owners.md` | `src/reports/` typo；未登记 contracts/daemon 子模块 owner | P1 更新；重构任务 owner=dev-implementer，reviewer 独立评审 |
| `docs/reference/architecture.md` | 模块树是 P0 初版 | P1 同步（或标注为历史草案） |
| `AGENTS.md` L12 | 声称“存量行数只减不增（棘轮）”，守卫未实现 | B0 的 G4 基线使其可证；文档无需改（守卫补齐） |

## 10. 待 Lead 决策

| # | 问题 | 建议 |
|---|---|---|
| Q1 | 先做守卫基线再重构，还是先拆 daemon/runtime/desktop？ | **先守卫基线（B0）**，再 B2–B5；否则完成不可证 |
| Q2 | P0 是否按本文只做 contracts+runtime+daemon+desktop，tasks/benchmarks/report/cli 放 P1？ | 是；三大模块是主要债务与循环源，先拆收益最大 |
| Q3 | 每目录直接源码上限：软 4/硬 6、模块根 ≤2，是否接受？ | 是；先以债务 allowlist 过渡，重构后严格 |
| Q4 | 是否接受 `src/contracts/` 新模块（只放 DTO/协议/纯校验）？ | 是；否则 `runtime→daemon` 环无法干净解除 |
| Q5 | 旧路径 shim 策略：默认不 shim、仅跨批/并行任务例外且 ≤10 行有到期？ | 是；入口路径固定不移动，内部入口全部同批更新 |
| Q6 | 重构是否要求“纯移动批次”（不允许顺手行为改动）+ 每批独立任务？ | 是；否则 diff 不可评审、回滚困难 |

## 变更记录

| 日期 | 变更 |
|---|---|
| 2026-11-19 | 初版：现状事实（模块直接文件数/行数/依赖/测试引用/守卫实跑）、3 个模块级循环、目标目录树、逐文件移动映射、兼容/shim 规则、迁移顺序 B0–B5+P1、机器守卫 G1–G9 与“先守卫后重构”论证、P0/P1 验收、风险与 9 个未验证项、文档/owner 对齐、Q1–Q6（slow-leader，task-94）。 |
