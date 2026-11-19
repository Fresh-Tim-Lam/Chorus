---
reviewer: "dev-reviewer"
task: "task-101"
review_object: "B0–B5 src layout/guard refactor (commits 46428e7..ecb79e0)"
head_at_review: "ecb79e0838698fa67ec32be184bf06b8298cb9a1"
verdict: request-changes
checklist:
  acceptance: fail
  evidence: pass
  scope: pass
  gate: partial
  regression: pass
reasons:
  - "结构/环/纯移动/入口/L5 大体通过：B2–B5 移动为 rename/import-only，旧代码 import 残留 0，daemon→desktop 与 runtime→daemon 清零，只有 benchmarks↔report 已知环；Electron smoke 13/13 与截图存在。"
  - "守卫存在实质缺口：layout-debt.batch 仍是 B0，5 条已过 expiresBatch（B1/B2/B4/B5）的债务仍在 WARN，guard 的到期 FAIL 分支在生产数据上从不触发；所谓 16 WARN 不是 16 条真实剩余债务（其中 4 个 G7 是同一 benchmarks↔report 环的重复表示）。"
  - "B5 commit 的 git diff --check 失败：src/desktop/daemon/daemon-session.ts 有 trailing whitespace（虽可能是移动时带入的旧行，但提交门禁不干净）。"
  - "未发现新的结构性行为 bug；门禁 typecheck/build/test/check/selftest 全绿（50 files/399 tests），修完债务基线与 whitespace 后可复审 approve。"
---

# B0–B5 src 结构守卫重构独立评审

> 评审对象：HEAD `ecb79e0` 及 B0–B5 提交 `46428e7..ecb79e0`。只写 `.chorus/reviews/` + `artifacts/`，未改代码、未 commit。
> 方法：独立 probe 复核 guard 的债务/到期/G3/G7、模块图；提交 diff、入口/dist、旧 import、Electron smoke 日志与截图；亲跑门禁。
> 结论：**request-changes**。结构拆分与环清理基本成立，但 guard 的债务到期数据没有生效，不能把 16 WARN 当作真实剩余债务。

## 0. 门禁与范围

| 项 | 结果 |
|---|---|
| `pnpm typecheck` | 0 |
| `pnpm build` | 0 |
| `pnpm test` | **50 files / 399 tests 全过** |
| `pnpm check` | version/layout/granularity 通过；src-layout 16 WARN |
| `node scripts/check-src-layout.mjs --selftest` | 0；detected G1,G2,G3,G4,G6,G7,G8 |
| `git diff-tree --check` B0–B4 | 通过 |
| `git diff-tree --check` B5 | **失败**（trailing whitespace，见 §5） |
| `git diff --check` 当前工作树 | 失败，但来自并行改动的 `team/memory/visual-designer.archive.md`（非本次 refactor） |

当前工作树还有 team/design 等其他 agent 的未提交改动；本次评审只针对已提交的 B0–B5，未修改 src/tests、未 commit。

## 1. 守卫真实性

### 1.1 通过项

- `--selftest` 实际检测 G1/G2/G3/G4/G6/G7/G8；不是空转。
- 独立 fixture 验证 G3：
  - 模块根直接源码 3 > 2 ⇒ error；
  - 嵌套目录 11 > 硬上限 10 ⇒ error；
  - 嵌套目录 7/10 > 软上限 6 ⇒ warn。
  说明 G3 软 6 / 硬 10 / 模块根 ≤2 的实现生效。
- G4 行数棘轮、G6 unregistered shim（`legacy-shims.json` 为空）、G8 README 索引在 selftest 中均有负例；G5 入口由独立检查覆盖（入口存在、package main/bin 指向正确）。
- G7 独立模块图只检出 `benchmarks ↔ report`；`daemon↔desktop` 与 `runtime↔daemon` 边均为 false；contracts 无出边；daemon→runtime 存在单向边。
- 重新运行 `check-src-layout` 显示 16 WARN，不是 0 空转；但“16 真实”见 1.2。

### 1.2 未通过：债务到期没有生效（must-fix）

`scripts/layout-debt.json` 的 `batch` 仍是 **B0**。`normalizeDebt` 用 `debt.batch` 作为当前批次，因此所有 `expiresBatch` 为 B1/B2/B4/B5/P1 的条目都**不可能触发到期 FAIL**；只有人为把内存中的 debt 改成 `batch:'B5'` 时，probe 才报出 5 条到期：

- `G2:src/README.md`（expires B1）
- `G3:src/desktop/renderer`（expires B5）
- `G3:src/desktop/renderer/ui`（expires B5）
- `G6:src/daemon/http/read-routes.ts`（expires B4）
- `G6:src/document/types.ts`（expires B2）

B5 任务明确把 renderer 留到 P1，但 renderer 的两条债务仍登记为 B5；B4 已移动 read-routes，但旧 shim 仍登记为 B4；B2 的 document/types 仍是 B2；B1 的 src/README 仍是 B1。也就是说：

- 当前 16 WARN 是**真实 finding 条数**；
- 但其中 **5 条已过自身 expiresBatch**，只是 `batch:B0` 让 guard 静默；
- 另外 **4 条 G7** 是同一个 benchmarks↔report 环的 cycle/pair/edge 重复表示；
- 因此不能把「16 debt WARN」当作 16 条真实剩余债务；实际应清理/延期到 P1，guard 应在 B5/P1 时对到期项 FAIL。

selftest 只用手工 fixture 的 `batch:'B1'` 证明到期分支代码存在，**没有**检查生产 `layout-debt.json` 的 batch 与 expiry 一致性；所以这次 16 WARN 的“真实”结论不可接受。修复建议：

1. 把 `layout-debt.batch` 推进到当前阶段（B5/P1）；
2. 对 5 条过期项删除或重登记为 P1（说明 owner/到期），或补实现清债；
3. 增加 guard 自检：读取生产 debt 时验证没有 `expiresBatch <= currentBatch` 的条目，并让 `pnpm check` 真正 FAIL；
4. 对 G7 重复表示去重或明确“4 条同环 finding”不是 4 条独立债务。

证据：`artifacts/src-layout-review/probe-guard.log`（current 16 WARN；advanced B5 报 5 条到期；16 项 directFiles 与目录实际一致）。

## 2. 纯移动 / 入口 / dist

### 2.1 通过项

- B2–B5 的 `git diff --numstat -M50%` 显示移动文件行数基本不变：
  - B2 `daemon/types.ts` → `contracts/daemon-api.ts` 97→97（3/3 行，contracts 抽取的 `TaskView` 同形接口）；`decision-validation` 253→253（import 行）；
  - B3 runtime 文件移动到 dispatch/slice/decision/queue，内容只改 import；
  - B4 daemon 文件移动，`desktop/dev-server.ts` → `daemon/http/server.ts` 258→258（2 行 import 路径）；
  - B5 `desktop/app` 多个文件 100% rename，startup-check/daemon-session 仅有 import 路径调整；`main.ts`/`preload.ts` 入口保留。
- 旧**代码** import 残留：对 `desktop/(app-bootstrap|app-data|daemon-close|single-instance|startup-check|devtools|daemon-session)`、`runtime/(command-dispatcher|...|decision-client)`、`daemon/(types|decision-protocol|decision-validation|dev-server)` 的旧相对 import 检索为 0（`git grep` 无匹配）。
- 入口 `src/daemon/main.ts`、`src/desktop/main.ts`、`src/desktop/preload.ts`、`src/cli/main.ts`、`src/index.ts`、`src/version.ts` 均存在；`package.json` 的 `main=dist/desktop/main.js`、`bin.chorus=./dist/cli/main.js` 未变；构建后 `dist/desktop/main.js`、`dist/desktop/preload.js`、`dist/daemon/main.js`、`dist/cli/main.js` 均存在。
- B1 的 README-only 目录有明确“无源码/骨架”声明（尤其 `runtime/queue` 写明归 `dispatch/runtime-queue.ts`，不冒充源码拆分）；`src/desktop/assets/README` 已补。

### 2.2 需要说明的例外

- B2 不是逐字节纯移动：`daemon-api.ts` 把 `TaskView = StoredTask` 改为同形 `interface TaskView`，这是为 contracts 解依赖而做的**类型声明复制**（字段与 `StoredTask` 一致，纯类型、无运行时行为）；从 diff 看是唯一超过 import 行数的 source 变更。当前测试通过，但存在两份类型未来漂移的风险，建议后续以契约测试/生成校验固定。
- B5 `daemon-session.ts` 的 trailing whitespace 是移动时保留的旧行（旧文件也有），但 B5 提交的 `git diff-tree --check` 因此失败，发布门禁仍应清掉。

## 3. 依赖 / 环

独立模块图结果：

- `daemon -> contracts, runtime, tasks`；`runtime -> contracts, tasks`；`desktop -> daemon`；`benchmarks -> config, metrics, report, tasks`；`report -> benchmarks`；无其他跨模块边；
- `runtime→daemon` **false**；`daemon→desktop` **false**；`contracts` 无出边；`daemon→runtime` 单向存在；
- 唯一多节点 SCC：`benchmarks ↔ report`；与已知债务一致。
- G7 相关 4 条 WARN（cycle/pair/edge）是同一环的重复表示，不是 4 个独立结构问题（见 §1.2）。

证据：`probe-guard.log` 的 `graph` 段。

## 4. 债务 / B1 / assets

- 16 条 WARN 的 `G2/G3/G6/G7` 计数与 `layout-debt.json` 一致；7 个 G3 的 `directFiles` 注册值与实际直接源码数全部相等（benchmarks 3、daemon/http 8、daemon/lifecycle 8、desktop/renderer 14、renderer/ui 16、parser/block 7、tasks 4）。
- 但 5 条已过 expiresBatch（§1.2），因此“剩余 16 debt 真实”不成立；修复后应按 P1 重新登记/清债并更新计数说明。
- `legacy-shims.json` 为空，`read-routes.ts` 等 4 个 shim 仍靠 debt WARN；B4/B2 到期项应删除/延期或正式登记，而不是继续被 B0 隐藏。
- B1 scaffold 的 README-only 目录有明确无源码声明；未发现用空目录冒充已拆分源码。

## 5. L5 Electron smoke

`artifacts/s1-shell/b5-electron-smoke.log`：

- 13 项 checks 全 `true`（windowTitle/appName/appUserModelId/pageTitle/rendererReady/iconLoaded/navCount/navLabels/workspaceLabel/footerPort/preloadBridge/noDshBranding/screenshotWritten）；
- `exit 0`；`daemonReused=true`，实际 Electron 窗口/预加载桥/页面标题均有记录；
- `artifacts/s1-shell/chorus-window.png` 存在（202941 bytes，1264×761），内容为 Chorus 六屏 UI；
- 本评审直接读取日志 JSON 与截图，未采信作者口头自评。

**L5: PASS**（按任务要求的“日志 13/13 + 截图存在”）。

## 6. 纯移动 / 门禁的剩余问题

- **B5 trailing whitespace**：`src/desktop/daemon/daemon-session.ts` 的模板字符串行有行尾空格；`git diff-tree --check ecb79e0^ ecb79e0` 失败。请在 B5 提交层面清理（即使该行内容来自旧文件），否则 `git diff --check` 门禁不干净。
- 当前 `git diff --check` 还因并行 agent 的 `team/memory/visual-designer.archive.md` 失败；此项不属于 B0–B5，不应归因本次 refactor，但发布前需由对应 owner 清理。
- 旧路径文档残留（非 import）：`src/daemon/README.md` 仍引用 `src/desktop/daemon-session.ts`（实际为 `src/desktop/daemon/daemon-session.ts`）。不是代码 import 残留，但建议同步文档，避免后续迁移误读。
- G3/G5 的 selftest 覆盖有限：G3 selftest 只覆盖模块根 >2，未覆盖软 6/硬 10；G5 未进 selftest。代码实现已由独立 probe/入口检查验证，但为防回归建议补 selftest 用例（不阻塞本次结构结论）。

## 7. 验收建议

**verdict: request-changes**

必须修：

1. **债务到期数据**：推进 `layout-debt.batch` 到实际阶段；5 条过期项清除或重登记为 P1；让 `pnpm check` 对 expired debt 真正 FAIL，并在 selftest/生产检查中覆盖。
2. **B5 whitespace**：清理 `src/desktop/daemon/daemon-session.ts` 的 trailing whitespace，使 B5 `git diff --check` 通过。

建议后续：

- G7 同一环多表示去重，避免 16 debt 计数误导；
- `TaskView` 双声明加契约校验，防漂移；
- 同步旧路径文档；
- 补 G3 软/硬与 G5 selftest。

结构/环/入口/dist/L5/门禁（除上述 whitespace 与 debt）均通过；修完 1–2 后可复审 approve。本评审不替代 Lead 的 L0–L6 亲跑。

## 8. 证据

- `artifacts/src-layout-review/probe-guard.log`：guard 当前 16 WARN、advanced B5 的 5 条到期、G3 fixture、模块图/环/禁止边
- `artifacts/src-layout-review/selftest.log`
- `artifacts/src-layout-review/check.log`
- `artifacts/src-layout-review/typecheck.log`、`build.log`、`test.log`
- `artifacts/src-layout-review/commit-diff-check.log`（B5 whitespace failure）
- `artifacts/src-layout-review/worktree-diff-check.log`（并行改动，不属于 B0–B5）
- `artifacts/s1-shell/b5-electron-smoke.log` 与 `artifacts/s1-shell/chorus-window.png`
