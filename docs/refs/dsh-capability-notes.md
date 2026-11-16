# DSH 插件能力核对（静态，C1–C10）

> **用途**：基于 DSH 官方源码（`.refs/dsh` @ `39163dd`，2026-11-13）核对 Chorus 能力清单 C1–C10 的扩展点是否存在、边界在哪；为能力 spike 提供静态证据与动态验证重点。
> **目标读者**：Lead、spike 执行者、架构决策者。
> **关联**：[`../design/0003-capability-spike.md`](../design/0003-capability-spike.md)（spike 方案）、[`../reference/architecture.md`](../reference/architecture.md)、[`README.md`](README.md)（DSH 源码参考入口）。

## 结论摘要

DSH 官方架构是 **all-plugin Cordis harness**：agent loop、session log、tool registry 本身都是插件，「新行为挂 documented extension point」。因此 **A（插件）在能力上并非先天不可行**；真正的风险集中在三处：

1. **UI 上限**：Client 插件只能注册 slot / ConversationNode，明确「不得替换 app root 或追加第二个应用」；IDE 级工作台可能需要 C（自建壳）；
2. **替换深度**：替换 agent loop / 团队服务可行但成本高，且要跟随上游 pre-stable API；
3. **平台能力假设**：调度、注入、事件、存储都有扩展点，但「是否满足 Chorus 的语义」需要动态验证（spike），不能只看文档。

**静态判定**：C1–C9 均有明确扩展点（C7 受限）；C10 可行但成本高、非必须。建议 spike 重点验证 C5/C6/C7/C9。

## 逐项核对

### C1 插件/bundle 安装、激活、卸载 — 有扩展点

- bundle = `package.json` 声明 `dsh.bundle.patch`，patch 插入插件行；Host-only bundle 无需依赖/构建（`.refs/dsh/packages/preset/agent-preset/skills/dsh-doc/references/host-plugin.md`）。
- 树外 bundle 通过 `dsh plugin --profile <name> add <package>` 安装；Plugin Manager / `plugin_manager` 工具可安装本地目录（同上；`plugin-development.md`）。
- 已确认：profile 是「有序 bundle + patch」组合；`desktop`/`web` 等 profile 独立，因此可用一次性 profile 做 spike。

### C2 订阅会话/工具/轮次事件并落盘 — 有扩展点

- 架构文档列出事件三域与 `agent/*`、`tools/*`、`turn/*`、`step/*`、`session/*` 等事件；`agent/pre-step`、`agent/request`、`llm/stream`、`tools/*` 是 waterfall（`.refs/dsh/docs/architecture.md` 事件段）。
- 插件通过 Cordis `ctx.on(...)` 注册监听并用 `ctx.effect` 管理清理（`host-plugin.md`：registrations are effects）。
- Session 事件可由投影读取；插件的 Host 侧可写自己的 JSONL（文件/存储域）。

### C3 向下一轮注入上下文 — 有扩展点

- 架构扩展点表：「Add model-facing context → call `agent.inject()`; it lands in the next admitted request」（`.refs/dsh/docs/architecture.md` §Where new behavior goes）。
- 约束：模型可见 ⟺ 已记录（model-visible means logged）；新增模型可见输入需要 session event（同文档）。

### C4 拦截/改写 `agent/pre-step` 或工具调用 — 有扩展点

- `agent/pre-step` 是 waterfall，listener 必须调用 `next()`；可 accept/rewrite/reject claimed messages（`docs/architecture.md` 事件段）。
- 工具执行有 `tools/*` 事件；tool 注册在 `ctx.tools`，其 schema 进入 prompt assembly。
- 风险：waterfall 顺序与短路语义需要实测；工具拦截是否足够做「门禁」需验证。

### C5 后台任务与周期调度 — 有扩展点（需实测）

- `ctx.jobs` 管理后台任务（扩展点表）；`schedule` 服务有完整管理 API：`create({ title, prompt, timing, target })`，支持 `after/at/every/daily/weekly/cron/rrule`，任务持久化并可在重启后投递（`.refs/dsh/packages/schedule/schedule/README.md`）。
- 注意：Schedule 的语义是「按时间把 instruction 投递到会话」，不是通用 cron 执行器；若 Chorus 需要「空闲时扫描任务板 / 刷新痕迹」，要么用插件自身 timer（Cordis 插件在 Host 进程内），要么用 `ctx.jobs`，要么用 Schedule 投递一条系统指令。三者的可靠性/持久性不同，spike 必须实测。
- 已知约束（来自方法包）：无调度器时周期动作挂 Lead 流程；A 若成立，可把周期动作做成 Host 插件 timer，但需要验证 Host 生命周期与重启恢复。

### C6 自建团队语义：创建/唤醒/退役子会话、消息、任务板 — 有扩展点

- `dsh-subagent` 服务提供 `startActivation({ provider, label, name?, prompt, parent, signal, delivery })`，返回 `childId/name/messageId/result/dispose`；支持本地/外部 provider、命名、cold resume、`sendMessage()`、`listDescendants()`、`interruptAgent`（`.refs/dsh/packages/subagent/subagent/README.md`）。
- 现有 Agent Teams 就是该服务上的插件：`dsh-agent-team` 提供任务板 CAS 与 projection，`dsh-tool-agent-team` 提供四个工具（`.refs/dsh/packages/team/agent-team/README.md`、`tool-agent-team/README.md`）。
- 因此**可以**写自己的团队服务/工具/任务板；但要自己承担：树身份、消息路由、冷恢复、容量上限、权限、持久化。成本高于「复用现有 team 服务」。
- 现有实现的已知限制（可能解释「完全不能用」）：不做隔离工作目录、不跨进程协调、不自动释放 owner、无 mailbox timeline、面板不能 spawn/rename/interrupt（`agent-team` 与 `ui-agent-team` README 的 Known Limitations）。

### C7 自定义 UI：任务板 / 指标面板 / 拓扑视图 — 有扩展点但受限

- Client 插件通过 `ctx.slots.register` / `ConversationNodeDefinition` 注册；slot 名称是 `<domain>.<entry>.<hole>`，由父组件声明 children（`.refs/dsh/packages/client/AGENTS.md`、`docs/subsystems/slots.md`）。
- 现有 `client-ui-agent-team` 在对话 header 注册「Shared tasks」面板，证明任务板类面板可行；但面板是只读、无 mutation 控件（该 README Known Limitations）。
- **硬边界**：UI 插件「不得替换 app root 或追加第二个应用」（`references/ui-plugin.md`）。IDE 级工作台（自有编辑器/多面板/自有导航）很可能超出 slot 组合能力，属于 A 的真实风险点。

### C8 持久化 + 重启恢复 — 有扩展点

- 扩展 `SessionEventMap` 增加 durable session state，并从 log 渲染/重放（扩展点表；`docs/session-format-status.md` 约束版本）。
- 也可使用 storage domain（Schedule README 展示了 `u_schedule_tasks` 与 `schedule.json` 的持久化模式）或插件自有文件。
- 约束：session format pre-stable，升级需迁移；插件自有存储需自己处理版本与恢复。

### C9 替换或并行挂载自有 team service / 工具集 — 有扩展点

- all-plugin：插件行可按 id 覆盖/禁用；`dsh-agent-team` 的 `src/index.ts` 就是注册 `ctx.agentTeams` 服务的插件。
- 可禁用现有 `agent-team` 行、插入自有服务/工具（新工具名或复用）——但 profile patch 的覆盖语义与依赖关系（subagent、session-projection）需实测。
- 风险：替换现有团队服务后，现有 UI（ui-agent-team）与工具会失效/冲突；需要成对替换或并存策略。

### C10 替换 agent loop（可选） — 有扩展点但成本高

- 架构文档称 agent loop 本身是插件（`ctx.agentLoop`），可由配置替换；但这是最重的扩展点，涉及 request 组装、prompt admission、tool 结果、取消与持久化。
- 非 must-have：Chorus 的机制多数可通过事件 + 注入 + 自有服务实现；只有「必须改变对话流程」时才需要 C10。

## 对照 Chorus 机制

| 机制 | 依赖能力 | 静态判断 |
|---|---|---|
| M2 指标 | C2 + C8 | 有扩展点；关键是事件完整性 |
| M3 痕迹 | C3 + C8 | 有扩展点；注入预算/命中记录需自建 |
| M1 自组织 | C6 + 事件 + 调度 | 有扩展点；CAS/心跳/释放需自建 |
| M4 共识 | C4 + C6 + C7 | 评审=任务+verdict 可做；UI 受限 |
| M5 策略 | 配置文件 + 实验日志 | 不依赖宿主能力 |
| M6 拓扑 | C6 消息 + 分组 | 子代理消息可做；跨进程/分组需自建 |

## 动态验证重点（给 spike）

1. **C5 调度**：插件 timer 在 Host 空闲/重启后的行为；`ctx.jobs` 与 `schedule` 的差异；
2. **C6 团队**：用 `startActivation` 创建两个子代理、发消息、冷恢复、写自定义任务文件；验证现有 team 服务能否被禁用；
3. **C7 UI**：注册一个只读任务板面板，确认能读自有数据；再评估多面板/工作台是否可行；
4. **C3/C4**：注入与拦截在真实模型轮次中是否生效（需要一次真实会话/API key）；
5. **C9**：profile patch 禁用现有 team 行是否干净、是否影响 UI/工具。

## 引用纪律

- 本文所有结论来自 `.refs/dsh` 的文档/README，未做运行验证；**动态结论以 spike 证据为准**。
- 引用 DSH 源码时写「`.refs/dsh/<path>` + commit `39163dd`」；不把源码推测当本项目事实。
