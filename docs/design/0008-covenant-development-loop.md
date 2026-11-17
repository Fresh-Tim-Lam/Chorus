# Covenant 驱动开发（Covenant-Driven Development）

> **状态**：提议（2026-11-17），待用户确认。
> **用途**：把 Covenant 放进开发范式：架构/组织/流程是**可校验的语义契约**，任务从中取上下文，变更用它做门禁；不是又一套任务板。
> **目标读者**：用户、Lead、DSH 过渡开发团队、后续任务团队。
> **关联**：[`0007-leader-capabilities.md`](0007-leader-capabilities.md)、[`0006-bootstrap-development.md`](0006-bootstrap-development.md)、[`../../arch/README.md`](../../arch/README.md)、Covenant 仓库 `D:\AAA_Project\Covenant`（AGPL-3.0，外部 CLI 调用）。

## 1. 它在开发范式中的位置

```text
Covenant（语义契约）           Chorus（组织运行时）
  架构/组织/流程  ──brief──▶   任务板/调度/worker
       ▲                            │
       │  patch-check / diff        │ 事件/证据
       └────── 评审与合并 ◀─────────┘
```

- **Covenant 管“架构与组织边界”**：模块、依赖、接口、角色、写域、流程步骤与门禁；
- **Chorus 管“谁在什么时候做什么”**：任务、认领、租约、worker、事件、指标；
- 两者通过 **task 的 `cvn_refs`** 与 **变更门禁** 连接；互不替代。

## 2. 三个契约文件（先最小）

| 文件 | 剖面 | 内容 | 是否机器门禁 |
|---|---|---|---|
| `arch/chorus.cvn.yaml` | c4-container / c4-component | 模块/容器、依赖方向、接口、owner、约束 | ✅ `check` 校验 |
| `arch/development-flow.cvn.yaml` | sequence / flowchart | 任务生命周期：创建→派发→实现→评审→合并→记录→迁移 | 🟡 结构校验；语义靠 review |
| `arch/organization.cvn.yaml` | graph / flowchart | 开发团队/任务团队角色、汇报/协作边、写域、人类 gate | ❌ 语义看板，不假装机器强制 |

> 规则：**不要为了图好看而建模**。每个节点/关系必须能对应一个真实文件、角色、流程步骤或约束；没有对应物就不画。

## 3. 开发循环（C0–C4）

### C0 建模（变更前先看契约）

1. 读 `arch/chorus.cvn.yaml` 与 `development-flow.cvn.yaml`；
2. 新任务必须在 `.cvn` 中落到一个节点/流程步骤（`cvn_refs`）；
3. 生成架构简报：`pnpm covenant ai brief <doc>`（外部 CLI，路径待定）；
4. 若模型缺失/过时，先提 **架构补丁**，不直接改代码。

### C1 任务化

任务卡增加字段：

```yaml
cvn_refs: [system.runtime.worker, flow.implement]
architecture_change: false   # true 时必须带 .cvn 补丁
write_scopes: [src/runtime/]
acceptance: [...]
evidence: [...]
```

- 图上的批注（annotation）可以直接转任务：`annotation → task`，记录 id 与作者；
- Lead 用 `ai brief` 生成 agent 的架构上下文，避免长截图/长文本；
- 任务事件写 `dev.task.created`，含 `cvn_refs`。

### C2 变更与门禁

```text
改代码 / 改 .cvn
  → pnpm covenant check
  → pnpm covenant diff（breaking 分级）
  → pnpm covenant patch-check <doc> <patch> --actor human:<who>
  → pnpm covenant apply <doc> <patch>       # 架构变更落盘
  → pnpm covenant index                     # FRAS 索引
  → pnpm covenant adr                        # 决策记录
  → pnpm covenant modules / granularity     # 模块文档/文件粒度
  → 测试 / 评审 / 人类 gate
```

门禁规则：

- `architecture_change: true` 但 `.cvn` 未更新 ⇒ 拒绝合并；
- `diff` 判为 breaking ⇒ 人类 gate + 回滚方案；
- 图上批注未处理 ⇒ 不许关闭相关任务；
- 机器检查不通过时，不接受“看起来没问题”的口头结论。

### C3 记录与评审

- 报告附：Covenant 看板链接/快照、`diff` 结果、批注处理状态、FRAS 索引变化；
- Reviewer 看的是 **代码 + 契约 diff + 证据**，不只是代码；
- 研发事件记 `dev.architecture.changed`、`dev.annotation.resolved`、`dev.diff.breaking`。

### C4 迁移与自迭代

- 搬家时把 DSH 过渡团队的组织图与任务流写入 `organization.cvn.yaml` / `development-flow.cvn.yaml`；
- 新 Chorus 任务团队按同一契约运行；差异（角色/写域/门禁）显式列出；
- 每次组织/拓扑变更都更新图并跑 `check`；变更前后对比看板，作为研发过程指标的一部分。

## 4. 研发过程指标（与 Covenant 相关）

| 指标 | 定义 | 用途 |
|---|---|---|
| 架构漂移数 | 需要改 `.cvn` 但未改的变更数 | 发现“代码偷偷长歪” |
| 看板覆盖率 | 有 `cvn_refs` 的任务 / 总任务 | 防止任务脱离架构 |
| 批注年龄 | 未处理批注的时长 | 防止架构问题烂尾 |
| breaking 变更门禁率 | 经人类 gate 的 breaking / 总 breaking | 单向门是否被绕过 |
| FRAS 覆盖率 | 被索引覆盖的模块 / 总模块 | 索引是否可信 |
| 文档一致性 | `modules`/`granularity` 通过率 | 防止图与代码脱节 |

指标进研发报告，不进个人绩效；先测量，不急着做门禁（除 `check`/测试这些硬门禁）。

## 5. 边界（重要）

- **Covenant 不是任务板/调度器/指标库**；它不替 Chorus 记“谁认领了任务”；
- **不 fork、不嵌入** Covenant（AGPL-3.0）；只通过 CLI/MCP 外部调用，版本与路径记录在实验/构建环境；
- **组织图不是机器可执行权限**；写域/权限仍由 Chorus 任务板与人类 gate 执行，图只做共享语义与评审依据；
- **不追求“全图”**：先 C4 容器/组件 + 开发流程；组织图最后加；
- 图更新必须配代码/文档变更；没有变化的图不重画。

## 6. 第一批具体动作（可检查）

1. 在 `arch/` 新建 `chorus.cvn.yaml`（C4 容器：cli / orchestrator / tasks / runtime / metrics / report / research）、`development-flow.cvn.yaml`（任务生命周期）、`organization.cvn.yaml`（开发团队 + 任务团队角色/写域/gate）；
2. 用 Covenant CLI 跑 `check`，生成 HTML 看板到 `arch/` 或 `artifacts/`；把看板路径写进 `arch/README.md`；
3. 在 B0 任务卡 schema 中加 `cvn_refs` / `architecture_change`；第一个 B0 任务（持久任务板）走一遍 C0–C3；
4. 报告增加“架构契约”区：看板快照、diff、批注状态；
5. 搬家检查表增加：Covenant `check` 通过、组织图与角色一致、任务 `cvn_refs` 覆盖 ≥90%。

## 7. 验收

- `covenant check arch` 0 error；
- 看板可打开、节点能对应真实模块；
- 1 个真实变更带 `.cvn` 更新 + `diff` + review + 证据；
- 任务卡有 `cvn_refs`，报告可追；
- 没有把 Covenant 当任务板用。
