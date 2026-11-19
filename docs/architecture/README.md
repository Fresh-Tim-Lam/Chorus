# docs/architecture/ — 项目运行态 overview 与架构导航

> **用途**：存放**由慢 leader 维护**的项目运行态 overview（[`overview.md`](overview.md)）：当前阶段、运行时架构、已实现能力、缺口、团队角色、已知文档漂移。它是人和 Agent 进入项目时的“当前事实一屏导航”，不是新的架构契约。
> **目标读者**：Lead、用户、新加入成员、需要判断“现在到底有什么”的 Agent。
> **关联**：[`../design/0018-fast-slow-leadership-and-requirement-triage.md`](../design/0018-fast-slow-leadership-and-requirement-triage.md)（慢 leader 职责与文档体系）、[`../../arch/README.md`](../../arch/README.md)（Covenant 图示契约）、[`../reference/architecture.md`](../reference/architecture.md)（架构草案 v0）、[`../README.md`](../README.md)（docs 总索引）、[`../../AGENTS.md`](../../AGENTS.md)。

## 职责

- 维护单页“当前事实”：阶段、架构、能力、缺口、角色、漂移；
- 每节标注来源路径与最后核验时间，区分**已核实事实**与**提案/计划**；
- 发现文档与代码/任务板/chronicle 冲突时，登记漂移并交 Lead 处理。

## 边界

- **不是**图示契约（`arch/*.cvn.yaml`）与架构草案（`docs/reference/architecture.md`）的替代；三源冲突时以代码/任务板/chronicle 为准；
- **不**维护活跃计划（在 `todo/plan.md`）、不维护决策（在 `todo/decisions.md`/design ADR）、不维护指标口径（在 `.chorus/metrics.yaml`）；
- **不**复制用户原话或长篇设计正文，只做摘要 + 指针；原话唯一档案在 `docs/chronicle/`；
- 写者只有 slow-leader；其他成员只读；更新需 Lead 知晓。

## 依赖

- 输入事实源：代码与 README（`src/`、`scripts/`、`package.json`）、任务板（DSH 共享任务板与 `.chorus/tasks/board.jsonl`）、`team/dispatch-log.jsonl`、`docs/chronicle/`、`todo/plan.md`、`arch/README.md`、`.chorus/workspace.json`；
- 输出消费者：Lead、用户、新成员 onboarding、design 文档的“现状”引用；
- 触发：里程碑/阶段切换、架构或运行方式变化、团队角色变化、发现漂移、月度例行。

## 设计取舍

1. **为什么单独一个目录而不是塞进 `docs/reference/`**：`reference/` 是稳定的“理解系统”说明（架构草案 v0 长期不频繁动）；overview 是**高频更新、带核验时间的运行态摘要**，二者生命周期与读者不同；混放会让草案被误当现状。
2. **为什么强调 `last_verified_at`**：项目在快速迭代，任何“现状”都会过期；没有核验时间的事实等于记忆，不是档案。
3. **为什么只写事实 + 指针**：避免与 `arch/`、`todo/`、`chronicle/` 形成第二事实源；overview 只回答“现在有什么、缺什么、去哪看”。
4. **为什么不复制用户原话**：原文只存 chronicle 一处（防摘要漂移与多处不一致）。

## 约束

- 只写已核实事实；未核验内容标 `unverified` 或写入“待确认”；
- 每节给来源（workspace 相对路径/命令/时间）；提案与事实分节；
- 更新 `overview.md` 时同步“变更记录”和 `last_verified_at`；新增/移动文档按 docs 纪律同步 `docs/README.md`；
- 不写密钥、个人信息、绝对本机路径；不 commit（由 Lead 决定）。

## 索引

| 文件 | 内容 | 状态 |
|---|---|---|
| [`overview.md`](overview.md) | 项目运行态 overview（slow-leader 维护） | 生效（2026-11-19 首版） |
| [`multi-workspace.md`](multi-workspace.md) | 多工作区架构方案：注册表/校验/损坏恢复、daemon 生命周期对比与 P0 停旧启新、切换语义、添加/移除/最近、IPC 与 API 边界、P0/P1 顺序、未验证项 | 提议（2026-11-19，待 Lead/用户拍板；与 task-80 对齐） |
| [`src-module-layout-audit.md`](src-module-layout-audit.md) | src 模块目录审计与重构方案：逐模块现状/依赖/循环、目标目录树、逐文件移动映射、shim/迁移规则、守卫 G1–G9、“先守卫后重构”、P0/P1 验收 | 审计+提议（2026-11-19；不改 src） |
