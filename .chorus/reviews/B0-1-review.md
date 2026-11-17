---
reviewer: "dev-reviewer"
task: "task-3"
review_task: "task-6"
verdict: request-changes
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
reasons:
  - "task-3 明示验收项全部亲测通过：持久化/CLI/校验/事件/重启恢复/单测/门禁均符合卡片；见 §2、§3。"
  - "隐藏风险 F1：TaskStore 为 last-write-wins、无跨进程串行化。确定性 stale 实例探针显示并发 claim 双成功（2 条 task.claimed、owner 被覆盖、seq 重复）、并发 create 同 id 覆盖导致任务丢失（数据类风险）。CLI 级 3 轮并行未复现（进程启动被串行化），但设计窗口存在。须修复，或由 Lead 明确记录 defer 到 B0-1b，补回归测试与单写者文档；否则本项按评审计划 C5 升级为 block。"
  - "其余为可后续项：重复 complete 拒绝原因误报 not-owner、语义参数错误退出码 1/2 不一致、evidence 存在性未校验（O-4）、任务模型 README 漂移、task-board/task-store 双状态机无决策索引、事件与 board 两文件非原子。"
evidence_refs:
  - ".chorus/reviews/B0-1-review.md"
  - "artifacts/b0-1-review/20261117-212327/gate-typecheck.log"
  - "artifacts/b0-1-review/20261117-212327/gate-build.log"
  - "artifacts/b0-1-review/20261117-212327/gate-test.log"
  - "artifacts/b0-1-review/20261117-212327/gate-check.log"
  - "artifacts/b0-1-review/20261117-212327/probe-stale-writer.mjs"
  - "artifacts/b0-1-review/20261117-212327/probe-stale-writer.log"
  - "artifacts/b0-1-review/20261117-212327/transcript-sequential.log"
  - "artifacts/b0-1-review/20261117-212327/transcript-ws34.log"
  - "artifacts/b0-1-review/20261117-212327/transcript-corrupt-readonly.log"
  - "artifacts/b0-1-review/20261117-212327/transcript-race.log"
  - "artifacts/b0-1-review/20261117-212327/transcript-final-probes.log"
  - "artifacts/b0-1-review/20261117-212327/files.txt"
---

# B0-1 独立评审：任务板实现（verdict）

> 评审对象：`task-3`（B0-1 最小持久任务板 + `chorus task` CLI）。
> 评审任务：`task-6`。评审员：dev-reviewer（写域内只写 `.chorus/reviews/` 与 `artifacts/`）。
> 方法：按 `.chorus/reviews/B0-1-review-plan.md` 预注册执行；**先冻结输入、自己跑门禁、自己构造反例**；不采信作者自评结论。
> 结论：**request-changes**。明示验收项全部通过；唯一必须处理项是跨进程 lost-update（last-write-wins，无并发控制），需修复或由 Lead 明确记录 defer，补回归测试与单写者文档。

## 0. 输入冻结（R0）

| 项 | 值 |
|---|---|
| HEAD | `665013e13ae4659014247eb5712ae920aff7d817`（评审结束前无新 commit） |
| 实现文件 | `src/tasks/task-store.ts` 298 行 / `src/cli/task-command.ts` 208 行 / `src/cli/main.ts` 76 行（HEAD 68，+8 属 O-2 授权例外）/ `tests/unit/task-store.test.ts` 183 行 |
| 文件 sha256 | task-store `0D07764E67FB6D302EF3805F63D3365F8270E117778534E2BC261C0DE0193614`；task-command `DDD2390F13F638040D23D9EB4AD77714D24813444FC255BD7A18B25BEB0429D5`；main `A587EEFD0F09B9927A7B1CEB356603F4D37F25E58061E8714CEBB67AD277AA16`；task-store.test `E42C03D87727F4DEA8E2DB86E526549C6EDBCB4541E110A1F7BCBE9B8403D105` |
| 状态文件 | `.chorus/tasks/board.jsonl` 6 行 sha `A981DA09…`；`.chorus/metrics/events.jsonl` 6 行 sha `A52C784D…`（评审期间未变化） |
| 评审期间实现文件 sha | 与 R0 一致（未发生中途改代码）；`src/benchmarks`/`src/report`/`src/metrics`/`src/runtime` 无实现者改动；`src/tasks/task-board.ts` 未改 |
| 并发改动 | `.chorus/README.md`、`.chorus/metrics/README.md` 由 Lead 按 O-1 后补（不属于实现者）；内容已核对：`task.*` kind、epoch ms、`agent`/`owner` 迁移期并存 |

## 1. 门禁结果（亲跑，原始日志在 `artifacts/b0-1-review/20261117-212327/`）

| 门禁 | 命令 | 实际输出 | 结论 |
|---|---|---|---|
| 验收 L0 | `pnpm typecheck` | exit 0（无 tsc 报错；pnpm 在 PowerShell 下的包装 stderr 噪声不算失败） | pass |
| 验收 L4 | `pnpm build` | exit 0 | pass |
| 验收 L1 | `pnpm test` | `Test Files 4 passed (4)` / `Tests 13 passed (13)`：runtime-config 3、task-board 2、task-store 7、n1-runner 1 | pass |
| 合并自检 | `pnpm check` | `version OK: 0.0.0` / `layout OK: 根白名单、目录 README、docs 索引、关键文件均通过` | pass |

对照 `AGENTS.md` §4 的验收 L1 基线（2026-11-17：4 files / 13 tests）：一致。既有 6 用例未被删除/跳过（无 `.skip`/`.only`）。

## 2. 检查单结果（task-3 明示项）

| 项 | 结果 | 证据摘要 |
|---|---|---|
| A1 持久化路径/目录创建 | pass | 空 workspace 首次 create 自动建 `.chorus/tasks/board.jsonl` 与 `.chorus/metrics/events.jsonl`；文件逐行可 JSON 解析 |
| A2 CLI 命令面 | pass | create/list/claim/complete/show 全可用；缺参/未知 flag/无子命令 exit 2 |
| A3 全链路 | pass | create→claim→complete 0/0/0；list 可见 completed 与 evidence |
| A4 事件落盘 | pass | 每次成功状态变化恰好 1 条对应事件；失败 complete 发 `task.completion_rejected` 不发 `task.completed`；ts 为真实 epoch ms（O-1） |
| A5 complete 校验 | pass | 缺 evidence/空白 evidence/非 owner/重复完成全部 exit 1，状态不变，拒绝事件落盘 |
| A6 claim 校验 | pass | 重复 claim exit 1、owner 保持 rv-a、仅 1 条 `task.claimed`；未知任务拒绝 |
| A7 evidence 路径 | pass | `../escape.md`、`a/../../escape.md`、`..\escape.md`、`C:\Windows\win.ini`、`\\server\share\x`、`/etc/passwd`、`C:foo` 全部 exit 1 且状态不变；`ev/ok.md` 成功并归一化 |
| A8 单测 | pass | 7 用例覆盖持久化重启/重复 claim/无 evidence/路径/写域/非 owner/id 分配；真实临时目录 + 真实文件，无 mock；afterEach 清理 |
| A9 依赖/提交/禁止面 | pass | `package.json`/lock 无 diff；无 commit；无 `src/benchmarks`/`src/report`/`src/metrics`/`src/runtime` 改动 |
| A10 自报对照 | n/a（未采信） | 不依赖作者输出；本评审独立复跑结果与 AGENTS 基线一致，未发现声称—实测不一致 |
| A11 修改范围 | pass | 实现者改动仅 `src/tasks`、`src/cli`、`tests/unit`、`.chorus/tasks`、`.chorus/metrics/events.jsonl`（README 更新属说明性同步） |
| A12 文件粒度/棘轮 | pass（1 finding） | 新文件 298/208/183 行，均在 300/300/400 限内；`main.ts` +8 行属 Lead O-2 明确授权例外（finding 记录，不 block） |
| A13 报告诚实 | pass | 代码头与 `.chorus/tasks/README.md` 明示 last-write-wins、seq 不做并发控制；未发现「未实现写成已实现」 |

能力门槛（Lead 预裁决）：#3 的 claim 前写域阻塞、#7 的 lease/heartbeat/reopen 归 B0-1b/B0-3（O-3/O-5），本切片不评分；#1 持久化 + CLI 切片通过。

## 3. 反例矩阵（预注册 C1–C14）

| 用例 | 预期 | 实际 | 结论 |
|---|---|---|---|
| C1 重复 claim（顺序） | 第 2 次非零；owner 不变；1 条 claimed | exit 1 `already-owned`；owner `rv-a`；claimed=1 | pass |
| C2 无/空 evidence、非 owner、重复完成 | 全部非零；状态不变；rejected 落盘 | 4 类均 exit 1；状态 in_progress/completed 保持；事件计数正确 | pass |
| C3 路径越界（7 变体） | 全部拒绝 | 全部 exit 1 `invalid-evidence-path`；合法相对路径成功 | pass |
| C4 跨进程持久化 | 新进程 list/show/complete 状态保全 | 每命令新 node 进程：create/claim/list/show/complete 全部成功；事件 3 条、board 3 条；字段与 evidence 保持 | pass |
| C5 revision 冲突/并发 claim | 最多 1 成功；无双 claimed；无覆盖 | **库级确定性 stale 实例：两 claim 都 ok、2 条 claimed、owner 覆盖为最后写者、seq 重复 → F1**；CLI 级 3 轮×8 并行只有 1 成功/7 `already-owned`（进程启动被串行化，未复现） | **finding（must-fix/需 defer）** |
| C6 write-scope 字段/非法 scope | 字段持久可见；非法 scope 拒绝且不建任务 | `['src/tasks/','tests/unit']` 归一化为 `src/tasks,tests/unit` 并持久；`../escape`、`C:\abs`、`/abs`、空白全部 exit 1 且任务数不变 | pass |
| C7 失败可见性/退出码 | 失败非零；stderr 有因；状态不变 | business 1、usage 2；stderr 明确；`list --json` 可解析（空板 `[]`） | pass（退出码 1/2 分类见 F3） |
| C8 事件-状态一致性 | kind 白名单、计数与状态一致、读操作不追加 | 事件 kind 仅卡片 4 种；状态与事件一致；list/show 前后 events/board 行数不变 | pass |
| C9 损坏/半写 board | fail closed，不静默空板 | 截断末行后 list/create 均 exit 1：`task board corrupt: … line 3 is not JSON`；无写入 | pass |
| C10 并发 create/id 唯一性 | 唯一、不覆盖 | CLI 级 3 轮×6 并行 create：6 唯一 id/6 created 事件/seq 1..6（未复现）；**库级 stale 实例：两 create 同 id，回放丢一任务 → F1（数据丢失类）** | **finding（F1）** |
| C11 workspace root 一致性 | board 与 evidence 同 root；不污染仓库 | 在 `artifacts/…/ws-*` 下运行，状态全部落 ws；仓库 `.chorus/metrics/events.jsonl` sha 前后不变 | pass |
| C12 范围/依赖/提交 | 无越界/依赖/commit | 非实现者 src 目录改动 0；package/lock diff 0；HEAD 未变；行数达标 | pass |
| C13 既有回归 | 既有测试不退化 | 13/13 通过，n1-runner 通过；task-board.ts 未改 | pass |
| C14 冒烟记录 | 6 条 append、无 rewrite/缺行 | 仓库 events 6 行（created, claimed, 3×completion_rejected, completed）、board 6 条 seq 1..6、状态一致；只读 list 后 sha 不变 | pass |

补充反例：直接 `complete` 未 claim 的任务 exit 1；已完成任务再 claim exit 1；空板 `list --json` 输出 `[]`；usage 错误 exit 2。

## 4. 必须修 vs 可后续

### 必须处理（本 verdict 的 request-changes 来源）

- **F1（正确性/数据类）跨进程 lost-update 无并发控制。** 证据：`probe-stale-writer.mjs` 确定性探针（两个 `TaskStore` 实例从同一 board 加载后各自写入）：
  - stale claim：两实例 claim 都返回 ok；事件出现 2 条 `task.claimed`；最终 owner 为最后写者 `agent-b`；board seq 为 `1,2,2`（重复 seq）。
  - stale create：两实例都分配 `T-0002`；回放后只剩 1 个 `T-0002`（`from-s1` 被覆盖丢失）；3 条 created 事件对应 2 个任务。
  - 影响：并发 claim 可让两个 agent 同时认为持有任务（G31 一致性违规）；并发 create 可静默丢任务（数据丢失类）。CLI 级 3 轮并行未复现（本机进程启动被串行化），但代码窗口真实存在（构造时 load，append 前不重读/无锁）。
  - 处置（二选一，需 Lead 明确）：
    1. 修复：写入前重读 board + 校验 revision/owner（乐观 CAS），或加 advisory lock；并补 cross-instance 回归测试；
    2. 记录 defer 到 B0-1b/B0-3：在 `todo/decisions.md` 或任务板留决策，`src/tasks/README.md` 明示「B0-1 单写者/无跨进程并发安全」，并补一个回归测试把 last-write-wins 行为固定为已知限制。
  - 注：若不接受 defer，本项按评审计划 C5 预注册升级为 **block**。

### 可后续（不阻塞本切片，但需登记）

- **F2** 重复 complete 的拒绝原因误报：owner 对自己已完成任务再次 complete 返回 `not-owner`（实际应为 `not-in-progress`/`already-completed`），错误信息不准确（L6 可见性打折）。证据：`transcript-sequential.log` 最后一组。
- **F3** 退出码分类不一致：语义非法参数（如非法 `--write-scope`）走 store 异常 → exit 1，而语法错误/未知 flag → exit 2；建议统一为 usage=2、业务失败=1 并在 README 声明。
- **F4** 任务模型 README 漂移：`src/tasks/README.md` 仍写 subject/description/class/domain，而 `StoredTask` 是 title/acceptance，无 class/domain（task-3 未要求 class，但索引锚点应与实现一致）。建议 owner 同步 README 或注明 B0-1 子集。
- **F5** evidence 存在性未校验（O-4 未裁决）：complete 接受 `this/file/does/not/exist.md`（格式合法即通过）；task-3 只要求 workspace 相对路径，符合切片；但 G03 定义与 N1 协议要求路径存在，需 Lead 决定在 B0-1 还是 B0-3 补存在性/空文件校验。
- **F6** 双状态机：`task-board.ts`（N1 内存态+虚拟时钟）与 `task-store.ts`（持久+真实时间）并存，README 已说明分工，但无决策索引条目；建议 Lead 记一条决策与收敛方向（B3）。
- **F7** 事件与 board 两文件非原子：先 append board 再 append events；两步之间崩溃会出现「状态已变但事件缺失」，后续 G30/G31 重算会缺样本。建议后续做启动对账/恢复协议。
- **F8** 并发下 seq 重复（stale 探针中 `1,2,2`）：README 声明 seq 仅审计；若后续审计依赖单调 seq，需要修复（并入 F1）。
- **F9** `main.ts` +8 行（L12 棘轮例外，O-2 已授权）：已记 finding；Lead follow-up 重构。

## 5. 残余风险与不覆盖项

1. 并发安全当前不成立（F1）；B1 多 agent 并行前必须处理或明确 defer。
2. 未测真实 DSH worker 并发写（本切片无 worker）；CLI 级并行在本机受进程启动串行化影响，不能据此证明安全。
3. 证据存在性/内容相关性未校验（F5）；G03 口径需 Lead 决定。
4. 未做 crash-recovery（board/events 非原子，F7）；只在损坏文件上验证 fail-closed，不验证「恢复到一致快照」。
5. 租约/心跳/reopen/stall 属 B0-1b/B0-3（O-5），本 verdict 不覆盖。
6. 未核验实现者自评；本 verdict 只基于上述可复现命令与文件/事件证据（日志在 `artifacts/b0-1-review/20261117-212327/`）。

## 6. 复现方式（最小）

```powershell
# 门禁
pnpm typecheck; pnpm build; pnpm test; pnpm check
# 反例主流程（隔离 cwd，避免污染仓库真实状态）
$repo = (Get-Location).Path; $cli = Join-Path $repo 'dist/cli/main.js'
$ws = Join-Path $repo 'artifacts/b0-1-review/manual-ws'; New-Item -ItemType Directory -Force -Path $ws | Out-Null
Set-Location $ws
node $cli task create --title 'demo' --write-scope 'src/tasks'
node $cli task claim T-0001 --agent a
node $cli task claim T-0001 --agent b            # expect exit 1
node $cli task complete T-0001 --agent a --evidence '../escape.md'   # expect exit 1
New-Item -ItemType Directory -Force -Path 'ev' | Out-Null; Set-Content 'ev/ok.md' 'x'
node $cli task complete T-0001 --agent a --evidence 'ev/ok.md'       # expect exit 0
node $cli task list --json
# 并发 lost-update（库级确定性）
node (Join-Path $repo 'artifacts/b0-1-review/20261117-212327/probe-stale-writer.mjs') (Join-Path $repo 'artifacts/b0-1-review/probe-root-manual')
```

## 7. 独立性声明

- verdict 在完成 R0–R4 后一次写定；未与作者私下对齐；未参考作者自评作为证据。
- 未修改实现/测试/契约；评审写入仅 `.chorus/reviews/` 与 `artifacts/`；仓库真实 `.chorus` 状态在评审前后 sha 一致。
- M4 未启用；本 verdict 仅作 Lead 初验输入，不替代验收 L0–L6 与 Lead 亲跑门禁。
