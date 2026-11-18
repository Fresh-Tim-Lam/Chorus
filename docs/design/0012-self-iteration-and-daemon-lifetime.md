# 自举迭代时的壳/daemon/Agent 生命周期

> **状态**：提议（2026-11-18），待 S3-3b 实现。
> **用途**：回答“团队搬到 Chorus 上自举开发后，重建/重启桌面壳会不会中断团队 Agent”，并规定后续拆分顺序。
> **目标读者**：用户、Lead、daemon/runtime owner、后续任务团队。
> **关联**：[`0010-mvp-shell-and-resident-workspace.md`](0010-mvp-shell-and-resident-workspace.md)、[`0004-cluster-native-orchestrator.md`](0004-cluster-native-orchestrator.md)、[`../arch/chorus.cvn.yaml`](../../arch/chorus.cvn.yaml)、[`../../todo/decisions.md`](../../todo/decisions.md) D-035/D-036。

## 1. 问题

自举迭代意味着：**开发 Chorus 的团队本身运行在 Chorus 里**。如果团队 Agent、runtime、任务队列都住在 Electron 壳内，那么“改代码 → 重建壳 → 重启”会杀掉正在执行任务的 Agent，形成“改自己时把自己中断”的死锁。

当前 S3-3a 仍是过渡形态：dev server + command dispatcher 在 Electron 主进程内，Lead runtime 是壳内子进程。因此：

- 重启**开发团队外部**的 DSH 宿主：不影响 Chorus 壳；
- 重启**Chorus 壳**：会中断壳内正在跑的 Chorus 派发；
- 未来 6 角色迁入 Chorus 后，若仍住壳内，壳重启就会中断团队本身。

## 2. 不变原则

1. **UI 可随时死，团队不能死**：Electron 壳只是客户端；不得持有唯一 Agent 会话或唯一任务状态。
2. **Agent 与更新目标分离**：执行“替换 runtime/daemon”的 Agent，不能运行在即将被替换的进程里；至少保留一个稳定的 bootstrap/监督层。
3. **状态先落盘，再执行**：command/task 的 pending/running/completed 必须 append-only 可恢复；中断不能变成丢失。
4. **重启是计划行为**：先 drain/checkpoint，再切换；不允许 `kill -9` 后假装没发生。
5. **双实例/可回滚**：新版本在 staging 启动并通过健康检查后，才切换流量；失败回滚旧 generation。

## 3. 目标拓扑

```text
┌───────────────────────────── Windows / 用户桌面 ─────────────────────────────┐
│                                                                              │
│  Chorus Shell (Electron)          Bootstrap Supervisor (极小、稳定)            │
│  - 五屏 UI / 本地渲染             - chorusd 的启动/健康/升级/回滚               │
│  - 可随时重启，不持有 Agent       - 不参与日常业务，不随 UI 更新                 │
│           │ HTTP                         │ 监督/切换                            │
│           ▼                              ▼                                     │
│  ┌─────────────────────── chorusd generations ──────────────────────────┐     │
│  │  Generation A (running)        Generation B (staging → switch)       │     │
│  │  - workspace API / task queue   - 新构建产物，独立端口/目录            │     │
│  │  - agent session supervisor     - 通过 health + parity 后接管          │     │
│  │  - DSH worker pool              - 旧 generation drain 后退出            │     │
│  └──────────────────────────────────────────────────────────────────────┘     │
│           │ spawn                                                             │
│           ▼                                                                   │
│  DSH worker processes (one durable session per role; resumeSession on restart) │
└──────────────────────────────────────────────────────────────────────────────┘
```

- **Shell** 不写任务状态、不直接持有 runtime；只发 API 和展示。
- **chorusd** 是独立 Node 进程，拥有 workspace/queue/session；可被 supervisor 替换。
- **Supervisor** 只做进程生命周期与切换，逻辑尽量小；它自身升级时保留外部 fallback（DSH 宿主或手动恢复）。
- **Worker** 是每个角色的 DSH session 子进程；daemon 重启后通过持久 session id 恢复，不要求进程永不退出。

## 4. 更新流程（S3-3b 起）

1. **构建 staging**：在独立目录构建新 generation；不改 running 的 `dist`；
2. **启动 B**：B 监听备用端口/使用独立 `DSH_HOME`，跑 `health` + workspace 只读 parity；
3. **drain A**：停止接受新 command；等待 running turn 到 checkpoint/超时；超时的 command 标 `interrupted`；
4. **切换**：supervisor 把 shell API 路由/端口指向 B；B 从持久队列恢复 pending/interrupted；
5. **收尾**：A 的 session 记录保留；A 退出；B 接管 worker/resume；
6. **失败回滚**：B 健康失败则保持 A；B 清理；记录事件，不删除旧 generation。

**Agent 不中断的保证**：
- UI 重启：只换 shell，daemon/worker 不变 → 零中断；
- daemon 更新：worker 先 checkpoint，B 接管后 resume；中断的 turn 重试——任务不丢，但正在生成的 token 可能重来；
- 更新 **worker 自己** 的代码：worker 进程可滚动重启，session 恢复；不能更新 supervisor 的时刻由外部/双实例保证。

## 5. 自举迁移的分阶段策略

1. **S3-3b-1**：拆出独立 `chorusd`（壳变客户端），先不迁团队；验证壳重启不影响 daemon；
2. **S3-3b-2**：持久任务/command 队列 + interrupted 状态 + graceful drain；
3. **S3-3b-3**：6 角色 session 与 `resumeSession`；双实例切换测试；
4. **S3-3b-4**：团队迁移 **shadow/dual-run**：DSH 宿主团队与 Chorus 团队并存，健康后再切；
5. **S3-3b-5**：才允许团队在 Chorus 内自举；执行“升级自己”的任务由 supervisor/外部 Lead 保底。

**在 3 完成前，不把当前开发团队搬进 Chorus 壳**；当前团队继续在 DSH 宿主迭代，不受壳重启影响。

## 6. 验收

- 壳关闭/重启：daemon 进程和 6 个 worker session 存活（进程/health 证据）；
- daemon 重启：running command 变 `interrupted` 不丢；重启后 pending/interrupted 可重试；session id 可 resume；
- 双实例：A→B 切换成功，B health/parity 通过；B 失败时 A 继续；
- 没有任何“Agent 被 UI 生命周期直接杀死”的路径；
- 自举演练：在 A 上运行一个“构建并切换 B”的任务，完成切换后再由 A/B 继续任务，且写操作有审计。
