# EXP-002 B4 v0.10 最终复核报告（C0 / C0-math / C1）

> evidenceRoot: `evidence/EXP-002/B4`；协议 `v0.6 + amendment v0.7`；review=v0.10；HEAD `b775af4`；测量代码 head `18f9c05`；mode=`real`。
> **最终 verdict = blocked；不可进入 EXP accept。** 本报告不是 EXP accept。

## 1. 最终复核结论

- **P3（task-228）通过**：4 个 course fixture × 14 cells，全部 B pass；first-section normal/fast 重跑 36 runs / 72 cells，invalid=0、重试=0。
- **B3 E2-C1 通过**：`evidence/EXP-002/B3/reviewer-verdict.json`（citation only）。
- **L6 已完成**：`amendments/v0.6/l6-user.json`，`completed-human`；不改变 B4 的 R1 阻塞。
- **T1 通过**：100 files / 721 tests；typecheck/build/check=0。
- **R1 v0.7 未完成**：现有 v0.5 R1 30/30 windowed 不含 v0.7 要求复合公式/反引号公式用例；`silent-wrong=0` 无法主张。故 B4 不能签字，不能进入 EXP accept。

## 2. P3 task-228（通过）

- 范围：08/06/04/03 × first-section × normal/fast × C0/C0math/C1 × 3 = 72 cells / 36 runs；invalid=0、重试=0。
- 重算 4 fixture ×14 cells 全部 B pass；C1 `visiblePlaceholdersMax=0`、`unrenderedMathMax=0`。
- 最差 C1/C0-math p95 heap/DOM：08 `1.46/0.67`、06 `1.55/0.60`、04 `1.18/1.60`、03 `1.36/1.44`；原 C0 context 仍并列（heap 2.79–3.16×、DOM 2.61–9.12×）。
- Probe：Home 后 `|scrollTop|≤0.5`，target>0 必须 `wheelEvents>0` 且偏差≤4px；`INVALID_CELL` 自证可见；0 invalid。
- `materializeLatency`：C1 24/72 measured，C0/C0math 48 inconclusive，未伪造 0；`tocAnchorDrift` 66 measured/6 unsupported；`splitAnchorDrift` first-section unsupported，quick 验证据 `deltaLines=1`。
- 证据源：`amendments/v0.10/task228/`，源 JSON `artifacts/experiments/EXP-002/work/task228/`。

## 3. 其他已复核项

- R2/R3/S1：沿用 v0.5 historical-pass；B3 citation 单独 approve。
- P1/P2：v0.5 historical-pass，未在最终 head 重跑（secondary caveat）。
- L6：`completed-human`；用户 sample-2 选 B，但公式错渲染作为 R1 输入，不构成 R1 通过。
- T1：当前 100/721，build/typecheck/check 通过。

## 4. 最终裁决

- **B4 verdict = blocked**
- **technicalStatus = inconclusive**
- **b4Signoff = false**
- **expAccept = false**
- **stopConditions**：R1 v0.7 复合公式/反引号用例缺失，`silent-wrong=0` 不可断言。
- **不可进入 EXP accept 裁决**；需先补 R1，再重新复核签字。

## 5. 证据与保留

- 最终 amendment：`evidence/EXP-002/B4/amendments/v0.10/amendment.json`、`reviewer-review.json`、`task228/`。
- 旧 `reviewer-verdict/b4-report/b4-metrics/t1/limitations` 已保留在 `amendments/v0.10/previous/`；B3 正式证据在 `evidence/EXP-002/B3/`。
- 未改 src/设计/AGENTS，未 commit。
