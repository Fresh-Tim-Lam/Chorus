# src/runtime/ — 宿主接入层（S3-3a 单 Lead 只读 session + S3-3c 单 worker 切片 + D28 pool 底座）

> **用途**：把 Chorus 的「命令 → 真实执行」接到 DSH runtime：构造单个 Lead session、跑单轮、回收子进程，并把结果落盘给 daemon/UI 消费。**S3-3a 强制只读沙箱（P0 修复）**：用户命令不能执行 shell 或写工作区文件；**S3-3c 单 worker 垂直切片**：一条消息先由快 leader（现有 Lead session）路由，answer 直接回答或 delegate 给一个独立 worker session（不覆盖 lead-session），不再需要 Lead 手工中继；**D28 pool 底座**只读冻结 roster 并提供 6 角色 session 适配器，但未接 UI / 命令派发，未启用真实调度。
> **目标读者**：runtime owner、daemon/UI 实现者、S3-3b 实现者、审计者。
> **关联文档**：[`../../docs/design/0004-cluster-native-orchestrator.md`](../../docs/design/0004-cluster-native-orchestrator.md)、[`../../docs/design/0005-sdk-worker-spike.md`](../../docs/design/0005-sdk-worker-spike.md)、[`../../docs/migration/dsh-transition-2026-11-18/session-rebuild-plan.md`](../../docs/migration/dsh-transition-2026-11-18/session-rebuild-plan.md)、[`../daemon/README.md`](../daemon/README.md)（API 契约）。

## 职责

- [`dsh-runtime.ts`](session/dsh-runtime.ts)：`DshRuntime.runLeadTurn(prompt, options)` 用 `@deepseek-ai/dsh-sdk-client` 的 `DeepSeekHarness` 起 `profile=sdk` 的 dsh runtime（provider `deepseek-official` / model `deepseek-v4-flash` / maxTokens **4096**（S3-3c 由 1024 提升，避免总结类命令被 max-tokens 截断）/ `dshHome=.chorus/runtime/dsh-home`），单轮返回 `{finalResponse, finishReason, sessionId, durationMs, events, notifications, resumed, resumeReason}`；**强制子进程 `DSH_PERMISSION_MODE=read-only` 并清洗宿主继承的危险模式（danger-full-access/workspace-write 不透传）**，**Electron 宿主自动加 `ELECTRON_RUN_AS_NODE=1`**（fix2：SDK 用 `process.execPath=electron.exe` spawn，必须让子进程以 Node 模式跑 dsh bin），`getInfo()` 返回 `permissionMode/hostPermissionMode/electronHost/electronRunAsNode` 供审计；提供超时、错误分类（timeout/auth/protocol/runtime-exit/dependency）、`close()` 回收；key 只从进程环境或仓库根 `.env` 读取，不打印/不落日志（错误信息统一 redact）；
- [`lead-session.ts`](session/lead-session.ts)：**S3-3b-2 Lead session 持久恢复**——成功一轮后原子写 `.chorus/runtime/lead-session.json`（`chorus/lead-session/v1`：sessionId/updatedAt/dshHome）；下一轮先 `harness.resumeSession(savedId)` + `session.run(prompt)`，resume 失败 fallback 新 session 并如实返回 `resumed=false/reason`（不伪造上下文）；
- [`runtime-errors.ts`](session/runtime-errors.ts)：`DshRuntimeError` / 错误分类 / key 脱敏纯函数（从 dsh-runtime 拆出，供 session/超时逻辑共用）；
- [`runtime-env.ts`](session/runtime-env.ts)：子进程 env 纯函数策略（只读强制 + 宿主危险模式清洗 + Electron run-as-node 追加；测试可直接单测，不依赖真实 SDK）；
- [`command-dispatcher.ts`](dispatch/command-dispatcher.ts)：从 `.chorus/commands.jsonl` 只读取 pending 命令 → 单个 Lead runtime 执行 → 写 append-only `.chorus/command-results.jsonl`（running/completed/failed，completed 记录带 `resumed/resumeReason`）；支持可选 `promptBuilder`（S3-3c：daemon 注入 ≤4KB 只读工作区简报 + 只读单轮指令；未注入时原样透传，测试 fake 不受影响）；幂等（running/completed 不重复执行）、**failed 可重试**（追加 attempt+1 的新记录，历史行保留）、单 Lead session（同时只允许一条在跑）、失败不伪造 result；
- [`command-results.ts`](dispatch/command-results.ts)：结果日志的锁内追加与容错读取（last-write-wins），供 dispatcher 与 daemon 共用。
- [`fast-leader.ts`](slice/fast-leader.ts)：**S3-3c 快 leader 路由**——`buildFastLeaderPrompt(commandText, briefText)` 要求只输出严格 JSON `{route:"answer"|"delegate", task, reply, slowReview?, slowQuestion?}`；`parseFastLeaderDecision()` 容忍 code fence/前后噪声，无法可靠解析或 answer 为空时 **fallback=delegate（task=用户原文）并标记 fallback**，不把解析失败当成功 answer；`slowReview` 缺省/非法值按 false，只在 delegate 有效；
- [`slow-leader.ts`](slice/slow-leader.ts)：**S3-3c 慢 leader 按需审查（非审批）**——快 leader 判定高影响/信息不足/冲突/不可逆/安全/架构/多角色时，worker 前调用一次独立慢 leader；只产出假设/风险与反例/替代方案/需补证据/建议（prompt 要求≤400 字、不批准/不拒绝/不中转/不派 worker），输出含 `SLOW_REVIEW_DISSENT: yes|no`；独立 `.chorus/runtime/slow-leader-session.json`；失败默认继续 worker，但结果/事件明确标注未完成，不伪造审查成功；错误脱敏；
- [`worker-prompt.ts`](slice/worker-prompt.ts)：worker prompt（角色说明 + 单任务 + 只读/不越权 + 简洁结果；worker 不直接对用户）；S3-3c 可选注入「慢 leader 非审批意见/失败说明」，慢 leader 不是审批门；
- [`slice-events.ts`](slice/slice-events.ts)：append-only `.chorus/runtime/slice-events.jsonl`（锁内追加，`chorus/runtime-slice-events/v1`），事件 `slice.started`/`fast-leader.completed`/`slow-leader.started|completed|failed|skipped`/`worker.started`/`worker.completed`/`slice.completed`/`slice.failed`；只记录 commandId/phase/route/durationMs/sessionId/dissent/reason/脱敏 error，不写 key/完整 prompt；写入失败抛错（不得伪造成功）；
- [`runtime-slice.ts`](slice/runtime-slice.ts)：**S3-3c 单 worker 垂直切片**——`runSlice(command, options)`：快 leader（现有 LeadRuntime/Lead session）→ answer 直接 completed；delegate 用独立 `DshRuntime` + `.chorus/runtime/worker-session.json` 跑单 worker → 人话结果（fast reply + 执行结果）；`slowReview=true` 时 worker 前跑一次独立慢 leader，意见作为非审批上下文注入 worker，异议/风险/失败标注到最终结果与 `CommandResultRecord.slowReview/slowLeaderStatus/slowLeaderDissent`；两个（必要时三个）runtime 都 close；失败/空结果/事件写入失败都 fail 不伪造 completed；`createSliceTurnExecutor()` 供 daemon 注入 dispatcher。
- [`command-store.ts`](dispatch/command-store.ts)：append-only `.chorus/commands.jsonl` 命令存储（B3 从 daemon 移入 runtime/dispatch）；`jsonl.ts` 容错读取同目录。
- [`runtime-queue.ts`](dispatch/runtime-queue.ts)：**S3-3c runtime 队列**——只管理 `channel="runtime"` 命令，按 C-id 顺序队列、单 worker 串行；busy 时入队而非拒绝；dispatcher `onSettled` 后自动 pump；failed 不自动重试；`recover()` 只恢复无结果的 runtime 命令（legacy/interrupted/completed/failed 不重跑）；状态从 commands+results 派生，不建易失队列文件。
- [`decision-client.ts`](decision/decision-client.ts)：**S3-3d agent 侧 Decision client**——HTTP create/list/get/wait/cancel；故意不提供 resolve（agent 不能拍板）；wait 超时明确返回“等待用户决策（未批准）”，不伪造批准；`describeDecisionWait`/`createAndWaitDecision` 给 worker/agent 接续用。

## 边界

- 不建 6 角色 session、不做任务团队编排（S3-3b）；不迁移 DSH active sessions；
- **S3-3c 只做单 worker**：不做多 worker/任务级重试策略/UI 框架；新自动路径仅 `POST /api/runtime/messages`（channel=runtime 队列），`POST /api/commands` + 手工 `/dispatch` 保持旧单 Lead 行为（executeTurn 不传）；队列只认 `channel="runtime"`，legacy 不自动执行；
- **S3-3c 慢 leader 按需审查**：默认不触发；只有快 leader 判定高影响/信息不足/冲突/不可逆/安全/架构/多角色才请求一次；慢 leader 给反题/风险/替代/证据/建议，**不是审批门、不中转、不派 worker**；失败默认继续 worker，但结果必须明确“慢 leader 未完成/失败”，不伪造；不做多 worker/角色扩展。
- worker 用独立 session 文件，不能覆盖 `lead-session.json`；慢 leader 用独立 `slow-leader-session.json`；所有启动的 runtime 都必须 close；
- 不实现 UI/HTTP：daemon 负责 API（`POST /api/commands/:id/dispatch`、`GET /api/commands` 合并状态、`POST /api/runtime/messages` 自动切片），renderer 负责按钮/轮询；
- **S3-3d 决策边界**：agent 侧 `decision-client.ts` 只能 create/list/get/wait/cancel，**不提供 resolve**；等待超时明确“未批准”，不自动续跑/不伪造拍板；不实现多决策投票/审批流/自动 defaultAction。
- 不改 `.chorus/commands.jsonl`（只读），不修改任务板/工作区；
- **只读边界（S3-3a P0）**：子进程固定 `DSH_PERMISSION_MODE=read-only`（dsh-base sandbox-policy 读取），shell/写文件类工具会被 dsh sandbox 拦截；拦截时模型回复文本（如 `CHORUS_READONLY_BLOCKED`）落为 result，命令状态仍可能是 `completed`——UI/调用方必须按文本判断“被拦截”，不能把 completed 当成功（S3-3b 增加 denied 语义）；
- **无审批流**：S3-3a 未启用 `approvalRequests`/审批 UI，因此只允许纯文本无副作用命令；S3-3b 若需要工具能力，必须先实现审批 answerer/更细沙箱，不能依赖 prompt 约束。
- 不在日志/报告/异常里输出 API key。

## 依赖

- 上游（npm 根依赖，exact 同版本）：`@deepseek-ai/dsh@0.2.2-rc.4`、`@deepseek-ai/dsh-sdk-client@0.2.2-rc.4`；
- 上游（文件）：`src/contracts/daemon-api.ts`（命令/任务 DTO）、`src/contracts/decision/`（decision 协议/纯校验）；`.chorus/commands.jsonl`（命令，含可选 channel）、`.env` 或 `DEEPSEEK_API_KEY`（凭据，只读）、`.chorus/runtime/dsh-home`（隔离 dsh home，gitignored）、`.chorus/runtime/lead-session.json`（快 leader sessionId，gitignored）、`.chorus/runtime/worker-session.json` + `slow-leader-session.json` + `slice-events.jsonl`（S3-3c，gitignored）；
- 下游：`src/daemon/api.ts`（派发 API 与状态合并）、`src/daemon/`（drain/停止时读取结果）、`src/desktop/renderer/`（Command 屏）、S3-3b-3 多角色 session 扩展。

## 设计取舍

- **SDK 懒加载 + 可注入 harness**：默认动态 `import('@deepseek-ai/dsh-sdk-client')`，测试用 fake harness/runtime，避免单测碰真实模型；
- **Electron 宿主兼容（fix2）**：SDK 的 `installedDshNodeLaunch()` 固定用 `process.execPath` spawn 运行时；Electron 主进程的 `process.execPath` 是 `electron.exe`，因此仅 Electron 宿主在子进程 env 注入 `ELECTRON_RUN_AS_NODE=1`，让 electron.exe 以 Node 模式执行 dsh bin（普通 Node 宿主不注入）；不采用「另找系统 node」方案，避免环境依赖但需信任 electron.exe 的 run-as-node 语义；
- **权限模式只由本模块决定**：`runtime-env.ts` 以 `{...宿主 env, DSH_PERMISSION_MODE: 'read-only'}` 构造子进程 env——宿主即使带 `danger-full-access`/`workspace-write` 也会被覆盖，绝不透传；`DSH_PERMISSION_MODE` 是 dsh-base `cordis.patch.yml` 的 sandbox-policy 输入（未设置时默认 `workspace-write`，会允许写文件，因此必须显式覆盖）；
- **每次派发独立 runtime**：保证 dsh 子进程必退出（证据要求）；**S3-3b-2 起跨命令/daemon 重启用持久 Lead session 恢复上下文**（`.chorus/runtime/lead-session.json` + `resumeSession`），resume 失败 fallback 新 session 且 `resumed=false/reason` 如实落盘，不假装记住；
- **append-only 结果日志 + 锁内抢占**：running 先落盘，并发/重复派发以 409 拒绝，崩溃后留下 running 记录可审计（daemon 启动恢复标 interrupted；不伪成功）；
- **单 Lead session 串行**：dispatcher 用 `runtime-busy` 拒绝并发执行，避免同一时刻起多个 Lead session。
- **S3-3c 单 worker 切片**：快 leader 只做一次 JSON 路由（复用现有 Lead session，不新造角色）；delegate 时 worker 用独立 session 文件、只执行一个任务；人话结果由 fast reply + worker 结果组成；事件写 append-only 文件供审计，失败不伪装成功。旧手工路径不传 `executeTurn`，行为不变。

## 约束

- 文件 ≤300 行；不打印 key；`close()` 必须执行，dsh 进程不得残留；
- 根依赖 dsh 与 SDK 必须 exact 同版本（SDK 默认解析同版本 dsh）；升级需重跑 spike 验证；
- npm 11 阻断的生命周期脚本（subprocess-local/node-pty/koffi 等）暂未启用：纯文本单轮可用，S3-3b 用 shell/tool 前必须评估/批准；
- 已知限制：单轮无上下文、无审批、无并发、无重试；dshHome 状态可清理；失败只落 error 类别/消息（已 redact）；S3-3c 只有单 worker + FIFO 队列；慢 leader 为可选单次审查（默认不触发、失败不阻断、无审批语义/无角色扩展）；failed 不自动重试（人工重发新命令）；
- 真实证据：`artifacts/s3-lead/readonly-report.json`（危险宿主 env 被覆盖、写文件命令被拦截且 marker 不存在、只读下普通回复仍 completed）。

## 子文件夹（B3 已迁入，task-98）

B3 已按审计目标树纯移动，runtime 根无常驻源码。

- [`session/`](session/README.md)：DSH 会话/lead session/环境/错误适配。
- [`dispatch/`](dispatch/README.md)：命令派发、结果、runtime 队列、command-store/jsonl。
- [`queue/`](queue/README.md)：语义索引；实现归 `dispatch/runtime-queue.ts`，不单独分队列。
- [`slice/`](slice/README.md)：单 worker 切片编排与提示词。
- [`decision/`](decision/README.md)：agent 侧 decision client。
- [`pool/`](pool/README.md)：D28 六角色 worker pool 底座（只读 roster / 独立 sessionFile / 复用与关闭）。
