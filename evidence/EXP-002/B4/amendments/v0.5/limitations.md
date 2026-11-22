# B4 v0.5 限制与量具说明

- **协议**：EXP-002 v0.5；测量 commit `ad11898315ecb9d243e4106170624de1d7d58abf`；真机 Electron，gpu.webgl=true。
- **R1**：C1 使用 **R1-windowed**，滚动触达全部 block，`r1Coverage` 见 `b4-metrics.json`（全部 total=touched，unmaterialized=0）；C0 为 full。R1-full 未单独跑（可选诊断），未与 windowed 混算。
- **P1**：每 fixture **new-process** 冷开 3 次（独立 Electron 进程）；不是同进程首开。P1 数据见 `b4-metrics.json`。
- **P2**：hot switch 单独 3 次，与 P1 分开；缓存状态见原始 result。
- **P3**：每 fixture 每臂 3 次独立运行 × 4 阶段（after-open / during-scroll / stable / after-tab-switch）；按 **B 口径** 判定：阶段 p95≤2×C0、peak≤3×C0、DOM>120k 硬停；A/C 仅诊断。P3 B 对 F4/F5/F6/math-mermaid 失败（阶段 p95 或 peak 超阈），无 hard fail。
- **R2/R3/S1**：ready/signature/sabotage 沿用原 evidence；新 S1 在 `amendments/v0.5/security/`。
- **T1**：build/test/typecheck/check 全绿（100 files/715 tests；check-layout 已登记 evidence，commit 6207baf 修复）。
- **E2-C1**：只汇总 B3 既有结果，未重跑；B3 samples=1、stale=not-measured，仍为 initial/partial。
- **L6**：pending-user；没有用户/design-lead 盲评记录。B4 不得 accept。
- **旧证据**：v0.4 根 result/b4-metrics/report/verdict/t1/limitations 未覆盖，保留在 `amendments/v0.4/`；v0.5 通过 `amendments/v0.5/amendment.json` 标记 superseded。
