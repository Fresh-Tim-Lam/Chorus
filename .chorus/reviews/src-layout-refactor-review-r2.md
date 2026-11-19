---
reviewer: "dev-reviewer"
task: "task-103"
review_object: "B6 uncommitted closure (group B6 working tree on HEAD ecb79e0)"
head_at_review: "ecb79e0838698fa67ec32be184bf06b8298cb9a1"
verdict: request-changes
checklist:
  acceptance: fail
  evidence: pass
  scope: pass
  gate: pass
  regression: pass
reasons:
  - "B6 主收口大部分成立：layout-debt.batch=B5，5 条过期项已清/重登记 P1；当前 12 条债务均有实际对应，G7 只剩 1 条 canonical SCC 债务且 edges 快照能拦新边/新 SCC；src/README 五段、daemon 旧路径、daemon-session whitespace 均已修。"
  - "但 selftest 仍未真正覆盖 production batch expired：它只在临时 fixture 里构造 batch:'B5'/expiresBatch:'B5'，从不读取 scripts/layout-debt.json；把生产 debt 改回 B0 或加入 expired 项时 --selftest 仍会 OK。这正是 task-102/103 明确排除的 fixture meta 骗过。"
  - "12 条债务/门禁/独立过期 negative probe 本身通过；修 selftest 的 production 覆盖后可 approve。"
---

# B6 复审：expiry / G7 去重 / whitespace

> 评审对象：HEAD `ecb79e0` 上的 B6 未提交工作树（scripts/layout-debt、guard core/selftest、README、daemon-session whitespace）。只写 `.chorus/reviews/` + `artifacts/`，未改 src/tests、未 commit。
> 结论：**request-changes**。债务数据与 G7/whitespace 已收口；唯一必须修是 selftest 没有读生产 debt，因此没有真正覆盖 production batch expired。

## 0. 门禁

| 项 | 结果 |
|---|---|
| `pnpm typecheck` | 0 |
| `pnpm build` | 0 |
| `pnpm test` | **50 files / 399 tests 全过** |
| `pnpm check` | 0；`src-layout OK: 12 debt WARN（G3:7 G6:4 G7:1）` |
| `node scripts/check-src-layout.mjs --selftest` | 0；detected G1,G2,G3,G4,G6,G7,G8 |
| `git diff --check -- src scripts tests` | 0 |
| `git diff --check`（全局） | 2，来自并行 `team/memory/visual-designer.archive.md`，不属于 B6 |

## 1. 债务 expiry（PASS）

- `scripts/layout-debt.json` `batch=B5`；当前 12 项全部 `expiresBatch=P1`，生产 `check` 无 `meta:...已到期`。
- 原 5 条过期项已处理：
  - `G2:src/README.md`：删除；`src/README.md` 已补职责/边界/依赖/设计取舍/约束五段；
  - `G3:src/desktop/renderer`、`renderer/ui`：重登记 P1；
  - `G6:src/daemon/http/read-routes.ts`、`src/document/types.ts`：重登记 P1（兼容 facade，P1 清理）。
- 12 条与目录实际一致：G3 7 条的 registered directFiles 与 actual 全部相等（benchmarks 3、daemon/http 8、daemon/lifecycle 8、renderer 14、renderer/ui 16、parser/block 7、tasks 4）；G6 4 条确为未登记 re-export shim；G7 1 条 canonical。
- 独立 negative probe：只把生产 debt 第一项内存改成 `expiresBatch:'B5'` 后，`analyzeLayout` 报 `已到期（B5，当前 B5）`，说明 guard 的 expiry 分支本身可用（`probe-b6.log`）。

## 2. 未通过：selftest 没有生产 expired 覆盖（must-fix）

`scripts/src-layout-selftest.mjs` 的 `expiredRun` 仍是：

- 临时 fixture（`createFixture(root)`）；
- 传 `debt: { batch: 'B5', items: [{ rule:'G1', key:'src/no-readme', ..., expiresBatch:'B5' }] }`。

它确实能触发 `已到期` 代码分支，但**没有读取 `scripts/layout-debt.json`**，也没有把生产 debt 的 `batch`/items 传给 `analyzeLayout`。因此：

- 如果把生产 `layout-debt.batch` 改回 B0，或用生产 debt 加一条 expired 项，`--selftest` 仍然会通过；
- `check-src-layout` 正常模式会读生产 debt 并报错，但 `--selftest` 不能证明生产基线没有过期项；
- 这与 task-102 第 5 条 / task-103 第 1 条“selftest 真覆盖 batch expired（不是只在 fixture 里改 meta 骗过）”直接冲突。

修复建议：在 selftest 中读取生产 `scripts/layout-debt.json`，断言 `batch === 'B5'` 且没有 `expiresBatch <= currentBatch`；或把生产 debt 复制为 fixture 后注入一条 expired 项并断言 error，而不是只构造一个与生产无关的 `batch/expiresBatch` 对。该负例必须使用生产数据形状，而不是只改 fixture 的 meta。

## 3. G7 去重（PASS，行为；selftest 可补 new-SCC 用例）

- `layout-debt` 只剩一条 `G7:cycle:benchmarks,report`，带 `edges: ["benchmarks->report","report->benchmarks"]`；当前 `check` 只报 1 条 G7 canonical WARN。
- core 的 SCC 逻辑：同 SCC 新增边不在 edges 快照中 ⇒ error；新 SCC 无 canonical 债务 ⇒ error。独立 fixture 验证：
  - 两个 SCC（a↔b、c↔d），只有 a↔b 有 canonical debt ⇒ `cycle:c,d` 仍 error；a↔b 为单条 canonical WARN；
  - 同 SCC 新增边 ⇒ `新边` error（selftest 已覆盖）；
- 未靠删除 G7 报告来漏报；当前生产只有已知环。
- 非阻塞后续：selftest 目前只覆盖同 SCC 新边，未显式构造“生产 debt 之外的新 SCC”；建议补一条，但独立 probe 已证明 core 行为正确。

## 4. whitespace / README（PASS）

- `src/desktop/daemon/daemon-session.ts` 的 trailing whitespace 已清除；`git diff --check -- src scripts tests` 为 0。
- B5 的历史提交 `git diff-tree --check` 仍会报该旧行，但已在 B6 工作树修复；按任务约定不改写历史。
- `src/daemon/README.md` 的 watchdog 路径已改为 `src/desktop/daemon/daemon-session.ts`。
- `src/README.md` 五段已齐（G2 债务删除）。
- 全局 `git diff --check` 仍有并行 `team/memory/visual-designer.archive.md` 的 EOF 空行；不属于 B6，不归因。

## 5. 12 条债务真实性（PASS）

- 当前 `check` 输出 12 WARN：G3 7 + G6 4 + G7 1，与 `layout-debt` 12 项一一对应；
- 无旧的 16 WARN、无 G2、无 G7 重复 4 条；
- directFiles 注册值经独立 probe 与实际目录一致；
- G6 4 条仍是实际未登记 shim（read-routes、parser、render-html、document/types），P1 重登记合理；
- 12 条均可指向独立目录/文件/环，不再有 5 条过期项。

## 6. 结论与修复

**verdict: request-changes**

必须修：

1. **selftest 的 production expired 覆盖**：让 `--selftest` 读取/校验生产 `scripts/layout-debt.json`（或基于生产 debt 构造 expired negative）；当前只用临时 fixture 的 `batch:'B5'/expires:'B5'` 不满足“不是只在 fixture 里改 meta 骗过”。

建议（非阻塞）：

2. selftest 增加“新 SCC（无 canonical debt）仍 FAIL”用例；
3. 新边/新 SCC 的 error message 可包含 canonical key，便于定位（当前行为已正确）。

修完 1 后可按本次命令复跑；B6 其余债务/G7/whitespace/README 已通过。

## 7. 证据

- `artifacts/src-layout-review/probe-b6.log`：当前 12 WARN、batch B5、无 expired；内存 expired 触发 meta error；G3 directFiles；新 SCC/new edge/canonical；selftest 结果
- `artifacts/src-layout-review/r2-check.log`（12 WARN）
- `artifacts/src-layout-review/r2-selftest.log`（fixture pass）
- `artifacts/src-layout-review/r2-scoped-diff-check.log`（0）
- `artifacts/src-layout-review/r2-global-diff-check.log`（仅并行 team 文件）
- `artifacts/src-layout-review/r2-typecheck.log`、`r2-build.log`、`r2-test.log`
