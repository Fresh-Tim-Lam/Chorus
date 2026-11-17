---
reviewer: "dev-reviewer"
task: "task-3"
review_task: "task-8"
revision_of: ".chorus/reviews/B0-1-review.md"
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
reasons:
  - "F1 修复已验证跨进程互斥：8 个 OS 进程并行 claim 仅 1 成功、1 条 claimed 事件、seq 唯一、owner 不被覆盖；6 个进程并行 create 得到唯一 id/seq 且无任务丢失；确定性的 stale 双实例场景与旧探针复跑均不再 lost-update。"
  - "锁语义已实测：外来新鲜锁导致有界超时（~2.1s）且不误删他人锁；stale 锁（旧 mtime）可被下一个写者抢占恢复；业务拒绝与锁内异常两条路径均能释放锁；读操作不取锁且在锁被占用时仍可用（读到快照）。"
  - "F2/F3/F4 已修：重复 complete 报 already-completed / not-in-progress；非法 --write-scope 归 exit 2 并在 CLI README 声明退出码；src/tasks README 已同步持久模型与 B0-1 边界。门禁 19/19 通过；无越界、无新依赖、无 commit。"
  - "无必须修项。仅余可后续风险：崩溃残留锁的恢复时延（默认锁超时 2s < stale 判定 10s）、超长操作（>10s）可能被 stale 抢占、读者不取锁的极限一致性、board.lock 未 gitignore、AGENTS L1 基线需 13→19、task-store 已到 300 行上限。"
evidence_refs:
  - ".chorus/reviews/B0-1-review-r2.md"
  - "artifacts/b0-1-review-r2/20261117-213314/gate-typecheck.log"
  - "artifacts/b0-1-review-r2/20261117-213314/gate-build.log"
  - "artifacts/b0-1-review-r2/20261117-213314/gate-test.log"
  - "artifacts/b0-1-review-r2/20261117-213314/gate-check.log"
  - "artifacts/b0-1-review-r2/20261117-213314/probe-concurrency-r2.mjs"
  - "artifacts/b0-1-review-r2/20261117-213314/probe-concurrency-r2.log"
  - "artifacts/b0-1-review-r2/20261117-213314/probe-lock-semantics.mjs"
  - "artifacts/b0-1-review-r2/20261117-213314/probe-lock-semantics.log"
  - "artifacts/b0-1-review-r2/20261117-213314/probe-legacy-rerun.log"
  - "artifacts/b0-1-review-r2/20261117-213314/transcript-f2f3-regression.log"
  - "artifacts/b0-1-review-r2/20261117-213314/transcript-scope-r2.log"
  - "artifacts/b0-1-review-r2/20261117-213314/files.txt"
---

# B0-1 复审（R2）：F1 修复与门禁验证

> 复审对象：task-3（B0-1 持久任务板 + `chorus task` CLI）的 task-7 修复。
> 复审任务：task-8。评审员：dev-reviewer（只写 `.chorus/reviews/` 与 `artifacts/`）。
> 方法：按 `.chorus/reviews/B0-1-review.md` 的 F1–F4 逐项验证；作者自评只作对照，不作证据；所有结论来自本评审亲跑的命令与磁盘产物。
> 结论：**approve**。F1 跨进程 lost-update 已修复并实测；F2/F3/F4 已修；门禁、范围、回归均通过。无必须修项，剩余为可后续风险（见 §5）。

## 0. 输入冻结（R2）

| 项 | 值 |
|---|---|
| HEAD | `665013e13ae4659014247eb5712ae920aff7d817`（复审前后未变、无 commit） |
| 实现文件 sha256 | task-store `57148D2109773A1B7E6213E311BD6C6AF5A98AC106F4C1682799ED05A878D364`（300 行）；board-lock `F7127A5218CB9C74FE239FBC9038E28239B6986513B7CD97E142A97734B7E3B3`（116 行）；workspace-path `FB631363653EBB83699CA9D9744ADB691977CFDEE3432D58ADE439FE1C032242`（50 行）；task-command `D3B4FD702A95D847D2154B68AE5FE140A51E9933163EC4D8EBF107F48F4DF038`（218 行）；main `A587EEFD0F09B9927A7B1CEB356603F4D37F25E58061E8714CEBB67AD277AA16`（76 行，HEAD 68，**+8 属 O-2 已有例外**，本次未再增长）；task-store.test `A0F9C178CF7DE8F9AB1EF04EB2A171641067CB5C16F73F5233448397CA6200A0`（274 行） |
| 评审期间实现变化 | 无：复审开始/结束时上述 sha 一致；未出现中途改代码 |
| 仓库真实状态 | `.chorus/metrics/events.jsonl` 仍 6 行、sha `A52C784D…`；`.chorus/tasks/board.jsonl` 仍 6 条、sha `A981DA09…`（未被本次修复或测试改写）；仓库内无 `board.lock` 残留 |
| 与首轮关系 | 首轮 request-changes 的 F1 为唯一必须处理项；本轮逐项复核 F1–F4，并重跑旧探针与既有反例 |

## 1. 门禁（亲跑）

| 门禁 | 命令 | 实际输出 | 结论 |
|---|---|---|---|
| 验收 L0 | `pnpm typecheck` | exit 0；日志中 `error TS` 计数 0 | pass |
| 验收 L4 | `pnpm build` | exit 0；`error TS` 计数 0 | pass |
| 验收 L1 | `pnpm test` | `Test Files 4 passed (4)` / `Tests 19 passed (19)`：runtime-config 3、task-board 2、n1-runner 1、**task-store 13** | pass |
| 合并自检 | `pnpm check` | `version OK: 0.0.0` / `layout OK: 根白名单、目录 README、docs 索引、关键文件均通过` | pass |

> 基线问题（非实现者职责）：`AGENTS.md` §4 仍写「验收 L1 基线 4 files / 13 tests」。本轮实测 4 files / **19 tests**（task-store 从 7 增至 13），需 Lead 更新基线数字（见 §5 R5）。

## 2. F1 修复验证：跨进程互斥

### 2.1 实现审查（lock 设计）

- `board-lock.ts`：`openSync(lockPath,'wx')` 原子创建 `.chorus/tasks/board.lock`；EEXIST 每 10ms 重试；默认超时 2000ms，超时报错含锁路径与「崩溃残留超过 10000ms 自动清理」提示；锁内容 `{pid, ts, token}`；释放前比对 token，不误删他人在接管后的锁；mtime 超过 staleMs（10s）的残留锁用 rename 抢占（rename 原子，多等待者只有一个成功）。
- `task-store.ts`：`create/claim/complete` 全部经 `withLock`；**取得锁后先 `reload()` 丢弃内存快照、重放 board，再做校验与写入**，因此 stale 实例不会用旧状态覆盖新状态、不会重复分配 id/seq；`finally` 释放锁；`get/list` 不取锁。
- 结论：设计上满足「单机多进程单写者 + 锁内重读」，与首轮 F1 要求的两种处置方向中的「修复」一致。

### 2.2 亲跑探针（8/6 个真实 OS 进程并行，非仅单进程两实例）

| 场景 | 结果 | 判定 |
|---|---|---|
| 8 进程并行 claim 同一 ready 任务 | 退出码 `[0,1,1,1,1,1,1,1]`；成功 1、拒绝 7；`task.claimed` 事件 1 条；claimed board 记录 1 条；seq `[1,2]` 唯一；finalOwner `racer-0`；无 lock 残留 | pass |
| 6 进程并行 create（空板） | 全部 exit 0；id `T-0001..T-0006` 唯一；任务 6 个、created 事件 6 条、board created 记录 6 条；seq `1..6` 唯一；无 lock 残留 | pass |
| stale 双实例 claim（首轮反例原样复跑） | A ok；B `already-owned`；finalOwner `agent-a`；claimed 事件 1 条；seq `[1,2]` 唯一 | pass（首轮 F1 场景已消除） |
| stale 双实例 create（首轮反例原样复跑） | 分别得 `T-0002`/`T-0003`；回放后 3 个任务（base/from-left/from-right）齐全；created 事件 3 条 | pass（无任务丢失/覆盖） |
| 旧探针 `probe-stale-writer.mjs` 原样重跑 | claimB `ok:false`、claimedEvents 1；stale-create 得 T-0002/T-0003、3 条 created 事件 | pass（与首轮失败输出对照，证明修复有效） |
| stale 锁抢占竞争（旧 mtime 锁 + 3 进程并行 create） | 3 个均 exit 0；id `T-0001..T-0003` 唯一；锁被清理 | pass |

### 2.3 锁获取 / 释放 / 超时 / 异常路径

| 场景 | 结果 | 判定 |
|---|---|---|
| 外来新鲜锁被持有时 create | exit 1；耗时 **~2102ms**（有界，默认 2000ms 超时）；stderr 含锁路径与崩溃残留提示；**未误删他人锁** | pass |
| 锁被持有时 list（读操作） | exit 0，返回 `[]`（读快照，不取锁） | pass（符合设计） |
| 手动释放外来锁后 create | exit 0 | pass |
| stale 锁（mtime 60s 前）被下一写者接管 | exit 0；锁被清理 | pass |
| 业务拒绝（claim 未知任务）后 | exit 1；锁不残留 | pass（finally 释放） |
| 锁内异常（实例已加载后 board 被破坏，create 触发 reload 抛错） | 抛 `task board corrupt: … line 2 is not JSON`；锁不残留；后续 list 仍 fail-closed 报 corrupt | pass |
| store 级可配置超时（外来锁 + lockTimeoutMs=150） | 约 159ms 抛 `task board locked`；外来锁未被删除 | pass |

## 3. F2 / F3 / F4 验证

| 项 | 期望 | 实测 | 结论 |
|---|---|---|---|
| F2 重复 complete（同一 owner） | `already-completed`/exit 1 | stderr `completion rejected: already-completed`，exit 1 | pass |
| F2 重复 complete（其他 agent） | `not-in-progress:completed`/exit 1 | `completion rejected: not-in-progress:completed`，exit 1 | pass |
| F2 未 claim 就 complete | `not-in-progress:ready`/exit 1 | `completion rejected: not-in-progress:ready`，exit 1 | pass |
| F3 非法 `--write-scope`（`../escape`、`C:\abs`） | exit 2（用法/参数错误） | 均 exit 2，输出 `--write-scope must be a workspace-relative path` + usage | pass |
| F3 未知 flag / 缺 `--title` | exit 2 | exit 2 | pass |
| F3 非法 evidence 路径 | 业务拒绝（exit 1） | `invalid-evidence-path:/etc/passwd`，exit 1（与 CLI README「1 业务拒绝（完成被拒）」一致） | pass |
| F4 任务模型 README | 与 `StoredTask` 对齐、注明 B0-1 子集 | `src/tasks/README.md` 已列持久模型字段（id/title/acceptance/writeScopes/evidence/status/revision/attempts/ownerId/时间戳），注明 B0-1 未含 class/domain、board-lock/workspace-path、租约/心跳归后续 | pass |

## 4. 回归 / 范围 / 棘轮 / 仓库状态

- **既有反例回归**：重复 claim 拒绝、无 evidence 拒绝、合法相对 evidence 完成、空板 `list --json`、跨进程持久化均仍符合预期（`transcript-f2f3-regression.log`）。
- **既有测试**：task-board 2、n1-runner 1 通过；`src/tasks/task-board.ts` 无 diff（N1 语义未动）。
- **范围**：实现者改动仅 `src/tasks/`（含 README）、`src/cli/`（含 README）、`tests/unit/`；`src/benchmarks`/`src/report`/`src/metrics`/`src/runtime` 改动 0；`package.json`/lock diff 0；HEAD 未变（无 commit）。`AGENTS.md`/`docs/design` 的未提交改动为 Lead 既有文档更新（首轮前已存在），非本次实现者。
- **棘轮/文件粒度**：新文件 board-lock 116、workspace-path 50、task-command 218、测试 274，均 ≤300/400；`task-store.ts` **300 行（恰为新文件上限，无余量）**；`main.ts` 继续 +8（O-2 例外，未再增长）。无 `.skip`/`.only`。
- **仓库状态**：真实 events/board 在复审前后 sha 不变；无 `board.lock` 残留；测试与探针均在 `artifacts/` 隔离目录运行，未污染仓库状态。

## 5. 必须修 vs 可后续

### 必须修

无。F1–F4 均已按首轮要求修复并通过独立验证。

### 可后续（不阻塞 B0-1 提交；建议登记）

- **R1 崩溃残留锁的恢复时延**：默认锁超时 2s、stale 判定 10s，进程崩溃后 10s 内的首个写者会收到有界、可见的「task board locked」错误（重试可恢复），不是死锁；是否调整 `staleMs`/超时配合由后续决定。
- **R2 超长操作被 stale 抢占的风险**：若某次写操作（大 board/慢盘）持续 >10s，等待者会按 stale 抢占，可能出现双写。B0-1 数据量下不发生；建议 B0-1b/B0-3 用 pid 存活检查或延长 staleMs。
- **R3 读者不取锁**：`list/show` 读快照，若恰好读到写者 append 的半行会报 board corrupt 而非等待；概率低、失败可见。可在后续做读侧重试。
- **R4 `board.lock` 未 gitignore**：O-6 计划提交 `.chorus/tasks/` 数据；崩溃残留的 `board.lock` 会被视为未跟踪文件，建议加 `.chorus/tasks/*.lock` 忽略或提交时排除（Lead/owner 决定）。
- **R5 AGENTS L1 基线更新**：§4 仍为 13 tests，实测 19 tests；Lead 需更新基线数字（不是实现者职责）。
- **R6 task-store 300 行已到上限**：下一次功能变更前应拆分/重构（例如 store 的日志回放/校验抽离），否则会破坏 L12 新文件上限。
- 首轮遗留、仍属后续：evidence 存在性未校验（O-4）；board 与 events 两文件非原子（F7）；`task-board`/`task-store` 双状态机收敛（F6/B3）；lease/心跳/reopen（O-5）。

## 6. 残余风险与不覆盖

1. 锁只覆盖**单机多进程**；跨机器/网络文件系统一致性不在 B0-1（已在 README 声明）。
2. 未做 crash-recovery：仍可能崩溃残留锁（R1）或 board/events 非原子（F7），本轮只验证 fail-closed 与锁释放。
3. 未验证真实 DSH worker 并发写；CLI/库级并发已覆盖。
4. 未核验作者自评与作者探针；本 verdict 只基于上述命令与文件/事件证据。
5. 本 verdict 不替代 Lead 的验收 L0–L6 与 R1 门禁亲跑；M4 未启用。

## 7. 复现方式（最小）

```powershell
$repo = (Get-Location).Path
$run  = Join-Path $repo 'artifacts/b0-1-review-r2/manual'; New-Item -ItemType Directory -Force -Path $run | Out-Null
$cli  = Join-Path $repo 'dist/cli/main.js'
pnpm typecheck; pnpm build; pnpm test; pnpm check
node (Join-Path $repo 'artifacts/b0-1-review-r2/20261117-213314/probe-concurrency-r2.mjs') (Join-Path $run 'concurrency') $cli
node (Join-Path $repo 'artifacts/b0-1-review-r2/20261117-213314/probe-lock-semantics.mjs') (Join-Path $run 'locks') $cli
node (Join-Path $repo 'artifacts/b0-1-review/20261117-212327/probe-stale-writer.mjs') (Join-Path $run 'legacy')
```

## 8. 独立性声明

- 复审前重新冻结输入（sha/HEAD/状态文件），复审期间实现文件与仓库状态未变。
- 未与作者私下对齐；未把作者自评/作者探针当证据；锁的获取/超时/释放/异常路径与跨进程并发均为本评审独立构造。
- 只写 `.chorus/reviews/` 与 `artifacts/`；未修改实现/测试/契约。
- verdict 一次写定；approve 仅代表评审通过，B0-1 的最终提交与验收 L0–L6 仍由 Lead 执行。
