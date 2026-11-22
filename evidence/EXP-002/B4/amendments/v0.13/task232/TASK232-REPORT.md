# task-232 同 build 重跑（B4 v0.12 blocker）

## 同一 build

- 所有数据记录 `gitHead=998bab6a1dcfd0f28e386dc3bb681cb389167a9f`（91b12e1 + evidence commit）。
- 未改 src/tests/evidence/协议；本轮只写 artifacts，不 commit。

## R1 v0.7

- R1-full：22 cases（14 positive / 8 negative），failed=0，**silent-wrong=0**，TeX 泄漏=0，pass。
- R1-windowed：97/97 blocks touched+materialized；positive 60/60 rendered；negative fence 6/6；silent-wrong=0，pass。
- MathJax 3.2.2 / configSha `1mzwrxk` / dialect `v0.7`。
- 数据：`r1-v07.json`；截图：`screenshots/r1-v07-dialect-cases.png`、`r1-v07-windowed.png`。

## P1 / P2

- 9 fixture C0/C1；P1 cold×3、P2 hot×3；全部 v0.3 阈值内。
- C1 P1 p50 4–42ms、p90 12–291ms；C1 P2 hot p50 4–38ms。
- 方法：P1 每 fixture 关闭 tab + 清 preview cache 后新 tab 冷开×3；P2 fixture→邻居→切回×3；P1/P2 分开。
- 数据：`p1p2.json`；汇总：`p1p2-summary.json`。

## P3

- 6 fixture（course-08/06/04/03 + math-mermaid + F6）× 14 cells × C0/C0math/C1 × 3 runs = **54 runs / 756 samples**；全部记录 HEAD 998bab6。
- 6 fixture **全部 B pass**；C1 `visiblePlaceholders=0`、`unrenderedMath=0`。
- 最差 C1 vs C0-math：heap p95 1.14–1.84×，DOM p95 0.60–1.57×；原 C0 context 仍并列（heap 2.48–3.38×、DOM 1.20–9.08×）。
- 过程：首轮 48/54 valid；04/03 C1 的 6 个 cell 因 C1 窗口化物化导致布局变化，fraction target 不可精确到达，按 probe 规则重测；最终 54/54 valid，23 次 invalid attempt 记录在 `p3/reproduction-final.json`（含目标重锚说明）。
- 数据：`p3-summary-task232.json`、`p3/reproduction-final.json`；原始 runs：`p3/<fixture>/<mode>/r<run>/`。

## 交接

- 正式 evidence 由 dev-reviewer 追加 amendment，不覆盖旧证据；以上全部为同 HEAD 998bab6 数据。
- T1 已由 Lead 在 91b12e1 通过（100 files/721 tests），本轮未改代码，不重复。
