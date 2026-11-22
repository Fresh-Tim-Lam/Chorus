# B4 limitations

- 真机：Electron 44.7.0，gpu.webgl=true；mode=real。
- P1：每个臂只启动一次进程；只有首个 fixture 是进程启动后首次打开，其余 fixture 为 warm process，**不是**协议要求的每 fixture 冷启动；P1 严格判定不成立。
- P2/P3：P2 使用相邻 fixture 切回；P3 heap 为单点 `performance.memory`，未做 GC 峰值/进程 RSS；DOM 计数来自 DOM，不等同渲染成本；P3 有 >2×C0 项，严格阈值 FAIL。
- R1：C1 windowing 下 DOM 只含首屏/近屏 block，离屏 heading/table/code 被占位符替代；当前 80% 是量具低估，不是产品失败，需 windowing-aware 全文档复核。
- R3：双投影签名只在本机同架构同构建比较；未跨模式比较。sabotage 是本地负例，不等于全局攻击面证明。
- R4：manifest 包含 10 个协议 fixture（6 真实文档 + 4 合成）；真实文档只读。
- E2-C1：B4 只汇总 B3 既有结果（samples=1，stale=not-measured），不重跑；B3 为 initial/partial。
- E2-T1：build/test/typecheck 绿；`pnpm check` 因根目录 `evidence` 未在 check-layout 白名单而失败（证据路径迁移遗漏，需 repo 层修复）。
- L6：pending-user；没有用户/design-lead 盲评记录。
- B4 报告不等于 EXP accept；
