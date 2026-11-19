---
reviewer: "dev-reviewer"
task: "task-105"
review_object: "B6.1 selftest production-debt coverage (working tree on HEAD ecb79e0)"
head_at_review: "ecb79e0838698fa67ec32be184bf06b8298cb9a1"
verdict: approve
checklist:
  acceptance: pass
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
reasons:
  - "selftest 现在真正读取生产 scripts/layout-debt.json：断言 batch=B5、无 expired，并复制生产 debt 注入 expired 项，analyzeLayout 报 ERROR；不是只改无关 fixture meta。"
  - "独立副本变异验证：把复制的生产 debt batch 改 B0 → selftest exit 1（production batch=B0）；在生产 debt 副本注入 expiresBatch=B5 → selftest exit 1（expired=1），证明生产数据路径真正参与。"
  - "现有 G1–G8、G7 canonical/new edge 用例保留，且新增 new-SCC 负例；G7 当前仅 1 条 canonical benchmarks↔report；12 条债务无 expired；门禁 50 files/399 tests、typecheck/build/check/selftest 全绿。"
---

# B6.1 复审：selftest 生产 debt 覆盖

> 评审对象：HEAD `ecb79e0` 上的 B6.1 未提交工作树（task-104 修 selftest）。只写 `.chorus/reviews/` + `artifacts/`，未改代码、未 commit。
> 结论：**approve**。上次唯一 blocker（selftest 只在 fixture 改 meta）已真修。

## 1. 生产 debt 读取与断言（PASS）

`scripts/src-layout-selftest.mjs` 现在：

- 用 `readFileSync(path.join(repoRoot, 'scripts', 'layout-debt.json'))` 读取**生产** debt（`repoRoot` 由脚本自身路径回溯，不是临时 fixture）；
- `batchOk = productionDebt.batch === 'B5'`；
- `expiredItems = productionDebt.items.filter(item => BATCH_ORDER.get(item.expiresBatch) <= currentOrder)`，`noExpired = expiredItems.length === 0`；
- 基于 `JSON.parse(JSON.stringify(productionDebt))` 的**生产 debt 副本**追加一条 `expiresBatch = productionDebt.batch` 的 expired 项，调用 `analyzeLayout` 并断言 `meta` 消息包含 `G2:src/README.md 已到期`；
- 结果对象把 `batch`、`expired` 返回给 CLI；`check-src-layout --selftest` 输出 `production batch=…；expired=…`。

实际输出：

```text
src-layout selftest OK: detected G1, G2, G3, G4, G6, G7, G8；production batch=B5；expired=0
```

## 2. 独立变异验证（不是只改 fixture）

把 `scripts/` 复制到临时目录，只改副本中的生产 `layout-debt.json`，再跑该副本的 `check-src-layout.mjs --selftest`：

- 副本 `batch` 改为 **B0**：

```text
src-layout selftest FAILED: ... production batch=B0；expired=0
exit=1
```

- 副本保留 `batch=B5`，把第一项 `expiresBatch` 改为 **B5**（人为 expired）：

```text
src-layout selftest FAILED: ... production batch=B5；expired=1
exit=1
```

这证明 selftest 真读生产 debt，而不是只构造 fixture 的 `batch/expiresBatch`；也证明 expired 注入路径触发真实 ERROR。

## 3. 现有用例与 G7

- 现有 G1–G8、G3 growth、G7 dedupe/new-edge 用例保留；新增 `newSccDetected`（fixture 中 cycle-a/cycle-b 无 canonical debt 时 G7 的“未登记 SCC 债务”必须出现）。
- 当前生产 G7 只有 1 条 canonical `cycle:benchmarks,report`；`probe-b6.log` 独立验证：
  - 同 SCC 新边 ⇒ `新边` error；
  - 新 SCC 无 canonical debt ⇒ `未登记 SCC 债务` error。
- 当前 `layout-debt` 12 项全部 P1、无 expired；`pnpm check` 输出 `12 debt WARN（G3:7 G6:4 G7:1）`；G3 directFiles 与目录实际一致。

## 4. README / whitespace

- `src/README` 五段、`src/daemon/README` 的 `src/desktop/daemon/daemon-session.ts` 路径、`daemon-session.ts` trailing whitespace 均为 B6 已修状态；
- `git diff --check -- src scripts tests` = 0；
- 全局 `git diff --check` 仍报并行 `team/memory/visual-designer.archive.md` 的 EOF 空行，不属于 B6。

## 5. 门禁

| 项 | 结果 |
|---|---|
| `pnpm typecheck` | 0 |
| `pnpm build` | 0 |
| `pnpm test` | **50 files / 399 tests 全过** |
| `pnpm check` | 0；12 debt WARN |
| `node scripts/check-src-layout.mjs --selftest` | 0；production batch=B5；expired=0 |
| `git diff --check -- src scripts tests` | 0 |

## 6. 结论

task-103 的唯一 must-fix 已闭环：selftest 真读生产 debt、断言 batch/无 expired、基于生产 debt 副本注入 expired 得到 ERROR；现有 G1–G8 与 G7 用例保留，新 SCC 负例也已覆盖。未发现新的 guard 漏报。

**approve**，可按流程收口；本评审不替代 Lead 的 L0–L6 亲跑。

## 7. 证据

- `artifacts/src-layout-review/r3-selftest.log`
- `artifacts/src-layout-review/r3-production-mutation.log`（临时副本 batch B0 / expired 均 exit 1）
- `artifacts/src-layout-review/r3-check.log`（12 WARN）
- `artifacts/src-layout-review/r3-typecheck.log`、`r3-build.log`、`r3-test.log`
- `artifacts/src-layout-review/r3-scoped-diff-check.log`（0）
- `artifacts/src-layout-review/r3-global-diff-check.log`（仅并行 team 文件）
- `artifacts/src-layout-review/probe-b6.log`（G7 canonical/new-SCC/new-edge、12 debt、G3 actual）
