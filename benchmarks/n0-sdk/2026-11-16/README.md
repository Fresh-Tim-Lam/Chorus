# N0 SDK worker spike — 2026-11-16

> **用途**：N0 能力验证的归档证据：方法、结果、限制。原始事件流在 `artifacts/spike-sdk/out/`（临时区，不入库）。
> **目标读者**：Lead、架构决策者、N1 实现者。
> **关联**：[`docs/design/0005-sdk-worker-spike.md`](../../../docs/design/0005-sdk-worker-spike.md)、[`docs/design/0004-cluster-native-orchestrator.md`](../../../docs/design/0004-cluster-native-orchestrator.md)。

## 方法

- 运行时：`@deepseek-ai/dsh@0.2.2-rc.3` + `@deepseek-ai/dsh-sdk-client@0.2.2-rc.3`，`sdk` profile，独立 `dshHome`（`artifacts/spike-sdk/dsh-home`）；
- 默认路由：`deepseek-official` / `deepseek-v4-flash`；`approvalRequests: true`，`onUserQuestion` 由 orchestrator 回答；
- 脚本：`artifacts/spike-sdk/n0.mjs`（临时）；
- 结果文件：[`n0-summary.json`](n0-summary.json)；原始事件流 `artifacts/spike-sdk/out/n0-events.jsonl`（562 行）。

## 结果

| 阶段 | 测试 | 结果 | 数据 |
|---|---|---|---|
| A | 3 个独立 session 并发 | **pass** | 3 个不同 session id；各自 cwd 不同；finals A-OK/B-OK/C-OK；总 1438 ms |
| B | 空闲 session 再唤醒 | **pass** | 同一 session 追加 `WAKE-OK`，1482 ms |
| C | 工具执行 + 独立 cwd | **pass** | `proof.txt` 在 `workspaces/agent-b` 生成；final `WROTE` |
| D | orchestrator 回答 ask_user_question | **pass** | 1 次 user question，选择 A，final `A` |
| E | 3 个 session 串行（对照） | **pass** | 总 3589 ms（并发 1438 ms，约 2.5× 重叠） |
| F | 6 个 session 并发 | **pass** | 6/6 成功，2208 ms，0 error |
| G | 持久化后恢复 | **pass** | 恢复 phase-A session，cwd 保留，final `RESUME-OK` |

事件流（S5）：562 行通知/事件，含 `turn/start`、`step/start`、`tool/call`、`tool/result`、`assistant/message`、`turn/end`；16 个 turn、18 个 step、2 次 tool 调用。

## 限制 / 未验证

- **approval 未触发**：测试里没有需要审批的操作；`onRequest` 路径已接好但未实测。
- **资源未量化**：未记录子进程内存/token；6 session 只是可用性下限，不是上限结论。
- **单 runtime**：所有 session 共用一个 DSH runtime 进程；未测多进程池。
- **模型路由固定**：只测 `deepseek-official` / `deepseek-v4-flash`；其他 provider/模型需另测。
- **测试 key 未入库**：由环境变量传入，未写入仓库。
