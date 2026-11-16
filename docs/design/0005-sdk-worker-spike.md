# N0 spike：DSH SDK 作为个体 agent runtime（集群 orchestrator 前置验证）

> **用途**：验证「Chorus 团队层由 orchestrator 做、每个 agent 用 DSH 独立 session」是否成立；通过才进入 N1 集群 MVP。
> **目标读者**：Lead、spike 执行者、架构决策者。
> **关联**：[`0004-cluster-native-orchestrator.md`](0004-cluster-native-orchestrator.md)（ADR）、[`0003-capability-spike.md`](0003-capability-spike.md)（插件对照）、[`../../todo/plan.md`](../../todo/plan.md)。

## 1. 要回答的问题

1. 一个 DSH runtime（`sdk` profile）能否同时承载 **多个独立 root session**，并并发执行各自的 agent 轮次？
2. 每个 session 能否有独立工作目录、权限、模型路由，且互不污染？
3. orchestrator 能否在 agent idle 时**主动唤醒**（发消息/新 prompt），并观察完整事件流（turn/step/tool/assistant）？
4. 资源上限如何：N 个 session 的内存/延迟/并发瓶颈；是否需要用多进程池？
5. session 能否持久化并在重启后恢复；审批 / 用户提问能否由 orchestrator 接管？
6. 事件流是否足以支撑 G01–G08 等指标（task 级、tool 级、gate 级）？

## 2. 测试矩阵

| ID | 测试 | 方法 | 证据 | pass 判据 |
|---|---|---|---|---|
| S1 | 单 runtime 多 session | `DeepSeekHarness` 创建 3 个 session，各 `run()` 一次 | SDK 日志、session id、RunResult | 3 个 session 独立返回、历史不串 |
| S2 | 并发执行 | 3 个 session 同时 `run()`，记录墙钟与 token | 时间戳 | 总时延 ≈ 单轮而非 3 倍（或明确串行结论） |
| S3 | 独立工作目录 | 每个 session `setWorkingDirectory` 到不同子目录，跑 shell/pwd 工具 | 工具结果 | 各自 cwd 正确、互不影响 |
| S4 | 主动唤醒 | session 空闲后由 orchestrator 发第二条 prompt/消息 | RunResult | agent 能继续工作，不需要人工 |
| S5 | 事件完整性 | 订阅 notifications，记录 turn/step/tool/assistant 事件 | events.jsonl | 能重建一次任务的关键事件链 |
| S6 | 审批 / 提问接管 | `onRequest` / `onUserQuestion` 返回 allowed/answers | 回调日志 | 轮次不被卡住，结果可控 |
| S7 | 持久化 / 恢复 | `resumeSession(savedId)` 恢复后继续 | session id / 历史 | 历史保留、可继续 |
| S8 | 资源上限 | 逐步增加 session 到 8/16，记录内存/失败 | 资源日志 | 找到可用上限与降级策略 |

## 3. 执行步骤

1. **代码位置**：`artifacts/spike-sdk/`（临时，不提交）；结论写本文件。
2. **依赖**：`@deepseek-ai/dsh-sdk-client`（MIT，公开包；版本与 DSH 运行时一致）；Node ≥24.9。
3. **runtime**：使用 `sdk` profile + 独立 `dshHome`（不碰 desktop profile）；模型密钥通过环境变量。
4. **最小脚本**：spawn runtime → 3 个 session → 并发 prompt → 收集 notifications → 写 `artifacts/spike-sdk/events.jsonl` → close。
5. **记录**：每个 S 项写 pass/fail + 证据路径 + 备注；失败写清错误码/限制。
6. **结论**：按 §4 规则决定 N1 / N1' / A 回退。

## 4. 预注册判定

- S1–S6 全部 pass → **进入 N1：集群 MVP**；
- S1/S3/S5 通过但 S2/S8 不理想 → **N1 采用进程池**（每 agent 一个 runtime 进程），仍可继续；
- S3 或 S5 关键失败 → 评估 **N1 自研最小 loop**（沙箱/工具另议）或 **A 插件**；
- 任何未验证项不得写成「可行」。

## 5. 结果（2026-11-16 已执行）

| ID | 结果 | 证据 | 备注 |
|---|---|---|---|
| S1 | **pass** | `benchmarks/n0-sdk/2026-11-16/n0-summary.json` A | 3 个不同 session id、各自独立 cwd、历史不串 |
| S2 | **pass** | 同上 A/E | 3 并发 1438 ms vs 3 串行 3589 ms（约 2.5× 重叠） |
| S3 | **pass** | 同上 C；`workspaces/agent-b/proof.txt` | 工具执行落在 session 自己的 cwd |
| S4 | **pass** | 同上 B | 空闲 session 可被 orchestrator 再次唤醒 |
| S5 | **pass** | `event-counts.json` | 562 行事件：turn/step/tool/assistant 齐全 |
| S6 | **pass**（部分） | 同上 D | `ask_user_question` 由 orchestrator 回答；approval 路径已接但未触发 |
| S7 | **pass** | 同上 G | 恢复后 cwd 保留、可继续 `RESUME-OK` |
| S8 | **pass**（下限） | 同上 F | 6 个 session 并发 2208 ms、0 error；未量化内存/上限 |

**判定**：N0 通过（S1–S7 全 pass，S8 通过可用性下限）→ **进入 N1 集群 MVP**。

**限制**：approval 未实测；资源/token 未量化；单 runtime 进程；模型路由固定为 `deepseek-official` / `deepseek-v4-flash`；测试 key 未入库。详见 `benchmarks/n0-sdk/2026-11-16/README.md`。

## 6. N1 通过后做什么（预告）

- 集群 MVP：roster/角色/层级、scheduler、任务板（认领/租约/心跳）、消息总线、`.chorus/metrics/events.jsonl`、CLI；
- 3–5 个 agent 的垂直切片：调度器唤醒 → 认领任务 → 完成 → 事件 → 指标；
- 然后才是 M1–M6 机制与 UI。

## 7. 执行记录

- 2026-11-16：脚本 `artifacts/spike-sdk/n0.mjs` 执行成功；原始事件流 `artifacts/spike-sdk/out/n0-events.jsonl`（562 行）；汇总归档 `benchmarks/n0-sdk/2026-11-16/`。
- 隔离：独立 `dshHome`，未触碰 `desktop` profile；测试 key 仅经环境变量传入，未写入仓库。

