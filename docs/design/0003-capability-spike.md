# 能力 spike（D）：判定 Chorus 能否做成 DSH 插件

> **用途**：用最小成本验证「Chorus 作为 DSH 插件/bundle」是否成立；产出 pass/fail 证据表，决定 A（插件）/ C（SDK 新壳）/ B（fork）。
> **目标读者**：Lead、用户、spike 执行者。
> **关联**：[`0002-output-form-spike-first.md`](0002-output-form-spike-first.md)（ADR）、[`../reference/architecture.md`](../reference/architecture.md)、[`../refs/README.md`](../refs/README.md)（DSH 源码参考）、[`../../todo/plan.md`](../../todo/plan.md)。

## 1. 前提与边界

- 参考源码：`.refs/dsh`（官方 `deepseek-harness`，commit `39163dd`，2026-11-13）；查阅入口见 `../refs/README.md`；
- 不触碰用户正在使用的 `desktop` profile；spike 使用一次性 profile（名称暂定 `chorus-spike`）；
- spike 代码放 `artifacts/spike/`（临时产物，不提交）；结论与证据写本文件；
- 只验证能力，不写正式实现；不把「安装成功」当成「能力成立」；
- 每个结论必须附证据：命令、输出、文件路径、会话 id / 截图。

## 2. must-have 能力清单（待用户确认）

| ID | 能力 | 为什么是 must-have | 判定 |
|---|---|---|---|
| C1 | 插件/bundle 安装、激活、卸载 | 一切前提 | pass / fail |
| C2 | 订阅会话/工具/轮次事件并落盘 | G 指标与审计的数据源 | pass / fail |
| C3 | 向下一轮注入上下文（痕迹/记忆） | M3 与跨会话交接 | pass / fail |
| C4 | 拦截/改写 `agent/pre-step` 或工具调用 | 评审门禁、策略更新 | pass / fail |
| C5 | 后台任务与周期调度（心跳/饿死扫描） | M1 stale SLA、指标采集 | pass / fail |
| C6 | 自建团队语义：创建/唤醒/退役子会话、消息、任务板 | 替代现有 Agent Teams | pass / fail |
| C7 | 自定义 UI：任务板 / 指标面板 / 拓扑视图 | 自用可用性 | pass / fail |
| C8 | 持久化 + 重启恢复（自定义 SessionEventMap 或独立存储） | 任务板/指标不丢 | pass / fail |
| C9 | 替换或并行挂载自有 team service / 工具集 | 真正替代现有实现 | pass / fail |
| C10 | 替换 agent loop（可选，nice-to-have） | 若需完全控制对话流 | pass / fail |

> C10 不是 must-have：DSH 架构称 loop 可替换，但成本高；只有 C4/C5/C9 不足时才需要。

## 3. 测试矩阵与方法

| ID | 方法 | 证据 | pass 判据 | fail 信号 |
|---|---|---|---|---|
| C1 | 构造最小 bundle（`package.json` + `dsh.bundle.patch` + `index.js`），安装进 `chorus-spike` profile | 安装返回、Plugins 行、日志 | 插件行启用且能力可观察 | 无法安装 / 行不激活 |
| C2 | 插件在 `apply` 中 `ctx.on(...)` 订阅事件，写 `artifacts/spike/events.jsonl` | 事件文件行数、字段 | 能拿到轮次/工具事件并落盘 | 只有日志无事件 / 无权限 |
| C3 | 通过 `agent.inject()` 注入带标记的上下文，检查下一轮模型请求/session log | session log / 快照 | 标记出现在下一轮请求 | 注入被吞 / 需改 loop |
| C4 | 监听 `agent/pre-step` 或 `tools/*`，做一次拒绝/改写 | 拒绝结果、session log | 拦截生效且可见 | 事件不触发 / 无法改写 |
| C5 | 注册 `ctx.jobs` 或 `schedule` 周期任务，写心跳文件 | 心跳文件时间序列 | 空闲时也能周期执行 | 必须靠模型轮次驱动 |
| C6 | 插件调用子会话/团队服务：创建一个子 agent、发消息、写自定义任务文件 | 子会话 id、消息、任务文件 | 能跑通最小团队闭环 | 无法创建/唤醒，或只能走现有 team 语义 |
| C7 | 客户端插件注册 slot，渲染一个任务板面板 | 页面截图 / DOM | 面板可见且能读数据 | slot 不足 / 只能装饰 |
| C8 | 插件写自定义持久化（SessionEventMap 或文件），重启后读取 | 重启前后数据 | 数据恢复 | 只能内存态 |
| C9 | 尝试用自有 service 替代/并行 `ctx.agentTeams` | 配置 patch、工具结果 | 可挂载并生效 | 服务不可覆盖 / 冲突 |
| C10 | 用配置替换 `ctx.agentLoop` 为最小 stub（仅验证可挂载） | 启动日志、行为 | 可替换且可回滚 | 只能改源码 |

## 4. 执行步骤（预计 1–2 天）

1. **静态核对（0.5 天）**：读 `.refs/dsh/docs/architecture.md` 的「Where new behavior goes」、`plugin-development.md`、`ui-plugin.md`、`agent-team` 子系统与相关包 README；把每个 C 对应到具体 API/事件/包，写进 §3 的「方法」；
2. **最小 bundle（0.5 天）**：Host-only 插件 + patch + locale/icon；安装到 `chorus-spike`；验证 C1；
3. **动态验证（0.5–1 天）**：按 C2→C9 顺序逐项做，每项留证据；C10 只在必要时做；
4. **结论**：填 §5 表；给出 A/C/B 建议与缺口清单；更新 ADR-0002 状态。

## 5. 结果（待填）

| ID | 结果 | 证据路径 | 备注 |
|---|---|---|---|
| C1 | 未执行 | — | |
| C2 | 未执行 | — | |
| C3 | 未执行 | — | |
| C4 | 未执行 | — | |
| C5 | 未执行 | — | |
| C6 | 未执行 | — | |
| C7 | 未执行 | — | |
| C8 | 未执行 | — | |
| C9 | 未执行 | — | |
| C10 | 未执行 | — | |

## 6. 决策规则（预注册）

- C1 + C2 + C3 + C5 + C6 全部 pass，且 C7 满足自用最低要求 → **采用 A**；
- C1/C2 通过，但 C5/C6/C7 中任一关键项 fail 且无法绕过 → **转向 C**（DSH SDK/headless + 自建壳）；
- C 也无法满足（例如必须改 loop 且 SDK 不暴露）→ 才评估 **B（fork）**，并走单向门确认；
- 任何一项结论都必须有证据；没有证据的「应该可以」记为未验证。

## 7. 风险与对策

| 风险 | 对策 |
|---|---|
| 插件安装需要用户确认 / GUI 操作 | 提前给出安装命令与回滚（禁用/卸载 bundle） |
| 跑模型轮次需要 API key / 真实会话 | C2/C3 用现有会话即可；无 key 时只做静态与非模型事件验证，结论标「未验证」 |
| 污染用户 profile | 只用一次性 `chorus-spike` profile；结束时删除或禁用 |
| spike 代码混入正式仓库 | 代码放 `artifacts/spike/`（gitignore），只把结论写入 docs |
| 结论受单版本影响 | 记录 DSH 版本/commit；结论标注适用范围 |
