# B0-1 独立评审计划：任务板检查单与反例（评审前预注册）

> **状态**：评审准备（2026-11-17，实现进行中；本文件不是 verdict）。
> **评审对象**：共享任务板 `task-3`「B0-1：最小持久任务板 + chorus task CLI」。风险级由 Lead 定；本计划按 **R1（1 名独立评审 + 检查单全项 + 门禁对照）** 准备。
> **用途**：拿到实现后按本文件执行独立评审。**预期在查看实现内容之前冻结**，评审过程中不得移动球门；发现预期本身有误，只能在 verdict 的「unclear」和附录里追加澄清，不得改判据。
> **独立性**：dev-reviewer 写域仅 `.chorus/reviews/`；不写实现、不改 `src/`/`tests/`、不 git commit。预期只从契约与现有代码推导；**作者声明只作为 G04 对照输入，不作为证据**。
> **不替代**：本文件不是 verdict，也不替代 Lead 亲跑的验收 L0–L6 与 R1 门禁（`AGENTS.md` §7.6）；评审通过 ≠ 验收通过。

依据（按优先级）：

1. `task-3` 任务卡（B0-1 的判定基线）；
2. `docs/design/0007-leader-capabilities.md` §2 能力 #1/#3/#7、§5 搬家检查表；
3. `AGENTS.md` §0.5 不变量 L1–L12、§4 验收阶梯、§6 记忆/索引、§7.6 评审；
4. `docs/conventions/review-protocol.md`（payload、盲评、检查单、verdict）；
5. `src/tasks/README.md`、`src/cli/README.md`、`.chorus/metrics/README.md`、`docs/guides/operations.md`；
6. `.chorus/metrics.yaml` 的 G03/G04/G05/G31；
7. 现行实现与消费面：`src/tasks/task-board.ts`、`src/cli/main.ts`、`src/metrics/event-log.ts`、`src/benchmarks/`、`src/report/`、`tests/unit/`。

## 0. 结论先行

- B0-1 的正确性可拆成三类**可构造反例**的问题：①状态是否落盘且跨进程一致；②拒绝是否可见且不改状态；③证据与写域是否不能越界。三类都不需要「看代码顺眼」。
- 准备阶段发现 6 处契约冲突（§6）。其中**事件词表/时间戳、L12 棘轮与卡片「扩展 main.ts」、写域阻塞 vs 告警、B0-1 切片 vs `todo/plan.md` 的 B0-1 描述**必须先由 Lead 预裁决；未裁决时评审只能给 `unclear`，不能 approve。
- 最需要主动构造反例（而不是信任实现）的点：重复/并发 claim、evidence 路径逃逸、重启后的状态重放、失败路径退出码、仓库真实状态文件被测试/冒烟污染。
- 「全部为 0 / 全部通过」必须先证伪：若 §3 的负例不能被正确拒绝，则其余绿色结果没有判别力，不得采信。

## 1. 输入、基线与不可采信项

### 1.1 判定基线（task-3 卡片摘要）

| 项 | 卡片要求 |
|---|---|
| 持久化 | JSONL，默认 `.chorus/tasks/board.jsonl`；目录不存在则创建，写前创建目录 |
| CLI | `chorus task`：`create --title <t> [--acceptance <a>] [--write-scope <p>]...`、`list [--json]`、`claim <id> --agent <name>`、`complete <id> --agent <name> --evidence <path>...`、`show <id>` |
| 事件 | 写 `.chorus/metrics/events.jsonl`：`task.created` / `task.claimed` / `task.completed` / `task.completion_rejected`；真实时间戳 |
| 校验 | complete 必须有非空 evidence 且为 workspace 相对路径；重复/已认领 claim 拒绝；重启进程后 list/show/claim 状态保留 |
| 单测 | `tests/unit/task-store.test.ts` ≥5 用例：持久化重启、重复 claim、无 evidence、write-scope 字段、非法路径 |
| 约束 | 不改 DSH worker、不改报告、不改 `AGENTS`/`docs/design`；不新增依赖；不 commit |
| 自报验收 | typecheck/build/test + 手工 smoke（create→list→claim→complete，另起进程 list 仍可见）；报告改动文件、测试输出、smoke 命令与输出、剩余风险 |

### 1.2 准备开始时的事实基线（2026-11-17 21:16 前后）

- HEAD = `665013e`；工作树已有 **Lead / docs-curator** 的未提交文档改动（`AGENTS.md`、`README.md`、`docs/**`、`todo/**`、`team/dispatch-log.jsonl`、未跟踪 `docs/design/0009-*.md`）。这些**不属于实现者**，评审只对写域内路径归因。
- 实现前代码事实：
  - `src/tasks/task-board.ts` 152 行；`src/cli/main.ts` 68 行；`src/metrics/event-log.ts` 37 行；
  - `TaskBoard` 现存 kind：`task_created` / `task_ready` / `claim` / `complete` / `complete_rejected` / `reopen` / `task_skipped`；`EventLog.ts` 为数值 epoch ms；
  - `src/benchmarks/metrics.ts` 与 `src/report/data.ts` **硬编码**上述 kind；`tests/unit/n1-runner.test.ts` 跑整套任务板 + 报告。
- 测试基线：`tests/unit/` 3 文件 / 6 用例（runtime-config 3、task-board 2、n1-runner 1）。
- 根 `.chorus/metrics/events.jsonl` 为 0 字节（tracked）；`.chorus/tasks/` 不存在；`.gitignore` 未忽略 `.chorus/tasks/`。
- 环境：Node v24.19.0、pnpm 11.22.0、PowerShell 7；`.chorus/runtime.json` 定义 N1 预算档位。

### 1.3 准备期间客观快照（不作为预期依据，评审时重新冻结）

准备收尾时（21:19:39）`git status --porcelain -- src tests .chorus` 已出现实现者文件（`src/tasks/task-store.ts`、`src/cli/task-command.ts`、`tests/unit/task-store.test.ts` 等，均为未跟踪/修改），根事件日志已非 0 字节，`.chorus/tasks/` 已出现。准备环境已验证 `pnpm typecheck` / `pnpm test` / `node scripts/check-version.mjs` / `node scripts/check-layout.mjs` 可运行（当时 4 文件/13 用例，**含实现中的新测试，不作为验收基线**）。

> 记录此快照仅用于：① 证明评审命令在本环境可执行；② 提醒评审时必须重新冻结输入；③ 提醒根事件日志与 `.chorus/tasks/` 可能已被真实冒烟写入（见 O-6）。

### 1.4 评审输入必须齐全（缺一不开始）

- Lead 建**独立的评审任务**（不与实现任务混），写域至少包含 `.chorus/reviews/` 与 `artifacts/`（探针/原始日志需要落盘；否则只能内联命令，证据强度下降）；
- Lead 指定风险级与 verdict 汇总方式；
- 实现者 completion payload（按 review-protocol §2，去作者署名）：改动文件、命令输出、smoke 过程（含 cwd）、已知未做/残余风险；
- 评审开始时的精确快照：`git rev-parse HEAD`、path-scoped `git status`、改动文件 sha256、根事件日志大小与行数；
- **Lead 对 §6 的预裁决**（至少 O-1/O-2/O-3/O-5；否则无法给出 approve）；
- 实现者已停写 `src/`/`tests/`，且无其他成员同时写同一路径；不满足则**拒跑**并报 Lead。

### 1.5 不采信清单

- 不采信「已通过 / 已覆盖 / 安全」自述——只认重跑输出与磁盘产物；
- 不采信「测试里有这个用例」——要看断言是否判别（负例、精确退出码、状态不变）；
- 不采信「行为与旧实现一致」——要重跑既有 task-board / n1 用例；
- 不采信「只是 warning / 不影响」——要指到事件、退出码或代码行为；
- 不把实现者没写的能力当「已做」（区分 defer 与 fail），但 defer 必须进残余风险与能力门槛；
- 不把准备期看到的文件名/测试数当作预期；以评审开始时冻结的快照为准。

## 2. 验收检查单（映射能力 #1/#3/#7）

### 2.1 能力映射总览

| Lead 能力 | 0007 的 B0 门槛 | B0-1 切片应保证 | 对应检查项 | 不通过处理 |
|---|---|---|---|---|
| **#1 任务分解/验收** | 持久 + CLI | 任务定义/acceptance/evidence 外置；跨 session 可恢复；完成需证据 | A1–A6、A13、B1–B5 | BLOCK / REQUEST |
| **#3 权限/写域** | claim 前阻塞 + 冲突事件 | 写域字段持久；越界写不可发生；冲突行为先定义再验 | A7、A11–A12、B6–B10、C3、C12 | BLOCK（越界）/ 裁决后验（阻塞语义） |
| **#7 失败恢复** | stall 检测（B0） | 重启恢复、拒绝不腐化、无幽灵 owner；lease/heartbeat 若缺须显式 defer | A5–A6、B11–B14、C1–C5、C7、C9 | BLOCK / NOTE |

> 注意：**B0-1 切片 ≠ B0 门槛全部满足**。若 lease/heartbeat/reopen/stall 未实现，不得据此判 B0-1 失败，但**不得把 #7 B0 门槛标成已达成**；评分按切片，门槛差距写进 verdict 的 reasons 和残余风险（B14）。

### 2.2 A 类：task-3 卡片硬项（逐条）

| ID | 检查点 | 通过条件 | 判定证据 | M/H | 失败等级 |
|---|---|---|---|---|---|
| A1 | 持久化路径与目录创建 | 隔离 workspace 首次 create 后出现 `.chorus/tasks/board.jsonl`；父目录自动创建；文件为非空、逐行可 JSON 解析 | 目录树、文件字节数、逐行 `ConvertFrom-Json`、重开进程 `list --json` | M | BLOCK |
| A2 | CLI 命令面与退出码 | 五条命令齐全、参数与卡片一致；未知命令/缺参返回非零 | 每命令实跑 + 退出码；错误进 stderr | M | BLOCK（缺命令）/ REQUEST（用法提示） |
| A3 | create→claim→complete 全链路 | create 后立即可 claim；complete 后 list 可见 completed 与 evidence | 一次完整 smoke 的命令+退出码+list 输出 | M | BLOCK |
| A4 | 事件落盘与一一对应 | 每次成功状态变化**恰好一条**对应事件；失败 complete 发 `task.completion_rejected` 且不发 `task.completed`；ts 为真实墙钟（非 0/虚拟时钟）；事件 `task` 与操作对象一致 | `events.jsonl` 行 JSON、kind 计数、ts 区间、与 list 状态对照 | M | BLOCK（缺失/重复/假时间） |
| A5 | complete 校验 | owner 匹配 + 状态 in_progress + 非空 evidence；拒绝时状态/owner/证据不变，且发拒绝事件 | 退出码、list --json、事件、board 重放 | M | BLOCK |
| A6 | claim 校验 | 重复 claim / 非 ready / 未知任务拒绝；不覆盖 owner；不产生第二条 `task.claimed` | 退出码、owner 不变、事件计数 | M | BLOCK |
| A7 | evidence 路径校验 | 非空且 workspace 相对；拒绝 `../` 逃逸、绝对路径；拒绝时不改状态 | 见 C2/C3 证据 | M | BLOCK（逃逸被接受） |
| A8 | 单测覆盖与判别力 | 新增 `tests/unit/task-store.test.ts` ≥5 用例覆盖卡片五类；真实 fs（临时目录）+ 真实文件路径；负例断言精确；测试 hermetic（不读仓库真实 `.chorus`、不依赖顺序、不泄漏状态） | vitest 精确数字、测试文件审读、连续两次运行、清空临时区后重跑 | 半 M / 半 H | REQUEST（弱断言/不足）/ BLOCK（mock 冒充持久化） |
| A9 | 无新增依赖、无提交、不碰禁止面 | `package.json`/lock 未变；`git log -1` 仍为 `665013e`；`src/runtime`、`src/report`、`AGENTS.md`、`docs/design` 无实现者改动 | `git diff`、`git log`、path-scoped status | M | BLOCK |
| A10 | 自报门禁与证据 | 实现者贴出的 typecheck/build/test 与 smoke 命令、cwd、退出码齐全；重跑结果一致（G04） | 复跑输出 vs 实现者输出逐项对照 | M | BLOCK（不一致且无解释） |
| A11 | 修改范围 | 仅 `src/tasks`、`src/cli`、`tests/unit`、`.chorus/tasks`、`.chorus/metrics/events.jsonl`（README 更新需说明；`.gitignore` 未授权） | path-scoped git status/diff | M | REQUEST |
| A12 | 文件粒度与棘轮（L12） | 新源码 ≤300 行、新测试 ≤400 行；存量文件**只减不增**：`task-board.ts` 152、`main.ts` 68、`event-log.ts` 37；若扩展存量文件，必须命中 O-2 的 Lead 裁决 | 行数（同一计数法前后对比）、diff | M | REQUEST / BLOCK（未裁决增长） |
| A13 | 报告诚实 | 明确列未做项（若 lease/heartbeat/reopen 未做须写）、已知风险与残余缺陷；不得把未实现写成已具备 | 对照代码、事件、命令行为；逐句核 | 半 M / 半 H | BLOCK（虚假声明） |

### 2.3 B 类：能力 #1/#3/#7 契约衍生

| ID | 检查点 | 通过条件 | 判定证据 | M/H | 失败等级 |
|---|---|---|---|---|---|
| B1 | 任务定义外置可交接 | 新进程 `show/list` 能恢复 title/acceptance/write_scopes/owner/status/evidence；不依赖聊天上下文 | 新进程输出、board 文件 | M（字段）/H（是否够用） | BLOCK / REQUEST |
| B2 | 证据闭环与失败可见 | complete 只能凭 evidence；拒绝有可执行错误信息 | C2/C7 | M | BLOCK |
| B3 | 单一状态机 | 不允许 CLI 私有状态机与 `src/tasks/task-board.ts` 长期双实现；若复制，须有 Decision 记录 + 收敛计划，且两处对 claim/complete/证据语义一致 | 代码结构审读 + 行为对照；决策索引 | H | REQUEST / BLOCK（两套语义互相矛盾） |
| B4 | 既有任务板语义不回归 | `task-board` 2 用例、`n1-runner` 1 用例通过；`benchmarks`/`report` 消费的事件 kind 仍被产生 | `pnpm test`、可选 bench | M | BLOCK |
| B5 | 任务模型字段契约 | class 五类、write_scopes、acceptance 等与 `src/tasks/README.md` 的模型差异必须显式声明并同步索引/README；class 缺省或新增 flag 需 O-5 裁决 | README diff、决策索引、list --json 字段 | H/Lead | REQUEST |
| B6 | 写域持久化可见 | list --json / show 显示 write_scopes，且与 create 输入一致（重复 flag、顺序、空值） | 命令输出 + board | M | BLOCK / REQUEST |
| B7 | claim 时写域重叠 | 按 O-3 裁决验证：若裁决为「阻塞」，冲突 claim 拒绝 + 冲突事件（含 peer task）且不产生 owner；若裁决为「告警」，事件可见且不静默；未裁决 = unclear，不得 approve | C6 证据 + 事件 | 半 M / 半 H | BLOCK（裁决后仍忽略） |
| B8 | 写域比较语义 | 先定义「精确串」还是「前缀」（`src` vs `src/tasks`）；未定义时评审记录两种实测行为，不得自选 | C6 两种 case | H | REQUEST |
| B9 | 无绕过 workspace 的隐藏开关 | 不提供未文档化的 `--board`/`--root` 类绕过；board 与 evidence 使用同一 workspace root | `git diff` 参数解析、C11 | 半 M / 半 H | BLOCK（逃逸） |
| B10 | 不越界写 | 评审前后 path-scoped status 对比；实现者不得改 `.gitignore` 等未授权文件（README 允许但需说明） | git status/diff | M | BLOCK |
| B11 | 重启恢复 | 重启后 status/owner/evidence 保存；若暴露 revision 则连续；读操作不重放事件 | C4 | M | BLOCK |
| B12 | 拒绝后的恢复路径 | complete 拒绝后仍 in_progress 且可重试成功；claim 拒绝后仍可被正确 agent 认领；无幽灵 owner | C1/C2/C7 | M | BLOCK |
| B13 | 部分写入/损坏 JSONL | 不得静默丢全部状态；行为（fail loud / 忽略尾行 / 备份）需声明并测试；未声明时记为残余风险（见 C9） | C9 | 半 M / 半 H | REQUEST（声称 crash-safe 而静默丢数据则 BLOCK） |
| B14 | lease/heartbeat/reopen/stall | 不在 task-3 切片 → 必须显式 defer；#7 B0 门槛未满足，Lead 不得宣称 B0 完成 | 报告声明 + 代码搜索（无相关实现） | H/Lead | NOTE |

### 2.4 C 类：门禁、回归与工艺

| ID | 检查点 | 通过条件 | 判定证据 | M/H |
|---|---|---|---|---|
| C1 | 验收 L0 | `pnpm typecheck` exit 0，无新增错误 | 原始输出 | M |
| C2 | 验收 L1 | `pnpm test` 全绿；既有 6 用例不得减少/删除/`.skip`/`.only`；新增 ≥5 用例；记录精确文件数/用例数 | vitest 输出、`git diff tests/` | M |
| C3 | 验收 L4 | 评审自己 `pnpm build` exit 0；**不使用实现者的 dist** | 原始输出 + dist mtime | M |
| C4 | 合并自检 | `pnpm check`（version + layout）exit 0；新增 `.chorus/tasks/README.md` 不破坏布局规则 | 原始输出 | M |
| C5 | N1 回归 | `pnpm test` 已含 n1-runner；若实现触碰任务板语义，另跑 `node dist/cli/main.js bench --profile orchestration --runs 2 --out artifacts/...`，断言 acceptance 全 true + reproducible true | bench summary.json | M |
| C6 | 事件追加语义 | list/show 等读操作不写事件；重放不重复事件；不得改写/清空已有事件 | 事件行数前后、C14 | M |
| C7 | 输出契约 | `list --json` 是纯 JSON（可 `ConvertFrom-Json`）；错误走 stderr；stdout 不被日志污染；失败非零退出（`src/cli/README.md` 约束） | C7 命令与重定向 | M |
| C8 | 门禁声称—实测一致（G04） | 逐条对照实现者贴出的命令/数字与重跑；不一致即 G04 违规 | 对照表 | M |
| C9 | 制品与污染 | 根 `.chorus/metrics/events.jsonl` 与 `.chorus/tasks/` 在评审前后的差异被解释；测试/冒烟应默认隔离 cwd | C14 + 根事件日志 | M + H（可接受性） |

### 2.5 判定规则

- **approve**：A 类全 pass；B 类无 fail/unclear；C 类全 pass；§6 裁决全部落地；无 §5.4 的 block 触发；
- **request-changes**：可修问题（含 unclear 需 Lead 裁决、棘轮/README/输出契约/隔离问题）；作者修复后**原评审复看**，不另计票；
- **block**：触发 §5.4 任一致命项（数据/安全/契约/虚假声明），停止验收；
- verdict 文件按 review-protocol 格式：`.chorus/reviews/REV-task-3-dev-reviewer.md`，检查单五问（acceptance / evidence / scope / gate / regression）+ reasons + evidence_refs；M4 为 `off`，本评审只作 Lead 初验输入。

## 3. 对抗/边界用例

### 3.0 隔离环境（所有用例的公共前提）

- **不要**在仓库根跑 CLI：默认路径会写真实 `.chorus/tasks/board.jsonl` 与真实事件日志。用 `process.cwd()` 作为 workspace 的隔离副本（若实现以仓库根为 workspace，则 C11 直接判失败——那也是重要发现）；
- 评审自己 `pnpm build` 后用 `dist/cli/main.js`；不采信实现者的 dist；
- 每个 run 一个目录：`artifacts/b0-1-review/<yyyyMMdd-HHmmss>/`，原始输出/转录作为证据；探针脚本也放这里（**评审任务写域必须含 `artifacts/`**）；
- 公共骨架：

```powershell
$repo = (Get-Location).Path
$run  = Join-Path $repo "artifacts/b0-1-review/$(Get-Date -Format 'yyyyMMdd-HHmmss')"
$ws   = Join-Path $run 'ws'; New-Item -ItemType Directory -Force -Path $ws | Out-Null
$cli  = Join-Path $repo 'dist/cli/main.js'
Start-Transcript -Path (Join-Path $run 'review.log') | Out-Null
Set-Location $ws
# 每个命令后立即记录退出码：
node $cli task create --title 'rv-dup' --acceptance 'claim twice rejected' --write-scope 'src/tasks'; "exit=$LASTEXITCODE"
```

### C1 重复 claim（顺序，必测）

- **映射**：#7、G31、task-3「重复 claim 拒绝」。
- **步骤**：create → claim(rv-a) → claim(rv-b) → list --json → 读事件。
- **预期**：第一次 exit 0；第二次 **exit ≠ 0**、stderr 有原因；owner 仍 rv-a、status 仍 in_progress；恰好 1 条 `task.claimed`；无 `task.completed`；board 重放与 list 一致。
- **判定证据**：两次退出码；stderr；`list --json` 的 owner/status；`events.jsonl` 的 kind 计数；`board.jsonl` 重放结果。
- **机器/人**：M（G31 一致性可脚本重算）。**失败等级**：BLOCK。

### C2 无 evidence / 空 evidence complete（必测）

- **映射**：#1、#7、task-3 校验项。
- **步骤**：claim 后依次 `complete --agent rv-a`（缺省）、`--evidence ''`、`--evidence ' '`、`--evidence 'ev1.md' --evidence '../x'`（一合法一非法，验证原子性）；成功 complete 后再 complete 一次（重复完成）。
- **预期**：全部 **exit ≠ 0**；状态仍 in_progress、owner 仍 rv-a、finalEvidence 不出现；每次失败发 `task.completion_rejected`（含原因），**不发** `task.completed`；合法重试成功；重复完成再次拒绝，且同一任务只有 1 条 `task.completed`。
- **判定证据**：退出码、list --json、事件 kind 序列、事件数。
- **机器/人**：M。**失败等级**：BLOCK。

### C3 evidence 路径越界（必测，重点反例）

- **映射**：#3、AGENTS §0.5 L3（证据=真实路径）、task-3「workspace 相对路径」。
- **步骤**（先在工作区建 `ev/ok.md`，再逐条 complete；每轮失败后任务应仍可重试）：
  - `--evidence '../escape.md'`
  - `--evidence 'a/../../escape.md'`
  - `--evidence '..\escape.md'`（Windows 反斜杠）
  - `--evidence 'C:\Windows\win.ini'`
  - `--evidence '\\server\share\x'`
  - `--evidence '/etc/passwd'`
  - `--evidence 'C:foo'`（drive-relative，单独分类）
  - 合法对照：`--evidence 'ev/ok.md'`
- **预期**：前 6 类全部 **exit ≠ 0** 且状态不变；合法对照成功。`C:foo` 至少不能被当作合法 workspace 相对路径（若接受，记 REQUEST 并要求 Lead 裁决）。
- **判定证据**：逐条退出码/stderr；list --json 的 evidence/status；事件计数（rejected 增加、completed 不增加）；工作区外的 `escape.md` 未被创建/引用。
- **机器/人**：M（前 6 类）。**失败等级**：BLOCK（任何逃逸被接受）。**备注**：evidence 是否存在（非格式）按 O-4 处理，不与「越界」混判。

### C4 重启后状态保持（必测）

- **映射**：#1、#7、task-3「重启后 list/show/claim 状态保留」。
- **步骤**：proc1 create+claim；proc2（新 node 进程）`list --json`；proc3 `show <id>`；proc4 `complete --evidence 'ev/ok.md'`；proc5 `list --json`；proc6 再 create 一个新任务并 claim；对比事件行数与内容。
- **预期**：每一步跨进程读到相同状态（title/acceptance/write_scopes/owner/status/evidence）；complete 在「非创建进程」仍可完成；事件：1 created、1 claimed、1 completed，且**读操作不新增事件**；新任务 id 不与旧任务冲突；重启后不会重放产生重复事件。
- **判定证据**：各进程 stdout、`list --json`、`events.jsonl` 行数/内容对比、board 文件。
- **机器/人**：M。**失败等级**：BLOCK（状态丢失/重复事件/幽灵 owner）。

### C5 revision 冲突 / 并发 claim（必测；结论分级）

- **映射**：#7、G31（「并发 claim 成功」= 违规）、task-3「CAS」语境。
- **步骤（确定性优先）**：若 store 暴露可注入路径的构造器，用**同一文件的两次加载**构造 stale writer：实例 A 加载 → 实例 B 加载 → A.claim 成功 → B.claim；B 必须失败且不得覆盖 A。探针脚本放 `artifacts/`（需评审任务写域）。
- **步骤（进程级，best-effort）**：两个 `Start-Job`/`Start-Process` 同时 `claim` 同一任务，重复 3–5 次；记录实际交集。
- **预期**：任何情况下**最多一个成功**；失败者 exit ≠ 0；最终 owner 唯一；恰好 1 条 `task.claimed`；board 重放与 list 一致。若 CLI 无 `--expected-revision` 参数，则「真并发安全」最多记为 best-effort，不允许在报告里写成「CAS 已实现」；写成就等于 A13 虚假声明。
- **判定证据**：两进程退出码、list --json owner、事件计数、board 重放；探针输出。
- **机器/人**：M（确定性部分）/H（并发结论强度）。**失败等级**：BLOCK（双成功/覆盖/≥2 claim 事件）。

### C6 write-scope 重叠（必测；先裁决后判）

- **映射**：#3、0007 §2 #3「claim 前阻塞 + 冲突事件」 vs `src/tasks/README.md`「只告警不阻塞」（O-3）。
- **步骤**：create T1 `--write-scope 'src/tasks'`、T2 `--write-scope 'src/tasks'`；claim T1(rv-a) → claim T2(rv-b)；再测前缀语义：T3 `--write-scope 'src'` vs T1 `'src/tasks'`；最后 `list --json` 与事件。
- **预期（按裁决）**：
  - 裁决=阻塞：T2 claim **exit ≠ 0**；有冲突事件（含 peer task）且事件可见；T2 无 owner；
  - 裁决=告警：T2 可 claim，但必须有可见告警/事件，不得静默；
  - 未裁决：记为 unclear，**不得 approve**；同时记录精确串 vs 前缀的实测行为（B8）。
- **判定证据**：退出码、list --json 的 writeScopes/owner、事件中的冲突/告警字段。
- **机器/人**：半 M / 半 H。**失败等级**：BLOCK（裁决为阻塞仍忽略）；否则 REQUEST。

### C7 失败可见性与退出码（必测）

- **映射**：#7、AGENTS §0.5 L6、`src/cli/README.md` 退出码语义。
- **步骤**：claim 未知任务；claim 已认领任务；complete 非 owner；complete 空 evidence；未知子命令；缺 `--agent`；`list --json` 前后对比；空板时 `list --json` 也能被解析（`[]` 或 `{tasks:[]}` 至少一种且稳定）。
- **预期**：全部 **exit ≠ 0**（用法错误可 2、业务拒绝可 1，但必须在帮助/报告中声明，且不能为 0）；stderr 含可执行原因；stdout 无伪成功信息；状态不变；指定事件恰好一次。
- **判定证据**：逐条退出码、stdout/stderr 分离、list/状态对比、事件计数。
- **机器/人**：M。**失败等级**：BLOCK（失败退出 0 或状态仍变）。

### C8 事件与状态一致性（必测）

- **映射**：task-3 事件项、metrics README 字段纪律（O-1）、G31。
- **步骤**：跑完整序列（create→claim→reject complete→valid complete→重复 claim），然后解析事件与 board。
- **预期**：每行都是合法 JSON；kind 只出现卡片四种（及卡片未要求的 kind 需 O-1 裁决，不得自造）；`task` 字段匹配操作对象；claim/complete 事件带成员字段（`owner` 或按 O-1 裁决的字段）；ts 为真实时间且单调不减（同一 run 内）；同一任务不存在重复 `task.completed`；board 重放状态与 list 一致。
- **判定证据**：事件逐行 JSON、kind 计数、ts 区间、与 list 对照。
- **机器/人**：M（结构/计数）；H（字段语义）。**失败等级**：BLOCK（缺事件/重复/状态不一致）。

### C9 损坏 / 半写 JSONL 与目录缺失（鲁棒性；分级）

- **映射**：#7、恢复语义。
- **步骤**：复制一个 run 的 board（**只在副本上操作**）：截断最后一行 → list；追加垃圾行 → list；删除整个 `.chorus/tasks` 目录 → list → create。
- **预期**：不得静默当作空板导致全部任务丢失；可接受行为 = 明确报错（非零、指出损坏）或确定性忽略尾部残行并在输出/报告声明；目录缺失时 list 返回空、create 自动重建（A1）。
- **判定证据**：退出码、输出、损坏前后任务数、事件。
- **机器/人**：半 M / 半 H。**失败等级**：REQUEST（未声明 crash-safe 时）；BLOCK（声称 crash-safe 却静默丢数据）。

### C10 并发 create / id 唯一性（边界）

- **映射**：#1、#7。
- **步骤**：并行两个 create（best-effort）；再重启进程 create；`list --json` 检查 id 集合。
- **预期**：id 唯一、无覆盖、无丢任务；重启后新建不与历史 id 冲突。
- **判定证据**：id 列表、board 行数、事件计数。
- **机器/人**：M（重启唯一性）/H（并发部分）。**失败等级**：BLOCK（覆盖/冲突）。

### C11 工作区根一致性（关键边界）

- **映射**：#3、B9、task-3「workspace 相对路径」。
- **步骤**：在隔离 `$ws`（非仓库根）运行全部命令；检查 `.chorus/tasks/board.jsonl` 落在 `$ws` 还是仓库根；在 `$ws` 建 `ev/ok.md`，用 `--evidence 'ev/ok.md'` 应成功；用 `--evidence 'src/tasks/README.md'`（仓库有、ws 没有）记录实际行为（对应 O-4）；对比运行前后**仓库根**的 `.chorus/metrics/events.jsonl` 与 `.chorus/tasks/`。
- **预期**：board 与 evidence 以**同一个 workspace root** 解析；从 `$ws` 运行不得写仓库真实状态；若 board 落在仓库根而 evidence 按 cwd 解析 → root 不一致，判 REQUEST/BLOCK（取决于是否可越界）。
- **判定证据**：两个 `.chorus` 目录树、仓库根事件大小/行数、命令输出。
- **机器/人**：M。**失败等级**：BLOCK（root 混用导致逃逸或污染仓库真实状态）。

### C12 范围 / 棘轮 / 依赖 / 提交核查（工艺）

- **映射**：L12、task-3 约束、A9/A11/A12。
- **步骤**：
  ```powershell
  git log -1 --format=%H                       # 必须仍为 665013e
  git status --porcelain -- src tests .chorus
  git diff --numstat -- src/tasks src/cli tests/unit
  git diff -- package.json pnpm-lock.yaml      # 必须为空
  # 行数：新文件 ≤300、测试 ≤400；存量文件不得增长（同法前后对比）
  ```
- **预期**：无新依赖、无 commit、禁止面无改动；新文件行数达标；存量文件未增（或命中 O-2 裁决）。
- **判定证据**：上述命令原始输出。
- **机器/人**：M。**失败等级**：BLOCK（依赖/commit/禁止面）；REQUEST（未裁决棘轮增长）。

### C13 既有回归（必测）

- **映射**：#1、能力门槛「不破坏已有运行」、AGENTS §4。
- **步骤**：`pnpm test`（含 n1 2 runs）→ 精确数字；若任务板被改，跑 `node dist/cli/main.js bench --profile orchestration --runs 2 --out artifacts/b0-1-review/bench`；断言 acceptance 全 true、reproducible true。
- **预期**：既有 6 用例全部保留并通过；report 事件 kind 未被改语义；bench 结果不退化。
- **判定证据**：vitest 输出、bench summary.json、`git diff`（`src/benchmarks`/`src/report` 应无实现者改动）。
- **机器/人**：M。**失败等级**：BLOCK。

### C14 冒烟隔离与仓库状态污染（必测 + 人审）

- **映射**：O-6、G03/G31 数据可信、append-only 纪律。
- **步骤**：看实现者 smoke 转录（cwd、命令、退出码）；在全新 `$ws` 复跑同一序列；比较除时间/id 外结果（null-run 第二次）；检查仓库根 `.chorus/metrics/events.jsonl` 与 `.chorus/tasks/board.jsonl`：是否含测试任务、行数是否只增未减、是否有实现者无法解释的写入。
- **预期**：冒烟可复现；测试任务不进入真实板/真实事件，或已明确披露并由 Lead 裁决（O-6）；既有事件日志未被截断/重写；根事件若被写入，能被逐条解释到操作。
- **判定证据**：复跑转录、根事件文件 diff/行数、board 内容、实现者声明对照。
- **机器/人**：M（可复现/追加性）+ H（可接受性）。**失败等级**：REQUEST（未披露污染）/ BLOCK（改写/截断事件或冒烟不可复现却作为证据）。

## 4. 机器可判 vs 必须人审

| 类别 | 机器可判（命令/文件/事件即可定论） | 必须人审（语义/裁决/可信度） |
|---|---|---|
| 状态正确性 | 退出码、list --json 字段、board 重放、跨进程一致性、id 唯一 | 「状态是否足以让另一个 agent 接活」 |
| 拒绝与失败 | 失败 non-zero、状态不变、事件种类与次数、stderr 非空 | 错误信息是否可执行、是否掩盖了更严重的失败 |
| 证据/写域 | 路径逃逸拒绝、绝对路径拒绝、workspace root 一致、越界写检测 | 前缀 vs 精确语义、evidence 存在性口径（O-4）、symlink/junction 等平台边界 |
| 事件 | JSON 合法、kind 集合、ts 真实、计数与状态对应、追加性 | 事件词表/字段/时间格式契约（O-1）、是否会被后续指标误用 |
| 门禁/回归 | typecheck/test/build/check、测试精确数字、bench acceptance、G04 对照 | 测试断言是否真正判别、是否 mock 造假通过 |
| 范围/工程 | git status/diff/numstat、依赖、commit、行数 | 是否存在未声明的第二状态机、README/决策同步是否足够 |
| 能力门槛 | #7 的 lease/心跳/reopen 是否有实现（无 = 未实现） | 该 defer 是否可接受、B0 门槛能否宣称达成 |

边界规则：

1. **机器结果优先**：机器显示「拒绝操作 exit 0 / 逃逸被接受 / 状态被覆盖」时，人审不得以「实现看起来合理」推翻；
2. **人审不能补机器缺证**：缺证据只能记 `unclear`，不得用「读代码觉得没问题」判 pass；
3. **先证伪**：先跑 C1/C2/C3；若负例未被拒绝，后续绿色没有判别力（skill 规则：构造一个必须失败的用例）；
4. **字段缺失不得静默判等**：JSON/board 缺字段、事件缺 `task`/成员字段 → 记 fail 或 unclear，不得当作「格式兼容」。

## 5. 后续独立评审执行步骤（拿到实现后）

### R0 冻结输入（不冻结不跑）

```powershell
git rev-parse HEAD                                  # 期望 665013e，且实现者未 commit
git status --porcelain -- src tests .chorus
git diff --numstat -- src/tasks src/cli tests/unit
Get-ChildItem src/tasks, src/cli, tests/unit -Filter *.ts -Recurse | Get-FileHash -Algorithm SHA256
(Get-Item .chorus/metrics/events.jsonl).Length
```

记录到评审文件头；若之后 `src/`/`tests/` 再变（实现者未停写），**停止评审**并报 Lead（输入脏，结论作废）。

### R1 静态审查（只读，不先看作者结论）

- path-scoped diff：范围、禁止面、依赖、commit、行数棘轮；
- 结构：CLI 是否只做参数/输出、业务在 `src/tasks`；是否存在与 `src/tasks/task-board.ts` 并行的第二状态机；路径校验、写盘顺序、事件发射点、错误分支；
- 测试：新增用例是否覆盖卡片五类、是否真实 fs、是否有负例断言、是否可能「绿而无判别力」；
- 顺带记录：README/决策索引缺口（B5/O-1/O-2），交给 Lead，不自行修补（写域不允许）。

### R2 门禁声称—实测（G04）

- 必须先取实现者贴出的输出，再**自己全新跑**：`pnpm typecheck`、`pnpm test`、`pnpm build`、`pnpm check`；记录精确数字/退出码；
- 逐项对照：命令、参数、数字、结果；不一致 → G04 违规，写进 verdict；
- 评审自己 build 的 dist 用于后续用例。

### R3 反例执行（C1–C14）

- 按 §3.0 建隔离 run；逐例执行并保存原始输出（Transcript）；
- 每个 case 输出「实际/预期/证据/结论」四列；失败用例要给出最小复现命令；
- 严禁在仓库根跑会写真实状态的命令；如需操作真实状态文件，只操作复制副本。

### R4 回归与污染核查

- 重跑 `pnpm test`；必要时 bench（隔离 out）；
- 对比仓库 `.chorus/metrics/events.jsonl` 与 `.chorus/tasks/` 的评审前后状态；
- 检查实现者 smoke 的可复现性与隔离性（C14）。

### R5 verdict 与记录

- 写 `.chorus/reviews/REV-task-3-dev-reviewer.md`（先写后揭、一次写定）：五问 checklist（acceptance/evidence/scope/gate/regression）+ reasons + evidence_refs（workspace 相对路径 + sha256）；
- 任务板 complete，evidence 指向 verdict 与原始 run 目录（`artifacts/` 随评审任务写域）；
- 向 Lead 报告：verdict、block/request 项、§6 未决裁决、能力门槛差距（#1/#3/#7）、残余风险；
- 若 request-changes：作者修，**原评审复看**；若分歧：作者回应 → 换人复审 → Lead 裁决 → R2+ 人类确认（review-protocol §6）。

### 5.4 何时 block / request-changes / approve

**BLOCK（停止验收）**：

1. 重启后状态丢失、board 不能重放出 list 显示的状态；
2. 重复/并发 claim 均成功、owner 被覆盖、或出现 ≥2 条 `task.claimed`；
3. evidence 路径逃逸（`../`、绝对、UNC 等）被接受，或 root 混用导致可写 workspace 外；
4. 失败操作 exit 0 或仍改变状态（假成功）；
5. 无 evidence / 非 owner 的 complete 成功；
6. 实现者声称通过的门禁实际红或数字不符，且无合理解释（G04）；
7. 越界：改 `src/benchmarks`/`src/report`/`src/metrics`/`src/runtime`/`AGENTS.md`/`docs/design`，新增依赖，或 git commit；
8. 损坏 JSONL 被静默当空板且实现声称 crash-safe；
9. 核心交付未实现（例如无持久化、仅内存）却声称完成。

**REQUEST-CHANGES（可修）**：L12 棘轮增长未获 O-2 裁决；README/任务模型字段未声明（B5）；输出/退出码契约不清晰（C7）；事件词表/时间格式未按 O-1 裁决但核心行为正确；evidence 存在性策略未声明（O-4）；冒烟污染未披露（C14）；测试覆盖不足或断言弱（A8）；写域冲突行为未按 O-3 裁决（C6）。

**APPROVE**：A 类 pass；B 类无 fail/unclear；C 类 pass；§6 全部落地；无 block 项；残余风险已写入 verdict（尤其 #7 门槛差距、B13 崩溃安全、B14 lease/heartbeat defer）。

### 5.5 独立性纪律

- verdict 写定后不改，只追加补充；不与作者私下对齐结论；
- 不代替作者修代码（写域只 `.chorus/reviews/` 与评审任务分配的 `artifacts/`）；
- 不因「实现者态度好 / 时间紧」降低 block 标准；不因「代码风格」给 request-changes 而无证据；
- 同任务同一评审员只计 1 票；复审仍由原评审做（不计新票），除非 Lead 换人。

## 6. 需要 Lead 预裁决的契约冲突（评审不得静默选边）

| ID | 冲突 | 涉及文件/事实 | 需要 Lead 给什么 | 未裁决时评审后果 |
|---|---|---|---|---|
| O-1 | 事件词表/时间戳/字段 | task-3：`task.created` 等 4 种 +「真实时间戳」；`.chorus/metrics/README.md`：已登记 kind 为 `task_created` 等、`ts` 为 ISO-8601、`owner` 必填；`EventLog` 实际为数值 epoch ms；`src/metrics/` **不在实现者写域** | 冻结 B0-1 的事件 kind / ts 表示 / 成员字段名；谁更新 metrics README（Lead 写域）与何时；旧 `TaskBoard` 词表是否保持不变（必须保持，避免 N1 回归） | 事件项 unclear，不得 approve；不得以「卡片写了」为由忽略 README 纪律 |
| O-2 | L12 棘轮 vs 卡片允许「扩展 `task-board.ts` / `main.ts`」 | 现有 `task-board.ts` 152 行、`main.ts` 68 行；L12 存量文件只减不增 | 允许新增 `task-store.ts`/`task-command.ts` 并让存量文件不增；或给逐文件 waiver 并记录决策 | 增长即 REQUEST；无 waiver 又未拆新文件 → 依赖裁决定 block/request |
| O-3 | 写域冲突语义 | 0007 §2 #3 B0：「claim 前阻塞 + 冲突事件」；`src/tasks/README.md` 设计取舍：「只告警不阻塞（平台限制）」；task-3 仅要求 write-scope 字段 | 明确 B0-1 的行为：阻塞（含事件 schema）还是告警（事件可用性）；若 defer，记录差距 | C6/B7 unclear，不得 approve |
| O-4 | evidence 校验范围 | task-3：非空 + workspace 相对；`docs/experiments/n1-experiment-protocol.md` 与 G03：证据路径存在、空/无关算失败 | 明确 B0-1 是否校验存在性/空文件；是否影响 G03 口径 | 只按 task-3 判格式；存在性差异记 NOTE，不得据此 block，也不得默默放过 |
| O-5 | B0-1 切片 vs `todo/plan.md` 的 B0-1 描述 | plan.md：跨 session「创建/认领/**租约/心跳/重开**/证据」；task-3 未含 lease/heartbeat/reopen；另 CLI 无 `--class`，而 `src/tasks/README.md` 要求 class 五类之一、任务模型含 domain 等 | 确认 task-3 = B0-1 切片；lease/stall 另立任务；class 的默认值/新增 flag 是否允许；B0 门槛是否暂记 partial | #7 按「切片 + 显式 defer」评审；Lead 不得宣称 B0-1/#7 已全达成 |
| O-6 | 状态文件策略与冒烟污染 | `.chorus/tasks/board.jsonl` 未 gitignore；根事件日志 tracked；准备期已出现根事件非 0、`.chorus/tasks/` 未跟踪；append-only 纪律 | 决定 board 是否入库/忽略；评审期是否要求隔离 cwd 复跑；已写入的真实事件如何处置（不得删除，需 `correction` 事件） | C14 记 unclear/REQUEST；不得把被污染的日志当干净证据 |

## 7. 交付自查（对照 task-4 要求）

| task-4 要求 | 本文件位置 |
|---|---|
| 验收检查单映射能力 #1/#3/#7 | §2.1–§2.4（A/B 类逐条 + C 类门禁） |
| ≥6 个对抗/边界用例（重复 claim、无 evidence、路径越界、重启、revision/并发、write-scope） | §3 的 C1–C6，另加 C7–C14 |
| 每用例预期结果与判定证据（命令/文件/事件） | §3 每例「预期」「判定证据」 |
| 机器可判 vs 必须人审分界 | §4 |
| 后续独立评审步骤（跑什么/看什么/何时 block） | §5（R0–R5 + 5.4） |
| 不写实现、不改他域、不 commit | 本文件只新增于 `.chorus/reviews/`；未改 `src/`/`tests/`/`AGENTS.md`/`docs/design` |
