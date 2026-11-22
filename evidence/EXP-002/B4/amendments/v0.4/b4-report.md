# EXP-002 B4 证据报告（C0 S1a / C1 Memoria vendor）

> evidenceRoot: `evidence/EXP-002/B4`；mode: **real**；commit: `da53a92676255f74fbace8e6f6120045d9c24649`。
> 本报告是 B4 阶段证据，不是 EXP accept/reject 结论；L6 未完成，B4 未通过。

## 1. 环境/凭证
- Electron 44.7.0，gpu.webgl=true，UA=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chorus/0.0.0 Chrome/152.0.7977.130 Electron/44.7.0 Safari/537.36，window={"width":1264,"height":761,"scale":1}。
- manifest: 10/10 fixtures；前后 sha: PASS。
- R2 self-test C0=true C1=true；R3 self=true sabotage=true；R4=true; S1=true; T1=false。

## 2. R1/R2
- E2-R1：48/60（80%；阈值 95%）。
- **R1 量具说明**：C1 windowing 只物化首屏 13/85 等 block，离屏 heading/table/code 未物化；当前 DOM 统计会低估，R1 80% **不是产品失败结论**，而是需要 windowing-aware 全文档复核；B4 因此 blocked/inconclusive。
- E2-R2：PASS；failures=0；C0/C1 每 fixture 3 runs，ready/pageerrors/signature 见 result JSON。
- 失败明细（前 10）：无

## 3. 性能
| fixture | P1 C0/C1 p50 (ms) | P2 hot C0/C1 (ms) | P3 heap/DOM ratio | block C0/C1 |
|---|---:|---:|---:|---:|
| preview-and-citation.md | 24.5/26.3 | 31/29.100000023841858 | 1.3/1.1 | 140/85 |
| src-module-layout-audit.md | 31.3/26.3 | 31.699999928474426/29.800000071525574 | 1/1.1 | 107/58 |
| multi-workspace.md | 24.2/27.3 | 25/29.5 | 1.1/1.1 | 211/100 |
| 04_第4章_结构化设计方法.md | 30.9/26.7 | 44.40000009536743/29.799999952316284 | 2.2/2.8 | 802/731 |
| 05_第5章_面向对象方法与UML.md | 25.5/26.1 | 36.5/25.899999976158142 | 2.9/2.1 | 547/484 |
| 10_第10章_软件测试方法.md | 29.3/30.9 | 34.799999952316284/45.800000071525574 | 1.7/3.6 | 573/554 |
| rich.md | 28.1/28.9 | 30.5/29.5 | 2.4/1.1 | 20/12 |
| math-mermaid.md | 27/27.4 | 29.100000023841858/29.700000047683716 | 3.6/1.3 | 6/5 |
| images.md | 28.6/30.3 | 28.899999976158142/30.200000047683716 | 3.5/1.1 | 12/12 |

- **P1 严格不成立**：每臂只启动一次，只有首个 fixture 是冷启动；P1 数值只能作为 first-open 参考，不可宣称阈值通过。
- P2/P3 明细/限制见 `b4-metrics.json` 与 `limitations.md`；P3 有 >2×C0 项，严格阈值 FAIL。
- E2-T1：build=0 test=0 typecheck=0 check=1；check 失败原因=根目录 evidence 未加入 check-layout 白名单（迁移遗漏）。

## 4. E2-C1（B3 既有结果，只汇总）
- B3 source: `artifacts/experiments/EXP-002/b3-metrics.json`；B4 **未重跑**。
- samples=1（协议 30）；exact=0；block=1；falseExact=0；stale=not-measured。
- C2: samples=2；alignment=1。
- 结论：B3 为 initial/partial；B4 不重跑、不另立门禁；整体 EXP accept 不能依赖当前 B3 数据。

## 5. 停止条件/阻塞/结论
- stopConditions：E2-R1 below 0.90 (80%)；E2-P3 heap/DOM >2×C0 or >120k nodes；E2-T1 gate failed: pnpm check root evidence entry not whitelisted。
- blockers：user L6 not completed；P1 values are first-open in one process per arm; strict per-fixture cold-start definition not met (measurement limitation)；B3 E2-C1 is initial/partial (not 30 selections/stale 100); B4 consumes as provided, does not rerun；E2-T1 gate failed: pnpm check reports root entry evidence not whitelisted (evidence path migration needs check-layout allowance)。
- L6：`l6.json status=pending-user`；3 对盲样在 `l6-samples/`，映射在 work（非正式证据），需用户/design-lead 完成。
- **B4 结论：blocked**；正式证据已落盘，但 R1 量具、P3、T1、L6 未满足，不能宣称 B4 通过；保持 S1a 默认，不进入 EXP accept。
- 每条结论均绑定 `evidence/EXP-002/B4/` 下 result/screenshot/signature/sabotage/ready/security；runner 只写 evidence，临时工作区在 `artifacts/experiments/EXP-002/work/`。
