# EXP-002 B4 v0.12 最终复核报告（C0 / C0-math / C1）

> evidenceRoot: `evidence/EXP-002/B4`；协议 `v0.6 + amendment v0.7`；review=v0.12；HEAD `91b12e1`；fix commit `91b12e1`；mode=`real`。
> **最终 verdict = blocked；不可进入 EXP accept。** 本报告不是 EXP accept。

## 1. 最终结论

- **R1 v0.7 原始数据现在通过**：22 cases（14正/8负），failed=0、silent-wrong=0、TeX 泄漏=0；R1-windowed 97/97、positive 60/60、negative fence 6/6。
- **但 R1 数据未绑定到修复 commit**：`r1-v07.json` 的 `gitHead=4303934`，captured 18:03:27Z；fix commit `91b12e1` 是 18:06:46Z。即数据是在修复 commit 之前的 head/工作树上生成，当前没有 91b12e1 的 R1 重跑。
- **P1/P2 在修复前 4303934 测得**（Lead 已确认），**P3 task-228 也在 91b12e1 之前**；math-protect 修复改变公式渲染路径，不能把混合 head 证据当作同一 build。
- **T1**：100 files / 721 tests，91b12e1；B3/L6 已通过。
- 因此 **B4 signoff=false，不能进入 EXP accept**；需在 91b12e1（或后续 committed head）重跑 R1/P1/P2/P3 后再签。

## 2. 各指标

| 指标 | 状态 | 说明 |
|---|---|---|
| R1-full | pass on raw data, unbound | 22/14/8, failed=0/silent=0；gitHead=4303934，非 91b12e1 |
| R1-windowed | pass on raw data, unbound | 97/97、60/60、fence6/6；同一 R1 数据问题 |
| P1 | pass at 4303934, not final head | 9 fixtures，C1 p50 102–223ms/p90 108–283ms |
| P2 | pass at 4303934, not final head | hot p50 30–32ms |
| P3 | pass at earlier head | task-228 4×14 B pass；早于 91b12e1 |
| B3 E2-C1 | approve | citation only，`evidence/EXP-002/B3/` |
| L6 | completed-human | sample-2 偏好 B；公式问题已作为 R1 输入 |
| T1 | pass | 100 files/721 tests，91b12e1 |

## 3. 修复与 build 绑定

- commit `91b12e1` 修改 `math-protect.ts` + b2 单测，修复普通文本 `\$y$` 被误当公式；R1 原始数据随后变为 failed=0。
- 但 R1 数据的 `gitHead` 仍是 4303934；P1/P2 由 Lead 确认在 4303934 测得；P3 更早。三组都不是 91b12e1。
- 这属于**同一 build 证据链不完整**，不是新的产品失败；P1/P2/P3 数值本身通过，但不能作为 91b12e1 的签字依据。

## 4. 最终裁决

- **B4 verdict = blocked**
- **technicalStatus = inconclusive**
- **b4Signoff = false**
- **expAccept = false**
- **是否可进入 EXP accept：否**
- **需 Lead 派 dev 在 91b12e1（或后续 commit）重跑 R1/P1/P2/P3，或明确将测量 head 固定到 91b12e1，再复核签字。**

## 5. 证据与保留

- 最终 amendment：`evidence/EXP-002/B4/amendments/v0.12/amendment.json`、`reviewer-review.json`、`task230/`。
- 旧 v0.11 固定文件保留在 `amendments/v0.12/previous/`；B3 正式证据在 `evidence/EXP-002/B3/`。
- 工作区 clean；未改 src/设计/AGENTS，未 commit。
