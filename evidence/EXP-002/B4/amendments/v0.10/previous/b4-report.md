# EXP-002 B4 v0.5 证据报告（C0 S1a / C1 vendor）

> evidenceRoot: `evidence/EXP-002/B4`；protocol=v0.5；mode=real；commit=`ad11898315ecb9d243e4106170624de1d7d58abf`；gpu.webgl=true。
> 本报告是 B4 证据，不是 EXP accept；L6 仍 pending-user，B4 不得 accept。

## 1. 量具
- R1-windowed：C1 滚动触达全部 block；r1Coverage 见 b4-metrics；C0 full。
- P1：每 fixture 独立 **new-process** cold x3；P2 hot switch 单独 x3；P3：每 fixture 3 runs × 4 阶段，B 口径（phase p95≤2×C0、peak≤3×C0、DOM>120k 必停）。
- R2/R3/S1：沿用原 evidence 的 ready/signature/sabotage/security 工件；新 S1 在 amendments/v0.5/security。
- T1：build/test/typecheck/check = 0/0/0/0（measurement HEAD ad11898315ecb9d243e4106170624de1d7d58abf；T1 修复 commit 6207baf，check-layout 已登记 evidence）。

## 2. R1-windowed
- 正确率：30/30 = 100%（阈值 95%）; coverage full=true。
- 逐 fixture coverage/checks 见 `b4-metrics.json`；未触达块不得计 pass。

## 3. P1/P2/P3
- P1 per-fixture：pass=true；明细见 metrics.p1.rows。
- P2 hot switch：pass=true；明细见 metrics.p2.rows。
- P3 B：pass=false；hardFail=false；A/C 仅诊断；失败 fixture=04_第4章_结构化设计方法.md, 05_第5章_面向对象方法与UML.md, 10_第10章_软件测试方法.md, math-mermaid.md；明细见 metrics.p3.rows。

## 4. 结论
- stopConditions：P3 B threshold failed。
- blockers：user L6 pending-user；B3 E2-C1 initial/partial (B4 consumes, does not rerun)。
- **verdict=blocked**；technicalStatus=failed。B4 不是 EXP accept，不改变 S1a 默认。
- L6：`pending-user`；用户/design-lead 盲评完成后才能考虑 B4 完成。

## 5. 证据
- 新结果：`evidence/EXP-002/B4/amendments/v0.5/result-*.json`、screenshots、env、security、b4-metrics-v05.json。
- 旧 v0.4 根 result/b4-report/reviewer-verdict 已在 `amendments/v0.4/` 保留，并在 amendments/v0.5 标记 superseded。
