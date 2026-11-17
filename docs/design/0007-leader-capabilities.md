# 组织能力与迁移检查表（Leader Capabilities）

> **状态**：检查用（2026-11-17），待用户确认后转 ADR。
> **用途**：回答「B0 到底要保住什么」——不是功能清单，而是把 **Lead 的组织能力**从单一上下文/手工操作外置到 Chorus；并给出 DSH 过渡团队 → Chorus 任务团队的迁移门槛。
> **目标读者**：用户、Lead、DSH 过渡开发团队、后续任务团队。
> **关联**：[`0006-bootstrap-development.md`](0006-bootstrap-development.md)、[`0008-covenant-development-loop.md`](0008-covenant-development-loop.md)、[`../conventions/lexicon.md`](../conventions/lexicon.md)、[`../../src/tasks/task-board.ts`](../../src/tasks/task-board.ts)。

## 1. B0 的设计意图（一句话）

**B0 不是做产品功能，而是做「Lead 的组织能力的外部载体」。**

单人开发真正的问题不是“写代码慢”，而是 Lead 的这些东西只存在于一个上下文里：任务分解、派给谁、写域、上下文、验收、失败恢复、记录。上下文一压缩，这些就丢了。B0 要把它们变成磁盘上的状态和可执行流程，这样换 session、换 agent、换团队都不丢。

所以 B0 的五项能力不是随便选的：

| B0 项 | 保住的 Leader 能力 |
|---|---|
| 持久任务板 | 任务分解、验收定义、写域、派发、状态恢复 |
| 产品化 DSH worker | 把 agent 变成可替换执行器，而不是组织的全部 |
| 研发事件 schema | 记录研发过程（不只基准数据） |
| 上下文 handoff | 长任务的上下文交接，抗 compaction |
| 报告开发视图 | 观察、复盘、验收证据 |

## 2. Lead 组织能力矩阵（当前实现 vs 缺口）

状态：✅ 已有可用实现；🟡 有骨架/局部；❌ 缺失。

| # | Lead 能力 | 具体动作 | Chorus 机制 | 当前状态 | B0/B1 门槛 |
|---|---|---|---|---|---|
| 1 | 任务分解 | 把目标拆成可验收任务；写 acceptance/evidence/依赖 | 任务 schema + 任务板 | 🟡 `src/tasks/task-board.ts` 有 add/claim/complete；无 CLI/持久化 | B0：持久 + CLI |
| 2 | 派发/调度 | 决定谁做、何时做、并发多少；唤醒 idle agent | roster + scheduler + lease/heartbeat | ❌ 只有 benchmark 内确定性 scheduler | B0：lease/heartbeat + 外部唤醒；B1：自动调度 |
| 3 | 权限/写域 | 谁可以写哪些路径；冲突检测 | write_scopes + 冲突检测 | 🟡 任务板有写域字段；benchmark 有告警 | B0：claim 前阻塞 + 冲突事件 |
| 4 | 上下文供给 | 给 agent 任务 brief、架构上下文、历史证据 | task brief + memory cards + traces | ❌ 当前靠 prompt 直塞 | B0：brief 生成；B1：记忆注入 |
| 5 | 上下文交接 | 预算/压缩时换 session，交接状态 | handoff 协议 + 记忆卡 | ❌ | B0：手动触发一次并恢复 |
| 6 | 评审/验收 | 独立评审、verdict、门禁、人类确认 | review 角色 + verdict + gate | 🟡 契约有 review-protocol；无运行时 | B1：至少 1 次真实评审 |
| 7 | 失败恢复 | stall 检测、重试、换人、回滚 | 租约过期 + 重派 + kill switch | ❌ | B0：stall 检测；B1：重派 |
| 8 | 组织记忆 | 决策、失败路径、坑，不靠聊天 | decisions + memory cards + event log | 🟡 文档/决策有；事件未覆盖研发 | B0：研发事件 schema |
| 9 | 观察/复盘 | 看任务、过程、产出、指标 | event log + report | ✅ 运行报告已有 | B0：开发视图 + 研发指标 |
| 10 | 预算/资源 | token/墙钟/并发上限 | runtime config + budgets | 🟡 配置有；未强制 | B0：worker 强制超时/预算 |
| 11 | 权威/身份 | 谁能 spawn/retire、改策略、开单向门 | roster + policy + human gates | ❌ | B1：spawn/retire 记录 |
| 12 | 决策/升级 | 例外裁决、人类 gate、回滚 | policy + escalation | 🟡 文档契约；无运行时 | B1：人工 gate 固定 |

**结论**：12 项里只有 1 项 ✅、6 项 🟡、5 项 ❌。所以现在不能“搬家”，先用 DSH 过渡团队开发 MVP，同时把 B0 的这些能力补上。

## 3. 不照搬 DSH 的具体含义

| DSH Agent Teams 的做法 | Chorus 不照搬的原因 | Chorus 的做法 |
|---|---|---|
| 单根会话 + subagent 树 | 组织结构被宿主树绑定；层级浅 | 任务团队由 roster/roles 定义，session 只是 worker |
| `maxActiveSubagents=8` / `maxDepth=1` | cap 与深度是宿主参数，不是组织模型 | Chorus 自己调度并发/层级/生态位 |
| 任务变更不唤醒 idle agent | 自发性差 | 调度器主动 wake + lease |
| 不自动释放 owner | 幽灵 owner | lease/heartbeat 过期释放 |
| 任务板只读 | 无法作为组织契约 | Chorus 任务板可写 + 事件化 |
| 无独立 cwd | 写域冲突 | 每 agent 独立 workspace + write_scopes |
| 宿主 UI 即组织视图 | 视图绑定宿主 | Chorus 报告/未来 UI 从事件生成 |

**DSH 在过渡期的角色**：只做 agent 执行器（session 运行时）。组织语义（角色、任务、写域、验收、记录）必须由 Chorus 的账本/事件/报告承载，哪怕调度暂时是手工的。

## 4. DSH 过渡开发团队（现在 → MVP）

| 角色 | 人数 | 职责 | 写域 |
|---|---|---|---|
| Lead（我） | 1 | 分解、派发、验收、记录、人类接口 | `team/`、`todo/`、`docs/`（`docs/working/` 除外）、`.chorus/` |
| Implementer（dev-implementer，已 spawn） | 1 | 实现 B0/MVP 任务；带测试与证据 | `src/`、`tests/`、`scripts/` |
| Reviewer（dev-reviewer，已 spawn） | 1 | 独立评审、测试复核、红队反例 | `.chorus/reviews/`（只读代码） |
| docs-curator（已 spawn） | 1 | 工作笔记与想法规范化；维护 `docs/working/` | `docs/working/` |

> 当前实际成员：Lead + docs-curator + dev-implementer + dev-reviewer；均为 DSH 过渡开发团队，不是任务团队。首批任务：task-3（实现 B0-1）、task-4（评审准备）。

- **不建立 DSH 子 agent 树**；三人平铺，Lead 通过任务与消息协调；
- 每轮任务先写任务卡（目标/验收/写域/证据），再 spawn/派发；
- 权威记录：`team/dev-ledger.jsonl`（B0 先落最小版）+ `team/dispatch-log.jsonl`；DSH 任务板只作执行提示；
- 写域冲突：同一时刻只允许一个成员写 `src/`；reviewer 不改代码，只出 verdict；
- 人类 gate：改 Chorus 核心调度/安全策略、删除、发版、改 schema 前必须问用户。

## 5. 搬家（迁移）检查表

搬家前逐项打勾；**任何一项没有 Chorus 实现或明确人工桥接，就不搬**：

- [ ] 任务板持久化，重启不丢（#1）
- [ ] 任务卡含 acceptance/evidence/write_scopes/deps（#1）
- [ ] claim/lease/heartbeat + stall 释放（#2/#7）
- [ ] 调度器能 wake idle worker（#2）
- [ ] 写域冲突在 claim 前阻塞并有事件（#3）
- [ ] task brief 可由事件/文档生成（#4）
- [ ] handoff 协议可手工触发并恢复（#5）
- [ ] 至少 1 次真实独立评审 verdict（#6）
- [ ] 研发事件覆盖任务/提交/测试/评审/决策（#8）
- [ ] 报告能看开发任务、时间线、产出、研发指标（#9）
- [ ] worker 强制超时/token 预算（#10）
- [ ] spawn/retire/策略变更有人类 gate 与记录（#11/#12）

**搬家步骤**：

1. 冻结 DSH 新 spawn；现有成员只收尾；
2. 导出任务账本、事件、证据、记忆卡；
3. 在 Chorus 上重建 roster 与任务；
4. 双跑 1 个任务（DSH 与 Chorus 各一次）对照；
5. 通过后切换；保留 1 周回滚窗口；
6. 回滚条件：任务丢失、写域冲突、验收证据缺失、成本超预算。

## 6. 当前建议

- 现在：spawn **2 个 DSH 过渡成员**（Implementer + Reviewer），开始 B0；Lead 仍是我；
- 第一个任务：B0-1/2/3/4/5 中选最小切片（建议持久任务板 + 研发事件 + 报告开发视图）；
- 不把 DSH 任务板当组织真相；从第一天起写 `team/dev-ledger.jsonl`（B0 由任务板 CLI 接管）；
- 用户每轮检查：任务卡、写域、验收证据、报告、研发指标；发现“像团队但没记录”立即停。
