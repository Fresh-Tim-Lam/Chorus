# EXP-002 B4 v0.11 最终复核报告（C0 / C0-math / C1）

> evidenceRoot: `evidence/EXP-002/B4`；协议 `v0.6 + amendment v0.7`；review=v0.11；HEAD `4303934`；mode=`real`。
> **最终 verdict = blocked；不可进入 EXP accept。** 本报告不是 EXP accept。

## 1. 最终结论

- **P1/P2：pass**（task-230，9 fixture，C0/C1，cold×3、hot×3，全部阈值内）。
- **P3：pass**（task-228，4 course fixture ×14 cells，B pass；first-section 72/72 有效）。
- **B3 E2-C1：approve**（citation only，`evidence/EXP-002/B3/`）。
- **L6：completed-human**（`amendments/v0.6/l6-user.json`）。
- **T1：pass**（100 files / 721 tests；typecheck/build/check 0）。
- **R1 v0.7：FAIL**。`r1-v07.json` 的 R1-full 为 **22 cases / 14 positive / 8 negative / failed=1 / silent-wrong=1 / pass=false**，失败用例 `CASE-backslash-odd`（fixture 中 `\$y$` 应保持非公式，实测 math=3、ownerMath=1、siblingMath=2）。`TASK230-REPORT.md` 却写 20 cases/13/7/failed=0，与原始数据矛盾。
- 因此 **B4 signoff=false，不能进入 EXP accept 裁决**。

## 2. R1 v0.7 关键失败

- 源数据：`artifacts/experiments/EXP-002/work/task230/r1-v07.json`（sha256 `e0d3aec98ff2dd338f30d41ac637f490fb36aed7c5f2ca4d10290b06e0686ab4`）。
- `r1Full`：22 cases；failed=1；silentWrong=1；pass=false。
- 失败：`CASE-backslash-odd: \$y$ 结束。` 期望负例不误转；实测 `math=3`、`ownerMath=1`、`siblingMath=2`，`failure=wrong-math-count`。
- `r1Windowed`：97/97 blocks touched+materialized，positive 60/60，negative fence 6/6，pass；但 **windowed 不能替代 R1-full**。
- 报告 `TASK230-REPORT.md` 的计数与 raw JSON 不一致，必须修正，不得把 R1-full 当 pass。

## 3. 其他复核项

- P1：C1 p50 102–223ms、p90 108–283ms；C0 对照阈值内。
- P2：C1 hot p50 30–32ms；阈值内。
- P3：task-228 4 fixture ×14 cells 全 B pass；C1 `visiblePlaceholders=0`、`unrenderedMath=0`；first-section invalid=0、重试=0。
- B3：citation 通过，但仅 E2-C1，不解除 R1 阻塞。
- L6：用户 sample-2 选 B，但公式错误作为 R1 输入，不构成 R1 通过。
- T1：100/721，build/typecheck/check 通过（clean evidence head）。

## 4. 工作区状态（阻断签字）

- 当前工作区 **dirty**：`src/document/vendor/memoria-preview/b2/math-protect.ts`、`tests/unit/reading-vendor-b2.test.ts` 存在未提交改动；改动包含 escaped-dollar/literal-dollar 处理，直接对应 `CASE-backslash-odd`。
- 该修复尚未 commit，也未在 clean head 上重跑 R1-full/T1；不能在 dirty tree 上签字。

## 5. 最终裁决

- **B4 verdict = blocked**
- **technicalStatus = failed**
- **b4Signoff = false**
- **expAccept = false**
- **是否可进入 EXP accept：否**
- **必须先把 `CASE-backslash-odd` 的 dialect 行为修正/裁决并重跑 R1-full，做到 silent-wrong=0，且报告与 raw JSON 一致，再重新复核签字。**

## 6. 证据与保留

- 最终 amendment：`evidence/EXP-002/B4/amendments/v0.11/amendment.json`、`reviewer-review.json`、`task230/`。
- 旧 v0.10 固定文件保留在 `amendments/v0.11/previous/`；B3 正式证据在 `evidence/EXP-002/B3/`。
- 未改 src/设计/AGENTS，未 commit。
