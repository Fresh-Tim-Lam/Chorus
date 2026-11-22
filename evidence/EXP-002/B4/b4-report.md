# EXP-002 B4 v0.13 最终签字报告（C0 / C0-math / C1）

> evidenceRoot: `evidence/EXP-002/B4`；协议 `v0.6 + amendment v0.7`；review=v0.13；app build identity=`998bab6a`；当前 HEAD `ae41a13`（仅归档 evidence，源码树无变化）。
> **最终 verdict = accept；B4 signoff=true；可进入 EXP 裁决；EXP accept 仍由 Lead 裁决。**

## 1. 最终结论

- **B4 技术门禁全部通过**：R1、P1/P2、P3、B3 E2-C1、L6、T1。
- **B4 verdict = accept；b4Signoff=true；canEnterExpAdjudication=true**。
- **expAccept=false**：本报告只做 B4 签字，不代表 EXP accept；EXP accept 由 Lead 决定。

## 2. Build identity

- 测量数据 head：`998bab6a1dcfd0f28e386dc3bb681cb389167a9f`。
- 当前 HEAD：`ae41a1307243f400a11d8c3097b78d44d982783e`。
- `git diff 998bab6a..HEAD -- src tests package.json tsconfig.json` 为空；`ae41a13` 仅归档 evidence。**app build identity 相同，不因 evidence-only HEAD 变化重跑**。
- `998bab6a` 之后无 app 源码变更；T1 在 91b12e1 的源码树与 998 相同，当前复跑 100 files/721 tests、typecheck/build/check 全绿。

## 3. R1 v0.7

- R1-full：**22 cases（14正/8负）**，failed=0、**silent-wrong=0**、TeX 泄漏=0，pass。
- R1-windowed：97/97 blocks touched/materialized；positive formula 60/60；negative fence 6/6 无误转；silent-wrong=0。
- 数据 head `998bab6a`；普通文本 `\$y$` 的 silent-wrong 已由 `91b12e1` math-protect 修复覆盖。

## 4. P1 / P2

- 9 fixture，C0/C1 真机；P1 per-fixture cold×3、P2 hot×3；全部阈值内；数据 head `998bab6a`。
- C1 P1 p50 4–42ms、p90 12–291ms（逐 fixture 见 `p1p2-summary.json`）；P2 hot p50 4–38ms。
- 缓存状态如实记录为 miss（未把 miss 当命中）。

## 5. P3 task-232

- **6 fixture ×14 cells × C0/C0math/C1 ×3 runs = 54 runs / 756 samples**；6 fixture 全 B pass；C1 `visiblePlaceholders=0`、`unrenderedMath=0`。
- 首轮 48/54 valid；6 个 C1 cell 因窗口化物化后布局变化重锚；最终 **54/54 valid**；**23 次 invalid attempt 记录在 reproduction**，无直接赋 `scrollTop`。
- 最差 C1/C0-math p95：heap **1.14–1.84×**、DOM **0.60–1.57×**；原 C0 context 保留（heap 2.48–3.38×、DOM 1.20–9.08×）。

## 6. B3 / L6 / T1

- B3 E2-C1：**approve**（citation only，`evidence/EXP-002/B3/`）。
- L6：`completed-human`（sample-2 偏好 B；用户原话/理由在 v0.6 amendment）。
- T1：100 files / 721 tests；typecheck/build/check=0。

## 7. 最终裁决

| 项 | 值 |
|---|---|
| B4 verdict | **accept** |
| technicalStatus | **pass** |
| b4Signoff | **true** |
| canEnterExpAdjudication | **true** |
| expAccept | **false（Lead 裁决）** |
| stopConditions | 无 |
| blockers | 无 |

## 8. 证据与保留

- 最终 amendment：`evidence/EXP-002/B4/amendments/v0.13/amendment.json`、`reviewer-review.json`、`task232/`。
- 旧 v0.12 固定文件保留在 `amendments/v0.13/previous/`；B3 正式证据在 `evidence/EXP-002/B3/`。
- 未改 src/设计/AGENTS，未 commit。
